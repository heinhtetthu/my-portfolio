// Edits the knowledge base behind Ask Allen. It lives in Cloudflare storage, not in content.json.
import { $, $$, esc } from '../../../js/core/dom.js';
import { privateApi } from '../api.js';
import { heading, toast } from '../ui.js';

const HELP =
  "Everything your clone knows about you, beyond what's on the site. Write it like notes to yourself. Use <b>## Headings</b> to group things. It's private: it lives in your Cloudflare storage, not on the site or in GitHub.";
let savedText = '';

export const isKnowledgeDirty = () => Boolean($('#kbt')) && $('#kbt').value !== savedText;

/** One button per ## heading that jumps to it. */
function drawHeadings() {
  const box = $('#kbt');
  if (!box) return;
  $('#kbn').innerHTML = [...box.value.matchAll(/^##\s+(.+)$/gm)]
    .map((match) => `<button type="button" data-at="${match.index}">${esc(match[1])}</button>`)
    .join('');
  $$('#kbn button').forEach((button) => {
    button.onclick = () => {
      const at = +button.dataset.at;
      const lineHeight = parseFloat(getComputedStyle(box).lineHeight) || 22;
      box.focus();
      box.setSelectionRange(at, at);
      box.scrollTop = (box.value.slice(0, at).split('\n').length - 2) * lineHeight;
    };
  });
}

function drawState() {
  const isDirty = isKnowledgeDirty();
  $('#kbs').disabled = !isDirty;
  $('#kbm').textContent = isDirty ? 'Unsaved changes' : `${savedText.length.toLocaleString()} characters · saved`;
}

export async function saveKnowledge() {
  const box = $('#kbt');
  if (!box) return;
  $('#kbs').disabled = true;
  try {
    const text = box.value;
    const { size } = await privateApi('kb', { method: 'PUT', body: { text } });
    savedText = text;
    $('#kbm').textContent = `${size.toLocaleString()} characters · saved just now`;
    toast('Knowledge saved. Your clone is up to date.');
  } catch (e) {
    $('#kbs').disabled = false;
    toast(`Save failed: ${esc(e.message)}`, 8000);
  }
}

export async function showKnowledge(main, { section }) {
  savedText = '';
  main.innerHTML = `${heading(section.label, HELP, '<span class="kbm" id="kbm">Loading...</span><button type="button" class="pri" id="kbs" disabled>Save knowledge</button>')}
    <div class="kbnav" id="kbn"></div>
    <textarea id="kbt" class="kbt" spellcheck="true" placeholder="Loading..."></textarea>`;
  const box = $('#kbt');
  const state = $('#kbm');
  let timer;
  box.oninput = () => {
    drawState();
    clearTimeout(timer);
    timer = setTimeout(drawHeadings, 400);
  };
  $('#kbs').onclick = saveKnowledge;
  try {
    const { text, updated } = await privateApi('kb');
    if (!box.isConnected) return;
    savedText = text;
    box.value = text;
    box.placeholder = '## About me\n- ...';
    state.textContent = `${text.length.toLocaleString()} characters${updated ? ` · updated ${new Date(updated).toLocaleString()}` : ''}`;
    drawHeadings();
  } catch (e) {
    state.textContent = e.status === 401 ? 'Sign in again to load it' : `Couldn't load: ${e.message}`;
  }
}
