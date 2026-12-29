// Certificates: the main Google card, plus a deck you can filter by topic, year or skill. Tap a card to flip it.
import { CERTIFICATE_TOPICS as TOPICS } from '../core/choices.js';
import { $, $$, el, esc, press, reducedMotion, scrollBehavior } from '../core/dom.js';

const VERIFY_URL = 'https://coursera.org/verify/';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2025-03" becomes "Mar 2025", "2025" stays, and an empty date becomes "On file". */
function formatDate(date) {
  if (!date) return 'On file';
  const [year, month] = date.split('-');
  return month ? `${MONTHS[+month - 1]} ${year}` : year;
}

/** The six numbered courses. They play one after another until the visitor points at the card. */
function initMainCertificate(steps) {
  $('#gsteps').innerHTML = steps
    .map((step, i) => `<button type="button" role="tab" aria-label="${esc(step.name)}"><b>${i + 1}</b></button>`)
    .join('');
  const buttons = $$('#gsteps button');
  const show = (index) => {
    const { name, code, date } = steps[index];
    press(buttons, buttons[index], 'aria-selected');
    buttons.forEach((button, i) => button.classList.toggle('done', i <= index));
    $('#gnow').innerHTML =
      `<span>Course ${index + 1} of ${steps.length}</span><b>${esc(name)}</b><a href="${VERIFY_URL}${esc(code)}" target="_blank" rel="noopener">Passed ${esc(date)}. Check it</a>`;
  };
  buttons.forEach((button, i) => {
    button.onclick = () => show(i);
    button.onpointerenter = (e) => {
      if (e.pointerType === 'mouse') show(i);
    };
  });
  show(0);

  if (reducedMotion) return;
  let index = 0;
  const timer = setInterval(() => {
    index = (index + 1) % steps.length;
    show(index);
  }, 2600);
  for (const type of ['pointerdown', 'pointerenter'])
    $('#gcert').addEventListener(type, () => clearInterval(timer), { once: true });
}

const cardHtml = (cert) => `
  <div class="cc" style="--c:${TOPICS[cert.topic]?.colour}" tabindex="0" role="button" aria-pressed="false" aria-label="${esc(cert.name)}, ${esc(cert.issuer)}. Tap for details">
    <div class="cin">
      <div class="cfr"><span class="ctag">${TOPICS[cert.topic]?.name}</span><b>${esc(cert.name)}</b><span>${esc(cert.issuer)}</span><em>${formatDate(cert.date)}</em></div>
      <div class="cbk"><p>${esc(cert.note)}</p><div>${cert.tags
        .split(', ')
        .map((tag) => `<small>${esc(tag)}</small>`)
        .join('')}</div>${
        cert.link
          ? `<a href="${esc(cert.link)}" target="_blank" rel="noopener">Verify it</a>`
          : '<span class="small">Copy available on request</span>'
      }</div>
    </div>
  </div>`;

