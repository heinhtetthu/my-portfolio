// Ask Allen: chat with the private clone. Its modes and tones are in ../ask-options.js.
import { $, $$, esc, press } from '../../../js/core/dom.js';
import { privateApi } from '../api.js';
import { MODES, TONES } from '../ask-options.js';
import { FACE, icon } from '../icons.js';
import { markdown } from '../markdown.js';
import { heading, toast } from '../ui.js';
import { scholarshipCount, scholarshipTask } from './scholarship.js';

const HELP =
  'Ask anything about you, or have it write for you. It answers from your knowledge base and your site, in your voice. Only you can use it.';
/** The clone ends an answer with this when it lacks a fact, see _worker.js/ask-prompts.js. */
const MISSING = /Missing from my notes:/i;
const SENT_BACK = 12; // messages sent along so it can follow the conversation
const KEPT = 60; // messages kept in this browser

const saved = (key, options, fallback) => {
  const value = localStorage.getItem(key);
  return Object.hasOwn(options, value) ? value : fallback;
};
let mode = saved('askMode', MODES, 'me');
let tone = saved('askTone', TONES, 'friendly');
/** Messages: { me: 1, t: text } from Allen, { t: text, m: mode, tn: tone, s: scholarship } from the clone. */
let messages = JSON.parse(localStorage.getItem('askHist') || '[]');
let isBusy = false;
/** The open mode's own controls, or null. See `panel` in ask-options.js. */
let panel = null;

const modeButton = ([key, { icon: name, name: label, help }]) =>
  `<button type="button" data-key="${key}" aria-pressed="${key === mode}"><span>${icon(name, 'ic big')}</span><b>${label}</b><small>${help}</small></button>`;
const toneButton = ([key, label]) =>
  `<button type="button" data-key="${key}" aria-pressed="${key === tone}">${label}</button>`;
const cloneBubble = (content, attributes = '') =>
  `<div class="msg ai"${attributes}><img src="${FACE}" alt="">${content}</div>`;

/** The answer without the note to Allen at the end, so it never gets pasted into a form. */
const answerOnly = (text) => text.split(MISSING)[0].trim() || text;

function messageHtml(message, i) {
  if (message.me) return `<div class="msg me"><p>${esc(message.t).replace(/\n/g, '<br>')}</p></div>`;
  const addFact = MISSING.test(message.t) ? `<button type="button" data-fact="${i}">Add the missing fact</button>` : '';
  const madeWith = [MODES[message.m]?.name, scholarshipTask(message.s), TONES[message.tn]].filter(Boolean).join(' · ');
  return cloneBubble(`<div class="bub">${markdown(message.t)}
      <div class="mact"><button type="button" data-copy="${i}">Copy</button>${addFact}${scholarshipCount(answerOnly(message.t), message.s)}<small>${madeWith}</small></div>
    </div>`);
}

const WELCOME = `<div class="hi"><img src="${FACE}" alt="" class="bob"><p><b>Hey, it's you. Well, me.</b> Ask me what a recruiter, interviewer or friend would ask, and I'll answer the way you would.</p></div>`;

function drawMessages() {
  const log = $('#alog');
  if (!log) return; // another screen was opened while the answer was on its way
  log.innerHTML = messages.map(messageHtml).join('') || WELCOME;
  $$('[data-copy]', log).forEach((button) => {
    button.onclick = async () => {
      await navigator.clipboard.writeText(answerOnly(messages[+button.dataset.copy].t));
      button.textContent = 'Copied';
      setTimeout(() => (button.textContent = 'Copy'), 1500);
    };
  });
  $$('[data-fact]', log).forEach((button) => {
    button.onclick = () => {
      const fact = messages[+button.dataset.fact].t.split(MISSING)[1] || '';
      $('#tq').value = `${fact.trim().replace(/\.$/, '')}: `;
      $('#tq').focus();
    };
  });
  $$('[data-say]', log).forEach((button) => (button.onclick = () => send(button.dataset.say)));
  log.scrollTop = log.scrollHeight;
}

function drawPanel() {
  const element = $('#askPanel');
  element.innerHTML = '';
  const setDraft = (text) => {
    $('#aq').value = text;
    $('#aq').dispatchEvent(new Event('input'));
    $('#aq').focus();
  };
  panel = MODES[mode].panel?.(element, { ask: send, setDraft }) || null;
}

