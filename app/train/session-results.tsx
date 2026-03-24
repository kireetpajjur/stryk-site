import { useEffect, useState, useMemo, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, TouchableOpacity } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Spacing, BorderRadius, Glass, GroupColors } from '@/constants/theme';
import { Button } from '@/components/ui/button';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { FlameIcon } from '@/components/ui/flame-icon';
import { useFighterRating } from '@/hooks/use-fighter-rating';
import { getPreSessionSnapshot, PreSessionSnapshot } from '@/hooks/use-training-sessions';
import { useAuth } from '@/hooks/use-auth';
import { useRounds } from '@/hooks/use-rounds';
import { useTrainingRound } from '@/hooks/use-training-round';
import { supabase } from '@/lib/supabase';
import { calculateCareerRating, getRatingTier, calculateCardioScore } from '@/lib/rating';
import { getMetricGrade } from '@/lib/scoring';
import { GROUP_LABELS } from '@/lib/scoring';
import { GroupBreakdown, TrainingMode } from '@/lib/types';
import { useRankNotification } from '@/contexts/rank-notification-context';
import { getTechniqueById } from '@/constants/technique-details';

const ACTIVITY_LABELS: Record<string, string> = {
  jump_rope: 'Jump Rope',
  shadow_boxing: 'Shadow Boxing',
  running: 'Running',
  treadmill: 'Treadmill',
  cycling: 'Cycling',
  burpees: 'Burpees',
  other: 'Other',
};

const MODE_LABELS: Record<string, string> = {
  combo: 'Guided Combos',
  tempo: 'Tempo Round',
  defense: 'Defense Drill',
  cardio: 'Cardio',
  sparring: 'AI Sparring',
};

const MODE_ICONS: Record<string, string> = {
  combo: 'flame.fill',
  tempo: 'bolt.fill',
  defense: 'shield.fill',
  cardio: 'heart.fill',
  sparring: 'person.2.fill',
};

const MODE_COLORS: Record<string, string> = {
  combo: GroupColors.offense,
  tempo: Colors.gold,
  defense: GroupColors.defense,
  cardio: GroupColors.conditioning,
  sparring: '#AF52DE',
};

const MODE_PRIMARY_GROUP: Record<string, keyof GroupBreakdown> = {
  combo: 'offense',
  tempo: 'conditioning',
  defense: 'defense',
  cardio: 'conditioning',
  sparring: 'defense',
};

const RATING_LABELS: Record<string, string> = {
  combo: 'Combo Offense',
  tempo: 'Tempo Endurance',
  defense: 'Defense Drill',
  cardio: 'Cardio Conditioning',
  sparring: 'Defense Rating',
};

const RATING_EXPLANATIONS: Record<string, string> = {
  combo: 'Improves with each guided combo session. Higher difficulty combos give bigger gains.',
  tempo: 'Improves with each tempo round. Longer sustained output gives bigger gains.',
  defense: 'Improves with each defense drill. Counter-punching also builds offense, and the physical demand boosts conditioning.',
  cardio: 'Improves with each cardio session. Boxing-relevant activities and longer duration give bigger gains.',
  sparring: 'Sparring improves both defense and offense ratings simultaneously. Your defense rating (shown) and combo offense rating both increase at 70% of normal session gain.',
};

