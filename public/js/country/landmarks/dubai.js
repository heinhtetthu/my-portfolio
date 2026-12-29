// Dubai's landmarks, drawn after photos. Each one has its own units, given above it.
// `tone` turns a daylight colour into the colour at this time of day. `lights` is true for the night picture.
import { TAU, across, fillEllipse, fillShape, mix, rgb, seededRandom, strokeLine, upwards } from '../draw.js';

const multiply = (colour, by) => colour.map((value, i) => Math.min(255, Math.round(value * by[i])));

/** The three pictures of each building. The scene fades from one to the next as the sun moves. */
export const TIMES = {
  day: { tone: (colour) => mix(colour, [232, 220, 206], 0.1), lights: false },
  sunset: { tone: (colour) => mix(multiply(colour, [1.1, 0.84, 0.7]), [206, 120, 92], 0.1), lights: false },
  night: { tone: (colour) => mix(multiply(colour, [0.27, 0.3, 0.46]), [24, 24, 52], 0.2), lights: true },
};

const GLASS_DARK = [62, 78, 98];
const GLASS = [122, 144, 166];
const STEEL = [226, 232, 236];
const WHITE = [246, 246, 242];
const WARM_LIGHT = [255, 220, 150];

/** Light on a round or folded front: bright left of the middle, dark at the right edge. */
const roundFill = (ctx, x0, x1, tone, dark = GLASS_DARK, light = STEEL) =>
  across(ctx, x0, x1, [
    [0, rgb(tone(mix(dark, light, 0.35)))],
    [0.28, rgb(tone(light))],
    [0.6, rgb(tone(mix(dark, light, 0.35)))],
    [1, rgb(tone(dark))],
  ]);

// ---------- Burj Khalifa ----------
// Its height is 1000 units. The wings step back in a spiral, so the left and right steps don't match.
// [left edge, right edge, top], from the back to the front.
const BURJ_TUBES = [
  [-9, 8, 862],
  [-16, 1, 792],
  [-3, 14, 752],
  [-24, -8, 706],
  [6, 21, 668],
  [-35, -18, 640],
  [15, 29, 588],
  [-20, 12, 604],
  [-48, -31, 468],
  [24, 37, 436],
  [-34, -14, 520],
  [8, 26, 492],
  [-62, -45, 292],
  [33, 50, 318],
  [-14, 12, 404],
  [-48, -28, 340],
  [22, 40, 246],
  [-77, -59, 138],
  [46, 64, 162],
  [-30, -8, 226],
  [6, 28, 178],
  [-62, -40, 96],
  [36, 54, 82],
  [-13, 11, 122],
];
const BURJ_PLANT_FLOORS = [146, 300, 452, 596, 728]; // the darker bands

export const BURJ_KHALIFA_BOX = [-120, 120, 1010];

