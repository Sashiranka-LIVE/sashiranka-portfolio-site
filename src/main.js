// Service pages: shared header + contact dialog, then the footage hero, 3D kit and mockups.
import { initHero } from './hero/HeroSection.js';
import { initBgFx, initContact, initHeader, initHeroFx } from './site.js';
import { initTilt } from './ui.js';
import { initTours } from './tour.js';
import { initRecede, initReveal } from './cinema.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover:hover) and (pointer:fine)').matches;

initHeader();
initContact();
initBgFx();
initHeroFx();
initHero();
initTours();
initTilt();

// cinematic scroll: the section you leave recedes, the next one's blocks rise in out of a blur
initRecede();
initReveal(document, { pieces: '[data-reveal]' });

// smooth wheel scrolling on desktop only (never on touch or with reduced motion)
if (finePointer && !reduce) {
  import('lenis').then(({ default: Lenis }) => {
    const lenis = new Lenis({ lerp: 0.1, anchors: { offset: -72 } });
    const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  });
}
