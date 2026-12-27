// A small dotted world map for pinning places. Click to pin, drag to move around, plus and minus to zoom.
import { landPoints } from '../../js/globe/land.js';
import { button, h } from './ui.js';

const LAND = landPoints().map(([x, y, z]) => ({
  lat: (Math.asin(y) * 180) / Math.PI,
  lon: (Math.atan2(x, z) * 180) / Math.PI,
}));
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

/** getPins returns [{ lat, lon, isActive }]. onPick(lat, lon) runs on a click. Returns { node, draw }. */
export function createMap({ getPins, onPick }) {
  const canvas = h('canvas', { role: 'img', 'aria-label': 'World map. Click to pin a place.' });
  const view = { zoom: 1, lat: 22, lon: 20, width: 0, height: 0 };
  const scale = () => (view.width / 360) * view.zoom; // pixels per degree
  const toScreen = ({ lat, lon }) => [
    view.width / 2 + (lon - view.lon) * scale(),
    view.height / 2 - (lat - view.lat) * scale(),
  ];

  function draw() {
    if (!view.width) return;
    const context = canvas.getContext('2d');
    const style = getComputedStyle(canvas);
    const colour = (name) => style.getPropertyValue(`--${name}`);
    const density = Math.min(2, devicePixelRatio || 1);
    canvas.width = view.width * density;
    canvas.height = view.height * density;
    context.scale(density, density);
    const dot = (place, radius, fill) => {
      const [x, y] = toScreen(place);
      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.fillStyle = fill;
      context.fill();
    };
    const radius = clamp(scale() * 0.65, 0.8, 2.5);
    const land = colour('map-land');
    LAND.forEach((place) => dot(place, radius, land));
    context.strokeStyle = colour('page');
    context.lineWidth = 2;
    for (const pin of getPins()) {
      dot(pin, pin.isActive ? 7 : 5, colour(pin.isActive ? 'coral' : 'navy'));
      context.stroke();
    }
  }

  /** Start with all pins in view. */
  function showPins() {
    const pins = getPins();
    if (!pins.length) return;
    const average = (key) => pins.reduce((sum, pin) => sum + pin[key], 0) / pins.length;
    view.lat = average('lat');
    view.lon = average('lon');
    const reach = Math.max(
      12,
      ...pins.map((pin) => Math.max(Math.abs(pin.lon - view.lon), Math.abs(pin.lat - view.lat) * 2)),
    );
    view.zoom = clamp(75 / reach, 1, 4);
  }

  const zoomBy = (factor) => () => {
    view.zoom = clamp(view.zoom * factor, 1, 12);
    draw();
  };

  let press = null;
  canvas.addEventListener('pointerdown', (e) => {
    press = { x: e.clientX, y: e.clientY, lat: view.lat, lon: view.lon, isDrag: false };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!press) return;
    const [dx, dy] = [e.clientX - press.x, e.clientY - press.y];
    press.isDrag ||= Math.hypot(dx, dy) > 4;
    if (!press.isDrag) return;
    view.lon = press.lon - dx / scale();
    view.lat = clamp(press.lat + dy / scale(), -60, 75);
    draw();
  });
  canvas.addEventListener('pointerup', (e) => {
    if (press && !press.isDrag) {
      const { left, top } = canvas.getBoundingClientRect();
      const lat = view.lat + (view.height / 2 - (e.clientY - top)) / scale();
      const lon = view.lon + (e.clientX - left - view.width / 2) / scale();
      onPick(+lat.toFixed(2), +lon.toFixed(2));
    }
    press = null;
  });
  new ResizeObserver(([{ contentRect }]) => {
    Object.assign(view, { width: contentRect.width, height: contentRect.height });
    draw();
  }).observe(canvas);
  addEventListener('admin:theme', function redraw() {
    if (canvas.isConnected) draw();
    else removeEventListener('admin:theme', redraw);
  });
  showPins();

  const zoomButtons = h(
    'div',
    { class: 'zoom' },
    button('+', zoomBy(1.8), { 'aria-label': 'Zoom in' }),
    button('−', zoomBy(1 / 1.8), { 'aria-label': 'Zoom out' }),
  );
  return { node: h('div', { class: 'map' }, canvas, zoomButtons), draw };
}
