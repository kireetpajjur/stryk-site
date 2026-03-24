import { useEffect, useState, useCallback, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { Round } from '@/lib/types';
import { useAuth } from './use-auth';

let _roundsChannelId = 0;

export function useRounds() {
  const { session } = useAuth();
  const [rounds, setRounds] = useState<Round[]>([]);
  const [loading, setLoading] = useState(false);
  const channelIdRef = useRef(`rounds-updates-${++_roundsChannelId}`);

  const fetchRounds = useCallback(async () => {
    if (!session?.user.id) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('rounds')
        .select('*')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setRounds((data as Round[]) || []);
    } catch (error) {
      console.error('Failed to fetch rounds:', error);
    } finally {
      setLoading(false);
    }
  }, [session?.user.id]);

  useEffect(() => {
    fetchRounds();
  }, [fetchRounds]);

  // Subscribe to realtime updates for processing rounds
  useEffect(() => {
    if (!session?.user.id) return;

    const channel = supabase
      .channel(channelIdRef.current)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'rounds',
          filter: `user_id=eq.${session.user.id}`,
        },
        (payload) => {
          setRounds((prev) => [payload.new as Round, ...prev]);
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'rounds',
          filter: `user_id=eq.${session.user.id}`,
        },
        (payload) => {
          const updated = payload.new as any;
          // When a round completes, do a full re-fetch to get complete data
          // (realtime payloads may omit large JSON fields like analysis/rating_breakdown)
          if (updated.status === 'completed') {
            fetchRounds();
          } else {
            setRounds((prev) =>
              prev.map((r) => (r.id === updated.id ? (updated as Round) : r))
            );
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [session?.user.id]);

  return { rounds, loading, refresh: fetchRounds };
}

export function useRound(id: string | null) {
  const [round, setRound] = useState<Round | null>(null);
  const [loading, setLoading] = useState(true);
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const processingStartRef = useRef<number | null>(null);

  const fetchRound = useCallback(async () => {
    if (!id) return;
    const { data, error } = await supabase
      .from('rounds')
      .select('*')
      .eq('id', id)
      .single();

    if (!error && data) {
      setRound(data as Round);
    }
    setLoading(false);
  }, [id]);

  // Initial fetch
  useEffect(() => {
    if (!id) {
      setRound(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    fetchRound();
  }, [id, fetchRound]);

  // Subscribe to realtime updates
  useEffect(() => {
    if (!id) return;

    const channel = supabase
      .channel(`round-${id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'rounds',
          filter: `id=eq.${id}`,
        },
        (payload) => {
          const updated = payload.new as any;
          // When completed/failed, do a full re-fetch to get complete data
          // (realtime payloads may omit large JSON fields like analysis/rating_breakdown)
          if (updated.status === 'completed' || updated.status === 'failed') {
            fetchRound();
          } else {
            setRound(updated as Round);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [id, fetchRound]);

  // Polling fallback: if status is 'processing' for 10+ seconds, poll every 10s
  useEffect(() => {
    if (round?.status === 'processing') {
      if (!processingStartRef.current) {
        processingStartRef.current = Date.now();
      }

      const elapsed = Date.now() - processingStartRef.current;
      const delay = Math.max(0, 10000 - elapsed);

      const timeout = setTimeout(() => {
        if (pollingRef.current) return;
        pollingRef.current = setInterval(fetchRound, 10000);
      }, delay);

      return () => {
        clearTimeout(timeout);
      };
    } else {
      // Clear polling when no longer processing
      processingStartRef.current = null;
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
      }
    }
  }, [round?.status, fetchRound]);

  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
      }
    };
  }, []);

  return { round, loading };
}
