import { describe, expect, test } from 'vitest';
import { canRun3D, ONLY_2G } from '../scene/capable.js';

const env = (over = {}) => ({
  matchMedia: (q) => ({ matches: over.reduce && q.includes('reduced-motion') }),
  navigator: { hardwareConcurrency: 8, deviceMemory: 8, connection: { effectiveType: '4g', saveData: false }, ...over.nav },
  createCanvas: over.createCanvas || (() => ({ getContext: () => ({}) })),
});

describe('canRun3D', () => {
  test('a capable device gets the 3D scene', () => expect(canRun3D(env())).toBe(true));
  test('missing deviceMemory / connection info is allowed', () =>
    expect(canRun3D(env({ nav: { deviceMemory: undefined, connection: undefined } }))).toBe(true));
  test('reduced motion → no 3D', () => expect(canRun3D(env({ reduce: true }))).toBe(false));
  test('Save-Data → no 3D', () => expect(canRun3D(env({ nav: { connection: { effectiveType: '4g', saveData: true } } }))).toBe(false));
  test.each(['slow-2g', '2g', '3g'])('%s connection → no 3D', (t) =>
    expect(canRun3D(env({ nav: { connection: { effectiveType: t } } }))).toBe(false));
  test('the home page artwork runs on a line Chrome calls 3g, but not on 2g', () => {
    const on = (t) => canRun3D(env({ nav: { connection: { effectiveType: t } } }), ONLY_2G);
    expect([on('4g'), on('3g'), on('2g'), on('slow-2g')]).toEqual([true, true, false, false]);
  });
  test('under 4 GB memory → no 3D', () => expect(canRun3D(env({ nav: { deviceMemory: 2 } }))).toBe(false));
  test('under 4 cores → no 3D', () => expect(canRun3D(env({ nav: { hardwareConcurrency: 2 } }))).toBe(false));
  test('no WebGL → no 3D', () => expect(canRun3D(env({ createCanvas: () => ({ getContext: () => null }) }))).toBe(false));
  test('WebGL that throws → no 3D', () =>
    expect(canRun3D(env({ createCanvas: () => ({ getContext: () => { throw new Error('boom'); } }) }))).toBe(false));
});
