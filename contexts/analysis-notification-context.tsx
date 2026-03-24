import React, { createContext, useContext, useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/hooks/use-auth';
import { RoundType } from '@/lib/types';
import { AnalysisCompletePopup } from '@/components/analyze/analysis-complete-popup';

interface CompletedRound {
  id: string;
  rating: number;
  type: RoundType;
  trainingSessionId: string | null;
}

interface AnalysisNotificationContextValue {
  trackRound: (roundId: string) => void;
  /** Increments each time an analysis completes — use as a dependency to trigger refreshes */
  analysisCompletedKey: number;
}

const AnalysisNotificationContext = createContext<AnalysisNotificationContextValue>({
  trackRound: () => {},
  analysisCompletedKey: 0,
});

export function useAnalysisNotification() {
  return useContext(AnalysisNotificationContext);
}

export function AnalysisNotificationProvider({ children }: { children: React.ReactNode }) {
  const { session } = useAuth();
  const router = useRouter();
  const trackedRoundsRef = useRef<Set<string>>(new Set());
  const [completedRound, setCompletedRound] = useState<CompletedRound | null>(null);
  const [analysisCompletedKey, setAnalysisCompletedKey] = useState(0);

  const trackRound = useCallback((roundId: string) => {
    trackedRoundsRef.current.add(roundId);
  }, []);

  // Subscribe to realtime changes on rounds table
  useEffect(() => {
    if (!session?.user.id) return;

    const channel = supabase
      .channel('analysis-notifications')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'rounds',
          filter: `user_id=eq.${session.user.id}`,
        },
        (payload) => {
          const row = payload.new as any;
          if (!row) return;

          if (row.status === 'completed') {
            // Signal to all consumers that analysis completed — triggers data refresh
            // This fires for ALL round completions, not just tracked ones
            setAnalysisCompletedKey((k) => k + 1);

            // Show popup only for tracked rounds
            if (trackedRoundsRef.current.has(row.id)) {
              trackedRoundsRef.current.delete(row.id);
              setCompletedRound({
                id: row.id,
                rating: row.rating ?? 0,
                type: row.type as RoundType,
                trainingSessionId: row.training_session_id ?? null,
              });
            }
          }
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [session?.user.id]);

  // Also track rounds that are currently processing when the provider mounts
  useEffect(() => {
    if (!session?.user.id) return;

    async function loadProcessingRounds() {
      const { data } = await supabase
        .from('rounds')
        .select('id')
        .eq('user_id', session!.user.id)
        .in('status', ['uploading', 'processing']);

      if (data) {
        data.forEach((r: any) => trackedRoundsRef.current.add(r.id));
      }
    }

    loadProcessingRounds();
  }, [session?.user.id]);

  const handleView = useCallback(() => {
    if (completedRound) {
      const roundId = completedRound.id;
      const isTraining = !!completedRound.trainingSessionId;
      setCompletedRound(null);
      if (isTraining) {
        router.push(`/analyze/training/${roundId}`);
      } else {
        router.push(`/analyze/${roundId}`);
      }
    }
  }, [completedRound, router]);

  const handleDismiss = useCallback(() => {
    setCompletedRound(null);
  }, []);

  return (
    <AnalysisNotificationContext.Provider value={{ trackRound, analysisCompletedKey }}>
      {children}
      {completedRound && (
        <AnalysisCompletePopup
          visible={true}
          roundId={completedRound.id}
          rating={completedRound.rating}
          roundType={completedRound.type}
          onView={handleView}
          onDismiss={handleDismiss}
        />
      )}
    </AnalysisNotificationContext.Provider>
  );
}
