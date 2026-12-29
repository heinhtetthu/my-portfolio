// Thai temples at night, lit by floodlights, drawn after photos. y goes up from the river bank.
import { across, fillCircle, fillEllipse, fillShape, mix, rgb, seededRandom, strokeLine, upwards } from '../draw.js';

const DEEP_SHADE = [74, 30, 44];
const STONE = [255, 216, 156];
const GOLD_LIGHT = [255, 226, 140];

// ---------- Wat Arun ----------
export const WAT_ARUN_BOX = [-190, 190, 352];

// The middle tower's outline: [height, half width]. Steep terraces first, then the slender prang.
const PRANG = [
  [0, 104],
  [14, 100],
  [15, 92],
  [44, 82],
  [45, 72],
  [78, 60],
  [79, 53],
  [108, 44],
  [109, 40],
  [132, 34],
  [150, 31],
  [152, 26],
  [180, 22.5],
  [214, 19.5],
  [250, 16],
  [280, 12],
  [300, 8],
  [312, 4.6],
];
// The four small ones at the corners, from the front you see them in pairs.
const SMALL_PRANG = [
  [0, 25],
  [10, 23],
  [11, 19],
  [30, 15],
  [31, 12.5],
  [54, 10],
  [55, 8.4],
  [86, 7.4],
  [106, 5.6],
  [118, 3.4],
  [124, 2],
];

const widthAt = (outline, y) => {
  const i = outline.findIndex(([height]) => height >= y);
  if (i <= 0) return outline[i ? outline.length - 1 : 0][1];
  const [y0, w0] = outline[i - 1];
  const [y1, w1] = outline[i];
  return y1 === y0 ? w1 : w0 + ((w1 - w0) * (y - y0)) / (y1 - y0);
};

// The corners fold back in steps, so the front is brightest in the middle: [from, to, light] as parts of the half width.
const CORNERS = [
  [-1, -0.86, 0.3],
  [-0.86, -0.7, 0.5],
  [-0.7, -0.5, 0.7],
  [-0.5, 0.42, 1],
  [0.42, 0.62, 0.62],
  [0.62, 0.8, 0.38],
  [0.8, 1, 0.18],
];

/** A stone tower, built up from thin courses. Ledges catch the light, the gaps under them are in the dark. */
function paintPrang(ctx, x, outline, course, random) {
  const top = outline.at(-1)[0];
  let index = 0;
  for (let y = 0; y < top; y += course, index++) {
    const ledge = index % 4; // 0 ledge, 1 its shadow, 2 and 3 the wall with its small figures
    const half = widthAt(outline, y) * (ledge === 0 ? (index % 12 ? 1.03 : 1.09) : ledge === 1 ? 0.965 : 0.985);
    // floodlights stand at the foot and on the terraces, so the light is strongest low down
    const flood = 1.02 + 0.2 * Math.cos((y / top) * 2.4);
    for (const [from, to, light] of CORNERS) {
      const shade = light * flood * [1.1, 0.6, 0.94, 0.86][ledge];
      ctx.fillStyle = rgb(mix(DEEP_SHADE, ledge === 0 ? [255, 238, 200] : STONE, Math.min(1, shade)));
      ctx.fillRect(x + from * half, y, (to - from) * half + 0.25, course + 0.25);
    }
    if (ledge < 2) continue;
    // porcelain flowers and figures
    const step = Math.max(2.2, half / 9);
    for (let place = -half + step * 0.6; place < half - step * 0.4; place += step) {
      const isLit = Math.abs(place) < half * 0.5;
      ctx.fillStyle = ledge === 2 ? `rgba(62,26,40,${isLit ? 0.42 : 0.5})` : `rgba(255,240,206,${isLit ? 0.4 : 0.12})`;
      ctx.fillRect(x + place, y + course * 0.1, step * 0.45, course * 0.8);
      if (random() < 0.12) {
        ctx.fillStyle = ['rgba(98,150,130,.6)', 'rgba(196,92,80,.6)'][random() < 0.5 ? 0 : 1];
        ctx.fillRect(x + place, y + course * 0.2, step * 0.5, course * 0.5);
      }
    }
  }
}

/** A dark doorway under a pointed golden gable. */
function paintNiche(ctx, x, y, w, h) {
  ctx.fillStyle = rgb(mix(DEEP_SHADE, STONE, 0.95));
  fillShape(ctx, [
    [x - w * 0.74, y],
    [x - w * 0.74, y + h * 0.62],
    [x, y + h * 1.42],
    [x + w * 0.74, y + h * 0.62],
    [x + w * 0.74, y],
  ]);
  ctx.fillStyle = '#3a1526';
  ctx.beginPath();
  ctx.moveTo(x - w * 0.42, y);
  ctx.lineTo(x - w * 0.42, y + h * 0.5);
  ctx.quadraticCurveTo(x - w * 0.3, y + h * 0.86, x, y + h);
  ctx.quadraticCurveTo(x + w * 0.3, y + h * 0.86, x + w * 0.42, y + h * 0.5);
  ctx.lineTo(x + w * 0.42, y);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,190,96,.75)';
  fillEllipse(ctx, x, y + h * 0.3, w * 0.2, h * 0.3);
}

