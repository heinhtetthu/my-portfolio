// Works out what changed since the last publish, item by item, and can put single changes back.
import { SECTIONS } from './schema.js';
import { edit, isDirty, itemsOf, store, titleOf, valueAt } from './store.js';
import { clone } from './ui.js';

/** An empty text and a missing one count as the same. */
const isSame = (a, b) => JSON.stringify(a ?? '') === JSON.stringify(b ?? '');

/** The text of a value: for a select its option, not the key it is stored as. */
const shown = (field, value) => field?.options?.find(([key]) => key === String(value ?? ''))?.[1] ?? value;

/** Fields that differ, as { key, label, before, after }. */
function changedFields(section, before, after) {
  const keys = new Set(section.fields.map((field) => field.key));
  if (section.view === 'list') [...Object.keys(before), ...Object.keys(after)].forEach((key) => keys.add(key));
  return [...keys]
    .filter((key) => !isSame(before[key], after[key]))
    .map((key) => {
      const field = section.fields.find((f) => f.key === key);
      return { key, label: field?.label || key, before: shown(field, before[key]), after: shown(field, after[key]) };
    });
}

/** Two versions of one item: at least half of what the old one had is still there. */
function isAlike(before, after) {
  const filled = Object.keys(before).filter((key) => String(before[key]).length);
  return filled.filter((key) => isSame(before[key], after[key])).length >= filled.length / 2;
}

/** For each new item, the index of the old item it came from, or -1. Items have no id, so compare them. */
function matchItems(section, before, after) {
  const from = after.map(() => -1);
  const tests = [isSame, (a, b) => titleOf(section, a) === titleOf(section, b), isAlike];
  for (const test of tests)
    after.forEach((item, i) => {
      if (from[i] < 0) from[i] = before.findIndex((old, j) => !from.includes(j) && test(old, item));
    });
  return from;
}

function objectChanges(section) {
  const fields = changedFields(section, valueAt(section.path, store.published) || {}, valueAt(section.path) || {});
  return fields.length ? [{ section, kind: 'edit', title: section.label, index: -1, fields }] : [];
}

function listChanges(section) {
  const [before, after] = [itemsOf(section, store.published), itemsOf(section)];
  if (isSame(before, after)) return [];
  const from = matchItems(section, before, after);
  const changes = [];
  after.forEach((item, index) => {
    const title = titleOf(section, item);
    const old = before[from[index]];
    if (!old) changes.push({ section, kind: 'add', title, index, fields: [] });
    else if (!isSame(old, item))
      changes.push({
        section,
        kind: 'edit',
        title,
        index,
        from: from[index],
        fields: changedFields(section, old, item),
      });
  });
  before.forEach((item, i) => {
    if (!from.includes(i))
      changes.push({ section, kind: 'delete', title: titleOf(section, item), index: -1, from: i, fields: [] });
  });
  const kept = from.filter((i) => i >= 0);
  if (kept.some((i, n) => n && i < kept[n - 1]))
    changes.push({ section, kind: 'move', title: 'New order', index: -1, order: from, fields: [] });
  return changes;
}

/** Every change not published yet: { section, kind: 'add' | 'edit' | 'delete' | 'move', title, index, fields }. */
export function listAllChanges() {
  if (!isDirty()) return [];
  return Object.values(SECTIONS).flatMap((section) => {
    if (section.view === 'object') return objectChanges(section);
    return section.view === 'list' ? listChanges(section) : [];
  });
}

const PUT_BACK = {
  add: (items, { index }) => items.splice(index, 1),
  edit: (items, { index, from }, before) => (items[index] = clone(before[from])),
  delete: (items, { from }, before) => items.splice(from, 0, clone(before[from])),
  // New items have no old place, so they go to the end.
  move(items, { order }) {
    const places = new Map(items.map((item, i) => [item, order[i] < 0 ? Infinity : order[i]]));
    items.sort((a, b) => (places.get(a) === places.get(b) ? 0 : places.get(a) - places.get(b)));
  },
};

/** Undo one change and keep the others. */
export function putBack(change) {
  const { section, kind, title, fields } = change;
  edit(`Put back ${title}`, (data) => {
    if (section.view === 'list') {
      PUT_BACK[kind](itemsOf(section, data), change, itemsOf(section, store.published));
      return;
    }
    const [record, before] = [valueAt(section.path, data), valueAt(section.path, store.published)];
    for (const { key } of fields) {
      if (before[key] === undefined) delete record[key];
      else record[key] = clone(before[key]);
    }
  });
}
