import AsyncStorage from '@react-native-async-storage/async-storage';
import { COMBOS, getCombosForDifficulty } from '@/constants/combos';
import { ComboSequence } from '@/lib/types';

// =============================================================================
// COMBO MASTERY — Tracks progression through all 46 combos
// Persists in AsyncStorage for offline-first access
// =============================================================================

const STORAGE_KEY = '@stryk/combo_mastery';

export type MasteryLevel = 'locked' | 'attempted' | 'practiced' | 'mastered';

export interface ComboMastery {
  comboId: string;
  attempts: number;
  lastAttempted: string | null;   // ISO date string
  maxDifficultyAttempted: number; // highest difficulty level this was done at
}

export interface ComboMasteryStore {
  combos: Record<string, ComboMastery>;
  lastUpdated: string;
}

export interface MasteryStats {
  total: number;
  attempted: number;   // 1+ attempts
  practiced: number;   // 5+ attempts
  mastered: number;    // 10+ attempts at difficulty 3
}

// =============================================================================
// MASTERY LEVEL
// =============================================================================

export function getMasteryLevel(mastery: ComboMastery): MasteryLevel {
  if (mastery.attempts === 0) return 'locked';
  if (mastery.attempts >= 10 && mastery.maxDifficultyAttempted >= 3) return 'mastered';
  if (mastery.attempts >= 5) return 'practiced';
  return 'attempted';
}

export function getMasteryColor(level: MasteryLevel): string {
  switch (level) {
    case 'locked': return '#5A5A6E';
    case 'attempted': return '#007AFF';
    case 'practiced': return '#FFD700';
    case 'mastered': return '#34C759';
  }
}

// =============================================================================
// STORAGE
// =============================================================================

function createEmptyStore(): ComboMasteryStore {
  const combos: Record<string, ComboMastery> = {};
  for (const combo of COMBOS) {
    combos[combo.id] = {
      comboId: combo.id,
      attempts: 0,
      lastAttempted: null,
      maxDifficultyAttempted: 0,
    };
  }
  return { combos, lastUpdated: new Date().toISOString() };
}

export async function loadComboMastery(): Promise<ComboMasteryStore> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyStore();
    const store: ComboMasteryStore = JSON.parse(raw);

    // Ensure all combos exist (handles new combos added later)
    for (const combo of COMBOS) {
      if (!store.combos[combo.id]) {
        store.combos[combo.id] = {
          comboId: combo.id,
          attempts: 0,
          lastAttempted: null,
          maxDifficultyAttempted: 0,
        };
      }
    }
    return store;
  } catch {
    return createEmptyStore();
  }
}

export async function saveComboMastery(store: ComboMasteryStore): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch (error) {
    console.error('Failed to save combo mastery:', error);
  }
}

// =============================================================================
// UPDATE
// =============================================================================

/**
 * Record attempts for a batch of combos after a session completes.
 * Each combo ID in the array gets +1 attempt.
 */
export async function recordComboAttempts(
  comboIds: string[],
  difficulty: number,
): Promise<ComboMasteryStore> {
  const store = await loadComboMastery();
  const now = new Date().toISOString();

  // Count occurrences of each combo
  const counts: Record<string, number> = {};
  for (const id of comboIds) {
    counts[id] = (counts[id] || 0) + 1;
  }

  for (const [id, count] of Object.entries(counts)) {
    if (store.combos[id]) {
      store.combos[id].attempts += count;
      store.combos[id].lastAttempted = now;
      store.combos[id].maxDifficultyAttempted = Math.max(
        store.combos[id].maxDifficultyAttempted,
        difficulty,
      );
    }
  }

  store.lastUpdated = now;
  await saveComboMastery(store);
  return store;
}

// =============================================================================
// STATS
// =============================================================================

export function getMasteryStats(store: ComboMasteryStore): MasteryStats {
  const values = Object.values(store.combos);
  return {
    total: COMBOS.length,
    attempted: values.filter(m => m.attempts >= 1).length,
    practiced: values.filter(m => m.attempts >= 5).length,
    mastered: values.filter(m => m.attempts >= 10 && m.maxDifficultyAttempted >= 3).length,
  };
}

// =============================================================================
// SMART COMBO SELECTION — prefers combos near mastery thresholds
// =============================================================================

/**
 * Select a combo with weighted random favoring combos close to mastery thresholds.
 * - Combos with 3-4 attempts (near "practiced" at 5): 3x weight
 * - Combos with 7-9 attempts (near "mastered" at 10): 3x weight
 * - Combos with 0 attempts (locked): 2x weight (introduce new combos)
 * - All others: 1x weight (base)
 */
export function getSmartCombo(
  difficulty: 1 | 2 | 3,
  store: ComboMasteryStore,
): ComboSequence {
  const available = getCombosForDifficulty(difficulty);

  const weighted: { combo: ComboSequence; weight: number }[] = available.map(combo => {
    const mastery = store.combos[combo.id];
    if (!mastery) return { combo, weight: 1 };

    const attempts = mastery.attempts;

    // Near "practiced" threshold (5)
    if (attempts >= 3 && attempts < 5) return { combo, weight: 3 };

    // Near "mastered" threshold (10) and at high enough difficulty
    if (attempts >= 7 && attempts < 10 && difficulty >= 3) return { combo, weight: 3 };

    // Unplayed combos — introduce variety
    if (attempts === 0) return { combo, weight: 2 };

    return { combo, weight: 1 };
  });

  // Weighted random selection
  const totalWeight = weighted.reduce((sum, w) => sum + w.weight, 0);
  let roll = Math.random() * totalWeight;
  for (const { combo, weight } of weighted) {
    roll -= weight;
    if (roll <= 0) return combo;
  }

  // Fallback
  return available[Math.floor(Math.random() * available.length)];
}
