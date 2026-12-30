// Counts this visit for the Visitors screen in the admin: which page, how long, which sections and which buttons.
// No cookies and nothing stored in the browser. The server part is _worker.js/api/visit.js.
import { currentSection, pageSections } from '../sections/dot-nav.js';
import { $ } from './dom.js';

const SEND_EVERY = 30; // seconds of reading
const IDLE_AFTER = 90 * 1000; // no scrolling, typing or pointing for this long: probably away
const MAX_ACTIONS = 20;

/** Allen's own visits, from any browser where he has signed in to the admin, and people who ask not to be counted. */
function isLeftOut() {
  if (navigator.webdriver || navigator.globalPrivacyControl || window !== window.top) return true;
  try {
    return Boolean(
      localStorage.getItem('ownDevice') || localStorage.getItem('admTok') || sessionStorage.getItem('admTok'),
    );
  } catch {
    return false;
  }
}

/** The site that linked here, without the page on it. Empty when they came from another page of this site. */
function sourceOf() {
  try {
    const { host } = new URL(document.referrer);
    return host === location.host ? 'own-site' : host;
  } catch {
    return '';
  }
}

/** What a click means, or nothing when it isn't worth counting. */
function actionOf(target) {
  const node = target.closest?.('a,button');
  if (!node) return '';
  if (node.dataset.doc) return `open-${node.dataset.doc}`;
  if (node.id === 'dl') return node.href.includes('cover-letter') ? 'pdf-cover-letter' : 'pdf-resume';
  if (node.closest('.am-ideas,.am-next,.am-hook')) return 'chat';
  const link = node.dataset.copy || node.href || '';
  if (link.includes('linkedin.com')) return 'linkedin';
  if (link.startsWith('mailto:') || (node.dataset.copy && link.includes('@'))) return 'email';
  if (link.startsWith('tel:') || node.dataset.copy) return 'phone';
  if (/^https?:/.test(link) && new URL(link).host !== location.host) return new URL(link).host;
  return '';
}

/** page: home, resume or cover-letter. */
export function countVisit(page, { place, isPreview }) {
  if (isPreview || isLeftOut()) return;
  const query = new URLSearchParams(location.search);
  const visit = {
    id: crypto.randomUUID(),
    page,
    place: place.slug || '',
    source: sourceOf(),
    tag: query.get('ref') || query.get('utm_source') || '',
    language: navigator.language,
    touch: navigator.maxTouchPoints > 1,
    seconds: 0,
    sections: {},
    actions: [],
  };
  const sections = page === 'home' ? pageSections() : [];
  let lastActive = Date.now();
  let sent = '';

  function send() {
    const body = JSON.stringify(visit);
    if (body === sent || (!sent && document.hidden)) return; // a tab that was never looked at is no visit
    sent = body;
    // keepalive lets it finish when the page is closing
    fetch('/api/visit', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body,
      keepalive: true,
    }).catch(() => {});
  }
  function addAction(action) {
    if (!action || visit.actions.includes(action) || visit.actions.length >= MAX_ACTIONS) return;
    visit.actions.push(action);
    send();
  }
  function countSecond() {
    if (document.hidden || Date.now() - lastActive > IDLE_AFTER) return;
    visit.seconds++;
    // the resume and cover letter open on top of the page
    const name = $('#doc[open]') ? 'documents' : sections.length && currentSection(sections).id;
    if (name) visit.sections[name] = (visit.sections[name] || 0) + 1;
    if (visit.seconds % SEND_EVERY === 0) send();
  }

  for (const type of ['pointerdown', 'pointermove', 'keydown', 'scroll'])
    addEventListener(type, () => (lastActive = Date.now()), { passive: true, capture: true });
  document.addEventListener('click', (e) => addAction(actionOf(e.target)), true);
  document.addEventListener('submit', (e) => e.target.matches('.am-form') && addAction('chat'), true);
  document.addEventListener('visibilitychange', () => {
    lastActive = Date.now();
    if (document.hidden || !sent) send();
  });
  addEventListener('pagehide', send);
  setInterval(countSecond, 1000);
  if (!document.hidden) send();
}
