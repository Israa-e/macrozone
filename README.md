<p align="center"><img src="docs/images/nomi-logo.png" alt="Nomi" width="360"></p>

# Nomi (MacroZone)

A bilingual (Arabic / English, plus 7 more languages) calorie and macro tracker for iOS and Android.
Log meals by typing, by photo, by voice, or by chatting with **Nomi**, the in-app assistant. Track water,
weight, body measurements and daily goals.

Built with Expo SDK 58, React Native 0.88 and Expo Router. A small dependency-free Node server keeps the
Gemini and USDA keys off the phone.

> The app is called **Nomi**; the repository, Expo slug and Android/iOS id (`com.israa.macrozone`) still say `macrozone`.

## Screenshots

<table>
  <tr>
    <td align="center"><img src="docs/images/home.png" width="190" alt="Home"><br><sub>Home</sub></td>
    <td align="center"><img src="docs/images/meals.png" width="190" alt="Food diary"><br><sub>Food diary</sub></td>
    <td align="center"><img src="docs/images/add-meal.png" width="190" alt="Add meal"><br><sub>Add meal</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/images/chat-welcome.png" width="190" alt="Nomi chat"><br><sub>Nomi chat</sub></td>
    <td align="center"><img src="docs/images/chat-meal.png" width="190" alt="Meal found by Nomi"><br><sub>Meal card from a message</sub></td>
    <td align="center"><img src="docs/images/settings.png" width="190" alt="Settings"><br><sub>Settings</sub></td>
  </tr>
</table>

## Features

- **Home**: calories left today, macro progress, water tracker, today's meals.
- **Meals**: history, edit or delete entries. **Add meal** offers manual entry with food suggestions, **Scan**
  (photo), **Voice** and **Chat with Nomi**.
- **Photo scan**: the AI only *names* foods and flags uncertainties. Calories and macros never come from the
  AI: names and grams are resolved through USDA FoodData Central, then a local food table, and only then an AI
  estimate that is always labelled "AI estimate" and stays editable.
- **Nomi chat** (4th tab): ordinary conversation about food, nutrition and the app, in the user's language.
  When a message describes a meal ("I had two eggs and toast") or a photo is attached, Nomi returns a meal card
  with **Add to meals** / **Not right**. Chats are saved as sessions (history sheet, new chat, delete; the
  last 30 are kept).
- **Voice**: record in the chat bar or on the Voice screen. The recording is sent to Gemini, which detects the
  language by itself (Arabic dialects, English, others), and the text lands in the message box for review.
  Needs a one-time consent. "Use on-device recognition" is the offline alternative (pick the language
  manually, no audio leaves the phone).
- **Body**: measurements with step-by-step guides, history, goal, and a 3D avatar rendered in a WebView
  (MakeHuman CC0 mesh, see [src/body/makehuman/README.md](src/body/makehuman/README.md)).
- **Settings**: language (RTL handled automatically), units (metric / imperial), meal reminders, profile, goals.
- **Accounts**: Google or Apple sign-in through Clerk, or continue as a guest.

## Architecture

```
┌────────────┐  HTTPS   ┌──────────────────┐        ┌────────────────────┐
│ Expo app   │ ───────▶ │ server/ (Node)   │ ─────▶ │ Gemini (vision,    │
│ src/       │          │ no dependencies  │        │ chat, audio → text)│
│ data stays │ ◀─────── │ keys live here   │ ─────▶ │ USDA FoodData      │
│ on device  │          └──────────────────┘        └────────────────────┘
└────────────┘
```

Meals, chats, weights and settings are stored **on the device** (AsyncStorage). The server is stateless: it
holds a photo, text or audio in memory for one request and never writes or logs it.

### Project layout

| Path | What lives there |
| --- | --- |
| `src/app/` | Routes (Expo Router). `(tabs)` = Home, Meals, Nomi chat, Settings; `(auth)`; `scan`, `voice`, `add-meal`, `body/*`, `setup`, … |
| `src/components/` | UI. `chat/`, `scan/`, `body/`, `health/` hold feature components |
| `src/hooks/` | Data and behaviour hooks (`useChat`, `useVoiceRecorder`, `useMeals`, …) |
| `src/nutrition/` | Food resolution (USDA → local table → AI estimate), calculations, meal saving |
| `src/services/` | Server client (`scanner.ts`), photo handling, speech and audio recorder |
| `src/storage/` | AsyncStorage wrappers (meals, chats, goals, consent, …) |
| `src/i18n/` | 9 locales in `locales/`, language table in `languages.ts` |
| `src/body/`, `viewer/` | Body measurements and the 3D avatar |
| `server/` | The API server (see [server/README.md](server/README.md)) |
| `tests/` | App tests (`node:test`) |
| `scripts/` | Test runner, 3D viewer bundler, body-guide generators |

Tabs: iOS uses native tabs (`src/app/(tabs)/_layout.tsx`); Android uses a floating JS tab bar
(`_layout.android.tsx` with `AppTabBar`).

## Getting started

Requirements: Node 20.12+ (22 recommended), npm, and Android Studio or Xcode for a development build.

