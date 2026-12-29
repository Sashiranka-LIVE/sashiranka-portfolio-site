// Build-time sections made from src/projects.js and src/config.js.
// `preview` is true on the dev server and in the preview build (SITE_PREVIEW=1): there, anything the site still
// needs from Sashiranka (prices, client words, the WhatsApp number...) shows as a loud TODO. In the live build
// it is left out, so a placeholder never ships.
import { CATEGORIES, PRICES, PROCESS, TESTIMONIALS, CLIENT_LOGOS, WORK_TYPES, WORKS, caseStudies, categoryName, workHref } from '../src/projects.js';
import { esc, todo } from './brand.js';
import { DEMOS } from './demos.js';
import { TEAM } from '../src/team.js';

const ARR = '<svg aria-hidden="true"><use href="#arr"/></svg>';
const RIGHT = '<svg aria-hidden="true"><use href="#right"/></svg>';
const external = (href) => /^https?:/.test(href);
const linkAttrs = (href) => `href="${esc(href)}"${external(href) ? ' target="_blank" rel="noopener noreferrer"' : ''}`;

export const waHref = (number, text) => `https://wa.me/${number}?text=${encodeURIComponent(text)}`;

/** A WhatsApp button, or a TODO in preview, or nothing. */
export function whatsapp(brand, { preview, cls = 'pill', label = 'WhatsApp', text = 'Hi Sashiranka, I’d like to talk about a project.' } = {}) {
  if (brand.whatsapp) return `<a class="${cls} wa" ${linkAttrs(waHref(brand.whatsapp, text))} data-wa>${esc(label)} ${ARR}</a>`;
  return preview ? todo('WhatsApp Business number (BRAND.whatsapp in src/config.js)', 'TODO: WhatsApp button, needs your number') : '';
}

/** Is there something to show for a `needs:` block in the live build? */
export function has(key, brand) {
  switch (key) {
    case 'whatsapp': return !!brand.whatsapp;
    case 'registration': return !!brand.registration;
    case 'testimonials': return TESTIMONIALS.length > 0;
    case 'logos': return CLIENT_LOGOS.length > 0;
    case 'company-email': return false; // a reminder for the preview only
    case 'packages': return Object.values(PRICES).some((v) => v != null);
    default: return false;
  }
}

/** <!-- needs:key --> … <!-- /needs:key -->: kept when there is data, or in preview; otherwise removed. */
export function applyNeeds(html, brand, preview) {
  return html.replace(/<!--\s*needs:([\w-]+)\s*-->([\s\S]*?)<!--\s*\/needs:\1\s*-->/g, (_, key, body) => (preview || has(key, brand) ? body : ''));
}

// the soft buttons' arrow: one pen stroke, thin at the tail, like the signature and the strands' ends
const NIB = '<svg aria-hidden="true"><use href="#nib"/></svg>';

// one small line icon per service, on the coloured tile of its card
const SERVICE_ICONS = {
  ai: '<path d="m8 7-5 5 5 5m8-10 5 5-5 5M14 4l-4 16"/>',
  web: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5 5.5 5 12.5 0 18M12 3c-5 5.5-5 12.5 0 18"/>',
  apps: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>',
  systems: '<path d="M5 2.5v19l2.300-1.700 2.400 1.700 2.300-1.700 2.300 1.700 2.400-1.700 2.300 1.700v-19zM9 8h6m-6 5h6"/>',
  brand: '<path d="m9.5 13.5 9-10c1.200-1.200 3.200.8 2 2l-10 9M9.5 13.5c-3 0-4 1.800-4 4 0 1.5-1 2.5-2.5 3 5 1.5 8.5-.5 8.5-4.5 0-1-1-2.5-2-2.5z"/>',
};
// web stores share the websites' colours, with their own icon
const BAG = '<path d="M5 8h14l1 13H4zM8.500 11V7a3.500 3.500 0 0 1 7 0v4"/>';
// each shape's own size, width and height
const SHAPES = { ai: [543, 560], web: [559, 560], apps: [332, 560], systems: [438, 560], brand: [540, 560] };
// AI & software leads: on phones it is the wide card
const SERVICE_ORDER = ['ai', 'web', 'apps', 'systems', 'brand'];

