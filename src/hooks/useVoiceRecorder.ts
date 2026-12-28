import { useCallback, useEffect, useRef, useState } from 'react';
import { useSharedValue, withTiming } from 'react-native-reanimated';
import { fileToBase64, getRecorder, MAX_RECORD_SECONDS, RecorderInstance, SPEECH_RECORDING } from '@/services/recorder';
import { transcribeAudio } from '@/services/scanner';

export type RecPhase = 'idle' | 'starting' | 'recording' | 'sending' | 'denied' | 'empty' | 'error';

/**
 * Records a short clip and turns it into text in whatever language was spoken (the server detects it). The words are handed
 * to `onText`. Only use after the user agreed to send audio. `vol` is the live level (0 to 1) for animations.
 */
export function useVoiceRecorder(onText: (text: string) => void, onProblem?: (problem: 'denied' | 'empty' | 'error') => void) {
  const [phase, setPhase] = useState<RecPhase>('idle');
  const [seconds, setSeconds] = useState(0);
  const vol = useSharedValue(0);
  const rec = useRef<RecorderInstance | null>(null);
  const ctrl = useRef<AbortController | null>(null);
  const alive = useRef(true);
  const finishing = useRef(false);
  const onTextRef = useRef(onText);
  const onProblemRef = useRef(onProblem);
  useEffect(() => {
    onTextRef.current = onText;
    onProblemRef.current = onProblem;
  }, [onText, onProblem]);

  /** A problem is shown by the screen itself (a chat message) when it passes `onProblem`; otherwise it stays as the phase. */
  const fail = useCallback((p: 'denied' | 'empty' | 'error') => {
    if (onProblemRef.current) {
      setPhase('idle');
      onProblemRef.current(p);
    } else setPhase(p);
  }, []);

  const release = useCallback(() => {
    const r = rec.current;
    rec.current = null;
    if (!r) return;
    try {
      if (r.isRecording) r.stop().catch(() => {});
      r.release?.();
    } catch {
      // already released
    }
  }, []);

  const start = useCallback(async () => {
    const audio = getRecorder();
    if (!audio) return fail('error');
    finishing.current = false;
    setSeconds(0);
    setPhase('starting');
    try {
      const perm = await audio.requestRecordingPermissionsAsync();
      if (!alive.current) return;
      if (!perm.granted) return fail('denied');
      await audio.setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      const r = new audio.AudioModule.AudioRecorder(SPEECH_RECORDING);
      await r.prepareToRecordAsync();
      if (!alive.current) return r.release?.();
      r.record();
      rec.current = r;
      setPhase('recording');
    } catch {
      if (alive.current) fail('error');
    }
  }, [fail]);

  /** Stops, uploads the clip, and passes on the words (or says nothing was heard). */
  const finish = useCallback(async () => {
    const r = rec.current;
    if (!r || finishing.current) return;
    finishing.current = true;
    vol.set(0);
    setPhase('sending');
    try {
      await r.stop();
      const uri = r.uri;
      if (!uri) throw new Error('no file');
      const base64 = await fileToBase64(uri);
      ctrl.current = new AbortController();
      const out = await transcribeAudio(base64, 'audio/mp4', ctrl.current.signal);
      if (!alive.current) return;
      const words = out.text.trim();
      if (words) {
        setPhase('idle');
        onTextRef.current(words);
      } else fail('empty');
    } catch {
      if (alive.current) fail('error');
    } finally {
      release();
    }
  }, [release, vol, fail]);

  /** Throws the recording away and goes back to idle. */
  const cancel = useCallback(() => {
    ctrl.current?.abort();
    finishing.current = true;
    release();
    vol.set(0);
    setSeconds(0);
    setPhase('idle');
  }, [release, vol]);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      ctrl.current?.abort();
      release();
    };
  }, [release]);

  // Level and clock while recording; the recording ends by itself at the time limit.
  useEffect(() => {
    if (phase !== 'recording') return;
    const tick = setInterval(() => {
      const st = rec.current?.getStatus();
      if (!st) return;
      if (typeof st.metering === 'number') vol.value = withTiming(Math.max(0, Math.min(1, (st.metering + 55) / 45)), { duration: 100 });
      const s = Math.floor(st.durationMillis / 1000);
      setSeconds(s);
      if (s >= MAX_RECORD_SECONDS) finish();
    }, 100);
    return () => clearInterval(tick);
  }, [phase, vol, finish]);

  return { phase, seconds, vol, start, finish, cancel };
}
