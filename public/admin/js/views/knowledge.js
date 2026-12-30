// The knowledge base behind Ask Allen, as topics with facts. It lives in Cloudflare storage, not in content.json.
// Click a fact to change it, drag it to another topic, or switch to the plain text. Nothing is kept until Save.
import { $, $$, press, scrollBehavior } from '../../../js/core/dom.js';
import { privateApi } from '../api.js';
import { oneLine, partsOf, readTopics, withNewFacts, writeTopics } from '../knowledge-text.js';
import { session } from '../session.js';
import {
  button,
  confirmBox,
  fitHeight,
  h,
  heading,
  iconButton,
  iconNode,
  normalise,
  openDialog,
  plural,
  sortable,
  toast,
} from '../ui.js';

const HELP =
  'What Ask Allen knows about you beyond the site. Click a fact to change it, or drag it to another topic. Only you can see this.';
const SAMPLE = `# Knowledge base

## About me
- Name: Sample Person, but friends say Sam
- Lives in: Yangon
- Learns new tools quickly and likes explaining them

## Current job
- Title: Head of IT & Digital
- Looks after three office floors

## Skills
- Microsoft 365: every day, for the whole company
- Networks: planned and set up the office Wi-Fi

## Added from Ask Allen
- (2026-12-27) Free to start with 30 days notice
`;

// Kept while other screens are open, so that text not saved yet is still there when Allen comes back.
let text = '';
let savedText = '';
let isLoaded = false;
let isAsText = false;
let redraw = () => {};
let drawState = () => {}; // the counts and the Save bar

export const isKnowledgeDirty = () => text !== savedText;

const loadText = async () => (session.isPractice ? savedText || SAMPLE : (await privateApi('kb')).text);

export async function saveKnowledge() {
  if (!isKnowledgeDirty()) return;
  const before = text;
  try {
    const merged = withNewFacts(text, savedText, await loadText());
    if (!session.isPractice) await privateApi('kb', { method: 'PUT', body: { text: merged } });
    savedText = merged;
    // typing went on during the save: keep that, it is simply not saved yet
    if (text === before) text = merged;
    toast(session.isPractice ? 'Practice mode: nothing was saved.' : 'Saved. Ask Allen knows it from now on.');
    if (merged !== before) redraw();
  } catch (e) {
    toast(`Couldn't save: ${e.message}`, { duration: 8000 });
  }
  drawState();
}

/** Change the topics with change(topics), without drawing them again. That would lose the click that ended an edit. */
function store(change) {
  const base = readTopics(text);
  change(base.topics);
  text = writeTopics(base);
  drawState();
}

/** Change the topics and draw them. With a `label`, a message offers to undo it. */
function edit(change, label) {
  const before = text;
  store(change);
  redraw();
  if (!label) return;
  const undo = () => {
    text = before;
    redraw();
  };
  toast(label, { action: 'Undo', onAction: undo, duration: 7000 });
}