export function servicesCards() {
  return SERVICE_ORDER.map((id) => CATEGORIES.find((c) => c.id === id)).map((c) => `<a class="svc svc--${c.id}" href="${c.href}" data-cat="${c.id}">
          <img class="svc__shape" src="/home/shapes/${c.id}.webp" alt="" width="${SHAPES[c.id][0]}" height="${SHAPES[c.id][1]}" loading="lazy" decoding="async" />
          <span class="svc__icon"><svg viewBox="0 0 24 24" aria-hidden="true">${SERVICE_ICONS[c.id]}</svg></span>
          <h3>${esc(c.name)}</h3>
          <p>${esc(c.blurb)}</p>
          <span class="svc__go">${NIB}</span>
        </a>`).join('\n        ');
}

export function workFilters() {
  const btn = (id, name) => `<button type="button" class="chip" data-filter="${id}" aria-pressed="${id === 'all'}">${esc(name)}</button>`;
  return [btn('all', 'All work'), ...WORK_TYPES.map((t) => btn(t.id, t.name))].join('');
}

function card(w) {
  const m = w.media;
  const flag = w.concept ? '<span class="case__flag">Concept</span>' : w.case ? '<span class="case__flag case__flag--study">Case study</span>' : '';
  const logo = m.logo
    ? `<span class="case__logo${m.logo.wide ? ' case__logo--wide' : ''}"><img src="${m.logo.src}" alt="${esc(m.logo.alt)}" width="${m.logo.w}" height="${m.logo.h}" loading="lazy" decoding="async" /></span>`
    : m.word ? `<span class="case__logo case__logo--word">${esc(m.word)}<i aria-hidden="true"></i></span>` : '';
  const img = `<img src="${m.card}" alt="${esc(m.alt)}" width="720" height="720" loading="lazy" decoding="async" />`;
  const tags = [categoryName(w.cat), w.platform].map((t) => `<li>${esc(t)}</li>`).join('');
  return `<a class="case" ${linkAttrs(workHref(w))} data-cats="${[w.cat, ...w.also].join(' ')}">
          <div class="frame">${img}${logo}${flag}</div>
          <p class="case__client">${esc(w.client)}${w.kind && w.kind !== w.client ? ` · ${esc(w.kind)}` : ''}</p>
          <h3>${esc(w.name)} ${ARR}</h3>
          <p>${esc(w.result)}</p>
          <ul class="case__tags" aria-label="Category and platform">${tags}</ul>
        </a>`;
}

/** The home page: each work is a soft card like the services above it, with its app icon in the corner. */
const typeOf = (w) => WORK_TYPES.find((t) => t.id === w.type);
const words = (w) => `<span class="svc__icon"><svg viewBox="0 0 24 24" aria-hidden="true">${w.type === 'store' ? BAG : SERVICE_ICONS[typeOf(w).look]}</svg></span>
          <h3>${esc(w.short || w.name)}</h3>
          <p>${w.concept ? '<span class="work__concept">Concept</span> · ' : ''}${esc(w.kind)}</p>`;
const softCard = (w) => `<a class="svc svc--${typeOf(w).look} work" ${linkAttrs(workHref(w))} data-cats="${w.type}">
          <img class="work__logo" src="/home/icons/${w.slug}.webp" alt="" width="400" height="400" loading="lazy" decoding="async" />
          ${words(w)}
          <span class="svc__go">${NIB}</span>
        </a>`;
/** A sample: a design concept shown as a small 3D screen. It is not a link. */
const demoCard = (d) => `<div class="svc svc--${typeOf(d).look} work demo" data-cats="${d.type}">
          <div class="demo__scene${d.type === 'app' ? ' demo__scene--phone' : ''}" aria-hidden="true">${d.html}</div>
          ${words({ ...d, concept: true })}
        </div>`;

export const workSoftCards = () => [...WORKS.filter((w) => w.type).map(softCard), ...DEMOS.map(demoCard)].join('\n        ');
export const workCards = (filter = () => true) => WORKS.filter(filter).map(card).join('\n        ');

