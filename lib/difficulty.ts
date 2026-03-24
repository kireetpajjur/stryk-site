// =============================================================================
// DIFFICULTY ENGINE
// Maps progressive rating (50-100) to difficulty levels (1-5) and session configs
// Level 3 = current hardcoded defaults for seamless transition
// =============================================================================

// ── Types ──

export interface ComboSessionConfig {
  level: number;
  label: string;
  numRounds: number;
  roundDurations: number[];
  roundDifficulties: (1 | 2 | 3)[];
  gapPerRound: [number, number][];
  restDuration: number;
  totalDuration: number;
}

export interface TempoSessionConfig {
  level: number;
  label: string;
  numPhases: number;
  phaseDuration: number;
  ppmTargets: number[];
  totalDuration: number;
}

export interface DefenseSessionConfig {
  level: number;
  label: string;
  numPhases: number;
  phaseDurations: number[];
  phaseIntervals: [number, number][];
  restDuration: number;
  totalDuration: number;
}

// ── Level thresholds ──

const LEVEL_THRESHOLDS: { min: number; max: number; level: number; label: string }[] = [
  { min: 50, max: 57, level: 1, label: 'Beginner' },
  { min: 58, max: 65, level: 2, label: 'Developing' },
  { min: 66, max: 75, level: 3, label: 'Intermediate' },
  { min: 76, max: 87, level: 4, label: 'Advanced' },
  { min: 88, max: 100, level: 5, label: 'Elite' },
];

// Training score consistency floors: consistent high performance earns a minimum level
// even without high progressive ratings. No consistency floor for Level 5 — must be
// earned through progressive rating growth.
const SCORE_CONSISTENCY_FLOORS: { minAvg: number; level: number }[] = [
  { minAvg: 85, level: 4 },  // Advanced
  { minAvg: 70, level: 3 },  // Intermediate
  { minAvg: 55, level: 2 },  // Developing
];

function getMinLevelFromScoreConsistency(recentScoreAverage: number): number {
  for (const floor of SCORE_CONSISTENCY_FLOORS) {
    if (recentScoreAverage >= floor.minAvg) return floor.level;
  }
  return 1;
}

export function getDifficultyLevel(
  rating: number,
  careerRating?: number,
  recentScoreAverage?: number | null,
): { level: number; label: string } {
  const clamped = Math.max(50, Math.min(100, rating));
  const tier = LEVEL_THRESHOLDS.find((t) => clamped >= t.min && clamped <= t.max);
  const base = tier ? { level: tier.level, label: tier.label } : { level: 1, label: 'Beginner' };

  // Determine the highest floor from all sources
  let minLevel = base.level;

  // Floor from career rating — experienced fighters never get stuck in beginner training
  if (careerRating != null) {
    minLevel = Math.max(minLevel, getMinLevelFromCareerRating(careerRating));
  }

  // Floor from training score consistency — consistent high performers earn minimum levels
  if (recentScoreAverage != null) {
    minLevel = Math.max(minLevel, getMinLevelFromScoreConsistency(recentScoreAverage));
  }

  if (minLevel > base.level) {
    const minTier = LEVEL_THRESHOLDS.find((t) => t.level === minLevel);
    return minTier ? { level: minTier.level, label: minTier.label } : base;
  }

  return base;
}

/**
 * Maps overall career rating (0-1000) to a minimum training difficulty level.
 * Ensures experienced fighters aren't forced into beginner drills.
 */
export function getMinLevelFromCareerRating(careerRating: number): number {
  if (careerRating >= 800) return 5; // Elite / Champion
  if (careerRating >= 600) return 4; // Fighter
  if (careerRating >= 400) return 3; // Contender
  if (careerRating >= 200) return 2; // Amateur
  return 1; // Novice
}

// ── Combo configs ──

const COMBO_CONFIGS: Record<number, Omit<ComboSessionConfig, 'level' | 'label'>> = {
  1: {
    numRounds: 2,
    roundDurations: [50, 50],
    roundDifficulties: [1, 1],
    gapPerRound: [[2200, 3800], [1800, 3200]],
    restDuration: 8,
    totalDuration: 108,
  },
  2: {
    numRounds: 3,
    roundDurations: [50, 50, 55],
    roundDifficulties: [1, 2, 2],
    gapPerRound: [[2000, 3500], [1500, 2800], [1200, 2400]],
    restDuration: 7,
    totalDuration: 169,
  },
  3: {
    numRounds: 3,
    roundDurations: [55, 60, 65],
    roundDifficulties: [1, 2, 3],
    gapPerRound: [[1800, 3200], [1200, 2500], [800, 1800]],
    restDuration: 5,
    totalDuration: 195,
  },
  4: {
    numRounds: 4,
    roundDurations: [55, 55, 60, 65],
    roundDifficulties: [2, 2, 3, 3],
    gapPerRound: [[1500, 2800], [1200, 2200], [800, 1800], [600, 1400]],
    restDuration: 5,
    totalDuration: 250,
  },
  5: {
    numRounds: 4,
    roundDurations: [60, 65, 65, 70],
    roundDifficulties: [2, 3, 3, 3],
    gapPerRound: [[1400, 2500], [1000, 2000], [700, 1500], [500, 1200]],
    restDuration: 4,
    totalDuration: 275,
  },
};

