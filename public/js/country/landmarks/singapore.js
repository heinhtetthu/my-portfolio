// Singapore's landmarks at night, drawn after photos. y goes up from the waterline.
import { TAU, across, fillCircle, fillEllipse, fillShape, rgb, seededRandom, strokeLine, upwards } from '../draw.js';

const WARM_LIGHT = [255, 222, 164];

// ---------- Marina Bay Sands ----------
export const ROOF = 226; // where the SkyPark lies
export const HOTEL_BOX = [-206, 176, 262];

// Each tower is two slabs that lean together: [left foot, right foot, left top, right top], and the foot of the second slab.
const HOTEL_TOWERS = [
  { front: [-124, -74, -120, -66], foot: -54 },
  { front: [-30, 21, -27, 29], foot: 41 },
  { front: [64, 117, 67, 124], foot: 136 },
];
const FLOORS = 48;

/** The slabs curve: they are straight at the top and swing out to the foot. */
const lean = (foot, top, part) => top + (foot - top) * (1 - part) ** 2.2;

export function paintHotel(ctx) {
  const random = seededRandom(29);
  const floorHeight = (ROOF - 14) / FLOORS;
  for (const { front, foot } of HOTEL_TOWERS) {
    const [leftFoot, rightFoot, leftTop, rightTop] = front;
    for (let floor = 0; floor < FLOORS; floor++) {
      const part = floor / FLOORS;
      const y = 14 + floor * floorHeight;
      const left = lean(leftFoot, leftTop, part);
      const right = lean(rightFoot, rightTop, part);
      // the second slab, seen from its narrow side, with the glass hall between the two
      const back = lean(foot, rightTop + 7, part);
      if (part < 0.62) {
        ctx.fillStyle = `rgba(255,206,140,${0.5 - part * 0.6})`;
        ctx.fillRect(right, y, back - right, floorHeight + 0.4);
      }
      ctx.fillStyle = '#39436f';
      ctx.fillRect(Math.max(right, back - 9), y, 9, floorHeight + 0.4);
      ctx.fillStyle = '#59659a';
      ctx.fillRect(back - 1.6, y, 1.6, floorHeight + 0.4);

      // the front: a curved sheet of glass
      ctx.fillStyle = across(ctx, left, right, [
        [0, '#5b6aa4'],
        [0.12, '#36416f'],
        [0.65, '#28315a'],
        [1, '#1d2448'],
      ]);
      ctx.fillRect(left, y, right - left, floorHeight + 0.4);
      ctx.fillStyle = 'rgba(160,176,226,.4)';
      ctx.fillRect(left, y, right - left, 0.7);
      // 14 rooms on each floor
      const room = (right - left) / 14;
      for (let i = 0; i < 14; i++) {
        const value = random();
        if (value < 0.42) continue;
        ctx.fillStyle = value > 0.975 ? 'rgba(190,214,255,.7)' : rgb(WARM_LIGHT, 0.2 + (value - 0.4) * 1.15);
        ctx.fillRect(left + i * room + 0.5, y + 1.2, room - 1, floorHeight - 1.9);
      }
    }
    // the fins that run the full height
    ctx.strokeStyle = 'rgba(14,18,44,.55)';
    ctx.lineWidth = 0.8;
    for (let i = 2; i < 14; i += 2) {
      const line = [];
      for (let part = 0; part <= 1; part += 0.1) {
        const left = lean(leftFoot, leftTop, part);
        line.push([left + ((lean(rightFoot, rightTop, part) - left) * i) / 14, 14 + part * (ROOF - 14)]);
      }
      strokeLine(ctx, line);
    }
    // the lit crown under the SkyPark
    ctx.fillStyle = 'rgba(255,232,190,.75)';
    ctx.fillRect(leftTop + 1, ROOF - 4, rightTop - leftTop + 5, 2.6);
  }

  // The SkyPark: a long ship, with its bow far out over the left tower.
  const traceHull = () => {
    ctx.beginPath();
    ctx.moveTo(-200, ROOF + 12);
    ctx.quadraticCurveTo(-60, ROOF + 17, 150, ROOF + 13);
    ctx.quadraticCurveTo(160, ROOF + 11, 154, ROOF + 4);
    ctx.quadraticCurveTo(146, ROOF - 3, 126, ROOF - 3);
    ctx.lineTo(-118, ROOF - 3);
    ctx.quadraticCurveTo(-168, ROOF - 2, -200, ROOF + 12);
  };
  ctx.fillStyle = upwards(ctx, ROOF - 3, ROOF + 15, [
    [0, '#c9b9b4'],
    [0.45, '#8088b4'],
    [1, '#4a5488'],
  ]);
  traceHull();
  ctx.fill();
  ctx.save();
  traceHull();
  ctx.clip();
  ctx.fillStyle = 'rgba(20,26,58,.35)';
  for (let x = -196; x < 156; x += 7) ctx.fillRect(x, ROOF - 4, 0.8, 13);
  ctx.restore();
  // the deck: a line of light, the pool, palm trees and the restaurants
  ctx.strokeStyle = 'rgba(255,236,200,.95)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-199, ROOF + 12.4);
  ctx.quadraticCurveTo(-60, ROOF + 17.4, 151, ROOF + 13.4);
  ctx.stroke();
  ctx.fillStyle = 'rgba(120,214,255,.9)';
  ctx.fillRect(-64, ROOF + 15.2, 118, 1.5);
  ctx.fillStyle = '#525c92';
  ctx.fillRect(-116, ROOF + 14, 34, 7);
  ctx.fillRect(74, ROOF + 13.6, 44, 9);
  ctx.fillRect(86, ROOF + 22, 20, 5);
  ctx.fillStyle = 'rgba(255,226,170,.9)';
  ctx.fillRect(-114, ROOF + 16, 30, 2);
  ctx.fillRect(76, ROOF + 16, 40, 2.4);
  for (let x = -150; x < 142; x += 6 + random() * 5) {
    const height = 5 + random() * 4;
    ctx.strokeStyle = ctx.fillStyle = '#2d5a55';
    ctx.lineWidth = 0.8;
    strokeLine(ctx, [
      [x, ROOF + 14],
      [x, ROOF + 14 + height],
    ]);
    fillEllipse(ctx, x, ROOF + 14.5 + height, 3.2, 1.9);
  }

  // the mall at the waterfront, with its curved glass roofs
  for (const [x, halfWidth, height] of [
    [-92, 62, 24],
    [96, 74, 23],
    [2, 58, 30],
  ]) {
    ctx.fillStyle = upwards(ctx, 0, height, [
      [0, 'rgba(255,214,150,.95)'],
      [0.55, 'rgba(206,150,120,.95)'],
      [1, '#59608f'],
    ]);
    ctx.beginPath();
    ctx.moveTo(x - halfWidth, 0);
    ctx.lineTo(x - halfWidth, height * 0.55);
    ctx.quadraticCurveTo(x, height * 1.5, x + halfWidth, height * 0.55);
    ctx.lineTo(x + halfWidth, 0);
    ctx.fill();
    ctx.fillStyle = 'rgba(38,36,74,.6)';
    for (let rib = x - halfWidth + 4; rib < x + halfWidth; rib += 6) ctx.fillRect(rib, 0, 1.3, height * 0.72);
    ctx.fillRect(x - halfWidth, height * 0.32, halfWidth * 2, 1.4);
  }
  ctx.fillStyle = '#191f42';
  ctx.fillRect(-176, 0, 350, 3.4);
}

