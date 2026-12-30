// The dot menu on the right: one dot per section. The current one stretches. Pointing at a dot shows its name,
// and a tap or click shows it for a moment. Scrolling never does.
import { $, $$, el, esc, scrollBehavior } from '../core/dom.js';

const NAMES = {
  top: 'Intro',
  numbers: 'In numbers',
  local: 'Hello',
  skills: 'Skills',
  projects: 'Projects',
  apps: 'Apps',
  career: 'Career',
  certificates: 'Certificates',
  contact: 'Contact',
};
const NAME_TIME = 1800; // milliseconds
const nameOf = (section) => NAMES[section.id] || $('h2', section)?.textContent || section.id;

/** The section that fills most of the upper part of the screen. */
export function currentSection(sections) {
  const visible = (section) => {
    const { top, bottom } = section.getBoundingClientRect();
    return Math.min(bottom, innerHeight * 0.6) - Math.max(top, 0);
  };
  return sections.reduce((best, section) => (visible(section) > visible(best) ? section : best));
}

export const pageSections = () => $$('header.hero[id],section[id]').filter((section) => section.offsetHeight > 0);

export function initDotNav() {
  const sections = pageSections();
  if (!sections.length) return; // the page is hidden, as in the admin's closed preview
  const nav = el('div', { className: 'dotnav' });
  nav.setAttribute('role', 'navigation');
  nav.setAttribute('aria-label', 'Sections');
  nav.innerHTML = sections
    .map((s) => `<a href="#${s.id}" data-id="${s.id}"><span>${esc(nameOf(s))}</span><i></i></a>`)
    .join('');
  document.body.append(nav);

  const links = $$('a', nav);
  let current = '';
  let timer;
  const showName = (link) => {
    links.forEach((other) => other.classList.toggle('peek', other === link));
    clearTimeout(timer);
    timer = setTimeout(() => link.classList.remove('peek'), NAME_TIME);
  };
  const mark = ({ id }) => {
    if (id === current) return;
    current = id;
    for (const link of links) {
      const on = link.dataset.id === id;
      link.classList.toggle('on', on);
      if (on) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
  };

  for (const link of links)
    link.onclick = (e) => {
      e.preventDefault();
      showName(link);
      const { id } = link.dataset;
      document.getElementById(id).scrollIntoView({ behavior: scrollBehavior });
      history.replaceState(null, '', id === 'top' ? location.pathname : `#${id}`);
    };
  const observer = new IntersectionObserver(() => mark(currentSection(sections)), {
    threshold: [0, 0.25, 0.5, 0.75, 1],
  });
  sections.forEach((section) => observer.observe(section));
  mark(sections[0]);
}
