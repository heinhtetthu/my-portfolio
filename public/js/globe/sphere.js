// Maths on a unit sphere. A vector is [x, y, z].

export function toVector(lat, lon) {
  const [a, b] = [(lat * Math.PI) / 180, (lon * Math.PI) / 180];
  return [Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b)];
}

export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** The shortest way to turn from one angle to another. */
export const angleBetween = (from, to) => ((to - from + Math.PI * 3) % (Math.PI * 2)) - Math.PI;

/** Points along the great circle from a to b, lifted off the surface in the middle. */
export function arcBetween(a, b, steps = 48) {
  const angle = Math.acos(Math.min(1, dot(a, b)));
  const lift = Math.min(0.35, angle * 0.5);
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const fromA = Math.sin((1 - t) * angle) / Math.sin(angle);
    const fromB = Math.sin(t * angle) / Math.sin(angle);
    const height = 1 + Math.sin(Math.PI * t) * lift;
    return a.map((_, axis) => (a[axis] * fromA + b[axis] * fromB) * height);
  });
}
