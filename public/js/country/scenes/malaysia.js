// Malaysia: KL skyline from the rainforest. Fireflies follow you, tap to bloom a bunga raya.
import {
  TAU,
  between,
  drawCentred,
  drawSky,
  drawSprite,
  fillCircle,
  fillEllipse,
  fillShape,
  glow,
  makeSprite,
  strokeLine,
} from '../draw.js';
import {
  CITY_HEIGHT,
  KL_TOWER_BOX,
  TWIN_TOWERS_BOX,
  paintCity,
  paintKlTower,
  paintTwinTowers,
} from '../landmarks/malaysia.js';

const SKY = [
  [0, '#061a1e'],
  [0.6, '#0f3a3a'],
  [1, '#d08a4e'],
];
const HILL_COLOURS = ['#123c33', '#0c2e27', '#071f1a']; // from far to near
const HILL_POINTS = 40;
const BLOOM_SECONDS = 3.2;

export const scene = {
  init({ W, H, dpr, isNarrow }) {
    this.horizon = H * (isNarrow ? 0.52 : 0.72);
    this.scale = Math.min(W / 1400, H / 820) * 1.05 + 0.2;
    // tablets need the towers further from the menu on the right edge
    const isTablet = !isNarrow && W < 1000;
    this.twinX = W * (isNarrow ? 0.5 : isTablet ? 0.7 : 0.795);
    this.klX = W * (isNarrow ? 0.83 : isTablet ? 0.89 : 0.922);
    this.zoom = isNarrow ? 1.25 : 1; // phones have room above the text
    // 1 unit in the drawings is 1 metre
    const metre = this.scale * 0.88;
    this.twinTowers = makeSprite(TWIN_TOWERS_BOX, metre * this.zoom, dpr, paintTwinTowers);
    this.klTower = makeSprite(KL_TOWER_BOX, metre * 0.9 * this.zoom, dpr, paintKlTower);
    this.city = makeSprite([0, W / metre, CITY_HEIGHT], metre, dpr, (ctx) => paintCity(ctx, W / metre));
    this.fireflyGlow ??= glow([220, 255, 140], 48);
    this.fireflies = Array.from({ length: isNarrow ? 70 : 140 }, () => ({
      x: between(0, W),
      y: between(H * 0.2, H),
      vx: 0,
      vy: 0,
      phase: between(0, TAU),
    }));
    this.blooms ??= [];
    this.hills = HILL_COLOURS.map(() => Array.from({ length: HILL_POINTS }, () => between(0.6, 1)));
  },

  /** A flower opens, and the fireflies around it scatter. */
  tap({ px, py }) {
    this.blooms.push({ x: px, y: py, age: 0, rotation: between(0, TAU) });
    for (const fly of this.fireflies) {
      const dx = fly.x - px;
      const dy = fly.y - py;
      const distance = Math.hypot(dx, dy) + 1;
      if (distance >= 200) continue;
      fly.vx += (dx / distance) * 120;
      fly.vy += (dy / distance) * 120;
    }
  },

  draw(ctx, stage, dt) {
    const { W, H, isNarrow } = stage;
    drawSky(ctx, stage, this.horizon, SKY, 5);
    this.drawMoon(ctx, W * (isNarrow ? 0.88 : 0.7), H * 0.13);
    const ground = this.horizon + 6;
    drawSprite(ctx, this.city, 0, ground);
    this.drawKlTower(ctx, stage, this.klX, ground);
    drawSprite(ctx, this.twinTowers, this.twinX, ground);
    this.drawHills(ctx, stage);
    this.drawLeaves(ctx, stage);
    this.drawKite(ctx, stage);
    this.drawFireflies(ctx, stage, dt);
    this.drawBlooms(ctx, dt);
  },

  /** A crescent. */
  drawMoon(ctx, x, y) {
    const radius = 26 * this.scale;
    ctx.fillStyle = '#f6ead0';
    ctx.beginPath();
    // the angles are where the two circles cross
    ctx.arc(x, y, radius, 0.55, 4.767);
    ctx.arc(x + radius * 0.42, y - radius * 0.22, radius * 0.86, 4.274, 1.044, true);
    ctx.fill();
  },

  /** KL Tower stands on its own green hill, with a red light on the mast. */
  drawKlTower(ctx, { t }, x, ground) {
    const base = ground - 24 * this.scale;
    ctx.fillStyle = '#0f342d';
    fillEllipse(ctx, x, ground, 84 * this.scale, 34 * this.scale);
    drawSprite(ctx, this.klTower, x, base);
    ctx.fillStyle = `rgba(255,80,80,${Math.sin(t * 3) > 0 ? 1 : 0.25})`;
    fillCircle(ctx, x, base - 421 * 0.88 * 0.9 * this.scale * this.zoom, 2.6);
  },

  drawHills(ctx, { W, H, mx }) {
    const { horizon, scale: s } = this;
    HILL_COLOURS.forEach((colour, i) => {
      const parallax = (mx - 0.5) * (i + 1) * 14;
      const base = horizon + i * (H - horizon) * 0.28;
      const ridge = Array.from({ length: HILL_POINTS + 1 }, (_, point) => {
        const treeTop = this.hills[i][point % HILL_POINTS] * 30 * s;
        const wave = Math.sin(point * 0.9 + i + parallax * 0.02) * 10 * s;
        return [(point / HILL_POINTS) * W, base - treeTop - wave];
      });
      ctx.fillStyle = colour;
      fillShape(ctx, [[0, H], ...ridge, [W, H]]);
    });
  },

  /** Big leaves in the bottom corners, swaying. */
  drawLeaves(ctx, { W, H, t }) {
    const s = this.scale;
    const sway = (speed, phase = 0) => Math.sin(t * speed + phase) * 0.05;
    drawLeaf(ctx, -20, H * 0.92, s * 2.2, -0.9 + sway(0.8));
    drawLeaf(ctx, 40 * s, H + 10, s * 1.8, -0.5 + sway(0.7, 1));
    // lower on the right, so they don't hide the towers
    drawLeaf(ctx, W + 30, H * 0.97, s * 1.7, Math.PI + 0.42 + sway(0.9));
    drawLeaf(ctx, W - 30 * s, H + 26, s * 1.5, Math.PI + 0.3 + sway(0.6, 2));
  },

  /** A wau bulan kite drifting on its string. */
  drawKite(ctx, { W, H, t, mx, isNarrow }) {
    const s = this.scale;
    const x = W * (0.13 + 0.05 * Math.sin(t * 0.15)) + (mx - 0.5) * 60;
    const y = H * (isNarrow ? 0.16 : 0.3) + Math.sin(t * 0.7) * 12;
    drawWau(ctx, x, y, s * 1.1, Math.sin(t * 0.9) * 0.12);
    ctx.strokeStyle = 'rgba(255,240,210,.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y + 40 * s);
    ctx.quadraticCurveTo(x + 40, H * 0.6, x + 120, H);
    ctx.stroke();
  },

  drawFireflies(ctx, stage, dt) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const fly of this.fireflies) {
      moveFirefly(fly, stage, dt);
      ctx.globalAlpha = 0.4 + 0.6 * Math.max(0, Math.sin(fly.phase * 2.4));
      drawCentred(ctx, this.fireflyGlow, fly.x, fly.y, 24);
    }
    ctx.restore();
  },

  drawBlooms(ctx, dt) {
    for (const bloom of this.blooms) bloom.age += dt;
    this.blooms = this.blooms.filter(({ age }) => age <= BLOOM_SECONDS);
    for (const bloom of this.blooms) drawHibiscus(ctx, bloom);
  },
};

