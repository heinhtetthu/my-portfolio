// Small DOM helpers shared by every section.
export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

/** Escape text before putting it into an HTML string. Use it on everything that comes from content.json. */
export const esc = (text) =>
  String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/** True when the visitor asked their device for less animation. */
export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const scrollBehavior = reducedMotion ? 'auto' : 'smooth';

/** Create an element from a tag, its properties and its children. */
export function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

/** Create an SVG element inside `parent`. */
export function svgEl(parent, tag, attrs) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  parent.append(node);
  return node;
}

/** Mark one button of a group as pressed (or selected) and the others as not. */
export function press(buttons, active, attribute = 'aria-pressed') {
  buttons.forEach((button) => button.setAttribute(attribute, button === active));
}

/** Remove and re-add a class so its CSS animation plays again. */
export function replay(node, className) {
  node.classList.remove(className);
  void node.offsetWidth;
  node.classList.add(className);
}

/** Run action(node) once for each node, the first time that `threshold` of it (0 to 1) is on screen. */
export function onFirstView(nodes, threshold, action) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        action(target);
      }
    },
    { threshold },
  );
  nodes.forEach((node) => observer.observe(node));
}

export const wait = (ms) => new Promise((done) => setTimeout(done, ms));

/** Load a stylesheet and wait for it. Never rejects: a missing font should not break the page. */
export function loadStylesheet(href) {
  return new Promise((done) => {
    const link = el('link', { rel: 'stylesheet', href });
    link.onload = link.onerror = done;
    document.head.append(link);
  });
}
