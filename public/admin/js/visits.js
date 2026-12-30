// Turns the views from /api/me/insights into the numbers on the Visitors screen. No drawing here.

const DAY = 24 * 60 * 60 * 1000;
const SCANNER_SECONDS = 3;

/** The day `count` days after (or before) a day like 2026-12-30. */
export const addDays = (day, count) => new Date(Date.parse(day) + count * DAY).toISOString().slice(0, 10);

/** Email systems open links to check them. They come from a data centre and leave at once. */
const isScanner = ({ isHosted, seconds, actions }) => isHosted && seconds < SCANNER_SECONDS && !actions.length;

/**
 * One visit is everything one device opened in one day, newest first.
 * { at, day, country, city, device, browser, language, source, tag, places, pages, seconds, sections, actions }
 */
export function visitsIn(views) {
  const groups = Map.groupBy(
    views.filter((view) => !isScanner(view)),
    ({ visitor, day }) => day + visitor,
  );
  return [...groups.values()]
    .map((group) => {
      const inOrder = group.toSorted((a, b) => a.at - b.at);
      const [first] = inOrder;
      const sections = {};
      for (const view of inOrder)
        for (const [name, seconds] of Object.entries(view.sections)) sections[name] = (sections[name] || 0) + seconds;
      return {
        ...first,
        source: inOrder.map(({ source }) => source).find((source) => source && source !== 'own-site') || '',
        tag: inOrder.map(({ tag }) => tag).find(Boolean) || '',
        places: [...new Set(inOrder.map(({ place }) => place))],
        pages: [...new Set(inOrder.map(({ page }) => page))],
        seconds: inOrder.reduce((sum, { seconds }) => sum + seconds, 0),
        actions: [...new Set(inOrder.flatMap(({ actions }) => actions))],
        sections,
      };
    })
    .sort((a, b) => b.at - a.at);
}

export const countScanners = (views) => views.filter(isScanner).length;

/** The most common values as [{ name, count }], biggest first. valuesOf(visit) gives one value or a list. */
export function ranking(visits, valuesOf) {
  const counts = new Map();
  for (const visit of visits)
    for (const value of [valuesOf(visit)].flat()) if (value) counts.set(value, (counts.get(value) || 0) + 1);
  return [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
}

export function median(numbers) {
  if (!numbers.length) return 0;
  const sorted = numbers.toSorted((a, b) => a - b);
  const middle = sorted.length >> 1;
  return sorted.length % 2 ? sorted[middle] : Math.round((sorted[middle - 1] + sorted[middle]) / 2);
}

export const openedDocument = ({ pages, actions }) =>
  pages.some((page) => page !== 'home') || actions.some((action) => /^(open|pdf)-/.test(action));
export const gotInTouch = ({ actions }) => actions.some((action) => ['email', 'phone', 'linkedin'].includes(action));

// ---------- names to show ----------
const COUNTRIES = new Intl.DisplayNames('en', { type: 'region' });
const LANGUAGES = new Intl.DisplayNames('en', { type: 'language' });
const nameFrom = (names, code) => {
  try {
    return names.of(code) || code;
  } catch {
    return code;
  }
};
export const countryName = (code) => (/^[A-Z]{2}$/.test(code) && code !== 'XX' ? nameFrom(COUNTRIES, code) : 'Unknown');
export const languageName = (code) => (code ? nameFrom(LANGUAGES, code) : 'Unknown');

const SOURCES = [
  ['LinkedIn', /(^|\.)linkedin\.|^lnkd\.in$|^com\.linkedin/],
  ['Google', /(^|\.)google\./],
  ['Bing', /(^|\.)bing\.com$/],
  ['GitHub', /(^|\.)github\.com$/],
  ['Facebook', /(^|\.)(facebook|fb)\.com$/],
  ['Instagram', /(^|\.)instagram\.com$/],
  ['X', /^(t\.co|x\.com)$/],
  ['Webmail', /^(mail|outlook)\.|(^|\.)(office|live)\.com$/],
];
export const NO_SOURCE = 'Direct (typed, email app or PDF)';
export function sourceName({ tag, source }) {
  if (tag) return `Link tagged "${tag}"`;
  if (!source) return NO_SOURCE;
  return SOURCES.find(([, pattern]) => pattern.test(source))?.[0] || source.replace(/^www\./, '');
}

const SECTION_NAMES = {
  top: 'Intro',
  numbers: 'In numbers',
  local: 'Hello (country pages)',
  skills: 'Skills',
  projects: 'Projects',
  apps: 'Apps',
  career: 'Career',
  certificates: 'Certificates',
  contact: 'Contact',
  documents: 'Resume and cover letter',
};
export const sectionName = (key) => SECTION_NAMES[key] || key;

const ACTION_NAMES = {
  'open-resume': 'Opened the resume',
  'open-cover-letter': 'Opened the cover letter',
  'pdf-resume': 'Downloaded the resume PDF',
  'pdf-cover-letter': 'Downloaded the cover letter PDF',
  email: 'Clicked or copied your email',
  phone: 'Clicked or copied your phone',
  linkedin: 'Clicked or copied your LinkedIn',
  chat: 'Asked the chat something',
};
export const actionName = (key) => ACTION_NAMES[key] || `Went to ${key}`;

const PAGE_NAMES = { resume: 'Resume page', 'cover-letter': 'Cover letter page' };
export const pageName = (page) => PAGE_NAMES[page];

export function duration(seconds) {
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes >= 60) return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
  return seconds % 60 ? `${minutes}m ${seconds % 60}s` : `${minutes}m`;
}

/** How long people stay, shortest first. */
const STAYS = [
  ['Under 10 seconds', 10],
  ['10 to 60 seconds', 60],
  ['1 to 3 minutes', 180],
  ['Over 3 minutes', Infinity],
];
export const stays = (visits) =>
  STAYS.map(([name, end], i) => ({
    name,
    count: visits.filter(({ seconds }) => seconds < end && seconds >= (STAYS[i - 1]?.[1] ?? 0)).length,
  }));

/** Average seconds per section, over the visits that opened a main page. */
export function sectionTimes(visits) {
  const onSite = visits.filter(({ sections }) => Object.keys(sections).length);
  const totals = new Map();
  for (const { sections } of onSite)
    for (const [name, seconds] of Object.entries(sections)) totals.set(name, (totals.get(name) || 0) + seconds);
  return [...totals]
    .map(([name, total]) => ({ name: sectionName(name), count: Math.round(total / onSite.length) }))
    .filter(({ count }) => count)
    .sort((a, b) => b.count - a.count);
}
