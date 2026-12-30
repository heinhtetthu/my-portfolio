// Interface helpers shared by the admin's screens.
import { $, $$, reducedMotion } from '../../js/core/dom.js';
import { icon } from './icons.js';

export const clone = (value) => JSON.parse(JSON.stringify(value));
export const plural = (count, one, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;
/** Lowercase with single spaces, for comparing and searching text. */
export const normalise = (text) =>
  String(text ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
/** All the texts in a value, also inside lists and objects. */
export const textsIn = (value) =>
  value && typeof value === 'object' ? Object.values(value).flatMap(textsIn) : [String(value ?? '')];
export const searchText = (value) => normalise(textsIn(value).join(' '));

/**
 * Create an element: h('button', { class: 'pri', onclick: save }, 'Save').
 * Strings become text, never HTML. null and false children are left out.
 */
export function h(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(props ?? {})) {
    if (value == null) continue;
    if (name === 'value') node.value = value;
    else if (name.startsWith('on')) node.addEventListener(name.slice(2), value);
    else if (name.startsWith('aria-')) node.setAttribute(name, value);
    else if (value !== false) node.setAttribute(name, value === true ? '' : value);
  }
  node.append(...children.flat(Infinity).filter((child) => child != null && child !== false));
  return node;
}

export function iconNode(name, className) {
  const template = document.createElement('template');
  template.innerHTML = icon(name, className);
  return template.content.firstChild;
}

export const button = (label, onclick, { icon: iconName, ...props } = {}) =>
  h('button', { type: 'button', onclick, ...props }, iconName && iconNode(iconName), h('span', {}, label));

/** A button with only an icon. `label` is its tooltip, and what screen readers say. */
export const iconButton = (label, iconName, onclick, className = '') =>
  h(
    'button',
    { type: 'button', class: `ib ${className}`, 'aria-label': label, title: label, onclick },
    iconNode(iconName),
  );

/** The title row at the top of a screen. `tools` go on the right. */
export const heading = (title, help, ...tools) =>
  h('header', { class: 'head' }, h('div', {}, h('h1', {}, title), help && h('p', {}, help)), ...tools);

export function debounce(run, wait) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => run(...args), wait);
  };
}

/** Make a textarea as tall as its text. */
export function fitHeight(box) {
  box.style.height = 'auto';
  box.style.height = `${box.scrollHeight + 2}px`;
}

let hideTimer;
/** Show a message at the bottom, with an optional button: { action: 'Undo', onAction }. duration 0 keeps it. */
export function toast(text, { action, onAction, duration = 4500 } = {}) {
  const box = $('#toast');
  const hide = () => box.classList.remove('on');
  const run = () => {
    hide();
    onAction();
  };
  box.replaceChildren(h('span', {}, text), ...(action ? [button(action, run)] : []));
  box.classList.add('on');
  clearTimeout(hideTimer);
  if (duration) hideTimer = setTimeout(hide, duration);
}

/** Open a <dialog>. Escape, or a click outside it, closes it. */
export function openDialog(className, ...children) {
  const dialog = h('dialog', { class: className }, ...children);
  dialog.addEventListener('close', () => dialog.remove());
  dialog.addEventListener('pointerdown', (e) => {
    if (e.target === dialog) dialog.close();
  });
  document.body.append(dialog);
  dialog.showModal();
  return dialog;
}
export const isDialogOpen = () => Boolean($('dialog[open]'));

/** Ask a yes or no question. Resolves to true for yes. */
export const confirmBox = (title, text, yes) =>
  new Promise((resolve) => {
    let answer = false;
    const accept = () => {
      answer = true;
      dialog.close();
    };
    const dialog = openDialog(
      'box',
      h('h2', {}, title),
      h('p', {}, text),
      h(
        'div',
        { class: 'foot' },
        button('Cancel', () => dialog.close()),
        button(yes, accept, { class: 'pri' }),
      ),
    );
    dialog.addEventListener('close', () => resolve(answer));
  });

/** Move other items smoothly from where they were to where they are after `change`. */
function animateMove(nodes, change) {
  const before = nodes.map((node) => node.getBoundingClientRect());
  change();
  if (reducedMotion) return;
  nodes.forEach((node, i) => {
    const now = node.getBoundingClientRect();
    const [dx, dy] = [before[i].left - now.left, before[i].top - now.top];
    if (!dx && !dy) return;
    const frames = [{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }];
    node.animate(frames, { duration: 180, easing: 'cubic-bezier(.2,.8,.2,1)' });
  });
}

/** What may start a drag: a .grip, a [data-drag] element, or empty space. On touch only a .grip, so the page can scroll. */
function canStartDrag({ target, pointerType }) {
  if (target.closest('.grip')) return true;
  if (pointerType === 'touch') return false;
  return Boolean(target.closest('[data-drag]')) || !target.closest('button,input,textarea,a');
}

