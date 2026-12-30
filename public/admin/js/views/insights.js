// The Visitors screen: how many people came, from where, how long they stayed and what they opened.
// The numbers are worked out in ../visits.js.
import { privateApi } from '../api.js';
import { SECTIONS } from '../schema.js';
import { session } from '../session.js';
import { itemsOf } from '../store.js';
import { button, h, heading, plural } from '../ui.js';
import {
  actionName,
  addDays,
  countryName,
  countScanners,
  duration,
  gotInTouch,
  languageName,
  median,
  openedDocument,
  pageName,
  ranking,
  sectionTimes,
  sourceName,
  stays,
  visitsIn,
} from '../visits.js';
import { sampleVisits } from '../visits-sample.js';

const PERIODS = [
  [7, '7 days'],
  [30, '30 days'],
  [90, '90 days'],
  [365, '1 year'],
];
const ALL = 'all';
const LONG_LIST = 6; // rows before "Show all"
const LATEST = 15;
const ENOUGH = 5; // visits before it is worth saying what stands out
const NOTES =
  "Visits from browsers where you've signed in here aren't counted, and neither are bots. One person on one day is one visit, and the same person on another day counts again, because nothing is stored in their browser. Where someone is comes from their internet connection, so a VPN can make it wrong. Age and gender can't be seen.";

/** Kept while the admin is open, so coming back to the screen shows the same thing. */
const shown = { days: 30, place: ALL, data: null };

const percent = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0);
const dayText = (day, options = { day: 'numeric', month: 'short' }) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { timeZone: 'UTC', ...options });
const placeName = (slug) =>
  slug ? itemsOf(SECTIONS.places).find((place) => place.slug === slug)?.name || slug : 'Main site';

// ---------- pieces ----------
/** A list of bars: rows are [{ name, count }]. `show` turns a count into text. */
function bars(rows, { show = String, note, isRanked = true } = {}) {
  if (!rows.length) return h('p', { class: 'quiet' }, 'Nothing yet.');
  const most = Math.max(...rows.map(({ count }) => count), 1);
  const list = h('ul', { class: 'vbars' });
  const draw = (count) =>
    list.replaceChildren(
      ...rows
        .slice(0, count)
        .map((row) =>
          h(
            'li',
            { title: note?.(row) },
            h('span', {}, row.name),
            h('b', {}, show(row.count)),
            h(
              'i',
              { 'aria-hidden': 'true' },
              row.count > 0 && h('i', { style: `width: ${(row.count / most) * 100}%` }),
            ),
          ),
        ),
    );
  const isLong = isRanked && rows.length > LONG_LIST;
  draw(isLong ? LONG_LIST : rows.length);
  if (!isLong) return list;
  const more = button(
    `Show all ${rows.length}`,
    () => {
      draw(rows.length);
      more.remove();
    },
    { class: 'soft sm' },
  );
  return [list, more];
}

const part = (title, help, ...children) =>
  h('section', {}, h('h2', {}, title), help && h('p', { class: 'quiet' }, help), ...children);

/** A part with buttons to switch between two or more lists: { Countries: rows, Cities: rows }. */
function switchPart(title, help, lists, options) {
  const box = h('div');
  const names = Object.keys(lists);
  const pick = (name) => {
    box.replaceChildren(...[bars(lists[name], options)].flat());
    for (const node of seg.children) node.setAttribute('aria-pressed', node.textContent === name);
  };
  const seg = h(
    'div',
    { class: 'seg small', role: 'group', 'aria-label': title },
    names.map((name) => h('button', { type: 'button', onclick: () => pick(name) }, name)),
  );
  pick(names[0]);
  return h(
    'section',
    {},
    h('div', { class: 'vhead' }, h('h2', {}, title), seg),
    help && h('p', { class: 'quiet' }, help),
    box,
  );
}

function tile(label, value, note) {
  return h('div', { class: 'vtile' }, h('span', {}, label), h('b', {}, value), h('small', {}, note));
}

