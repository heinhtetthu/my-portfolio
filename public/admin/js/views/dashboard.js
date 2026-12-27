// The start screen: search, unpublished changes, things worth fixing, skills at a glance, and earlier versions.
import { SKILL_GROUPS, SKILL_LEVELS } from '../../../js/core/choices.js';
import { deployStatus, fileHistory } from '../api.js';
import { listAllChanges } from '../changes.js';
import { openFiltered, openScreen } from '../nav.js';
import { currentPlace } from '../preview.js';
import { openPublishSheet } from '../publish.js';
import { SECTIONS } from '../schema.js';
import { CONTENT_PATH, session } from '../session.js';
import { fetchContent, itemsOf, replaceContent, store, titleOf } from '../store.js';
import { button, h, iconNode, plural, toast } from '../ui.js';

const VERSIONS_SHOWN = 7;
const LEVELS = Object.entries(SKILL_LEVELS).reverse();

const part = (title, ...children) => h('section', {}, h('h2', {}, title), ...children);

function timeAgo(date) {
  const minutes = Math.round((Date.now() - new Date(date)) / 60000);
  const format = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  if (minutes < 60) return format.format(-minutes, 'minute');
  if (minutes < 24 * 60) return format.format(-Math.round(minutes / 60), 'hour');
  return format.format(-Math.round(minutes / (24 * 60)), 'day');
}

function greeting() {
  const hour = new Date().getHours();
  const time = hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening';
  return h(
    'header',
    { class: 'hello' },
    h('h1', {}, `Good ${time}, ${store.data.profile.nickname}`),
    button('What do you want to change?', () => dispatchEvent(new Event('admin:search')), {
      class: 'bigfind',
      icon: 'search',
    }),
    h('p', {}, 'You can also open the preview and click any text on the page to edit it.'),
  );
}

function draftNote() {
  const count = listAllChanges().length;
  if (!count) return null;
  return h(
    'section',
    { class: 'draft' },
    h('span', {}, h('b', {}, plural(count, 'change')), ' not published yet'),
    button('Review and publish', openPublishSheet, { class: 'pri' }),
  );
}

/** Problems found by the `checks` in schema.js. One item opens straight away, more open as a filtered list. */
function toDo() {
  const problems = Object.values(SECTIONS).flatMap((section) =>
    (section.checks || []).map((check) => ({
      section,
      check,
      indexes: itemsOf(section).flatMap((item, i) => (check.test(item) ? [i] : [])),
    })),
  );
  const row = ({ section, check, indexes }) => {
    const [first, ...others] = indexes;
    const open = () => (others.length ? openFiltered(section.key, { check }) : openScreen(section.key, first));
    const name = others.length ? plural(indexes.length, section.itemName) : titleOf(section, itemsOf(section)[first]);
    return h(
      'li',
      {},
      h(
        'button',
        { type: 'button', onclick: open },
        iconNode(section.key),
        h('span', {}, h('b', {}, name), others.length ? ` ${check.problem}` : ` ${aboutOne(check.problem)}`),
        iconNode('next'),
      ),
    );
  };
  const found = problems.filter(({ indexes }) => indexes.length);
  if (!found.length)
    return part(
      'Everything looks complete',
      h('p', { class: 'quiet' }, 'No missing details, broken keywords or empty cards.'),
    );
  return part('Worth a look', h('ul', { class: 'todo' }, found.map(row)));
}

