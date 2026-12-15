import { aiSuggestion, confidentSuggestion, FoodSuggestion, localSuggestions } from '@/nutrition/suggest';
import { normalizeText } from '@/nutrition/text';
import { estimateMeal } from '@/services/scanner';
import { useEffect, useMemo, useState } from 'react';

const LOCAL_DELAY_MS = 300;
const AI_DELAY_MS = 900; // each AI call uses the shared free quota: wait until typing has really stopped

/** Same name, same answer: no second request for a name already estimated this session. */
const cache = new Map<string, FoodSuggestion | null>();

type Ai = { key: string; suggestion: FoodSuggestion | null; failed: boolean };

/**
 * Suggestions for a meal name typed by hand. The AI estimates one typical serving (the main suggestion);
 * the built-in Arabic/English table answers instantly and stands in when the AI is unreachable or out of quota.
 */
export function useFoodSuggestions(name: string) {
  const [debounced, setDebounced] = useState('');
  const [ai, setAi] = useState<Ai | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(name.trim()), LOCAL_DELAY_MS);
    return () => clearTimeout(t);
  }, [name]);

  const local = useMemo(() => localSuggestions(debounced), [debounced]);

  const key = normalizeText(debounced);
  const eligible = key.length >= 3;

  useEffect(() => {
    if (!eligible || cache.has(key)) return;
    const ctl = new AbortController();
    const t = setTimeout(() => {
      estimateMeal(debounced, ctl.signal)
        .then((e) => {
          const suggestion = aiSuggestion(e, key);
          cache.set(key, suggestion);
          setAi({ key, suggestion, failed: false });
        })
        .catch(() => !ctl.signal.aborted && setAi({ key, suggestion: null, failed: true }));
    }, AI_DELAY_MS);
    return () => {
      ctl.abort();
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, eligible]);

  // Derived during render: only an answer for the name currently typed counts, so a late reply for an older name is ignored.
  const aiSug: Ai | null = !eligible
    ? null
    : cache.has(key)
      ? { key, suggestion: cache.get(key) ?? null, failed: false }
      : ai?.key === key
        ? ai
        : null;
  const loading = eligible && !aiSug;

  const suggestions = [...(aiSug?.suggestion ? [aiSug.suggestion] : []), ...local].slice(0, 5);

  /** What may be filled in automatically: the AI's estimate, or a sure local match when the AI is unavailable. */
  const auto = aiSug?.suggestion ?? (aiSug?.failed ? confidentSuggestion(local) : null);

  return { suggestions, auto, loading };
}
