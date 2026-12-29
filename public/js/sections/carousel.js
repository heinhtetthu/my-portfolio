// Shared carousel: a scroll-snap track with tabs, arrows and dots. Used by Projects and Apps.
import { $, $$, esc, press, scrollBehavior } from '../core/dom.js';

/**
 * Turn a track into a carousel. `id` is the prefix of its elements in index.html:
 * #<id>Track, #<id>T (tabs), #<id>D (dots), #<id>P (previous) and #<id>N (next).
 */
export function carousel(id, names) {
  const track = $(`#${id}Track`);
  const tabList = $(`#${id}T`);
  const slides = [...track.children];
  let current = 0;

  tabList.innerHTML = names.map((name) => `<button type="button" role="tab">${esc(name)}</button>`).join('');
  $(`#${id}D`).innerHTML = names
    .map((name) => `<button type="button" aria-label="Go to ${esc(name)}"></button>`)
    .join('');
  const tabs = $$('button', tabList);
  const dots = $$(`#${id}D button`);

  const go = (index) => {
    const slide = slides[(index + slides.length) % slides.length];
    track.scrollTo({ left: slide.offsetLeft - track.offsetLeft, behavior: scrollBehavior });
  };
  const mark = (index) => {
    current = index;
    press(tabs, tabs[index], 'aria-selected');
    dots.forEach((dot, i) => dot.classList.toggle('on', i === index));
    slides.forEach((slide, i) => slide.classList.toggle('cur', i === index));
    if (tabList.scrollWidth > tabList.clientWidth)
      tabList.scrollTo({ left: tabs[index].offsetLeft - tabList.offsetLeft - 20, behavior: scrollBehavior });
  };

  for (const buttons of [tabs, dots]) buttons.forEach((button, i) => (button.onclick = () => go(i)));
  $(`#${id}P`).onclick = () => go(current - 1);
  $(`#${id}N`).onclick = () => go(current + 1);
  track.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    go(current + step);
  });
  let frame = 0;
  track.addEventListener(
    'scroll',
    () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const index = Math.round(track.scrollLeft / track.clientWidth);
        if (index !== current && slides[index]) mark(index);
      });
    },
    { passive: true },
  );
  // slides added in front of the first one would otherwise leave the track scrolled to the old first slide
  track.scrollTo({ left: 0, behavior: 'instant' });
  mark(0);
}