/** The studio's heads: one group picture, then a name under every face. */
export function teamCard({ preview }) {
  const one = (p) => {
    if (!p.name) return `<li>${preview ? todo('Name and role of the fourth head (src/team.js)', 'Name?') : ''}</li>`;
    const words = `<b>${esc(p.name)}</b><span>${esc(p.role)}</span>`;
    return `<li>${p.href ? `<a ${linkAttrs(p.href)}>${words}</a>` : words}</li>`;
  };
  const names = TEAM.filter((p) => p.name).map((p) => p.name);
  return `<div class="heads">
          <div class="heads__stage">
            <picture><source media="(max-width: 900px)" srcset="/home/team/heads-1.webp" width="1080" height="500" /><img class="heads__back" src="/home/team/heads-wide.webp" alt="Group portrait: ${esc(names.slice(0, -1).join(', '))} and ${esc(names.at(-1))}" width="2200" height="560" loading="lazy" decoding="async" /></picture>
            <img class="heads__front" src="/home/team/heads-2.webp" alt="" width="1080" height="500" loading="lazy" decoding="async" />
          </div>
          <div class="heads__plate">
            <h3>Directors &amp; Heads</h3>
            <p>The people who lead every project at DEVELOGENZ.</p>
            <ul>${TEAM.map(one).join('')}</ul>
          </div>
        </div>`;
}

export function trustStrip({ preview }) {
  const logos = CLIENT_LOGOS.map((l) => `<li><img src="${l.src}" alt="${esc(l.alt)}" width="${l.w}" height="${l.h}" loading="lazy" decoding="async" /></li>`).join('');
  if (logos) return `<ul class="trust__logos" aria-label="Clients">${logos}</ul>`;
  return preview ? todo('Client logos for the trust strip (CLIENT_LOGOS in src/projects.js), once each client says yes', 'TODO: client logos, once each client says yes') : '';
}

export function testimonials({ preview }) {
  if (TESTIMONIALS.length) {
    return TESTIMONIALS.map((t) => `<figure class="quote">
          <blockquote><p>${esc(t.quote)}</p></blockquote>
          <figcaption>${t.photo ? `<img src="${t.photo}" alt="" width="96" height="96" loading="lazy" decoding="async" />` : ''}<b>${esc(t.name)}</b><span>${esc(t.role)}, ${esc(t.business)}</span></figcaption>
        </figure>`).join('\n        ');
  }
  if (!preview) return '';
  return ['PGF Coach', 'Ranapathi Docs', 'Travel With Tivanka'].map((w) => `<figure class="quote quote--todo">
          <blockquote><p>${todo(`Testimonial: ${w} client (TESTIMONIALS in src/projects.js)`, 'TODO: two or three lines in the client’s own words')}</p></blockquote>
          <figcaption><b>Client name</b><span>Role, business (${esc(w)})</span></figcaption>
        </figure>`).join('\n        ');
}

export function processSteps({ preview }) {
  return PROCESS.map((s, i) => `<li class="step">
          <span class="step__no">${i + 1}</span>
          <h3>${esc(s.name)}</h3>
          <p>${esc(s.line)}</p>
          ${s.time ? `<p class="step__time">${esc(s.time)}</p>` : preview ? `<p class="step__time">${todo(`How long the ${s.name} step usually takes (PROCESS in src/projects.js)`, 'TODO: how long')}</p>` : ''}
        </li>`).join('\n        ');
}

const lkr = (n) => `LKR ${Number(n).toLocaleString('en-US')}`;

export function packages({ preview }) {
  const cards = CATEGORIES.map((c) => {
    const p = PRICES[c.id];
    if (p == null && !preview) return '';
    return `<li class="pack">
          <h3>${esc(c.name)}</h3>
          <p class="pack__from">Starting from</p>
          <p class="pack__price">${p != null ? lkr(p) : todo(`Starting price: ${c.name} (PRICES in src/projects.js)`, 'TODO: LKR')}</p>
          <a class="line-link" href="${c.href}">What’s included ${RIGHT}</a>
        </li>`;
  }).join('');
  const y = PRICES.yearly;
  const yearly = y != null ? `<p class="pack__yearly">Hosting, updates and support: <b>${lkr(y)} a year</b></p>`
    : preview ? `<p class="pack__yearly">Hosting, updates and support: ${todo('Yearly hosting and support package price (PRICES.yearly)', 'TODO: LKR a year')}</p>` : '';
  return { cards, yearly };
}

// ---------- case study pages ----------