```bash
npm install
cp server/.env.example server/.env   # then fill in the keys, see below
npm run server                       # API on http://localhost:8787
npx expo start --dev-client          # in a second terminal
```

### Development build, not Expo Go

The app uses native modules that Expo Go does not include (`expo-speech-recognition`, `expo-audio`,
Clerk, Apple sign-in). Build a development client once:

```bash
npx expo run:android      # or: npx expo run:ios
```

`ios/` and `android/` are generated (Continuous Native Generation) and git-ignored. Never edit them by hand;
change `app.json` or config plugins and run `npx expo prebuild`. A prebuild wipes `android/`, including
`android/local.properties`, so restore `sdk.dir=<your Android SDK path>` afterwards.

### Environment variables

| File | Variable | Purpose |
| --- | --- | --- |
| `server/.env` (git-ignored) | `GEMINI_API_KEY`, `USDA_API_KEY`, `GEMINI_MODEL` | Server keys and model. See [server/.env.example](server/.env.example) |
| `.env.development.local` (git-ignored) | `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk key for development |
| `.env.development.local` | `EXPO_PUBLIC_DEV_API_URL` | Optional: use another server in development. By default the app finds the server on the same machine as Metro (port 8787) |
| `.env.production` | `EXPO_PUBLIC_API_URL` | Public HTTPS address of the deployed server |
| `.env.production` | `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk key for production |

`EXPO_PUBLIC_*` values are bundled into the app and readable by anyone. **Never put the Gemini or USDA keys
there.** A production build refuses to start unless `EXPO_PUBLIC_API_URL` is a public HTTPS origin
(`app.config.js`).

Keys: a free Gemini key from [Google AI Studio](https://aistudio.google.com) (keep billing off), a free USDA
key from [api.data.gov](https://fdc.nal.usda.gov/api-key-signup), and a Clerk publishable key for sign-in.

### Testing on a phone

- Same Wi-Fi: the dev build reaches the server through the Metro host address, nothing to configure.
- Over USB or Wi-Fi adb, forward Metro with `adb reverse tcp:8081 tcp:8081` (or the port you chose).
- Plain `http://` only works in development builds; release builds need the HTTPS server.
- If Metro fails with `ENOSPC` (inotify watchers exhausted), raise `fs.inotify.max_user_watches`, or run
  `CI=1 npx expo start` (no file watching, so restart Metro after each change).

## Scripts

| Command | What it does |
| --- | --- |
| `npx expo start` | Start Metro |
| `npm run android` / `npm run ios` | Build and run a development client |
| `npm run server` | Start the API server on port 8787 |
| `npm test` | App tests |
| `cd server && npm test` | Server tests |
| `npx tsc --noEmit` | Typecheck |
| `npm run lint` | ESLint |
| `npm run build:viewer` | Rebuild the 3D viewer bundle after changing `viewer/main.js` |
| `npm run guide:render` | Re-render the body guide images (needs Chrome) |

Run lint, typecheck and both test suites before committing.

## Languages

Arabic, English, French, Spanish, German, Turkish, Portuguese, Hindi and Urdu. Arabic and Urdu are
right-to-left. To add a language, follow the steps at the top of [src/i18n/languages.ts](src/i18n/languages.ts):
one table entry, one `locales/<code>.ts` file, one import. `npm test` fails while any key is missing or an
untranslated string is left identical to English. The brand name is always written **Nomi** in Latin letters.

## Privacy

- Everything the user logs stays on the device.
- A photo is sent to Gemini only after the user agrees, each time. Voice recordings are sent only after a
  one-time consent (revocable by using on-device recognition). Chat text is sent to answer the message.
- The server keeps photos, audio and text in memory for one request. It never stores or logs them, and logs
  timings only.
- Google's free Gemini tier may use submitted content to improve its products. Do not send content you would not
  want used that way, or use a paid tier deliberately.

## Deployment

**Server**: Render, from `render.yaml` or by hand (settings and variables are in
[server/README.md](server/README.md)). Deploys are manual. The free instance sleeps after ~15 minutes idle and the
first request takes about a minute. After deploying, put its address in `.env.production` as
`EXPO_PUBLIC_API_URL`.

**App**: EAS (`eas.json`: `development`, `preview` APK, `production`).

```bash
npx eas-cli@latest build --profile preview --platform android
```

Local release build for a connected Android device:

```bash
cd android && NODE_ENV=production ./gradlew assembleRelease
adb install -r app/build/outputs/apk/release/app-release.apk
```

New server endpoints (`/api/chat`, `/api/transcribe`) must be deployed before a release build can use chat and
cloud voice.

## Contributing notes

- Use `npx expo install <package>` to add dependencies, so versions match the SDK.
- Routes live in `src/app/`; keep components, hooks and utilities outside it.
- The AI must never provide nutrition numbers for logged meals; route names and grams through
  `src/nutrition/resolve.ts`.
- Expo changes every SDK. Check the docs for the installed version before using an API:
  <https://docs.expo.dev/versions/v58.0.0/>.
