import { describe, expect, test } from 'vitest';
import { ARTWORK, hemisphere, lowerRings, outward } from '../scene/neuroMath.js';
import { makeCortex } from '../scene/cortex.js';
import { cordPlan, diveAt, drawAt, focusAt, sinceSignal, SIGNAL, wirePlan } from '../scene/nervePath.js';
import PATH from '../scene/neuroPath.js';
import SIGN from '../scene/signPath.js';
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

describe('the signature', () => {
  test('three pen strokes: the S, the stem and the bowl of the D, each with a real width', () => {
    expect(SIGN).toHaveLength(3);
    for (const s of SIGN) { expect(s.length % 3).toBe(0); for (let i = 2; i < s.length; i += 3) expect(s[i]).toBeGreaterThan(0); }
  });
});

describe('the cord and its wires', () => {
  const sec = (y, h) => ({ x: 0, y, w: 1440, h });
  const L = { width: 1440, hero: sec(0, 810), ai: sec(810, 810), branding: sec(1620, 810), work: sec(2430, 810), web: sec(3240, 810) };
  L.titles = [['ai', 866, 1084], ['branding', 215, 1890], ['work', 400, 2515], ['web', 250, 3590]].map(([id, x, y]) => ({ id, dot: {}, x, y, r: 4, title: { x: id === 'ai' ? 750 : 50, y: y - 70, w: 320, h: 80 } }));
  for (const mobile of [false, true]) test(`runs down the whole page without a jump while diving (${mobile ? 'phone' : 'desktop'})`, () => {
    const tip = { x: mobile ? 800 : 1100, y: mobile ? 380 : 690, z: -0.3 }, { from, to } = cordPlan(L, tip, { mobile });
    expect(from).toHaveLength(to.length);
    expect(from[0]).toMatchObject({ x: tip.x, y: tip.y });
    expect(from.slice(2)).toEqual(to.slice(2)); // only the top moves
    for (const list of [from, to]) list.forEach((p, i) => { expect(p.r).toBeGreaterThan(0); if (i) expect(p.y).toBeGreaterThan(list[i - 1].y); });
    expect(to.at(-1).y).toBe(L.web.y + L.web.h);
  });
  test('one wire per main title, ending exactly on its dot, whichever side the cord is on', () => {
    for (const x of [300, 1200]) {
      const wires = wirePlan(L, () => x);
      expect(wires.map((w) => w.id)).toEqual(['ai', 'branding', 'work', 'web']);
      wires.forEach((w, i) => { expect(w.points.at(-1)).toEqual([L.titles[i].x, L.titles[i].y]); expect(w.points[0][0]).toBe(x); });
    }
  });
  test('a wire from the left passes under the words, not through them', () => {
    const [ai] = wirePlan(L, () => 360), t = L.titles[0];
    for (const [x, y] of ai.points) if (x > t.title.x && x < t.x) expect(y).toBeGreaterThanOrEqual(t.title.y + t.title.h);
  });
  test('the dive and the wires follow the scroll both ways and stay in range', () => {
    expect([diveAt(0, 800), diveAt(5000, 800)]).toEqual([0, 1]);
    expect(diveAt(300, 800)).toBeGreaterThan(diveAt(200, 800));
    expect([drawAt(2000, 0, 800), drawAt(2000, 1900, 800)]).toEqual([0, 1]);
  });
  test('the hero is sharp and bright; after it the artwork steps back for the content, by degrees', () => {
    expect(focusAt(0, 800, 800)).toEqual({ blur: 0, light: 1, hush: 0 });
    const ai = focusAt(800, 800, 800), next = focusAt(1600, 800, 800);
    expect(ai.blur).toBeGreaterThan(0); expect(next.blur).toBeGreaterThan(ai.blur);
    expect(ai.light).toBeLessThan(1); expect(next.light).toBeLessThan(ai.light); expect(next.light).toBeGreaterThan(0.3);
    expect(next.hush).toBeCloseTo(1); expect(ai.hush).toBeLessThan(next.hush);
  });
  test('no section carries a number label', () => {
    loadPage();
    expect(document.querySelector('main').textContent).not.toMatch(/0\d\s*\/\s/);
  });
  test('a signal reaches a point later the farther down it is, then comes round again', () => {
    expect(sinceSignal(1, SIGNAL.speed)).toBeCloseTo(0);
    expect(sinceSignal(1.5, SIGNAL.speed)).toBeCloseTo(0.5);
    expect(sinceSignal(1 + SIGNAL.gap / SIGNAL.speed + 0.2, SIGNAL.speed)).toBeCloseTo(0.2);
  });
  test('every section after the first has a title that ends in a dot for its wire', () => {
    loadPage();
    for (const id of ['ai', 'branding', 'work', 'web']) expect(document.querySelectorAll(`#${id} h2 .end`)).toHaveLength(1);
  });
});

describe('hero artwork', () => {
  test('the portrait is there from the first paint, with a still for reduced motion and a slot for the live version', () => {
    loadPage();
    expect(document.querySelector('#about .opening img').getAttribute('src')).toBe('/home/hero-film/poster.webp');
    const still = document.querySelector('#about .opening source');
    expect([still.getAttribute('media'), still.getAttribute('srcset')]).toEqual(['(prefers-reduced-motion: reduce)', '/home/hero-film/reduced-motion.webp']);
    expect(document.querySelector('#about [data-hero-bg]').getAttribute('aria-hidden')).toBe('true');
    expect(document.querySelector('[data-neuro-canvas]').getAttribute('aria-hidden')).toBe('true');
    expect(document.querySelector('#about .opening .neuro__art')).not.toBeNull();
    expect(document.documentElement.innerHTML).not.toMatch(/portrait(-800)?\.webp|neuro(-800)?\.webp/);
  });
  test('the film is not in the page itself, so without scripts or with reduced motion it is never downloaded', () => {
    loadPage();
    expect(document.querySelector('#about').innerHTML + document.head.innerHTML).not.toMatch(/\.mp4|<video/);
  });
});
