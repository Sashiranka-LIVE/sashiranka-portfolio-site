import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { galleryHtml, includePartials, injectBrand, injectFilm } from '../../plugins/brand.js';
import { BRAND, logoSrc } from '../config.js';

export const ROOT = resolve(__dirname, '../..');
export const SERVICE_PAGES = ['branding', 'form-to-print', 'apps', 'websites', 'ai'];

// A real page, run through the same build-time transforms as Vite.
export function loadPage(path = 'index.html', brand = BRAND) {
  const raw = includePartials(readFileSync(resolve(ROOT, path), 'utf8'), ROOT);
  const withGalleries = raw.replace(/<!--\s*gallery:(\w+)\s*-->/g, (_, kind) =>
    galleryHtml(resolve(ROOT, 'public/work', kind), { kind, base: `/work/${kind}/` }));
  const html = injectFilm(injectBrand(withGalleries, { ...brand, logoSrc: logoSrc(brand) }), ROOT);
  document.documentElement.innerHTML = html.replace(/^<!doctype html>\s*<html[^>]*>/i, '').replace(/<\/html>\s*$/, '');
  return html;
}

// does a root-relative URL resolve to a file the site serves?
export function servesPath(href) {
  const [path, hash] = href.split('#');
  const file = path === '/' || path === '' ? 'index.html' : path.endsWith('/') ? `${path.slice(1)}index.html` : null;
  if (file) return { ok: existsSync(resolve(ROOT, file)), file, hash };
  return { ok: existsSync(resolve(ROOT, 'public', path.slice(1))), file: `public${path}`, hash };
}
