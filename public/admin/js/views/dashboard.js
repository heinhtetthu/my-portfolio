// The first screen: shortcuts, counts, country pages and the last deploy.
import { $, $$, esc } from '../../../js/core/dom.js';
import { github } from '../api.js';
import { FACE, icon } from '../icons.js';
import { SECTIONS } from '../schema.js';
import { store, valueAt } from '../store.js';

const SHORTCUTS = [
  { section: 'ask', className: 'qa big', help: 'Interview answers, cover letters, essays, quick facts' },
  { section: 'kb', className: 'qa', help: 'What your clone knows about you' },
  { section: 'places', className: 'qa', help: 'Intros, phones, local words and links' },
];
const COUNTS = [
  ['skills', 'Skills'],
  ['certs', 'Certificates'],
  ['apps', 'Apps'],
  ['travel', 'Countries visited'],
  ['more', 'Story cards'],
  ['qa', 'Chat answers'],
];
/** Card colours per country link: [accent, background]. */
const COUNTRY_COLOURS = {
  dubai: ['#f2c27a', '#3a4a70'],
  singapore: ['#ff5a6e', '#0b1022'],
  malaysia: ['#d8ff8a', '#082024'],
  thailand: ['#ffb347', '#1a0c24'],
};
const DEFAULT_COLOURS = ['#5fe3f2', '#0b1a3a'];

const shortcut = ({ section, className, help }) => `<button type="button" class="${className}" data-go="${section}">
    <span>${icon(section, 'ic big')}</span><b>${SECTIONS[section].label}</b><small>${help}</small>
  </button>`;

const count = ([section, label]) => `<button type="button" class="tile" data-go="${section}">
    <span>${icon(section, 'ic big')}</span><b data-n="${(valueAt(SECTIONS[section].path) || []).length}">0</b><small>${label}</small>
  </button>`;

function countryCard({ slug = '', name, phoneDisplay }) {
  const [accent, background] = COUNTRY_COLOURS[slug] || DEFAULT_COLOURS;
  return `<a class="cty" href="/${esc(slug)}" target="_blank" rel="noopener" style="--a:${accent};--b:${background}">
      <b>${esc(name)}</b><small>/${esc(slug)}</small>
      <span>${esc(phoneDisplay || store.data.profile?.phoneDisplay)}</span><i>Open ↗</i>
    </a>`;
}

function greeting() {
  const hour = new Date().getHours();
  return hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
}

function countUp(node) {
  const total = +node.dataset.n;
  const start = performance.now();
  const step = (now) => {
    const progress = Math.min(1, (now - start) / 700);
    node.textContent = Math.round(total * (1 - (1 - progress) ** 3));
    if (progress < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

async function lastDeploy() {
  try {
    const [run] = (await github('/actions/runs?per_page=1')).workflow_runs;
    const [dot, text] =
      run.status !== 'completed'
        ? ['run', 'running now']
        : run.conclusion === 'success'
          ? ['ok', 'live']
          : ['bad', 'failed'];
    return `<i class="dot ${dot}"></i>Last deploy: <b>${text}</b> · ${new Date(run.updated_at).toLocaleString()} · <a href="${esc(run.html_url)}" target="_blank" rel="noopener">details</a>`;
  } catch {
    return '<i class="dot ok"></i>Saves go live in about a minute after you publish.';
  }
}

export async function showDashboard(main, { go }) {
  const places = valueAt('places.list') || [];
  const mainSite = { ...places.find((place) => !place.slug), slug: '', name: 'Main site' };
  const countries = places.filter((place) => place.slug);
  main.innerHTML = `
    <div class="hello">
      <div>
        <p class="kick">${greeting()}, ${esc(store.data.profile?.nickname || 'Allen')}</p><h2>What shall we do today?</h2>
        <p>Edit anything on the site, or let your clone answer the questions for you.</p>
      </div>
      <img src="${FACE}" alt="" class="bob">
    </div>
    <div class="quick">${SHORTCUTS.map(shortcut).join('')}</div>
    <h3 class="sub">Your site at a glance</h3><div class="tiles">${COUNTS.map(count).join('')}</div>
    <h3 class="sub">Country pages</h3><div class="ctys">${[mainSite, ...countries].map(countryCard).join('')}</div>
    <div class="deploy" id="dep">Checking the last deploy...</div>`;
  $$('[data-go]', main).forEach((button) => (button.onclick = () => go(button.dataset.go)));
  $$('[data-n]', main).forEach(countUp);
  const deploy = $('#dep');
  deploy.innerHTML = await lastDeploy();
}
