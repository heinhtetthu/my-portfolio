// Small interface helpers.
import { $ } from '../../js/core/dom.js';

let hideTimer;
/** Show a message at the bottom. It takes HTML, so escape anything that isn't yours. 0 keeps it until the next one. */
export function toast(html, duration = 4000) {
  const box = $('#toast');
  box.innerHTML = html;
  box.classList.add('on');
  clearTimeout(hideTimer);
  if (duration) hideTimer = setTimeout(() => box.classList.remove('on'), duration);
}

/** The title row at the top of a screen. `tools` is the HTML on the right. */
export const heading = (title, help, tools = '') =>
  `<div class="head"><div><h2>${title}</h2><p>${help}</p></div>${tools && `<div class="tools">${tools}</div>`}</div>`;
