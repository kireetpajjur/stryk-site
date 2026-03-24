import { useMemo, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Polyline, Line, Rect, Text as SvgText } from 'react-native-svg';
import { Colors, Spacing, Glass, RatingTiers } from '@/constants/theme';
import { useFighterRating } from '@/hooks/use-fighter-rating';
import { useRounds } from '@/hooks/use-rounds';
import { useAuth } from '@/hooks/use-auth';
import { getRatingTier } from '@/lib/rating';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { TrainingSession, TrainingMode } from '@/lib/types';
import { calculateTrainingScore } from '@/lib/rating';
import { supabase } from '@/lib/supabase';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CHART_WIDTH = SCREEN_WIDTH - 48;
const CHART_HEIGHT = 220;
const CHART_PADDING = { top: 24, right: 32, bottom: 32, left: 58 };

const MODE_COLORS: Record<string, string> = {
  combo: Colors.accent,
  tempo: Colors.gold,
  defense: '#007AFF',
  cardio: Colors.success,
};

const MODE_LABELS: Record<string, string> = {
  combo: 'Guided Combos',
  tempo: 'Tempo Round',
  defense: 'Defense Drill',
  cardio: 'Cardio',
};

export default function RatingTrendScreen() {
  const router = useRouter();
  const { session } = useAuth();
  const { careerRating, ratingHistory, fullRatingHistory } = useFighterRating();
  const { rounds } = useRounds();
  const [selectedPoint, setSelectedPoint] = useState<number | null>(null);
  const [trainingSessions, setTrainingSessions] = useState<TrainingSession[]>([]);
  const [showAllTraining, setShowAllTraining] = useState(false);

  // Fetch training sessions
  useFocusEffect(
    useCallback(() => {
      if (!session?.user.id) return;
      supabase
        .from('training_sessions')
        .select('*')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: false })
        .limit(30)
        .then(({ data }) => {
          if (data) setTrainingSessions(data as TrainingSession[]);
        });
    }, [session?.user.id])
  );

  const completedRounds = useMemo(
    () => rounds
      .filter((r) => r.status === 'completed' && r.rating !== null)
      .slice(0, 30)
      .reverse(),
    [rounds],
  );

  // Use full career rating history (includes training + round changes)
  const allRatings = ratingHistory;
  const tier = getRatingTier(careerRating);
  const [showAllRounds, setShowAllRounds] = useState(false);

  // Stats
  const stats = useMemo(() => {
    if (allRatings.length === 0) return null;
    const avg = Math.round(allRatings.reduce((a, b) => a + b, 0) / allRatings.length);
    const bestRound = completedRounds.length > 0
      ? Math.max(...completedRounds.map((r) => r.rating || 0))
      : 0;
    const worst = Math.min(...allRatings);
    const recent5 = allRatings.slice(-5);
    const recent5Avg = recent5.length > 0 ? Math.round(recent5.reduce((a, b) => a + b, 0) / recent5.length) : 0;
    const trend = allRatings.length >= 2 ? allRatings[allRatings.length - 1] - allRatings[allRatings.length - 2] : 0;

    // Streak: count consecutive improvements from most recent
    let streak = 0;
    for (let i = allRatings.length - 1; i > 0; i--) {
      if (allRatings[i] >= allRatings[i - 1]) streak++;
      else break;
    }

    return { avg, bestRound, worst, recent5Avg, trend, streak, total: allRatings.length };
  }, [allRatings, completedRounds]);

  // Chart dimensions
  const plotWidth = CHART_WIDTH - CHART_PADDING.left - CHART_PADDING.right;
  const plotHeight = CHART_HEIGHT - CHART_PADDING.top - CHART_PADDING.bottom;

  // Plot all data points in the expanded view
  const chartRatings = allRatings;

  // Fixed Y-axis: 0–1000
  const yMin = 0;
  const yMax = 1000;
  const yRange = 1000;

  const toX = (i: number) => CHART_PADDING.left + (i / Math.max(chartRatings.length - 1, 1)) * plotWidth;
  const toY = (v: number) => CHART_PADDING.top + (1 - (v - yMin) / yRange) * plotHeight;

  const points = chartRatings.map((r, i) => `${toX(i)},${toY(r)}`).join(' ');
  const lastIdx = chartRatings.length - 1;

  // All tier zone bands (full 0–1000 range)
  const tierBands = RatingTiers.map((t) => {
    const bandTop = toY(t.max);
    const bandBottom = toY(t.min);
    return { ...t, y: bandTop, height: bandBottom - bandTop };
  });

  return (
    <SafeAreaView style={s.container} edges={['top']}>
      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity style={s.backButton} onPress={() => router.back()}>
          <IconSymbol name="chevron.left" size={20} color={Colors.text} />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Round History</Text>
        <View style={s.backButton} />
      </View>

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {/* Current rating hero */}
        <View style={s.heroRow}>
          <View>
            <Text style={[s.heroRating, { color: tier.color }]}>{careerRating}</Text>
            <Text style={[s.heroTier, { color: tier.color }]}>{tier.label}</Text>
          </View>
          {stats && stats.trend !== 0 && (
            <View style={[s.trendBadge, {
              backgroundColor: stats.trend > 0 ? 'rgba(52,199,89,0.12)' : 'rgba(255,59,48,0.12)',
            }]}>
              <Text style={[s.trendText, {
                color: stats.trend > 0 ? Colors.success : Colors.error,
              }]}>
                {stats.trend > 0 ? '+' : ''}{stats.trend} last round
              </Text>
            </View>
          )}
        </View>

        {/* Chart */}
        {allRatings.length > 1 && (
          <View style={s.chartCard}>
            <Svg width={CHART_WIDTH} height={CHART_HEIGHT}>
              {/* Tier zone bands */}
              {tierBands.map((band) => (
                <Rect
                  key={band.label}
                  x={CHART_PADDING.left}
                  y={band.y}
                  width={plotWidth}
                  height={band.height}
                  fill={band.color}
                  fillOpacity={0.04}
                />
              ))}

              {/* Tier boundary lines + labels */}
              {tierBands.map((band) => {
                const lineY = toY(band.min);
                if (band.min <= yMin) return null;
                return (
                  <Line
                    key={`line-${band.label}`}
                    x1={CHART_PADDING.left}
                    y1={lineY}
                    x2={CHART_PADDING.left + plotWidth}
                    y2={lineY}
                    stroke={band.color}
                    strokeWidth={0.5}
                    strokeOpacity={0.3}
                    strokeDasharray="4,4"
                  />
                );
              })}

              {/* Y-axis rank tier labels */}
              {tierBands.map((band) => {
                const midY = band.y + band.height / 2;
                return (
                  <SvgText
                    key={`label-${band.label}`}
                    x={CHART_PADDING.left - 6}
                    y={midY + 3}
                    fontSize={8}
                    fontWeight="700"
                    fill={band.color}
                    fillOpacity={0.7}
                    textAnchor="end"
                  >
                    {band.label}
                  </SvgText>
                );
              })}

              {/* Data line glow */}
              <Polyline
                points={points}
                fill="none"
                stroke={tier.color}
                strokeWidth={6}
                strokeOpacity={0.15}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Data line */}
              <Polyline
                points={points}
                fill="none"
                stroke={tier.color}
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Data points */}
              {chartRatings.map((r, i) => {
                const rTier = getRatingTier(r);
                const isSelected = selectedPoint === i;
                return (
                  <Circle
                    key={i}
                    cx={toX(i)}
                    cy={toY(r)}
                    r={isSelected ? 5 : i === lastIdx ? 4 : 2.5}
                    fill={rTier.color}
                    fillOpacity={isSelected ? 1 : i === lastIdx ? 1 : 0.6}
                  />
                );
              })}

              {/* Invisible larger hit areas for tapping */}
              {chartRatings.map((r, i) => (
                <Circle
                  key={`hit-${i}`}
                  cx={toX(i)}
                  cy={toY(r)}
                  r={16}
                  fill="transparent"
                  onPress={() => setSelectedPoint(selectedPoint === i ? null : i)}
                />
              ))}

              {/* Last point highlight */}
              {chartRatings.length > 0 && selectedPoint === null && (
                <Circle
                  cx={toX(lastIdx)}
                  cy={toY(chartRatings[lastIdx])}
                  r={8}
                  fill={tier.color}
                  fillOpacity={0.15}
                />
              )}

              {/* Selected point tooltip */}
              {selectedPoint !== null && selectedPoint < chartRatings.length && (() => {
                const r = chartRatings[selectedPoint];
                const rTier = getRatingTier(r);
                const px = toX(selectedPoint);
                const py = toY(r);
                const delta = selectedPoint > 0 ? r - chartRatings[selectedPoint - 1] : null;
                const deltaStr = delta !== null && delta !== 0
                  ? `${delta > 0 ? '+' : ''}${delta}`
                  : '';
                const label = `${r}${deltaStr ? '  ' + deltaStr : ''}`;
                // Position tooltip above point, flip if near top
                const tooltipY = py > 40 ? py - 28 : py + 16;
                // Clamp X so tooltip doesn't overflow chart edges
                const tooltipX = Math.max(CHART_PADDING.left + 20, Math.min(px, CHART_PADDING.left + plotWidth - 20));
                return (
                  <>
                    <Circle cx={px} cy={py} r={8} fill={rTier.color} fillOpacity={0.2} />
                    <Line x1={px} y1={CHART_PADDING.top} x2={px} y2={CHART_PADDING.top + plotHeight} stroke={rTier.color} strokeWidth={0.5} strokeOpacity={0.3} strokeDasharray="3,3" />
                    <Rect x={tooltipX - 28} y={tooltipY - 10} width={56} height={20} rx={6} fill={Colors.surface} stroke={rTier.color} strokeWidth={0.5} strokeOpacity={0.4} />
                    <SvgText x={tooltipX} y={tooltipY + 4} fontSize={10} fontWeight="800" fill={rTier.color} textAnchor="middle">
                      {label}
                    </SvgText>
                  </>
                );
              })()}
            </Svg>

            {/* Tier legend */}
            <View style={s.tierLegend}>
              {tierBands.map((band) => (
                <View key={band.label} style={s.tierLegendItem}>
                  <View style={[s.tierLegendDot, { backgroundColor: band.color }]} />
                  <Text style={[s.tierLegendLabel, { color: band.color }]}>{band.label}</Text>
                  <Text style={s.tierLegendRange}>{band.min}–{band.max}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Stats grid */}
        {stats && (
          <View style={s.statsGrid}>
            <View style={s.statBox}>
              <Text style={s.statValue}>{stats.total}</Text>
              <Text style={s.statLabel}>Changes</Text>
            </View>
            <View style={s.statBox}>
              <Text style={s.statValue}>{stats.avg}</Text>
              <Text style={s.statLabel}>Average</Text>
            </View>
            <View style={s.statBox}>
              <Text style={[s.statValue, stats.bestRound > 0 && { color: getRatingTier(stats.bestRound).color }]}>{stats.bestRound || '—'}</Text>
              <Text style={s.statLabel}>Best Round</Text>
            </View>
            <View style={s.statBox}>
              <Text style={s.statValue}>{stats.worst}</Text>
              <Text style={s.statLabel}>Lowest</Text>
            </View>
            <View style={s.statBox}>
              <Text style={s.statValue}>{stats.recent5Avg}</Text>
              <Text style={s.statLabel}>Last 5 Avg</Text>
            </View>
            <View style={s.statBox}>
              <Text style={[s.statValue, stats.streak > 0 && { color: Colors.success }]}>
                {stats.streak > 0 ? `${stats.streak}` : '—'}
              </Text>
              <Text style={s.statLabel}>Streak</Text>
            </View>
          </View>
        )}

        {/* Per-round breakdown list */}
        {completedRounds.length > 0 && (() => {
          const reversedRounds = [...completedRounds].reverse();
          const visibleRounds = showAllRounds ? reversedRounds : reversedRounds.slice(0, 3);
          return (
            <View style={s.roundsCard}>
              <TouchableOpacity
                style={s.roundsHeader}
                activeOpacity={0.7}
                onPress={() => setShowAllRounds(!showAllRounds)}
              >
                <Text style={s.roundsTitle}>ROUND HISTORY</Text>
                <View style={s.roundsHeaderRight}>
                  <Text style={s.roundsCount}>Last {visibleRounds.length}</Text>
                  <IconSymbol name={showAllRounds ? 'chevron.up' : 'chevron.down'} size={12} color={Colors.textMuted} />
                </View>
              </TouchableOpacity>
              {visibleRounds.map((round, idx) => {
                const rTier = getRatingTier(round.rating!);
                const date = new Date(round.created_at);
                const dateStr = date.toLocaleDateString([], { month: 'short', day: 'numeric' });
                const prevRating = idx < reversedRounds.length - 1
                  ? reversedRounds[idx + 1]?.rating ?? null
                  : null;
                const delta = prevRating !== null ? round.rating! - prevRating : null;

                return (
                  <TouchableOpacity
                    key={round.id}
                    style={[s.roundRow, idx < visibleRounds.length - 1 && s.roundRowBorder]}
                    activeOpacity={0.7}
                    onPress={() => router.push(`/analyze/${round.id}`)}
                  >
                    <View style={s.roundLeft}>
                      <Text style={s.roundIndex}>#{completedRounds.length - idx}</Text>
                      <View>
                        <View style={s.roundTypeRow}>
                          <View style={[s.roundTypeBadge, { borderColor: rTier.color + '25' }]}>
                            <Text style={s.roundType}>{round.type.toUpperCase()}</Text>
                          </View>
                          <Text style={s.roundDate}>{dateStr}</Text>
                        </View>
                      </View>
                    </View>
                    <View style={s.roundRight}>
                      <Text style={[s.roundRating, { color: rTier.color }]}>{round.rating}</Text>
                      {delta !== null && delta !== 0 && (
                        <Text style={[s.roundDelta, { color: delta > 0 ? Colors.success : Colors.error }]}>
                          {delta > 0 ? '+' : ''}{delta}
                        </Text>
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}
              {reversedRounds.length > 3 && (
                <TouchableOpacity
                  style={s.showMoreButton}
                  onPress={() => setShowAllRounds(!showAllRounds)}
                  activeOpacity={0.7}
                >
                  <Text style={s.showMoreText}>
                    {showAllRounds ? 'Show less' : `See all ${reversedRounds.length} rounds`}
                  </Text>
                  <IconSymbol
                    name={showAllRounds ? 'chevron.up' : 'chevron.down'}
                    size={10}
                    color={Colors.textMuted}
                  />
                </TouchableOpacity>
              )}
            </View>
          );
        })()}

        {/* Training history */}
        {trainingSessions.length > 0 && (() => {
          const visible = showAllTraining ? trainingSessions : trainingSessions.slice(0, 3);
          return (
            <View style={[s.roundsCard, { marginTop: Spacing.md }]}>
              <TouchableOpacity
                style={s.roundsHeader}
                activeOpacity={0.7}
                onPress={() => setShowAllTraining(!showAllTraining)}
              >
                <Text style={s.roundsTitle}>TRAINING HISTORY</Text>
                <View style={s.roundsHeaderRight}>
                  <Text style={s.roundsCount}>Last {visible.length}</Text>
                  <IconSymbol name={showAllTraining ? 'chevron.up' : 'chevron.down'} size={12} color={Colors.textMuted} />
                </View>
              </TouchableOpacity>
              {(() => {
                // Build lookups: training_session_id → training score (0-100), → round_id
                const sessionScoreMap = new Map<string, number>();
                const sessionRoundIdMap = new Map<string, string>();
                rounds.forEach((r) => {
                  if (r.training_session_id && r.status === 'completed') {
                    sessionRoundIdMap.set(r.training_session_id, r.id);
                    if (r.analysis) {
                      const ts = trainingSessions.find((t) => t.id === r.training_session_id);
                      if (ts && ts.mode !== 'cardio') {
                        const result = calculateTrainingScore(r.analysis, ts.mode as TrainingMode);
                        if (result) {
                          sessionScoreMap.set(r.training_session_id, result.score);
                        }
                      }
                    }
                  }
                });

                return visible.map((ts, idx) => {
                  const modeColor = MODE_COLORS[ts.mode] || Colors.accent;
                  const modeLabel = MODE_LABELS[ts.mode] || ts.mode;
                  const date = new Date(ts.created_at);
                  const dateStr = date.toLocaleDateString([], { month: 'short', day: 'numeric' });
                  const mins = Math.floor(ts.duration_seconds / 60);
                  const secs = ts.duration_seconds % 60;
                  const durationStr = `${mins}:${secs.toString().padStart(2, '0')}`;
                  const trainingScore = sessionScoreMap.get(ts.id);
                  const hasScore = trainingScore != null;
                  const linkedRoundId = sessionRoundIdMap.get(ts.id);

                  return (
                    <TouchableOpacity
                      key={ts.id}
                      style={[s.roundRow, idx < visible.length - 1 && s.roundRowBorder]}
                      activeOpacity={0.7}
                      onPress={() => {
                        if (ts.mode === 'cardio') {
                          router.push({ pathname: '/train/cardio-summary', params: { sessionId: ts.id } });
                        } else if (linkedRoundId) {
                          router.push(`/analyze/training/${linkedRoundId}`);
                        }
                      }}
                    >
                      <View style={s.roundLeft}>
                        <View style={[s.trainingDot, { backgroundColor: modeColor }]} />
                        <View>
                          <View style={s.roundTypeRow}>
                            <View style={[s.roundTypeBadge, { borderColor: modeColor + '25' }]}>
                              <Text style={s.roundType}>{ts.mode.toUpperCase()}</Text>
                            </View>
                            <Text style={s.roundDate}>{dateStr}</Text>
                          </View>
                          <Text style={s.trainingSubtext}>
                            {modeLabel} · {durationStr}
                            {ts.difficulty > 1 ? ` · Lvl ${ts.difficulty}` : ''}
                            {ts.activity_type ? ` · ${ts.activity_type.replace('_', ' ')}` : ''}
                          </Text>
                        </View>
                      </View>
                      <View style={s.roundRight}>
                        {hasScore ? (
                          <>
                            <Text style={[s.roundRating, { color: modeColor }]}>{trainingScore}</Text>
                            <Text style={s.trainingScoreLabel}>/99</Text>
                          </>
                        ) : (
                          <Text style={[s.trainingDuration, { color: modeColor }]}>{durationStr}</Text>
                        )}
                      </View>
                    </TouchableOpacity>
                  );
                });
              })()}
              {trainingSessions.length > 3 && (
                <TouchableOpacity
                  style={s.showMoreButton}
                  onPress={() => setShowAllTraining(!showAllTraining)}
                  activeOpacity={0.7}
                >
                  <Text style={s.showMoreText}>
                    {showAllTraining ? 'Show less' : `See all ${trainingSessions.length} sessions`}
                  </Text>
                  <IconSymbol
                    name={showAllTraining ? 'chevron.up' : 'chevron.down'}
                    size={10}
                    color={Colors.textMuted}
                  />
                </TouchableOpacity>
              )}
            </View>
          );
        })()}

        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 0.5,
    borderBottomColor: Colors.border,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
  },
  scroll: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },

  // Hero
  heroRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  heroRating: {
    fontSize: 48,
    fontWeight: '900',
    letterSpacing: -2,
  },
  heroTier: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 2,
    marginTop: 2,
  },
  trendBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  trendText: {
    fontSize: 13,
    fontWeight: '700',
  },

  // Chart
  chartCard: {
    backgroundColor: Glass.bg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: 16,
    marginBottom: Spacing.md,
  },
  tierLegend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 12,
    paddingLeft: 4,
  },
  tierLegendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  tierLegendDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  tierLegendLabel: {
    fontSize: 10,
    fontWeight: '700',
  },
  tierLegendRange: {
    fontSize: 9,
    color: Colors.textMuted,
  },

  // Stats
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: Spacing.md,
  },
  statBox: {
    width: '30%',
    flexGrow: 1,
    backgroundColor: Glass.bg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Glass.border,
    paddingVertical: 14,
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 22,
    fontWeight: '900',
    color: Colors.text,
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.textMuted,
    letterSpacing: 0.5,
    marginTop: 2,
  },

  // Rounds
  roundsCard: {
    backgroundColor: Glass.bg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: 16,
  },
  roundsHeader: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    marginBottom: 12,
  },
  roundsHeaderRight: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
  },
  roundsCount: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  roundsTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 3,
    marginBottom: 0,
  },
  showMoreButton: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 6,
    paddingTop: 12,
    borderTopWidth: 0.5,
    borderTopColor: 'rgba(255,255,255,0.05)',
    marginTop: 4,
  },
  showMoreText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  roundRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  roundRowBorder: {
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  roundLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  roundIndex: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
    width: 24,
  },
  roundTypeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  roundTypeBadge: {
    backgroundColor: Glass.bgLight,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  roundType: {
    fontSize: 8,
    fontWeight: '800',
    color: Colors.textSecondary,
    letterSpacing: 0.8,
  },
  roundDate: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.textMuted,
  },
  roundRight: {
    alignItems: 'flex-end',
  },
  roundRating: {
    fontSize: 18,
    fontWeight: '900',
  },
  roundDelta: {
    fontSize: 11,
    fontWeight: '700',
    marginTop: 1,
  },
  trainingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  trainingSubtext: {
    fontSize: 11,
    fontWeight: '500',
    color: Colors.textMuted,
    marginTop: 3,
  },
  trainingDuration: {
    fontSize: 16,
    fontWeight: '800',
  },
  trainingScoreLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textMuted,
    marginTop: 1,
  },
});
