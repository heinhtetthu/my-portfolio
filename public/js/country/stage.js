// Runs a country's hero scene on a full-size canvas.
//
// A scene is an object with init(stage) and draw(ctx, stage, dt), and optionally tap(stage) and drag(stage).
// Scenes keep their own things (towers, fireflies ...) on `this`. The stage they receive has:
//   W, H      canvas size            t         seconds since the start
//   px, py    pointer position       on        1 while the pointer is over the hero
//   mx        pointer, 0 to 1 from left to right, smoothed, for parallax
//   dpr       device pixels per CSS pixel      cv   the canvas itself
//   isNarrow  true on phones
import { $, el, reducedMotion } from '../core/dom.js';

export function runScene(hero, scene) {
  const canvas = el('canvas', { className: 'scene' });
  canvas.setAttribute('aria-hidden', 'true');
  hero.prepend(canvas);
  const ctx = canvas.getContext('2d');
  const stage = { cv: canvas, W: 0, H: 0, t: 0, px: -999, py: -999, on: 0, mx: 0.5, dpr: 1, isNarrow: false };
  let pointerX = 0.5;
  let isDown = false;
  let isVisible = true;
  let drawUntil = 0; // with reduced motion, only draw for a moment after the visitor does something
  let resizeTimer;

  const resize = () => {
    stage.dpr = Math.min(devicePixelRatio || 1, 2);
    stage.W = hero.clientWidth;
    stage.H = hero.clientHeight;
    stage.isNarrow = stage.W < 700;
    canvas.width = stage.W * stage.dpr;
    canvas.height = stage.H * stage.dpr;
    ctx.setTransform(stage.dpr, 0, 0, stage.dpr, 0, 0);
    scene.init(stage);
  };
  const follow = (e) => {
    const box = canvas.getBoundingClientRect();
    stage.px = e.clientX - box.left;
    stage.py = e.clientY - box.top;
    stage.on = 1;
    pointerX = stage.px / stage.W;
    drawUntil = performance.now() + 4000;
  };

  hero.addEventListener('pointermove', (e) => {
    follow(e);
    if (isDown) scene.drag?.(stage);
  });
  hero.addEventListener('pointerleave', () => {
    stage.on = 0;
    isDown = false;
  });
  hero.addEventListener('pointerdown', (e) => {
    if (e.target.closest('a,button')) return;
    follow(e);
    isDown = true;
    scene.tap?.(stage);
    scene.drag?.(stage);
    $('.ctl', hero).classList.add('used');
  });
  addEventListener('pointerup', () => (isDown = false));
  addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 150);
  });
  new IntersectionObserver(([entry]) => (isVisible = entry.isIntersecting)).observe(hero);

  let last = performance.now();
  const frame = (now) => {
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
    last = now;
    const isStill = reducedMotion && now >= drawUntil && stage.t;
    if (isVisible && !isStill) {
      stage.t += dt;
      stage.mx += (pointerX - stage.mx) * 0.04;
      ctx.clearRect(0, 0, stage.W, stage.H);
      scene.draw(ctx, stage, dt);
    }
    requestAnimationFrame(frame);
  };
  resize();
  requestAnimationFrame(frame);
}
