// HeroSection: wires the cinematic background, film controls, colour selector, 3D brand kit and typography.
import { canRun3D } from '../scene/capable.js';
import { initCinematicBackground } from './CinematicBackground.js';
import { initColourSelector, stillFor } from './ColourSelector.js';
import { playIntro, scrollHandOff } from './HeroTypography.js';
import { initVideoControls } from './VideoControls.js';

export function initHero(hero = document.querySelector('#hero')) {
  if (!hero) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = matchMedia('(max-width: 900px)').matches;

  // film: background films no longer play (they slowed every page down). The poster stays as a still,
  // and no video file is ever downloaded.
  const cineEl = hero.querySelector('[data-cine]');
  if (cineEl) {
    const cine = initCinematicBackground(cineEl, { autoplay: false });
    const film = hero.querySelector('.film');
    if (film && cine.video) initVideoControls(film, cine.video, { beforePlay: cine.load }).fail();
    cineEl.classList.add('is-still');
  }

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
