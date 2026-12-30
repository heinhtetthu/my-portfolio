// Portfolio admin: edits content.json and publishes it to GitHub, which redeploys the site.
// This file draws the top bar and the open screen, and handles the keyboard shortcuts.
import { $, replay } from '../../js/core/dom.js';
import { isDark, setTheme, setUpAppearance, switchTheme } from './appearance.js';
import { listAllChanges } from './changes.js';
import { addItem } from './item-actions.js';
import { closeMenuPanel, drawMenu, isMenuSmall, setUpMenu, toggleSidebar } from './menu.js';
import { currentRoute, openScreen } from './nav.js';
import { openPalette } from './palette.js';
import {
  allowPreview,
  closeCoveringPreview,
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
import { debounce, isDialogOpen, plural, toast } from './ui.js';
import { showAsk } from './views/ask.js';
import { showDashboard } from './views/dashboard.js';
import { showFiles } from './views/files.js';
import { showForm } from './views/form.js';
import { showInsights } from './views/insights.js';
import { isKnowledgeDirty, saveKnowledge, showKnowledge } from './views/knowledge.js';
import { showList } from './views/list.js';

/**
 * Screens, by the `view` of a section in schema.js. Each gets (main, { section, index, refresh }).
 * index is the open item of a list, or -1.
 */
const VIEWS = {
  dashboard: showDashboard,
  ask: showAsk,
  insights: showInsights,
  knowledge: showKnowledge,
  files: showFiles,
  list: (main, options) => (options.index < 0 ? showList : showForm)(main, options),
  object: showForm,
};
/** These screens don't edit the site: they have their own text to undo and save, and no preview. */
const KEEPS_OWN_TEXT = ['ask', 'knowledge', 'insights'];
const CAN_ADD = ['skills', 'certs', 'jobs', 'apps', 'more', 'qa'];

/** The tab bar replaces the sidebar, see small-screens.css. */
const isPhone = matchMedia('(max-width: 860px)');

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
  drawMenu(openSection());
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
  drawMenu(openSection());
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
const commands = () => {
  const all = [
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
      ? [
          {
            icon: 'eye',
            label: isPreviewOpen() ? 'Hide the live preview' : 'Show the live preview',
            run: togglePreview,
          },
        ]
      : []),
    { icon: isDark() ? 'sun' : 'moon', label: isDark() ? 'Light mode' : 'Dark mode', words: 'theme', run: switchTheme },
    { icon: 'moon', label: 'Same colours as this device', words: 'theme dark light', run: () => setTheme('') },
    { icon: 'list', label: `${isMenuSmall() ? 'Unfold' : 'Fold'} the sidebar`, shortcut: 'Ctrl B', run: toggleSidebar },
    { icon: 'site', label: 'Open the live site', run: openSite },
    { icon: 'out', label: 'Sign out', run: signOut },
  ];
  // Phones have no keyboard for shortcuts, and no sidebar.
  if (!isPhone.matches) return all;
  return all.filter(({ run }) => run !== toggleSidebar).map((command) => ({ ...command, shortcut: null }));
};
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
  } else if (key === 'b') {
    e.preventDefault();
    toggleSidebar();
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
$('#findTab').onclick = openSearch;
// A tab on phones also closes what covers its page, even when that page is already open.
$('#tabs').addEventListener('click', (e) => {
  if (e.target.closest('#menuTab')) return;
  closeMenuPanel();
  if (!e.target.closest('#previewTab')) closeCoveringPreview();
});
setUpMenu();
setUpAppearance();
if (!/Mac|iPhone|iPad/.test(navigator.platform)) $('#find kbd').textContent = 'Ctrl K';

// Screens ask for these by event, so they don't need to import this file.
addEventListener('admin:undo', undoLast);
addEventListener('admin:search', openSearch);
addEventListener('admin:place', (e) => openPlace(e.detail));
addEventListener('admin:building', (e) => ($('#live').hidden = !e.detail));

addEventListener('hashchange', () => {
  closeMenuPanel();
  closeCoveringPreview();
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
