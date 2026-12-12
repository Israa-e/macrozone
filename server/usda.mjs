// USDA FoodData Central client. Server-side only: the API key never reaches the app.
// Only Foundation, SR Legacy and Survey (FNDDS) records are used: their nutrient values
// are per 100 g, which is what the app's gram-based calculation needs. Branded foods
// are skipped on purpose.

const BASE = 'https://api.nal.usda.gov/fdc/v1';
const DATA_TYPES = ['Foundation', 'SR Legacy', 'Survey (FNDDS)'];
const TYPE_RANK = { Foundation: 0, 'SR Legacy': 1, 'Survey (FNDDS)': 2 };
const ENERGY_IDS = [1008, 2047, 2048]; // Energy, Atwater General, Atwater Specific (kcal)
const BLOCK_SECONDS_DEFAULT = 3600; // USDA blocks a key for 1 hour after exceeding its limit

export class UsdaError extends Error {
  constructor(code, status, message, retryAfterSec) {
    super(message);
    this.code = code;
    this.status = status;
    this.retryAfterSec = retryAfterSec;
  }
}

const norm = (s) => s.toLowerCase().replace(/\s+/g, ' ').trim();
const words = (s) => norm(s).split(/[^a-z0-9]+/).filter(Boolean);

function nutrientValue(food, ids) {
  for (const id of ids) {
    const n = food.foodNutrients?.find((x) => x.nutrientId === id);
    if (n && typeof n.value === 'number') return n.value;
  }
  return null;
}

/** Converts one USDA search hit to the app's shape, or null if any macro is missing. */
export function toCandidate(food) {
  const calories = nutrientValue(food, ENERGY_IDS);
  const protein = nutrientValue(food, [1003]);
  const fat = nutrientValue(food, [1004]);
  const carbs = nutrientValue(food, [1005]);
  if ([calories, protein, fat, carbs].some((v) => v === null)) return null;
  return {
    fdcId: food.fdcId,
    description: food.description,
    dataType: food.dataType,
    per100g: { calories, protein, carbs, fat },
  };
}

/** Prefers hits containing all query words, then better data types, then shorter names. */
export function rank(query, candidates) {
  const q = words(query);
  return [...candidates].sort((a, b) => {
    const score = (c) => {
      const w = words(c.description);
      const all = q.every((t) => w.includes(t)) ? 0 : 1;
      return [all, TYPE_RANK[c.dataType] ?? 9, c.description.length];
    };
    const sa = score(a);
    const sb = score(b);
    for (let i = 0; i < sa.length; i++) if (sa[i] !== sb[i]) return sa[i] - sb[i];
    return 0;
  });
}

export function createUsdaClient({ apiKey, fetchImpl = fetch, now = () => Date.now(), cacheTtlMs = 24 * 3600e3 } = {}) {
  let blockedUntil = 0;
  const cache = new Map(); // normalized query -> { at, results }

  async function searchFoods(query, { limit = 5 } = {}) {
    if (!apiKey) throw new UsdaError('NO_KEY', 503, 'USDA_API_KEY is not configured on the server.');
    const key = norm(query);
    const hit = cache.get(key);
    if (hit && now() - hit.at < cacheTtlMs) return hit.results.slice(0, limit);

    // Do not send requests while we know the quota is exhausted.
    if (now() < blockedUntil) {
      throw new UsdaError('RATE_LIMITED', 429, 'USDA quota exhausted; not retrying yet.', Math.ceil((blockedUntil - now()) / 1000));
    }

    const url = new URL(`${BASE}/foods/search`);
    url.searchParams.set('query', query);
    url.searchParams.set('dataType', DATA_TYPES.join(','));
    url.searchParams.set('pageSize', '25');
    let res;
    try {
      res = await fetchImpl(url, { headers: { 'X-Api-Key': apiKey } });
    } catch {
      throw new UsdaError('NETWORK', 502, 'Could not reach USDA FoodData Central.');
    }
    if (res.status === 429 || res.status === 403) {
      const retry = Number(res.headers.get('retry-after')) || BLOCK_SECONDS_DEFAULT;
      blockedUntil = now() + retry * 1000;
      throw new UsdaError('RATE_LIMITED', 429, 'USDA rate limit reached.', retry);
    }
    if (!res.ok) throw new UsdaError('UPSTREAM', 502, `USDA responded with HTTP ${res.status}.`);

    const body = await res.json();
    const candidates = (body.foods ?? []).map(toCandidate).filter(Boolean);
    const results = rank(query, candidates).slice(0, 10);
    if (cache.size >= 500) cache.delete(cache.keys().next().value);
    cache.set(key, { at: now(), results });
    return results.slice(0, limit);
  }

  return { searchFoods, isBlocked: () => now() < blockedUntil, isConfigured: () => Boolean(apiKey) };
}
