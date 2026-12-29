// Ask Allen: chat with the private clone. Its modes, tones and ideas are in ../ask-options.js.
// The conversation fills the screen, and everything that shapes an answer sits in the question box below it.
// Answers, ideas and the "Teach it a fact" pop-up are in the other ask-*.js files.
import { press } from '../../../js/core/dom.js';
import { privateApi } from '../api.js';
import { MODES, TONES } from '../ask-options.js';
import { session } from '../session.js';
import { button, h, iconNode, toast } from '../ui.js';
import { answerCard } from './ask-answer.js';
import { ideaList, openIdeas } from './ask-ideas.js';
import { openTeach } from './ask-teach.js';

const SENT_BACK = 12; // messages sent along so it can follow the conversation
const KEPT = 60; // messages kept in this browser
const BOX_HEIGHT = 220;
const SAMPLE_ANSWER =
  'This is a **sample answer**, so you can see how the screen works. Sign in to get real ones.\n\n' +
  '- Lists look like this\n- Copy takes the text without the note below\n\n' +
  'Missing from my notes: which project you are proudest of.';

const saved = (key, options, fallback) => {
  const value = localStorage.getItem(key);
  return Object.hasOwn(options, value) ? value : fallback;
};
let mode = saved('askMode', MODES, 'me');
let tone = saved('askTone', TONES, 'friendly');
/**
 * From Allen: { me: 1, t: text }. From the clone: { t: text, m: mode, tn: tone, s: scholarship }.
 * failed marks an answer that didn't come, so it isn't sent back as part of the conversation.
 */
let messages = JSON.parse(localStorage.getItem('askHist') || '[]');
let isBusy = false;
let draft = ''; // kept while other screens are open
let redraw = () => {}; // draws the screen that is open now, as an answer can come after switching screens

function setMessages(newMessages) {
  messages = newMessages.slice(-KEPT);
  localStorage.setItem('askHist', JSON.stringify(messages));
}

/** Questions and answers to send along. A question that got no answer is left out. */
const conversation = () =>
  messages.filter((message, i) => !message.failed && !messages[i + 1]?.failed).slice(-SENT_BACK);

function getAnswer(body) {
  if (session.isPractice) return Promise.resolve({ answer: SAMPLE_ANSWER, scholarship: body.scholarship });
  return privateApi('ask', { method: 'POST', body });
}

