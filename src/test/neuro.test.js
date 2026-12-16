import { describe, expect, test } from 'vitest';
import { ARTWORK, hemisphere, lowerRings, outward } from '../scene/neuroMath.js';
import { makeCortex } from '../scene/cortex.js';
import PATH from '../scene/neuroPath.js';
import { loadPage } from './page.js';

const pts = [];
for (let i = 0; i < PATH.length; i += 3) pts.push([PATH[i] / 1000, PATH[i + 1] / 1000, PATH[i + 2] / 1000]);
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

describe('the brain\'s fold line', () => {
  test('is one closed line with no jumps', () => {
    pts.forEach((p, i) => expect(dist(p, pts[(i + 1) % pts.length])).toBeLessThan(0.08));
  });
  test('lies on the hemisphere and never crosses to the other side', () => {
    for (const p of pts) { expect(p[0]).toBeGreaterThan(0.05); expect(Math.abs(hemisphere(...p))).toBeLessThan(0.05); }
  });
  test('folds keep clear of each other', () => {
    for (let i = 0; i < pts.length; i++) for (let j = i + 8; j < pts.length; j++) {
      if (pts.length - j + i >= 8) expect(dist(pts[i], pts[j])).toBeGreaterThan(0.14);
    }
  });
});

describe('brain maths', () => {
  test('outward points away from the middle', () => {
    expect(outward(0.75, 0.15, 0)[0]).toBeGreaterThan(0.9);
    expect(outward(0.31, 0.8, 0)[1]).toBeGreaterThan(0.9);
  });
  test('cerebellum then stem, every ring with a real size', () => {
    const r = lowerRings(30);
    expect(new Set(r.map((x) => x.part))).toEqual(new Set([0, 1]));
    for (const x of r) { expect(x.w).toBeGreaterThan(0); expect(x.d).toBeGreaterThan(0); }
  });
  test('phones draw fewer rings', () => expect(ARTWORK.mobile.fold).toBeLessThan(ARTWORK.desktop.fold));
});

describe('cortex: waves in excitable tissue', () => {
  const run = (c, seconds) => { for (let t = 0; t < seconds; t += 1 / 30) c.advance(1 / 30); };
  const firing = (c) => pts.filter((_, i) => c.v[i] > 0.4);
  test('a nudge at the front reaches the back as a wave, not all at once', () => {
    const c = makeCortex(pts);
    c.poke(0.5, 0.15, 0.75, 0.2);
    run(c, 0.6);
    expect(firing(c).some((p) => p[2] > 0.2)).toBe(true);
    expect(firing(c).some((p) => p[2] < -0.8)).toBe(false);
    let arrived = false;
    for (let t = 0; t < 6 && !arrived; t += 0.1) { run(c, 0.1); arrived = firing(c).some((p) => p[2] < -0.8); }
    expect(arrived).toBe(true);
  });
  test('values stay bounded over a long run', () => {
    const c = makeCortex(pts, [[10, 200], [300, 40]]);
    run(c, 60);
    for (let i = 0; i < pts.length; i++) { expect(c.v[i]).toBeGreaterThanOrEqual(0); expect(c.v[i]).toBeLessThanOrEqual(1.2); expect(c.w[i]).toBeLessThan(4); }
  });
  test('a fibre carries the signal and starts a wave where it lands', () => {
    const c = makeCortex(pts, [[0, 200]]);
    c.poke(...pts[0]);
    run(c, 0.1);
    expect(c.age[0]).toBeGreaterThanOrEqual(0);
    run(c, 1.25);
    expect(Math.max(c.v[199], c.v[200], c.v[201])).toBeGreaterThan(0.4);
  });
});

describe('hero artwork', () => {
  test('a still image with a slot for the live version; the photo is gone', () => {
    loadPage();
    expect(document.querySelector('#about .neuro__art img').getAttribute('src')).toBe('/home/neuro.webp');
    expect(document.querySelector('#about [data-neuro-canvas]').getAttribute('aria-hidden')).toBe('true');
    expect(document.querySelector('#about [data-hero-bg]')).not.toBeNull();
    expect(document.documentElement.innerHTML).not.toMatch(/portrait(-800)?\.webp/);
  });
});
