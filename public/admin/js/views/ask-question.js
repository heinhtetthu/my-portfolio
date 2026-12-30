// One question in the Ask Allen conversation. It can be changed and sent again.
import { button, fitHeight, h } from '../ui.js';

/** onEdit() opens the box to change it, onResend(text) sends the new text. isEditing shows that box. */
export function questionCard(text, { isEditing, canEdit, onEdit, onResend, onCancel }) {
  if (!isEditing)
    return h(
      'div',
      { class: 'mine' },
      h('p', {}, text),
      canEdit && button('Edit', onEdit, { icon: 'edit', class: 'sm', 'aria-label': 'Edit this question' }),
    );
  const box = h('textarea', {
    rows: 1,
    value: text,
    'aria-label': 'Edit your question',
    oninput: () => fitHeight(box),
  });
  const submit = (e) => {
    e.preventDefault();
    if (box.value.trim()) onResend(box.value);
  };
  box.onkeydown = (e) => {
    if (e.key === 'Escape') onCancel();
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) submit(e);
  };
  setTimeout(() => {
    fitHeight(box);
    box.focus();
    box.setSelectionRange(text.length, text.length);
  });
  return h(
    'form',
    { class: 'mine editing', onsubmit: submit },
    box,
    h(
      'div',
      {},
      button('Cancel', onCancel, { class: 'sm' }),
      h('button', { type: 'submit', class: 'pri sm' }, 'Send again'),
    ),
  );
}
