// GET /api/me/insights?days=30: the visits for the Visitors screen in the admin, for Allen only.
// Returns { days, since, views, isCut }. It goes back twice as far as asked, to compare with the period before.
import { requireOwner } from '../lib/auth.js';
import { json, methodNotAllowed } from '../lib/http.js';
import { DAY, dayOf } from '../lib/visits.js';

const PERIODS = [7, 30, 90, 365];
const MAX_VIEWS = 8000;

export async function insights(request, env) {
  const { error } = await requireOwner(request);
  if (error) return error;
  if (request.method !== 'GET') return methodNotAllowed('GET');
  if (!env.VISITS) return json({ error: 'The visit counter is not connected yet.' }, 503);
  const asked = Number(new URL(request.url).searchParams.get('days'));
  const days = PERIODS.includes(asked) ? asked : 30;
  const from = dayOf(Date.now() - (days * 2 - 1) * DAY);
  const [rows, first] = await env.VISITS.batch([
    env.VISITS.prepare('SELECT * FROM views WHERE day >= ? ORDER BY day DESC, at DESC LIMIT ?').bind(from, MAX_VIEWS),
    env.VISITS.prepare('SELECT MIN(day) AS day FROM views'),
  ]);
  const views = rows.results.map(({ id, sections, actions, hosted, ...view }) => ({
    ...view,
    sections: JSON.parse(sections),
    actions: JSON.parse(actions),
    isHosted: Boolean(hosted),
  }));
  return json({
    days,
    today: dayOf(Date.now()),
    since: first.results[0]?.day || null,
    views,
    isCut: views.length === MAX_VIEWS,
  });
}
