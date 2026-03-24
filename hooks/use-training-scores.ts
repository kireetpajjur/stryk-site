import { useState, useEffect, useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { useAuth } from './use-auth';
import { calculateTrainingScore, calculateCardioScore, calculateBaseTrainingScore } from '@/lib/training-scoring';
import { AnalysisResult, CardioActivityType, TrainingMode } from '@/lib/types';

interface ModeScores {
  average: number | null;
  count: number;
  recent: number[]; // last few scores for sparkline
}

export interface TrainingScores {
  combo: ModeScores;
  tempo: ModeScores;
  defense: ModeScores;
  cardio: ModeScores;
  loading: boolean;
}

const EMPTY: ModeScores = { average: null, count: 0, recent: [] };

export function useTrainingScores(): TrainingScores {
  const { session } = useAuth();
  const [scores, setScores] = useState<TrainingScores>({
    combo: EMPTY, tempo: EMPTY, defense: EMPTY, cardio: EMPTY, loading: true,
  });

  const fetchScores = useCallback(async () => {
    if (!session?.user.id) return;

    // Fetch cardio sessions (have activity_type + duration, no video)
    const { data: cardioSessions } = await supabase
      .from('training_sessions')
      .select('duration_seconds, activity_type')
      .eq('user_id', session.user.id)
      .eq('mode', 'cardio')
      .order('created_at', { ascending: false })
      .limit(20);

    // Fetch ALL non-cardio sessions (including those without video)
    const { data: trainingSessions } = await supabase
      .from('training_sessions')
      .select('id, mode, round_id, duration_seconds, difficulty')
      .eq('user_id', session.user.id)
      .in('mode', ['combo', 'tempo', 'defense'])
      .order('created_at', { ascending: false })
      .limit(30);

    // Build analysis map: session ID → analysis
    // Look up rounds by training_session_id (always set on the round at creation)
    // rather than relying on round_id on the session (set later, may be null)
    const sessionIds = (trainingSessions || []).map((s) => s.id);
    let analysisMap: Record<string, AnalysisResult> = {};
    if (sessionIds.length > 0) {
      const { data: rounds } = await supabase
        .from('rounds')
        .select('training_session_id, analysis')
        .in('training_session_id', sessionIds)
        .eq('status', 'completed')
        .not('analysis', 'is', null);

      if (rounds) {
        for (const r of rounds) {
          if (r.analysis && r.training_session_id) {
            analysisMap[r.training_session_id] = r.analysis as unknown as AnalysisResult;
          }
        }
      }
    }

    // Compute scores per mode
    const modeScores: Record<string, number[]> = {
      combo: [], tempo: [], defense: [], cardio: [],
    };

    // Non-cardio: score every session
    for (const sess of trainingSessions || []) {
      // Use AI analysis score if available for this session
      if (analysisMap[sess.id]) {
        const result = calculateTrainingScore(analysisMap[sess.id], sess.mode as TrainingMode);
        if (result) {
          modeScores[sess.mode].push(result.score);
          continue;
        }
      }

      // Otherwise, score based on difficulty + duration
      const result = calculateBaseTrainingScore(
        sess.mode as TrainingMode,
        sess.duration_seconds ?? 0,
        sess.difficulty ?? 1,
      );
      modeScores[sess.mode].push(result.score);
    }

    // Cardio: compute score from activity type + duration
    for (const sess of cardioSessions || []) {
      if (!sess.activity_type || !sess.duration_seconds) continue;
      const result = calculateCardioScore(
        sess.activity_type as CardioActivityType,
        sess.duration_seconds,
      );
      modeScores.cardio.push(result.score);
    }

    // Build averages
    const buildMode = (scores: number[]): ModeScores => {
      if (scores.length === 0) return EMPTY;
      const avg = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
      return { average: avg, count: scores.length, recent: scores.slice(0, 10) };
    };

    setScores({
      combo: buildMode(modeScores.combo),
      tempo: buildMode(modeScores.tempo),
      defense: buildMode(modeScores.defense),
      cardio: buildMode(modeScores.cardio),
      loading: false,
    });
  }, [session?.user.id]);

  // Re-fetch on screen focus so scores update after completing training
  useFocusEffect(
    useCallback(() => {
      fetchScores();
    }, [fetchScores])
  );

  return scores;
}
