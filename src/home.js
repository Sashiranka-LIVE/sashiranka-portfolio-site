import { initReveal, initSmoothScroll } from './cinema.js';
import { canRun3D, ONLY_2G } from './scene/capable.js';
import { initToolFields } from './tools.js';
import { initTours } from './tour.js';
import { initTilt } from './ui.js';
import { initContact, initGallery, initHeader, initHeroFx, splitLetters } from './site.js';

// old links (#hero, #contact on the previous site) land on the right section
const legacy = { '#hero': 'about' };
if (legacy[location.hash]) document.getElementById(legacy[location.hash])?.scrollIntoView({ behavior: 'instant' });

initHeader();
initGallery();
initContact();
initHeroFx();
initTours();
initTilt();
// name rises in letter by letter (skipped with reduced motion)
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) splitLetters(document.querySelector('#about h1')).classList.add('rise');

// On capable devices one live scene runs behind the whole page: the signature folds into a brain, and
// its nerves follow the scroll to every main title. Others keep the still pictures.
const neuro = document.querySelector('.neuro'), page = document.documentElement;
if (neuro && canRun3D(undefined, ONLY_2G)) {
  page.classList.add('live'); // clear the stage, so the still does not give the ending away
  let late = false;
  // a slow line: bring the still back rather than leave the stage empty, and let the brain wake in its place
  const back = () => { late = true; page.classList.remove('live'); };
  const patience = setTimeout(back, 5000);
  import('./scene/NeuroScene.js').then(({ mountNeuro }) => {
    clearTimeout(patience);
    mountNeuro(document.querySelector('[data-neuro-canvas]'), {
      frame: neuro.querySelector('.neuro__art'),
      hero: document.getElementById('about'),
      mobile: matchMedia('(max-width: 900px)').matches,
      opening: !late && scrollY < innerHeight * 0.3,
      onReady: () => page.classList.add('live', 'live--on'),
    });
  }).catch(() => { clearTimeout(patience); back(); });
}

initToolFields();
initSmoothScroll();
initReveal();
