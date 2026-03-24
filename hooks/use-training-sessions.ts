import { useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { TrainingMode, CardioActivityType } from '@/lib/types';
import { useAuth } from './use-auth';
import { applyDrillRatingUpdate, applyCardioRatingUpdate, applyComboOffenseUpdate, applyTempoEnduranceUpdate, applySparringRatingUpdate, getPerformanceMultiplier } from '@/lib/rating';
import { saveRatingSnapshot } from '@/lib/rating-history';
import { fetchRecentModeAverage } from '@/lib/training-score-history';

interface CardioOptions {
  activityType: CardioActivityType;
  manualEntry: boolean;
}

// Pre-session snapshot so session-results can show before/after deltas
export interface PreSessionSnapshot {
  comboOffenseRating: number;
  tempoEnduranceRating: number;
  defenseDrillRating: number;
  cardioConditioningRating: number;
}

let _preSessionSnapshot: PreSessionSnapshot | null = null;
let _preWorkoutSnapshot: PreSessionSnapshot | null = null;

export function getPreSessionSnapshot(): PreSessionSnapshot | null {
  return _preSessionSnapshot;
}

export function getPreWorkoutSnapshot(): PreSessionSnapshot | null {
  return _preWorkoutSnapshot;
}

/** Capture a snapshot before a full workout begins (before any block's createSession overwrites _preSessionSnapshot) */
export async function capturePreWorkoutSnapshot(userId: string): Promise<PreSessionSnapshot | null> {
  const { data } = await supabase
    .from('profiles')
    .select('combo_offense_rating, tempo_endurance_rating, defense_drill_rating, cardio_conditioning_rating')
    .eq('user_id', userId)
    .single();

  if (!data) return null;

  _preWorkoutSnapshot = {
    comboOffenseRating: data.combo_offense_rating ?? 50,
    tempoEnduranceRating: data.tempo_endurance_rating ?? 50,
    defenseDrillRating: data.defense_drill_rating ?? 50,
    cardioConditioningRating: data.cardio_conditioning_rating ?? 50,
  };

  return _preWorkoutSnapshot;
}

export function useTrainingSessions() {
  const { session } = useAuth();

  const createSession = useCallback(async (
    mode: TrainingMode,
    durationSeconds: number,
    difficulty: number = 1,
    cardioOptions?: CardioOptions,
  ): Promise<string | null> => {
    if (!session?.user.id) return null;

    const insertData: Record<string, any> = {
      user_id: session.user.id,
      mode,
      duration_seconds: durationSeconds,
      difficulty,
    };

    if (mode === 'cardio' && cardioOptions) {
      insertData.activity_type = cardioOptions.activityType;
      insertData.manual_entry = cardioOptions.manualEntry;
    }

    const { data, error } = await supabase
      .from('training_sessions')
      .insert(insertData)
      .select()
      .single();

    if (error) {
      console.error('Failed to create training session:', error);
      return null;
    }

    // Update profile training count + progressive ratings if applicable
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('total_training_sessions, defense_drill_rating, cardio_conditioning_rating, combo_offense_rating, tempo_endurance_rating')
        .eq('user_id', session.user.id)
        .single();

      if (profile) {
        // Capture pre-session snapshot for session-results before/after display
        _preSessionSnapshot = {
          comboOffenseRating: profile.combo_offense_rating ?? 50,
          tempoEnduranceRating: profile.tempo_endurance_rating ?? 50,
          defenseDrillRating: profile.defense_drill_rating ?? 50,
          cardioConditioningRating: profile.cardio_conditioning_rating ?? 50,
        };

        // Fetch historical average score for performance-based progression
        // (cardio excluded — no training score for self-reported activities)
        let perfMultiplier = 1.0;
        if (mode !== 'cardio') {
          const avgScore = await fetchRecentModeAverage(session.user.id, mode);
          perfMultiplier = getPerformanceMultiplier(avgScore);
        }

        const updates: Record<string, any> = {
          total_training_sessions: (profile.total_training_sessions || 0) + 1,
        };

        // Progressive combo offense rating update
        if (mode === 'combo') {
          const currentRating = profile.combo_offense_rating ?? 50;
          updates.combo_offense_rating = applyComboOffenseUpdate(currentRating, difficulty, perfMultiplier);
        }

        // Progressive tempo endurance rating update
        if (mode === 'tempo') {
          const currentRating = profile.tempo_endurance_rating ?? 50;
          updates.tempo_endurance_rating = applyTempoEnduranceUpdate(currentRating, durationSeconds, perfMultiplier);
        }

        // Progressive defense drill rating update
        // Defense drills also give secondary gains: counter-punching → offense, physical demand → conditioning
        if (mode === 'defense') {
          const currentRating = profile.defense_drill_rating ?? 50;
          updates.defense_drill_rating = applyDrillRatingUpdate(currentRating, difficulty, perfMultiplier);

          // Secondary: counter-punching in Phase 2 contributes to offense (~40% of a combo session)
          const currentOffense = profile.combo_offense_rating ?? 50;
          const offenseGain = 1.0 * perfMultiplier * (1 - currentOffense / 120);
          updates.combo_offense_rating = Math.min(
            Math.round((currentOffense + Math.max(0, offenseGain)) * 100) / 100,
            99,
          );

          // Secondary: physical demand of defense drills contributes to conditioning (~30% of a tempo session)
          const currentTempo = profile.tempo_endurance_rating ?? 50;
          const condGain = 0.8 * perfMultiplier * (1 - currentTempo / 120);
          updates.tempo_endurance_rating = Math.min(
            Math.round((currentTempo + Math.max(0, condGain)) * 100) / 100,
            99,
          );
        }

        // Progressive sparring rating update — updates BOTH defense and offense at 70% gain
        if (mode === 'sparring') {
          const currentDefense = profile.defense_drill_rating ?? 50;
          const currentOffense = profile.combo_offense_rating ?? 50;
          const { newDefenseRating, newOffenseRating } = applySparringRatingUpdate(
            currentDefense,
            currentOffense,
            difficulty,
            perfMultiplier,
          );
          updates.defense_drill_rating = newDefenseRating;
          updates.combo_offense_rating = newOffenseRating;
        }

        // Progressive cardio conditioning rating update
        if (mode === 'cardio' && cardioOptions) {
          const currentRating = profile.cardio_conditioning_rating ?? 50;
          updates.cardio_conditioning_rating = applyCardioRatingUpdate(
            currentRating,
            cardioOptions.activityType,
            durationSeconds,
          );
        }

        await supabase
          .from('profiles')
          .update(updates)
          .eq('user_id', session.user.id);
      }
    } catch {
      // Non-critical, profile update can be retried
    }

    return data?.id || null;
  }, [session?.user.id]);

  const updateSessionRoundId = useCallback(async (
    sessionId: string,
    roundId: string,
  ): Promise<void> => {
    const { error } = await supabase
      .from('training_sessions')
      .update({ round_id: roundId })
      .eq('id', sessionId);

    if (error) {
      console.error('Failed to link round to session:', error);
    }
  }, []);

  return { createSession, updateSessionRoundId };
}
