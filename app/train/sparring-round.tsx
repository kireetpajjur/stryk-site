import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Modal } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  interpolateColor,
} from 'react-native-reanimated';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { Colors, Spacing, BorderRadius } from '@/constants/theme';
import { useTrainingTimer } from '@/hooks/use-training-timer';
import { useCamera } from '@/hooks/use-camera';
import { useTrainingSessions } from '@/hooks/use-training-sessions';
import { useVideoUpload } from '@/hooks/use-video-upload';
import { useSpeech } from '@/hooks/use-speech';
import { getSparringConfig, SparringSessionConfig } from '@/lib/difficulty';
import {
  getRandomSparringAttack,
  getRandomCounterCue,
  getStanceOpeningAnnouncement,
} from '@/constants/combos';
import { SparringAttack, FighterStance } from '@/lib/types';
import { getRestTip, getRestPrep, getEncouragementCue } from '@/constants/coaching-cues';
import { SparringPromptDisplay, SparringCycleState } from '@/components/train/sparring-prompt';
import { SessionTimer } from '@/components/train/session-timer';
import { SessionControls } from '@/components/train/session-controls';

const SPARRING_COLOR = '#AF52DE';

// ── Pure helpers ──

function buildRoundBoundaries(config: SparringSessionConfig) {
  const boundaries: { start: number; activeEnd: number; restEnd: number }[] = [];
  let cursor = 0;
  for (let r = 0; r < config.numRounds; r++) {
    const start = cursor;
    const activeEnd = start + config.roundDurations[r];
    const isLast = r === config.numRounds - 1;
    const restEnd = isLast ? activeEnd : activeEnd + config.restDuration;
    boundaries.push({ start, activeEnd, restEnd });
    cursor = restEnd;
  }
  return boundaries;
}

function getRoundInfo(
  elapsed: number,
  boundaries: { start: number; activeEnd: number; restEnd: number }[],
): { round: number; isResting: boolean } {
  for (let r = 0; r < boundaries.length; r++) {
    const b = boundaries[r];
    if (elapsed < b.activeEnd) return { round: r + 1, isResting: false };
    if (elapsed < b.restEnd) return { round: r + 1, isResting: true };
  }
  return { round: boundaries.length, isResting: false };
}

type RoundPhase = 'opening' | 'mid' | 'late';

function getRoundPhase(elapsed: number, roundStart: number, roundDuration: number): RoundPhase {
  const roundElapsed = elapsed - roundStart;
  if (roundElapsed < 30) return 'opening';
  if (roundElapsed > roundDuration - 30) return 'late';
  return 'mid';
}

