// Links the preview and the editor: finds an item on the page, and the field behind a text on the page.
// Both go by the text itself, so the site needs no special markup for the admin.
import { $, $$ } from '../../js/core/dom.js';
import { SECTIONS } from './schema.js';
import { itemsOf, titleOf, valueAt } from './store.js';
import { normalise } from './ui.js';

const TEXT_TAGS = 'button, h3, h4, b, p, span, strong, li';
const LEVELS_UP = 5; // how far around a clicked element to look for a text that can be edited
const LONGEST_TEXT = 900;

const isVisible = (node) => {
  const { width, height } = node.getBoundingClientRect();
  return width > 1 && height > 1;
};
const slugOf = (index) => itemsOf(SECTIONS.places)[index]?.slug || '';

/** The element that shows an item, or null. Opens it on the page when the section asks for that. */
export function findItem(page, section, index) {
  const { area: areaSelector, openFirst, clickItem } = section.onSite;
  const area = $(areaSelector, page);
  if (!area || index < 0) return null;
  if (openFirst) $(openFirst, page)?.click();
  const title = normalise(titleOf(section, itemsOf(section)[index]));
  const matches = $$(TEXT_TAGS, area).filter((node) => normalise(node.textContent) === title);
  const visible = matches.filter(isVisible);
  const found =
    visible.find((node) => node.tagName === 'BUTTON') ||
    visible[0] ||
    (clickItem && matches.find((node) => node.closest('button'))) ||
    null;
  if (found && clickItem) (found.closest('button') || found).click();
  return found;
}

let fieldsByText = null;
/** Call after an edit, so that the next look-up reads the new texts. */
export const forgetTexts = () => (fieldsByText = null);

/** Every text on the site, with the fields it comes from: Map of text to [{ section, index, key }]. */
function indexTexts() {
  const map = new Map();
  const add = (text, source) => {
    const key = normalise(text);
    if (key.length < 2) return;
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(source);
  };
  for (const section of Object.values(SECTIONS)) {
    if (!section.onSite) continue;
    const isList = section.view === 'list';
    const records = isList ? itemsOf(section) : [valueAt(section.path)];
    records.forEach((record, i) => {
      for (const { key } of section.fields) {
        const values = Array.isArray(record[key]) ? record[key] : [record[key]];
        for (const value of values) {
          const text = value?.label ?? value;
          if (typeof text === 'string') add(text, { section, index: isList ? i : -1, key });
        }
      }
    });
  }
  return map;
}

/** The field behind an element of the page: { section, index, key, element }, or null. slug is the open page. */
export function findField(element, slug) {
  fieldsByText ||= indexTexts();
  let node = element;
  for (let i = 0; i < LEVELS_UP && node && node.tagName !== 'BODY'; i++, node = node.parentElement) {
    if (node.textContent.length > LONGEST_TEXT) return null;
    const sources = (fieldsByText.get(normalise(node.textContent)) || []).filter(
      ({ section, index }) => section.key !== 'places' || slugOf(index) === slug,
    );
    // The same words can be in several sections: prefer the one this part of the page belongs to.
    const source =
      sources.find(({ section }) => node.closest(section.onSite.area)) ||
      sources.find(({ section }) => ['places', 'profile'].includes(section.key));
    if (source) return { ...source, element: node };
  }
  return null;
}
