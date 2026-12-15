// "Try a colour": sets the site-wide --accent and tells the 3D scene (no global filter).
export const COLOURS = [
  { name: 'Ember', hex: '#E83C24' },
  { name: 'Lagoon', hex: '#087F8C' },
  { name: 'Saffron', hex: '#F2A900' },
  { name: 'Forest', hex: '#34724B' },
];

export function initColourSelector(root, { onChange } = {}) {
  const buttons = [...root.querySelectorAll('.swatch')];
  const listeners = onChange ? [onChange] : [];
  const select = (b) => {
    const hex = b.dataset.accent;
    document.documentElement.style.setProperty('--accent', hex);
    buttons.forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
    listeners.forEach((fn) => fn(hex));
  };
  buttons.forEach((b) => b.addEventListener('click', () => select(b)));
  return {
    current: () => (buttons.find((b) => b.getAttribute('aria-pressed') === 'true') || buttons[0]).dataset.accent,
    subscribe: (fn) => listeners.push(fn),
  };
}

// the pre-rendered still for a colour (fallback view; see `npm run still`)
export const stillFor = (hex) => {
  const c = COLOURS.find((o) => o.hex.toLowerCase() === String(hex).toLowerCase()) || COLOURS[0];
  return `/hero/brand-kit-${c.name.toLowerCase()}.webp`;
};
