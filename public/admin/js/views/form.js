// Edits one item of a list, or a single record such as the profile.
import { $, $$ } from '../../../js/core/dom.js';
import { field } from '../fields.js';
import { deleteItem, duplicateItem } from '../item-actions.js';
import { openScreen } from '../nav.js';
import { showEdit } from '../preview.js';
import { edit, itemsOf, titleOf, valueAt } from '../store.js';
import { button, fitHeight, h, heading, iconButton } from '../ui.js';

/** Which text of a list was edited, so that the preview can swap just that one. */
function changedText(before, after) {
  if (!Array.isArray(before) || !Array.isArray(after) || before.length !== after.length) return [before, after];
  const i = after.findIndex((value, n) => value !== before[n]);
  return [before[i], after[i]];
}

function stepper(section, index) {
  const count = itemsOf(section).length;
  const open = (step) => () => openScreen(section.key, (index + step + count) % count);
  return h(
    'nav',
    { class: 'crumb' },
    button(section.label, () => openScreen(section.key), { class: 'soft', icon: 'back' }),
    h('span', { class: 'count' }, `${index + 1} of ${count}`),
    iconButton('Previous', 'back', open(-1)),
    iconButton('Next', 'next', open(1)),
  );
}

/** One part of a long form. */
function formPart(label, isOpen, fields) {
  const part = h('details', { open: isOpen }, h('summary', {}, label), h('div', {}, fields));
  // A closed part has no height to measure, so do it when it opens.
  part.addEventListener('toggle', () => $$('textarea', part).forEach(fitHeight));
  return part;
}

export function showForm(main, { section, index }) {
  const isList = section.view === 'list';
  const recordIn = (data) => (isList ? itemsOf(section, data)[index] : valueAt(section.path, data));
  const record = recordIn();
  const head = heading(titleOf(section, record), isList ? '' : section.help);

  const save = (key, value) => {
    const before = recordIn()[key];
    const label = `Edit ${titleOf(section, recordIn()).slice(0, 40)}`;
    edit(label, (data) => (recordIn(data)[key] = value), `${section.key}/${index}/${key}`);
    showEdit(...changedText(before, value));
    $('h1', head).textContent = titleOf(section, recordIn());
  };
  const fieldOf = (definition) => field(definition, record, save);
  const fields = section.fieldGroups
    ? section.fieldGroups.map(({ label, keys }, i) =>
        formPart(label, i === 0, section.fields.filter(({ key }) => keys.includes(key)).map(fieldOf)),
      )
    : section.fields.map(fieldOf);

  if (isList) main.append(stepper(section, index));
  main.append(head, h('div', { class: 'form' }, fields));
  if (!isList) return;
  const duplicate = () => {
    duplicateItem(section, index);
    openScreen(section.key, index + 1);
  };
  const remove = () => {
    openScreen(section.key);
    deleteItem(section, index);
  };
  main.append(
    h(
      'footer',
      { class: 'foot' },
      button('Duplicate', duplicate, { class: 'soft', icon: 'copy' }),
      button('Delete', remove, { class: 'soft del', icon: 'trash' }),
    ),
  );
  const firstInput = $('.form input', main);
  if (firstInput && !firstInput.value) firstInput.focus({ preventScroll: true }); // a new item: start typing
}
