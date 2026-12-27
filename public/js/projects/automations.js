// Project 5: pick a workflow, run it, and watch each step finish.
import { $, $$, press, reducedMotion } from '../core/dom.js';

const WORKFLOWS = [
  {
    name: 'Messages',
    steps: [
      'A customer sends a message',
      'The workflow reads the question',
      'A helpful reply goes out',
      'New leads are passed to the team',
    ],
    result: 'Customer answered, lead passed on.',
  },
  {
    name: 'Comments',
    steps: [
      'Someone comments on a post',
      'The workflow checks what they need',
      'A reply goes up under the post',
      'New leads are passed to the team',
    ],
    result: 'Comment answered, nobody left waiting.',
  },
  {
    name: 'Content',
    steps: ['A topic goes in', 'A draft post is created', 'The post gets a date and time', 'It goes out on schedule'],
    result: 'Post scheduled.',
  },
  {
    name: 'Network alert',
    steps: [
      'The office network is checked',
      'A device stops answering',
      'An alert is sent straight away',
      'I start fixing it',
    ],
    result: 'Alert sent. Time to fix it.',
  },
];

export function initAutomations() {
  const flow = $('#auF');
  const status = $('#auS');
  const runButton = $('#auR');
  let current;
  let timers = [];

  $('#auT').innerHTML = WORKFLOWS.map(({ name }) => `<button type="button">${name}</button>`).join('');
  const buttons = $$('#auT button');

  const setButton = (label, busy = false) => {
    runButton.textContent = label;
    runButton.disabled = busy;
  };
  const pick = (index) => {
    current = WORKFLOWS[index];
    timers.forEach(clearTimeout);
    setButton('Run it');
    status.textContent = '';
    press(buttons, buttons[index]);
    flow.innerHTML = current.steps.map((step) => `<li>${step}</li>`).join('');
  };
  const run = () => {
    const steps = [...flow.children];
    const finish = () => {
      status.textContent = current.result;
      setButton('Run it again');
    };
    steps.forEach((step) => step.classList.remove('ok'));
    status.textContent = '';
    if (reducedMotion) {
      steps.forEach((step) => step.classList.add('ok'));
      finish();
      return;
    }
    setButton('Running', true);
    timers = steps.map((step, i) =>
      setTimeout(
        () => {
          step.classList.add('ok');
          if (i === steps.length - 1) finish();
        },
        350 + i * 700,
      ),
    );
  };

  buttons.forEach((button, i) => (button.onclick = () => pick(i)));
  runButton.onclick = run;
  pick(0);
}