/** The problems are written for several items: "have no proof". For one item: "has no proof". */
const aboutOne = (problem) =>
  problem
    .replace(/^(still )?have /, '$1has ')
    .replace(/^don't /, "doesn't ")
    .replace('use them', 'use it');

function skillSpread() {
  const skills = itemsOf(SECTIONS.skills);
  const groups = Object.entries(SKILL_GROUPS).map(([key, name]) => ({
    key,
    name,
    levels: skills.filter((skill) => skill.group === key).map((skill) => String(skill.level)),
  }));
  const most = Math.max(...groups.map(({ levels }) => levels.length), 1);
  const bar = ({ key, name, levels }) => {
    const pieces = LEVELS.map(([level]) => {
      const count = levels.filter((other) => other === level).length;
      return count > 0 && h('i', { class: `level${level}`, style: `flex: ${count}` });
    });
    return h(
      'button',
      { type: 'button', onclick: () => openFiltered('skills', { group: key }) },
      h('span', {}, name),
      h('i', { class: 'meter', style: `width: ${(levels.length / most) * 100}%` }, pieces),
      h('em', {}, levels.length),
    );
  };
  const legend = LEVELS.map(([level, name]) => h('span', {}, h('i', { class: `level${level}` }), name));
  return part('Your skills', h('div', { class: 'spread' }, groups.map(bar)), h('p', { class: 'key' }, legend));
}

function countryPages() {
  const card = ({ slug, name, phoneDisplay }, index) => {
    const show = (e) => {
      dispatchEvent(new CustomEvent('admin:place', { detail: slug || '' }));
      for (const other of box.children) other.classList.toggle('on', other.contains(e.currentTarget));
    };
    return h(
      'div',
      { class: (slug || '') === currentPlace() ? 'plc on' : 'plc' },
      h(
        'button',
        { type: 'button', onclick: show },
        h('b', {}, slug ? name : 'Main site'),
        h('small', {}, phoneDisplay || store.data.profile.phoneDisplay),
      ),
      button('Edit', () => openScreen('places', index), { class: 'soft sm' }),
    );
  };
  const box = h('div', { class: 'places' }, itemsOf(SECTIONS.places).map(card));
  return part('Country pages', box);
}

function deployNote({ isDone, isOk, url, date }) {
  const state = isDone ? (isOk ? 'ok' : 'bad') : 'run';
  const text = {
    ok: `Live site updated ${timeAgo(date)}`,
    bad: 'The last build failed. ',
    run: 'The site is updating now',
  };
  return [
    h('i', { class: `dot ${state}` }),
    text[state],
    ...(state === 'bad' ? [h('a', { href: url, target: '_blank', rel: 'noopener' }, 'See why')] : []),
  ];
}

async function bringBack(version) {
  try {
    const { text } = await fetchContent(version);
    replaceContent('Bring back an earlier version', JSON.parse(text));
    toast('Loaded as a draft. Check the preview, then publish if you want it.', {
      action: 'Undo',
      onAction: () => dispatchEvent(new Event('admin:undo')),
      duration: 9000,
    });
  } catch (e) {
    toast(`Couldn't load that version: ${e.message}`);
  }
}

function earlierVersions() {
  const note = h('p', { class: 'quiet' });
  const list = h('ul', { class: 'past' });
  const say = (text) => list.replaceChildren(h('li', { class: 'quiet' }, text));
  const row = ({ version, date, message }, i) =>
    h(
      'li',
      {},
      h('span', {}, h('b', {}, i ? timeAgo(date) : 'Now live'), h('small', {}, message)),
      i > 0 && button('Bring back', () => bringBack(version), { class: 'soft sm', icon: 'history' }),
    );
  if (session.isPractice) say('Earlier versions show here when you sign in.');
  else {
    say('Loading');
    deployStatus().then((status) => status && note.replaceChildren(...deployNote(status)));
    fileHistory(CONTENT_PATH, VERSIONS_SHOWN).then(
      (versions) => list.replaceChildren(...versions.map(row)),
      () => say("Couldn't load earlier versions."),
    );
  }
  return part('Earlier versions', note, list);
}

export function showDashboard(main) {
  main.append(
    h(
      'div',
      { class: 'dash' },
      greeting(),
      draftNote(),
      h('div', {}, toDo(), countryPages()),
      h('div', {}, skillSpread(), earlierVersions()),
    ),
  );
}
