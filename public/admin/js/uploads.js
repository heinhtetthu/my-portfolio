// Upload files straight to the repository.
import { readFile, writeFile } from './api.js';
import { session } from './session.js';
import { h, toast } from './ui.js';

const MAX_SIZE = 20e6;

const chooseFile = (accept) =>
  new Promise((resolve) => {
    const input = h('input', { type: 'file', accept });
    input.onchange = () => resolve(input.files[0]);
    input.oncancel = () => resolve(null);
    input.click();
  });

async function send(path, file) {
  if (session.isPractice) return;
  const existing = await readFile(path).catch((e) => {
    if (e.status !== 404) throw e;
  });
  const bytes = new Uint8Array(await file.arrayBuffer());
  await writeFile(path, bytes, `Upload ${path.replace(/^public\//, '')} from admin`, existing?.sha);
}

/**
 * Upload `dropped`, or a file Allen picks, to `target` (or to img/ under its own name).
 * Returns { path, url }: where the site serves it, and an address that shows it right now. null when nothing was sent.
 */
export async function uploadTo(target, accept, dropped) {
  const file = dropped || (await chooseFile(accept));
  if (!file) return null;
  const allowed = accept.endsWith('/*') ? file.type.startsWith(accept.slice(0, -1)) : file.type === accept;
  if (!allowed) {
    toast(`That file type doesn't fit here. It needs to be ${accept === 'image/*' ? 'an image' : accept}.`);
    return null;
  }
  if (file.size > MAX_SIZE) {
    toast('That file is over 20 MB. Pick a smaller one.');
    return null;
  }
  const path = target || `img/${file.name.replace(/[^\w.-]/g, '-')}`;
  toast(`Uploading ${file.name}`, { duration: 0 });
  try {
    await send(`public/${path}`, file);
  } catch (e) {
    toast(`Upload failed: ${e.message}`, { duration: 9000 });
    return null;
  }
  toast(session.isPractice ? 'Practice mode: nothing was uploaded.' : `${path} uploaded. Live in about a minute.`);
  return { path, url: URL.createObjectURL(file) };
}

/** Let files be dropped on `node`. */
export function acceptDrops(node, onFile) {
  const mark = (isOver) => (e) => {
    e.preventDefault();
    node.classList.toggle('over', isOver);
  };
  node.addEventListener('dragover', mark(true));
  node.addEventListener('dragleave', mark(false));
  node.addEventListener('drop', (e) => {
    mark(false)(e);
    if (e.dataTransfer.files[0]) onFile(e.dataTransfer.files[0]);
  });
}
