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
import { getTempoConfig, TempoSessionConfig } from '@/lib/difficulty';
import { getRandomTempoCue, getRandomPushCue, getRandomFinishCue, getStanceCoachingCue, getStanceOpeningAnnouncement } from '@/constants/combos';
import { FighterStance } from '@/lib/types';
import { SessionTimer } from '@/components/train/session-timer';
import { SessionControls } from '@/components/train/session-controls';

interface PacePhase {
  name: string;
  targetPPM: number;
  color: string;
}

const PHASE_NAMES = ['BUILD UP', 'SUSTAIN', 'PUSH', 'SPRINT', 'OVERDRIVE'];
const PHASE_COLORS = [Colors.gold, Colors.gold, '#FF9500', Colors.accent, Colors.accent];

function buildPacePhases(config: TempoSessionConfig): PacePhase[] {
  return config.ppmTargets.map((ppm, i) => ({
    name: PHASE_NAMES[i] || `PHASE ${i + 1}`,
    targetPPM: ppm,
    color: PHASE_COLORS[i] || Colors.accent,
  }));
}

// Coaching cue schedule — specific elapsed times when coach speaks
interface CoachCue {
  time: number;
  type: 'pace' | 'push' | 'milestone' | 'finish';
  text?: string;
}

function buildCoachSchedule(config: TempoSessionConfig): CoachCue[] {
  const cues: CoachCue[] = [];
  const pd = config.phaseDuration;
  const total = config.totalDuration;

  // For each phase, add cues
  for (let i = 0; i < config.numPhases; i++) {
    const phaseStart = i * pd;

    if (i === 0) {
      // First phase: pace cues at ~30% and ~70% through
      cues.push({ time: Math.round(phaseStart + pd * 0.3), type: 'pace' });
      cues.push({ time: Math.round(phaseStart + pd * 0.75), type: 'pace' });
    } else if (i < config.numPhases - 1) {
      // Middle phases: milestone at start, pace/push cues during
      cues.push({ time: phaseStart, type: 'milestone', text: `Phase ${i + 1}. ${i < config.numPhases / 2 ? 'Sustain your pace!' : 'Time to push!'}` });
      cues.push({ time: Math.round(phaseStart + pd * 0.35), type: i >= config.numPhases / 2 ? 'push' : 'pace' });
      cues.push({ time: Math.round(phaseStart + pd * 0.75), type: i >= config.numPhases / 2 ? 'push' : 'pace' });
    } else {
      // Last phase: sprint milestone, finish cues
      cues.push({ time: phaseStart, type: 'milestone', text: 'Final sprint! Everything you got!' });
      cues.push({ time: Math.round(phaseStart + pd * 0.4), type: 'finish' });
      cues.push({ time: Math.max(phaseStart + 1, total - 10), type: 'finish', text: 'Last ten seconds!' });
    }
  }

  // Add halfway milestone
  const halfway = Math.round(total / 2);
  const hasHalfway = cues.some(c => c.time === halfway);
  if (!hasHalfway) {
    cues.push({ time: halfway, type: 'milestone', text: 'Halfway! Keep pushing!' });
  }

  return cues.sort((a, b) => a.time - b.time);
}

