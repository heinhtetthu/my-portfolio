// resume.html and cover-letter.html: show the location, phone and colours for one country (?for=singapore).
// tools/make-pdfs.js waits for <html data-ready> before it prints.
import { fetchContent, findPlace } from './core/content.js';
import { $$, loadStylesheet } from './core/dom.js';
import { THEMES, fontUrl } from './core/themes.js';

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
  document.documentElement.dataset.theme = place.theme || '';
  const { font } = THEMES[place.theme] || {};
  if (font) await loadStylesheet(fontUrl(font));
  await document.fonts.ready;
}

try {
  await fillPage();
} finally {
  document.documentElement.dataset.ready = 1;
}
