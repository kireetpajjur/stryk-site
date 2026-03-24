import { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Spacing, Glass, BorderRadius, GroupColors } from '@/constants/theme';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { FlameIcon } from '@/components/ui/flame-icon';
import { useFighterRating } from '@/hooks/use-fighter-rating';
import { PreSessionSnapshot } from '@/hooks/use-training-sessions';
import { useAuth } from '@/hooks/use-auth';
import { useRounds } from '@/hooks/use-rounds';
import { useRankNotification } from '@/contexts/rank-notification-context';
import { supabase } from '@/lib/supabase';
import { calculateCareerRating, getRatingTier } from '@/lib/rating';
import { GROUP_LABELS } from '@/lib/scoring';
import { GroupBreakdown } from '@/lib/types';

const MODE_COLORS: Record<string, string> = {
  combo: Colors.accent,
  tempo: Colors.gold,
  defense: '#007AFF',
};

const MODE_ICONS: Record<string, { name: string; isFlame?: boolean }> = {
  combo: { name: 'flame.fill', isFlame: true },
  tempo: { name: 'bolt.fill' },
  defense: { name: 'shield.fill' },
};

const MODE_LABELS: Record<string, string> = {
  combo: 'Combos',
  tempo: 'Tempo',
  defense: 'Defense',
};

const RATING_LABELS: Record<string, string> = {
  combo: 'Combo Offense',
  tempo: 'Tempo Endurance',
  defense: 'Defense Drill',
};

const RATING_MODE_COLORS: Record<string, string> = {
  combo: GroupColors.offense,
  tempo: Colors.gold,
  defense: GroupColors.defense,
};

interface BlockResult {
  mode: string;
  duration: number;
  difficulty: number;
  sessionId: string | null;
}

function formatDuration(seconds: number): string {
  const min = Math.floor(seconds / 60);
  const sec = seconds % 60;
  if (min === 0) return `${sec}s`;
  return sec > 0 ? `${min}m ${sec}s` : `${min}m`;
}

