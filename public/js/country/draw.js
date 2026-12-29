// Drawing helpers shared by the country scenes. Colours are [r, g, b].
export const TAU = Math.PI * 2;
export const between = (a, b) => a + Math.random() * (b - a);
export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
export const mix = (a, b, amount) => a.map((value, i) => Math.round(value + (b[i] - value) * amount));
export const rgb = ([r, g, b], alpha = 1) => `rgba(${r},${g},${b},${alpha})`;

/** `count` random numbers from 0 to 1, for a tower's windows. Kept between frames so they don't flicker. */
export const randomWindows = (count) => Array.from({ length: count }, () => Math.random());

// ---------- shapes ----------
export function fillCircle(ctx, x, y, radius) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fill();
}

export function fillEllipse(ctx, x, y, radiusX, radiusY, rotation = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, radiusX, radiusY, rotation, 0, TAU);
  ctx.fill();
}

/** A new path through [x, y] points. Fill or stroke it afterwards. */
export function tracePoints(ctx, points) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
}

export function fillShape(ctx, points) {
  tracePoints(ctx, points);
  ctx.fill();
}

export function strokeLine(ctx, points) {
  tracePoints(ctx, points);
  ctx.stroke();
}

/** Draw an image with its middle at x, y. */
export const drawCentred = (ctx, image, x, y, size) => ctx.drawImage(image, x - size / 2, y - size / 2, size, size);

/** A soft round light of one colour, to draw many times: fireflies, lanterns, the sun. */
export function glow(colour, size = 64) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const middle = size / 2;
  const gradient = ctx.createRadialGradient(middle, middle, 0, middle, middle, middle);
  gradient.addColorStop(0, rgb(colour, 1));
  gradient.addColorStop(0.25, rgb(colour, 0.55));
  gradient.addColorStop(1, rgb(colour, 0));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

// ---------- landmarks ----------
/** The same "random" numbers every time, so a building keeps its windows when the page is resized. */
export function seededRandom(seed) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

/**
 * Draw a detailed building once on its own canvas, so showing it costs almost nothing per frame.
 * paint(ctx) works in the building's own units: x from its middle, y UP from the ground.
 * box: [left, right, top], the space it needs in those units. scale: CSS pixels per unit.
 */
export function makeSprite([left, right, top], scale, dpr, paint) {
  const canvas = document.createElement('canvas');
  const density = scale * dpr;
  canvas.width = Math.ceil((right - left) * density);
  canvas.height = Math.ceil(top * density);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(density, 0, 0, -density, -left * density, canvas.height);
  paint(ctx);
  return { canvas, left: left * scale, width: canvas.width / dpr, height: canvas.height / dpr };
}

/** Stand a sprite on the ground at x. */
export const drawSprite = (ctx, { canvas, left, width, height }, x, ground) =>
  ctx.drawImage(canvas, x + left, ground - height, width, height);

/** A fill that runs from x0 to x1. stops: [[0, colour], [1, colour]]. */
export function across(ctx, x0, x1, stops) {
  const gradient = ctx.createLinearGradient(x0, 0, x1, 0);
  for (const [place, colour] of stops) gradient.addColorStop(place, colour);
  return gradient;
}

/** The same, from y0 to y1. */
export function upwards(ctx, y0, y1, stops) {
  const gradient = ctx.createLinearGradient(0, y0, 0, y1);
  for (const [place, colour] of stops) gradient.addColorStop(place, colour);
  return gradient;
}

// ---------- sky and water ----------
/** Fill the sky down to the horizon. stops: [[0, colour], [1, colour]]. `overlap` goes a bit below the horizon. */
export function drawSky(ctx, { W }, horizon, stops, overlap = 0) {
  const gradient = ctx.createLinearGradient(0, 0, 0, horizon);
  for (const [place, colour] of stops) gradient.addColorStop(place, colour);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, horizon + overlap);
}

export const makeStars = (count, width, height, maxSize = 1.3) =>
  Array.from({ length: count }, () => ({
    x: between(0, width),
    y: between(0, height),
    size: between(0.4, maxSize),
    phase: between(0, TAU),
  }));

/** alphaOf(phase) says how bright a star is now. */
export function drawStars(ctx, stars, colour, alphaOf) {
  for (const { x, y, size, phase } of stars) {
    ctx.fillStyle = rgb(colour, alphaOf(phase));
    ctx.fillRect(x, y, size, size);
  }
}

const MIRROR_SCALE = 0.5;
const WAVE_HEIGHT = 6;
const SQUASH = 1.15; // the reflection is a bit shorter than the real thing
const mirror = document.createElement('canvas');

/** Mirror what is above the waterline into the water, with a gentle wave, and colour it with `tint`. */
export function drawReflection(ctx, stage, waterline, alpha, tint) {
  const { W, H, dpr, t } = stage;
  const depth = H - waterline;
  const sourceHeight = Math.min(waterline, depth * SQUASH);
  const width = Math.ceil(W * MIRROR_SCALE);
  const height = Math.ceil(sourceHeight * MIRROR_SCALE);
  if (mirror.width !== width || mirror.height !== height) Object.assign(mirror, { width, height });
  const mirrorCtx = mirror.getContext('2d');
  mirrorCtx.setTransform(1, 0, 0, -1, 0, height);
  const sourceTop = (waterline - sourceHeight) * dpr;
  mirrorCtx.drawImage(stage.cv, 0, sourceTop, W * dpr, sourceHeight * dpr, 0, 0, width, height);

  ctx.save();
  ctx.globalAlpha = alpha;
  const sliceHeight = (WAVE_HEIGHT / SQUASH) * MIRROR_SCALE;
  for (let y = 0; y < depth; y += WAVE_HEIGHT) {
    const shift = Math.sin(t * 2 + y * 0.08) * (1 + y * 0.016);
    const sliceTop = (y / SQUASH) * MIRROR_SCALE;
    ctx.drawImage(mirror, 0, sliceTop, width, sliceHeight, shift, waterline + y, W, WAVE_HEIGHT);
  }
  ctx.restore();
  ctx.fillStyle = tint;
  ctx.fillRect(0, waterline, W, depth);
}
