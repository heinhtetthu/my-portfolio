// The "Can he do this?" chat. Gemini answers when it can, and the written answers are the backup.
import { $, $$, el, reducedMotion } from '../core/dom.js';
import { geminiChat } from './gemini.js';
import { makePicker, writtenAnswers } from './written-answers.js';

const GREETINGS = [
  "Hi, I'm Allen. Ask me if I can do something, and I'll tell you honestly. Typos are fine.",
  "Hi, I'm Allen. Ask me anything about my work. I answer honestly, typos welcome.",
];
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

/** Sets up the chat and returns ask(question), so other sections can start a conversation. */
export function initChat({ site, place }) {
  const pick = makePicker();
  const askWritten = writtenAnswers(site.chat, pick);
  const askGemini = geminiChat(place);
  const history = [];
  const log = $('#log');

  const scrollDown = () => (log.scrollTop = log.scrollHeight);
  const button = (text) => el('button', { type: 'button', textContent: text, onclick: () => ask(text) });
  const addBubble = (text, className) => {
    const bubble = el('p', { className, textContent: text });
    log.append(bubble);
    scrollDown();
    return bubble;
  };
  const clearFollowups = () => $$('.fu', log).forEach((node) => node.remove());
  const showFollowups = (questions) => {
    clearFollowups();
    if (questions.length) log.append(el('div', { className: 'fu' }, ...questions.map(button)));
    scrollDown();
  };

  async function ask(text) {
    const question = text.trim();
    if (!question) return;
    clearFollowups();
    addBubble(question, 'u');
    const bubble = addBubble('', 'a typing');
    bubble.append(el('i'), el('i'), el('i'));

    const started = Date.now();
    const written = askWritten(question);
    const reply = await askGemini(question, history);
    if (!reply && !reducedMotion) {
      // a written answer is instant, so pause for as long as typing would take
      await wait(550 + Math.min(800, question.length * 10) - (Date.now() - started));
    }
    const answer = reply?.answer || written.answer;
    history.push({ me: 1, t: question }, { t: answer });
    bubble.classList.remove('typing');
    bubble.textContent = answer;
    showFollowups(reply?.followups?.length ? reply.followups : written.followups);
  }

  addBubble(pick('hello', GREETINGS), 'a');
  $('#sugg').replaceChildren(...site.chat.suggestions.map(button));
  $('#askF').onsubmit = (e) => {
    e.preventDefault();
    const input = $('#askI');
    ask(input.value);
    input.value = '';
  };
  return ask;
}
