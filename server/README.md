# Nomi (MacroZone) API server

Keeps API keys off the phone. Plain Node (20.12+), **no dependencies**. Runs locally or on a free Render instance.

## Local development

1. `cp server/.env.example server/.env` and fill in the keys (`.env` is git-ignored).
2. `npm run server` from the project root (or `npm start` inside `server/`). It listens on port 8787.
3. Run the app in development (`npx expo start`). It finds this server on its own, using the same
   machine address Metro uses, so a phone on the same Wi-Fi needs no setup. To point at a different
   server set `EXPO_PUBLIC_DEV_API_URL` (for example in `.env.development.local`).
4. Tests: `cd server && npm test`.

Development and production are separate: production builds read `EXPO_PUBLIC_API_URL` from
`.env.production` and never use a LAN address (see `src/config/api.ts`).

## Production on Render (free instance)

The server has **no npm dependencies** and no build step.

| Render setting | Value |
| --- | --- |
| Service type | Web Service |
| Language / runtime | Node |
| Branch | the branch you deploy from |
| **Root Directory** | `server` |
| **Build Command** | `npm install` |
| **Start Command** | `npm start` (runs `node index.mjs`) |
| Instance type | Free |
| Health Check Path | `/health` |
| Auto-Deploy / `autoDeployTrigger` | Off (deploy manually) |

**Environment variables** (Render dashboard → service → Environment). Names only; enter values there:

| Name | Required | Notes |
| --- | --- | --- |
| `GEMINI_API_KEY` | yes | secret, from Google AI Studio, billing off |
| `USDA_API_KEY` | yes | secret, from api.data.gov |
| `GEMINI_MODEL` | yes | `gemini-3.5-flash-lite` is the model verified with real photos; no default on purpose. Larger flash models answered 503 or hung without replying during testing, so test a model before choosing it |
| `NODE_VERSION` | yes | `22.22.1` (the version tested; the server needs Node 20.12+ and `render.yaml` pins this) |
| `GEMINI_TRANSCRIBE_MODEL` | no | a stronger model used only for voice transcription (Arabic dialects); unset = `GEMINI_MODEL`. It must accept audio input; check its pricing first |
| `GEMINI_API_REVISION` | no | defaults to `2026-05-20` |
| `GLOBAL_ANALYZE_PER_MINUTE` | no | default 30; cap across all users |
| `CORS_ORIGINS` | no | only if a web build calls the API; the mobile app does not need CORS |

Render sets `PORT` itself (the server reads it) and the server always binds `0.0.0.0`. `RENDER` is
set automatically, which makes the server read each client's IP from `X-Forwarded-For` for rate limits.
`render.yaml` at the repository root holds the same settings if you prefer a Blueprint.

After the first deploy, open `https://<your-service>.onrender.com/health`. Then put that same address in
`.env.production` as `EXPO_PUBLIC_API_URL` and make a new app build. The address is public, not a secret.

**Free instance behaviour:** it sleeps after about 15 minutes without traffic and the next request
takes roughly a minute to wake it. The app pings `/health` when the scanner opens to hide most of that,
and shows a Try again button if the server is still starting.

**Shared free quota:** every user of the app shares ONE Gemini free quota and ONE USDA key. When the
Gemini quota is used up the scanner tells users and offers manual entry; the server then stops calling
Gemini until the cooldown ends. Heavy use can exhaust it quickly.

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
- `POST /api/estimate` — body `{ "name": "مجدرة" }` (2–80 characters, English or Arabic). Used by the
  manual "Add meal" screen. Returns `{ provider, estimate }` where `estimate` is `{ isFood: false }` or
  `{ isFood: true, nameEn, nameAr?, servingGrams, calories, protein, carbs, fat, confidence }` for one
  typical serving. Unlike photo analysis these numbers come from the AI, so the server rejects
  implausible ones (macros heavier than the serving, calories far from 4/4/9 of the macros) and the app
  always labels them "AI estimate" and keeps them editable. Only the typed name is sent, no photo.
- `POST /api/parse-meal` — body `{ "text": "two eggs and toast" }` (2–400 characters). Same result shape as
  `/api/analyze` (`{ provider, analysis }`): foods and grams only, nutrition is resolved by the app.
- `POST /api/chat` — body `{ "text", "history": [{ "role": "user" | "nomi", "text" }], "lang": "ar" }`.
  `text` is 1–400 characters; only the last 6 history turns are used; `lang` is a two-letter code. Gemini decides
  whether the message is a meal or ordinary conversation and answers either
  `{ provider, kind: "meal", analysis }` or `{ provider, kind: "reply", reply }`. Replies are in the user's language, limited to food,
  nutrition and the app, give no medical advice, and greet only on the first message of a chat. The brand is
  always written `Nomi` in Latin letters.
- `POST /api/transcribe` — body `{ "audioBase64": "<base64>", "mimeType": "audio/mp4" }`. Allowed types: `audio/mp4`,
  `aac`, `mpeg`, `wav`, `ogg`, `webm`; at most about 3 MB of base64. Returns `{ provider, text, language? }` with
  the language detected automatically. The app sends this only after the user's one-time
  consent and puts the text in the message box for review.

`/api/analyze`, `/api/parse-meal`, `/api/chat` and `/api/transcribe` share the same per-client and global rate
limits.

## Photo and voice privacy

- A photo is sent only when the request has `consent: true` (the app asks the user each time).
- Audio is sent only after the user's one-time voice consent in the app.
- The server keeps the image, audio or text in memory for that one request: it is never written to disk or logged.
- **Google's free tier may use submitted content to improve its products** (stated on the pricing page).
  Do not scan photos you would not want used that way, or use a paid tier deliberately.

## Gemini setup (free tier)

1. Create a key in Google AI Studio and keep billing **off**.
2. In AI Studio, pick a model that is free for you **and** accepts images; set `GEMINI_MODEL`.
   There is deliberately no default and no automatic fallback model.
3. The request/response format follows Google's published "interactions" example. Parts of the
   response envelope are undocumented, so the parser is tolerant. It has been verified against the real
   service (`gemini-3.5-flash-lite`) with a food photo, a blurry photo and a non-food image.
4. On a 429 the server stops calling Gemini until the block expires (1 h for quota, 60 s for rate
   limit, 5 min if unclear) and answers `QUOTA_EXHAUSTED` / `RATE_LIMITED` with `manualEntry: true`.
   Quota, rate-limit and timeout errors are never retried. Only a fast 5xx answer is retried once.
5. Server logs show timings only (body size and read time, Gemini time, result); never keys or images.
   Local development: the same variable names go in `server/.env` (git-ignored; see `server/.env.example`).

## Free-tier caveats

Free quotas are limited and can change at any time; check the provider's current limits.

## Notes for the mobile app

- Render serves HTTPS, so Android release builds (which block plain `http://`) can reach it. Plain
  `http://` only works in development builds.
- **Free-tier limits change.** Check Google AI Studio and USDA FoodData Central for current quotas. The
  server stops calling an upstream service after a quota error instead of retrying.
- The Gemini request format and `gemini-3.8-flash` image input were verified against the live API.
- USDA's public gateway occasionally answers a valid request with HTTP 400; the server retries up to 3
  times (never on quota errors) and the app falls back to its labelled local table if USDA stays down.
