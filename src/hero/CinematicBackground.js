// Full-bleed studio film behind the hero. The real file lives at public/video/studio-loop.{webm,mp4}
// (see README → "Hero film"). Sources are only attached when the device and connection can afford it;
// otherwise, or if the file is missing or autoplay is refused, the poster/backdrop stays.
const SLOW = ['slow-2g', '2g', '3g'];

export function canPlayVideo(env = { matchMedia: (q) => window.matchMedia(q), navigator: window.navigator }) {
  if (env.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  const c = env.navigator.connection;
  return !(c && (c.saveData || SLOW.includes(c.effectiveType)));
}

/**
 * @param {HTMLElement} root  .cine element containing a <video> with <source data-src>
 * @returns {{ video: HTMLVideoElement|null, load: () => void, onFail: (fn: () => void) => void }}
 */
export function initCinematicBackground(root, { autoplay = canPlayVideo() } = {}) {
  const video = root.querySelector('video');
  const failFns = [];
  if (!video) return { video: null, load() {}, onFail() {} };

  let loaded = false;
  const fail = () => { root.classList.remove('is-playing'); root.classList.add('is-failed'); failFns.forEach((f) => f()); };
  const sources = [...video.querySelectorAll('source')];
  sources.at(-1)?.addEventListener('error', fail);
  video.addEventListener('error', fail);
  video.addEventListener('playing', () => root.classList.add('is-playing'));

  const load = () => {
    if (loaded) return;
    loaded = true;
    sources.forEach((s) => { s.src = s.dataset.src; });
    video.load();
  };

  // pause when the hero is off screen or the tab is hidden; resume only if it was playing by choice
  let wanted = autoplay;
  video.addEventListener('play', () => { wanted = true; });
  video.addEventListener('pause', () => { if (!document.hidden && root.dataset.offscreen !== '1') wanted = false; });
  const sync = () => {
    if (!loaded) return;
    const visible = !document.hidden && root.dataset.offscreen !== '1';
    if (visible && wanted && video.paused) video.play().catch(() => {});
    if (!visible && !video.paused) video.pause();
  };
  new IntersectionObserver(([e]) => { root.dataset.offscreen = e.isIntersecting ? '0' : '1'; sync(); }).observe(root);
  document.addEventListener('visibilitychange', sync);

  if (autoplay) {
    video.autoplay = true;
    // after the page itself has loaded, so the film never competes with text and fonts
    if (document.readyState === 'complete') load(); else addEventListener('load', load, { once: true });
  }
  return { video, load, onFail: (fn) => failFns.push(fn) };
}
