import { initReveal, initSmoothScroll } from './cinema.js';
import { canDraw } from './strands/capable.js';
import { initTours } from './tour.js';
import { initTilt } from './ui.js';
import { initCardLoops, initContact, initHeader, initHeroFx, initWorkFilter } from './site.js';

// old links (#hero, #contact on the previous site) land on the right section
const legacy = { '#hero': 'about', '#ai': 'services', '#branding': 'services', '#web': 'services' };
if (legacy[location.hash]) document.getElementById(legacy[location.hash])?.scrollIntoView({ behavior: 'instant' });

initHeader();
initWorkFilter();
initCardLoops();
initContact();
initHeroFx();
initTours();
initTilt();

// The artwork comes alive: the brain grows out of his hair, then its strands run down the page to every title.
// Without WebGL the page keeps the still artwork; with reduced motion the strands are drawn once, at rest.
const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)');
let live = null;
function start() {
  if (!canDraw()) return;
  const me = live = { stop: null }, still = calm.matches;
  import('./strands/index.js').then(({ mountStrands }) => {
    if (live !== me) return;
    me.stop = mountStrands({ main: document.getElementById('main'), still, onLive: () => root.classList.add('lively') });
  }).catch(() => root.classList.remove('lively'));
}
start();
calm.addEventListener('change', () => { live?.stop?.(); live = null; root.classList.remove('lively'); start(); });

initSmoothScroll();
initReveal();