export function getComboConfig(rating: number, careerRating?: number): ComboSessionConfig {
  const { level, label } = getDifficultyLevel(rating, careerRating);
  const config = COMBO_CONFIGS[level];
  return { level, label, ...config };
}

// ── Tempo configs ──

const TEMPO_CONFIGS: Record<number, Omit<TempoSessionConfig, 'level' | 'label'>> = {
  1: {
    numPhases: 3,
    phaseDuration: 40,
    ppmTargets: [35, 45, 55],
    totalDuration: 120,
  },
  2: {
    numPhases: 4,
    phaseDuration: 40,
    ppmTargets: [40, 50, 60, 70],
    totalDuration: 160,
  },
  3: {
    numPhases: 4,
    phaseDuration: 50,
    ppmTargets: [50, 60, 70, 80],
    totalDuration: 200,
  },
  4: {
    numPhases: 4,
    phaseDuration: 55,
    ppmTargets: [55, 65, 80, 90],
    totalDuration: 220,
  },
  5: {
    numPhases: 5,
    phaseDuration: 50,
    ppmTargets: [60, 70, 80, 90, 100],
    totalDuration: 250,
  },
};

export function getTempoConfig(rating: number, careerRating?: number): TempoSessionConfig {
  const { level, label } = getDifficultyLevel(rating, careerRating);
  const config = TEMPO_CONFIGS[level];
  return { level, label, ...config };
}

// ── Defense configs ──

const DEFENSE_CONFIGS: Record<number, Omit<DefenseSessionConfig, 'level' | 'label'>> = {
  1: {
    numPhases: 2,
    phaseDurations: [50, 50],
    phaseIntervals: [[2800, 4200], [2400, 3800]],
    restDuration: 8,
    totalDuration: 108,
  },
  2: {
    numPhases: 3,
    phaseDurations: [50, 55, 55],
    phaseIntervals: [[2600, 4000], [2200, 3400], [1800, 2800]],
    restDuration: 6,
    totalDuration: 172,
  },
  3: {
    numPhases: 3,
    phaseDurations: [55, 65, 70],
    phaseIntervals: [[2400, 3800], [1800, 3000], [1400, 2400]],
    restDuration: 5,
    totalDuration: 200,
  },
  4: {
    numPhases: 3,
    phaseDurations: [60, 68, 72],
    phaseIntervals: [[2000, 3200], [1500, 2600], [1000, 2000]],
    restDuration: 4,
    totalDuration: 208,
  },
  5: {
    numPhases: 3,
    phaseDurations: [65, 72, 78],
    phaseIntervals: [[1800, 2800], [1200, 2200], [800, 1600]],
    restDuration: 3,
    totalDuration: 221,
  },
};

export function getDefenseConfig(rating: number, careerRating?: number): DefenseSessionConfig {
  const { level, label } = getDifficultyLevel(rating, careerRating);
  const config = DEFENSE_CONFIGS[level];
  return { level, label, ...config };
}

// ── Sparring configs (max ~4 minutes per session) ──

export interface SparringSessionConfig {
  level: number;
  label: string;
  numRounds: number;
  roundDurations: number[];
  restDuration: number;
  attackDifficultyPerRound: (1 | 2 | 3)[];
  defenseWindowMs: number;
  counterWindowMs: number;
  gapBetweenCycles: [number, number];
  totalDuration: number;
}

const SPARRING_CONFIGS: Record<number, Omit<SparringSessionConfig, 'level' | 'label'>> = {
  1: {
    numRounds: 2,
    roundDurations: [100, 100],
    restDuration: 30,
    attackDifficultyPerRound: [1, 1],
    defenseWindowMs: 3000,
    counterWindowMs: 3000,
    gapBetweenCycles: [3000, 4000],
    totalDuration: 230,
  },
  2: {
    numRounds: 2,
    roundDurations: [105, 105],
    restDuration: 30,
    attackDifficultyPerRound: [1, 2],
    defenseWindowMs: 2500,
    counterWindowMs: 2800,
    gapBetweenCycles: [2500, 3500],
    totalDuration: 240,
  },
  3: {
    numRounds: 2,
    roundDurations: [120, 120],
    restDuration: 30,
    attackDifficultyPerRound: [2, 2],
    defenseWindowMs: 2000,
    counterWindowMs: 2500,
    gapBetweenCycles: [2000, 3000],
    totalDuration: 270,
  },
  4: {
    numRounds: 2,
    roundDurations: [125, 125],
    restDuration: 25,
    attackDifficultyPerRound: [2, 3],
    defenseWindowMs: 1600,
    counterWindowMs: 2200,
    gapBetweenCycles: [1500, 2500],
    totalDuration: 275,
  },
  5: {
    numRounds: 2,
    roundDurations: [130, 130],
    restDuration: 20,
    attackDifficultyPerRound: [2, 3],
    defenseWindowMs: 1200,
    counterWindowMs: 2000,
    gapBetweenCycles: [1200, 2000],
    totalDuration: 280,
  },
};

export function getSparringConfig(rating: number, careerRating?: number): SparringSessionConfig {
  const { level, label } = getDifficultyLevel(rating, careerRating);
  const config = SPARRING_CONFIGS[level];
  return { level, label, ...config };
}