const DRAG_DISTANCE = 5; // pixels the pointer moves before a press becomes a drag
const SCROLL_EDGE = 50; // pixels from the edge where a drag scrolls the screen

/**
 * Drag to reorder the `item` elements inside every `list` element of `root`, also from one list to another.
 * onDrop({ item, fromList, fromIndex, toList, toIndex }) runs when something moved.
 */
export function sortable(root, { list: listSelector, item: itemSelector, onDrop }) {
  root.addEventListener('pointerdown', (press) => {
    const item = press.target.closest(itemSelector);
    if (!item || press.button || !canStartDrag(press)) return;
    if (press.target.closest('.grip')) press.preventDefault();

    const fromList = item.closest(listSelector);
    const fromIndex = [...fromList.children].indexOf(item);
    const box = item.getBoundingClientRect();
    const grab = { x: press.clientX - box.left, y: press.clientY - box.top };
    const scroller = item.closest('[data-scroll]');
    const lists = $$(listSelector, root);
    let pointer = { x: press.clientX, y: press.clientY };
    let isDragging = false;
    let frame = 0;

    /** Keep the item under the pointer, wherever it now sits in the page. */
    const followPointer = () => {
      item.style.transform = 'none';
      const now = item.getBoundingClientRect();
      item.style.transform = `translate(${pointer.x - grab.x - now.left}px,${pointer.y - grab.y - now.top}px)`;
    };

    const placeItem = () => {
      const isOver = (list) => {
        const { left, right } = list.getBoundingClientRect();
        return pointer.x >= left && pointer.x <= right;
      };
      const distance = (list) => {
        const { top, bottom } = list.getBoundingClientRect();
        return Math.max(top - pointer.y, pointer.y - bottom, 0);
      };
      const [nearest] = lists.filter(isOver).sort((a, b) => distance(a) - distance(b));
      const list = nearest || item.closest(listSelector);
      const others = [...list.children].filter((child) => child !== item && child.matches(itemSelector));
      const middle = pointer.y - grab.y + box.height / 2;
      const next = others.find((other) => {
        const { top, height } = other.getBoundingClientRect();
        return middle < top + height / 2;
      });
      const previous = next ? others[others.indexOf(next) - 1] : others.at(-1);
      const isInPlace = item.parentNode === list && (item.previousElementSibling || undefined) === previous;
      if (!isInPlace) {
        const allOthers = $$(itemSelector, root).filter((other) => other !== item);
        animateMove(allOthers, () => (previous ? previous.after(item) : list.prepend(item)));
        lists.forEach((other) => other.classList.toggle('over', other === list && lists.length > 1));
      }
      followPointer();
    };

    const scrollAtEdge = () => {
      const { top, bottom } = scroller.getBoundingClientRect();
      const above = Math.min(0, pointer.y - top - SCROLL_EDGE);
      const below = Math.max(0, pointer.y - bottom + SCROLL_EDGE);
      if (above || below) {
        scroller.scrollTop += (above + below) / 4;
        placeItem();
      }
      frame = requestAnimationFrame(scrollAtEdge);
    };

    const onMove = (e) => {
      pointer = { x: e.clientX, y: e.clientY };
      if (!isDragging) {
        if (Math.hypot(pointer.x - press.clientX, pointer.y - press.clientY) < DRAG_DISTANCE) return;
        isDragging = true;
        item.classList.add('drag');
        document.body.classList.add('dragging');
        if (scroller) scrollAtEdge();
      }
      placeItem();
    };

    const onEnd = async () => {
      removeEventListener('pointermove', onMove);
      removeEventListener('pointerup', onEnd);
      removeEventListener('pointercancel', onEnd);
      cancelAnimationFrame(frame);
      if (!isDragging) return;
      ignoreNextClick();
      const { transform } = item.style;
      item.style.transform = '';
      document.body.classList.remove('dragging');
      lists.forEach((list) => list.classList.remove('over'));
      if (!reducedMotion) await item.animate([{ transform }, { transform: 'none' }], 160).finished.catch(() => {});
      item.classList.remove('drag');
      const toList = item.closest(listSelector);
      const toIndex = [...toList.children].indexOf(item);
      if (toList !== fromList || toIndex !== fromIndex) onDrop({ item, fromList, fromIndex, toList, toIndex });
    };

    addEventListener('pointermove', onMove);
    addEventListener('pointerup', onEnd);
    addEventListener('pointercancel', onEnd);
  });
}

/** Letting go after a drag also makes a click. Swallow it, so the item doesn't open. */
function ignoreNextClick() {
  const swallow = (e) => {
    e.stopPropagation();
    e.preventDefault();
  };
  addEventListener('click', swallow, { capture: true, once: true });
  setTimeout(() => removeEventListener('click', swallow, true), 60);
}
