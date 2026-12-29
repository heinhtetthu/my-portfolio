// Singapore: Marina Bay at night. Tap for the light show.
import {
  TAU,
  between,
  clamp,
  drawCentred,
  drawReflection,
  drawSky,
  drawSprite,
  drawStars,
  fillCircle,
  fillShape,
  glow,
  makeSprite,
  makeStars,
  randomWindows,
  rgb,
  strokeLine,
} from '../draw.js';
import {
  ART_SCIENCE_BOX,
  BANK_BOX,
  DOMES_BOX,
  HOTEL_BOX,
  ROOF,
  TRUNK_BOX,
  drawCanopy,
  drawSkyway,
  paintArtScience,
  paintBank,
  paintDomes,
  paintHotel,
  paintTrunk,
} from '../landmarks/singapore.js';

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
// Supertrees, from the back to the front: place across the canvas and height.
// On wide screens they stand on the near bank, below the skyline, so they hide neither the hotel nor the Flyer.
// Phones have text there, so three small ones stand between the Flyer and the hotel.
const TREES = {
  wide: [
    [0.735, 92],
    [0.935, 88],
    [0.785, 122],
    [0.892, 116],
    [0.84, 142],
  ],
  narrow: [
    [0.25, 96],
    [0.408, 88],
    [0.33, 126],
  ],
};
// The two trees that the walkway joins, by their place in the lists above.
const SKYWAY = { wide: [2, 3], narrow: [0, 1] };
const WINDOWS = 60;
const SHOW_SECONDS = 6; // how long lasers and fireworks go on after a tap

/** A window's colour, from its random number. Below 0.45 it is dark, and a few are red. */
function windowColour(value) {
  if (value > 0.9) return 'rgba(255,120,130,.9)';
  return `rgba(255,${(210 + value * 40) | 0},${(150 + value * 80) | 0},${0.35 + value * 0.5})`;
}

