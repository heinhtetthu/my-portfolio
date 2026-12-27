// The career as bars. Dragging the end of a bar changes the job's dates, and the "Dates as shown" text with it.
import { openScreen } from '../nav.js';
import { BAR_COLOURS } from '../schema.js';
import { edit, itemsOf } from '../store.js';
import { h } from '../ui.js';

const MONTH_NAMES = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const ROW_HEIGHT = 54;
const LIGHT_BARS = ['var(--coral)', 'var(--mint)']; // these need dark text

// Months are counted from the year 0, so that dates can be compared and moved. '2024-03' is 2024 * 12 + 2.
const toMonth = (text) => {
  const [year, month = 1] = text.split('-').map(Number);
  return year * 12 + month - 1;
};
const toText = (month) => `${Math.floor(month / 12)}-${String((month % 12) + 1).padStart(2, '0')}`;
const toWords = (month) => `${MONTH_NAMES[month % 12]} ${Math.floor(month / 12)}`;

export function drawTimeline(section) {
  const jobs = itemsOf(section).filter((job) => job.start);
  if (!jobs.length) return null;
  const today = new Date();
  const now = today.getFullYear() * 12 + today.getMonth();
  const firstMonth = Math.floor(Math.min(...jobs.map((job) => toMonth(job.start))) / 12) * 12;
  const lastMonth = Math.max(now + 16, ...jobs.map((job) => toMonth(job.start) + 8));
  const percent = (month) => ((month - firstMonth) / (lastMonth - firstMonth)) * 100;
  const endOf = ({ end }) => {
    if (end === 'now') return now;
    return end ? toMonth(end) : lastMonth;
  };

  /** Move the start or end of a job to `month`, as far as the other end and today allow. */
  const setDate = (index, side, month) =>
    edit(
      `Change dates of ${itemsOf(section)[index].title}`,
      (data) => {
        const job = itemsOf(section, data)[index];
        if (side === 'start') job.start = toText(Math.max(firstMonth, Math.min(month, endOf(job) - 1)));
        else {
          const end = Math.max(toMonth(job.start) + 1, month);
          job.end = end >= now ? 'now' : toText(end);
        }
        if (job.end)
          job.dates = `${toWords(toMonth(job.start))} to ${job.end === 'now' ? 'now' : toWords(toMonth(job.end))}`;
      },
      `dates/${index}`,
    );

  const lanes = h(
    'div',
    { class: 'lanes' },
    h('i', { class: 'today', style: `left: ${percent(now)}%`, title: 'Today' }),
  );

  function bar(job, index) {
    const current = () => itemsOf(section)[index];
    const monthOf = { start: () => toMonth(current().start), end: () => endOf(current()) };
    const dates = h('small');

    const handle = (side) => {
      const move = (month) => {
        setDate(index, side, month);
        place();
      };
      const onpointerdown = (press) => {
        press.preventDefault();
        node.setPointerCapture(press.pointerId);
        box.classList.add('on');
        const from = monthOf[side]();
        const monthsPerPixel = (lastMonth - firstMonth) / lanes.clientWidth;
        node.onpointermove = (e) => move(from + Math.round((e.clientX - press.clientX) * monthsPerPixel));
      };
      const onpointerup = () => {
        node.onpointermove = null;
        box.classList.remove('on');
      };
      const onkeydown = (e) => {
        const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
        if (!step) return;
        e.preventDefault();
        move(monthOf[side]() + step);
      };
      const node = h('span', {
        class: `hd ${side}`,
        role: 'slider',
        tabindex: 0,
        'aria-label': `${side === 'start' ? 'Start' : 'End'} of ${job.title}`,
        onpointerdown,
        onpointerup,
        onpointercancel: onpointerup,
        onkeydown,
      });
      return node;
    };
    const handles = { start: handle('start'), ...(job.end && { end: handle('end') }) };

    const label = job.barLabel && !job.barLabel.startsWith('{') ? job.barLabel : job.title;
    const [, , colour] = BAR_COLOURS.find(([value]) => value === job.color) || BAR_COLOURS[1];
    const look = job.end ? (LIGHT_BARS.includes(job.color) ? 'light' : '') : 'next';
    const box = h(
      'div',
      { class: `jb ${look}`, style: `--c: ${colour}; top: ${(+job.lane || 0) * ROW_HEIGHT}px` },
      handles.start,
      h('button', { type: 'button', onclick: () => openScreen(section.key, index) }, h('b', {}, label), dates),
      handles.end,
    );
    function place() {
      const [start, end] = [percent(monthOf.start()), percent(monthOf.end())];
      box.style.left = `${start}%`;
      box.style.width = `${Math.max(2, end - start)}%`;
      dates.textContent = current().dates;
      for (const [side, node] of Object.entries(handles)) {
        node.setAttribute('aria-valuenow', monthOf[side]());
        node.setAttribute('aria-valuetext', toWords(monthOf[side]()));
      }
    }
    place();
    return box;
  }

  itemsOf(section).forEach((job, index) => {
    if (job.start) lanes.append(bar(job, index));
  });
  lanes.style.height = `${(Math.max(...jobs.map((job) => +job.lane || 0)) + 1) * ROW_HEIGHT}px`;
  const years = [];
  for (let month = firstMonth; month < lastMonth - 6; month += 12)
    years.push(h('span', { style: `left: ${percent(month)}%` }, month / 12));
  return h('div', { class: 'tl' }, h('div', { class: 'yrs' }, years), lanes);
}
