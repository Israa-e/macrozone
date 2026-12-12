# MacroZone nutrition server (development)

Keeps API keys off the phone. Plain Node (20.12+), **no dependencies, no hosting cost**.

## Run it for free (development)

1. Get a free USDA key: https://fdc.nal.usda.gov/api-key-signup (1,000 requests/hour per IP).
2. `cp server/.env.example server/.env` and paste the key. `.env` is git-ignored.
3. `npm run server` — listens on port 8787.
4. Phone and computer on the same Wi-Fi; the app will use `http://<computer-LAN-IP>:8787`.
   (The server URL is not a secret. API keys must never go in `EXPO_PUBLIC_*` variables.)

This is a development setup: the server is unauthenticated, so run it only on a trusted network.

## Endpoints

- `GET /health`
- `GET /api/usda/search?q=chickpeas%20cooked&limit=5` — English queries only. Arabic names are
  resolved to English by the app's local alias table first. Returns USDA Foundation / SR Legacy /
  Survey records, nutrients per 100 g, with `fdcId` and `dataType`.

Errors are `{ "error": { "code", "message", "retryAfterSec"? } }`. After USDA rate-limits the key
the server stops calling USDA until the block expires (default 1 hour) and returns `RATE_LIMITED`.
Results are cached for 24 h.

- `POST /api/analyze` — body `{ "image": "<base64>", "mimeType": "image/jpeg", "consent": true }`.
  Returns `{ provider, analysis: { imageQuality, items, uncertainties } }`. The model only names foods
  and flags uncertainties; it never returns calories or grams. Errors that include `manualEntry: true`
  mean the app should offer manual meal entry instead of retrying.

## Photo privacy

- A photo is sent only when the request has `consent: true` (the app asks the user each time).
- The server keeps the image in memory for that one request: it is never written to disk or logged.
- **Google's free tier may use submitted content to improve its products** (stated on the pricing page).
  Do not scan photos you would not want used that way, or use a paid tier deliberately.

## Gemini setup (free tier)

1. Create a key in Google AI Studio and keep billing **off**.
2. In AI Studio, pick a model that is free for you **and** accepts images; set `GEMINI_MODEL`.
   There is deliberately no default and no automatic fallback model.
3. The request/response format follows Google's published "interactions" example. Parts of the
   response envelope are undocumented, so the parser is tolerant but has only been tested against
   mock responses until a real key is used.
4. On a 429 the server stops calling Gemini until the block expires (1 h for quota, 60 s for rate
   limit, 5 min if unclear) and answers `QUOTA_EXHAUSTED` / `RATE_LIMITED` with `manualEntry: true`.
   Nothing is retried automatically.

## Free-tier caveats

Free quotas are limited and can change at any time; check the provider's current limits.

## Notes for the mobile app

- **Android release builds block plain `http://`.** A LAN address like `http://192.168.1.20:8787` works in development; a release build needs an `https://` server (or an explicit cleartext config).
- **Free-tier limits change.** Check Google AI Studio and USDA FoodData Central for current quotas. The server stops calling an upstream service after a quota error instead of retrying.
- The Gemini request format is verified against the docs only, not against a live key. Test with a real `GEMINI_API_KEY` and `GEMINI_MODEL` before relying on it.
