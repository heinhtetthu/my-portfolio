// Replaces files on the site. They are saved to GitHub straight away, without Save and publish.
import { $$, esc } from '../../../js/core/dom.js';
import { heading, toast } from '../ui.js';
import { pickAndUpload, servedPath } from '../uploads.js';

/** A file without a path goes to img/ under its own name. */
const FILES = [
  { name: 'Profile photo', path: 'public/img/allen.jpg', accept: 'image/jpeg', help: 'Square JPG, about 400 x 400.' },
  {
    name: 'Icon (SVG)',
    path: 'public/favicon.svg',
    accept: 'image/svg+xml',
    help: 'The face icon browsers show first.',
  },
  { name: 'Big icon', path: 'public/favicon-192.png', accept: 'image/png', help: 'PNG, 192 x 192.' },
  { name: 'Small icon', path: 'public/favicon-32.png', accept: 'image/png', help: 'PNG, 32 x 32.' },
  { name: 'Any image', path: '', accept: 'image/*', help: 'Uploads to img/. Use the path in an app.' },
];
const HELP =
  "Replace a file on the site. It's saved to GitHub straight away and goes live in about a minute. Resume and cover letter PDFs are made automatically from the resume pages, so they don't need uploading.";

const card = ({ name, path, help }) => `<div class="file">
    <b>${name}</b><p>${help}${path && `<br>${servedPath(path)}`}</p><button type="button" class="pri">Upload</button>
  </div>`;

export function showFiles(main, { section }) {
  main.innerHTML = `${heading(section.label, HELP)}<div class="files">${FILES.map(card).join('')}</div>`;
  $$('.file button', main).forEach((button, i) => {
    const { name, path, accept } = FILES[i];
    button.onclick = () =>
      pickAndUpload(accept, path, (uploaded) =>
        toast(`${name} uploaded as <b>${esc(servedPath(uploaded))}</b>. Live in about a minute.`, 8000),
      );
  });
}
