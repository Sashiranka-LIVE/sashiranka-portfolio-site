// Cinematic scrolling for the home page:
//  - smooth, weighted wheel scrolling (Lenis; desktop pointer only)
//  - the section you leave recedes: it shrinks a little, rounds its corners and dims
//  - the next section's content rises in out of a soft blur, one piece after another
// Everything is off with reduced motion.
const clamp01 = (n) => Math.min(1, Math.max(0, n));
const motionOK = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;

/** How far a section has left the top of the screen, as scale / corner radius (px) / brightness. */
export function cineFx(top, bottom, vh) {
  // progress = how far the top has moved above the screen, over the section's height (at most one screen)
  const k = clamp01(-top / Math.max(1, Math.min(bottom - top, vh)));
  const r = (n) => Math.round(n * 1e4) / 1e4;
  return { scale: r(1 - 0.08 * k), radius: r(28 * k), dim: r(1 - 0.55 * k) };
}

const sectionsAfterHero = (doc) => [...doc.querySelectorAll('main > section')].slice(1);

export function initRecede(doc = document, { motion = motionOK() } = {}) {
  if (!motion) return;
  const sections = sectionsAfterHero(doc);
  doc.documentElement.classList.add('cine-on');
  let queued = false;
  const paint = () => {
    queued = false;
    const vh = innerHeight;
    for (const el of sections) {
      const r = el.getBoundingClientRect();
      if (r.bottom < -50 || r.top > vh) continue;
      const f = cineFx(r.top, r.bottom, vh);
      el.style.setProperty('--cs', String(f.scale));
      el.style.setProperty('--cr', `${f.radius}px`);
      el.style.setProperty('--cd', String(f.dim));
    }
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(paint); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  paint();
}

const PIECES = ':is(.tag, h2, .lead, .description, .services > li, .links, .apps, .gallery, .case, .work, .heads, .accordion, .tools, .actions, .showcase, .line-link)';

export function initReveal(doc = document, { motion = motionOK(), pieces = PIECES } = {}) {
  if (!motion || !('IntersectionObserver' in window)) return;
  // Each piece is watched on its own. Watching whole sections broke on phones: a section taller than about
  // five screens (Selected work, one card under another) can never be 18% on screen, so its cards stayed hidden.
  const show = (el) => { el.classList.add('in'); io.unobserve(el); };
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting || e.boundingClientRect.bottom < 0) show(e.target); // scrolled past in one fling: show it too
  }, { threshold: 0, rootMargin: '0px 0px -6% 0px' });
  const all = [];
  for (const sec of sectionsAfterHero(doc)) {
    const found = [...sec.querySelectorAll(pieces)].filter((el) => !el.parentElement.closest('.rv'));
    let i = 0, last = null;
    for (const el of found) {
      if (el.closest('.rv')) continue;
      // pieces side by side rise one after another; a piece further down the page starts its own count
      const top = el.offsetTop; if (last != null && top > last + 40) i = 0; last = top;
      el.classList.add('rv');
      el.style.setProperty('--i', String(Math.min(i++, 4)));
      all.push(el); io.observe(el);
    }
  }
  // a safety net: whatever the browser never reported is shown once the page has settled
  const late = () => setTimeout(() => all.forEach((el) => { const r = el.getBoundingClientRect(); if (r.top < innerHeight) show(el); }), 2500);
  if (doc.readyState === 'complete') late(); else addEventListener('load', late, { once: true });
}

export function initSmoothScroll({ motion = motionOK() } = {}) {
  if (!motion || !matchMedia('(pointer: fine)').matches) return;
  import('lenis').then(({ default: Lenis }) => {
    const lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, anchors: { offset: 0 } });
    const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  });
}
