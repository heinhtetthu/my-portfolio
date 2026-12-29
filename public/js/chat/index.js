// The Ask Me chat, on every page. Gemini answers when it can, and the written answers are the backup.
import { el } from '../core/dom.js';
import { startConversation } from './conversation.js';
import { typedHook } from './hook.js';
import { iconButton, isPhone, makePanel } from './panel.js';
import { recall, remember } from './memory.js';
import { makePicker } from './written-answers.js';

const GREETING = "Tap it to ask, or type your own. If I haven't done something, I'll say so.";
const OPEN_KEY = 'askMeOpen';
const FALLBACK_HOOKS = ['do this'];
const SHOWN = 3; // sample questions with their own button. Surprise me also picks from the others

/** Adds the button and its panel. Returns ask(question), which opens the chat, so other sections can use it. */
export function initChat({ site, place, isPreview }) {
  const { suggestions = [], hooks = [] } = site.chat;
  const endings = hooks.length ? hooks : FALLBACK_HOOKS;
  const pick = makePicker();
  let conversation = null;
  const ask = (question) => conversation.ask(question);
  const askButton = (question) => el('button', { type: 'button', textContent: question, onclick: () => ask(question) });

  // ---------- the start of the chat ----------
  const hook = typedHook(endings, ask);
  const surprises = [...suggestions, ...endings.map((ending) => `Can Allen ${ending}?`)];
  const surprise = el('button', {
    type: 'button',
    className: 'am-surprise',
    textContent: 'Surprise me',
    onclick: () => ask(pick('surprise', surprises)),
  });
  const intro = el(
    'div',
    { className: 'am-intro' },
    hook.node,
    el('p', { textContent: GREETING }),
    el('div', { className: 'am-ideas' }, ...suggestions.slice(0, SHOWN).map(askButton), surprise),
  );

  intro.setAttribute('aria-live', 'off'); // the typing would be read out letter by letter

  // ---------- messages and the question box ----------
  const log = el('div', { className: 'am-log' });
  log.setAttribute('aria-live', 'polite');
  const input = el('input', {
    className: 'am-input',
    autocomplete: 'off',
    maxLength: 160,
    enterKeyHint: 'send',
    placeholder: 'Can Allen...',
  });
  input.setAttribute('aria-label', 'Your question');
  const send = el('button', { type: 'submit', textContent: 'Ask' });
  send.onmousedown = (e) => e.preventDefault(); // keeps the phone's keyboard open
  const form = el('form', { className: 'am-form' }, input, send);
  form.onsubmit = (e) => {
    e.preventDefault();
    ask(input.value);
    input.value = '';
  };

  const again = iconButton('Start over', 'M4 12a8 8 0 1 0 2.6-5.9M4 4v5h5', () => conversation.startOver());
  conversation = startConversation({
    log,
    intro,
    site,
    place,
    isPreview,
    onChange: (count) => (again.hidden = !count),
  });

  const panel = makePanel({
    content: [log, form],
    input,
    tools: [again],
    isPreview,
    onToggle(isOpen) {
      if (isOpen) {
        hook.play();
        conversation.scrollDown();
      } else hook.stop();
      if (!isPreview) remember(OPEN_KEY, isOpen);
    },
  });
  new ResizeObserver(conversation.scrollDown).observe(log); // the keyboard opens or closes

  // Carry on where the last page left off. On a phone it would cover the page they just opened.
  const wasOpen = !isPreview && recall(OPEN_KEY);
  if (location.hash === '#ask') panel.open();
  else if (wasOpen && !isPhone.matches) panel.open({ quietly: true });

  return (question) => {
    panel.open();
    ask(question);
  };
}