export default function FullWorkoutResultsScreen() {
  const router = useRouter();
  const { session } = useAuth();
  const { rounds } = useRounds();
  const { careerRating, breakdown, refresh: refreshRating } = useFighterRating();
  const { checkForRankUp } = useRankNotification();

  const rankCheckDoneRef = useRef(false);

  const { blocksJson, totalTime, preSnapshotJson } = useLocalSearchParams<{
    blocksJson?: string;
    totalTime?: string;
    preSnapshotJson?: string;
  }>();

  const blocks: BlockResult[] = useMemo(() => {
    try { return blocksJson ? JSON.parse(blocksJson) : []; } catch { return []; }
  }, [blocksJson]);

  const preSnapshot: PreSessionSnapshot | null = useMemo(() => {
    try { return preSnapshotJson ? JSON.parse(preSnapshotJson) : null; } catch { return null; }
  }, [preSnapshotJson]);

  const totalSeconds = parseInt(totalTime || '0', 10);
  const totalBlockTime = blocks.reduce((sum, b) => sum + b.duration, 0);

  // Refresh fighter rating on mount to get post-workout values
  useEffect(() => { refreshRating(); }, [refreshRating]);

  // Fetch current mode ratings from DB (post-workout)
  const [modeRatings, setModeRatings] = useState<Record<string, number>>({});
  useEffect(() => {
    if (!session?.user.id) return;
    (async () => {
      const { data } = await supabase
        .from('profiles')
        .select('combo_offense_rating, tempo_endurance_rating, defense_drill_rating')
        .eq('user_id', session.user.id)
        .single();
      if (data) {
        setModeRatings({
          combo: Math.round((data.combo_offense_rating ?? 50) * 10) / 10,
          tempo: Math.round((data.tempo_endurance_rating ?? 50) * 10) / 10,
          defense: Math.round((data.defense_drill_rating ?? 50) * 10) / 10,
        });
      }
    })();
  }, [session?.user.id]);

  // Before scores from pre-workout snapshot
  const beforeScores = useMemo(() => {
    if (!preSnapshot) return null;
    const { rating, breakdown: bd } = calculateCareerRating(
      rounds, preSnapshot.defenseDrillRating, preSnapshot.cardioConditioningRating,
      preSnapshot.comboOffenseRating, preSnapshot.tempoEnduranceRating,
    );
    return { rating, groups: bd.groups };
  }, [rounds, preSnapshot]);

  const beforeModeRatings: Record<string, number> | null = useMemo(() => {
    if (!preSnapshot) return null;
    return {
      combo: Math.round(preSnapshot.comboOffenseRating * 10) / 10,
      tempo: Math.round(preSnapshot.tempoEnduranceRating * 10) / 10,
      defense: Math.round(preSnapshot.defenseDrillRating * 10) / 10,
    };
  }, [preSnapshot]);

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

  // Which modes were actually trained in this workout
  const trainedModes = useMemo(() => {
    const modes = new Set(blocks.map(b => b.mode));
    return ['combo', 'defense', 'tempo'].filter(m => modes.has(m));
  }, [blocks]);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <IconSymbol name="checkmark.circle.fill" size={48} color={Colors.success} />
          <Text style={styles.title}>Workout Complete!</Text>
          <Text style={styles.subtitle}>
            {blocks.length} blocks completed in {formatDuration(totalSeconds)}
          </Text>
        </View>

        {/* Summary stats */}
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{formatDuration(totalSeconds)}</Text>
            <Text style={styles.statLabel}>Total Time</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{blocks.length}</Text>
            <Text style={styles.statLabel}>Blocks</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{formatDuration(totalBlockTime)}</Text>
            <Text style={styles.statLabel}>Active Time</Text>
          </View>
        </View>

        {/* Block details */}
        <Text style={styles.sectionTitle}>BLOCKS COMPLETED</Text>
        <View style={styles.blocksCard}>
          {blocks.map((block, i) => {
            const color = MODE_COLORS[block.mode] || Colors.text;
            const icon = MODE_ICONS[block.mode];
            return (
              <View key={i} style={styles.blockRow}>
                <View style={[styles.blockIcon, { backgroundColor: color + '14' }]}>
                  {icon?.isFlame ? (
                    <FlameIcon size={16} />
                  ) : (
                    <IconSymbol name={(icon?.name || 'circle.fill') as any} size={16} color={color} />
                  )}
                </View>
                <View style={styles.blockInfo}>
                  <Text style={styles.blockName}>
                    {MODE_LABELS[block.mode] || block.mode}
                  </Text>
                  <Text style={styles.blockMeta}>
                    {formatDuration(block.duration)} · Lvl {block.difficulty}
                  </Text>
                </View>
                <IconSymbol name="checkmark" size={14} color={Colors.success} />
              </View>
            );
          })}
        </View>

        {/* What Improved — mode rating changes */}
        {trainedModes.length > 0 && Object.keys(modeRatings).length > 0 && (
          <>
            <Text style={styles.sectionTitle}>WHAT IMPROVED</Text>
            <View style={styles.card}>
              {trainedModes.map((mode) => {
                const afterRating = modeRatings[mode] ?? 50;
                const beforeRating = beforeModeRatings?.[mode] ?? null;
                const delta = beforeRating !== null
                  ? Math.round((afterRating - beforeRating) * 10) / 10
                  : null;
                const color = RATING_MODE_COLORS[mode] || Colors.textMuted;

                return (
                  <View key={mode} style={styles.ratingChangeRow}>
                    <View style={styles.ratingChangeLeft}>
                      <Text style={styles.ratingChangeName}>{RATING_LABELS[mode]}</Text>
                      <View style={styles.ratingNumbers}>
                        {beforeRating !== null && (
                          <>
                            <Text style={styles.beforeValue}>{beforeRating}</Text>
                            <IconSymbol name="arrow.right" size={12} color={Colors.textMuted} />
                          </>
                        )}
                        <Text style={[styles.afterValue, { color }]}>{afterRating}</Text>
                      </View>
                    </View>
                    {delta !== null && delta !== 0 && (
                      <View style={[styles.deltaBadge, {
                        backgroundColor: delta > 0 ? 'rgba(52,199,89,0.12)' : 'rgba(255,59,48,0.12)',
                      }]}>
                        <Text style={[styles.deltaBadgeText, {
                          color: delta > 0 ? '#34C759' : '#FF3B30',
                        }]}>
                          {delta > 0 ? '+' : ''}{delta}
                        </Text>
                      </View>
                    )}
                  </View>
                );
              })}
            </View>
          </>
        )}

        {/* Fighter Score */}
        <Text style={styles.sectionTitle}>FIGHTER SCORE</Text>
        <View style={styles.card}>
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
            const delta = groupDeltas?.[key] ?? 0;
            const groupColor = key === 'offense' ? GroupColors.offense : key === 'defense' ? GroupColors.defense : GroupColors.conditioning;

            return (
              <View key={key} style={styles.groupRow}>
                <View style={styles.groupLabelRow}>
                  <View style={styles.groupNameRow}>
                    <View style={[styles.groupDot, { backgroundColor: groupColor }]} />
                    <Text style={styles.groupLabel}>{GROUP_LABELS[key]}</Text>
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
                    backgroundColor: groupColor,
                  }]} />
                </View>
              </View>
            );
          })}
        </View>

        {/* Back button */}
        <TouchableOpacity
          style={styles.backButton}
          activeOpacity={0.8}
          onPress={() => router.replace('/(tabs)/train')}
        >
          <Text style={styles.backButtonText}>Back to Training</Text>
        </TouchableOpacity>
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
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  header: {
    alignItems: 'center',
    gap: 8,
    marginTop: Spacing.xl,
    marginBottom: Spacing.xl,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: Colors.text,
  },
  subtitle: {
    fontSize: 15,
    color: Colors.textSecondary,
  },
  statsRow: {
    flexDirection: 'row',
    backgroundColor: Glass.bg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: 16,
    marginBottom: Spacing.lg,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '900',
    color: Colors.text,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  statDivider: {
    width: 1,
    backgroundColor: Glass.border,
  },
  sectionTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 2,
    marginBottom: 8,
  },
  blocksCard: {
    backgroundColor: Glass.bg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: 12,
    gap: 8,
    marginBottom: Spacing.lg,
  },
  blockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
    paddingHorizontal: 8,
  },
  blockIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  blockInfo: {
    flex: 1,
    gap: 2,
  },
  blockName: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  blockMeta: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  // Card
  card: {
    backgroundColor: Glass.bg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
  },
  // Rating changes
  ratingChangeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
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
  backButton: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.accent,
    paddingVertical: 16,
    borderRadius: BorderRadius.lg,
  },
  backButtonText: {
    fontSize: 17,
    fontWeight: '800',
    color: '#fff',
  },
});
