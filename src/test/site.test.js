import { beforeEach, describe, expect, test, vi } from 'vitest';
import { activeIndex, bgFx, heroFx, splitLetters, initContact, initGallery, initHeader, mailtoDraft, stepSlide } from '../site.js';
import { BRAND } from '../config.js';
import { loadPage } from './page.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

describe('activeIndex', () => {
  test('last section whose top has passed the line', () => expect(activeIndex([0, 500, 1200], 600, false)).toBe(1));
  test('before any section: the first', () => expect(activeIndex([100, 500], 50, false)).toBe(0));
  test('at the end of the page: the last', () => expect(activeIndex([-900, -100, 300], 60, true)).toBe(2));
});

describe('bgFx (scroll zoom between sections)', () => {
  const vh = 800;
  test('a section filling the screen is at rest', () => expect(bgFx(0, 1000, vh)).toEqual({ s: 1, o: 1 }));
  test('a short section fully on screen is at rest too', () => expect(bgFx(0, 400, vh)).toEqual({ s: 1, o: 1 }));
  test('a section still below the screen is zoomed in and faint', () => {
    const { s, o } = bgFx(vh, vh + 900, vh);
    expect(s).toBeGreaterThan(1.1); expect(o).toBeLessThan(0.6);
  });
  test('halfway in, it is between the two', () => {
    const { s } = bgFx(vh / 2, vh / 2 + 900, vh);
    expect(s).toBeGreaterThan(1); expect(s).toBeLessThan(1.12);
  });
  test('as its bottom rises up the screen it zooms out and fades', () => {
    const { s, o } = bgFx(-700, 100, vh);
    expect(s).toBeLessThan(0.95); expect(o).toBeLessThan(0.5);
  });
  test('values stay in range far off screen', () => {
    for (const [t, b] of [[-5000, -4000], [5000, 6000]]) {
      const { s, o } = bgFx(t, b, vh);
      expect(s).toBeGreaterThan(0.8); expect(s).toBeLessThan(1.2); expect(o).toBeGreaterThanOrEqual(0); expect(o).toBeLessThanOrEqual(1);
    }
  });
});

describe('heroFx (hero scroll-out, after vzip-web/Tineesha-portfolio)', () => {
  test('at the top nothing moves', () => {
    expect(heroFx(0, false)).toEqual({ rot: 0, scale: 1, bgO: 1, copyY: 0, copyS: 1, copyO: 1 });
  });
  test('copy lifts, grows and is gone by 78% of the hero', () => {
    const f = heroFx(0.78, false);
    expect(f.copyY).toBeCloseTo(-48); expect(f.copyS).toBeCloseTo(1.18); expect(f.copyO).toBeCloseTo(0);
  });
  test('background turns, zooms and fades out by the end', () => {
    const f = heroFx(1, false);
    expect(f.rot).toBeCloseTo(6); expect(f.scale).toBeCloseTo(1.6); expect(f.bgO).toBeCloseTo(0);
    expect(heroFx(1, true).scale).toBeCloseTo(1.3);
  });
  test('background holds full strength for the first 20%', () => expect(heroFx(0.2, false).bgO).toBeCloseTo(1));
  test('clamps outside 0..1', () => {
    expect(heroFx(-1, false)).toEqual(heroFx(0, false));
    expect(heroFx(3, false)).toEqual(heroFx(1, false));
  });
});

describe('splitLetters', () => {
  test('wraps each letter in a span with its index, keeps <br> and the full stop, and an accessible label', () => {
    document.body.innerHTML = '<h1>Ab<br>C d<span class="end">.</span></h1>';
    const h1 = document.querySelector('h1');
    splitLetters(h1);
    expect([...h1.querySelectorAll('.ch')].map((s) => s.textContent)).toEqual(['A', 'b', 'C', 'd']);
    expect(h1.querySelectorAll('.ch')[3].style.getPropertyValue('--i')).toBe('3');
    expect(h1.querySelector('br')).not.toBeNull();
    expect(h1.querySelector('.end')).not.toBeNull();
    expect(h1.getAttribute('aria-label')).toBe('Ab C d.');
  });
});

describe('stepSlide', () => {
  test.each([[0, 1, 4, 1], [3, 1, 4, 0], [0, -1, 4, 3], [2, -1, 4, 1]])('%i %+i of %i → %i', (i, d, n, out) =>
    expect(stepSlide(i, d, n)).toBe(out));
});

describe('mailtoDraft', () => {
  test('subject carries the topic and name, body the note and a sign-off', () => {
    const url = mailtoDraft({ email: 'a@b.c', subject: 'Brand identity', name: 'Nimal', note: 'A logo for my café' });
    expect(url.startsWith('mailto:a@b.c?subject=')).toBe(true);
    const q = new URLSearchParams(url.split('?')[1]);
    expect(q.get('subject')).toBe('Brand identity — Nimal');
    expect(q.get('body')).toBe('Hi Sashiranka,\n\nA logo for my café\n\nNimal');
  });
  test('spaces are %20, never +', () => {
    expect(mailtoDraft({ email: 'a@b.c', subject: 'Free consultation', name: 'A B', note: 'x y' })).not.toMatch(/\+/);
  });
});

