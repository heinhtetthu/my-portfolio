// Country pages: an interactive hero scene, the "Hello" section, a country icon and a light cursor trail.
// Text comes from the country's c... fields in content.json (admin: Countries).
//
// To give a theme its own scene: add js/country/scenes/<theme>.js and an entry in COUNTRIES below,
// and set `scene: true` for it in js/core/themes.js.
import { $, $$, el, esc, reducedMotion } from '../core/dom.js';
import { addHelloSection } from './hello.js';
import { runScene } from './stage.js';

const COUNTRIES = {
  dubai: {
    linkName: 'the UAE',
    zone: 'Asia/Dubai',
    scriptLang: 'ar',
    trail: '#f2c27a',
    icon: '<path d="M12 1l3 5.6 5.8-2.4-2.4 5.8L24 13l-5.6 3 2.4 5.8-5.8-2.4L12 25l-3-5.6-5.8 2.4 2.4-5.8L0 13l5.6-3-2.4-5.8L9 6.6z" transform="translate(0 -1)"/>',
  },
  singapore: {
    linkName: 'Singapore',
    zone: 'Asia/Singapore',
    scriptLang: 'en',
    trail: '#7b72c9',
    icon: '<g><ellipse cx="12" cy="5.5" rx="3.6" ry="5.2"/><ellipse cx="12" cy="18.5" rx="3.6" ry="5.2"/><ellipse cx="5.5" cy="12" rx="5.2" ry="3.6"/><ellipse cx="18.5" cy="12" rx="5.2" ry="3.6"/></g><circle cx="12" cy="12" r="2.6" fill="#fff"/>',
  },
  malaysia: {
    linkName: 'Malaysia',
    zone: 'Asia/Kuala_Lumpur',
    scriptLang: 'ms',
    trail: '#d8ff8a',
    icon: `<g>${[0, 72, 144, 216, 288].map((angle) => `<ellipse cx="12" cy="6" rx="4.4" ry="6" transform="rotate(${angle} 12 12)"/>`).join('')}</g><circle cx="12" cy="12" r="2" fill="#ffd34d"/>`,
  },
  thailand: {
    linkName: 'Thailand',
    zone: 'Asia/Bangkok',
    scriptLang: 'th',
    trail: '#ffb347',
    icon: '<path d="M12 2c3 4 3 9 0 14-3-5-3-10 0-14zM12 16c-4-1-8-4-9-9 4 0 8 3 9 9zm0 0c4-1 8-4 9-9-4 0-8 3-9 9zM2 18h20c-2 3-6 4-10 4S4 21 2 18z"/>',
  },
};

/** The greeting above the name, a hint on how to play, and a shade that keeps the text readable. */
function addHeroText(hero, place, { scriptLang }) {
  const script = place.cScript ? `<span lang="${scriptLang}">${esc(place.cScript)}</span>` : '';
  $('.copy', hero).prepend(el('div', { className: 'greet', innerHTML: `${script}<b>${esc(place.cGreet)}</b>` }));
  hero.append(el('div', { className: 'ctl', innerHTML: `<i></i>${esc(place.cHint)}` }));
  hero.prepend(el('div', { className: 'scrim' }));
}

/** The country's icon before each heading, and big and faint behind each section (css uses --motif). */
function addIcons(icon) {
  const file = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='#000'>${icon}</svg>`
    .replace(/"/g, "'")
    .replace(/#/g, '%23');
  document.documentElement.style.setProperty('--motif', `url("data:image/svg+xml,${file}")`);
  for (const heading of $$('section.band h2'))
    heading.insertAdjacentHTML('afterbegin', `<svg class="mi" viewBox="0 0 24 24" aria-hidden="true">${icon}</svg>`);
}

/** Headings and cards rise in when you scroll to them. */
function revealOnScroll() {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        target.classList.add('in-view');
        observer.unobserve(target);
      }
    },
    { threshold: 0.3 },
  );
  $$('section.band h2,.local .lc').forEach((node) => observer.observe(node));
}

/** A light dot trail behind the mouse, outside the hero. */
function addCursorTrail(colour) {
  if (reducedMotion || !matchMedia('(pointer:fine)').matches) return;
  let last = 0;
  addEventListener('pointermove', (e) => {
    const now = performance.now();
    if (now - last < 40 || e.target.closest('.hero')) return;
    last = now;
    const dot = el('i', { className: 'trail' });
    dot.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;background:${colour}`;
    document.body.append(dot);
    setTimeout(() => dot.remove(), 900);
  });
}

export async function startCountry(place) {
  const country = COUNTRIES[place.theme];
  const hero = $('.hero');
  document.documentElement.classList.add('culture');
  addHeroText(hero, place, country);
  addHelloSection(place, country);
  addIcons(country.icon);
  revealOnScroll();
  addCursorTrail(country.trail);
  const { scene } = await import(`./scenes/${place.theme}.js`);
  runScene(hero, scene);
}
