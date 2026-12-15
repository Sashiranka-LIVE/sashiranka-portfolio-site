// Floating tool icons behind the AI and Web sections lean away from the pointer (CSS reads --mx/--my).
export function initToolFields(doc = document, { motion = !matchMedia('(prefers-reduced-motion: reduce)').matches } = {}) {
  if (!motion) return;
  doc.querySelectorAll('[data-toolfield]').forEach((field) => {
    const sec = field.closest('section');
    if (!sec) return;
    const r2 = (n) => String(Math.round(n * 100) / 100);
    sec.addEventListener('pointermove', (e) => {
      const r = sec.getBoundingClientRect();
      sec.style.setProperty('--mx', r2(((e.clientX - r.left) / r.width - 0.5) * 2));
      sec.style.setProperty('--my', r2(((e.clientY - r.top) / r.height - 0.5) * 2));
    });
    sec.addEventListener('pointerleave', () => { sec.style.setProperty('--mx', '0'); sec.style.setProperty('--my', '0'); });
  });
}