/** Columns of visits per day, or per week or month when there are too many days to tell apart. */
function overTime(visits, { days, today }) {
  const size = days > 90 ? 28 : days > 30 ? 7 : 1;
  const groups = Array.from({ length: Math.ceil(days / size) }, (_, i) => {
    const end = addDays(today, -i * size);
    const start = addDays(end, 1 - Math.min(size, days - i * size));
    const count = visits.filter(({ day }) => day >= start && day <= end).length;
    const name =
      size === 1
        ? dayText(end, { weekday: 'short', day: 'numeric', month: 'short' })
        : `${dayText(start)} to ${dayText(end)}`;
    return { start, count, name };
  }).reverse();
  const most = Math.max(...groups.map(({ count }) => count), 1);
  const step = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000].find((size) => most / size <= 4) || 10000;
  const top = Math.ceil(most / step) * step;
  const readout = h('p', { class: 'vread', 'aria-live': 'polite' });
  const total = `Most in one ${size === 1 ? 'day' : size === 7 ? 'week' : 'month'}: ${most === 1 && !visits.length ? 0 : most}`;
  const say = (group) => {
    readout.replaceChildren(...(group ? [h('b', {}, plural(group.count, 'visit')), ` ${group.name}`] : [total]));
  };
  say();
  const labelEvery = Math.ceil(groups.length / 6);
  const columns = groups.map((group, i) =>
    h(
      'button',
      {
        type: 'button',
        'aria-label': `${group.name}: ${plural(group.count, 'visit')}`,
        onpointerenter: () => say(group),
        onfocus: () => say(group),
        onclick: () => say(group),
      },
      h('i', { style: `height: ${(group.count / top) * 100}%` }),
      (groups.length - 1 - i) % labelEvery === 0 && h('small', {}, dayText(group.start)),
    ),
  );
  const lines = Array.from({ length: top / step + 1 }, (_, i) =>
    h('li', { style: `bottom: ${((i * step) / top) * 100}%` }, i * step),
  );
  const title = `Visits per ${size === 1 ? 'day' : size === 7 ? 'week' : '4 weeks'}`;
  return h(
    'section',
    { class: 'wide' },
    h('div', { class: 'vhead' }, h('h2', {}, title), readout),
    h(
      'div',
      { class: 'vchart', onpointerleave: () => say() },
      h('ul', { 'aria-hidden': 'true' }, lines),
      h('div', { class: 'vcols' }, columns),
    ),
  );
}

/** Up to three plain sentences about the period. */
function standsOut(visits) {
  if (visits.length < ENOUGH) return null;
  const [country] = ranking(visits, (visit) => countryName(visit.country));
  const [source] = ranking(visits, (visit) => (visit.source || visit.tag ? sourceName(visit) : ''));
  const [section] = sectionTimes(visits).filter(({ name }) => name !== 'Intro');
  const lines = [
    country && `${percent(country.count, visits.length)}% of visits are from ${country.name}.`,
    source && `${source.name} brings the most visitors you can trace: ${plural(source.count, 'visit')}.`,
    section && `After the intro, people spend the most time on ${section.name}: ${duration(section.count)} on average.`,
  ].filter(Boolean);
  return h(
    'section',
    { class: 'wide stands' },
    h('h2', {}, 'What stands out'),
    h(
      'ul',
      {},
      lines.map((line) => h('li', {}, line)),
    ),
  );
}

