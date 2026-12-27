// Main-site hero: a dotted 3D globe you can drag. Arcs run from Yangon to every country in content.json `travel`.
import { $, $$, el, esc, reducedMotion } from '../core/dom.js';
import { landPoints } from './land.js';
import { angleBetween, arcBetween, dot, toVector } from './sphere.js';

const TAU = Math.PI * 2;
const HOME = { key: 'home', name: 'Yangon', lon: 96.2, v: toVector(16.87, 96.2) };
const LAND = landPoints();
const NEAR = Math.cos((2.4 * Math.PI) / 180); // land dots this close to a city light up
const RESTING_TILT = 0.32;

/** "Bangkok | 13.75 | 100.50" */
function parseCity(line) {
  const [name, lat, lon] = String(line)
    .split('|')
    .map((part) => part.trim());
  return { name, lat: +lat, lon: +lon };
}

function parseCountries(travel) {
  return travel.flatMap(({ country, slug = '', cities = [] }, i) => {
    const valid = cities
      .map(parseCity)
      .filter(({ name, lat, lon }) => name && isFinite(lat) && isFinite(lon) && lat !== 0)
      .map((city) => ({ ...city, v: toVector(city.lat, city.lon) }));
    if (!valid.length) return [];
    return [{ key: `t${i}`, name: country, slug, cities: valid, lon: valid[0].lon, v: valid[0].v }];
  });
}

function describe(travel) {
  const places = travel.map(({ country, cities = [] }) => {
    const names = cities.map((city) => parseCity(city).name).join(', ');
    return names ? `${country} (${names})` : country;
  });
  return `Globe showing Yangon, my home city, and the places I have been: ${places.join('; ')}`;
}

export function startGlobe(places, travel) {
  const hero = $('.hero');
  const countries = parseCountries(travel);
  const canvas = el('canvas', { className: 'globe-cv' });
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', describe(travel));
  const light = el('div', { className: 'globe-glow' });
  hero.classList.add('globe');
  hero.insertBefore(canvas, $('.copy', hero));
  hero.prepend(light);
  $('#hint').textContent =
    `Drag the globe. Glowing spots are the ${travel.length} countries I've been to. Tap one to see where.`;

  const globe = createGlobe(canvas, countries);
  if (places.length) addCountryLinks(hero, places, countries, globe);
  hero.addEventListener('pointermove', (e) => {
    const box = hero.getBoundingClientRect();
    light.style.transform = `translate(${e.clientX - box.left - 300}px,${e.clientY - box.top - 300}px)`;
  });
}

/** "Looking for IT roles in Dubai, Malaysia ..." Hovering a link turns the globe to that country. */
function addCountryLinks(hero, places, countries, globe) {
  const links = places.map(({ slug, name }) => `<a href="/${esc(slug)}" data-s="${esc(slug)}">${esc(name)}</a>`);
  const row = el('div', { className: 'cities', innerHTML: `<span>Looking for IT roles in</span>${links.join('')}` });
  $('.copy .row', hero).after(row);
  for (const link of $$('a', row)) {
    const country = countries.find(({ slug }) => slug === link.dataset.s);
    if (!country) continue;
    link.onmouseenter = link.onfocus = () => globe.show(country);
    link.onmouseleave = link.onblur = () => globe.release();
  }
}

