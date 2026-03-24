import { useRef, useState, useCallback } from 'react';
import { CameraView } from 'expo-camera';

export function useCamera() {
  const cameraRef = useRef<CameraView>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [videoUri, setVideoUri] = useState<string | null>(null);
  const isRecordingRef = useRef(false);

  const startRecording = useCallback(async () => {
    if (!cameraRef.current || isRecordingRef.current) return;

    isRecordingRef.current = true;
    setIsRecording(true);
    try {
      const video = await cameraRef.current.recordAsync({
        maxDuration: 180,
        maxFileSize: 25 * 1024 * 1024, // 25MB cap — keeps upload fast
      });
      if (video?.uri) {
        setVideoUri(video.uri);
      }
    } catch (error) {
      console.error('Recording error:', error);
    }
    isRecordingRef.current = false;
    setIsRecording(false);
  }, []);

  const stopRecording = useCallback(() => {
    if (cameraRef.current && isRecordingRef.current) {
      cameraRef.current.stopRecording();
    }
  }, []);

  const reset = useCallback(() => {
    setVideoUri(null);
    setIsRecording(false);
    isRecordingRef.current = false;
  }, []);

  return { cameraRef, isRecording, videoUri, startRecording, stopRecording, reset };
}
