import { describe, expect, test } from 'vitest';
import { loadPage } from './page.js';
import { cineFx, initReveal } from '../cinema.js';

describe('cineFx: a section recedes as it leaves the top of the screen', () => {
  test('at rest while its bottom is below the fold', () => {
    expect(cineFx(0, 900, 900)).toEqual({ scale: 1, radius: 0, dim: 1 });
    expect(cineFx(400, 1300, 900)).toEqual({ scale: 1, radius: 0, dim: 1 });
  });
  test('a short section fully on screen is at rest (not dimmed)', () => {
    expect(cineFx(0, 400, 900)).toEqual({ scale: 1, radius: 0, dim: 1 });
    expect(cineFx(300, 700, 900)).toEqual({ scale: 1, radius: 0, dim: 1 });
  });
  test('halfway out: smaller, rounded, darker', () => {
    const f = cineFx(-450, 450, 900);
    expect(f.scale).toBeCloseTo(0.96, 3); expect(f.radius).toBeCloseTo(14, 3); expect(f.dim).toBeCloseTo(0.725, 3);
  });
  test('fully gone: clamps at the end values', () => {
    expect(cineFx(-2000, -100, 900)).toEqual({ scale: 0.92, radius: 28, dim: 0.45 });
  });
});

describe('section looks', () => {
  test('one background runs behind every home section: none paints its own', () => {
    loadPage();
    expect(document.querySelector('main > .backdrop[data-cords]').getAttribute('aria-hidden')).toBe('true');
    expect(document.querySelector('main > section.paper, .crystal')).toBeNull();
  });
  test('the studio section shows the heads in one card, with a name under each face', () => {
    loadPage();
    const card = document.querySelector('#studio .heads');
    expect(card.querySelector('h3').textContent).toBe('Directors & Heads');
    expect(card.querySelectorAll('li')).toHaveLength(6);
    const last = [...card.querySelectorAll('li')].at(-1);
    expect(last.querySelector('b').textContent).toBe('Tineesha Logeeth');
    expect(last.querySelector('a').getAttribute('href')).toBe('https://develogenz.dev/tineesha/');
    expect(card.querySelector('.heads__back').getAttribute('alt')).toContain('Tineesha Logeeth');
  });
});

describe('initReveal', () => {
  test('tags content in every section after the first, numbering it in order', () => {
    loadPage();
    globalThis.IntersectionObserver = class { observe() {} unobserve() {} };
    initReveal(document, { motion: true });
    expect(document.querySelector('#about .rv')).toBeNull();
    const work = [...document.querySelectorAll('#work .rv')];
    expect(work.length).toBeGreaterThan(2);
    expect(work.map((el) => el.style.getPropertyValue('--i'))).toEqual(work.map((_, i) => String(Math.min(i, 4))));
  });
  test('watches every piece on its own, so a section taller than the screen still shows all its cards', () => {
    loadPage();
    const seen = [];
    globalThis.IntersectionObserver = class { observe(el) { seen.push(el); } unobserve() {} };
    initReveal(document, { motion: true });
    const cards = [...document.querySelectorAll('#work .work')];
    expect(cards.length).toBeGreaterThan(4);
    for (const c of cards) expect(seen).toContain(c);
    expect(seen.some((el) => el.tagName === 'SECTION')).toBe(false);
  });
  test('does nothing with reduced motion (content stays visible)', () => {
    loadPage();
    initReveal(document, { motion: false });
    expect(document.querySelector('.rv')).toBeNull();
  });
});
