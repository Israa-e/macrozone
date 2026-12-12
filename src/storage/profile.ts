import AsyncStorage from '@react-native-async-storage/async-storage';
import { Profile, parseProfile } from '@/health/profile';

const KEY = 'profile';
const BACKUP_KEY = 'profile.unreadable-backup';

export type ProfileLoad =
  | { status: 'missing' }
  | { status: 'ok'; profile: Profile }
  | { status: 'invalid' } // stored value is corrupted: the user is asked to enter the profile again
  | { status: 'future' }; // written by a newer app version

/** Reads the profile; an old (unversioned) shape is upgraded and saved back in the current format. */
export async function loadProfile(): Promise<ProfileLoad> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return { status: 'missing' };
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return { status: 'invalid' };
  }
  const parsed = parseProfile(json);
  if (parsed.status !== 'ok') return { status: parsed.status };
  if (parsed.migrated) await AsyncStorage.setItem(KEY, JSON.stringify(parsed.profile));
  return { status: 'ok', profile: parsed.profile };
}

/** Saves the profile. An unreadable previous value is copied to a backup key first, never just dropped. */
export async function saveProfile(profile: Profile): Promise<void> {
  const previous = await AsyncStorage.getItem(KEY);
  if (previous) {
    const prev = (() => {
      try {
        return parseProfile(JSON.parse(previous));
      } catch {
        return { status: 'invalid' as const };
      }
    })();
    if (prev.status !== 'ok' && !(await AsyncStorage.getItem(BACKUP_KEY))) {
      await AsyncStorage.setItem(BACKUP_KEY, previous);
    }
  }
  await AsyncStorage.setItem(KEY, JSON.stringify(profile));
}
