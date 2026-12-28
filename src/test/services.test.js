import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, test } from 'vitest';
import { loadPage, ROOT, SERVICE_PAGES, servesPath } from './page.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const ALL = ['index.html', ...SERVICE_PAGES.map((p) => `services/${p}/index.html`)];

describe.each(ALL)('%s', (path) => {
  let html;
  beforeEach(() => { html = loadPage(path); });

  test('no unreplaced tokens or includes', () => {
    expect(html).not.toMatch(/%BRAND\.\w+%|%FILM:|<!--\s*(include|gallery):/);
  });
  test('one h1, and the shared header and contact', () => {
    expect($$('h1')).toHaveLength(1);
    expect($('header.top')).not.toBeNull();
    expect($('#contact-box form#brief')).not.toBeNull();
    expect($('#contact a[href^="mailto:"]')).not.toBeNull();
  });
  test('no TODO on the first screen', () => expect($('main > section').textContent).not.toMatch(/TODO/));
  test('every site link resolves (pages, anchors, files)', () => {
    for (const a of $$('a[href^="/"]')) {
      const { ok, file, hash } = servesPath(a.getAttribute('href'));
      expect(ok, `${a.getAttribute('href')} → ${file}`).toBe(true);
      if (hash && file.endsWith('.html')) {
        const target = loadPage(file); // re-render target page to check the anchor
        expect(target.includes(`id="${hash}"`), `${a.getAttribute('href')}`).toBe(true);
        loadPage(path);
      }
    }
    for (const a of $$('a[href^="#"]')) expect(document.getElementById(a.getAttribute('href').slice(1)), a.outerHTML).not.toBeNull();
  });
  test('every image file exists, with alt, width and height', () => {
    for (const img of $$('img')) {
      expect(existsSync(resolve(ROOT, 'public', img.getAttribute('src').slice(1).split('?')[0]))
        || img.getAttribute('src').startsWith('http'), img.getAttribute('src')).toBe(true);
      expect(img.hasAttribute('alt') && img.getAttribute('width') && img.getAttribute('height'), img.outerHTML).toBeTruthy();
    }
  });
  test('no TODO placeholder anywhere in the live page', () => expect(document.body.textContent).not.toMatch(/TODO/));
  test('the light design, on every page: no old stylesheet, no footage hero', () => {
    expect($('body').classList.contains('home')).toBe(true);
    expect($$('link[rel="stylesheet"]').map((l) => l.getAttribute('href'))).toContain('/src/home.css');
    expect($('.cine')).toBeNull();
  });
  test('canonical URL matches the page', () => {
    const expected = path === 'index.html' ? 'https://sashiranka.me/' : `https://sashiranka.me/${path.replace('index.html', '')}`;
    expect($('link[rel="canonical"]').getAttribute('href')).toBe(expected);
    expect($('script[src*="cloudflareinsights"]')).not.toBeNull();
  });
});

describe('services pages content rules', () => {
  test('AI page: no case studies, client names or numeric claims', () => {
    loadPage('services/ai/index.html');
    expect($('.case')).toBeNull();
    expect($('main').textContent).not.toMatch(/\d+\s*(%|\+?\s*clients|projects|customers served)/i);
  });
  test('Form to Print keeps both case studies and their live links', () => {
    loadPage('services/form-to-print/index.html');
    const hrefs = $$('.case__link').map((a) => a.href);
    expect(hrefs).toContain('https://sashiranka-live.github.io/Salte-n-Fade-admin-portal-business-hub/');
    expect(hrefs).toContain('https://sashiranka-live.github.io/Inspired-College-C-hub/');
  });
  test('Websites shows Nestora live and the Tivanka case study, no Free Paradise', () => {
    loadPage('services/websites/index.html');
    expect($$('.case__link').map((a) => a.href)).toContain('https://retail.nestora-21x.pages.dev/');
    expect($('a[href="/projects/travel-with-tivanka/"]')).not.toBeNull();
    expect($('main').innerHTML).not.toMatch(/Paradise/i);
  });
  test('the example chat is labelled as an illustration', () => {
    loadPage('services/ai/index.html');
    expect($('.mock__label').textContent).toMatch(/illustration/i);
  });
  test('one font family: SF Pro from the device, then Inter', () => {
    const css = ['base', 'home', 'case'].map((f) => readFileSync(resolve(ROOT, `src/${f}.css`), 'utf8')).join(' ');
    expect(css).toMatch(/--f-text:-apple-system,BlinkMacSystemFont,'SF Pro Display'/);
    expect(css).not.toMatch(/Archivo|JetBrains|Poppins|Inter Tight/);
  });
});

describe('header nav', () => {
  test('the same five links on every page, pointing at the home sections', () => {
    for (const path of ALL) {
      loadPage(path);
      expect($$('.top nav a').map((a) => a.getAttribute('href'))).toEqual(['/#about', '/#services', '/#work', '/#process', '/#studio']);
    }
  });
  test('the footer lists all five service pages', () => {
    loadPage();
    expect($$('#contact a[href^="/services/"]').map((a) => a.getAttribute('href'))).toEqual(['websites', 'apps', 'systems', 'branding', 'ai'].map((p) => `/services/${p}/`));
  });
});
