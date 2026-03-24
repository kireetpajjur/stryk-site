import AsyncStorage from '@react-native-async-storage/async-storage';
import { RatingTiers } from '@/constants/theme';

// =============================================================================
// RANK BADGES — unlock when career rating crosses tier thresholds
// =============================================================================

const STORAGE_KEY = 'stryk_rank_badges';

export interface RankBadge {
  tier: string;       // e.g. 'Amateur', 'Contender'
  unlockedAt: string; // ISO date
  ratingAtUnlock: number;
}

export async function getUnlockedBadges(): Promise<RankBadge[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function saveBadge(badge: RankBadge): Promise<void> {
  const existing = await getUnlockedBadges();
  // Prevent duplicates
  if (existing.some((b) => b.tier === badge.tier)) return;
  existing.push(badge);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(existing));
}

/**
 * Detect if a new rank tier was crossed.
 * Returns the new tier label if a threshold was crossed, null otherwise.
 * Skips 'Novice' since everyone starts there.
 */
export function detectNewRank(
  previousRating: number,
  newRating: number,
): { tier: string; color: string; min: number } | null {
  if (newRating <= previousRating) return null;

  for (const t of RatingTiers) {
    // Skip Novice — everyone starts there
    if (t.label === 'Novice') continue;
    // Crossed into this tier: was below min, now at or above
    if (previousRating < t.min && newRating >= t.min) {
      return { tier: t.label, color: t.color, min: t.min };
    }
  }

  return null;
}

/**
 * Detect any tier change (up or down).
 * Returns the new tier info and direction, or null if no change.
 */
export function detectTierChange(
  previousRating: number,
  newRating: number,
): { tier: string; color: string; min: number; direction: 'up' | 'down' } | null {
  if (previousRating === newRating) return null;

  const prevTier = RatingTiers.find((t) => previousRating >= t.min && previousRating <= t.max) || RatingTiers[0];
  const newTier = RatingTiers.find((t) => newRating >= t.min && newRating <= t.max) || RatingTiers[0];

  if (prevTier.label === newTier.label) return null;

  return {
    tier: newTier.label,
    color: newTier.color,
    min: newTier.min,
    direction: newRating > previousRating ? 'up' : 'down',
  };
}

const LAST_KNOWN_TIER_KEY = 'stryk_last_known_tier_rating';

export async function getLastKnownTierRating(): Promise<number | null> {
  try {
    const raw = await AsyncStorage.getItem(LAST_KNOWN_TIER_KEY);
    return raw ? parseInt(raw, 10) : null;
  } catch {
    return null;
  }
}

export async function saveLastKnownTierRating(rating: number): Promise<void> {
  await AsyncStorage.setItem(LAST_KNOWN_TIER_KEY, String(rating));
}
