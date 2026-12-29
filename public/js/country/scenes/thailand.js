// Thailand: Yi Peng lanterns over the temple river. Tap to release a lantern.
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
} from '../draw.js';

const SKY = [
  [0, '#0e0a26'],
  [0.6, '#3d1638'],
  [1, '#b0563a'],
];
const SILHOUETTE = '#1e0d1e';
const RIM_LIGHT = 'rgba(240,180,90,.55)';
const PRANG_STEPS = 9;
const MAX_LANTERNS = 90;

/** size: 1 is close, 0.35 is far away. Far lanterns are smaller and rise slower. */
const makeLantern = (x, y, size) => ({ x, y, size, phase: between(0, TAU), speed: between(14, 30) });

export const scene = {
  init({ W, H, isNarrow }) {
    this.horizon = H * (isNarrow ? 0.48 : 0.7);
    this.scale = Math.min(W / 1400, H / 820) * 1.05 + 0.2;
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
    this.drawTemple(ctx, W * (isNarrow ? 0.62 : 0.68));
    this.drawHall(ctx, W * (isNarrow ? 0.16 : 0.3));
    ctx.fillStyle = '#160a17'; // river bank
    ctx.fillRect(0, horizon - 6, W, 10);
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

  /** Three towers in the style of Wat Arun. */
  drawTemple(ctx, x) {
    const s = this.scale;
    this.drawPrang(ctx, x - 150 * s, 190 * s, 34 * s);
    this.drawPrang(ctx, x + 150 * s, 190 * s, 34 * s);
    this.drawPrang(ctx, x, 330 * s, 62 * s);
  },

  drawPrang(ctx, x, height, halfWidth) {
    const ground = this.horizon;
    // each step of the outline: how far from the middle, and how high
    const steps = Array.from({ length: PRANG_STEPS + 1 }, (_, i) => {
      const part = i / PRANG_STEPS;
      return {
        out: halfWidth * (1 - part * 0.82) * (1 + 0.06 * Math.sin(i * 1.7)),
        y: ground - height * part * 0.86,
      };
    });
    const stepHeight = height * 0.04;
    ctx.beginPath();
    ctx.moveTo(x - halfWidth, ground);
    for (const { out, y } of steps) {
      ctx.lineTo(x - out, y);
      ctx.lineTo(x - out * 0.9, y - stepHeight);
    }
    ctx.quadraticCurveTo(x - halfWidth * 0.14, ground - height * 0.98, x, ground - height);
    ctx.quadraticCurveTo(x + halfWidth * 0.14, ground - height * 0.98, x + halfWidth * 0.18, ground - height * 0.9);
    for (const { out, y } of steps.toReversed()) {
      ctx.lineTo(x + out * 0.9, y - stepHeight);
      ctx.lineTo(x + out, y);
    }
    ctx.closePath();
    ctx.fillStyle = SILHOUETTE;
    ctx.fill();
    ctx.strokeStyle = RIM_LIGHT;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillRect(x - this.scale, ground - height * 1.12, 2 * this.scale, height * 0.14);
  },

  /** A temple hall with a three-tiered roof and curled roof ends. */
  drawHall(ctx, x) {
    const { horizon, scale: s } = this;
    const roofWidth = 120 * s;
    ctx.fillStyle = SILHOUETTE;
    ctx.strokeStyle = RIM_LIGHT;
    ctx.lineWidth = 1.5;
    for (let tier = 0; tier < 3; tier++) {
      const y = horizon - 40 * s - tier * 34 * s;
      const halfWidth = roofWidth - tier * 30 * s;
      fillShape(ctx, [
        [x - halfWidth, y + 30 * s],
        [x, y - 24 * s],
        [x + halfWidth, y + 30 * s],
      ]);
      ctx.beginPath();
      for (const side of [1, -1]) {
        const end = x + side * halfWidth;
        ctx.moveTo(end, y + 30 * s);
        ctx.quadraticCurveTo(end + side * 10 * s, y + 28 * s, end + side * 12 * s, y + 14 * s);
      }
      ctx.stroke();
    }
    ctx.fillRect(x - roofWidth * 0.8, horizon - 40 * s, roofWidth * 1.6, 44 * s);
    ctx.fillRect(x - 1, horizon - 150 * s, 2, 50 * s);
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