export function paintBurjKhalifa(ctx, { tone, lights }) {
  // spire: three thin steel stages
  for (const [halfWidth, from, to, tip] of [
    [5.5, 850, 915, 3.6],
    [3.2, 910, 962, 1.8],
    [1.6, 958, 1000, 0.3],
  ]) {
    ctx.fillStyle = roundFill(ctx, -halfWidth, halfWidth, tone);
    fillShape(ctx, [
      [-halfWidth, from],
      [-tip, to],
      [tip, to],
      [halfWidth, from],
    ]);
  }
  if (lights) {
    ctx.fillStyle = upwards(ctx, 850, 1000, [
      [0, 'rgba(255,240,214,.85)'],
      [1, 'rgba(255,240,214,.35)'],
    ]);
    fillShape(ctx, [
      [-3, 850],
      [-0.5, 1000],
      [0.5, 1000],
      [3, 850],
    ]);
  }
  const random = seededRandom(7);
  for (const [x0, x1, top] of BURJ_TUBES) {
    const width = x1 - x0;
    // the shade that a tube throws on the ones behind it
    ctx.fillStyle = rgb(tone([30, 40, 56]), 0.35);
    ctx.fillRect(x1, 0, 3, top - 6);
    ctx.fillStyle = roundFill(ctx, x0, x1, tone);
    ctx.beginPath();
    ctx.moveTo(x0, 0);
    ctx.lineTo(x0, top - 5);
    ctx.quadraticCurveTo((x0 + x1) / 2, top + 6, x1, top - 5);
    ctx.lineTo(x1, 0);
    ctx.fill();
    // floors, then the steel fins
    ctx.fillStyle = rgb(tone([44, 58, 78]), 0.42);
    for (let y = 6; y < top - 8; y += 7.5) ctx.fillRect(x0, y, width, 2.6);
    ctx.fillStyle = rgb(tone(WHITE), 0.4);
    for (let x = x0 + 2.5; x < x1 - 1; x += 4.2) ctx.fillRect(x, 0, 0.8, top - 3);
    ctx.fillStyle = rgb(tone([52, 62, 78]), 0.75);
    for (const y of BURJ_PLANT_FLOORS) if (y < top - 10) ctx.fillRect(x0, y, width, 8);
    ctx.fillStyle = rgb(tone(WHITE), 0.85);
    ctx.fillRect(x0 + 1, top - 7, width - 2, 1.8);
    if (!lights) continue;
    for (let y = 8; y < top - 10; y += 7.5)
      for (let x = x0 + 2; x < x1 - 2; x += 4.2) {
        if (random() < 0.38) continue;
        ctx.fillStyle = rgb(WARM_LIGHT, 0.45 + random() * 0.55);
        ctx.fillRect(x, y, 3, 3.4);
      }
    ctx.fillStyle = 'rgba(255,240,214,.9)';
    ctx.fillRect(x0, top - 7, width, 2.4);
  }
  // the low buildings at its feet
  for (const [x0, x1, top] of [
    [-116, -72, 30],
    [58, 112, 26],
    [-84, 80, 17],
  ]) {
    ctx.fillStyle = roundFill(ctx, x0, x1, tone, [96, 92, 96], [214, 204, 190]);
    ctx.fillRect(x0, 0, x1 - x0, top);
    ctx.fillStyle = lights ? rgb(WARM_LIGHT, 0.7) : rgb(tone(GLASS_DARK), 0.6);
    for (let x = x0 + 4; x < x1 - 5; x += 8) ctx.fillRect(x, top * 0.35, 5, top * 0.3);
  }
}

// ---------- Burj Al Arab ----------
// Its height is 390 units. The mast is on the left, the sail bows out to the right.
export const BURJ_AL_ARAB_BOX = [-84, 92, 395];

