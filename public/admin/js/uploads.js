// Upload files straight to the repository.
import { esc } from '../../js/core/dom.js';
import { readFile, writeFile } from './api.js';
import { toast } from './ui.js';

const MAX_SIZE = 20e6;
/** 'public/img/a.png' is served as 'img/a.png'. */
export const servedPath = (path) => path.replace(/^public\//, '');

/** Let Allen pick a file and upload it to `path`, or to the image folder. Then calls onDone(path). */
export function pickAndUpload(accept, path, onDone) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = accept;
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    if (file.size > MAX_SIZE) return toast('That file is over 20 MB. Please pick a smaller one.');
    const target = path || `public/img/${file.name.replace(/[^\w.-]/g, '-')}`;
    try {
      await upload(target, file);
      onDone(target);
    } catch (e) {
      toast(`Upload failed: ${esc(e.message)}`, 8000);
    }
  };
  input.click();
}

async function upload(path, file) {
  toast(`Uploading ${esc(file.name)}...`, 0);
  const existing = await readFile(path).catch(() => null);
  const bytes = new Uint8Array(await file.arrayBuffer());
  await writeFile(path, bytes, `Upload ${servedPath(path)} from admin`, existing?.sha);
  toast(`Uploaded ${esc(servedPath(path))}`);
}
