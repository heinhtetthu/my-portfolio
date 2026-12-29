// The Ask Me button in the corner, and the panel it opens: a card beside the button on computers,
// a sheet over most of the screen on phones. A tap outside it closes it.
import { $, $$, el, svgEl } from '../core/dom.js';

/** Small in either direction, so a phone on its side also gets the sheet. Same query as in css/chat.css. */
export const isPhone = matchMedia('(max-width: 640px), (max-height: 520px)');

function icon(path) {
  const svg = svgEl(document.createDocumentFragment(), 'svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' });
  svgEl(svg, 'path', { d: path });
  return svg;
}
export const iconButton = (label, path, onclick) => {
  const node = el('button', { type: 'button', className: 'am-icon', title: label, onclick }, icon(path));
  node.setAttribute('aria-label', label);
  return node;
};

/** Keep the sheet in the part of the screen that the on-screen keyboard leaves free. */
function fitAboveKeyboard(panel) {
  const view = window.visualViewport;
  if (!view) return;
  const fit = () => {
    if (view.scale > 1.01) return; // zoomed in by hand
    panel.style.setProperty('--am-height', `${view.height}px`);
    panel.style.setProperty('--am-top', `${view.offsetTop}px`);
    panel.classList.toggle('typing', innerHeight - view.height > 120);
  };
  view.addEventListener('resize', fit);
  view.addEventListener('scroll', fit);
  fit();
}

/**
 * Adds the button and the panel to the page. isPreview: inside the admin, where the panel must not take the focus
 * or block the page. onToggle(isOpen) runs after each change.
 */
export function makePanel({ content, input, tools = [], isPreview, onToggle }) {
  const button = el(
    'button',
    { type: 'button', className: 'am-button', id: 'askButton' },
    el('img', { src: '/img/allen.jpg', alt: '' }),
    el('span', { textContent: 'Ask Me' }),
  );
  const top = el(
    'div',
    { className: 'am-top' },
    el('img', { src: '/img/allen.jpg', alt: '' }),
    el('div', {}, el('b', { textContent: 'Ask Allen' }), el('span', { textContent: 'Replies instantly' })),
    ...tools,
    iconButton('Close the chat', 'M6 6l12 12M18 6L6 18', () => close()),
  );
  const panel = el('dialog', { className: 'am-panel', id: 'askPanel' }, top, ...content);
  panel.setAttribute('aria-label', 'Ask Allen');
  button.setAttribute('aria-controls', panel.id);
  button.setAttribute('aria-expanded', 'false');
  document.body.append(button, panel);
  fitAboveKeyboard(panel);

  const usesSheet = () => isPhone.matches && !isPreview;
  const show = () => {
    // A modal dialog keeps the focus inside, and closes with the back button on Android.
    if (usesSheet()) panel.showModal();
    else panel.open = true;
    document.documentElement.classList.toggle('am-lock', usesSheet());
  };
  const changed = (isOpen) => {
    button.setAttribute('aria-expanded', isOpen);
    onToggle(isOpen);
  };

  function open({ quietly = false } = {}) {
    if (panel.open) return;
    panel.classList.toggle('still', quietly);
    show();
    changed(true);
    // On phones the keyboard would cover the sample questions, so it waits for a tap on the box.
    if (!quietly && !isPreview && !usesSheet()) input.focus();
  }
  function close() {
    if (!panel.open) return;
    const hadFocus = panel.contains(document.activeElement);
    panel.close();
    if (hadFocus) button.focus({ preventScroll: true });
  }

  panel.addEventListener('close', () => {
    if (panel.open) return; // it only moved between card and sheet
    document.documentElement.classList.remove('am-lock');
    changed(false);
  });
  // A tap outside. Runs before the page's own clicks, so a button that opens the chat still can.
  // On phones the page behind is blocked, and a tap there counts as one on the panel itself.
  const isOutside = ({ target, clientX, clientY }) => {
    if (target !== panel) return !panel.contains(target) && !button.contains(target);
    const { left, right, top: edge, bottom } = panel.getBoundingClientRect();
    return clientX < left || clientX > right || clientY < edge || clientY > bottom;
  };
  document.addEventListener(
    'click',
    (e) => {
      if (panel.open && !isPreview && e.isTrusted && isOutside(e)) close();
    },
    { capture: true },
  );
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && panel.open && !$('dialog:modal')) close();
  });
  // turning the phone, or resizing the window
  isPhone.addEventListener('change', () => {
    if (!panel.open) return;
    panel.classList.add('still');
    panel.close();
    show();
  });
  button.onclick = () => (panel.open ? close() : open());
  for (const link of $$('[data-ask]')) link.onclick = () => open();

  return { open, close };
}
