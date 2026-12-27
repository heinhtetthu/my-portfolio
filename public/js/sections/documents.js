// "My resume" and "Cover letter" open in a pop-up, with a PDF to download.
import { $, $$ } from '../core/dom.js';

const DOCUMENTS = {
  resume: { title: 'Resume', file: 'Hein_Htet_Thu_Resume.pdf' },
  'cover-letter': { title: 'Cover letter', file: 'Hein_Htet_Thu_Cover_Letter.pdf' },
};

export function initDocuments({ place }) {
  const dialog = $('#doc');
  const download = $('#dl');
  const pageOf = (name) => `/${name}.html${place.slug ? `?for=${place.slug}` : ''}`;
  const pdfOf = (name) => `/${name}${place.slug ? `-${place.slug}` : ''}.pdf`;

  for (const link of $$('[data-doc]')) {
    const name = link.dataset.doc;
    link.href = pageOf(name); // for opening in a new tab
    link.onclick = (e) => {
      e.preventDefault();
      $('#dt').textContent = DOCUMENTS[name].title;
      $('#df').src = pageOf(name);
      download.href = pdfOf(name);
      download.download = DOCUMENTS[name].file;
      dialog.showModal();
    };
  }
  $('#dx').onclick = () => dialog.close();
  dialog.onclick = (e) => {
    if (e.target === dialog) dialog.close();
  };
}
