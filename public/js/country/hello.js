// The "Hello" section on country pages: a live clock, local words to tap through, and my link to the country.
import { $, el, esc, replay } from '../core/dom.js';

const cleanLines = (lines) => (Array.isArray(lines) ? lines.map((line) => String(line).trim()).filter(Boolean) : []);

/** "Terima kasih = Thank you" */
function parseWord(line) {
  const [word, ...meaning] = line.split('=');
  return { word: word.trim(), meaning: meaning.join('=').trim() };
}

function startClock(section, { zone, city }) {
  const turn = (id, degrees) => ($(id, section).style.transform = `rotate(${degrees}deg)`);
  const inZone = (options) => new Date().toLocaleString('en-GB', { timeZone: zone, ...options });
  const tick = () => {
    const now = new Date();
    const hour = +inZone({ hour: 'numeric', hour12: false });
    const [minute, second] = [now.getUTCMinutes(), now.getUTCSeconds()];
    const part = hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening';
    $('#lt', section).textContent = inZone({ hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });
    $('#lg', section).textContent = `Good ${part}, ${city}`;
    turn('#lh', ((hour % 12) + minute / 60) * 30);
    turn('#lm', (minute + second / 60) * 6);
    turn('#ls', second * 6);
  };
  tick();
  setInterval(tick, 1000);
}

function startWords(section, words) {
  let index = 0;
  const show = () => {
    $('#lw', section).textContent = words[index].word;
    $('#lwm', section).textContent = words[index].meaning;
    $('#lwd', section).innerHTML = words.map((_, i) => `<i class="${i === index ? 'on' : ''}"></i>`).join('');
  };
  show();
  const card = $('.words', section);
  card.onclick = () => {
    index = (index + 1) % words.length;
    replay(card, 'pop');
    show();
  };
}

/** Adds the section under the numbers band. Cards without content in the admin are left out. */
export function addHelloSection(place, { zone, linkName }) {
  const words = cleanLines(place.cWords).map(parseWord);
  const ties = cleanLines(place.cTies);
  const wordsCard = `<button type="button" class="lc words"><small>Say it like a local · tap</small><b id="lw"></b><span id="lwm"></span><em id="lwd"></em></button>`;
  const tiesCard = `<div class="lc ties"><small>My link to ${linkName}</small><ul>${ties.map((tie) => `<li>${esc(tie)}</li>`).join('')}</ul></div>`;
  const section = el('section', {
    className: 'band day local',
    id: 'local',
    innerHTML: `<div class="in">
      <h2>${esc(place.cTitle || `Hello, ${place.name}`)}</h2>
      <p class="lead">${esc(place.cLead)}</p>
      <div class="lgrid">
        <div class="lc clock">
          <small>Time in ${esc(place.city)} now</small><b id="lt">--:--</b><span id="lg"></span>
          <div class="dial"><i id="lh"></i><i id="lm"></i><i id="ls"></i></div>
        </div>
        ${words.length ? wordsCard : ''}${ties.length ? tiesCard : ''}
      </div>
    </div>`,
  });
  $('.facts').after(section);
  startClock(section, { zone, city: place.city });
  if (words.length) startWords(section, words);
}
