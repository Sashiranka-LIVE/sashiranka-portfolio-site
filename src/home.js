import { initRecede, initReveal, initSmoothScroll } from './cinema.js';
import { initToolFields } from './tools.js';
import { initTours } from './tour.js';
import { initTilt } from './ui.js';
import { initBgFx, initContact, initGallery, initHeader, initHeroFx, splitLetters } from './site.js';

// old links (#hero, #contact on the previous site) land on the right section
const legacy = { '#hero': 'about' };
if (legacy[location.hash]) document.getElementById(legacy[location.hash])?.scrollIntoView({ behavior: 'instant' });

initHeader();
initGallery();
initContact();
initBgFx();
initHeroFx();
initTours();
initTilt();
// name rises in letter by letter (skipped with reduced motion)
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) splitLetters(document.querySelector('#about h1')).classList.add('rise');

// AI section: the red sculpture comes alive in 3D on capable devices (the image stays otherwise)
const sculpture = document.querySelector('#ai .sculpture');
if (sculpture) {
  const near = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting) return;
    near.disconnect();
    const { canRun3D } = await import('./scene/capable.js');
    if (!canRun3D()) return;
    const { mountSculpture } = await import('./scene/Sculpture.js');
    mountSculpture(sculpture.querySelector('[data-sculpture-canvas]'), {
      mobile: matchMedia('(max-width: 900px)').matches,
      onReady: () => sculpture.classList.add('sculpture--3d'),
    });
  }, { rootMargin: '600px 0px' });
  near.observe(sculpture);
}

initToolFields();
initSmoothScroll();
initRecede();
initReveal();
