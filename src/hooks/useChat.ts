import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useScanLang } from '@/components/scan/ScanLang';
import { MealAnalysis } from '@/nutrition/analysis';
import { resolveAnalysis } from '@/nutrition/resolve';
import { saveAiMeal } from '@/nutrition/saveMeal';
import { Ingredient } from '@/nutrition/types';
import { compressForUpload, pickPhoto } from '@/services/photo';
import { analyzePhoto, chatTurn, estimateMeal, searchUsda, warmUpServer } from '@/services/scanner';
import { ChatMsg, ChatSession, Photo, deleteSession, getSessions, saveSession } from '@/storage/chats';
import { getGoals } from '@/storage/goals';
import { getMeals } from '@/storage/meals';
import { filterToday } from '@/utils/dates';
import { getTotals } from '@/utils/macros';

export type { ChatMsg, Photo };

/** Meal name from what was found: "Boiled egg, Toast, Butter" (first three). */
export const mealNameOf = (a: MealAnalysis): string => {
  const names = a.items.slice(0, 3).map((i) => i.nameEn);
  return names.join(', ') + (a.items.length > 3 ? '…' : '');
};

/**
 * The Nomi chat: you type, say or photograph a meal, Nomi finds the foods and shows a card you can add to today's meals.
 * Nothing is kept after the screen closes except meals you add. Photos are only sent after you agree to that photo.
 */