export function paintBurjAlArab(ctx, { tone, lights }) {
  const random = seededRandom(11);
  // the island
  ctx.fillStyle = rgb(tone([176, 150, 118]));
  fillShape(ctx, [
    [-82, 0],
    [-66, 9],
    [74, 9],
    [90, 0],
  ]);

  // the white fabric side, with its scalloped edge
  ctx.fillStyle = across(ctx, 8, 74, [
    [0, rgb(tone([196, 204, 212]))],
    [0.45, rgb(tone(WHITE))],
    [1, rgb(tone([178, 188, 200]))],
  ]);
  ctx.beginPath();
  ctx.moveTo(6, 262);
  ctx.lineTo(24, 258);
  const edge = [
    [24, 258],
    [40, 228],
    [52, 196],
    [61, 162],
    [66, 128],
    [68, 94],
    [66, 60],
    [62, 30],
    [58, 9],
  ];
  edge.slice(1).forEach(([x, y], i) => {
    const [lastX, lastY] = edge[i];
    ctx.quadraticCurveTo((x + lastX) / 2 + 6, (y + lastY) / 2, x, y);
  });
  ctx.lineTo(20, 9);
  ctx.fill();
  // its rooms, along the arch
  const roomX = (y) => 12 + 28 * Math.sin((Math.PI * Math.min(y, 250)) / 300);
  for (let y = 18; y < 246; y += 8.5) {
    ctx.fillStyle = lights ? rgb(WARM_LIGHT, 0.45 + random() * 0.5) : rgb(tone([72, 108, 146]));
    ctx.fillRect(roomX(y) + 3, y, 11, 4.6);
    ctx.fillStyle = rgb(tone([150, 164, 180]), 0.7);
    ctx.fillRect(roomX(y) + 16, y + 1, 18, 1);
  }

  // the glass front, floor by floor
  const tracePane = () => {
    ctx.beginPath();
    ctx.moveTo(-38, 9);
    ctx.lineTo(-37, 254);
    ctx.lineTo(16, 256);
    ctx.quadraticCurveTo(42, 130, 24, 9);
    ctx.closePath();
  };
  ctx.save();
  tracePane();
  ctx.clip();
  ctx.fillStyle = upwards(ctx, 9, 256, [
    [0, rgb(tone([70, 104, 140]))],
    [0.6, rgb(tone([104, 146, 184]))],
    [1, rgb(tone([146, 182, 208]))],
  ]);
  ctx.fillRect(-40, 9, 90, 250);
  for (let y = 14; y < 256; y += 8.5) {
    if (lights) {
      ctx.fillStyle = rgb(WARM_LIGHT, 0.35 + random() * 0.4);
      ctx.fillRect(-36, y + 3, 78, 3.6);
    }
    ctx.fillStyle = rgb(tone(WHITE), 0.9);
    ctx.fillRect(-40, y, 90, 2.6);
  }
  // the white trusses that cross it
  ctx.strokeStyle = rgb(tone(WHITE));
  for (const y of [18, 96, 174]) {
    ctx.lineWidth = 3.4;
    strokeLine(ctx, [
      [-38, y + 76],
      [40, y + 76],
    ]);
    ctx.lineWidth = 2.2;
    strokeLine(ctx, [
      [-36, y + 4],
      [26, y + 70],
    ]);
  }
  ctx.restore();

  // the open frame at the top, and the arch that runs down the front
  ctx.strokeStyle = across(ctx, -44, 40, [
    [0, rgb(tone([206, 212, 218]))],
    [0.5, rgb(tone(WHITE))],
    [1, rgb(tone([214, 220, 226]))],
  ]);
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-41, 334);
  ctx.bezierCurveTo(-2, 306, 34, 214, 35, 128);
  ctx.quadraticCurveTo(35, 60, 26, 6);
  ctx.stroke();
  ctx.lineWidth = 2;
  strokeLine(ctx, [
    [-37, 292],
    [2, 292],
  ]);

  // the mast and the dark spine behind it
  ctx.fillStyle = rgb(tone([104, 118, 136]));
  fillShape(ctx, [
    [-56, 6],
    [-52, 250],
    [-46, 250],
    [-46, 6],
  ]);
  ctx.fillStyle = across(ctx, -50, -36, [
    [0, rgb(tone([190, 198, 206]))],
    [0.4, rgb(tone(WHITE))],
    [1, rgb(tone([170, 180, 192]))],
  ]);
  fillShape(ctx, [
    [-50, 6],
    [-48, 334],
    [-43.6, 390],
    [-42, 390],
    [-39, 334],
    [-36, 6],
  ]);

  // the restaurant on the left and the helipad on the right
  ctx.fillStyle = rgb(tone([84, 98, 116]));
  fillShape(ctx, [
    [-46, 236],
    [-72, 244],
    [-74, 251],
    [-44, 253],
  ]);
  ctx.fillStyle = lights ? rgb(WARM_LIGHT, 0.95) : rgb(tone(WHITE));
  ctx.fillRect(-73, 247, 28, 2.4);
  ctx.fillStyle = rgb(tone([150, 162, 176]));
  fillShape(ctx, [
    [16, 250],
    [22, 262],
    [44, 262],
    [28, 244],
  ]);
  ctx.fillStyle = rgb(tone([224, 230, 224]));
  fillEllipse(ctx, 32, 264, 19, 3.6);
  if (!lights) return;
  const floodlight = upwards(ctx, 0, 200, [
    [0, 'rgba(150,200,255,.5)'],
    [1, 'rgba(150,200,255,0)'],
  ]);
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = floodlight;
  ctx.fillRect(-84, 0, 176, 200);
}

// ---------- Museum of the Future ----------
// About 120 units wide: a leaning steel ring on a green mound, with Arabic writing as its windows.
export const MUSEUM_BOX = [-78, 78, 104];

