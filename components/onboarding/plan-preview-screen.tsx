import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Colors, Spacing, BorderRadius, Glass, GroupColors } from '@/constants/theme';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { TrainingFrequency } from '@/components/onboarding/frequency-screen';
import { TrainingGoal } from '@/components/onboarding/goals-screen';
import {
  FREQUENCY_CONFIG,
  GOAL_WEIGHTS,
  DAY_PATTERNS,
  MODE_LABELS,
  MODE_DURATIONS,
} from '@/lib/schedule';
import { TrainingMode } from '@/lib/types';

interface PlanPreviewScreenProps {
  frequency: TrainingFrequency;
  goal: TrainingGoal;
}

const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

const MODE_COLORS: Record<string, string> = {
  combo: GroupColors.offense,
  tempo: Colors.gold,
  defense: GroupColors.defense,
  cardio: GroupColors.conditioning,
  sparring: '#AF52DE',
};

const MODE_ICONS: Record<string, string> = {
  combo: 'flame.fill',
  tempo: 'bolt.fill',
  defense: 'shield.fill',
  cardio: 'heart.fill',
  sparring: 'person.2.fill',
};

interface PreviewDay {
  dayLabel: string;
  isTraining: boolean;
  isFullWorkout: boolean;
  sessions: { mode: TrainingMode; label: string; duration: string }[];
}

function buildPreviewWeek(frequency: TrainingFrequency, goal: TrainingGoal): PreviewDay[] {
  const config = FREQUENCY_CONFIG[frequency];
  const weights = GOAL_WEIGHTS[goal];
  const pattern = DAY_PATTERNS[config.days] || DAY_PATTERNS[Math.min(config.days, 7)];
  const trainingSet = new Set(pattern);

  // Determine mode distribution from weights
  const totalSessions = config.days * config.sessionsPerDay;
  const coreModes: TrainingMode[] = ['combo', 'defense', 'tempo'];
  const modeWeights: Record<string, number> = {
    combo: weights.offense,
    defense: weights.defense,
    tempo: weights.conditioning,
  };

  // Allocate sessions via largest-remainder
  const raw = coreModes.map(m => ({ mode: m, value: modeWeights[m] * totalSessions }));
  const floored = raw.map(r => ({
    ...r,
    floor: Math.floor(r.value),
    remainder: r.value - Math.floor(r.value),
  }));
  const allocated = floored.reduce((sum, r) => sum + r.floor, 0);
  const leftover = totalSessions - allocated;
  floored.sort((a, b) => b.remainder - a.remainder);
  for (let i = 0; i < leftover; i++) {
    floored[i].floor += 1;
  }

  // Ensure minimum 1 of each core mode
  if (totalSessions >= 3) {
    const zeroModes = floored.filter(f => f.floor === 0);
    if (zeroModes.length > 0) {
      floored.sort((a, b) => b.floor - a.floor);
      for (const z of zeroModes) {
        const donor = floored.find(f => f.floor > 1 && f.mode !== z.mode);
        if (donor) {
          donor.floor -= 1;
          z.floor = 1;
        }
      }
    }
  }

  // Build session list
  const sessionList: { mode: TrainingMode; label: string; duration: string }[] = [];
  for (const f of floored) {
    for (let i = 0; i < f.floor; i++) {
      sessionList.push({
        mode: f.mode,
        label: MODE_LABELS[f.mode],
        duration: MODE_DURATIONS[f.mode],
      });
    }
  }

  // Interleave by mode for variety
  const byMode: Record<string, typeof sessionList> = {};
  for (const s of sessionList) {
    if (!byMode[s.mode]) byMode[s.mode] = [];
    byMode[s.mode].push(s);
  }
  const interleaved: typeof sessionList = [];
  const modeKeys = Object.keys(byMode);
  let mi = 0;
  while (interleaved.length < sessionList.length) {
    const key = modeKeys[mi % modeKeys.length];
    if (byMode[key].length > 0) {
      interleaved.push(byMode[key].shift()!);
    }
    mi++;
    if (mi > sessionList.length * 3) break;
  }

  // Full workout day count (same logic as schedule.ts)
  const fullWorkoutCount = config.days >= 5 ? 2 : config.days >= 2 ? 1 : 0;
  const fullWorkoutDayIndices = new Set(pattern.slice(-fullWorkoutCount));

  // Distribute across days
  const days: PreviewDay[] = DAY_NAMES.map((label, idx) => ({
    dayLabel: label,
    isTraining: trainingSet.has(idx),
    isFullWorkout: fullWorkoutDayIndices.has(idx),
    sessions: [],
  }));

  let sessionIdx = 0;
  for (const dayIdx of pattern) {
    if (fullWorkoutDayIndices.has(dayIdx)) {
      // Full workout day shows as single entry
      days[dayIdx].sessions = [{
        mode: 'combo',
        label: 'Full Workout',
        duration: '~10-15 min',
      }];
    } else {
      for (let s = 0; s < config.sessionsPerDay && sessionIdx < interleaved.length; s++) {
        days[dayIdx].sessions.push(interleaved[sessionIdx]);
        sessionIdx++;
      }
    }
  }

  return days;
}

