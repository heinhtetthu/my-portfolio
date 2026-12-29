// Dubai: desert at golden hour. Drag to move the sun.
import {
  TAU,
  between,
  clamp,
  drawCentred,
  drawSky,
  drawStars,
  fillCircle,
  fillEllipse,
  fillShape,
  glow,
  makeStars,
  mix,
  randomWindows,
  rgb,
  strokeLine,
} from '../draw.js';

// The sky goes from day to sunset to night while the sun moves from 0 to 1.
const SUNSET = 0.6;
const SKY_TOP = { day: [96, 150, 200], sunset: [58, 70, 118], night: [8, 12, 32] };
const SKY_LOW = { day: [236, 214, 180], sunset: [248, 168, 96], night: [44, 36, 66] };

// Burj Khalifa's outline from the left foot over the top to the right foot: [x from the middle, part of its height].
const BURJ_KHALIFA = [
  [-46, 0],
  [-40, 0.22],
  [-32, 0.22],
  [-30, 0.42],
  [-22, 0.42],
  [-20, 0.6],
  [-13, 0.6],
  [-11, 0.75],
  [-6, 0.75],
  [-4, 0.88],
  [-1.5, 0.88],
  [0, 1],
  [1.5, 0.88],
  [4, 0.88],
  [6, 0.78],
  [11, 0.78],
  [13, 0.64],
  [20, 0.64],
  [22, 0.48],
  [30, 0.48],
  [32, 0.3],
  [40, 0.3],
  [46, 0],
];

// From far to near. `base` is where a dune starts, from the horizon (0) to the bottom (1).
const DUNES = [
  { colour: [226, 186, 128], base: 0, lift: 12, height: 16, wave: 0.004, ripple: 0.011, parallax: 10 },
  { colour: [208, 150, 92], base: 0.38, lift: 0, height: 28, wave: 0.0032, ripple: 0.008, parallax: 24 },
  { colour: [178, 112, 70], base: 0.7, lift: 0, height: 34, wave: 0.0026, ripple: 0.006, parallax: 46 },
];
const CAMEL_DUNE = 1;
const WINDOWS = 40;

function skyColour({ day, sunset, night }, sun) {
  return sun < SUNSET ? mix(day, sunset, sun / SUNSET) : mix(sunset, night, (sun - SUNSET) / 0.4);
}

