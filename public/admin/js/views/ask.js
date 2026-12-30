// Ask Allen: chat with the private clone. Its modes, tones and ideas are in ../ask-options.js.
// The conversation fills the screen, and everything that shapes an answer sits in the question box below it.
// Questions, answers, ideas, the history and the "Teach it a fact" pop-up are in the other ask-*.js files.
// The conversations themselves are kept by ../chats.js.
import { press } from '../../../js/core/dom.js';
import { privateApi } from '../api.js';
import { MODES, TONES } from '../ask-options.js';
import { loadChats, openChat, saveChat, setMessages, startChat, switchChat, watchChats } from '../chats.js';
import { dropdown } from '../dropdown.js';
import { session } from '../session.js';
import { button, h, iconNode, toast } from '../ui.js';
import { answerCard } from './ask-answer.js';
import { historyList, openHistory } from './ask-history.js';
import { ideaList, openIdeas } from './ask-ideas.js';
import { questionCard } from './ask-question.js';
import { openTeach } from './ask-teach.js';

const SENT_BACK = 12; // messages sent along so it can follow the conversation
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
let waiting = null; // the chat whose answer is on its way
let editing = -1; // the question being changed
let sideTab = 'chats';
let draft = ''; // kept while other screens are open
let redraw = () => {}; // draws the screen that is open now, as an answer can come after switching screens

/** Questions and answers to send along. A question that got no answer is left out. */
const conversation = (messages) =>
  messages.filter((message, i) => !message.failed && !messages[i + 1]?.failed).slice(-SENT_BACK);

function getAnswer(body) {
  if (session.isPractice) return Promise.resolve({ answer: SAMPLE_ANSWER, scholarship: body.scholarship });
  return privateApi('ask', { method: 'POST', body });
}

