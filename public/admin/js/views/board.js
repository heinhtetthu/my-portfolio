// Skills in three columns, by how often Allen uses them. Drag a card, or press Alt and an arrow key, to move it.
import { $ } from '../../../js/core/dom.js';
import { SKILL_GROUPS, SKILL_LEVELS } from '../../../js/core/choices.js';
import { openScreen } from '../nav.js';
import { edit, itemsOf, titleOf } from '../store.js';
import { h, sortable } from '../ui.js';

const LEVELS_HIGH_TO_LOW = Object.keys(SKILL_LEVELS)
  .map(Number)
  .sort((a, b) => b - a);

const setLevel = (section, index, level) =>
  edit(`Move skill to ${SKILL_LEVELS[level]}`, (data) => (itemsOf(section, data)[index].level = level));

/** Give one column a new order. Its cards share out the places they already had, so other skills stay put. */
const reorder = (section, indexes) =>
  edit('Reorder skills', (data) => {
    const items = itemsOf(section, data);
    const moved = indexes.map((index) => items[index]);
    [...indexes].sort((a, b) => a - b).forEach((place, i) => (items[place] = moved[i]));
  });

/** found: [item, index in the whole list] for each skill to show. */
export function drawBoard(section, found) {
  const card = ([item, index]) => {
    const moveByKey = (e) => {
      const level = item.level + ({ ArrowLeft: 1, ArrowRight: -1 }[e.key] ?? NaN);
      if (!e.altKey || !SKILL_LEVELS[level]) return;
      e.preventDefault();
      setLevel(section, index, level);
      $(`.kard[data-index="${index}"]`)?.focus();
    };
    const props = {
      type: 'button',
      class: 'kard',
      title: SKILL_GROUPS[item.group],
      'data-drag': true,
      'data-index': index,
      'data-group': item.group,
      onclick: () => openScreen(section.key, index),
      onkeydown: moveByKey,
    };
    return h('button', props, titleOf(section, item));
  };
  const column = (level) => {
    const cards = found.filter(([item]) => item.level === level).map(card);
    return h(
      'section',
      { class: 'col' },
      h('h2', {}, SKILL_LEVELS[level], h('em', {}, cards.length)),
      h('div', { class: 'cards', 'data-level': level }, cards),
    );
  };
  const board = h('div', { class: 'board' }, LEVELS_HIGH_TO_LOW.map(column));
  sortable(board, {
    list: '.cards',
    item: '.kard',
    onDrop({ item, fromList, toList }) {
      if (toList !== fromList) setLevel(section, +item.dataset.index, +toList.dataset.level);
      else
        reorder(
          section,
          [...toList.children].map((node) => +node.dataset.index),
        );
    },
  });
  return board;
}
