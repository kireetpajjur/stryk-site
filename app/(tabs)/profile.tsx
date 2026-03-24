import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions, Modal, Pressable } from 'react-native';
import { useState, useCallback, useMemo } from 'react';
import { useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Polyline, Line, Circle as SvgCircle } from 'react-native-svg';
import { Colors, Spacing, BorderRadius, Glass, GroupColors } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { useFighterRating } from '@/hooks/use-fighter-rating';
import { useTrainingScores } from '@/hooks/use-training-scores';
import { useRounds } from '@/hooks/use-rounds';
import { getRatingTier } from '@/lib/rating';
import { getMetricGrade } from '@/lib/scoring';
import { TrainingSession } from '@/lib/types';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { supabase } from '@/lib/supabase';
import { BadgeShelf } from '@/components/profile/badge-shelf';
import { RankDetailModal } from '@/components/profile/rank-detail-modal';
import { FlameIcon } from '@/components/ui/flame-icon';
import { stanceLabel } from '@/lib/schedule';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CHART_WIDTH = SCREEN_WIDTH - 96;

export default function ProfileTab() {
  const router = useRouter();
  const { session } = useAuth();
  const { careerRating, breakdown, ratingHistory } = useFighterRating();
  const trainingScores = useTrainingScores();
  const { rounds } = useRounds();
  const [selectedSkill, setSelectedSkill] = useState<'offense' | 'defense' | 'conditioning' | null>(null);
  const [showRankModal, setShowRankModal] = useState(false);
  const [profileName, setProfileName] = useState<string | null>(null);
  const [profileStance, setProfileStance] = useState<string | null>(null);
  const [totalTrainingSessions, setTotalTrainingSessions] = useState(0);
  const [recentSessions, setRecentSessions] = useState<TrainingSession[]>([]);

  // Fetch profile data (re-fetches on focus so changes from settings are reflected)
  useFocusEffect(
    useCallback(() => {
      if (!session?.user.id) return;
      supabase
        .from('profiles')
        .select('display_name, onboarding_stance')
        .eq('user_id', session.user.id)
        .single()
        .then(({ data }) => {
          if (data?.display_name) setProfileName(data.display_name);
          setProfileStance(data?.onboarding_stance ?? null);
        });

      // Count total training sessions directly from training_sessions table
      supabase
        .from('training_sessions')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', session.user.id)
        .then(({ count }) => {
          if (count != null) setTotalTrainingSessions(count);
        });

      // Fetch recent training sessions
      supabase
        .from('training_sessions')
        .select('*')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: false })
        .limit(20)
        .then(({ data }) => {
          if (data) setRecentSessions(data as TrainingSession[]);
        });
    }, [session?.user.id])
  );

  const email = session?.user?.email || 'Fighter';
  const displayName = profileName || email.split('@')[0];
  const joinDate = session?.user?.created_at
    ? new Date(session.user.created_at).toLocaleDateString([], { month: 'long', year: 'numeric' })
    : '';

  const completedRounds = rounds.filter((r) => r.status === 'completed');
  const peakFighterScore = ratingHistory.length > 0 ? Math.max(...ratingHistory) : 0;
  const tier = getRatingTier(careerRating);

  // Training rating categories — use average training scores per mode
  const trainingCategories = useMemo(() => [
    { key: 'combo', label: 'Combos', color: Colors.accent, value: trainingScores.combo.average ?? 0, count: trainingScores.combo.count },
    { key: 'tempo', label: 'Tempo', color: Colors.gold, value: trainingScores.tempo.average ?? 0, count: trainingScores.tempo.count },
    { key: 'defense', label: 'Defense', color: '#007AFF', value: trainingScores.defense.average ?? 0, count: trainingScores.defense.count },
    { key: 'cardio', label: 'Cardio', color: Colors.success, value: trainingScores.cardio.average ?? 0, count: trainingScores.cardio.count },
  ], [trainingScores]);

  // Rating trend calculation
  const trend = ratingHistory.length >= 2
    ? ratingHistory[ratingHistory.length - 1] - ratingHistory[ratingHistory.length - 2]
    : 0;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Profile Header */}
        <View style={styles.headerCard}>
          <TouchableOpacity
            style={styles.avatarSection}
            activeOpacity={0.7}
            onPress={() => router.push('/profile/settings')}
          >
            <View style={[styles.avatarRing, { borderColor: tier.color + '40' }]}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{displayName.charAt(0).toUpperCase()}</Text>
              </View>
            </View>
            <View style={styles.userInfo}>
              <View style={styles.nameRow}>
                <Text style={styles.displayName}>{displayName}</Text>
                <IconSymbol name="chevron.right" size={14} color={Colors.textMuted} />
              </View>
              <Text style={styles.email} numberOfLines={1}>{email}</Text>
              {joinDate ? (
                <View style={styles.joinRow}>
                  <IconSymbol name="calendar" size={12} color={Colors.textMuted} />
                  <Text style={styles.joinDate}>Joined {joinDate}</Text>
                </View>
              ) : null}
              {profileStance && (
                <View style={styles.stanceBadge}>
                  <Text style={styles.stanceBadgeText}>{stanceLabel(profileStance as any)}</Text>
                </View>
              )}
            </View>
          </TouchableOpacity>

          {/* Rating mini display */}
          <View style={styles.ratingMini}>
            <Text style={[styles.ratingMiniValue, { color: tier.color }]}>{careerRating}</Text>
            <View style={[styles.tierBadge, { backgroundColor: tier.color + '18' }]}>
              <Text style={[styles.tierBadgeText, { color: tier.color }]}>{tier.label}</Text>
            </View>
          </View>
        </View>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statCardValue}>{totalTrainingSessions}</Text>
            <Text style={styles.statCardLabel}>Training{'\n'}Sessions</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statCardValue}>{completedRounds.length}</Text>
            <Text style={styles.statCardLabel}>Rounds{'\n'}Analyzed</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statCardValue, peakFighterScore > 0 && { color: getRatingTier(peakFighterScore).color }]}>
              {peakFighterScore || '—'}
            </Text>
            <Text style={styles.statCardLabel}>Peak{'\n'}Score</Text>
          </View>
        </View>

        {/* Rank Badges */}
        <BadgeShelf careerRating={careerRating} onPress={() => setShowRankModal(true)} />

        {/* Round History — tappable to detail screen */}
        {ratingHistory.length > 1 && (
          <TouchableOpacity
            style={styles.sectionCard}
            activeOpacity={0.7}
            onPress={() => router.push('/profile/rating-trend')}
          >
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>ROUND HISTORY</Text>
              <View style={styles.trendRight}>
                {trend !== 0 && (
                  <View style={[styles.trendBadge, { backgroundColor: trend > 0 ? 'rgba(52,199,89,0.12)' : 'rgba(255,59,48,0.12)' }]}>
                    <Text style={[styles.trendText, { color: trend > 0 ? Colors.success : Colors.error }]}>
                      {trend > 0 ? '+' : ''}{trend}
                    </Text>
                  </View>
                )}
                <IconSymbol name="chevron.right" size={12} color={Colors.textMuted} />
              </View>
            </View>
            <RatingChart ratings={ratingHistory} />
            <Text style={styles.chartLabel}>Last {ratingHistory.length} rounds — tap for details</Text>
          </TouchableOpacity>
        )}

        {/* Compare Rounds */}
        {completedRounds.length >= 2 && (
          <TouchableOpacity
            style={styles.compareCard}
            activeOpacity={0.7}
            onPress={() => router.push('/profile/compare-rounds')}
          >
            <View style={styles.compareCardLeft}>
              <View style={styles.compareIconCircle}>
                <IconSymbol name="arrow.left.arrow.right" size={18} color={Colors.accent} />
              </View>
              <View style={styles.compareCardInfo}>
                <Text style={styles.compareCardTitle}>Compare Rounds</Text>
                <Text style={styles.compareCardSub}>See how your performance has changed</Text>
              </View>
            </View>
            <IconSymbol name="chevron.right" size={14} color={Colors.textMuted} />
          </TouchableOpacity>
        )}

        {/* Skills Overview */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>SKILLS OVERVIEW</Text>
          <View style={styles.skillsGrid}>
            {([
              { label: 'Offense', key: 'offense' as const, value: breakdown.groups.offense, color: GroupColors.offense },
              { label: 'Defense', key: 'defense' as const, value: breakdown.groups.defense, color: GroupColors.defense },
              { label: 'Conditioning', key: 'conditioning' as const, value: breakdown.groups.conditioning, color: GroupColors.conditioning },
            ]).map((skill) => (
              <TouchableOpacity
                key={skill.label}
                style={styles.skillMini}
                activeOpacity={0.7}
                onPress={() => setSelectedSkill(skill.key)}
              >
                <View style={styles.skillMiniHeader}>
                  <View style={[styles.skillMiniDot, { backgroundColor: skill.color }]} />
                  <Text style={styles.skillMiniLabel}>{skill.label}</Text>
                  <IconSymbol name="chevron.right" size={10} color={Colors.textMuted} />
                </View>
                <Text style={[styles.skillMiniValue, { color: skill.color }]}>{Math.round(skill.value)}</Text>
                <View style={styles.skillMiniTrack}>
                  <View style={[styles.skillMiniFill, { width: `${skill.value}%`, backgroundColor: skill.color }]} />
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Skill Detail Modal */}
        <SkillDetailModal
          skill={selectedSkill}
          breakdown={breakdown}
          onClose={() => setSelectedSkill(null)}
        />

        {/* Rank Detail Modal */}
        <RankDetailModal
          visible={showRankModal}
          careerRating={careerRating}
          onClose={() => setShowRankModal(false)}
        />

        {/* Training Ratings — multi-category trend */}
        <TouchableOpacity
          style={styles.sectionCard}
          activeOpacity={0.7}
          onPress={() => router.push('/profile/training-ratings')}
        >
          <View style={styles.sectionHeader}>
            <View style={styles.columnHeader}>
              <FlameIcon size={13} />
              <Text style={[styles.sectionTitle, { marginBottom: 0 }]}>TRAINING RATINGS</Text>
            </View>
            <IconSymbol name="chevron.right" size={12} color={Colors.textMuted} />
          </View>
          <View style={styles.trainingBarsContainer}>
            {trainingCategories.map((cat) => (
              <View key={cat.key} style={styles.trainingBarRow}>
                <View style={styles.trainingBarLeft}>
                  <View style={[styles.trainingBarDot, { backgroundColor: cat.color }]} />
                  <Text style={styles.trainingBarLabel}>{cat.label}</Text>
                </View>
                <View style={styles.trainingBarTrack}>
                  <View style={[styles.trainingBarFill, { width: `${cat.value}%`, backgroundColor: cat.color }]} />
                </View>
                <Text style={[styles.trainingBarValue, { color: cat.value > 0 ? cat.color : Colors.textMuted }]}>{cat.value > 0 ? cat.value : '–'}</Text>
              </View>
            ))}
          </View>
          <Text style={styles.chartLabel}>Tap for detailed trends</Text>
        </TouchableOpacity>

        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── RATING CHART ────────────────────────────────────────────────────────────────

function RatingChart({ ratings }: { ratings: number[] }) {
  const width = CHART_WIDTH;
  const height = 90;
  const padding = 16;

  const maxRating = Math.max(...ratings, 100);
  const minRating = Math.min(...ratings, 0);
  const range = maxRating - minRating || 1;

  const points = ratings
    .map((r, i) => {
      const x = padding + (i / Math.max(ratings.length - 1, 1)) * (width - padding * 2);
      const y = padding + (1 - (r - minRating) / range) * (height - padding * 2);
      return `${x},${y}`;
    })
    .join(' ');

  const lastPoint = ratings.length > 0 ? {
    x: padding + ((ratings.length - 1) / Math.max(ratings.length - 1, 1)) * (width - padding * 2),
    y: padding + (1 - (ratings[ratings.length - 1] - minRating) / range) * (height - padding * 2),
  } : null;

  return (
    <View style={styles.chartContainer}>
      <Svg width={width} height={height}>
        {[0.25, 0.5, 0.75].map((pct) => (
          <Line key={pct} x1={padding} y1={padding + pct * (height - padding * 2)} x2={width - padding} y2={padding + pct * (height - padding * 2)} stroke="rgba(255,255,255,0.04)" strokeWidth={1} />
        ))}
        <Polyline points={points} fill="none" stroke={Colors.gold} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
        {lastPoint && (
          <>
            <Circle cx={lastPoint.x} cy={lastPoint.y} r={5} fill={Colors.gold} fillOpacity={0.25} />
            <Circle cx={lastPoint.x} cy={lastPoint.y} r={3} fill={Colors.gold} />
          </>
        )}
      </Svg>
    </View>
  );
}

// ─── SKILL DETAIL MODAL ──────────────────────────────────────────────────────────

interface SkillConfig {
  title: string;
  color: string;
  icon: string;
  description: string;
  getSubMetrics: (b: any) => { label: string; value: number; description: string }[];
  getScoreExplanation: (score: number) => string;
  getTips: (b: any) => string[];
}

const SKILL_CONFIGS: Record<string, SkillConfig> = {
  offense: {
    title: 'Offense',
    color: GroupColors.offense,
    icon: 'flame.fill',
    description: 'How well you pick your shots and build combinations with purpose and variety. Offense accounts for 35% of your overall rating.',
    getSubMetrics: (b) => [
      {
        label: 'Shot Selection',
        value: b.detail.accuracy,
        description: 'Purpose and timing behind your punches — are you setting up shots or throwing wild?',
      },
      {
        label: 'Combo Quality',
        value: b.detail.comboDepth,
        description: 'How fluidly punches chain together — variation, intent, and flow between combinations',
      },
    ],
    getScoreExplanation: (score) => {
      if (score >= 80) return 'Elite-level offense. Your shots are purposeful and well-timed, and your combinations flow naturally with variety and intent.';
      if (score >= 65) return 'Strong offense. You throw with purpose and string together good combos, but there\'s room to sharpen your timing or add more variety.';
      if (score >= 45) return 'Developing offense. You show some purposeful shot selection but may rely on predictable patterns without much combo variation.';
      if (score >= 25) return 'Building fundamentals. Focus on throwing with purpose — set up your cross with a jab and practice basic 2-3 punch combinations.';
      return 'Early stage. Start with the basics — practice your jab-cross with intent and focus on throwing purposeful shots before adding complexity.';
    },
    getTips: (b) => {
      const tips: string[] = [];
      if (b.detail.accuracy < 50) tips.push('Throw with more purpose — set up each punch instead of throwing randomly');
      if (b.detail.comboDepth < 50) tips.push('Work on combination flow — practice 3-4 punch sequences with varied endings');
      tips.push('Run Guided Combo sessions to build muscle memory for fluid combinations');
      if (b.detail.accuracy >= 65 && b.detail.comboDepth < 65) tips.push('Your shot selection is sharp — now focus on chaining punches into longer, more varied combos');
      if (b.detail.comboDepth >= 65 && b.detail.accuracy < 65) tips.push('Your combos flow well — work on picking better moments to throw and varying your timing');
      tips.push('Upload bag or padwork rounds to track your offensive development over time');
      return tips.slice(0, 4);
    },
  },
  defense: {
    title: 'Defense',
    color: GroupColors.defense,
    icon: 'shield.fill',
    description: 'Your ability to protect yourself and move with purpose. Defense accounts for 35% of your overall rating.',
    getSubMetrics: (b) => [
      {
        label: 'Defensive Awareness',
        value: b.detail.headMovement,
        description: 'Guard discipline, head off centerline, chin protection, and recovering guard after throwing',
      },
      {
        label: 'Footwork & Positioning',
        value: b.detail.footwork,
        description: 'Lateral movement, angles, stance discipline, and ring positioning',
      },
    ],
    getScoreExplanation: (score) => {
      if (score >= 80) return 'Excellent defensive awareness. Your guard snaps back automatically, your head is always moving, and you use footwork to control distance and create angles.';
      if (score >= 65) return 'Good defensive habits. You return to guard well and move with purpose, but occasionally get caught flat-footed or exposed after combinations.';
      if (score >= 45) return 'Developing defense. You have some defensive habits forming, but there\'s room to improve guard discipline and footwork between combinations.';
      if (score >= 25) return 'Defense needs attention. Focus on returning your hands to guard after every punch and keeping your head off the centerline.';
      return 'Prioritize defense. Start with the basics — keep your hands up, chin tucked, and practice basic head movement drills.';
    },
    getTips: (b) => {
      const tips: string[] = [];
      if (b.detail.headMovement < 50) tips.push('Build defensive awareness — focus on snapping your guard back after every punch and keeping your head off the centerline');
      if (b.detail.footwork < 50) tips.push('Improve your footwork — practice cutting angles after combinations instead of standing still');
      tips.push('Run Defense Drill sessions to build automatic defensive reflexes');
      if (b.detail.headMovement >= 50 && b.detail.footwork < 50) tips.push('Your guard discipline is decent — add pivots and angle changes after your combinations');
      if (b.detail.footwork >= 50 && b.detail.headMovement < 50) tips.push('Good footwork foundation — now focus on keeping your guard tight and head moving between punches');
      tips.push('Upload sparring rounds for the most accurate defense scoring');
      return tips.slice(0, 4);
    },
  },
  conditioning: {
    title: 'Conditioning',
    color: GroupColors.conditioning,
    icon: 'bolt.fill',
    description: 'How well you sustain output and stay active through your rounds. Conditioning accounts for 30% of your overall rating.',
    getSubMetrics: (b) => {
      const metrics = [
        {
          label: 'Sustained Intensity',
          value: b.detail.endurance,
          description: 'Maintaining sharpness and power throughout the round without visible fade',
        },
        {
          label: 'Training Consistency',
          value: b.trainingConsistency ?? 0,
          description: 'Training frequency in the last 30 days (target: 20+ sessions/month)',
        },
        {
          label: 'Activity Level',
          value: b.detail.workRate ?? 0,
          description: 'Staying busy throughout the round — minimal idle time between combinations',
        },
      ];
      return metrics;
    },
    getScoreExplanation: (score) => {
      if (score >= 80) return 'Outstanding conditioning. You stay sharp and active through entire rounds, train consistently, and finish as strong as you start.';
      if (score >= 65) return 'Good conditioning. You hold up well through most rounds, but may fade slightly in the final third or have gaps in training frequency.';
      if (score >= 45) return 'Moderate conditioning. You start strong but your intensity and sharpness drop noticeably as rounds progress. More consistent training will help.';
      if (score >= 25) return 'Conditioning needs work. You fade visibly during rounds. Focus on building a training habit and maintaining activity throughout.';
      return 'Low conditioning. Start with short, regular training sessions and focus on staying active. Consistency matters more than intensity at this stage.';
    },
    getTips: (b) => {
      const tips: string[] = [];
      if (b.detail.endurance < 50) tips.push('Focus on maintaining intensity through the full round — even if it means starting at a sustainable pace');
      if ((b.trainingConsistency ?? 0) < 50) tips.push('Train more frequently — aim for 4+ sessions per week to build your consistency score');
      if ((b.detail.workRate ?? 0) < 50) tips.push('Stay active throughout the round — minimize idle time between combinations');
      tips.push('Run Tempo Rounds to build sustained output under pressure');
      tips.push('Log cardio sessions (jump rope, running, etc.) to boost your conditioning score');
      if (b.detail.endurance >= 65) tips.push('Your in-round intensity is strong — focus on overall training volume and session frequency');
      return tips.slice(0, 4);
    },
  },
};

function SkillDetailModal({
  skill,
  breakdown,
  onClose,
}: {
  skill: 'offense' | 'defense' | 'conditioning' | null;
  breakdown: any;
  onClose: () => void;
}) {
  if (!skill) return null;

  const config = SKILL_CONFIGS[skill];
  const score = Math.round(breakdown.groups[skill]);
  const grade = getMetricGrade(score);
  const subMetrics = config.getSubMetrics(breakdown);
  const explanation = config.getScoreExplanation(score);
  const tips = config.getTips(breakdown);

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={modalStyles.overlay}>
        <Pressable style={modalStyles.overlayTap} onPress={onClose} />
        <View style={modalStyles.sheet}>
          {/* Handle bar */}
          <View style={modalStyles.handleBar} />

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 8 }}>
            {/* Header */}
            <View style={modalStyles.header}>
              <View style={[modalStyles.iconCircle, { backgroundColor: config.color + '18' }]}>
                <IconSymbol name={config.icon as any} size={22} color={config.color} />
              </View>
              <View style={modalStyles.headerText}>
                <Text style={modalStyles.title}>{config.title}</Text>
                <Text style={[modalStyles.grade, { color: config.color }]}>{grade}</Text>
              </View>
              <View style={modalStyles.scoreBlock}>
                <Text style={[modalStyles.scoreValue, { color: config.color }]}>{score}</Text>
                <Text style={modalStyles.scoreMax}>/100</Text>
              </View>
            </View>

            {/* Score bar */}
            <View style={modalStyles.scoreTrack}>
              <View style={[modalStyles.scoreFill, { width: `${score}%`, backgroundColor: config.color }]} />
            </View>

            {/* Description */}
            <Text style={modalStyles.description}>{config.description}</Text>

            {/* What your score means */}
            <View style={modalStyles.section}>
              <Text style={modalStyles.sectionLabel}>WHAT YOUR SCORE MEANS</Text>
              <View style={modalStyles.explanationCard}>
                <Text style={modalStyles.explanationText}>{explanation}</Text>
              </View>
            </View>

            {/* Sub-metrics */}
            <View style={modalStyles.section}>
              <Text style={modalStyles.sectionLabel}>BREAKDOWN</Text>
              {subMetrics.map((metric) => {
                const metricGrade = getMetricGrade(metric.value);
                return (
                  <View key={metric.label} style={modalStyles.metricRow}>
                    <View style={modalStyles.metricHeader}>
                      <Text style={modalStyles.metricLabel}>{metric.label}</Text>
                      <View style={modalStyles.metricScoreRow}>
                        <Text style={[modalStyles.metricValue, { color: config.color }]}>
                          {Math.round(metric.value)}
                        </Text>
                        <Text style={modalStyles.metricGrade}>{metricGrade}</Text>
                      </View>
                    </View>
                    <View style={modalStyles.metricTrack}>
                      <View
                        style={[
                          modalStyles.metricFill,
                          { width: `${metric.value}%`, backgroundColor: config.color + 'CC' },
                        ]}
                      />
                    </View>
                    <Text style={modalStyles.metricDescription}>{metric.description}</Text>
                  </View>
                );
              })}
            </View>

            {/* Tips */}
            <View style={modalStyles.section}>
              <Text style={modalStyles.sectionLabel}>TIPS TO IMPROVE</Text>
              {tips.map((tip, i) => (
                <View key={i} style={modalStyles.tipRow}>
                  <View style={[modalStyles.tipBullet, { backgroundColor: config.color }]} />
                  <Text style={modalStyles.tipText}>{tip}</Text>
                </View>
              ))}
            </View>
          </ScrollView>

          {/* Close button */}
          <TouchableOpacity style={modalStyles.closeButton} onPress={onClose} activeOpacity={0.7}>
            <Text style={modalStyles.closeButtonText}>Close</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const modalStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  overlayTap: {
    flex: 1,
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '85%',
    paddingHorizontal: 22,
    paddingBottom: 34,
  },
  handleBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 18,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 16,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
    color: Colors.text,
  },
  grade: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 2,
  },
  scoreBlock: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  scoreValue: {
    fontSize: 36,
    fontWeight: '900',
    letterSpacing: -1,
  },
  scoreMax: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textMuted,
    marginLeft: 2,
  },
  scoreTrack: {
    height: 6,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 16,
  },
  scoreFill: {
    height: '100%',
    borderRadius: 3,
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
    color: Colors.textSecondary,
    marginBottom: 20,
  },
  section: {
    marginBottom: 20,
  },
  sectionLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 2.5,
    marginBottom: 10,
  },
  explanationCard: {
    backgroundColor: Glass.bg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: 14,
  },
  explanationText: {
    fontSize: 14,
    lineHeight: 21,
    color: Colors.text,
  },
  metricRow: {
    backgroundColor: Glass.bg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: 14,
    marginBottom: 8,
  },
  metricHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  metricLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  metricScoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  metricValue: {
    fontSize: 18,
    fontWeight: '900',
  },
  metricGrade: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  metricTrack: {
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 8,
  },
  metricFill: {
    height: '100%',
    borderRadius: 2,
  },
  metricDescription: {
    fontSize: 12,
    lineHeight: 17,
    color: Colors.textMuted,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 10,
  },
  tipBullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 6,
  },
  tipText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.text,
  },
  closeButton: {
    backgroundColor: Glass.bgLight,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Glass.border,
    marginTop: 8,
  },
  closeButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
});

