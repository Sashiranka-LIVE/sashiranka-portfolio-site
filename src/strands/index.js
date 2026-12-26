// One clock for both layers: the brain in the hero and the strands behind the page.
import { mountBrain } from './brain.js';
import { mountCords } from './cords.js';
import { phone } from './gl.js';

/** onLost: the browser took the graphics away (it does that on phones under memory pressure). */
export function mountStrands({ main, still = false, onLive, onLost }) {
  const figure = main.querySelector('[data-figure]'), hero = main.querySelector('#about');
  // a canvas whose WebGL was lost can never get it back: every start gets a fresh one
  let canvas = figure.querySelector('[data-brain]');
  if (canvas.dataset.used) { const fresh = canvas.cloneNode(false); canvas.replaceWith(fresh); canvas = fresh; }
  canvas.dataset.used = '1';
  // phones draw 30 times a second, not 60: the motion is slow, and it halves the work (and the heat)
  const step = phone() ? 1 / 30 : 0;
  let brain = null, cords = null, off = false, raf = 0, last = 0, time = 0, owed = 0;
  const gone = (e) => { e?.preventDefault?.(); stop(); document.documentElement.classList.remove('lively'); onLost?.(); }; // back to the still, for now
  const frame = (now) => {
    if (off) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; owed += dt;
    if (owed + 0.002 < step) return;
    const d = Math.min(0.1, owed); owed = 0; time += d;
    if (brain && hero.getBoundingClientRect().bottom > 0) brain.frame(time, d);
    cords?.frame(time, d, !brain || brain.grown > 0.45);
  };
  function stop() { if (off) return; off = true; cancelAnimationFrame(raf); removeEventListener('scroll', rest); removeEventListener('resize', rest); brain?.destroy(); cords?.destroy(); }
  const rest = () => requestAnimationFrame(() => { if (!off) cords?.frame(0, 0); });
  const ready = document.fonts?.ready ?? Promise.resolve();
  Promise.all([still ? null : mountBrain(canvas, figure.querySelector('.figure__brain'), { map: '/home/hero/strands.webp' }).catch(() => null), ready]).then(([b]) => {
    if (off) { b?.destroy(); return; }
    brain = b;
    cords = mountCords(main.querySelector('[data-cords]'), { main, figure, still, onArrive: (id) => main.querySelector(`#${id}`)?.classList.add('lit') });
    for (const c of [brain && canvas, cords?.canvas]) c?.addEventListener('webglcontextlost', gone, { once: true });
    if (still) { rest(); addEventListener('scroll', rest, { passive: true }); addEventListener('resize', rest); return; }
    last = performance.now(); raf = requestAnimationFrame(frame);
    if (brain) requestAnimationFrame(() => onLive?.());
  }).catch(() => gone());
  return stop;
}
