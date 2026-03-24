import { supabase } from './supabase';
import { calculateTrainingScore, calculateBaseTrainingScore } from './training-scoring';
import { AnalysisResult, TrainingMode } from './types';

/**
 * Fetch the average training score from the last 5 sessions for a given mode.
 * Returns null if the user has no history for this mode.
 *
 * Used by progressive rating updates to modulate gains based on demonstrated
 * ability — called with *historical* data (not the current session) since
 * progressive ratings update before video analysis completes.
 */
export async function fetchRecentModeAverage(
  userId: string,
  mode: TrainingMode,
): Promise<number | null> {
  // For sparring, also accept defense sessions as fallback
  const modes = mode === 'sparring' ? ['sparring', 'defense'] : [mode];

  const { data: sessions } = await supabase
    .from('training_sessions')
    .select('mode, round_id, duration_seconds, difficulty')
    .eq('user_id', userId)
    .in('mode', modes)
    .order('created_at', { ascending: false })
    .limit(5);

  if (!sessions || sessions.length === 0) return null;

  // Fetch video analysis for sessions that have a round_id
  const roundIds = sessions
    .map((s) => s.round_id)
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

  // Compute scores
  const scores: number[] = [];
  for (const sess of sessions) {
    if (sess.round_id && roundsMap[sess.round_id]) {
      const result = calculateTrainingScore(
        roundsMap[sess.round_id],
        sess.mode as TrainingMode,
      );
      if (result) {
        scores.push(result.score);
        continue;
      }
    }
    // Fallback: score from difficulty + duration
    const result = calculateBaseTrainingScore(
      sess.mode as TrainingMode,
      sess.duration_seconds ?? 0,
      sess.difficulty ?? 1,
    );
    scores.push(result.score);
  }

  if (scores.length === 0) return null;
  return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
}
