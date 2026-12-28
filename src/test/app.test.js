import { describe, beforeEach, expect, test } from 'vitest';
import { BRAND, PALETTE } from '../config.js';
import { loadPage } from './page.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

describe('page structure', () => {
  let html;
  beforeEach(() => { html = loadPage(); });

  test('no brand token is left unreplaced', () => {
    expect(html).not.toMatch(/%BRAND\.\w+%/);
  });

  test('one h1 with my name', () => {
    expect($$('h1')).toHaveLength(1);
    expect($('h1').textContent).toMatch(/Sashiranka\s*D\. Fernando/);
  });

  test('every in-page link points to an existing id', () => {
    for (const a of $$('a[href^="#"]')) {
      expect(document.getElementById(a.getAttribute('href').slice(1)), a.outerHTML).not.toBeNull();
    }
  });

  test('every image has alt, width and height', () => {
    for (const img of $$('img')) {
      expect(img.hasAttribute('alt'), img.outerHTML).toBe(true);
      expect(img.getAttribute('width'), img.outerHTML).toBeTruthy();
      expect(img.getAttribute('height'), img.outerHTML).toBeTruthy();
    }
  });

  test('images below the first screen are lazy', () => {
    for (const img of $$('main img, footer img')) {
      if (img.closest('#about')) continue;
      expect(img.getAttribute('loading'), img.outerHTML).toBe('lazy');
    }
  });

  test('links that open a new tab are rel="noopener noreferrer"', () => {
    for (const a of $$('a[target="_blank"]')) expect(a.getAttribute('rel')).toBe('noopener noreferrer');
  });

  test('free consultation is the main call to action', () => {
    const cta = $('#about .cta');
    expect(cta.textContent).toMatch(/free consultation/i);
    expect(cta.getAttribute('href')).toBe(`mailto:${BRAND.email}?subject=Free%20consultation`);
  });

  test('kept: Cloudflare beacon, canonical, OG/Twitter tags and favicons', () => {
    const beacon = $('script[src="https://static.cloudflareinsights.com/beacon.min.js"]');
    expect(beacon.getAttribute('data-cf-beacon')).toContain('8ff7fc2e9f5e4881bfa5cd6faf012e49');
    expect($('link[rel="canonical"]').getAttribute('href')).toBe('https://sashiranka.me/');
    expect($('meta[property="og:image"]').getAttribute('content')).toBe('https://sashiranka.me/share-2027.jpg');
    expect($('meta[property="og:title"]').getAttribute('content')).toContain('Sashiranka');
    expect($('meta[name="twitter:card"]').getAttribute('content')).toBe('summary_large_image');
    expect($('link[rel="icon"][href="/favicon.svg?v=2"]')).not.toBeNull();
    expect($('link[rel="apple-touch-icon"]')).not.toBeNull();
  });

  test('palette tokens match the art direction', () => {
    expect(PALETTE.ink).toBe('#0C0C0B');
    expect(PALETTE.paper).toBe('#F6F3EC');
    expect(PALETTE.accent).toBe('#FF4226');
  });
});

describe('logo slot', () => {
  test('null logo uses the signature mark', () => {
    loadPage('index.html', { ...BRAND, logo: null });
    expect($('.brand__mark').getAttribute('src')).toBe(BRAND.signature);
  });
  test('a logo path replaces it everywhere', () => {
    loadPage('index.html', { ...BRAND, logo: '/brand/logo.svg' });
    expect($('.brand__mark').getAttribute('src')).toBe('/brand/logo.svg');
  });
});
