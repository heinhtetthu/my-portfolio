// The list of earlier Ask Allen conversations: beside the chat on wide screens, in a pop-up on smaller ones.
import { MODES } from '../ask-options.js';
import { deleteChat, historyProblem, openChat, renameChat, savedChats, switchChat } from '../chats.js';
import { button, h, iconButton, iconNode, normalise, openDialog, toast } from '../ui.js';

const SEARCH_FROM = 6; // chats before there is a search box
const DAY = 24 * 60 * 60 * 1000;

/** "Today", "Yesterday", "Last 7 days", or the month. */
function periodOf(time) {
  const midnight = new Date().setHours(0, 0, 0, 0);
  if (time >= midnight) return 'Today';
  if (time >= midnight - DAY) return 'Yesterday';
  if (time >= midnight - 6 * DAY) return 'Last 7 days';
  return new Date(time).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
}

const timeText = (time) =>
  new Date(time).toLocaleString('en-GB', {
    ...(time < new Date().setHours(0, 0, 0, 0) && { day: 'numeric', month: 'short' }),
    hour: '2-digit',
    minute: '2-digit',
  });

function askName({ id, title }, onChange) {
  const input = h('input', { value: title, maxlength: 120, required: true, 'aria-label': 'Name' });
  const onsubmit = async (e) => {
    e.preventDefault();
    const name = input.value.trim();
    if (!name) return;
    dialog.close();
    try {
      await renameChat(id, name);
    } catch (error) {
      toast(`Couldn't rename it: ${error.message}`);
    }
    onChange();
  };
  const dialog = openDialog(
    'box',
    h('h2', {}, 'Rename this chat'),
    h(
      'form',
      { class: 'form', onsubmit },
      input,
      h(
        'div',
        { class: 'foot' },
        button('Cancel', () => dialog.close(), { class: 'soft' }),
        h('button', { type: 'submit', class: 'pri' }, 'Rename'),
      ),
    ),
  );
  input.select();
}

/** onOpen() runs after another chat was opened, onChange() after one was renamed, deleted or brought back. */
export function historyList({ onOpen, onChange }) {
  const box = h('div', { class: 'history' });
  const search = h('input', { type: 'search', placeholder: 'Search your chats', 'aria-label': 'Search your chats' });
  const list = h('div');

  async function open(id) {
    try {
      await switchChat(id);
      onOpen();
    } catch (e) {
      toast(`Couldn't open that chat: ${e.message}`);
    }
  }
  async function remove(id) {
    try {
      const bringBack = await deleteChat(id);
      onChange();
      toast('Chat deleted', { action: 'Undo', onAction: () => bringBack().then(onChange), duration: 8000 });
    } catch (e) {
      toast(`Couldn't delete it: ${e.message}`);
    }
  }
  const row = (chat) =>
    h(
      'li',
      { class: chat.id === openChat().id ? 'on' : null },
      h(
        'button',
        { type: 'button', class: 'chat', onclick: () => open(chat.id) },
        iconNode(MODES[chat.mode]?.icon || 'me'),
        h('span', {}, h('b', {}, chat.title), h('small', {}, timeText(chat.updated))),
      ),
      iconButton('Rename', 'edit', () => askName(chat, onChange)),
      iconButton('Delete', 'trash', () => remove(chat.id), 'del'),
    );

  function drawList() {
    const words = normalise(search.value).split(' ');
    const found = savedChats().filter(({ title }) => words.every((word) => normalise(title).includes(word)));
    const groups = Map.groupBy(found, ({ updated }) => periodOf(updated));
    list.replaceChildren(
      ...[...groups].flatMap(([name, chats]) => [h('h3', {}, name), h('ul', {}, chats.map(row))]),
      ...(found.length
        ? []
        : [h('p', { class: 'quiet' }, search.value ? 'No chat with that name.' : 'Your chats are saved here.')]),
    );
  }
  search.oninput = drawList;
  box.draw = () => {
    const problem = historyProblem();
    search.hidden = savedChats().length < SEARCH_FROM && !search.value;
    drawList();
    note.hidden = !problem;
    note.textContent = problem;
  };
  const note = h('p', { class: 'ask-note' });
  box.append(note, search, list);
  box.draw();
  return box;
}

/** The same list in a pop-up. Returns its list, to redraw it when something changes. */
export function openHistory({ onOpen, onChange }) {
  const close = () => dialog.close();
  const list = historyList({
    onOpen() {
      close();
      onOpen();
    },
    onChange,
  });
  const dialog = openDialog(
    'box wide',
    h('header', {}, h('h2', {}, 'Your chats'), iconButton('Close', 'close', close)),
    list,
  );
  return list;
}
