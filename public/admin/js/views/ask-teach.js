// The "Teach it a fact" pop-up of Ask Allen.
import { privateApi } from '../api.js';
import { button, h, openDialog, toast } from '../ui.js';

/** Add a fact to the knowledge base. `missing` is what the clone said it didn't know. */
export function openTeach(missing = '') {
  const input = h('textarea', { rows: 3, required: true, placeholder: "I'm free to start in March 2027" });
  const send = h('button', { type: 'submit', class: 'pri' }, 'Add it');
  const onsubmit = async (e) => {
    e.preventDefault();
    const fact = input.value.trim();
    if (!fact) return;
    send.disabled = true;
    try {
      await privateApi('kb', { method: 'POST', body: { add: missing ? `${missing}: ${fact}` : fact } });
      dialog.close();
      toast('Added to your knowledge base');
    } catch (error) {
      send.disabled = false;
      toast(`Couldn't save that: ${error.message}`, { duration: 8000 });
    }
  };
  const dialog = openDialog(
    'box',
    h('h2', {}, missing ? 'Fill in the gap' : 'Teach it a fact'),
    h(
      'form',
      { class: 'form', onsubmit },
      h(
        'label',
        { class: 'fd' },
        h(
          'span',
          {},
          missing ? `I didn't know this: ${missing}` : 'It goes into your knowledge base, for every answer.',
        ),
        input,
      ),
      h(
        'div',
        { class: 'foot' },
        button('Cancel', () => dialog.close(), { class: 'soft' }),
        send,
      ),
    ),
  );
  input.focus();
}
