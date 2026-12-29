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

// ---------- Dubai Frame ----------
// 150 units tall and 93 wide, like the real one in metres: a golden picture frame with a glass bridge on top.
export const FRAME_BOX = [-56, 56, 154];

export function paintDubaiFrame(ctx, { tone, lights }) {
  const gold = (colour) => rgb(lights ? mix(tone(colour), [255, 196, 92], 0.62) : tone(colour));
  const half = 46.5;
  const leg = 13;
  // the low hall at its feet
  ctx.fillStyle = rgb(tone([206, 188, 160]));
  ctx.fillRect(-54, 0, 108, 7);
  ctx.fillStyle = lights ? 'rgba(255,220,150,.9)' : rgb(tone([84, 98, 112]));
  ctx.fillRect(-50, 2, 100, 3);

  // the inner sides, which show that the frame is thick
  ctx.fillStyle = gold([128, 86, 34]);
  ctx.fillRect(-half + leg, 7, 3, 127);
  ctx.fillRect(-half + leg, 131, 2 * (half - leg), 4);
  for (const left of [-half, half - leg]) {
    ctx.fillStyle = across(ctx, left, left + leg, [
      [0, gold([190, 138, 58])],
      [0.3, gold([255, 226, 142])],
      [0.65, gold([222, 172, 78])],
      [1, gold([150, 102, 42])],
    ]);
    ctx.fillRect(left, 5, leg, 145);
  }
  ctx.fillStyle = upwards(ctx, 134, 150, [
    [0, gold([176, 124, 50])],
    [0.5, gold([244, 206, 116])],
    [1, gold([255, 232, 156])],
  ]);
  ctx.fillRect(-half, 134, half * 2, 16);
  // the pattern of rings, taken from the Expo logo
  ctx.lineWidth = 0.6;
  ctx.strokeStyle = lights ? 'rgba(120,64,10,.6)' : rgb(tone([128, 82, 28]), 0.65);
  const ring = (x, y, radius) => {
    for (const part of [1, 0.55]) {
      ctx.beginPath();
      ctx.arc(x, y, radius * part, 0, TAU);
      ctx.stroke();
    }
  };
  for (let y = 11; y < 132; y += 6.4)
    for (const left of [-half, half - leg]) {
      ring(left + 3.6, y, 2.8);
      ring(left + 9.4, y + 3.2, 2.8);
    }
  for (let x = -half + 4; x < half - 2; x += 6.4) {
    ring(x, 146.4, 2.6);
    ring(x + 3.2, 137.4, 2.6);
  }
  // the glass bridge, and clean edges
  ctx.fillStyle = lights ? 'rgba(255,246,214,.95)' : rgb(tone([70, 96, 122]));
  ctx.fillRect(-half + leg, 140.4, 2 * (half - leg), 3.4);
  ctx.strokeStyle = gold([255, 238, 178]);
  ctx.lineWidth = 0.9;
  ctx.strokeRect(-half, 5, half * 2, 145);
  ctx.strokeRect(-half + leg, 5, 2 * (half - leg), 129);
}

// ---------- palm trees ----------
export const PALMS_BOX = [-66, 66, 122];

export function paintPalms(ctx, { tone }) {
  const random = seededRandom(43);
  for (const [foot, top, height, size] of [
    [-24, -33, 66, 0.8],
    [18, 27, 74, 0.86],
    [-4, 1, 96, 1],
  ]) {
    ctx.strokeStyle = across(ctx, foot - 4, foot + 5, [
      [0, rgb(tone([176, 130, 86]))],
      [1, rgb(tone([88, 58, 42]))],
    ]);
    ctx.lineWidth = 3.8 * size;
    ctx.beginPath();
    ctx.moveTo(foot, 0);
    ctx.quadraticCurveTo(foot, height * 0.6, top, height);
    ctx.stroke();
    ctx.lineCap = 'round';
    for (let i = 0; i < 15; i++) {
      const angle = (i / 14) * Math.PI * 1.36 - 0.56;
      const reach = (25 + random() * 6) * size;
      const tipX = top + Math.cos(angle) * reach;
      const tipY = height + Math.sin(angle) * reach * 0.62 - 6 * size;
      const middleX = top + Math.cos(angle) * reach * 0.5;
      const middleY = height + Math.sin(angle) * reach * 0.6 + 6 * size;
      ctx.strokeStyle = rgb(
        tone(
          [
            [70, 104, 60],
            [98, 134, 72],
            [52, 80, 52],
          ][i % 3],
        ),
      );
      // each frond is a curved spine with leaflets that hang from it
      for (let part = 0; part <= 1; part += 0.07) {
        const at = (p0, p1, p2) => (1 - part) ** 2 * p0 + 2 * part * (1 - part) * p1 + part ** 2 * p2;
        const x = at(top, middleX, tipX);
        const y = at(height, middleY, tipY);
        const hang = 6.5 * size * Math.sin(Math.PI * Math.min(1, part + 0.15));
        ctx.lineWidth = 1.1 * size;
        strokeLine(ctx, [
          [x, y],
          [x + Math.cos(angle) * 2.4, y - hang],
        ]);
      }
      ctx.lineWidth = 1.2 * size;
      ctx.beginPath();
      ctx.moveTo(top, height);
      ctx.quadraticCurveTo(middleX, middleY, tipX, tipY);
      ctx.stroke();
    }
  }
}