function createGlobe(canvas, countries) {
  const hero = canvas.parentElement;
  const ctx = canvas.getContext('2d');
  const arcs = countries.map((country) => ({ country, points: arcBetween(HOME.v, country.v) }));
  const litBy = LAND.map((v) => countries.find((c) => c.cities.some((city) => dot(v, city.v) > NEAR))?.key);

  // size and position on the hero, set by resize()
  let width, height, radius, centreX, centreY, pixelRatio;
  // rotation in radians, its speed, and the rotation we are turning to
  let turn = -1.45;
  let tilt = RESTING_TILT;
  let turnSpeed = 0;
  let tiltSpeed = 0;
  let target = null;
  // what the visitor points at
  let drag = null;
  let hot = null; // highlighted country key
  let pinned = null; // tapped country key
  let pointer = [0, 0];
  let targets = []; // tappable dots and labels, from the last frame

  const isNarrow = () => width < 760;
  const colour = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

  function resize() {
    ({ width, height } = hero.getBoundingClientRect());
    pixelRatio = Math.min(2, devicePixelRatio || 1);
    canvas.width = width * pixelRatio;
    canvas.height = height * pixelRatio;
    radius = isNarrow() ? Math.min(width * 0.46, height * 0.3) : Math.min(height * 0.4, width * 0.27);
    centreX = width * (isNarrow() ? 0.5 : 0.7);
    centreY = isNarrow() ? height - radius * 0.95 : height * 0.52;
  }

  /** A point on the sphere to [x, y, depth] on the canvas. Depth below 0 is the far side. */
  function project([vx, vy, vz]) {
    const x = vx * Math.cos(turn) + vz * Math.sin(turn);
    const z = -vx * Math.sin(turn) + vz * Math.cos(turn);
    const y = vy * Math.cos(tilt) - z * Math.sin(tilt);
    return [centreX + x * radius, centreY - y * radius, vy * Math.sin(tilt) + z * Math.cos(tilt)];
  }

  const turnTo = ([x, y, z]) => (target = { turn: -Math.atan2(x, z), tilt: Math.asin(y) * 0.9 });

  function circle(x, y, r) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
  }

  function rotate(dt) {
    if (target) {
      turn += angleBetween(turn, target.turn) * 0.06;
      tilt += (target.tilt - tilt) * 0.06;
    } else if (!drag) {
      turn += turnSpeed;
      tilt += tiltSpeed;
      turnSpeed *= 0.95;
      tiltSpeed *= 0.9;
      if (!reducedMotion && Math.abs(turnSpeed) < 0.0008) turn += (0.0011 * dt) / 16;
      tilt += (RESTING_TILT - tilt) * 0.01;
    }
  }

  function drawSphere(accent) {
    const halo = ctx.createRadialGradient(centreX, centreY, radius * 0.6, centreX, centreY, radius * 1.35);
    halo.addColorStop(0, accent + '33');
    halo.addColorStop(0.75, accent + '10');
    halo.addColorStop(1, accent + '00');
    ctx.fillStyle = halo;
    circle(centreX, centreY, radius * 1.35);
    ctx.fill();
    const lightX = centreX - radius * 0.35;
    const lightY = centreY - radius * 0.4;
    const shade = ctx.createRadialGradient(lightX, lightY, radius * 0.1, centreX, centreY, radius);
    shade.addColorStop(0, '#ffffff14');
    shade.addColorStop(1, '#00000059');
    ctx.fillStyle = shade;
    circle(centreX, centreY, radius);
    ctx.fill();
    ctx.strokeStyle = accent + '55';
    ctx.lineWidth = 1;
    circle(centreX, centreY, radius);
    ctx.stroke();
  }

  function drawLand(accent, light) {
    const base = Math.max(1.1, radius / 190);
    LAND.forEach((v, i) => {
      const [x, y, z] = project(v);
      if (z < -0.05) return;
      const isLit = Boolean(litBy[i]);
      const isHot = isLit && hot === litBy[i];
      const size = base * (isHot ? 2 : isLit ? 1.6 : 1);
      ctx.globalAlpha = isLit ? 0.55 + 0.45 * z : 0.25 + 0.75 * z;
      ctx.fillStyle = isLit && !isHot ? accent : light;
      ctx.fillRect(x - size / 2, y - size / 2, size, size);
    });
    ctx.globalAlpha = 1;
  }

  function drawArcs(seconds, accent, light) {
    arcs.forEach(({ country, points }, i) => {
      const line = points.map(project);
      const isHot = hot === country.key;
      ctx.lineWidth = isHot ? 2.4 : 1.4;
      ctx.strokeStyle = isHot ? accent : accent + 'aa';
      ctx.beginPath();
      let isDrawing = false;
      for (const [x, y, z] of line) {
        if (z < -0.1) isDrawing = false;
        else {
          if (isDrawing) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
          isDrawing = true;
        }
      }
      ctx.stroke();
      // a small light travels along the arc
      const [x, y, z] = line[Math.floor(((seconds * 0.35 + i * 0.27) % 1) * line.length)];
      if (z <= -0.1) return;
      ctx.fillStyle = light;
      ctx.shadowColor = accent;
      ctx.shadowBlur = 12;
      circle(x, y, 2.6);
      ctx.fill();
      ctx.shadowBlur = 0;
    });
  }

  function drawPill(text, x, y, textWidth, background, textColour) {
    ctx.fillStyle = background;
    ctx.beginPath();
    ctx.roundRect(x, y, textWidth, 22, 11);
    ctx.fill();
    ctx.fillStyle = textColour;
    ctx.fillText(text, x + 8, y + 16);
  }

  function drawPlace(place, seconds, labels, { accent, light, homeColour }) {
    const [x, y, z] = project(place.v);
    if (z < 0) return;
    const isHome = place === HOME;
    const isHot = hot === place.key;
    const main = isHome ? homeColour : accent;

    // pulsing ring and dot
    const pulse = (seconds * 0.9 + place.lon / 50) % 1;
    ctx.strokeStyle = main;
    ctx.globalAlpha = (1 - pulse) * z;
    ctx.lineWidth = 2;
    circle(x, y, 5 + pulse * 16);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = isHot ? light : main;
    circle(x, y, isHot ? 6 : 4.5);
    ctx.fill();

    // name, moved down when it would cover another one
    ctx.font = `${isHot ? 600 : 500} ${isNarrow() ? 12 : 14}px Figtree,sans-serif`;
    const labelWidth = ctx.measureText(place.name).width + 16;
    let labelX = x + 12;
    let labelY = y - 12;
    for (const other of labels)
      if (Math.abs(other.y - labelY) < 24 && labelX < other.x + other.width && labelX + labelWidth > other.x)
        labelY = other.y + 26;
    if (labelX + labelWidth > width - 6) labelX = x - 12 - labelWidth;
    const label = { x: labelX, y: labelY, width: labelWidth };
    labels.push(label);
    ctx.globalAlpha = 0.4 + 0.6 * z;
    drawPill(place.name, labelX, labelY - 11, labelWidth, isHot ? accent : '#00000080', isHot ? '#06121c' : light);
    ctx.globalAlpha = 1;
    if (isHome) return;

    if (isHot) {
      const cities = place.cities.map((city) => city.name).join(' · ');
      ctx.font = `500 ${isNarrow() ? 11 : 13}px Figtree,sans-serif`;
      const citiesWidth = ctx.measureText(cities).width + 16;
      const citiesX = Math.min(labelX, width - 6 - citiesWidth);
      drawPill(cities, citiesX, labelY + 14, citiesWidth, '#000000b0', light);
    }
    targets.push({ country: place, x, y, label });
  }

  const start = performance.now();
  let last = start;
  function draw(time) {
    const now = Math.max(time, start); // the first frame's time can be just before start
    rotate(Math.min(50, now - last));
    last = now;
    const seconds = (now - start) / 1000;
    const colours = { accent: colour('--mint'), light: colour('--cream'), homeColour: colour('--coral') };
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    drawSphere(colours.accent);
    drawLand(colours.accent, colours.light);
    drawArcs(seconds, colours.accent, colours.light);
    targets = [];
    const labels = [];
    for (const place of [HOME, ...countries]) drawPlace(place, seconds, labels, colours);
    canvas.style.cursor = drag ? 'grabbing' : countryAt(...pointer) ? 'pointer' : 'grab';
    requestAnimationFrame(draw);
  }

  const countryAt = (x, y) =>
    targets.find(
      (t) =>
        Math.hypot(t.x - x, t.y - y) < 18 ||
        (x > t.label.x && x < t.label.x + t.label.width && Math.abs(y - t.label.y) < 12),
    )?.country;
  const positionOf = (e) => {
    const box = canvas.getBoundingClientRect();
    return [e.clientX - box.left, e.clientY - box.top];
  };

  canvas.addEventListener('pointerdown', (e) => {
    const [x, y] = positionOf(e);
    if (Math.hypot(x - centreX, y - centreY) > radius * 1.15 && !countryAt(x, y)) return;
    drag = { x, y, moved: 0, turn, tilt };
    target = null;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    const [x, y] = (pointer = positionOf(e));
    if (!drag) {
      hot = countryAt(x, y)?.key ?? pinned;
      return;
    }
    const [dx, dy] = [x - drag.x, y - drag.y];
    drag.moved = Math.max(drag.moved, Math.abs(dx) + Math.abs(dy));
    const newTurn = drag.turn + dx / radius;
    const newTilt = Math.max(-1.2, Math.min(1.2, drag.tilt + dy / radius));
    [turnSpeed, tiltSpeed] = [newTurn - turn, newTilt - tilt]; // it keeps spinning after you let go
    [turn, tilt] = [newTurn, newTilt];
  });
  canvas.addEventListener('pointerup', (e) => {
    const wasTap = drag && drag.moved < 6;
    drag = null;
    if (!wasTap) return;
    const country = countryAt(...positionOf(e));
    if (!country) pinned = null;
    else if (country.slug && pinned === country.key)
      location.href = `/${country.slug}`; // second tap opens its page
    else {
      pinned = hot = country.key;
      turnTo(country.v);
      setTimeout(() => (target = null), 1600);
    }
  });
  canvas.addEventListener('pointerleave', () => {
    if (!drag) hot = pinned;
  });

  addEventListener('resize', resize);
  resize();
  turnTo(toVector(14, 85)); // open on South-East Asia
  setTimeout(() => (target = null), 2200);
  requestAnimationFrame(draw);

  return {
    show(country) {
      hot = country.key;
      turnTo(country.v);
    },
    release() {
      hot = target = null;
    },
  };
}
