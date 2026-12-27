// Who is calling the private /api/me routes. The admin sends Allen's GitHub token, GitHub says whose it is,
// and only OWNER gets in. Only a SHA-256 hash of the token is kept, for 15 minutes.
import { OWNER } from '../config.js';
import { ipOf, json } from './http.js';
import { limiter } from './limiter.js';

const REMEMBER_FOR = 15 * 60 * 1000;
const signedIn = new Map();
const failedSignIns = limiter(10, REMEMBER_FOR);

/** Returns { id } for Allen, or { error } with the response to send back. */
export async function requireOwner(request) {
  const id = await ownerId(request);
  if (id) return { id };
  if (!failedSignIns(ipOf(request)))
    return { error: json({ error: 'Too many failed sign-ins. Wait 15 minutes.' }, 429, { 'retry-after': '900' }) };
  return { error: json({ error: 'Sign in as Allen to use this.' }, 401) };
}

async function ownerId(request) {
  const token = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '').trim();
  if (token.length < 20 || token.length > 255 || !/^[\w-]+$/.test(token)) return null;
  const id = await sha256(token);
  if (Date.now() - signedIn.get(id) < REMEMBER_FOR) return id;
  if (!(await isOwner(token))) return null;
  if (signedIn.size > 50) signedIn.clear();
  signedIn.set(id, Date.now());
  return id;
}

async function isOwner(token) {
  try {
    const response = await fetch('https://api.github.com/user', {
      headers: {
        authorization: `Bearer ${token}`,
        accept: 'application/vnd.github+json',
        'user-agent': 'portfolio-admin',
      },
      signal: AbortSignal.timeout(8000),
    });
    return response.ok && String((await response.json()).login).toLowerCase() === OWNER;
  } catch {
    return false;
  }
}

async function sha256(text) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}
