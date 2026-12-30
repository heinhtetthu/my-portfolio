// Starts the portfolio: load the content, set the look, then start each section.
//
// To add a section: write js/sections/<name>.js with an init function that takes { site, place, places },
// give it a css/<name>.css (linked in index.html), and add it to the list below.
import { initChat } from './chat/index.js';
import { loadSite } from './core/content.js';
import { el } from './core/dom.js';
import { applyTheme } from './core/theme.js';
import { THEMES } from './core/themes.js';
import { countVisit } from './core/visit-counter.js';
import { initScroll } from './hero/scroll.js';
import { initSkyline } from './hero/skyline.js';
import { initProjects } from './projects/index.js';
import { initApps } from './sections/apps.js';
import { initCareer } from './sections/career.js';
import { initCertificates } from './sections/certificates.js';
import { initContact } from './sections/contact.js';
import { initDocuments } from './sections/documents.js';
import { initDotNav } from './sections/dot-nav.js';
import { initEntrances } from './sections/entrances.js';
import { initProfile } from './sections/profile.js';
import { initSkills } from './sections/skills.js';
import { initStories } from './sections/stories.js';

const FONT_WAIT = 400; // milliseconds

/** Run one part of the page. If it breaks, the rest still works. */
async function start(part, ...args) {
  try {
    return await part(...args);
  } catch (error) {
    console.error(error);
  }
}

/** The globe and the country scenes are big, so only the page that shows one loads it. */
async function initGlobe(context) {
  const { startGlobe } = await import('./globe/index.js');
  startGlobe(context.places, context.site.travel || []);
}
async function initCountry(context) {
  const { startCountry } = await import('./country/index.js');
  await startCountry(context.place);
}

function initPreviewBadge({ isPreview }) {
  if (isPreview)
    document.body.append(el('div', { className: 'preview-badge', textContent: 'Preview of unsaved changes' }));
}

function tidyAddress({ place }) {
  if (place.slug) document.title += ` | ${place.name}`;
  if (location.pathname.length > 1 && location.pathname.endsWith('/'))
    history.replaceState(null, '', location.pathname.replace(/\/+$/, '') + location.search + location.hash);
}

/** Set the look and draw the hero. The page stays hidden until this is done (see index.html). */
async function openPage() {
  try {
    const context = await loadSite();
    const { place } = context;
    tidyAddress(context);
    const look = await start(applyTheme, place.theme);
    if (place.skyline === 'globe') await start(initGlobe, context);
    if (place.slug && THEMES[place.theme]?.scene) await start(initCountry, context);
    await start(initProfile, context);
    await start(initSkyline, context);
    // Wait a moment for the fonts, so the name doesn't change shape. A slow font must not hold up the page.
    await Promise.race([look?.fonts, new Promise((done) => setTimeout(done, FONT_WAIT))]);
    return context;
  } finally {
    document.documentElement.classList.remove('thm-wait');
  }
}

const context = await openPage();
const parts = [
  initPreviewBadge,
  initScroll,
  initProjects,
  initCertificates,
  initContact,
  initDocuments,
  initApps,
  initStories,
];
for (const part of parts) await start(part, context);
const askChat = await start(initChat, context);
await start(initSkills, context, { askChat });
await start(initCareer, context);
await start(initEntrances);
await start(initDotNav);
await start(countVisit, 'home', context);

// The admin's live preview waits for this.
window.SITE_READY = true;
dispatchEvent(new Event('site:ready'));
