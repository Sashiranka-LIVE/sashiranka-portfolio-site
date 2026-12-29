import { beforeEach, describe, expect, test } from 'vitest';
import { existsSync } from 'node:fs';
import { loadPage } from './page.js';
import { canDraw } from '../strands/capable.js';
import { peopleOn } from '../strands/people.js';
import { frontAt, knob, plan } from '../strands/route.js';

const ids = ['ai', 'branding', 'work', 'web'];
const sections = ['services', 'work', 'process', 'studio']; // the sections that own those four titles (cords.js)
const page = (W, mobile) => { // a page of plausible sizes
  const h = mobile ? 2.6 * W : 0.8 * W, sec = (i) => ({ y: 0.62 * W + i * h, h }), end = (i) => ({ x: (mobile ? 0.72 : 0.38) * W, y: sec(i).y + (mobile ? 0.55 : 0.17) * W, r: 0.006 * W });
  return { W, mobile, hero: { y: 0, h: 0.62 * W }, art: { x: 0, y: 0, k: W / 1612 }, ...Object.fromEntries(ids.map((id, i) => [id, sec(i)])), ends: Object.fromEntries(ids.map((id, i) => [id, end(i)])), foot: 0.62 * W + 4 * h };
};

describe.each([['desktop', page(1440, false)], ['phone', page(390, true)]])('where the strands run: %s', (_, L) => {
  const P = plan(L);
  test('every number is a number, and the bundle runs from the brain to the foot of the page', () => {
    for (const st of P.strands) for (const p of st.pts) for (const k of ['x', 'y', 'nx', 'ny', 's', 'r', 'sway']) expect(Number.isFinite(p[k])).toBe(true);
    expect(P.strands[0].pts[0].y).toBeLessThan(L.hero.h);
    expect(P.strands[0].pts.at(-1).y).toBeGreaterThan(L.foot);
  });
  test('one strand reaches each title, and its messengers land on the full stop', () => {
    expect(P.gaps.filter((g) => g.title).map((g) => g.title)).toEqual(ids);
    for (const g of P.gaps.filter((q) => q.title)) {
      expect([g.to.x, g.to.y]).toEqual([L.ends[g.title].x, L.ends[g.title].y]);
      const tip = P.strands.find((s) => s.title === g.title).pts.at(-1);
      expect(Math.hypot(tip.x - g.from.x, tip.y - g.from.y)).toBeLessThan(1);
      expect(tip.x).toBeGreaterThan(g.to.x); // it stops beside the words, not on them
    }
  });
  test('the strands grow with the scroll and never shrink as you go further down', () => {
    let was = -1; for (let y = 0; y < L.foot; y += 50) { const f = frontAt(P.reach, y); expect(f).toBeGreaterThanOrEqual(was); was = f; }
    expect(frontAt(P.reach, 0)).toBeLessThan(frontAt(P.reach, L.foot));
  });
});

describe.each([['desktop', page(1440, false)], ['phone', page(390, true)]])('the strands meet the people: %s', (_, L) => {
  const m = L.mobile, y = L.ends.web.y, me = m ? { x: 21, y: y + 300, w: 320, h: 319 } : { x: 707, y: y + 80, w: 389, h: 388 };
  const stage = m ? { x: 21, y: me.y + 460, w: 348, h: 303 } : { x: 54, y: me.y + 560, w: 1332, h: 339 };
  const people = peopleOn(me, stage, m), P = plan({ ...L, people }), ways = P.strands.filter((s) => s.head != null);
  test('the bundle ends behind his head, and one strand goes from there to each of the six heads', () => {
    for (const st of P.strands) for (const p of st.pts) for (const k of ['x', 'y', 'nx', 'ny', 's', 'r', 'sway']) expect(Number.isFinite(p[k])).toBe(true);
    const tip = P.strands[0].pts.at(-1);
    expect(Math.hypot(tip.x - people.me.x, tip.y - people.me.y)).toBeLessThan(0.1 * me.w);
    expect(ways).toHaveLength(6);
    for (const w of ways) {
      const a = w.pts[0], b = w.pts.at(-1), h = people.heads[w.head];
      expect(Math.hypot(a.x - people.me.x, a.y - people.me.y)).toBeLessThan(1);
      expect(Math.hypot(b.x - h.x, b.y - h.y)).toBeLessThan(0.3 * people.size); // hidden behind the head
      expect(a.s).toBeGreaterThanOrEqual(P.strands[0].pts.at(-1).s - 1); // it only starts once the bundle has reached him
    }
  });
  test('they have all arrived once the heads are in view', () => {
    expect(frontAt(P.reach, stage.y + stage.h)).toBeGreaterThanOrEqual(Math.max(...ways.map((w) => w.pts.at(-1).s)) - 1);
  });
});

test('a strand ends in a bulb: wider than the strand, closed at the tip', () => {
  expect(knob(0, 10)).toBeCloseTo(0); expect(knob(19, 10)).toBeCloseTo(1.9); expect(knob(200, 10)).toBeCloseTo(1);
});

describe('canDraw', () => {
  const gl = { getContext: () => ({ getExtension: () => null }) };
  test('any browser with WebGL 2, Data Saver on or not', () => {
    expect(canDraw({}, () => gl)).toBe(true);
    expect(canDraw({ connection: { saveData: true } }, () => gl)).toBe(true);
    expect(canDraw({}, () => ({ getContext: () => null }))).toBe(false);
    expect(canDraw({}, () => { throw new Error('no'); })).toBe(false);
  });
});

describe('hero artwork', () => {
  beforeEach(() => loadPage());
  test('the whole artwork is in the page, so it shows without scripts or WebGL', () => {
    const [brain, man] = document.querySelectorAll('#about [data-figure] img');
    expect(man.alt).toMatch(/portrait of Sashiranka/i); expect(brain.getAttribute('alt')).toBe('');
    for (const img of [brain, man]) for (const s of img.getAttribute('srcset').split(', ')) expect(existsSync(`public${s.split(' ')[0]}`)).toBe(true);
    expect(document.querySelector('#about [data-brain]').getAttribute('aria-hidden')).toBe('true');
  });
  test('every section after the hero has a title that ends in a dot for its strand', () => {
    for (const id of sections) expect(document.querySelectorAll(`#${id} h2 .end`)).toHaveLength(1);
  });
  test('no section carries a number label', () => {
    expect(document.querySelector('main').textContent).not.toMatch(/0\d\s*\/\s/);
  });
});
