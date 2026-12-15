import { describe, expect, test } from 'vitest';
import { loadPage } from './page.js';
import { initToolFields } from '../tools.js';

const ids = (sel) => [...document.querySelectorAll(`${sel} use`)].map((u) => u.getAttribute('href'));

describe('Section 02: moving row of the design apps used', () => {
  test('names Illustrator, Photoshop, Figma and InDesign once for screen readers', () => {
    loadPage();
    const row = document.querySelector('#branding .apps');
    expect(row).not.toBeNull();
    const read = [...row.querySelectorAll('.apps__track:not([aria-hidden]) li')].map((li) => li.textContent.trim());
    expect(read).toEqual(['Adobe Illustrator', 'Adobe Photoshop', 'Figma', 'Adobe InDesign']);
    expect(row.querySelectorAll('.apps__track[aria-hidden="true"]')).toHaveLength(1); // the loop copy
  });
});

describe('Sections 04 and 05: floating background icons of the development tools', () => {
  test('AI: OpenAI, Gemini, Stripe, Twilio, Python; hidden from screen readers', () => {
    loadPage();
    const f = document.querySelector('#ai [data-toolfield]');
    expect(f.getAttribute('aria-hidden')).toBe('true');
    expect(new Set(ids('#ai [data-toolfield]'))).toEqual(new Set(['#t-openai', '#t-gemini', '#t-stripe', '#t-twilio', '#t-python']));
  });
  test('Web: the eleven web tools', () => {
    loadPage();
    expect(document.querySelector('#web [data-toolfield]').getAttribute('aria-hidden')).toBe('true');
    expect(new Set(ids('#web [data-toolfield]'))).toEqual(new Set(['#t-figma', '#t-webflow', '#t-wordpress', '#t-html5', '#t-css', '#t-javascript', '#t-threejs', '#t-gsap', '#t-vite', '#t-github', '#t-cloudflare']));
  });
  test('every icon used on the page has a symbol', () => {
    loadPage();
    for (const href of new Set(ids('main'))) expect(document.querySelector(href), href).not.toBeNull();
  });
  test('pointer movement sets the parallax offset on the section', () => {
    loadPage();
    const sec = document.querySelector('#web');
    sec.getBoundingClientRect = () => ({ left: 0, top: 0, width: 1000, height: 500 });
    initToolFields(document, { motion: true });
    sec.dispatchEvent(new MouseEvent('pointermove', { clientX: 1000, clientY: 0, bubbles: true }));
    expect(sec.style.getPropertyValue('--mx')).toBe('1');
    expect(sec.style.getPropertyValue('--my')).toBe('-1');
  });
});
