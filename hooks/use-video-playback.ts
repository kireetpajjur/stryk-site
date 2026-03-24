import { useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';

interface VideoPlaybackState {
  videoUrl: string | null;
  loading: boolean;
  error: string | null;
}

export function useVideoPlayback() {
  const [state, setState] = useState<VideoPlaybackState>({
    videoUrl: null,
    loading: false,
    error: null,
  });

  const loadVideo = useCallback(async (videoPath: string) => {
    setState({ videoUrl: null, loading: true, error: null });
    try {
      const { data, error } = await supabase.storage
        .from('videos')
        .createSignedUrl(videoPath, 3600); // 1 hour expiry

      if (error) throw error;
      if (!data?.signedUrl) throw new Error('No signed URL returned');

      setState({ videoUrl: data.signedUrl, loading: false, error: null });
    } catch (err: any) {
      setState({ videoUrl: null, loading: false, error: err.message || 'Failed to load video' });
    }
  }, []);

  return { ...state, loadVideo };
}