// ---------- ArtScience Museum ----------
export const ART_SCIENCE_BOX = [-42, 42, 52];

/** A white lotus: ten fingers that open from one middle, lit from below. */
export function paintArtScience(ctx) {
  const finger = (tipX, tipY, width, light) => {
    const side = Math.sign(tipX) || 1;
    ctx.fillStyle = upwards(ctx, 2, tipY, [
      [0, rgb([255, 226, 190].map((value) => Math.round(value * light)))],
      [1, rgb([176, 184, 224].map((value) => Math.round(value * light)))],
    ]);
    ctx.beginPath();
    ctx.moveTo(-3 * side, 4);
    ctx.quadraticCurveTo(tipX * 0.35 - width * 0.2 * side, tipY * 0.45, tipX - width * side, tipY);
    ctx.lineTo(tipX, tipY - 3);
    ctx.quadraticCurveTo(tipX * 0.85, tipY * 0.2, 5 * side, 3);
    ctx.fill();
    // the skylight at the tip
    ctx.fillStyle = rgb([44, 52, 96]);
    fillEllipse(ctx, tipX - (width / 2) * side, tipY - 1.4, width / 2, 1.8, -0.22 * side);
  };
  for (const [x, y, width] of [
    [-16, 46, 11],
    [15, 48, 11],
    [4, 44, 9],
  ])
    finger(x, y, width, 0.62);
  for (const [x, y, width] of [
    [-38, 30, 13],
    [38, 33, 13],
    [-28, 39, 12],
    [28, 41, 12],
  ])
    finger(x, y, width, 0.84);
  finger(-13, 32, 13, 1);
  finger(14, 33, 13, 0.96);
  ctx.fillStyle = 'rgba(255,220,170,.9)';
  fillEllipse(ctx, 0, 3, 13, 3);
}

