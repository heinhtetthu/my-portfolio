// resume.html and cover-letter.html: show the location, phone and colours for one country (?for=singapore).
// The page stays hidden until that is done. <html data-ready> tells the pop-up (sections/documents.js)
// and tools/make-pdfs.js that it can be shown.
import { fetchContent, findPlace } from './core/content.js';
import { $$, loadStylesheet } from './core/dom.js';
import { THEMES, fontUrl } from './core/themes.js';

const FONT_WAIT = 1500; // milliseconds. A slow font must not hold up the page
const root = document.documentElement;

async function loadFonts({ font } = {}) {
  if (font) await loadStylesheet(fontUrl(font));
  document.body.getBoundingClientRect(); // makes the browser notice which fonts the page needs
  await document.fonts.ready;
}

async function fillPage() {
  const site = await fetchContent();
  const slug = (new URLSearchParams(location.search).get('for') || '').toLowerCase();
  const place = findPlace(site, slug);
  const { phone, phoneDisplay } = place.phone ? place : site.profile;
  const values = { ...place, phoneDisplay: phoneDisplay || phone };
  for (const node of $$('[data-place]')) {
    const text = values[node.dataset.place];
    if (text) node.textContent = text;
  }
  root.dataset.theme = place.theme || '';
  await Promise.race([loadFonts(THEMES[place.theme]), new Promise((done) => setTimeout(done, FONT_WAIT))]);
}

try {
  await fillPage();
} finally {
  root.classList.remove('wait');
  root.dataset.ready = 1;
}
