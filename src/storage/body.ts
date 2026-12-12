/**
 * Body measurement history, stored only on this device (AsyncStorage key `bodyMeasurements`).
 * Own key: meals, goals, profile and weights are never read-modified here.
 * Format: { version: 1, records: BodyRecord[] }. A bare array (no wrapper) is accepted and upgraded on the next write.
 * Unreadable data is never silently dropped: the original text is copied once to `bodyMeasurements.damaged-backup`.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  BodyRecord,
  MEASURE_KEYS,
  MeasureValues,
  THIGH_LOCATION_MAX,
  cleanValues,
  isValidRecord,
  sortNewestFirst,
  validateDay,
} from '@/body/measurements';

export const BODY_KEY = 'bodyMeasurements';
export const BODY_BACKUP_KEY = 'bodyMeasurements.damaged-backup';
export const BODY_VERSION = 1;

type Loaded = { records: BodyRecord[]; damaged: boolean; future: boolean; raw: string | null };

async function read(): Promise<Loaded> {
  const raw = await AsyncStorage.getItem(BODY_KEY);
  if (!raw) return { records: [], damaged: false, future: false, raw: null };
  try {
    const parsed: unknown = JSON.parse(raw);
    let list: unknown;
    if (Array.isArray(parsed)) list = parsed; // version 0: bare array
    else if (parsed && typeof parsed === 'object') {
      const v = (parsed as { version?: unknown }).version;
      if (typeof v === 'number' && v > BODY_VERSION) return { records: [], damaged: false, future: true, raw };
      list = (parsed as { records?: unknown }).records;
    }
    if (!Array.isArray(list)) return { records: [], damaged: true, future: false, raw };
    const records = list.filter(isValidRecord);
    return { records, damaged: records.length !== list.length, future: false, raw };
  } catch {
    return { records: [], damaged: true, future: false, raw };
  }
}

async function write(records: BodyRecord[], loaded: Loaded): Promise<void> {
  if (loaded.future) throw new Error('body data was written by a newer app version');
  if (loaded.damaged && loaded.raw && !(await AsyncStorage.getItem(BODY_BACKUP_KEY))) {
    await AsyncStorage.setItem(BODY_BACKUP_KEY, loaded.raw);
  }
  await AsyncStorage.setItem(BODY_KEY, JSON.stringify({ version: BODY_VERSION, records: sortNewestFirst(records) }));
}

let queue: Promise<unknown> = Promise.resolve();
const serialize = <T,>(fn: () => Promise<T>): Promise<T> => {
  const next = queue.then(fn, fn);
  queue = next.catch(() => undefined);
  return next;
};

const makeId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export const getBodyRecords = async (): Promise<BodyRecord[]> => sortNewestFirst((await read()).records);

export type BodyResult = { ok: true; record: BodyRecord } | { ok: false; error: 'empty' | 'date' | 'missing' | 'location' | 'storage' };

export type BodyInput = { date: string; values: MeasureValues; thighLocation?: string };

function check(input: BodyInput, now: Date): { values: MeasureValues; location?: string } | { error: 'empty' | 'date' | 'location' } {
  if (validateDay(input.date, now) !== null) return { error: 'date' };
  const values = cleanValues(input.values);
  // refuse when the caller passed values that were dropped as invalid: never save a different record than the one reviewed
  if (Object.keys(values).length !== MEASURE_KEYS.filter((k) => input.values[k] !== undefined).length) return { error: 'empty' };
  if (Object.keys(values).length === 0) return { error: 'empty' };
  const location = input.thighLocation?.trim() || undefined;
  if (location && location.length > THIGH_LOCATION_MAX) return { error: 'location' };
  return { values, location };
}

/** Adds a new session. Earlier records (even on the same day) are never touched. */
export const addBodyRecord = (input: BodyInput, now: Date = new Date()): Promise<BodyResult> =>
  serialize(async () => {
    const c = check(input, now);
    if ('error' in c) return { ok: false, error: c.error };
    try {
      const loaded = await read();
      const at = now.toISOString();
      const record: BodyRecord = { id: makeId(), date: input.date, values: c.values, createdAt: at, updatedAt: at };
      if (c.location) record.thighLocation = c.location;
      await write([record, ...loaded.records], loaded);
      return { ok: true, record };
    } catch {
      return { ok: false, error: 'storage' };
    }
  });

/** Replaces the values and date of one record (the user's own correction). Other records are untouched. */
export const updateBodyRecord = (id: string, input: BodyInput, now: Date = new Date()): Promise<BodyResult> =>
  serialize(async () => {
    const c = check(input, now);
    if ('error' in c) return { ok: false, error: c.error };
    try {
      const loaded = await read();
      const target = loaded.records.find((r) => r.id === id);
      if (!target) return { ok: false, error: 'missing' };
      const record: BodyRecord = { id, date: input.date, values: c.values, createdAt: target.createdAt, updatedAt: now.toISOString() };
      if (c.location) record.thighLocation = c.location;
      await write(loaded.records.map((r) => (r.id === id ? record : r)), loaded);
      return { ok: true, record };
    } catch {
      return { ok: false, error: 'storage' };
    }
  });

export const deleteBodyRecord = (id: string): Promise<void> =>
  serialize(async () => {
    const loaded = await read();
    await write(loaded.records.filter((r) => r.id !== id), loaded);
  });

/** Whether stored measurements could not be read (newer app version or damaged), for an honest warning in the UI. */
export const bodyDataStatus = async (): Promise<'ok' | 'damaged' | 'future'> => {
  const l = await read();
  return l.future ? 'future' : l.damaged ? 'damaged' : 'ok';
};
