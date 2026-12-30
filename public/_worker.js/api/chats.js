// /api/me/chats: Ask Allen's saved conversations, for Allen only. In Cloudflare D1 (binding CHATS, table in tools/chats.sql).
// GET lists them, GET ?id= gives one with its messages, PUT saves one, DELETE ?id= deletes one.
import { requireOwner } from '../lib/auth.js';
import { json, methodNotAllowed, readBody } from '../lib/http.js';
import { limiter } from '../lib/limiter.js';
import { clean } from '../lib/text.js';

const LISTED = 500;
const MAX_BYTES = 1000000; // a D1 row holds 2 MB, and letters like မ take three bytes
const MAX_MESSAGES = 400;
const savesPerHour = limiter(600, 60 * 60 * 1000);
const isId = (id) => /^[\w-]{16,40}$/.test(id);

export async function chats(request, env) {
  const { id: owner, error } = await requireOwner(request);
  if (error) return error;
  if (!env.CHATS) return json({ error: 'The chat history is not connected yet.' }, 503);
  const id = new URL(request.url).searchParams.get('id');
  if (id !== null && !isId(id)) return json({ error: 'No such chat' }, 404);
  if (request.method === 'GET') return id === null ? list(env) : read(env, id);
  if (!savesPerHour(owner)) return json({ error: 'Too many saves this hour.' }, 429);
  if (request.method === 'PUT') return save(request, env);
  if (request.method === 'DELETE' && id !== null) return remove(request, env, id);
  return methodNotAllowed('GET, PUT, DELETE', 'method');
}

async function list(env) {
  const { results } = await env.CHATS.prepare(
    'SELECT id, title, mode, updated FROM chats ORDER BY updated DESC LIMIT ?',
  )
    .bind(LISTED)
    .run();
  return json({ chats: results });
}

async function read(env, id) {
  const { results } = await env.CHATS.prepare('SELECT * FROM chats WHERE id = ?').bind(id).run();
  if (!results.length) return json({ error: 'No such chat' }, 404);
  return json({ ...results[0], messages: JSON.parse(results[0].messages) });
}

/** PUT { id, title, mode, updated, messages }. An older copy, from another device, never replaces a newer one. */
async function save(request, env) {
  const { data, error } = await readBody(request, MAX_BYTES);
  if (error) return error;
  const title = clean(data.title, 120);
  const messages = Array.isArray(data.messages) ? data.messages.slice(-MAX_MESSAGES) : [];
  if (!isId(data.id) || !title || !messages.length) return json({ error: 'Bad request' }, 400);
  const updated = Math.min(Math.round(Number(data.updated)) || 0, Date.now());
  const { meta } = await env.CHATS.prepare(
    `INSERT INTO chats (id, title, mode, updated, messages) VALUES (?, ?, ?, ?, ?)
      ON CONFLICT (id) DO UPDATE SET title = excluded.title, mode = excluded.mode, updated = excluded.updated,
      messages = excluded.messages WHERE excluded.updated >= chats.updated`,
  )
    .bind(data.id, title, clean(data.mode, 20), updated, JSON.stringify(messages))
    .run();
  return json({ ok: true, isSaved: meta.changes > 0 });
}

async function remove(request, env, id) {
  if (request.headers.get('origin') !== new URL(request.url).origin) return json({ error: 'Not allowed' }, 403);
  await env.CHATS.prepare('DELETE FROM chats WHERE id = ?').bind(id).run();
  return json({ ok: true });
}
