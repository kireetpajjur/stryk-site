import { useMemo, useEffect, useState, useCallback, useRef } from 'react';
import { useRounds } from './use-rounds';
import { useAuth } from './use-auth';
import { useAnalysisNotification } from '@/contexts/analysis-notification-context';
import { calculateCareerRating } from '@/lib/rating';
import { CareerBreakdown } from '@/lib/types';
import { supabase } from '@/lib/supabase';
import { getRatingHistory, saveRatingSnapshot, seedHistoryFromRounds, RatingSnapshot } from '@/lib/rating-history';

export function useFighterRating() {
  const { rounds, refresh: refreshRounds } = useRounds();
  const { session } = useAuth();
  const { analysisCompletedKey } = useAnalysisNotification();
  const [defenseDrillRating, setDefenseDrillRating] = useState<number>(50);
  const [cardioConditioningRating, setCardioConditioningRating] = useState<number>(50);
  const [comboOffenseRating, setComboOffenseRating] = useState<number>(50);
  const [tempoEnduranceRating, setTempoEnduranceRating] = useState<number>(50);
  const [recentSessionCount, setRecentSessionCount] = useState<number>(0);
  const [isLoaded, setIsLoaded] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [fullRatingHistory, setFullRatingHistory] = useState<RatingSnapshot[]>([]);

  // Track completed round count so we re-fetch when a round goes processing → completed
  const completedCount = rounds.filter(r => r.status === 'completed').length;

  // When analysis completes, explicitly re-fetch rounds after a short delay
  // (belt-and-suspenders: don't rely solely on useRounds' realtime subscription)
  const prevCompletedKeyRef = useRef(analysisCompletedKey);
  useEffect(() => {
    if (analysisCompletedKey === prevCompletedKeyRef.current) return;
    prevCompletedKeyRef.current = analysisCompletedKey;
    // Small delay to ensure the DB write has fully propagated
    const timer = setTimeout(() => {
      refreshRounds();
    }, 500);
    return () => clearTimeout(timer);
  }, [analysisCompletedKey, refreshRounds]);

  // Re-fetch progressive ratings + recent session count from profile/training_sessions
  useEffect(() => {
    if (!session?.user.id) return;

    const fetchData = async () => {
      // Fetch progressive ratings from profile
      const { data } = await supabase
        .from('profiles')
        .select('defense_drill_rating, cardio_conditioning_rating, combo_offense_rating, tempo_endurance_rating')
        .eq('user_id', session.user.id)
        .single();

      if (data?.defense_drill_rating != null) {
        setDefenseDrillRating(data.defense_drill_rating);
      }
      if (data?.cardio_conditioning_rating != null) {
        setCardioConditioningRating(data.cardio_conditioning_rating);
      }
      if (data?.combo_offense_rating != null) {
        setComboOffenseRating(data.combo_offense_rating);
      }
      if (data?.tempo_endurance_rating != null) {
        setTempoEnduranceRating(data.tempo_endurance_rating);
      }

      // Count training sessions in last 30 days for consistency calculation
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
      const { count } = await supabase
        .from('training_sessions')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', session.user.id)
        .gte('created_at', thirtyDaysAgo);

      setRecentSessionCount(count ?? 0);

      // Seed history from existing rounds if empty (one-time for existing users)
      // Compute progressive career ratings so the chart is on the correct 0-1000 scale
      const completedChronological = rounds
        .filter((r) => r.status === 'completed' && r.rating != null)
        .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
        .slice(0, 30);
      const careerSnapshots = completedChronological.map((_, i) => {
        const roundsUpToThis = completedChronological.slice(0, i + 1);
        const { rating } = calculateCareerRating(
          roundsUpToThis, defenseDrillRating, cardioConditioningRating,
          comboOffenseRating, tempoEnduranceRating, recentSessionCount,
        );
        return { rating, created_at: completedChronological[i].created_at };
      });
      await seedHistoryFromRounds(careerSnapshots);

      // Load persisted career rating history
      const history = await getRatingHistory();
      setFullRatingHistory(history);

      setIsLoaded(true);
    };

    fetchData();
  }, [session?.user.id, completedCount, refreshKey, analysisCompletedKey]);

  // Subscribe to realtime profile changes (progressive ratings from training sessions)
  useEffect(() => {
    if (!session?.user.id) return;

    const channel = supabase
      .channel('profile-rating-updates')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'profiles',
          filter: `user_id=eq.${session.user.id}`,
        },
        (payload) => {
          const row = payload.new as any;
          if (row.defense_drill_rating != null) setDefenseDrillRating(row.defense_drill_rating);
          if (row.cardio_conditioning_rating != null) setCardioConditioningRating(row.cardio_conditioning_rating);
          if (row.combo_offense_rating != null) setComboOffenseRating(row.combo_offense_rating);
          if (row.tempo_endurance_rating != null) setTempoEnduranceRating(row.tempo_endurance_rating);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [session?.user.id]);

  // Subscribe to training_sessions INSERT to keep recentSessionCount up to date
  useEffect(() => {
    if (!session?.user.id) return;

    const channel = supabase
      .channel('fighter-rating-session-count')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'training_sessions',
          filter: `user_id=eq.${session.user.id}`,
        },
        () => {
          // Re-fetch everything when a new training session is created
          setRefreshKey((k) => k + 1);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [session?.user.id]);

  const refresh = useCallback(() => {
    refreshRounds();
    setRefreshKey((k) => k + 1);
  }, [refreshRounds]);

  const { careerRating, breakdown, previousCareerRating } = useMemo(() => {
    const { rating, breakdown } = calculateCareerRating(
      rounds, defenseDrillRating, cardioConditioningRating,
      comboOffenseRating, tempoEnduranceRating, recentSessionCount,
    );

    // Calculate previous career rating (career rating without the most recent completed round)
    const mostRecentCompleted = rounds.find(r => r.status === 'completed' && r.rating !== null);
    let prevRating = 0;
    if (mostRecentCompleted) {
      const roundsWithoutMostRecent = rounds.filter(r => r.id !== mostRecentCompleted.id);
      prevRating = calculateCareerRating(
        roundsWithoutMostRecent, defenseDrillRating, cardioConditioningRating,
        comboOffenseRating, tempoEnduranceRating, recentSessionCount,
      ).rating;
    }

    return { careerRating: rating, breakdown, previousCareerRating: prevRating };
  }, [rounds, defenseDrillRating, cardioConditioningRating, comboOffenseRating, tempoEnduranceRating, recentSessionCount]);

  // Save a rating snapshot whenever the career rating changes (only after real data loaded)
  useEffect(() => {
    if (!isLoaded || careerRating <= 0) return;
    saveRatingSnapshot(careerRating, 'sync').then(() => {
      // Reload history so the UI reflects the new snapshot
      getRatingHistory().then(setFullRatingHistory);
    });
  }, [isLoaded, careerRating]);

  // Derive the numeric array for charts — use persisted history if available,
  // otherwise compute progressive career ratings so the chart is always on 0-1000 scale
  const roundBasedHistory = useMemo(
    () => {
      const completed = rounds
        .filter((r) => r.status === 'completed' && r.rating !== null)
        .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
        .slice(0, 30);
      return completed.map((_, i) => {
        const roundsUpToThis = completed.slice(0, i + 1);
        return calculateCareerRating(
          roundsUpToThis, defenseDrillRating, cardioConditioningRating,
          comboOffenseRating, tempoEnduranceRating, recentSessionCount,
        ).rating;
      });
    },
    [rounds, defenseDrillRating, cardioConditioningRating, comboOffenseRating, tempoEnduranceRating, recentSessionCount],
  );

  const ratingHistory = useMemo(
    () => {
      // Sort by timestamp ascending so chart always plots oldest→newest (left→right)
      const sorted = [...fullRatingHistory].sort(
        (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
      );
      const persisted = sorted.map((s) => s.rating);
      // Use persisted history only if it has enough points for a chart,
      // otherwise fall back to round-based history for existing users
      return persisted.length > 1 ? persisted : roundBasedHistory;
    },
    [fullRatingHistory, roundBasedHistory],
  );

  return {
    careerRating, breakdown, ratingHistory, previousCareerRating, refresh, isLoaded,
    fullRatingHistory,
    rounds, defenseDrillRating, cardioConditioningRating,
    comboOffenseRating, tempoEnduranceRating, recentSessionCount,
  };
}
