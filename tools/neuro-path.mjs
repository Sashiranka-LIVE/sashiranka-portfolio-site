// Grows the fold line of the hero's brain and writes src/scene/neuroPath.js.
// One closed loop lies on a hemisphere and slowly gets longer while it pushes away from itself,
// so it buckles into folds the way a real cortex does. Run again only to change the shape:
//   node tools/neuro-path.mjs [seed] [length] [gap between folds]
import { writeFileSync } from 'node:fs';
import { hemisphere, outward } from '../src/scene/neuroMath.js';

const [seed = 7, LENGTH = 23, GAP = 0.17] = process.argv.slice(2).map(Number);
let s = seed;
const rnd = () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
const STEP = 0.045, MID = 0.09, GROW = 5000, REST = 900, MOVE = 0.008;
const dist = (p, q) => Math.sqrt((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2);

const onto = (p) => {
  for (let k = 0; k < 2; k++) {
    const d = hemisphere(p[0], p[1], p[2]), n = outward(p[0], p[1], p[2]);
    for (let i = 0; i < 3; i++) p[i] -= n[i] * d;
  }
  if (p[0] < MID) p[0] = MID; // stay off the wall between the hemispheres
  return p;
};
const lengthOf = (pts) => pts.reduce((l, p, i) => l + dist(p, pts[(i + 1) % pts.length]), 0);
/** The same loop with its points evenly spaced. */
const even = (pts, n) => {
  const step = lengthOf(pts) / n, out = [];
  let i = 0, at = 0, want = 0;
  while (out.length < n) {
    const p = pts[i % pts.length], q = pts[(i + 1) % pts.length], d = dist(p, q);
    while (out.length < n && want <= at + d) { const t = d ? (want - at) / d : 0; out.push(p.map((v, k) => v + (q[k] - v) * t)); want += step; }
    at += d; i++;
  }
  return out;
};

let pts = Array.from({ length: 40 }, (_, i) => {
  const a = (i / 40) * Math.PI * 2;
  return onto([0.72, 0.15 + 0.24 * Math.sin(a), 0.36 * Math.cos(a)]);
});
const L0 = lengthOf(pts);
// the growth itself is kept as a film: FRAMES loops of SAMPLES points, spaced by length, for the opening shot
const FRAMES = 22, SAMPLES = 232, film = [];
const due = (L) => film.length < FRAMES - 1 && L >= L0 + (LENGTH - L0) * (film.length / (FRAMES - 1)) ** 1.25;
for (let step = 0; step < GROW + REST; step++) {
  const L = L0 + (LENGTH - L0) * Math.min(1, step / GROW) ** 1.3;
  if (step % 8 === 0) pts = even(pts, Math.round(L / STEP)).map((p) => onto(p.map((v) => v + (rnd() - 0.5) * 0.002)));
  if (due(L)) film.push(even(pts, SAMPLES));
  const n = pts.length, rest = L / n, F = pts.map(() => [0, 0, 0]);
  const skip = Math.ceil((GAP * 1.5) / rest);
  for (let i = 0; i < n; i++) {
    const p = pts[i], f = F[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], a2 = pts[(i + n - 2) % n], b2 = pts[(i + 2) % n];
    for (const q of [a, b]) { const d = dist(p, q) || 1e-6, w = ((d - rest) / d) * 0.3; for (let k = 0; k < 3; k++) f[k] += (q[k] - p[k]) * w; }
    // stiffness: keeps the folds round
    for (let k = 0; k < 3; k++) f[k] += (-a2[k] + 4 * a[k] - 6 * p[k] + 4 * b[k] - b2[k]) * 0.05;
    for (let j = i + skip; j < n; j++) {
      if (n - j + i < skip) break;
      const q = pts[j], x = p[0] - q[0], y = p[1] - q[1], z = p[2] - q[2], d2 = x * x + y * y + z * z;
      if (d2 > GAP * GAP || d2 === 0) continue;
      const d = Math.sqrt(d2), w = ((1 - d / GAP) * 0.03) / d;
      f[0] += x * w; f[1] += y * w; f[2] += z * w; F[j][0] -= x * w; F[j][1] -= y * w; F[j][2] -= z * w;
    }
  }
  for (let i = 0; i < n; i++) {
    const f = F[i], m = Math.sqrt(f[0] ** 2 + f[1] ** 2 + f[2] ** 2), c = m > MOVE ? MOVE / m : 1;
    for (let k = 0; k < 3; k++) pts[i][k] += f[k] * c;
    onto(pts[i]);
  }
}
pts = even(pts, Math.round(lengthOf(pts) / 0.05));
let near = 9;
pts.forEach((p, i) => pts.forEach((q, j) => { const g = Math.abs(i - j); if (Math.min(g, pts.length - g) > 6) near = Math.min(near, dist(p, q)); }));
console.log(`points ${pts.length}, length ${lengthOf(pts).toFixed(2)}, closest folds ${near.toFixed(3)}`);
writeFileSync('src/scene/neuroPath.js', `// Made by tools/neuro-path.mjs: one closed line folded over a hemisphere (x, y, z in thousandths).\nexport default [${pts.flat().map((v) => Math.round(v * 1000)).join(',')}];\n`);
film.push(even(pts, SAMPLES));
const bytes = Buffer.from(Int16Array.from(film.flat(2), (v) => Math.round(v * 20000)).buffer);
writeFileSync('src/scene/growth.js', `// Made by tools/neuro-path.mjs: the fold line growing from a plain loop to the finished cortex.\n// FRAMES loops of SAMPLES points (x, y, z as 16-bit numbers, 20000 to a unit), base64.\nexport const FRAMES = ${film.length}, SAMPLES = ${SAMPLES};\nexport default '${bytes.toString('base64')}';\n`);
