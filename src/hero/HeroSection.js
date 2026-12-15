// HeroSection: wires the cinematic background, film controls, colour selector, 3D brand kit and typography.
import { canRun3D } from '../scene/capable.js';
import { canPlayVideo, initCinematicBackground } from './CinematicBackground.js';
import { initColourSelector, stillFor } from './ColourSelector.js';
import { playIntro, scrollHandOff } from './HeroTypography.js';
import { initVideoControls } from './VideoControls.js';

export function initHero(hero = document.querySelector('#hero')) {
  if (!hero) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = matchMedia('(max-width: 900px)').matches;

  // film: only if the footage exists (build-time check) and the device/connection can afford it
  const cineEl = hero.querySelector('[data-cine]');
  const filmReady = hero.dataset.film === 'ready';
  const cine = initCinematicBackground(cineEl, { autoplay: filmReady && canPlayVideo() });
  const controls = initVideoControls(hero.querySelector('.film'), cine.video, { beforePlay: cine.load });
  cine.onFail(() => controls.fail());
  if (!filmReady) controls.fail();
  else if (!canPlayVideo()) controls.show(); // opt-in play button on slow data / reduced motion

  // colour selector → site accent + 3D materials (pages with a brand kit only)
  const coloursEl = hero.querySelector('.colours');
  const colours = coloursEl ? initColourSelector(coloursEl) : null;
  const kit = hero.querySelector('[data-kit]');
  let scene = null;
  if (!reduce) {
    playIntro(hero);
    scrollHandOff(hero, (p) => scene?.setScroll(p));
  }
  if (!kit || !colours) return;

  // 3D brand kit (capable devices only); the still image stays otherwise
  const still = kit.querySelector('.kit__still');
  colours.subscribe((hex) => { if (!kit.classList.contains('kit--3d')) still.src = stillFor(hex); });
  const start3D = () => {
    if (!canRun3D()) return;
    import('./BrandKitScene.js').then(({ mountBrandKit }) => {
      scene = mountBrandKit(kit, {
        accent: colours.current(), hero, mobile,
        onReady: () => kit.classList.add('kit--3d'),
      });
      colours.subscribe((hex) => scene.setAccent(hex));
      if (!reduce) scene.intro(0);
    }).catch(() => { /* keep the still */ });
  };
  if (document.readyState === 'complete') start3D(); else addEventListener('load', start3D, { once: true });
}
