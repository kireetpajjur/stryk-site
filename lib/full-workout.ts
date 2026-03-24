import { TrainingMode, GroupBreakdown } from './types';
import { getComboConfig, getTempoConfig, getDefenseConfig, getDifficultyLevel } from './difficulty';

// =============================================================================
// FULL WORKOUT — Chains multiple training blocks into a 10-20 min workout
// =============================================================================

export interface WorkoutBlock {
  mode: TrainingMode;
  duration: number;      // seconds
  difficulty: number;    // 1-5
  label: string;
}

export type WorkoutPhase =
  | 'idle'
  | 'warmup'
  | 'block_countdown'
  | 'block_active'
  | 'block_cooldown'
  | 'rest'
  | 'cooldown'
  | 'complete';

export interface WorkoutConfig {
  warmupDuration: number;
  blocks: WorkoutBlock[];
  restDuration: number;        // between blocks
  cooldownDuration: number;
  totalDuration: number;       // estimated total
  estimatedCal: number;
}

// =============================================================================
// BLOCK SELECTION — uses existing difficulty configs
// =============================================================================

const WORKOUT_MODES: TrainingMode[] = ['combo', 'defense', 'tempo'];

function getBlockForMode(
  mode: TrainingMode,
  rating: number,
  careerRating: number,
): WorkoutBlock {
  switch (mode) {
    case 'combo': {
      const config = getComboConfig(rating, careerRating);
      return {
        mode: 'combo',
        duration: config.totalDuration,
        difficulty: config.level,
        label: `Combos Lvl ${config.level}`,
      };
    }
    case 'defense': {
      const config = getDefenseConfig(rating, careerRating);
      return {
        mode: 'defense',
        duration: config.totalDuration,
        difficulty: config.level,
        label: `Defense Lvl ${config.level}`,
      };
    }
    case 'tempo': {
      const config = getTempoConfig(rating, careerRating);
      return {
        mode: 'tempo',
        duration: config.totalDuration,
        difficulty: config.level,
        label: `Tempo Lvl ${config.level}`,
      };
    }
    default: {
      return {
        mode,
        duration: 120,
        difficulty: 3,
        label: `${mode} Block`,
      };
    }
  }
}

/**
 * Build a full workout configuration.
 * Selects 3 blocks from available modes using the user's current ratings.
 */
export function buildWorkoutConfig(
  ratings: {
    comboOffenseRating: number;
    tempoEnduranceRating: number;
    defenseDrillRating: number;
  },
  careerRating: number,
): WorkoutConfig {
  const warmupDuration = 60;
  const restDuration = 30;
  const cooldownDuration = 60;

  // Select 3 blocks: combo, defense, tempo (varied order)
  const modeOrder: TrainingMode[] = [...WORKOUT_MODES];
  // Shuffle for variety
  for (let i = modeOrder.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [modeOrder[i], modeOrder[j]] = [modeOrder[j], modeOrder[i]];
  }

  const ratingForMode = (mode: TrainingMode): number => {
    switch (mode) {
      case 'combo': return ratings.comboOffenseRating;
      case 'tempo': return ratings.tempoEnduranceRating;
      case 'defense': return ratings.defenseDrillRating;
      default: return 66;
    }
  };

  const blocks = modeOrder.map(mode =>
    getBlockForMode(mode, ratingForMode(mode), careerRating)
  );

  const blockTime = blocks.reduce((sum, b) => sum + b.duration, 0);
  const restTime = restDuration * (blocks.length - 1);
  const totalDuration = warmupDuration + blockTime + restTime + cooldownDuration;

  // ~11 cal/min for boxing training (consistent with individual sessions)
  const estimatedCal = Math.round((totalDuration / 60) * 11);

  return {
    warmupDuration,
    blocks,
    restDuration,
    cooldownDuration,
    totalDuration,
    estimatedCal,
  };
}

/**
 * Format seconds to "Xm Ys" or "X:YY"
 */
export function formatWorkoutTime(seconds: number): string {
  const min = Math.floor(seconds / 60);
  const sec = seconds % 60;
  if (min === 0) return `${sec}s`;
  return sec > 0 ? `${min}m ${sec}s` : `${min}m`;
}
