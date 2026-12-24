import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { renderPage } from '../../plugins/brand.js';
import { BRAND, logoSrc } from '../config.js';

export const ROOT = resolve(__dirname, '../..');
export const SERVICE_PAGES = ['branding', 'form-to-print', 'apps', 'websites', 'ai', 'systems'];
export const CASE_PAGES = ['pgf-coach', 'ranapathi-docs', 'travel-with-tivanka', 'lavindry', 'night-kade-pos', 'overdue'];

// A real page, run through the same build-time transforms as Vite: the live build unless preview is true.
export function loadPage(path = 'index.html', brand = BRAND, { preview = false } = {}) {
  const html = renderPage(readFileSync(resolve(ROOT, path), 'utf8'), { brand: { ...brand, logoSrc: logoSrc(brand) }, root: ROOT, preview });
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
