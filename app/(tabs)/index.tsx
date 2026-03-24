import { useMemo, useState, useCallback, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Image,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { Colors, Spacing, BorderRadius, Glass, GroupColors } from '@/constants/theme';
import { useFighterRating } from '@/hooks/use-fighter-rating';
import { getRatingTier } from '@/lib/rating';
import { getTrainingPrescription } from '@/lib/scoring';
import { GroupBreakdown, DetailedBreakdown } from '@/lib/types';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { FlameIcon } from '@/components/ui/flame-icon';
import { useAuth } from '@/hooks/use-auth';
import { useRankNotification } from '@/contexts/rank-notification-context';
import { supabase } from '@/lib/supabase';
import { useWeeklySchedule } from '@/hooks/use-weekly-schedule';
import { WeeklyOverview } from '@/components/home/weekly-overview';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const GROUP_CONFIG: {
  key: keyof GroupBreakdown;
  label: string;
  color: string;
  subs: { key: keyof DetailedBreakdown; label: string }[];
}[] = [
  {
    key: 'offense', label: 'Offense', color: GroupColors.offense,
    subs: [
      { key: 'accuracy', label: 'Shot Selection' },
      { key: 'comboDepth', label: 'Combo Quality' },
    ],
  },
  {
    key: 'defense', label: 'Defense', color: GroupColors.defense,
    subs: [
      { key: 'headMovement', label: 'Defensive Awareness' },
      { key: 'footwork', label: 'Footwork & Positioning' },
    ],
  },
  {
    key: 'conditioning', label: 'Conditioning', color: GroupColors.conditioning,
    subs: [
      { key: 'endurance', label: 'Sustained Intensity' },
      { key: 'workRate', label: 'Activity Level' },
    ],
  },
];

export default function HomeScreen() {
  const router = useRouter();
  const { session } = useAuth();
  const { careerRating, breakdown, ratingHistory, previousCareerRating, refresh: refreshRating, isLoaded, rounds } = useFighterRating();
  const { checkForTierChange, checkForRankUp } = useRankNotification();
  const { schedule, todayIndex, weekProgress, completionMap, stance } = useWeeklySchedule();

  // Re-fetch progressive ratings whenever the home tab comes into focus
  useFocusEffect(
    useCallback(() => {
      refreshRating();
    }, [refreshRating])
  );

  // Check for rank tier change reactively whenever careerRating changes (not just on focus)
  const prevRatingRef = useRef<number>(0);
  useEffect(() => {
    if (!isLoaded || careerRating <= 0) return;
    // Skip if rating hasn't actually changed
    if (prevRatingRef.current === careerRating) return;
    const prev = prevRatingRef.current;
    prevRatingRef.current = careerRating;
    // On first load, use the focus-style check (compares against persisted last known tier)
    if (prev === 0) {
      checkForTierChange(careerRating);
    } else {
      // On subsequent changes, compare directly against previous rating
      checkForRankUp(prev, careerRating);
    }
  }, [isLoaded, careerRating, checkForTierChange, checkForRankUp]);

  const [refreshing, setRefreshing] = useState(false);
  const [totalSessions, setTotalSessions] = useState(0);

  // Fetch total training sessions count on focus (count directly from training_sessions table)
  useFocusEffect(
    useCallback(() => {
      if (!session?.user.id) return;
      (async () => {
        const { count } = await supabase
          .from('training_sessions')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', session.user.id);
        if (count != null) {
          setTotalSessions(count);
        }
      })();
    }, [session?.user.id])
  );

  // Subscribe to new training sessions for live count updates
  useEffect(() => {
    if (!session?.user.id) return;

    const channel = supabase
      .channel('home-session-count')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'training_sessions',
          filter: `user_id=eq.${session.user.id}`,
        },
        () => {
          setTotalSessions(prev => prev + 1);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [session?.user.id]);

  // Pull-to-refresh and manual refresh handler
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    refreshRating();
    // Also re-fetch session count
    if (session?.user.id) {
      const { count } = await supabase
        .from('training_sessions')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', session.user.id);
      if (count != null) setTotalSessions(count);
    }
    // Small delay so the spinner is visible
    setTimeout(() => setRefreshing(false), 600);
  }, [refreshRating, session?.user.id]);

  const stats = useMemo(() => {
    const completed = rounds.filter((r) => r.status === 'completed');
    const bestRating = completed.reduce((max, r) => Math.max(max, r.rating || 0), 0);
    return {
      analyzedRounds: completed.length,
      bestRating,
    };
  }, [rounds]);

  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
  const toggleGroup = useCallback((key: string) => {
    setExpandedGroups(prev => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const prescription = getTrainingPrescription(breakdown);
  const tier = getRatingTier(careerRating);
  const trend = careerRating - previousCareerRating;

  // Rating ring props
  const ringSize = 200;
  const strokeWidth = 6;
  const center = ringSize / 2;
  const radius = (ringSize - strokeWidth * 4) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(careerRating / 1000, 1);
  const dashOffset = circumference * (1 - progress);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={Colors.textMuted}
            colors={[Colors.accent]}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.logo}>STRYK</Text>
            <Text style={styles.tagline}>Train. Analyze. Dominate.</Text>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity onPress={handleRefresh} activeOpacity={0.6} style={styles.refreshButton}>
              <IconSymbol name="arrow.clockwise" size={16} color={Colors.textMuted} />
            </TouchableOpacity>
            <Image
              source={require('@/assets/images/app-icon.png')}
              style={styles.appIcon}
            />
          </View>
        </View>

        {/* Hero Rating */}
        <View style={styles.heroCard}>
          {!isLoaded ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="small" color={Colors.textMuted} />
            </View>
          ) : (
            <>
              {trend !== 0 && (
                <View style={[styles.trendBadge, { backgroundColor: trend > 0 ? 'rgba(52,199,89,0.12)' : 'rgba(255,59,48,0.12)' }]}>
                  <Text style={[styles.trendText, { color: trend > 0 ? Colors.success : Colors.error }]}>
                    {trend > 0 ? '+' : ''}{trend}
                  </Text>
                </View>
              )}
              <View style={[styles.ringWrapper, { width: ringSize, height: ringSize }]}>
                <Svg width={ringSize} height={ringSize} style={StyleSheet.absoluteFill}>
                  {/* Soft glow behind the arc */}
                  <Circle cx={center} cy={center} r={radius} stroke={tier.color} strokeWidth={strokeWidth + 6} strokeOpacity={0.1} fill="none" strokeDasharray={circumference} strokeDashoffset={dashOffset} strokeLinecap="round" transform={`rotate(-90 ${center} ${center})`} />
                  {/* Track */}
                  <Circle cx={center} cy={center} r={radius} stroke="rgba(255,255,255,0.05)" strokeWidth={strokeWidth} fill="none" />
                  {/* Progress */}
                  <Circle cx={center} cy={center} r={radius} stroke={tier.color} strokeWidth={strokeWidth} fill="none" strokeDasharray={circumference} strokeDashoffset={dashOffset} strokeLinecap="round" transform={`rotate(-90 ${center} ${center})`} />
                </Svg>
                <View style={styles.ringCenter}>
                  <Text style={[styles.heroRating, { color: tier.color }]}>{careerRating}</Text>
                  <Text style={[styles.heroTier, { color: tier.color }]}>{tier.label.toUpperCase()}</Text>
                </View>
              </View>

              <Text style={styles.heroLabel}>FIGHTER RATING</Text>
            </>
          )}
        </View>

        {/* Stats Strip */}
        {isLoaded && (
          <View style={styles.statsStrip}>
            <View style={styles.statChip}>
              <Text style={styles.statValue}>{stats.analyzedRounds}</Text>
              <Text style={styles.statLabel}>ROUNDS</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statChip}>
              <Text style={styles.statValueBest}>
                {stats.bestRating}
              </Text>
              <Text style={styles.statLabel}>BEST</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statChip}>
              <Text style={styles.statValue}>{totalSessions}</Text>
              <Text style={styles.statLabel}>SESSIONS</Text>
            </View>
          </View>
        )}

        {/* Skills Breakdown */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>SKILLS BREAKDOWN</Text>
          <View style={styles.skillsList}>
            {GROUP_CONFIG.map(({ key, label, color, subs }) => {
              const groupValue = breakdown.groups[key];
              const isExpanded = expandedGroups[key] ?? false;
              return (
                <View key={key} style={styles.groupBlock}>
                  {/* Group header row - touchable */}
                  <TouchableOpacity onPress={() => toggleGroup(key)} activeOpacity={0.7}>
                    <View style={styles.skillRow}>
                      <View style={styles.skillLeft}>
                        <View style={[styles.skillDot, { backgroundColor: color }]} />
                        <Text style={[styles.skillLabel, styles.groupLabel]}>{label}</Text>
                      </View>
                      <View style={styles.skillBarTrack}>
                        <View style={[styles.skillBarFill, { width: `${groupValue}%`, backgroundColor: color }]} />
                      </View>
                      <Text style={[styles.skillValue, { color }]}>{Math.round(groupValue)}</Text>
                      <IconSymbol name={isExpanded ? 'chevron.down' : 'chevron.right'} size={10} color={Colors.textMuted} />
                    </View>
                  </TouchableOpacity>
                  {/* Sub-metric rows - collapsible */}
                  {isExpanded && subs.map(({ key: subKey, label: subLabel }) => {
                    const subValue = breakdown.detail[subKey];
                    return (
                      <View key={subKey} style={styles.subMetricRow}>
                        <Text style={styles.subMetricLabel}>{subLabel}</Text>
                        <View style={styles.subMetricBarTrack}>
                          <View style={[styles.subMetricBarFill, { width: `${subValue}%`, backgroundColor: color + '80' }]} />
                        </View>
                        <Text style={styles.subMetricValue}>{Math.round(subValue)}</Text>
                      </View>
                    );
                  })}
                  {isExpanded && key === 'conditioning' && (
                    <View style={styles.subMetricRow}>
                      <Text style={styles.subMetricLabel}>Consistency</Text>
                      <View style={styles.subMetricBarTrack}>
                        <View style={[styles.subMetricBarFill, { width: `${breakdown.trainingConsistency}%`, backgroundColor: color + '80' }]} />
                      </View>
                      <Text style={styles.subMetricValue}>{Math.round(breakdown.trainingConsistency)}</Text>
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/(tabs)/train')}
            activeOpacity={0.7}
          >
            <View style={styles.actionGlow}>
              <View style={[styles.actionIconBg, { backgroundColor: 'rgba(255,59,48,0.12)' }]}>
                <FlameIcon size={24} />
              </View>
            </View>
            <Text style={styles.actionTitle}>Train</Text>
            <Text style={styles.actionDesc}>4 modes</Text>
            <View style={[styles.actionArrow, { backgroundColor: 'rgba(255,59,48,0.08)' }]}>
              <IconSymbol name="chevron.right" size={12} color={Colors.accent} />
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/(tabs)/analyze')}
            activeOpacity={0.7}
          >
            <View style={styles.actionGlow}>
              <View style={[styles.actionIconBg, { backgroundColor: 'rgba(255,215,0,0.12)' }]}>
                <IconSymbol name="chart.bar.fill" size={24} color={Colors.gold} />
              </View>
            </View>
            <Text style={styles.actionTitle}>Analyze</Text>
            <Text style={styles.actionDesc}>Upload video</Text>
            <View style={[styles.actionArrow, { backgroundColor: 'rgba(255,215,0,0.08)' }]}>
              <IconSymbol name="chevron.right" size={12} color={Colors.gold} />
            </View>
          </TouchableOpacity>
        </View>

        {/* Weekly Overview */}
        {schedule && (
          <WeeklyOverview
            schedule={schedule}
            todayIndex={todayIndex}
            completionMap={completionMap}
            weekProgress={weekProgress}
          />
        )}

        {/* Tips */}
        <View style={styles.tipsCard}>
          <View style={styles.tipsHeader}>
            <View style={styles.tipsLabelRow}>
              <IconSymbol name="lightbulb.fill" size={14} color={Colors.gold} />
              <Text style={styles.tipsLabel}>TIPS</Text>
            </View>
          </View>
          <View style={styles.tipsList}>
            <View style={styles.tipItem}>
              <View style={styles.tipBullet} />
              <Text style={styles.tipText}>
                {prescription.message}
              </Text>
            </View>
            {breakdown.groups.conditioning < breakdown.groups.offense &&
              breakdown.groups.conditioning < breakdown.groups.defense && (
              <View style={styles.tipItem}>
                <View style={styles.tipBullet} />
                <Text style={styles.tipText}>
                  Your conditioning ({Math.round(breakdown.groups.conditioning)}) is lagging — prioritize tempo and cardio sessions this week.
                </Text>
              </View>
            )}
            {breakdown.groups.defense < breakdown.groups.offense - 10 && (
              <View style={styles.tipItem}>
                <View style={styles.tipBullet} />
                <Text style={styles.tipText}>
                  Defense ({Math.round(breakdown.groups.defense)}) is well below offense ({Math.round(breakdown.groups.offense)}). A complete fighter needs both.
                </Text>
              </View>
            )}
            {totalSessions < 5 && (
              <View style={styles.tipItem}>
                <View style={styles.tipBullet} />
                <Text style={styles.tipText}>
                  Consistency beats intensity. Try to follow your weekly schedule — even short sessions compound over time.
                </Text>
              </View>
            )}
            {totalSessions >= 5 && stats.analyzedRounds < 3 && (
              <View style={styles.tipItem}>
                <View style={styles.tipBullet} />
                <Text style={styles.tipText}>
                  Upload a video in Analyze to get detailed breakdowns of your technique and boost your ratings faster.
                </Text>
              </View>
            )}
            {stance === 'orthodox' && (
              <View style={styles.tipItem}>
                <View style={styles.tipBullet} />
                <Text style={styles.tipText}>
                  As an orthodox fighter, focus on snapping your jab with speed and loading your cross from the hips — power comes from rotation.
                </Text>
              </View>
            )}
            {stance === 'southpaw' && (
              <View style={styles.tipItem}>
                <View style={styles.tipBullet} />
                <Text style={styles.tipText}>
                  Your southpaw stance gives you an angle advantage most opponents aren't used to. Sharpen your lead right hand — it's your biggest weapon.
                </Text>
              </View>
            )}
            {stance === 'switch' && (
              <View style={styles.tipItem}>
                <View style={styles.tipBullet} />
                <Text style={styles.tipText}>
                  As a switch hitter, practice weak-side combos regularly to stay balanced. The ability to fight from both stances is a massive advantage.
                </Text>
              </View>
            )}
          </View>
        </View>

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
  scroll: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },

  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.md,
    marginBottom: Spacing.lg,
  },
  headerLeft: {
    flex: 1,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  refreshButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Glass.bg,
    borderWidth: 1,
    borderColor: Glass.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  appIcon: {
    width: 52,
    height: 52,
    borderRadius: 14,
  },
  logo: {
    fontSize: 34,
    fontFamily: 'BebasNeue_400Regular',
    color: Colors.text,
    letterSpacing: 8,
  },
  tagline: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textMuted,
    letterSpacing: 1,
    marginTop: 2,
  },
  trendBadge: {
    position: 'absolute',
    top: 12,
    right: 14,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
  },
  trendText: {
    fontSize: 14,
    fontWeight: '800',
  },

  // Hero
  heroCard: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
    marginBottom: Spacing.md,
    backgroundColor: Glass.bg,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: Glass.border,
    overflow: 'hidden',
  },
  loadingContainer: {
    height: 200,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringCenter: {
    alignItems: 'center',
  },
  heroRating: {
    fontSize: 56,
    fontWeight: '900',
    letterSpacing: -2,
  },
  heroTier: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 4,
    marginTop: 2,
  },
  heroLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textMuted,
    letterSpacing: 4,
    marginTop: Spacing.md,
  },

  // Stats Strip
  statsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Glass.bg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Glass.border,
    paddingVertical: 16,
    marginBottom: Spacing.md,
  },
  statChip: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.text,
  },
  statValueBest: {
    fontSize: 24,
    fontWeight: '900',
    color: Colors.text,
  },
  statLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: Colors.textMuted,
    letterSpacing: 2,
    marginTop: 2,
  },

  // Section Card
  sectionCard: {
    backgroundColor: Glass.bg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: 18,
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 3,
    marginBottom: 14,
  },

  // Skills
  skillsList: {
    gap: 14,
  },
  groupBlock: {
    gap: 6,
  },
  skillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  skillLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    width: 110,
  },
  skillDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  skillLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  groupLabel: {
    fontWeight: '700',
    color: Colors.text,
  },
  skillBarTrack: {
    flex: 1,
    height: 6,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  skillBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  skillValue: {
    width: 28,
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'right',
  },
  subMetricRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingLeft: 22,
  },
  subMetricLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: Colors.textMuted,
    width: 100,
  },
  subMetricBarTrack: {
    flex: 1,
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  subMetricBarFill: {
    height: '100%',
    borderRadius: 2,
  },
  subMetricValue: {
    width: 28,
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textMuted,
    textAlign: 'right',
  },

  // Quick Actions
  actionsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  actionCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 22,
    paddingHorizontal: Spacing.md,
    backgroundColor: Glass.bg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Glass.border,
    gap: 8,
  },
  actionGlow: {},
  actionIconBg: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  actionDesc: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  actionArrow: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },

  // Tips card
  tipsCard: {
    backgroundColor: Glass.bg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Glass.border,
    borderLeftWidth: 3,
    borderLeftColor: Colors.gold,
    padding: 18,
    marginBottom: Spacing.md,
  },
  tipsHeader: {
    marginBottom: 12,
  },
  tipsLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  tipsLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.gold,
    letterSpacing: 2,
  },
  tipsList: {
    gap: 12,
  },
  tipItem: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
  },
  tipBullet: {
    width: 5,
    height: 5,
    borderRadius: 3,
    marginTop: 6,
    backgroundColor: Colors.textSecondary,
  },
  tipText: {
    flex: 1,
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 19,
  },

});
