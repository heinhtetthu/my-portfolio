// "More than the job title": story cards that flip when you tap them.
import { $, $$, esc } from '../core/dom.js';

export function initStories({ site }) {
  $('#flips').innerHTML = site.more.cards
    .map(({ title, text }, i) => {
      const number = String(i + 1).padStart(2, '0');
      return `<button type="button" class="flip" aria-pressed="false"><span class="fa"><em>${number}</em><b>${esc(title)}</b><small>Tap to read</small></span><span class="fb">${esc(text)}</span></button>`;
    })
    .join('');
  for (const card of $$('.flip'))
    card.onclick = () => card.setAttribute('aria-pressed', card.getAttribute('aria-pressed') !== 'true');
}
