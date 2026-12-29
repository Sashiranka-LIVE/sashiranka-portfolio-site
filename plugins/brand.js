// Build-time helpers for index.html:
//  - %BRAND.key% tokens are filled from src/config.js (one place for name, company, links, logo)
//  - <!-- gallery:branding --> / <!-- gallery:overdue --> become figures for the files in public/work/<kind>/
//  - every <mark class="todo" data-todo="..."> is listed when building, so placeholders never ship unnoticed
import { existsSync, readdirSync, readFileSync, openSync, readSync, closeSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { applyNeeds, caseBody, packages, processSteps, servicesCards, teamCard, testimonials, trustStrip, whatsapp, workCards, workFilters, workSoftCards } from './sections.js';

export const esc = (s) => String(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const todo = (label, text = `TODO: ${label}`) =>
  `<mark class="todo" data-todo="${esc(label)}">${esc(text)}</mark>`;

export function injectBrand(html, brand) {
  return html.replace(/%BRAND\.(\w+)%/g, (m, key) => {
    if (key === 'company' && brand.companyTodo) return todo('Company legal name', `TODO: ${brand.company}`);
    if (key in brand && brand[key] == null) return todo(`BRAND.${key} in src/config.js`, `TODO: ${key}`);
    return key in brand && brand[key] != null ? esc(brand[key]) : m;
  });
}

export function findTodos(html) {
  return [...html.matchAll(/data-todo="([^"]*)"/g)].map((m) => m[1]);
}

const IMG = /\.(webp|jpe?g|png|avif)$/i;
const VARIANT = /-(\d{3,4})\.(webp|jpe?g|png|avif)$/i;

// Reads pixel size from the file header (PNG, JPEG, WebP). Unknown → null.
export function imageSize(file) {
  let fd;
  try {
    fd = openSync(file, 'r');
    const b = Buffer.alloc(65536);
    const n = readSync(fd, b, 0, b.length, 0);
    if (n >= 24 && b.readUInt32BE(0) === 0x89504e47) return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
    if (n >= 30 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') {
      const kind = b.toString('ascii', 12, 16);
      if (kind === 'VP8X') return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
      if (kind === 'VP8 ') return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
      if (kind === 'VP8L') { const v = b.readUInt32LE(21); return { w: (v & 0x3fff) + 1, h: ((v >> 14) & 0x3fff) + 1 }; }
    }
    if (n >= 4 && b[0] === 0xff && b[1] === 0xd8) {
      let i = 2;
      while (i + 9 < n) {
        if (b[i] !== 0xff) { i++; continue; }
        const marker = b[i + 1];
        if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
          return { w: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5) };
        }
        i += 2 + b.readUInt16BE(i + 2);
      }
    }
  } catch { /* fall through */ } finally { if (fd !== undefined) closeSync(fd); }
  return null;
}

const altFromName = (f) => {
  const s = f.replace(IMG, '').replace(/[-_]+/g, ' ').trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
};

const EMPTY = {
  branding: 'Branding artwork images: add them to public/work/branding/',
  overdue: 'Overdue app screenshots: add them to public/work/overdue/',
};

export function galleryHtml(dir, { kind, base }) {
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => IMG.test(f)).sort() : [];
  const originals = files.filter((f) => !VARIANT.test(f));
  if (!originals.length) {
    return `<div class="gallery__empty">${todo(EMPTY[kind] || `Images for ${kind}`)}</div>`;
  }
  let captions = {};
  const capFile = join(dir, 'captions.json');
  if (existsSync(capFile)) captions = JSON.parse(readFileSync(capFile, 'utf8'));

  const figs = originals.map((f, i) => {
    const stem = f.replace(IMG, '');
    const variants = files
      .filter((v) => v.startsWith(`${stem}-`) && VARIANT.test(v) && v.replace(VARIANT, '') === stem)
      .map((v) => ({ v, w: Number(v.match(VARIANT)[1]) }))
      .sort((a, b) => a.w - b.w);
    const size = imageSize(join(dir, f)) || { w: 1200, h: 1200 };
    const url = (name) => base + encodeURIComponent(name);
    const srcset = variants.length
      ? ` srcset="${[...variants.map(({ v, w }) => `${url(v)} ${w}w`), `${url(f)} ${size.w}w`].join(', ')}" sizes="(min-width: 900px) 33vw, 90vw"`
      : '';
    const cap = captions[f] || {};
    const alt = cap.alt || altFromName(f);
    const altTodo = cap.alt ? '' : ` ${todo(`Alt text: ${f}`, 'TODO: alt text')}`;
    const caption = cap.caption ? `<figcaption>${esc(cap.caption)}</figcaption>` : '';
    return `<figure class="gallery__item gallery__item--${kind}" style="--i:${i}">`
      + `<img src="${url(f)}"${srcset} alt="${esc(alt)}" width="${size.w}" height="${size.h}" loading="lazy" decoding="async" />`
      + `${caption}${altTodo}</figure>`;
  });
  return figs.join('\n');
}