/** Fireflies wander, are drawn to the pointer, and stay on the canvas. */
function moveFirefly(fly, { W, H, on, px, py }, dt) {
  fly.phase += dt;
  fly.vx += Math.cos(fly.phase * 1.3 + fly.y * 0.01) * 14 * dt;
  fly.vy += Math.sin(fly.phase * 1.1 + fly.x * 0.01) * 14 * dt;
  if (on) {
    const dx = px - fly.x;
    const dy = py - fly.y;
    const distance = Math.hypot(dx, dy) + 1;
    if (distance < 260) {
      const pull = 240 * dt * (1 - distance / 260);
      fly.vx += (dx / distance) * pull;
      fly.vy += (dy / distance) * pull;
    }
  }
  fly.vx *= 0.97;
  fly.vy *= 0.97;
  fly.x += fly.vx * dt;
  fly.y += fly.vy * dt;
  if (fly.x < -20) fly.x = W + 20;
  if (fly.x > W + 20) fly.x = -20;
  if (fly.y < H * 0.1) fly.vy += 4;
  if (fly.y > H) fly.vy -= 6;
}

function drawLeaf(ctx, x, y, s, rotation) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.fillStyle = '#04140f';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(60 * s, -60 * s, 170 * s, -10 * s);
  ctx.quadraticCurveTo(70 * s, 30 * s, 0, 0);
  ctx.fill();
  ctx.strokeStyle = '#0b2a20';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(80 * s, -20 * s, 168 * s, -10 * s);
  ctx.stroke();
  ctx.restore();
}

