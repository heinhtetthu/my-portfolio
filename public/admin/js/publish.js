// Publishing: a list of what changed, then saving it to GitHub, then waiting until the live site shows it.
import { deployStatus, writeFile } from './api.js';
import { listAllChanges, putBack } from './changes.js';
import { iconNode, button, h, iconButton, openDialog, plural, toast } from './ui.js';
import { openScreen } from './nav.js';
import { CONTENT_PATH, repoName, session } from './session.js';
import { currentVersion, fetchContent, markPublished, replaceContent, store, takeNewer } from './store.js';
import { wordDiff } from './word-diff.js';

const KINDS = { add: 'Added', edit: 'Edited', delete: 'Deleted', move: 'Reordered' };
const STEPS = ['Save to GitHub', 'Build the site', 'Live for visitors'];
const [SAVE, BUILD, LIVE] = [0, 1, 2];
const MAX_TRIES = 4;
const CHECK_EVERY = 6000;
const GIVE_UP_AFTER = 5 * 60 * 1000;

const wait = (ms) => new Promise((done) => setTimeout(done, ms));
let isPublishing = false;

/** A value as text for the comparison. */
function asText(value) {
  const text = Array.isArray(value)
    ? value.map((item) => (typeof item === 'string' ? item : Object.values(item).join(', '))).join('\n')
    : String(value ?? '');
  return text || '(empty)';
}

// ---------- what changed ----------
export function openPublishSheet() {
  if (isPublishing) return;
  const sheet = {
    title: h('h2'),
    body: h('div', { class: 'sheet-body' }),
    foot: h('div', { class: 'foot' }),
  };
  sheet.dialog = openDialog(
    'sheet',
    h(
      'header',
      {},
      sheet.title,
      iconButton('Close', 'close', () => sheet.dialog.close()),
    ),
    sheet.body,
    sheet.foot,
  );
  drawChanges(sheet);
}

function drawChanges(sheet) {
  const changes = listAllChanges();
  const close = () => sheet.dialog.close();
  if (!changes.length) {
    sheet.title.textContent = 'Nothing to publish';
    sheet.body.replaceChildren(h('p', { class: 'quiet' }, 'The live site matches what you see here.'));
    sheet.foot.replaceChildren(button('Close', close));
    return;
  }
  const discardAll = () => {
    replaceContent('Discard all changes', store.published);
    close();
    toast('All changes discarded', { action: 'Undo', onAction: () => dispatchEvent(new Event('admin:undo')) });
  };
  const publishButton = button(session.isPractice ? 'Practise publishing' : 'Publish', () => publish(sheet), {
    class: 'pri big',
  });
  sheet.title.textContent = `${plural(changes.length, 'change')} to publish`;
  const sections = new Set(changes.map((change) => change.section));
  sheet.body.replaceChildren(
    ...[...sections].map((section) =>
      h(
        'section',
        { class: 'dgroup' },
        h('h3', {}, iconNode(section.key), section.label),
        changes.filter((change) => change.section === section).map((change) => changeCard(change, sheet)),
      ),
    ),
  );
  sheet.foot.replaceChildren(button('Discard all', discardAll, { class: 'soft' }), publishButton);
  publishButton.focus();
}

function changeCard(change, sheet) {
  const { section, kind, title, index, fields } = change;
  const open = () => {
    sheet.dialog.close();
    openScreen(section.key, index);
  };
  const undoOne = () => {
    putBack(change);
    drawChanges(sheet);
  };
  const canOpen = index >= 0 || section.view === 'object';
  return h(
    'div',
    { class: 'dchg' },
    h(
      'div',
      { class: 'dtop' },
      h('span', { class: `tag ${kind}` }, KINDS[kind]),
      canOpen ? button(title, open, { class: 'link' }) : h('b', {}, title),
      button('Undo this', undoOne, { class: 'soft sm' }),
    ),
    fields.map(({ label, before, after }) =>
      h('div', { class: 'dfield' }, h('small', {}, label), h('p', {}, wordDiff(asText(before), asText(after)))),
    ),
  );
}

