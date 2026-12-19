// One clock for both layers: the brain in the hero and the strands behind the page.
import { mountBrain } from './brain.js';
import { mountCords } from './cords.js';

export function mountStrands({ main, still = false, onLive }) {
  const figure = main.querySelector('[data-figure]'), canvas = figure.querySelector('[data-brain]'), hero = main.querySelector('#about');
  let brain = null, cords = null, off = false, raf = 0, last = 0, time = 0;
  const gone = () => { stop(); document.documentElement.classList.remove('lively'); }; // the browser took the graphics away: back to the still
  const frame = (now) => {
    if (off) return;
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; time += dt;
    if (brain && hero.getBoundingClientRect().bottom > 0) brain.frame(time, dt);
    cords?.frame(time, dt, !brain || brain.grown > 0.45);
    raf = requestAnimationFrame(frame);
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
  });
  return stop;
}