export function showAsk(main) {
  let tools = null; // the open mode's own controls, see `tools` in ask-options.js
  const log = h('div', { class: 'log', 'aria-live': 'polite' });
  const side = h('aside', { class: 'side', 'aria-label': 'Question ideas' });
  const box = h('textarea', { rows: 1, 'aria-label': 'Your question', value: draft });
  const note = h('p', { class: 'ask-note' });
  const toolbar = h('span', { class: 'ask-tools' });
  const send = h('button', { type: 'submit', class: 'pri' });
  const newChat = button('New chat', startNewChat, { class: 'soft', icon: 'plus' });

  // ---------- conversation ----------
  function drawConversation() {
    newChat.hidden = !messages.length;
    if (!messages.length) {
      const { welcome, help } = MODES[mode];
      log.replaceChildren(
        h('div', { class: 'welcome' }, h('h2', {}, welcome), h('p', {}, help), ideaList(MODES[mode].ideas, pickIdea)),
      );
      return;
    }
    const nodes = messages.map((message) =>
      message.me ? h('p', { class: 'mine' }, message.t) : answerCard(message, { onRetry: tryAgain, onAsk: ask }),
    );
    if (isBusy) nodes.push(h('p', { class: 'typing', 'aria-label': 'Writing' }, h('i'), h('i'), h('i')));
    log.replaceChildren(...nodes);
    // Start reading at the last question, not at the end of a long answer.
    const last = nodes.findLast((node) => node.matches('.mine'));
    log.scrollTop = last ? last.offsetTop - 20 : log.scrollHeight;
  }

  /** An idea is asked straight away, or only filled in when the mode lets Allen edit it first. */
  function pickIdea(text, group) {
    tools?.pickIdea(group);
    if (MODES[mode].editIdeas) setDraft(text);
    else ask(text);
  }

  function startNewChat() {
    const old = messages;
    const bringBack = () => {
      setMessages(old);
      redraw();
    };
    setMessages([]);
    draw();
    box.focus();
    toast('Started a new chat', { action: 'Undo', onAction: bringBack });
  }

  // ---------- question box ----------
  function setDraft(text) {
    box.value = text;
    drawBox();
    box.focus();
  }

  function drawBox() {
    draft = box.value;
    box.style.height = 'auto';
    box.style.height = `${Math.min(BOX_HEIGHT, box.scrollHeight)}px`;
    box.placeholder = tools?.placeholder() || 'Type your question';
    const emptyQuestion = !box.value.trim() && tools?.emptyQuestion();
    send.textContent = emptyQuestion ? emptyQuestion.label : 'Ask';
    send.disabled = isBusy || (!box.value.trim() && !emptyQuestion);
    const text = tools?.note();
    note.hidden = !text;
    note.textContent = text || '';
  }

  function drawToolbar() {
    tools = null;
    tools = MODES[mode].tools?.(() => tools && drawBox()) || null;
    const toneSelect = h(
      'select',
      {
        class: 'pick',
        'aria-label': 'Tone',
        onchange(e) {
          tone = e.target.value;
          localStorage.setItem('askTone', tone);
        },
      },
      Object.entries(TONES).map(([key, name]) => h('option', { value: key, selected: key === tone }, `${name} tone`)),
    );
    toolbar.replaceChildren(
      ...(tools?.nodes || []),
      toneSelect,
      ...(messages.length
        ? [button('Ideas', () => openIdeas(MODES[mode].ideas, pickIdea), { class: 'pick more-ideas' })]
        : []),
    );
  }

  /** On wide screens the ideas stay beside the conversation. */
  let sideMode = '';
  function drawSide() {
    side.hidden = !messages.length;
    if (sideMode === mode) return; // keep the open tab
    sideMode = mode;
    side.replaceChildren(h('h2', {}, 'Question ideas'), ideaList(MODES[mode].ideas, pickIdea));
  }

  function draw() {
    drawSide();
    drawToolbar();
    drawBox();
    drawConversation();
  }

  async function ask(text) {
    const question = text.trim();
    if (!question || isBusy) return;
    isBusy = true;
    const asked = { m: mode, tn: tone };
    const body = { q: question, mode, tone, history: conversation(), ...tools?.fields() };
    setMessages([...messages, { me: 1, t: question }]);
    box.value = '';
    draw();
    let reply;
    try {
      const { answer, scholarship } = await getAnswer(body);
      reply = { t: answer, ...asked, s: scholarship };
    } catch (e) {
      const reason = e.status === 401 ? 'Sign out, then sign in again with your GitHub token.' : e.message;
      reply = { t: `That didn't work: ${reason}`, ...asked, failed: 1 };
    }
    isBusy = false;
    setMessages([...messages, reply]);
    redraw();
  }
  function tryAgain() {
    const { t: question } = messages.at(-2);
    setMessages(messages.slice(0, -2));
    ask(question);
  }

  // ---------- screen ----------
  const modeButtons = Object.entries(MODES).map(([key, { icon, name }]) =>
    h(
      'button',
      {
        type: 'button',
        'data-key': key,
        'aria-pressed': key === mode,
        onclick(e) {
          mode = key;
          localStorage.setItem('askMode', mode);
          press(modeButtons, e.currentTarget);
          e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'center' });
          draw();
        },
      },
      iconNode(icon),
      name,
    ),
  );
  const submit = (e) => {
    e?.preventDefault();
    ask(box.value || (tools?.emptyQuestion() || {}).text || '');
  };
  box.oninput = drawBox;
  box.onkeydown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) submit(e);
  };
  main.append(
    h(
      'header',
      { class: 'ask-top' },
      h('h1', {}, 'Ask Allen'),
      button('Teach it a fact', () => openTeach(), { class: 'soft', icon: 'teach' }),
      newChat,
    ),
    h('div', { class: 'modes' }, modeButtons),
    h('div', { class: 'talk' }, log, side),
    h('form', { class: 'composer', onsubmit: submit }, note, box, h('div', { class: 'ask-bar' }, toolbar, send)),
  );
  redraw = draw;
  draw();
}
