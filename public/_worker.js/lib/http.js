// Helpers shared by the /api handlers.
import { withSecurity } from './security.js';

export const json = (data, status = 200, headers = {}) =>
  withSecurity(
    new Response(JSON.stringify(data), {
      status,
      headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
    }),
  );

export const methodNotAllowed = (allow, error = `${allow} only`) => json({ error }, 405, { allow });

export const ipOf = (request) => request.headers.get('cf-connecting-ip') || 'unknown';

/**
 * Read a JSON body. Only pages of this site may call the API, only with JSON, and only with a small body.
 * Returns { data } or { error }, where error is the response to send back.
 */
export async function readBody(request, maxBytes) {
  const origin = request.headers.get('origin');
  if (!origin || origin !== new URL(request.url).origin) return { error: json({ error: 'Not allowed' }, 403) };
  if (!/^application\/json\b/i.test(request.headers.get('content-type') || ''))
    return { error: json({ error: 'Send JSON' }, 415) };
  const tooLong = () => ({ error: json({ error: 'Too long' }, 413) });
  if (+request.headers.get('content-length') > maxBytes) return tooLong();
  const text = await request.text();
  if (text.length > maxBytes) return tooLong();
  try {
    const data = JSON.parse(text);
    if (data && typeof data === 'object' && !Array.isArray(data)) return { data };
  } catch {
    // falls through to the answer below
  }
  return { error: json({ error: 'Bad request' }, 400) };
}
