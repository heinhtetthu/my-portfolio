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
  BALLOON_BOX,
  BURJ_AL_ARAB_BOX,
  BURJ_KHALIFA_BOX,
  CLOUD_BOX,
  EMIRATES_TOWERS_BOX,
  FRAME_BOX,
  MUSEUM_BOX,
  PALMS_BOX,
  TIMES,
  paintBalloon,
  paintBurjAlArab,
  paintBurjKhalifa,
  paintCity,
  paintCloud,
  paintDubaiFrame,
  paintEmiratesTowers,
  paintMuseumOfTheFuture,
  paintPalms,
} from '../landmarks/dubai.js';

// The sky goes from day to sunset to night while the sun moves from 0 to 1.
const SUNSET = 0.6;
const SKY_TOP = { day: [70, 140, 206], sunset: [50, 62, 134], night: [8, 12, 34] };
const SKY_MIDDLE = { day: [146, 196, 226], sunset: [214, 116, 120], night: [26, 26, 66] };
const SKY_LOW = { day: [250, 226, 186], sunset: [255, 190, 104], night: [70, 50, 92] };

// Where each landmark stands across the canvas, and its size. From the back to the front.
const LANDMARKS = [
  { box: EMIRATES_TOWERS_BOX, paint: paintEmiratesTowers, size: 0.6, wide: 0.628, narrow: 0.36 },
  { box: FRAME_BOX, paint: paintDubaiFrame, size: 0.92, wide: 0.799, narrow: 0.717 },
  { box: BURJ_KHALIFA_BOX, paint: paintBurjKhalifa, size: 0, wide: 0.708, narrow: 0.55 }, // as tall as the sky allows
  { box: MUSEUM_BOX, paint: paintMuseumOfTheFuture, size: 0.86, wide: 0.55, narrow: 0.17 },
  { box: BURJ_AL_ARAB_BOX, paint: paintBurjAlArab, size: 0.66, wide: 0.888, narrow: 0.86 },
];

