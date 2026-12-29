// Singapore: Marina Bay at night. Tap for the light show.
import {
  TAU,
  between,
  clamp,
  drawCentred,
  drawReflection,
  drawSky,
  drawStars,
  fillCircle,
  fillEllipse,
  fillShape,
  glow,
  makeStars,
  randomWindows,
  rgb,
  strokeLine,
} from '../draw.js';

const SKY = [
  [0, '#070b1d'],
  [0.7, '#1a1d3e'],
  [1, '#46305a'],
];
const LASER_COLOURS = [
  [60, 255, 160],
  [90, 170, 255],
  [255, 90, 140],
];
const FIREWORK_COLOURS = [
  [255, 90, 100],
  [255, 255, 255],
  [255, 200, 120],
  [120, 200, 255],
];
// Supertrees: place across the canvas and height.
const TREES = [
  [0.5, 120],
  [0.535, 165],
  [0.565, 135],
  [0.6, 105],
  [0.52, 90],
];
const WINDOWS = 60;
const SHOW_SECONDS = 6; // how long lasers and fireworks go on after a tap
const HOTEL_COLOUR = '#1b2142';

/** A window's colour, from its random number. Below 0.45 it is dark, and a few are red. */
function windowColour(value) {
  if (value > 0.9) return 'rgba(255,120,130,.9)';
  return `rgba(255,${(210 + value * 40) | 0},${(150 + value * 80) | 0},${0.35 + value * 0.5})`;
}

