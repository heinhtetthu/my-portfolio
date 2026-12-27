// Ctrl K: find any text on the site, open any screen, or run a command.
import { $$ } from '../../js/core/dom.js';
import { addItem } from './item-actions.js';
import { openScreen } from './nav.js';
import { SECTIONS } from './schema.js';
import { itemsOf, titleOf, valueAt } from './store.js';
import { h, iconNode, normalise, openDialog, searchText, textsIn } from './ui.js';

const MAX_RESULTS = 40;
const SNIPPET_BEFORE = 24;
const SNIPPET_LENGTH = 90;

/** Entries are { icon, label, tag, run, search, rank, texts }. Entries of the same match go by rank. */
function siteEntries() {
  return Object.values(SECTIONS).flatMap((section) => {
    const { key, label, help = '' } = section;
    const screen = {
      icon: key,
      label,
      tag: 'Open',
      search: normalise(`${label} ${help}`),
      rank: 1,
      run: () => openScreen(key),
    };
    const item = (name, value, index) => ({
      icon: key,
      label: name,
      tag: label,
      search: `${normalise(name)} ${searchText(value)}`,
      rank: 0,
      texts: textsIn(value),
      run: () => openScreen(key, index),
    });
    if (section.view === 'object') {
      const record = valueAt(section.path);
      return [screen, ...section.fields.map((field) => item(field.label, record[field.key], -1))];
    }
    return [screen, ...itemsOf(section).map((value, i) => item(titleOf(section, value), value, i))];
  });
}

const commandEntry = ({ words = '', shortcut = '', ...command }) => ({
  ...command,
  tag: shortcut,
  search: normalise(`${command.label} ${words}`),
  rank: 1.5,
});

function scoreOf(entry, query) {
  const label = normalise(entry.label);
  if (label === query) return entry.rank + 9;
  if (label.startsWith(query)) return entry.rank + 6;
  return entry.rank + (query.split(' ').every((word) => label.includes(word)) ? 4 : 0);
}

/** The part of an entry's text around the words searched for. */
function snippetOf({ texts = [], label }, query) {
  const text = texts.find((candidate) => normalise(candidate).includes(query));
  if (!query || !text || normalise(text) === normalise(label)) return '';
  const start = Math.max(0, text.toLowerCase().indexOf(query) - SNIPPET_BEFORE);
  return (start ? '…' : '') + text.slice(start, start + SNIPPET_LENGTH);
}

/** commands: [{ icon, label, run, words (more to search on), shortcut }]. */
export function openPalette(commands) {
  const entries = [...commands.map(commandEntry), ...siteEntries()];
  const input = h('input', {
    type: 'text',
    placeholder: 'Search your site, or type what you want to do',
    'aria-label': 'Search',
    autocomplete: 'off',
  });
  const list = h('div', { class: 'plist', role: 'listbox' });
  const dialog = openDialog('pal', h('label', { class: 'pin2' }, iconNode('search'), input), list);
  let selected = 0;

  const select = (index) => {
    selected = index;
    $$('button', list).forEach((option, i) => option.setAttribute('aria-selected', i === selected));
  };
  const optionButton = ({ icon, label, tag, run }, snippet) =>
    h(
      'button',
      {
        type: 'button',
        role: 'option',
        tabindex: -1,
        onclick() {
          dialog.close();
          run();
        },
        onpointermove: (e) => select($$('button', list).indexOf(e.currentTarget)),
      },
      iconNode(icon),
      h('span', {}, h('b', {}, label), snippet && h('small', {}, snippet)),
      h('em', {}, tag),
    );

  function drawNothingFound() {
    const text = input.value.trim();
    const options = [SECTIONS.skills, SECTIONS.certs, SECTIONS.more].map((section) =>
      optionButton({ icon: 'plus', label: `A new ${section.itemName}`, tag: '', run: () => addItem(section, text) }),
    );
    list.replaceChildren(h('p', { class: 'quiet' }, `Nothing on the site mentions "${text}". Add it as:`), ...options);
  }
  function draw() {
    const query = normalise(input.value);
    const words = query.split(' ');
    const found = query
      ? entries
          .filter((entry) => words.every((word) => entry.search.includes(word)))
          .sort((a, b) => scoreOf(b, query) - scoreOf(a, query))
      : entries.filter((entry) => entry.rank);
    if (found.length)
      list.replaceChildren(...found.slice(0, MAX_RESULTS).map((entry) => optionButton(entry, snippetOf(entry, query))));
    else drawNothingFound();
    select(0);
  }

  input.oninput = draw;
  input.onkeydown = (e) => {
    const options = $$('button', list);
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (step) {
      e.preventDefault();
      select((selected + step + options.length) % options.length);
      options[selected].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      options[selected]?.click();
    }
  };
  draw();
  input.focus();
}