// ─── STYLES ─────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },

  // Header Card
  headerCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Glass.bg,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: 18,
    marginTop: Spacing.md,
    marginBottom: Spacing.md,
  },
  avatarSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    flex: 1,
  },
  avatarRing: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Glass.bgLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
  },
  userInfo: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  displayName: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
  },
  email: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 1,
  },
  joinRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  joinDate: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  stanceBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    marginTop: 4,
  },
  stanceBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textMuted,
    letterSpacing: 0.5,
  },

  // Rating Mini
  ratingMini: {
    alignItems: 'center',
    gap: 4,
  },
  ratingMiniValue: {
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: -1,
  },
  tierBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
  },
  tierBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },

  // Stats Grid
  statsGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: Spacing.md,
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: Glass.bg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Glass.border,
    paddingVertical: 16,
    paddingHorizontal: 8,
    gap: 4,
  },
  statCardValue: {
    fontSize: 26,
    fontWeight: '900',
    color: Colors.text,
  },
  statCardLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.textMuted,
    textAlign: 'center',
    lineHeight: 14,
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
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 3,
    marginBottom: 10,
  },
  trendRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  trendBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 20,
  },
  trendText: {
    fontSize: 13,
    fontWeight: '800',
  },

  // Chart
  chartContainer: {
    alignItems: 'center',
  },
  chartLabel: {
    fontSize: 11,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: Spacing.xs,
  },

  // Skills
  skillsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  skillMini: {
    width: '47%',
    backgroundColor: 'rgba(255,255,255,0.02)',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.04)',
  },
  skillMiniHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 4,
  },
  skillMiniDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  skillMiniLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  skillMiniValue: {
    fontSize: 22,
    fontWeight: '900',
    marginBottom: 4,
  },
  skillMiniTrack: {
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  skillMiniFill: {
    height: '100%',
    borderRadius: 2,
  },

  // Training Ratings Bars
  trainingBarsContainer: {
    gap: 10,
    marginTop: 4,
  },
  trainingBarRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
  },
  trainingBarLeft: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
    width: 80,
  },
  trainingBarDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  trainingBarLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  trainingBarTrack: {
    flex: 1,
    height: 6,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 3,
    overflow: 'hidden' as const,
  },
  trainingBarFill: {
    height: '100%' as const,
    borderRadius: 3,
  },
  trainingBarValue: {
    width: 28,
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'right' as const,
  },

  // Compare Card
  compareCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Glass.bg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: 18,
    marginBottom: Spacing.md,
  },
  compareCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    flex: 1,
  },
  compareIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,59,48,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  compareCardInfo: {
    flex: 1,
    gap: 2,
  },
  compareCardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  compareCardSub: {
    fontSize: 12,
    color: Colors.textMuted,
  },

  // Activity Rows
  columnHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 10,
  },
  activityRowBorder: {
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  activityTypeBadge: {
    backgroundColor: Glass.bgLight,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  activityType: {
    fontSize: 9,
    fontWeight: '800',
    color: Colors.textSecondary,
    letterSpacing: 0.8,
  },
  activityRowDate: {
    flex: 1,
    fontSize: 13,
    color: Colors.textMuted,
  },
  activityRowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  activityRowScore: {
    fontSize: 17,
    fontWeight: '900',
  },
  activityRowStatus: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  activityRowDuration: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  seeMoreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingTop: 12,
    borderTopWidth: 0.5,
    borderTopColor: 'rgba(255,255,255,0.05)',
    marginTop: 4,
  },
  seeMoreText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
  },

});
