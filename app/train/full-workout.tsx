import { useMemo, useEffect, useRef, useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Colors, Spacing, Glass, BorderRadius } from '@/constants/theme';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { FlameIcon } from '@/components/ui/flame-icon';
import { useFullWorkout } from '@/hooks/use-full-workout';
import { getPreWorkoutSnapshot } from '@/hooks/use-training-sessions';
import { useSpeech } from '@/hooks/use-speech';
import { WorkoutConfig, formatWorkoutTime } from '@/lib/full-workout';
import { getRandomCombo, getPhasePrompt } from '@/constants/combos';
import { getRestTip, getRestPrep } from '@/constants/coaching-cues';
import { ComboSequence, DefensePrompt } from '@/lib/types';

const MODE_COLORS: Record<string, string> = {
  combo: Colors.accent,
  tempo: Colors.gold,
  defense: '#007AFF',
};

export default function FullWorkoutScreen() {
  const router = useRouter();
  const { configJson } = useLocalSearchParams<{ configJson?: string }>();
  const { speakCombo, speakCommand, speakCoach, speakAnnouncement } = useSpeech();

  const config: WorkoutConfig = useMemo(() => {
    if (configJson) {
      try { return JSON.parse(configJson); } catch {}
    }
    // Should not reach here — always navigated with config
    return { warmupDuration: 60, blocks: [], restDuration: 30, cooldownDuration: 60, totalDuration: 60, estimatedCal: 0 };
  }, [configJson]);

  const workout = useFullWorkout(config);

  // Block-specific prompts
  const [currentCombo, setCurrentCombo] = useState<ComboSequence | null>(null);
  const [currentDefensePrompt, setCurrentDefensePrompt] = useState<DefensePrompt | null>(null);
  const promptTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasStartedRef = useRef(false);

  // Auto-start
  useEffect(() => {
    if (!hasStartedRef.current && config.blocks.length > 0) {
      hasStartedRef.current = true;
      workout.start();
    }
  }, []);

  // Block-specific prompt scheduling
  useEffect(() => {
    if (workout.phase !== 'block_active' || !workout.currentBlock) {
      // Clear prompts when not in active block
      setCurrentCombo(null);
      setCurrentDefensePrompt(null);
      if (promptTimerRef.current) {
        clearTimeout(promptTimerRef.current);
        promptTimerRef.current = null;
      }
      return;
    }

    const mode = workout.currentBlock.mode;

    const scheduleNext = () => {
      if (mode === 'combo') {
        const difficulty = Math.min(workout.currentBlock!.difficulty, 3) as 1 | 2 | 3;
        const combo = getRandomCombo(difficulty);
        setCurrentCombo(combo);
        setCurrentDefensePrompt(null);
        speakCombo(combo.callout);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

        promptTimerRef.current = setTimeout(() => {
          setCurrentCombo(null);
          promptTimerRef.current = setTimeout(scheduleNext, 1500 + Math.random() * 1500);
        }, 2500);
      } else if (mode === 'defense') {
        const phase = Math.min(Math.ceil(workout.currentBlock!.difficulty / 2), 3);
        const prompt = getPhasePrompt(phase);
        setCurrentDefensePrompt(prompt);
        setCurrentCombo(null);
        speakCommand(prompt.command);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

        promptTimerRef.current = setTimeout(() => {
          setCurrentDefensePrompt(null);
          promptTimerRef.current = setTimeout(scheduleNext, 1800 + Math.random() * 1200);
        }, 2000);
      } else if (mode === 'tempo') {
        // Tempo: coaching cues at intervals
        const ppm = 50 + workout.currentBlock!.difficulty * 10;
        speakCoach(`Target: ${ppm} punches per minute!`);
        promptTimerRef.current = setTimeout(scheduleNext, 8000 + Math.random() * 4000);
      }
    };

    // Start prompts after brief delay
    promptTimerRef.current = setTimeout(scheduleNext, 1200);

    return () => {
      if (promptTimerRef.current) {
        clearTimeout(promptTimerRef.current);
        promptTimerRef.current = null;
      }
    };
  }, [workout.phase, workout.blockIndex]);

  // Rest coaching
  useEffect(() => {
    if (workout.phase !== 'rest') return;
    const block = config.blocks[workout.blockIndex];
    if (!block) return;

    const t1 = setTimeout(() => speakCoach(getRestTip(block.mode as any)), 2000);
    const nextBlock = config.blocks[workout.blockIndex + 1];
    const t2 = nextBlock
      ? setTimeout(() => speakCoach(`Next up: ${nextBlock.label}. Get ready.`), 5000)
      : null;

    return () => {
      clearTimeout(t1);
      if (t2) clearTimeout(t2);
    };
  }, [workout.phase, workout.blockIndex]);

  // Navigate to results on complete
  useEffect(() => {
    if (workout.phase === 'complete') {
      const snapshot = getPreWorkoutSnapshot();
      router.replace({
        pathname: '/train/full-workout-results',
        params: {
          blocksJson: JSON.stringify(workout.blockResults),
          totalTime: workout.totalElapsed.toString(),
          preSnapshotJson: snapshot ? JSON.stringify(snapshot) : '',
        },
      });
    }
  }, [workout.phase]);

  const handleStop = () => {
    workout.stop();
    if (promptTimerRef.current) {
      clearTimeout(promptTimerRef.current);
    }
    router.back();
  };

  const getPhaseTitle = (): string => {
    switch (workout.phase) {
      case 'warmup': return 'WARM UP';
      case 'block_countdown': return 'GET READY';
      case 'block_active': return workout.currentBlock?.label || 'BLOCK';
      case 'block_cooldown': return 'BLOCK DONE';
      case 'rest': return 'REST';
      case 'cooldown': return 'COOL DOWN';
      default: return '';
    }
  };

  const getPhaseColor = (): string => {
    if (workout.phase === 'block_active' || workout.phase === 'block_countdown') {
      return MODE_COLORS[workout.currentBlock?.mode || ''] || Colors.text;
    }
    if (workout.phase === 'rest' || workout.phase === 'block_cooldown') return Colors.textSecondary;
    return Colors.text;
  };

  const blockProgress = `Block ${workout.blockIndex + 1} of ${workout.blocksTotal}`;

  return (
    <View style={styles.container}>
      <View style={[styles.overlay, { backgroundColor: getOverlayBg(workout.phase, workout.currentBlock?.mode) }]}>
        {/* Top bar */}
        <View style={styles.topBar}>
          <Text style={[styles.phaseTitle, { color: getPhaseColor() }]}>
            {getPhaseTitle()}
          </Text>
          {workout.phase === 'block_active' && (
            <Text style={styles.blockProgress}>{blockProgress}</Text>
          )}
          <Text style={styles.timer}>{workout.formattedTime}</Text>
          <Text style={styles.totalTimer}>Total: {workout.formattedTotalTime}</Text>
        </View>

        {/* Center content */}
        <View style={styles.center}>
          {workout.phase === 'block_countdown' && (
            <Text style={styles.countdown}>{workout.timeRemaining}</Text>
          )}

          {workout.phase === 'warmup' && (
            <View style={styles.phaseContent}>
              <IconSymbol name="figure.boxing" size={48} color={Colors.textMuted} />
              <Text style={styles.phaseHint}>Shadow box lightly. Stay loose.</Text>
            </View>
          )}

          {workout.phase === 'block_active' && workout.currentBlock?.mode === 'combo' && currentCombo && (
            <View style={styles.comboDisplay}>
              <Text style={styles.comboNotation}>{currentCombo.notation}</Text>
              <Text style={styles.comboCallout}>{currentCombo.callout}</Text>
            </View>
          )}

          {workout.phase === 'block_active' && workout.currentBlock?.mode === 'defense' && currentDefensePrompt && (
            <View style={styles.defenseDisplay}>
              <Text style={[styles.defenseCommand, { color: currentDefensePrompt.color }]}>
                {currentDefensePrompt.command}
              </Text>
            </View>
          )}

          {workout.phase === 'block_active' && workout.currentBlock?.mode === 'tempo' && (
            <View style={styles.tempoDisplay}>
              <Text style={styles.tempoLabel}>TARGET PACE</Text>
              <Text style={styles.tempoValue}>
                {50 + (workout.currentBlock?.difficulty || 3) * 10}
              </Text>
              <Text style={styles.tempoUnit}>punches/min</Text>
            </View>
          )}

          {workout.phase === 'rest' && (
            <View style={styles.phaseContent}>
              <Text style={styles.restText}>REST</Text>
              {config.blocks[workout.blockIndex + 1] && (
                <Text style={styles.restNextBlock}>
                  Next: {config.blocks[workout.blockIndex + 1].label}
                </Text>
              )}
            </View>
          )}

          {workout.phase === 'block_cooldown' && (
            <View style={styles.phaseContent}>
              <IconSymbol name="checkmark.circle.fill" size={48} color={Colors.success} />
              <Text style={styles.blockDoneText}>Block complete!</Text>
            </View>
          )}

          {workout.phase === 'cooldown' && (
            <View style={styles.phaseContent}>
              <IconSymbol name="wind" size={48} color={Colors.textMuted} />
              <Text style={styles.phaseHint}>Deep breaths. Great work.</Text>
            </View>
          )}
        </View>

        {/* Bottom controls */}
        <View style={styles.controls}>
          {/* Block dots */}
          <View style={styles.blockDots}>
            {config.blocks.map((block, i) => (
              <View
                key={i}
                style={[
                  styles.blockDot,
                  {
                    backgroundColor: i < workout.blockIndex
                      ? Colors.success
                      : i === workout.blockIndex && workout.phase === 'block_active'
                        ? MODE_COLORS[block.mode] || Colors.text
                        : 'rgba(255,255,255,0.15)',
                  },
                ]}
              />
            ))}
          </View>

          <TouchableOpacity style={styles.stopButton} activeOpacity={0.7} onPress={handleStop}>
            <IconSymbol name="xmark" size={16} color={Colors.text} />
            <Text style={styles.stopText}>End Workout</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

function getOverlayBg(phase: string, mode?: string): string {
  if (phase === 'block_active' && mode) {
    const color = MODE_COLORS[mode];
    return color ? `${color}10` : 'rgba(0,0,0,0.9)';
  }
  return Colors.background;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  overlay: {
    flex: 1,
    justifyContent: 'space-between',
    paddingTop: 60,
    paddingBottom: 40,
    paddingHorizontal: Spacing.lg,
  },
  topBar: {
    alignItems: 'center',
    gap: 4,
  },
  phaseTitle: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 2,
  },
  blockProgress: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  timer: {
    fontSize: 48,
    fontWeight: '900',
    color: Colors.text,
    marginTop: 4,
  },
  totalTimer: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  countdown: {
    fontSize: 120,
    fontWeight: '900',
    color: Colors.text,
  },
  phaseContent: {
    alignItems: 'center',
    gap: 12,
  },
  phaseHint: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  comboDisplay: {
    alignItems: 'center',
    gap: 8,
  },
  comboNotation: {
    fontSize: 48,
    fontWeight: '900',
    color: Colors.text,
    letterSpacing: 4,
  },
  comboCallout: {
    fontSize: 22,
    fontWeight: '700',
    color: Colors.accent,
    textTransform: 'uppercase',
    letterSpacing: 2,
  },
  defenseDisplay: {
    alignItems: 'center',
  },
  defenseCommand: {
    fontSize: 32,
    fontWeight: '900',
    textAlign: 'center',
    letterSpacing: 2,
  },
  tempoDisplay: {
    alignItems: 'center',
    gap: 4,
  },
  tempoLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textSecondary,
    letterSpacing: 2,
  },
  tempoValue: {
    fontSize: 72,
    fontWeight: '900',
    color: Colors.gold,
  },
  tempoUnit: {
    fontSize: 16,
    color: Colors.textSecondary,
  },
  restText: {
    fontSize: 64,
    fontWeight: '900',
    color: Colors.textMuted,
    letterSpacing: 4,
  },
  restNextBlock: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginTop: 8,
  },
  blockDoneText: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.success,
  },
  controls: {
    alignItems: 'center',
    gap: 16,
  },
  blockDots: {
    flexDirection: 'row',
    gap: 8,
  },
  blockDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  stopButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: BorderRadius.full,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  stopText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
  },
});
