import React, { createContext, useContext, useCallback, useState, useRef } from 'react';
import { useRouter } from 'expo-router';
import { detectNewRank, detectTierChange, saveBadge, getLastKnownTierRating, saveLastKnownTierRating } from '@/lib/badges';
import { RankUpModal } from '@/components/rank-up-modal';

interface RankNotificationContextValue {
  checkForRankUp: (previousRating: number, newRating: number) => void;
  checkForTierChange: (currentRating: number) => void;
}

const RankNotificationContext = createContext<RankNotificationContextValue>({
  checkForRankUp: () => {},
  checkForTierChange: () => {},
});

export function useRankNotification() {
  return useContext(RankNotificationContext);
}

interface RankChangeState {
  tierLabel: string;
  tierColor: string;
  rating: number;
  direction: 'up' | 'down';
}

export function RankNotificationProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [rankChange, setRankChange] = useState<RankChangeState | null>(null);
  // Track which tier changes have already been shown this session to prevent repeat popups
  const shownTierChangesRef = useRef<Set<string>>(new Set());

  // Called after training sessions with known before/after ratings
  const checkForRankUp = useCallback((previousRating: number, newRating: number) => {
    const result = detectTierChange(previousRating, newRating);
    if (result) {
      const changeKey = `${result.tier}-${result.direction}`;
      if (shownTierChangesRef.current.has(changeKey)) {
        saveLastKnownTierRating(newRating);
        return;
      }

      // Persist badge on rank-up
      if (result.direction === 'up') {
        saveBadge({
          tier: result.tier,
          unlockedAt: new Date().toISOString(),
          ratingAtUnlock: newRating,
        });
      }

      // Save the new rating as last known
      saveLastKnownTierRating(newRating);
      shownTierChangesRef.current.add(changeKey);

      // Show popup
      setRankChange({
        tierLabel: result.tier,
        tierColor: result.color,
        rating: newRating,
        direction: result.direction,
      });
    } else {
      // No tier change, but update last known rating
      saveLastKnownTierRating(newRating);
    }
  }, []);

  // Called from the home screen on focus — compares against last stored rating
  const checkForTierChange = useCallback(async (currentRating: number) => {
    if (currentRating === 0) return;

    const lastKnown = await getLastKnownTierRating();

    if (lastKnown === null) {
      // First time — just save the current rating, no popup
      await saveLastKnownTierRating(currentRating);
      return;
    }

    const result = detectTierChange(lastKnown, currentRating);
    if (result) {
      const changeKey = `${result.tier}-${result.direction}`;
      if (shownTierChangesRef.current.has(changeKey)) {
        await saveLastKnownTierRating(currentRating);
        return;
      }

      // Persist badge on rank-up
      if (result.direction === 'up') {
        saveBadge({
          tier: result.tier,
          unlockedAt: new Date().toISOString(),
          ratingAtUnlock: currentRating,
        });
      }

      await saveLastKnownTierRating(currentRating);
      shownTierChangesRef.current.add(changeKey);

      setRankChange({
        tierLabel: result.tier,
        tierColor: result.color,
        rating: currentRating,
        direction: result.direction,
      });
    } else {
      // Update stored rating even if tier didn't change
      await saveLastKnownTierRating(currentRating);
    }
  }, []);

  const handleViewProfile = useCallback(() => {
    setRankChange(null);
    router.push('/(tabs)/profile');
  }, [router]);

  const handleDismiss = useCallback(() => {
    setRankChange(null);
  }, []);

  return (
    <RankNotificationContext.Provider value={{ checkForRankUp, checkForTierChange }}>
      {children}
      {rankChange && (
        <RankUpModal
          visible={true}
          tierLabel={rankChange.tierLabel}
          tierColor={rankChange.tierColor}
          rating={rankChange.rating}
          direction={rankChange.direction}
          onViewProfile={handleViewProfile}
          onDismiss={handleDismiss}
        />
      )}
    </RankNotificationContext.Provider>
  );
}
