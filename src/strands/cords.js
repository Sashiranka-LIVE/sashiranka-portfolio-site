// The strands that leave the brain and run down the page behind the content, drawn like the artwork's:
// cords of fine engraved threads in ultramarine, orange and bone. Messengers (the dots) cross the gaps.
// The canvas is a little taller than the screen and is moved with the page, so strands stay fixed to the titles.
import { context, mesh, phone, program } from './gl.js';
import { peopleOn } from './people.js';
import { ART, frontAt, plan } from './route.js';

// px of canvas above and below the screen. Phones get more: a fling can carry the page further than that
// between two frames, and the strands must not run out at the edges.
const over = () => (phone() ? 300 : 160);
const COLOURS = 'const vec3 KIN[3] = vec3[3](vec3(0.035, 0.165, 0.93), vec3(1.0, 0.36, 0.03), vec3(0.875, 0.84, 0.775));';
const NOISE = `
float h1(float n){ return fract(sin(n * 91.345) * 47453.5453); }
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }`;

const CORD_V = `
in vec2 aP, aN; in vec4 aK, aS; // aK: side, distance, radius, sway · aS: distance along the bundle, colour, id, usual radius
uniform vec2 uSize; uniform float uTop, uT, uFront, uUnit; uniform vec3 uPointer;
out float vV, vS, vR, vId, vPulse, vBase; flat out int vKin;
void main(){
  float left = uFront - aS.x, r = aK.z * smoothstep(0.0, 90.0 * uUnit, left);
  float w = mod(aS.x - uT * 210.0 * uUnit + h1(aS.z) * 1900.0 * uUnit, 1900.0 * uUnit) - 950.0 * uUnit; // a message on its way
  vPulse = exp(-w * w / (2600.0 * uUnit * uUnit)); r *= 1.0 + 0.30 * vPulse;
  vec2 p = aP + aN * aK.w * uUnit * (5.0 * sin(aK.y * 0.0075 / uUnit - uT * 0.8 + aS.z * 1.7) + 2.5 * sin(aK.y * 0.017 / uUnit - uT * 1.3 + aS.z));
  vec2 q = p - uPointer.xy; float l = length(q) + 1e-3; p += q / l * exp(-l * l / (9000.0 * uUnit * uUnit)) * 26.0 * uUnit * uPointer.z * aK.w;
  float edge = r + min(r, 7.0 * uUnit);                       // room for the shadow it throws
  p += aN * aK.x * edge;
  vV = aK.x * edge; vS = aK.y; vR = r; vId = aS.z; vBase = aS.w; vKin = int(aS.y);
  if (left < 0.0) vR = 0.0;
  gl_Position = vec4(p.x / uSize.x * 2.0 - 1.0, 1.0 - (p.y - uTop) / uSize.y * 2.0, 0.0, 1.0);
}`;
const CORD_F = `
in float vV, vS, vR, vId, vPulse, vBase; flat in int vKin; out vec4 o; uniform float uPx, uUnit;
${COLOURS}
void main(){
  if (vR < 0.3) discard;
  float side = vV / vR, a = abs(side), px = uPx / vR, body = 1.0 - smoothstep(1.0 - px, 1.0 + px * 0.5, a);
  float shade = exp(-max(0.0, a - 1.0) * vR / (3.2 * uUnit)) * 0.26;
  float v = clamp(side, -1.0, 1.0), round_ = sqrt(max(0.0, 1.0 - v * v)), turn = asin(v) / 3.14159 + 0.5;
  // threads: they lie along the cord, wander a little and now and then dive under
  float many = clamp(vBase / (1.55 * uUnit), 3.0, 12.0), s = vS / uUnit;
  float x = turn * many + (n2(vec2(s * 0.006, vId * 7.0)) - 0.5) * 3.0 + (n2(vec2(turn * 3.0, s * 0.013 + vId)) - 0.5) * 0.7; // more than this and threads pool into dark blots
  float f = abs(fract(x) - 0.5) * 2.0, id = floor(x), w = fwidth(x) * 1.3;
  float cut = 0.90 - 0.42 * n2(vec2(id * 1.7 + vId * 3.0, s * 0.022)), groove = smoothstep(cut - w, cut + w, f) * (1.0 - smoothstep(0.55, 1.3, fwidth(x)));
  float tone = 0.80 + 0.34 * h1(id + vId * 13.0), lit = clamp(0.12 + 1.02 * round_ - 0.22 * v, 0.0, 1.0);
  float gleam = smoothstep(0.72, 0.95, n2(vec2(id * 2.3 + vId, s * 0.016))) * smoothstep(0.0, 0.55, round_) * (1.0 - smoothstep(0.15, 0.75, abs(v + 0.28)));
  vec3 base = KIN[vKin], deep = vKin == 0 ? vec3(0.0, 0.03, 0.42) : vKin == 1 ? vec3(0.72, 0.13, 0.0) : vec3(0.55, 0.50, 0.42), c = mix(deep, base, lit) * mix(1.0, tone, 0.75);
  c = mix(c, vKin == 2 ? vec3(1.0, 0.975, 0.92) : mix(base, vec3(1.0, vKin == 1 ? 0.78 : 0.72, vKin == 1 ? 0.35 : 1.0), 0.62), gleam * 0.8);
  c = mix(c, vec3(0.02, 0.015, vKin == 0 ? 0.10 : 0.02), groove * (vKin == 0 ? 0.78 : vKin == 1 ? 0.60 : 0.55));
  c = mix(c, mix(base, vec3(1.0), 0.35), vPulse * 0.4 * round_);
  o = vec4(c, 1.0) * body + vec4(0.05, 0.03, 0.0, 1.0) * shade * (1.0 - body);
}`;

