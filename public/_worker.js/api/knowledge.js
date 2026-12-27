// /api/me/kb: Allen's knowledge base for Ask Allen, for Allen only. It lives in Cloudflare KV (binding KB):
// "kb" is the text, "kb:prev" the version before the last save, "kb:meta" when it was saved.
import { requireOwner } from '../lib/auth.js';
import { json, methodNotAllowed, readBody } from '../lib/http.js';
import { limiter } from '../lib/limiter.js';
import { clean } from '../lib/text.js';

const savesPerHour = limiter(60, 60 * 60 * 1000);
const ADDED_HEADING = '## Added from Ask Allen';

export async function knowledge(request, env) {
  const { id, error } = await requireOwner(request);
  if (error) return error;
  if (!env.KB) return json({ error: 'The knowledge base storage is not connected yet.' }, 503);
  if (request.method === 'GET') return read(env);
  if (!savesPerHour(id)) return json({ error: 'Too many saves this hour.' }, 429);
  if (request.method === 'PUT') return replace(request, env);
  if (request.method === 'POST') return addFact(request, env);
  return methodNotAllowed('GET, PUT, POST', 'method');
}

async function read(env) {
  const [text, meta] = await Promise.all([env.KB.get('kb'), env.KB.get('kb:meta', { type: 'json' })]);
  return json({ text: text || '', updated: meta?.updated || null, size: (text || '').length });
}

/** PUT { text }: save the whole knowledge base. */
async function replace(request, env) {
  const { data, error } = await readBody(request, 450000);
  if (error) return error;
  const text = clean(data.text, 400000);
  const old = await env.KB.get('kb');
  if (old && old !== text) await env.KB.put('kb:prev', old);
  return save(env, text);
}

/** POST { add }: put one dated line at the end. */
async function addFact(request, env) {
  const { data, error } = await readBody(request, 8000);
  if (error) return error;
  const fact = clean(data.add, 4000).replace(/\n+/g, ' ');
  if (!fact) return json({ error: 'empty' }, 400);
  const old = (await env.KB.get('kb')) || '';
  await env.KB.put('kb:prev', old);
  const heading = old.includes(ADDED_HEADING) ? '' : `\n${ADDED_HEADING}\n`;
  const today = new Date().toISOString().slice(0, 10);
  return save(env, `${old.trimEnd()}\n${heading}- (${today}) ${fact}\n`);
}

async function save(env, text) {
  await env.KB.put('kb', text);
  const updated = new Date().toISOString();
  await env.KB.put('kb:meta', JSON.stringify({ updated }));
  return json({ ok: true, updated, size: text.length });
}
