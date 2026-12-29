// The live site beside the editor. It shows the draft, follows the item being edited, and a click on its text
// opens the right field. The page inside is the real site with ?preview=1, see js/core/content.js.
import { $, $$, reducedMotion } from '../../js/core/dom.js';
import { findField, findItem } from './preview-finder.js';
import { SECTIONS } from './schema.js';
import { itemsOf } from './store.js';
import { debounce, h } from './ui.js';

const WIDTHS = { desktop: 1240, phone: 390 };
const PHONE_HEIGHT = 844;
const PHONE_MARGIN = 20;
const SMALL_SCREEN = 861;
const LOAD_TIMEOUT = 9000;
const RELOAD_AFTER = 900; // milliseconds without typing before the page is rebuilt
const SETTLE_TIME = 1200; // a reload this soon after moving to an item looks for it again
const DEVICE_KEY = 'adminDevice';

/** Added to the page inside: no entrance effects, every text can be clicked, and the box around a text. */
const PAGE_STYLE = `
  .rise { transform: none !important; transition: none !important }
  html { scroll-behavior: auto !important }
  .hero .copy * { pointer-events: auto !important }
  .preview-badge { display: none !important }
  #editBox { position: absolute; z-index: 2147483000; pointer-events: none; border: 3px solid #ff8a5c;
    border-radius: 12px; opacity: 0; transition: opacity .2s }
  #editBox.on { opacity: 1 }
  #editBox b { position: absolute; left: -3px; top: -34px; padding: 4px 12px; border-radius: 8px; white-space: nowrap;
    background: #ff8a5c; color: #0b1a3a; font: 600 15px Figtree, sans-serif }`;

let stage;
let onEdit;
let frame = null;
let device = innerWidth < SMALL_SCREEN ? 'phone' : localStorage.getItem(DEVICE_KEY) || 'desktop';
let slug = ''; // the open page, '' is the main site
let target = null; // what the editor shows: { section, index }
let isAwake = false;
let canClickToEdit = true;
let loadCount = 0;
let movedAt = 0;

/** onEdit(section, index, fieldKey) runs when a text on the page is clicked. */
export function mountPreview(element, handleEdit) {
  stage = element;
  onEdit = handleEdit;
  new ResizeObserver(fitFrames).observe(stage);
}
export const currentPlace = () => slug;
export const currentDevice = () => device;

export function setPlace(newSlug) {
  if (newSlug === slug) return;
  slug = newSlug;
  reload({ isNewPage: true });
}
export function setDevice(newDevice) {
  device = newDevice;
  localStorage.setItem(DEVICE_KEY, device);
  fitFrames();
  setTimeout(showTarget, 60); // after the page inside has its new width
}
export function setClickToEdit(isOn) {
  canClickToEdit = isOn;
  hideBox();
}
/** A closed preview loads nothing. */
export function setAwake(isOn) {
  const wasAwake = isAwake;
  isAwake = isOn;
  if (isOn && !wasAwake) reload({ isNewPage: true });
}

/** Scale the page to fit the pane. */
function fitFrames() {
  const { clientWidth, clientHeight } = stage;
  if (!clientWidth) return;
  const isPhone = device === 'phone';
  const margin = isPhone && clientWidth > 430 ? PHONE_MARGIN : 0;
  const width = WIDTHS[device];
  const scale = Math.min(1, (clientWidth - margin * 2) / width);
  const height = isPhone ? Math.min(PHONE_HEIGHT, (clientHeight - margin * 2) / scale) : clientHeight / scale;
  stage.dataset.device = device;
  for (const { style } of $$('iframe', stage)) {
    style.width = `${width}px`;
    style.height = `${height}px`;
    style.transform = `scale(${scale})`;
    style.left = `${(clientWidth - width * scale) / 2}px`;
    style.top = isPhone ? `${Math.max(margin, (clientHeight - height * scale) / 2)}px` : '0';
  }
}

