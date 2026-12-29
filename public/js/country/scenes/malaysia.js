// Malaysia: KL skyline from the rainforest. Fireflies follow you, tap to bloom a bunga raya.
import { TAU, between, drawCentred, drawSky, fillCircle, fillEllipse, fillShape, glow, strokeLine } from '../draw.js';

const SKY = [
  [0, '#061a1e'],
  [0.6, '#0f3a3a'],
  [1, '#d08a4e'],
];
const HILL_COLOURS = ['#123c33', '#0c2e27', '#071f1a']; // from far to near
const HILL_POINTS = 40;
const BLOOM_SECONDS = 3.2;

// Petronas tiers from the ground up: [half width, where it starts as a part of the height].
const PETRONAS_TIERS = [
  [30, 0],
  [27, 0.35],
  [23, 0.55],
  [19, 0.68],
  [15, 0.78],
  [10, 0.86],
  [6, 0.92],
];
const PETRONAS_TOP = 0.95;
// Half width of a row of lights, up to a part of the height.
const PETRONAS_LIGHTS = [
  [0.35, 26],
  [0.55, 23],
  [0.68, 19],
  [0.78, 15],
  [1, 10],
];

export const scene = {
  init({ W, H, isNarrow }) {
    this.horizon = H * (isNarrow ? 0.52 : 0.72);
    this.scale = Math.min(W / 1400, H / 820) * 1.05 + 0.2;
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
    this.drawKlTower(ctx, stage, W * (isNarrow ? 0.86 : 0.92));
    this.drawTwinTowers(ctx, W * (isNarrow ? 0.6 : 0.8));
    this.drawHills(ctx, stage);
    this.drawLeaves(ctx, stage);
    this.drawKite(ctx, stage);
    this.drawFireflies(ctx, stage, dt);
    this.drawBlooms(ctx, dt);
  },

  drawMoon(ctx, x, y) {
    const s = this.scale;
    ctx.fillStyle = '#f6ead0';
    fillCircle(ctx, x, y, 30 * s);
    ctx.fillStyle = '#0a2629'; // the sky's colour, so that a crescent is left
    fillCircle(ctx, x + 12 * s, y - 6 * s, 27 * s);
  },

  drawKlTower(ctx, { t }, x) {
    const { horizon, scale: s } = this;
    ctx.fillStyle = '#19323a';
    ctx.fillRect(x - 6 * s, horizon - 300 * s, 12 * s, 300 * s);
    fillEllipse(ctx, x, horizon - 300 * s, 30 * s, 18 * s);
    ctx.fillRect(x - 1.5 * s, horizon - 390 * s, 3 * s, 90 * s);
    ctx.fillStyle = 'rgba(255,220,150,.8)';
    ctx.fillRect(x - 28 * s, horizon - 302 * s, 56 * s, 3 * s);
    ctx.fillStyle = `rgba(255,70,70,${Math.sin(t * 3) > 0 ? 1 : 0.2})`;
    fillCircle(ctx, x, horizon - 392 * s, 3);
  },

  drawTwinTowers(ctx, x) {
    const { horizon, scale: s } = this;
    for (const side of [-1, 1]) drawPetronasTower(ctx, x + side * 58 * s, horizon, s);
    // the bridge and its legs
    ctx.fillStyle = '#b9c8d4';
    ctx.fillRect(x - 46 * s, horizon - 235 * s, 92 * s, 7 * s);
    ctx.strokeStyle = '#9fb1bf';
    ctx.lineWidth = 2 * s;
    strokeLine(ctx, [
      [x - 20 * s, horizon - 200 * s],
      [x, horizon - 232 * s],
      [x + 20 * s, horizon - 200 * s],
    ]);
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
    drawLeaf(ctx, W + 20, H * 0.9, s * 2.1, Math.PI + 0.85 + sway(0.9));
    drawLeaf(ctx, W - 60 * s, H + 20, s * 1.6, Math.PI + 0.45 + sway(0.6, 2));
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

function drawPetronasTower(ctx, x, ground, s) {
  const height = 330 * s;
  const steel = ctx.createLinearGradient(x - 30 * s, 0, x + 30 * s, 0);
  steel.addColorStop(0, '#5c7180');
  steel.addColorStop(0.5, '#c9d6df');
  steel.addColorStop(1, '#4a5d6b');
  ctx.fillStyle = steel;
  PETRONAS_TIERS.forEach(([halfWidth, from], i) => {
    const to = PETRONAS_TIERS[i + 1]?.[1] ?? PETRONAS_TOP;
    ctx.fillRect(x - halfWidth * s, ground - height * to, halfWidth * 2 * s, height * (to - from) + 1);
  });
  ctx.fillRect(x - 1.2 * s, ground - height * 1.18, 2.4 * s, height * 0.24); // spire
  ctx.fillStyle = 'rgba(255,236,190,.6)';
  for (let part = 0.05; part < 0.9; part += 0.03) {
    const [, halfWidth] = PETRONAS_LIGHTS.find(([upTo]) => part < upTo);
    ctx.fillRect(x - halfWidth * s, ground - height * part, halfWidth * 2 * s, 1.1 * s);
  }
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