/** The trident on top. */
function paintTrident(ctx, x, y, size) {
  ctx.strokeStyle = '#ffe7a8';
  ctx.lineCap = 'round';
  ctx.lineWidth = size * 0.09;
  strokeLine(ctx, [
    [x, y],
    [x, y + size * 1.6],
  ]);
  ctx.lineWidth = size * 0.055;
  for (const [low, width] of [
    [0.5, 0.24],
    [0.82, 0.17],
  ]) {
    ctx.beginPath();
    ctx.moveTo(x - size * width, y + size * (low + 0.42));
    ctx.quadraticCurveTo(x - size * width, y + size * low, x, y + size * low);
    ctx.quadraticCurveTo(x + size * width, y + size * low, x + size * width, y + size * (low + 0.42));
    ctx.stroke();
  }
}

export function paintWatArun(ctx) {
  const random = seededRandom(19);
  // the pair at the back is smaller and darker
  for (const side of [-1, 1]) {
    paintPrang(
      ctx,
      side * 118,
      SMALL_PRANG.map(([y, w]) => [y * 0.94, w * 0.9]),
      1.9,
      random,
    );
    paintTrident(ctx, side * 118, 115, 9);
  }
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = 'rgba(48,18,44,.42)';
  ctx.fillRect(-190, 0, 380, 352);
  ctx.globalCompositeOperation = 'source-over';

  paintPrang(ctx, 0, PRANG, 2.5, random);
  // the four small towers on the shoulders of the middle one: two show in front of it
  for (const side of [-1, 1]) {
    paintPrang(
      ctx,
      side * 38,
      SMALL_PRANG.map(([y, w]) => [109 + y * 0.42, w * 0.42]),
      1.7,
      random,
    );
    paintTrident(ctx, side * 38, 160, 5);
  }
  // the steep stairs up the middle, with white rails
  for (const [y0, y1, w0, w1] of [
    [0, 45, 13, 10],
    [45, 79, 9.5, 8],
    [79, 109, 7.5, 6],
  ]) {
    ctx.fillStyle = '#6d3f42';
    fillShape(ctx, [
      [-w0, y0],
      [-w1, y1],
      [w1, y1],
      [w0, y0],
    ]);
    ctx.fillStyle = 'rgba(255,226,176,.62)';
    for (let y = y0 + 1; y < y1; y += 2.3) {
      const half = w0 + ((w1 - w0) * (y - y0)) / (y1 - y0) - 1.4;
      ctx.fillRect(-half, y, half * 2, 0.9);
    }
    ctx.strokeStyle = '#fff0cd';
    ctx.lineWidth = 1.5;
    for (const side of [-1, 1])
      strokeLine(ctx, [
        [side * w0, y0],
        [side * w1, y1],
      ]);
  }
  paintNiche(ctx, 0, 110, 17, 24);
  for (const side of [-1, 1]) {
    paintNiche(ctx, side * 21, 110, 8, 14);
    paintNiche(ctx, side * 56, 45, 10, 16);
    paintNiche(ctx, side * 72, 15, 11, 16);
  }
  paintNiche(ctx, 0, 182, 9, 15);
  paintTrident(ctx, 0, 311, 20);

  for (const side of [-1, 1]) {
    paintPrang(ctx, side * 155, SMALL_PRANG, 2, random);
    paintNiche(ctx, side * 155, 31, 7, 12);
    paintTrident(ctx, side * 155, 122, 10);
  }
}

// ---------- the temple hall ----------
export const HALL_BOX = [-118, 118, 176];

