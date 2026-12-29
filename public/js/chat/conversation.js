// The messages. They are kept until the tab closes, so the chat carries on from one page to the next.
import { $$, el, reducedMotion, wait } from '../core/dom.js';
import { geminiChat } from './gemini.js';
import { recall, remember } from './memory.js';
import { makePicker, writtenAnswers } from './written-answers.js';

const KEY = 'askMe';
const MAX_KEPT = 30;

/**
 * Fills `log` with the messages. intro is the node above them.
 * onChange(count) runs when the number of messages changes. Returns { ask, startOver, scrollDown }.
 */
export function startConversation({ log, intro, site, place, isPreview, onChange }) {
  const askWritten = writtenAnswers(site.chat, makePicker());
  const askGemini = geminiChat(place);
  let turns = isPreview ? [] : recall(KEY) || []; // { question, answer, followups }. No answer yet: still on its way

  const save = () => {
    onChange(turns.length);
    if (!isPreview) remember(KEY, turns.slice(-MAX_KEPT));
  };
  /** To the newest message, but never past the start of the last question, so a long answer is read from its top. */
  const scrollDown = () => {
    const question = $$('.am-q', log).at(-1);
    if (question) log.scrollTop = Math.min(log.scrollHeight - log.clientHeight, question.offsetTop - 12);
  };
  const addBubble = (className, text = '') => {
    const bubble = el('p', { className, textContent: text });
    log.append(bubble);
    return bubble;
  };
  const addWaitingBubble = () => {
    const bubble = addBubble('am-a am-dots');
    bubble.append(el('i'), el('i'), el('i'));
    return bubble;
  };
  const showFollowups = (questions = []) => {
    $$('.am-next', log).forEach((node) => node.remove());
    const buttons = questions.map((question) =>
      el('button', { type: 'button', textContent: question, onclick: () => ask(question) }),
    );
    if (buttons.length) log.append(el('div', { className: 'am-next' }, ...buttons));
  };

  async function answer(turn, bubble) {
    const { question } = turn;
    const history = turns.filter((t) => t.answer).flatMap((t) => [{ me: 1, t: t.question }, { t: t.answer }]);
    const started = Date.now();
    const written = askWritten(question);
    const reply = await askGemini(question, history);
    if (!reply && !reducedMotion) {
      // a written answer is instant, so pause for as long as typing would take
      await wait(550 + Math.min(800, question.length * 10) - (Date.now() - started));
    }
    if (!turns.includes(turn)) return; // started over in the meantime
    turn.answer = reply?.answer || written.answer;
    turn.followups = reply?.followups?.length ? reply.followups : written.followups;
    save();
    bubble.classList.remove('am-dots');
    bubble.textContent = turn.answer;
    if (turn === turns.at(-1)) showFollowups(turn.followups);
    scrollDown();
  }

  function ask(text) {
    const question = text.trim();
    if (!question) return;
    const turn = { question };
    turns.push(turn);
    save();
    showFollowups();
    addBubble('am-q', question);
    answer(turn, addWaitingBubble());
    scrollDown();
  }

  function startOver() {
    turns = [];
    save();
    log.replaceChildren(intro);
    log.scrollTop = 0;
  }

  log.replaceChildren(intro);
  for (const turn of turns) {
    addBubble('am-q', turn.question);
    if (turn.answer) addBubble('am-a', turn.answer);
    else answer(turn, addWaitingBubble());
  }
  showFollowups(turns.at(-1)?.followups);
  onChange(turns.length);

  return { ask, startOver, scrollDown };
}
