import { useState, useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '@/lib/supabase';
import { useAuth } from './use-auth';
import { calculateTrainingScore, calculateCardioScore, calculateBaseTrainingScore } from '@/lib/training-scoring';
import { AnalysisResult, CardioActivityType, TrainingMode } from '@/lib/types';

const STORAGE_KEY = 'stryk_rematch_of_the_day';

interface StoredRematch {
  date: string; // YYYY-MM-DD
  mode: TrainingMode;
  score: number;
  createdAt: string;
  daysAgo: number;
}

export interface RematchSession {
  mode: TrainingMode;
  score: number;
  createdAt: string;
  daysAgo: number;
  status: 'pending' | 'won' | 'lost';
  newScore?: number;
}

function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function scoreSession(
  sess: { mode: string; round_id: string | null; duration_seconds: number | null; difficulty: number | null; activity_type: string | null },
  roundsMap: Record<string, AnalysisResult>,
): number | null {
  const mode = sess.mode as TrainingMode;

  if (mode === 'cardio') {
    if (!sess.activity_type || !sess.duration_seconds) return null;
    return calculateCardioScore(sess.activity_type as CardioActivityType, sess.duration_seconds).score;
  }

  if (sess.round_id && roundsMap[sess.round_id]) {
    const result = calculateTrainingScore(roundsMap[sess.round_id], mode);
    return result?.score ?? null;
  }

  return calculateBaseTrainingScore(mode, sess.duration_seconds ?? 0, sess.difficulty ?? 1).score;
}

export function useRematch(scheduledModes: TrainingMode[]): RematchSession | null {
  const { session } = useAuth();
  const [rematch, setRematch] = useState<RematchSession | null>(null);

  const load = useCallback(async () => {
    if (!session?.user.id) return;

    const today = getTodayKey();

    // Gate: only show rematch after user has done at least 4 total training sessions
    const { count: totalCount } = await supabase
      .from('training_sessions')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', session.user.id);

    if (!totalCount || totalCount < 4) {
      setRematch(null);
      return;
    }

    // Check for cached rematch-of-the-day
    let cached: StoredRematch | null = null;
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: StoredRematch = JSON.parse(raw);
        if (parsed.date === today) cached = parsed;
      }
    } catch { /* ignore */ }

    // If no cached pick for today, calculate a new one
    if (!cached) {
      const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString();

      const { data: sessions } = await supabase
        .from('training_sessions')
        .select('mode, round_id, duration_seconds, difficulty, activity_type, created_at')
        .eq('user_id', session.user.id)
        .gte('created_at', fourteenDaysAgo)
        .order('created_at', { ascending: false });

      if (!sessions || sessions.length === 0) {
        setRematch(null);
        return;
      }

      const roundIds = sessions.map((s) => s.round_id).filter(Boolean) as string[];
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

      // Find lowest-scored session, excluding today's scheduled modes
      let lowest: { mode: TrainingMode; score: number; createdAt: string } | null = null;
      for (const sess of sessions) {
        const mode = sess.mode as TrainingMode;
        if (scheduledModes.includes(mode)) continue;
        const score = scoreSession(sess, roundsMap);
        if (score === null) continue;
        if (!lowest || score < lowest.score) {
          lowest = { mode, score, createdAt: sess.created_at };
        }
      }

      if (!lowest) {
        setRematch(null);
        return;
      }

      const daysAgo = Math.floor(
        (Date.now() - new Date(lowest.createdAt).getTime()) / (1000 * 60 * 60 * 24),
      );

      cached = { date: today, mode: lowest.mode, score: lowest.score, createdAt: lowest.createdAt, daysAgo };
      try {
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(cached));
      } catch { /* ignore */ }
    }

    // Now check if user attempted this mode today
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const { data: todaySessions } = await supabase
      .from('training_sessions')
      .select('mode, round_id, duration_seconds, difficulty, activity_type, created_at')
      .eq('user_id', session.user.id)
      .eq('mode', cached.mode)
      .gte('created_at', todayStart.toISOString())
      .order('created_at', { ascending: false })
      .limit(1);

    if (todaySessions && todaySessions.length > 0) {
      const attempt = todaySessions[0];

      // Score the attempt
      let roundsMap: Record<string, AnalysisResult> = {};
      if (attempt.round_id) {
        const { data: rounds } = await supabase
          .from('rounds')
          .select('id, analysis')
          .in('id', [attempt.round_id])
          .not('analysis', 'is', null);
        if (rounds) {
          for (const r of rounds) {
            if (r.analysis) roundsMap[r.id] = r.analysis as unknown as AnalysisResult;
          }
        }
      }

      const newScore = scoreSession(attempt, roundsMap);
      if (newScore !== null) {
        setRematch({
          mode: cached.mode,
          score: cached.score,
          createdAt: cached.createdAt,
          daysAgo: cached.daysAgo,
          status: newScore > cached.score ? 'won' : 'lost',
          newScore,
        });
        return;
      }
    }

    // No attempt today — pending state
    setRematch({
      mode: cached.mode,
      score: cached.score,
      createdAt: cached.createdAt,
      daysAgo: cached.daysAgo,
      status: 'pending',
    });
  }, [session?.user.id, scheduledModes]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  return rematch;
}
