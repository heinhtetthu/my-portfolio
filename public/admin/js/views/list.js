// A list of items: quick add, search, filters, drag to reorder. Some lists have an extra tool, see EXTRAS.
import { $$, press } from '../../../js/core/dom.js';
import { addItem, deleteItem, duplicateItem, moveItem } from '../item-actions.js';
import { openScreen, takeFilter } from '../nav.js';
import { itemsOf, titleOf } from '../store.js';
import { button, h, heading, iconButton, iconNode, normalise, searchText, sortable } from '../ui.js';
import { drawBoard } from './board.js';
import { drawTester } from './tester.js';
import { drawTimeline } from './timeline.js';

/** Tools above a list, by the `extra` of a section in schema.js. 'board' is a second way to see the list. */
const EXTRAS = { timeline: drawTimeline, tester: drawTester };
const SEARCH_FROM = 7; // shorter lists need no search box

/** What each list was last searched and filtered by: { search, group, check, isBoard }. */
const views = {};
const EVERYTHING = { search: '', group: '', check: null };

const withArticle = (name) => `${/^[aeio]/.test(name) ? 'an' : 'a'} ${name}`;

function boardSwitch(view, refresh) {
  const choice = (isBoard, icon, label) =>
    button(
      label,
      () => {
        view.isBoard = isBoard;
        refresh();
      },
      { icon, 'aria-pressed': view.isBoard === isBoard },
    );
  return h('div', { class: 'seg small' }, choice(true, 'board', 'Board'), choice(false, 'list', 'List'));
}

function quickAdd(section) {
  const input = h('input', {
    placeholder: `Add ${withArticle(section.itemName)}`,
    'aria-label': `Name of the new ${section.itemName}`,
    enterkeyhint: 'done',
  });
  const onsubmit = (e) => {
    e.preventDefault();
    addItem(section, input.value.trim());
  };
  return h(
    'form',
    { class: 'quick', onsubmit },
    input,
    h('button', { type: 'submit', class: 'pri' }, iconNode('plus'), 'Add'),
  );
}

/** Buttons that filter by group, with how many items each has. */
function groupFilter({ key, options }, items, view, draw) {
  const choice = ([group, label]) => {
    const count = group ? items.filter((item) => String(item[key]) === group).length : items.length;
    if (!count) return null;
    const onclick = (e) => {
      view.group = group;
      press($$('button', box), e.currentTarget);
      draw();
    };
    return h('button', { type: 'button', 'aria-pressed': view.group === group, onclick }, label, h('em', {}, count));
  };
  const box = h('div', { class: 'facets' }, [['', 'All'], ...options].map(choice));
  return box;
}

function row(section, item, index, canMove) {
  const title = titleOf(section, item);
  const subtitle = section.subtitle?.(item);
  const moveByKey = (e) => {
    const to = index + ({ ArrowUp: -1, ArrowDown: 1 }[e.key] ?? NaN);
    if (!itemsOf(section)[to]) return;
    e.preventDefault();
    moveItem(section, index, to);
    $$('.list .grip')[to]?.focus();
  };
  const gripProps = {
    type: 'button',
    class: 'grip',
    'aria-label': `Move ${title}. Use the up and down arrow keys.`,
    onkeydown: moveByKey,
  };
  const hasPicture = section.fields.some((field) => field.type === 'image') && item.icon;
  return h(
    'li',
    { class: 'row' },
    canMove && h('button', gripProps, iconNode('grip')),
    hasPicture && h('img', { src: `/${item.icon}`, alt: '' }),
    h(
      'button',
      { type: 'button', class: 'rt', 'data-drag': canMove, onclick: () => openScreen(section.key, index) },
      h('b', {}, title),
      subtitle && h('span', {}, subtitle),
    ),
    h(
      'div',
      { class: 'ra' },
      iconButton('Duplicate', 'copy', () => duplicateItem(section, index)),
      iconButton('Delete', 'trash', () => deleteItem(section, index), 'del'),
    ),
  );
}

export function showList(main, { section, refresh }) {
  const view = (views[section.key] ||= { ...EVERYTHING, isBoard: section.extra === 'board' });
  const given = takeFilter();
  if (given) Object.assign(view, EVERYTHING, { isBoard: Boolean(given.group) && section.extra === 'board' }, given);
  const items = itemsOf(section);
  const box = h('div');

  /** Items that fit the search and filters, as [item, index in the whole list]. */
  const findItems = () => {
    const words = normalise(view.search).split(' ');
    return items
      .map((item, i) => [item, i])
      .filter(([item]) => !view.group || String(item[section.filterBy.key]) === view.group)
      .filter(([item]) => !view.check || view.check.test(item))
      .filter(([item]) => words.every((word) => searchText(item).includes(word)));
  };
  const emptyText = () => {
    if (!items.length) return `No ${section.label.toLowerCase()} yet. Type a name above to add the first one.`;
    return view.check ? 'All fixed. Nothing left here.' : 'No match. Try fewer words.';
  };
  const draw = () => {
    const found = findItems();
    if (!found.length) {
      box.replaceChildren(h('p', { class: 'empty' }, emptyText()));
      return;
    }
    if (view.isBoard) {
      box.replaceChildren(drawBoard(section, found));
      return;
    }
    const canMove = found.length === items.length; // in a filtered list, places would be misleading
    const list = h(
      'ul',
      { class: 'list' },
      found.map(([item, i]) => row(section, item, i, canMove)),
    );
    box.replaceChildren(list);
    if (canMove)
      sortable(list, {
        list: '.list',
        item: '.row',
        onDrop: ({ fromIndex, toIndex }) => moveItem(section, fromIndex, toIndex),
      });
  };

  const onsearch = (e) => {
    view.search = e.target.value;
    draw();
  };
  const search = h('input', {
    type: 'search',
    placeholder: 'Search',
    'aria-label': 'Search this list',
    value: view.search,
    oninput: onsearch,
  });
  const showAll = () => {
    view.check = null;
    refresh();
  };
  const extra = EXTRAS[section.extra]?.(section);
  main.append(
    heading(section.label, section.help, section.extra === 'board' && boardSwitch(view, refresh)),
    ...(extra ? [extra] : []),
    h('div', { class: 'bar' }, quickAdd(section), items.length >= SEARCH_FROM && search),
    ...(section.filterBy ? [groupFilter(section.filterBy, items, view, draw)] : []),
    ...(view.check
      ? [
          h(
            'div',
            { class: 'only' },
            h('span', {}, `Showing ${section.label.toLowerCase()} that ${view.check.problem}`),
            button('Show all', showAll, { class: 'soft sm' }),
          ),
        ]
      : []),
    box,
  );
  draw();
}
