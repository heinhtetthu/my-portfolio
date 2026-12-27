// Apps carousel. The first slides come from content.json, the last two (ScreenOCR and Business card) are in index.html.
import { $, esc, reducedMotion } from '../core/dom.js';
import { carousel } from './carousel.js';

const list = (items, tag) => (items || []).map((item) => `<${tag}>${esc(item)}</${tag}>`).join('');

/** Meridian's sample trip, placed on img/meridian-map.webp (drawn at 960 x 540). The plane in apps.css flies the same path. */
const TRIP = {
  color: '#f0569a', // kept out of apps.css, where the themes would recolour it
  stops: [
    { name: 'Madrid', x: 227, y: 225 },
    { name: 'Rome', x: 467, y: 218 },
    { name: 'Athens', x: 646, y: 288, side: true },
  ],
  path: 'M227 225 264 215 303 207 343 203 384 204 425 210 467 218 500 223 532 230 563 241 592 254 619 270 646 288',
};

/** What the picture beside an app shows. The key is the app's "Picture style" in the admin. */
const PICTURES = {
  photo: ({ icon }) => `<div class="pics">
      <img src="${esc(icon)}" alt="Okulus Offices lobby" loading="lazy">
      <img src="img/okulus-desks.webp" alt="Hot desks at Okulus Offices" loading="lazy">
      <img src="img/okulus-board.webp" alt="Okulus Offices boardroom" loading="lazy">
    </div>`,
  wave: (app) => {
    const bars = Array.from({ length: 28 }, (_, i) => {
      const height = 20 + Math.round(Math.abs(Math.sin(i * 1.7)) * 70);
      return `<i style="--h:${height}%;--d:${i * 45}ms"></i>`;
    });
    return phone(app, `<div class="wave">${bars.join('')}</div><p class="say">မင်္ဂလာပါ</p>`);
  },
  trip: (app) => {
    const stops = TRIP.stops.map(
      ({ name, x, y, side }) =>
        `<circle cx="${x}" cy="${y}" r="11" stroke="${TRIP.color}"/>
        <text x="${side ? x + 44 : x}" y="${side ? y + 12 : y - 26}" text-anchor="${side ? 'start' : 'middle'}">${name}</text>`,
    );
    return phone(
      app,
      `<svg class="trip" viewBox="0 0 960 540" role="img" aria-label="Sample trip on a satellite map: ${TRIP.stops.map((stop) => stop.name).join(', ')}">
        <image href="img/meridian-map.webp" width="960" height="540"/>
        <path class="line" pathLength="1" stroke="${TRIP.color}" d="${TRIP.path}"/>${stops.join('')}
        <path class="plane" d="M30 0 8 6-6 30h-9l6-23-15-1-6 8h-7l4-14-4-14h7l6 8 15-1-6-23h9L8-6z"/>
      </svg><p class="credit">Sample trip. Map: OpenStreetMap, OpenMapTiles, NASA</p>`,
    );
  },
  rows: (app) => {
    const rows = (app.rows || []).map(
      ({ label, value, tone }) => `<li><span>${esc(label)}</span><em class="${esc(tone)}">${esc(value)}</em></li>`,
    );
    return phone(app, `<ul class="rows">${rows.join('')}</ul>`);
  },
};

const phone = ({ icon, name }, screen) =>
  `<div class="mock"><div class="mh"><img src="${esc(icon)}" alt="${esc(name)} icon"><b>${esc(name)}</b></div>${screen}</div>`;

function slide(app) {
  const picture = PICTURES[app.style] || PICTURES.rows;
  const link = app.linkUrl
    ? `<p><a class="btn alt" href="${esc(app.linkUrl)}" target="_blank" rel="noopener">${esc(app.linkLabel || 'Open')}</a></p>`
    : '';
  return `<article class="app slide">
    <div class="vis">${picture(app)}</div>
    <div>
      <span class="kick">${esc(app.tagline)}</span><h3>${esc(app.name)}</h3>
      <ul>${list(app.bullets, 'li')}</ul>
      <p class="tags">${list(app.tech, 'span')}</p>
      <p class="small">${esc(app.note)}</p>${link}
    </div>
  </article>`;
}

/** The ScreenOCR slide: a beam runs over the text, then "Text copied" shows. */
function initScanDemo() {
  const scan = $('#scan');
  $('#scanb').onclick = () => {
    scan.classList.remove('go', 'ok');
    void scan.offsetWidth;
    scan.classList.add('go');
    setTimeout(
      () => {
        $('#hud').textContent = 'Text copied';
        scan.classList.add('ok');
      },
      reducedMotion ? 0 : 1300,
    );
    setTimeout(() => scan.classList.remove('go', 'ok'), 4200);
  };
}

export function initApps({ site }) {
  $('#apTrack').insertAdjacentHTML('afterbegin', site.apps.map(slide).join(''));
  initScanDemo();
  carousel('ap', [...site.apps.map((app) => app.name), 'ScreenOCR', 'Business card']);
}
