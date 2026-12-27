// Edits an array of content.json: search, add, edit, reorder, duplicate and delete.
import { $, $$, esc } from '../../../js/core/dom.js';
import { formHtml, wireForm } from '../fields.js';
import { contentChanged, valueAt } from '../store.js';
import { heading } from '../ui.js';

const SEARCH_FROM = 9; // items before a list gets a search box

const summary = (section, item) => {
  const subtitle = section.subtitle?.(item);
  return `<b>${esc(section.title(item) || '(empty)')}</b>${subtitle ? `<span>${esc(subtitle)}</span>` : ''}`;
};

/** `state` ({ openItem, filter }) survives a redraw. `refresh` draws the menu and this screen again. */
export function showList(main, { section, state, refresh }) {
  const items = valueAt(section.path);
  const matches = (item) =>
    `${section.title(item)} ${section.subtitle?.(item) || ''}`.toLowerCase().includes(state.filter.toLowerCase());
  const itemHtml = (item, i) => {
    const isOpen = i === state.openItem;
    return `<div class="item${isOpen ? ' open' : ''}" data-i="${i}">
        <span class="n">${i + 1}</span><div class="t">${summary(section, item)}</div>
        <div class="b">
          <button type="button" data-a="up" aria-label="Move up" ${i ? '' : 'disabled'}>&uarr;</button>
          <button type="button" data-a="down" aria-label="Move down" ${i < items.length - 1 ? '' : 'disabled'}>&darr;</button>
          <button type="button" data-a="toggle">${isOpen ? 'Close' : 'Edit'}</button>
          <button type="button" data-a="remove" class="danger" aria-label="Delete">Delete</button>
        </div>
      </div>${isOpen ? formFor(item) : ''}`;
  };
  const formFor = (item) => `<div class="form" id="itF">${formHtml(section.fields, item)}
      <div class="foot"><button type="button" class="pri" id="done">Done</button><button type="button" class="ghost" id="dup">Duplicate</button></div>
    </div>`;

  const search =
    items.length < SEARCH_FROM
      ? ''
      : `<input type="search" id="flt" placeholder="Search" value="${esc(state.filter)}">`;
  const list = items.map((item, i) => (matches(item) ? itemHtml(item, i) : '')).join('');
  main.innerHTML = `${heading(section.label, section.help, `${search}<button type="button" class="pri" id="add">Add new</button>`)}
    <div class="list" id="list">${list || '<p class="empty">Nothing here yet.</p>'}</div>`;

  const open = (index) => {
    state.openItem = index;
    refresh();
  };
  /** Change the array, then open item `index` (-1 for none). */
  const change = (edit, index) => {
    edit();
    contentChanged();
    open(index);
  };
  const swap = (i, j) => () => ([items[i], items[j]] = [items[j], items[i]]);
  const actions = {
    toggle: (i) => open(state.openItem === i ? -1 : i),
    up: (i) => change(swap(i, i - 1), state.openItem === i ? i - 1 : state.openItem),
    down: (i) => change(swap(i, i + 1), state.openItem === i ? i + 1 : state.openItem),
    remove: (i) => {
      if (confirm(`Delete "${section.title(items[i]).slice(0, 60)}"?`)) change(() => items.splice(i, 1), -1);
    },
  };
  for (const node of $$('.item', main)) {
    const index = +node.dataset.i;
    $('.t', node).onclick = () => actions.toggle(index);
    $$('[data-a]', node).forEach((button) => (button.onclick = () => actions[button.dataset.a](index)));
  }

  if (search) {
    $('#flt').oninput = ({ target }) => {
      const cursor = target.selectionStart;
      state.filter = target.value;
      refresh();
      $('#flt').focus();
      $('#flt').setSelectionRange(cursor, cursor);
    };
  }
  $('#add').onclick = () => {
    state.filter = '';
    change(() => items.push(structuredClone(section.blank)), items.length);
    $('#itF').scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const form = $('#itF');
  if (!form) return;
  const index = state.openItem;
  wireForm(form, section.fields, (values) => {
    Object.assign(items[index], values);
    contentChanged();
    $(`.item[data-i="${index}"] .t`, main).innerHTML = summary(section, items[index]);
  });
  $('#done').onclick = () => open(-1);
  $('#dup').onclick = () => change(() => items.splice(index + 1, 0, structuredClone(items[index])), index + 1);
}
