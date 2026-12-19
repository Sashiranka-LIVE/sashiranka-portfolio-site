/** The strands are light (no 3D library), so any browser with WebGL 2 gets them, unless it asked for less data. */
export function canDraw(nav = navigator, make = () => document.createElement('canvas')) {
  if (nav.connection?.saveData) return false;
  try { const gl = make().getContext('webgl2'); gl?.getExtension('WEBGL_lose_context')?.loseContext(); return !!gl; } catch { return false; }
}
