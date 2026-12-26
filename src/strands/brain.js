// The brain in the hero: the artwork's own strands, alive. They grow out of his hair on arrival, sway, lean away
// from the pointer, and light runs along them. strands.webp tells the shader where each strand runs:
// r = distance from his head, g = how freely a spot may move, b = which strand it belongs to.
import { context, mesh, phone, program } from './gl.js';

const VERT = 'in vec2 aP; out vec2 vUv; void main(){ vUv = aP; gl_Position = vec4(aP.x * 2.0 - 1.0, 1.0 - aP.y * 2.0, 0.0, 1.0); }';
const FRAG = `
in vec2 vUv; out vec4 o;
uniform sampler2D uArt, uMap; uniform float uT, uGrow; uniform vec3 uPointer; // x, y (0..1), strength
void main(){
  vec4 m = texture(uMap, vUv);
  vec2 d = m.g * vec2(
    sin(vUv.y * 8.0 + uT * 0.62) * 0.0042 + sin(vUv.y * 19.0 - uT * 0.9 + vUv.x * 7.0) * 0.0016,
    sin(vUv.x * 12.0 - uT * 0.8) * 0.0100 + sin(vUv.x * 27.0 - uT * 1.25 + vUv.y * 9.0) * 0.0030);
  vec2 q = (vUv - uPointer.xy) * vec2(1.652, 1.0); float near = exp(-dot(q, q) / 0.016) * uPointer.z * min(1.0, m.g * 3.0);
  d -= q / 1.652 * near * 0.20;
  vec2 uv = vUv + d; vec4 n = texture(uMap, uv); vec4 c = texture(uArt, uv);
  float front = uGrow * 1.5 - n.r - (n.b - 0.5) * 0.42;                       // strand by strand, the far ends last
  float on = uGrow >= 1.0 ? 1.0 : smoothstep(0.0, 0.015, front);
  float p = fract(n.r * 0.8 - uT * 0.11 + sin(uv.y * 9.0 + uv.x * 3.0) * 0.16); // the phase never jumps from strand to strand: a jump shows as a bright outline
  float light = smoothstep(0.80, 0.93, p) * (1.0 - smoothstep(0.93, 1.0, p)) * smoothstep(0.06, 0.2, n.r) + (uGrow < 1.0 ? exp(-front * 22.0) * 0.8 : 0.0);
  vec3 rgb = c.rgb + light * (c.rgb * 0.62 + 0.05 * c.a);
  o = vec4(min(rgb, vec3(c.a)), c.a) * on;
}`;

const load = (src, cors) => new Promise((ok, no) => { const i = new Image(); if (cors) i.crossOrigin = 'anonymous'; i.decoding = 'async'; i.onload = () => ok(i); i.onerror = no; i.src = src; });

/** img: the still brain this stands in for (its current source is used). Resolves to { frame(t, dt), destroy() } or null. */
export async function mountBrain(canvas, img, { map, still = false } = {}) {
  const [art, flow] = await Promise.all([load(img.currentSrc || img.src), load(map)]);
  const gl = context(canvas); if (!gl) return null;
  const prog = program(gl, VERT, FRAG), quad = mesh(gl, prog, [['aP', 2]], new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]));
  const tex = (image, unit, pre) => {
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, pre); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    if (pre) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); } else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  };
  // a host that redirects images to another server (a CDN, a preview host) makes them unusable as textures
  // unless they are fetched with CORS: try that once before giving up on the live brain
  try { tex(art, 0, true); tex(flow, 1, false); } catch {
    const [a2, f2] = await Promise.all([load(img.currentSrc || img.src, true), load(map, true)]);
    tex(a2, 0, true); tex(f2, 1, false);
  }
  gl.useProgram(prog.p); gl.uniform1i(prog.u.uArt, 0); gl.uniform1i(prog.u.uMap, 1);
  const size = () => {
    const r = canvas.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, phone() ? 1.5 : 2), w = Math.min(2400, Math.round(r.width * k)), h = Math.round((w * 976) / 1612);
    if (w && (canvas.width !== w || canvas.height !== h)) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
  };
  const ro = new ResizeObserver(size); ro.observe(canvas); size();
  const aim = { x: 0.8, y: 0.3, z: 0 }, at = { ...aim }; let grow = still ? 1 : 0;
  const move = (e) => { if (e.pointerType === 'touch') return; const r = canvas.getBoundingClientRect(); aim.x = (e.clientX - r.left) / r.width; aim.y = (e.clientY - r.top) / r.height; aim.z = aim.x > 0.35 && aim.x < 1.05 && aim.y < 0.85 ? 1 : 0; };
  if (!still) addEventListener('pointermove', move, { passive: true });
  return {
    get grown() { return grow; },
    frame(t, dt) {
      grow = Math.min(1, grow + dt / 1.9);
      const k = 1 - Math.exp(-dt * 5); for (const a of ['x', 'y', 'z']) at[a] += (aim[a] - at[a]) * k;
      gl.uniform1f(prog.u.uT, t); gl.uniform1f(prog.u.uGrow, 1 - (1 - grow) ** 2.2); gl.uniform3f(prog.u.uPointer, at.x, at.y, at.z);
      gl.bindVertexArray(quad.vao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    destroy() { ro.disconnect(); removeEventListener('pointermove', move); gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