export default function SessionResultsScreen() {
  const router = useRouter();
  const { session } = useAuth();
  const { rounds } = useRounds();
  const { careerRating, breakdown, refresh: refreshRating } = useFighterRating();
  const { checkForRankUp } = useRankNotification();

  const params = useLocalSearchParams<{
    mode: string;
    duration: string;
    sessionId: string;
    promptCount?: string;
    activityType?: string;
    comboCount?: string;
    comboNames?: string;
    level?: string;
    numRounds?: string;
    numPhases?: string;
    defenseCount?: string;
    counterCount?: string;
    cycleCount?: string;
    earlyStop?: string;
  }>();

  const mode = params.mode || 'combo';
  const duration = parseInt(params.duration || '120', 10);
  const earlyStop = params.earlyStop === 'true';
  const promptCount = parseInt(params.promptCount || '0', 10);
  const activityType = params.activityType || '';
  const comboCount = parseInt(params.comboCount || '0', 10);
  const comboNames = params.comboNames ? JSON.parse(params.comboNames) as string[] : [];
  const level = params.level ? parseInt(params.level, 10) : null;
  const numRounds = params.numRounds ? parseInt(params.numRounds, 10) : null;
  const numPhases = params.numPhases ? parseInt(params.numPhases, 10) : null;
  const sparringDefenseCount = parseInt(params.defenseCount || '0', 10);
  const sparringCounterCount = parseInt(params.counterCount || '0', 10);
  const sparringCycleCount = parseInt(params.cycleCount || '0', 10);
  const modeColor = MODE_COLORS[mode] || Colors.accent;
  const primaryGroup = MODE_PRIMARY_GROUP[mode] || 'offense';

  // Training round analysis state (polls for round linked to this session)
  const trainingRoundState = useTrainingRound(
    params.sessionId,
    mode as TrainingMode,
  );

  const minutes = Math.floor(duration / 60);
  const seconds = duration % 60;
  const durationStr = `${minutes}:${seconds.toString().padStart(2, '0')}`;

  const snapshotRef = useRef<PreSessionSnapshot | null>(getPreSessionSnapshot());
  const [modeRating, setModeRating] = useState<number | null>(null);
  const [phase, setPhase] = useState<'loading' | 'results'>('loading');
  const [combosExpanded, setCombosExpanded] = useState(false);
  const rankCheckDoneRef = useRef(false);
  const hasRefreshedAfterModeRef = useRef(false);

  // Delay initial refresh slightly so createSession's DB write has propagated
  useEffect(() => {
    const timer = setTimeout(() => refreshRating(), 600);
    return () => clearTimeout(timer);
  }, [refreshRating]);

  // Re-refresh career rating after modeRating loads to ensure consistency
  useEffect(() => {
    if (modeRating !== null && !hasRefreshedAfterModeRef.current) {
      hasRefreshedAfterModeRef.current = true;
      const timer = setTimeout(() => refreshRating(), 500);
      return () => clearTimeout(timer);
    }
  }, [modeRating, refreshRating]);

  // Transition from loading to results once ratings are ready AND analysis is done
  // For cardio: wait for ratings to reflect the updated progressive values (modeRating != beforeModeRating)
  // For other modes: also wait for training round analysis to finish
  useEffect(() => {
    if (phase !== 'loading') return;
    const ratingsReady = modeRating !== null && careerRating > 0;
    if (!ratingsReady) return;

    if (mode === 'cardio') {
      // Wait until the refreshed ratings show the updated values from createSession
      const snap = snapshotRef.current;
      const beforeMode = snap ? Math.round((snap.cardioConditioningRating) * 10) / 10 : null;
      const ratingsUpdated = beforeMode === null || modeRating !== beforeMode;
      if (ratingsUpdated) {
        setPhase('results');
      }
    } else {
      const analysisStatus = trainingRoundState.status;
      if (analysisStatus === 'completed' || analysisStatus === 'failed' || analysisStatus === 'none') {
        setPhase('results');
      }
    }
  }, [phase, modeRating, careerRating, mode, trainingRoundState.status]);

  // Fallback: if analysis/ratings take too long, show results anyway
  // 90s for modes with video analysis, 10s for cardio (just waiting for DB propagation)
  useEffect(() => {
    const timeout = mode === 'cardio' ? 10000 : 90000;
    const timer = setTimeout(() => {
      if (phase === 'loading') setPhase('results');
    }, timeout);
    return () => clearTimeout(timer);
  }, [mode]);

  // Fetch mode-specific progressive rating from DB
  // Delay slightly to ensure createSession's DB write has propagated,
  // then poll briefly until the value differs from the snapshot (proving the update landed)
  useEffect(() => {
    if (!session?.user.id) return;
    const ratingColumn: Record<string, string> = {
      combo: 'combo_offense_rating',
      tempo: 'tempo_endurance_rating',
      defense: 'defense_drill_rating',
      cardio: 'cardio_conditioning_rating',
      sparring: 'defense_drill_rating',
    };
    const col = ratingColumn[mode];
    if (!col) return;

    let cancelled = false;
    const snap = snapshotRef.current;
    const snapKey = mode === 'cardio' ? snap?.cardioConditioningRating
      : mode === 'combo' ? snap?.comboOffenseRating
      : mode === 'tempo' ? snap?.tempoEnduranceRating
      : snap?.defenseDrillRating;
    const snapRounded = snapKey != null ? Math.round(snapKey * 10) / 10 : null;

    const fetchRating = async () => {
      const { data } = await supabase
        .from('profiles')
        .select(col)
        .eq('user_id', session.user.id)
        .single();
      if (cancelled) return;
      if (data?.[col as keyof typeof data] != null) {
        const value = Math.round((data as any)[col] * 10) / 10;
        setModeRating(value);
        // If value still matches snapshot, retry once after a delay
        if (value === snapRounded && !retried) {
          retried = true;
          setTimeout(fetchRating, 800);
        }
      }
    };

    let retried = false;
    // Initial delay to let DB write propagate
    const timer = setTimeout(fetchRating, 500);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [session?.user.id, mode]);

  // Before scores from snapshot
  const beforeScores = useMemo(() => {
    const snap = snapshotRef.current;
    if (!snap) return null;
    const { rating, breakdown: bd } = calculateCareerRating(
      rounds, snap.defenseDrillRating, snap.cardioConditioningRating,
      snap.comboOffenseRating, snap.tempoEnduranceRating,
    );
    return { rating, groups: bd.groups };
  }, [rounds]);

  const beforeModeRating = useMemo(() => {
    const snap = snapshotRef.current;
    if (!snap) return null;
    const map: Record<string, number> = {
      combo: snap.comboOffenseRating,
      tempo: snap.tempoEnduranceRating,
      defense: snap.defenseDrillRating,
      cardio: snap.cardioConditioningRating,
      sparring: snap.defenseDrillRating,
    };
    return Math.round((map[mode] ?? 50) * 10) / 10;
  }, [mode]);

  // Check for rank up after fighter score refreshes
  useEffect(() => {
    if (rankCheckDoneRef.current) return;
    if (!beforeScores || careerRating === 0) return;
    rankCheckDoneRef.current = true;
    checkForRankUp(beforeScores.rating, careerRating);
  }, [careerRating, beforeScores, checkForRankUp]);

  const tier = getRatingTier(careerRating);
  const fighterDelta = beforeScores ? careerRating - beforeScores.rating : null;
  const groupDeltas = beforeScores ? {
    offense: Math.round(breakdown.groups.offense - beforeScores.groups.offense),
    defense: Math.round(breakdown.groups.defense - beforeScores.groups.defense),
    conditioning: Math.round(breakdown.groups.conditioning - beforeScores.groups.conditioning),
  } : null;
  const ratingDelta = (modeRating !== null && beforeModeRating !== null)
    ? Math.round((modeRating - beforeModeRating) * 10) / 10
    : null;

  // Loading phase — show centered spinner
  if (phase === 'loading') {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <View style={styles.loadingContainer}>
          <View style={[styles.iconCircle, { backgroundColor: modeColor + '18' }]}>
            <IconSymbol name={MODE_ICONS[mode] as any} size={28} color={modeColor} />
          </View>
          <ActivityIndicator size="large" color={modeColor} style={{ marginTop: 24 }} />
          <Text style={styles.loadingText}>Analyzing your session...</Text>
          <Text style={styles.loadingSubtext}>This usually takes 30-60 seconds</Text>
          <View style={[styles.modeBadge, { backgroundColor: modeColor + '18', marginTop: 8 }]}>
            <Text style={[styles.modeLabel, { color: modeColor }]}>{MODE_LABELS[mode] || mode}</Text>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View style={[styles.iconCircle, { backgroundColor: modeColor + '18' }]}>
            <IconSymbol name={MODE_ICONS[mode] as any} size={28} color={modeColor} />
          </View>
          <Text style={styles.completeText}>Session Complete</Text>
          <View style={[styles.modeBadge, { backgroundColor: modeColor + '18' }]}>
            <Text style={[styles.modeLabel, { color: modeColor }]}>
              {MODE_LABELS[mode] || mode}
            </Text>
          </View>
        </View>

        {/* Early Stop Note */}
        {earlyStop && (
          <View style={styles.earlyStopNote}>
            <IconSymbol name="exclamationmark.circle" size={14} color={Colors.gold} />
            <Text style={styles.earlyStopText}>
              You ended this session early — scores reflect the shortened duration.
            </Text>
          </View>
        )}

        {/* Session Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{durationStr}</Text>
            <Text style={styles.statLabel}>DURATION</Text>
          </View>
          {mode === 'combo' && comboCount > 0 && (
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{comboCount}</Text>
              <Text style={styles.statLabel}>COMBOS</Text>
            </View>
          )}
          {mode === 'combo' && (
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{numRounds ?? 3}</Text>
              <Text style={styles.statLabel}>ROUNDS</Text>
            </View>
          )}
          {mode === 'sparring' && sparringCycleCount > 0 && (
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{sparringCycleCount}</Text>
              <Text style={styles.statLabel}>ATTACKS</Text>
            </View>
          )}
          {mode === 'sparring' && (
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{numRounds ?? 2}</Text>
              <Text style={styles.statLabel}>ROUNDS</Text>
            </View>
          )}
          {mode === 'defense' && promptCount > 0 && (
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{promptCount}</Text>
              <Text style={styles.statLabel}>DRILLS</Text>
            </View>
          )}
          {mode === 'defense' && (
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{numPhases ?? 3}</Text>
              <Text style={styles.statLabel}>PHASES</Text>
            </View>
          )}
          {mode === 'tempo' && (
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{numPhases ?? 4}</Text>
              <Text style={styles.statLabel}>PHASES</Text>
            </View>
          )}
          {mode === 'cardio' && activityType && (
            <View style={styles.statBox}>
              <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
                {ACTIVITY_LABELS[activityType] || activityType}
              </Text>
              <Text style={styles.statLabel}>ACTIVITY</Text>
            </View>
          )}
          {level != null && mode !== 'cardio' && (
            <View style={styles.statBox}>
              <Text style={[styles.statValue, { color: modeColor }]}>{level}</Text>
              <Text style={styles.statLabel}>LEVEL</Text>
            </View>
          )}
        </View>

        {/* Mode-Specific Performance */}
        {mode === 'combo' && comboNames.length > 0 && (
          <View style={styles.card}>
            <TouchableOpacity
              style={styles.comboHeader}
              onPress={() => setCombosExpanded(!combosExpanded)}
              activeOpacity={0.7}
            >
              <View style={styles.comboHeaderLeft}>
                <Text style={[styles.sectionLabel, { marginBottom: 0 }]}>COMBOS CALLED</Text>
                <View style={styles.comboCountBadge}>
                  <Text style={styles.comboCountText}>{comboNames.length}</Text>
                </View>
              </View>
              <IconSymbol
                name={combosExpanded ? 'chevron.up' : 'chevron.down'}
                size={14}
                color={Colors.textMuted}
              />
            </TouchableOpacity>
            {combosExpanded && (
              <>
                <View style={styles.comboListCompact}>
                  {comboNames.map((name, i) => (
                    <View key={i} style={styles.comboChipCompact}>
                      <Text style={styles.comboChipTextCompact}>{name}</Text>
                    </View>
                  ))}
                </View>
                <Text style={styles.noteText}>
                  Each combo you execute builds muscle memory and improves your offense rating.
                </Text>
              </>
            )}
          </View>
        )}

        {mode === 'defense' && (
          <View style={styles.card}>
            <Text style={styles.sectionLabel}>DRILL PERFORMANCE</Text>
            <Text style={styles.drillSummary}>
              You completed <Text style={styles.highlight}>{promptCount} drills</Text> across {numPhases ?? 3} phases
              {(numPhases ?? 3) >= 3
                ? ': Head Movement, Defense + Counter, and Footwork + Defense'
                : ': Head Movement and Defense + Counter'
              }.
            </Text>
            <Text style={styles.noteText}>
              Each drill you react to sharpens your defensive reflexes and improves your defense rating.
            </Text>
          </View>
        )}

        {mode === 'tempo' && (
          <View style={styles.card}>
            <Text style={styles.sectionLabel}>TEMPO PERFORMANCE</Text>
            <Text style={styles.drillSummary}>
              You completed all <Text style={styles.highlight}>{numPhases ?? 4} phases</Text> over {durationStr}.
            </Text>
            <Text style={styles.noteText}>
              Maintaining pace through all phases builds your endurance and conditioning rating.
            </Text>
          </View>
        )}

        {mode === 'cardio' && (
          <View style={styles.card}>
            <Text style={styles.sectionLabel}>CARDIO SESSION</Text>
            <Text style={styles.drillSummary}>
              You logged <Text style={styles.highlight}>{durationStr}</Text> of {ACTIVITY_LABELS[activityType] || activityType || 'cardio'}.
            </Text>
            {activityType && duration > 0 && (() => {
              const cardioResult = calculateCardioScore(activityType as any, duration);
              const scoreColor = cardioResult.score >= 70 ? '#34C759' : cardioResult.score >= 45 ? Colors.gold : Colors.accent;
              return (
                <View style={styles.cardioScoreRow}>
                  <Text style={styles.cardioScoreLabel}>Session Score</Text>
                  <Text style={[styles.cardioScoreValue, { color: scoreColor }]}>{cardioResult.score}</Text>
                  <Text style={styles.cardioScoreGrade}>{getMetricGrade(cardioResult.score)}</Text>
                </View>
              );
            })()}
            <Text style={styles.noteText}>
              Regular cardio builds your overall conditioning. Boxing-relevant activities like jump rope and shadow boxing give bigger gains.
            </Text>
          </View>
        )}

        {mode === 'sparring' && (
          <View style={styles.card}>
            <Text style={styles.sectionLabel}>SPARRING PERFORMANCE</Text>
            <Text style={styles.drillSummary}>
              You completed a <Text style={styles.highlight}>{durationStr}</Text> sparring session.
            </Text>
            <View style={styles.sparringStatsRow}>
              <View style={styles.sparringStat}>
                <Text style={[styles.sparringStatValue, { color: '#007AFF' }]}>{sparringDefenseCount}</Text>
                <Text style={styles.sparringStatLabel}>Defended</Text>
              </View>
              <View style={styles.sparringStat}>
                <Text style={[styles.sparringStatValue, { color: '#AF52DE' }]}>{sparringCounterCount}</Text>
                <Text style={styles.sparringStatLabel}>Countered</Text>
              </View>
              <View style={styles.sparringStat}>
                <Text style={styles.sparringStatValue}>{sparringCycleCount}</Text>
                <Text style={styles.sparringStatLabel}>Cycles</Text>
              </View>
            </View>
            <Text style={styles.noteText}>
              Sparring improves both your defense and offense simultaneously. Each defend-and-counter cycle builds real fight skills.
            </Text>
          </View>
        )}

        {/* Rating Change */}
        {modeRating !== null && (
          <View style={styles.card}>
            <Text style={styles.sectionLabel}>WHAT IMPROVED</Text>
            <View style={styles.ratingChangeRow}>
              <View style={styles.ratingChangeLeft}>
                <Text style={styles.ratingChangeName}>{RATING_LABELS[mode]}</Text>
                <View style={styles.ratingNumbers}>
                  {beforeModeRating !== null && (
                    <Text style={styles.beforeValue}>{beforeModeRating}</Text>
                  )}
                  {beforeModeRating !== null && (
                    <IconSymbol name="arrow.right" size={12} color={Colors.textMuted} />
                  )}
                  <Text style={[styles.afterValue, { color: modeColor }]}>{modeRating}</Text>
                </View>
              </View>
              {ratingDelta !== null && ratingDelta !== 0 && (
                <View style={[styles.deltaBadge, {
                  backgroundColor: ratingDelta > 0 ? 'rgba(52,199,89,0.12)' : 'rgba(255,59,48,0.12)',
                }]}>
                  <Text style={[styles.deltaBadgeText, {
                    color: ratingDelta > 0 ? '#34C759' : '#FF3B30',
                  }]}>
                    {ratingDelta > 0 ? '+' : ''}{ratingDelta}
                  </Text>
                </View>
              )}
            </View>
            <View style={styles.ratingTrack}>
              <View style={[styles.ratingFill, { width: `${Math.min(modeRating, 100)}%`, backgroundColor: modeColor }]} />
            </View>
            <Text style={styles.noteText}>{RATING_EXPLANATIONS[mode]}</Text>
          </View>
        )}

        {/* Fighter Score */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>FIGHTER SCORE</Text>
          <View style={styles.fighterRow}>
            <Text style={[styles.fighterValue, { color: tier.color }]}>{careerRating}</Text>
            {fighterDelta !== null && fighterDelta !== 0 && (
              <View style={[styles.deltaBadge, {
                backgroundColor: fighterDelta > 0 ? 'rgba(52,199,89,0.12)' : 'rgba(255,59,48,0.12)',
              }]}>
                <Text style={[styles.deltaBadgeText, {
                  color: fighterDelta > 0 ? '#34C759' : '#FF3B30',
                }]}>
                  {fighterDelta > 0 ? '+' : ''}{fighterDelta}
                </Text>
              </View>
            )}
            <Text style={[styles.tierLabel, { color: tier.color }]}>{tier.label}</Text>
          </View>

          {/* Group bars */}
          {(['offense', 'defense', 'conditioning'] as (keyof GroupBreakdown)[]).map((key) => {
            const isPrimary = key === primaryGroup;
            const delta = groupDeltas?.[key] ?? 0;
            const groupColor = key === 'offense' ? GroupColors.offense : key === 'defense' ? GroupColors.defense : GroupColors.conditioning;

            return (
              <View key={key} style={styles.groupRow}>
                <View style={styles.groupLabelRow}>
                  <View style={styles.groupNameRow}>
                    <View style={[styles.groupDot, { backgroundColor: groupColor }]} />
                    <Text style={[styles.groupLabel, isPrimary && { color: Colors.text, fontWeight: '700' }]}>
                      {GROUP_LABELS[key]}
                    </Text>
                    {isPrimary && (
                      <View style={[styles.primaryBadge, { backgroundColor: groupColor + '18' }]}>
                        <Text style={[styles.primaryBadgeText, { color: groupColor }]}>PRIMARY</Text>
                      </View>
                    )}
                  </View>
                  <View style={styles.groupScoreRow}>
                    <Text style={styles.groupScoreValue}>{Math.round(breakdown.groups[key])}</Text>
                    {delta !== 0 && (
                      <Text style={[styles.smallDelta, { color: delta > 0 ? '#34C759' : '#FF3B30' }]}>
                        {delta > 0 ? '+' : ''}{delta}
                      </Text>
                    )}
                  </View>
                </View>
                <View style={styles.groupTrack}>
                  <View style={[styles.groupFill, {
                    width: `${Math.min(breakdown.groups[key], 100)}%`,
                    backgroundColor: isPrimary ? groupColor : 'rgba(255,255,255,0.2)',
                  }]} />
                </View>
              </View>
            );
          })}
        </View>

        {/* Training Analysis — inline results */}
        {mode !== 'cardio' && trainingRoundState.status === 'completed' && trainingRoundState.trainingScore && (
          <View style={styles.card}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <FlameIcon size={16} />
              <Text style={[styles.sectionLabel, { marginBottom: 0 }]}>TRAINING ANALYSIS</Text>
            </View>

            {/* Score + Grade */}
            <View style={styles.trainingScoreRow}>
              <Text style={[styles.trainingScoreValue, { color: modeColor }]}>
                {trainingRoundState.trainingScore.score}
              </Text>
              <Text style={styles.trainingScoreSuffix}>/100</Text>
              <View style={[styles.gradeBadge, { backgroundColor: modeColor + '18' }]}>
                <Text style={[styles.gradeBadgeText, { color: modeColor }]}>
                  {getMetricGrade(trainingRoundState.trainingScore.score)}
                </Text>
              </View>
            </View>

            {/* Metric Bars */}
            {trainingRoundState.trainingScore.metrics.map((metric) => (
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

            {/* Judge Summary */}
            {trainingRoundState.trainingScore.judgeSummary && (
              <Text style={styles.judgeSummary}>
                {trainingRoundState.trainingScore.judgeSummary}
              </Text>
            )}

            {/* Strength Highlight */}
            {trainingRoundState.round.analysis?.strengths?.[0] && (
              <View style={styles.strengthHighlight}>
                <View style={styles.strengthHighlightIcon}>
                  <IconSymbol name="checkmark" size={12} color="#34C759" />
                </View>
                <Text style={styles.strengthHighlightText}>
                  {trainingRoundState.round.analysis.strengths[0]}
                </Text>
              </View>
            )}

            {/* Drill Recommendations */}
            {trainingRoundState.round.analysis?.drill_recommendations &&
              trainingRoundState.round.analysis.drill_recommendations.length > 0 && (
              <View style={styles.drillLinksSection}>
                {trainingRoundState.round.analysis.drill_recommendations.slice(0, 2).map((id) => {
                  const technique = getTechniqueById(id);
                  if (!technique) return null;
                  return (
                    <TouchableOpacity
                      key={id}
                      style={styles.drillLinkRow}
                      onPress={() => router.push(`/train/technique/${id}` as any)}
                      activeOpacity={0.7}
                    >
                      <View style={styles.drillLinkIcon}>
                        <IconSymbol name="book.fill" size={11} color={modeColor} />
                      </View>
                      <Text style={styles.drillLinkText}>{technique.title}</Text>
                      <IconSymbol name="chevron.right" size={11} color={Colors.textMuted} />
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>
        )}
        {mode !== 'cardio' && trainingRoundState.status === 'completed' && !trainingRoundState.trainingScore && (
          <View style={styles.uploadNote}>
            <IconSymbol name="checkmark.circle" size={14} color={Colors.success} />
            <Text style={styles.uploadNoteText}>
              Video analyzed. Your progressive rating was applied.
            </Text>
          </View>
        )}
        {mode !== 'cardio' && trainingRoundState.status === 'failed' && (
          <View style={styles.uploadNote}>
            <IconSymbol name="exclamationmark.triangle" size={14} color={Colors.gold} />
            <Text style={styles.uploadNoteText}>
              Video analysis failed, but your progressive rating was still applied.
            </Text>
          </View>
        )}
        {mode !== 'cardio' && trainingRoundState.status === 'none' && (
          <View style={styles.uploadNote}>
            <IconSymbol name="icloud.and.arrow.up" size={14} color={Colors.textMuted} />
            <Text style={styles.uploadNoteText}>
              Your video is uploading in the background. Check the Analyze tab later for your full video breakdown.
            </Text>
          </View>
        )}

        {/* Action */}
        <Button
          title="Back to Training"
          onPress={() => router.replace('/(tabs)/train')}
          variant="primary"
          style={{ marginTop: Spacing.md }}
        />

        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 8,
  },
  loadingSubtext: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  header: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
    gap: 12,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  completeText: {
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

  // Stats row
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 14,
    backgroundColor: Glass.bg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Glass.border,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
  },
  statLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: Colors.textMuted,
    letterSpacing: 2,
    marginTop: 2,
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
    marginBottom: 12,
  },

  // Early stop note
  earlyStopNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,204,0,0.08)',
    borderRadius: 12,
    padding: 12,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(255,204,0,0.15)',
  },
  earlyStopText: {
    flex: 1,
    fontSize: 13,
    color: Colors.gold,
    lineHeight: 18,
    fontWeight: '600',
  },

  // Combo list (collapsible)
  comboHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  comboHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  comboCountBadge: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  comboCountText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.textSecondary,
  },
  comboListCompact: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginTop: 10,
    marginBottom: 10,
  },
  comboChipCompact: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  comboChipTextCompact: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
  },

  // Drill summary
  drillSummary: {
    fontSize: 15,
    lineHeight: 22,
    color: Colors.textSecondary,
    marginBottom: 10,
  },
  highlight: {
    color: Colors.text,
    fontWeight: '800',
  },

  noteText: {
    fontSize: 13,
    color: Colors.textMuted,
    lineHeight: 18,
  },
  cardioScoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginVertical: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  cardioScoreLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
    flex: 1,
  },
  cardioScoreValue: {
    fontSize: 28,
    fontWeight: '900',
  },
  cardioScoreGrade: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
  },

  // Rating change
  ratingChangeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  ratingChangeLeft: {
    gap: 4,
  },
  ratingChangeName: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  ratingNumbers: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  beforeValue: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  afterValue: {
    fontSize: 20,
    fontWeight: '900',
  },
  ratingTrack: {
    height: 5,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: BorderRadius.full,
    overflow: 'hidden',
    marginBottom: 10,
  },
  ratingFill: {
    height: '100%',
    borderRadius: BorderRadius.full,
  },

  // Fighter score
  fighterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
  },
  fighterValue: {
    fontSize: 40,
    fontWeight: '900',
  },
  tierLabel: {
    fontSize: 13,
    fontWeight: '700',
  },

  // Deltas
  deltaBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
  },
  deltaBadgeText: {
    fontSize: 14,
    fontWeight: '800',
  },
  smallDelta: {
    fontSize: 13,
    fontWeight: '700',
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
    fontWeight: '500',
  },
  primaryBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    marginLeft: 4,
  },
  primaryBadgeText: {
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 1,
  },
  groupScoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  groupScoreValue: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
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

  // Upload note
  uploadNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: Glass.bg,
    borderRadius: 12,
    padding: 12,
    marginBottom: Spacing.sm,
  },
  uploadNoteText: {
    flex: 1,
    fontSize: 12,
    color: Colors.textMuted,
    lineHeight: 17,
  },

  // Training Analysis
  trainingScoreRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
    marginBottom: 16,
  },
  trainingScoreValue: {
    fontSize: 48,
    fontWeight: '900',
    letterSpacing: -2,
  },
  trainingScoreSuffix: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  gradeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
    marginLeft: 10,
  },
  gradeBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  metricRow: {
    marginBottom: 12,
  },
  metricLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  metricLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  metricValue: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.text,
  },
  metricTrack: {
    height: 5,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: BorderRadius.full,
    overflow: 'hidden',
  },
  metricFill: {
    height: '100%',
    borderRadius: BorderRadius.full,
  },
  judgeSummary: {
    fontSize: 13,
    color: Colors.textMuted,
    lineHeight: 18,
    marginTop: 8,
  },
  sparringStatsRow: {
    flexDirection: 'row',
    gap: 10,
    marginVertical: 12,
  },
  sparringStat: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  sparringStatValue: {
    fontSize: 22,
    fontWeight: '900',
    color: Colors.text,
  },
  sparringStatLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textMuted,
    marginTop: 2,
  },

  // Coaching highlight
  strengthHighlight: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginTop: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    backgroundColor: 'rgba(52,199,89,0.06)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(52,199,89,0.15)',
  },
  strengthHighlightIcon: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(52,199,89,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  strengthHighlightText: {
    flex: 1,
    fontSize: 13,
    color: 'rgba(255,255,255,0.75)',
    lineHeight: 19,
  },
  drillLinksSection: {
    marginTop: 10,
    gap: 6,
  },
  drillLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  drillLinkIcon: {
    width: 22,
    height: 22,
    borderRadius: 7,
    backgroundColor: 'rgba(255,59,48,0.10)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  drillLinkText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
  },
});
