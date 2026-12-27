// The site's content while it is being edited: load it from GitHub, keep a draft, save it back.
import { fromBase64, readFile, writeFile } from './api.js';
import { CONTENT_PATH } from './session.js';
import { toast } from './ui.js';

// The site shows the draft on /?preview=1, see js/core/content.js.
const DRAFT_KEY = 'siteDraft';
const DRAFT_BASE_KEY = 'siteDraftBase';

/** data is content.json as edited, saved is the text of the last saved version, sha is its version on GitHub. */
export const store = { data: null, saved: '', sha: '' };

let onChange = () => {};
/** Call `listener` after every edit, save and discard. */
export const watchStore = (listener) => (onChange = listener);

export const isDirty = () => Boolean(store.data) && JSON.stringify(store.data) !== store.saved;

/** A value by its path in content.json, such as 'skills.list'. */
export const valueAt = (path) => path.split('.').reduce((node, key) => node?.[key], store.data);

export function storeDraft() {
  localStorage.setItem(DRAFT_KEY, JSON.stringify(store.data));
}
function dropDraft() {
  localStorage.removeItem(DRAFT_KEY);
  localStorage.removeItem(DRAFT_BASE_KEY);
}

/** Call this after changing store.data. */
export function contentChanged() {
  if (isDirty()) {
    storeDraft();
    localStorage.setItem(DRAFT_BASE_KEY, store.sha);
  }
  onChange();
}

export async function loadContent() {
  const file = await readFile(CONTENT_PATH);
  store.sha = file.sha;
  store.data = JSON.parse(fromBase64(file.content));
  store.saved = JSON.stringify(store.data);

  const draft = localStorage.getItem(DRAFT_KEY);
  const hasDraft = draft && draft !== store.saved;
  // Only offer an old draft if the site hasn't changed on GitHub since, so it can't undo newer edits.
  const isCurrent = localStorage.getItem(DRAFT_BASE_KEY) === store.sha;
  if (hasDraft && isCurrent && confirm('You have unsaved changes from last time. Keep them?')) {
    store.data = JSON.parse(draft);
    return;
  }
  dropDraft();
  if (hasDraft && !isCurrent) {
    const message =
      'Your old unsaved changes were cleared, because the site was updated since. You are editing the latest version.';
    setTimeout(() => toast(message, 8000), 500);
  }
}

export async function saveContent() {
  const text = JSON.stringify(store.data, null, 1) + '\n';
  const saving = JSON.stringify(store.data);
  const result = await writeFile(
    CONTENT_PATH,
    new TextEncoder().encode(text),
    'Update site content from admin',
    store.sha,
  );
  store.sha = result.content.sha;
  store.saved = saving;
  if (!isDirty()) dropDraft();
  contentChanged();
}

export function discardChanges() {
  store.data = JSON.parse(store.saved);
  dropDraft();
  onChange();
}
