// "My resume" and "Cover letter" open in a pop-up, with a PDF to download.
// Each document has its own frame, loaded before it is asked for, so the pop-up opens with the page already in it.
import { $, $$, el } from '../core/dom.js';

const DOCUMENTS = {
  resume: { title: 'Resume', file: 'Hein_Htet_Thu_Resume.pdf' },
  'cover-letter': { title: 'Cover letter', file: 'Hein_Htet_Thu_Cover_Letter.pdf' },
};
const LOAD_AHEAD_AFTER = 300; // milliseconds, so the page itself goes first
const READY_TIMEOUT = 6000;

/** Settles when document-page.js has filled in the page, or after a while if something is wrong with it. */
async function whenReady(frame) {
  await new Promise((done) => (frame.onload = done));
  const root = frame.contentDocument.documentElement;
  if (root.dataset.ready) return;
  await new Promise((done) => {
    new MutationObserver(done).observe(root, { attributeFilter: ['data-ready'] });
    setTimeout(done, READY_TIMEOUT);
  });
}

export function initDocuments({ place }) {
  const dialog = $('#doc');
  const download = $('#dl');
  const pages = $('.dp', dialog);
  const frames = {};
  const pageOf = (name) => `/${name}${place.slug ? `?for=${place.slug}` : ''}`;
  const pdfOf = (name) => `/${name}${place.slug ? `-${place.slug}` : ''}.pdf`;

  const load = (name) => {
    if (frames[name]) return;
    const frame = el('iframe', { title: DOCUMENTS[name].title, src: pageOf(name) });
    frames[name] = frame;
    whenReady(frame).then(() => frame.classList.add('ready'));
    pages.append(frame);
  };
  const open = (name) => {
    load(name);
    for (const [key, frame] of Object.entries(frames)) frame.classList.toggle('on', key === name);
    $('#dt').textContent = DOCUMENTS[name].title;
    download.href = pdfOf(name);
    download.download = DOCUMENTS[name].file;
    dialog.showModal();
  };

  for (const link of $$('[data-doc]')) {
    const name = link.dataset.doc;
    link.href = pageOf(name); // for opening in a new tab
    link.onpointerenter = link.onfocus = () => load(name);
    link.onclick = (e) => {
      e.preventDefault();
      open(name);
    };
  }
  $('#dx').onclick = () => dialog.close();
  dialog.onclick = (e) => {
    if (e.target === dialog) dialog.close();
  };
  setTimeout(() => Object.keys(DOCUMENTS).forEach(load), LOAD_AHEAD_AFTER);
}
