// The sample cards turn in 3D: after the pointer on a computer, and with the page as it scrolls on a phone.
// A tap lifts the layers off the screen, and another puts them back. Nothing opens.
const clamp = (v) => Math.min(1, Math.max(-1, v));

/** Turn in degrees for a point at (x, y), each -1…1 from the card's middle. */
export const turn = (x, y) => ({ rx: +(clamp(y) * -9).toFixed(2), ry: +(clamp(x) * 10).toFixed(2) });

export function initDemos(doc = document, { calm = matchMedia('(prefers-reduced-motion: reduce)').matches, mouse = matchMedia('(hover:hover) and (pointer:fine)').matches } = {}) {
  const cards = [...doc.querySelectorAll('.demo')];
  if (!cards.length) return;
  cards.forEach((c) => c.addEventListener('click', () => { const on = c.classList.contains('popped'); cards.forEach((o) => o.classList.remove('popped')); c.classList.toggle('popped', !on); }));
  if (calm) return;
  const set = (c, x, y) => { const t = turn(x, y); c.style.setProperty('--rx', t.rx); c.style.setProperty('--ry', t.ry); };
  if (mouse) {
    cards.forEach((c) => {
      c.addEventListener('pointermove', (e) => { const r = c.getBoundingClientRect(); set(c, (e.clientX - r.left) / r.width * 2 - 1, (e.clientY - r.top) / r.height * 2 - 1); });
      c.addEventListener('pointerleave', () => set(c, 0, 0));
    });
    return;
  }
  let queued = false;
  const paint = () => {
    queued = false;
    const at = cards.map((c) => c.getBoundingClientRect()); // read everything first, then write
    cards.forEach((c, i) => { const r = at[i]; if (r.height && r.bottom > 0 && r.top < innerHeight) { const k = (r.top + r.height / 2) / innerHeight * 2 - 1; set(c, k, k); } });
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(paint); } };
  addEventListener('scroll', queue, { passive: true }); addEventListener('resize', queue);
  paint();
}