export function showAsk(main) {
  let tools = null; // the open mode's own controls, see `tools` in ask-options.js
  const log = h('div', { class: 'log', 'aria-live': 'polite' });
  const side = h('aside', { class: 'side', 'aria-label': 'Your chats and question ideas' });
  const box = h('textarea', { rows: 1, 'aria-label': 'Your question', value: draft });
  const note = h('p', { class: 'ask-note' });
  const toolbar = h('span', { class: 'ask-tools' });
  const send = h('button', { type: 'submit', class: 'pri' });
  const newChat = button('New chat', startNewChat, { class: 'soft', icon: 'plus' });

  // ---------- conversation ----------
  function drawConversation() {
    const { messages } = openChat();
    newChat.hidden = !messages.length;
    if (!messages.length) {
      const { welcome, help } = MODES[mode];
      log.replaceChildren(
        h('div', { class: 'welcome' }, h('h2', {}, welcome), h('p', {}, help), ideaList(MODES[mode].ideas, pickIdea)),
      );
      return;
    }
    const nodes = messages.map((message, i) =>
      message.me
        ? questionCard(message.t, {
            isEditing: i === editing,
            canEdit: !waiting,
            onEdit: () => edit(i),
            onCancel: () => edit(-1),
            onResend: (text) => askAgain(i, text),
          })
        : answerCard(message, {
            isLast: i === messages.length - 1 && !waiting,
            onRetry: () => askAgain(i - 1, messages[i - 1].t),
            onAsk: ask,
          }),
    );
    if (waiting === openChat())
      nodes.push(h('p', { class: 'typing', 'aria-label': 'Writing' }, h('i'), h('i'), h('i')));
    else if (messages.at(-1).me)
      nodes.push(button('Get an answer', () => askAgain(messages.length - 1, messages.at(-1).t), { class: 'soft sm' }));
    const { scrollTop } = log;
    log.replaceChildren(...nodes);
    if (editing >= 0) {
      log.scrollTop = scrollTop;
      return;
    }
    // Start reading at the last question, not at the end of a long answer.
    const last = nodes.findLast((node) => node.matches('.mine'));
    log.scrollTop = last ? last.offsetTop - 20 : log.scrollHeight;
  }

  function edit(index) {
    const { scrollTop } = log;
    editing = index;
    drawConversation();
    log.scrollTop = scrollTop;
  }

  /** An idea is asked straight away, or only filled in when the mode lets Allen edit it first. */
  function pickIdea(text, group) {
    tools?.pickIdea(group);
    if (MODES[mode].editIdeas) setDraft(text);
    else ask(text);
  }

  function startNewChat() {
    startChat();
    editing = -1;
    draw();
    box.focus();
  }

  /** Another chat was opened: go on in the mode it was in. */
  function showOpenChat() {
    editing = -1;
    const { mode: itsMode } = openChat();
    if (Object.hasOwn(MODES, itsMode)) setMode(itsMode);
    draw();
  }
  const historyActions = { onOpen: showOpenChat, onChange: () => draw() };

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
    send.disabled = Boolean(waiting) || (!box.value.trim() && !emptyQuestion);
    const text = tools?.note();
    note.hidden = !text;
    note.textContent = text || '';
  }

  function drawToolbar() {
    tools = null;
    tools = MODES[mode].tools?.(() => tools && drawBox()) || null;
    const toneMenu = dropdown({
      label: 'Tone',
      className: 'pick',
      value: tone,
      options: Object.entries(TONES).map(([key, name]) => [key, `${name} tone`]),
      onchange(key) {
        tone = key;
        localStorage.setItem('askTone', tone);
      },
    });
    toolbar.replaceChildren(
      ...(tools?.nodes || []),
      toneMenu,
      ...(openChat().messages.length
        ? [button('Ideas', () => openIdeas(MODES[mode].ideas, pickIdea), { class: 'pick more-ideas' })]
        : []),
    );
  }

  // ---------- beside the conversation, on wide screens ----------
  const chatList = historyList(historyActions);
  const ideas = h('div');
  const sideTabs = [
    ['chats', 'Your chats'],
    ['ideas', 'Question ideas'],
  ].map(([key, name]) =>
    h(
      'button',
      {
        type: 'button',
        'data-key': key,
        onclick() {
          sideTab = key;
          drawSide();
        },
      },
      name,
    ),
  );
  const tabs = h('div', { class: 'seg small' }, sideTabs);
  side.append(tabs, chatList, ideas);
  let ideasMode = '';
  function drawSide() {
    // An empty chat has the ideas in the middle already.
    const tab = openChat().messages.length ? sideTab : 'chats';
    press(
      sideTabs,
      sideTabs.find((node) => node.dataset.key === tab),
    );
    sideTabs[1].hidden = !openChat().messages.length;
    tabs.classList.toggle('single', sideTabs[1].hidden);
    chatList.hidden = tab !== 'chats';
    ideas.hidden = tab !== 'ideas';
    chatList.draw();
    popupList?.draw();
    if (ideasMode === mode) return; // keep the open group
    ideasMode = mode;
    ideas.replaceChildren(ideaList(MODES[mode].ideas, pickIdea));
  }
  let popupList = null;
  const historyButton = button('History', () => (popupList = openHistory(historyActions)), {
    class: 'soft more-ideas',
    icon: 'history',
  });

  let shownChat = null;
  function draw() {
    shownChat = openChat();
    drawSide();
    drawToolbar();
    drawBox();
    drawConversation();
  }

  async function ask(text) {
    const question = text.trim();
    if (!question || waiting) return;
    const chat = openChat();
    waiting = chat;
    editing = -1;
    const asked = { m: mode, tn: tone };
    const body = { q: question, mode, tone, history: conversation(chat.messages), ...tools?.fields() };
    chat.mode = mode;
    setMessages(chat, [...chat.messages, { me: 1, t: question }]);
    draw();
    let reply;
    try {
      const { answer, scholarship } = await getAnswer(body);
      reply = { t: answer, ...asked, s: scholarship };
    } catch (e) {
      const reason = e.status === 401 ? 'Sign out, then sign in again with your GitHub token.' : e.message;
      reply = { t: `That didn't work: ${reason}`, ...asked, failed: 1 };
    }
    waiting = null;
    setMessages(chat, [...chat.messages, reply]);
    saveChat(chat);
    redraw();
  }

  /** Ask question number `index` again, maybe with new text. What came after it goes, and Undo brings it back. */
  async function askAgain(index, text) {
    if (waiting) return;
    const chat = openChat();
    const before = chat.messages;
    setMessages(chat, before.slice(0, index));
    await ask(text);
    if (before.at(-1).failed || before.at(-1).me) return;
    const bringBack = async () => {
      if (waiting) return;
      if (openChat().id !== chat.id) await switchChat(chat.id);
      setMessages(openChat(), before);
      saveChat(openChat());
      redraw();
    };
    toast(chat.messages.at(-1).failed ? 'No new answer this time' : 'Answered again', {
      action: 'Undo',
      onAction: bringBack,
      duration: 8000,
    });
  }

  // ---------- screen ----------
  const modeButtons = Object.entries(MODES).map(([key, { icon, name }]) =>
    h(
      'button',
      {
        type: 'button',
        'data-key': key,
        'aria-pressed': key === mode,
        onclick() {
          setMode(key);
          draw();
        },
      },
      iconNode(icon),
      name,
    ),
  );
  function setMode(key) {
    mode = key;
    localStorage.setItem('askMode', mode);
    const chosen = modeButtons.find((node) => node.dataset.key === key);
    press(modeButtons, chosen);
    chosen.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  const submit = (e) => {
    e?.preventDefault();
    const text = box.value || (tools?.emptyQuestion() || {}).text || '';
    if (!waiting) box.value = '';
    ask(text);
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
      historyButton,
      newChat,
    ),
    h('div', { class: 'modes' }, modeButtons),
    h('div', { class: 'talk' }, log, side),
    h('form', { class: 'composer', onsubmit: submit }, note, box, h('div', { class: 'ask-bar' }, toolbar, send)),
  );
  redraw = draw;
  draw();
  watchChats(() => {
    if (!main.contains(log)) return;
    // only what changed in the background, so that a question being typed or changed stays as it is
    drawSide();
    if (editing < 0 && !waiting && shownChat !== openChat()) showOpenChat();
  });
  loadChats(() => editing < 0 && !waiting);
}
