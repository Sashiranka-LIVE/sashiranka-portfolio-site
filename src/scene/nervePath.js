// Where the spinal cord and its wires run on the home page (no three.js, so it can be tested).
// Everything here is in page pixels; nerve.js turns it into geometry. r = thickness in scene units.

/** Where an element sits on the page at rest: offsets, so reveal and scroll transforms do not count. */
export function pageBox(el) {
  let x = 0, y = 0;
  for (let e = el; e; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
}

/** The sections, and the red full stop that ends each main title: that dot is where a wire lands. */
export function readLayout(doc = document) {
  const box = (id) => pageBox(doc.getElementById(id));
  const titles = ['ai', 'branding', 'work', 'web'].map((id) => {
    const h2 = doc.querySelector(`#${id} h2`), dot = h2.querySelector('.end'), d = pageBox(dot);
    return { id, dot, x: d.x + d.w / 2, y: d.y + d.h / 2, r: d.w / 2, title: pageBox(h2) };
  });
  return { width: doc.documentElement.clientWidth, hero: box('about'), ai: box('ai'), branding: box('branding'), work: box('work'), web: box('web'), titles };
}

/**
 * The cord's control points, top to bottom. `tip` is where the brain stem ends in the hero.
 * from: as seen in the hero; to: after the dive, when the stem fills the left of the AI section.
 * Both have the same points from the AI section's end down, so only the top moves while diving.
 */
export function cordPlan(L, tip, { mobile = false } = {}) {
  const { width: W, ai, branding: b, work: w, web } = L;
  const at = (x, s, f, r, z = 0) => ({ x: x * W, y: s.y + s.h * f, r, z });
  if (mobile) {
    const art = Math.min(0.78 * W, 440);
    const rest = [
      { x: 0.80 * W, y: ai.y + 120 + art * 1.02, r: 0.085, z: -0.1 }, at(0.975, ai, 0.72, 0.07, -0.1),
      at(0.95, b, 0.02, 0.07), at(0.985, b, 0.4, 0.07, -0.1), at(0.96, b, 0.9, 0.07),
      at(0.90, w, 0.03, 0.075), at(0.985, w, 0.4, 0.07, -0.1), at(0.95, w, 0.97, 0.07), at(0.97, web, 0.2, 0.07), at(0.95, web, 0.6, 0.07), at(0.6, web, 1, 0.07),
    ];
    return {
      from: [{ ...tip, r: 0.085, z: tip.z }, { x: 0.99 * W, y: tip.y + 0.19 * W, r: 0.08, z: -0.1 }, ...rest], // out to the edge at once, clear of the name
      to: [{ x: 0.46 * W, y: ai.y + 120 + art * 0.36, r: 0.204, z: 0 }, { x: 0.53 * W, y: ai.y + 120 + art * 0.70, r: 0.15, z: -0.3 }, ...rest],
    };
  }
  const rest = [
    at(0.252, ai, 0.98, 0.15, -0.34), at(0.315, b, 0.20, 0.115, -0.12), at(0.327, b, 0.62, 0.105, 0), at(0.44, b, 0.99, 0.10, 0.05),
    at(0.70, w, 0.045, 0.095, 0), at(0.835, w, 0.20, 0.095, -0.05), at(0.80, w, 0.62, 0.09, 0), at(0.64, w, 0.97, 0.09, 0.05),
    at(0.43, web, 0.07, 0.09, 0), at(0.385, web, 0.36, 0.085, 0), at(0.39, web, 0.78, 0.08, 0), at(0.5, web, 1.0, 0.07, 0),
  ];
  return {
    from: [{ ...tip, r: 0.085, z: tip.z }, { x: tip.x - 0.015 * W, y: ai.y + ai.h * 0.22, r: 0.12, z: tip.z - 0.2 }, ...rest],
    to: [{ x: 0.250 * W, y: ai.y + ai.h * 0.30, r: 0.204, z: 0 }, { x: 0.262 * W, y: ai.y + ai.h * 0.66, r: 0.18, z: -0.42 }, ...rest],
  };
}

/**
 * One wire per main title. `cordX(y)` gives the cord's x at a height. A wire ends exactly on the
 * title's dot; coming from the left it runs under the last line and hooks up, so it never crosses a word.
 */
export function wirePlan(L, cordX) {
  const W = L.width;
  return L.titles.map(({ id, dot, x, y, r, title }) => {
    const fromLeft = cordX(y) < x - 40;
    const pts = [];
    if (fromLeft) {
      const under = title.y + title.h + 0.006 * W;
      const y0 = y + 0.055 * W, x0 = cordX(y0);
      pts.push([x0, y0], [x0 + (title.x - x0) * 0.38, y0 + (under - y0) * 0.2], [x0 + (title.x - x0) * 0.78, under + 0.006 * W],
        [title.x + (x - title.x) * 0.55, under + 0.004 * W], [x + r * 2.6, under - 0.002 * W], [x + r * 2.4, y + r * 0.4], [x, y]);
    } else {
      const y0 = y - 0.035 * W, x0 = cordX(y0), span = x0 - x;
      pts.push([x0, y0], [x + span * 0.72, y + Math.min(26, span * 0.05)], [x + span * 0.34, y - Math.min(18, span * 0.035)],
        [x + Math.min(span * 0.12, 46) + r, y + 2], [x, y]);
    }
    return { id, dot, r, points: pts };
  });
}

/** How far the dive has gone (0 hero, 1 at the cord) for a scroll position. Tied to the scroll, so it never lags. */
export function diveAt(scroll, heroHeight) {
  const t = Math.min(1, Math.max(0, scroll / Math.max(1, heroHeight * 0.92)));
  return t * t * (3 - 2 * t);
}

/**
 * The artwork is the subject in the hero; after it, the page's own content is. So it goes softly out
 * of focus and dims: as the AI section arrives, and further from the branding section on.
 * blur: radius in page pixels; light: brightness; hush: how far the running signals are held down,
 * since a bright light moving behind text is what pulls the eye off it.
 */
export function focusAt(scroll, heroHeight, aiHeight) {
  const ramp = (a, b) => { const t = Math.min(1, Math.max(0, (scroll - a) / Math.max(1, b - a))); return t * t * (3 - 2 * t); };
  const first = ramp(heroHeight * 0.42, heroHeight * 0.95), second = ramp(heroHeight + aiHeight * 0.25, heroHeight + aiHeight * 0.95);
  return { blur: 6.5 * first + 3.5 * second, light: 1 - 0.42 * first - 0.20 * second, hush: 0.75 * first + 0.25 * second };
}

/** How much of a wire is drawn: it starts as its title comes into view and is whole a third of a screen later. */
export function drawAt(y, scroll, view) {
  const t = Math.min(1, Math.max(0, (0.98 - (y - scroll) / view) / 0.36));
  return t * t * (3 - 2 * t);
}

/** Signals: one front every GAP units, moving down the cord and out along every branch at SPEED. */
export const SIGNAL = { gap: 5.2, speed: 1.9 };
/** Seconds since a front last reached a point `dist` units down the line. */
export const sinceSignal = (time, dist) => {
  const g = SIGNAL.gap / SIGNAL.speed, t = (time - dist / SIGNAL.speed) % g;
  return t < 0 ? t + g : t;
};