// ---------- publishing ----------
/** Send the draft to GitHub. If the site was edited somewhere else meanwhile, fold that in and send again. */
async function saveToGitHub() {
  for (let tries = 1; ; tries++) {
    const version = currentVersion();
    if (session.isPractice) return { version, sha: store.sha };
    const text = `${JSON.stringify(JSON.parse(version), null, 1)}\n`;
    try {
      const { content, commit } = await writeFile(
        CONTENT_PATH,
        new TextEncoder().encode(text),
        'Update site content from admin',
        store.sha,
      );
      return { version, sha: content.sha, commit: commit.sha };
    } catch (e) {
      if (e.status !== 409 || tries === MAX_TRIES) throw e;
      if (takeNewer(await fetchContent()).length)
        toast('The site was also edited somewhere else. Your version was kept where both changed the same thing.', {
          duration: 9000,
        });
    }
  }
}

/** Resolves to 'live', 'slow' (not there yet), or the failed deploy. */
async function waitUntilLive({ version, commit }) {
  if (session.isPractice) {
    await wait(1500);
    return 'live';
  }
  const start = Date.now();
  while (Date.now() - start < GIVE_UP_AFTER) {
    await wait(CHECK_EVERY);
    try {
      const response = await fetch(`/content.json?t=${Date.now()}`, { cache: 'no-store' });
      if (JSON.stringify(await response.json()) === version) return 'live';
    } catch {
      // Offline for a moment, or the files are still spreading. Try again.
    }
    const deploy = await deployStatus(commit);
    if (deploy?.isDone && !deploy.isOk) return deploy;
  }
  return 'slow';
}

const announce = (isBuilding) => dispatchEvent(new CustomEvent('admin:building', { detail: isBuilding }));
const link = (text, href, className = 'btn') =>
  h('a', { class: className, href, target: '_blank', rel: 'noopener' }, text);

async function publish(sheet) {
  isPublishing = true;
  const { title, body, foot, dialog } = sheet;
  const closeButton = (label = 'Close') => button(label, () => dialog.close());
  const steps = STEPS.map((step) => h('li', {}, h('i'), h('span', {}, step)));
  const note = h('p', { class: 'quiet', 'aria-live': 'polite' });
  /** Steps before `current` are done. state is 'on' or 'bad'. */
  const show = (current, text = '', state = 'on') => {
    steps.forEach((step, i) => (step.className = i < current ? 'ok' : i === current ? state : ''));
    note.textContent = text;
  };
  title.textContent = 'Publishing';
  body.replaceChildren(h('ol', { class: 'track' }, steps), note);
  foot.replaceChildren(closeButton('Keep working'));
  show(SAVE);

  let saved;
  try {
    saved = await saveToGitHub();
  } catch (e) {
    const reason =
      e.status === 401
        ? 'GitHub no longer accepts your token. Sign out, then sign in with a new one.'
        : `GitHub said: ${e.message}.`;
    const retry = () => drawChanges(sheet);
    title.textContent = 'Not published';
    show(SAVE, `${reason} Your changes are kept on this device.`, 'bad');
    foot.replaceChildren(closeButton(), button('Try again', retry, { class: 'pri' }));
    if (!dialog.open) toast(note.textContent, { duration: 9000 });
    return;
  } finally {
    isPublishing = false;
  }

  markPublished(saved.version, saved.sha);
  announce(true);
  show(BUILD, 'This usually takes about a minute. You can close this and keep working.');
  const result = await waitUntilLive(saved);
  announce(false);
  if (result === 'live') {
    title.textContent = session.isPractice ? 'Practice run done' : "It's live";
    show(
      LIVE + 1,
      session.isPractice
        ? 'That is how it looks when it is real. Nothing was sent.'
        : 'Published. Visitors see the new version now.',
    );
    foot.replaceChildren(closeButton(), link('Open the site', '/', 'btn pri'));
  } else if (result === 'slow') {
    show(BUILD, 'Saved, but it is taking longer than usual to show up.');
    foot.replaceChildren(link('Check the build', `https://github.com/${repoName()}/actions`), closeButton());
  } else {
    show(BUILD, 'The build failed, so the live site still shows the old version.', 'bad');
    foot.replaceChildren(link('See what went wrong', result.url), closeButton());
  }
  if (!dialog.open) toast(note.textContent, { duration: 9000 });
}