/** The gable end of a temple hall: three roofs, one behind the other, each with golden edges and curled tips. */
export function paintHall(ctx) {
  // the steps and the platform
  for (const [half, y, height, colour] of [
    [112, 0, 7, '#8d6655'],
    [104, 7, 6, '#c39a76'],
    [98, 13, 4, '#e8c899'],
  ]) {
    ctx.fillStyle = across(ctx, -half, half, [
      [0, '#5a3038'],
      [0.35, colour],
      [1, '#3f1e2e'],
    ]);
    ctx.fillRect(-half, y, half * 2, height);
  }
  // white walls
  ctx.fillStyle = across(ctx, -84, 84, [
    [0, '#a88274'],
    [0.4, '#f7e2bf'],
    [1, '#6d4550'],
  ]);
  ctx.fillRect(-84, 17, 168, 46);
  // roofs, from the widest and lowest to the highest
  const roof = (half, foot, peak, isFront) => {
    const slope = (side) => {
      ctx.beginPath();
      ctx.moveTo(0, peak);
      ctx.quadraticCurveTo(side * half * 0.4, foot + (peak - foot) * 0.36, side * half, foot);
    };
    for (const side of [-1, 1]) {
      slope(side);
      ctx.lineTo(side * (half - 7), foot - 5);
      ctx.lineTo(0, foot - 5);
      ctx.closePath();
      ctx.save();
      ctx.clip();
      const [near, far] = side < 0 ? ['#d2622c', '#8d3420'] : ['#9c3c22', '#551c1e'];
      ctx.fillStyle = upwards(ctx, foot, peak, [
        [0, near],
        [1, far],
      ]);
      ctx.fillRect(-half, foot - 6, half * 2, peak - foot + 8);
      // rows of tiles, and the green border
      ctx.strokeStyle = 'rgba(255,190,120,.24)';
      ctx.lineWidth = 0.7;
      for (let y = foot; y < peak; y += 2.8)
        strokeLine(ctx, [
          [-half, y],
          [half, y],
        ]);
      slope(side);
      ctx.strokeStyle = '#2f6b4c';
      ctx.lineWidth = 11;
      ctx.stroke();
      ctx.restore();
    }
    for (const side of [-1, 1]) {
      slope(side);
      ctx.strokeStyle = side < 0 ? '#ffdc84' : '#d79a45';
      ctx.lineWidth = 2.8;
      ctx.stroke();
      // the curled tip
      ctx.beginPath();
      ctx.moveTo(side * half, foot);
      ctx.quadraticCurveTo(side * (half + 7), foot - 1, side * (half + 7), foot + 9);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    // the horn on the ridge
    ctx.strokeStyle = '#ffe49a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, peak - 1);
    ctx.quadraticCurveTo(-5, peak + 7, 0, peak + (isFront ? 14 : 18));
    ctx.stroke();
  };
  roof(106, 56, 104, false);
  roof(86, 74, 134, false);
  roof(64, 92, 152, false);

  // the porch in front: columns, a golden gable and lit doors
  ctx.fillStyle = '#4a1c26';
  ctx.fillRect(-52, 17, 104, 48);
  for (const [x, half, height] of [
    [-24, 7, 28],
    [0, 9, 34],
    [24, 7, 28],
  ]) {
    ctx.fillStyle = upwards(ctx, 17, 17 + height, [
      [0, '#ffd27a'],
      [1, '#c9702f'],
    ]);
    ctx.fillRect(x - half, 17, half * 2, height);
    ctx.strokeStyle = '#ffe8ac';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(x - half, 17, half * 2, height);
    ctx.fillStyle = '#ffe08e';
    fillShape(ctx, [
      [x - half - 2, 17 + height],
      [x, 25 + height],
      [x + half + 2, 17 + height],
    ]);
  }
  for (const x of [-49, -36, -12.5, 12.5, 36, 49]) {
    ctx.fillStyle = across(ctx, x - 3, x + 3, [
      [0, '#c79c78'],
      [0.35, '#fff3d6'],
      [1, '#8b5c55'],
    ]);
    ctx.fillRect(x - 2.7, 17, 5.4, 46);
    ctx.fillStyle = '#f0bd5c';
    ctx.fillRect(x - 3.7, 58, 7.4, 3);
    ctx.fillRect(x - 3.7, 17, 7.4, 2.4);
  }
  ctx.fillStyle = '#e8b04e';
  ctx.fillRect(-56, 62, 112, 4);
  roof(62, 66, 124, true);
  const gable = ctx.createRadialGradient(0, 78, 2, 0, 82, 44);
  gable.addColorStop(0, rgb(GOLD_LIGHT));
  gable.addColorStop(1, '#a9632a');
  ctx.fillStyle = gable;
  ctx.beginPath();
  ctx.moveTo(-43, 66);
  ctx.quadraticCurveTo(-15, 84, 0, 111);
  ctx.quadraticCurveTo(15, 84, 43, 66);
  ctx.fill();
  // carved curls
  ctx.strokeStyle = 'rgba(112,40,30,.6)';
  ctx.lineWidth = 0.9;
  for (const [x, y, radius] of [
    [0, 84, 7],
    [-12, 74, 5],
    [12, 74, 5],
    [-24, 71, 3.6],
    [24, 71, 3.6],
    [0, 98, 3.4],
  ]) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0.4, 5.6);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.45, 3, 8);
    ctx.stroke();
  }
}

// ---------- the golden chedi ----------
export const CHEDI_BOX = [-66, 66, 246];

