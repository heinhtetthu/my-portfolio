// Portfolio admin: edits content.json and publishes it to GitHub, which redeploys the site.
// This file draws the frame: the top bar, the menu and the open screen, and handles the keyboard shortcuts.
import { $, replay } from '../../js/core/dom.js';
import { listAllChanges } from './changes.js';
import { addItem } from './item-actions.js';
import { currentRoute, openScreen } from './nav.js';
import { openPalette } from './palette.js';
import {
  allowPreview,
  drawPlaces,
  followEditor,
  isPreviewAllowed,
  isPreviewOpen,
  openPlace,
  setUpPreview,
  startPreview,
  togglePreview,
} from './preview-pane.js';
import { forgetTexts } from './preview-finder.js';
import { refreshSoon } from './preview.js';
import { openPublishSheet } from './publish.js';
import { SECTIONS } from './schema.js';
import { signOut, startSignIn } from './sign-in.js';
import { canRedo, canUndo, itemsOf, redo, store, titleOf, undo, watchStore } from './store.js';
import { debounce, h, iconNode, isDialogOpen, plural, toast } from './ui.js';
import { showAsk } from './views/ask.js';
import { showDashboard } from './views/dashboard.js';
import { showFiles } from './views/files.js';
import { showForm } from './views/form.js';
import { isKnowledgeDirty, saveKnowledge, showKnowledge } from './views/knowledge.js';
import { showList } from './views/list.js';

/**
 * Screens, by the `view` of a section in schema.js. Each gets (main, { section, index, refresh }).
 * index is the open item of a list, or -1.
 */
const VIEWS = {
  dashboard: showDashboard,
  ask: showAsk,
  knowledge: showKnowledge,
  files: showFiles,
  list: (main, options) => (options.index < 0 ? showList : showForm)(main, options),
  object: showForm,
};
/** These screens don't edit the site: they have their own text to undo and save, and no preview. */
const KEEPS_OWN_TEXT = ['ask', 'knowledge'];
const CAN_ADD = ['skills', 'certs', 'jobs', 'apps', 'more', 'qa'];

const openSection = () => SECTIONS[currentRoute().key] || SECTIONS.home;

// ---------- the open screen ----------
let shownScreen = '';
/** The screen the preview is already showing, because Allen clicked it there. */
let previewShows = '';

/** Draw the open screen. Drawn again after an edit, it keeps its place. */
function drawScreen() {
  const section = openSection();
  const { index } = currentRoute();
  const item = itemsOf(section)[index];
  if (index >= 0 && !item) {
    openScreen(section.key); // the item was deleted
    return;
  }
  const main = $('#main');
  const scrollTop = main.scrollTop;
  const screen = `${section.key}/${index}`;
  const isNew = screen !== shownScreen;
  shownScreen = screen;
  main.dataset.view = section.view;
  main.replaceChildren();
  VIEWS[section.view](main, { section, index, refresh: drawScreen });
  main.scrollTop = isNew ? 0 : scrollTop;
  if (isNew) {
    replay(main, 'enter');
    allowPreview(!KEEPS_OWN_TEXT.includes(section.view));
    if (previewShows !== screen) followEditor(section, index);
  }
  previewShows = '';
  document.title = `${item ? titleOf(section, item) : section.label} | Portfolio admin`;
  drawMenu();
}

function drawMenu() {
  const changes = listAllChanges();
  const active = openSection();
  let group = '';
  const nodes = [];
  for (const section of Object.values(SECTIONS)) {
    if (section.group !== group) nodes.push(h('h2', {}, section.group));
    group = section.group;
    const changed = changes.filter((change) => change.section === section).length;
    const badge = changed
      ? h('i', { class: 'chg', title: `${plural(changed, 'change')} not published` }, changed)
      : section.view === 'list' && h('em', {}, itemsOf(section).length);
    const props = { href: `#/${section.key}`, 'aria-current': section === active ? 'page' : null };
    nodes.push(h('a', props, iconNode(section.key), h('span', {}, section.label), badge));
  }
  const menu = $('#nav');
  const { scrollTop } = menu;
  menu.replaceChildren(...nodes);
  menu.scrollTop = scrollTop;
  $('[aria-current]', menu)?.scrollIntoView({ block: 'nearest' });
}

