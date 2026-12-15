import { beforeEach, describe, expect, test, vi } from 'vitest';
import { canPlayVideo } from '../hero/CinematicBackground.js';
import { initColourSelector, COLOURS } from '../hero/ColourSelector.js';
import { formatTime, initVideoControls } from '../hero/VideoControls.js';
import { loadPage } from './page.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

describe('Branding page hero (footage + 3D kit + colours)', () => {
  beforeEach(() => loadPage('services/branding/index.html'));

  test('heading ends with an accent full stop', () => {
    const h1 = $('#hero h1');
    expect(h1.textContent.replace(/\s+/g, ' ').trim()).toBe('Branding in digital.');
    expect(h1.querySelector('.stop').textContent).toBe('.');
  });

  test('main CTA is the free consultation, and it opens the contact dialog', () => {
    const [primary, secondary] = $$('#hero .ctas a');
    expect(primary.textContent).toMatch(/Book a free consultation/);
    expect(primary.getAttribute('href')).toMatch(/^mailto:.+\?subject=Free%20consultation/);
    expect(primary.dataset.contact).toMatch(/^Free consultation/);
    expect(secondary.getAttribute('href')).toBe('#more');
  });

  test('no TODO placeholder is visible in the hero', () => {
    expect($('#hero .todo')).toBeNull();
    expect($('#hero').textContent).not.toMatch(/TODO/);
  });

  test('colour selector sits in the hero with the label "Try a colour" and four labelled buttons', () => {
    const group = $('#hero .colours');
    expect(group.textContent).toMatch(/try a colour/i);
    expect($$('#hero .swatch').map((b) => b.dataset.accent)).toEqual(['#E83C24', '#087F8C', '#F2A900', '#34724B']);
    for (const b of $$('#hero .swatch')) expect(b.getAttribute('aria-label')).toMatch(/Ember|Lagoon|Saffron|Forest/);
  });

  test('the film has a real <video> that is muted, looping and inline, with local sources', () => {
    const v = $('#hero video');
    expect(v.muted || v.hasAttribute('muted')).toBe(true);
    expect(v.hasAttribute('loop')).toBe(true);
    expect(v.hasAttribute('playsinline')).toBe(true);
    for (const s of v.querySelectorAll('source')) expect(s.dataset.src).toMatch(/^\/video\/studio-loop\.(mp4|webm)$/);
  });
});

describe('canPlayVideo', () => {
  const env = (o = {}) => ({
    matchMedia: (q) => ({ matches: !!o.reduce && q.includes('reduced-motion') }),
    navigator: { connection: o.connection },
  });
  test('a normal connection autoplays', () => expect(canPlayVideo(env({ connection: { effectiveType: '4g' } }))).toBe(true));
  test('unknown connection autoplays', () => expect(canPlayVideo(env())).toBe(true));
  test('reduced motion does not', () => expect(canPlayVideo(env({ reduce: true }))).toBe(false));
  test('Save-Data does not', () => expect(canPlayVideo(env({ connection: { saveData: true } }))).toBe(false));
  test.each(['slow-2g', '2g', '3g'])('%s does not', (t) => expect(canPlayVideo(env({ connection: { effectiveType: t } }))).toBe(false));
});

describe('formatTime', () => {
  test.each([[0, '00:00'], [9.6, '00:09'], [75, '01:15'], [NaN, '--:--'], [Infinity, '--:--']])('%s → %s', (s, out) =>
    expect(formatTime(s)).toBe(out));
});

describe('VideoControls', () => {
  let root, video, ctl;
  beforeEach(() => {
    document.body.innerHTML = `
      <div class="film" hidden>
        <button class="film__toggle" type="button" aria-label="Pause background film"></button>
        <span class="film__time"><b class="film__now">00:00</b> / <span class="film__total">--:--</span></span>
        <span class="film__bar"><i class="film__progress"></i></span>
      </div>
      <video></video>`;
    root = $('.film');
    video = $('video');
    let paused = true, t = 0;
    Object.defineProperty(video, 'paused', { get: () => paused, configurable: true });
    Object.defineProperty(video, 'currentTime', { get: () => t, set: (v) => { t = v; }, configurable: true });
    Object.defineProperty(video, 'duration', { value: 12, configurable: true });
    video.play = vi.fn(() => { paused = false; video.dispatchEvent(new Event('play')); return Promise.resolve(); });
    video.pause = vi.fn(() => { paused = true; video.dispatchEvent(new Event('pause')); });
    ctl = initVideoControls(root, video);
  });

  test('stay hidden until the real video has metadata', () => {
    expect(root.hidden).toBe(true);
    video.dispatchEvent(new Event('loadedmetadata'));
    expect(root.hidden).toBe(false);
    expect($('.film__total').textContent).toBe('00:12');
  });

  test('play/pause toggles the actual element and its label', () => {
    video.dispatchEvent(new Event('loadedmetadata'));
    $('.film__toggle').click();
    expect(video.play).toHaveBeenCalled();
    expect($('.film__toggle').getAttribute('aria-label')).toBe('Pause background film');
    $('.film__toggle').click();
    expect(video.pause).toHaveBeenCalled();
    expect($('.film__toggle').getAttribute('aria-label')).toBe('Play background film');
  });

  test('elapsed time and progress follow timeupdate', () => {
    video.dispatchEvent(new Event('loadedmetadata'));
    video.currentTime = 6;
    video.dispatchEvent(new Event('timeupdate'));
    expect($('.film__now').textContent).toBe('00:06');
    expect($('.film__progress').style.transform).toBe('scaleX(0.5)');
  });

  test('a video error hides the controls for good', () => {
    video.dispatchEvent(new Event('loadedmetadata'));
    ctl.fail();
    expect(root.hidden).toBe(true);
  });
});

describe('ColourSelector', () => {
  beforeEach(() => loadPage('services/branding/index.html'));

  test('exports the four brand colours', () => {
    expect(COLOURS).toEqual([
      { name: 'Ember', hex: '#E83C24' }, { name: 'Lagoon', hex: '#087F8C' },
      { name: 'Saffron', hex: '#F2A900' }, { name: 'Forest', hex: '#34724B' },
    ]);
  });

  test('a click updates the site accent, aria-pressed and tells listeners', () => {
    const seen = [];
    initColourSelector($('#hero .colours'), { onChange: (hex) => seen.push(hex) });
    $('.swatch[data-accent="#087F8C"]').click();
    expect(document.documentElement.style.getPropertyValue('--accent')).toBe('#087F8C');
    expect($('.swatch[data-accent="#087F8C"]').getAttribute('aria-pressed')).toBe('true');
    expect($$('.swatch[aria-pressed="true"]')).toHaveLength(1);
    expect(seen).toEqual(['#087F8C']);
  });
});

describe('fallback still follows the colour', () => {
  test('stillFor maps each colour to its rendered still', async () => {
    const { stillFor } = await import('../hero/ColourSelector.js');
    expect(stillFor('#087F8C')).toBe('/hero/brand-kit-lagoon.webp');
    expect(stillFor('#E83C24')).toBe('/hero/brand-kit-ember.webp');
    expect(stillFor('#123456')).toBe('/hero/brand-kit-ember.webp');
  });
});
