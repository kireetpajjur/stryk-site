import { useEffect, useState, useMemo, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Animated, LayoutAnimation, Platform, UIManager,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Spacing, Glass, GroupColors, BorderRadius } from '@/constants/theme';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Button } from '@/components/ui/button';
import { useRound } from '@/hooks/use-rounds';
import { useFighterRating } from '@/hooks/use-fighter-rating';
import { supabase } from '@/lib/supabase';
import { calculateTrainingScore } from '@/lib/training-scoring';
import { GROUP_LABELS } from '@/lib/scoring';
import { getMetricGrade } from '@/lib/scoring';
import { getRatingTier, calculateCareerRating, getImprovementTips, normalizeBreakdown } from '@/lib/rating';
import { TrainingMode, GroupBreakdown } from '@/lib/types';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const MODE_LABELS: Record<string, string> = {
  combo: 'Guided Combos',
  tempo: 'Tempo Round',
  defense: 'Defense Drill',
};

const MODE_ICONS: Record<string, string> = {
  combo: 'flame.fill',
  tempo: 'bolt.fill',
  defense: 'shield.fill',
};

const MODE_COLORS: Record<string, string> = {
  combo: GroupColors.offense,
  tempo: Colors.gold,
  defense: GroupColors.defense,
};

/**
 * Compute endurance using the same 3-part formula as the scoring system:
 * - Sustained Intensity (40%): PPM vs type ceiling
 * - Fatigue Resistance (35%): first-third vs last-third curve drop
 * - Late-Round Output (25%): final intervals vs ceiling
 * Falls back to fatigue_drop_pct if curve data is insufficient.
 */
function computeEndurance(
  analysis: { fatigue_drop_pct: number; fatigue_curve: number[]; punches_per_minute: number },
  ratingEndurance?: number,
): number {
  // If the scoring system already computed endurance from this round, use it
  if (ratingEndurance != null && ratingEndurance > 0) return ratingEndurance;

  const curve = analysis.fatigue_curve;
  const ppmCeiling = 90; // reasonable training ceiling

  if (curve && curve.length >= 3) {
    // Sustained Intensity — PPM vs ceiling
    const sustainedIntensity = Math.min(100, (analysis.punches_per_minute / ppmCeiling) * 100);

    // Fatigue Resistance — first-third vs last-third drop
    const thirdLen = Math.max(1, Math.floor(curve.length / 3));
    const firstThird = curve.slice(0, thirdLen);
    const lastThird = curve.slice(curve.length - thirdLen);
    const firstAvg = firstThird.reduce((a, b) => a + b, 0) / firstThird.length;
    const lastAvg = lastThird.reduce((a, b) => a + b, 0) / lastThird.length;
    let fatigueResistance = 50;
    if (firstAvg > 0) {
      const dropPct = Math.max(0, ((firstAvg - lastAvg) / firstAvg) * 100);
      fatigueResistance = Math.max(0, 100 - dropPct * 2);
    }

    // Late-Round Output — last 2 intervals vs ceiling
    const lastTwo = curve.slice(-2);
    const lateAvg = lastTwo.reduce((a, b) => a + b, 0) / lastTwo.length;
    const lateRoundOutput = Math.min(100, (lateAvg / ppmCeiling) * 100);

    return Math.max(0, Math.min(100, Math.round(
      sustainedIntensity * 0.40 + fatigueResistance * 0.35 + lateRoundOutput * 0.25
    )));
  }

  // Fallback: use fatigue_drop_pct + PPM level
  const ppmScore = Math.min(100, (analysis.punches_per_minute / ppmCeiling) * 100);
  const fatigueScore = Math.max(0, 100 - analysis.fatigue_drop_pct);
  return Math.max(0, Math.min(100, Math.round(ppmScore * 0.5 + fatigueScore * 0.5)));
}

