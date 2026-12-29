// Recolours the page for a theme. Each colour keeps its lightness, so contrast stays the same,
// and moves its hue and saturation into the theme's palette (see themes.js).
import { $, $$, el, loadStylesheet } from './dom.js';
import { THEMES, fontName, fontUrl } from './themes.js';

const HEX = /#([0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![0-9a-f])/gi;
const RGB = /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(,\s*[\d.]+\s*)?\)/g;
const COLOUR_ATTRIBUTES = ['fill', 'stroke', 'stop-color', 'style', 'color'];

function hexToHsl(hex) {
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

function hslToHex(h, s, l) {
  const a = s * Math.min(l, 1 - l);
  const channel = (n) => {
    const k = (n + h / 30) % 12;
    return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  const toByte = (x) =>
    Math.round(x * 255)
      .toString(16)
      .padStart(2, '0');
  return [0, 8, 4].map((n) => toByte(channel(n))).join('');
}

function familyOf(h, s, l) {
  if (h >= 150 && h <= 200) return 'accent';
  if (h >= 38 && h <= 60 && s > 0.6) return 'gold';
  return l < 0.33 ? 'deep' : l < 0.66 ? 'mid' : 'light';
}

/** Returns a function that recolours every hex and rgb() colour in a string. */
function makeRecolour(palette) {
  const cache = new Map();
  const mapHex = (value) => {
    const hex = (value.length === 3 ? value.replace(/./g, '$&$&') : value).toLowerCase();
    if (!cache.has(hex)) {
      const [h, s, l] = hexToHsl(hex);
      const isGrey = s <= 0.08 || l <= 0.04 || l >= 0.97; // greys, black and white stay as they are
      let mapped = hex;
      if (!isGrey) {
        const family = familyOf(h, s, l);
        const [hue, saturation, scale = 1] = palette[family];
        const keep = family === 'light' ? Math.max(0.6, s + 0.2) : 1;
        mapped = hslToHex(hue, Math.min(1, (saturation / 100) * keep), Math.min(0.97, l * scale));
      }
      cache.set(hex, mapped);
    }
    return cache.get(hex);
  };
  const recolourHex = (match, hex) => {
    if (hex.length === 8) return '#' + mapHex(hex.slice(0, 6)) + hex.slice(6);
    if (hex.length === 4) return '#' + mapHex(hex.slice(0, 3)) + hex[3] + hex[3];
    return '#' + mapHex(hex);
  };
  const recolourRgb = (match, r, g, b, alpha = ', 1') => {
    const mapped = mapHex([r, g, b].map((v) => (+v).toString(16).padStart(2, '0')).join(''));
    return `rgba(${[0, 2, 4].map((i) => parseInt(mapped.slice(i, i + 2), 16)).join(', ')}${alpha})`;
  };
  return (text) => text.replace(HEX, recolourHex).replace(RGB, recolourRgb);
}

/** Swap each stylesheet marked data-recolour for a recoloured copy. */
function recolourStylesheets(recolour) {
  for (const link of $$('link[data-recolour]')) {
    const css = [...link.sheet.cssRules].map((rule) => rule.cssText).join('\n');
    link.after(el('style', { textContent: recolour(css) }));
    link.disabled = true;
  }
}

/** Recolour colours written on elements, now and whenever a section adds more. App mock-ups keep their own colours. */
function recolourElements(recolour) {
  const paint = (node) => {
    if (node.closest('#apps')) return;
    for (const name of COLOUR_ATTRIBUTES) {
      const value = node.getAttribute(name);
      if (value?.includes('#')) node.setAttribute(name, recolour(value));
    }
  };
  $$('body, body *').forEach(paint);
  new MutationObserver((changes) => {
    for (const { addedNodes } of changes)
      for (const node of addedNodes) if (node.nodeType === Node.ELEMENT_NODE) [node, ...$$('*', node)].forEach(paint);
  }).observe(document.body, { childList: true, subtree: true });
  const themeColour = $('meta[name="theme-color"]');
  if (themeColour) themeColour.content = recolour(themeColour.content);
}

/** Loads the theme's heading font and waits until the fonts on the page can be shown. */
async function loadFonts({ font }) {
  if (font) await loadStylesheet(fontUrl(font));
  document.body.getBoundingClientRect(); // makes the browser notice which fonts the page needs
  await document.fonts.ready;
}

/** Recolours the page now. The promise in `fonts` settles when its fonts are ready. */
export function applyTheme(name) {
  const theme = THEMES[name] || {};
  if (theme.palette) {
    const recolour = makeRecolour(theme.palette);
    recolourStylesheets(recolour);
    recolourElements(recolour);
    document.documentElement.dataset.theme = name;
    if (theme.font) document.documentElement.style.setProperty('--theme-font', `'${fontName(theme.font)}'`);
  }
  return { fonts: loadFonts(theme) };
}
