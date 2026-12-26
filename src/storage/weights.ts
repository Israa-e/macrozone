import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  WeightEntry,
  WeightError,
  isDuplicate,
  isValidEntry,
  storedKg,
  sortNewestFirst,
  validateKg,
} from '@/health/weight';

const KEY = 'weights';
const BACKUP_KEY = 'weights.damaged-backup';

type Loaded = { entries: WeightEntry[]; damaged: boolean; raw: string | null };

/** Valid entries only. If anything in the stored value was unreadable the raw text is kept for backup. */
async function read(): Promise<Loaded> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return { entries: [], damaged: false, raw: null };
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return { entries: [], damaged: true, raw };
    const entries = parsed.filter(isValidEntry);
    return { entries, damaged: entries.length !== parsed.length, raw };
  } catch {
    return { entries: [], damaged: true, raw };
  }
}

async function write(entries: WeightEntry[], loaded: Loaded): Promise<void> {
  // Never lose data silently: keep the original text once before rewriting a damaged value.
  if (loaded.damaged && loaded.raw && !(await AsyncStorage.getItem(BACKUP_KEY))) {
    await AsyncStorage.setItem(BACKUP_KEY, loaded.raw);
  }
  await AsyncStorage.setItem(KEY, JSON.stringify(sortNewestFirst(entries)));
}

// Read-modify-write operations run one at a time so a double tap cannot interleave and lose an entry.
let queue: Promise<unknown> = Promise.resolve();
const serialize = <T,>(fn: () => Promise<T>): Promise<T> => {
  const next = queue.then(fn, fn);
  queue = next.catch(() => undefined);
  return next;
};

const makeId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

/** All measurements, newest first. */
export const getWeights = async (): Promise<WeightEntry[]> => sortNewestFirst((await read()).entries);

export type WeightResult = { ok: true; entry: WeightEntry } | { ok: false; error: WeightError | 'duplicate' | 'missing' };

/** Adds a measurement stamped with the current date and time. Existing entries are never changed. */
export const addWeight = (kg: number, now: Date = new Date()): Promise<WeightResult> =>
  serialize(async () => {
    const value = storedKg(kg);
    const invalid = validateKg(value);
    if (invalid) return { ok: false, error: invalid };
    const loaded = await read();
    const at = now.toISOString();
    if (isDuplicate(loaded.entries, value, at)) return { ok: false, error: 'duplicate' };
    const entry: WeightEntry = { id: makeId(), kg: value, at };
    await write([entry, ...loaded.entries], loaded);
    return { ok: true, entry };
  });

/** Corrects the value of one measurement; its date and time are kept. */
export const updateWeight = (id: string, kg: number): Promise<WeightResult> =>
  serialize(async () => {
    const value = storedKg(kg);
    const invalid = validateKg(value);
    if (invalid) return { ok: false, error: invalid };
    const loaded = await read();
    const target = loaded.entries.find((e) => e.id === id);
    if (!target) return { ok: false, error: 'missing' };
    if (isDuplicate(loaded.entries, value, target.at, id)) return { ok: false, error: 'duplicate' };
    const entry = { ...target, kg: value };
    await write(loaded.entries.map((e) => (e.id === id ? entry : e)), loaded);
    return { ok: true, entry };
  });

export const deleteWeight = (id: string): Promise<void> =>
  serialize(async () => {
    const loaded = await read();
    await write(loaded.entries.filter((e) => e.id !== id), loaded);
  });
