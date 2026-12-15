import { describe, expect, test } from 'vitest';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadPage } from './page.js';

describe('Section 03 cards carry each business logo', () => {
  test('every card has a logo badge inside its image frame', () => {
    loadPage();
    const cases = [...document.querySelectorAll('#work .case')];
    expect(cases).toHaveLength(3);
    for (const c of cases) expect(c.querySelector('.frame .case__logo'), c.href).not.toBeNull();
  });
  test('Salt & Fade and Inspire College use their real logo files, with alt text', () => {
    loadPage();
    const imgs = [...document.querySelectorAll('#work .case__logo img')];
    expect(imgs.map((i) => i.getAttribute('alt'))).toEqual(['Salt & Fade', 'Inspire College']);
    for (const i of imgs) expect(existsSync(resolve(process.cwd(), 'public', i.getAttribute('src').slice(1)))).toBe(true);
  });
  test('Overdue shows its app name as a wordmark (no real logo yet)', () => {
    loadPage();
    expect(document.querySelectorAll('#work .case')[2].querySelector('.case__logo').textContent.trim()).toBe('Overdue');
  });
});
