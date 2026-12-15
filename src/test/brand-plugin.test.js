import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { findTodos, galleryHtml, includePartials, injectBrand, injectFilm } from '../../plugins/brand.js';
import { mkdirSync } from 'node:fs';

const brand = { name: 'Sashiranka D. Fernando', company: 'ACME (Pvt) Ltd', companyTodo: false, email: 'a@b.c' };
const tmp = () => mkdtempSync(join(tmpdir(), 'gal-'));

describe('injectBrand', () => {
  test('replaces %BRAND.key% tokens', () => {
    expect(injectBrand('<p>%BRAND.name% · %BRAND.email%</p>', brand)).toBe('<p>Sashiranka D. Fernando · a@b.c</p>');
  });
  test('a TODO company renders as a todo mark', () => {
    const out = injectBrand('<p>%BRAND.company%</p>', { ...brand, companyTodo: true });
    expect(out).toContain('class="todo"');
    expect(out).toContain('data-todo="Company legal name"');
  });
  test('the company name is HTML-escaped', () => {
    expect(injectBrand('%BRAND.company%', { ...brand, company: 'A & B' })).toBe('A &amp; B');
  });
});

describe('galleryHtml', () => {
  test('missing or empty folder gives a TODO card', () => {
    const out = galleryHtml(join(tmp(), 'nope'), { kind: 'branding', base: '/work/branding/' });
    expect(out).toContain('class="todo"');
    expect(out).not.toContain('<img');
  });
  test('file names are URL-encoded, alt is derived and escaped, and flagged TODO', () => {
    const d = tmp();
    writeFileSync(join(d, 'logo & kit 1.webp'), '');
    const out = galleryHtml(d, { kind: 'branding', base: '/work/branding/' });
    expect(out).toContain('src="/work/branding/logo%20%26%20kit%201.webp"');
    expect(out).toContain('alt="Logo &amp; kit 1"');
    expect(out).toContain('data-todo="Alt text: logo &amp; kit 1.webp"');
    expect(out).toContain('loading="lazy"');
  });
  test('captions.json alt wins, and size variants become srcset, not entries', () => {
    const d = tmp();
    writeFileSync(join(d, 'cafe.webp'), '');
    writeFileSync(join(d, 'cafe-800.webp'), '');
    writeFileSync(join(d, 'captions.json'), JSON.stringify({ 'cafe.webp': { alt: 'Cafe brand kit', caption: 'Logo and menu' } }));
    const out = galleryHtml(d, { kind: 'branding', base: '/work/branding/' });
    expect(out.match(/<figure/g)).toHaveLength(1);
    expect(out).toContain('alt="Cafe brand kit"');
    expect(out).toContain('<figcaption>Logo and menu</figcaption>');
    expect(out).toContain('/work/branding/cafe-800.webp 800w');
    expect(out).not.toContain('data-todo');
  });
});

describe('findTodos', () => {
  test('lists data-todo labels', () => {
    expect(findTodos('<mark class="todo" data-todo="A">x</mark> <mark class="todo" data-todo="B">y</mark>')).toEqual(['A', 'B']);
  });
});

describe('injectFilm', () => {
  const html = '<section data-film="%FILM:studio-loop.state%"><video %FILM:studio-loop.poster%></video></section>';
  test('no footage → missing, and no poster attribute (no 404s)', () => {
    expect(injectFilm(html, tmp())).toBe('<section data-film="missing"><video ></video></section>');
  });
  test('footage and poster present → ready, with poster', () => {
    const root = tmp();
    mkdirSync(join(root, 'public/video'), { recursive: true });
    writeFileSync(join(root, 'public/video/studio-loop.mp4'), '');
    writeFileSync(join(root, 'public/video/studio-loop-poster.webp'), '');
    expect(injectFilm(html, root)).toBe('<section data-film="ready"><video poster="/video/studio-loop-poster.webp"></video></section>');
  });
});

describe('includePartials', () => {
  test('replaces <!-- include:name --> with partials/name.html, recursively once', () => {
    const root = tmp();
    mkdirSync(join(root, 'partials'));
    writeFileSync(join(root, 'partials/header.html'), '<header>%BRAND.name%</header>');
    expect(includePartials('<body><!-- include:header --></body>', root)).toBe('<body><header>%BRAND.name%</header></body>');
  });
  test('a missing partial fails loudly', () => {
    expect(() => includePartials('<!-- include:nope -->', tmp())).toThrow(/partials\/nope\.html/);
  });
});