function latest(visits) {
  const row = (visit) => {
    const where = [visit.city, countryName(visit.country)].filter((name, i, all) => name && all.indexOf(name) === i);
    const opened = [
      ...(visit.pages.includes('home') ? visit.places.map(placeName) : []),
      ...visit.pages.map(pageName).filter(Boolean),
    ];
    const when = new Date(visit.at).toLocaleString('en-GB', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
    return h(
      'li',
      {},
      h('span', {}, h('b', {}, where.join(', ')), h('small', {}, `${when}, ${visit.device.toLowerCase()}`)),
      h('span', {}, opened.join(', '), h('small', {}, `From: ${sourceName(visit)}`)),
      h(
        'span',
        {},
        visit.actions.length ? visit.actions.map(actionName).join(', ') : h('span', { class: 'quiet' }, 'Only looked'),
      ),
      h('b', {}, duration(visit.seconds)),
    );
  };
  return h(
    'section',
    { class: 'wide' },
    h('h2', {}, 'Latest visits'),
    visits.length
      ? h('ul', { class: 'latest' }, visits.slice(0, LATEST).map(row))
      : h('p', { class: 'quiet' }, 'Nothing yet.'),
  );
}

// ---------- the screen ----------
function report(data) {
  const start = addDays(data.today, 1 - data.days);
  const isHere = ({ place }) => shown.place === ALL || place === shown.place;
  const inPeriod = data.views.filter(({ day }) => day >= start);
  const visits = visitsIn(inPeriod.filter(isHere));
  const before = visitsIn(data.views.filter((view) => view.day < start && isHere(view)));
  const scanners = countScanners(inPeriod.filter(isHere));
  const count = visits.length;

  if (!data.since)
    return [h('p', { class: 'vempty' }, 'No visits yet. The first ones show here as soon as someone opens your site.')];

  // comparing is only fair when all of the period before was counted
  const canCompare = data.since <= addDays(start, -data.days) && before.length > 0 && !data.isCut;
  const change = count - before.length;
  const compared = canCompare
    ? change
      ? `${Math.abs(change)} ${change > 0 ? 'more' : 'fewer'} than the ${data.days} days before`
      : `Same as the ${data.days} days before`
    : `Counting since ${dayText(data.since)}`;
  const readers = visits.filter(openedDocument).length;
  const contacts = visits.filter(gotInTouch).length;
  const share = ({ count: part }) => `${percent(part, count)}% of visits`;
  const list = (valuesOf) => ranking(visits, valuesOf);

  return [
    h(
      'div',
      { class: 'vtiles wide' },
      tile('Visits', count.toLocaleString('en'), compared),
      tile('Typical stay', duration(median(visits.map(({ seconds }) => seconds))), 'Half stay longer, half shorter'),
      tile('Read your resume or letter', `${percent(readers, count)}%`, plural(readers, 'visit')),
      tile('Went for your contact details', `${percent(contacts, count)}%`, plural(contacts, 'visit')),
    ),
    overTime(visits, data),
    standsOut(visits),
    switchPart(
      'Where they are',
      '',
      {
        Countries: list((visit) => countryName(visit.country)),
        Cities: list((visit) => visit.city && `${visit.city}, ${countryName(visit.country)}`),
      },
      { note: share },
    ),
    part('How they found you', '', bars(list(sourceName), { note: share })),
    part('How long they stay', '', bars(stays(visits), { note: share, isRanked: false })),
    part(
      'What they look at',
      'Average time per visit on each part of the page.',
      bars(sectionTimes(visits), { show: duration }),
    ),
    part(
      'What they do',
      '',
      bars(
        list(({ actions }) => actions.map(actionName)),
        { note: share },
      ),
    ),
    part(
      'Which pages they open',
      '',
      bars(
        list(({ pages, places }) => [
          ...(pages.includes('home') ? places.map(placeName) : []),
          ...pages.map(pageName).filter(Boolean),
        ]),
        { note: share },
      ),
    ),
    switchPart(
      'What they use',
      '',
      { Devices: list(({ device }) => device), Browsers: list(({ browser }) => browser) },
      { note: share },
    ),
    part(
      'Languages',
      'The language their browser is set to.',
      bars(
        list((visit) => languageName(visit.language)),
        { note: share },
      ),
    ),
    latest(visits),
    h(
      'p',
      { class: 'quiet wide' },
      NOTES,
      scanners > 0 &&
        ` Left out in this period: ${plural(scanners, 'automatic open')}, mostly email systems checking links.`,
      data.isCut && ' There were too many visits to load them all, so the oldest are missing.',
    ),
  ];
}

export function showInsights(main, { section }) {
  const body = h('div', { class: 'visits' });
  const draw = () => body.replaceChildren(...report(shown.data).filter(Boolean));

  let latestLoad = 0;
  async function load() {
    const isCurrent = (
      (mine) => () =>
        mine === latestLoad
    )(++latestLoad);
    body.classList.add('loading');
    if (!shown.data) body.replaceChildren(h('p', { class: 'quiet' }, 'Loading'));
    try {
      const data = session.isPractice ? sampleVisits(shown.days) : await privateApi(`insights?days=${shown.days}`);
      if (!isCurrent()) return;
      shown.data = data;
      draw();
    } catch (e) {
      if (!isCurrent()) return;
      shown.data = null;
      body.replaceChildren(
        h(
          'p',
          { class: 'vempty' },
          `Couldn't load your visitors: ${e.message} `,
          button('Try again', load, { class: 'soft sm' }),
        ),
      );
    } finally {
      if (isCurrent()) body.classList.remove('loading');
    }
  }

  const periods = h(
    'div',
    { class: 'seg small', role: 'group', 'aria-label': 'Period' },
    PERIODS.map(([days, name]) =>
      h(
        'button',
        {
          type: 'button',
          'aria-pressed': days === shown.days,
          onclick(e) {
            shown.days = days;
            for (const node of periods.children) node.setAttribute('aria-pressed', node === e.currentTarget);
            load();
          },
        },
        name,
      ),
    ),
  );
  const places = [[ALL, 'All pages'], ...itemsOf(SECTIONS.places).map(({ slug }) => [slug || '', placeName(slug)])];
  const picker = h(
    'select',
    {
      'aria-label': 'Page',
      onchange() {
        shown.place = picker.value;
        if (shown.data) draw();
      },
    },
    places.map(([value, name]) => h('option', { value, selected: value === shown.place }, name)),
  );
  main.append(heading(section.label, section.help), h('div', { class: 'vfilters' }, periods, picker), body);
  load();
}
