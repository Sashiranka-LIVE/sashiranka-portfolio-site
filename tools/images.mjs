// npm run images: makes 800 px and 1600 px WebP versions of every image in public/work/**.
// Originals stay as they are; files already ending in -800/-1600 are skipped.
import { readdirSync, statSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import sharp from 'sharp';

const ROOT = 'public/work';
const WIDTHS = [800, 1600];
const isImg = (f) => /\.(webp|jpe?g|png)$/i.test(f) && !/-(\d{3,4})\.\w+$/.test(f);

function* walk(dir) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) yield* walk(p); else if (isImg(f)) yield p;
  }
}

let made = 0;
for (const file of walk(ROOT)) {
  const { width } = await sharp(file).metadata();
  for (const w of WIDTHS) {
    if (width <= w) continue;
    const out = file.slice(0, -extname(file).length) + `-${w}.webp`;
    if (existsSync(out)) continue;
    await sharp(file).resize({ width: w }).webp({ quality: 78 }).toFile(out);
    made++; console.log('  +', out);
  }
}
console.log(`images: ${made} file(s) written`);
