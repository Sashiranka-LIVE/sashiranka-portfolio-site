import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { initTour } from '../tour.js';
import { loadPage, ROOT } from './page.js';

const $ = (s, r = document) => r.querySelector(s);

describe.each(['services/websites/index.html'])('Nestora tour on %s', (path) => {
  beforeEach(() => loadPage(path));
  test('a framed, muted, inline video with local sources and a poster that exist', () => {
    const v = $('[data-tour] video');
    expect(v.hasAttribute('muted') && v.hasAttribute('playsinline')).toBe(true);
    expect(v.getAttribute('preload')).toBe('none');
    for (const src of [v.getAttribute('poster'), ...[...v.querySelectorAll('source')].map((s) => s.getAttribute('src'))]) {
      expect(src).toMatch(/^\/video\/nestora-tour/);
      expect(existsSync(resolve(ROOT, 'public', src.slice(1))), src).toBe(true);
    }
    expect($('[data-tour] .tour__url').getAttribute('href')).toBe('https://retail.nestora-21x.pages.dev/');
  });
});

describe('initTour', () => {
  let root, v, paused, ioCb;
  const setup = (autoplay) => {
    loadPage('services/websites/index.html');
    root = $('[data-tour]');
    v = $('video', root);
    paused = true; ioCb = null;
    Object.defineProperty(v, 'paused', { get: () => paused, configurable: true });
    v.play = vi.fn(() => { paused = false; return Promise.resolve(); });
    v.pause = vi.fn(() => { paused = true; });
    globalThis.IntersectionObserver = class { constructor(cb) { ioCb = cb; } observe() {} disconnect() {} };
    initTour(root, { autoplay });
  };

  test('the visitor plays it: native controls, and no page wires it to play by itself', async () => {
    setup(true);
    expect(root.querySelectorAll('button, input')).toHaveLength(0);
    expect(v.hasAttribute('controls')).toBe(true);
    const { readFileSync } = await import('node:fs');
    for (const f of ['src/home.js', 'src/case.js', 'src/branding.js']) expect(readFileSync(f, 'utf8')).not.toMatch(/initTours?\(/);
    expect(v.hasAttribute('loop')).toBe(true);
  });
  test('plays muted when scrolled into view and pauses when it leaves', () => {
    setup(true);
    ioCb([{ isIntersecting: true }]);
    expect(v.play).toHaveBeenCalled();
    expect(v.muted).toBe(true);
    ioCb([{ isIntersecting: false }]);
    expect(v.pause).toHaveBeenCalled();
  });
  test('with reduced motion it never starts', () => {
    setup(false);
    expect(ioCb).toBeNull();
    expect(v.play).not.toHaveBeenCalled();
  });
});
