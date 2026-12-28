// The Branding page: the shared page script, plus "Try a colour", a 3D brand kit that takes the chosen colour.
import './case.js';
import { canRun3D } from './scene/capable.js';
import { initColourSelector, stillFor } from './hero/ColourSelector.js';

export function initKit(root = document.querySelector('#kit')) {
  const kit = root?.querySelector('[data-kit]');
  if (!kit) return;
  const colours = initColourSelector(root.querySelector('.colours'));
  const still = kit.querySelector('.kit__still');
  colours.subscribe((hex) => { if (!kit.classList.contains('kit--3d')) still.src = stillFor(hex); });
  if (!canRun3D()) return; // the still picture stays
  // the 3D library loads only once the kit is close to the screen
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    import('./hero/BrandKitScene.js').then(({ mountBrandKit }) => {
      const scene = mountBrandKit(kit, { accent: colours.current(), hero: root, mobile: matchMedia('(max-width: 900px)').matches, onReady: () => kit.classList.add('kit--3d') });
      colours.subscribe((hex) => scene.setAccent(hex));
      scene.intro(0);
    }).catch(() => { /* keep the still */ });
  }, { rootMargin: '500px' });
  io.observe(kit);
}
initKit();
