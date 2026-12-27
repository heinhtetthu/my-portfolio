// Field types with a map: one pin (a country's city) or a list of cities.
import { $ } from '../../js/core/dom.js';
import { createMap } from './map-picker.js';
import { button, h, iconButton } from './ui.js';

const hasNumber = (text) => String(text ?? '').trim() !== '' && Number.isFinite(+text);

/** One place, stored in the item's `lat` and `lon`. */
export function pinField({ item, save }) {
  const saveBoth = () => {
    save(lat.value, 'lat');
    save(lon.value, 'lon');
    map.draw();
  };
  const input = (key, label) =>
    h('input', { value: item[key] ?? '', placeholder: label, 'aria-label': label, oninput: saveBoth });
  const lat = input('lat', 'Latitude');
  const lon = input('lon', 'Longitude');
  const map = createMap({
    getPins: () =>
      hasNumber(lat.value) && hasNumber(lon.value) ? [{ lat: +lat.value, lon: +lon.value, isActive: true }] : [],
    onPick(newLat, newLon) {
      lat.value = newLat;
      lon.value = newLon;
      saveBoth();
    },
  });
  return h('div', { class: 'stack' }, map.node, h('div', { class: 'two' }, lat, lon));
}

function readCity(line) {
  const [name, lat, lon] = String(line)
    .split('|')
    .map((part) => part.trim());
  return { name, lat: +lat, lon: +lon, isPinned: hasNumber(lat) && hasNumber(lon) };
}

/** Cities, each stored as "Bangkok | 13.75 | 100.5". A click on the map moves the city that is being edited. */
export function citiesField({ value, save }) {
  const cities = (value || []).map(readCity);
  let active = 0;
  const list = h('div', { class: 'rows' });

  const saveAll = () =>
    save(cities.filter((city) => city.name && city.isPinned).map(({ name, lat, lon }) => `${name} | ${lat} | ${lon}`));
  const map = createMap({
    getPins: () =>
      cities.filter((city) => city.isPinned).map((city) => ({ ...city, isActive: city === cities[active] })),
    onPick(lat, lon) {
      if (!cities.length) cities.push({ name: '' });
      Object.assign(cities[active], { lat, lon, isPinned: true });
      saveAll();
      draw();
    },
  });

  function setActive(index) {
    active = index;
    [...list.children].forEach((row, i) => row.classList.toggle('on', i === active));
    map.draw();
  }
  function row(city, i) {
    const rename = (e) => {
      city.name = e.target.value;
      saveAll();
    };
    const remove = () => {
      cities.splice(i, 1);
      active = Math.max(0, Math.min(active, cities.length - 1));
      saveAll();
      draw();
    };
    return h(
      'div',
      { class: 'mrow city' },
      h('i', { class: 'pin' }),
      h('input', {
        value: city.name,
        placeholder: 'City name',
        'aria-label': 'City name',
        onfocus: () => setActive(i),
        oninput: rename,
      }),
      h('span', { class: 'co' }, city.isPinned ? `${city.lat}, ${city.lon}` : 'Click the map'),
      iconButton('Remove city', 'close', remove),
    );
  }
  function draw() {
    list.replaceChildren(...cities.map(row));
    setActive(active);
  }
  const addCity = () => {
    cities.push({ name: '' });
    active = cities.length - 1;
    draw();
    $('input', list.lastChild).focus();
  };

  draw();
  return h('div', { class: 'stack' }, map.node, list, button('Add a city', addCity, { class: 'soft', icon: 'plus' }));
}
