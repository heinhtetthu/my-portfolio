// Dubai: desert at golden hour. Drag to move the sun.
import {
  TAU,
  between,
  clamp,
  drawCentred,
  drawSky,
  drawSprite,
  drawStars,
  fillCircle,
  fillEllipse,
  fillShape,
  glow,
  makeSprite,
  makeStars,
  mix,
  rgb,
  strokeLine,
} from '../draw.js';
import {
  BURJ_AL_ARAB_BOX,
  BURJ_KHALIFA_BOX,
  CAYAN_BOX,
  EMIRATES_TOWERS_BOX,
  MUSEUM_BOX,
  TIMES,
  paintBurjAlArab,
  paintBurjKhalifa,
  paintCayanTower,
  paintCity,
  paintEmiratesTowers,
  paintMuseumOfTheFuture,
} from '../landmarks/dubai.js';

// The sky goes from day to sunset to night while the sun moves from 0 to 1.
const SUNSET = 0.6;
const SKY_TOP = { day: [96, 150, 200], sunset: [58, 70, 118], night: [8, 12, 32] };
const SKY_LOW = { day: [236, 214, 180], sunset: [248, 168, 96], night: [44, 36, 66] };

// Where each landmark stands across the canvas, and its size. From the back to the front.
const LANDMARKS = [
  { box: EMIRATES_TOWERS_BOX, paint: paintEmiratesTowers, size: 0.6, wide: 0.628, narrow: 0.36 },
  { box: CAYAN_BOX, paint: paintCayanTower, size: 0.62, wide: 0.8, narrow: 0.74 },
  { box: BURJ_KHALIFA_BOX, paint: paintBurjKhalifa, size: 0, wide: 0.708, narrow: 0.55 }, // as tall as the sky allows
  { box: MUSEUM_BOX, paint: paintMuseumOfTheFuture, size: 0.86, wide: 0.55, narrow: 0.17 },
  { box: BURJ_AL_ARAB_BOX, paint: paintBurjAlArab, size: 0.66, wide: 0.888, narrow: 0.86 },
];

// From far to near. `base` is where a dune starts, from the horizon (0) to the bottom (1).
const DUNES = [
  { colour: [226, 186, 128], base: 0, lift: 12, height: 16, wave: 0.004, ripple: 0.011, parallax: 10 },
  { colour: [208, 150, 92], base: 0.38, lift: 0, height: 28, wave: 0.0032, ripple: 0.008, parallax: 24 },
  { colour: [178, 112, 70], base: 0.7, lift: 0, height: 34, wave: 0.0026, ripple: 0.006, parallax: 46 },
];
const CAMEL_DUNE = 1;

function skyColour({ day, sunset, night }, sun) {
  return sun < SUNSET ? mix(day, sunset, sun / SUNSET) : mix(sunset, night, (sun - SUNSET) / 0.4);
}

export const scene = {
  init({ W, H, dpr, isNarrow }) {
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
    this.buildSkyline({ W, dpr, isNarrow });
    const firstCamel = W * (isNarrow ? 0.5 : 0.62);
    this.camels = [0, 1, 2].map((i) => ({ x: firstCamel - i * 60 * this.scale, phase: i * 1.3 }));
  },

  /** Paint every building for day, sunset and night. */
  buildSkyline({ W, dpr, isNarrow }) {
    const { scale: s, horizon } = this;
    const burjScale = Math.min(horizon * 0.86, 560 * s) / 1000;
    const paintAll = (box, scale, paint) =>
      Object.values(TIMES).map((time) => makeSprite(box, scale, dpr, (ctx) => paint(ctx, time)));
    const cityLeft = W * (isNarrow ? 0 : 0.51);
    const cityWidth = (W - cityLeft) / s;
    this.buildings = [
      { x: cityLeft, pictures: paintAll([0, cityWidth, 230], s, (ctx, time) => paintCity(ctx, time, cityWidth)) },
      ...LANDMARKS.map(({ box, paint, size, wide, narrow }) => ({
        x: W * (isNarrow ? narrow : wide),
        pictures: paintAll(box, size * s || burjScale, paint),
      })),
    ];
    this.beacon = { x: W * (isNarrow ? 0.55 : 0.708), y: horizon - 1000 * burjScale };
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

  /** Fade from the day pictures to sunset, and from sunset to night. */
  drawSkyline(ctx, { t }, night) {
    const ground = this.horizon + 14; // behind the first dune
    const sunset = clamp((this.sun - 0.2) / (SUNSET - 0.2), 0, 1);
    for (const { x, pictures } of this.buildings) {
      const [byDay, atSunset, byNight] = pictures;
      if (sunset < 1) drawSprite(ctx, byDay, x, ground);
      if (sunset > 0 && night < 1) {
        ctx.globalAlpha = sunset;
        drawSprite(ctx, atSunset, x, ground);
      }
      if (night > 0) {
        ctx.globalAlpha = night;
        drawSprite(ctx, byNight, x, ground);
      }
      ctx.globalAlpha = 1;
    }
    if (night > 0.05 && Math.sin(t * 4) > 0.2) {
      ctx.fillStyle = `rgba(255,80,80,${night})`;
      fillCircle(ctx, this.beacon.x, this.beacon.y + 14, 2.5);
    }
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
