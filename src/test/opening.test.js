import { describe, expect, test } from 'vitest';
import { hemisphere } from '../scene/neuroMath.js';
import PATH from '../scene/neuroPath.js';
import { growthTable, LENGTH, SHOT, shotAt } from '../scene/opening.js';

describe('opening shot', () => {
  test('starts on the first frame and ends with everything in place', () => {
    expect(shotAt(0)).toEqual({ write: 0, lift: 0, coil: 0, part: 0, grow: 0, stem: 0, cord: 0 });
    expect(shotAt(0.1).write).toBeGreaterThan(0);
    const end = shotAt(LENGTH);
    for (const k of ['write', 'lift', 'coil', 'part', 'grow', 'stem']) expect(end[k]).toBe(1);
    expect(end.cord).toBeGreaterThan(100);
  });
  test('nothing jumps: every part moves on a little at a time, and never back', () => {
    let was = shotAt(0);
    for (let t = 1 / 60; t < LENGTH - 1 / 60; t += 1 / 60) {
      const now = shotAt(t);
      for (const k of ['write', 'lift', 'coil', 'part', 'grow', 'stem']) { expect(now[k]).toBeGreaterThanOrEqual(was[k]); expect(now[k] - was[k]).toBeLessThan(0.06); }
      expect(now.cord).toBeGreaterThanOrEqual(was.cord);
      was = now;
    }
  });
  test('the neck grows out of the brain, and the cord out of the neck', () => {
    expect(SHOT.stem[0]).toBeLessThan(SHOT.grow[1]); // before the folds have finished
    expect(shotAt(SHOT.cord[0]).stem).toBeGreaterThan(0.9);
    expect(shotAt(SHOT.cord[0] + 0.1).cord).toBeLessThan(0.3); // it starts slowly
  });
});

describe('the film of the folds growing', () => {
  const { data, width, height } = growthTable(232, 22);
  const at = (j, i) => [0, 1, 2].map((k) => data[(j * width + i) * 4 + k]);
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const length = (j) => { let l = 0; for (let i = 0; i < width; i++) l += dist(at(j, i), at(j, (i + 1) % width)); return l; };
  test('the line only gets longer, about tenfold', () => {
    for (let j = 1; j < height; j++) expect(length(j)).toBeGreaterThan(length(j - 1) * 0.99);
    expect(length(height - 1) / length(0)).toBeGreaterThan(8);
  });
  test('it stays on the brain the whole time', () => {
    for (let j = 0; j < height; j += 3) for (let i = 0; i < width; i += 7) expect(Math.abs(hemisphere(...at(j, i)))).toBeLessThan(0.06);
  });
  test('it ends as the finished brain', () => {
    const last = PATH.length / 3;
    for (let i = 0; i < width; i += 9) {
      const n = Math.round((i / width) * last) % last, p = [PATH[n * 3], PATH[n * 3 + 1], PATH[n * 3 + 2]].map((v) => v / 1000);
      expect(dist(at(height - 1, i), p)).toBeLessThan(0.06);
    }
  });
});
