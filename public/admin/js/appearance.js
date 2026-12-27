// Light and dark colours. The colours themselves are in css/base.css, and index.html sets the first one before drawing.
import { $ } from '../../js/core/dom.js';
import { h, iconNode } from './ui.js';

const KEY = 'adminTheme';
const deviceIsDark = matchMedia('(prefers-color-scheme: dark)');
const root = document.documentElement;

export const isDark = () => root.dataset.theme === 'dark';

function draw() {
  root.dataset.theme = localStorage.getItem(KEY) || (deviceIsDark.matches ? 'dark' : 'light');
  const label = isDark() ? 'Light mode' : 'Dark mode';
  $('#theme').replaceChildren(iconNode(isDark() ? 'sun' : 'moon'), h('span', {}, label));
  $('#theme').title = label;
  dispatchEvent(new Event('admin:theme')); // for what is drawn on a canvas
}

/** 'light', 'dark', or '' to follow the device. */
export function setTheme(theme) {
  if (theme) localStorage.setItem(KEY, theme);
  else localStorage.removeItem(KEY);
  draw();
}
export const switchTheme = () => setTheme(isDark() ? 'light' : 'dark');

export function setUpAppearance() {
  $('#theme').onclick = switchTheme;
  deviceIsDark.onchange = draw;
  draw();
}