export default function SparringRoundScreen() {
  const router = useRouter();
  const { configJson, stance: stanceParam } = useLocalSearchParams<{ configJson?: string; stance?: string }>();
  const stance = (stanceParam as FighterStance) || null;
  const [permission, requestPermission] = useCameraPermissions();
  const { cameraRef, startRecording, stopRecording, videoUri } = useCamera();
  const { createSession, updateSessionRoundId } = useTrainingSessions();
  const { uploadFromUri } = useVideoUpload();
  const { speakCommand, speakAnnouncement, speakCoach } = useSpeech();

  const config: SparringSessionConfig = useMemo(() => {
    if (configJson) {
      try { return JSON.parse(configJson); } catch {}
    }
    return getSparringConfig(66);
  }, [configJson]);

  const roundBoundaries = useMemo(() => buildRoundBoundaries(config), [config]);

  // State
  const [cycleState, setCycleState] = useState<SparringCycleState>('gap');
  const [attackCallout, setAttackCallout] = useState<string | null>(null);
  const [defenseHint, setDefenseHint] = useState<string | null>(null);
  const [counterCue, setCounterCue] = useState<string | null>(null);
  const [defenseCount, setDefenseCount] = useState(0);
  const [counterCount, setCounterCount] = useState(0);
  const [cycleCount, setCycleCount] = useState(0);
  const [currentRound, setCurrentRound] = useState(1);
  const [isResting, setIsResting] = useState(false);
  const [uploadPhase, setUploadPhase] = useState<'none' | 'saving' | 'uploading'>('none');

  // ── Animated overlay color ──
  const overlayPhase = useSharedValue(0); // 0=gap, 1=attack, 2=counter

  useEffect(() => {
    if (isResting || cycleState === 'gap') {
      overlayPhase.value = withTiming(0, { duration: 250 });
    } else if (cycleState === 'attack') {
      overlayPhase.value = withTiming(1, { duration: 200 });
    } else if (cycleState === 'counter') {
      overlayPhase.value = withTiming(2, { duration: 200 });
    }
  }, [cycleState, isResting]);

  const overlayAnimatedStyle = useAnimatedStyle(() => {
    const bg = interpolateColor(
      overlayPhase.value,
      [0, 1, 2],
      ['rgba(0,0,0,0.4)', 'rgba(255,59,48,0.30)', 'rgba(46,204,113,0.28)'],
    );
    return { backgroundColor: bg };
  });

  const cycleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentRoundRef = useRef(1);
  const isRestingRef = useRef(false);
  const announcedRoundsRef = useRef<Set<number>>(new Set());
  const hasCompletedRef = useRef(false);
  const defenseCountRef = useRef(0);
  const counterCountRef = useRef(0);
  const cycleCountRef = useRef(0);
  const sessionStartRef = useRef(0);
  const cycleLogRef = useRef<{ type: string; attack?: string; calledAt: number }[]>([]);
  const restCueTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const onComplete = useCallback(() => {
    stopRecording();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, [stopRecording]);

  const timer = useTrainingTimer({
    duration: config.totalDuration,
    onComplete,
  });

  const navigateToResults = useCallback((sessionId: string) => {
    router.replace({
      pathname: '/train/session-results',
      params: {
        mode: 'sparring',
        duration: config.totalDuration.toString(),
        sessionId,
        level: config.level.toString(),
        numRounds: config.numRounds.toString(),
        defenseCount: defenseCountRef.current.toString(),
        counterCount: counterCountRef.current.toString(),
        cycleCount: cycleCountRef.current.toString(),
      },
    });
  }, [router, config]);

  // ── Post-session flow ──
  useEffect(() => {
    if (timer.state !== 'processing' || hasCompletedRef.current) return;
    hasCompletedRef.current = true;

    (async () => {
      try {
        setUploadPhase('saving');
        const sessionId = await createSession('sparring', config.totalDuration, config.level);

        navigateToResults(sessionId || '');

        if (sessionId) {
          const uri = await waitForVideo();
          if (uri) {
            const roundId = await uploadFromUri(uri, 'bag', sessionId, 'sparring', {
              cycleLog: cycleLogRef.current,
              ...(stance ? { stance } : {}),
            });
            if (roundId) await updateSessionRoundId(sessionId, roundId);
          }
        }
      } catch (error) {
        console.error('Post-session failed:', error);
        navigateToResults('');
      }
    })();
  }, [timer.state]);

  const videoUriRef = useRef(videoUri);
  videoUriRef.current = videoUri;

  const waitForVideo = useCallback((): Promise<string | null> => {
    return new Promise((resolve) => {
      if (videoUriRef.current) { resolve(videoUriRef.current); return; }
      let elapsed = 0;
      const interval = setInterval(() => {
        elapsed += 200;
        if (videoUriRef.current) { clearInterval(interval); resolve(videoUriRef.current); }
        else if (elapsed >= 15000) { clearInterval(interval); resolve(null); }
      }, 200);
    });
  }, []);

  // ── Cycle scheduling ──
  const clearCycleTimer = useCallback(() => {
    if (cycleTimerRef.current) {
      clearTimeout(cycleTimerRef.current);
      cycleTimerRef.current = null;
    }
  }, []);

  const fireCycle = useCallback(() => {
    if (isRestingRef.current) return;

    const round = currentRoundRef.current;
    const roundIdx = round - 1;
    const difficulty = config.attackDifficultyPerRound[roundIdx] || 1;

    // Determine round phase for pacing
    const boundary = roundBoundaries[roundIdx];
    const now = (Date.now() - sessionStartRef.current) / 1000;
    const phase = boundary ? getRoundPhase(now, boundary.start, config.roundDurations[roundIdx]) : 'mid';

    // Select difficulty for opening: always 1
    const effectiveDifficulty = phase === 'opening' ? 1 : difficulty;

    // Phase-based gap scaling
    const gapScale = phase === 'opening' ? 1.5 : phase === 'late' ? 0.7 : 1.0;
    const defWindowScale = phase === 'late' ? 0.85 : 1.0;

    // Select attack
    const attack: SparringAttack = getRandomSparringAttack(effectiveDifficulty as 1 | 2 | 3);

    // 1. Attack phase
    setCycleState('attack');
    setAttackCallout(attack.callout);
    setDefenseHint(attack.defenseHint);
    setCounterCue(null);
    speakCommand(attack.callout);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

    cycleLogRef.current.push({
      type: 'attack',
      attack: attack.callout,
      calledAt: now,
    });

    // After defense window → brief pause → counter phase
    const defenseWindow = config.defenseWindowMs * defWindowScale;
    cycleTimerRef.current = setTimeout(() => {
      if (isRestingRef.current) return;

      setDefenseCount((c) => { defenseCountRef.current = c + 1; return c + 1; });

      // Brief reset before counter cue
      setCycleState('gap');
      setAttackCallout(null);
      setDefenseHint(null);
      setCounterCue(null);

      // 2. Counter phase (after 800ms pause)
      cycleTimerRef.current = setTimeout(() => {
        if (isRestingRef.current) return;

        const cue = getRandomCounterCue();
        setCycleState('counter');
        setCounterCue(cue);
        speakCommand(cue);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

        cycleLogRef.current.push({ type: 'counter', calledAt: (Date.now() - sessionStartRef.current) / 1000 });

        // After counter window → back to gap
        cycleTimerRef.current = setTimeout(() => {
          if (isRestingRef.current) return;

          setCounterCount((c) => { counterCountRef.current = c + 1; return c + 1; });
          setCycleCount((c) => { cycleCountRef.current = c + 1; return c + 1; });

          // 25% chance of "Good defense!" encouragement after counter
          if (Math.random() < 0.25) {
            setTimeout(() => speakCoach(getEncouragementCue()), 300);
          }

          // 3. Gap phase
          setCycleState('gap');
          setAttackCallout(null);
          setDefenseHint(null);
          setCounterCue(null);

          // Schedule next cycle
          const [minGap, maxGap] = config.gapBetweenCycles;
          const gap = (minGap + Math.random() * (maxGap - minGap)) * gapScale;
          cycleTimerRef.current = setTimeout(() => {
            if (!isRestingRef.current) fireCycle();
          }, gap);
        }, config.counterWindowMs);
      }, 800);
    }, defenseWindow);
  }, [config, speakCommand, roundBoundaries]);

  // ── Track rounds based on elapsed time ──
  useEffect(() => {
    if (timer.state !== 'active') return;

    const { round, isResting: resting } = getRoundInfo(timer.elapsed, roundBoundaries);

    if (round !== currentRoundRef.current) {
      currentRoundRef.current = round;
      setCurrentRound(round);
    }

    if (resting !== isRestingRef.current) {
      const wasResting = isRestingRef.current;
      isRestingRef.current = resting;
      setIsResting(resting);

      if (resting) {
        setCycleState('gap');
        setAttackCallout(null);
        setDefenseHint(null);
        setCounterCue(null);
        clearCycleTimer();
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

        // Rest coaching: 2 speech cues during rest
        for (const t of restCueTimersRef.current) clearTimeout(t);
        restCueTimersRef.current = [];

        const nextRound = currentRoundRef.current + 1;
        const nextDiff = config.attackDifficultyPerRound[nextRound - 1] || 2;
        restCueTimersRef.current.push(
          setTimeout(() => speakCoach(getRestTip('sparring')), 1000),
        );
        restCueTimersRef.current.push(
          setTimeout(() => speakCoach(getRestPrep('sparring', nextRound, nextDiff)), 3000),
        );
      } else if (wasResting) {
        for (const t of restCueTimersRef.current) clearTimeout(t);
        restCueTimersRef.current = [];
        cycleTimerRef.current = setTimeout(() => fireCycle(), 1500);
      }
    }

    // Announce new rounds
    if (!resting && !announcedRoundsRef.current.has(round)) {
      announcedRoundsRef.current.add(round);
      if (round > 1) {
        speakAnnouncement(`Round ${round}`);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      }
    }
  }, [timer.elapsed, timer.state, speakAnnouncement, fireCycle, clearCycleTimer, roundBoundaries]);

  // ── Start session ──
  useEffect(() => {
    if (timer.state === 'active') {
      sessionStartRef.current = Date.now();
      cycleLogRef.current = [];
      startRecording();
      announcedRoundsRef.current = new Set([1]);
      const stanceOpening = getStanceOpeningAnnouncement(stance);
      speakAnnouncement(stanceOpening ? `Round 1. ${stanceOpening} Touch gloves.` : 'Round 1. Touch gloves.');
      cycleTimerRef.current = setTimeout(() => fireCycle(), 2000);
    } else {
      clearCycleTimer();
    }
    return () => clearCycleTimer();
  }, [timer.state]);

  useEffect(() => {
    if (!permission?.granted) requestPermission();
  }, []);

  const handleStop = async () => {
    const elapsedSeconds = timer.stop();
    stopRecording();
    clearCycleTimer();
    for (const t of restCueTimersRef.current) clearTimeout(t);
    restCueTimersRef.current = [];

    if (elapsedSeconds < 5 || timer.state === 'countdown' || timer.state === 'idle') {
      router.back();
      return;
    }

    try {
      setUploadPhase('saving');
      const sessionId = await createSession('sparring', elapsedSeconds, config.level);
      router.replace({
        pathname: '/train/session-results',
        params: {
          mode: 'sparring',
          duration: elapsedSeconds.toString(),
          sessionId: sessionId || '',
          level: config.level.toString(),
          numRounds: config.numRounds.toString(),
          defenseCount: defenseCountRef.current.toString(),
          counterCount: counterCountRef.current.toString(),
          cycleCount: cycleCountRef.current.toString(),
          earlyStop: 'true',
        },
      });

      if (sessionId) {
        const uri = await waitForVideo();
        if (uri) {
          const roundId = await uploadFromUri(uri, 'bag', sessionId, 'sparring', {
            cycleLog: cycleLogRef.current,
            ...(stance ? { stance } : {}),
          });
          if (roundId) await updateSessionRoundId(sessionId, roundId);
        }
      }
    } catch (error) {
      console.error('Early stop session failed:', error);
      router.back();
    }
  };

  if (!permission?.granted) {
    return (
      <View style={styles.centered}>
        <Text style={styles.permissionText}>Camera permission is required for training sessions.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView ref={cameraRef} style={styles.camera} facing="front" mode="video" videoQuality="480p">
        <Animated.View style={[styles.overlay, overlayAnimatedStyle]}>
          {/* Countdown */}
          {timer.state === 'countdown' && (
            <Text style={styles.countdown}>{timer.countdownValue}</Text>
          )}

          {/* Active Session */}
          {timer.state === 'active' && (
            <>
              <View style={styles.topBar}>
                <Text style={styles.roundNumber}>Round {currentRound} of {config.numRounds}</Text>
                <SessionTimer formattedTime={timer.formattedTime} />
              </View>

              {isResting ? (
                <View style={styles.restOverlay}>
                  <Text style={styles.restText}>REST</Text>
                  <Text style={styles.restSubtext}>
                    Round {currentRound + 1} coming up
                  </Text>
                </View>
              ) : (
                <SparringPromptDisplay
                  cycleState={cycleState}
                  attackCallout={attackCallout}
                  defenseHint={defenseHint}
                  counterCue={counterCue}
                  defenseCount={defenseCount}
                  counterCount={counterCount}
                />
              )}
            </>
          )}

          {/* Cooldown */}
          {timer.state === 'cooldown' && (
            <Text style={styles.cooldownText}>TIME!</Text>
          )}

          {/* Processing */}
          {timer.state === 'processing' && (
            <Text style={styles.cooldownText}>TIME!</Text>
          )}

          {/* Controls */}
          <View style={styles.controls}>
            <SessionControls
              state={timer.state}
              onStart={timer.start}
              onStop={handleStop}
            />
          </View>
        </Animated.View>
      </CameraView>

      {/* Saving popup */}
      <Modal visible={uploadPhase !== 'none'} transparent animationType="fade">
        <View style={styles.popupOverlay}>
          <View style={styles.popupCard}>
            <ActivityIndicator size="small" color={SPARRING_COLOR} />
            <Text style={styles.popupText}>
              {uploadPhase === 'saving' ? 'Saving session...' : 'Uploading video...'}
            </Text>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  camera: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    justifyContent: 'space-between',
    paddingTop: 60,
    paddingBottom: 40,
    paddingHorizontal: Spacing.lg,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
    padding: Spacing.xl,
  },
  permissionText: {
    fontSize: 16,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  topBar: {
    alignItems: 'center',
    gap: 4,
  },
  roundNumber: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginBottom: Spacing.xs,
  },
  restOverlay: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  restText: {
    fontSize: 64,
    fontWeight: '900',
    color: SPARRING_COLOR,
    letterSpacing: 4,
  },
  restSubtext: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginTop: Spacing.sm,
  },
  countdown: {
    fontSize: 120,
    fontWeight: '900',
    color: Colors.text,
    textAlign: 'center',
    marginTop: 'auto',
    marginBottom: 'auto',
  },
  cooldownText: {
    fontSize: 64,
    fontWeight: '900',
    color: SPARRING_COLOR,
    textAlign: 'center',
    marginTop: 'auto',
    marginBottom: 'auto',
  },
  popupOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  popupCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.surface,
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  popupText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
  },
  controls: {
    alignItems: 'center',
  },
});
