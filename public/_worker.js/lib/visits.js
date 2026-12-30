// The visit counter's days and visitor codes.
export const DAY = 24 * 60 * 60 * 1000;
const YANGON = 6.5 * 60 * 60 * 1000; // a day on the Visitors screen starts at midnight in Yangon
const KEEP_DAYS = 400;

export const dayOf = (time) => new Date(time + YANGON).toISOString().slice(0, 10);

let saltToday = { day: '', salt: '' };

/** The day's secret. Every running copy of the worker must use the same one, so it is kept in the database. */
async function saltOf(env, day) {
  if (saltToday.day === day) return { salt: saltToday.salt, isNewDay: false };
  const [added, stored] = await env.VISITS.batch([
    env.VISITS.prepare('INSERT OR IGNORE INTO salts (day, salt) VALUES (?, ?)').bind(day, crypto.randomUUID()),
    env.VISITS.prepare('SELECT salt FROM salts WHERE day = ?').bind(day),
  ]);
  saltToday = { day, salt: stored.results[0].salt };
  return { salt: saltToday.salt, isNewDay: added.meta.changes > 0 };
}

/**
 * A code that is the same for one device all day, so its pages count as one visit. It can't be turned back into
 * an IP address, and tomorrow the same device gets another one.
 */
export async function visitorCode(env, day, ip, agent) {
  const { salt, isNewDay } = await saltOf(env, day);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}|${ip}|${agent}`));
  const code = [...new Uint8Array(digest).slice(0, 8)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  return { code, isNewDay };
}

/** Once a day: forget the old secrets, and visits from more than 13 months ago. */
export const tidyUp = (env, now) =>
  env.VISITS.batch([
    env.VISITS.prepare('DELETE FROM salts WHERE day < ?').bind(dayOf(now)),
    env.VISITS.prepare('DELETE FROM views WHERE day < ?').bind(dayOf(now - KEEP_DAYS * DAY)),
  ]);
