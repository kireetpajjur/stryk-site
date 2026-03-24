import { useState, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Spacing, Glass, BorderRadius } from '@/constants/theme';
import { ModeCard } from '@/components/train/mode-card';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { FlameIcon } from '@/components/ui/flame-icon';
import { RankBadgeIcon } from '@/components/ui/rank-badge-icon';
import { useWeeklySchedule } from '@/hooks/use-weekly-schedule';
import { useFighterRating } from '@/hooks/use-fighter-rating';
import { useTrainingScores } from '@/hooks/use-training-scores';
import { getRatingTier } from '@/lib/rating';
import { useRematch } from '@/hooks/use-rematch';
import { TrainingMode, GroupBreakdown } from '@/lib/types';
import { ScheduledSession, ScheduleDay } from '@/lib/schedule';
import { getDifficultyLevel } from '@/lib/difficulty';
import { OFFENSE_TIPS, DEFENSE_TIPS, CONDITIONING_TIPS, BoosterCategory } from '@/constants/boosters';
import { getCycleInfo, getAllCycleWeeks, getProjectedImprovement } from '@/lib/plan-visibility';
import { useComboMastery } from '@/hooks/use-combo-mastery';

const MODE_COLORS: Record<TrainingMode, string> = {
  combo: Colors.accent,
  tempo: Colors.gold,
  defense: '#007AFF',
  sparring: '#AF52DE',
  cardio: '#34C759',
};

const MODE_ICONS: Record<TrainingMode, { name: string; isFlame?: boolean }> = {
  combo: { name: 'flame.fill', isFlame: true },
  tempo: { name: 'bolt.fill' },
  defense: { name: 'shield.fill' },
  sparring: { name: 'person.2.fill' },
  cardio: { name: 'figure.run' },
};

const MODE_LABELS: Record<TrainingMode, string> = {
  combo: 'Combos',
  tempo: 'Tempo',
  defense: 'Defense',
  sparring: 'Sparring',
  cardio: 'Cardio',
};

const MODE_FULL_LABELS: Record<TrainingMode, string> = {
  combo: 'Guided Combos',
  tempo: 'Tempo Round',
  defense: 'Defense Drill',
  sparring: 'AI Sparring',
  cardio: 'Cardio Session',
};

const MODE_EXPLANATIONS: Record<TrainingMode, { targets: string; why: string }> = {
  combo: {
    targets: 'Offense',
    why: 'Builds punch accuracy, combo depth, and offensive flow through progressive called sequences.',
  },
  tempo: {
    targets: 'Conditioning',
    why: 'Builds sustained output and endurance through dynamic pace coaching across 4 intensity phases.',
  },
  defense: {
    targets: 'Defense',
    why: 'Builds head movement, guard discipline, and footwork through 3-phase defensive drills.',
  },
  sparring: {
    targets: 'Offense & Defense',
    why: 'Builds both skills simultaneously through attack/defend/counter cycles against a virtual opponent.',
  },
  cardio: {
    targets: 'Conditioning',
    why: 'Builds cardio base and recovery capacity through external activities like jump rope, running, or shadow boxing.',
  },
};

const ALL_MODES: TrainingMode[] = ['combo', 'tempo', 'defense', 'sparring', 'cardio'];