// Place across and down the sky, for a wide canvas and for a phone, then size.
const BALLOONS = [
  {
    wide: [0.8, 0.3],
    narrow: [0.8, 0.42],
    size: 0.82,
    colours: [
      [214, 76, 56],
      [250, 206, 120],
      [240, 140, 62],
    ],
  },
  {
    wide: [0.575, 0.25],
    narrow: [0.2, 0.52],
    size: 1.12,
    colours: [
      [38, 112, 132],
      [246, 232, 206],
    ],
  },
  {
    wide: [0.935, 0.19],
    narrow: [0.33, 0.3],
    size: 0.56,
    colours: [
      [176, 60, 84],
      [250, 220, 170],
    ],
  },
];
const CLOUDS = [
  { x: 0.1, y: 0.3, size: 1.5, speed: 3 },
  { x: 0.52, y: 0.5, size: 1.25, speed: 5 },
  { x: 0.86, y: 0.42, size: 1.7, speed: 4 },
  { x: 0.7, y: 0.14, size: 1.1, speed: 2.4 },
  { x: 0.3, y: 0.66, size: 1.3, speed: 6 },
];
const BIRDS = [
  [0, 0],
  [-22, 9],
  [-44, 20],
  [20, 12],
  [41, 25],
  [-64, 34],
  [62, 40],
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
    this.sun ??= 0.5; // 0 is morning, 1 is night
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
    this.buildSky({ dpr });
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
    this.palms = paintAll(PALMS_BOX, s * 0.78, paintPalms);
    this.beacon = { x: W * (isNarrow ? 0.55 : 0.708), y: horizon - 1000 * burjScale };
  },

  buildSky({ dpr }) {
    const s = this.scale;
    const times = Object.entries(TIMES);
    this.clouds = CLOUDS.map((cloud, i) => ({
      ...cloud,
      pictures: times.map(([name]) => makeSprite(CLOUD_BOX, cloud.size * s, dpr, paintCloud(51 + i * 8, name))),
    }));
    this.balloons = BALLOONS.map((balloon) => ({
      ...balloon,
      pictures: times.map(([, time]) =>
        makeSprite(BALLOON_BOX, balloon.size * s, dpr, (ctx) => paintBalloon(balloon.colours)(ctx, time)),
      ),
    }));
  },

  drag(stage) {
    this.sun = clamp((stage.px / stage.W - 0.12) / 0.76, 0, 1);
  },

  draw(ctx, stage, dt) {
    const night = clamp((this.sun - 0.62) / 0.3, 0, 1);
    const gold = clamp(1 - Math.abs(this.sun - SUNSET) / 0.35, 0, 1);
    const sky = [
      [0, rgb(skyColour(SKY_TOP, this.sun))],
      [0.56, rgb(skyColour(SKY_MIDDLE, this.sun))],
      [1, rgb(skyColour(SKY_LOW, this.sun))],
    ];
    drawSky(ctx, stage, this.horizon, sky, 40);
    if (night > 0)
      drawStars(ctx, this.stars, [255, 246, 225], (phase) => night * (0.5 + 0.5 * Math.sin(stage.t * 1.5 + phase)));
    this.drawSun(ctx, stage, night, gold);
    this.drawClouds(ctx, stage, night);
    if (night > 0) this.drawBeams(ctx, stage, night);
    this.drawSkyline(ctx, stage, night);
    this.drawBalloons(ctx, stage, night);
    this.drawBirds(ctx, stage, night);
    DUNES.forEach((_, i) => {
      this.drawDune(ctx, stage, i, night, gold);
      if (i !== CAMEL_DUNE) return;
      if (!stage.isNarrow) {
        const x = stage.W * 0.945;
        this.drawAtThisTime(ctx, this.palms, x, this.duneY(i, x, stage) + 6, night);
      }
      this.drawCamels(ctx, stage, dt, night);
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

  /** Fade from the day picture to sunset, and from sunset to night. */
  drawAtThisTime(ctx, [byDay, atSunset, byNight], x, ground, night, alpha = 1) {
    const sunset = clamp((this.sun - 0.2) / (SUNSET - 0.2), 0, 1);
    ctx.globalAlpha = alpha;
    if (sunset < 1) drawSprite(ctx, byDay, x, ground);
    if (sunset > 0 && night < 1) {
      ctx.globalAlpha = alpha * sunset;
      drawSprite(ctx, atSunset, x, ground);
    }
    if (night > 0) {
      ctx.globalAlpha = alpha * night;
      drawSprite(ctx, byNight, x, ground);
    }
    ctx.globalAlpha = 1;
  },

  drawSkyline(ctx, { t }, night) {
    const ground = this.horizon + 14; // behind the first dune
    for (const { x, pictures } of this.buildings) this.drawAtThisTime(ctx, pictures, x, ground, night);
    if (night <= 0.05) return;
    const { x, y } = this.beacon;
    if (Math.sin(t * 4) > 0.2) {
      ctx.fillStyle = `rgba(255,80,80,${night})`;
      fillCircle(ctx, x, y + 14, 2.5);
    }
    // the light show on the Burj Khalifa: sparks that run up the tower
    const height = ground - y;
    for (let i = 0; i < 60; i++) {
      const part = (i * 0.618 + t * 0.05) % 1;
      const halfWidth = 0.06 * height * (1 - part) ** 1.15;
      const twinkle = Math.max(0, Math.sin(t * 5 + i * 2.4));
      ctx.fillStyle = `rgba(255,248,226,${night * twinkle})`;
      fillCircle(ctx, x + Math.sin(i * 12.9) * halfWidth, ground - part * height * 0.84, 1.3);
    }
  },

  /** Soft searchlights behind the skyline at night. */
  drawBeams(ctx, { t, H }, night) {
    const { x } = this.beacon;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {
      const angle = -Math.PI / 2 + (i - 1.5) * 0.36 + Math.sin(t * 0.4 + i * 1.7) * 0.16;
      const light = ctx.createLinearGradient(x, this.horizon, x + Math.cos(angle) * H * 0.7, this.horizon - H * 0.6);
      light.addColorStop(0, `rgba(150,170,255,${0.3 * night})`);
      light.addColorStop(1, 'rgba(150,170,255,0)');
      ctx.fillStyle = light;
      fillShape(ctx, [
        [x, this.horizon],
        [x + Math.cos(angle - 0.035) * H, this.horizon + Math.sin(angle - 0.035) * H],
        [x + Math.cos(angle + 0.035) * H, this.horizon + Math.sin(angle + 0.035) * H],
      ]);
    }
    ctx.restore();
  },

  /** Clouds drift slowly and come back on the left. */
  drawClouds(ctx, { W, t }, night) {
    for (const { x, y, size, speed, pictures } of this.clouds) {
      const reach = 150 * size * this.scale;
      const span = W + reach * 2;
      const place = ((x * span + t * speed) % span) - reach;
      this.drawAtThisTime(ctx, pictures, place, this.horizon * y + 30 * size * this.scale, night, 0.85 - night * 0.45);
    }
  },

  /** Balloons bob, and lean a little away from the pointer. */
  drawBalloons(ctx, { W, t, mx, isNarrow }, night) {
    this.balloons.forEach(({ wide, narrow, size, pictures }, i) => {
      const [across, down] = isNarrow ? narrow : wide;
      const x = W * across + Math.sin(t * 0.22 + i * 2) * 14 - (mx - 0.5) * 34 * size;
      const y = this.horizon * down + Math.sin(t * 0.5 + i * 1.9) * 7;
      this.drawAtThisTime(ctx, pictures, x, y + 36 * size * this.scale, night);
    });
  },

  /** A flock crosses the sky by day. */
  drawBirds(ctx, { W, t }, night) {
    if (night >= 1) return;
    const s = this.scale;
    const x = ((t * 26 + W * 0.42) % (W * 1.3)) - W * 0.1;
    const y = this.horizon * 0.42 + Math.sin(t * 0.3) * 16;
    ctx.strokeStyle = `rgba(62,36,48,${0.75 * (1 - night)})`;
    ctx.lineWidth = 1.5 * s;
    BIRDS.forEach(([dx, dy], i) => {
      const flap = Math.sin(t * 6 + i) * 3.4;
      const [birdX, birdY] = [x + dx * s, y + dy * s];
      ctx.beginPath();
      ctx.moveTo(birdX - 7 * s, birdY - flap * s);
      ctx.quadraticCurveTo(birdX - 3 * s, birdY - 3 * s, birdX, birdY);
      ctx.quadraticCurveTo(birdX + 3 * s, birdY - 3 * s, birdX + 7 * s, birdY - flap * s);
      ctx.stroke();
    });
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

  /** A dune has a sunny side, a shaded side that depends on where the sun is, and wind ripples. */
  drawDune(ctx, stage, i, night, gold) {
    const { W, H } = stage;
    const { colour } = DUNES[i];
    const atNight = [34 + i * 4, 28, 46];
    const shade = (tint, amount) => rgb(mix(mix(colour, tint, amount), atNight, night * 0.88));
    const ridge = [];
    for (let x = 0; x <= W + 10; x += 10) ridge.push([x, this.duneY(i, x, stage)]);
    const depth = (H - this.horizon) * 0.42;
    const top = Math.min(...ridge.map(([, y]) => y));
    const sand = ctx.createLinearGradient(0, top, 0, top + depth);
    sand.addColorStop(0, shade([255, 186, 104], 0.35 + gold * 0.35));
    sand.addColorStop(1, shade([128, 62, 44], 0.3));
    ctx.fillStyle = sand;
    fillShape(ctx, [[0, H], ...ridge, [W, H]]);

    // the side that falls away from the sun
    const sunX = W * (0.12 + 0.76 * this.sun);
    const shadow = ridge.map(([x, y], point) => {
      const [, nextY] = ridge[Math.min(point + 1, ridge.length - 1)];
      const slope = ((nextY - y) / 10) * clamp((x - sunX) / 200, -1, 1);
      return [x, y + clamp(slope * 700, 0, depth * 0.8)];
    });
    ctx.fillStyle = `rgba(92,38,44,${0.3 - night * 0.12})`;
    fillShape(ctx, [...ridge, ...shadow.toReversed()]);

    // ripples, closer together near the ridge
    ctx.lineWidth = 1;
    for (let row = 1; row <= 7; row++) {
      ctx.strokeStyle = `rgba(110,54,36,${(0.17 - row * 0.016) * (1 - night * 0.6)})`;
      const drop = row ** 1.45 * 6 * this.scale;
      strokeLine(
        ctx,
        ridge.map(([x, y]) => [x, y + drop + Math.sin(x * 0.035 + row * 1.3) * 2.2]),
      );
    }
    ctx.strokeStyle = `rgba(255,232,184,${0.6 * (1 - night)})`;
    ctx.lineWidth = 1.4;
    strokeLine(ctx, ridge);
  },

  drawCamels(ctx, stage, dt, night) {
    const s = this.scale;
    const colour = rgb(mix([96, 58, 40], [14, 12, 26], night));
    const blanket = rgb(mix([176, 44, 48], [48, 18, 38], night));
    for (const camel of this.camels) {
      camel.x += dt * 14 * s;
      if (camel.x > stage.W + 80 * s) camel.x = -80 * s;
      drawCamel(ctx, camel.x, this.duneY(CAMEL_DUNE, camel.x, stage), s * 0.9, stage.t + camel.phase, colour, blanket);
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
function drawCamel(ctx, x, y, s, time, colour, blanket) {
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
  // a woven blanket with tassels
  ctx.fillStyle = blanket;
  ctx.beginPath();
  ctx.ellipse(-2 * s, -7 * s, 11 * s, 9.6 * s, 0, Math.PI, TAU);
  ctx.lineTo(8 * s, 3 * s);
  ctx.lineTo(-12 * s, 3 * s);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,214,130,.7)';
  ctx.fillRect(-12.5 * s, -3 * s, 21 * s, 1.6 * s);
  ctx.fillStyle = colour;
  // neck and head
  ctx.lineWidth = 4.5 * s;
  ctx.beginPath();
  ctx.moveTo(17 * s, -2 * s);
  ctx.quadraticCurveTo(26 * s, -4 * s, 27 * s, -18 * s);
  ctx.stroke();
  fillEllipse(ctx, 31 * s, -19 * s, 6 * s, 3.4 * s, 0.2);
  ctx.restore();
}
