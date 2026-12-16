// Decides whether this device gets the three.js scene. Anything uncertain or slow → the CSS kit.
const SLOW = ['slow-2g', '2g', '3g'];
/** The home page's artwork is about 165 KB, so it only gives up on 2G. Chrome calls many ordinary mobile lines "3g". */
export const ONLY_2G = ['slow-2g', '2g'];

export function canRun3D(env = {
  matchMedia: (q) => window.matchMedia(q),
  navigator: window.navigator,
  createCanvas: () => document.createElement('canvas'),
}, slow = SLOW) {
  const { matchMedia, navigator: nav, createCanvas } = env;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  const c = nav.connection;
  if (c && (c.saveData || slow.includes(c.effectiveType))) return false;
  if (nav.deviceMemory !== undefined && nav.deviceMemory < 4) return false;
  if (nav.hardwareConcurrency !== undefined && nav.hardwareConcurrency < 4) return false;
  try {
    const canvas = createCanvas();
    return !!(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}
