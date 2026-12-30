// POST /api/visit: counts a visit. Sent by js/core/visit-counter.js, which sends everything again as the visit goes on.
// Stored in Cloudflare D1 (binding VISITS, tables in tools/visits.sql). No cookies, and no IP address is kept.
import { ipOf, methodNotAllowed, readBody } from '../lib/http.js';
import { limiter } from '../lib/limiter.js';
import { withSecurity } from '../lib/security.js';
import { clean } from '../lib/text.js';
import { deviceOf, isBot, isDataCentre } from '../lib/visitor.js';
import { dayOf, tidyUp, visitorCode } from '../lib/visits.js';

const PAGES = ['home', 'resume', 'cover-letter'];
const MAX_SECONDS = 2 * 60 * 60;
const MAX_ACTIONS = 20;
const perVisitor = limiter(300, 10 * 60 * 1000);
const overall = limiter(600, 60 * 1000);

const SAVE = `INSERT INTO views (id, visitor, day, at, page, place, country, city, language, device, browser, source, tag, seconds, sections, actions, hosted)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT (id) DO UPDATE SET seconds = excluded.seconds, sections = excluded.sections, actions = excluded.actions
  WHERE excluded.seconds >= views.seconds`;

const done = () => withSecurity(new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } }));

export async function visit(request, env, ctx) {
  if (request.method !== 'POST') return methodNotAllowed('POST');
  const { data, error } = await readBody(request, 4000);
  if (error) return error;
  const agent = request.headers.get('user-agent') || '';
  if (!env.VISITS || isBot(agent)) return done();
  if (!perVisitor(ipOf(request)) || !overall('all')) return done();
  if (!/^[\w-]{16,40}$/.test(data.id) || !PAGES.includes(data.page)) return done();

  // The last report comes while the page closes, so finish saving it even when the browser is gone.
  const saving = save(request, env, data, agent).catch((e) => console.error('Visit not counted:', e.message));
  ctx.waitUntil(saving);
  await saving;
  return done();
}

async function save(request, env, data, agent) {
  const now = Date.now();
  const day = dayOf(now);
  const { code, isNewDay } = await visitorCode(env, day, ipOf(request), agent);
  const { country = '', city = '', asOrganization = '' } = request.cf || {};
  const { device, browser } = deviceOf(agent, data.touch === true);
  await env.VISITS.prepare(SAVE)
    .bind(
      data.id,
      code,
      day,
      now,
      data.page,
      wordOf(data.place, 30),
      clean(country, 2),
      clean(city, 60),
      wordOf(String(data.language ?? '').split('-')[0], 3),
      device,
      browser,
      hostOf(data.source),
      wordOf(data.tag, 40),
      secondsOf(data.seconds),
      JSON.stringify(sectionsOf(data.sections)),
      JSON.stringify(actionsOf(data.actions)),
      isDataCentre(asOrganization) ? 1 : 0,
    )
    .run();
  if (isNewDay) await tidyUp(env, now);
}

// ---------- the page's numbers can be made up, so only keep what they should look like ----------
/** Lowercase letters, digits and dashes. */
const wordOf = (value, max) =>
  String(value ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '')
    .slice(0, max);
const hostOf = (value) =>
  String(value ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9.-]/g, '')
    .slice(0, 80);
const secondsOf = (value) => Math.min(MAX_SECONDS, Math.max(0, Math.round(Number(value)) || 0));

function sectionsOf(sections) {
  const entries = sections && typeof sections === 'object' ? Object.entries(sections).slice(0, 15) : [];
  return Object.fromEntries(
    entries
      .map(([name, seconds]) => [wordOf(name, 20), secondsOf(seconds)])
      .filter(([name, seconds]) => name && seconds),
  );
}

const actionsOf = (actions) => [
  ...new Set((Array.isArray(actions) ? actions : []).slice(0, MAX_ACTIONS).map(hostOf).filter(Boolean)),
];
