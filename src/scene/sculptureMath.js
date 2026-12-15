// Pure maths for the live AI-section sculpture (no three.js, so it can be tested).
const TAU = Math.PI * 2;

/** Rib counts: one thin ring every step along the loop. */
export const RIBS = { desktop: 340, mobile: 220 };

/** A closed trefoil-style loop, t in [0,1]. Roughly 3 units across. */
export function curvePoint(t) {
  const a = t * TAU;
  return {
    x: (Math.sin(a) + 2 * Math.sin(2 * a)) * 0.5,
    y: (Math.cos(a) - 2 * Math.cos(2 * a)) * 0.5,
    z: -Math.sin(3 * a) * 0.55,
  };
}

/** Rotation of each rib's oval around the loop: three half turns, so the ribbon closes cleanly. */
export const ribTwist = (u) => u * 3 * Math.PI;

/** A slow ripple that travels along the ribs. */
export const ribScale = (u, time) => 1 + 0.1 * Math.sin(u * TAU * 5 - time * 1.6);
