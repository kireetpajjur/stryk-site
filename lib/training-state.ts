import { SessionState, TrainingMode } from './types';

export interface TrainingConfig {
  mode: TrainingMode;
  duration: number;
  difficulty: 1 | 2 | 3;
  targetPPM?: number;
}

export const DEFAULT_CONFIGS: Record<TrainingMode, TrainingConfig> = {
  combo: { mode: 'combo', duration: 120, difficulty: 2 },
  tempo: { mode: 'tempo', duration: 120, difficulty: 1, targetPPM: 60 },
  defense: { mode: 'defense', duration: 90, difficulty: 1 },
  cardio: { mode: 'cardio', duration: 0, difficulty: 1 },
  sparring: { mode: 'sparring', duration: 210, difficulty: 1 },
};

export function getNextState(current: SessionState, event: 'start' | 'countdownDone' | 'timerDone' | 'cooldownDone' | 'processingDone' | 'stop'): SessionState {
  const transitions: Record<string, Partial<Record<string, SessionState>>> = {
    idle: { start: 'countdown' },
    countdown: { countdownDone: 'active', stop: 'idle' },
    active: { timerDone: 'cooldown', stop: 'cooldown' },
    cooldown: { cooldownDone: 'processing' },
    processing: { processingDone: 'results' },
    results: { start: 'countdown' },
  };

  return transitions[current]?.[event] || current;
}