export default function TrainTab() {
  const router = useRouter();
  const {
    todaysDay, completionMap, weekProgress, schedule,
    streak, weeklyModeCounts, todayIndex, isLoading, stance,
  } = useWeeklySchedule();
  const {
    careerRating, breakdown,
    comboOffenseRating, tempoEnduranceRating, defenseDrillRating,
  } = useFighterRating();
  const trainingScores = useTrainingScores();
  const { stats: masteryStats } = useComboMastery();
  const [showAllModes, setShowAllModes] = useState(false);
  const [showPlanExplainer, setShowPlanExplainer] = useState(false);
  const [showHowItWorks, setShowHowItWorks] = useState(false);
  const [expandedDay, setExpandedDay] = useState<number | null>(null);
  const [expandedCategory, setExpandedCategory] = useState<BoosterCategory | null>(null);

  const hasSchedule = !!schedule;

  // Memoize today's scheduled modes for rematch filtering
  const scheduledModes = useMemo(() => {
    if (!todaysDay || todaysDay.isRestDay) return [] as TrainingMode[];
    return todaysDay.sessions.filter(s => !s.isOptional).map(s => s.mode);
  }, [todaysDay]);

  const rematch = useRematch(scheduledModes);

  // Weekly focus for summary header
  const weeklyFocus = useMemo(() => {
    if (!schedule) return null;
    const groups = { offense: 0, defense: 0, conditioning: 0 };
    for (const day of schedule.days) {
      for (const s of day.sessions) {
        if (!s.isOptional) groups[s.targetGroup]++;
      }
    }
    const sorted = Object.entries(groups).sort((a, b) => b[1] - a[1]);
    return sorted[0][0] as keyof GroupBreakdown;
  }, [schedule]);

  // Cycle info for plan visibility
  const cycleInfo = useMemo(() => {
    if (!schedule) return null;
    return getCycleInfo(schedule.weekId);
  }, [schedule]);

  const cycleWeeks = useMemo(() => {
    if (!schedule) return [];
    return getAllCycleWeeks(schedule.weekId);
  }, [schedule]);

  const projectedImprovement = useMemo(() => {
    if (!schedule || !breakdown.groups) return null;
    return getProjectedImprovement(breakdown.groups, schedule.weekId);
  }, [schedule, breakdown.groups]);

  // Technique library sections
  const techniqueSections: { category: BoosterCategory; label: string; color: string; tips: typeof OFFENSE_TIPS }[] = [
    { category: 'offense', label: 'Offense', color: Colors.accent, tips: OFFENSE_TIPS },
    { category: 'defense', label: 'Defense', color: '#007AFF', tips: DEFENSE_TIPS },
    { category: 'conditioning', label: 'Conditioning', color: '#34C759', tips: CONDITIONING_TIPS },
  ];

  const handleCategoryPress = (category: BoosterCategory) => {
    setExpandedCategory(expandedCategory === category ? null : category);
  };

  // Rank progress derived data
  const currentTier = getRatingTier(careerRating);
  const allTiers = [
    { min: 0, max: 199, label: 'Novice' },
    { min: 200, max: 399, label: 'Amateur' },
    { min: 400, max: 599, label: 'Contender' },
    { min: 600, max: 799, label: 'Fighter' },
    { min: 800, max: 899, label: 'Elite' },
    { min: 900, max: 1000, label: 'Champion' },
  ];
  const currentTierIdx = allTiers.findIndex(t => careerRating >= t.min && careerRating <= t.max);
  const isChampion = currentTier.label === 'Champion';
  const nextTier = isChampion ? null : allTiers[currentTierIdx + 1];
  const pointsToNext = nextTier ? nextTier.min - careerRating : 0;
  const progressPct = isChampion
    ? 100
    : ((careerRating - currentTier.min) / ((nextTier?.min ?? 1000) - currentTier.min)) * 100;

  // Target group scores for next tier
  // Career rating = (off × 0.35 + def × 0.35 + cond × 0.30) × 10
  // Weights sum to 1.0, so balanced target = nextTier.min / 10
  const targetGroupScore = nextTier ? Math.ceil(nextTier.min / 10) : 0;
  const groups = breakdown.groups;
  const groupTargets: { key: keyof GroupBreakdown; label: string; current: number; target: number; met: boolean }[] = [
    { key: 'offense', label: 'Offense', current: groups.offense, target: targetGroupScore, met: groups.offense >= targetGroupScore },
    { key: 'defense', label: 'Defense', current: groups.defense, target: targetGroupScore, met: groups.defense >= targetGroupScore },
    { key: 'conditioning', label: 'Conditioning', current: groups.conditioning, target: targetGroupScore, met: groups.conditioning >= targetGroupScore },
  ];

  // Training level progression per mode
  const trainingLevels = useMemo(() => {
    const combo = getDifficultyLevel(comboOffenseRating, careerRating, trainingScores.combo.average);
    const defense = getDifficultyLevel(defenseDrillRating, careerRating, trainingScores.defense.average);
    const tempo = getDifficultyLevel(tempoEnduranceRating, careerRating, trainingScores.tempo.average);
    const sparring = getDifficultyLevel(defenseDrillRating, careerRating, trainingScores.defense.average);
    return [
      { mode: 'combo' as TrainingMode, label: 'Combos', color: MODE_COLORS.combo, level: combo.level, levelLabel: combo.label },
      { mode: 'defense' as TrainingMode, label: 'Defense', color: MODE_COLORS.defense, level: defense.level, levelLabel: defense.label },
      { mode: 'tempo' as TrainingMode, label: 'Tempo', color: MODE_COLORS.tempo, level: tempo.level, levelLabel: tempo.label },
      { mode: 'sparring' as TrainingMode, label: 'Sparring', color: MODE_COLORS.sparring, level: sparring.level, levelLabel: sparring.label },
    ];
  }, [comboOffenseRating, defenseDrillRating, tempoEnduranceRating, careerRating, trainingScores]);

  const handleSessionPress = (session: ScheduledSession) => {
    router.push({ pathname: '/train/workout-intro', params: { mode: session.mode } });
  };

  const handleModePress = (mode: TrainingMode) => {
    router.push({ pathname: '/train/workout-intro', params: { mode } });
  };

  const allCompleted = todaysDay && !todaysDay.isRestDay
    ? todaysDay.sessions.filter(s => !s.isOptional).every(s => completionMap.has(s.id))
    : false;

  const isDayCompleted = (day: ScheduleDay): boolean => {
    if (day.isRestDay) return false;
    const required = day.sessions.filter(s => !s.isOptional);
    return required.length > 0 && required.every(s => completionMap.has(s.id));
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Train</Text>
            <Text style={styles.subtitle}>
              {isLoading
                ? ' '
                : hasSchedule
                  ? todaysDay?.isRestDay
                    ? 'Recovery day'
                    : allCompleted
                      ? "Today's plan complete"
                      : "Your plan for today"
                  : 'Choose your session'
              }
            </Text>
          </View>
          {/* Streak badge */}
          {hasSchedule && streak > 0 && (
            <View style={styles.streakBadge}>
              <FlameIcon size={14} />
              <Text style={styles.streakText}>{streak}</Text>
            </View>
          )}
        </View>

        {isLoading ? null : hasSchedule ? (
          <>
            {/* 1. Week-at-a-glance strip */}
            <View style={styles.weekStrip}>
              <View style={styles.weekStripHeader}>
                <View style={styles.weekStripLeft}>
                  <Text style={styles.weekStripTitle}>THIS WEEK</Text>
                  <Text style={styles.weekStripProgress}>
                    {weekProgress.completed}/{weekProgress.total}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.weeklyFocusTap}
                  activeOpacity={0.7}
                  onPress={() => setShowPlanExplainer(true)}
                >
                  <Text style={styles.weeklyFocusTapText}>Full plan</Text>
                  <IconSymbol name="chevron.right" size={10} color={Colors.accent} />
                </TouchableOpacity>
              </View>
              <View style={styles.weekStripBar}>
                <View
                  style={[
                    styles.weekStripFill,
                    {
                      width: weekProgress.total > 0
                        ? `${(weekProgress.completed / weekProgress.total) * 100}%`
                        : '0%',
                    },
                  ]}
                />
              </View>
              {/* Cycle indicator */}
              {cycleInfo && (
                <View style={styles.cycleRow}>
                  <IconSymbol name={cycleInfo.cycleIcon as any} size={12} color={cycleInfo.cycleColor} />
                  <Text style={[styles.cycleText, { color: cycleInfo.cycleColor }]}>
                    Week {cycleInfo.cycleWeek} of 4: {cycleInfo.cycleName}
                  </Text>
                </View>
              )}

              <View style={styles.dayStrip}>
                {schedule!.days.map((day) => {
                  const isToday = day.dayIndex === todayIndex;
                  return (
                    <View
                      key={day.dayIndex}
                      style={[styles.dayCell, isToday && styles.dayCellToday]}
                    >
                      <Text style={[styles.dayLabel, isToday && styles.dayLabelToday]}>
                        {day.dayLabel}
                      </Text>
                      <View style={styles.dotRow}>
                        {day.isRestDay && day.sessions.length === 0 ? (
                          <View style={styles.restDot} />
                        ) : day.isRestDay && day.sessions.length > 0 ? (
                          <View style={[styles.modeDot, { backgroundColor: MODE_COLORS.cardio, opacity: 0.4 }]} />
                        ) : day.sessions.some(s => s.isFullWorkout) ? (
                          <>
                            {(['combo', 'defense', 'tempo'] as TrainingMode[]).map((m, i) => (
                              <View
                                key={i}
                                style={[styles.modeDot, { backgroundColor: MODE_COLORS[m] }]}
                              />
                            ))}
                          </>
                        ) : (
                          <>
                            {day.sessions.filter(s => !s.isOptional).slice(0, 3).map((s, i) => (
                              <View
                                key={i}
                                style={[
                                  styles.modeDot,
                                  { backgroundColor: MODE_COLORS[s.mode] },
                                ]}
                              />
                            ))}
                          </>
                        )}
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>

            {/* 2. Today's sessions or rest day */}
            {todaysDay?.isRestDay && todaysDay.sessions.length > 0 ? (
              /* Active recovery rest day */
              (() => {
                const recoverySession = todaysDay.sessions[0];
                const isRecoveryDone = completionMap.has(recoverySession.id);
                return (
                  <View style={styles.activeRecoveryCard}>
                    <View style={styles.todayHeader}>
                      <View style={styles.todayLabelRow}>
                        <View style={[styles.todayDot, { backgroundColor: MODE_COLORS.cardio }]} />
                        <Text style={[styles.todayLabel, { color: MODE_COLORS.cardio }]}>ACTIVE RECOVERY</Text>
                      </View>
                      <Text style={styles.optionalBadge}>Optional</Text>
                    </View>
                    <TouchableOpacity
                      style={[styles.sessionRow, isRecoveryDone && styles.sessionRowDone]}
                      activeOpacity={isRecoveryDone ? 1 : 0.7}
                      onPress={() => !isRecoveryDone && handleSessionPress(recoverySession)}
                    >
                      <View style={[styles.sessionIcon, { backgroundColor: MODE_COLORS.cardio + '14' }]}>
                        {isRecoveryDone ? (
                          <IconSymbol name="checkmark" size={18} color={Colors.success} />
                        ) : (
                          <IconSymbol name="figure.run" size={18} color={MODE_COLORS.cardio} />
                        )}
                      </View>
                      <View style={styles.sessionInfo}>
                        <Text style={[styles.sessionName, isRecoveryDone && styles.sessionNameDone]}>
                          {recoverySession.label}
                        </Text>
                        <Text style={styles.sessionReason} numberOfLines={2}>{recoverySession.reason}</Text>
                      </View>
                      <View style={styles.sessionRight}>
                        {isRecoveryDone ? (
                          <Text style={styles.sessionDoneText}>Done</Text>
                        ) : (
                          <View style={[styles.goButton, { backgroundColor: MODE_COLORS.cardio }]}>
                            <Text style={styles.goText}>GO</Text>
                            <IconSymbol name="arrow.right" size={10} color="#fff" />
                          </View>
                        )}
                      </View>
                    </TouchableOpacity>
                    <Text style={styles.recoveryHint}>
                      Light jog, jump rope, or shadow boxing — keep moving without intensity.
                    </Text>
                  </View>
                );
              })()
            ) : todaysDay?.isRestDay ? (
              <View style={styles.restCard}>
                <IconSymbol name="moon.fill" size={32} color={Colors.textMuted} />
                <Text style={styles.restTitle}>Rest Day</Text>
                <Text style={styles.restMessage}>
                  Recovery is part of the process. Your body builds strength while you rest.
                </Text>
                <Text style={styles.restNext}>
                  Next session: {getNextSessionDay(schedule!)}
                </Text>
              </View>
            ) : todaysDay ? (
              <View style={styles.todayCard}>
                <View style={styles.todayHeader}>
                  <View style={styles.todayLabelRow}>
                    <View style={styles.todayDot} />
                    <Text style={styles.todayLabel}>TODAY'S PLAN</Text>
                  </View>
                  <Text style={styles.todayDay}>{todaysDay.dayLabel}</Text>
                </View>

                {todaysDay.sessions.map((session) => {
                  const isCompleted = completionMap.has(session.id);
                  const color = session.isFullWorkout ? Colors.accent : MODE_COLORS[session.mode];
                  const icon = MODE_ICONS[session.mode];

                  return (
                    <TouchableOpacity
                      key={session.id}
                      style={[styles.sessionRow, isCompleted && styles.sessionRowDone]}
                      activeOpacity={isCompleted ? 1 : 0.7}
                      onPress={() => {
                        if (isCompleted) return;
                        if (session.isFullWorkout) {
                          router.push('/train/full-workout-intro');
                        } else {
                          handleSessionPress(session);
                        }
                      }}
                    >
                      <View style={[styles.sessionIcon, { backgroundColor: color + '14' }]}>
                        {isCompleted ? (
                          <IconSymbol name="checkmark" size={18} color={Colors.success} />
                        ) : session.isFullWorkout ? (
                          <IconSymbol name="figure.boxing" size={18} color={Colors.accent} />
                        ) : icon.isFlame ? (
                          <FlameIcon size={18} />
                        ) : (
                          <IconSymbol name={icon.name as any} size={18} color={color} />
                        )}
                      </View>

                      <View style={styles.sessionInfo}>
                        <Text style={[styles.sessionName, isCompleted && styles.sessionNameDone]}>
                          {session.label}
                        </Text>
                        {session.isFullWorkout ? (
                          <View style={styles.fullWorkoutMeta}>
                            <View style={styles.fullWorkoutModeDots}>
                              {(['combo', 'defense', 'tempo'] as TrainingMode[]).map((m) => (
                                <View key={m} style={[styles.fullWorkoutDot, { backgroundColor: MODE_COLORS[m] }]} />
                              ))}
                            </View>
                            <Text style={styles.sessionReason}>{session.estimatedDuration}</Text>
                          </View>
                        ) : (
                          <Text style={styles.sessionReason} numberOfLines={2}>{session.reason}</Text>
                        )}
                      </View>

                      <View style={styles.sessionRight}>
                        {isCompleted ? (
                          <Text style={styles.sessionDoneText}>Done</Text>
                        ) : (
                          <View style={[styles.goButton, { backgroundColor: color }]}>
                            <Text style={styles.goText}>GO</Text>
                            <IconSymbol name="arrow.right" size={10} color="#fff" />
                          </View>
                        )}
                      </View>
                    </TouchableOpacity>
                  );
                })}

                {allCompleted && (
                  <View style={styles.completedBanner}>
                    <IconSymbol name="checkmark.circle.fill" size={16} color={Colors.success} />
                    <Text style={styles.completedText}>All scheduled sessions complete</Text>
                  </View>
                )}
              </View>
            ) : null}

            {/* 3. Next Rank Progress */}
            <View style={styles.rankProgressCard}>
              <Text style={styles.rankProgressLabel}>NEXT RANK</Text>

              {isChampion ? (
                <View style={styles.rankChampionState}>
                  <IconSymbol name="trophy.fill" size={28} color={Colors.gold} />
                  <Text style={styles.rankChampionText}>Maximum rank achieved</Text>
                </View>
              ) : (
                <>
                  <View style={styles.rankCurrentRow}>
                    <RankBadgeIcon tier={currentTier.label} color={currentTier.color} size={0.45} />
                    <View style={styles.rankCurrentInfo}>
                      <Text style={styles.rankTierLabel}>{currentTier.label}</Text>
                    </View>
                    <Text style={styles.rankRatingValue}>{careerRating}</Text>
                  </View>

                  <View style={styles.rankProgressTrack}>
                    <View
                      style={[
                        styles.rankProgressFill,
                        {
                          width: `${Math.min(100, Math.max(0, progressPct))}%`,
                          backgroundColor: currentTier.color,
                        },
                      ]}
                    />
                  </View>

                  <Text style={styles.rankPointsToNext}>
                    {pointsToNext} points to {nextTier?.label}
                  </Text>

                  <View style={styles.rankTargets}>
                    {groupTargets.map((g) => (
                      <View key={g.key} style={styles.rankTargetRow}>
                        <Text style={[styles.rankTargetLabel, g.met && styles.rankTargetMet]}>{g.label}</Text>
                        <Text style={[styles.rankTargetCurrent, g.met && styles.rankTargetMet]}>
                          {g.current}
                        </Text>
                        <IconSymbol
                          name="arrow.right"
                          size={8}
                          color={g.met ? Colors.success : Colors.textMuted}
                        />
                        <Text style={[styles.rankTargetValue, g.met && styles.rankTargetMet]}>
                          {g.target}
                        </Text>
                        {g.met && (
                          <IconSymbol name="checkmark" size={10} color={Colors.success} />
                        )}
                      </View>
                    ))}
                  </View>
                </>
              )}
            </View>

            {/* 3b. Training Levels */}
            <View style={styles.trainingLevelsCard}>
              <Text style={styles.trainingLevelsTitle}>TRAINING LEVELS</Text>
              <View style={styles.trainingLevelsGrid}>
                {trainingLevels.map((item) => (
                  <TouchableOpacity
                    key={item.mode}
                    style={styles.trainingLevelItem}
                    activeOpacity={0.7}
                    onPress={() => handleModePress(item.mode)}
                  >
                    <View style={styles.trainingLevelHeader}>
                      <View style={[styles.trainingLevelDot, { backgroundColor: item.color }]} />
                      <Text style={styles.trainingLevelLabel}>{item.label}</Text>
                    </View>
                    <View style={styles.trainingLevelDotsRow}>
                      {[1, 2, 3, 4, 5].map((lvl) => (
                        <View
                          key={lvl}
                          style={[
                            styles.trainingLevelSegment,
                            lvl <= item.level
                              ? { backgroundColor: item.color }
                              : { backgroundColor: 'rgba(255,255,255,0.06)' },
                          ]}
                        />
                      ))}
                    </View>
                    <Text style={[styles.trainingLevelValue, { color: item.color }]}>
                      Lvl {item.level}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Combo Mastery card */}
            <TouchableOpacity
              style={styles.comboMasteryCard}
              activeOpacity={0.7}
              onPress={() => router.push('/train/combo-mastery')}
            >
              <View style={styles.comboMasteryBody}>
                <View style={[styles.comboMasteryIcon, { backgroundColor: Colors.accent + '14' }]}>
                  <FlameIcon size={16} />
                </View>
                <View style={styles.comboMasteryInfo}>
                  <Text style={styles.comboMasteryTitle}>Combo Mastery</Text>
                  <Text style={styles.comboMasterySubtitle}>
                    {masteryStats.mastered}/{masteryStats.total} mastered
                  </Text>
                </View>
                <IconSymbol name="chevron.right" size={14} color={Colors.textMuted} />
              </View>
            </TouchableOpacity>

            {/* 4. Rematch */}
            {rematch && rematch.status === 'won' ? (
              <View style={[styles.rematchCard, styles.rematchCardWon]}>
                <Text style={[styles.rematchLabel, { color: Colors.success }]}>REMATCH WON</Text>
                <View style={styles.rematchBody}>
                  <View style={[styles.rematchIconBg, { backgroundColor: Colors.success + '14' }]}>
                    <IconSymbol name="checkmark.circle.fill" size={18} color={Colors.success} />
                  </View>
                  <View style={styles.rematchInfo}>
                    <Text style={styles.rematchModeName}>{MODE_FULL_LABELS[rematch.mode]}</Text>
                    <View style={styles.rematchScoreRow}>
                      <Text style={styles.rematchOldScore}>{rematch.score}</Text>
                      <IconSymbol name="arrow.right" size={10} color={Colors.success} />
                      <Text style={styles.rematchNewScore}>{rematch.newScore}</Text>
                    </View>
                  </View>
                  <View style={styles.rematchWonBadge}>
                    <IconSymbol name="flame.fill" size={12} color={Colors.gold} />
                  </View>
                </View>
              </View>
            ) : rematch && rematch.status === 'lost' ? (
              <TouchableOpacity
                style={styles.rematchCard}
                activeOpacity={0.7}
                onPress={() => router.push({ pathname: '/train/workout-intro', params: { mode: rematch.mode } })}
              >
                <Text style={styles.rematchLabel}>REMATCH</Text>
                <View style={styles.rematchBody}>
                  <View style={[styles.rematchIconBg, { backgroundColor: MODE_COLORS[rematch.mode] + '14' }]}>
                    {MODE_ICONS[rematch.mode].isFlame ? (
                      <FlameIcon size={16} />
                    ) : (
                      <IconSymbol
                        name={MODE_ICONS[rematch.mode].name as any}
                        size={16}
                        color={MODE_COLORS[rematch.mode]}
                      />
                    )}
                  </View>
                  <View style={styles.rematchInfo}>
                    <Text style={styles.rematchModeName}>{MODE_FULL_LABELS[rematch.mode]}</Text>
                    <View style={styles.rematchScoreRow}>
                      <Text style={styles.rematchOldScore}>{rematch.score}</Text>
                      <IconSymbol name="arrow.right" size={10} color={Colors.textMuted} />
                      <Text style={[styles.rematchNewScore, { color: Colors.textSecondary }]}>{rematch.newScore}</Text>
                    </View>
                  </View>
                  <View style={[styles.rematchCta, { backgroundColor: MODE_COLORS[rematch.mode] }]}>
                    <Text style={styles.rematchCtaText}>Again?</Text>
                  </View>
                </View>
              </TouchableOpacity>
            ) : rematch ? (
              <TouchableOpacity
                style={styles.rematchCard}
                activeOpacity={0.7}
                onPress={() => router.push({ pathname: '/train/workout-intro', params: { mode: rematch.mode } })}
              >
                <Text style={styles.rematchLabel}>REMATCH</Text>
                <View style={styles.rematchBody}>
                  <View style={[styles.rematchIconBg, { backgroundColor: MODE_COLORS[rematch.mode] + '14' }]}>
                    {MODE_ICONS[rematch.mode].isFlame ? (
                      <FlameIcon size={16} />
                    ) : (
                      <IconSymbol
                        name={MODE_ICONS[rematch.mode].name as any}
                        size={16}
                        color={MODE_COLORS[rematch.mode]}
                      />
                    )}
                  </View>
                  <View style={styles.rematchInfo}>
                    <Text style={styles.rematchModeName}>
                      {MODE_FULL_LABELS[rematch.mode]} — {rematch.score}/100
                    </Text>
                    <Text style={styles.rematchTimeAgo}>
                      {rematch.daysAgo === 0 ? 'Today' : rematch.daysAgo === 1 ? '1d ago' : `${rematch.daysAgo}d ago`}
                    </Text>
                  </View>
                  <View style={[styles.rematchCta, { backgroundColor: MODE_COLORS[rematch.mode] }]}>
                    <Text style={styles.rematchCtaText}>Beat it?</Text>
                  </View>
                </View>
              </TouchableOpacity>
            ) : null}

            {/* Plan explainer modal */}
            <Modal
              visible={showPlanExplainer}
              transparent
              animationType="fade"
              onRequestClose={() => { setShowPlanExplainer(false); setExpandedDay(null); }}
            >
              <TouchableOpacity
                style={styles.modalOverlay}
                activeOpacity={1}
                onPress={() => { setShowPlanExplainer(false); setExpandedDay(null); }}
              >
                <ScrollView style={styles.modalScrollWrap} bounces={false}>
                <TouchableOpacity activeOpacity={1} onPress={() => {}}>
                <View style={styles.modalContent}>
                  <View style={styles.modalHeader}>
                    <Text style={styles.modalTitle}>Your Weekly Plan</Text>
                    <TouchableOpacity onPress={() => { setShowPlanExplainer(false); setExpandedDay(null); }}>
                      <IconSymbol name="xmark" size={16} color={Colors.textMuted} />
                    </TouchableOpacity>
                  </View>

                  {/* Summary header */}
                  <View style={styles.planSummary}>
                    <View style={styles.planSummaryTop}>
                      <Text style={styles.planSummaryCount}>
                        {schedule!.totalSessions} sessions · {schedule!.trainingDays} days
                      </Text>
                    </View>
                    <View style={styles.planSummaryChips}>
                      {(Object.keys(weeklyModeCounts) as TrainingMode[]).map((m) => {
                        const count = weeklyModeCounts[m];
                        if (count === 0) return null;
                        return (
                          <View key={m} style={[styles.planSummaryChip, { backgroundColor: MODE_COLORS[m] + '18' }]}>
                            <View style={[styles.planSummaryChipDot, { backgroundColor: MODE_COLORS[m] }]} />
                            <Text style={[styles.planSummaryChipText, { color: MODE_COLORS[m] }]}>{MODE_LABELS[m]} {count}x</Text>
                          </View>
                        );
                      })}
                    </View>
                  </View>

                  {/* 4-week cycle overview */}
                  {cycleWeeks.length > 0 && (
                    <View style={styles.cycleOverview}>
                      <Text style={styles.cycleOverviewTitle}>4-WEEK CYCLE</Text>
                      <View style={styles.cycleWeeksRow}>
                        {cycleWeeks.map((cw) => (
                          <View
                            key={cw.cycleWeek}
                            style={[
                              styles.cycleWeekItem,
                              cw.isCurrent && styles.cycleWeekItemCurrent,
                            ]}
                          >
                            <IconSymbol name={cw.cycleIcon as any} size={12} color={cw.cycleColor} />
                            <Text style={[styles.cycleWeekNumber, cw.isCurrent && { color: Colors.accent }]}>
                              Wk {cw.cycleWeek}
                            </Text>
                            <Text style={styles.cycleWeekLabel} numberOfLines={1}>
                              {cw.cycleName.replace(' Emphasis', '')}
                            </Text>
                          </View>
                        ))}
                      </View>
                      {projectedImprovement && (
                        <View style={styles.projectedRow}>
                          {(['offense', 'defense', 'conditioning'] as const).map((group) => (
                            <View key={group} style={styles.projectedChip}>
                              <Text style={styles.projectedLabel}>{group.charAt(0).toUpperCase() + group.slice(1)}</Text>
                              <Text style={styles.projectedValue}>+{projectedImprovement[group]}</Text>
                            </View>
                          ))}
                        </View>
                      )}
                    </View>
                  )}

                  {/* Collapsed day rows */}
                  <View style={styles.planDaysList}>
                    {schedule!.days.map((day) => {
                      const isToday = day.dayIndex === todayIndex;
                      const isExpanded = expandedDay === day.dayIndex;
                      const isRestOnly = day.isRestDay && day.sessions.length === 0;
                      const isRecoveryDay = day.isRestDay && day.sessions.length > 0;
                      const completed = isDayCompleted(day);

                      return (
                        <View key={day.dayIndex}>
                          <TouchableOpacity
                            style={[
                              styles.planDayRow,
                              isToday && styles.planDayRowToday,
                              isExpanded && !isRestOnly && styles.planDayRowExpanded,
                            ]}
                            activeOpacity={isRestOnly ? 1 : 0.7}
                            onPress={() => {
                              if (isRestOnly) return;
                              setExpandedDay(isExpanded ? null : day.dayIndex);
                            }}
                          >
                            <Text style={[
                              styles.planDayLabel,
                              isToday && styles.planDayLabelToday,
                            ]}>
                              {day.dayLabel}{isToday ? ' (Today)' : ''}
                            </Text>

                            <View style={styles.planDayDots}>
                              {isRestOnly ? (
                                <Text style={styles.planDayRestLabel}>Rest</Text>
                              ) : isRecoveryDay ? (
                                <View style={[styles.planDayDot, { backgroundColor: MODE_COLORS.cardio, opacity: 0.5 }]} />
                              ) : day.sessions.some(s => s.isFullWorkout) ? (
                                (['combo', 'defense', 'tempo'] as TrainingMode[]).map((m, i) => (
                                  <View key={i} style={[styles.planDayDot, { backgroundColor: MODE_COLORS[m] }]} />
                                ))
                              ) : (
                                day.sessions.filter(s => !s.isOptional).map((s, i) => (
                                  <View key={i} style={[styles.planDayDot, { backgroundColor: MODE_COLORS[s.mode] }]} />
                                ))
                              )}
                            </View>

                            {completed && (
                              <IconSymbol name="checkmark.circle.fill" size={14} color={Colors.success} />
                            )}

                            {!isRestOnly && (
                              <IconSymbol
                                name={isExpanded ? 'chevron.down' : 'chevron.right'}
                                size={10}
                                color={Colors.textMuted}
                              />
                            )}
                          </TouchableOpacity>

                          {/* Expanded sessions */}
                          {isExpanded && !isRestOnly && (
                            <View style={styles.planDayExpanded}>
                              {day.sessions.map((session, si) => {
                                const color = session.isFullWorkout ? Colors.accent : MODE_COLORS[session.mode];
                                const icon = MODE_ICONS[session.mode];
                                return (
                                  <View key={si} style={styles.modalSessionRow}>
                                    <View style={[styles.modalSessionIcon, { backgroundColor: color + '14' }]}>
                                      {session.isFullWorkout ? (
                                        <IconSymbol name="figure.boxing" size={14} color={Colors.accent} />
                                      ) : icon.isFlame ? (
                                        <FlameIcon size={14} />
                                      ) : (
                                        <IconSymbol name={icon.name as any} size={14} color={color} />
                                      )}
                                    </View>
                                    <View style={styles.modalSessionInfo}>
                                      <Text style={styles.modalSessionName}>
                                        {session.isFullWorkout
                                          ? 'Full Workout'
                                          : session.isOptional
                                            ? 'Active Recovery (Optional)'
                                            : MODE_FULL_LABELS[session.mode]}
                                      </Text>
                                      <Text style={styles.modalSessionReason}>{session.reason}</Text>
                                      {session.isFullWorkout && (
                                        <View style={[styles.fullWorkoutModeDots, { marginTop: 4 }]}>
                                          {(['combo', 'defense', 'tempo'] as TrainingMode[]).map((m) => (
                                            <View key={m} style={[styles.fullWorkoutDot, { backgroundColor: MODE_COLORS[m] }]} />
                                          ))}
                                        </View>
                                      )}
                                    </View>
                                  </View>
                                );
                              })}
                            </View>
                          )}
                        </View>
                      );
                    })}
                  </View>

                  <View style={styles.modalFooter}>
                    <Text style={styles.modalFooterText}>
                      This plan adapts weekly based on your skill ratings and weak areas.
                    </Text>
                  </View>
                </View>
                </TouchableOpacity>
                </ScrollView>
              </TouchableOpacity>
            </Modal>

            {/* Choose your own — standalone card */}
            <View style={styles.chooseOwnCard}>
              <TouchableOpacity
                style={styles.chooseOwnHeader}
                activeOpacity={0.7}
                onPress={() => setShowAllModes(!showAllModes)}
              >
                <View style={styles.chooseOwnHeaderLeft}>
                  <View style={styles.chooseOwnIconBg}>
                    <IconSymbol name="square.grid.2x2" size={14} color={Colors.textSecondary} />
                  </View>
                  <Text style={styles.chooseOwnTitle}>Choose Your Own</Text>
                </View>
                <IconSymbol
                  name={showAllModes ? 'chevron.up' : 'chevron.down'}
                  size={12}
                  color={Colors.textMuted}
                />
              </TouchableOpacity>

              {showAllModes && (
                <View style={styles.modeChips}>
                  {ALL_MODES.map((mode) => {
                    const color = MODE_COLORS[mode];
                    const icon = MODE_ICONS[mode];
                    return (
                      <TouchableOpacity
                        key={mode}
                        style={[styles.modeChip, { borderColor: color + '30' }]}
                        activeOpacity={0.7}
                        onPress={() => handleModePress(mode)}
                      >
                        <View style={[styles.modeChipIcon, { backgroundColor: color + '14' }]}>
                          {icon.isFlame ? (
                            <FlameIcon size={16} />
                          ) : (
                            <IconSymbol name={icon.name as any} size={16} color={color} />
                          )}
                        </View>
                        <Text style={styles.modeChipLabel}>{MODE_LABELS[mode]}</Text>
                        <IconSymbol name="chevron.right" size={10} color={Colors.textMuted} />
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </View>

            {/* Technique Boosters */}
            <View style={styles.boosterSection}>
              <Text style={styles.boosterSectionTitle}>TECHNIQUE BOOSTERS</Text>
              {techniqueSections.map((section) => {
                const isOpen = expandedCategory === section.category;
                return (
                  <View key={section.category}>
                    <TouchableOpacity
                      style={styles.boosterCategoryHeader}
                      activeOpacity={0.7}
                      onPress={() => handleCategoryPress(section.category)}
                    >
                      <View style={[styles.boosterCategoryDot, { backgroundColor: section.color }]} />
                      <Text style={styles.boosterCategoryLabel}>{section.label}</Text>
                      <Text style={styles.boosterCategoryCount}>{section.tips.length}</Text>
                      <IconSymbol
                        name={isOpen ? 'chevron.down' : 'chevron.right'}
                        size={10}
                        color={Colors.textMuted}
                      />
                    </TouchableOpacity>
                    {isOpen && (
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.boosterCardRow}
                      >
                        {section.tips.map((tip) => {
                          const resolvedTip = (stance && stance !== 'not_sure' && tip.stanceSpecific?.[stance])
                            ? tip.stanceSpecific[stance]!
                            : tip.tip;
                          return (
                            <TouchableOpacity
                              key={tip.id}
                              style={styles.boosterCard}
                              activeOpacity={0.8}
                              onPress={() => router.push({ pathname: '/train/technique/[id]', params: { id: tip.id } })}
                            >
                              <LinearGradient
                                colors={[section.color + '30', section.color + '08']}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 1 }}
                                style={styles.boosterCardGradient}
                              >
                                <View style={styles.boosterCardContent}>
                                  <Text style={styles.boosterCardTitle}>{tip.title}</Text>
                                  <Text
                                    style={styles.boosterCardSubtitle}
                                    numberOfLines={2}
                                  >
                                    {resolvedTip}
                                  </Text>
                                </View>
                                <View style={styles.boosterCardFooter}>
                                  <View style={[styles.boosterCardChip, { backgroundColor: section.color + '25' }]}>
                                    <Text style={[styles.boosterCardChipText, { color: section.color }]}>
                                      {section.label}
                                    </Text>
                                  </View>
                                  {tip.stanceSpecific && stance && stance !== 'not_sure' && tip.stanceSpecific[stance] && (
                                    <View style={[styles.boosterCardChip, { backgroundColor: 'rgba(255,255,255,0.08)' }]}>
                                      <Text style={styles.boosterCardChipTextMuted}>
                                        {stance.charAt(0).toUpperCase() + stance.slice(1)}
                                      </Text>
                                    </View>
                                  )}
                                </View>
                              </LinearGradient>
                            </TouchableOpacity>
                          );
                        })}
                      </ScrollView>
                    )}
                  </View>
                );
              })}
            </View>

            {/* How it works */}
            <TouchableOpacity
              style={styles.howItWorksToggle}
              activeOpacity={0.7}
              onPress={() => setShowHowItWorks(!showHowItWorks)}
            >
              <View style={styles.howItWorksToggleLeft}>
                <IconSymbol name="questionmark.circle" size={14} color={Colors.textMuted} />
                <Text style={styles.howItWorksToggleText}>How weekly training works</Text>
              </View>
              <IconSymbol
                name={showHowItWorks ? 'chevron.up' : 'chevron.down'}
                size={10}
                color={Colors.textMuted}
              />
            </TouchableOpacity>

            {showHowItWorks && (
              <View style={styles.howItWorksContent}>
                <View style={styles.hiwSection}>
                  <View style={styles.hiwIconRow}>
                    <IconSymbol name="calendar" size={14} color={Colors.accent} />
                    <Text style={styles.hiwTitle}>Personalized Schedule</Text>
                  </View>
                  <Text style={styles.hiwBody}>
                    Your weekly plan is built from your onboarding profile — experience level, training frequency, goals, and style. Each week targets the right mix of offense, defense, and conditioning.
                  </Text>
                </View>

                <View style={styles.hiwDivider} />

                <View style={styles.hiwSection}>
                  <View style={styles.hiwIconRow}>
                    <IconSymbol name="arrow.triangle.2.circlepath" size={14} color={Colors.gold} />
                    <Text style={styles.hiwTitle}>Adapts Every Week</Text>
                  </View>
                  <Text style={styles.hiwBody}>
                    As your skill ratings change from training, the schedule automatically shifts to target your weak areas. It also cycles emphasis across a 4-week period to keep things fresh.
                  </Text>
                </View>

                <View style={styles.hiwDivider} />

                <View style={styles.hiwSection}>
                  <View style={styles.hiwIconRow}>
                    <IconSymbol name="checkmark.circle" size={14} color={Colors.success} />
                    <Text style={styles.hiwTitle}>Flexible Completion</Text>
                  </View>
                  <Text style={styles.hiwBody}>
                    Sessions count when you do the right mode on the scheduled day. Missed a day? You can catch up later in the week and it still counts. But you can't pre-complete future sessions.
                  </Text>
                </View>

                <View style={styles.hiwDivider} />

                <View style={styles.hiwSection}>
                  <View style={styles.hiwIconRow}>
                    <IconSymbol name="figure.run" size={14} color="#34C759" />
                    <Text style={styles.hiwTitle}>Active Recovery</Text>
                  </View>
                  <Text style={styles.hiwBody}>
                    On some rest days, you'll see an optional light cardio session. This builds conditioning without overtraining — skip it if you need full rest.
                  </Text>
                </View>

                <View style={styles.hiwDivider} />

                <View style={styles.hiwSection}>
                  <View style={styles.hiwIconRow}>
                    <IconSymbol name="shuffle" size={14} color="#AF52DE" />
                    <Text style={styles.hiwTitle}>Choose Your Own</Text>
                  </View>
                  <Text style={styles.hiwBody}>
                    Want to go off-plan? Use "Or choose your own" to pick any mode. These sessions still improve your ratings but won't fill scheduled slots from other days.
                  </Text>
                </View>
              </View>
            )}
          </>
        ) : (
          <>
            {/* No schedule — original mode cards */}
            <View style={styles.quickStats}>
              <View style={styles.quickStat}>
                <FlameIcon size={14} />
                <Text style={styles.quickStatText}>5 modes</Text>
              </View>
              <View style={styles.quickStatDot} />
              <View style={styles.quickStat}>
                <IconSymbol name="clock.fill" size={14} color={Colors.textMuted} />
                <Text style={styles.quickStatText}>1:40 - 2:00 per round</Text>
              </View>
            </View>

            <View style={styles.modes}>
              <ModeCard
                title="Guided Combos"
                description="Follow called combo sequences with progressive difficulty. AI analyzes your execution."
                duration="2:00"
                customIcon={<FlameIcon size={22} />}
                color={Colors.accent}
                onPress={() => handleModePress('combo')}
              />
              <ModeCard
                title="Tempo Round"
                description="Dynamic pace coaching across 4 phases. Build sustained output and conditioning."
                duration="2:00"
                icon="bolt.fill"
                color={Colors.gold}
                onPress={() => handleModePress('tempo')}
              />
              <ModeCard
                title="Defense Drill"
                description="3-phase drill: head movement, defense + counter, footwork. Builds real defensive skill."
                duration="1:40"
                icon="shield.fill"
                color="#007AFF"
                onPress={() => handleModePress('defense')}
              />
              <ModeCard
                title="AI Sparring"
                description="Virtual opponent calls attacks — defend then counter-punch. Builds both offense and defense simultaneously."
                duration="3:30"
                icon="person.2.fill"
                color="#AF52DE"
                onPress={() => handleModePress('sparring')}
              />
              <ModeCard
                title="Cardio"
                description="Log external cardio: jump rope, shadow boxing, running, cycling, burpees. Timer or manual entry."
                duration="Flex"
                icon="figure.run"
                color="#34C759"
                onPress={() => handleModePress('cardio')}
              />
            </View>

            <View style={styles.tipCard}>
              <View style={styles.tipIcon}>
                <IconSymbol name="lightbulb.fill" size={14} color={Colors.gold} />
              </View>
              <Text style={styles.tipText}>
                Each training session is analyzed to update your fighter rating. Consistency is key.
              </Text>
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

// =============================================================================
// HELPERS
// =============================================================================

function getNextSessionDay(schedule: NonNullable<ReturnType<typeof useWeeklySchedule>['schedule']>): string {
  const now = new Date();
  const jsDay = now.getDay();
  const todayIdx = jsDay === 0 ? 6 : jsDay - 1;
  for (let offset = 1; offset <= 7; offset++) {
    const idx = (todayIdx + offset) % 7;
    const day = schedule.days[idx];
    if (!day.isRestDay && day.sessions.length > 0) {
      return day.dayLabel;
    }
  }
  return 'Monday';
}

// =============================================================================
// STYLES
// =============================================================================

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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginTop: Spacing.md,
    marginBottom: Spacing.md,
  },
  title: {
    fontSize: 34,
    fontWeight: '900',
    color: Colors.text,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 15,
    color: Colors.textSecondary,
    marginTop: 4,
  },

  // Streak badge
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,59,48,0.1)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
    marginTop: 4,
  },
  streakText: {
    fontSize: 16,
    fontWeight: '900',
    color: Colors.accent,
  },

  // Week-at-a-glance strip
  weekStrip: {
    backgroundColor: Glass.bg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: 14,
    marginBottom: Spacing.md,
  },
  weekStripHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  weekStripLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  weekStripTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 2,
  },
  weekStripProgress: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  weekStripBar: {
    height: 3,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 12,
  },
  weekStripFill: {
    height: '100%',
    backgroundColor: Colors.success,
    borderRadius: 2,
  },
  dayStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dayCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 4,
    borderRadius: 6,
  },
  dayCellToday: {
    borderWidth: 1,
    borderColor: Colors.accent + '40',
    backgroundColor: 'rgba(255,59,48,0.04)',
  },
  dayLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textMuted,
    letterSpacing: 0.5,
    marginBottom: 5,
  },
  dayLabelToday: {
    color: Colors.accent,
  },
  dotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    height: 10,
  },
  modeDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  restDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },

  // Active recovery card
  activeRecoveryCard: {
    backgroundColor: Glass.bg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Glass.border,
    borderLeftWidth: 3,
    borderLeftColor: '#34C759',
    padding: 18,
    marginBottom: Spacing.md,
    gap: 10,
  },
  optionalBadge: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textMuted,
    letterSpacing: 1,
    backgroundColor: 'rgba(255,255,255,0.05)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BorderRadius.full,
    overflow: 'hidden',
  },
  recoveryHint: {
    fontSize: 12,
    color: Colors.textMuted,
    textAlign: 'center',
    fontStyle: 'italic',
    paddingTop: 4,
  },

  // Rest day card
  restCard: {
    alignItems: 'center',
    backgroundColor: Glass.bg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Glass.border,
    paddingVertical: 40,
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
    gap: 10,
  },
  restTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
  },
  restMessage: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  restNext: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
    marginTop: 4,
  },

  // Today's plan card
  todayCard: {
    backgroundColor: Glass.bg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Glass.border,
    borderLeftWidth: 3,
    borderLeftColor: Colors.accent,
    padding: 18,
    marginBottom: Spacing.md,
    gap: 10,
  },
  todayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  todayLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  todayDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.accent,
  },
  todayLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.accent,
    letterSpacing: 2,
  },
  todayDay: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
    letterSpacing: 1,
  },

  // Session rows
  sessionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(255,255,255,0.02)',
    borderRadius: BorderRadius.md,
  },
  sessionRowDone: {
    opacity: 0.45,
  },
  sessionIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sessionInfo: {
    flex: 1,
    gap: 2,
  },
  sessionName: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  sessionNameDone: {
    textDecorationLine: 'line-through',
    color: Colors.textSecondary,
  },
  sessionReason: {
    fontSize: 12,
    color: Colors.textMuted,
    lineHeight: 17,
  },
  sessionRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sessionDoneText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.success,
  },
  goButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: BorderRadius.full,
  },
  goText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: 1,
  },
  completedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    marginTop: 2,
  },
  completedText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.success,
  },

  // Rank progress card
  rankProgressCard: {
    backgroundColor: Glass.bg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: 14,
    marginBottom: Spacing.md,
  },
  rankProgressLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 2,
    marginBottom: 12,
  },
  rankCurrentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  rankCurrentInfo: {
    flex: 1,
  },
  rankTierLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  rankRatingValue: {
    fontSize: 18,
    fontWeight: '900',
    color: Colors.text,
  },
  rankProgressTrack: {
    height: 5,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 8,
  },
  rankProgressFill: {
    height: '100%',
    borderRadius: 3,
  },
  rankPointsToNext: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginBottom: 8,
  },
  rankTargets: {
    gap: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.04)',
  },
  rankTargetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rankTargetLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
    width: 90,
  },
  rankTargetCurrent: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
    width: 24,
    textAlign: 'right',
  },
  rankTargetValue: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textMuted,
    width: 24,
  },
  rankTargetMet: {
    color: Colors.success,
  },
  rankChampionState: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
  },
  rankChampionText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.gold,
  },

  // Training levels
  trainingLevelsCard: {
    backgroundColor: Glass.bg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: 14,
    marginBottom: Spacing.md,
  },
  trainingLevelsTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 2,
    marginBottom: 12,
  },
  trainingLevelsGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  trainingLevelItem: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  trainingLevelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  trainingLevelDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  trainingLevelLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  trainingLevelDotsRow: {
    flexDirection: 'row',
    gap: 3,
    width: '100%',
  },
  trainingLevelSegment: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
  trainingLevelValue: {
    fontSize: 11,
    fontWeight: '800',
  },

  // Rematch card
  rematchCard: {
    backgroundColor: Glass.bg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: 18,
    marginBottom: Spacing.md,
  },
  rematchLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 2,
    marginBottom: 10,
  },
  rematchBody: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rematchIconBg: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rematchInfo: {
    flex: 1,
    gap: 1,
  },
  rematchModeName: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  rematchTimeAgo: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  rematchScoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  rematchOldScore: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textMuted,
    textDecorationLine: 'line-through',
  },
  rematchNewScore: {
    fontSize: 16,
    fontWeight: '900',
    color: Colors.success,
  },
  rematchCardWon: {
    borderColor: 'rgba(52,199,89,0.25)',
  },
  rematchWonBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,215,0,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rematchCta: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: BorderRadius.full,
  },
  rematchCtaText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: 0.5,
  },

  // Kept for plan explainer modal
  weeklyFocusTap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  weeklyFocusTapText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.accent,
  },
  focusGroupDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },

  // Plan explainer modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
  },
  modalScrollWrap: {
    maxHeight: '80%',
    flexGrow: 0,
    width: '100%',
  },
  modalContent: {
    backgroundColor: Colors.surface,
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: Glass.border,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
  },
  modalSubtitle: {
    fontSize: 12,
    color: Colors.textMuted,
    marginBottom: 16,
  },
  modalDays: {
    gap: 14,
    marginBottom: 14,
  },
  modalDayBlock: {
    gap: 8,
  },
  modalDayLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.textSecondary,
    letterSpacing: 1,
  },
  modalDayLabelToday: {
    color: Colors.accent,
  },
  modalDayLabelRecovery: {
    color: '#34C759',
    fontWeight: '600',
  },
  modalSessionRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingLeft: 4,
  },
  modalSessionIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  modalSessionInfo: {
    flex: 1,
    gap: 1,
  },
  modalSessionName: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  modalSessionReason: {
    fontSize: 11,
    color: Colors.textMuted,
    lineHeight: 15,
  },
  modalTotals: {
    paddingTop: 12,
    paddingBottom: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
  },
  modalTotalsLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 2,
    marginBottom: 8,
  },
  modalTotalsRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  modalTotalChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  modalTotalDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  modalTotalText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  modalFooter: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
  },
  modalFooterText: {
    fontSize: 11,
    color: Colors.textMuted,
    textAlign: 'center',
    fontStyle: 'italic',
  },

  // Plan summary header
  planSummary: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
    gap: 10,
  },
  planSummaryTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  planSummaryFocus: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  planSummaryCount: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  planSummaryChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  planSummaryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  planSummaryChipDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  planSummaryChipText: {
    fontSize: 11,
    fontWeight: '700',
  },

  // Collapsed day rows
  planDaysList: {
    gap: 2,
    marginBottom: 14,
  },
  planDayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 10,
    gap: 8,
  },
  planDayRowToday: {
    borderWidth: 1,
    borderColor: Colors.accent + '35',
    backgroundColor: 'rgba(255,59,48,0.04)',
  },
  planDayRowExpanded: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  planDayLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
    width: 90,
  },
  planDayLabelToday: {
    color: Colors.accent,
  },
  planDayDots: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  planDayDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  planDayRestLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  planDayExpanded: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderBottomLeftRadius: 10,
    borderBottomRightRadius: 10,
    paddingHorizontal: 12,
    paddingBottom: 12,
    paddingTop: 4,
    gap: 8,
    marginBottom: 2,
  },

  // Technique boosters
  boosterSection: {
    marginTop: Spacing.md,
    marginBottom: Spacing.md,
    gap: 4,
  },
  boosterSectionTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 2,
    marginBottom: 6,
  },
  boosterCategoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    gap: 8,
  },
  boosterCategoryDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  boosterCategoryLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  boosterCategoryCount: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
    backgroundColor: 'rgba(255,255,255,0.05)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
    overflow: 'hidden',
  },
  boosterCardRow: {
    paddingVertical: 6,
    paddingRight: Spacing.lg,
    gap: 12,
  },
  boosterCard: {
    width: 200,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Glass.border,
  },
  boosterCardGradient: {
    flex: 1,
    padding: 16,
    justifyContent: 'space-between',
    minHeight: 180,
  },
  boosterCardContent: {
    flex: 1,
    gap: 8,
  },
  boosterCardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  boosterCardSubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 19,
  },
  boosterCardFooter: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 12,
  },
  boosterCardChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: BorderRadius.full,
  },
  boosterCardChipText: {
    fontSize: 11,
    fontWeight: '700',
  },
  boosterCardChipTextMuted: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
  },

  // Choose your own — card
  chooseOwnCard: {
    backgroundColor: Glass.bg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Glass.border,
    marginBottom: Spacing.md,
    overflow: 'hidden',
  },
  chooseOwnHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  chooseOwnHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  chooseOwnIconBg: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chooseOwnTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  modeChips: {
    gap: 8,
    marginBottom: Spacing.md,
  },
  modeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: Glass.bg,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  modeChipIcon: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeChipLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
  },

  // Original mode cards (no-schedule fallback)
  quickStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: Spacing.lg,
    paddingVertical: 10,
    paddingHorizontal: 14,
    backgroundColor: Glass.bg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Glass.border,
    alignSelf: 'flex-start',
  },
  quickStat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  quickStatText: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  quickStatDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: Colors.textMuted,
  },
  modes: {
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },

  // How it works
  howItWorksToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 4,
    marginBottom: Spacing.sm,
  },
  howItWorksToggleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  howItWorksToggleText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  howItWorksContent: {
    backgroundColor: Glass.bg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: 16,
    marginBottom: Spacing.md,
    gap: 0,
  },
  hiwSection: {
    paddingVertical: 10,
    gap: 6,
  },
  hiwIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  hiwTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  hiwBody: {
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 18,
    paddingLeft: 22,
  },
  hiwDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },

  // Tip (no-schedule fallback)
  tipCard: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: Glass.bg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,215,0,0.1)',
    padding: 14,
    alignItems: 'flex-start',
    marginBottom: Spacing.md,
  },
  tipIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: 'rgba(255,215,0,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  tipText: {
    flex: 1,
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 19,
  },

  // Cycle indicator row
  cycleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  cycleText: {
    fontSize: 11,
    fontWeight: '700',
  },

  // Full Workout inline (scheduled session)
  fullWorkoutMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  fullWorkoutModeDots: {
    flexDirection: 'row',
    gap: 4,
  },
  fullWorkoutDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },

  // Combo Mastery card
  comboMasteryCard: {
    backgroundColor: Glass.bg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: 14,
    marginBottom: Spacing.md,
  },
  comboMasteryBody: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  comboMasteryIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  comboMasteryInfo: {
    flex: 1,
    gap: 2,
  },
  comboMasteryTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  comboMasterySubtitle: {
    fontSize: 12,
    color: Colors.textMuted,
  },

  // Plan modal cycle overview
  cycleOverview: {
    marginBottom: 14,
    gap: 8,
  },
  cycleOverviewTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 2,
  },
  cycleWeeksRow: {
    flexDirection: 'row',
    gap: 6,
  },
  cycleWeekItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  cycleWeekItemCurrent: {
    borderColor: Colors.accent + '40',
    backgroundColor: 'rgba(255,59,48,0.04)',
  },
  cycleWeekNumber: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  cycleWeekLabel: {
    fontSize: 9,
    fontWeight: '600',
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  projectedRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingTop: 6,
  },
  projectedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  projectedLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  projectedValue: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.success,
  },
});