// ---------- a hot-air balloon ----------
export const BALLOON_BOX = [-26, 26, 72];

export const paintBalloon =
  (colours) =>
  (ctx, { tone, lights }) => {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-6, 16);
    ctx.bezierCurveTo(-12, 26, -24, 34, -24, 47);
    ctx.bezierCurveTo(-24, 61, -13, 70, 0, 70);
    ctx.bezierCurveTo(13, 70, 24, 61, 24, 47);
    ctx.bezierCurveTo(24, 34, 12, 26, 6, 16);
    ctx.closePath();
    ctx.clip();
    // strips of cloth: narrower towards the edges, because it is round
    const strips = 10;
    for (let i = 0; i < strips; i++) {
      const [x0, x1] = [i, i + 1].map((edge) => -Math.cos((edge / strips) * Math.PI));
      ctx.fillStyle = rgb(tone(colours[i % colours.length]));
      ctx.beginPath();
      ctx.moveTo(x0 * 4, 14);
      ctx.bezierCurveTo(x0 * 25, 32, x0 * 32, 60, 0, 71);
      ctx.bezierCurveTo(x1 * 32, 60, x1 * 25, 32, x1 * 4, 14);
      ctx.fill();
    }
    ctx.fillStyle = across(ctx, -24, 24, [
      [0, 'rgba(255,240,210,.12)'],
      [0.3, 'rgba(255,240,210,.34)'],
      [0.6, 'rgba(40,16,30,.05)'],
      [1, 'rgba(40,16,30,.5)'],
    ]);
    ctx.fillRect(-26, 10, 52, 62);
    if (lights) {
      ctx.fillStyle = upwards(ctx, 14, 60, [
        [0, 'rgba(255,196,96,.95)'],
        [1, 'rgba(255,150,60,.1)'],
      ]);
      ctx.fillRect(-26, 10, 52, 62);
    }
    ctx.restore();
    ctx.strokeStyle = rgb(tone([70, 46, 40]));
    ctx.lineWidth = 0.6;
    for (const x of [-1, 1])
      strokeLine(ctx, [
        [x * 5.4, 16],
        [x * 3.4, 7],
      ]);
    ctx.fillStyle = rgb(tone([128, 82, 50]));
    ctx.fillRect(-4, 1, 8, 6);
    ctx.fillStyle = rgb(tone([196, 142, 88]));
    ctx.fillRect(-4.6, 6, 9.2, 1.6);
  };

// ---------- a long evening cloud ----------
export const CLOUD_BOX = [-150, 150, 60];

const CLOUD_LIGHT = { day: [255, 252, 246], sunset: [255, 202, 160], night: [88, 88, 130] };

export const paintCloud = (seed, time) => (ctx) => {
  const random = seededRandom(seed);
  for (let i = 0; i < 46; i++) {
    const x = (random() * 2 - 1) * 112;
    const room = 1 - (Math.abs(x) / 125) ** 2;
    const y = 12 + random() * 26 * room;
    const radius = 8 + random() * 15 * room;
    const puff = ctx.createRadialGradient(x, y, 0, x, y, radius);
    puff.addColorStop(0, rgb(CLOUD_LIGHT[time], 0.3));
    puff.addColorStop(1, rgb(CLOUD_LIGHT[time], 0));
    ctx.fillStyle = puff;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1.7, 0.62);
    ctx.translate(-x, -y);
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    ctx.restore();
  }
};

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