const dateText = (date) =>
  new Date(`${date}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

// ---------- a fact ----------
/** A box to write a fact in. onDone(text) gets the new text, or null when Allen changed their mind. */
function factBox(value, label, onDone) {
  let isDone = false;
  const done = (result) => {
    if (isDone) return;
    isDone = true;
    onDone(result);
  };
  const box = h('textarea', {
    rows: 1,
    value,
    'aria-label': label,
    placeholder: 'Type a fact, then press Enter',
    oninput: () => fitHeight(box),
    onblur: () => done(oneLine(box.value)),
    onkeydown(e) {
      if (e.key === 'Enter' && !e.isComposing) {
        e.preventDefault();
        done(oneLine(box.value));
      } else if (e.key === 'Escape') {
        e.stopPropagation();
        done(null);
      }
    },
  });
  return box;
}

function openBox(row, box) {
  row.replaceChildren(box);
  row.classList.add('writing');
  fitHeight(box);
  box.focus();
  box.setSelectionRange(box.value.length, box.value.length);
}

/** Text with the words searched for marked. */
function marked(value, query) {
  const at = query ? value.toLowerCase().indexOf(query) : -1;
  if (at < 0) return [value];
  return [value.slice(0, at), h('mark', {}, value.slice(at, at + query.length)), value.slice(at + query.length)];
}

function factRow(fact, topicIndex, index, query) {
  const { date, label, text: rest } = partsOf(fact);
  const change = () =>
    openBox(
      row,
      factBox(fact, 'Edit this fact', (value) => {
        if (value === '') {
          remove();
          return;
        }
        if (value !== null && value !== fact) store((topics) => (topics[topicIndex].facts[index] = value));
        row.replaceWith(factRow(value ?? fact, topicIndex, index, query));
      }),
    );
  const remove = () => edit((topics) => topics[topicIndex].facts.splice(index, 1), 'Fact deleted');
  const row = h(
    'li',
    { class: 'fact', 'data-index': index },
    !query && h('span', { class: 'grip', 'aria-hidden': 'true' }, iconNode('grip')),
    h(
      'button',
      { type: 'button', class: 'fact-text', 'data-drag': !query, title: 'Click to change', onclick: change },
      h(
        'span',
        {},
        label && h('b', {}, marked(label, query)),
        label && ' ',
        h('span', {}, marked(rest, query)),
        date && h('small', {}, `Added ${dateText(date)}`),
      ),
    ),
    iconButton('Delete this fact', 'trash', remove, 'del'),
  );
  return row;
}

// ---------- a topic ----------
function askTopicName(title, value, onName) {
  const input = h('input', { value, maxlength: 60, required: true, 'aria-label': 'Topic name' });
  const onsubmit = (e) => {
    e.preventDefault();
    const name = oneLine(input.value);
    if (!name) return;
    dialog.close();
    onName(name);
  };
  const dialog = openDialog(
    'box',
    h('h2', {}, title),
    h(
      'form',
      { class: 'form', onsubmit },
      input,
      h(
        'div',
        { class: 'foot' },
        button('Cancel', () => dialog.close(), { class: 'soft' }),
        h('button', { type: 'submit', class: 'pri' }, 'Done'),
      ),
    ),
  );
  input.select();
}

function topicCard({ title, facts }, topicIndex, query) {
  const shown = facts
    .map((fact, index) => ({ fact, index }))
    .filter(({ fact }) => !query || normalise(`${title} ${fact}`).includes(query));
  if (query && !shown.length) return null;

  const rename = () =>
    askTopicName('Rename this topic', title, (name) => edit((topics) => (topics[topicIndex].title = name)));
  const remove = async () => {
    const question = `Its ${plural(facts.length, 'fact')} will be deleted too.`;
    if (facts.length && !(await confirmBox(`Delete "${title}"?`, question, 'Delete'))) return;
    edit((topics) => topics.splice(topicIndex, 1), 'Topic deleted');
  };
  /** Add facts one after another: Enter adds one and opens a new box. */
  const add = () => {
    const card = $(`[data-topic="${topicIndex}"]`);
    const row = h('li', { class: 'fact' });
    $('.facts-list', card).append(row);
    openBox(
      row,
      factBox('', `New fact in ${title}`, (value) => {
        if (!value) {
          row.remove();
          return;
        }
        const wasTyping = document.activeElement === $('textarea', row);
        store((topics) => topics[topicIndex].facts.push(value));
        const { length } = readTopics(text).topics[topicIndex].facts;
        row.replaceWith(factRow(value, topicIndex, length - 1, ''));
        if (wasTyping) add();
      }),
    );
  };
  return h(
    'section',
    { class: 'topic', 'data-topic': topicIndex },
    h(
      'header',
      {},
      h('h2', {}, title),
      h('em', { 'data-count': topicIndex }, facts.length),
      iconButton('Rename this topic', 'edit', rename),
      iconButton('Delete this topic', 'trash', remove, 'del'),
    ),
    h(
      'ul',
      { class: 'facts-list' },
      shown.map(({ fact, index }) => factRow(fact, topicIndex, index, query)),
    ),
    !query && button('Add a fact', add, { class: 'add-fact', icon: 'plus' }),
  );
}

// ---------- the screen ----------
export async function showKnowledge(main, { section }) {
  const search = h('input', { type: 'search', placeholder: 'Search your facts', 'aria-label': 'Search your facts' });
  const count = h('span', { class: 'quiet' });
  const views = [
    ['Topics', false],
    ['Plain text', true],
  ].map(([name, asText]) =>
    h(
      'button',
      {
        type: 'button',
        onclick() {
          isAsText = asText;
          redraw();
        },
      },
      name,
    ),
  );
  const tools = h('div', { class: 'kb-tools' }, search, count, h('div', { class: 'seg small' }, views));
  const jump = h('nav', { class: 'kb-jump', 'aria-label': 'Topics' });
  const body = h('div', { class: 'kb-body' });
  const bar = h(
    'div',
    { class: 'kb-save', role: 'status' },
    h('span', {}, 'Changes not saved yet'),
    button('Discard', discard, { class: 'soft' }),
    button('Save', saveKnowledge, { class: 'pri' }),
  );
  main.append(heading(section.label, HELP), tools, h('div', { class: 'kb-cols' }, jump, body), bar);

  async function discard() {
    if (!(await confirmBox('Discard your changes?', 'The knowledge base goes back to how it was saved.', 'Discard')))
      return;
    text = savedText;
    redraw();
  }

  drawState = () => {
    bar.hidden = !isKnowledgeDirty();
    const { topics } = readTopics(text);
    count.textContent = plural(topics.flatMap(({ facts }) => facts).length, 'fact');
    topics.forEach(({ facts }, i) => {
      for (const node of $$(`[data-count="${i}"]`, main)) node.textContent = facts.length;
    });
  };

  function drawText() {
    const box = h('textarea', {
      class: 'kb-text',
      spellcheck: 'true',
      'aria-label': 'Knowledge base as text',
      value: text,
      oninput() {
        text = box.value;
        fitHeight(box);
        drawState();
      },
    });
    jump.replaceChildren();
    body.replaceChildren(
      h('p', { class: 'quiet' }, 'Start a topic with ## and a fact with a dash. Good for pasting a lot at once.'),
      box,
    );
    fitHeight(box);
  }

  function drawTopics() {
    const query = normalise(search.value);
    const { topics } = readTopics(text);
    const cards = topics.map((topic, i) => topicCard(topic, i, query)).filter(Boolean);
    const addTopic = () =>
      askTopicName('New topic', '', (title) => {
        edit((all) => all.push({ title, facts: [] }));
        $('.topic:last-of-type .add-fact', body)?.click();
      });
    const goTo = (index) => () =>
      $(`[data-topic="${index}"]`, body)?.scrollIntoView({ behavior: scrollBehavior, block: 'start' });
    jump.replaceChildren(
      ...topics.map(({ title, facts }, i) =>
        h(
          'button',
          { type: 'button', onclick: goTo(i), disabled: !cards.some((card) => +card.dataset.topic === i) },
          h('span', {}, title),
          h('em', { 'data-count': i }, facts.length),
        ),
      ),
    );
    body.replaceChildren(
      ...cards,
      ...(query
        ? cards.length
          ? []
          : [h('p', { class: 'quiet' }, `Nothing about "${search.value.trim()}" yet.`)]
        : [button('New topic', addTopic, { class: 'soft new-topic', icon: 'plus' })]),
    );
  }

  redraw = () => {
    if (!body.isConnected) return;
    const { scrollTop } = main;
    search.hidden = count.hidden = isAsText;
    press(views, views[+isAsText]);
    if (isAsText) drawText();
    else drawTopics();
    drawState();
    main.scrollTop = scrollTop;
  };
  search.oninput = redraw;
  sortable(body, {
    list: '.facts-list',
    item: '.fact',
    onDrop({ fromList, fromIndex, toList, toIndex }) {
      const topicOf = (list) => +list.closest('.topic').dataset.topic;
      const [from, to] = [topicOf(fromList), topicOf(toList)];
      edit((topics) => topics[to].facts.splice(toIndex, 0, ...topics[from].facts.splice(fromIndex, 1)));
    },
  });

  if (isKnowledgeDirty()) {
    redraw();
    return;
  }
  bar.hidden = true;
  if (isLoaded)
    redraw(); // show the last known text while the newest loads
  else body.replaceChildren(h('p', { class: 'quiet' }, 'Loading'));
  try {
    const loaded = await loadText();
    if (isKnowledgeDirty()) return; // Allen started typing meanwhile
    const isSame = isLoaded && loaded === text;
    text = savedText = loaded;
    isLoaded = true;
    if (!isSame) redraw();
  } catch (e) {
    const reason = e.status === 401 ? 'Sign in again to load it.' : `Couldn't load it: ${e.message}`;
    if (!isLoaded) body.replaceChildren(h('p', { class: 'quiet' }, reason));
  }
}
