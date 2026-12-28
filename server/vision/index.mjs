// Provider selection. Add another vision provider by implementing analyzeMeal() and
// returning it here; nothing else in the server or the app needs to change.
import { createGeminiProvider } from './gemini.mjs';

export function createVisionProvider(env = process.env) {
  const name = (env.VISION_PROVIDER || 'gemini').toLowerCase();
  if (name === 'gemini') {
    return createGeminiProvider({
      apiKey: env.GEMINI_API_KEY,
      model: env.GEMINI_MODEL,
      // Optional: a different model for speech-to-text only. Unset means the same model as everything else.
      transcribeModel: env.GEMINI_TRANSCRIBE_MODEL || undefined,
      apiRevision: env.GEMINI_API_REVISION || undefined,
    });
  }
  throw new Error(`Unknown VISION_PROVIDER "${name}"`);
}
