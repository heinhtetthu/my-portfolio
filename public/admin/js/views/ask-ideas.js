// Example questions of an Ask Allen mode. They come from `ideas` in ../ask-options.js.
import { press } from '../../../js/core/dom.js';
import { button, h, iconButton, openDialog } from '../ui.js';

/** A list of questions, with tabs when there is more than one group. onPick(text, group) runs on a click. */
export function ideaList(groups, onPick) {
  const list = h('ul', { class: 'ideas' });
  const item = (group, text) =>
    h(
      'li',
      {},
      button(text, () => onPick(text, group)),
    );
  const show = (group) => list.replaceChildren(...group.items.map((text) => item(group, text)));
  show(groups[0]);
  if (groups.length === 1) return list;

  const tab = (group, i) => {
    const onclick = (e) => {
      press(tabs, e.currentTarget);
      show(group);
    };
    return h('button', { type: 'button', 'aria-pressed': i === 0, onclick }, group.group);
  };
  const tabs = groups.map(tab);
  return h('div', {}, h('div', { class: 'facets' }, tabs), list);
}

/** The same list in a pop-up, for screens with no room beside the conversation. */
export function openIdeas(groups, onPick) {
  const close = () => dialog.close();
  const pick = (text, group) => {
    close();
    onPick(text, group);
  };
  const dialog = openDialog(
    'box wide',
    h('header', {}, h('h2', {}, 'Question ideas'), iconButton('Close', 'close', close)),
    ideaList(groups, pick),
  );
}
