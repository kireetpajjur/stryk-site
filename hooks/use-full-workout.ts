import { useRef, useState, useCallback, useEffect } from 'react';
import * as Haptics from 'expo-haptics';
import { WorkoutConfig, WorkoutPhase } from '@/lib/full-workout';
import { useTrainingSessions, capturePreWorkoutSnapshot } from './use-training-sessions';
import { useSpeech } from './use-speech';
import { useAuth } from './use-auth';
import { getWarmupCue, getCooldownCue } from '@/constants/coaching-cues';

// =============================================================================
// FULL WORKOUT STATE MACHINE
// warmup → [block_countdown → block_active → block_cooldown → rest] × N → cooldown → complete
// =============================================================================

interface BlockResult {
  mode: string;
  duration: number;
  difficulty: number;
  sessionId: string | null;
}

interface FullWorkoutState {
  phase: WorkoutPhase;
  currentBlockIndex: number;
  timeRemaining: number;
  totalTimeRemaining: number;
  blockResults: BlockResult[];
  totalElapsed: number;
}

export function useFullWorkout(config: WorkoutConfig) {
  const [state, setState] = useState<FullWorkoutState>({
    phase: 'idle',
    currentBlockIndex: 0,
    timeRemaining: 0,
    totalTimeRemaining: config.totalDuration,
    blockResults: [],
    totalElapsed: 0,
  });

  const { createSession } = useTrainingSessions();
  const { speakCoach, speakAnnouncement } = useSpeech();
  const { session } = useAuth();

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const speechTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const blockResultsRef = useRef<BlockResult[]>([]);
  const phaseRef = useRef<WorkoutPhase>('idle');
  const blockIndexRef = useRef(0);

  const clearTimers = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (speechTimerRef.current) {
      clearTimeout(speechTimerRef.current);
      speechTimerRef.current = null;
    }
  }, []);

  // Schedule periodic coaching cues during warmup/cooldown
  const scheduleCoachingCue = useCallback((getNextCue: () => string, intervalMs: number) => {
    const schedule = () => {
      speechTimerRef.current = setTimeout(() => {
        if (phaseRef.current === 'warmup' || phaseRef.current === 'cooldown') {
          speakCoach(getNextCue());
          schedule();
        }
      }, intervalMs);
    };
    schedule();
  }, [speakCoach]);

  // Transition to next phase
  const transitionTo = useCallback((nextPhase: WorkoutPhase, duration: number) => {
    clearTimers();
    phaseRef.current = nextPhase;

    setState(prev => ({
      ...prev,
      phase: nextPhase,
      timeRemaining: duration,
    }));

    if (duration <= 0) return;

    let remaining = duration;
    intervalRef.current = setInterval(() => {
      remaining -= 1;
      setState(prev => ({
        ...prev,
        timeRemaining: remaining,
        totalElapsed: prev.totalElapsed + 1,
        totalTimeRemaining: prev.totalTimeRemaining - 1,
      }));

      if (remaining <= 0) {
        clearTimers();
        handlePhaseEnd();
      }
    }, 1000);
  }, []);

  const handlePhaseEnd = useCallback(() => {
    const phase = phaseRef.current;
    const idx = blockIndexRef.current;

    switch (phase) {
      case 'warmup':
        speakAnnouncement('Block 1. Let\'s go!');
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        // 3-second countdown before first block
        blockIndexRef.current = 0;
        setState(prev => ({ ...prev, currentBlockIndex: 0 }));
        transitionTo('block_countdown', 3);
        break;

      case 'block_countdown':
        transitionTo('block_active', config.blocks[idx].duration);
        break;

      case 'block_active':
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        // Save session for completed block
        (async () => {
          const block = config.blocks[idx];
          const sessionId = await createSession(
            block.mode as any,
            block.duration,
            block.difficulty,
          );
          const result: BlockResult = {
            mode: block.mode,
            duration: block.duration,
            difficulty: block.difficulty,
            sessionId: sessionId || null,
          };
          blockResultsRef.current.push(result);
          setState(prev => ({
            ...prev,
            blockResults: [...blockResultsRef.current],
          }));
        })();

        // 5-second block cooldown
        transitionTo('block_cooldown', 5);
        break;

      case 'block_cooldown': {
        const nextIdx = idx + 1;
        if (nextIdx < config.blocks.length) {
          // Rest between blocks
          speakCoach('Rest. Breathe and recover.');
          transitionTo('rest', config.restDuration);
        } else {
          // All blocks done → cooldown
          speakAnnouncement('Cool down. Great workout!');
          transitionTo('cooldown', config.cooldownDuration);
          scheduleCoachingCue(getCooldownCue, 15000);
        }
        break;
      }

      case 'rest': {
        const nextIdx = idx + 1;
        blockIndexRef.current = nextIdx;
        setState(prev => ({ ...prev, currentBlockIndex: nextIdx }));
        speakAnnouncement(`Block ${nextIdx + 1}. Get ready!`);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        transitionTo('block_countdown', 3);
        break;
      }

      case 'cooldown':
        phaseRef.current = 'complete';
        setState(prev => ({ ...prev, phase: 'complete', timeRemaining: 0 }));
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        break;
    }
  }, [config, createSession, speakAnnouncement, speakCoach, transitionTo, scheduleCoachingCue]);

  // Wire up handlePhaseEnd to transitionTo (circular dependency resolution)
  useEffect(() => {
    // Store handlePhaseEnd ref so transitionTo timer callback can call latest version
  }, [handlePhaseEnd]);

  // Make handlePhaseEnd available to the timer callback
  const handlePhaseEndRef = useRef(handlePhaseEnd);
  handlePhaseEndRef.current = handlePhaseEnd;

  // Override transitionTo to use ref
  const transitionToWithRef = useCallback((nextPhase: WorkoutPhase, duration: number) => {
    clearTimers();
    phaseRef.current = nextPhase;

    setState(prev => ({
      ...prev,
      phase: nextPhase,
      timeRemaining: duration,
    }));

    if (duration <= 0) return;

    let remaining = duration;
    intervalRef.current = setInterval(() => {
      remaining -= 1;
      setState(prev => ({
        ...prev,
        timeRemaining: remaining,
        totalElapsed: prev.totalElapsed + 1,
        totalTimeRemaining: prev.totalTimeRemaining - 1,
      }));

      if (remaining <= 0) {
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
        handlePhaseEndRef.current();
      }
    }, 1000);
  }, [clearTimers]);

  // Patch transitionTo references
  const startWorkout = useCallback(() => {
    // Capture pre-workout snapshot before any block runs
    if (session?.user.id) {
      capturePreWorkoutSnapshot(session.user.id);
    }

    blockResultsRef.current = [];
    blockIndexRef.current = 0;

    setState({
      phase: 'warmup',
      currentBlockIndex: 0,
      timeRemaining: config.warmupDuration,
      totalTimeRemaining: config.totalDuration,
      blockResults: [],
      totalElapsed: 0,
    });

    phaseRef.current = 'warmup';
    speakAnnouncement('Warm up. Start light.');
    scheduleCoachingCue(getWarmupCue, 15000);

    let remaining = config.warmupDuration;
    intervalRef.current = setInterval(() => {
      remaining -= 1;
      setState(prev => ({
        ...prev,
        timeRemaining: remaining,
        totalElapsed: prev.totalElapsed + 1,
        totalTimeRemaining: prev.totalTimeRemaining - 1,
      }));

      if (remaining <= 0) {
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
        if (speechTimerRef.current) {
          clearTimeout(speechTimerRef.current);
          speechTimerRef.current = null;
        }
        handlePhaseEndRef.current();
      }
    }, 1000);
  }, [config, speakAnnouncement, scheduleCoachingCue, session?.user.id]);

  const stopWorkout = useCallback(() => {
    clearTimers();
    phaseRef.current = 'idle';
    setState({
      phase: 'idle',
      currentBlockIndex: 0,
      timeRemaining: 0,
      totalTimeRemaining: config.totalDuration,
      blockResults: blockResultsRef.current,
      totalElapsed: 0,
    });
  }, [config, clearTimers]);

  useEffect(() => {
    return clearTimers;
  }, [clearTimers]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(Math.abs(seconds) / 60);
    const secs = Math.abs(seconds) % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return {
    phase: state.phase,
    currentBlock: config.blocks[state.currentBlockIndex] || null,
    blockIndex: state.currentBlockIndex,
    timeRemaining: state.timeRemaining,
    formattedTime: formatTime(state.timeRemaining),
    totalTimeRemaining: state.totalTimeRemaining,
    formattedTotalTime: formatTime(state.totalTimeRemaining),
    totalElapsed: state.totalElapsed,
    blockResults: state.blockResults,
    blocksTotal: config.blocks.length,
    start: startWorkout,
    stop: stopWorkout,
  };
}