describe('home page (your design)', () => {
  beforeEach(() => loadPage());

  test('sections in order: about, ai, branding, work, web, then contact', () => {
    expect($$('main > section').map((s) => s.id)).toEqual(['about', 'ai', 'branding', 'work', 'web']);
    expect($('footer#contact')).not.toBeNull();
  });
  test('heading, summary and main call to action', () => {
    expect($('h1').innerHTML.replace(/<br[^>]*>/g, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()).toBe('Sashiranka D. Fernando.');
    expect($('.summary').textContent.replace(/\s+/g, ' ').trim())
      .toBe('I build brand identities, websites and apps that help businesses run better.');
    const cta = $('#about .cta');
    expect(cta.textContent).toMatch(/Book a free consultation/);
    expect(cta.getAttribute('href')).toBe(`mailto:${BRAND.email}?subject=Free%20consultation`);
  });
  test('the company line names the company, not a TODO', () => {
    expect($('#about .tag').textContent).toContain('Founder, DEVELOGENZ');
    // the one allowed mention is the address of Tineesha's portfolio
    expect(document.documentElement.innerHTML.replaceAll('https://vzip-web.github.io/Tineesha-portfolio/', '')).not.toMatch(/VZiP/i);
    expect($('#about .todo')).toBeNull();
  });
  test('the Web section shows Nestora, not Free Paradise', () => {
    expect($('#web .showcase a').getAttribute('href')).toBe('https://retail.nestora-21x.pages.dev/');
    expect($('#web').innerHTML).not.toMatch(/Paradise/i);
  });
  test('every service page is linked from the home page', () => {
    const hrefs = $$('main a').map((a) => a.getAttribute('href'));
    for (const p of ['branding', 'form-to-print', 'apps', 'websites', 'ai']) expect(hrefs).toContain(`/services/${p}/`);
  });
});

describe('header', () => {
  beforeEach(() => { loadPage(); initHeader(); });

  test('menu toggle opens, closes on Escape and returns focus', () => {
    const btn = $('.toggle');
    btn.click();
    expect($('.top').classList.contains('open')).toBe(true);
    expect(btn).toHaveAttribute('aria-expanded', 'true');
    expect(btn).toHaveAttribute('aria-label', 'Close menu');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect($('.top').classList.contains('open')).toBe(false);
    expect(document.activeElement).toBe(btn);
  });
  test('a click outside closes the menu', () => {
    $('.toggle').click();
    document.body.click();
    expect($('.top').classList.contains('open')).toBe(false);
  });
  test('on a service page the matching nav item is marked as the current page', () => {
    loadPage('services/websites/index.html');
    initHeader();
    expect($('nav a[aria-current="page"]').getAttribute('href')).toBe('/#web');
  });
});

describe('Cove gallery', () => {
  beforeEach(() => { loadPage(); initGallery(); });
  test('arrows step through the four views and update the caption', () => {
    $('[data-step="1"]').click();
    expect($('#cove').dataset.view).toBe('1');
    expect($('#caption').textContent).toMatch(/Identity manual/);
    $('[data-step="-1"]').click(); $('[data-step="-1"]').click();
    expect($('#cove').dataset.view).toBe('3');
  });
});

describe('contact dialog', () => {
  let go;
  beforeEach(() => {
    loadPage();
    HTMLDialogElement.prototype.showModal ??= function () { this.open = true; };
    HTMLDialogElement.prototype.close ??= function () { this.open = false; };
    go = vi.fn();
    initContact({ navigate: go });
  });
  test('a consultation link opens the dialog with its topic instead of leaving the page', () => {
    const link = $('#about .cta');
    const ev = new MouseEvent('click', { bubbles: true, cancelable: true });
    link.dispatchEvent(ev);
    expect(ev.defaultPrevented).toBe(true);
    expect($('#contact-box').open).toBe(true);
    expect($('#contact-box .tag').textContent).toBe('Free consultation');
  });
  test('submitting needs a name and a message, then opens an email draft', () => {
    $('#about .cta').click();
    const form = $('#brief');
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    expect(go).not.toHaveBeenCalled();
    form.elements.client.value = 'Nimal'; form.elements.message.value = 'A website';
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    expect(go).toHaveBeenCalledWith(mailtoDraft({ email: BRAND.email, subject: 'Free consultation', name: 'Nimal', note: 'A website' }));
  });
  test('the dialog lists every way to reach me', () => {
    const hrefs = $$('#contact-box a').map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual(expect.arrayContaining([`mailto:${BRAND.email}`, BRAND.github, BRAND.instagram, BRAND.facebook]));
  });
});
