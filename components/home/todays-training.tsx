import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Colors, Spacing, Glass, BorderRadius } from '@/constants/theme';
import { ScheduleDay, ScheduledSession } from '@/lib/schedule';
import { TrainingMode } from '@/lib/types';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { FlameIcon } from '@/components/ui/flame-icon';

const MODE_COLORS: Record<TrainingMode, string> = {
  combo: Colors.accent,
  tempo: Colors.gold,
  defense: '#007AFF',
  sparring: '#AF52DE',
  cardio: Colors.success,
};

const MODE_ICONS: Record<TrainingMode, { name: string; isFlame?: boolean }> = {
  combo: { name: 'flame.fill', isFlame: true },
  tempo: { name: 'bolt.fill' },
  defense: { name: 'shield.fill' },
  sparring: { name: 'person.2.fill' },
  cardio: { name: 'figure.run' },
};

interface TodaysTrainingProps {
  day: ScheduleDay;
  completionMap: Set<string>;
}

export function TodaysTraining({ day, completionMap }: TodaysTrainingProps) {
  const router = useRouter();

  const handlePress = (session: ScheduledSession) => {
    router.push({ pathname: '/train/workout-intro', params: { mode: session.mode } });
  };

  if (day.isRestDay && day.sessions.length > 0) {
    // Active recovery rest day
    const recoverySession = day.sessions[0];
    const isRecoveryDone = completionMap.has(recoverySession.id);
    return (
      <View style={[styles.container, { borderLeftColor: '#34C759' }]}>
        <View style={styles.header}>
          <View style={styles.labelRow}>
            <View style={[styles.dot, { backgroundColor: '#34C759' }]} />
            <Text style={[styles.label, { color: '#34C759' }]}>ACTIVE RECOVERY</Text>
          </View>
          <Text style={styles.optionalTag}>Optional</Text>
        </View>
        <TouchableOpacity
          style={[styles.sessionRow, isRecoveryDone && styles.sessionRowCompleted]}
          activeOpacity={isRecoveryDone ? 1 : 0.7}
          onPress={() => !isRecoveryDone && handlePress(recoverySession)}
        >
          <View style={[styles.modeIconBg, { backgroundColor: '#34C759' + '14' }]}>
            {isRecoveryDone ? (
              <IconSymbol name="checkmark" size={18} color={Colors.success} />
            ) : (
              <IconSymbol name="figure.run" size={18} color="#34C759" />
            )}
          </View>
          <View style={styles.sessionInfo}>
            <Text style={[styles.sessionLabel, isRecoveryDone && styles.sessionLabelCompleted]}>
              {recoverySession.label}
            </Text>
            <Text style={styles.sessionReason} numberOfLines={2}>{recoverySession.reason}</Text>
          </View>
          <View style={styles.sessionRight}>
            <Text style={styles.sessionDuration}>{recoverySession.estimatedDuration}</Text>
            {!isRecoveryDone && (
              <IconSymbol name="chevron.right" size={10} color={Colors.textMuted} />
            )}
          </View>
        </TouchableOpacity>
      </View>
    );
  }

  if (day.isRestDay) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.labelRow}>
            <View style={styles.dot} />
            <Text style={styles.label}>TODAY'S TRAINING</Text>
          </View>
          <Text style={styles.dayTag}>{day.dayLabel}</Text>
        </View>
        <View style={styles.restContent}>
          <IconSymbol name="moon.fill" size={24} color={Colors.textMuted} />
          <Text style={styles.restTitle}>Rest Day</Text>
          <Text style={styles.restMessage}>Recovery is part of the process. Stay loose, stay ready.</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.labelRow}>
          <View style={styles.dot} />
          <Text style={styles.label}>TODAY'S TRAINING</Text>
        </View>
        <Text style={styles.dayTag}>{day.dayLabel}</Text>
      </View>

      <View style={styles.sessionsList}>
        {day.sessions.map((session) => {
          const isCompleted = completionMap.has(session.id);
          const modeColor = MODE_COLORS[session.mode];
          const icon = MODE_ICONS[session.mode];

          return (
            <TouchableOpacity
              key={session.id}
              style={[styles.sessionRow, isCompleted && styles.sessionRowCompleted]}
              activeOpacity={0.7}
              onPress={() => !isCompleted && handlePress(session)}
            >
              <View style={[styles.modeIconBg, { backgroundColor: modeColor + '14' }]}>
                {isCompleted ? (
                  <IconSymbol name="checkmark" size={18} color={Colors.success} />
                ) : icon.isFlame ? (
                  <FlameIcon size={18} />
                ) : (
                  <IconSymbol name={icon.name as any} size={18} color={modeColor} />
                )}
              </View>

              <View style={styles.sessionInfo}>
                <Text style={[styles.sessionLabel, isCompleted && styles.sessionLabelCompleted]}>
                  {session.label}
                </Text>
                <Text style={styles.sessionReason} numberOfLines={2}>{session.reason}</Text>
              </View>

              <View style={styles.sessionRight}>
                <Text style={styles.sessionDuration}>{session.estimatedDuration}</Text>
                {!isCompleted && (
                  <IconSymbol name="chevron.right" size={10} color={Colors.textMuted} />
                )}
              </View>
            </TouchableOpacity>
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
    borderLeftWidth: 3,
    borderLeftColor: Colors.accent,
    padding: 18,
    marginBottom: Spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.accent,
  },
  label: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.accent,
    letterSpacing: 2,
  },
  dayTag: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
    letterSpacing: 1,
  },

  // Rest day
  restContent: {
    alignItems: 'center',
    paddingVertical: Spacing.md,
    gap: 8,
  },
  restTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  restMessage: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
  },

  // Sessions list
  sessionsList: {
    gap: 10,
  },
  sessionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(255,255,255,0.02)',
    borderRadius: BorderRadius.md,
  },
  sessionRowCompleted: {
    opacity: 0.5,
  },
  modeIconBg: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sessionInfo: {
    flex: 1,
    gap: 2,
  },
  sessionLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  sessionLabelCompleted: {
    textDecorationLine: 'line-through',
    color: Colors.textSecondary,
  },
  sessionReason: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  sessionRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sessionDuration: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  optionalTag: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textMuted,
    letterSpacing: 1,
    backgroundColor: 'rgba(255,255,255,0.05)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 20,
    overflow: 'hidden',
  },
});