const DOT_V = `
in vec4 aWay, aK; in float aC; // from, to · seed, radius of the mouth, distance, size · colour
uniform vec2 uSize; uniform float uTop, uT, uFront, uUnit, uRatio;
out vec3 vC; out float vA; ${COLOURS}
void main(){
  float s = aK.x, t = fract(uT * (0.20 + 0.16 * h1(s + 3.0)) + h1(s)), go = t * t * (3.0 - 2.0 * t);
  vec2 d = aWay.zw - aWay.xy, n = normalize(vec2(-d.y, d.x) + 1e-4); float spread = aK.y * (h1(s + 7.0) - 0.5) * 2.0;
  vec2 p = aWay.xy + d * go + n * spread * (0.7 + 1.6 * sin(go * 3.1416)) + n * sin(uT * 1.7 + s * 9.0) * 2.2 * uUnit;
  float open_ = smoothstep(0.0, 120.0 * uUnit, uFront - aK.z); vA = open_ * smoothstep(0.0, 0.12, t) * (1.0 - smoothstep(0.86, 1.0, t));
  vC = KIN[int(aC)]; if (h1(s + 11.0) > 0.82) vC = vec3(0.04);
  gl_Position = vec4(p.x / uSize.x * 2.0 - 1.0, 1.0 - (p.y - uTop) / uSize.y * 2.0, 0.0, 1.0); gl_PointSize = aK.w * uRatio;
}`;
const DOT_F = `in vec3 vC; in float vA; out vec4 o; void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float d = length(q), w = fwidth(d);
  float a = (1.0 - smoothstep(1.0 - w * 1.5, 1.0, d)) * vA; vec3 c = mix(vC * 0.82, mix(vC, vec3(1.0), 0.65), smoothstep(0.55, 0.1, length(q + vec2(0.3, 0.35)))); o = vec4(c, 1.0) * a; }`;

/** The route has four titles (route.js names them ai, branding, work, web); these are the sections that own them now. */
export const TITLE_SECTIONS = { ai: 'services', branding: 'work', work: 'process', web: 'studio' };

/** Where everything on the page is, measured from the top of <main>. */
export function readPage(main, figure, mobile) {
  const top = main.getBoundingClientRect().top, left = main.getBoundingClientRect().left, rect = (el) => { const r = el.getBoundingClientRect(); return { x: r.left - left, y: r.top - top, w: r.width, h: r.height }; };
  const f = rect(figure), L = { W: main.clientWidth, H: main.offsetHeight, mobile, art: { x: f.x, y: f.y, k: f.w / ART.w }, hero: rect(main.querySelector('#about')), ends: {}, foot: main.offsetHeight };
  for (const [id, section] of Object.entries(TITLE_SECTIONS)) {
    const sec = main.querySelector(`#${section}`), dot = sec.querySelector('h2 .end'), h = sec.querySelector('h2');
    L[id] = rect(sec);
    // offsets, not the box: the title may still be on its way in
    let x = dot.offsetWidth / 2, y = dot.offsetHeight / 2; for (let e = dot; e && e !== main; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; }
    L.ends[id] = { x, y, r: dot.offsetWidth / 2, h: h.offsetHeight };
  }
  const me = main.querySelector('[data-me]'), stage = main.querySelector('.heads__stage');
  if (me && stage) L.people = peopleOn(rect(me), rect(stage), mobile);
  return L;
}

