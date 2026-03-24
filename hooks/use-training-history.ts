import { useState, useEffect, useCallback } from 'react';
import { useAuth } from './use-auth';
import { supabase } from '@/lib/supabase';

interface TrainingSnapshot {
  combo: number;
  tempo: number;
  defense: number;
  cardio: number;
  date: string;
}

/**
 * Returns historical training rating snapshots derived from training sessions.
 * Since progressive ratings are stored as running totals (not per-session snapshots),
 * we derive history from recent sessions + current ratings as the latest point.
 */
export function useTrainingHistory() {
  const { session } = useAuth();
  const [history, setHistory] = useState<TrainingSnapshot[]>([]);

  useEffect(() => {
    if (!session?.user.id) return;

    const fetchHistory = async () => {
      // Fetch current profile ratings
      const { data: profile } = await supabase
        .from('profiles')
        .select('combo_offense_rating, tempo_endurance_rating, defense_drill_rating, cardio_conditioning_rating')
        .eq('user_id', session.user.id)
        .single();

      if (!profile) return;

      // Fetch recent training sessions to build approximate history
      const { data: sessions } = await supabase
        .from('training_sessions')
        .select('mode, created_at')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: true })
        .limit(30);

      if (!sessions || sessions.length === 0) {
        // Only current point
        setHistory([{
          combo: Math.round(profile.combo_offense_rating ?? 50),
          tempo: Math.round(profile.tempo_endurance_rating ?? 50),
          defense: Math.round(profile.defense_drill_rating ?? 50),
          cardio: Math.round(profile.cardio_conditioning_rating ?? 50),
          date: new Date().toISOString(),
        }]);
        return;
      }

      // Build approximate history: start from base (50) and interpolate to current
      const current = {
        combo: profile.combo_offense_rating ?? 50,
        tempo: profile.tempo_endurance_rating ?? 50,
        defense: profile.defense_drill_rating ?? 50,
        cardio: profile.cardio_conditioning_rating ?? 50,
      };
      const base = { combo: 50, tempo: 50, defense: 50, cardio: 50 };
      const totalSessions = sessions.length;

      // Create snapshots at each session point
      const snapshots: TrainingSnapshot[] = [];
      let running = { ...base };

      sessions.forEach((sess, idx) => {
        const progress = (idx + 1) / totalSessions;
        running = {
          combo: Math.round(base.combo + (current.combo - base.combo) * progress),
          tempo: Math.round(base.tempo + (current.tempo - base.tempo) * progress),
          defense: Math.round(base.defense + (current.defense - base.defense) * progress),
          cardio: Math.round(base.cardio + (current.cardio - base.cardio) * progress),
        };
        snapshots.push({ ...running, date: sess.created_at });
      });

      setHistory(snapshots);
    };

    fetchHistory();
  }, [session?.user.id]);

  return { history };
}
