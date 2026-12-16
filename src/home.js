import { initReveal, initSmoothScroll } from './cinema.js';
import { canRun3D, ONLY_2G } from './scene/capable.js';
import { initOpening } from './hero-film.js';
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

// The hero opens with a film of the portrait turning into a brain. On capable devices one live scene runs behind the
// whole page and takes over from the film's last frames: the brain can be played with, and its nerves follow the
// scroll to every main title. Elsewhere the film's last frame is held. With reduced motion there is only a still.
const page = document.documentElement, stage = document.querySelector('[data-opening]');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let running = null;
function open() {
  const line = navigator.connection, light = calm.matches || !!line?.saveData || ONLY_2G.includes(line?.effectiveType);
  const live = canRun3D(undefined, ONLY_2G), film = initOpening(stage, { light });
  const me = running = { film, scene: null };
  if (!live) return;
  page.classList.add('live');
  const back = () => page.classList.remove('live'); // a slow line: the AI section gets its still until the scene is here
  const patience = setTimeout(back, 5000);
  import('./scene/NeuroScene.js').then(({ mountNeuro }) => {
    clearTimeout(patience);
    if (running !== me) return;
    me.scene = mountNeuro(document.querySelector('[data-neuro-canvas]'), {
      frame: stage.querySelector('.neuro__art'),
      hero: document.getElementById('about'),
      mobile: matchMedia('(max-width: 900px)').matches,
      clip: true,
      onReady: () => { page.classList.add('live', 'live--on'); queueMicrotask(() => film.attach(me.scene)); },
    });
  }).catch(() => { clearTimeout(patience); if (running === me) back(); });
}
open();
// the setting can change while the page is open
calm.addEventListener('change', () => {
  running.film.destroy(); running.scene?.destroy(); running = null;
  page.classList.remove('live', 'live--on');
  open();
});

initToolFields();
initSmoothScroll();
initReveal();
