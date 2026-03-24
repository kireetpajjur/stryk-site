import { View, Text, StyleSheet } from 'react-native';
import { Colors, Spacing, Glass, BorderRadius } from '@/constants/theme';
import { WeeklySchedule } from '@/lib/schedule';
import { TrainingMode } from '@/lib/types';

const MODE_COLORS: Record<TrainingMode, string> = {
  combo: Colors.accent,
  tempo: Colors.gold,
  defense: '#007AFF',
  sparring: '#AF52DE',
  cardio: Colors.success,
};

interface WeeklyOverviewProps {
  schedule: WeeklySchedule;
  todayIndex: number;
  completionMap: Set<string>;
  weekProgress: { completed: number; total: number };
}

export function WeeklyOverview({ schedule, todayIndex, completionMap, weekProgress }: WeeklyOverviewProps) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>THIS WEEK</Text>
        <Text style={styles.progress}>
          {weekProgress.completed} of {weekProgress.total} sessions
        </Text>
      </View>

      {/* Progress bar */}
      <View style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            {
              width: weekProgress.total > 0
                ? `${(weekProgress.completed / weekProgress.total) * 100}%`
                : '0%',
            },
          ]}
        />
      </View>

      {/* Day strip */}
      <View style={styles.dayStrip}>
        {schedule.days.map((day) => {
          const isToday = day.dayIndex === todayIndex;

          return (
            <View
              key={day.dayIndex}
              style={[
                styles.dayCell,
                isToday && styles.dayCellToday,
              ]}
            >
              <Text style={[styles.dayLabel, isToday && styles.dayLabelToday]}>
                {day.dayLabel}
              </Text>

              <View style={styles.dotRow}>
                {day.isRestDay && day.sessions.length === 0 ? (
                  <View style={styles.restDot} />
                ) : day.isRestDay && day.sessions.length > 0 ? (
                  <View style={[styles.modeDot, { backgroundColor: MODE_COLORS.cardio, opacity: 0.4 }]} />
                ) : (
                  <>
                    {day.sessions.filter(s => !s.isOptional).map((s, i) => (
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
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Glass.bg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: 18,
    marginBottom: Spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  title: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 3,
  },
  progress: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  progressTrack: {
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 14,
  },
  progressFill: {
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
    paddingVertical: 6,
    borderRadius: BorderRadius.sm,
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
    marginBottom: 6,
  },
  dayLabelToday: {
    color: Colors.accent,
  },
  dotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    height: 12,
  },
  modeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  restDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
});
