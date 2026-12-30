// The preview half of the screen: opening and closing it, its toolbar, and the divider beside it.
import { $, $$, press } from '../../js/core/dom.js';
import { dropdown } from './dropdown.js';
import { openScreen } from './nav.js';
import {
  currentDevice,
  currentPlace,
  follow,
  mountPreview,
  setAwake,
  setClickToEdit,
  setDevice,
  setPlace,
} from './preview.js';
import { SECTIONS } from './schema.js';
import { itemsOf } from './store.js';

const OPEN_KEY = 'adminPreview';
const WIDTH_KEY = 'adminPreviewWidth';
const [MIN_WIDTH, DEFAULT_WIDTH, MAX_WIDTH] = [28, 54, 70]; // percent
const FLASH_TIME = 1400;

/** Below this the preview covers the editor, see admin.css. */
const isWide = matchMedia('(min-width: 1100px)');
let places = null; // the menu of pages
let isOpen = false;
let isAllowed = true;

export const isPreviewOpen = () => isOpen;
export const isPreviewAllowed = () => isAllowed;

function drawPane() {
  const isShown = isOpen && isAllowed;
  $('#app').classList.toggle('split-on', isShown);
  $('#previewButton').hidden = !isAllowed;
  $('#previewTab').disabled = !isAllowed;
  for (const id of ['#previewButton', '#previewTab']) $(id).setAttribute('aria-pressed', isShown);
  setAwake(isShown);
}

/** Screens that don't edit the site, such as Ask Allen, get the full width. The preview is back on the next one. */
export function allowPreview(allowed) {
  isAllowed = allowed;
  drawPane();
}

export function togglePreview(open = !isOpen) {
  isOpen = open;
  if (isWide.matches) localStorage.setItem(OPEN_KEY, open ? 'on' : 'off');
  drawPane();
}

/** On small screens the preview lies over the editor, so opening another screen closes it. */
export function closeCoveringPreview() {
  if (isOpen && !isWide.matches) togglePreview(false);
}

/** List the pages, and show which one is open. */
export function drawPlaces() {
  const options = itemsOf(SECTIONS.places).map(({ slug, name }) => [slug || '', slug ? name : 'Main site']);
  places.setOptions(options, currentPlace());
}

export function openPlace(slug) {
  setPlace(slug);
  drawPlaces();
  if (!isOpen) togglePreview(true);
}

export function followEditor(section, index) {
  if (!section.onSite) return;
  follow(section, index);
  drawPlaces();
}

/** Scroll to a field, open the part of the form it is in, and put the cursor there. */
function showField(key) {
  const node = $(`#main [data-key="${key}"]`);
  if (!node) return;
  const part = node.closest('details');
  if (part) part.open = true;
  node.scrollIntoView({ block: 'center', behavior: 'smooth' });
  node.classList.add('flash');
  setTimeout(() => node.classList.remove('flash'), FLASH_TIME);
  $('input, textarea, .dd-button', node)?.focus({ preventScroll: true });
}

function setUpDivider() {
  const divider = $('#split');
  const app = $('#app');
  const setWidth = (percent) => {
    const width = Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, percent));
    app.style.setProperty('--preview-width', `${width}%`);
    divider.setAttribute('aria-valuenow', Math.round(width));
    localStorage.setItem(WIDTH_KEY, width);
  };
  setWidth(+localStorage.getItem(WIDTH_KEY) || DEFAULT_WIDTH);
  divider.onpointerdown = (press) => {
    divider.setPointerCapture(press.pointerId);
    app.classList.add('sizing');
    const { right, width } = $('#work').getBoundingClientRect();
    divider.onpointermove = (e) => setWidth(((right - e.clientX) / width) * 100);
  };
  divider.onpointerup = divider.onpointercancel = () => {
    divider.onpointermove = null;
    app.classList.remove('sizing');
  };
  divider.onkeydown = (e) => {
    const step = { ArrowLeft: 3, ArrowRight: -3 }[e.key];
    if (!step) return;
    e.preventDefault();
    setWidth(+divider.getAttribute('aria-valuenow') + step);
  };
}

/** onEdit(section, index) runs before the screen of a clicked text opens. */
export function setUpPreview(onEdit) {
  mountPreview($('#stage'), (section, index, key) => {
    if (!isWide.matches) togglePreview(false);
    onEdit(section, index);
    openScreen(section.key, index);
    setTimeout(() => showField(key), 80); // after the screen is drawn
  });
  setUpDivider();
  places = dropdown({ label: 'Page to preview', className: 'compact', options: [], onchange: setPlace });
  $('#place').replaceWith(places);

  const devices = $$('#device button');
  const markDevice = () =>
    press(
      devices,
      devices.find((button) => button.dataset.device === currentDevice()),
    );
  devices.forEach((button) => {
    button.onclick = () => {
      setDevice(button.dataset.device);
      markDevice();
    };
  });
  markDevice();

  $('#clickToEdit').onclick = ({ currentTarget }) => {
    const isOn = currentTarget.getAttribute('aria-pressed') !== 'true';
    currentTarget.setAttribute('aria-pressed', isOn);
    setClickToEdit(isOn);
  };
  $('#fullSize').onclick = () => open(`/${currentPlace()}?preview=1`, '_blank');
  $('#previewButton').onclick = $('#previewTab').onclick = () => togglePreview();
  $('#previewClose').onclick = () => togglePreview(false);
}

/** After signing in: open it on wide screens, unless it was closed last time. */
export function startPreview() {
  drawPlaces();
  togglePreview(isWide.matches && localStorage.getItem(OPEN_KEY) !== 'off');
}
