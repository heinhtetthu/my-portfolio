// Things that happen when a block scrolls into view: it rises in, and numbers count up.
import { $$, onFirstView, reducedMotion } from '../core/dom.js';

function countUp(node) {
  const target = +node.dataset.n;
  const start = performance.now();
  const step = (now) => {
    const progress = Math.min(1, (now - start) / 1100);
    node.textContent = Math.round(target * (1 - (1 - progress) ** 3));
    if (progress < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

export function initEntrances() {
  onFirstView($$('.rise,[data-n]'), 0.15, (node) => {
    if (node.dataset.n && !reducedMotion) countUp(node);
    else node.classList.add('on');
  });
}
