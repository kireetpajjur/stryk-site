import { useState, useCallback } from 'react';
import { Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import {
  uploadAsync,
  FileSystemUploadType,
} from 'expo-file-system/legacy';
import { supabase } from '@/lib/supabase';
import { RoundType, FighterPosition } from '@/lib/types';
import { useAuth } from './use-auth';
import { useAnalysisNotification } from '@/contexts/analysis-notification-context';
import { VIDEO_MAX_DURATION_SECONDS, VIDEO_MIN_DURATION_SECONDS } from '@/lib/constants';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

const MAX_UPLOAD_RETRIES = 2;

/** Get a fresh access token, refreshing if expired or about to expire. */
async function getFreshAccessToken(): Promise<string> {
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error || !session) {
    throw new Error('Not authenticated — please sign in again');
  }

  // If token expires within 60s, force a refresh
  const expiresAt = session.expires_at ?? 0;
  if (expiresAt - Math.floor(Date.now() / 1000) < 60) {
    const { data: { session: refreshed }, error: refreshError } = await supabase.auth.refreshSession();
    if (refreshError || !refreshed?.access_token) {
      throw new Error('Session expired — please sign in again');
    }
    return refreshed.access_token;
  }

  return session.access_token;
}

export function useVideoUpload() {
  const { session } = useAuth();
  const { trackRound } = useAnalysisNotification();
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  /**
   * Upload a local video file to Supabase Storage.
   *
   * Uses expo-file-system uploadAsync with BINARY_CONTENT mode which
   * streams the file directly from disk to Supabase — no base64 or
   * ArrayBuffer intermediary, so it works reliably for large videos.
   */
  const uploadVideo = useCallback(async (
    uri: string,
    videoPath: string,
    mimeType: string,
  ): Promise<void> => {
    const accessToken = await getFreshAccessToken();
    const uploadUrl = `${SUPABASE_URL}/storage/v1/object/videos/${videoPath}`;

    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= MAX_UPLOAD_RETRIES; attempt++) {
      try {
        const result = await uploadAsync(uploadUrl, uri, {
          httpMethod: 'POST',
          uploadType: FileSystemUploadType.BINARY_CONTENT,
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'apikey': ANON_KEY,
            'Content-Type': mimeType,
            'x-upsert': 'true',
          },
        });

        if (result.status >= 200 && result.status < 300) {
          return; // success
        }

        // Parse error body for diagnostics
        let message = `Storage upload failed (${result.status})`;
        try {
          const body = JSON.parse(result.body);
          message = body.message || body.error || message;
        } catch {
          if (result.body) message = result.body;
        }

        lastError = new Error(message);
        console.warn(`Upload attempt ${attempt + 1} failed:`, message);
      } catch (err: any) {
        lastError = err;
        console.warn(`Upload attempt ${attempt + 1} threw:`, err.message);
      }

      // Wait before retrying (exponential back-off: 1s, 2s)
      if (attempt < MAX_UPLOAD_RETRIES) {
        await new Promise(r => setTimeout(r, 1000 * (attempt + 1)));
      }
    }

    throw new Error(`Upload failed: ${lastError?.message || 'Unknown error'}`);
  }, []);

  const pickAndUpload = useCallback(async (
    type: RoundType,
    fighterPosition?: FighterPosition,
    fighterDescription?: string,
    fireAndForget?: boolean,
    skipTracking?: boolean,
  ): Promise<string | null> => {
    if (!session?.user.id) throw new Error('Not authenticated');

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      throw new Error('Media library permission required');
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['videos'],
      quality: 0.8,
      videoMaxDuration: VIDEO_MAX_DURATION_SECONDS,
    });

    if (result.canceled) {
      throw new Error('cancelled');
    }

    const video = result.assets[0];
    if (!video.uri) throw new Error('No video selected');

    // Warn if video is shorter than recommended minimum
    const durationSec = video.duration ? video.duration / 1000 : null;
    if (durationSec != null && durationSec < VIDEO_MIN_DURATION_SECONDS) {
      const proceed = await new Promise<boolean>((resolve) => {
        Alert.alert(
          'Short Video',
          `This video is ${Math.round(durationSec)} seconds. Shorter videos don't give the AI enough data to score accurately — conditioning, combos, and defense all need more footage. For best results, use a video that's at least 90 seconds.`,
          [
            { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
            { text: 'Upload Anyway', onPress: () => resolve(true) },
          ],
        );
      });
      if (!proceed) throw new Error('cancelled');
    }

    setUploading(true);
    setProgress(0);

    try {
      // Create round record
      const insertData: Record<string, any> = {
        user_id: session.user.id,
        type,
        status: 'uploading',
      };
      if (fighterPosition) insertData.fighter_position = fighterPosition;
      if (fighterDescription) insertData.fighter_description = fighterDescription;

      const { data: round, error: insertError } = await supabase
        .from('rounds')
        .insert(insertData)
        .select()
        .single();

      if (insertError || !round) throw new Error('Failed to create round');

      if (!skipTracking) trackRound(round.id);
      setProgress(0.2);

      const extension = video.uri.split('.').pop()?.split('?')[0] || 'mp4';
      const videoPath = `${session.user.id}/${round.id}.${extension}`;
      const mimeType = video.mimeType || 'video/mp4';

      // Upload video via streaming file upload
      await uploadVideo(video.uri, videoPath, mimeType);

      setProgress(0.7);

      // Update round with video path
      await supabase
        .from('rounds')
        .update({ video_path: videoPath, status: 'processing' })
        .eq('id', round.id);

      setProgress(0.8);

      // Refresh session before edge function call (DB uses auto-refresh
      // internally but functions.invoke may send a stale token)
      await supabase.auth.refreshSession();

      if (fireAndForget) {
        // Fire the edge function without awaiting — caller will poll for results
        supabase.functions.invoke('analyze-video', {
          body: {
            roundId: round.id,
            videoPath,
            roundType: type,
            fighterPosition: fighterPosition || null,
            fighterDescription: fighterDescription || null,
          },
        }).then(({ error: fnError }) => {
          if (fnError) {
            console.error('Edge function fire-and-forget error:', fnError.message);
            supabase.from('rounds').update({ status: 'failed' }).eq('id', round.id);
          }
        }).catch((err) => {
          console.error('Edge function fire-and-forget network error:', err);
          supabase.from('rounds').update({ status: 'failed' }).eq('id', round.id);
        });

        setProgress(1);
        return round.id;
      }

      // Invoke edge function for analysis via Supabase client (handles auth)
      const { error: fnError } = await supabase.functions.invoke('analyze-video', {
        body: {
          roundId: round.id,
          videoPath,
          roundType: type,
          fighterPosition: fighterPosition || null,
          fighterDescription: fighterDescription || null,
        },
      });

      if (fnError) {
        // Extract response body from FunctionsHttpError
        let detail = '';
        try {
          const ctx = (fnError as any).context;
          if (ctx && typeof ctx.json === 'function') {
            detail = JSON.stringify(await ctx.json());
          } else if (ctx && typeof ctx.text === 'function') {
            detail = await ctx.text();
          }
        } catch { /* ignore */ }
        console.error('Edge function error:', fnError.message, '| detail:', detail);
        await supabase
          .from('rounds')
          .update({ status: 'failed' })
          .eq('id', round.id);
      }

      setProgress(1);
      return round.id;
    } finally {
      setUploading(false);
      setProgress(0);
    }
  }, [session?.user.id, uploadVideo, trackRound]);

  const uploadFromUri = useCallback(async (
    uri: string,
    type: RoundType,
    trainingSessionId?: string,
    trainingMode?: string,
    trainingInstructions?: Record<string, any>,
  ): Promise<string | null> => {
    if (!session?.user.id) throw new Error('Not authenticated');

    setUploading(true);
    setProgress(0);

    try {
      // Create round record
      const { data: round, error: insertError } = await supabase
        .from('rounds')
        .insert({
          user_id: session.user.id,
          type,
          status: 'uploading',
          training_session_id: trainingSessionId || null,
        })
        .select()
        .single();

      if (insertError || !round) throw new Error('Failed to create round');

      trackRound(round.id);
      setProgress(0.2);

      const extension = uri.split('.').pop()?.split('?')[0] || 'mp4';
      const videoPath = `${session.user.id}/${round.id}.${extension}`;

      // Upload video via streaming file upload
      await uploadVideo(uri, videoPath, 'video/mp4');

      setProgress(0.7);

      // Update round with video path
      await supabase
        .from('rounds')
        .update({ video_path: videoPath, status: 'processing' })
        .eq('id', round.id);

      setProgress(0.8);

      await supabase.auth.refreshSession();

      // Invoke edge function for analysis via Supabase client (handles auth)
      const { error: fnError } = await supabase.functions.invoke('analyze-video', {
        body: {
          roundId: round.id,
          videoPath,
          roundType: type,
          trainingMode: trainingMode || null,
          trainingInstructions: trainingInstructions || null,
        },
      });

      if (fnError) {
        let detail = '';
        try {
          const ctx = (fnError as any).context;
          if (ctx && typeof ctx.json === 'function') {
            detail = JSON.stringify(await ctx.json());
          } else if (ctx && typeof ctx.text === 'function') {
            detail = await ctx.text();
          }
        } catch { /* ignore */ }
        console.error('Edge function error:', fnError.message, '| detail:', detail);
        await supabase
          .from('rounds')
          .update({ status: 'failed' })
          .eq('id', round.id);
      }

      setProgress(1);
      return round.id;
    } finally {
      setUploading(false);
      setProgress(0);
    }
  }, [session?.user.id, uploadVideo, trackRound]);

  return { pickAndUpload, uploadFromUri, uploading, progress };
}