function drawWau(ctx, x, y, s, rotation) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.fillStyle = '#e8b23a';
  ctx.strokeStyle = '#7a1d1d';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  // head and right wing
  ctx.moveTo(0, -34 * s);
  ctx.quadraticCurveTo(10 * s, -22 * s, 4 * s, -12 * s);
  ctx.quadraticCurveTo(48 * s, -14 * s, 52 * s, 4 * s);
  ctx.quadraticCurveTo(26 * s, 0, 6 * s, 8 * s);
  // moon-shaped tail
  ctx.lineTo(4 * s, 20 * s);
  ctx.quadraticCurveTo(30 * s, 22 * s, 34 * s, 40 * s);
  ctx.quadraticCurveTo(14 * s, 30 * s, 0, 32 * s);
  ctx.quadraticCurveTo(-14 * s, 30 * s, -34 * s, 40 * s);
  ctx.quadraticCurveTo(-30 * s, 22 * s, -4 * s, 20 * s);
  // left wing and back to the head
  ctx.lineTo(-6 * s, 8 * s);
  ctx.quadraticCurveTo(-26 * s, 0, -52 * s, 4 * s);
  ctx.quadraticCurveTo(-48 * s, -14 * s, -4 * s, -12 * s);
  ctx.quadraticCurveTo(-10 * s, -22 * s, 0, -34 * s);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#b8282e';
  fillCircle(ctx, 0, -2 * s, 5 * s);
  ctx.restore();
}

/** A bunga raya that opens in 0.6 seconds and fades in its last one. */
function drawHibiscus(ctx, { x, y, age, rotation }) {
  const size = Math.min(1, age / 0.6);
  ctx.save();
  ctx.globalAlpha = age > 2.2 ? 1 - (age - 2.2) : 1;
  ctx.translate(x, y);
  ctx.rotate(rotation + age * 0.2);
  ctx.lineWidth = 1;
  for (let petal = 0; petal < 5; petal++) {
    ctx.rotate(TAU / 5);
    ctx.fillStyle = '#d4202f';
    fillEllipse(ctx, 0, -20 * size, 13 * size, 21 * size);
    ctx.strokeStyle = 'rgba(120,0,20,.5)';
    strokeLine(ctx, [
      [0, 0],
      [0, -34 * size],
    ]);
  }
  ctx.fillStyle = ctx.strokeStyle = '#ffd34d';
  fillCircle(ctx, 0, 0, 4 * size);
  ctx.lineWidth = 2;
  strokeLine(ctx, [
    [0, 0],
    [14 * size, -22 * size],
  ]);
  ctx.restore();
}