// ---------- loading ----------
function isReady({ contentWindow, contentDocument }) {
  return Boolean(contentWindow?.SITE_READY) && contentDocument.readyState === 'complete';
}
const whenReady = (newFrame) =>
  new Promise((done) => {
    const start = Date.now();
    const timer = setInterval(() => {
      if (!isReady(newFrame) && Date.now() - start < LOAD_TIMEOUT && newFrame.isConnected) return;
      clearInterval(timer);
      setTimeout(done, 120); // let the page finish drawing
    }, 60);
  });

/** Load the draft behind the page that is showing, and swap when it is ready, so that nothing flashes. */
async function reload({ isNewPage = false } = {}) {
  if (!isAwake) return;
  const load = ++loadCount;
  const oldFrame = frame;
  const newFrame = h('iframe', { title: 'Live preview of the site', src: `/${slug}?preview=1`, class: 'wait' });
  stage.classList.add('busy');
  stage.append(newFrame);
  fitFrames();
  await whenReady(newFrame);
  if (load !== loadCount) {
    newFrame.remove(); // a newer load took over
    return;
  }
  const page = newFrame.contentDocument;
  page.head.append(h('style', {}, PAGE_STYLE));
  const shouldMove = !oldFrame || isNewPage || Date.now() - movedAt < SETTLE_TIME;
  if (!shouldMove) keepPosition(oldFrame, newFrame);
  frame = newFrame;
  frame.classList.remove('wait');
  oldFrame?.remove();
  stage.classList.remove('busy');
  listenToPage(page);
  if (shouldMove) showTarget();
}

/** Same spot on the page as before. Measured from the section being edited, as others can change height. */
function keepPosition(oldFrame, newFrame) {
  const { area = 'body', openWith } = target?.section.onSite || {};
  const topOf = ({ contentDocument }) => $(openWith ? 'body' : area, contentDocument)?.getBoundingClientRect().top || 0;
  openArea(newFrame.contentDocument);
  if (target) findItem(newFrame.contentDocument, target.section, target.index);
  newFrame.contentWindow.scrollTo(0, newFrame.contentWindow.scrollY + topOf(newFrame) - topOf(oldFrame));
}

/** Rebuild the page once the typing stops. */
export const refreshSoon = debounce(reload, RELOAD_AFTER);

/** Show an edit straight away by swapping the words on the page. The proper rebuild follows. */
export function showEdit(before, after) {
  if (!isAwake) return;
  refreshSoon();
  const page = frame?.contentDocument;
  if (!page || typeof before !== 'string' || typeof after !== 'string') return;
  const old = before.trim();
  if (old.length < 3 || !after.trim()) return;
  const texts = page.createTreeWalker(page.body, NodeFilter.SHOW_TEXT);
  while (texts.nextNode()) {
    const node = texts.currentNode;
    if (node.data.trim() === old && !node.parentElement.closest('script, style'))
      node.data = node.data.replace(old, () => after);
  }
}

// ---------- following the editor ----------
/** Move the page to what the editor shows. A country opens its own page. */
export function follow(section, index) {
  target = { section, index };
  let newSlug = slug;
  if (section.key === 'places') newSlug = itemsOf(section)[index]?.slug || '';
  else if (section.onSite.area === '.hero') newSlug = '';
  if (newSlug !== slug) setPlace(newSlug);
  else showTarget();
}

/** Bring an element into view inside a carousel. */
function scrollSideways(node) {
  const { left, right, width } = node.getBoundingClientRect();
  const { body, defaultView } = node.ownerDocument;
  for (let box = node.parentElement; box && box !== body; box = box.parentElement) {
    const canScroll =
      box.scrollWidth > box.clientWidth + 4 && defaultView.getComputedStyle(box).overflowX !== 'visible';
    const edge = box.getBoundingClientRect();
    if (canScroll && (left < edge.left || right > edge.right))
      box.scrollLeft += left - edge.left - (edge.width - width) / 2;
  }
}