function drawTopBar() {
  const count = listAllChanges().length;
  const publish = $('#publish');
  publish.textContent = count ? `Publish ${plural(count, 'change')}` : 'All published';
  publish.disabled = !count;
  $('#undo').disabled = !canUndo();
  $('#redo').disabled = !canRedo();
}

const drawFrameSoon = debounce(() => {
  drawTopBar();
  drawMenu();
}, 250);

watchStore((reason) => {
  forgetTexts();
  if (reason === 'type') {
    drawFrameSoon(); // the form already shows it, and drawing it again would lose the cursor
    return;
  }
  drawTopBar();
  if (reason === 'load') return;
  drawScreen();
  drawPlaces();
  if (reason !== 'published') refreshSoon();
});

// ---------- undo and redo ----------
function stepBack(step, word) {
  const { label, screen } = step();
  location.hash = screen;
  toast(`${word}: ${label[0].toLowerCase()}${label.slice(1)}`, { duration: 2500 });
}
const undoLast = () => canUndo() && stepBack(undo, 'Undone');
const redoLast = () => canRedo() && stepBack(redo, 'Redone');

// ---------- search and shortcuts ----------
const openSite = () => open('/', '_blank');

/** What the search box can do, besides finding things. */
const commands = () => [
  { icon: 'upload', label: 'Publish changes', words: 'save deploy live', shortcut: 'Ctrl S', run: openPublishSheet },
  ...CAN_ADD.map((key) => ({
    icon: 'plus',
    label: `Add a new ${SECTIONS[key].itemName}`,
    words: 'create',
    run: () => addItem(SECTIONS[key]),
  })),
  { icon: 'undo', label: 'Undo', shortcut: 'Ctrl Z', run: undoLast },
  { icon: 'redo', label: 'Redo', shortcut: 'Ctrl Shift Z', run: redoLast },
  ...(isPreviewAllowed()
    ? [{ icon: 'eye', label: isPreviewOpen() ? 'Hide the live preview' : 'Show the live preview', run: togglePreview }]
    : []),
  { icon: 'site', label: 'Open the live site', run: openSite },
  { icon: 'out', label: 'Sign out', run: signOut },
];
const openSearch = () => {
  if (!isDialogOpen()) openPalette(commands());
};

addEventListener('keydown', (e) => {
  if ($('#app').hidden || !(e.metaKey || e.ctrlKey)) return;
  const key = e.key.toLowerCase();
  const { view } = openSection();
  if (key === 'k') {
    e.preventDefault();
    openSearch();
  } else if (key === 's') {
    e.preventDefault();
    if (view === 'knowledge') saveKnowledge();
    else if (!isDialogOpen()) openPublishSheet();
  } else if ((key === 'z' || key === 'y') && !KEEPS_OWN_TEXT.includes(view) && !isDialogOpen()) {
    e.preventDefault();
    document.activeElement?.blur();
    if (key === 'y' || e.shiftKey) redoLast();
    else undoLast();
  }
});

// ---------- start ----------
$('#find').onclick = openSearch;
$('#undo').onclick = undoLast;
$('#redo').onclick = redoLast;
$('#publish').onclick = openPublishSheet;
$('#out').onclick = signOut;
$('#menu').onclick = () => $('#app').classList.toggle('menu-on');
$('#shade').onclick = () => $('#app').classList.remove('menu-on');
if (!/Mac|iPhone|iPad/.test(navigator.platform)) $('#find kbd').textContent = 'Ctrl K';

// Screens ask for these by event, so they don't need to import this file.
addEventListener('admin:undo', undoLast);
addEventListener('admin:search', openSearch);
addEventListener('admin:place', (e) => openPlace(e.detail));
addEventListener('admin:building', (e) => ($('#live').hidden = !e.detail));

addEventListener('hashchange', () => {
  $('#app').classList.remove('menu-on');
  if (store.data) drawScreen();
});
// Edits to the site are kept as a draft. The knowledge base is not.
addEventListener('beforeunload', (e) => {
  if (isKnowledgeDirty()) e.preventDefault();
});

setUpPreview((section, index) => (previewShows = `${section.key}/${index}`));
startSignIn((hasDraft) => {
  shownScreen = '';
  drawScreen();
  startPreview();
  if (!hasDraft) return;
  toast(`Picked up where you left off: ${plural(listAllChanges().length, 'change')} not published yet`, {
    action: 'Review',
    onAction: openPublishSheet,
    duration: 8000,
  });
});
