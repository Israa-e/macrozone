import type * as ExpoAudio from 'expo-audio';
import { getSpeech } from './speech';

type AudioModuleType = typeof ExpoAudio;

/**
 * expo-audio is native code: it only exists in a development / release build that was built with it, so it is loaded lazily.
 * Where it is missing the cloud voice option is simply not offered.
 */
export function getRecorder(): AudioModuleType | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('expo-audio') as AudioModuleType;
    return mod.AudioModule?.AudioRecorder ? mod : null;
  } catch {
    return null;
  }
}

/** Voice is offered when this build can either record audio (any language) or recognise speech on the device. */
export const voiceAvailable = (): boolean => getRecorder() !== null || getSpeech() !== null;

/** Small, mono AAC speech recording: about 480 KB a minute, plenty for speech and quick to upload. */
export const SPEECH_RECORDING = {
  extension: '.m4a',
  sampleRate: 16000,
  numberOfChannels: 1,
  bitRate: 64000,
  isMeteringEnabled: true,
  android: { outputFormat: 'mpeg4', audioEncoder: 'aac' },
  ios: { outputFormat: 'aac ', audioQuality: 64 },
  web: {},
} as const;

/** Longest recording, in seconds. It ends by itself here and is sent as it is. */
export const MAX_RECORD_SECONDS = 60;

/** Reads a recorded file as base64, using the fetch/FileReader that React Native already has. */
export async function fileToBase64(uri: string): Promise<string> {
  const blob = await (await fetch(uri)).blob();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read failed'));
    reader.onload = () => {
      const out = String(reader.result ?? '');
      resolve(out.slice(out.indexOf(',') + 1));
    };
    reader.readAsDataURL(blob);
  });
}

/** One live audio recording (the type of what expo-audio hands back). */
export type RecorderInstance = InstanceType<NonNullable<ReturnType<typeof getRecorder>>['AudioModule']['AudioRecorder']>;
