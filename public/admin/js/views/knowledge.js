// Edits the knowledge base behind Ask Allen. It lives in Cloudflare storage, not in content.json.
import { privateApi } from '../api.js';
import { button, debounce, h, heading, toast } from '../ui.js';

const HELP =
  "What Ask Allen knows about you beyond the site. Write it like notes to yourself, with ## for headings. It's private.";

// Kept while other screens are open, so that text not saved yet is still there when Allen comes back.
let text = '';
let savedText = '';
let drawState = () => {};

export const isKnowledgeDirty = () => text !== savedText;

export async function saveKnowledge() {
  if (!isKnowledgeDirty()) return;
  const sent = text;
  try {
    await privateApi('kb', { method: 'PUT', body: { text: sent } });
    savedText = sent;
    toast('Knowledge base saved');
  } catch (e) {
    toast(`Couldn't save: ${e.message}`, { duration: 8000 });
  }
  drawState();
}

/** One button per ## heading that jumps to it. */
function headingButtons(box) {
  return [...text.matchAll(/^##\s+(.+)$/gm)].map(({ 1: title, index }) =>
    button(title, () => {
      const linesAbove = text.slice(0, index).split('\n').length - 2;
      box.focus();
      box.setSelectionRange(index, index);
      box.scrollTop = linesAbove * parseFloat(getComputedStyle(box).lineHeight);
    }),
  );
}

export async function showKnowledge(main, { section }) {
  const state = h('span', { class: 'quiet' }, 'Loading');
  const save = button('Save', saveKnowledge, { class: 'pri', disabled: true });
  const headings = h('nav', { class: 'facets', 'aria-label': 'Headings' });
  const box = h('textarea', { class: 'kb', spellcheck: 'true', 'aria-label': 'Knowledge base', disabled: true });
  const drawHeadings = () => headings.replaceChildren(...headingButtons(box));
  const drawHeadingsSoon = debounce(drawHeadings, 400);
  box.oninput = () => {
    text = box.value;
    drawState();
    drawHeadingsSoon();
  };
  drawState = () => {
    save.disabled = !isKnowledgeDirty();
    state.textContent = isKnowledgeDirty() ? 'Not saved yet' : `${text.length.toLocaleString()} characters, saved`;
  };
  main.append(
    heading(section.label, HELP, h('div', { class: 'acts' }, state, save)),
    h('div', { class: 'kb-cols' }, headings, box),
  );

  if (!isKnowledgeDirty()) {
    try {
      const { text: loaded } = await privateApi('kb');
      if (!box.isConnected) return; // another screen was opened meanwhile
      text = savedText = loaded;
    } catch (e) {
      state.textContent = e.status === 401 ? 'Sign in again to load it' : `Couldn't load it: ${e.message}`;
      return;
    }
  }
  box.disabled = false;
  box.value = text;
  drawState();
  drawHeadings();
}