function makeFlippable(card) {
  const flip = () => card.setAttribute('aria-pressed', card.classList.toggle('open'));
  card.onclick = (e) => {
    if (!e.target.closest('a')) flip();
  };
  card.onkeydown = (e) => {
    if (e.target !== card || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    flip();
  };
}

/** Arrows scroll the deck, and switch off at each end. Returns a function that refreshes them. */
function initDeckArrows(deck) {
  const [previous, next] = [$('#cP'), $('#cN')];
  const scroll = (direction) =>
    deck.scrollBy({ left: direction * Math.max(240, deck.clientWidth * 0.8), behavior: scrollBehavior });
  previous.onclick = () => scroll(-1);
  next.onclick = () => scroll(1);
  const refresh = () => {
    previous.disabled = deck.scrollLeft < 4;
    next.disabled = deck.scrollLeft + deck.clientWidth >= deck.scrollWidth - 4;
  };
  deck.addEventListener('scroll', refresh, { passive: true });
  new ResizeObserver(refresh).observe(deck);
  return refresh;
}

const yearOf = (cert) => (cert.date || '').slice(0, 4);

/** The numbers, topic buttons, year bars and cards. Returns their nodes. */
function renderDeck(certs, years) {
  const lastYear = years.at(-1);
  const thisYear = certs.filter((cert) => yearOf(cert) === lastYear);
  $('#cstat').innerHTML =
    `<p><b>${certs.length}</b>certificates</p><p><b>${thisYear.length}</b>in ${lastYear}</p><p><b>${years.length - 1}</b>years of learning</p>`;
  $('#cchips').innerHTML = [['all', { name: 'All', colour: '#fff1e2' }], ...Object.entries(TOPICS)]
    .map(([key, { name, colour }]) => {
      const count = key === 'all' ? certs.length : certs.filter((cert) => cert.topic === key).length;
      return `<button type="button" data-k="${key}" aria-pressed="${key === 'all'}" style="--c:${colour}">${name} <i>${count}</i></button>`;
    })
    .join('');
  $('#cyears').innerHTML = years
    .map(
      (year) =>
        `<button type="button" data-y="${year}" aria-pressed="false" aria-label="${year}"><span><i></i></span><em>'${year.slice(2)}</em></button>`,
    )
    .join('');
  const deck = $('#cdeck');
  deck.innerHTML = certs.map(cardHtml).join('');
  return {
    deck,
    cards: $$('.cc', deck),
    topicButtons: $$('#cchips button'),
    yearButtons: $$('#cyears button'),
  };
}

function initDeck(certs) {
  const known = certs.map(yearOf).filter(Boolean).sort();
  const [first, last] = [+known[0], +known.at(-1)];
  const years = Array.from({ length: last - first + 1 }, (_, i) => String(first + i));
  const inYear = (year) => certs.filter((cert) => yearOf(cert) === year);
  const busiest = Math.max(...years.map((year) => inYear(year).length));
  const { deck, cards, topicButtons, yearButtons } = renderDeck(certs, years);
  cards.forEach(makeFlippable);

  const filter = { topic: 'all', year: '', text: '' };
  const matches = (cert) => {
    const words = [cert.name, cert.issuer, cert.tags, cert.note].join(' ').toLowerCase();
    return (filter.topic === 'all' || cert.topic === filter.topic) && words.includes(filter.text.toLowerCase());
  };

  /** Each year bar is as tall as its number of certificates, and filled by the share that matches. */
  const drawYears = () => {
    for (const button of yearButtons) {
      const { y: year } = button.dataset;
      const all = inYear(year);
      const share = all.length ? all.filter(matches).length / all.length : 0;
      $('span', button).style.height = `${14 + (all.length / busiest) * 46}px`;
      $('i', button).style.height = `${share * 100}%`;
      button.disabled = !all.length;
      button.title = `${year}: ${all.length ? `${all.length} certificate${all.length > 1 ? 's' : ''}` : 'none'}`;
    }
  };
  const apply = () => {
    let shown = 0;
    certs.forEach((cert, i) => {
      const isShown = matches(cert) && (!filter.year || yearOf(cert) === filter.year);
      cards[i].hidden = !isShown;
      if (isShown) shown++;
    });
    drawYears();
    $('#cinfo').textContent = shown
      ? `Showing ${shown} of ${certs.length}${filter.year ? ` from ${filter.year}` : ''}. Tap a card to flip it.`
      : '';
    $('.cempty', deck)?.remove();
    if (!shown) {
      const textContent = filter.text
        ? `No certificate for "${filter.text}" yet. Ask me about it in the chat above and I'll tell you honestly.`
        : 'Nothing here for that mix. Try another year or topic.';
      deck.append(el('p', { id: 'cempty', className: 'cempty', textContent }));
    }
    deck.scrollTo({ left: 0, behavior: 'auto' });
  };

  for (const button of topicButtons)
    button.onclick = () => {
      filter.topic = button.dataset.k;
      press(topicButtons, button);
      apply();
    };
  for (const button of yearButtons)
    button.onclick = () => {
      const isOn = filter.year === button.dataset.y; // a second tap clears the year
      filter.year = isOn ? '' : button.dataset.y;
      press(yearButtons, isOn ? null : button);
      apply();
    };
  $('#cq').oninput = (e) => {
    filter.text = e.target.value.trim();
    apply();
  };

  const refreshArrows = initDeckArrows(deck);
  apply();
  refreshArrows();
}

export function initCertificates({ site }) {
  initMainCertificate(site.certificates.steps);
  initDeck(site.certificates.list);
}
