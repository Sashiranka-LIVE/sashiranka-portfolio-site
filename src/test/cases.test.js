import { describe, expect, test } from 'vitest';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { CASE_PAGES, loadPage, ROOT, servesPath } from './page.js';
import { CATEGORIES, WORK_TYPES, WORKS } from '../projects.js';
import { filterCards, initPress, initSoftButtons, initWorkFilter, mailtoDraft, whatsappDraft } from '../site.js';
import { applyNeeds } from '../../plugins/sections.js';
import { DEMOS } from '../../plugins/demos.js';
import { initDemos, turn } from '../demos.js';
import { BRAND } from '../config.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const HOME = WORKS.filter((w) => w.type);
const file = (url) => resolve(ROOT, 'public', url.slice(1));

describe('the work list (src/projects.js)', () => {
  test('five categories, Business systems among them, each with a service page', () => {
    expect(CATEGORIES.map((c) => c.name)).toEqual(['Websites & web stores', 'Mobile apps', 'Business systems', 'Branding & design', 'AI & software']);
    for (const c of CATEGORIES) expect(servesPath(c.href).ok, c.href).toBe(true);
  });
  test('every work has one main category and at most two more, all real', () => {
    const ids = CATEGORIES.map((c) => c.id);
    for (const w of WORKS) {
      expect(ids, w.slug).toContain(w.cat);
      expect(w.also.length).toBeLessThanOrEqual(2);
      for (const a of w.also) expect(ids).toContain(a);
    }
  });
  test('every image and film a work names exists', () => {
    for (const w of WORKS) {
      expect(existsSync(file(w.media.card)), w.media.card).toBe(true);
      if (w.media.loop) expect(existsSync(file(w.media.loop)), w.media.loop).toBe(true);
      if (w.case) for (const f of Object.values(w.case.video)) expect(existsSync(file(f)), f).toBe(true);
    }
  });
  test('no client words, results or times are made up: they stay empty until the client gives them', () => {
    for (const w of WORKS.filter((x) => x.case)) {
      expect(w.case.result).toBeNull();
      expect(w.case.timeline).toBeNull();
      expect(w.case.quote).toBeNull();
    }
  });
});

