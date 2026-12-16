// The opening shot, as numbers (no three.js, so it can be tested): when each part of the change from
// signature to brain happens, and the film of the folds growing.
import FILM, { FRAMES, SAMPLES } from './growth.js';

/** Seconds. write: the pen; lift: the thread is drawn off into a ring;
 *  coil: the ring twists up into a double helix; part: its two strands
 *  become the two hemispheres; grow: they lengthen and fold; stem, cord: the neck flows out of the brain. */
export const SHOT = { write: [0, 0.95], lift: [1.1, 2.1], coil: [1.65, 2.5], part: [2.45, 3.15], grow: [2.8, 4.65], stem: [4.1, 4.9], cord: [4.75, 6.35] };
export const LENGTH = SHOT.cord[1];

const clamp01 = (t) => Math.min(1, Math.max(0, t));
const span = (t, [a, b]) => clamp01((t - a) / (b - a));
const smooth = (t) => clamp01(t * t * t * (t * (t * 6 - 15) + 10));

/** How far from the stem the cord has come, 0→1 of its fall: it gathers speed. */
export const cordAt = (c) => (c >= 1 ? 1e4 : c <= 0 ? 0 : 0.55 * (Math.exp(c * 4.6) - 1));

/** Every part's progress, 0→1, at a moment. `cord` is a distance from the stem. */
export function shotAt(time) {
  const g = span(time, SHOT.grow);
  return {
    write: span(time, SHOT.write),
    lift: span(time, SHOT.lift),
    coil: span(time, SHOT.coil),
    part: smooth(span(time, SHOT.part)),
    grow: g * g * (3 - 2 * g) * 0.75 + g * 0.25,
    stem: smooth(span(time, SHOT.stem)),
    cord: cordAt(span(time, SHOT.cord)),
  };
}

const spline = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);

/** The growth film as RGBA floats, `width` points by `height` moments, smoothed both ways. */
export function growthTable(width = 928, height = 88) {
  const raw = atob(FILM), bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  const key = new Int16Array(bytes.buffer), out = new Float32Array(width * height * 4);
  const at = (f, s, k) => key[(Math.min(FRAMES - 1, Math.max(0, f)) * SAMPLES + ((s + SAMPLES) % SAMPLES)) * 3 + k] / 20000;
  const row = new Float32Array(width * 3 * FRAMES);
  for (let f = 0; f < FRAMES; f++) for (let i = 0; i < width; i++) {
    const x = (i / width) * SAMPLES, s = Math.floor(x), t = x - s;
    for (let k = 0; k < 3; k++) row[(f * width + i) * 3 + k] = spline(at(f, s - 1, k), at(f, s, k), at(f, s + 1, k), at(f, s + 2, k), t);
  }
  const cell = (f, i, k) => row[(Math.min(FRAMES - 1, Math.max(0, f)) * width + i) * 3 + k];
  for (let j = 0; j < height; j++) {
    const y = (j / (height - 1)) * (FRAMES - 1), f = Math.min(FRAMES - 2, Math.floor(y)), t = y - f;
    for (let i = 0; i < width; i++) {
      const o = (j * width + i) * 4;
      for (let k = 0; k < 3; k++) out[o + k] = spline(cell(f - 1, i, k), cell(f, i, k), cell(f + 1, i, k), cell(f + 2, i, k), t);
      out[o + 3] = 1;
    }
  }
  return { data: out, width, height };
}
