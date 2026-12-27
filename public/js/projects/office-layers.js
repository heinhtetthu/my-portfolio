// Project 2: a cutaway of the office. Buttons switch each network layer on or off.
import { $, $$ } from '../core/dom.js';

const DESKS = [
  [270, 142],
  [450, 142],
  [110, 272],
  [270, 272],
  [490, 272],
  [270, 402],
  [450, 402],
];
const ACCESS_POINTS = [
  [360, 60],
  [360, 190],
  [360, 310],
];
const CAMERAS = [
  [586, 34],
  [586, 162],
  [586, 292],
];
const DOORS = [
  [176, 142],
  [376, 272],
  [176, 402],
];

const desk = ([x, y]) =>
  `<path d="M${x} ${y - 34}h70v6h-6v28h-6v-28h-46v28h-6v-28h-6z" fill="#5a1a3e"/><path d="M${x + 20} ${y - 62}h32v22h-13v6h-6v-6h-13z" fill="#34102f"/><path d="M${x + 23} ${y - 59}h26v16h-26z" fill="#e9bd9b"/>`;
const accessPoint = ([x, y], i) =>
  `<g class="wave" style="animation-delay:${i * 0.5}s"><path d="M${x - 54} ${y - 4}a76 76 0 0 1 108 0M${x - 34} ${y + 14}a48 48 0 0 1 68 0" fill="none" stroke="#b3261e" stroke-width="7" stroke-linecap="round"/></g><circle cx="${x}" cy="${y + 30}" r="8" fill="#b3261e"/>`;
const camera = ([x, y]) =>
  `<path class="sweep" d="M${x - 14} ${y + 12}l-112 46 34 42z" fill="#cf7f78" opacity=".55"/><path d="M${x - 20} ${y}h32v16h-32z" fill="#34102f"/><circle cx="${x - 16}" cy="${y + 8}" r="4" fill="#cf7f78"/>`;
const door = ([x, y]) =>
  `<path d="M${x} ${y}v-74h36v74z" fill="#0f8f86"/><rect x="${x - 20}" y="${y - 50}" width="14" height="20" rx="4" fill="#34102f"/><circle cx="${x - 13}" cy="${y - 40}" r="4" fill="#7be3d3"/>`;

export function initOfficeLayers() {
  $('#desks').innerHTML = DESKS.map(desk).join('');
  $('#wifi').innerHTML = ACCESS_POINTS.map(accessPoint).join('');
  $('#cctv').innerHTML = CAMERAS.map(camera).join('');
  $('#door').innerHTML = DOORS.map(door).join('');

  const layers = $$('#office .ly');
  $('#lay').innerHTML = layers
    .map((layer, i) => `<button type="button" aria-pressed="${i < 2}">${layer.dataset.l}</button>`)
    .join('');
  $$('#lay button').forEach((button, i) => {
    layers[i].classList.toggle('on', i < 2);
    button.onclick = () => button.setAttribute('aria-pressed', layers[i].classList.toggle('on'));
  });
}
