/** The strands are light (no 3D library, about 40 KB with their map), so any browser with WebGL 2 gets them.
 *  Data Saver does not turn them off: Chrome on Android often has it on without the owner knowing, and the
 *  animation is the page's main look. Phones already draw it at 30 fps (index.js). */
export function canDraw(nav = navigator, make = () => document.createElement('canvas')) {
  try { const gl = make().getContext('webgl2'); gl?.getExtension('WEBGL_lose_context')?.loseContext(); return !!gl; } catch { return false; }
}