// ---------- Gardens by the Bay ----------
export const DOMES_BOX = [-150, 150, 62];

/** The two glass houses, and the trees around them. */
export function paintDomes(ctx) {
  for (const [left, right, height, peak] of [
    [-138, -34, 34, 0.58],
    [28, 104, 46, 0.4],
  ]) {
    const width = right - left;
    const traceDome = () => {
      ctx.beginPath();
      ctx.moveTo(left, 0);
      ctx.bezierCurveTo(
        left + width * 0.1,
        height * 0.9,
        left + width * (peak - 0.12),
        height * 1.12,
        left + width * peak,
        height,
      );
      ctx.bezierCurveTo(left + width * (peak + 0.2), height * 0.9, right - width * 0.04, height * 0.5, right, 0);
      ctx.closePath();
    };
    ctx.save();
    traceDome();
    ctx.clip();
    ctx.fillStyle = upwards(ctx, 0, height, [
      [0, '#7fa99a'],
      [0.5, '#4a6690'],
      [1, '#39447a'],
    ]);
    ctx.fillRect(left, 0, width, height + 6);
    ctx.strokeStyle = 'rgba(214,228,255,.5)';
    ctx.lineWidth = 0.9;
    for (let i = 1; i < 13; i++) {
      const foot = left + (i / 13) * width;
      ctx.beginPath();
      ctx.moveTo(foot, 0);
      ctx.quadraticCurveTo(foot, height * 0.7, left + width * (peak + (i / 13 - peak) * 0.45), height + 4);
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(220,232,255,.75)';
    ctx.lineWidth = 1.2;
    traceDome();
    ctx.stroke();
  }
  const random = seededRandom(3);
  for (let i = 0; i < 90; i++) {
    const x = -146 + random() * 292;
    ctx.fillStyle = ['#12302f', '#173b36', '#1f4a3d'][i % 3];
    fillEllipse(ctx, x, 1 + random() * 5, 5 + random() * 6, 4 + random() * 7);
  }
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = rgb(WARM_LIGHT, 0.4 + random() * 0.5);
    fillCircle(ctx, -146 + random() * 292, 1 + random() * 7, 0.8);
  }
}

export const BANK_BOX = [-330, 260, 150];

/** The near bank of the gardens: a dark slope of plants with small lamps, rising towards the right. */
export function paintBank(ctx) {
  const random = seededRandom(59);
  const height = (x) => 74 * Math.min(1, Math.max(0, (x + 320) / 170)) ** 0.7 + Math.sin(x * 0.03) * 4;
  const slope = [];
  for (let x = -320; x <= 260; x += 10) slope.push([x, height(x)]);
  ctx.fillStyle = upwards(ctx, 0, 90, [
    [0, '#070d1f'],
    [1, '#123230'],
  ]);
  fillShape(ctx, [[-320, 0], ...slope, [260, 0]]);
  // leaves: lighter on top, where the lamps and the trees shine on them
  for (let i = 0; i < 1500; i++) {
    const x = -316 + random() * 576;
    const depth = random() ** 1.6;
    const y = height(x) * (1 - depth) + random() * 7 * (1 - depth);
    ctx.fillStyle = depth < 0.18 ? ['#27584a', '#356b52', '#3b4f78'][i % 3] : ['#0d2128', '#12302f', '#0a1826'][i % 3];
    fillEllipse(ctx, x, y, 2 + random() * 4, 1.4 + random() * 2.4, random() * 2 - 1);
  }
  for (let i = 0; i < 46; i++) {
    const x = -290 + random() * 550;
    ctx.fillStyle = rgb(WARM_LIGHT, 0.35 + random() * 0.5);
    fillCircle(ctx, x, height(x) * (0.35 + random() * 0.6), 0.9);
  }
}

// A Supertree is 100 units tall. The trunk is a picture, the canopy is drawn live because its lights change colour.
export const TRUNK_BOX = [-16, 16, 90];
const CANOPY_FROM = 50;
const CANOPY_RIM = 31;
const RIBS = 26;

/** Half the width of the trunk at height y. It spreads at the foot and again under the canopy. */
const trunkHalfWidth = (y) => 3.6 + 3.4 * Math.exp(-y / 9) + (y > 45 ? ((y - 45) / 45) ** 2 * 6 : 0);

