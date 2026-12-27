// Form fields for the list and object screens.
import { $, $$, esc } from '../../js/core/dom.js';
import { pickAndUpload, servedPath } from './uploads.js';

const ROW_TONES = [
  ['g', 'Green'],
  ['y', 'Yellow'],
  ['r', 'Red'],
];

const optionList = (options, value) =>
  options
    .map(
      ([key, name]) =>
        `<option value="${esc(key)}"${String(value ?? '') === key ? ' selected' : ''}>${esc(name)}</option>`,
    )
    .join('');
const input = (id, value, type = 'text') => `<input id="${id}" type="${type}" value="${esc(value)}">`;
const textarea = (id, value) => `<textarea id="${id}">${esc(value)}</textarea>`;
const linesOf = (text) =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
const row = ({ label = '', value = '', tone = 'g' }) => `<div>
    <input placeholder="Label" value="${esc(label)}"><input placeholder="Value" value="${esc(value)}">
    <select>${optionList(ROW_TONES, tone)}</select>
    <button type="button" class="danger" aria-label="Remove row">&times;</button>
  </div>`;

/**
 * Field types. html draws the input, which must carry the id. read turns it back into the value for content.json
 * (left out: the plain text). isValid can refuse a value.
 */
const TYPES = {
  text: { html: (id, value) => input(id, value) },
  month: { html: (id, value) => input(id, value, 'month') },
  number: { html: (id, value) => input(id, value, 'number'), read: (node) => +node.value || 0 },
  textarea: { html: textarea },
  /** A list of texts, one per line. */
  lines: { html: (id, value) => textarea(id, (value || []).join('\n')), read: (node) => linesOf(node.value) },
  /** Words separated by |, used as a regular expression. */
  keywords: { html: (id, value) => input(id, value), isValid: isRegExp },
  select: {
    html: (id, value, { options }) => `<select id="${id}">${optionList(options, value)}</select>`,
    read: (node, { numeric }) => (numeric ? +node.value : node.value),
  },
  /** The path of an image in the site, with an upload button. */
  image: {
    hint: 'Path of an image in the site, like img/keepit.svg',
    html: (id, value) =>
      `<div class="img"><img src="/${esc(value)}" alt="">${input(id, value)}<button type="button" class="up">Upload</button></div>`,
  },
  /** Lines on an app's mock phone screen: [{ label, value, tone }]. */
  rows: {
    hint: 'Sample lines on the phone screen. Colour: green, yellow or red.',
    html: (id, value) => `<div class="rows" id="${id}">${(value || []).map(row).join('')}</div>
      <button type="button" class="ghost addrow" style="margin-top:6px">Add a row</button>`,
    read: (node) =>
      [...node.children]
        .map((item) => {
          const [label, value, tone] = $$('input,select', item).map((control) => control.value);
          return { label, value, tone };
        })
        .filter(({ label, value }) => label || value),
  },
};
const typeOf = (field) => TYPES[field.type || 'text'];
const idOf = (field) => `f_${field.key}`;

function isRegExp(text) {
  try {
    return Boolean(new RegExp(text));
  } catch {
    return false;
  }
}

export const formHtml = (fields, values) =>
  fields
    .map((field) => {
      const type = typeOf(field);
      const hint = field.hint || type.hint;
      return `<label for="${idOf(field)}">${field.label}${hint ? `<small>${esc(hint)}</small>` : ''}</label>
        ${type.html(idOf(field), values[field.key], field)}`;
    })
    .join('');

/** The form's values, or null while one of them isn't valid. */
function readForm(form, fields) {
  const values = {};
  let isValid = true;
  for (const field of fields) {
    const node = $(`#${idOf(field)}`, form);
    const type = typeOf(field);
    values[field.key] = type.read ? type.read(node, field) : node.value;
    if (type.isValid) {
      const ok = type.isValid(node.value);
      node.classList.toggle('bad', !ok);
      isValid &&= ok;
    }
  }
  return isValid ? values : null;
}

/** Make a drawn form work. onChange gets all values after every valid edit. */
export function wireForm(form, fields, onChange) {
  const update = () => {
    const values = readForm(form, fields);
    if (values) onChange(values);
  };
  form.addEventListener('input', update);
  form.addEventListener('click', ({ target }) => {
    if (target.matches('.addrow')) target.previousElementSibling.insertAdjacentHTML('beforeend', row({}));
    if (target.matches('.rows button')) {
      target.parentElement.remove();
      update();
    }
    if (target.matches('.up')) {
      const [picture, path] = target.parentElement.children;
      pickAndUpload('image/*', '', (uploaded) => {
        path.value = servedPath(uploaded);
        picture.src = `/${path.value}`;
        update();
      });
    }
  });
}
