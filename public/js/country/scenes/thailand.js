// Thailand: Yi Peng lanterns over the temple river. Tap to release a lantern.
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
  fillEllipse,
  glow,
  makeSprite,
  makeStars,
} from '../draw.js';
import {
  BANK_HEIGHT,
  CHEDI_BOX,
  HALL_BOX,
  WAT_ARUN_BOX,
  paintBank,
  paintChedi,
  paintHall,
  paintWatArun,
} from '../landmarks/thailand.js';

const SKY = [
  [0, '#0e0a26'],
  [0.6, '#3d1638'],
  [1, '#b0563a'],
];
const MAX_LANTERNS = 90;

/** size: 1 is close, 0.35 is far away. Far lanterns are smaller and rise slower. */
const makeLantern = (x, y, size) => ({ x, y, size, phase: between(0, TAU), speed: between(14, 30) });

export const scene = {
  init({ W, H, dpr, isNarrow }) {
    this.horizon = H * (isNarrow ? 0.48 : 0.7);
    this.scale = Math.min(W / 1400, H / 820) * 1.05 + 0.2;
    const s = this.scale;
    // from the back to the front
    this.landmarks = [
      { x: W * (isNarrow ? 0.88 : 0.94), sprite: makeSprite(CHEDI_BOX, s * (isNarrow ? 0.72 : 0.8), dpr, paintChedi) },
      { x: W * (isNarrow ? 0.17 : 0.862), sprite: makeSprite(HALL_BOX, s * (isNarrow ? 0.8 : 0.78), dpr, paintHall) },
      { x: W * (isNarrow ? 0.56 : 0.665), sprite: makeSprite(WAT_ARUN_BOX, s, dpr, paintWatArun) },
    ];
    this.bank = makeSprite([0, W / s, BANK_HEIGHT], s, dpr, (ctx) => paintBank(ctx, W / s));
    this.moonGlow ??= glow([255, 230, 190], 200);
    this.flameGlow ??= glow([255, 190, 90], 128);
    this.lanterns ??= Array.from({ length: isNarrow ? 10 : 18 }, () =>
      makeLantern(between(0, W), between(H * 0.05, this.horizon), between(0.35, 0.9)),
    );
    this.krathongs = Array.from({ length: 5 }, () => ({
      x: between(0, W),
      y: this.horizon + between(0.25, 0.85) * (H - this.horizon),
      speed: between(6, 14),
    }));
    this.stars = makeStars(100, W, this.horizon * 0.8);
    this.nextLantern = 0; // seconds
  },

  tap({ px, py }) {
    for (let i = 0; i < 3; i++)
      this.lanterns.push(makeLantern(px + between(-30, 30), py + between(-10, 20), between(0.8, 1.1)));
  },

  draw(ctx, stage, dt) {
    const { W, H, isNarrow, t } = stage;
    const { horizon } = this;
    drawSky(ctx, stage, horizon, SKY, 4);
    drawStars(ctx, this.stars, [255, 240, 220], (phase) => 0.3 + 0.3 * Math.sin(t * 1.2 + phase));
    this.drawMoon(ctx, W * 0.2, H * 0.18);
    for (const { x, sprite } of this.landmarks) drawSprite(ctx, sprite, x, horizon - 2);
    drawSprite(ctx, this.bank, 0, horizon + 2);
    drawReflection(ctx, stage, horizon, 0.4, 'rgba(30,10,30,.4)');
    for (const krathong of this.krathongs) {
      krathong.x += krathong.speed * dt;
      if (krathong.x > W + 40) krathong.x = -40;
      this.drawKrathong(ctx, stage, krathong);
    }
    this.moveLanterns(stage, dt);
    for (const lantern of this.lanterns) this.drawLantern(ctx, stage, lantern);
    this.lanterns = this.lanterns.slice(-MAX_LANTERNS);
  },

  drawMoon(ctx, x, y) {
    drawCentred(ctx, this.moonGlow, x, y, 180 * this.scale);
    ctx.fillStyle = '#fff1d8';
    fillCircle(ctx, x, y, 26 * this.scale);
  },

  /** A floating basket with flowers and a candle. */
  drawKrathong(ctx, { t }, { x, y: restingY }) {
    const y = restingY + Math.sin(t * 2 + x * 0.03) * 2;
    drawCentred(ctx, this.flameGlow, x, y - 8, 80);
    ctx.fillStyle = '#2f6b3a';
    fillEllipse(ctx, x, y, 20, 6);
    ctx.fillStyle = '#e3a3b8';
    for (let petal = -2; petal <= 2; petal++) fillEllipse(ctx, x + petal * 6, y - 5, 4, 7, petal * 0.3);
    ctx.fillStyle = '#fff3c0';
    ctx.fillRect(x - 1, y - 16, 2, 8);
    ctx.fillStyle = '#ffb347';
    fillEllipse(ctx, x, y - 19 + Math.sin(t * 12 + x) * 0.6, 2, 3.5);
  },

  /** Lanterns rise and sway. A new one starts below the canvas every second or two. */
  moveLanterns({ W, H }, dt) {
    this.nextLantern -= dt;
    if (this.nextLantern < 0) {
      this.nextLantern = between(0.9, 1.8);
      this.lanterns.push(makeLantern(between(0, W), H + 20, between(0.35, 0.9)));
    }
    for (const lantern of this.lanterns) {
      lantern.phase += dt;
      lantern.y -= lantern.speed * dt * lantern.size;
      lantern.x += Math.sin(lantern.phase * 0.8) * 8 * dt + 4 * dt;
    }
    this.lanterns = this.lanterns.filter(({ y }) => y >= -40);
  },

  drawLantern(ctx, { H }, { x, y, size, phase }) {
    const s = size * this.scale * 1.1;
    const flicker = 0.85 + 0.15 * Math.sin(phase * 9);
    ctx.globalAlpha = clamp(y / (H * 0.25), 0, 1); // fades out near the top
    ctx.drawImage(this.flameGlow, x - 34 * s, y - 30 * s, 68 * s, 68 * s);
    const paper = ctx.createLinearGradient(0, y - 16 * s, 0, y + 14 * s);
    paper.addColorStop(0, `rgba(255,${(200 * flicker) | 0},120,1)`);
    paper.addColorStop(1, 'rgba(230,90,40,1)');
    ctx.fillStyle = paper;
    ctx.beginPath();
    ctx.moveTo(x - 11 * s, y - 16 * s);
    ctx.quadraticCurveTo(x, y - 20 * s, x + 11 * s, y - 16 * s);
    ctx.lineTo(x + 8 * s, y + 12 * s);
    ctx.lineTo(x - 8 * s, y + 12 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff6c8';
    fillCircle(ctx, x, y + 10 * s, 2.2 * s);
    ctx.globalAlpha = 1;
  },
};
