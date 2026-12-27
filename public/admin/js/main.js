// Portfolio admin: edits content.json and saves it to GitHub, which redeploys the site.
// This file signs Allen in and draws the frame: top bar, menu and the open screen.
import { $, $$, esc, replay } from '../../js/core/dom.js';
import { icon } from './icons.js';
import { SECTIONS } from './schema.js';
import { forgetToken, keepToken, repoName, session, setRepo } from './session.js';
import {
  contentChanged,
  discardChanges,
  isDirty,
  loadContent,
  saveContent,
  store,
  storeDraft,
  valueAt,
  watchStore,
} from './store.js';
import { toast } from './ui.js';
import { showAsk } from './views/ask.js';
import { showDashboard } from './views/dashboard.js';
import { showFiles } from './views/files.js';
import { isKnowledgeDirty, saveKnowledge, showKnowledge } from './views/knowledge.js';
import { showList } from './views/list.js';
import { showObject } from './views/object.js';

/** Screens, by the `view` of a section in schema.js. Each gets (main, { section, state, refresh, go }). */
const VIEWS = {
  dashboard: showDashboard,
  ask: showAsk,
  knowledge: showKnowledge,
  files: showFiles,
  list: showList,
  object: showObject,
};

/** The open section, and for lists the open item and the search text. */
const state = { section: 'home', openItem: -1, filter: '' };

// ---------- frame ----------
function go(key) {
  Object.assign(state, { section: key, openItem: -1, filter: '' });
  refresh();
}

function refresh() {
  drawMenu();
  const section = SECTIONS[state.section];
  const main = $('#main');
  replay(main, 'enter');
  VIEWS[section.view](main, { section, state, refresh, go });
}

function drawMenu() {
  const link = (attributes, name, label, count) =>
    `<button type="button" ${attributes}>${icon(name)}<span class="sl">${label}</span>${count ?? ''}</button>`;
  let group = '';
  let html = '';
  for (const [key, section] of Object.entries(SECTIONS)) {
    if (section.group !== group) html += `<h4>${section.group}</h4>`;
    group = section.group;
    const count = section.view === 'list' ? (valueAt(section.path) || []).length : '';
    html += link(`data-k="${key}" aria-current="${key === state.section}"`, key, section.label, `<em>${count}</em>`);
  }
  html += `<h4>Account</h4>${link('id="site"', 'site', 'Open the live site')}${link('id="out"', 'out', 'Sign out')}`;
  $('#side').innerHTML = html;
  $$('#side [data-k]').forEach((button) => {
    button.onclick = () => {
      go(button.dataset.k);
      $('#side').classList.remove('on');
    };
  });
  $('#site').onclick = () => open('/', '_blank');
  $('#out').onclick = signOut;
}

function drawSaveState() {
  const dirty = isDirty();
  $('#state').textContent = dirty ? 'Unsaved changes' : 'All saved';
  $('#state').classList.toggle('dirty', dirty);
  $('#save').disabled = !dirty;
  $('#undo').disabled = !dirty;
}

// ---------- save, discard, preview ----------
async function save() {
  if (!isDirty()) return;
  $('#save').disabled = true;
  toast('Saving to GitHub...', 0);
  try {
    await saveContent();
    toast(
      `Saved. The live site updates in about a minute. <a href="https://github.com/${esc(repoName())}/actions" target="_blank" rel="noopener">Watch it deploy</a>`,
      10000,
    );
  } catch (e) {
    $('#save').disabled = false;
    toast(
      e.status === 409
        ? 'Someone changed the content on GitHub since you opened it. Reload the page, then make your change again.'
        : `Save failed: ${esc(e.message)}`,
      10000,
    );
  }
}

function discard() {
  if (!confirm('Throw away all unsaved changes?')) return;
  discardChanges();
  state.openItem = -1;
  refresh();
}

function preview() {
  storeDraft();
  open('/?preview=1', '_blank');
}

// ---------- sign in ----------
const REPO_INPUTS = { owner: '#cfgOwner', repo: '#cfgRepo', branch: '#cfgBranch' };

function showSignIn(message = '') {
  $('#app').hidden = true;
  $('#login').hidden = false;
  $('#repoName').textContent = repoName();
  $('#loginErr').textContent = message;
  for (const [key, input] of Object.entries(REPO_INPUTS)) $(input).value = session.repo[key];
}

async function signIn() {
  session.token = $('#tok').value.trim() || session.token;
  if (!session.token) return;
  $('#loginErr').textContent = '';
  const typed = Object.entries(REPO_INPUTS).map(([key, input]) => [key, $(input).value.trim()]);
  setRepo(Object.fromEntries(typed.filter(([, value]) => value)));
  try {
    await loadContent();
  } catch (e) {
    forgetToken();
    showSignIn(signInProblem(e));
    return;
  }
  keepToken($('#remember').checked);
  $('#login').hidden = true;
  $('#app').hidden = false;
  refresh();
  contentChanged();
}

function signInProblem({ status, message }) {
  if (status === 401) return "That token didn't work. Check it and try again.";
  if (status === 404) return `Couldn't find the repository or content file. Check the token can read ${repoName()}.`;
  return `Couldn't connect: ${message}`;
}

function signOut() {
  if (isDirty() && !confirm('You have unsaved changes. Sign out anyway?')) return;
  forgetToken();
  store.data = null;
  showSignIn();
}

// ---------- start ----------
watchStore(drawSaveState);
$('#save').onclick = save;
$('#undo').onclick = discard;
$('#preview').onclick = preview;
$('#menu').onclick = () => $('#side').classList.toggle('on');
$('#loginF').onsubmit = (e) => {
  e.preventDefault();
  signIn();
};
addEventListener('keydown', (e) => {
  if (!(e.metaKey || e.ctrlKey) || e.key !== 's') return;
  e.preventDefault();
  if (SECTIONS[state.section].view === 'knowledge') saveKnowledge();
  else save();
});
addEventListener('beforeunload', (e) => {
  if (isDirty() || isKnowledgeDirty()) e.preventDefault();
});
if (session.token) signIn();
else showSignIn();