export default function TrainingAnalysisScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { round, loading } = useRound(id);
  const {
    rounds, defenseDrillRating, cardioConditioningRating,
    comboOffenseRating, tempoEnduranceRating, recentSessionCount,
  } = useFighterRating();
  const [trainingMode, setTrainingMode] = useState<TrainingMode | null>(null);

  // Fetch training mode from session
  useEffect(() => {
    if (!round?.training_session_id) return;
    (async () => {
      const { data } = await supabase
        .from('training_sessions')
        .select('mode')
        .eq('id', round.training_session_id)
        .single();
      if (data?.mode) setTrainingMode(data.mode as TrainingMode);
    })();
  }, [round?.training_session_id]);

  const trainingScore = useMemo(() => {
    if (!round?.analysis || !trainingMode) return null;
    return calculateTrainingScore(round.analysis, trainingMode);
  }, [round?.analysis, trainingMode]);

  // Career AT this point in time: only rounds up to and including this one
  const afterCareer = useMemo(() => {
    if (!round || rounds.length === 0) return null;
    const roundTime = new Date(round.created_at).getTime();
    const roundsUpToThis = rounds.filter(
      (r) => new Date(r.created_at).getTime() <= roundTime,
    );
    return calculateCareerRating(
      roundsUpToThis, defenseDrillRating, cardioConditioningRating,
      comboOffenseRating, tempoEnduranceRating, recentSessionCount,
    );
  }, [round, rounds, defenseDrillRating, cardioConditioningRating, comboOffenseRating, tempoEnduranceRating, recentSessionCount]);

  // Career BEFORE this round: only rounds strictly before this one
  const beforeCareer = useMemo(() => {
    if (!round || rounds.length === 0) return null;
    const roundTime = new Date(round.created_at).getTime();
    const roundsBefore = rounds.filter(
      (r) => new Date(r.created_at).getTime() < roundTime,
    );
    return calculateCareerRating(
      roundsBefore, defenseDrillRating, cardioConditioningRating,
      comboOffenseRating, tempoEnduranceRating, recentSessionCount,
    );
  }, [round, rounds, defenseDrillRating, cardioConditioningRating, comboOffenseRating, tempoEnduranceRating, recentSessionCount]);

  const careerRating = afterCareer?.rating ?? 0;
  const careerBreakdown = afterCareer?.breakdown ?? null;
  const tier = getRatingTier(careerRating);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={Colors.accent} />
      </View>
    );
  }

  if (!round) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>Round not found</Text>
      </View>
    );
  }

  if (round.status === 'processing' || round.status === 'uploading') {
    return (
      <View style={styles.centered}>
        <View style={styles.processingRing}>
          <ActivityIndicator size="large" color={Colors.accent} />
        </View>
        <Text style={styles.processingText}>
          {round.status === 'uploading' ? 'Uploading video...' : 'AI is analyzing your training...'}
        </Text>
        <Text style={styles.processingSubtext}>This usually takes 30-60 seconds</Text>
      </View>
    );
  }

  if (round.status === 'failed') {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>Analysis Failed</Text>
        <Text style={styles.processingSubtext}>Please try again</Text>
      </View>
    );
  }

  const analysis = round.analysis!;
  const modeColor = MODE_COLORS[trainingMode || 'combo'] || Colors.accent;
  const modeLabel = MODE_LABELS[trainingMode || 'combo'] || 'Training';
  const modeIcon = MODE_ICONS[trainingMode || 'combo'] || 'flame.fill';
  const endurance = computeEndurance(analysis, careerBreakdown?.detail.endurance);

  const dateStr = new Date(round.created_at).toLocaleDateString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Back button */}
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()} activeOpacity={0.7}>
          <IconSymbol name="chevron.left" size={18} color={Colors.text} />
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>

        {/* Header */}
        <View style={styles.header}>
          <View style={[styles.iconCircle, { backgroundColor: modeColor + '18' }]}>
            <IconSymbol name={modeIcon as any} size={28} color={modeColor} />
          </View>
          <Text style={styles.titleText}>Training Analysis</Text>
          <View style={[styles.modeBadge, { backgroundColor: modeColor + '18' }]}>
            <Text style={[styles.modeLabel, { color: modeColor }]}>{modeLabel}</Text>
          </View>
          <Text style={styles.dateText}>{dateStr}</Text>
        </View>

        {/* Training Score */}
        {trainingScore && (
          <View style={styles.card}>
            <Text style={styles.sectionLabel}>TRAINING SCORE</Text>
            <View style={styles.scoreRow}>
              <Text style={[styles.scoreValue, { color: modeColor }]}>{trainingScore.score}</Text>
              <Text style={styles.scoreSuffix}>/100</Text>
              <View style={[styles.gradeBadge, { backgroundColor: modeColor + '18' }]}>
                <Text style={[styles.gradeBadgeText, { color: modeColor }]}>
                  {getMetricGrade(trainingScore.score)}
                </Text>
              </View>
            </View>

            {/* Metric Bars */}
            {trainingScore.metrics.map((metric) => (
              <View key={metric.key} style={styles.metricRow}>
                <View style={styles.metricLabelRow}>
                  <Text style={styles.metricLabel}>{metric.label}</Text>
                  <Text style={styles.metricValue}>{metric.value}</Text>
                </View>
                <View style={styles.metricTrack}>
                  <View style={[styles.metricFill, {
                    width: `${Math.min(metric.value, 100)}%`,
                    backgroundColor: modeColor,
                  }]} />
                </View>
              </View>
            ))}
          </View>
        )}

        {/* AI Assessment — Collapsible */}
        {trainingScore?.judgeSummary && (
          <CollapsibleCard title="AI Assessment" modeColor={Colors.gold} iconName="text.quote">
            <Text style={styles.judgeSummary}>{trainingScore.judgeSummary}</Text>
          </CollapsibleCard>
        )}

        {/* Tips to Improve — prefer AI-generated improvements from video, fallback to mode-filtered generic tips */}
        {(() => {
          const aiImprovements = round.analysis?.improvements;
          if (aiImprovements && aiImprovements.length > 0) {
            return (
              <CollapsibleCard title="Tips to Improve" modeColor={Colors.gold} iconName="lightbulb.fill">
                {aiImprovements.map((item, i) => (
                  <View key={i} style={styles.tipRow}>
                    <View style={[styles.tipDot, { backgroundColor: Colors.gold }]} />
                    <Text style={styles.tipText}>{item}</Text>
                  </View>
                ))}
              </CollapsibleCard>
            );
          }
          if (!round.rating_breakdown) return null;
          const normalized = normalizeBreakdown(round.rating_breakdown as any);
          if (!normalized) return null;
          const tips = getImprovementTips(normalized, round.type as any, trainingMode || undefined);
          if (tips.length === 0) return null;
          return (
            <CollapsibleCard title="Tips to Improve" modeColor={Colors.gold} iconName="lightbulb.fill">
              {tips.map((tip, i) => (
                <View key={i} style={styles.tipRow}>
                  <View style={[styles.tipDot, { backgroundColor: Colors.gold }]} />
                  <Text style={styles.tipText}>{tip.tip}</Text>
                </View>
              ))}
            </CollapsibleCard>
          );
        })()}

        {/* Key Stats */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>KEY STATS</Text>
          <View style={styles.statsGrid}>
            <StatBox label="PUNCHES" value={String(analysis.punch_count)} color={modeColor} />
            <StatBox label="PPM" value={String(analysis.punches_per_minute)} color={modeColor} />
            <StatBox label="ACCURACY" value={`${analysis.accuracy_pct}%`} color={modeColor} />
            <StatBox label="COMBOS" value={String(analysis.combo_count)} color={modeColor} />
          </View>
          <View style={styles.statsGrid}>
            <StatBox label="CONTACT" value={`${analysis.clean_contact_rate}%`} color={modeColor} />
            <StatBox
              label="ENDURANCE"
              value={`${endurance}%`}
              color={endurance >= 70 ? Colors.success : endurance >= 40 ? Colors.gold : Colors.accent}
            />
            {round.duration_seconds ? (
              <StatBox
                label="DURATION"
                value={`${Math.floor(round.duration_seconds / 60)}:${(round.duration_seconds % 60).toString().padStart(2, '0')}`}
                color={modeColor}
              />
            ) : (
              <View style={styles.statBox} />
            )}
          </View>
        </View>

        {/* Punch Breakdown */}
        {analysis.punch_breakdown && (
          <View style={styles.card}>
            <Text style={styles.sectionLabel}>PUNCH BREAKDOWN</Text>
            <PunchBar label="Jabs" value={analysis.punch_breakdown.jabs} total={analysis.punch_count} color={modeColor} />
            <PunchBar label="Crosses" value={analysis.punch_breakdown.crosses} total={analysis.punch_count} color={modeColor} />
            <PunchBar label="Hooks" value={analysis.punch_breakdown.hooks} total={analysis.punch_count} color={modeColor} />
            <PunchBar label="Uppercuts" value={analysis.punch_breakdown.uppercuts} total={analysis.punch_count} color={modeColor} />
            {analysis.punch_breakdown.body_shots > 0 && (
              <PunchBar label="Body Shots" value={analysis.punch_breakdown.body_shots} total={analysis.punch_count} color={modeColor} />
            )}
          </View>
        )}

        {/* Fighter Rating Impact — career rating with deltas */}
        {careerBreakdown && (
          <View style={styles.card}>
            <Text style={styles.sectionLabel}>FIGHTER RATING IMPACT</Text>
            <View style={styles.ratingRow}>
              <Text style={[styles.ratingValue, { color: tier.color }]}>{careerRating}</Text>
              <View style={[styles.tierBadge, { backgroundColor: tier.color + '18' }]}>
                <Text style={[styles.tierText, { color: tier.color }]}>{tier.label}</Text>
              </View>
              {beforeCareer && (() => {
                const delta = careerRating - beforeCareer.rating;
                if (delta === 0) return null;
                return (
                  <View style={[styles.deltaBadge, {
                    backgroundColor: delta > 0 ? 'rgba(52,199,89,0.12)' : 'rgba(255,59,48,0.12)',
                  }]}>
                    <IconSymbol
                      name={delta > 0 ? 'arrow.up' : 'arrow.down'}
                      size={10}
                      color={delta > 0 ? '#34C759' : '#FF3B30'}
                    />
                    <Text style={[styles.deltaBadgeText, {
                      color: delta > 0 ? '#34C759' : '#FF3B30',
                    }]}>
                      {Math.abs(delta)}
                    </Text>
                  </View>
                );
              })()}
            </View>
            {(['offense', 'defense', 'conditioning'] as (keyof GroupBreakdown)[]).map((key) => {
              const groupColor = key === 'offense' ? GroupColors.offense : key === 'defense' ? GroupColors.defense : GroupColors.conditioning;
              const score = careerBreakdown.groups[key];
              const prevScore = beforeCareer?.breakdown.groups[key];
              // Use 1 decimal for small deltas so fractional changes are visible
              const rawDelta = prevScore != null ? score - prevScore : null;
              const delta = rawDelta != null ? Math.round(rawDelta * 10) / 10 : null;
              return (
                <View key={key} style={styles.groupRow}>
                  <View style={styles.groupLabelRow}>
                    <View style={styles.groupNameRow}>
                      <View style={[styles.groupDot, { backgroundColor: groupColor }]} />
                      <Text style={styles.groupLabel}>{GROUP_LABELS[key]}</Text>
                    </View>
                    <View style={styles.groupScoreRow}>
                      <Text style={styles.groupScore}>{Math.round(score)}</Text>
                      {delta != null && delta !== 0 && (
                        <View style={styles.groupDeltaRow}>
                          <IconSymbol
                            name={delta > 0 ? 'arrow.up' : 'arrow.down'}
                            size={9}
                            color={delta > 0 ? '#34C759' : '#FF3B30'}
                          />
                          <Text style={[styles.groupDelta, {
                            color: delta > 0 ? '#34C759' : '#FF3B30',
                          }]}>
                            {Math.abs(delta)}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                  <View style={styles.groupTrack}>
                    <View style={[styles.groupFill, {
                      width: `${Math.min(score, 100)}%`,
                      backgroundColor: groupColor,
                    }]} />
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* Back to training */}
        <Button
          title="Back to Training"
          onPress={() => router.push('/(tabs)/train')}
          variant="primary"
          style={{ marginTop: Spacing.sm }}
        />

        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function CollapsibleCard({
  title,
  modeColor,
  iconName = 'text.quote',
  children,
}: {
  title: string;
  modeColor: string;
  iconName?: string;
  children: React.ReactNode;
}) {
  const [expanded, setExpanded] = useState(false);
  const rotateAnim = useRef(new Animated.Value(0)).current;

  const toggle = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    Animated.timing(rotateAnim, {
      toValue: expanded ? 0 : 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
    setExpanded(!expanded);
  };

  const rotation = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  return (
    <View style={styles.collapsibleCard}>
      <TouchableOpacity style={styles.collapsibleHeader} onPress={toggle} activeOpacity={0.7}>
        <View style={styles.collapsibleLeft}>
          <View style={[styles.collapsibleIconBg, { backgroundColor: modeColor + '18' }]}>
            <IconSymbol name={iconName as any} size={13} color={modeColor} />
          </View>
          <Text style={styles.collapsibleTitle}>{title}</Text>
        </View>
        <Animated.View style={{ transform: [{ rotate: rotation }] }}>
          <IconSymbol name="chevron.down" size={14} color={Colors.textMuted} />
        </Animated.View>
      </TouchableOpacity>
      {expanded && (
        <View style={styles.collapsibleBody}>{children}</View>
      )}
    </View>
  );
}

function StatBox({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View style={styles.statBox}>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function PunchBar({ label, value, total, color }: { label: string; value: number; total: number; color: string }) {
  const pct = total > 0 ? (value / total) * 100 : 0;
  return (
    <View style={styles.punchRow}>
      <View style={styles.punchLabelRow}>
        <Text style={styles.punchLabel}>{label}</Text>
        <Text style={styles.punchCount}>{value} <Text style={styles.punchPct}>({Math.round(pct)}%)</Text></Text>
      </View>
      <View style={styles.punchTrack}>
        <View style={[styles.punchFill, { width: `${Math.min(pct, 100)}%`, backgroundColor: color }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
    padding: Spacing.xl,
  },
  processingRing: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255,59,48,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.lg,
  },
  processingText: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
    textAlign: 'center',
  },
  processingSubtext: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: Spacing.sm,
  },
  errorText: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.error,
  },

  // Back
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: Spacing.md,
    alignSelf: 'flex-start',
  },
  backText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
  },

  // Header
  header: {
    alignItems: 'center',
    paddingVertical: Spacing.md,
    gap: 10,
    marginBottom: Spacing.md,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleText: {
    fontSize: 28,
    fontWeight: '900',
    color: Colors.text,
  },
  modeBadge: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
  },
  modeLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
  },
  dateText: {
    fontSize: 13,
    color: Colors.textMuted,
  },

  // Card
  card: {
    backgroundColor: Glass.bg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  sectionLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 2.5,
    marginBottom: 14,
  },

  // Score
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
    marginBottom: 20,
  },
  scoreValue: {
    fontSize: 56,
    fontWeight: '900',
    letterSpacing: -2,
  },
  scoreSuffix: {
    fontSize: 20,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  gradeBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: BorderRadius.full,
    marginLeft: 10,
  },
  gradeBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },

  // Metrics
  metricRow: {
    marginBottom: 16,
  },
  metricLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  metricLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  metricValue: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text,
  },
  metricTrack: {
    height: 6,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: BorderRadius.full,
    overflow: 'hidden',
  },
  metricFill: {
    height: '100%',
    borderRadius: BorderRadius.full,
  },

  // Collapsible
  collapsibleCard: {
    backgroundColor: Glass.bg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Glass.border,
    marginBottom: Spacing.md,
    overflow: 'hidden',
  },
  collapsibleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  collapsibleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  collapsibleIconBg: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  collapsibleTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  collapsibleBody: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },

  // Judge Summary
  judgeSummary: {
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 20,
  },

  // Tips
  tipRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 10,
  },
  tipDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 7,
  },
  tipText: {
    flex: 1,
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 20,
  },

  // Stats Grid
  statsGrid: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 12,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: Colors.textMuted,
    letterSpacing: 1.5,
    marginTop: 2,
  },

  // Punch breakdown
  punchRow: {
    marginBottom: 12,
  },
  punchLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  punchLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  punchCount: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.text,
  },
  punchPct: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  punchTrack: {
    height: 5,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: BorderRadius.full,
    overflow: 'hidden',
  },
  punchFill: {
    height: '100%',
    borderRadius: BorderRadius.full,
  },

  // Rating
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  ratingValue: {
    fontSize: 40,
    fontWeight: '900',
  },
  tierBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  tierText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  deltaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
  },
  deltaBadgeText: {
    fontSize: 13,
    fontWeight: '800',
  },

  // Groups
  groupRow: {
    marginBottom: 12,
  },
  groupLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  groupNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  groupDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  groupLabel: {
    fontSize: 14,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  groupScoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  groupScore: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  groupDeltaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  groupDelta: {
    fontSize: 13,
    fontWeight: '700',
  },
  groupTrack: {
    height: 5,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: BorderRadius.full,
    overflow: 'hidden',
  },
  groupFill: {
    height: '100%',
    borderRadius: BorderRadius.full,
  },

});
