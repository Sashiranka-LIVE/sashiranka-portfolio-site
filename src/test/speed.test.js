// Dec 2026: no video plays or downloads by itself anywhere on the site; Night කඩේ POS is off the site.
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { WORKS } from '../projects.js';
import { CASE_PAGES, loadPage } from './page.js';

describe('no video plays by itself', () => {
  test('the home page has no video at all', () => {
    loadPage();
    expect(document.querySelectorAll('video')).toHaveLength(0);
  });
  test.each(CASE_PAGES)('the %s promo waits for a tap and downloads nothing before it', (slug) => {
    loadPage(`projects/${slug}/index.html`);
    for (const v of document.querySelectorAll('video')) {
      expect(v.hasAttribute('controls')).toBe(true);
      expect(v.getAttribute('preload')).toBe('none');
      expect(v.hasAttribute('autoplay')).toBe(false);
    }
  });
  test('service page films never get their sources: the hero never loads them', () => {
    const src = readFileSync('src/hero/HeroSection.js', 'utf8');
    expect(src).toMatch(/autoplay: false/);
    expect(src).not.toMatch(/canPlayVideo\(\)/);
  });
  test('no card asks for a loop', () => {
    for (const w of WORKS) expect(w.media.loop).toBeUndefined();
  });
});

describe('Night කඩේ POS is off the site', () => {
  test('not in the work, and no page or files for it', () => {
    expect(WORKS.find((w) => /night/i.test(w.slug))).toBeUndefined();
    expect(existsSync('projects/night-kade-pos')).toBe(false);
    expect(existsSync('public/projects/night-kade-pos')).toBe(false);
    loadPage();
    expect(document.body.textContent).not.toMatch(/Night\s*කඩේ/);
  });
});