/** holder: the backdrop, as tall as <main>. onArrive(section id): its strand has reached the title. */
export function mountCords(holder, { main, figure, still = false, isMobile = () => innerWidth <= 900, onArrive } = {}) {
  const canvas = document.createElement('canvas'), gl = context(canvas); if (!gl) return null;
  holder.append(canvas);
  const cord = program(gl, NOISE + CORD_V, NOISE + CORD_F), dot = program(gl, NOISE + DOT_V, DOT_F);
  const CORD = [['aP', 2], ['aN', 2], ['aK', 4], ['aS', 4]], DOT = [['aWay', 4], ['aK', 4], ['aC', 1]];
  let P = null, cords = null, runs = [], dots = null, W = 0, H = 0, OVER = over(), ratio = 1, front = still ? 1e9 : 0, key = '';
  const arrived = new Set(), aim = { x: -999, y: -999, z: 0 }, at = { ...aim };

  const layout = () => {
    const mobile = isMobile(), L = readPage(main, figure, mobile); P = plan(L); cords?.free(); dots?.free(); runs = [];
    const v = [], d = [];
    for (const st of P.strands) {
      const base = st.r; const start = v.length / 12; let run = 0, was = null;
      for (const p of st.pts) { if (was) run += Math.hypot(p.x - was.x, p.y - was.y); was = p; for (const side of [-1, 1]) v.push(p.x, p.y, p.nx, p.ny, side, run + st.id * 977, p.r, p.sway, p.s, st.kin, st.id, base); }
      runs.push([start, v.length / 12 - start, Math.min(...st.pts.map((p) => p.y)), Math.max(...st.pts.map((p) => p.y))]);
    }
    let seed = 1; const big = mobile ? 1.15 : 1;
    for (const g of P.gaps) for (let i = 0; i < g.count; i++) { seed++; const z = (g.title ? 4.2 : 6) + (seed * 7919 % 100) / 100 * (g.title ? 4.5 : 8); d.push(g.from.x, g.from.y, g.to.x, g.to.y, seed, g.r, g.s, z * (mobile ? 0.85 : P.unit) * big, g.kin); }
    cords = mesh(gl, cord, CORD, new Float32Array(v)); dots = mesh(gl, dot, DOT, new Float32Array(d));
    // The canvas is sized for the tallest the screen has been. On phones the screen grows and shrinks as the address
    // bar slides away while scrolling; sizing the canvas again each time cleared it and churned the graphics memory
    // until some browsers took WebGL away mid-scroll, which is what stopped the strands.
    if (L.W !== W) H = 0; OVER = over(); W = L.W; H = Math.max(H, tall() + 2 * OVER); ratio = Math.min(devicePixelRatio || 1, phone() ? 1.5 : 1.75);
    canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio); canvas.style.height = `${H}px`;
    gl.viewport(0, 0, canvas.width, canvas.height); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  };
  const tall = () => Math.max(innerHeight, document.documentElement.clientHeight);
  const sig = () => `${main.clientWidth}x${main.offsetHeight}x${devicePixelRatio}`; // not the screen's height: see layout()
  const check = () => { const k = sig(); if (k !== key || tall() + 2 * OVER > H) { key = k; layout(); } };
  const ro = new ResizeObserver(() => { key = ''; }); ro.observe(main);
  const move = (e) => { if (e.pointerType !== 'touch') { aim.x = e.clientX; aim.y = e.clientY; aim.z = 1; } };
  if (!still) addEventListener('pointermove', move, { passive: true });
  layout(); key = sig();

  return {
    canvas, get plan() { return P; }, get front() { return front; },
    /** open: the brain has grown far enough for the strands to leave it. */
    frame(t, dt, open = true) {
      check();
      const S = -main.getBoundingClientRect().top, seen = innerHeight, top = S - OVER;
      if (!still && open) {
        const goal = frontAt(P.reach, S + seen * 0.92), gap = goal - front;
        if (gap > 0) front += Math.min(gap, Math.max(1150 * P.unit, gap * 1.7) * dt); // it never draws back
      }
      for (const g of P.gaps) if (g.title && front > g.s && !arrived.has(g.title)) { arrived.add(g.title); onArrive?.(TITLE_SECTIONS[g.title]); }
      const k = 1 - Math.exp(-dt * 6); at.x += (aim.x - at.x) * k; at.y += (aim.y + S - at.y) * k; at.z += (aim.z - at.z) * k;
      canvas.style.transform = `translate3d(0,${top}px,0)`;
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      for (const pr of [cord, dot]) {
        gl.useProgram(pr.p); const u = pr.u; gl.uniform2f(u.uSize, W, H); gl.uniform1f(u.uTop, top); gl.uniform1f(u.uT, t); gl.uniform1f(u.uFront, front); gl.uniform1f(u.uUnit, P.unit);
        gl.uniform1f(u.uPx, 1 / ratio); gl.uniform1f(u.uRatio, ratio); gl.uniform3f(u.uPointer, at.x, at.y, at.z);
        if (pr === cord) { gl.bindVertexArray(cords.vao); for (const [a, n, y0, y1] of runs) if (y1 > top - 60 && y0 < top + H + 60) gl.drawArrays(gl.TRIANGLE_STRIP, a, n); } else { gl.bindVertexArray(dots.vao); gl.drawArrays(gl.POINTS, 0, dots.count); }
      }
    },
    destroy() { ro.disconnect(); removeEventListener('pointermove', move); gl.getExtension('WEBGL_lose_context')?.loseContext(); canvas.remove(); },
  };
}