export function PlanPreviewScreen({ frequency, goal }: PlanPreviewScreenProps) {
  const previewWeek = useMemo(
    () => buildPreviewWeek(frequency, goal),
    [frequency, goal],
  );

  const config = FREQUENCY_CONFIG[frequency];
  const trainingDayCount = previewWeek.filter(d => d.isTraining).length;
  const totalSessions = previewWeek.reduce((sum, d) => sum + d.sessions.length, 0);

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
      <View style={styles.header}>
        <Text style={styles.title}>Your Training Plan</Text>
        <Text style={styles.subtitle}>
          Here's your personalized weekly schedule
        </Text>
      </View>

      {/* Summary badges */}
      <View style={styles.summaryRow}>
        <View style={styles.summaryBadge}>
          <Text style={styles.summaryValue}>{trainingDayCount}</Text>
          <Text style={styles.summaryLabel}>training days</Text>
        </View>
        <View style={styles.summaryBadge}>
          <Text style={styles.summaryValue}>{totalSessions}</Text>
          <Text style={styles.summaryLabel}>sessions/week</Text>
        </View>
      </View>

      {/* Week view */}
      <View style={styles.weekCard}>
        {previewWeek.map((day, idx) => (
          <View key={idx} style={styles.dayRow}>
            <View style={[
              styles.dayLabelContainer,
              day.isTraining && styles.dayLabelActive,
            ]}>
              <Text style={[
                styles.dayLabel,
                day.isTraining && styles.dayLabelTextActive,
              ]}>
                {day.dayLabel}
              </Text>
            </View>

            <View style={styles.dayContent}>
              {!day.isTraining ? (
                <Text style={styles.restLabel}>Rest</Text>
              ) : day.isFullWorkout ? (
                <View style={styles.sessionRow}>
                  <View style={[styles.sessionDot, { backgroundColor: Colors.accent }]} />
                  <Text style={[styles.sessionLabel, { color: Colors.accent }]}>Full Workout</Text>
                  <Text style={styles.sessionDuration}>~10-15 min</Text>
                </View>
              ) : (
                day.sessions.map((session, si) => {
                  const color = MODE_COLORS[session.mode] || Colors.textMuted;
                  return (
                    <View key={si} style={styles.sessionRow}>
                      <View style={[styles.sessionDot, { backgroundColor: color }]} />
                      <Text style={styles.sessionLabel}>{session.label}</Text>
                      <Text style={styles.sessionDuration}>{session.duration}</Text>
                    </View>
                  );
                })
              )}
            </View>
          </View>
        ))}
      </View>

      {/* Note */}
      <View style={styles.noteCard}>
        <IconSymbol name="arrow.triangle.2.circlepath" size={14} color={Colors.gold} />
        <Text style={styles.noteText}>
          Your schedule adapts each week based on your progress and performance
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 20,
    paddingBottom: 20,
  },
  header: {
    marginBottom: Spacing.lg,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
  subtitle: {
    fontSize: 15,
    color: Colors.textSecondary,
    lineHeight: 21,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  summaryBadge: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 14,
    backgroundColor: Glass.bg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Glass.border,
  },
  summaryValue: {
    fontSize: 24,
    fontWeight: '900',
    color: Colors.accent,
  },
  summaryLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
    marginTop: 2,
  },
  weekCard: {
    backgroundColor: Glass.bg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: 12,
    gap: 2,
    marginBottom: Spacing.lg,
  },
  dayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    gap: 12,
  },
  dayLabelContainer: {
    width: 40,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  dayLabelActive: {
    backgroundColor: Colors.accent + '14',
  },
  dayLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  dayLabelTextActive: {
    color: Colors.accent,
  },
  dayContent: {
    flex: 1,
    gap: 6,
  },
  restLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: Colors.textMuted,
    fontStyle: 'italic',
  },
  sessionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sessionDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  sessionLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
    flex: 1,
  },
  sessionDuration: {
    fontSize: 11,
    fontWeight: '500',
    color: Colors.textMuted,
  },
  noteCard: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: Glass.bg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,215,0,0.1)',
    padding: 14,
    alignItems: 'flex-start',
  },
  noteText: {
    flex: 1,
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 19,
  },
});