// Background films: %FILM:<name>.state% → ready|missing, %FILM:<name>.poster% → poster attr or nothing.
// Only reference what exists, so a missing file never causes a 404.
export function injectFilm(html, root) {
  const has = (f) => existsSync(resolve(root, 'public/video', f));
  return html
    .replace(/%FILM:([\w-]+)\.state%/g, (_, n) => (has(`${n}.mp4`) || has(`${n}.webm`) ? 'ready' : 'missing'))
    .replace(/%FILM:([\w-]+)\.poster%/g, (_, n) => (has(`${n}-poster.webp`) ? `poster="/video/${n}-poster.webp"` : ''));
}

// Shared markup: <!-- include:header --> → partials/header.html (one level; partials may hold brand tokens).
export function includePartials(html, root) {
  return html.replace(/<!--\s*include:([\w-]+)\s*-->/g, (_, name) => {
    const file = resolve(root, 'partials', `${name}.html`);
    if (!existsSync(file)) throw new Error(`[brand] missing partial: partials/${name}.html`);
    return readFileSync(file, 'utf8').trim();
  });
}

/** Every build-time transform, in order. `preview` keeps TODO placeholders (dev server and preview build). */
export function renderPage(html, { brand, root = process.cwd(), preview = false } = {}) {
  let out = applyNeeds(includePartials(html, root), brand, preview);
  const pk = packages({ preview });
  const blocks = {
    'services:cards': () => servicesCards(),
    'work:filters': () => workFilters(),
    'work:cards': () => workSoftCards(),
    'work:systems': () => workCards((w) => w.cat === 'systems' || w.also.includes('systems')),
    'work:apps': () => workCards((w) => w.cat === 'apps' || w.also.includes('apps')),
    'work:brand': () => workCards((w) => w.cat === 'brand' || w.also.includes('brand')),
    team: () => teamCard({ preview }),
    trust: () => trustStrip({ preview }),
    testimonials: () => testimonials({ preview }),
    process: () => processSteps({ preview }),
    'packages:cards': () => pk.cards,
    'packages:yearly': () => pk.yearly,
    whatsapp: () => whatsapp(brand, { preview }),
    'whatsapp:link': () => whatsapp(brand, { preview, cls: 'line-link' }),
    'whatsapp:quote': () => whatsapp(brand, { preview, cls: 'cta cta--wa', label: 'Send on WhatsApp' }),
  };
  out = out.replace(/<!--\s*(case):([\w-]+)\s*-->/g, (_, k, slug) => caseBody(slug, { preview, brand }))
    .replace(/<!--\s*((?:services|work|packages|whatsapp):[\w-]+|trust|team|testimonials|process|whatsapp)\s*-->/g, (m, key) => (blocks[key] ? blocks[key]() : m))
    .replace(/<!--\s*gallery:(\w+)\s*-->/g, (_, kind) => galleryHtml(resolve(root, 'public/work', kind), { kind, base: `/work/${kind}/` }));
  out = injectFilm(injectBrand(out, brand), root);
  if (preview) {
    // never counted or indexed: no analytics beacon, and search engines are told to stay away
    out = out.replace(/\s*<script[^>]*cloudflareinsights[^>]*><\/script>/, '')
      .replace('</head>', '  <meta name="robots" content="noindex" />\n</head>');
  }
  return out;
}

export function brandPlugin({ brand, root = process.cwd() } = {}) {
  let isBuild = false;
  return {
    name: 'sashiranka-brand',
    configResolved(c) { isBuild = c.command === 'build'; },
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        const preview = !isBuild || process.env.SITE_PREVIEW === '1';
        const out = renderPage(html, { brand, root, preview });
        if (isBuild) {
          const list = findTodos(out);
          if (list.length) console.warn(`\n[brand] ${list.length} TODO placeholder(s) in ${ctx?.path || 'a page'}:\n${list.map((t) => `  - ${t}`).join('\n')}\n`);
        }
        return out;
      },
    },
  };
}
