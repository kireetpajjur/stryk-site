export const ROUND_DURATION_COMBO = 120;
export const ROUND_DURATION_TEMPO = 120;
export const ROUND_DURATION_DEFENSE = 90;
export const COUNTDOWN_SECONDS = 3;
export const COOLDOWN_SECONDS = 5;

export const COMBO_NUM_ROUNDS = 3;
export const COMBO_REST_DURATION = 5; // seconds between rounds
export const COMBO_ROUND_DIFFICULTIES = [1, 2, 3] as const;

// How long the combo stays on screen (ms) — adaptive based on complexity
// Simple combos (1-2 punches) need less reading time, advanced need more
export const COMBO_DISPLAY_MS = 3000;
export function getComboDisplayMs(difficulty: 1 | 2 | 3): number {
  if (difficulty === 1) return 2000;  // Basic: jab, jab-cross — quick read
  if (difficulty === 2) return 2800;  // Intermediate: 3-punch combos
  return 3200;                         // Advanced: 4-5 punch combos — needs full read
}
// Breathing gap AFTER display clears, BEFORE next combo fires [min, max] ms per round
// Total cycle = display time (adaptive) + gap
// These are legacy defaults — actual gaps are in lib/difficulty.ts per-level configs
export const COMBO_GAP_PER_ROUND = [
  [1800, 3200],  // Round 1: basic combos
  [1200, 2500],  // Round 2: intermediate combos
  [800, 1800],   // Round 3: advanced combos
] as const;

export const COMBO_INTERVAL_MIN = 4000;
export const COMBO_INTERVAL_MAX = 8000;
// Legacy defense intervals (now per-phase intervals are in combos.ts)
export const DEFENSE_INTERVAL_MIN = 3000;
export const DEFENSE_INTERVAL_MAX = 6000;

// Defense drill has 3 phases with rest between them
export const DEFENSE_NUM_PHASES = 3;

export const CAREER_RATING_DECAY = 0.85;
export const CAREER_RATING_ROUNDS = 10;

export const VIDEO_MIN_DURATION_SECONDS = 90;
export const VIDEO_MAX_DURATION_SECONDS = 300;
export const VIDEO_MAX_SIZE_MB = 500;