export function paintMuseumOfTheFuture(ctx, { tone, lights }) {
  ctx.fillStyle = upwards(ctx, 0, 24, [
    [0, rgb(tone([104, 122, 78]))],
    [1, rgb(tone([146, 160, 104]))],
  ]);
  ctx.beginPath();
  ctx.moveTo(-76, 0);
  ctx.quadraticCurveTo(-40, 24, 4, 24);
  ctx.quadraticCurveTo(50, 22, 76, 0);
  ctx.fill();

  ctx.save();
  ctx.translate(2, 57);
  ctx.rotate(-0.13);
  // the inside of the ring shows a little on the right of the hole
  ctx.fillStyle = rgb(tone([88, 96, 108]));
  fillEllipse(ctx, -10, 5, 37, 20, 0.1);
  const traceRing = () => {
    ctx.beginPath();
    ctx.ellipse(0, 0, 62, 42, 0, 0, TAU);
    ctx.ellipse(-13, 6, 35, 18.5, 0.1, 0, TAU, true);
  };
  const steel = ctx.createRadialGradient(-22, 26, 4, 0, 0, 72);
  steel.addColorStop(0, rgb(tone([250, 250, 250])));
  steel.addColorStop(0.45, rgb(tone([204, 210, 216])));
  steel.addColorStop(1, rgb(tone([104, 114, 128])));
  ctx.fillStyle = steel;
  traceRing();
  ctx.fill();
  // cut the hole through
  ctx.globalCompositeOperation = 'destination-out';
  fillEllipse(ctx, -14, 6.6, 32.5, 16.5, 0.1);
  ctx.globalCompositeOperation = 'source-over';
  traceRing();
  ctx.clip();
  ctx.scale(1, -1); // text is drawn with y down
  ctx.fillStyle = ctx.strokeStyle = lights ? rgb([255, 226, 160]) : rgb(tone([44, 52, 66]));
  ctx.lineWidth = 0.25;
  ctx.font = '700 12px "Geeza Pro","Noto Naskh Arabic","Segoe UI",Arial,sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // curved rows of the words for "the future", "we imagine it", "we build it" and "Dubai"
  const words = ['المستقبل', 'نتخيله', 'دبي', 'نبنيه', 'المستقبل', 'دبي'];
  for (let row = 0; row < 11; row++)
    for (let place = -3; place <= 3; place++) {
      const x = place * 25 + (row % 2) * 12;
      const y = row * 8.4 - 42 - (x * x) / 420;
      const word = words[(row * 2 + place + 9) % words.length];
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-x / 210);
      ctx.fillText(word, 0, 0);
      ctx.strokeText(word, 0, 0);
      ctx.restore();
    }
  ctx.restore();
}

// ---------- Emirates Towers ----------
// 355 units tall: two slim towers with slanted, pointed tops.
export const EMIRATES_TOWERS_BOX = [-62, 62, 360];

export function paintEmiratesTowers(ctx, { tone, lights }) {
  const random = seededRandom(23);
  for (const [x, height, lean] of [
    [-34, 352, 1],
    [32, 306, -1],
  ]) {
    const half = 21;
    const shoulder = height - 74;
    const tip = x + lean * half * 0.55;
    const body = [
      [x - half, 0],
      [x - half, lean > 0 ? shoulder - 14 : shoulder + 16],
      [tip, height - 24],
      [x + half, lean > 0 ? shoulder + 16 : shoulder - 14],
      [x + half, 0],
    ];
    ctx.fillStyle = across(ctx, x - half, x + half, [
      [0, rgb(tone([196, 204, 212]))],
      [0.5, rgb(tone([150, 164, 180]))],
      [0.52, rgb(tone([104, 120, 142]))],
      [1, rgb(tone([74, 88, 110]))],
    ]);
    fillShape(ctx, body);
    ctx.save();
    ctx.clip();
    ctx.fillStyle = rgb(tone([54, 72, 98]), 0.5);
    for (let y = 8; y < shoulder - 6; y += 7) ctx.fillRect(x - half, y, half * 2, 3);
    if (lights) {
      for (let y = 9; y < shoulder - 6; y += 7)
        for (let column = x - half + 3; column < x + half - 3; column += 5) {
          if (random() < 0.55) continue;
          ctx.fillStyle = rgb(WARM_LIGHT, 0.3 + random() * 0.6);
          ctx.fillRect(column, y, 3, 2.6);
        }
    }
    // the triangle cut into the top
    ctx.fillStyle = lights ? rgb([190, 215, 255], 0.75) : rgb(tone(WHITE), 0.75);
    fillShape(ctx, [
      [x - half * 0.72, shoulder - 6],
      [tip, height - 36],
      [x + half * 0.72, shoulder - 6],
    ]);
    ctx.restore();
    ctx.fillStyle = rgb(tone(STEEL));
    ctx.fillRect(tip - 0.8, height - 28, 1.6, 34);
  }
}

