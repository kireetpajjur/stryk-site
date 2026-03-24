import { useEffect, useRef, useCallback } from 'react';
import * as Speech from 'expo-speech';

/**
 * Shared voice selection + speech for all training modes.
 * Selects the best available English voice (prefers premium male voices)
 * and provides consistent speech functions.
 */
export function useSpeech() {
  const selectedVoiceRef = useRef<Speech.Voice | null>(null);

  // Find best available voice on mount
  useEffect(() => {
    (async () => {
      try {
        const voices = await Speech.getAvailableVoicesAsync();
        const score = (v: Speech.Voice) => {
          let s = 0;
          if (!v.language.startsWith('en')) return -1;
          if (v.quality === 'Enhanced' || v.name?.includes('Enhanced')) s += 50;
          if (v.name?.includes('Premium')) s += 60;
          const name = (v.name || '').toLowerCase();
          if (name.includes('aaron') || name.includes('daniel') || name.includes('james')
            || name.includes('tom') || name.includes('lee') || name.includes('oliver')) s += 30;
          if (v.language === 'en-US') s += 10;
          if (v.language === 'en-GB' || v.language === 'en-AU') s += 5;
          return s;
        };
        const ranked = voices.filter((v) => score(v) >= 0).sort((a, b) => score(b) - score(a));
        selectedVoiceRef.current = ranked[0] || null;
      } catch {
        // Fall back to default voice
      }
    })();
  }, []);

  // Format combo callout: "jab cross hook" → "jab, cross, hook"
  const formatForSpeech = useCallback((text: string) => {
    const words = text.split(' ');
    const punches: string[] = [];
    let current = '';
    for (const word of words) {
      if (['double', 'body'].includes(word)) {
        current = word;
      } else {
        punches.push(current ? `${current} ${word}` : word);
        current = '';
      }
    }
    if (current) punches.push(current);
    return punches.join(', ');
  }, []);

  /** Speak a combo callout — formatted with pauses between punches */
  const speakCombo = useCallback((text: string) => {
    Speech.stop();
    const options: Speech.SpeechOptions = {
      rate: 0.82,
      pitch: 0.88,
    };
    if (selectedVoiceRef.current?.identifier) {
      options.voice = selectedVoiceRef.current.identifier;
    }
    Speech.speak(formatForSpeech(text), options);
  }, [formatForSpeech]);

  /** Speak an announcement — round numbers, phase names, etc */
  const speakAnnouncement = useCallback((text: string) => {
    Speech.stop();
    const options: Speech.SpeechOptions = {
      rate: 0.78,
      pitch: 0.88,
    };
    if (selectedVoiceRef.current?.identifier) {
      options.voice = selectedVoiceRef.current.identifier;
    }
    Speech.speak(text, options);
  }, []);

  /** Speak a defensive command — sharp and quick */
  const speakCommand = useCallback((text: string) => {
    Speech.stop();
    const options: Speech.SpeechOptions = {
      rate: 0.95,
      pitch: 0.92,
    };
    if (selectedVoiceRef.current?.identifier) {
      options.voice = selectedVoiceRef.current.identifier;
    }
    Speech.speak(text, options);
  }, []);

  /** Speak coaching cues — encouraging, slightly lower */
  const speakCoach = useCallback((text: string) => {
    Speech.stop();
    const options: Speech.SpeechOptions = {
      rate: 0.85,
      pitch: 0.85,
    };
    if (selectedVoiceRef.current?.identifier) {
      options.voice = selectedVoiceRef.current.identifier;
    }
    Speech.speak(text, options);
  }, []);

  const stop = useCallback(() => {
    Speech.stop();
  }, []);

  return { speakCombo, speakAnnouncement, speakCommand, speakCoach, stop };
}
