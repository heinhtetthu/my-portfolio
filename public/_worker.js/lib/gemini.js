// Calls to Google Gemini. Needs the GEMINI_API_KEY secret on Cloudflare Pages.
import { clean } from './text.js';

const API = 'https://generativelanguage.googleapis.com/v1beta/models';
/** Tried in order when one is busy, missing or slow: [model, thinking level]. 0 leaves thinking at its default. */
export const MODELS = [
  ['gemini-flash-latest', 'low'],
  ['gemini-flash-lite-latest', 'low'],
  ['gemini-flash-latest', 0],
  ['gemini-flash-lite-latest', 0],
];
const SAFETY = ['HARASSMENT', 'HATE_SPEECH', 'SEXUALLY_EXPLICIT', 'DANGEROUS_CONTENT'].map((harm) => ({
  category: `HARM_CATEGORY_${harm}`,
  threshold: 'BLOCK_MEDIUM_AND_ABOVE',
}));

/** The last `count` messages of a chat ({ me, t }) in Gemini's format. */
export const history = (messages, count, maxLength) =>
  (Array.isArray(messages) ? messages : []).slice(-count).map((message) => ({
    role: message?.me ? 'user' : 'model',
    parts: [{ text: clean(message?.t, maxLength) || '-' }],
  }));

/**
 * Ask Gemini. `firstTimeout` applies to the first model, `nextTimeout` to the ones after it (milliseconds).
 * Returns { text, model }, or { tried } with the reason each model failed.
 */
export async function askGemini(env, { system, contents, config, firstTimeout, nextTimeout, models = MODELS }) {
  const tried = [];
  for (const [model, thinkingLevel] of models) {
    const generationConfig = thinkingLevel ? { ...config, thinkingConfig: { thinkingLevel } } : config;
    try {
      const response = await fetch(`${API}/${model}:generateContent`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents,
          generationConfig,
          safetySettings: SAFETY,
        }),
        signal: AbortSignal.timeout(tried.length ? nextTimeout : firstTimeout),
      });
      if (!response.ok) {
        tried.push(`${model} ${response.status}`);
        continue;
      }
      const text = answerIn(await response.json());
      if (text) return { text, model };
      tried.push(`${model} empty`);
    } catch (e) {
      tried.push(`${model} ${e.name || 'error'}`);
    }
  }
  return { tried };
}

const answerIn = (reply) =>
  (reply.candidates?.[0]?.content?.parts || [])
    .filter((part) => !part.thought)
    .map((part) => part.text || '')
    .join('')
    .trim();