// ---------- Cayan Tower ----------
// 306 units tall, and it turns a quarter from the ground to the roof.
export const CAYAN_BOX = [-40, 40, 310];

export function paintCayanTower(ctx, { tone, lights }) {
  const random = seededRandom(31);
  const floors = 74;
  const floorHeight = 306 / floors;
  for (let floor = 0; floor < floors; floor++) {
    const turn = 0.35 + (floor / floors) * (Math.PI / 2);
    const corners = [0, 1, 2, 3].map((i) => {
      const angle = turn + [0.62, Math.PI - 0.62, Math.PI + 0.62, -0.62][i];
      return [Math.cos(angle) * 34, Math.sin(angle)];
    });
    // show the two sides that face us, each with its own light
    corners.forEach(([x0, depth0], i) => {
      const [x1, depth1] = corners[(i + 1) % 4];
      if (x1 >= x0) return; // this side faces away
      const facing = Math.abs(depth1 - depth0);
      const isLeft = depth0 < depth1;
      const colour = mix(isLeft ? [222, 216, 206] : [150, 152, 162], GLASS, facing * 0.25);
      const y = floor * floorHeight;
      ctx.fillStyle = rgb(tone(colour));
      ctx.fillRect(x1, y, x0 - x1, floorHeight + 0.4);
      ctx.fillStyle = rgb(tone([58, 72, 94]), 0.8);
      ctx.fillRect(x1 + 1, y + 1.2, x0 - x1 - 2, 1.9);
      if (lights && random() > 0.35) {
        ctx.fillStyle = rgb(WARM_LIGHT, 0.3 + random() * 0.5);
        const place = random();
        ctx.fillRect(x1 + (x0 - x1) * place * 0.7, y + 1.2, (x0 - x1) * 0.25, 1.9);
      }
    });
  }
}

// ---------- the towers in between ----------
/** One wide strip of ordinary towers. Far ones are paler, so the landmarks stand out. */
export function paintCity(ctx, { tone, lights }, width) {
  const random = seededRandom(5);
  for (const isFar of [true, false]) {
    let x = 0;
    while (x < width) {
      const w = 20 + random() * 24;
      const rise = Math.min(1, 0.4 + (x / width) * 3); // the city starts low, next to the text
      const h = (isFar ? 70 + random() * 120 : 34 + random() * 84) * rise;
      const haze = isFar ? 0.5 : 0.2;
      const fade = (colour) => mix(tone(colour), tone([206, 180, 160]), haze);
      const [dark, light] =
        random() < 0.5
          ? [GLASS_DARK, [172, 188, 202]]
          : [
              [128, 112, 104],
              [226, 210, 190],
            ];
      const split = x + w * (0.45 + random() * 0.25);
      ctx.fillStyle = rgb(fade(mix(dark, light, 0.8)));
      ctx.fillRect(x, 0, split - x, h);
      ctx.fillStyle = rgb(fade(mix(dark, light, 0.25)));
      ctx.fillRect(split, 0, x + w - split, h);
      const roof = random();
      ctx.fillStyle = rgb(fade(mix(dark, light, 0.55)));
      if (roof < 0.3) ctx.fillRect(x + w * 0.25, h, w * 0.45, 9);
      else if (roof < 0.5)
        fillShape(ctx, [
          [x, h],
          [split, h + 18],
          [x + w, h],
        ]);
      if (roof > 0.4 && roof < 0.7) ctx.fillRect(split - 0.6, h, 1.2, 28);
      for (let y = 5; y < h - 4; y += 6.5) {
        ctx.fillStyle = rgb(fade(dark), 0.5);
        ctx.fillRect(x + 1.5, y, w - 3, 2.6);
        if (!lights) continue;
        for (let column = x + 2; column < x + w - 3; column += 4.4) {
          if (random() < 0.62) continue;
          ctx.fillStyle = rgb(WARM_LIGHT, (isFar ? 0.25 : 0.4) + random() * 0.4);
          ctx.fillRect(column, y, 2.6, 2.6);
        }
      }
      x += w + (isFar ? 2 : 4 + random() * 16);
    }
  }
}
