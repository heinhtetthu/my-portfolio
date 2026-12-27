// Scholarship helper: the controls Ask Allen shows above the chat in scholarship mode,
// and the word count under its answers. The task list and questions are in ../scholarship-options.js.
import { $, $$, esc, press } from '../../../js/core/dom.js';
import { NO_AI, QUESTIONS, TASKS } from '../scholarship-options.js';

const EMPTY = { task: 'answer', name: '', course: '', limit: '', unit: 'words', ownWords: false };

function load() {
  try {
    const details = { ...EMPTY, ...JSON.parse(localStorage.getItem('scholarship')) };
    return Object.hasOwn(TASKS, details.task) ? details : { ...details, task: EMPTY.task };
  } catch {
    return { ...EMPTY };
  }
}
const details = load();
const bansAi = () => NO_AI.test(details.name);
const planOnly = () => bansAi() || details.ownWords;

/** Text of a finished answer, measured the way application forms do. */
export function measure(text, unit) {
  const plain = text.replace(/\*\*|__|`|^#+\s*/gm, '').trim();
  return unit === 'characters' ? plain.length : plain.split(/\s+/).filter(Boolean).length;
}

/** The task's name, for the line under an answer. asked: what the server says it used. */
export const scholarshipTask = (asked) => TASKS[asked?.task]?.label;

/** "312 / 400 words" under an answer that is meant to be submitted, and a way to shorten it when it is over. */
export function scholarshipCount(text, asked) {
  if (!TASKS[asked?.task]?.writes) return '';
  const { limit, unit } = asked;
  const size = measure(text, unit);
  if (!limit) return `<span class="sch-count">${size} ${unit}</span>`;
  const isOver = size > limit;
  const count = `<span class="sch-count${isOver ? ' over' : ''}">${size} / ${limit} ${unit}</span>`;
  const shorten = `Make your last answer shorter. It is ${size} ${unit} and the limit is ${limit}. Keep the best example.`;
  return isOver ? `<button type="button" data-say="${esc(shorten)}">Make it shorter</button>${count}` : count;
}

const taskButton = ([key, { label }]) => `<button type="button" data-task="${key}">${label}</button>`;
const groupButton = ({ group }, i) => `<button type="button" data-group="${i}" aria-pressed="${!i}">${group}</button>`;

/** Draws the controls. See `panel` in ../ask-options.js. */
export function scholarshipPanel(element, { ask, setDraft }) {
  element.innerHTML = `<section class="sch" aria-label="Scholarship helper">
      <div class="sch-chips" id="schTasks">${Object.entries(TASKS).map(taskButton).join('')}</div>
      <p class="sch-hint" id="schHint"></p>
      <div class="sch-fields">
        <label>Scholarship<input data-field="name" maxlength="120" placeholder="e.g. Australia Awards"></label>
        <label>Course or university<input data-field="course" maxlength="160" placeholder="e.g. MSc Computer Science"></label>
        <label>Length limit
          <span class="sch-limit">
            <input data-field="limit" type="number" min="0" max="20000" inputmode="numeric" placeholder="None">
            <select data-field="unit" aria-label="Count in"><option>words</option><option>characters</option></select>
          </span>
        </label>
      </div>
      <label class="check"><input type="checkbox" id="schOwn"> This scholarship doesn't accept AI-written answers</label>
      <p class="sch-note" id="schNote"></p>
      <details class="sch-bank"><summary>Common scholarship questions</summary>
        <div class="sch-chips" id="schGroups">${QUESTIONS.map(groupButton).join('')}</div>
        <div class="sch-questions" id="schQuestions"></div>
      </details>
    </section>`;

  const taskButtons = $$('#schTasks button', element);
  const own = $('#schOwn', element);

  function update() {
    if (planOnly() && TASKS[details.task].writes) details.task = 'outline';
    localStorage.setItem('scholarship', JSON.stringify(details));
    taskButtons.forEach((button) => (button.disabled = planOnly() && !!TASKS[button.dataset.task].writes));
    press(taskButtons, $(`[data-task="${details.task}"]`, element));
    own.checked = planOnly();
    own.disabled = bansAi();
    $('#schHint', element).innerHTML =
      esc(TASKS[details.task].hint) +
      (details.task === 'interview' ? ' <button type="button" id="schStart">Start the interview</button>' : '');
    if ($('#schStart', element)) $('#schStart', element).onclick = () => ask('Start the interview.');
    $('#schNote', element).textContent = bansAi()
      ? 'Chevening rejects AI-written answers and checks for them, so I will plan, check and practise with you, and you write it.'
      : details.ownWords
        ? 'I will plan, check and practise with you, and you write it.'
        : 'Check the scholarship rules first. Some, like Chevening, reject AI-written answers.';
  }

  function drawQuestions(group) {
    const box = $('#schQuestions', element);
    box.innerHTML = group.items.map((text) => `<button type="button">${esc(text)}</button>`).join('');
    $$('button', box).forEach((button) => {
      button.onclick = () => {
        if (group.task) details.task = group.task;
        update();
        setDraft(button.textContent);
      };
    });
  }

  taskButtons.forEach((button) => {
    button.onclick = () => {
      details.task = button.dataset.task;
      update();
    };
  });
  $$('[data-field]', element).forEach((input) => {
    input.value = details[input.dataset.field];
    input.oninput = () => {
      details[input.dataset.field] = input.value;
      update();
    };
  });
  own.onchange = () => {
    details.ownWords = own.checked;
    update();
  };
  const groupButtons = $$('#schGroups button', element);
  groupButtons.forEach((button) => {
    button.onclick = () => {
      press(groupButtons, button);
      drawQuestions(QUESTIONS[+button.dataset.group]);
    };
  });
  drawQuestions(QUESTIONS[0]);
  update();
  return { fields: () => ({ scholarship: { ...details } }) };
}
