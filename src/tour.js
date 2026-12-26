// Nestora tour: a silent screen recording (sped up 1.75× at encode time) in a browser frame.
// It no longer plays by itself (it made the page slow): the visitor taps play. initTour is kept for a later opt-in.
// With reduced motion it never autoplays and the poster (the store's home page) stays.
export function initTour(root, { autoplay = !matchMedia('(prefers-reduced-motion: reduce)').matches } = {}) {
  const v = root?.querySelector('video');
  if (!v || !autoplay) return;
  v.muted = true;
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting) {
      if (v.preload === 'none') v.preload = 'auto';
      v.play()?.catch?.(() => {});
    } else if (!v.paused) v.pause();
  }, { threshold: 0.25 }).observe(root);
}

export function initTours(doc = document) {
  doc.querySelectorAll('[data-tour]').forEach((el) => initTour(el));
}