export function caseBody(slug, { preview, brand }) {
  const w = WORKS.find((x) => x.slug === slug && x.case);
  if (!w) throw new Error(`[projects] no case study for "${slug}"`);
  const c = w.case;
  const others = caseStudies().filter((x) => x.slug !== slug);
  const next = others[(caseStudies().findIndex((x) => x.slug === slug)) % others.length];
  const missing = (label, text) => (preview ? `<p class="cs__todo">${todo(`${w.name}: ${label} (WORKS in src/projects.js)`, text)}</p>` : '');
  const result = c.result ? `<p class="cs__big">${esc(c.result)}</p>` : missing('result, in the client’s words or numbers', 'TODO: what changed for the client. Ask them; add numbers only if they give them.');
  const quote = c.quote ? `<figure class="quote"><blockquote><p>${esc(c.quote.text)}</p></blockquote><figcaption><b>${esc(c.quote.name)}</b><span>${esc(c.quote.role)}</span></figcaption></figure>`
    : missing('testimonial', 'TODO: two or three lines from the client');
  const showResult = !w.concept && (c.result || preview);
  const showQuote = !w.concept && (c.quote || preview);
  const facts = [
    w.concept ? ['Project', 'Concept'] : ['Client', `${w.client}`], [w.concept ? 'For' : 'Business', w.concept ? w.client : w.kind], ['Platform', w.platform],
    ['Time', c.timeline || (preview && !w.concept ? null : '')],
  ];
  const factRows = facts.map(([k, v]) => {
    if (v === '') return '';
    return `<div><dt>${k}</dt><dd>${v == null ? todo(`${w.name}: how many weeks it took`, 'TODO: weeks') : esc(v)}</dd></div>`;
  }).join('');
  const live = w.live ? `<a class="pill" ${linkAttrs(w.live)}>Visit the live site ${ARR}</a>` : '';
  const subject = encodeURIComponent(`Something like ${w.name}`);
  return `<section class="cs-hero" id="top" aria-labelledby="cs-title">
      <p class="cs__eyebrow"><a href="/#work">Work</a> <span aria-hidden="true">/</span> ${esc(categoryName(w.cat))}</p>
      <h1 id="cs-title">${esc(w.name)}<span class="end">.</span></h1>
      <p class="cs__lede">${esc(c.title)}</p>
      <dl class="cs__facts">${factRows}</dl>
      <div class="cs__actions">${live}<a class="pill pill--solid" href="mailto:${esc(brand.email)}?subject=${subject}" data-contact="Something like ${esc(w.name)}">Get a quote ${NIB}</a></div>
      <figure class="cs__film">
        <video controls playsinline preload="none" poster="${c.video.poster}" width="1280" height="720">
          <source src="${c.video.land}" type="video/mp4" />
        </video>
        <figcaption>${esc(w.name)} promo video, with sound. Tap to play.</figcaption>
      </figure>
    </section>

    <section class="cs-sec" id="story" aria-labelledby="story-title">
      <h2 id="story-title">${w.concept ? 'The problem' : 'The client and the problem'}<span class="end">.</span></h2>
      <div class="cs__cols">
        <p class="cs__big">${esc(c.problem)}</p>
        <p>${esc(c.solution)}</p>
      </div>
    </section>

    <section class="cs-sec" id="built" aria-labelledby="built-title">
      <h2 id="built-title">What I built<span class="end">.</span></h2>
      <ol class="cs__feats">
        ${c.features.map(([h, p]) => `<li><h3>${esc(h)}</h3><p>${esc(p)}</p></li>`).join('\n        ')}
      </ol>
      <ul class="kit cs__stack" aria-label="Built with">${c.stack.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
    </section>
${showResult || showQuote ? `
    <section class="cs-sec" id="result" aria-labelledby="result-title">
      <h2 id="result-title">The result<span class="end">.</span></h2>
      <div class="cs__cols">${showResult ? `<div>${result}</div>` : ''}${showQuote ? `<div>${quote}</div>` : ''}</div>
    </section>
` : ''}
    <section class="cs-cta" aria-labelledby="cta-title">
      <h2 id="cta-title">Need something like this?</h2>
      <div class="cs__actions">
        <a class="pill pill--solid" href="mailto:${esc(brand.email)}?subject=${subject}" data-contact="Something like ${esc(w.name)}">Get a quote ${NIB}</a>
        ${whatsapp(brand, { preview, text: `Hi Sashiranka, I saw ${w.name} on your site. I need something like it.` })}
      </div>
      <a class="cs__next" href="/projects/${next.slug}/"><span>Next case study</span><b>${esc(next.name)}</b> ${ARR}</a>
    </section>`;
}
