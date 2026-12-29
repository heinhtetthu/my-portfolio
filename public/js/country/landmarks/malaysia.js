// Kuala Lumpur's landmarks at dusk, drawn after photos. 1 unit is 1 metre, y goes up from the ground.
import { across, fillCircle, fillEllipse, fillShape, rgb, seededRandom, strokeLine, upwards } from '../draw.js';

const WARM_LIGHT = [255, 226, 166];

// ---------- Petronas Towers ----------
const TOWER_X = 53; // from the middle of the bridge to the middle of a tower
const BRIDGE_Y = 170;
// Where the bridge's legs meet the towers, just inside their edges.
const LEGS_X = 26;
const LEGS_Y = 112;

// The tower gets narrower in steps, from the ground up: [half width, top].
const PETRONAS_STEPS = [
  [29, 246],
  [27.5, 300],
  [23.5, 338],
  [18.5, 366],
  [13, 384],
];
const FLOOR = 4.2;

// The floor plan is an eight-pointed star with round bays between the points, so from the front you see
// narrow folds: [from, to, brightness], as parts of the width.
const FOLDS = [
  [0, 0.06, 0.34],
  [0.06, 0.17, 0.62],
  [0.17, 0.25, 0.44],
  [0.25, 0.4, 0.95],
  [0.4, 0.47, 0.6],
  [0.47, 0.62, 0.86],
  [0.62, 0.7, 0.42],
  [0.7, 0.84, 0.6],
  [0.84, 0.92, 0.3],
  [0.92, 1, 0.22],
];
const steel = (light) => rgb([44 + 178 * light, 60 + 172 * light, 72 + 168 * light].map(Math.round));

export const TWIN_TOWERS_BOX = [-112, 112, 456];

function paintPetronasTower(ctx, x, random) {
  let from = 0;
  for (const [halfWidth, top] of PETRONAS_STEPS) {
    const width = halfWidth * 2;
    const left = x - halfWidth;
    for (const [start, end, light] of FOLDS) {
      ctx.fillStyle = steel(light);
      ctx.fillRect(left + start * width, from, (end - start) * width + 0.3, top - from);
    }
    // each floor: a dark strip of windows, some lit, under a bright steel sunshade
    for (let y = from + 1; y < top - 2; y += FLOOR) {
      ctx.fillStyle = 'rgba(18,34,44,.62)';
      ctx.fillRect(left + 0.6, y, width - 1.2, 1.9);
      for (const [start, end, light] of FOLDS) {
        if (random() < 0.3) continue;
        ctx.fillStyle = rgb(WARM_LIGHT, 0.3 + light * 0.4 + random() * 0.25);
        ctx.fillRect(left + (start + 0.012) * width, y + 0.2, (end - start - 0.024) * width, 1.5);
      }
      ctx.fillStyle = 'rgba(240,248,250,.34)';
      ctx.fillRect(left - 0.5, y + 2.1, width + 1, 0.8);
    }
    // the ledge where the tower steps in, lit from below
    ctx.fillStyle = across(ctx, left, left + width, [
      [0, '#7f8f98'],
      [0.35, '#fff3d2'],
      [1, '#56676f'],
    ]);
    ctx.fillRect(left - 1, top - 1.6, width + 2, 2.2);
    from = top;
  }
  // the crown, the ring ball and the mast
  ctx.fillStyle = across(ctx, x - 9, x + 9, [
    [0, steel(0.4)],
    [0.35, steel(1)],
    [1, steel(0.25)],
  ]);
  fillShape(ctx, [
    [x - 8.5, 384],
    [x - 7, 396],
    [x - 3, 410],
    [x + 3, 410],
    [x + 7, 396],
    [x + 8.5, 384],
  ]);
  ctx.fillStyle = 'rgba(255,226,166,.75)';
  for (const [y, halfWidth] of [
    [388, 7.8],
    [393, 7],
    [398, 5.8],
    [403, 4.6],
  ])
    ctx.fillRect(x - halfWidth, y, halfWidth * 2, 1.3);
  ctx.fillStyle = across(ctx, x - 1.6, x + 1.6, [
    [0, '#8b9ba4'],
    [0.4, '#ffffff'],
    [1, '#6b7b84'],
  ]);
  fillShape(ctx, [
    [x - 1.6, 408],
    [x - 0.35, 452],
    [x + 0.35, 452],
    [x + 1.6, 408],
  ]);
  fillCircle(ctx, x, 414, 3.4);
}

