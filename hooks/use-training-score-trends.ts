import { useState, useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { useAuth } from './use-auth';
import { calculateTrainingScore, calculateCardioScore, calculateBaseTrainingScore } from '@/lib/training-scoring';
import { AnalysisResult, CardioActivityType, TrainingMode } from '@/lib/types';

export interface ScoreTrendPoint {
  date: string;     // ISO date
  score: number;    // 0-100
}

export interface TrainingScoreTrends {
  combo: ScoreTrendPoint[];
  tempo: ScoreTrendPoint[];
  defense: ScoreTrendPoint[];
  cardio: ScoreTrendPoint[];
  sparring: ScoreTrendPoint[];
  all: ScoreTrendPoint[];
  loading: boolean;
}

const EMPTY_TRENDS: TrainingScoreTrends = {
  combo: [], tempo: [], defense: [], cardio: [], sparring: [], all: [],
  loading: true,
};

export function useTrainingScoreTrends(): TrainingScoreTrends {
  const { session } = useAuth();
  const [trends, setTrends] = useState<TrainingScoreTrends>(EMPTY_TRENDS);

  const fetchTrends = useCallback(async () => {
    if (!session?.user.id) return;

    // Fetch last 50 training sessions with dates
    const { data: sessions } = await supabase
      .from('training_sessions')
      .select('mode, round_id, duration_seconds, difficulty, activity_type, created_at')
      .eq('user_id', session.user.id)
      .order('created_at', { ascending: true })
      .limit(50);

    if (!sessions || sessions.length === 0) {
      setTrends({ ...EMPTY_TRENDS, loading: false });
      return;
    }

    // Fetch round analysis for sessions that have round_id
    const roundIds = sessions
      .map(s => s.round_id)
      .filter(Boolean) as string[];

    let roundsMap: Record<string, AnalysisResult> = {};
    if (roundIds.length > 0) {
      const { data: rounds } = await supabase
        .from('rounds')
        .select('id, analysis')
        .in('id', roundIds)
        .not('analysis', 'is', null);

      if (rounds) {
        for (const r of rounds) {
          if (r.analysis) roundsMap[r.id] = r.analysis as unknown as AnalysisResult;
        }
      }
    }

    // Compute dated scores per mode
    const byMode: Record<string, ScoreTrendPoint[]> = {
      combo: [], tempo: [], defense: [], cardio: [], sparring: [],
    };
    const all: ScoreTrendPoint[] = [];

    for (const sess of sessions) {
      const mode = sess.mode as TrainingMode;
      const date = sess.created_at;
      let score: number | null = null;

      if (mode === 'cardio') {
        if (sess.activity_type && sess.duration_seconds) {
          const result = calculateCardioScore(
            sess.activity_type as CardioActivityType,
            sess.duration_seconds,
          );
          score = result.score;
        }
      } else if (sess.round_id && roundsMap[sess.round_id]) {
        const result = calculateTrainingScore(roundsMap[sess.round_id], mode);
        if (result) score = result.score;
      }

      // Fallback to base score
      if (score === null && mode !== 'cardio') {
        const result = calculateBaseTrainingScore(
          mode,
          sess.duration_seconds ?? 0,
          sess.difficulty ?? 1,
        );
        score = result.score;
      }

      if (score !== null) {
        const point = { date, score };
        if (byMode[mode]) byMode[mode].push(point);
        all.push(point);
      }
    }

    setTrends({
      combo: byMode.combo,
      tempo: byMode.tempo,
      defense: byMode.defense,
      cardio: byMode.cardio,
      sparring: byMode.sparring,
      all,
      loading: false,
    });
  }, [session?.user.id]);

  useFocusEffect(
    useCallback(() => {
      fetchTrends();
    }, [fetchTrends])
  );

  return trends;
}
