import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Ingredient } from '@/nutrition/types';

export type Photo = { uri: string; width: number; height: number };

export type ChatMsg =
  | { id: number; role: 'user'; kind: 'text'; text: string }
  | { id: number; role: 'user'; kind: 'photo'; photo: Photo }
  | { id: number; role: 'nomi'; kind: 'text'; text: string }
  | { id: number; role: 'nomi'; kind: 'consent'; photo: Photo; state: 'ask' | 'sent' | 'skipped' }
  | { id: number; role: 'nomi'; kind: 'thinking' }
  | { id: number; role: 'nomi'; kind: 'meal'; name: string; ingredients: Ingredient[]; status: 'open' | 'saving' | 'added' | 'dismissed' };

/** One conversation. `title` is the first thing you wrote ('' when the chat started with a photo). */
export type ChatSession = { id: string; title: string; createdAt: number; updatedAt: number; messages: ChatMsg[] };

const KEY = 'chat.sessions';
/** Oldest chats are dropped past this many, so storage stays small. */
export const MAX_SESSIONS = 30;

/** Never stored: the dots shown while Nomi works, and a half-finished save, which comes back as a card you can press again. */
const clean = (m: ChatMsg): ChatMsg | null => {
  if (m.kind === 'thinking') return null;
  if (m.kind === 'meal' && m.status === 'saving') return { ...m, status: 'open' };
  return m;
};

export const titleOf = (messages: ChatMsg[]): string => {
  const first = messages.find((m) => m.role === 'user' && m.kind === 'text');
  return first && first.kind === 'text' ? first.text.trim().replace(/\s+/g, ' ').slice(0, 60) : '';
};

/** All chats, newest first. */
export const getSessions = async (): Promise<ChatSession[]> => {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const list: ChatSession[] = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.sort((a, b) => b.updatedAt - a.updatedAt) : [];
  } catch {
    return [];
  }
};

/** Creates or updates a chat. A chat with nothing in it is not stored. */
export const saveSession = async (id: string, createdAt: number, messages: ChatMsg[]): Promise<ChatSession[]> => {
  const kept = messages.map(clean).filter((m): m is ChatMsg => m !== null);
  const rest = (await getSessions()).filter((s) => s.id !== id);
  if (kept.length === 0) return rest;
  const next = [{ id, title: titleOf(kept), createdAt, updatedAt: Date.now(), messages: kept }, ...rest].slice(0, MAX_SESSIONS);
  await AsyncStorage.setItem(KEY, JSON.stringify(next));
  return next;
};

export const deleteSession = async (id: string): Promise<ChatSession[]> => {
  const next = (await getSessions()).filter((s) => s.id !== id);
  await AsyncStorage.setItem(KEY, JSON.stringify(next));
  return next;
};
