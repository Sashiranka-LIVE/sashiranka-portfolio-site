import { beforeEach, describe, expect, test } from 'vitest';
import { initColourSelector, COLOURS } from '../hero/ColourSelector.js';
import { loadPage } from './page.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

describe('Branding page', () => {
  beforeEach(() => loadPage('services/branding/index.html'));
  test('"Try a colour" has four labelled buttons and a still to fall back on', () => {
    expect($('#kit').textContent).toMatch(/try a colour/i);
    expect($$('#kit .swatch').map((b) => b.dataset.accent)).toEqual(['#E83C24', '#087F8C', '#F2A900', '#34724B']);
    for (const b of $$('#kit .swatch')) expect(b.getAttribute('aria-label')).toMatch(/Ember|Lagoon|Saffron|Forest/);
    expect($('#kit .kit__still')).not.toBeNull();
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
    initColourSelector($('#kit .colours'), { onChange: (hex) => seen.push(hex) });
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
