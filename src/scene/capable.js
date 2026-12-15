// Decides whether this device gets the three.js scene. Anything uncertain or slow → the CSS kit.
const SLOW = ['slow-2g', '2g', '3g'];

export function canRun3D(env = {
  matchMedia: (q) => window.matchMedia(q),
  navigator: window.navigator,
  createCanvas: () => document.createElement('canvas'),
}) {
  const { matchMedia, navigator: nav, createCanvas } = env;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  const c = nav.connection;
  if (c && (c.saveData || SLOW.includes(c.effectiveType))) return false;
  if (nav.deviceMemory !== undefined && nav.deviceMemory < 4) return false;
  if (nav.hardwareConcurrency !== undefined && nav.hardwareConcurrency < 4) return false;
  try {
    const canvas = createCanvas();
    return !!(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}