export const scene = {
  init({ W, H, dpr, isNarrow }) {
    this.horizon = H * (isNarrow ? 0.46 : 0.7);
    this.scale = Math.min(W / 1400, H / 820) * 1.05 + 0.2;
    this.treeGlow ??= glow([170, 140, 255], 128);
    this.offices = [];
    let x = -10;
    while (x < W * 0.5) {
      const width = between(26, 58) * this.scale;
      const height = between(90, 300) * this.scale * (1 - (x / W) * 0.6) * (isNarrow ? 0.62 : 1);
      this.offices.push({ x, width, height, windows: randomWindows(WINDOWS), isSloped: Math.random() < 0.3 });
      x += width + between(2, 8) * this.scale;
    }
    this.stars = makeStars(90, W, this.horizon * 0.7);
    this.sparks ??= [];
    this.showUntil ??= 2.5;
    const isTablet = !isNarrow && W < 1000; // the text is wide there, so the hotel is a bit smaller
    this.hotelX = W * (isNarrow ? 0.72 : isTablet ? 0.665 : 0.655);
    this.hotelScale = this.scale * (isTablet ? 0.84 : 1);
    this.hotel = makeSprite(HOTEL_BOX, this.hotelScale, dpr, paintHotel);
    this.artScience = makeSprite(ART_SCIENCE_BOX, this.scale * 0.9, dpr, paintArtScience);
    this.domes = makeSprite(DOMES_BOX, this.scale, dpr, paintDomes);
    const layout = isNarrow ? 'narrow' : 'wide';
    this.skyway = SKYWAY[layout];
    this.gardenGround = isNarrow ? this.horizon : H - 58 * this.scale; // on top of the bank
    this.bank = makeSprite(BANK_BOX, this.scale, dpr, paintBank);
    this.trees = TREES[layout].map(([place, height], i) => {
      const size = (height / 100) * this.scale;
      return {
        x: W * place,
        size,
        hue: i * 24,
        trunk: makeSprite(TRUNK_BOX, size, dpr, paintTrunk),
      };
    });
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
    const { W, H, isNarrow, t } = stage;
    const isShowOn = t < this.showUntil;
    const { horizon, scale: s, hotelX } = this;
    drawSky(ctx, stage, this.horizon, SKY);
    drawStars(ctx, this.stars, [255, 255, 255], (phase) => 0.25 + 0.35 * Math.sin(t + phase));
    if (isShowOn) this.drawLasers(ctx, stage, hotelX);
    for (const office of this.offices) this.drawOffice(ctx, office);
    this.drawFlyer(ctx, stage, W * (isNarrow ? 0.118 : 0.877));
    drawSprite(ctx, this.hotel, hotelX, horizon);
    drawSprite(ctx, this.artScience, hotelX - 150 * s, horizon);
    if (isNarrow) this.drawGardens(ctx, stage);
    if (isShowOn && Math.random() < dt * 0.9)
      this.addFirework(between(W * 0.1, W * 0.9), between(this.horizon * 0.15, this.horizon * 0.5));
    this.drawSparks(ctx, dt);
    drawReflection(ctx, stage, this.horizon, 0.42, 'rgba(8,12,34,.45)');
    this.drawRipples(ctx, stage, hotelX);
    if (isNarrow) return;
    drawSprite(ctx, this.domes, W * 0.84, this.gardenGround);
    this.drawGardens(ctx, stage);
    drawSprite(ctx, this.bank, W * 0.84, H);
  },

  /** Lasers from the roof of Marina Bay Sands. */
  drawLasers(ctx, { W, t }, hotelX) {
    const s = this.scale;
    const roof = this.horizon - ROOF * this.hotelScale;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const angle = -Math.PI / 2 + Math.sin(t * 1.3 + i) * 1.1;
      const x = hotelX - 75 * s + i * 30 * s;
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

  /** The Singapore Flyer, turning, with a coloured light on each spoke. */
  drawFlyer(ctx, { t }, x) {
    const { horizon, scale: s } = this;
    const capsules = 28;
    const y = horizon - 104 * s;
    const radius = 75 * s;
    ctx.strokeStyle = 'rgba(126,142,206,.35)';
    ctx.lineWidth = 0.7;
    for (let i = 0; i < capsules * 2; i++) {
      const angle = (i / capsules) * Math.PI + t * 0.06;
      strokeLine(ctx, [
        [x + Math.cos(angle + 0.5) * 5 * s, y + Math.sin(angle + 0.5) * 5 * s],
        [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius],
      ]);
    }
    for (const [ring, width, colour] of [
      [radius, 2.2 * s, '#7583bd'],
      [radius * 0.945, 1 * s, '#5a68a2'],
    ]) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.arc(x, y, ring, 0, TAU);
      ctx.stroke();
    }
    for (let i = 0; i < capsules; i++) {
      const angle = (i / capsules) * TAU + t * 0.06;
      ctx.fillStyle = `hsl(${220 + 60 * Math.sin(i * 0.45 + t)},85%,78%)`;
      fillCircle(ctx, x + Math.cos(angle) * (radius + 3 * s), y + Math.sin(angle) * (radius + 3 * s), 2.4 * s);
    }
    ctx.strokeStyle = '#6673ac';
    ctx.lineWidth = 3 * s;
    strokeLine(ctx, [
      [x - 34 * s, horizon],
      [x, y],
      [x + 34 * s, horizon],
    ]);
    ctx.fillStyle = '#aab6e6';
    fillCircle(ctx, x, y, 5 * s);
  },

  /** Gardens by the Bay. The Supertrees change colour together, and glow more near the pointer. */
  drawGardens(ctx, { t, on, px }) {
    this.trees.forEach(({ x, size, hue, trunk }, i) => {
      const near = on ? clamp(1 - Math.abs(px - x) / 160, 0, 1) : 0;
      const colour = 248 + Math.sin(t * 0.35 + hue * 0.02) * 30 + hue * 0.15; // from blue to violet
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.3 + near * 0.6;
      drawCentred(ctx, this.treeGlow, x, this.gardenGround - 88 * size, 120 * size);
      ctx.restore();
      drawSprite(ctx, trunk, x, this.gardenGround);
      drawCanopy(ctx, x, this.gardenGround, size, colour, near);
      if (i === this.skyway[1]) {
        const [from, to] = this.skyway.map((tree) => this.trees[tree]);
        drawSkyway(ctx, from.x, to.x, this.gardenGround - 62 * from.size, this.scale);
      }
    });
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

  /** The hotel's lights on the water: short streaks that fade towards you. */
  drawRipples(ctx, { H, t }, hotelX) {
    const { horizon, scale: s } = this;
    const count = 34;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      const part = i / count;
      const tower = (i % 3) - 1;
      const y = horizon + 6 + part ** 1.3 * (H - horizon) * 0.8;
      const x = hotelX + tower * 95 * s + Math.sin(i * 7.3) * 26 * s + Math.sin(t * 0.9 + i) * 5 * s;
      const halfWidth = (6 + part * 20) * s * (0.7 + 0.3 * Math.sin(t * 1.6 + i * 2));
      ctx.strokeStyle = `rgba(255,214,160,${0.3 * (1 - part) ** 1.4})`;
      ctx.lineWidth = (1 + part * 1.4) * s;
      strokeLine(ctx, [
        [x - halfWidth, y],
        [x + halfWidth, y],
      ]);
    }
    ctx.restore();
  },
};
