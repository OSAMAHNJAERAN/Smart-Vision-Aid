import { AudioModule, RecordingPresets, useAudioRecorder } from 'expo-audio';
import { useEffect, useRef, useState } from 'react';
import { speakText, speakTextThen } from '../services/speechService';
import { hasVoiceSupport, transcribeAudio } from '../services/voiceService';

/**
 * Reusable "speak a prompt, then listen" voice capture.
 * Any screen can ask a question out loud and receive the user's
 * spoken answer as text — no buttons required.
 */

export type VoiceCommandState = 'idle' | 'listening' | 'processing';

const MAX_LISTEN_MS = 8000;

export function useVoiceCommand(
  onTranscript: (transcript: string) => void | Promise<void>,
  options?: {
    /** Called instead of the default apology when nothing was heard. */
    onMiss?: () => void;
  },
) {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [state, setState] = useState<VoiceCommandState>('idle');
  const stateRef = useRef<VoiceCommandState>('idle');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const handler = useRef(onTranscript);
  handler.current = onTranscript;
  const missHandler = useRef(options?.onMiss);
  missHandler.current = options?.onMiss;

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const finishListening = async () => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    if (stateRef.current !== 'listening') return;
    setState('processing');
    try {
      await recorder.stop();
      const uri = recorder.uri;
      if (!uri) throw new Error('No recording produced');
      const transcript = await transcribeAudio(uri);
      if (!transcript) {
        if (missHandler.current) missHandler.current();
        else speakText('Sorry, I did not catch that. Please try again.');
        return;
      }
      await handler.current(transcript);
    } catch (error) {
      console.error('[voice] failed:', error);
      speakText('Sorry, voice input failed. Please try again, or use the buttons.');
    } finally {
      setState('idle');
    }
  };

  const beginRecording = async () => {
    try {
      await recorder.prepareToRecordAsync();
      recorder.record();
      setState('listening');
      // Stop by itself if the user stays silent
      timer.current = setTimeout(finishListening, MAX_LISTEN_MS);
    } catch {
      setState('idle');
      speakText('Sorry, I could not start the microphone.');
    }
  };

  /**
   * Speak an optional prompt, then start listening.
   * Returns false when voice is unavailable (no key / mic denied).
   */
  const listen = async (prompt?: string): Promise<boolean> => {
    if (stateRef.current !== 'idle') return false;
    if (!hasVoiceSupport()) {
      speakText(
        'Voice input is not set up yet. It needs a free Groq API key. You can use the buttons instead.',
      );
      return false;
    }
    const permission = await AudioModule.requestRecordingPermissionsAsync();
    if (!permission.granted) {
      speakText('Microphone access was denied. You can use the buttons instead.');
      return false;
    }
    if (prompt) speakTextThen(prompt, beginRecording);
    else await beginRecording();
    return true;
  };

  return { state, listen, finishListening };
}
