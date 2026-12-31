// Apps carousel. The first slides come from content.json, the last two (ScreenOCR and Business card) are in index.html.
import { $, esc, reducedMotion, replay } from '../core/dom.js';
import { carousel } from './carousel.js';

const list = (items, tag) => (items || []).map((item) => `<${tag}>${esc(item)}</${tag}>`).join('');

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
  screen: ({ name, screen, caption }) =>
    `<figure class="screen"><img src="${esc(screen)}" alt="${esc(name)} on a computer" loading="lazy">${figcaption(caption)}</figure>`,
  rows: (app) => {
    const rows = (app.rows || []).map(
      ({ label, value, tone }) => `<li><span>${esc(label)}</span><em class="${esc(tone)}">${esc(value)}</em></li>`,
    );
    return phone(app, `<ul class="rows">${rows.join('')}</ul>${app.caption ? `<p class="credit">${esc(app.caption)}</p>` : ''}`);
  },
};

const figcaption = (text) => (text ? `<figcaption>${esc(text)}</figcaption>` : '');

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
    scan.classList.remove('ok');
    replay(scan, 'go');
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
