import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Modal } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { Colors, Spacing, BorderRadius } from '@/constants/theme';
import { useTrainingTimer } from '@/hooks/use-training-timer';
import { useCamera } from '@/hooks/use-camera';
import { useTrainingSessions } from '@/hooks/use-training-sessions';
import { useVideoUpload } from '@/hooks/use-video-upload';
import { useSpeech } from '@/hooks/use-speech';
import { getComboDisplayMs } from '@/lib/constants';
import { getComboConfig, ComboSessionConfig } from '@/lib/difficulty';
import { getRandomCombo, getStanceCoachingCue, getStanceOpeningAnnouncement } from '@/constants/combos';
import { getRestTip, getRestPrep, getMilestoneCue, getEncouragementCue } from '@/constants/coaching-cues';
import { ComboSequence, FighterStance } from '@/lib/types';
import { ComboDisplay } from '@/components/train/combo-display';
import { SessionTimer } from '@/components/train/session-timer';
import { SessionControls } from '@/components/train/session-controls';
import { useComboMastery } from '@/hooks/use-combo-mastery';

function buildRoundBoundaries(config: ComboSessionConfig) {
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

function getRoundInfo(elapsed: number, boundaries: { start: number; activeEnd: number; restEnd: number }[], numRounds: number): { round: number; isResting: boolean } {
  for (let r = 0; r < boundaries.length; r++) {
    const b = boundaries[r];
    if (elapsed < b.activeEnd) return { round: r + 1, isResting: false };
    if (elapsed < b.restEnd) return { round: r + 1, isResting: true };
  }
  return { round: numRounds, isResting: false };
}

export default function ComboRoundScreen() {
  const router = useRouter();
  const { configJson, stance: stanceParam } = useLocalSearchParams<{ configJson?: string; stance?: string }>();
  const stance = (stanceParam as FighterStance) || null;
  const [permission, requestPermission] = useCameraPermissions();
  const { cameraRef, startRecording, stopRecording, videoUri } = useCamera();
  const { createSession, updateSessionRoundId } = useTrainingSessions();
  const { uploadFromUri } = useVideoUpload();
  const { speakCombo, speakAnnouncement, speakCoach } = useSpeech();
  const { selectSmartCombo, recordAttempts } = useComboMastery();

  // Parse config from route params, fallback to level 3 (current defaults)
  const config: ComboSessionConfig = useMemo(() => {
    if (configJson) {
      try { return JSON.parse(configJson); } catch {}
    }
    return getComboConfig(66);
  }, [configJson]);

  const roundBoundaries = useMemo(() => buildRoundBoundaries(config), [config]);

  const [currentCombo, setCurrentCombo] = useState<ComboSequence | null>(null);
  const [currentRound, setCurrentRound] = useState(1);
  const [isResting, setIsResting] = useState(false);
  const [uploadPhase, setUploadPhase] = useState<'none' | 'saving' | 'uploading'>('none');
  const comboTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentRoundRef = useRef(1);
  const isRestingRef = useRef(false);
  const announcedRoundsRef = useRef<Set<number>>(new Set());
  const hasCompletedRef = useRef(false);
  const calledCombosRef = useRef<string[]>([]);
  const calledComboIdsRef = useRef<string[]>([]);
  const comboCountRef = useRef(0);
  const sessionStartRef = useRef(0);
  const instructionsRef = useRef<{ notation: string; callout: string; calledAt: number }[]>([]);
  const milestonesRef = useRef<Set<string>>(new Set());
  const restCueTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  // Minimal onComplete — just stop recording + haptic.
  const onComplete = useCallback(() => {
    stopRecording();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, [stopRecording]);

  const timer = useTrainingTimer({
    duration: config.totalDuration,
    onComplete,
  });

  const navigateToResults = useCallback((sessionId: string) => {
    // Dedupe unique combo names for display
    const uniqueNames = [...new Set(calledCombosRef.current)];
    router.replace({
      pathname: '/train/session-results',
      params: {
        mode: 'combo',
        duration: config.totalDuration.toString(),
        sessionId,
        comboCount: comboCountRef.current.toString(),
        comboNames: JSON.stringify(uniqueNames),
        level: config.level.toString(),
        numRounds: config.numRounds.toString(),
      },
    });
  }, [router, config]);

  // ── Post-session flow: create session → navigate to results → upload in background ──
  useEffect(() => {
    if (timer.state !== 'processing' || hasCompletedRef.current) return;
    hasCompletedRef.current = true;

    (async () => {
      try {
        setUploadPhase('saving');
        const sessionId = await createSession('combo', config.totalDuration, config.level);

        // Record combo mastery attempts
        if (calledComboIdsRef.current.length > 0) {
          recordAttempts(calledComboIdsRef.current, config.level);
        }

        // Navigate to results immediately
        navigateToResults(sessionId || '');

        // Fire-and-forget video upload in background
        if (sessionId) {
          const uri = await waitForVideo();
          if (uri) {
            const roundId = await uploadFromUri(uri, 'bag', sessionId, 'combo', {
              combos: instructionsRef.current,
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

  // Poll for videoUri (camera resolves async after stopRecording)
  const videoUriRef = useRef(videoUri);
  videoUriRef.current = videoUri;

  const waitForVideo = useCallback((): Promise<string | null> => {
    return new Promise((resolve) => {
      if (videoUriRef.current) {
        resolve(videoUriRef.current);
        return;
      }
      let elapsed = 0;
      const interval = setInterval(() => {
        elapsed += 200;
        if (videoUriRef.current) {
          clearInterval(interval);
          resolve(videoUriRef.current);
        } else if (elapsed >= 15000) {
          clearInterval(interval);
          resolve(null);
        }
      }, 200);
    });
  }, []);

  // ── Sequential combo scheduling ──
  const clearAllComboTimers = useCallback(() => {
    if (comboTimerRef.current) {
      clearTimeout(comboTimerRef.current);
      comboTimerRef.current = null;
    }
  }, []);

  const fireCombo = useCallback(() => {
    if (isRestingRef.current) return;

    const difficulty = config.roundDifficulties[currentRoundRef.current - 1] || 2;
    const combo = selectSmartCombo(difficulty as 1 | 2 | 3);
    setCurrentCombo(combo);
    calledCombosRef.current.push(combo.name);
    calledComboIdsRef.current.push(combo.id);
    comboCountRef.current += 1;
    instructionsRef.current.push({
      notation: combo.notation,
      callout: combo.callout,
      calledAt: (Date.now() - sessionStartRef.current) / 1000,
    });
    speakCombo(combo.callout);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    // Milestone checks
    const count = comboCountRef.current;
    if (count === 10 && !milestonesRef.current.has('combo_10')) {
      milestonesRef.current.add('combo_10');
      setTimeout(() => speakAnnouncement(getMilestoneCue('combo_10')), 800);
    }

    // Adaptive display time: shorter for simple combos, longer for complex ones
    const displayMs = getComboDisplayMs(combo.difficulty);

    // After display duration, clear combo then schedule next after a gap
    comboTimerRef.current = setTimeout(() => {
      setCurrentCombo(null);

      // Encouragement after combo clears (30% chance)
      if (Math.random() < 0.3) {
        speakCoach(getEncouragementCue());
      }
      // Stance coaching cue every ~4th combo
      else if (stance && comboCountRef.current % 4 === 0 && comboCountRef.current > 0) {
        const cue = getStanceCoachingCue(stance);
        if (cue) speakCoach(cue);
      }

      // Gap before next combo — shorter in later rounds
      const roundIdx = currentRoundRef.current - 1;
      const [minGap, maxGap] = config.gapPerRound[roundIdx] || config.gapPerRound[0];
      const gap = minGap + Math.random() * (maxGap - minGap);

      comboTimerRef.current = setTimeout(() => {
        if (!isRestingRef.current) {
          fireCombo();
        }
      }, gap);
    }, displayMs);
  }, [speakCombo, speakCoach, speakAnnouncement, config, stance, selectSmartCombo]);

  // ── Track rounds based on elapsed time ──
  useEffect(() => {
    if (timer.state !== 'active') return;

    const { round, isResting: resting } = getRoundInfo(timer.elapsed, roundBoundaries, config.numRounds);

    if (round !== currentRoundRef.current) {
      currentRoundRef.current = round;
      setCurrentRound(round);
    }

    if (resting !== isRestingRef.current) {
      const wasResting = isRestingRef.current;
      isRestingRef.current = resting;
      setIsResting(resting);

      if (resting) {
        // Entering rest: clear everything
        setCurrentCombo(null);
        clearAllComboTimers();
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

        // Rest coaching: 2 speech cues during rest
        // Clear any previous rest cue timers
        for (const t of restCueTimersRef.current) clearTimeout(t);
        restCueTimersRef.current = [];

        const nextRound = currentRoundRef.current + 1;
        const nextDiff = config.roundDifficulties[nextRound - 1] || 2;

        restCueTimersRef.current.push(
          setTimeout(() => speakCoach(getRestTip('combo')), 1000),
        );
        restCueTimersRef.current.push(
          setTimeout(() => speakCoach(getRestPrep('combo', nextRound, nextDiff)), 3000),
        );
      } else if (wasResting) {
        // Clear rest cue timers
        for (const t of restCueTimersRef.current) clearTimeout(t);
        restCueTimersRef.current = [];
        // Exiting rest: start combos for new round after a brief delay
        comboTimerRef.current = setTimeout(() => fireCombo(), 1200);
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

    // Milestone: halfway
    const halfway = Math.floor(config.totalDuration / 2);
    if (timer.elapsed >= halfway && !milestonesRef.current.has('halfway')) {
      milestonesRef.current.add('halfway');
      speakAnnouncement(getMilestoneCue('halfway'));
    }

    // Milestone: last 30 seconds
    const remaining = config.totalDuration - timer.elapsed;
    if (remaining <= 30 && remaining > 28 && !milestonesRef.current.has('last_30')) {
      milestonesRef.current.add('last_30');
      speakAnnouncement(getMilestoneCue('last_30'));
    }
  }, [timer.elapsed, timer.state, speakAnnouncement, fireCombo, clearAllComboTimers, config.totalDuration]);

  // ── Start session ──
  useEffect(() => {
    if (timer.state === 'active') {
      sessionStartRef.current = Date.now();
      instructionsRef.current = [];
      startRecording();
      announcedRoundsRef.current = new Set([1]);
      const stanceOpening = getStanceOpeningAnnouncement(stance);
      speakAnnouncement(stanceOpening ? `Round 1. ${stanceOpening}` : 'Round 1');
      // First combo after a brief delay so round announcement plays
      comboTimerRef.current = setTimeout(() => fireCombo(), 1200);
    } else {
      clearAllComboTimers();
    }
    return () => clearAllComboTimers();
  }, [timer.state]);

  useEffect(() => {
    if (!permission?.granted) {
      requestPermission();
    }
  }, []);

  const handleStop = async () => {
    const elapsedSeconds = timer.stop();
    stopRecording();
    clearAllComboTimers();
    for (const t of restCueTimersRef.current) clearTimeout(t);
    restCueTimersRef.current = [];

    if (elapsedSeconds < 5 || timer.state === 'countdown' || timer.state === 'idle') {
      router.back();
      return;
    }

    try {
      setUploadPhase('saving');
      const sessionId = await createSession('combo', elapsedSeconds, config.level);
      const uniqueNames = [...new Set(calledCombosRef.current)];
      router.replace({
        pathname: '/train/session-results',
        params: {
          mode: 'combo',
          duration: elapsedSeconds.toString(),
          sessionId: sessionId || '',
          comboCount: comboCountRef.current.toString(),
          comboNames: JSON.stringify(uniqueNames),
          level: config.level.toString(),
          numRounds: config.numRounds.toString(),
          earlyStop: 'true',
        },
      });

      if (sessionId) {
        if (calledComboIdsRef.current.length > 0) {
          recordAttempts(calledComboIdsRef.current, config.level);
        }
        const uri = await waitForVideo();
        if (uri) {
          const roundId = await uploadFromUri(uri, 'bag', sessionId, 'combo', {
            combos: instructionsRef.current,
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
        <View style={styles.overlay}>
          {/* Countdown */}
          {timer.state === 'countdown' && (
            <Text style={styles.countdown}>{timer.countdownValue}</Text>
          )}

          {/* Active Session */}
          {timer.state === 'active' && (
            <>
              <View style={styles.topBar}>
                <Text style={styles.roundLabel}>
                  Round {currentRound} of {config.numRounds}
                </Text>
                <SessionTimer formattedTime={timer.formattedTime} />
              </View>

              {isResting ? (
                <View style={styles.restOverlay}>
                  <Text style={styles.restText}>REST</Text>
                  <Text style={styles.restSubtext}>Round {currentRound + 1} coming up</Text>
                </View>
              ) : (
                <ComboDisplay combo={currentCombo} />
              )}
            </>
          )}

          {/* Cooldown */}
          {timer.state === 'cooldown' && (
            <Text style={styles.cooldownText}>TIME!</Text>
          )}

          {/* Processing — just show cooldown text; popup handles the rest */}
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
        </View>
      </CameraView>

      {/* Saving popup */}
      <Modal visible={uploadPhase !== 'none'} transparent animationType="fade">
        <View style={styles.popupOverlay}>
          <View style={styles.popupCard}>
            <ActivityIndicator size="small" color={Colors.accent} />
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
    backgroundColor: 'rgba(0,0,0,0.4)',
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
    gap: Spacing.sm,
  },
  roundLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.accent,
    letterSpacing: 2,
  },
  countdown: {
    fontSize: 120,
    fontWeight: '900',
    color: Colors.text,
    textAlign: 'center',
    marginTop: 'auto',
    marginBottom: 'auto',
  },
  restOverlay: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  restText: {
    fontSize: 64,
    fontWeight: '900',
    color: Colors.gold,
    letterSpacing: 4,
  },
  restSubtext: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginTop: Spacing.sm,
  },
  cooldownText: {
    fontSize: 64,
    fontWeight: '900',
    color: Colors.accent,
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
