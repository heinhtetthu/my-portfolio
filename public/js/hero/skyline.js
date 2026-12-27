// The drawn skyline: stars, and towers you can tap to light up.
import { $, $$, svgEl } from '../core/dom.js';
import { steadyRandom as random } from '../core/random.js';
import { SKYLINES } from './skylines.js';

/** Swap the towers and the boat in index.html (which draws Dubai) for another city's. */
function applySkyline(name) {
  const { label, towers = [], boat } = SKYLINES[name] || SKYLINES.neutral;
  $('.hero svg').setAttribute('aria-label', `${label}. Towers can be lit up.`);
  $$('.hero .tower').forEach((tower, i) => {
    if (!towers[i]) return;
    const [path, windows] = towers[i];
    const body = $('.body', tower);
    tower.replaceChildren(body);
    body.setAttribute('d', path);
    body.removeAttribute('fill-rule');
    tower.dataset.c = windows;
  });
  if (boat) $('.hero .dhow').innerHTML = boat;
}

function drawStars() {
  for (let i = 0; i < 70; i++)
    svgEl($('#stars'), 'circle', {
      cx: random() * 1600,
      cy: random() * 330,
      r: 0.8 + random() * 1.5,
      fill: '#fff1e2',
      opacity: 0.3 + random() * 0.6,
    });
}

/** Fill a tower with lit and dark windows, clipped to its outline. data-c is "x y width height column row". */
function drawWindows(tower, index) {
  const [x, y, width, height, column, row] = tower.dataset.c.split(' ').map(Number);
  const body = $('.body', tower);
  const clip = svgEl(tower, 'clipPath', { id: 'c' + index });
  const outline = body.cloneNode();
  outline.removeAttribute('class');
  outline.setAttribute('clip-rule', body.getAttribute('fill-rule') || 'nonzero');
  clip.append(outline);
  const group = svgEl(tower, 'g', { 'clip-path': `url(#c${index})` });
  for (let r = 0; r < height / (row + 9); r++)
    for (let c = 0; c < width / (column + 7); c++)
      if (random() > 0.22)
        svgEl(group, 'rect', {
          class: 'w',
          x: x + 5 + c * (column + 7),
          y: y + 8 + r * (row + 9),
          width: column - 3,
          height: row - 4,
          fill: random() > 0.8 ? '#7be3d3' : '#f7e2b5',
          style: `--d:${Math.round((height - r * 24) * 1.1 + random() * 160)}`,
        });
}

function makeTappable(tower) {
  const name = tower.dataset.t;
  tower.setAttribute('tabindex', 0);
  tower.setAttribute('role', 'button');
  tower.setAttribute('aria-label', name);
  tower.setAttribute('aria-pressed', false);
  const toggle = () => {
    const on = tower.classList.toggle('lit');
    tower.setAttribute('aria-pressed', on);
    const left = $$('.tower:not(.lit)').length;
    if (!on) $('#hint').textContent = `${name} is off`;
    else if (left) $('#hint').textContent = `${name} is on. ${left} to go`;
    else $('#hint').textContent = 'The whole city is on. Thanks for the help!';
  };
  tower.onclick = toggle;
  tower.onkeydown = (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    toggle();
  };
}

export function initSkyline({ place }) {
  if (place.skyline !== 'globe') applySkyline(place.skyline);
  drawStars();
  const towers = $$('.tower');
  towers.forEach((tower, i) => {
    drawWindows(tower, i);
    makeTappable(tower);
  });
  // The middle tower switches itself on, to show what a tap does.
  towers[2].setAttribute('aria-pressed', true);
  setTimeout(() => towers[2].classList.add('lit'), 500);
}
