// npm run still: renders tools/still.html in local headless Chrome (dev server must be running)
// and writes public/hero/brand-kit-<colour>.webp — the fallbacks for no WebGL / low-end / reduced motion.
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';

const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const BASE = process.env.STILL_URL || 'http://127.0.0.1:5173/tools/still.html';
const COLOURS = { ember: '#E83C24', lagoon: '#087F8C', saffron: '#F2A900', forest: '#34724B' };
const port = 9400 + Math.floor(Math.random() * 400);
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, '--enable-unsafe-swiftshader',
  `--user-data-dir=${mkdtempSync(join(tmpdir(), 'still-'))}`, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let list; for (let i = 0; i < 50 && !list; i++) { try { list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); } catch { await sleep(200); } }
const ws = new WebSocket(list.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
let id = 0; const wait = new Map();
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id) wait.get(m.id)?.(m); });
const send = (method, params = {}) => new Promise((r) => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
await send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 1000, deviceScaleFactor: 1, mobile: false });
mkdirSync('public/hero', { recursive: true });
for (const [name, hex] of Object.entries(COLOURS)) {
  await send('Page.navigate', { url: `${BASE}?accent=${encodeURIComponent(hex)}` });
  let data;
  for (let i = 0; i < 60 && !data; i++) {
    await sleep(500);
    data = (await send('Runtime.evaluate', { expression: 'window.__still || null', returnByValue: true })).result?.result?.value;
  }
  if (!data) { console.error(`still: ${name} did not render`); chrome.kill(); process.exit(1); }
  const out = `public/hero/brand-kit-${name}.webp`;
  await sharp(Buffer.from(data.split(',')[1], 'base64')).webp({ quality: 82, alphaQuality: 90 }).toFile(out);
  console.log('still: wrote', out);
}
ws.close(); chrome.kill();
process.exit(0);
