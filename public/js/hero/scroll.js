// Scroll effects: the progress bar, the solid top bar, and the hero layers that move at different speeds.
import { $, $$, reducedMotion } from '../core/dom.js';

export function initScroll() {
  const hero = $('.hero');
  const layers = $$('[data-p]');
  let pointer = 0;
  let frame = 0;

  const paint = () => {
    frame = 0;
    const y = scrollY;
    const height = hero.offsetHeight;
    const max = document.documentElement.scrollHeight - innerHeight;
    $('#bar').style.transform = `scaleX(${max ? y / max : 0})`;
    $('#nav').classList.toggle('solid', y > 60);
    if (y >= height || reducedMotion) return;
    $('#night').style.opacity = Math.min(1, (y / height) * 1.5);
    for (const layer of layers) {
      const depth = +layer.dataset.p;
      const down = layer.id === 'sunG' ? y * 0.45 : y * (0.4 - depth) * 0.5;
      layer.setAttribute('transform', `translate(${(-pointer * depth * 70).toFixed(1)} ${down.toFixed(1)})`);
    }
  };
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(paint);
  };

  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule);
  hero.addEventListener('pointermove', (e) => {
    pointer = e.clientX / innerWidth - 0.5;
    schedule();
  });
  paint();
}
