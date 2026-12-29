// The menu: a sidebar that folds to icons on computers, and a panel above the tab bar on phones.
import { $, $$ } from '../../js/core/dom.js';
import { listAllChanges } from './changes.js';
import { GROUP_ICONS, SECTIONS } from './schema.js';
import { itemsOf } from './store.js';
import { h, iconNode, plural } from './ui.js';

const SMALL_KEY = 'adminMenu'; // index.html looks for it too
const CLOSED_KEY = 'adminClosedGroups';
const EDGE = 40; // pixels of the menu to show past the open page
const root = document.documentElement;
const closedGroups = new Set(JSON.parse(localStorage.getItem(CLOSED_KEY) || '[]'));
let shownSection = null;

/** Sections in the order of schema.js, as [group name, sections]. */
const GROUPS = Object.entries(Object.groupBy(Object.values(SECTIONS), ({ group }) => group));

// ---------- groups ----------
function setGroup(name, isOpen) {
  if (isOpen) closedGroups.delete(name);
  else closedGroups.add(name);
  localStorage.setItem(CLOSED_KEY, JSON.stringify([...closedGroups]));
}

const changeBadge = (count) =>
  h('i', { class: 'chg', title: `${plural(count, 'change')} not published` }, h('span', {}, count));

function link(section, active, changed) {
  const props = {
    href: `#/${section.key}`,
    title: isMenuSmall() ? section.label : null,
    'aria-current': section === active ? 'page' : null,
  };
  const badge = changed ? changeBadge(changed) : section.view === 'list' && h('em', {}, itemsOf(section).length);
  return h('a', props, iconNode(section.key), h('span', {}, section.label), badge);
}

export function drawMenu(active) {
  if (active !== shownSection) setGroup(active.group, true); // never hide the page that was just opened
  shownSection = active;
  const changes = listAllChanges();
  const countOf = (section) => changes.filter((change) => change.section === section).length;

  const nodes = GROUPS.map(([name, sections]) => {
    const links = h(
      'div',
      { class: 'links' },
      sections.map((section) => link(section, active, countOf(section))),
    );
    if (!name) return h('div', { class: 'group' }, links);
    const changed = sections.reduce((sum, section) => sum + countOf(section), 0);
    const onclick = () => {
      const isOpen = closedGroups.has(name);
      setGroup(name, isOpen);
      box.classList.toggle('closed', !isOpen);
      title.setAttribute('aria-expanded', isOpen);
    };
    const title = h(
      'button',
      { type: 'button', class: 'gt', 'aria-expanded': !closedGroups.has(name), onclick },
      iconNode(GROUP_ICONS[name]),
      h('span', {}, name),
      changed > 0 && changeBadge(changed),
      iconNode('down'),
    );
    const box = h(
      'div',
      { class: closedGroups.has(name) ? 'group closed' : 'group' },
      title,
      h('div', { class: 'fold' }, links),
    );
    return box;
  });
  const menu = $('#nav');
  const { scrollTop } = menu;
  menu.replaceChildren(...nodes);
  menu.scrollTop = scrollTop;
  // Not scrollIntoView: on phones that also moves the page, as the closed panel is below the screen.
  const current = $('[aria-current]', menu)?.getBoundingClientRect();
  const { top, bottom } = menu.getBoundingClientRect();
  if (current?.top < top) menu.scrollTop -= top - current.top + EDGE;
  else if (current?.bottom > bottom) menu.scrollTop += current.bottom - bottom + EDGE;

  // On phones, the menu tab stands for every page that has no tab of its own.
  const tabs = $$('#tabs a');
  const tab = tabs.find((node) => node.hash === `#/${active.key}`) || $('#menuTab');
  for (const node of [...tabs, $('#menuTab')])
    if (node === tab) node.setAttribute('aria-current', 'page');
    else node.removeAttribute('aria-current');
}

// ---------- sidebar and phone panel ----------
export const isMenuSmall = () => root.dataset.menu === 'small';

export function toggleSidebar() {
  root.dataset.menu = isMenuSmall() ? 'full' : 'small';
  localStorage.setItem(SMALL_KEY, root.dataset.menu);
  $('#menu').setAttribute('aria-expanded', !isMenuSmall());
  if (shownSection) drawMenu(shownSection);
}

function toggleMenuPanel(isOpen) {
  $('#app').classList.toggle('menu-on', isOpen);
  $('#menuTab').setAttribute('aria-expanded', isOpen);
}
export const closeMenuPanel = () => toggleMenuPanel(false);

export function setUpMenu() {
  $('#menu').onclick = toggleSidebar;
  $('#menu').setAttribute('aria-expanded', !isMenuSmall());
  $('#menuTab').onclick = () => toggleMenuPanel(!$('#app').classList.contains('menu-on'));
  $('#shade').onclick = closeMenuPanel;
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeMenuPanel();
  });
}
