// Fills in the simple text: names, intro, the numbers band and the contact cards.
import { $, $$, esc } from '../core/dom.js';

/** Elements with data-c="profile.name" show that value from content.json. The HTML text is the fallback. */
function fillText(site) {
  for (const node of $$('[data-c]')) {
    const value = node.dataset.c.split('.').reduce((object, key) => object?.[key], site);
    if (value != null && value !== '') node.textContent = value;
  }
}

function renderNumbers(facts) {
  $('#facts').innerHTML = facts
    .map(({ number, suffix, label }) => {
      const value = +number || 0;
      return `<div><b><em data-n="${value}" style="font-style:normal">${value}</em>${esc(suffix)}</b><span>${esc(label)}</span></div>`;
    })
    .join('');
}

/** A soft light in the numbers band follows the pointer (css/numbers.css draws it). */
function initNumbersLight() {
  const band = $('.facts');
  band.addEventListener('pointermove', (e) => {
    const box = band.getBoundingClientRect();
    band.style.setProperty('--fx', `${e.clientX - box.left}px`);
    band.style.setProperty('--fy', `${e.clientY - box.top}px`);
    band.style.setProperty('--fo', 1);
  });
  band.addEventListener('pointerleave', () => band.style.setProperty('--fo', 0));
}

function renderContacts({ phone, phoneDisplay, email, linkedin, linkedinLabel }) {
  const ways = [
    phone && ['Phone', `tel:${phone}`, phoneDisplay || phone, phone, 'Copy number'],
    email && ['Email', `mailto:${email}`, email, email, 'Copy email'],
    linkedin && ['LinkedIn', linkedin, linkedinLabel || 'LinkedIn', linkedin, 'Copy link'],
  ].filter(Boolean);
  $('#ways').innerHTML = ways
    .map(
      ([label, href, text, copy, button]) =>
        `<div class="way">${label}<a href="${esc(href)}">${esc(text)}</a><button type="button" data-copy="${esc(copy)}">${button}</button></div>`,
    )
    .join('');
}

export function initProfile({ site }) {
  fillText(site);
  if (site.facts) renderNumbers(site.facts);
  initNumbersLight();
  renderContacts(site.profile);
}