export function paintTwinTowers(ctx) {
  const random = seededRandom(17);
  // the shorter round tower that leans on the outer side of each one
  for (const side of [-1, 1]) {
    const x = side * (TOWER_X + 33);
    ctx.fillStyle = across(ctx, x - 14, x + 14, [
      [0, steel(0.35)],
      [0.35, steel(0.72)],
      [1, steel(0.14)],
    ]);
    ctx.fillRect(x - 14, 0, 28, 176);
    for (let y = 1; y < 172; y += FLOOR) {
      ctx.fillStyle = 'rgba(16,30,40,.6)';
      ctx.fillRect(x - 13.5, y, 27, 1.9);
      ctx.fillStyle = rgb(WARM_LIGHT, 0.15 + random() * 0.4);
      ctx.fillRect(x - 13 + random() * 8, y + 0.2, 8 + random() * 10, 1.5);
    }
    ctx.fillStyle = '#d8d8c4';
    ctx.fillRect(x - 14.5, 175, 29, 1.8);
  }
  for (const side of [-1, 1]) paintPetronasTower(ctx, side * TOWER_X, random);
  // The legs run from under the middle of the bridge to a round joint on each tower. They are drawn over the towers,
  // so you can see them touch.
  for (const [width, colour] of [
    [3.4, '#5d717c'],
    [1.9, '#f2f7f6'],
  ]) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    strokeLine(ctx, [
      [-LEGS_X, LEGS_Y],
      [0, BRIDGE_Y - 2],
      [LEGS_X, LEGS_Y],
    ]);
  }
  for (const x of [-LEGS_X, LEGS_X]) {
    ctx.fillStyle = '#5d717c';
    fillCircle(ctx, x, LEGS_Y, 3.6);
    ctx.fillStyle = '#f2f7f6';
    fillCircle(ctx, x, LEGS_Y, 2.5);
  }

  // the bridge has two floors, and ends inside the towers
  const end = TOWER_X - 25;
  ctx.fillStyle = upwards(ctx, BRIDGE_Y - 1, BRIDGE_Y + 9, [
    [0, '#7d9099'],
    [1, '#e4ecee'],
  ]);
  ctx.fillRect(-end, BRIDGE_Y - 1, end * 2, 10);
  ctx.fillStyle = 'rgba(255,230,176,.95)';
  for (const y of [BRIDGE_Y + 0.8, BRIDGE_Y + 5])
    for (let x = -end + 1.4; x < end - 2; x += 4) ctx.fillRect(x, y, 3, 2.6);
}

// ---------- KL Tower ----------
export const KL_TOWER_BOX = [-46, 46, 424];

// The head's outline, from the neck up: [y, half width].
const HEAD = [
  [258, 8],
  [272, 13],
  [284, 20],
  [294, 27],
  [312, 28.5],
  [318, 25],
  [326, 18],
  [334, 11],
  [338, 8.5],
];
const HEAD_RINGS = [284, 291, 298, 305, 312]; // the open decks, with a dark strip of windows above each

const headHalfWidth = (y) => {
  const i = HEAD.findIndex(([top]) => top >= y);
  if (i <= 0) return HEAD[i ? HEAD.length - 1 : 0][1];
  const [y0, w0] = HEAD[i - 1];
  const [y1, w1] = HEAD[i];
  return w0 + ((w1 - w0) * (y - y0)) / (y1 - y0);
};

const concrete = (ctx, halfWidth) =>
  across(ctx, -halfWidth, halfWidth, [
    [0, '#9fa8a4'],
    [0.3, '#fbf4e4'],
    [0.62, '#c3c1b6'],
    [1, '#66716f'],
  ]);