export function useChat() {
  const { t, int, lang } = useScanLang();
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [busy, setBusy] = useState(false);
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  // Null until the first message: an empty chat is never stored.
  const [current, setCurrent] = useState<{ id: string; createdAt: number } | null>(null);
  const [loaded, setLoaded] = useState(false);
  const nextId = useRef(1);
  const abortRef = useRef<AbortController | null>(null);
  const busyRef = useRef(false);
  const messagesRef = useRef<ChatMsg[]>([]);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    warmUpServer();
    return () => abortRef.current?.abort();
  }, []);

  /** Message ids keep counting up inside a chat, so cards can be found again after it is reopened. */
  const open = useCallback((s: ChatSession | null) => {
    abortRef.current?.abort();
    busyRef.current = false;
    setBusy(false);
    nextId.current = s ? Math.max(0, ...s.messages.map((m) => m.id)) + 1 : 1;
    setCurrent(s ? { id: s.id, createdAt: s.createdAt } : null);
    setMessages(s ? s.messages : []);
  }, []);

  // Reopen the last chat when the tab first opens.
  useEffect(() => {
    let alive = true;
    getSessions().then((list) => {
      if (!alive) return;
      setSessions(list);
      if (list[0]) open(list[0]);
      setLoaded(true);
    });
    return () => {
      alive = false;
    };
  }, [open]);

  // Save a moment after the last change (not on every keystroke of the thinking dots).
  useEffect(() => {
    if (!loaded || messages.length === 0) return;
    const wait = setTimeout(() => {
      const meta = current ?? { id: String(Date.now()), createdAt: Date.now() };
      if (!current) setCurrent(meta);
      saveSession(meta.id, meta.createdAt, messages).then(setSessions).catch(() => {});
    }, 400);
    return () => clearTimeout(wait);
  }, [messages, current, loaded]);

  const newChat = useCallback(() => open(null), [open]);
  const openChat = useCallback((id: string) => {
    const found = sessions.find((s) => s.id === id);
    if (found) open(found);
  }, [sessions, open]);
  const removeChat = useCallback(
    async (id: string) => {
      const isCurrent = current?.id === id;
      setSessions(await deleteSession(id).catch(() => sessions));
      if (isCurrent) open(null);
    },
    [current, sessions, open],
  );

  const id = () => nextId.current++;
  const add = useCallback((m: ChatMsg) => setMessages((l) => [...l, m]), []);
  const patch = useCallback((mid: number, p: Partial<ChatMsg>) => setMessages((l) => l.map((m) => (m.id === mid ? ({ ...m, ...p } as ChatMsg) : m))), []);
  const nomi = useCallback((text: string) => add({ id: nextId.current++, role: 'nomi', kind: 'text', text }), [add]);

  /** Runs one AI job: shows the thinking dots, then replaces them with the answer. Only one at a time. */
  const work = useCallback(
    async (job: (signal: AbortSignal) => Promise<MealAnalysis | { reply: string }>) => {
      if (busyRef.current) return;
      busyRef.current = true;
      setBusy(true);
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      const thinking = nextId.current++;
      add({ id: thinking, role: 'nomi', kind: 'thinking' });
      const drop = () => setMessages((l) => l.filter((m) => m.id !== thinking));
      try {
        const out = await job(ctrl.signal);
        if (ctrl.signal.aborted) return;
        if ('reply' in out) {
          drop();
          return nomi(out.reply);
        }
        const a = out;
        if (a.imageQuality === 'unclear' && a.items.length === 0) {
          drop();
          return nomi(t('chat.unclear'));
        }
        if (a.imageQuality === 'not_food' || a.items.length === 0) {
          drop();
          return nomi(t('chat.notFood'));
        }
        const resolved = await resolveAnalysis(a, { searchUsda, estimate: (name) => estimateMeal(name, ctrl.signal) });
        if (ctrl.signal.aborted) return;
        drop();
        add({ id: nextId.current++, role: 'nomi', kind: 'meal', name: mealNameOf(a), ingredients: resolved.ingredients, status: 'open' });
      } catch {
        if (ctrl.signal.aborted) return;
        drop();
        nomi(t('chat.err'));
      } finally {
        busyRef.current = false;
        setBusy(false);
      }
    },
    [add, nomi, t],
  );

  /** Typed or spoken text: Nomi answers it, or finds the foods if you said what you ate. */
  const sendText = useCallback(
    (raw: string) => {
      const text = raw.trim();
      if (!text || busyRef.current) return;
      add({ id: id(), role: 'user', kind: 'text', text });
      // The last few text messages give the reply its context; they are sent as data and not stored by the server.
      const history = messagesRef.current
        .flatMap((m) => (m.kind === 'text' ? [{ role: m.role, text: m.text }] : []))
        .slice(-6);
      work(async (signal) => {
        const turn = await chatTurn(text, history, lang, signal);
        return turn.kind === 'reply' ? { reply: turn.reply } : turn.analysis;
      });
    },
    [add, work, lang],
  );

  /** Picks a photo; it is NOT sent until the user agrees in the consent card. */
  const attach = useCallback(
    async (source: 'camera' | 'library') => {
      if (busyRef.current) return;
      const r = await pickPhoto(source).catch((): { status: 'canceled' } => ({ status: 'canceled' }));
      if (r.status === 'canceled') return;
      if (r.status === 'denied') return nomi(t('perm.cameraDenied'));
      const photo = { uri: r.uri, width: r.width, height: r.height };
      add({ id: id(), role: 'user', kind: 'photo', photo });
      add({ id: id(), role: 'nomi', kind: 'consent', photo, state: 'ask' });
    },
    [add, nomi, t],
  );

  const analyzeConsented = useCallback(
    (mid: number, photo: Photo) => {
      if (busyRef.current) return;
      patch(mid, { state: 'sent' });
      work(async (signal) => {
        const img = await compressForUpload(photo);
        return (await analyzePhoto(img, signal)).analysis;
      });
    },
    [patch, work],
  );

  const skipPhoto = useCallback(
    (mid: number) => {
      patch(mid, { state: 'skipped' });
      nomi(t('chat.photoSkipped'));
    },
    [patch, nomi, t],
  );

  const addToMeals = useCallback(
    async (mid: number, name: string, ingredients: Ingredient[]) => {
      patch(mid, { status: 'saving' });
      try {
        await saveAiMeal(name, ingredients);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        patch(mid, { status: 'added' });
        nomi(t('chat.added'));
      } catch {
        patch(mid, { status: 'open' });
        nomi(t('chat.saveFail'));
      }
    },
    [patch, nomi, t],
  );

  const notRight = useCallback(
    (mid: number) => {
      patch(mid, { status: 'dismissed' });
      nomi(t('chat.fix'));
    },
    [patch, nomi, t],
  );

  /** Answered on the phone from today's meals and the goal: no AI involved. */
  const caloriesLeft = useCallback(async () => {
    add({ id: id(), role: 'user', kind: 'text', text: t('chat.sLeft') });
    try {
      const [meals, goals] = await Promise.all([getMeals(), getGoals()]);
      const eaten = getTotals(filterToday(meals)).calories;
      const left = Math.round(goals.calories - eaten);
      nomi(left >= 0 ? t('chat.left', { n: int(left) }) : t('chat.over', { n: int(-left) }));
    } catch {
      nomi(t('chat.err'));
    }
  }, [add, nomi, t, int]);

  return { messages, busy, say: nomi, sessions, currentId: current?.id ?? null, newChat, openChat, removeChat, sendText, attach, analyzeConsented, skipPhoto, addToMeals, notRight, caloriesLeft };
}