/** Open the Ask Me panel while its texts are edited, and close it for the rest of the page. */
function openArea(page) {
  for (const { onSite } of Object.values(SECTIONS)) {
    if (!onSite?.openWith) continue;
    const button = $(onSite.openWith, page);
    const shouldOpen = target?.section.onSite.area === onSite.area;
    if (button && (button.getAttribute('aria-expanded') === 'true') !== shouldOpen) button.click();
  }
}

function showTarget() {
  const page = frame?.contentDocument;
  const { section, index } = target || {};
  if (page) openArea(page);
  const area = page && section && $(section.onSite.area, page);
  if (!area) return;
  movedAt = Date.now();
  const item = findItem(page, section, index);
  if (item) scrollSideways(item);
  const { contentWindow } = frame;
  if (!section.onSite.openWith) {
    const top = (item || area).getBoundingClientRect().top + contentWindow.scrollY;
    const space = item ? contentWindow.innerHeight * 0.35 : 0;
    contentWindow.scrollTo({ top: Math.max(0, top - space), behavior: reducedMotion ? 'auto' : 'smooth' });
  }
  if (!item) return;
  const showBriefly = () => {
    if (frame?.contentDocument !== page || !item.isConnected) return;
    showBox(item, section.label);
    setTimeout(hideBox, 1600);
  };
  setTimeout(showBriefly, reducedMotion ? 50 : 450);
}

// ---------- clicking the page ----------
function showBox(node, label) {
  const page = node.ownerDocument;
  let box = page.getElementById('editBox');
  if (!box) {
    box = h('div', { id: 'editBox' }, h('b'));
    page.documentElement.append(box);
  }
  const { left, top, width, height } = node.getBoundingClientRect();
  const { scrollX, scrollY } = page.defaultView;
  Object.assign(box.style, {
    left: `${left + scrollX - 8}px`,
    top: `${top + scrollY - 6}px`,
    width: `${width + 16}px`,
    height: `${height + 12}px`,
  });
  box.firstChild.textContent = label;
  box.classList.add('on');
}
const hideBox = () => frame?.contentDocument?.getElementById('editBox')?.classList.remove('on');

function openLink(link) {
  const { origin, pathname, href } = new URL(link.href);
  const isPlace = itemsOf(SECTIONS.places).some((place) => `/${place.slug || ''}` === pathname);
  if (origin === location.origin && isPlace) setPlace(pathname.slice(1));
  else open(href, '_blank', 'noopener');
}

function listenToPage(page) {
  page.addEventListener(
    'mousemove',
    (e) => {
      const found = canClickToEdit && findField(e.target, slug);
      if (found) showBox(found.element, `Edit ${found.section.label.toLowerCase()}`);
      else hideBox();
    },
    { passive: true },
  );
  page.documentElement.addEventListener('mouseleave', hideBox);

  const onClick = (e) => {
    // findItem clicks things on the page too. Only a click by hand opens the editor.
    const found = canClickToEdit && e.isTrusted && findField(e.target, slug);
    const link = e.target.closest('a[href]');
    // The page handles its own anchors, and opens the resume and cover letter in a pop-up.
    const isForPage = link && (link.getAttribute('href').startsWith('#') || link.dataset.doc);
    if (!found && (!link || isForPage)) return;
    e.preventDefault();
    if (!found) {
      openLink(link);
      return;
    }
    e.stopPropagation();
    hideBox();
    target = { section: found.section, index: found.index };
    onEdit(found.section, found.index, found.key);
  };
  page.addEventListener('click', onClick, true);

  // The admin's shortcuts also work while the page has the focus.
  page.addEventListener('keydown', (e) => {
    const { key, metaKey, ctrlKey, shiftKey } = e;
    if (!(metaKey || ctrlKey) || !['k', 's', 'z', 'y'].includes(key.toLowerCase())) return;
    e.preventDefault();
    dispatchEvent(new KeyboardEvent('keydown', { key, ctrlKey: true, shiftKey }));
  });
}
