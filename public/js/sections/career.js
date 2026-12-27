// Career: a timeline you can tap, plus the education cards.
import { $, $$, esc, press, replay } from '../core/dom.js';

const ICONS = {
  chip: '<rect x="9" y="9" width="22" height="22" rx="4"/><rect x="15" y="15" width="10" height="10" rx="2"/><path d="M14 4v5M20 4v5M26 4v5M14 31v5M20 31v5M26 31v5M4 14h5M4 20h5M4 26h5M31 14h5M31 20h5M31 26h5"/>',
  gear: '<circle cx="20" cy="20" r="6"/><path d="M20 4v6M20 30v6M4 20h6M30 20h6M8.7 8.7l4.2 4.2M27.1 27.1l4.2 4.2M8.7 31.3l4.2-4.2M27.1 12.9l4.2-4.2"/><circle cx="20" cy="20" r="12"/>',
  cap: '<path d="M2 15l18-8 18 8-18 8z"/><path d="M9 19v8c4 4 18 4 22 0v-8M35 16v10"/>',
};

/** "2023-07" becomes 2023.5, so dates can be placed on a line. */
function toYear(month) {
  const [year, m] = String(month).split('-');
  return +year + ((+m || 1) - 1) / 12;
}

function duration(from, to) {
  const months = Math.round((to - from) * 12);
  const years = Math.floor(months / 12);
  const rest = months % 12;
  return [years && `${years} yr${years > 1 ? 's' : ''}`, rest && `${rest} mo`].filter(Boolean).join(' ');
}

function renderTimeline(allJobs) {
  const today = new Date();
  const now = today.getFullYear() + today.getMonth() / 12;
  const ended = allJobs.filter((job) => job.end && job.end !== 'now');
  const first = Math.floor(Math.min(...allJobs.map((job) => toYear(job.start))));
  const last = Math.max(Math.floor(now) + 1.9, ...ended.map((job) => toYear(job.end) + 0.4));
  const position = (year) => ((year - first) / (last - first)) * 100;

  const jobs = allJobs.map((job) => {
    const from = toYear(job.start);
    const to = job.end === 'now' ? now : job.end ? toYear(job.end) : last;
    return { ...job, from, to, isNext: from > now };
  });

  const years = [];
  for (let year = first; year <= Math.floor(last); year++)
    years.push(`<span style="left:${position(year)}%">${year}</span>`);
  const bars = jobs.map((job) => {
    const left = position(job.from);
    const style = `--l:${left}%;--w:${position(job.to) - left}%;--r:${+job.lane || 0};--c:${esc(job.color)}`;
    return `<button type="button" class="tl-bar${job.isNext ? ' next' : ''}" aria-pressed="false" style="${style}"><b>${esc(job.barLabel || job.title)}</b><small>${esc(job.dates)}</small></button>`;
  });
  const timeline = $('#tl');
  timeline.innerHTML = `<div class="tl-yrs" aria-hidden="true">${years.join('')}</div>
    <div class="tl-lanes" style="--yrs:${last - first}">${bars.join('')}<i class="tl-now" style="left:${position(now)}%" aria-hidden="true"><em>You are here</em></i></div>`;

  const buttons = $$('.tl-bar', timeline);
  const show = (index) => {
    press(buttons, buttons[index]);
    renderJob(jobs[index], { isFirst: index === 0, isLast: index === jobs.length - 1 });
    const [earlier, later] = $$('.tl-nav button');
    earlier.onclick = () => show(index - 1);
    later.onclick = () => show(index + 1);
  };
  buttons.forEach((button, i) => (button.onclick = () => show(i)));
  show(
    Math.max(
      0,
      jobs.findIndex((job) => job.from <= now && job.to >= now - 0.01),
    ),
  );

  // the bars grow the first time the timeline is on screen
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      timeline.classList.add('go');
      observer.disconnect();
    },
    { threshold: 0.4 },
  );
  observer.observe(timeline);
}

function renderJob(job, { isFirst, isLast }) {
  const list = (items, tag) => (items || []).map((item) => `<${tag}>${esc(item)}</${tag}>`).join('');
  const card = $('#tlDet');
  card.style.setProperty('--c', job.color);
  card.innerHTML = `
    <div class="tl-badge"><span>${esc(job.level)}</span><b>${job.isNext ? 'Soon' : duration(job.from, job.to)}</b></div>
    <div>
      <h3>${esc(job.title)}</h3>
      <p class="tl-co">${esc(job.company)} · ${esc(job.dates)}</p>
      <ul>${list(job.highlights, 'li')}</ul>
      <p class="tl-tags">${list(job.tags, 'span')}</p>
    </div>
    <div class="tl-nav">
      <button type="button" aria-label="Earlier role" ${isFirst ? 'disabled' : ''}>&larr;</button>
      <button type="button" aria-label="Later role" ${isLast ? 'disabled' : ''}>&rarr;</button>
    </div>`;
  replay(card, 'pop');
}

function renderEducation(schools) {
  $('#edu').innerHTML = schools
    .map(
      ({ years, title, school, note, icon }, i) => `
      <article class="ed${i === schools.length - 1 ? ' now' : ''}">
        <svg viewBox="0 0 40 40" aria-hidden="true">${ICONS[icon] || ICONS.cap}</svg>
        <span class="ed-y">${esc(years)}</span><h4>${esc(title)}</h4><b>${esc(school)}</b><p>${esc(note)}</p>
      </article>`,
    )
    .join('');
}

export function initCareer({ site }) {
  renderTimeline(site.career.jobs);
  renderEducation(site.career.education);
}
