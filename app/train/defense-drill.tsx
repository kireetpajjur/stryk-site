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
import { getDefenseConfig, DefenseSessionConfig } from '@/lib/difficulty';
import {
  getPhasePrompt,
  DEFENSE_PHASE_NAMES,
  getStanceOpeningAnnouncement,
} from '@/constants/combos';
import { DefensePrompt, FighterStance } from '@/lib/types';
import { getRestTip, getRestPrep, getEncouragementCue } from '@/constants/coaching-cues';
import { DefensePromptDisplay } from '@/components/train/defense-prompt';
import { SessionTimer } from '@/components/train/session-timer';
import { SessionControls } from '@/components/train/session-controls';

// Phase names for 2-phase mode (level 1): skip footwork phase
const DEFENSE_2PHASE_NAMES = [
  'Head Movement',
  'Defense and Counter',
];

function buildPhaseBoundaries(config: DefenseSessionConfig) {
  const boundaries: { start: number; activeEnd: number; restEnd: number }[] = [];
  let cursor = 0;
  for (let p = 0; p < config.numPhases; p++) {
    const start = cursor;
    const activeEnd = start + config.phaseDurations[p];
    const isLast = p === config.numPhases - 1;
    const restEnd = isLast ? activeEnd : activeEnd + config.restDuration;
    boundaries.push({ start, activeEnd, restEnd });
    cursor = restEnd;
  }
  return boundaries;
}

function getPhaseInfo(elapsed: number, boundaries: { start: number; activeEnd: number; restEnd: number }[], numPhases: number): { phase: number; isResting: boolean } {
  for (let p = 0; p < boundaries.length; p++) {
    const b = boundaries[p];
    if (elapsed < b.activeEnd) return { phase: p + 1, isResting: false };
    if (elapsed < b.restEnd) return { phase: p + 1, isResting: true };
  }
  return { phase: numPhases, isResting: false };
}