export default function TempoRoundScreen() {
  const router = useRouter();
  const { configJson, stance: stanceParam } = useLocalSearchParams<{ configJson?: string; stance?: string }>();
  const stance = (stanceParam as FighterStance) || null;
  const [permission, requestPermission] = useCameraPermissions();
  const { cameraRef, startRecording, stopRecording, videoUri } = useCamera();
  const { createSession, updateSessionRoundId } = useTrainingSessions();
  const { uploadFromUri } = useVideoUpload();
  const { speakCoach, speakAnnouncement } = useSpeech();

  // Parse config from route params, fallback to level 3 (current defaults)
  const config: TempoSessionConfig = useMemo(() => {
    if (configJson) {
      try { return JSON.parse(configJson); } catch {}
    }
    return getTempoConfig(66);
  }, [configJson]);

  const pacePhases = useMemo(() => buildPacePhases(config), [config]);
  const coachSchedule = useMemo(() => buildCoachSchedule(config), [config]);

  const [uploadPhase, setUploadPhase] = useState<'none' | 'saving' | 'uploading'>('none');
  const hasCompletedRef = useRef(false);
  const spokenCuesRef = useRef<Set<number>>(new Set());
  const rhythmTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const prevPhaseIndexRef = useRef(-1);

  const onComplete = useCallback(() => {
    stopRecording();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, [stopRecording]);

  const timer = useTrainingTimer({
    duration: config.totalDuration,
    onComplete,
  });

  // ── Rhythm haptics — pulses at target PPM rate ──
  useEffect(() => {
    if (timer.state !== 'active') {
      if (rhythmTimerRef.current) {
        clearInterval(rhythmTimerRef.current);
        rhythmTimerRef.current = null;
      }
      return;
    }

    const currentPhaseIdx = Math.min(Math.floor(timer.elapsed / config.phaseDuration), pacePhases.length - 1);

    // Phase transition: update rhythm and celebrate
    if (currentPhaseIdx !== prevPhaseIndexRef.current) {
      // Celebrate previous phase completion
      if (prevPhaseIndexRef.current >= 0 && currentPhaseIdx > prevPhaseIndexRef.current) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      prevPhaseIndexRef.current = currentPhaseIdx;

      // Update rhythm haptic interval
      if (rhythmTimerRef.current) {
        clearInterval(rhythmTimerRef.current);
      }
      const ppm = pacePhases[currentPhaseIdx].targetPPM;
      const intervalMs = Math.round(60000 / ppm);
      rhythmTimerRef.current = setInterval(() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }, intervalMs);
    }

    return () => {
      if (rhythmTimerRef.current) {
        clearInterval(rhythmTimerRef.current);
        rhythmTimerRef.current = null;
      }
    };
  }, [timer.state, timer.elapsed, config.phaseDuration, pacePhases]);

  // ── Voice coaching based on elapsed time ──
  useEffect(() => {
    if (timer.state !== 'active') return;

    for (const cue of coachSchedule) {
      if (timer.elapsed >= cue.time && !spokenCuesRef.current.has(cue.time)) {
        spokenCuesRef.current.add(cue.time);

        let text = cue.text;
        if (!text) {
          if (cue.type === 'pace') {
            // ~30% chance of a stance-specific cue instead of generic pace cue
            const stanceCue = stance && Math.random() < 0.3 ? getStanceCoachingCue(stance) : null;
            text = stanceCue || getRandomTempoCue();
          }
          else if (cue.type === 'push') text = getRandomPushCue();
          else if (cue.type === 'finish') text = getRandomFinishCue();
        }

        if (text) {
          if (cue.type === 'milestone') {
            speakAnnouncement(text);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          } else {
            speakCoach(text);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          }
        }
        break; // Only speak one cue per tick
      }
    }
  }, [timer.elapsed, timer.state, speakCoach, speakAnnouncement]);

  const navigateToResults = useCallback((sessionId: string) => {
    router.replace({
      pathname: '/train/session-results',
      params: {
        mode: 'tempo',
        duration: config.totalDuration.toString(),
        sessionId,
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
        const sessionId = await createSession('tempo', config.totalDuration, config.level);

        navigateToResults(sessionId || '');

        // Fire-and-forget video upload
        if (sessionId) {
          const uri = await waitForVideo();
          if (uri) {
            const roundId = await uploadFromUri(uri, 'bag', sessionId, 'tempo', {
              phases: pacePhases.map((p, i) => ({
                name: p.name,
                targetPPM: p.targetPPM,
                startTime: i * config.phaseDuration,
                endTime: (i + 1) * config.phaseDuration,
              })),
              coachCues: coachSchedule.map(c => ({ time: c.time, type: c.type, text: c.text })),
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

  // ── Start session ──
  useEffect(() => {
    if (timer.state === 'active') {
      startRecording();
      spokenCuesRef.current = new Set();
      const stanceOpening = getStanceOpeningAnnouncement(stance);
      speakAnnouncement(stanceOpening ? `${stanceOpening} Build up your pace!` : 'Build up your pace!');
    }
  }, [timer.state]);

  useEffect(() => {
    if (!permission?.granted) requestPermission();
  }, []);

  const handleStop = async () => {
    const elapsedSeconds = timer.stop();
    stopRecording();
    if (rhythmTimerRef.current) {
      clearInterval(rhythmTimerRef.current);
      rhythmTimerRef.current = null;
    }

    if (elapsedSeconds < 5 || timer.state === 'countdown' || timer.state === 'idle') {
      router.back();
      return;
    }

    try {
      setUploadPhase('saving');
      const sessionId = await createSession('tempo', elapsedSeconds, config.level);
      router.replace({
        pathname: '/train/session-results',
        params: {
          mode: 'tempo',
          duration: elapsedSeconds.toString(),
          sessionId: sessionId || '',
          level: config.level.toString(),
          numPhases: config.numPhases.toString(),
          earlyStop: 'true',
        },
      });

      if (sessionId) {
        const uri = await waitForVideo();
        if (uri) {
          const roundId = await uploadFromUri(uri, 'bag', sessionId, 'tempo', {
            phases: pacePhases.map((p, i) => ({
              name: p.name,
              targetPPM: p.targetPPM,
              startTime: i * config.phaseDuration,
              endTime: (i + 1) * config.phaseDuration,
            })),
            coachCues: coachSchedule.map(c => ({ time: c.time, type: c.type, text: c.text })),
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

  const phaseIndex = Math.min(Math.floor(timer.elapsed / config.phaseDuration), pacePhases.length - 1);
  const phase = pacePhases[phaseIndex];
  const targetPunchCount = Math.round(
    // Accumulated punches across phases with increasing PPM
    pacePhases.slice(0, phaseIndex).reduce((sum, p) => sum + (p.targetPPM / 60) * config.phaseDuration, 0)
    + (phase.targetPPM / 60) * (timer.elapsed - phaseIndex * config.phaseDuration)
  );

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
          {timer.state === 'countdown' && (
            <Text style={styles.countdown}>{timer.countdownValue}</Text>
          )}

          {timer.state === 'active' && (
            <>
              <View style={styles.topBar}>
                <Text style={[styles.phaseLabel, { color: phase.color }]}>
                  {phase.name}
                </Text>
                <SessionTimer formattedTime={timer.formattedTime} />
              </View>

              <View style={styles.paceGuide}>
                <Text style={styles.paceLabel}>TARGET PACE</Text>
                <Text style={[styles.paceValue, { color: phase.color }]}>
                  {phase.targetPPM}
                </Text>
                <Text style={styles.paceUnit}>punches/min</Text>
                <View style={[styles.targetRow, { backgroundColor: phase.color + '25' }]}>
                  <Text style={styles.targetLabel}>Target count by now:</Text>
                  <Text style={[styles.targetValue, { color: phase.color }]}>{targetPunchCount}</Text>
                </View>

                {/* Phase progress dots */}
                <View style={styles.phaseDots}>
                  {pacePhases.map((p, i) => (
                    <View
                      key={i}
                      style={[
                        styles.phaseDot,
                        i <= phaseIndex
                          ? { backgroundColor: p.color }
                          : { backgroundColor: Colors.surfaceLight },
                      ]}
                    />
                  ))}
                </View>
              </View>
            </>
          )}

          {timer.state === 'cooldown' && (
            <Text style={styles.cooldownText}>TIME!</Text>
          )}

          {timer.state === 'processing' && (
            <Text style={styles.cooldownText}>TIME!</Text>
          )}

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
            <ActivityIndicator size="small" color={Colors.gold} />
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
  phaseLabel: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 2,
  },
  paceGuide: {
    alignItems: 'center',
  },
  paceLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textSecondary,
    letterSpacing: 2,
  },
  paceValue: {
    fontSize: 72,
    fontWeight: '900',
  },
  paceUnit: {
    fontSize: 16,
    color: Colors.textSecondary,
    marginTop: -4,
  },
  targetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.lg,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: 20,
  },
  targetLabel: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  targetValue: {
    fontSize: 20,
    fontWeight: '800',
  },
  phaseDots: {
    flexDirection: 'row',
    gap: 8,
    marginTop: Spacing.lg,
  },
  phaseDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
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
    color: Colors.gold,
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