export function paintKlTower(ctx) {
  // the round hall at the foot
  ctx.fillStyle = concrete(ctx, 40);
  fillShape(ctx, [
    [-40, 0],
    [-36, 11],
    [36, 11],
    [40, 0],
  ]);
  ctx.fillStyle = rgb(WARM_LIGHT, 0.9);
  for (let x = -34; x < 33; x += 6) ctx.fillRect(x, 3, 4, 4.5);

  // the shaft gets thinner on the way up, and has ribs
  const shaft = (y) => (y < 30 ? 15 - (y / 30) * 3.4 : 11.6 - ((y - 30) / 232) * 3.8);
  ctx.fillStyle = concrete(ctx, 12);
  fillShape(ctx, [
    [-15, 8],
    [-shaft(30), 30],
    [-shaft(262), 262],
    [shaft(262), 262],
    [shaft(30), 30],
    [15, 8],
  ]);
  ctx.lineWidth = 0.9;
  for (const part of [-0.72, -0.4, 0, 0.36, 0.7]) {
    ctx.strokeStyle = part < 0 ? 'rgba(90,96,92,.45)' : 'rgba(60,68,68,.5)';
    strokeLine(ctx, [
      [shaft(10) * part, 10],
      [shaft(262) * part, 262],
    ]);
  }
  // floodlights at the foot
  ctx.fillStyle = upwards(ctx, 8, 130, [
    [0, 'rgba(255,214,140,.55)'],
    [1, 'rgba(255,214,140,0)'],
  ]);
  fillShape(ctx, [
    [-15, 8],
    [-shaft(130), 130],
    [shaft(130), 130],
    [15, 8],
  ]);

  // the head
  ctx.fillStyle = concrete(ctx, 28);
  fillShape(ctx, [...HEAD.map(([y, w]) => [-w, y]), ...HEAD.toReversed().map(([y, w]) => [w, y])]);
  // the reddish cup under it, with its ribs
  ctx.fillStyle = across(ctx, -18, 18, [
    [0, '#a8604e'],
    [0.3, '#f0b195'],
    [1, '#6d3b34'],
  ]);
  fillShape(ctx, [
    [-8, 258],
    [-13, 272],
    [-19, 283],
    [19, 283],
    [13, 272],
    [8, 258],
  ]);
  ctx.strokeStyle = 'rgba(80,34,28,.5)';
  ctx.lineWidth = 0.7;
  for (let i = -4; i <= 4; i++)
    strokeLine(ctx, [
      [i * 1.8, 259],
      [i * 4.2, 283],
    ]);
  for (const y of HEAD_RINGS) {
    const w = headHalfWidth(y + 2);
    ctx.fillStyle = '#1d2f36';
    ctx.fillRect(-w + 1, y + 1.4, w * 2 - 2, 4.2);
    ctx.fillStyle = across(ctx, -w, w, [
      [0, 'rgba(255,205,120,.55)'],
      [0.35, 'rgba(255,238,190,1)'],
      [1, 'rgba(255,196,110,.4)'],
    ]);
    ctx.fillRect(-w + 1.4, y + 2.2, w * 2 - 2.8, 2.3);
    ctx.fillStyle = concrete(ctx, w);
    fillEllipse(ctx, 0, y + 0.6, w + 1.4, 1.5);
  }
  ctx.fillStyle = '#1d2f36';
  ctx.fillRect(-20, 321, 40, 2.6);
  ctx.fillRect(-13, 329, 26, 2.2);

  // the mast, in steps
  for (const [halfWidth, from, to] of [
    [5.6, 337, 350],
    [3.6, 350, 372],
    [2, 372, 398],
    [0.9, 398, 421],
  ]) {
    ctx.fillStyle = concrete(ctx, halfWidth);
    ctx.fillRect(-halfWidth, from, halfWidth * 2, to - from);
    ctx.fillStyle = '#c8553f';
    ctx.fillRect(-halfWidth, to - 5, halfWidth * 2, 3);
  }
  ctx.fillStyle = '#d9dcd2';
  for (const y of [344, 350, 357]) ctx.fillRect(-7, y, 14, 1.1);
}

// ---------- the rest of the city ----------
export const CITY_HEIGHT = 300;

/** A hazy strip of towers in the distance. */
export function paintCity(ctx, width) {
  const random = seededRandom(41);
  for (const [colour, side, low, high, light] of [
    ['#2c4d4c', '#25423f', 40, 100, 0.22],
    ['#1b3a3b', '#153030', 18, 66, 0.4],
  ]) {
    let x = 0;
    while (x < width) {
      const w = 18 + random() * 24;
      const h = low + random() * (high - low);
      const split = w * (0.5 + random() * 0.25);
      ctx.fillStyle = colour;
      ctx.fillRect(x, 0, w, h);
      if (random() < 0.35) ctx.fillRect(x + w * 0.2, h, w * 0.4, 7);
      ctx.fillStyle = side;
      ctx.fillRect(x + split, 0, w - split, h);
      for (let y = 5; y < h - 4; y += 6)
        for (let column = x + 2.4; column < x + w - 3; column += 4.6) {
          if (random() < 0.66) continue;
          ctx.fillStyle = rgb(WARM_LIGHT, light + random() * 0.35);
          ctx.fillRect(column, y, 2.2, 2.4);
        }
      x += w + 1 + random() * 14;
    }
  }
}