export default function DefenseDrillScreen() {
  const router = useRouter();
  const { configJson, stance: stanceParam } = useLocalSearchParams<{ configJson?: string; stance?: string }>();
  const stance = (stanceParam as FighterStance) || null;
  const [permission, requestPermission] = useCameraPermissions();
  const { cameraRef, startRecording, stopRecording, videoUri } = useCamera();
  const { createSession, updateSessionRoundId } = useTrainingSessions();
  const { uploadFromUri } = useVideoUpload();
  const { speakCommand, speakAnnouncement, speakCoach } = useSpeech();

  // Parse config from route params, fallback to level 3 (current defaults)
  const config: DefenseSessionConfig = useMemo(() => {
    if (configJson) {
      try { return JSON.parse(configJson); } catch {}
    }
    return getDefenseConfig(66);
  }, [configJson]);

  const phaseBoundaries = useMemo(() => buildPhaseBoundaries(config), [config]);
  const phaseNames = useMemo(
    () => config.numPhases === 2 ? DEFENSE_2PHASE_NAMES : DEFENSE_PHASE_NAMES,
    [config.numPhases],
  );

  const [currentPrompt, setCurrentPrompt] = useState<DefensePrompt | null>(null);
  const [promptCount, setPromptCount] = useState(0);
  const [currentPhase, setCurrentPhase] = useState(1);
  const [isResting, setIsResting] = useState(false);
  const [uploadPhase, setUploadPhase] = useState<'none' | 'saving' | 'uploading'>('none');

  const promptTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentPhaseRef = useRef(1);
  const isRestingRef = useRef(false);
  const announcedPhasesRef = useRef<Set<number>>(new Set());
  const hasCompletedRef = useRef(false);
  const promptCountRef = useRef(0);
  const sessionStartRef = useRef(0);
  const instructionsRef = useRef<{ command: string; phase: number; calledAt: number }[]>([]);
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
        mode: 'defense',
        duration: config.totalDuration.toString(),
        sessionId,
        promptCount: promptCountRef.current.toString(),
        level: config.level.toString(),
        numPhases: config.numPhases.toString(),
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
        const sessionId = await createSession('defense', config.totalDuration, config.level);

        navigateToResults(sessionId || '');

        // Fire-and-forget video upload
        if (sessionId) {
          const uri = await waitForVideo();
          if (uri) {
            const roundId = await uploadFromUri(uri, 'bag', sessionId, 'defense', {
              commands: instructionsRef.current,
              phases: phaseNames,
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

  // Poll for videoUri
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

  // ── Prompt scheduling ──
  const clearPromptTimer = useCallback(() => {
    if (promptTimerRef.current) {
      clearTimeout(promptTimerRef.current);
      promptTimerRef.current = null;
    }
  }, []);

  const firePrompt = useCallback(() => {
    if (isRestingRef.current) return;

    const phase = currentPhaseRef.current;
    const prompt = getPhasePrompt(phase);
    setCurrentPrompt(prompt);
    setPromptCount((c) => { promptCountRef.current = c + 1; return c + 1; });
    instructionsRef.current.push({
      command: prompt.command,
      phase,
      calledAt: (Date.now() - sessionStartRef.current) / 1000,
    });
    speakCommand(prompt.command);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

    // Encouragement every 5th prompt
    if (promptCountRef.current > 0 && promptCountRef.current % 5 === 0) {
      setTimeout(() => speakCoach(getEncouragementCue()), 600);
    }

    // Adaptive display time: compound commands (with comma) need more time
    const isCompound = prompt.command.includes(',');
    const displayTime = isCompound ? 2200 : (phase === 3 ? 1400 : 1800);
    promptTimerRef.current = setTimeout(() => {
      setCurrentPrompt(null);

      // Schedule next prompt
      const [minInterval, maxInterval] = config.phaseIntervals[phase - 1] || config.phaseIntervals[0];
      const delay = minInterval + Math.random() * (maxInterval - minInterval);
      promptTimerRef.current = setTimeout(() => {
        if (!isRestingRef.current) firePrompt();
      }, delay);
    }, displayTime);
  }, [speakCommand, speakCoach]);

  // ── Track phases based on elapsed time ──
  useEffect(() => {
    if (timer.state !== 'active') return;

    const { phase, isResting: resting } = getPhaseInfo(timer.elapsed, phaseBoundaries, config.numPhases);

    if (phase !== currentPhaseRef.current) {
      currentPhaseRef.current = phase;
      setCurrentPhase(phase);
    }

    if (resting !== isRestingRef.current) {
      const wasResting = isRestingRef.current;
      isRestingRef.current = resting;
      setIsResting(resting);

      if (resting) {
        setCurrentPrompt(null);
        clearPromptTimer();
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

        // Rest coaching: 2 speech cues during rest
        for (const t of restCueTimersRef.current) clearTimeout(t);
        restCueTimersRef.current = [];

        const nextPhase = currentPhaseRef.current + 1;
        restCueTimersRef.current.push(
          setTimeout(() => speakCoach(getRestTip('defense')), 1000),
        );
        restCueTimersRef.current.push(
          setTimeout(() => speakCoach(getRestPrep('defense', nextPhase, config.level)), 3000),
        );
      } else if (wasResting) {
        // Clear rest cue timers
        for (const t of restCueTimersRef.current) clearTimeout(t);
        restCueTimersRef.current = [];
        // Coming out of rest — start new phase after brief pause
        promptTimerRef.current = setTimeout(() => firePrompt(), 1000);
      }
    }

    // Announce new phases
    if (!resting && !announcedPhasesRef.current.has(phase)) {
      announcedPhasesRef.current.add(phase);
      if (phase > 1) {
        speakAnnouncement(phaseNames[phase - 1]);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      }
    }
  }, [timer.elapsed, timer.state, speakAnnouncement, firePrompt, clearPromptTimer, phaseBoundaries, config.numPhases, phaseNames]);

  // ── Start session ──
  useEffect(() => {
    if (timer.state === 'active') {
      sessionStartRef.current = Date.now();
      instructionsRef.current = [];
      startRecording();
      announcedPhasesRef.current = new Set([1]);
      const stanceOpening = getStanceOpeningAnnouncement(stance);
      speakAnnouncement(stanceOpening ? `${stanceOpening} ${phaseNames[0]}` : phaseNames[0]);
      promptTimerRef.current = setTimeout(() => firePrompt(), 1200);
    } else {
      clearPromptTimer();
    }
    return () => clearPromptTimer();
  }, [timer.state]);

  useEffect(() => {
    if (!permission?.granted) requestPermission();
  }, []);

  const handleStop = async () => {
    const elapsedSeconds = timer.stop();
    stopRecording();
    clearPromptTimer();
    for (const t of restCueTimersRef.current) clearTimeout(t);
    restCueTimersRef.current = [];

    if (elapsedSeconds < 5 || timer.state === 'countdown' || timer.state === 'idle') {
      router.back();
      return;
    }

    try {
      setUploadPhase('saving');
      const sessionId = await createSession('defense', elapsedSeconds, config.level);
      router.replace({
        pathname: '/train/session-results',
        params: {
          mode: 'defense',
          duration: elapsedSeconds.toString(),
          sessionId: sessionId || '',
          promptCount: promptCountRef.current.toString(),
          level: config.level.toString(),
          numPhases: config.numPhases.toString(),
          earlyStop: 'true',
        },
      });

      if (sessionId) {
        const uri = await waitForVideo();
        if (uri) {
          const roundId = await uploadFromUri(uri, 'bag', sessionId, 'defense', {
            commands: instructionsRef.current,
            phases: phaseNames,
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
                <Text style={styles.phaseLabel}>
                  {phaseNames[currentPhase - 1].toUpperCase()}
                </Text>
                <Text style={styles.phaseNumber}>Phase {currentPhase} of {config.numPhases}</Text>
                <SessionTimer formattedTime={timer.formattedTime} />
              </View>

              {isResting ? (
                <View style={styles.restOverlay}>
                  <Text style={styles.restText}>REST</Text>
                  <Text style={styles.restSubtext}>
                    {phaseNames[currentPhase] || 'Next phase'} coming up
                  </Text>
                </View>
              ) : currentPrompt ? (
                <DefensePromptDisplay prompt={currentPrompt} />
              ) : (
                <View style={styles.readyContainer}>
                  <Text style={styles.readyText}>READY</Text>
                  <Text style={styles.promptCountText}>{promptCount} drills completed</Text>
                </View>
              )}
            </>
          )}

          {/* Cooldown */}
          {timer.state === 'cooldown' && (
            <Text style={styles.cooldownText}>TIME!</Text>
          )}

          {/* Processing — show cooldown text; popup handles the rest */}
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
            <ActivityIndicator size="small" color="#007AFF" />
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
    gap: 4,
  },
  phaseLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#007AFF',
    letterSpacing: 2,
  },
  phaseNumber: {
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
    color: '#007AFF',
    letterSpacing: 4,
  },
  restSubtext: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginTop: Spacing.sm,
  },
  readyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  readyText: {
    fontSize: 32,
    fontWeight: '700',
    color: Colors.textMuted,
    letterSpacing: 4,
  },
  promptCountText: {
    fontSize: 14,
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
    color: '#007AFF',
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
