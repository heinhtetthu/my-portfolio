// Add, delete, copy and move list items. Every one can be undone.
import { openScreen } from './nav.js';
import { edit, itemsOf, nameKeyOf, store, titleOf } from './store.js';
import { clone, toast } from './ui.js';

/** Certificates are kept newest first, the other lists grow at the end. */
export function addItem(section, name = '') {
  const item = { ...clone(section.blank), ...(name && { [nameKeyOf(section)]: name }) };
  const index = section.key === 'certs' ? 0 : itemsOf(section).length;
  edit(`Add ${section.itemName}`, (data) => itemsOf(section, data).splice(index, 0, item));
  openScreen(section.key, index);
}

export function deleteItem(section, index) {
  const title = titleOf(section, itemsOf(section)[index]);
  edit(`Delete ${title}`, (data) => itemsOf(section, data).splice(index, 1));
  toast(`Deleted ${title.length > 50 ? `${title.slice(0, 50)}…` : title}`, {
    action: 'Undo',
    onAction: () => dispatchEvent(new Event('admin:undo')),
    duration: 7000,
  });
}

export function duplicateItem(section, index) {
  const item = itemsOf(section, store.data)[index];
  edit(`Duplicate ${titleOf(section, item)}`, (data) => itemsOf(section, data).splice(index + 1, 0, clone(item)));
}

export function moveItem(section, from, to) {
  edit(`Move ${titleOf(section, itemsOf(section)[from])}`, (data) => {
    const items = itemsOf(section, data);
    items.splice(to, 0, ...items.splice(from, 1));
  });
}
