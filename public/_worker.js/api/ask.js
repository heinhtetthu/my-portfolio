// POST /api/me/ask: Ask Allen in the admin, for Allen only.
// Body: { q, mode, tone, history: [{ me, t }] }. Modes and tones are in ../ask-prompts.js.
// Scholarship mode also takes scholarship: { task, name, course, limit, unit, ownWords }, see ../scholarship.js.
import { MODES, TONES, askPrompt } from '../ask-prompts.js';
import { requireOwner } from '../lib/auth.js';
import { askGemini, history } from '../lib/gemini.js';
import { json, methodNotAllowed, readBody } from '../lib/http.js';
import { limiter } from '../lib/limiter.js';
import { siteNotes } from '../lib/site-notes.js';
import { clean } from '../lib/text.js';
import { readScholarship } from '../scholarship.js';

const perHour = limiter(120, 60 * 60 * 1000);

export async function ask(request, env) {
  if (request.method !== 'POST') return methodNotAllowed('POST');
  const { id, error: notOwner } = await requireOwner(request);
  if (notOwner) return notOwner;
  if (!env.GEMINI_API_KEY) return json({ error: 'The Gemini key is missing on Cloudflare.' }, 503);
  if (!perHour(id)) return json({ error: "That's a lot of questions this hour. Try again in a bit." }, 429);
  const { data, error } = await readBody(request, 120000);
  if (error) return error;
  const question = clean(data.q, 12000);
  if (!question) return json({ error: 'empty' }, 400);

  const mode = Object.hasOwn(MODES, data.mode) ? data.mode : 'me';
  const tone = Object.hasOwn(TONES, data.tone) ? data.tone : 'friendly';
  const earlier = history(data.history, 12, 6000);
  const asked = earlier.filter((message) => message.role === 'user').map((message) => message.parts[0].text);
  const details = mode === 'scholarship' ? readScholarship(data.scholarship, question, asked.join('\n')) : undefined;
  const [knowledge, notes] = await Promise.all([env.KB?.get('kb'), siteNotes(env, new URL(request.url).origin)]);
  const reply = await askGemini(env, {
    system: askPrompt({ mode, tone, details, knowledge, notes: notes.text }),
    contents: [...earlier, { role: 'user', parts: [{ text: question }] }],
    config: { temperature: mode === 'tech' ? 0.4 : 0.75, maxOutputTokens: details ? 8192 : 4096 },
    firstTimeout: 22000,
    nextTimeout: 30000,
  });
  if (!reply.text) return json({ error: 'Gemini is busy right now. Try again in a moment.', tried: reply.tried }, 502);
  return json({ answer: reply.text, model: reply.model, scholarship: details });
}
