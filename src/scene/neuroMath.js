// Pure maths for the hero's live brain (no three.js, so it can be tested).
// Axes: +x = out to the side of the hemisphere, +y = up, +z = front of the brain.
// About 2 units from front to back.

/** Lobes of one hemisphere: centre, radii. The last one is the temporal lobe. */
const LOBES = [
  [[0.31, 0.17, -0.04], [0.40, 0.58, 0.96]],
  [[0.27, 0.05, 0.54], [0.36, 0.45, 0.46]],
  [[0.25, 0.04, -0.62], [0.33, 0.43, 0.40]],
  [[0.43, -0.31, 0.12], [0.25, 0.24, 0.56]],
];
const ellipsoid = (x, y, z, [c, r]) => {
  const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2];
  const k0 = Math.sqrt(a * a + b * b + d * d), k1 = Math.sqrt((a / r[0]) ** 2 + (b / r[1]) ** 2 + (d / r[2]) ** 2);
  return k1 ? (k0 * (k0 - 1)) / k1 : -Math.min(...r);
};
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

/** Signed distance to one hemisphere (negative inside). */
export function hemisphere(x, y, z) {
  let d = ellipsoid(x, y, z, LOBES[0]);
  d = smin(d, ellipsoid(x, y, z, LOBES[1]), 0.16);
  d = smin(d, ellipsoid(x, y, z, LOBES[2]), 0.16);
  return smin(d, ellipsoid(x, y, z, LOBES[3]), 0.05); // a tight blend keeps the groove above the temporal lobe
}

/** Outward direction of the surface near a point. */
export function outward(x, y, z) {
  const e = 0.004;
  const n = [
    hemisphere(x + e, y, z) - hemisphere(x - e, y, z),
    hemisphere(x, y + e, z) - hemisphere(x, y - e, z),
    hemisphere(x, y, z + e) - hemisphere(x, y, z - e),
  ];
  const l = Math.hypot(...n) || 1;
  return n.map((v) => v / l);
}

/** How much to draw: rings per hemisphere and below, each ring's detail, fibres, embers, and how wide the signature
 *  is written (the brain is about 2 long). */
export const ARTWORK = {
  desktop: { fold: 1250, low: 50, around: 34, wire: 5, thick: 0.0072, fibres: 42, embers: 560, sign: 2.95 },
  mobile: { fold: 860, low: 36, around: 24, wire: 4, thick: 0.0092, fibres: 26, embers: 280, sign: 2.4 },
};

/** Rings of the cerebellum (fine stacked leaves) and the brain stem: centre, half-width, half-depth, tilt. */
export function lowerRings(count) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const v = (i + 0.5) / count, a = Math.acos(1 - 2 * v), s = Math.sin(a);
    out.push({ y: -0.47 + 0.20 * Math.cos(a), z: -0.56, w: 0.47 * s, d: 0.30 * s, tilt: 0.28, part: 0, u: v });
  }
  const stem = Math.round(count * 0.8);
  for (let i = 0; i < stem; i++) {
    const v = i / (stem - 1);
    const r = 0.145 - 0.06 * v + 0.035 * Math.exp(-(((v - 0.28) / 0.16) ** 2)); // the bulge is the pons
    out.push({ y: -0.40 - 0.66 * v, z: -0.17 - 0.20 * v * v, w: r, d: r * (0.92 + 0.08 * v), tilt: -Math.atan((0.40 * v) / 0.66), /* square to the way it runs */ part: 1, u: v });
  }
  return out;
}
