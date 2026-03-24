import { useState, useRef, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Spacing, BorderRadius, Glass } from '@/constants/theme';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { FlameIcon } from '@/components/ui/flame-icon';
import { Button } from '@/components/ui/button';
import { useTrainingSessions } from '@/hooks/use-training-sessions';
import { CardioActivityType } from '@/lib/types';
import { ReactNode } from 'react';

const ACTIVITIES: { type: CardioActivityType; label: string; icon?: string; customIcon?: ReactNode }[] = [
  { type: 'jump_rope', label: 'Jump Rope', icon: 'figure.run' },
  { type: 'shadow_boxing', label: 'Shadow Boxing', icon: 'figure.boxing' },
  { type: 'running', label: 'Running', icon: 'figure.run' },
  { type: 'treadmill', label: 'Treadmill', icon: 'figure.run' },
  { type: 'cycling', label: 'Cycling', icon: 'bicycle' },
  { type: 'burpees', label: 'Burpees', customIcon: <FlameIcon size={24} /> },
];

type EntryMode = 'timer' | 'manual';
type ScreenState = 'select' | 'input';

export default function CardioLogScreen() {
  const router = useRouter();
  const { createSession } = useTrainingSessions();

  const [screenState, setScreenState] = useState<ScreenState>('select');
  const [saving, setSaving] = useState(false);
  const [selectedActivity, setSelectedActivity] = useState<CardioActivityType | null>(null);
  const [entryMode, setEntryMode] = useState<EntryMode>('timer');

  // Timer state
  const [timerRunning, setTimerRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Done state — user explicitly marked the session as finished
  const [sessionDone, setSessionDone] = useState(false);

  // Manual state
  const [manualMinutes, setManualMinutes] = useState('');

  // Timer logic
  useEffect(() => {
    if (timerRunning) {
      intervalRef.current = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [timerRunning]);

  const formatTime = (totalSeconds: number): string => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleActivitySelect = (type: CardioActivityType) => {
    setSelectedActivity(type);
    setScreenState('input');
  };

  const handleOtherActivity = () => {
    setSelectedActivity('other');
    setScreenState('input');
  };

  const handleComplete = useCallback(async () => {
    if (!selectedActivity || saving) return;

    // Stop timer if still running
    if (timerRunning) {
      setTimerRunning(false);
    }
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    const durationSeconds = entryMode === 'timer'
      ? elapsedSeconds
      : (parseInt(manualMinutes, 10) || 0) * 60;

    if (durationSeconds < 60) return; // Minimum 1 minute

    setSaving(true);

    const sessionId = await createSession('cardio', durationSeconds, 1, {
      activityType: selectedActivity,
      manualEntry: entryMode === 'manual',
    });

    if (sessionId) {
      router.replace({
        pathname: '/train/session-results',
        params: {
          mode: 'cardio',
          duration: durationSeconds.toString(),
          sessionId,
          activityType: selectedActivity,
        },
      });
    } else {
      setSaving(false);
    }
  }, [selectedActivity, entryMode, elapsedSeconds, manualMinutes, createSession, router, timerRunning, saving]);

  const canComplete = entryMode === 'timer'
    ? (sessionDone && elapsedSeconds > 0) || elapsedSeconds >= 60
    : (parseInt(manualMinutes, 10) || 0) >= 1;

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <IconSymbol name="chevron.left" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Cardio Session</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {screenState === 'select' && (
          <>
            <Text style={styles.sectionLabel}>SELECT ACTIVITY</Text>
            <View style={styles.activityGrid}>
              {ACTIVITIES.map(({ type, label, icon, customIcon }) => (
                <TouchableOpacity
                  key={type}
                  style={styles.activityCard}
                  onPress={() => handleActivitySelect(type)}
                  activeOpacity={0.7}
                >
                  <View style={styles.activityIconBg}>
                    {customIcon || <IconSymbol name={icon as any} size={24} color="#34C759" />}
                  </View>
                  <Text style={styles.activityLabel}>{label}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity
              style={styles.otherButton}
              onPress={handleOtherActivity}
              activeOpacity={0.7}
            >
              <Text style={styles.otherButtonText}>Other Activity</Text>
            </TouchableOpacity>
          </>
        )}

        {screenState === 'input' && (
          <>
            {/* Activity badge */}
            <View style={styles.selectedBadge}>
              <Text style={styles.selectedBadgeText}>
                {ACTIVITIES.find((a) => a.type === selectedActivity)?.label || 'Other'}
              </Text>
            </View>

            {/* Entry mode toggle */}
            <View style={styles.toggleRow}>
              <TouchableOpacity
                style={[styles.toggleButton, entryMode === 'timer' && styles.toggleActive]}
                onPress={() => setEntryMode('timer')}
              >
                <IconSymbol name="timer" size={16} color={entryMode === 'timer' ? '#34C759' : Colors.textMuted} />
                <Text style={[styles.toggleText, entryMode === 'timer' && styles.toggleTextActive]}>Timer</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.toggleButton, entryMode === 'manual' && styles.toggleActive]}
                onPress={() => setEntryMode('manual')}
              >
                <IconSymbol name="plus" size={16} color={entryMode === 'manual' ? '#34C759' : Colors.textMuted} />
                <Text style={[styles.toggleText, entryMode === 'manual' && styles.toggleTextActive]}>Manual</Text>
              </TouchableOpacity>
            </View>

            {entryMode === 'timer' && (
              <View style={styles.timerSection}>
                <Text style={styles.timerDisplay}>{formatTime(elapsedSeconds)}</Text>
                <View style={styles.timerControls}>
                  {!timerRunning && elapsedSeconds === 0 && (
                    <TouchableOpacity
                      style={[styles.timerButton, styles.timerStartButton]}
                      onPress={() => setTimerRunning(true)}
                    >
                      <IconSymbol name="play.fill" size={28} color="#fff" />
                    </TouchableOpacity>
                  )}
                  {timerRunning && (
                    <TouchableOpacity
                      style={[styles.timerButton, styles.timerPauseButton]}
                      onPress={() => setTimerRunning(false)}
                    >
                      <Text style={styles.timerButtonText}>PAUSE</Text>
                    </TouchableOpacity>
                  )}
                  {!timerRunning && elapsedSeconds > 0 && !sessionDone && (
                    <>
                      <TouchableOpacity
                        style={[styles.timerButton, styles.timerStartButton]}
                        onPress={() => setTimerRunning(true)}
                      >
                        <IconSymbol name="play.fill" size={28} color="#fff" />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.timerButton, styles.timerDoneButton]}
                        onPress={() => {
                          setTimerRunning(false);
                          setSessionDone(true);
                        }}
                      >
                        <Text style={styles.timerButtonText}>DONE</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.timerButton, styles.timerStopButton]}
                        onPress={() => {
                          setTimerRunning(false);
                          setElapsedSeconds(0);
                          setSessionDone(false);
                        }}
                      >
                        <Text style={styles.timerButtonText}>RESET</Text>
                      </TouchableOpacity>
                    </>
                  )}
                </View>
              </View>
            )}

            {entryMode === 'manual' && (
              <View style={styles.manualSection}>
                <Text style={styles.manualLabel}>DURATION (MINUTES)</Text>
                <TextInput
                  style={styles.manualInput}
                  value={manualMinutes}
                  onChangeText={setManualMinutes}
                  keyboardType="numeric"
                  placeholder="30"
                  placeholderTextColor={Colors.textMuted}
                  maxLength={3}
                />
              </View>
            )}

            {/* Complete button */}
            <View style={styles.completeSection}>
              <Button
                title={saving ? 'Saving...' : 'Complete Session'}
                onPress={handleComplete}
                disabled={!canComplete || saving}
                loading={saving}
                style={{ backgroundColor: '#34C759' }}
              />
              <TouchableOpacity
                style={styles.changeActivityButton}
                onPress={() => {
                  setScreenState('select');
                  setTimerRunning(false);
                  setElapsedSeconds(0);
                  setManualMinutes('');
                  setSessionDone(false);
                }}
              >
                <Text style={styles.changeActivityText}>Change Activity</Text>
              </TouchableOpacity>
            </View>
          </>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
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
  },
  backButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
  },
  content: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 3,
    marginBottom: Spacing.md,
    marginTop: Spacing.md,
  },

  // Activity Grid
  activityGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  activityCard: {
    width: '31%',
    alignItems: 'center',
    paddingVertical: 18,
    backgroundColor: Glass.bg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Glass.border,
    gap: 8,
  },
  activityIconBg: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(52,199,89,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.text,
    textAlign: 'center',
  },
  otherButton: {
    marginTop: Spacing.md,
    paddingVertical: 14,
    backgroundColor: Glass.bg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Glass.border,
    alignItems: 'center',
  },
  otherButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textSecondary,
  },

  // Selected badge
  selectedBadge: {
    alignSelf: 'center',
    backgroundColor: 'rgba(52,199,89,0.15)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: BorderRadius.full,
    marginTop: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  selectedBadgeText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#34C759',
  },

  // Toggle
  toggleRow: {
    flexDirection: 'row',
    backgroundColor: Glass.bg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: 4,
    marginBottom: Spacing.xl,
  },
  toggleButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
  },
  toggleActive: {
    backgroundColor: 'rgba(52,199,89,0.12)',
  },
  toggleText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  toggleTextActive: {
    color: '#34C759',
  },

  // Timer
  timerSection: {
    alignItems: 'center',
    gap: Spacing.xl,
    paddingVertical: Spacing.xl,
  },
  timerDisplay: {
    fontSize: 72,
    fontWeight: '200',
    color: Colors.text,
    letterSpacing: 2,
    fontVariant: ['tabular-nums'],
  },
  timerControls: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  timerButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerStartButton: {
    backgroundColor: '#34C759',
  },
  timerPauseButton: {
    backgroundColor: Colors.warning,
  },
  timerDoneButton: {
    backgroundColor: '#34C759',
  },
  timerStopButton: {
    backgroundColor: Colors.surfaceLight,
  },
  timerButtonText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: 1,
  },

  // Manual
  manualSection: {
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.xl,
  },
  manualLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 3,
  },
  manualInput: {
    fontSize: 48,
    fontWeight: '300',
    color: Colors.text,
    textAlign: 'center',
    width: 160,
    paddingVertical: Spacing.md,
    borderBottomWidth: 2,
    borderBottomColor: '#34C759',
  },

  // Complete
  completeSection: {
    gap: Spacing.md,
    marginTop: Spacing.lg,
  },
  changeActivityButton: {
    alignItems: 'center',
    paddingVertical: Spacing.sm,
  },
  changeActivityText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textSecondary,
  },

});
