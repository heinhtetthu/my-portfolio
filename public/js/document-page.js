// resume.html and cover-letter.html: show the location, phone and colours for one country (?for=singapore).
// The page stays hidden until that is done. <html data-ready> tells the pop-up (sections/documents.js)
// and tools/make-pdfs.js that it can be shown. Then comes the Ask Me button, which css/chat.css keeps off the PDFs.
import { loadSite } from './core/content.js';
import { $$ } from './core/dom.js';
import { applyTheme } from './core/theme.js';

const FONT_WAIT = 1500; // milliseconds. A slow font must not hold up the page
const root = document.documentElement;
const isInPopup = window !== window.top;

async function fillPage() {
  const context = await loadSite();
  const { site, place } = context;
  const values = { ...place, phoneDisplay: site.profile.phoneDisplay || site.profile.phone };
  for (const node of $$('[data-place]')) {
    const text = values[node.dataset.place];
    if (text) node.textContent = text;
  }
  const { fonts } = applyTheme(place.theme);
  await Promise.race([fonts, new Promise((done) => setTimeout(done, FONT_WAIT))]);
  return context;
}

let context;
try {
  context = await fillPage();
} finally {
  root.classList.remove('wait');
  root.dataset.ready = 1;
}
if (!isInPopup) {
  const { initChat } = await import('./chat/index.js');
  initChat(context);
  document.body.classList.add('has-ask');
  const { countVisit } = await import('./core/visit-counter.js');
  countVisit(location.pathname.includes('cover-letter') ? 'cover-letter' : 'resume', context);
}
