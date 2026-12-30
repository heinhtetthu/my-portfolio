// One answer in the Ask Allen conversation, with its buttons.
import { $ } from '../../../js/core/dom.js';
import { MODES, TONES } from '../ask-options.js';
import { markdown } from '../markdown.js';
import { button, h } from '../ui.js';
import { openTeach } from './ask-teach.js';
import { scholarshipLength, scholarshipTask } from './scholarship.js';

/** The clone ends an answer with this when it lacks a fact, see _worker.js/ask-prompts.js. */
const MISSING = /Missing from my notes:/i;

/** The answer, and what the clone said it was missing. Only the answer is copied, so the note never gets pasted. */
function splitAnswer(text) {
  const [answer, missing = ''] = text.split(MISSING);
  return answer.trim() ? { answer: answer.trim(), missing: missing.trim().replace(/\.$/, '') } : { answer: text };
}

function copyButton(text) {
  const copy = async (e) => {
    const label = $('span', e.currentTarget);
    await navigator.clipboard.writeText(text);
    label.textContent = 'Copied';
    setTimeout(() => (label.textContent = 'Copy'), 1500);
  };
  return button('Copy', copy, { class: 'soft sm', icon: 'copy' });
}

/** message: see `messages` in ask.js. onRetry() asks the question again, onAsk(text) asks a follow-up.
 * Only the last answer can be made again. */
export function answerCard({ t: text, m: mode, tn: tone, s: scholarship, failed }, { isLast, onRetry, onAsk }) {
  const { answer, missing } = splitAnswer(text);
  const content = h('div', { class: 'answer' });
  content.innerHTML = markdown(answer); // markdown() escapes it
  if (failed) return h('article', {}, content, button('Try again', onRetry, { class: 'soft sm' }));

  const length = scholarshipLength(answer, scholarship);
  const madeWith = [scholarshipTask(scholarship) || MODES[mode]?.name, TONES[tone]].filter(Boolean).join(', ');
  const missingNote =
    missing &&
    h(
      'p',
      { class: 'missing' },
      h('span', {}, `I didn't know: ${missing}`),
      button('Fill it in', () => openTeach(missing), { class: 'soft sm' }),
    );
  return h(
    'article',
    {},
    content,
    missingNote,
    h(
      'footer',
      {},
      copyButton(answer),
      isLast && button('Try again', onRetry, { class: 'soft sm', icon: 'again' }),
      length?.isOver && button('Make it shorter', () => onAsk(length.shorten), { class: 'soft sm' }),
      length && h('b', { class: length.isOver ? 'over' : '' }, length.text),
      h('small', {}, madeWith),
    ),
  );
}