function drawStarters() {
  $('#ast').innerHTML = MODES[mode].starters.map((text) => `<button type="button">${esc(text)}</button>`).join('');
  $$('#ast button').forEach((button) => (button.onclick = () => send(button.textContent)));
}

async function send(text) {
  const question = text.trim();
  if (!question || isBusy) return;
  isBusy = true;
  $('#aq').value = '';
  $('#aq').style.height = '';
  $('#asend').disabled = true;
  const history = messages.slice(-SENT_BACK);
  const asked = { m: mode, tn: tone };
  messages.push({ me: 1, t: question });
  drawMessages();
  $('#alog').insertAdjacentHTML(
    'beforeend',
    cloneBubble('<div class="bub dots"><i></i><i></i><i></i></div>', ' id="typing"'),
  );
  $('#alog').scrollTop = $('#alog').scrollHeight;
  try {
    const body = { q: question, mode, tone, history, ...panel?.fields() };
    const { answer, scholarship } = await privateApi('ask', { method: 'POST', body });
    messages.push({ t: answer, ...asked, s: scholarship });
  } catch (e) {
    const reason =
      e.status === 401
        ? 'I only talk to Allen. Sign out and sign in again with your GitHub token.'
        : `Sorry, ${e.message}`;
    messages.push({ t: reason, m: mode });
  }
  messages = messages.slice(-KEPT);
  localStorage.setItem('askHist', JSON.stringify(messages));
  isBusy = false;
  drawMessages();
  if ($('#asend')) {
    $('#asend').disabled = false;
    $('#aq').focus();
  }
}

async function teach(event) {
  event.preventDefault();
  const fact = $('#tq').value.trim();
  if (!fact) return;
  try {
    await privateApi('kb', { method: 'POST', body: { add: fact } });
    $('#tq').value = '';
    toast('Got it. Your clone knows that now.');
  } catch (e) {
    toast(`Couldn't save that: ${esc(e.message)}`, 8000);
  }
}

export function showAsk(main) {
  main.innerHTML = `${heading('Ask Allen <span class="pill">your clone</span>', HELP, '<button type="button" class="ghost" id="askClr">New chat</button>')}
    <div class="modes">${Object.entries(MODES).map(modeButton).join('')}</div>
    <div class="tones">${icon('tone')}<span>Tone</span>${Object.entries(TONES).map(toneButton).join('')}</div>
    <div id="askPanel"></div>
    <div class="chatbox">
      <div class="log" id="alog"></div><div class="starters" id="ast"></div>
      <form class="ask" id="aform">
        <textarea id="aq" rows="2" placeholder="Ask me anything... (Enter to send, Shift+Enter for a new line)"></textarea>
        <button type="submit" class="pri" id="asend"${isBusy ? ' disabled' : ''}>Ask</button>
      </form>
    </div>
    <form class="teach" id="teach">
      <span>${icon('teach')}</span><input id="tq" placeholder="Teach your clone a new fact, e.g. I'm free to start in March 2027">
      <button type="submit">Add to knowledge</button>
    </form>`;
  drawMessages();
  drawStarters();

  const modeButtons = $$('.modes button');
  modeButtons.forEach((button) => {
    button.onclick = () => {
      mode = button.dataset.key;
      localStorage.setItem('askMode', mode);
      press(modeButtons, button);
      drawStarters();
      drawPanel();
    };
  });
  const toneButtons = $$('.tones button');
  toneButtons.forEach((button) => {
    button.onclick = () => {
      tone = button.dataset.key;
      localStorage.setItem('askTone', tone);
      press(toneButtons, button);
    };
  });
  $('#askClr').onclick = () => {
    messages = [];
    localStorage.removeItem('askHist');
    drawMessages();
  };

  const box = $('#aq');
  box.onkeydown = (e) => {
    if (e.key !== 'Enter' || e.shiftKey) return;
    e.preventDefault();
    send(box.value);
  };
  box.oninput = () => {
    box.style.height = 'auto';
    box.style.height = `${Math.min(220, box.scrollHeight)}px`;
  };
  drawPanel();
  $('#aform').onsubmit = (e) => {
    e.preventDefault();
    send(box.value);
  };
  $('#teach').onsubmit = teach;
}
