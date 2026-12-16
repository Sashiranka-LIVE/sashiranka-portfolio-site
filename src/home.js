import { initRecede, initReveal, initSmoothScroll } from './cinema.js';
import { canRun3D, ONLY_2G } from './scene/capable.js';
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

// hero: on capable devices a live scene opens with the loop folding into a brain; others keep the still
const can3D = canRun3D(undefined, ONLY_2G);
const neuro = document.querySelector('.neuro');
if (neuro && can3D) {
  neuro.classList.add('neuro--live'); // clear the stage, so the still does not give the ending away
  let late = false;
  // a slow line: bring the still back rather than leave the stage empty, and let the brain wake in its place
  const back = () => { late = true; neuro.classList.remove('neuro--live'); };
  const patience = setTimeout(back, 5000);
  import('./scene/NeuroScene.js').then(({ mountNeuro }) => {
    clearTimeout(patience);
    mountNeuro(neuro.querySelector('[data-neuro-canvas]'), {
      frame: neuro.querySelector('.neuro__art'),
      mobile: matchMedia('(max-width: 900px)').matches,
      opening: !late,
      onReady: () => neuro.classList.add('neuro--live', 'neuro--3d'),
    });
  }).catch(() => { clearTimeout(patience); back(); });
}

// AI section: the red sculpture comes alive in 3D on capable devices (the image stays otherwise)
const sculpture = document.querySelector('#ai .sculpture');
if (sculpture) {
  const near = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting) return;
    near.disconnect();
    if (!can3D) return;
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
