// Ask Allen: chat with the private clone. Its modes, tones and ideas are in ../ask-options.js.
// The conversation fills the screen, and everything that shapes an answer sits in the question box below it.
import { $, press } from '../../../js/core/dom.js';
import { privateApi } from '../api.js';
import { MODES, TONES } from '../ask-options.js';
import { markdown } from '../markdown.js';
import { session } from '../session.js';
import { button, h, iconButton, iconNode, openDialog, toast } from '../ui.js';
import { scholarshipLength, scholarshipTask } from './scholarship.js';

/** The clone ends an answer with this when it lacks a fact, see _worker.js/ask-prompts.js. */
const MISSING = /Missing from my notes:/i;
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

/** The answer, and what the clone said it was missing. Only the answer is copied, so the note never gets pasted. */
function splitAnswer(text) {
  const [answer, missing = ''] = text.split(MISSING);
  return answer.trim() ? { answer: answer.trim(), missing: missing.trim().replace(/\.$/, '') } : { answer: text };
}

/** Questions and answers to send along. A question that got no answer is left out. */
const conversation = () =>
  messages.filter((message, i) => !message.failed && !messages[i + 1]?.failed).slice(-SENT_BACK);

function getAnswer(body) {
  if (session.isPractice) return Promise.resolve({ answer: SAMPLE_ANSWER, scholarship: body.scholarship });
  return privateApi('ask', { method: 'POST', body });
}

/** Add a fact to the knowledge base. `missing` is what the clone said it didn't know. */
function openTeach(missing = '') {
  const input = h('textarea', { rows: 3, required: true, placeholder: "I'm free to start in March 2027" });
  const send = h('button', { type: 'submit', class: 'pri' }, 'Add it');
  const onsubmit = async (e) => {
    e.preventDefault();
    const fact = input.value.trim();
    if (!fact) return;
    send.disabled = true;
    try {
      await privateApi('kb', { method: 'POST', body: { add: missing ? `${missing}: ${fact}` : fact } });
      dialog.close();
      toast('Added to your knowledge base');
    } catch (error) {
      send.disabled = false;
      toast(`Couldn't save that: ${error.message}`, { duration: 8000 });
    }
  };
  const dialog = openDialog(
    'box',
    h('h2', {}, missing ? 'Fill in the gap' : 'Teach it a fact'),
    h(
      'form',
      { class: 'form', onsubmit },
      h(
        'label',
        { class: 'fd' },
        h(
          'span',
          {},
          missing ? `I didn't know this: ${missing}` : 'It goes into your knowledge base, for every answer.',
        ),
        input,
      ),
      h(
        'div',
        { class: 'foot' },
        button('Cancel', () => dialog.close(), { class: 'soft' }),
        send,
      ),
    ),
  );
  input.focus();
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
  function answerNode({ t: text, m, tn, s: scholarship, failed }) {
    const { answer, missing } = splitAnswer(text);
    const content = h('div', { class: 'answer' });
    content.innerHTML = markdown(answer); // markdown() escapes it
    if (failed) return h('article', {}, content, button('Try again', tryAgain, { class: 'soft sm' }));

    const length = scholarshipLength(answer, scholarship);
    const madeWith = [scholarshipTask(scholarship) || MODES[m]?.name, TONES[tn]].filter(Boolean).join(', ');
    const copy = async (e) => {
      const label = $('span', e.currentTarget);
      await navigator.clipboard.writeText(answer);
      label.textContent = 'Copied';
      setTimeout(() => (label.textContent = 'Copy'), 1500);
    };
    return h(
      'article',
      {},
      content,
      missing &&
        h(
          'p',
          { class: 'missing' },
          h('span', {}, `I didn't know: ${missing}`),
          button('Fill it in', () => openTeach(missing), { class: 'soft sm' }),
        ),
      h(
        'footer',
        {},
        button('Copy', copy, { class: 'soft sm', icon: 'copy' }),
        length?.isOver && button('Make it shorter', () => ask(length.shorten), { class: 'soft sm' }),
        length && h('b', { class: length.isOver ? 'over' : '' }, length.text),
        h('small', {}, madeWith),
      ),
    );
  }

  function drawConversation() {
    newChat.hidden = !messages.length;
    if (!messages.length) {
      const { welcome, help } = MODES[mode];
      log.replaceChildren(h('div', { class: 'welcome' }, h('h2', {}, welcome), h('p', {}, help), ideas()));
      return;
    }
    const nodes = messages.map((message) => (message.me ? h('p', { class: 'mine' }, message.t) : answerNode(message)));
    if (isBusy) nodes.push(h('p', { class: 'typing', 'aria-label': 'Writing' }, h('i'), h('i'), h('i')));
    log.replaceChildren(...nodes);
    // Start reading at the last question, not at the end of a long answer.
    const last = nodes.findLast((node) => node.matches('.mine'));
    log.scrollTop = last ? last.offsetTop - 20 : log.scrollHeight;
  }

  /** Example questions of the open mode. `onPicked` runs when one is chosen. */
  function ideas(onPicked = () => {}) {
    const { ideas: groups, editIdeas } = MODES[mode];
    const list = h('ul', { class: 'ideas' });
    const pick = (group, text) => {
      onPicked();
      tools?.pickIdea(group);
      if (editIdeas) setDraft(text);
      else ask(text);
    };
    const show = (group) =>
      list.replaceChildren(
        ...group.items.map((text) =>
          h(
            'li',
            {},
            button(text, () => pick(group, text)),
          ),
        ),
      );
    show(groups[0]);
    if (groups.length === 1) return list;
    const tabs = groups.map((group, i) =>
      h(
        'button',
        {
          type: 'button',
          'aria-pressed': i === 0,
          onclick(e) {
            press(tabs, e.currentTarget);
            show(group);
          },
        },
        group.group,
      ),
    );
    return h('div', {}, h('div', { class: 'facets' }, tabs), list);
  }
  function openIdeas() {
    const dialog = openDialog(
      'box wide',
      h(
        'header',
        {},
        h('h2', {}, 'Question ideas'),
        iconButton('Close', 'close', () => dialog.close()),
      ),
      ideas(() => dialog.close()),
    );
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
      ...(messages.length ? [button('Ideas', openIdeas, { class: 'pick more-ideas' })] : []),
    );
  }

  /** On wide screens the ideas stay beside the conversation. */
  let sideMode = '';
  function drawSide() {
    side.hidden = !messages.length;
    if (sideMode === mode) return; // keep the open tab
    sideMode = mode;
    side.replaceChildren(h('h2', {}, 'Question ideas'), ideas());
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
