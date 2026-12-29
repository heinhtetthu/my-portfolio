// "Can Allen ...?": the opening line of the chat. It types one ending after another, and a tap asks it.
import { el, reducedMotion } from '../core/dom.js';

const TYPE = 45; // milliseconds a letter
const ERASE = 18;
const HOLD = 2600; // how long a finished question stays
const START = 'Can Allen ';

/** Returns { node, play, stop }. It only runs between play() and stop(), and waits while someone points at it. */
export function typedHook(endings, ask) {
  const typed = el('span', { className: 'am-typed' });
  const node = el('button', { type: 'button', className: 'am-hook' }, el('span', {}, START, typed));
  let index = 0;
  let length = 0;
  let isErasing = false;
  let isHeld = false;
  let timer = 0;

  const question = () => `${START}${endings[index]}?`;
  const draw = () => {
    typed.textContent = `${endings[index]}?`.slice(0, length);
    // the whole question, so a screen reader never gets half of one
    node.setAttribute('aria-label', `Ask: ${question()}`);
  };
  const full = () => endings[index].length + 1;

  function step() {
    let delay = isErasing ? ERASE : TYPE;
    if (isHeld && length === full()) delay = 300;
    else if (isErasing && length === 0) {
      isErasing = false;
      index = (index + 1) % endings.length;
    } else if (!isErasing && length === full()) isErasing = true;
    else length += isErasing ? -1 : 1;
    draw();
    if (!isErasing && length === full() && !isHeld) delay = HOLD;
    timer = setTimeout(step, delay);
  }

  node.onclick = () => ask(question());
  node.onpointerenter = node.onfocus = () => (isHeld = true);
  node.onpointerleave = node.onblur = () => (isHeld = false);
  index = Math.floor(Math.random() * endings.length);
  length = full();
  draw();

  const stop = () => clearTimeout(timer);
  return {
    node,
    stop,
    play() {
      stop();
      if (!reducedMotion && endings.length > 1) timer = setTimeout(step, HOLD);
    },
  };
}
