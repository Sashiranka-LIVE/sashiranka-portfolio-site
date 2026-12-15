import { describe, expect, test } from 'vitest';
import { curvePoint, ribScale, ribTwist, RIBS } from '../scene/sculptureMath.js';
import { loadPage } from './page.js';

describe('sculpture maths', () => {
  test('the loop is closed: the curve ends where it starts', () => {
    const a = curvePoint(0), b = curvePoint(1);
    for (const k of ['x', 'y', 'z']) expect(b[k]).toBeCloseTo(a[k], 6);
  });
  test('the ribbon twist closes too (a whole number of half turns)', () => {
    expect((ribTwist(1) - ribTwist(0)) / Math.PI % 1).toBeCloseTo(0, 6);
  });
  test('the ripple stays gentle: rib scale within 0.85..1.15 at any point and time', () => {
    for (let u = 0; u <= 1; u += 0.013) for (let t = 0; t < 20; t += 0.7) {
      const s = ribScale(u, t);
      expect(s).toBeGreaterThanOrEqual(0.85); expect(s).toBeLessThanOrEqual(1.15);
    }
  });
  test('enough ribs to read as the sculpture, few enough for phones', () => {
    expect(RIBS.desktop).toBeGreaterThanOrEqual(300);
    expect(RIBS.mobile).toBeLessThan(RIBS.desktop);
  });
});

describe('AI section keeps the image as the fallback and has a slot for the live sculpture', () => {
  test('image stays; canvas slot is present and hidden from screen readers', () => {
    loadPage();
    expect(document.querySelector('#ai .sculpture img')).not.toBeNull();
    expect(document.querySelector('#ai .sculpture [data-sculpture-canvas]').getAttribute('aria-hidden')).toBe('true');
  });
});