/** A golden bell on round rings, with a long ringed spire. Round, so it has one soft highlight. */
export function paintChedi(ctx) {
  const gold = (half) =>
    across(ctx, -half, half, [
      [0, '#8a4d22'],
      [0.18, '#d99a3c'],
      [0.36, '#fff0b4'],
      [0.52, '#eeb24c'],
      [0.8, '#8f4f24'],
      [1, '#4d2320'],
    ]);
  const ring = (y, half, height) => {
    ctx.fillStyle = gold(half);
    ctx.beginPath();
    ctx.moveTo(-half, y);
    ctx.quadraticCurveTo(-half - 2, y + height / 2, -half, y + height);
    ctx.lineTo(half, y + height);
    ctx.quadraticCurveTo(half + 2, y + height / 2, half, y);
    ctx.fill();
    ctx.fillStyle = 'rgba(70,26,24,.55)';
    ctx.fillRect(-half, y - 0.7, half * 2, 1.4);
  };
  // the square base with folded corners
  for (const [half, y, height] of [
    [62, 0, 10],
    [56, 10, 8],
    [58, 18, 3],
    [50, 21, 12],
    [52, 33, 3],
  ]) {
    ctx.fillStyle = gold(half);
    ctx.fillRect(-half, y, half * 2, height);
    ctx.fillStyle = 'rgba(60,22,24,.4)';
    for (const part of [-0.86, -0.7, 0.62, 0.78, 0.9]) ctx.fillRect(half * part, y, 1.2, height);
    ctx.fillRect(-half, y, half * 2, 1);
  }
  ring(36, 46, 8);
  ring(44, 42, 7);
  ring(51, 38, 7);
  ring(58, 35, 5);
  // the bell
  ctx.fillStyle = gold(33);
  ctx.beginPath();
  ctx.moveTo(-33, 63);
  ctx.bezierCurveTo(-26, 72, -25, 96, -20, 106);
  ctx.quadraticCurveTo(-14, 116, 0, 116);
  ctx.quadraticCurveTo(14, 116, 20, 106);
  ctx.bezierCurveTo(25, 96, 26, 72, 33, 63);
  ctx.fill();
  ctx.strokeStyle = 'rgba(110,52,28,.6)';
  ctx.lineWidth = 1.2;
  for (const [y, half] of [
    [72, 28],
    [75, 27],
  ])
    strokeLine(ctx, [
      [-half, y],
      [half, y],
    ]);
  // the square box, then rings that get smaller, then the needle
  ctx.fillStyle = gold(13);
  ctx.fillRect(-13, 115, 26, 9);
  ctx.fillRect(-15, 123, 30, 2.4);
  for (let i = 0; i < 17; i++) ring(126 + i * 3.9, 11.5 - i * 0.56, 3.2);
  ctx.fillStyle = gold(3);
  fillShape(ctx, [
    [-2.4, 192],
    [-0.4, 240],
    [0.4, 240],
    [2.4, 192],
  ]);
  ctx.fillStyle = '#fff4c6';
  fillCircle(ctx, 0, 226, 2);
  fillCircle(ctx, 0, 240, 1.5);
}

// ---------- the river bank ----------
export const BANK_HEIGHT = 40;

/** Trees, a low white wall and lamps along the water. */
export function paintBank(ctx, width) {
  const random = seededRandom(37);
  // each crown is a cluster of small leaves, a little lighter where the lamps reach it
  for (let x = 0; x < width; x += 13 + random() * 16) {
    const height = random() < 0.2 ? 17 : 7 + random() * 5;
    for (let i = 0; i < 34; i++) {
      const y = 4 + random() * height;
      const spread = 13 * Math.sqrt(1 - ((y - 4) / (height + 5)) ** 2);
      ctx.fillStyle = ['#1c0d1f', '#26132a', '#321a2c', '#43242e'][Math.floor(random() * (y < 9 ? 4 : 3))];
      fillEllipse(ctx, x + (random() * 2 - 1) * spread, y, 1.6 + random() * 2, 1.3 + random() * 1.5);
    }
  }
  ctx.fillStyle = '#160a17';
  ctx.fillRect(0, 0, width, 5);
  ctx.fillStyle = '#7a4a48';
  ctx.fillRect(0, 4.4, width, 1.2);
  for (let x = 8; x < width; x += 26) {
    const light = ctx.createRadialGradient(x, 8, 0, x, 8, 9);
    light.addColorStop(0, 'rgba(255,214,140,.75)');
    light.addColorStop(0.3, 'rgba(255,180,96,.22)');
    light.addColorStop(1, 'rgba(255,180,96,0)');
    ctx.fillStyle = light;
    fillCircle(ctx, x, 8, 9);
    ctx.fillStyle = '#fff0c4';
    fillCircle(ctx, x, 8, 0.9);
  }
}