export const scene = {
  init({ W, H, isNarrow }) {
    this.horizon = H * (isNarrow ? 0.46 : 0.7);
    this.scale = Math.min(W / 1400, H / 820) * 1.05 + 0.2;
    this.treeGlow ??= glow([255, 140, 220], 128);
    this.offices = [];
    let x = -10;
    while (x < W * 0.5) {
      const width = between(26, 58) * this.scale;
      const height = between(90, 300) * this.scale * (1 - (x / W) * 0.6);
      this.offices.push({ x, width, height, windows: randomWindows(WINDOWS), isSloped: Math.random() < 0.3 });
      x += width + between(2, 8) * this.scale;
    }
    this.stars = makeStars(90, W, this.horizon * 0.7);
    this.sparks ??= [];
    this.showUntil ??= 2.5;
    this.trees = TREES.map(([place, height], i) => ({
      x: W * (isNarrow ? place - 0.08 : place),
      height: height * this.scale,
      hue: i * 70,
    }));
  },

  tap(stage) {
    this.showUntil = stage.t + SHOW_SECONDS;
    this.addFirework(stage.px, Math.min(stage.py, this.horizon - 40));
  },

  addFirework(x, y) {
    const colour = FIREWORK_COLOURS[Math.floor(Math.random() * FIREWORK_COLOURS.length)];
    for (let i = 0; i < 70; i++) {
      const angle = between(0, TAU);
      const speed = between(40, 180);
      this.sparks.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 1, colour });
    }
  },

  draw(ctx, stage, dt) {
    const { W, isNarrow, t } = stage;
    const isShowOn = t < this.showUntil;
    const hotelX = W * (isNarrow ? 0.7 : 0.66);
    drawSky(ctx, stage, this.horizon, SKY);
    drawStars(ctx, this.stars, [255, 255, 255], (phase) => 0.25 + 0.35 * Math.sin(t + phase));
    if (isShowOn) this.drawLasers(ctx, stage, hotelX);
    for (const office of this.offices) this.drawOffice(ctx, office);
    this.drawMarinaBaySands(ctx, hotelX);
    this.drawFlyer(ctx, stage, W * (isNarrow ? 0.12 : 0.86));
    for (const tree of this.trees) this.drawSupertree(ctx, stage, tree);
    if (isShowOn && Math.random() < dt * 0.9)
      this.addFirework(between(W * 0.1, W * 0.9), between(this.horizon * 0.15, this.horizon * 0.5));
    this.drawSparks(ctx, dt);
    drawReflection(ctx, stage, this.horizon, 0.42, 'rgba(8,12,34,.45)');
    this.drawRipples(ctx, stage, hotelX);
  },

  /** Lasers from the roof of Marina Bay Sands. */
  drawLasers(ctx, { W, t }, hotelX) {
    const s = this.scale;
    const roof = this.horizon - 250 * s;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const angle = -Math.PI / 2 + Math.sin(t * 1.3 + i) * 1.1;
      const x = hotelX - 60 * s + i * 24 * s;
      ctx.strokeStyle = rgb(LASER_COLOURS[i % LASER_COLOURS.length], 0.35);
      strokeLine(ctx, [
        [x, roof - 14 * s],
        [x + Math.cos(angle) * W, roof + Math.sin(angle) * W],
      ]);
    }
    ctx.restore();
  },

  /** An office tower in the business district, with lit windows. */
  drawOffice(ctx, { x, width, height, windows, isSloped }) {
    const { horizon, scale: s } = this;
    ctx.fillStyle = '#141831';
    fillShape(ctx, [
      [x, horizon],
      [x, horizon - height + (isSloped ? 14 * s : 0)],
      [x + width, horizon - height],
      [x + width, horizon],
    ]);
    let i = 0;
    for (let rowY = horizon - height + 16 * s; rowY < horizon - 6; rowY += 9 * s)
      for (let columnX = x + 4 * s; columnX < x + width - 5 * s; columnX += 7 * s) {
        const value = windows[i++ % WINDOWS];
        if (value <= 0.45) continue;
        ctx.fillStyle = windowColour(value);
        ctx.fillRect(columnX, rowY, 3 * s, 3.5 * s);
      }
  },

  /** Three towers with the SkyPark on top. */
  drawMarinaBaySands(ctx, x) {
    const { horizon, scale: s } = this;
    const roof = horizon - 250 * s;
    for (let i = 0; i < 3; i++) {
      const left = x - 90 * s + i * 70 * s;
      ctx.fillStyle = HOTEL_COLOUR;
      fillShape(ctx, [
        [left, horizon],
        [left + 8 * s, roof],
        [left + 34 * s, roof],
        [left + 40 * s, horizon],
      ]);
      ctx.fillStyle = 'rgba(255,226,170,.55)';
      for (let y = roof + 10 * s; y < horizon - 6; y += 8 * s) ctx.fillRect(left + 12 * s, y, 18 * s, 1.2 * s);
    }
    ctx.fillStyle = HOTEL_COLOUR;
    ctx.beginPath();
    ctx.moveTo(x - 104 * s, roof - 8 * s);
    ctx.lineTo(x + 96 * s, roof - 8 * s);
    ctx.quadraticCurveTo(x + 124 * s, roof - 6 * s, x + 130 * s, roof - 14 * s);
    ctx.lineTo(x + 120 * s, roof + 2 * s);
    ctx.lineTo(x - 104 * s, roof + 2 * s);
    ctx.fill();
  },

  /** The Singapore Flyer, turning, with a coloured light on each spoke. */
  drawFlyer(ctx, { t }, x) {
    const { horizon, scale: s } = this;
    const spokes = 28;
    const y = horizon - 140 * s;
    const radius = 112 * s;
    ctx.strokeStyle = '#5a6aa0';
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.stroke();
    ctx.lineWidth = 1;
    for (let i = 0; i < spokes; i++) {
      const angle = (i / spokes) * TAU + t * 0.06;
      const end = [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius];
      strokeLine(ctx, [[x, y], end]);
      ctx.fillStyle = `hsl(${(i * 13 + t * 40) % 360},80%,72%)`;
      fillCircle(ctx, ...end, 3.2 * s);
    }
    ctx.lineWidth = 4 * s;
    strokeLine(ctx, [
      [x - 40 * s, horizon],
      [x, y],
      [x + 40 * s, horizon],
    ]);
  },

  /** Supertrees glow, brighter near the pointer. */
  drawSupertree(ctx, stage, { x, height, hue: baseHue }) {
    const { horizon, scale: s } = this;
    const near = stage.on ? clamp(1 - Math.abs(stage.px - x) / 160, 0, 1) : 0;
    const hue = (baseHue + stage.t * 30) % 360;
    const top = horizon - height;
    ctx.fillStyle = '#232a50';
    fillShape(ctx, [
      [x - 5 * s, horizon],
      [x - 3 * s, horizon - height * 0.6],
      [x - 26 * s, top],
      [x + 26 * s, top],
      [x + 3 * s, horizon - height * 0.6],
      [x + 5 * s, horizon],
    ]);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `hsla(${hue},90%,65%,${0.55 + near * 0.45})`;
    ctx.lineWidth = 2;
    for (let branch = -3; branch <= 3; branch++) {
      const spread = branch * 8 * s;
      strokeLine(ctx, [
        [x + spread * 0.2, horizon - height * 0.62],
        [x + spread, top],
      ]);
    }
    ctx.fillStyle = `hsla(${hue},90%,70%,${0.5 + near * 0.5})`;
    fillEllipse(ctx, x, top, 27 * s, 5 * s);
    if (near > 0) drawCentred(ctx, this.treeGlow, x, top, 120 * s);
    ctx.restore();
  },

  drawSparks(ctx, dt) {
    for (const spark of this.sparks) {
      spark.vy += 50 * dt;
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
      spark.vx *= 0.985;
      spark.vy *= 0.985;
      spark.life -= dt * 0.6;
    }
    this.sparks = this.sparks.filter(({ life }) => life > 0);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const { x, y, colour, life } of this.sparks) {
      ctx.fillStyle = rgb(colour, life);
      ctx.fillRect(x, y, 2.2, 2.2);
    }
    ctx.restore();
  },

  /** The hotel's lights on the water. */
  drawRipples(ctx, { H, t }, hotelX) {
    const { horizon, scale: s } = this;
    const count = 14;
    ctx.strokeStyle = 'rgba(255,220,180,.25)';
    ctx.lineWidth = 4 * s;
    for (let i = 0; i < count; i++) {
      const y = horizon + 10 + (i * (H - horizon)) / count;
      const halfWidth = between(20, 90);
      const x = hotelX + Math.sin(t + i) * 20;
      strokeLine(ctx, [
        [x - halfWidth, y],
        [x + halfWidth, y],
      ]);
    }
  },
};
