// Things that happen when a block scrolls into view: it rises in, and numbers count up.
import { $$, reducedMotion } from '../core/dom.js';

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
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        if (target.dataset.n && !reducedMotion) countUp(target);
        else target.classList.add('on');
      }
    },
    { threshold: 0.15 },
  );
  $$('.rise,[data-n]').forEach((node) => observer.observe(node));
}
