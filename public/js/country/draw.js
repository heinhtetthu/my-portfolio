// Drawing helpers shared by the country scenes. Colours are [r, g, b].
export const TAU = Math.PI * 2;
export const between = (a, b) => a + Math.random() * (b - a);
export const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
export const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
export const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

// one glow sprite reused by fireflies, lanterns and sparks
export function glow(col, size = 64) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d'),
    g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, rgb(col, 1));
  g.addColorStop(0.25, rgb(col, 0.55));
  g.addColorStop(1, rgb(col, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return c;
}

// windows for a block of towers (kept between frames so they don't flicker)
export function randomWindows(n) {
  return Array.from({ length: n }, () => Math.random());
}

const mirror = document.createElement('canvas');

// mirror what is above the waterline into the water, with a gentle wave
export function reflect(ctx, c, stage, hz, alpha, tint) {
  const d = stage.dpr,
    W = stage.W,
    h = stage.H - hz,
    sh = Math.min(hz, h * 1.15),
    k = 0.5;
  const ox = mirror.getContext('2d');
  const ow = Math.ceil(W * k),
    oh = Math.ceil(sh * k);
  if (mirror.width !== ow || mirror.height !== oh) {
    mirror.width = ow;
    mirror.height = oh;
  }
  ox.setTransform(1, 0, 0, -1, 0, oh);
  ox.drawImage(c, 0, (hz - sh) * d, W * d, sh * d, 0, 0, ow, oh);
  ctx.save();
  ctx.globalAlpha = alpha;
  for (let y = 0; y < h; y += 6) {
    const off = Math.sin(stage.t * 2 + y * 0.08) * (1 + y * 0.04);
    ctx.drawImage(mirror, 0, (y / 1.15) * k, ow, (6 / 1.15) * k, off, hz + y, W, 6);
  }
  ctx.restore();
  ctx.fillStyle = tint;
  ctx.fillRect(0, hz, W, h);
}
