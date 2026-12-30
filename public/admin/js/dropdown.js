// The menu to pick one of several options. It replaces the browser's own <select>, whose open list can't be styled.
import { $, $$ } from '../../js/core/dom.js';
import { h, iconNode, normalise } from './ui.js';

const GAP = 6; // pixels between the button and its list, and between the list and the edge of the window
const TYPING_TIME = 700; // milliseconds between letters that still make one word

/**
 * options are [value, text, isDisabled]. onchange(value) runs when Allen picks another one.
 * Returns an element with `value` to read or set, and setOptions(options, value).
 */
export function dropdown({ options, value, onchange, label, id, className = '' }) {
  let items = [];
  let current = '';
  let typed = '';
  let typedAt = 0;
  const text = h('span');
  const list = h('div', { class: 'dd-list', popover: 'auto', role: 'listbox', 'aria-label': label });
  const opener = h(
    'button',
    { type: 'button', id, class: 'dd-button', 'aria-haspopup': 'listbox', 'aria-expanded': 'false' },
    text,
    iconNode('down'),
  );
  opener.popoverTargetElement = list;
  const box = h('span', { class: `dd ${className}` }, opener, list);
  const choices = () => $$('button:not(:disabled)', list);

  function show(newValue) {
    current = String(newValue ?? '');
    text.textContent = items.find(([key]) => String(key) === current)?.[1] ?? 'Choose';
    if (label) opener.setAttribute('aria-label', `${label}: ${text.textContent}`);
  }
  function pick(key) {
    list.hidePopover();
    if (String(key) === current) return;
    show(key);
    onchange(key);
  }
  function drawList() {
    list.replaceChildren(
      ...items.map(([key, name, isDisabled]) =>
        h(
          'button',
          {
            type: 'button',
            role: 'option',
            'aria-selected': String(key) === current,
            disabled: Boolean(isDisabled),
            onclick: () => pick(key),
          },
          h('span', {}, name),
          String(key) === current && iconNode('check'),
        ),
      ),
    );
  }
  /** Under the button, or above it when there is more room there. */
  function place() {
    const { top, bottom, left, width } = opener.getBoundingClientRect();
    const below = innerHeight - bottom - GAP * 2;
    const above = top - GAP * 2;
    list.style.minWidth = `${width}px`;
    list.style.maxHeight = 'none';
    const isAbove = list.offsetHeight > below && above > below;
    list.style.maxHeight = `${Math.min(340, isAbove ? above : below)}px`;
    list.style.top = `${isAbove ? top - GAP - list.offsetHeight : bottom + GAP}px`;
    list.style.left = `${Math.max(GAP, Math.min(left, innerWidth - list.offsetWidth - GAP))}px`;
  }
  const closeOnScroll = (e) => {
    if (e.target !== list) list.hidePopover();
  };

  list.addEventListener('beforetoggle', ({ newState }) => newState === 'open' && drawList());
  list.addEventListener('toggle', ({ newState }) => {
    const isOpen = newState === 'open';
    opener.setAttribute('aria-expanded', isOpen);
    list.classList.toggle('placed', isOpen);
    if (!isOpen) {
      removeEventListener('scroll', closeOnScroll, true);
      removeEventListener('resize', closeOnScroll);
      return;
    }
    place();
    const selected = $('[aria-selected="true"]:not(:disabled)', list) || choices()[0];
    selected?.focus({ preventScroll: true });
    if (selected) list.scrollTop = selected.offsetTop - list.clientHeight / 2;
    addEventListener('scroll', closeOnScroll, true);
    addEventListener('resize', closeOnScroll);
  });
  list.addEventListener('keydown', (e) => {
    const all = choices();
    const at = all.indexOf(document.activeElement);
    const next = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: all.length - 1 }[e.key];
    if (next !== undefined) {
      e.preventDefault();
      all[Math.max(0, Math.min(all.length - 1, next))]?.focus();
    } else if (e.key === 'Tab') list.hidePopover();
    else if (e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey) {
      typed = Date.now() - typedAt < TYPING_TIME ? typed + e.key : e.key;
      typedAt = Date.now();
      all.find((node) => normalise(node.textContent).startsWith(normalise(typed)))?.focus();
    }
  });
  opener.addEventListener('keydown', (e) => {
    if (!['ArrowDown', 'ArrowUp'].includes(e.key)) return;
    e.preventDefault();
    list.showPopover();
  });

  box.setOptions = (newOptions, newValue = current) => {
    items = newOptions;
    show(newValue);
  };
  Object.defineProperty(box, 'value', { get: () => current, set: show });
  box.setOptions(options, value);
  return box;
}
