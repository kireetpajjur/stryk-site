import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'stryk_career_rating_history';
const MAX_ENTRIES = 50;

export interface RatingSnapshot {
  rating: number;
  timestamp: string; // ISO date
  source: 'round' | 'training' | 'sync'; // what triggered the change
}

export async function getRatingHistory(): Promise<RatingSnapshot[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/**
 * Seed the history from existing round ratings if empty.
 * Called once on first load so existing users get initial chart data.
 * Each round's per-round rating is used as an approximate career snapshot.
 */
export async function seedHistoryFromRounds(
  rounds: { rating: number; created_at: string }[],
): Promise<boolean> {
  const existing = await getRatingHistory();

  // Detect corrupted history: if any "round" source entries have values <= 100,
  // they were seeded with per-round ratings (0-100) instead of career ratings (0-1000).
  // Clear those and re-seed with correct career rating data.
  const hasCorruptedSeed = existing.some(
    (s) => s.source === 'round' && s.rating <= 100,
  );

  if (existing.length > 1 && !hasCorruptedSeed) return false; // already has good data

  const snapshots: RatingSnapshot[] = rounds
    .filter((r) => r.rating > 0)
    .map((r) => ({
      rating: r.rating,
      timestamp: r.created_at,
      source: 'round' as const,
    }));

  if (snapshots.length === 0) return false;

  // Keep only non-corrupted sync entries, merge with new seed data
  const cleanExisting = hasCorruptedSeed
    ? existing.filter((s) => s.source === 'sync')
    : existing;

  const merged = [...snapshots, ...cleanExisting].sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
  );

  const trimmed = merged.slice(-MAX_ENTRIES);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
  return true;
}

/**
 * Save a career rating snapshot. Deduplicates — only saves if the rating
 * actually changed from the last entry.
 */
export async function saveRatingSnapshot(
  rating: number,
  source: RatingSnapshot['source'] = 'sync',
): Promise<void> {
  if (rating <= 0) return;

  const history = await getRatingHistory();
  const last = history.length > 0 ? history[history.length - 1] : null;

  // Skip if rating hasn't changed
  if (last && last.rating === rating) return;

  history.push({
    rating,
    timestamp: new Date().toISOString(),
    source,
  });

  // Keep only the most recent entries
  const trimmed = history.slice(-MAX_ENTRIES);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
}