/** A concrete core covered in plants. */
export function paintTrunk(ctx) {
  const random = seededRandom(13);
  const edge = Array.from({ length: 37 }, (_, i) => [trunkHalfWidth(i * 2) * (i > 30 ? 0.86 : 1), i * 2]);
  ctx.save();
  ctx.fillStyle = across(ctx, -6, 6, [
    [0, '#3d6a55'],
    [0.35, '#4f8a62'],
    [0.7, '#24493f'],
    [1, '#152c30'],
  ]);
  fillShape(ctx, [...edge.map(([w, y]) => [-w, y]), ...edge.toReversed()]);
  ctx.clip();
  const greens = ['#2c5a45', '#4f8f62', '#1f443a', '#6ea76a', '#7d5a80', '#3d7a58'];
  for (let i = 0; i < 1100; i++) {
    const y = random() * 72;
    const x = (random() * 2 - 1) * trunkHalfWidth(y);
    ctx.globalAlpha = 0.35 + random() * 0.4;
    ctx.fillStyle = greens[Math.floor(random() * greens.length)];
    fillEllipse(ctx, x, y, 0.25 + random() * 0.4, 0.5 + random() * 1.1, random() - 0.5);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = across(ctx, -6, 6, [
    [0, 'rgba(255,190,240,.25)'],
    [0.4, 'rgba(0,0,0,0)'],
    [1, 'rgba(4,8,26,.6)'],
  ]);
  ctx.fillRect(-16, 0, 32, 90);
  // it gets dark inside the canopy
  ctx.fillStyle = upwards(ctx, 44, 72, [
    [0, 'rgba(40,18,62,0)'],
    [1, 'rgba(40,18,62,.95)'],
  ]);
  ctx.fillRect(-16, 44, 32, 30);
  ctx.restore();
}

/** The steel branches: they leave the trunk, then open like an umbrella that the wind has turned. */
export function drawCanopy(ctx, x, ground, size, hue, near) {
  const at = (part, angle) => {
    const radius = trunkHalfWidth(CANOPY_FROM) + (CANOPY_RIM - 4) * part ** 2.3;
    const y = CANOPY_FROM + 44 * part ** 0.86;
    return [x + Math.cos(angle) * radius * size, ground - (y - Math.sin(angle) * radius * 0.2) * size];
  };
  ctx.save();
  ctx.lineCap = 'round';
  // the far half first, darker
  for (const isFront of [false, true]) {
    const light = isFront ? 68 + near * 12 : 42 + near * 14;
    ctx.strokeStyle = `hsla(${hue},74%,${light}%,${isFront ? 0.95 : 0.8})`;
    ctx.lineWidth = Math.max(0.6, (isFront ? 0.62 : 0.5) * size);
    ctx.beginPath();
    for (let i = 0; i < RIBS / 2; i++) {
      const angle = ((i + 0.5) / RIBS) * TAU + (isFront ? 0 : Math.PI);
      ctx.moveTo(...at(0, angle));
      for (const part of [0.2, 0.4, 0.55, 0.7]) ctx.lineTo(...at(part, angle));
      // each branch splits in two near the rim
      const fork = at(0.7, angle);
      for (const turn of [-0.09, 0.09]) {
        ctx.moveTo(...fork);
        ctx.lineTo(...at(0.86, angle + turn * 0.7));
        ctx.lineTo(...at(1, angle + turn));
      }
    }
    ctx.stroke();
    // the rings that hold the branches
    ctx.lineWidth = Math.max(0.5, 0.4 * size);
    for (const part of [0.45, 0.7, 0.88, 1]) {
      const [right, y] = at(part, 0);
      ctx.beginPath();
      ctx.ellipse(x, y, right - x, (right - x) * 0.2, 0, isFront ? 0 : Math.PI, isFront ? Math.PI : TAU);
      ctx.stroke();
    }
  }
  // small lamps on the rim
  ctx.fillStyle = `hsla(${hue + 20},100%,88%,${0.7 + near * 0.3})`;
  for (let i = 0; i < RIBS; i++) fillCircle(ctx, ...at(1, (i / RIBS) * TAU), 0.75 * size);
  ctx.restore();
}

/** The golden walkway that hangs between two trees. */
export function drawSkyway(ctx, x0, x1, y, scale) {
  const middle = (x0 + x1) / 2;
  ctx.save();
  for (const [offset, width, colour] of [
    [0, 3.2, '#8a6a34'],
    [-1.4, 1.2, '#ffdf92'],
    [-5, 0.7, 'rgba(255,223,146,.7)'],
  ]) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width * scale;
    ctx.beginPath();
    ctx.moveTo(x0, y + offset * scale);
    ctx.quadraticCurveTo(middle, y + (offset + 12) * scale, x1, y + offset * scale);
    ctx.stroke();
  }
  ctx.restore();
}
