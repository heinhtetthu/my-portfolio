// The site's content while it is being edited: the draft, undo and redo, and merging in newer versions from GitHub.
import { fromBase64, readFile } from './api.js';
import { CONTENT_PATH, session } from './session.js';
import { clone } from './ui.js';

// The site shows the draft on /?preview=1, see js/core/content.js.
const DRAFT_KEY = 'siteDraft';
const BASE_SHA_KEY = 'siteDraftBase';
const BASE_TEXT_KEY = 'siteDraftBaseText';
const UNDO_STEPS = 120;
const SAME_EDIT_MS = 1500; // typing in one field within this time is one undo step

/** data is content.json as edited, published is the version on GitHub, sha is that version's id. */
export const store = { data: null, published: null, sha: '' };

let publishedText = '';
let currentText = '';
let undoSteps = [];
let redoSteps = [];

const listeners = [];
/**
 * Call `listener(reason)` after every change. Reasons: 'type' (a form field), 'edit' (anything else),
 * 'undo', 'load' (signing in), 'merge' and 'published'.
 */
export const watchStore = (listener) => listeners.push(listener);
const tell = (reason) => listeners.forEach((listener) => listener(reason));

export const isDirty = () => currentText !== publishedText;
export const canUndo = () => undoSteps.length > 0;
export const canRedo = () => redoSteps.length > 0;
export const currentVersion = () => currentText;

/** A value by its path in content.json, such as 'skills.list'. */
export const valueAt = (path, data = store.data) => path.split('.').reduce((node, key) => node?.[key], data);
export const itemsOf = (section, data = store.data) => (section.view === 'list' && valueAt(section.path, data)) || [];
export const titleOf = (section, item) =>
  (section.view === 'object' ? section.label : section.title(item)) || 'Untitled';
export const nameKeyOf = (section) => section.nameKey || section.fields[0].key;

/** Read content.json from GitHub, now or as it was at `version`. Returns { text, sha }. */
export async function fetchContent(version) {
  if (session.isPractice) {
    const response = await fetch('/content.json', { cache: 'no-cache' });
    return { text: await response.text(), sha: 'practice' };
  }
  const file = await readFile(CONTENT_PATH, version);
  return { text: fromBase64(file.content), sha: file.sha };
}

function keepDraft() {
  if (!isDirty()) {
    [DRAFT_KEY, BASE_SHA_KEY, BASE_TEXT_KEY].forEach((key) => localStorage.removeItem(key));
    return;
  }
  localStorage.setItem(DRAFT_KEY, currentText);
  localStorage.setItem(BASE_SHA_KEY, store.sha);
  localStorage.setItem(BASE_TEXT_KEY, publishedText);
}

/** Start from a published version, with `data` as the edited one. */
function startFrom({ published, sha, data }) {
  Object.assign(store, { published, sha, data: clone(data) });
  publishedText = JSON.stringify(published);
  currentText = JSON.stringify(store.data);
  undoSteps = [];
  redoSteps = [];
  keepDraft();
}

/** Load the site. Edits not published last time come back, even if the site has changed since. True if there were any. */
export async function loadContent() {
  const { text, sha } = await fetchContent();
  const published = JSON.parse(text);
  const draft = JSON.parse(localStorage.getItem(DRAFT_KEY));
  const draftBase = JSON.parse(localStorage.getItem(BASE_TEXT_KEY));
  let data = published;
  if (draft && localStorage.getItem(BASE_SHA_KEY) === sha) data = draft;
  else if (draft && draftBase) data = merge(draftBase, draft, published).data;
  startFrom({ published, sha, data });
  tell('load');
  return isDirty();
}

/** Fold a newer published version into the edits. Returns the paths both sides changed; the edits win there. */
export function takeNewer({ text, sha }) {
  const published = JSON.parse(text);
  const { data, clashes } = merge(store.published, store.data, published);
  startFrom({ published, sha, data });
  tell('merge');
  return clashes;
}

/**
 * Make an edit: edit('Delete Python', (data) => { ... }). `label` names it for undo.
 * Give the edits of one form field the same `field`, so that typing doesn't fill the undo list.
 */
export function edit(label, change, field = '') {
  const before = currentText;
  change(store.data);
  currentText = JSON.stringify(store.data);
  if (currentText === before) return;
  const last = undoSteps.at(-1);
  const now = Date.now();
  if (field && last?.field === field && now - last.time < SAME_EDIT_MS && !redoSteps.length) last.time = now;
  else undoSteps.push({ text: before, label, field, time: now, screen: location.hash });
  undoSteps = undoSteps.slice(-UNDO_STEPS);
  redoSteps = [];
  keepDraft();
  tell(field ? 'type' : 'edit');
}

function step(from, to) {
  const { text, ...details } = from.pop();
  to.push({ ...details, text: currentText, time: 0 });
  store.data = JSON.parse(text);
  currentText = text;
  keepDraft();
  tell('undo');
  return details;
}
/** Both return the step's { label, screen }. */
export const undo = () => step(undoSteps, redoSteps);
export const redo = () => step(redoSteps, undoSteps);

export const replaceContent = (label, data) =>
  edit(label, () => {
    store.data = clone(data);
  });

/** `text` is on GitHub now. Anything edited since it was sent stays a draft. */
export function markPublished(text, sha) {
  const { data } = store;
  startFrom({ published: JSON.parse(text), sha, data });
  tell('published');
}

const isSame = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);

/** Three-way merge. Objects merge key by key, lists as a whole. `mine` wins when both sides changed the same thing. */
function merge(base, mine, theirs) {
  const clashes = [];
  const mergeNode = (was, my, their, path) => {
    if (isSame(my, their) || isSame(their, was)) return my;
    if (isSame(my, was)) return their;
    if (!isObject(my) || !isObject(their)) {
      clashes.push(path);
      return my;
    }
    const merged = {};
    for (const key of new Set([...Object.keys(their), ...Object.keys(my)])) {
      const value = mergeNode(was?.[key], my[key], their[key], path ? `${path}.${key}` : key);
      if (value !== undefined) merged[key] = value;
    }
    return merged;
  };
  return { data: mergeNode(base, mine, theirs, ''), clashes };
}
