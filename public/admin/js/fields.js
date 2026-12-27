// Form inputs, one function per field type in schema.js. The bigger ones are in field-lists.js and field-maps.js.
import { chipsField, pointsField, rowsField } from './field-lists.js';
import { citiesField, pinField } from './field-maps.js';
import { acceptDrops, uploadTo } from './uploads.js';
import { button, fitHeight, h } from './ui.js';

const MENU_FROM = 5; // a select with this many options is a menu, a shorter one is a row of buttons
let fieldCount = 0;

/**
 * A labelled input for one field of `item`. onChange(key, value) runs on every edit.
 * Each type below gets { id, value, item, options, save }. save(value) stores it, save(value, key) stores another field.
 */
export function field({ key, label, type = 'text', options, numeric, hint }, item, onChange) {
  const id = `field${++fieldCount}`;
  const save = (value, otherKey = key) => onChange(otherKey, numeric ? +value : value);
  const input = TYPES[type]({ id, value: item[key], item, options, save });
  const isPlain = input.matches('input, textarea, select');
  const labelProps = { class: 'lb', id: `${id}label` };
  return h(
    'div',
    { class: 'fd', 'data-key': key, role: isPlain ? null : 'group', 'aria-labelledby': isPlain ? null : `${id}label` },
    isPlain ? h('label', { ...labelProps, for: id }, label) : h('span', labelProps, label),
    input,
    hint && h('small', { class: 'hint' }, hint),
  );
}

/** Makes a one-line input. With a `pattern`, text that doesn't fit it is marked, but still kept. */
const lineInput =
  (props = {}, pattern) =>
  ({ id, value, save }) => {
    const check = () => {
      const isBad = Boolean(pattern) && input.value.trim() !== '' && !pattern.test(input.value.trim());
      input.classList.toggle('bad', isBad);
      input.setAttribute('aria-invalid', isBad);
    };
    const oninput = () => {
      save(input.value);
      check();
    };
    const input = h('input', { id, value: value ?? '', ...props, oninput });
    check();
    return input;
  };

function textareaField({ id, value, save }) {
  const oninput = () => {
    save(box.value);
    fitHeight(box);
  };
  const box = h('textarea', { id, value: value ?? '', rows: 2, oninput });
  requestAnimationFrame(() => fitHeight(box));
  return box;
}

function numberField({ id, value, save }) {
  const input = h('input', { id, type: 'number', value: value ?? 0, oninput: () => save(+input.value || 0) });
  const add = (amount) => () => {
    input.value = (+input.value || 0) + amount;
    save(+input.value);
  };
  return h(
    'div',
    { class: 'step' },
    button('−', add(-1), { 'aria-label': 'One less' }),
    input,
    button('+', add(1), { 'aria-label': 'One more' }),
  );
}

function selectField({ id, value, options, save }) {
  if (options.length < MENU_FROM) return radioButtons(options, value, save);
  const option = ([key, label]) => h('option', { value: key, selected: String(value ?? '') === key }, label);
  return h('select', { id, onchange: (e) => save(e.target.value) }, options.map(option));
}

function colourField({ value, options, save }) {
  const box = radioButtons(options, value, save, 'sw');
  [...box.children].forEach((swatch, i) => {
    const [, name, colour] = options[i];
    swatch.replaceChildren();
    swatch.title = name;
    swatch.setAttribute('aria-label', name);
    swatch.style.setProperty('--c', colour);
  });
  return box;
}

/** When a job ended: a month, 'now' for the current job, or '' for one in the future. */
function endField({ value, save }) {
  const kindOf = (end) => (end && end !== 'now' ? 'date' : (end ?? ''));
  const oninput = () => {
    save(month.value);
    kinds.select(kindOf(month.value));
  };
  const month = h('input', {
    type: 'month',
    'aria-label': 'End month',
    value: kindOf(value) === 'date' ? value : '',
    hidden: kindOf(value) !== 'date',
    oninput,
  });
  const choices = [
    ['date', 'Ended'],
    ['now', 'Still here'],
    ['', 'In the future'],
  ];
  const kinds = radioButtons(choices, kindOf(value), (kind) => {
    month.hidden = kind !== 'date';
    save(kind === 'date' ? month.value : kind);
  });
  return h('div', { class: 'stack' }, kinds, month);
}

