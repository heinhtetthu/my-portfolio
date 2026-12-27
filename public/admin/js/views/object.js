// Edits one record of content.json, such as the profile.
import { $ } from '../../../js/core/dom.js';
import { formHtml, wireForm } from '../fields.js';
import { contentChanged, valueAt } from '../store.js';
import { heading } from '../ui.js';

export function showObject(main, { section }) {
  const record = valueAt(section.path);
  main.innerHTML = `${heading(section.label, section.help)}<div class="panel" id="objF">${formHtml(section.fields, record)}</div>`;
  wireForm($('#objF'), section.fields, (values) => {
    Object.assign(record, values);
    contentChanged();
  });
}
