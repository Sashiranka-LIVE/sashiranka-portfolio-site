// HeroTypography: the opening sequence and the scroll hand-off, with GSAP.
// The inline script in <head> adds .intro before first paint so nothing flashes; reduced motion skips it all.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * @param {HTMLElement} hero
 * @param {{ onSettle?: (delay: number) => void }} hooks  onSettle starts the 3D settle at 0.5 s
 */
export function playIntro(hero, { onSettle } = {}) {
  const html = document.documentElement;
  const done = () => html.classList.remove('intro');
  if (!html.classList.contains('intro')) return gsap.timeline();
  const q = (s) => hero.querySelectorAll(s);
  const tl = gsap.timeline({ defaults: { ease: 'power3.out' }, onComplete: done });
  const visual = hero.querySelector('.kit, [data-intro="visual"]');
  tl.set([hero.querySelector('.cine'), '.top', ...q('[data-intro]'), ...q('.mask__in'), visual].filter(Boolean), { visibility: 'visible' })
    .fromTo(hero.querySelector('.cine'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5, ease: 'power1.out' }, 0)
    .fromTo(['.top', ...q('[data-intro="eyebrow"]')], { autoAlpha: 0, y: -8 }, { autoAlpha: 1, y: 0, duration: 0.6, stagger: 0.06 }, 0.2)
    .fromTo(q('.mask__in'), { y: 0, yPercent: 112 }, { y: 0, yPercent: 0, duration: 0.8, stagger: 0.12, ease: 'expo.out' }, 0.4)
    .fromTo(visual, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 1.0, ease: 'power2.out' }, 0.5)
    .fromTo(q('[data-intro="copy"]'), { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.08 }, 0.9)
    .fromTo(q('[data-intro="controls"]'), { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.6, stagger: 0.08 }, 1.2);
  onSettle?.(0.5);
  return tl;
}

/**
 * Natural-scroll hand-off: the camera approaches the kit and the bottom bar fades. No pinning.
 * @param {HTMLElement} hero
 * @param {(p: number) => void} onProgress
 */
export function scrollHandOff(hero, onProgress) {
  // the copy's scroll-out is site.js initHeroFx; here only the 3D camera follows the scroll
  ScrollTrigger.create({ trigger: hero, start: 'top top', end: 'bottom 35%', onUpdate: (st) => onProgress?.(st.progress) });
  gsap.to(hero.querySelector('.hero__bar'), {
    autoAlpha: 0, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: '30% top', scrub: true },
  });
}
