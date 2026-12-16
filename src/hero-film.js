// The hero's opening: one 5 s film (the portrait; his hair leaves as wires and the brain is
// seen where it lies in his head; he comes apart into atoms, and they build the brain) that plays once and
// then gives way to the live 3D brain (scene/NeuroScene.js), which is the same brain in the same pose.
// The film is decoration: if it cannot play, the portrait simply stays, and text and buttons never wait for it.

/** Seconds of film. hand: from here on the live brain runs in step behind the film, which fades;
 *  settle: on phones the picture eases from the portrait's square to the brain's. */
export const FILM = { length: 5, hand: 4.45, settle: [3.31, 4.29] };

const BASE = `${import.meta.env?.BASE_URL ?? '/'}home/hero-film/`;
const clamp01 = (t) => Math.min(1, Math.max(0, t));

/** 0→1: how far the picture has moved from the portrait's place to the brain's. */
export function settleAt(media) {
  const t = clamp01((media - FILM.settle[0]) / (FILM.settle[1] - FILM.settle[0]));
  return t * t * (3 - 2 * t);
}

/**
 * root: [data-opening]. light: no film (reduced motion, or a connection that asked for less data): the still stays.
 * Returns { attach(scene), destroy(), state }. `scene` needs enter(mediaTime): show the brain as it is in the film
 * at mediaTime() seconds; once that returns null it carries on alone.
 * Without a scene the film's last frame is held.
 */
export function initOpening(root, { light = false, base = BASE } = {}) {
  const film = root.querySelector('.opening__film'), poster = film.querySelector('img');
  const off = new AbortController(), { signal } = off;
  const state = { phase: light ? 'still' : 'waiting' }; // still | waiting | playing | handing | done
  let video = null, scene = null, held = null, loop = 0, timer = 0, onScreen = false, asked = false;

  const settle = (m) => film.style.setProperty('--settle', settleAt(m).toFixed(4));
  const drop = () => { // let the decoder go
    if (!video) return;
    video.pause(); video.removeAttribute('src'); video.load(); video.remove(); video = null;
  };

  /** Hand the hero to the live brain: it takes over mid-movement, under the film, and the film fades. */
  const hand = (media, ms) => {
    if (state.phase === 'handing' || state.phase === 'done') return;
    state.phase = 'handing';
    let on = true;
    scene.enter(() => (on ? media() : null));
    film.style.setProperty('--fade', `${ms}ms`);
    root.classList.add('opening--over');
    timer = setTimeout(() => { on = false; state.phase = 'done'; root.classList.add('opening--done'); drop(); held?.remove(); held = null; }, ms + 60);
  };
  /** No live brain (yet): keep the film's last frame. The matching still takes the video's place once it is decoded. */
  const hold = () => {
    const img = new Image(); img.alt = ''; img.className = 'opening__hold'; img.src = `${base}brain-hold.webp`;
    held = img;
    Promise.resolve(img.decode?.()).then(() => { if (held === img && !signal.aborted && state.phase !== 'done') { film.append(img); if (state.phase === 'held') drop(); } }, () => {});
  };

  const tick = () => {
    loop = 0;
    if (!video || state.phase !== 'playing') return;
    const m = video.currentTime;
    settle(m);
    if (scene && m >= FILM.hand) { const v = video; hand(() => Math.min(FILM.length - 0.03, v.currentTime), (FILM.length - m) * 1000 + 80); settle(FILM.length); return; }
    loop = requestAnimationFrame(tick);
  };
  const run = () => { if (!loop) loop = requestAnimationFrame(tick); };

  const start = () => {
    if (!video || !onScreen || document.hidden || !['waiting', 'playing'].includes(state.phase) || !video.paused) return;
    Promise.resolve(video.play()).then(() => { if (state.phase === 'waiting') state.phase = 'playing'; run(); }, (e) => {
      // not allowed to start by itself (some phones' low power mode): the portrait stays, and the first touch or key starts it
      if (e?.name !== 'NotAllowedError' || asked || signal.aborted) return;
      asked = true; state.denied = true;
      const go = () => { asked = false; start(); };
      for (const type of ['pointerup', 'touchend', 'keydown']) addEventListener(type, go, { once: true, signal });
    });
  };
  const stop = () => { if (video && !video.paused && state.phase !== 'handing') video.pause(); };
  const sync = () => (onScreen && !document.hidden ? start() : stop());

  const fail = () => { // broken or missing film: the portrait stays, and the live brain comes up out of it when there is one
    if (['handing', 'done', 'held'].includes(state.phase)) return;
    state.phase = 'failed'; drop(); film.classList.remove('opening__film--on');
    giveWay();
  };
  // the portrait has its moment first
  const giveWay = () => { if (scene) timer = setTimeout(() => hand(() => FILM.length, 900), 1500); };

  if (!light) {
    video = document.createElement('video');
    Object.assign(video, { muted: true, defaultMuted: true, playsInline: true, loop: false, preload: 'auto', disablePictureInPicture: true, disableRemotePlayback: true, tabIndex: -1, width: 1080, height: 1080 });
    for (const [k, v] of [['muted', ''], ['playsinline', ''], ['aria-hidden', 'true']]) video.setAttribute(k, v);
    // the poster stays in view until a frame of the film is really on screen
    const seen = () => film.classList.add('opening__film--on');
    if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(seen); else video.addEventListener('timeupdate', seen, { once: true, signal });
    video.addEventListener('ended', () => {
      settle(FILM.length);
      if (state.phase === 'handing') return;
      state.phase = 'held'; hold();
      if (scene) hand(() => FILM.length - 0.03, 450);
    }, { signal });
    video.addEventListener('error', fail, { signal });
    video.src = `${base}portrait-to-brain.mp4`;
    film.insertBefore(video, poster.parentNode === film ? poster.nextSibling : poster.parentNode.nextSibling);
    const io = new IntersectionObserver((es) => { onScreen = es[es.length - 1].isIntersecting; sync(); }, { threshold: 0.12 });
    io.observe(root); signal.addEventListener('abort', () => io.disconnect());
    document.addEventListener('visibilitychange', sync, { signal });
  }

  return {
    state,
    attach(next) {
      scene = next;
      if (state.phase === 'held') hand(() => FILM.length - 0.03, 450);
      else if (state.phase === 'failed') giveWay();
    },
    destroy() {
      off.abort(); cancelAnimationFrame(loop); clearTimeout(timer); drop(); held?.remove();
      root.classList.remove('opening--over', 'opening--done'); film.classList.remove('opening__film--on');
      film.style.removeProperty('--settle'); film.style.removeProperty('--fade');
    },
  };
}