function imageField({ value, save }) {
  const picture = h('img', { src: `/${value || ''}`, alt: '' });
  const path = h('span', {}, value || 'No image yet');
  const upload = async (dropped) => {
    const uploaded = await uploadTo('', 'image/*', dropped);
    if (!uploaded) return;
    picture.src = uploaded.url;
    path.textContent = uploaded.path;
    save(uploaded.path);
  };
  const box = h(
    'div',
    { class: 'drop' },
    picture,
    h('div', {}, path, h('small', {}, 'Drop an image here, or')),
    button('Choose a file', () => upload(), { class: 'soft', icon: 'upload' }),
  );
  acceptDrops(box, upload);
  return box;
}

const commaList = (text) =>
  text
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);

/** Splits a pattern at its top-level bars: "a|b(c|d)|e" gives ["a", "b(c|d)", "e"]. */
function splitPattern(pattern) {
  const parts = [''];
  let depth = 0;
  let inSet = false;
  for (const [token] of pattern.matchAll(/\\.|[^]/g)) {
    if (token === '[') inSet = true;
    else if (token === ']') inSet = false;
    else if (token === '(' && !inSet) depth++;
    else if (token === ')' && !inSet) depth--;
    if (token === '|' && !inSet && depth <= 0) parts.push('');
    else parts[parts.length - 1] += token;
  }
  return parts.filter(Boolean);
}

function isBrokenPattern(pattern) {
  try {
    new RegExp(pattern);
    return false;
  } catch {
    return true;
  }
}

const TYPES = {
  text: lineInput(),
  url: lineInput({ type: 'url', placeholder: 'https://' }, /^https?:\/\/\S+\.\S+/),
  email: lineInput({ type: 'email' }, /^\S+@\S+\.\S+$/),
  tel: lineInput({ type: 'tel', placeholder: '+95...' }, /^\+?\d{7,15}$/),
  month: lineInput({ type: 'month' }),
  textarea: textareaField,
  number: numberField,
  select: selectField,
  colour: colourField,
  end: endField,
  image: imageField,
  lines: ({ value, save }) => pointsField(value || [], save),
  chips: ({ value, save }) => chipsField(value || [], save, { split: commaList }),
  /** Chips stored as one text with commas. */
  csv: ({ value, save }) => chipsField(commaList(value || ''), (list) => save(list.join(', ')), { split: commaList }),
  /** Chips stored as one search pattern, "wifi|wi-fi|router". */
  keywords: ({ value, save }) =>
    chipsField(splitPattern(value || ''), (list) => save(list.join('|')), {
      split: splitPattern,
      addKeys: ['Enter', '|'],
      isBad: isBrokenPattern,
    }),
  rows: ({ value, save }) => rowsField(value || [], save),
  pin: pinField,
  cities: citiesField,
};

/** Buttons of which one is on. Arrow keys move between them. The result has select(value). */
function radioButtons(options, value, onPick, className = 'seg') {
  const pick = (key) => {
    box.select(key);
    onPick(key);
  };
  const radio = ([key, label]) =>
    h('button', { type: 'button', role: 'radio', 'data-value': key, onclick: () => pick(key) }, label);
  const onkeydown = (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const buttons = [...box.children];
    const next = buttons.at((buttons.indexOf(document.activeElement) + step) % buttons.length);
    next.focus();
    next.click();
  };
  const box = h('div', { class: className, role: 'radiogroup', onkeydown }, options.map(radio));
  box.select = (key) => {
    const buttons = [...box.children];
    const active = buttons.find((node) => node.dataset.value === String(key ?? ''));
    buttons.forEach((node) => {
      node.setAttribute('aria-checked', node === active);
      node.tabIndex = node === (active || buttons[0]) ? 0 : -1;
    });
  };
  box.select(value);
  return box;
}
