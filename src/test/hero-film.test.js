import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { existsSync } from 'node:fs';
import { FILM, initOpening, settleAt } from '../hero-film.js';
import { cordAt } from '../scene/opening.js';
import { makeCortex } from '../scene/cortex.js';
import { loadPage } from './page.js';

const P = HTMLMediaElement.prototype, saved = {};
let see, media, paused, refuse, frames, film, scene;
const root = () => document.querySelector('[data-opening]'), video = () => root().querySelector('video');
const flush = async () => { for (let i = 0; i < 6; i++) await Promise.resolve(); };
const frame = () => { const run = frames; frames = []; run.forEach((f) => f(0)); };
const goTo = async (m) => { media = m; await flush(); frame(); };
const hide = (hidden) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden }); document.dispatchEvent(new Event('visibilitychange')); };

beforeEach(() => {
  loadPage(); vi.useFakeTimers();
  media = 0; paused = true; refuse = null; frames = []; scene = { enter: vi.fn() };
  for (const k of ['currentTime', 'paused']) saved[k] = Object.getOwnPropertyDescriptor(P, k);
  Object.defineProperty(P, 'currentTime', { configurable: true, get: () => media });
  Object.defineProperty(P, 'paused', { configurable: true, get: () => paused });
  vi.spyOn(P, 'play').mockImplementation(() => { if (refuse) return Promise.reject(Object.assign(new Error('no'), { name: refuse })); paused = false; return Promise.resolve(); });
  vi.spyOn(P, 'pause').mockImplementation(() => { paused = true; });
  vi.spyOn(P, 'load').mockImplementation(() => {});
  vi.stubGlobal('requestAnimationFrame', (f) => frames.push(f)); vi.stubGlobal('cancelAnimationFrame', () => {});
  vi.stubGlobal('IntersectionObserver', class { constructor(cb) { see = (on) => cb([{ isIntersecting: on }]); } observe() {} disconnect() {} });
});
afterEach(() => { film?.destroy(); film = null; hide(false); for (const k in saved) Object.defineProperty(P, k, saved[k]); vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('the film that opens the hero', () => {
  test('its files are in the site', () => {
    for (const f of ['portrait-to-brain.mp4', 'poster.webp', 'reduced-motion.webp', 'brain-hold.webp']) expect(existsSync(`public/home/hero-film/${f}`)).toBe(true);
  });
  test('silent, inline, once, out of reach; the portrait stays until a frame of it is on screen', async () => {
    film = initOpening(root());
    expect(video().src).toMatch(/\/home\/hero-film\/portrait-to-brain\.mp4$/);
    expect([video().muted, video().loop, video().hasAttribute('playsinline'), video().getAttribute('aria-hidden'), video().tabIndex, video().controls]).toEqual([true, false, true, 'true', -1, false]);
    expect(P.play).not.toHaveBeenCalled();
    see(true); await flush();
    expect(P.play).toHaveBeenCalledTimes(1);
    expect(root().querySelector('.opening__film--on')).toBeNull();
    video().dispatchEvent(new Event('timeupdate'));
    expect(root().querySelector('.opening__film--on')).not.toBeNull();
  });
  test('reduced motion or data saving: no film at all', () => {
    film = initOpening(root(), { light: true });
    expect(video()).toBeNull(); expect(film.state.phase).toBe('still');
  });
  test('waits off screen and in a hidden tab, and goes on from the same place', async () => {
    film = initOpening(root()); see(true); await goTo(1.5);
    see(false); expect(paused).toBe(true);
    see(true); await flush(); expect(paused).toBe(false); expect(media).toBe(1.5);
    hide(true); expect(paused).toBe(true);
    hide(false); await flush(); expect(paused).toBe(false);
  });
  test('hands over to the live brain in step with the film, and is then over for good', async () => {
    film = initOpening(root()); film.attach(scene); see(true);
    await goTo(FILM.hand - 0.1); expect(scene.enter).not.toHaveBeenCalled();
    await goTo(FILM.hand + 0.01); expect(scene.enter).toHaveBeenCalledTimes(1);
    const at = scene.enter.mock.calls[0][0]; media = 4.7; expect(at()).toBe(4.7);
    expect(root().classList.contains('opening--over')).toBe(true);
    see(false); see(true); hide(true); hide(false); // nothing starts it again
    vi.advanceTimersByTime(1500); expect(at()).toBeNull();
    expect(film.state.phase).toBe('done'); expect(video()).toBeNull(); expect(root().classList.contains('opening--done')).toBe(true);
    see(false); see(true); await flush(); expect(P.play).toHaveBeenCalledTimes(1); expect(scene.enter).toHaveBeenCalledTimes(1);
  });
  test('a brain that comes late finds the last frame held, and takes over from there', async () => {
    film = initOpening(root()); see(true); await goTo(FILM.length);
    video().dispatchEvent(new Event('ended')); expect(film.state.phase).toBe('held');
    film.attach(scene); expect(scene.enter.mock.calls[0][0]()).toBeCloseTo(FILM.length - 0.03);
  });
  test('not allowed to play: the portrait stays, and the first touch starts it', async () => {
    refuse = 'NotAllowedError'; film = initOpening(root()); film.attach(scene); see(true); await flush();
    expect(film.state.denied).toBe(true); expect(root().querySelector('.opening__film--on')).toBeNull(); expect(scene.enter).not.toHaveBeenCalled();
    refuse = null; dispatchEvent(new Event('pointerup')); await flush();
    expect(paused).toBe(false); expect(film.state.phase).toBe('playing');
  });
  test('a film that cannot load leaves the portrait, which gives way to the live brain if there is one', () => {
    film = initOpening(root()); video().dispatchEvent(new Event('error'));
    expect(film.state.phase).toBe('failed'); expect(root().classList.contains('opening--over')).toBe(false); expect(root().querySelector('img')).not.toBeNull();
    film.attach(scene); expect(scene.enter).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1600); expect(scene.enter).toHaveBeenCalledTimes(1);
  });
  test('taken away (the visitor turns motion off), it leaves the page as it was', async () => {
    const before = root().innerHTML; film = initOpening(root()); film.attach(scene); see(true); await goTo(FILM.hand + 0.1);
    film.destroy(); film = null;
    expect(root().className).toBe('opening'); expect(root().querySelector('video')).toBeNull(); expect(root().innerHTML.replace(/ style=""/g, '')).toBe(before);
  });
  test('on phones the picture moves from the portrait\'s place to the brain\'s as the brain grows', () => {
    expect([settleAt(0), settleAt(FILM.settle[0]), settleAt(FILM.settle[1]), settleAt(9)]).toEqual([0, 0, 1, 1]);
    expect(settleAt((FILM.settle[0] + FILM.settle[1]) / 2)).toBeCloseTo(0.5);
  });
});

describe('what the live brain does as it takes over', () => {
  test('the cord falls from the stem all the way, gathering speed', () => {
    expect([cordAt(0), cordAt(1)]).toEqual([0, 1e4]);
    expect(cordAt(0.6) - cordAt(0.5)).toBeGreaterThan(cordAt(0.2) - cordAt(0.1));
  });
  test('the film\'s last glow dies where it is instead of spreading', () => {
    const line = Array.from({ length: 60 }, (_, i) => [i * 0.05, 0, 0]), c = makeCortex(line);
    c.spark(1.5, 0, 0); expect(c.v[30]).toBeGreaterThan(0.8);
    c.advance(0.8); expect(Math.max(...c.v.slice(0, 20), ...c.v.slice(41))).toBeLessThan(0.2);
  });
});
