import { useRef, useState, useCallback, useEffect } from 'react';
import { SessionState } from '@/lib/types';
import { COUNTDOWN_SECONDS, COOLDOWN_SECONDS } from '@/lib/constants';

interface UseTrainingTimerOptions {
  duration: number;
  onComplete: () => void;
}

export function useTrainingTimer({ duration, onComplete }: UseTrainingTimerOptions) {
  const [state, setState] = useState<SessionState>('idle');
  const [timeRemaining, setTimeRemaining] = useState(duration);
  const [countdownValue, setCountdownValue] = useState(COUNTDOWN_SECONDS);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  // Keep onComplete in a ref so the callback chain always calls the latest version
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const clearTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const startCooldown = useCallback(() => {
    setState('cooldown');
    let count = COOLDOWN_SECONDS;

    intervalRef.current = setInterval(() => {
      count -= 1;
      if (count <= 0) {
        clearTimer();
        setState('processing');
        onCompleteRef.current();
      }
    }, 1000);
  }, []);

  const startActive = useCallback(() => {
    setState('active');
    let remaining = duration;

    intervalRef.current = setInterval(() => {
      remaining -= 1;
      setTimeRemaining(remaining);

      if (remaining <= 0) {
        clearTimer();
        startCooldown();
      }
    }, 1000);
  }, [duration, startCooldown]);

  const startCountdown = useCallback(() => {
    setState('countdown');
    setCountdownValue(COUNTDOWN_SECONDS);
    setTimeRemaining(duration);

    let count = COUNTDOWN_SECONDS;
    intervalRef.current = setInterval(() => {
      count -= 1;
      setCountdownValue(count);

      if (count <= 0) {
        clearTimer();
        startActive();
      }
    }, 1000);
  }, [duration, startActive]);

  const start = useCallback(() => {
    startCountdown();
  }, [startCountdown]);

  const stop = useCallback(() => {
    const elapsedOnStop = duration - timeRemaining;
    clearTimer();
    setState('idle');
    setTimeRemaining(duration);
    return elapsedOnStop;
  }, [duration, timeRemaining]);

  useEffect(() => {
    return clearTimer;
  }, []);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return {
    state,
    setState,
    timeRemaining,
    countdownValue,
    formattedTime: formatTime(timeRemaining),
    start,
    stop,
    elapsed: duration - timeRemaining,
  };
}
