// Project 1: a small ticket game. Pick the best first step for each request.
import { $, $$, esc } from '../core/dom.js';

const TICKETS = [
  {
    request: "Outlook won't open and I have a meeting in 10 minutes!",
    options: [
      'Reinstall Windows',
      'Get them into Outlook on the web, then fix the app',
      'Ask them to wait for a vendor',
    ],
    best: 1,
    why: 'Right. Get the person working first, then start Outlook in safe mode and check the add-ins.',
  },
  {
    request: 'New colleague starts Monday and needs a laptop.',
    options: [
      'Share an old account for now',
      'Hand over the laptop with no setup',
      'Create the account, enrol the laptop in Intune, test the sign-in',
    ],
    best: 2,
    why: 'Right. A correct account and an enrolled device mean a calm first day.',
  },
  {
    request: 'I clicked a link in a strange email and typed my password.',
    options: [
      'Reset the password, sign out all sessions, check Defender',
      'Tell them to delete the email',
      'Close the ticket',
    ],
    best: 0,
    why: 'Right. Secure the account first, then look for signs of misuse and let the user know what happened.',
  },
];

const setProgress = (done) => ($('#tp').style.width = `${(done / TICKETS.length) * 100}%`);

function showFinish() {
  $('#tk').innerHTML =
    `<h4 style="font-size:34px">Queue clear. Nice work!</h4><p>You think like a support person. I do this every day, and I'd enjoy doing it with your team.</p><div class="row" style="margin-top:20px"><button type="button" id="again" style="background:var(--plum);color:var(--cream)">Play again</button></div>`;
  $('#again').onclick = () => showTicket(0);
}

function showTicket(index) {
  setProgress(index);
  if (index === TICKETS.length) return showFinish();
  const { request, options, best, why } = TICKETS[index];
  const box = $('#tk');
  box.innerHTML = `<div class="top"><span>Ticket ${index + 1} of ${TICKETS.length}</span><span>Open</span></div>
    <h4>${esc(request)}</h4>
    <div class="op">${options.map((option) => `<button type="button">${esc(option)}</button>`).join('')}</div>
    <div class="fb"></div>`;
  const buttons = $$('.op button', box);
  const feedback = $('.fb', box);

  buttons.forEach((button, i) => {
    button.onclick = () => {
      if (i !== best) {
        button.classList.add('no');
        button.disabled = true;
        feedback.textContent = 'Not the best first step. Try another.';
        return;
      }
      button.classList.add('yes');
      buttons.forEach((other) => (other.disabled = true));
      $('.top', box).lastElementChild.textContent = 'Solved';
      const next = index < TICKETS.length - 1 ? 'Next ticket' : 'Finish';
      feedback.innerHTML = `${esc(why)}<br><button type="button" style="background:var(--teal);color:#fff;margin-top:10px">${next}</button>`;
      setProgress(index + 1);
      $('button', feedback).onclick = () => showTicket(index + 1);
    };
  });
}

export const initTickets = () => showTicket(0);
