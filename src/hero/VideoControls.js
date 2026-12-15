// Film controls bound to the real <video>: play/pause, elapsed / total, progress line.
export function formatTime(s) {
  if (!Number.isFinite(s)) return '--:--';
  const t = Math.max(0, Math.floor(s));
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}

/**
 * @param {HTMLElement} root  .film element (hidden until the video has metadata)
 * @param {HTMLVideoElement} video
 * @param {{ beforePlay?: () => void }} opts  beforePlay attaches sources when the film was not autoloaded
 */
export function initVideoControls(root, video, { beforePlay } = {}) {
  const btn = root.querySelector('.film__toggle');
  const now = root.querySelector('.film__now');
  const total = root.querySelector('.film__total');
  const bar = root.querySelector('.film__progress');
  let failed = false;

  const label = () => {
    const playing = !video.paused;
    btn.setAttribute('aria-label', playing ? 'Pause background film' : 'Play background film');
    root.classList.toggle('is-paused', !playing);
  };
  const time = () => {
    now.textContent = formatTime(video.currentTime);
    const p = video.duration > 0 ? video.currentTime / video.duration : 0;
    bar.style.transform = `scaleX(${Math.round(p * 1000) / 1000})`;
  };

  video.addEventListener('loadedmetadata', () => {
    if (failed) return;
    total.textContent = formatTime(video.duration);
    root.hidden = false;
    time(); label();
  });
  video.addEventListener('timeupdate', time);
  video.addEventListener('play', label);
  video.addEventListener('pause', label);
  btn.addEventListener('click', () => {
    if (video.paused) { beforePlay?.(); video.play()?.catch?.(() => {}); } else video.pause();
    label();
  });

  return {
    fail() { failed = true; root.hidden = true; },
    show() { if (!failed) root.hidden = false; },
  };
}
