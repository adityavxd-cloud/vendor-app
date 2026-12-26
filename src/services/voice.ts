import * as Speech from 'expo-speech';
import Constants from 'expo-constants';
import { setAudioModeAsync, useAudioRecorder, RecordingPresets, requestRecordingPermissionsAsync } from 'expo-audio';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { appAlert } from '@/utils/dialog';

type SpeechRecognitionLib = typeof import('expo-speech-recognition');

// expo-speech-recognition is a native module — it crashes at import time in
// Expo Go and is unavailable on web without the web build. Load lazily and
// only when the runtime can actually provide it.
let speechLib: SpeechRecognitionLib | null = null;
try {
  const canUse = Platform.OS === 'web' || Constants.executionEnvironment !== 'storeClient';
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  if (canUse) speechLib = require('expo-speech-recognition');
} catch {
  speechLib = null;
}
const ExpoSpeechRecognitionModule = speechLib?.ExpoSpeechRecognitionModule ?? null;

// Text-to-speech: reads a question/heading aloud in the selected app language.
export function speak(text: string, language: string) {
  const lang = language.startsWith('hi') ? 'hi-IN' : language.startsWith('en') ? 'en-US' : undefined;
  Speech.stop();
  Speech.speak(text, { language: lang, rate: 0.95 });
}

export function stopSpeaking() {
  Speech.stop();
}

export type RecordingState = 'idle' | 'recording' | 'recorded' | 'uploading';

// Voice answer recorder — real audio capture via expo-audio.
// Caller uploads the returned uri through employeeApi.uploadAudio().
export function useVoiceRecorder() {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [state, setState] = useState<RecordingState>('idle');
  const [uri, setUri] = useState<string | null>(null);
  const [durationSec, setDurationSec] = useState<number | undefined>();
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const secondsRef = useRef(0);

  const start = useCallback(async () => {
    const permission = await requestRecordingPermissionsAsync();
    if (!permission.granted) {
      appAlert('Microphone permission needed', 'Allow microphone access to record your answer.');
      return false;
    }
    await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
    await recorder.prepareToRecordAsync();
    recorder.record();
    secondsRef.current = 0;
    setDurationSec(undefined);
    setUri(null);
    setState('recording');
    timerRef.current = setInterval(() => {
      secondsRef.current += 1;
      setDurationSec(secondsRef.current);
    }, 1000);
    return true;
  }, [recorder]);

  const stop = useCallback(async () => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    try {
      await recorder.stop();
    } catch {
      // already stopped
    }
    await setAudioModeAsync({ allowsRecording: false });
    const recordedUri = recorder.uri;
    setUri(recordedUri);
    setState(recordedUri ? 'recorded' : 'idle');
    return recordedUri;
  }, [recorder]);

  const reset = useCallback(() => {
    setUri(null);
    setDurationSec(undefined);
    setState('idle');
  }, []);

  return { state, uri, durationSec, start, stop, reset };
}

function speechLang(language: string): string {
  if (language.startsWith('hi')) return 'hi-IN';
  if (language.startsWith('pa')) return 'pa-IN';
  if (language.startsWith('ur')) return 'ur-IN';
  return 'en-IN';
}

// Voice-to-text: listens once, returns the final transcript via onDone.
// Requires a development build (native module) — Expo Go does not include it.
export function useVoiceToText(language: string) {
  const [listening, setListening] = useState(false);
  const transcriptRef = useRef('');
  const baseRef = useRef('');
  const onDoneRef = useRef<(text: string) => void>(() => {});
  const onAudioRef = useRef<((uri: string, transcript: string) => void) | null>(null);
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recordingRef = useRef(false);
  const available = Boolean(ExpoSpeechRecognitionModule);

  // Subscribe to recognition events via the module's event emitter — the
  // library's useSpeechRecognitionEvent hook can't be used because the module
  // may be absent (Expo Go / web fallback).
  useEffect(() => {
    if (!ExpoSpeechRecognitionModule) return undefined;
    const subs = [
      ExpoSpeechRecognitionModule.addListener('result', (event: any) => {
        const transcript = event.results?.[0]?.transcript;
        if (transcript) transcriptRef.current = transcript;
      }),
      ExpoSpeechRecognitionModule.addListener('end', () => {
        setListening(false);
        const transcript = transcriptRef.current.trim();
        transcriptRef.current = '';
        if (transcript) onDoneRef.current(transcript);
        // Stop the simultaneous audio recording and hand the clip to the caller.
        if (recordingRef.current) {
          recordingRef.current = false;
          void (async () => {
            try {
              await recorder.stop();
              await setAudioModeAsync({ allowsRecording: false });
              const uri = recorder.uri;
              if (uri && onAudioRef.current) onAudioRef.current(uri, transcript);
            } catch {
              // recording already stopped
            }
          })();
        }
      }),
      ExpoSpeechRecognitionModule.addListener('error', () => {
        setListening(false);
        transcriptRef.current = '';
        if (recordingRef.current) {
          recordingRef.current = false;
          void recorder.stop().catch(() => {});
          void setAudioModeAsync({ allowsRecording: false });
        }
      }),
    ];
    return () => subs.forEach((s) => s.remove());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // onAudio (optional): when provided, the original voice clip is recorded at
  // the same time as transcription and delivered via onAudio(uri, transcript).
  const start = useCallback(async (baseValue: string, onDone: (text: string) => void, onAudio?: (uri: string, transcript: string) => void) => {
    if (!available) {
      appAlert('Voice input unavailable', 'This feature needs a development build of the app.');
      return false;
    }
    try {
      const perm = await ExpoSpeechRecognitionModule!.requestPermissionsAsync();
      if (!perm.granted) {
        appAlert('Microphone permission needed', 'Allow microphone access for voice input.');
        return false;
      }
      baseRef.current = baseValue;
      onDoneRef.current = (text) => onDone(baseValue ? `${baseValue} ${text}` : text);
      onAudioRef.current = onAudio ?? null;
      transcriptRef.current = '';
      setListening(true);
      // Start simultaneous audio recording (best-effort — never blocks transcription).
      if (onAudio) {
        try {
          const recPerm = await requestRecordingPermissionsAsync();
          if (recPerm.granted) {
            await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
            await recorder.prepareToRecordAsync();
            recorder.record();
            recordingRef.current = true;
          }
        } catch {
          recordingRef.current = false;
        }
      }
      ExpoSpeechRecognitionModule!.start({
        lang: speechLang(language),
        interimResults: true,
        continuous: false,
        requiresOnDeviceRecognition: false,
      });
      return true;
    } catch {
      setListening(false);
      return false;
    }
  }, [available, language, recorder]);

  const stop = useCallback(() => {
    try {
      ExpoSpeechRecognitionModule?.stop();
    } catch {
      setListening(false);
    }
  }, []);

  const cancel = useCallback(() => {
    try {
      ExpoSpeechRecognitionModule?.abort();
    } catch {
      // ignore
    }
    if (recordingRef.current) {
      recordingRef.current = false;
      void recorder.stop().catch(() => {});
      void setAudioModeAsync({ allowsRecording: false });
    }
    setListening(false);
    transcriptRef.current = '';
  }, [recorder]);

  return { listening, available, start, stop, cancel };
}
