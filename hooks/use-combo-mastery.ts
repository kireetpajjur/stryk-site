import { useState, useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import {
  ComboMasteryStore,
  MasteryStats,
  loadComboMastery,
  recordComboAttempts,
  getMasteryStats,
  getSmartCombo,
} from '@/lib/combo-mastery';
import { ComboSequence } from '@/lib/types';

export function useComboMastery() {
  const [store, setStore] = useState<ComboMasteryStore | null>(null);
  const [stats, setStats] = useState<MasteryStats>({ total: 0, attempted: 0, practiced: 0, mastered: 0 });

  const load = useCallback(async () => {
    const loaded = await loadComboMastery();
    setStore(loaded);
    setStats(getMasteryStats(loaded));
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const recordAttempts = useCallback(async (comboIds: string[], difficulty: number) => {
    const updated = await recordComboAttempts(comboIds, difficulty);
    setStore(updated);
    setStats(getMasteryStats(updated));
  }, []);

  const selectSmartCombo = useCallback((difficulty: 1 | 2 | 3): ComboSequence => {
    if (!store) {
      // Fallback to random if store not loaded yet
      const { getRandomCombo } = require('@/constants/combos');
      return getRandomCombo(difficulty);
    }
    return getSmartCombo(difficulty, store);
  }, [store]);

  return {
    store,
    stats,
    recordAttempts,
    selectSmartCombo,
    isLoaded: store !== null,
  };
}
