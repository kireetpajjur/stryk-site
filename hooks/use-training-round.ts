import { useEffect, useState, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import { Round, TrainingMode, TrainingScoreBreakdown } from '@/lib/types';
import { calculateTrainingScore } from '@/lib/training-scoring';

type TrainingRoundState =
  | { status: 'none' }
  | { status: 'waiting' }
  | { status: 'processing'; round: Round }
  | { status: 'completed'; round: Round; trainingScore: TrainingScoreBreakdown | null }
  | { status: 'failed'; round: Round };

const POLL_INTERVAL = 5000;

export function useTrainingRound(sessionId: string | undefined, mode: TrainingMode): TrainingRoundState {
  const [round, setRound] = useState<Round | null>(null);
  const [polling, setPolling] = useState(true);

  // No sessionId or cardio mode → nothing to track
  if (!sessionId || mode === 'cardio') {
    return { status: 'none' };
  }

  // Poll for the round linked to this training session
  useEffect(() => {
    if (!sessionId) return;

    let timer: ReturnType<typeof setInterval> | null = null;

    async function poll() {
      const { data } = await supabase
        .from('rounds')
        .select('*')
        .eq('training_session_id', sessionId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (data) {
        setRound(data as Round);
        if (data.status === 'completed' || data.status === 'failed') {
          setPolling(false);
        }
      }
    }

    poll();
    timer = setInterval(poll, POLL_INTERVAL);

    return () => {
      if (timer) clearInterval(timer);
    };
  }, [sessionId]);

  // Subscribe to realtime updates once we have a round
  useEffect(() => {
    if (!round?.id || !polling) return;

    const channel = supabase
      .channel(`training-round-${round.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'rounds',
          filter: `id=eq.${round.id}`,
        },
        (payload) => {
          const updated = payload.new as Round;
          setRound(updated);
          if (updated.status === 'completed' || updated.status === 'failed') {
            setPolling(false);
          }
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [round?.id, polling]);

  // Compute training score when analysis is available
  const trainingScore = useMemo(() => {
    if (!round?.analysis || round.status !== 'completed') return null;
    return calculateTrainingScore(round.analysis, mode);
  }, [round?.analysis, round?.status, mode]);

  if (!round) {
    return { status: 'waiting' };
  }

  if (round.status === 'failed') {
    return { status: 'failed', round };
  }

  if (round.status === 'completed' && round.analysis) {
    return { status: 'completed', round, trainingScore };
  }

  return { status: 'processing', round };
}
