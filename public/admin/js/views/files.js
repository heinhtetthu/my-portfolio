// Replaces files on the site. They go to GitHub straight away, without the Publish button.
import { acceptDrops, uploadTo } from '../uploads.js';
import { button, h, heading, iconNode } from '../ui.js';

/** A file without a path goes to img/ under its own name. */
const FILES = [
  { name: 'Profile photo', path: 'img/allen.jpg', accept: 'image/jpeg', help: 'Square JPG, about 400 x 400' },
  { name: 'Icon', path: 'favicon.svg', accept: 'image/svg+xml', help: 'SVG, shown first by browsers' },
  { name: 'Big icon', path: 'favicon-192.png', accept: 'image/png', help: 'PNG, 192 x 192' },
  { name: 'Small icon', path: 'favicon-32.png', accept: 'image/png', help: 'PNG, 32 x 32' },
  { name: 'Any other image', path: '', accept: 'image/*', help: 'Goes to img/, ready to use in an app' },
];
const HELP =
  'Drop a new file on a tile to replace it. Files go live straight away, without the Publish button. Resume and cover letter PDFs are made for you.';

function tile({ name, path, accept, help }) {
  const picture = path ? h('img', { src: `/${path}`, alt: '' }) : h('span', { class: 'ph' }, iconNode('upload'));
  const upload = async (dropped) => {
    const uploaded = await uploadTo(path, accept, dropped);
    if (uploaded && path) picture.src = uploaded.url;
  };
  const box = h(
    'div',
    { class: 'tile drop' },
    picture,
    h('b', {}, name),
    h('small', {}, help),
    button(path ? 'Replace' : 'Choose a file', () => upload(), { class: 'soft' }),
  );
  acceptDrops(box, upload);
  return box;
}

export function showFiles(main, { section }) {
  main.append(heading(section.label, HELP), h('div', { class: 'tiles' }, FILES.map(tile)));
}
