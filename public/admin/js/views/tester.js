// Try a visitor's question: shows which written answers it finds, and starts a new one when there is none.
import { allenIsYou } from '../../../js/chat/written-answers.js';
import { openScreen } from '../nav.js';
import { SECTIONS } from '../schema.js';
import { edit, itemsOf } from '../store.js';
import { button, clone, h } from '../ui.js';

const MAX_SHOWN = 3;
const SMALL_TALK_WORDS = 9; // same limit as js/chat/written-answers.js
const NOT_KEYWORDS = new Set(
  (
    'a an the is are was do does did can could you your he his him she they it to of in on for with and or ' +
    'how what why when where who which have has any i me my about tell'
  ).split(' '),
);
let question = ''; // kept while Allen opens an answer and comes back

const clean = (text) => ` ${allenIsYou(text.toLowerCase().replace(/’/g, "'")).replace(/[^a-z0-9+#'.\- ]/g, ' ')} `;

/** The words of the question that an entry's keywords match. */
function matchedWords({ match }, text) {
  try {
    return match ? text.match(new RegExp(match, 'g')) || [] : [];
  } catch {
    return [];
  }
}

/** Answers the question finds, best first, as { section, index, text, words }. */
function findAnswers(section, text) {
  const hits = (from, textOf) =>
    itemsOf(from)
      .map((item, index) => ({ section: from, index, text: textOf(item), words: matchedWords(item, text) }))
      .filter(({ words }) => words.join('').length);
  const [smallTalk] = hits(SECTIONS.talk, (item) => item.answers?.[0] || '');
  if (smallTalk && text.trim().split(/\s+/).length <= SMALL_TALK_WORDS) return [smallTalk];
  const isNotYet = (hit) => /^Not (yet|in production)/.test(hit.text);
  return hits(section, (item) => item.answer)
    .sort((a, b) => isNotYet(b) - isNotYet(a) || b.words.join('').length - a.words.join('').length)
    .slice(0, MAX_SHOWN);
}

/** A new answer with the question's main words as keywords. */
function writeAnswer(section, text) {
  const words = text
    .split(/\s+/)
    .map((word) => word.replace(/[^a-z0-9+#-]/g, ''))
    .filter((word) => word.length > 2 && !NOT_KEYWORDS.has(word));
  const match = words.map((word) => word.replace(/\+/g, '\\+')).join('|');
  const index = itemsOf(section).length;
  edit('Add answer', (data) => itemsOf(section, data).push({ ...clone(section.blank), match }));
  openScreen(section.key, index);
}

export function drawTester(section) {
  const results = h('div', { class: 'found' });
  const answerButton = ({ section: from, index, text, words }) =>
    h(
      'button',
      { type: 'button', onclick: () => openScreen(from.key, index) },
      h('b', {}, text),
      h('small', {}, `Matched on: ${[...new Set(words.map((word) => word.trim()))].join(', ')}`),
    );
  const draw = () => {
    const text = clean(question);
    if (!text.trim()) {
      results.replaceChildren();
      return;
    }
    const answers = findAnswers(section, text);
    if (answers.length) results.replaceChildren(...answers.map(answerButton));
    else
      results.replaceChildren(
        h('p', {}, 'No written answer matches this.'),
        button('Write one', () => writeAnswer(section, text), { class: 'soft', icon: 'plus' }),
      );
  };
  const oninput = (e) => {
    question = e.target.value;
    draw();
  };
  const input = h('input', {
    value: question,
    placeholder: 'Try a question, like: Can Allen set up Wi-Fi?',
    'aria-label': 'Try a question',
    oninput,
  });
  draw();
  return h('div', { class: 'try' }, input, results);
}
