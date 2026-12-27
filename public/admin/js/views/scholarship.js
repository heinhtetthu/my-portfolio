// The scholarship mode of Ask Allen: its controls in the question box, and the word count under its answers.
// The task list and the common questions are in ../scholarship-options.js.
import { NO_AI, TASKS } from '../scholarship-options.js';
import { button, h, openDialog } from '../ui.js';

const STORAGE_KEY = 'scholarship';
const EMPTY = { task: 'answer', name: '', course: '', limit: '', unit: 'words', ownWords: false };

function load() {
  try {
    const saved = { ...EMPTY, ...JSON.parse(localStorage.getItem(STORAGE_KEY)) };
    return Object.hasOwn(TASKS, saved.task) ? saved : { ...saved, task: EMPTY.task };
  } catch {
    return { ...EMPTY };
  }
}
const details = load();
const bansAi = () => NO_AI.test(details.name);
const planOnly = () => bansAi() || details.ownWords;

function save(changes) {
  Object.assign(details, changes);
  if (planOnly() && TASKS[details.task].writes) details.task = 'outline';
  localStorage.setItem(STORAGE_KEY, JSON.stringify(details));
}

// ---------- under an answer ----------
/** Length of a finished answer, measured the way application forms do. */
export function measure(text, unit) {
  const plain = text.replace(/\*\*|__|`|^#+\s*/gm, '').trim();
  return unit === 'characters' ? plain.length : plain.split(/\s+/).filter(Boolean).length;
}

/** The task's name, for the line under an answer. asked: what the server says it used. */
export const scholarshipTask = (asked) => TASKS[asked?.task]?.label;

/** { text, isOver, shorten } for an answer that is meant to be submitted. shorten is what to ask when it is too long. */
export function scholarshipLength(answer, asked) {
  if (!TASKS[asked?.task]?.writes) return null;
  const { limit, unit } = asked;
  const size = measure(answer, unit);
  if (!limit) return { text: `${size} ${unit}` };
  return {
    text: `${size} of ${limit} ${unit}`,
    isOver: size > limit,
    shorten: `Make your last answer shorter. It is ${size} ${unit} and the limit is ${limit}. Keep the best example.`,
  };
}

// ---------- in the question box ----------
/** "Australia Awards, 300 words", or an invitation when nothing is filled in. */
function summary() {
  const limit = details.limit && `${details.limit} ${details.unit}`;
  return [details.name || details.course, limit].filter(Boolean).join(', ') || 'Add scholarship details';
}

function openDetails(onChange) {
  const update = (changes) => {
    save(changes);
    drawRule();
    onChange();
  };
  const input = (key, props) =>
    h('input', { value: details[key], oninput: (e) => update({ [key]: e.target.value }), ...props });
  const label = (text, ...inputs) => h('label', { class: 'fd' }, h('span', { class: 'lb' }, text), ...inputs);

  const unit = h(
    'select',
    { 'aria-label': 'Count in', onchange: (e) => update({ unit: e.target.value }) },
    ['words', 'characters'].map((name) => h('option', { value: name, selected: name === details.unit }, name)),
  );
  const own = h('input', { type: 'checkbox', onchange: () => update({ ownWords: own.checked }) });
  const rule = h('p', { class: 'hint' });
  function drawRule() {
    own.checked = planOnly();
    own.disabled = bansAi();
    if (bansAi()) rule.textContent = 'Chevening rejects AI-written answers and checks for them.';
    else if (details.ownWords) rule.textContent = 'I will plan, check and practise with you, and you write it.';
    else rule.textContent = 'Check the rules first. Some, like Chevening, reject them.';
  }
  drawRule();

  const onsubmit = (e) => {
    e.preventDefault();
    dialog.close();
  };
  const clear = () => {
    save({ ...EMPTY, task: details.task });
    onChange();
    dialog.close();
  };
  const dialog = openDialog(
    'box',
    h('h2', {}, 'Scholarship details'),
    h(
      'form',
      { class: 'form', onsubmit },
      label('Scholarship', input('name', { maxlength: 120, placeholder: 'Australia Awards' })),
      label('Course or university', input('course', { maxlength: 160, placeholder: 'MSc Computer Science' })),
      h(
        'div',
        { class: 'fd' },
        h('span', { class: 'lb' }, 'Length limit'),
        h(
          'div',
          { class: 'two' },
          input('limit', { type: 'number', min: 0, max: 20000, placeholder: 'None', 'aria-label': 'Length limit' }),
          unit,
        ),
      ),
      h('div', {}, h('label', { class: 'check' }, own, "It doesn't accept AI-written answers"), rule),
      h(
        'div',
        { class: 'foot' },
        button('Clear', clear, { class: 'soft' }),
        h('button', { type: 'submit', class: 'pri' }, 'Done'),
      ),
    ),
  );
}

/**
 * The controls for the question box. onChange runs when one of them changes.
 * Returns { nodes, placeholder(), note(), emptyQuestion(), pickIdea(group), fields() }.
 */
export function scholarshipTools(onChange) {
  const task = h('select', {
    class: 'pick',
    'aria-label': 'What to do',
    onchange() {
      save({ task: task.value });
      draw();
    },
  });
  const detailsButton = button('', () => openDetails(draw), { class: 'pick' });
  function draw() {
    const options = Object.entries(TASKS).map(([key, { label, writes }]) =>
      h('option', { value: key, selected: key === details.task, disabled: Boolean(writes) && planOnly() }, label),
    );
    task.replaceChildren(...options);
    detailsButton.textContent = summary();
    onChange();
  }
  draw();
  return {
    nodes: [task, detailsButton],
    placeholder: () => TASKS[details.task].hint,
    /** Shown above the question while answers can't be written for this scholarship. */
    note: () =>
      planOnly() &&
      `${bansAi() ? 'Chevening' : 'This scholarship'} doesn't accept AI-written answers, so I'll plan, check and practise with you.`,
    /** What an empty question box asks: { label for the button, text }. */
    emptyQuestion: () => details.task === 'interview' && { label: 'Start the interview', text: 'Start the interview.' },
    pickIdea(group) {
      if (group.task) save({ task: group.task });
      draw();
    },
    fields: () => ({ scholarship: { ...details } }),
  };
}