describe('Selected work on the home page', () => {
  test('a soft card for every work, like the services, with its own icon', () => {
    loadPage();
    const cards = $$('#work a.svc.work');
    expect(cards).toHaveLength(HOME.length);
    const src = cards.map((c) => c.querySelector('.work__logo').getAttribute('src'));
    expect(src).toEqual(HOME.map((w) => `/home/icons/${w.slug}.webp`));
    for (const f of src) expect(existsSync(file(f)), f).toBe(true);
    expect(cards.every((c) => c.querySelector('.svc__go') && c.querySelector('.svc__icon'))).toBe(true);
    expect(cards[4].querySelector('h3').textContent).toBe('Nestora');
  });
  test('case studies go to their own page; concepts say so', () => {
    loadPage();
    expect($$('#work .work[href^="/projects/"]').map((a) => a.getAttribute('href'))).toEqual(CASE_PAGES.map((p) => `/projects/${p}/`));
    expect($$('#work a .work__concept')).toHaveLength(1);
  });
  test('Business systems keeps the full cards, with tags and logos', () => {
    loadPage('services/systems/index.html');
    expect($$('.work')).toHaveLength(0);
    expect($$('.case .case__tags').length).toBe(WORKS.filter((w) => w.cat === 'systems' || w.also.includes('systems')).length);
    expect($$('.case__logo img').map((i) => i.getAttribute('alt'))).toEqual(['Salt & Fade', 'Inspire College']);
    expect($('.case__logo--word').textContent.trim()).toBe('Overdue');
  });
  test('a service card for every category, AI first, each with its own shape and page', () => {
    loadPage();
    const cards = $$('#services .svc');
    expect(cards.map((c) => c.dataset.cat)).toEqual(['ai', 'web', 'apps', 'systems', 'brand']);
    for (const c of cards) {
      expect(existsSync(file(c.querySelector('.svc__shape').getAttribute('src')))).toBe(true);
      expect(c.getAttribute('href')).toMatch(/^\/services\//);
    }
  });
  test('a service card goes down when pressed, then opens its page; new-tab clicks are left alone', async () => {
    loadPage();
    const went = [];
    initPress(document, { hold: 5, go: (h) => went.push(new URL(h).pathname), calm: false });
    const c = $('#services .svc--web');
    const click = (o) => { const e = new MouseEvent('click', { bubbles: true, cancelable: true, ...o }); c.dispatchEvent(e); return e; };
    expect(click().defaultPrevented).toBe(true);
    expect(c.classList.contains('pressed')).toBe(true);
    click();
    await new Promise((r) => setTimeout(r, 25));
    expect(went).toEqual(['/services/websites/']);
    window.dispatchEvent(new Event('pageshow'));
    expect(c.classList.contains('pressed')).toBe(false);
    window.addEventListener('click', (e) => { went.push(e.defaultPrevented); e.preventDefault(); }, { once: true });
    click({ ctrlKey: true });
    expect(went.at(-1)).toBe(false);
  });
  test('a work on its own site shows the press and still opens in a new tab', async () => {
    loadPage();
    const went = [];
    initPress(document, { hold: 5, go: (h) => went.push(h), calm: false });
    const c = $('#work .work[target="_blank"]');
    let prevented;
    window.addEventListener('click', (e) => { prevented = e.defaultPrevented; e.preventDefault(); }, { once: true });
    c.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    expect(prevented).toBe(false);
    expect(c.classList.contains('pressed')).toBe(true);
    await new Promise((r) => setTimeout(r, 25));
    expect(c.classList.contains('pressed')).toBe(false);
    expect(went).toEqual([]);
  });
  test('every other button shows the press for a moment, even on a quick tap', async () => {
    loadPage();
    initSoftButtons(document, { hold: 20 });
    const b = $('#about .pill');
    b.dispatchEvent(new MouseEvent('pointerdown')); b.dispatchEvent(new MouseEvent('pointerup'));
    expect(b.classList.contains('pressed')).toBe(true);
    await new Promise((r) => setTimeout(r, 45));
    expect(b.classList.contains('pressed')).toBe(false);
  });
  test('the works are apps, web apps, websites and web stores only, and the buttons filter them', () => {
    loadPage();
    initWorkFilter();
    expect($$('[data-filter]').map((b) => b.textContent)).toEqual(['All work', 'Mobile apps', 'Web apps', 'Websites', 'Web stores']);
    expect($('#work').textContent).not.toMatch(/Cove/);
    const all = [...HOME, ...DEMOS], visible = () => $$('#work .work').filter((c) => !c.hidden).length;
    for (const { id } of WORK_TYPES) {
      $(`[data-filter="${id}"]`).click();
      expect(visible(), id).toBe(all.filter((w) => w.type === id).length);
      expect(visible(), id).toBeGreaterThan(1);
      expect($(`[data-filter="${id}"]`).getAttribute('aria-pressed')).toBe('true');
    }
    $('[data-filter="all"]').click();
    expect(visible()).toBe(all.length);
  });
  test('samples say Concept, open nothing, and lift on a tap', () => {
    loadPage();
    const demos = $$('#work .demo');
    expect(demos).toHaveLength(DEMOS.length);
    for (const d of demos) {
      expect(d.querySelector('.work__concept')?.textContent).toBe('Concept');
      expect(d.matches('a') || d.querySelector('a, button')).toBeFalsy();
    }
    initDemos(document, { calm: true });
    demos[0].click(); demos[1].click();
    expect(demos.map((d) => d.classList.contains('popped')).slice(0, 2)).toEqual([false, true]);
    demos[1].click();
    expect($('.popped')).toBeNull();
    expect(turn(5, 0)).toEqual(turn(1, 0));
  });
  test('filterCards', () => {
    const c = (cats) => ({ dataset: { cats } });
    expect(filterCards([c('apps brand'), c('web')], 'brand')).toEqual([true, false]);
    expect(filterCards([c('apps'), c('web')], 'all')).toEqual([true, true]);
  });
});

describe('placeholders never ship', () => {
  test('the live build has no TODO on the home page, Business systems or a case study', () => {
    for (const path of ['index.html', 'services/systems/index.html', ...CASE_PAGES.map((p) => `projects/${p}/index.html`)]) {
      const html = loadPage(path);
      expect(html, path).not.toMatch(/class="todo"|TODO/);
    }
  });
  test('the preview shows each missing piece as a TODO, and is kept out of search and analytics', () => {
    const html = loadPage('index.html', BRAND, { preview: true });
    for (const id of ['trust', 'testimonials', 'packages']) expect($(`#${id}`), id).not.toBeNull();
    expect(html).toMatch(/TODO: WhatsApp/);
    expect($('meta[name="robots"]').getAttribute('content')).toBe('noindex');
    expect($('script[src*="cloudflareinsights"]')).toBeNull();
  });
  test('needs blocks: kept with data or in preview, dropped otherwise', () => {
    const h = 'a<!-- needs:whatsapp -->W<!-- /needs:whatsapp -->b';
    expect(applyNeeds(h, { whatsapp: null }, false)).toBe('ab');
    expect(applyNeeds(h, { whatsapp: null }, true)).toBe('aWb');
    expect(applyNeeds(h, { whatsapp: '94770000000' }, false)).toBe('aWb');
  });
  test('with a WhatsApp number set, the live build shows a wa.me button in the hero', () => {
    loadPage('index.html', { ...BRAND, whatsapp: '94770000000' });
    expect($('#about a.wa').getAttribute('href')).toMatch(/^https:\/\/wa\.me\/94770000000\?text=/);
  });
});

describe.each(CASE_PAGES)('case study: %s', (slug) => {
  test('title, problem, three features, stack, the promo video and a call to action', () => {
    loadPage(`projects/${slug}/index.html`);
    expect($$('h1')).toHaveLength(1);
    expect($$('.cs__feats li')).toHaveLength(3);
    expect($$('.cs__stack li').length).toBeGreaterThan(0);
    const srcs = $$('.cs__film source').map((s) => s.getAttribute('src'));
    expect(srcs).toHaveLength(1); // landscape only, on every screen
    expect(srcs[0]).toMatch(/1280x720\.mp4$/);
    for (const s of srcs) expect(existsSync(file(s)), s).toBe(true);
    expect($('.cs-cta [data-contact]')).not.toBeNull();
    expect($('.cs__next').getAttribute('href')).toMatch(/^\/projects\/[\w-]+\/$/);
    expect($('.cs__next').getAttribute('href')).not.toBe(`/projects/${slug}/`);
  });
  test('the live build leaves out the result section until the client gives one', () => {
    loadPage(`projects/${slug}/index.html`);
    expect($('#result')).toBeNull();
    loadPage(`projects/${slug}/index.html`, BRAND, { preview: true });
    if (slug === 'overdue') expect($('#result')).toBeNull(); // a concept has no client result
    else expect($('#result').textContent).toMatch(/TODO/);
  });
});

describe('quote form', () => {
  test('the email draft carries service, budget and deadline when given', () => {
    const url = mailtoDraft({ email: 'a@b.c', subject: 'Quote', name: 'Nimal', note: 'A shop app', service: 'Mobile apps', budget: '100000', deadline: '2027-02-01' });
    const body = decodeURIComponent(url.split('body=')[1]);
    expect(body).toContain('Service: Mobile apps\nBudget: LKR 100000\nDeadline: 2027-02-01\n\nA shop app');
  });
  test('the WhatsApp draft keeps the number from the page and fills in the brief', () => {
    const url = whatsappDraft('https://wa.me/94770000000?text=x', { name: 'Nimal', note: 'A shop app', service: '', budget: '', deadline: '' });
    expect(url).toBe(`https://wa.me/94770000000?text=${encodeURIComponent("Hi Sashiranka, I'm Nimal.\n\nA shop app")}`);
    expect(whatsappDraft('https://example.com', { name: 'a', note: 'b' })).toBeNull();
  });
  test('the dialog asks for service, budget and deadline', () => {
    loadPage();
    for (const n of ['client', 'service', 'budget', 'deadline', 'message']) expect($(`#brief [name="${n}"]`), n).not.toBeNull();
  });
});