export const scene = {
  init({ W, H, isNarrow }) {
    this.horizon = H * (isNarrow ? 0.5 : 0.62);
    this.scale = Math.min(W / 1400, H / 820) * 1.05 + 0.25;
    this.sun ??= 0.42; // 0 is morning, 1 is night
    this.sunGlow ??= glow([255, 214, 150], 256);
    this.sand = Array.from({ length: isNarrow ? 70 : 150 }, () => ({
      x: between(0, W),
      y: between(this.horizon, H),
      speed: between(20, 60),
      alpha: between(0.2, 0.7),
      size: between(0.6, 1.8),
    }));
    this.stars = makeStars(120, W, this.horizon * 0.9, 1.4);
    this.towers = [];
    let x = W * (isNarrow ? 0.25 : 0.5);
    while (x < W * 1.02) {
      const width = between(22, 46) * this.scale;
      const height = between(60, 190) * this.scale;
      this.towers.push({ x, width, height, windows: randomWindows(WINDOWS) });
      x += width + between(4, 14) * this.scale;
    }
    const firstCamel = W * (isNarrow ? 0.5 : 0.62);
    this.camels = [0, 1, 2].map((i) => ({ x: firstCamel - i * 60 * this.scale, phase: i * 1.3 }));
  },

  drag(stage) {
    this.sun = clamp((stage.px / stage.W - 0.12) / 0.76, 0, 1);
  },

  draw(ctx, stage, dt) {
    const night = clamp((this.sun - 0.62) / 0.3, 0, 1);
    const gold = clamp(1 - Math.abs(this.sun - SUNSET) / 0.35, 0, 1);
    const sky = [
      [0, rgb(skyColour(SKY_TOP, this.sun))],
      [1, rgb(skyColour(SKY_LOW, this.sun))],
    ];
    drawSky(ctx, stage, this.horizon, sky, 40);
    if (night > 0)
      drawStars(ctx, this.stars, [255, 246, 225], (phase) => night * (0.5 + 0.5 * Math.sin(stage.t * 1.5 + phase)));
    this.drawSun(ctx, stage, night, gold);
    this.drawSkyline(ctx, stage, night);
    DUNES.forEach((_, i) => {
      this.drawDune(ctx, stage, i, night, gold);
      if (i === CAMEL_DUNE) this.drawCamels(ctx, stage, dt, night);
    });
    this.drawSand(ctx, stage, dt, night);
  },

  /** The sun, or the moon at night, on an arc. A dashed ring shows that it can be dragged. */
  drawSun(ctx, { W, t, on }, night, gold) {
    const { horizon, sun } = this;
    const x = W * (0.12 + 0.76 * sun);
    const arc = Math.sin(Math.PI * clamp(1 - sun * 0.92, 0, 1) * 0.55 + 0.15);
    const y = horizon - horizon * 0.78 * arc + night * horizon * 0.5;
    const radius = 46 * this.scale;
    drawCentred(ctx, this.sunGlow, x, y, radius * 8);
    ctx.fillStyle = rgb(mix([255, 246, 220], [255, 196, 120], gold));
    fillCircle(ctx, x, y, radius);
    if (!on) return;
    ctx.strokeStyle = 'rgba(255,255,255,.5)';
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.arc(x, y, radius + 12 + Math.sin(t * 3) * 3, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
  },

  drawSkyline(ctx, stage, night) {
    const { W, isNarrow } = stage;
    const dayColour = mix([150, 130, 130], [96, 70, 80], clamp(this.sun / SUNSET, 0, 1));
    const silhouette = rgb(mix(dayColour, [18, 18, 38], night));
    for (const tower of this.towers) this.drawTower(ctx, tower, silhouette, night);
    ctx.fillStyle = silhouette;
    this.drawBurjKhalifa(ctx, stage, W * (isNarrow ? 0.55 : 0.7), night);
    ctx.fillStyle = silhouette;
    this.drawBurjAlArab(ctx, W * 0.88);
    this.drawMuseumOfTheFuture(ctx, W * (isNarrow ? 0.32 : 0.56));
  },

  drawTower(ctx, { x, width, height, windows }, silhouette, night) {
    const { horizon, scale: s } = this;
    ctx.fillStyle = silhouette;
    ctx.fillRect(x, horizon - height, width, height + 20);
    if (night <= 0.05) return;
    ctx.fillStyle = `rgba(255,214,140,${night * 0.85})`;
    let i = 0;
    for (let rowY = horizon - height + 8 * s; rowY < horizon - 6; rowY += 11 * s)
      for (let columnX = x + 5 * s; columnX < x + width - 6 * s; columnX += 9 * s)
        if (windows[i++ % WINDOWS] > 0.55) ctx.fillRect(columnX, rowY, 3 * s, 4 * s);
  },

  drawBurjKhalifa(ctx, { t }, x, night) {
    const { horizon, scale: s } = this;
    const height = Math.min(horizon * 0.86, 560 * s);
    fillShape(ctx, [
      [x - 46 * s, horizon + 20],
      ...BURJ_KHALIFA.map(([dx, part]) => [x + dx * s, horizon - height * part]),
      [x + 46 * s, horizon + 20],
    ]);
    if (night <= 0.05) return;
    ctx.fillStyle = `rgba(255,240,210,${night})`;
    for (let part = 0.05; part < 0.86; part += 0.035) ctx.fillRect(x - 2 * s, horizon - height * part, 4 * s, 1.6 * s);
    const isBlinking = Math.sin(t * 4) > 0.2;
    ctx.fillStyle = `rgba(255,80,80,${isBlinking ? night : 0})`;
    fillCircle(ctx, x, horizon - height - 2, 2.5);
  },

  drawBurjAlArab(ctx, x) {
    const { horizon, scale: s } = this;
    ctx.beginPath();
    ctx.moveTo(x - 30 * s, horizon + 10);
    ctx.lineTo(x - 30 * s, horizon - 210 * s);
    ctx.quadraticCurveTo(x + 40 * s, horizon - 150 * s, x + 44 * s, horizon + 10);
    ctx.fill();
    ctx.fillRect(x - 36 * s, horizon - 232 * s, 4 * s, 240 * s);
  },

  /** A ring standing on its side. */
  drawMuseumOfTheFuture(ctx, x) {
    const s = this.scale;
    ctx.save();
    ctx.translate(x, this.horizon - 44 * s);
    ctx.scale(1, 0.8);
    ctx.beginPath();
    ctx.ellipse(0, 0, 46 * s, 40 * s, 0, 0, TAU);
    ctx.ellipse(-4 * s, 0, 26 * s, 20 * s, 0, 0, TAU, true);
    ctx.fill('evenodd');
    ctx.restore();
  },

  /** How high up the canvas dune `i` is at x. */
  duneY(i, x, { H, mx }) {
    const { base, lift, height, wave, ripple, parallax } = DUNES[i];
    const shifted = x + (mx - 0.5) * parallax;
    return (
      this.horizon +
      lift +
      (H - this.horizon) * base +
      Math.sin(shifted * wave + i * 2) * height +
      Math.sin(shifted * ripple + i) * height * 0.35
    );
  },

  drawDune(ctx, stage, i, night, gold) {
    const { W, H } = stage;
    const { colour } = DUNES[i];
    const sunlit = mix(colour, mix(colour, [255, 150, 80], 0.25), gold);
    ctx.fillStyle = rgb(mix(sunlit, [34 + i * 4, 28, 46], night * 0.9));
    const ridge = [];
    for (let x = 0; x <= W + 10; x += 10) ridge.push([x, this.duneY(i, x, stage)]);
    fillShape(ctx, [[0, H], ...ridge, [W, H]]);
  },

  drawCamels(ctx, stage, dt, night) {
    const s = this.scale;
    const colour = rgb(mix([70, 44, 36], [14, 12, 26], night));
    for (const camel of this.camels) {
      camel.x += dt * 14 * s;
      if (camel.x > stage.W + 80 * s) camel.x = -80 * s;
      drawCamel(ctx, camel.x, this.duneY(CAMEL_DUNE, camel.x, stage), s * 0.9, stage.t + camel.phase, colour);
    }
  },

  /** Blowing sand. The pointer pushes it away. */
  drawSand(ctx, stage, dt, night) {
    const { W, H } = stage;
    ctx.fillStyle = 'rgba(255,236,200,1)';
    for (const grain of this.sand) {
      grain.x += grain.speed * dt;
      if (grain.x > W) grain.x = 0;
      if (stage.on) {
        const dx = grain.x - stage.px;
        const dy = grain.y - stage.py;
        if (dx * dx + dy * dy < 9000) {
          grain.x += dx * 0.06;
          grain.y += dy * 0.06;
        }
      }
      grain.y += Math.sin(stage.t * 2 + grain.x * 0.02) * 0.2;
      if (grain.y < this.horizon - 20 || grain.y > H) grain.y = between(this.horizon, H);
      ctx.globalAlpha = grain.alpha * (1 - night * 0.6);
      ctx.fillRect(grain.x, grain.y, grain.size * 2, grain.size);
    }
    ctx.globalAlpha = 1;
  },
};

/** A walking camel with its feet at x, y. */
function drawCamel(ctx, x, y, s, time, colour) {
  ctx.save();
  ctx.translate(x, y - 30 * s);
  ctx.fillStyle = ctx.strokeStyle = colour;
  ctx.lineCap = 'round';
  // legs
  ctx.lineWidth = 3.2 * s;
  const swing = Math.sin(time * 5) * 5 * s;
  for (const [legX, step] of [
    [-12, swing],
    [-6, -swing],
    [10, -swing],
    [15, swing],
  ])
    strokeLine(ctx, [
      [legX * s, 4 * s],
      [legX * s + step, 30 * s],
    ]);
  // body and hump
  fillEllipse(ctx, 0, 0, 20 * s, 9 * s);
  ctx.beginPath();
  ctx.ellipse(-2 * s, -8 * s, 10 * s, 8 * s, 0, Math.PI, TAU);
  ctx.fill();
  // neck and head
  ctx.lineWidth = 4.5 * s;
  ctx.beginPath();
  ctx.moveTo(17 * s, -2 * s);
  ctx.quadraticCurveTo(26 * s, -4 * s, 27 * s, -18 * s);
  ctx.stroke();
  fillEllipse(ctx, 31 * s, -19 * s, 6 * s, 3.4 * s, 0.2);
  ctx.restore();
}
