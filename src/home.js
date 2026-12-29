import { initReveal, initSmoothScroll } from './cinema.js';
import { canDraw } from './strands/capable.js';
import { initDemos } from './demos.js';
import { initTilt } from './ui.js';
import { fitName, initContact, initHeader, initHeroFx, initPress, initSoftButtons, initWorkFilter } from './site.js';

// old links (#hero, #contact on the previous site) land on the right section
const legacy = { '#hero': 'about', '#ai': 'services', '#branding': 'services', '#web': 'services' };
if (legacy[location.hash]) document.getElementById(legacy[location.hash])?.scrollIntoView({ behavior: 'instant' });

initHeader();
fitName();
initWorkFilter();
initPress();
initSoftButtons();
initContact();
initHeroFx();
initTilt();
initDemos();

// The artwork comes alive: the brain grows out of his hair, then its strands run down the page to every title.
// Without WebGL the page keeps the still artwork; with reduced motion the strands are drawn once, at rest.
const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)');
let live = null, lost = 0;
// If the phone takes the graphics away, the still artwork shows at once and the strands come back a moment later,
// a few times at most. Before, they stopped for good: that was the strands "stopping while scrolling".
const again = () => {
  if (++lost > 3) return;
  const go = () => { if (document.hidden) { addEventListener('visibilitychange', go, { once: true }); return; } setTimeout(start, 1200); };
  go();
};
function start() {
  if (!canDraw()) return;
  const me = live = { stop: null }, still = calm.matches;
  import('./strands/index.js').then(({ mountStrands }) => {
    if (live !== me) return;
    me.stop = mountStrands({ main: document.getElementById('main'), still, onLive: () => root.classList.add('lively'), onLost: () => { if (live === me) again(); } });
  }).catch(() => root.classList.remove('lively'));
}
start();
calm.addEventListener('change', () => { live?.stop?.(); live = null; root.classList.remove('lively'); start(); });

initSmoothScroll();
initReveal();
