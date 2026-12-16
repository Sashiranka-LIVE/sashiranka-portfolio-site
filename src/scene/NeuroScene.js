// The home page's artwork (three.js): one scene behind the whole page.
//  - the SD signature writes itself in thin rings, is drawn off as one thread and wound into a ring
//    of double helix; its two strands part into the two hemispheres, and each grows and folds the
//    way the cortex was grown in the first place (opening.js plays that growth back)
//  - the glow is cortex.js solved live: waves in excitable tissue, set off at random, by the
//    long fibres, or by the pointer
//  - scrolling dives to the brain stem; the spinal cord (nerve.js) then runs down behind every
//    section and sends one wire to each main title
//  - past the hero the picture goes softly out of focus and dims, so the page's content leads; the
//    wires to the titles stay sharp
//  - an HDR frame with bloom, then one grading pass (tone map, haze, grain)
// Loaded only through canRun3D() → import(); the still image stays otherwise.
import {
  AdditiveBlending, BackSide, ClampToEdgeWrapping, DataTexture, DataUtils, LinearFilter, RepeatWrapping, RGBAFormat, BoxGeometry, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, CubicBezierCurve3,
  DirectionalLight, DynamicDrawUsage, HalfFloatType, IcosahedronGeometry, InstancedBufferAttribute, InstancedBufferGeometry,
  MathUtils, Matrix3, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PerspectiveCamera, PlaneGeometry, PMREMGenerator,
  Points, Quaternion, Scene, ShaderMaterial, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget,
} from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { makeCortex, makeRandom } from './cortex.js';
import { ARTWORK, hemisphere, lowerRings, outward } from './neuroMath.js';
import { makeNerve, SIGNAL_GLSL } from './nerve.js';
import { diveAt, focusAt, pageBox, readLayout } from './nervePath.js';
import PATH from './neuroPath.js';
import { cordAt, growthTable, LENGTH, SHOT, shotAt } from './opening.js';
import SIGN from './signPath.js';

// The film's brain is this one, recorded: at media time m it stands as ours does at clock m + clock, time m + time.
// Its signals run in the same beat too, and spark is the last spot to glow in the film (from media time at).
// fall: seconds the cord takes to run down from the stem.
const CLIP = { clock: 2.087, time: 22.707, fall: 1, spark: { at: 4.513, spot: [0.63, 0.41, 0.38] } };
const POSE = { x: 0.14, y: -1.02, z: 0.02 }; // the brain faces the headline, turned a little to the viewer
const ZOOM = 2.4; // how much the brain grows while diving to its stem
const STEM = new Vector3(0, -1.06, -0.37); // where the brain stem ends
const STEM_WAY = new Vector3(0, -0.66, -0.40).normalize(); // and the way it runs there
const FOV = 26, DISTANCE = 5.6;
const ease = (t) => { t = MathUtils.clamp(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); };

/** The signature as one run of rings, 0→1 in the order the pen moves: place, turn, half the pen's width. */
function penLine(width) {
  const k = width / 1437, strokes = SIGN.map((s, n) => {
    const pts = [], half = [];
    for (let i = 0; i < s.length; i += 3) {
      const t = i / s.length;
      pts.push(new Vector3((s[i] - 750) * k, (350 - s[i + 1]) * k, [0.03, 0.05, -0.03][n] + 0.07 * Math.sin(t * 5 + n))); half.push((s[i + 2] / 10) * k * 1.25);
    }
    const c = new CatmullRomCurve3(pts, false, 'centripetal'); c.arcLengthDivisions = 600;
    return { c, half, length: c.getLength() };
  });
  const sum = strokes.reduce((t, s) => t + s.length, 0);
  const X = new Vector3(), Y = new Vector3(), Z = new Vector3(), front = new Vector3(0, 0, 1), m = new Matrix4();
  return (v) => {
    let d = Math.min(0.99999, v) * sum, n = 0;
    while (n < strokes.length - 1 && d > strokes[n].length) { d -= strokes[n].length; n++; }
    const { c, half, length } = strokes[n], u = Math.min(1, d / length), p = c.getPointAt(u), f = u * (half.length - 1), i = Math.min(half.length - 2, Math.floor(f));
    Z.copy(c.getTangentAt(u)); X.crossVectors(front, Z).normalize(); Y.crossVectors(Z, X);
    return { p, r: Math.max(0.0035, half[i] + (half[i + 1] - half[i]) * (f - i)), q: new Quaternion().setFromRotationMatrix(m.makeBasis(X, Y, Z)) };
  };
}

/** Points of the fold line on both hemispheres: the cortex the waves run over. */
function cortexPoints() {
  const one = [];
  for (let i = 0; i < PATH.length; i += 3) one.push([PATH[i] / 1000, PATH[i + 1] / 1000, PATH[i + 2] / 1000]);
  return [...one, ...one.map(([x, y, z]) => [-x, y, z])];
}

/** One thin ring, written so the shader can size the oval and keep the wire's thickness. */
function ringGeometry(around, wire) {
  const g = new InstancedBufferGeometry(), dir = [], normal = [], index = [];
  for (let i = 0; i <= around; i++) {
    const a = (i / around) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    for (let j = 0; j < wire; j++) {
      const b = (j / wire) * Math.PI * 2;
      dir.push(c, s, 0); normal.push(c * Math.cos(b), s * Math.cos(b), Math.sin(b));
      if (i < around) { const p = i * wire + j, q = i * wire + ((j + 1) % wire), r = p + wire, t = q + wire; index.push(p, r, q, q, r, t); }
    }
  }
  g.setAttribute('position', new BufferAttribute(new Float32Array(dir), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3));
  g.setIndex(index);
  return g;
}

function layRings({ fold, low, sign }) {
  const brain = new CatmullRomCurve3(cortexPoints().slice(0, PATH.length / 3).map((p) => new Vector3(...p)), true, 'centripetal');
  brain.arcLengthDivisions = 1600;
  const pen = penLine(sign);
  const total = fold * 2 + lowerRings(low).length;
  const a = { aFrom: [], aFromQ: [], aTo: [], aToQ: [], aMore: [] }; // signature place+width, turn; brain place+width, turn; heights, u, part
  const X = new Vector3(), Y = new Vector3(), Z = new Vector3(), m = new Matrix4(), q = new Quaternion();
  const push = (slot, u, part, p, w, h) => {
    const { p: from, r, q: q0 } = pen(Math.max(0, slot) / (fold * 2));
    q.setFromRotationMatrix(m.makeBasis(X, Y, Z));
    if (q.dot(q0) < 0) q.set(-q.x, -q.y, -q.z, -q.w);
    a.aFrom.push(from.x, from.y, from.z, r); a.aFromQ.push(q0.x, q0.y, q0.z, q0.w);
    a.aTo.push(p.x, p.y, p.z, w); a.aToQ.push(q.x, q.y, q.z, q.w); a.aMore.push(r, h, u, part);
  };
  for (let i = 0; i < fold; i++) for (const side of [1, -1]) {
    const u = i / fold, p = brain.getPointAt(u);
    Z.copy(brain.getTangentAt(u));
    Y.set(...outward(p.x, p.y, p.z)).addScaledVector(Z, -Y.dot(Z)).normalize();
    if (side < 0) { p.x *= -1; Z.x *= -1; Y.x *= -1; }
    X.crossVectors(Y, Z);
    const swell = 1 + 0.07 * Math.sin(u * 61) + 0.05 * Math.sin(u * 143 + 2);
    push(i * 2 + (side > 0 ? 0 : 1), u, side > 0 ? 0 : 1, p, 0.083 * swell, 0.098 * swell);
  }
  lowerRings(low).forEach((r) => {
    X.set(1, 0, 0); Z.set(0, Math.cos(r.tilt), -Math.sin(r.tilt)); Y.crossVectors(Z, X);
    push(-1, r.u, 2 + r.part, new Vector3(0, r.y, r.z), r.w, r.d);
  });
  return { a, total };
}

/** A dark body just under the folds, so the far side does not show through. */
function coreGeometry(side) {
  const g = new IcosahedronGeometry(1, 14), pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    let a = 0, b = 1.4;
    for (let k = 0; k < 14; k++) { const t = (a + b) / 2; if (hemisphere(0.31 + x * t, 0.08 + y * t, z * t) < -0.035) a = t; else b = t; }
    pos.setXYZ(i, side * Math.max(0.02, 0.31 + x * a), 0.08 + y * a, z * a);
  }
  if (side < 0) { // mirrored: turn the triangles round again
    const p = pos.array;
    for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) [p[i + 3 + k], p[i + 6 + k]] = [p[i + 6 + k], p[i + 3 + k]];
  }
  return g;
}

/** Long fibres: arcs that leave one region, clear the folds and land on another. */
function layFibres(points, count) {
  const random = makeRandom(23), pairs = [], half = points.length / 2;
  for (let tries = 0; pairs.length < count && tries < 9000; tries++) {
    const i = Math.floor(random() * points.length), j = Math.floor(random() * points.length);
    const a = points[i], b = points[j], d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    const cross = (i < half) !== (j < half);
    if (d < 0.5 || d > 1.35 || a[1] < -0.3 || b[1] < -0.3 || (cross && pairs.length % 5) || Math.abs(a[0]) < 0.14) continue;
    const na = outward(Math.abs(a[0]), a[1], a[2]), nb = outward(Math.abs(b[0]), b[1], b[2]);
    na[0] *= Math.sign(a[0]); nb[0] *= Math.sign(b[0]);
    if (na[0] * nb[0] + na[1] * nb[1] + na[2] * nb[2] < -0.1) continue;
    if (pairs.some(([p]) => Math.hypot(...points[p].map((v, k) => v - a[k])) < 0.12)) continue;
    pairs.push([i, j, na, nb, d]);
  }
  const pos = [], info = [], index = [], SEG = 48, SIDES = 4;
  pairs.forEach(([i, j, na, nb, d], f) => {
    const A = new Vector3(...points[i]).addScaledVector(new Vector3(...na), 0.08), B = new Vector3(...points[j]).addScaledVector(new Vector3(...nb), 0.08);
    const lift = 0.14 + d * 0.27;
    const c = new CubicBezierCurve3(A, A.clone().addScaledVector(new Vector3(...na), lift), B.clone().addScaledVector(new Vector3(...nb), lift), B);
    const fr = c.computeFrenetFrames(SEG), base = pos.length / 3;
    for (let s = 0; s <= SEG; s++) {
      const p = c.getPoint(s / SEG);
      for (let k = 0; k < SIDES; k++) {
        const t = (k / SIDES) * Math.PI * 2;
        const o = p.clone().addScaledVector(fr.normals[s], Math.cos(t) * 0.0034).addScaledVector(fr.binormals[s], Math.sin(t) * 0.0034);
        pos.push(o.x, o.y, o.z); info.push(s / SEG, f);
        if (s < SEG) { const x = base + s * SIDES + k, y = base + s * SIDES + ((k + 1) % SIDES); index.push(x, x + SIDES, y, y, x + SIDES, y + SIDES); }
      }
    }
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('aInfo', new BufferAttribute(new Float32Array(info), 2));
  g.setIndex(index);
  return { geometry: g, pairs: pairs.map(([i, j]) => [i, j]) };
}

/** A dark studio with strip lights: what the glossy wire reflects. */
function studio() {
  const s = new Scene(), parts = [];
  const add = (geo, color, power, at, size) => {
    const m = new Mesh(geo, new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), side: BackSide }));
    m.position.set(...at); m.scale.set(...size); if (at.some(Boolean)) m.lookAt(0, 0, 0); s.add(m); parts.push(m);
  };
  const box = new BoxGeometry(), card = new PlaneGeometry();
  add(box, '#140303', 1, [0, 0, 0], [20, 20, 20]);
  for (const [c, p, at, size] of [
    ['#ffd9c2', 16, [-5, 6, 4], [1.4, 7, 1]], ['#ff4a1c', 22, [7, 2, -4], [1.2, 9, 1]], ['#ff2a08', 9, [0, -8, 2], [9, 2, 1]],
    ['#ff8a5a', 7, [-8, 0, -3], [0.8, 8, 1]], ['#ffe9dc', 9, [2, 9, -1], [6, 0.7, 1]],
  ]) add(card, c, p, at, size);
  return { scene: s, dispose() { parts.forEach((m) => m.material.dispose()); box.dispose(); card.dispose(); } };
}

/** The wires to the titles come in here, sharp, behind the (soft) outline of the cord: its alpha hides them.
 *  Throws the finished 3D picture out of focus and dims it; a spiral of samples makes an even, round blur. */
const SOFTEN = {
  uniforms: { tDiffuse: { value: null }, uStep: { value: new Vector2() }, uLight: { value: 1 }, uHush: { value: 0 }, tWires: { value: null } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse, tWires; uniform vec2 uStep; uniform float uLight, uHush; varying vec2 vUv;
    void main(){
      vec4 all = texture2D(tDiffuse, vUv); float sum = 1.0;
      for (int i = 1; i < 40; i++) {
        float r = sqrt(float(i) / 39.0), a = float(i) * 2.39996, w = 1.0 - 0.6 * r * r;
        all += min(texture2D(tDiffuse, vUv + uStep * r * vec2(cos(a), sin(a))), vec4(4.0)) * w; sum += w;
      }
      vec3 c = all.rgb / sum;
      float peak = max(c.r, max(c.g, c.b));
      c /= 1.0 + uHush * 2.6 * max(peak - 0.16, 0.0);                  // bright passages are held down, the dark ones stay
      c = mix(c, vec3(c.r, c.r * 0.075, c.r * 0.03), uHush * 0.7);     // and orange light settles back to deep red
      c = c * uLight + texture2D(tWires, vUv).rgb * (1.0 - smoothstep(0.34, 0.85, all.a / sum));
      gl_FragColor = vec4(c, 1.0);
    }`,
};

const GRADE = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uSize: { value: new Vector2(1, 1) }, uFocus: { value: new Vector2(0.7, 0.5) }, uGlow: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uTime, uGlow; uniform vec2 uSize, uFocus; varying vec2 vUv;
    float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    vec3 film(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
    void main(){
      vec2 asp = vec2(uSize.x / uSize.y, 1.0), d = (vUv - uFocus) * asp;
      vec2 ca = (vUv - uFocus) * min(dot(d, d), 0.5) * 0.0022; // the lens splits colour a little toward the edges
      vec3 c = vec3(texture2D(tDiffuse, vUv - ca).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv + ca).b);
      c += vec3(0.0066, 0.0005, 0.0004) * exp(-dot(d, d) * 4.6) * (1.0 + uGlow); // haze behind the artwork
      c = film(c * 1.25);
      c = pow(c, vec3(1.0 / 2.2));
      c = mix(vec3(0.0314, 0.0118, 0.0196), vec3(1.0), c); // blacks sit on the page's own ink
      c += (hash(vUv * uSize + fract(uTime) * 61.0) - 0.5) * 0.022;
      gl_FragColor = vec4(c, 1.0);
    }`,
};

/**
 * root: the layer behind the page that the canvas travels in; frame: the box in the hero that the
 * brain is composed in; hero: the first section.
 * opening: false starts with the brain already folded.
 * clip: a film (../hero-film.js) opens the hero instead. The brain stays out of sight until enter(mediaTime) and then
 * runs in step with the film, in the same pose, for as long as mediaTime() gives a number.
 * still: draw the finished brain once on a clear ground (for the fallback picture).
 */
export function mountNeuro(root, { frame: box = root, hero = root, mobile = false, still = false, opening = true, clip = false, onReady } = {}) {
  const size = mobile ? ARTWORK.mobile : ARTWORK.desktop;
  const renderer = new WebGLRenderer({ antialias: still, alpha: true, powerPreference: 'high-performance' });
  let ratio = Math.min(devicePixelRatio, mobile ? 1.5 : 1.6);
  renderer.setClearColor(0x000000, 0);
  root.append(renderer.domElement);

  const scene = new Scene(), camera = new PerspectiveCamera(FOV, 1, 0.1, 40);
  const pmrem = new PMREMGenerator(renderer), room = studio();
  const env = pmrem.fromScene(room.scene, 0.02); room.dispose();
  scene.environment = env.texture;
  const key = new DirectionalLight(0xffb48c, 1.9); key.position.set(-3, 4.5, 3.5); scene.add(key);
  const rim = new DirectionalLight(0xff5a2a, 5); rim.position.set(4, 1.2, -3.5); scene.add(rim);

  // ----- the rings
  const { a, total } = layRings(size);
  const ring = ringGeometry(size.around, size.wire);
  ring.instanceCount = total;
  for (const [name, list] of Object.entries(a)) ring.setAttribute(name, new InstancedBufferAttribute(new Float32Array(list), 4));
  const heat = new InstancedBufferAttribute(new Float32Array(total * 2), 2); heat.setUsage(DynamicDrawUsage);
  ring.setAttribute('aHeat', heat);
  const table = growthTable(), film = new DataTexture(Uint16Array.from(table.data, (v) => DataUtils.toHalfFloat(v)), table.width, table.height, RGBAFormat, HalfFloatType);
  film.wrapS = RepeatWrapping; film.wrapT = ClampToEdgeWrapping; film.minFilter = LinearFilter; film.magFilter = LinearFilter; film.needsUpdate = true;
  const uniforms = { uTime: { value: 0 }, uFold: { value: 1 }, uWrite: { value: 1 }, uLift: { value: 1 }, uCoil: { value: 1 }, uPart: { value: 1 }, uGrow: { value: 1 }, uStem: { value: 1 }, uFront: { value: 1e4 }, uHush: { value: 0 }, uSpin: { value: 0 }, uFacing: { value: new Matrix3() }, uFilm: { value: film }, uWire: { value: size.thick }, uDive: { value: 0 }, uShift: { value: new Vector3() }, uTip: { value: new Vector3() }, uTipWay: { value: new Vector3(0, -1, 0) } };
  const ribbed = (cord) => {
    const m = new MeshStandardMaterial({ color: new Color('#a50f02'), roughness: 0.27, metalness: 0.2, envMapIntensity: 1.5 });
    if (cord) m.defines.CORD = 1;
    m.onBeforeCompile = shade;
    return m;
  };
  const shade = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec4 aFrom, aFromQ, aTo, aToQ, aMore; attribute vec2 aHeat;
        uniform float uTime, uFold, uWrite, uWire, uDive, uLift, uCoil, uPart, uGrow, uStem, uFront, uHush, uSpin; uniform mat3 uFacing; uniform sampler2D uFilm; uniform vec3 uShift, uTip, uTipWay; varying vec2 vHeat; varying float vOpen;
        #define ZOOM ${ZOOM.toFixed(2)}
        ${SIGNAL_GLSL}
        vec3 turn(vec4 q, vec3 v){ return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
        float ease5(float t){ t = clamp(t, 0.0, 1.0); return t * t * t * (t * (t * 6.0 - 15.0) + 10.0); }
        #ifndef CORD
        const vec3 HEART = vec3(0.0, 0.12, 0.0);
        // which way a strand lies from the middle of its coil
        vec3 around(float v, float side){
          float a = 6.28318 * v + uSpin, b = 6.28318 * 9.0 * v - uSpin * 2.6 + side * 3.14159;
          return vec3(sin(b), cos(b) * sin(a), cos(b) * cos(a));
        }
        // one closed double helix standing in the plane between the hemispheres; side picks the strand
        vec3 helix(float v, float side){
          float a = 6.28318 * v + uSpin, coil = 0.185 * ease5(uCoil * 1.5 - v * 0.5);
          return HEART + 0.70 * vec3(0.0, sin(a), cos(a)) + coil * around(v, side);
        }
        // the fold line as it was at a moment of its growth
        vec3 grown(float v, float side){
          vec3 p = texture2D(uFilm, vec2(v + 0.5 / ${table.width}.0, mix(0.5, ${table.height}.0 - 0.5, uGrow) / ${table.height}.0)).xyz;
          p.x *= 1.0 - 2.0 * side; return p;
        }
        vec3 strand(float v, float side){ return mix(helix(v, side), grown(v, side), uPart); }
        #endif`)
      .replace('#include <beginnormal_vertex>', `
        #ifdef CORD
        float k = uDive, hot = signalAt(aMore.z, uTime) * (1.0 - 0.72 * uHush);                         // u is the distance from the stem here
        vec4 q = normalize(mix(aFromQ, aToQ, k));
        float rad = mix(aMore.x, aMore.y, k) * (1.0 + 0.10 * hot + 0.05 * sin(aMore.z * 9.0 - uTime * 1.3));
        float out1 = smoothstep(0.0, 0.55, uFront - aMore.z), tipHot = out1 * exp(-max(uFront - aMore.z, 0.0) * 1.7);  // it flows out of the stem, hot at the end
        rad *= out1;
        // The top carries on from the stem wherever that points at this moment: straight on at first, then
        // easing into the cord's own way. dirZ is the slope of exactly that curve, so the rings stay square to it.
        float s = mix(aMore.w, aMore.z, k), reach = mix(0.95, 2.1, k), x = clamp(s / reach, 0.0, 1.0);   // s: how far down the cord, as it lies now
        float own = x * x * x * (x * (x * 6.0 - 15.0) + 10.0), ownRate = x < 1.0 ? 30.0 * x * x * (x - 1.0) * (x - 1.0) / reach : 0.0;
        vec3 sway = uShift * exp(-s * 2.6), path = mix(aFrom.xyz, aTo.xyz, k) + sway, on = uTip + uTipWay * s;
        vec3 at = mix(on, path, own);
        vec3 dirZ = normalize(mix(uTipWay, turn(q, vec3(0.0, 0.0, 1.0)) - 2.6 * sway, own) + ownRate * (path - on));
        vec3 dirX = normalize(cross(dirZ, vec3(0.0, 0.0, 1.0))), dirY = cross(dirZ, dirX);
        mat3 face = mat3(dirX, dirY, dirZ);
        vec3 objectNormal = face * normal;
        #else
        float u = aMore.z, part = aMore.w, k = 1.0, ink = 1.0, heatUp = 0.0, groove = 1.0;
        vec2 oval = vec2(aTo.w, aMore.y);
        vec3 at = aTo.xyz, dirX = turn(aToQ, vec3(1.0, 0.0, 0.0)), dirY = turn(aToQ, vec3(0.0, 1.0, 0.0)), dirZ = turn(aToQ, vec3(0.0, 0.0, 1.0));
        if (part < 1.5) {
          float settled = smoothstep(0.86, 1.0, uGrow) * step(0.999, uPart);       // from the film to the exact brain
          if (settled < 1.0) {
            // along the strand, and away from its middle
            float e = 0.0016; vec3 p = strand(u, part), ahead = strand(u + e, part) - strand(u - e, part);
            vec3 up = mix(around(u, part), normalize((p - vec3(sign(aTo.x) * 0.3, 0.1, 0.0)) / vec3(0.3, 0.5, 1.0)), uPart);
            vec2 slim = mix(vec2(0.034), mix(vec2(0.05), vec2(0.083, 0.098), uGrow), uPart);
            at = mix(p, at, settled); oval = mix(slim, oval, settled);
            dirZ = mix(normalize(ahead), dirZ, settled); dirY = mix(up, dirY, settled);
            // the signature, kept facing the viewer while the brain turns behind it. The thread leaves it
            // from the first stroke to the last, sweeping out toward the viewer on its way into the ring
            float go = ease5(uLift * 1.8 - u * 0.8), arc = sin(3.14159 * go);
            vec3 sign0 = uFacing * aFrom.xyz;
            at = mix(sign0, at, go) + arc * 0.45 * (uFacing * vec3(0.0, 0.0, 1.0));
            oval = mix(vec2(aFrom.w, aMore.x), oval, go);
            dirZ = mix(uFacing * turn(aFromQ, vec3(0.0, 0.0, 1.0)), dirZ, go); dirY = mix(uFacing * turn(aFromQ, vec3(0.0, 1.0, 0.0)), dirY, go);
            ink = smoothstep(0.0, 0.012, uWrite * 1.02 - u);                        // not written yet: no size
            k = settled;
            // short strands hold their rings so close that they would melt into a tube: bunch them into coils
            float coils = cos(u * 6.28318 * ${Math.round(size.fold / 6)}.0), bunch = go * (1.0 - smoothstep(0.30, 0.85, uGrow));
            groove = mix(1.0, smoothstep(-0.9, 0.5, coils), bunch); oval *= mix(1.0, 0.80 + 0.20 * smoothstep(-0.6, 0.6, coils), bunch);
            // white-hot while it moves, pulses racing round the helix, cooling as the folds set
            float race = exp(-fract(uTime * 1.5 - u * 5.0 + part * 0.5) * 5.0);
            heatUp = mix(0.30 + 0.1 * sin(u * 20.0 - uTime * 5.0), 0.10 + 0.30 * arc + 0.62 * race, go) * (1.0 - smoothstep(0.35, 1.0, uGrow)) * (1.0 - settled);
            heatUp = max(heatUp, exp(-pow((uWrite * 1.02 - u) * 26.0, 2.0)) * step(uWrite, 0.999));
          }
        } else if (uStem < 1.0) {
          // the cerebellum swells out leaf by leaf; the stem runs down out of it, ring after ring
          float here = part < 2.5 ? u * 0.35 : 0.2 + u * 0.8, born = ease5((uStem * 1.45 - here) / 0.45);
          ink = born; heatUp = 0.75 * (1.0 - born) * step(0.001, born) + 0.35 * sin(3.14159 * born);
          vec3 root = vec3(0.0, -0.36, -0.22);
          at = mix(root, at, part < 2.5 ? 0.5 + 0.5 * born : born);
        }
        dirZ = normalize(dirZ + vec3(1e-4)); dirY = normalize(dirY - dirZ * dot(dirY, dirZ) + vec3(1e-5)); dirX = cross(dirY, dirZ);
        mat3 face = mat3(dirX, dirY, dirZ);
        oval *= 1.0 + (0.025 * sin(u * 150.0 - uTime * 1.4) + 0.12 * aHeat.x) * k;
        vec3 objectNormal = face * normalize(vec3(normal.xy / max(oval / max(oval.x, oval.y), 0.25), normal.z));
        #endif`)
      .replace('#include <begin_vertex>', `
        #ifdef CORD
        vec3 transformed = at + face * (vec3(position.xy * rad, 0.0) + normal * (0.0022 * out1 + rad * 0.062));
        vHeat = vec2(min(max(hot * smoothstep(0.3, 1.6, uFront - aMore.z), tipHot), 1.0) * 0.96, 0.0);
        vOpen = mix(0.10, 0.92, smoothstep(-0.95, 0.75, (face * position).z));
        #else
        vec3 transformed = at + face * (vec3(position.xy * oval, 0.0) + normal * uWire * mix(0.9, 1.0, k) * (1.0 + 0.5 * aHeat.x)) * ink;
        vHeat = aHeat * k + vec2(heatUp, 0.0); vHeat.x *= mix(0.35, 1.0, groove);
        if (part > 2.5) vHeat.x = max(vHeat.x, (0.96 - 0.69 * uHush) * smoothstep(0.9, 1.0, uStem) * min(1.0, signalAt((u - 1.0) * 0.78 * mix(1.0, ZOOM, uDive), uTime)));  // the stem passes signals on to the cord
        float dip = part < 1.5 ? mix(0.1, 1.0, smoothstep(-0.5, 0.8, position.y)) : 0.5, shut = part < 1.5 ? uPart * smoothstep(0.2, 0.9, uGrow) : 1.0;
        vOpen = mix(1.0, dip, shut) * mix(0.1, 1.0, smoothstep(-0.8, 0.55, (modelMatrix * vec4(at, 1.0)).z - 0.9 * uDive));
        vOpen *= mix(0.10, 1.0, groove);
        if (part > 2.5) vOpen = mix(vOpen, mix(0.10, 0.92, smoothstep(-0.95, 0.75, normalize(normalMatrix * (face * position)).z)), 1.0);
        #endif`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vHeat; varying float vOpen;')
      .replace('#include <opaque_fragment>', `
        float edge = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 3.0);
        outgoingLight = (outgoingLight + vec3(0.9, 0.05, 0.008) * edge * 0.3) * vOpen * (1.0 - 0.45 * vHeat.y);
        float h = vHeat.x;
        float lit = (0.18 + 0.82 * abs(dot(normalize(vViewPosition), normal))) * mix(0.25, 1.0, vOpen); // hot wire keeps its form
        outgoingLight += lit * (vec3(1.0, 0.06, 0.005) * smoothstep(0.02, 0.45, h) * 0.9
          + vec3(1.0, 0.17, 0.02) * smoothstep(0.3, 0.8, h) * 1.5 + vec3(1.0, 0.5, 0.22) * smoothstep(0.78, 1.05, h) * 1.3);
        #include <opaque_fragment>`);
  };
  const metal = ribbed(false), cordMetal = ribbed(true);
  cordMetal.customProgramCacheKey = () => 'cord';
  const rings = new Mesh(ring, metal); rings.frustumCulled = false;

  const group = new Object3D(), dark = new MeshBasicMaterial({ color: new Color('#050001') });
  const bodies = [1, -1].map((side) => new Mesh(coreGeometry(side), dark));
  group.add(rings, ...bodies);
  scene.add(group);
  const nerve = still ? null : makeNerve({ ring: () => ringGeometry(mobile ? 22 : 34, 5), metal: cordMetal, mobile });
  if (nerve) scene.add(...nerve.objects);

  // ----- activity: waves over the cortex, signals down the fibres
  const points = cortexPoints(), half = points.length / 2;
  const fibres = layFibres(points, size.fibres);
  const cortex = makeCortex(points, fibres.pairs);
  const fibreMat = new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, premultipliedAlpha: true, defines: { COUNT: fibres.pairs.length },
    uniforms: { uAge: { value: cortex.age }, uOn: { value: 0 } },
    vertexShader: `attribute vec2 aInfo; uniform float uAge[COUNT]; varying float vT, vAge;
      void main(){ vT = aInfo.x; vAge = uAge[int(aInfo.y + 0.5)]; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uOn; varying float vT, vAge;
      void main(){
        float ends = smoothstep(0.0, 0.08, vT) * smoothstep(1.0, 0.92, vT), d = vAge - vT;
        float run = vAge < 0.0 ? 0.0 : step(0.0, d) * exp(-d * 4.5), head = vAge < 0.0 ? 0.0 : exp(-d * d * 900.0);
        gl_FragColor = vec4((vec3(0.5, 0.045, 0.012) * 0.28 * ends + vec3(1.0, 0.22, 0.04) * run * 1.8 + vec3(1.0, 0.8, 0.6) * head * 7.0) * uOn, 0.0);
      }`,
  });
  const threads = new Mesh(fibres.geometry, fibreMat); threads.frustumCulled = false;
  group.add(threads);

  // rings sit between two points of the fold line; follow both
  const spot = new Float32Array(total);
  for (let i = 0; i < total; i++) spot[i] = a.aMore[i * 4 + 2];
  const warm = () => {
    const out = heat.array, { v, w } = cortex;
    for (let i = 0; i < total; i++) {
      const part = a.aMore[i * 4 + 3];
      if (part > 1) { out[i * 2] = 0; continue; }
      const x = spot[i] * half, n = Math.floor(x) % half, t = x - Math.floor(x), o = part * half, p = o + n, q = o + ((n + 1) % half);
      const fire = v[p] + (v[q] - v[p]) * t, tired = w[p] + (w[q] - w[p]) * t;
      out[i * 2] = Math.min(1, Math.max(0, fire) * 1.1 * Math.exp(-1.15 * tired));
      out[i * 2 + 1] = Math.min(1, tired * 0.6);
    }
    heat.needsUpdate = true;
  };

  // ----- embers: a slow divergence-free drift, out of focus near and far
  const seeds = new Float32Array(size.embers * 3), random = makeRandom(91);
  for (let i = 0; i < seeds.length; i++) seeds[i] = random();
  const dust = new BufferGeometry(); dust.setAttribute('position', new BufferAttribute(seeds, 3));
  const dustMat = new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, premultipliedAlpha: true, uniforms: { uTime: { value: 0 }, uPx: { value: 1 }, uOn: { value: 0 }, uEye: { value: new Vector3(0, 0, 9) } },
    vertexShader: `uniform float uTime, uPx; uniform vec3 uEye; varying float vA; // uEye: middle of the view, width of the field
      varying vec3 vC;
      void main(){
        vec3 field = vec3(uEye.z, 6.4, 6.0);
        vec3 p = (fract(position + vec3(0.004, 0.011, 0.0) * uTime - vec3(uEye.xy, 0.0) / field) - 0.5) * field;
        p += 0.28 * vec3(sin(p.y * 1.7 + uTime * 0.21) + cos(p.z * 1.3), sin(p.z * 1.9 + uTime * 0.17) + cos(p.x * 1.1), sin(p.x * 1.5 + uTime * 0.19) + cos(p.y * 1.6));
        p.xy += uEye.xy;
        vec4 mv = modelViewMatrix * vec4(p, 1.0); float z = -mv.z, blur = abs(z - 5.2) / z;
        float s = 0.006 + 0.05 * blur * blur * 3.0;
        gl_PointSize = max(1.0, s * uPx / z); gl_Position = projectionMatrix * mv;
        float tw = 0.55 + 0.45 * sin(uTime * (0.6 + position.x) + position.y * 40.0);
        vA = tw * min(1.0, 0.00006 / (s * s)) * smoothstep(0.6, 1.6, z);
        vC = mix(vec3(1.0, 0.12, 0.02), vec3(1.0, 0.5, 0.25), position.z);
      }`,
    fragmentShader: `uniform float uOn; varying float vA; varying vec3 vC;
      void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vC * vA * uOn * 0.8 * smoothstep(1.0, 0.75, r), 0.0); }`,
  });
  const embers = new Points(dust, dustMat); embers.frustumCulled = false;
  if (!still) scene.add(embers);

  // ----- the frame: HDR, bloom, grade
  let composer, bloom, grade, soften, wiring;
  const sharp = new Scene(); // the wires to the titles: never blurred
  if (!still) {
    composer = new EffectComposer(renderer, new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: 4 }));
    bloom = new UnrealBloomPass(new Vector2(4, 4), 0.42, 0.55, 0.9);
    grade = new ShaderPass(GRADE);
    soften = new ShaderPass(SOFTEN);
    wiring = new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: 4 }); soften.uniforms.tWires.value = wiring.texture;
    sharp.add(...nerve.wires);
    composer.addPass(new RenderPass(scene, camera)); composer.addPass(soften); composer.addPass(bloom); composer.addPass(grade);
  } else { renderer.toneMapping = 4; renderer.toneMappingExposure = 1.12; } // ACES filmic

  // ----- pointer: the brain leans toward it, and wherever it passes a wave starts
  const target = { x: 0, y: 0 }, cur = { x: 0, y: 0 }, last = new Vector3(9, 9, 9);
  const ray = new Vector3(), from = new Vector3(), inv = new Matrix4(), hit = new Vector3();
  const section = hero;
  let fold = still ? 1 : 0;
  const onMove = (e) => {
    const b = box.getBoundingClientRect(), r = renderer.domElement.getBoundingClientRect();
    target.x = MathUtils.clamp(((e.clientX - b.left) / b.width - 0.5) * 2, -1.6, 1.2);
    target.y = MathUtils.clamp(((e.clientY - b.top) / b.height - 0.5) * 2, -1.2, 1.2);
    if (fold < 0.95) return;
    inv.copy(group.matrixWorld).invert();
    from.copy(camera.position).applyMatrix4(inv);
    ray.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2, 0.5).unproject(camera).applyMatrix4(inv).sub(from).normalize();
    // where the line of sight first meets the brain (taken as one ellipsoid)
    const R = [0.74, 0.72, 1.02], O = from.toArray().map((v, i) => (v - (i === 1 ? 0.1 : 0)) / R[i]), D = ray.toArray().map((v, i) => v / R[i]);
    const A = D[0] ** 2 + D[1] ** 2 + D[2] ** 2, B = O[0] * D[0] + O[1] * D[1] + O[2] * D[2], C = O[0] ** 2 + O[1] ** 2 + O[2] ** 2 - 1, q = B * B - A * C;
    if (q <= 0) return;
    hit.copy(from).addScaledVector(ray, (-B - Math.sqrt(q)) / A);
    if (hit.distanceTo(last) > 0.12) { last.copy(hit); cortex.poke(hit.x, hit.y, hit.z, 0.17); }
  };
  const onLeave = () => { target.x = 0; target.y = 0; };
  section.addEventListener('pointermove', onMove); section.addEventListener('pointerdown', onMove); section.addEventListener('pointerleave', onLeave);

  // The canvas is one screen (plus a margin) and is moved down the page by exactly the scroll it was
  // drawn for. Between frames the browser scrolls it with the text, so nothing ever slides apart.
  const OVER = still ? 0 : mobile ? 130 : 90;
  let distance = DISTANCE, view = 0, W = 0, H = 0, unit = 0.004, cx = 0, cy = 0, heroH = 1, aiH = 1, stale = true, drawn = '';
  const tip0 = new Vector3(), tip1 = new Vector3(), tip = new Vector3(), stem = new Vector3();
  const world = (x, y) => new Vector3((x - cx) * unit, (cy - y) * unit, 0);
  const resize = () => {
    const wide = root.clientWidth, high = still ? root.offsetHeight : innerHeight;
    if (!wide || !high) return;
    // a phone's address bar sliding away is not a new layout
    if (!(mobile && wide === W && Math.abs(high - view) < 140)) view = high;
    W = wide; H = view + OVER * 2; heroH = hero.offsetHeight;
    const b = box === root ? { x: 0, y: 0, w: W, h: view } : pageBox(box);
    cx = b.x + b.w / 2; cy = b.y + b.h / 2;
    distance = DISTANCE * Math.max(1, (1.12 * b.h) / b.w);
    unit = (2 * Math.tan(MathUtils.degToRad(FOV / 2)) * distance) / b.h; // scene units in one page pixel
    // resizing wipes the canvas, so only when its own size changes (the page also grows when a list opens)
    if (drawn !== `${W} ${H} ${ratio}`) {
      drawn = `${W} ${H} ${ratio}`;
      renderer.setPixelRatio(ratio); renderer.setSize(W, H, false);
      composer?.setPixelRatio(ratio); composer?.setSize(W, H); wiring?.setSize(Math.round(W * ratio), Math.round(H * ratio));
    }
    renderer.domElement.style.height = `${H}px`;
    camera.fov = MathUtils.radToDeg(2 * Math.atan(Math.tan(MathUtils.degToRad(FOV / 2)) * (H / b.h)));
    camera.aspect = W / H;
    camera.setViewOffset(W, H, W / 2 - cx, H / 2 - (cy + OVER), W, H);
    dustMat.uniforms.uPx.value = (H * ratio) / Math.tan(MathUtils.degToRad(camera.fov / 2)) / 2;
    dustMat.uniforms.uEye.value.z = Math.max(9, W * unit * 1.5);
    nerve?.setPixel(unit, ratio);
    if (grade) grade.uniforms.uSize.value.set(W, H);
    stale = true;
  };
  // the cord and its wires are laid out from where the titles really are
  const layout = () => {
    stale = false;
    if (!nerve) return;
    group.rotation.set(POSE.x, POSE.y, POSE.z);
    tip0.copy(STEM).applyEuler(group.rotation); tip0.y += REST_Y;
    const L = readLayout(); aiH = L.ai.h;
    nerve.build(L, { x: cx + tip0.x / unit, y: cy - tip0.y / unit, z: tip0.z }, world, [along(0), along(1)]);
    tip1.copy(nerve.top());
  };
  /** The way the stem points where it ends, in the hero and after the dive: the cord carries on from there. */
  const along = (dive) => STEM_WAY.clone().applyEuler(group.rotation.set(POSE.x, POSE.y + dive * TURN, POSE.z));
  const REST_Y = 0.06, TURN = 0.86;
  const ro = new ResizeObserver(() => { resize(); }); ro.observe(root); resize();
  const relay = () => { stale = true; };
  document.fonts?.ready.then(relay);
  if (!still) document.addEventListener('toggle', relay, true); // an accordion row opening moves its title
  const onHit = (dot) => dot.animate?.([
    { transform: 'scale(1)', boxShadow: '0 0 0 0 rgba(255,120,70,.9)' },
    { transform: 'scale(1.55)', boxShadow: '0 0 .5em .16em rgba(255,110,60,.75)', offset: 0.16 },
    { transform: 'scale(1)', boxShadow: '0 0 1.1em .5em rgba(255,66,38,0)' },
  ], { duration: 900, easing: 'ease-out' });

  // too slow over the first seconds? draw fewer pixels, then drop the bloom
  let seen = 0, spent = 0, drops = 0;
  const watch = (ms) => {
    if (drops > 2 || ms > 400) return;
    seen++; spent += ms;
    if (seen < 50) return;
    if (spent / seen > 25) { drops++; if (drops < 3) { ratio = Math.max(0.75, ratio * 0.72); resize(); } else bloom.enabled = false; } else if (time > 12) drops = 3;
    seen = 0; spent = 0;
  };

  // the opening shot runs on its own clock (opening.js); skipped, everything is simply in place
  if (clip) opening = false;
  let t0 = performance.now(), time = still ? 20 : opening ? 0 : LENGTH, clock = time, ready = false, woken = !opening;
  // with a film: waiting for it, then following it; fall: how far the cord has run down the page (0→1); near: the dive, eased in
  let told = false, waiting = clip, follow = null, spark = false, drift = 0, haze = clip ? -0.8 : 0, fall = scrollY > innerHeight * 0.5 ? 1 : 0, near = fall;
  if (still) { for (let i = 0; i < 90; i++) cortex.advance(1 / 30); }
  const turnBack = new Matrix4();
  const frame = (now) => {
    if (ready && !still && !waiting) watch(now - t0);
    const dt = Math.min(0.05, Math.max(0, (now - t0) / 1000)); t0 = now; if (ready) time += dt; drift += dt;
    if (stale) layout();
    const S = still ? 0 : Math.max(0, scrollY), deep = still ? 0 : diveAt(S, heroH);
    let dive = deep;
    if (clip) { // the film does not dive, so neither does the brain until it has taken over
      near = MathUtils.damp(near, waiting && S < heroH * 0.6 ? 0 : follow ? Math.min(near, deep) : 1, 5, dt);
      dive = deep * MathUtils.smoothstep(near, 0, 0.97);
    }
    renderer.domElement.style.transform = still ? '' : `translate3d(0,${S - OVER}px,0)`;
    camera.position.set(0, -S * unit, distance);

    if (ready && !waiting) clock += dt * (1 + 1.6 * Math.min(1, dive * 3)); // someone already scrolling should not have to wait for the cord
    const shot = shotAt(still ? 1e3 : clock);
    if (clip) {
      if (follow) { // keep step with the film without copying its 30 frames a second
        const m = follow();
        if (m === null) follow = null; else { const gap = m + CLIP.clock - clock; clock += gap * (Math.abs(gap) > 0.2 ? 1 : 0.12); time = clock + CLIP.time - CLIP.clock; }
        if (!spark && m > CLIP.spark.at) { spark = true; cortex.spark(...CLIP.spark.spot); }
      }
      // until the brain is there the cord only comes out for someone already reading on
      const to = !waiting ? 1 : MathUtils.smoothstep(S / heroH, 0.1, 0.5), pace = (dt / CLIP.fall) * (1 + 1.6 * Math.min(1, deep * 3));
      fall += MathUtils.clamp(to - fall, -pace * 2, pace);
      shot.cord = ready ? cordAt(fall) : 1e4;
    }
    const opened = ease((clock - SHOT.lift[0]) / (SHOT.grow[1] - SHOT.lift[0]));
    fold = shot.grow;
    const awake = MathUtils.smoothstep(clock, SHOT.grow[1] - 0.15, SHOT.grow[1] + 0.9);
    if (waiting || follow) { target.x = 0; target.y = 0; }
    cur.x = MathUtils.damp(cur.x, target.x, 2.6, dt); cur.y = MathUtils.damp(cur.y, target.y, 2.6, dt);
    const calm = Math.max(0, clock - SHOT.grow[1] + 0.3), easy = 1 - 0.75 * dive;
    group.rotation.set(
      POSE.x + (1 - opened) * 0.22 + (Math.sin(calm * 0.4) * 0.04 + cur.y * 0.14) * easy,
      POSE.y + (Math.sin(calm * 0.2) * 0.36 + cur.x * 0.22) * easy - (1 - opened) * 1.75 + dive * TURN,
      POSE.z,
    );
    // in the hero the brain floats round its middle; diving, it hangs from the end of its stem, which
    // moves to the top of the cord while everything grows
    const bob = REST_Y + Math.sin(time * 0.7) * 0.02 * easy, scale = (1 + (ZOOM - 1) * dive) * (waiting && ready ? Math.max(1e-3, MathUtils.smoothstep(near, 0.25, 0.95)) : 1); // (reading on before the film is over: it swells out of the cord's top)
    stem.copy(STEM).applyEuler(group.rotation);
    tip.copy(stem); tip.y += bob; tip.lerp(tip1, dive);
    group.scale.setScalar(scale);
    group.position.copy(tip).addScaledVector(stem, -scale);
    if (nerve) {
      uniforms.uShift.value.copy(tip0).lerp(tip1, dive).sub(tip).negate();
      uniforms.uDive.value = dive;
      uniforms.uTip.value.copy(tip); uniforms.uTipWay.value.copy(STEM_WAY).applyEuler(group.rotation);
      uniforms.uFront.value = nerve.uniforms.uFront.value = shot.cord;
      [...nerve.objects, ...nerve.wires].forEach((o) => { o.visible = uniforms.uFront.value > 0; });
    }
    const seen3D = tip.y > camera.position.y - (view - cy + 60) * unit && -(tip.y / unit) + cy > S - OVER - 40; // is any of the brain on screen?
    group.visible = (still || seen3D) && !(waiting && ready && near < 0.25); // (the first frame draws everything once, unseen, so that nothing has to compile later)

    const body = MathUtils.smoothstep(fold, 0.74, 0.97);
    bodies.forEach((b) => { b.visible = body > 0.01; b.scale.setScalar(0.5 + 0.5 * body); });
    uniforms.uTime.value = time; uniforms.uFold.value = fold; uniforms.uWrite.value = shot.write; uniforms.uLift.value = shot.lift; uniforms.uCoil.value = shot.coil;
    uniforms.uPart.value = shot.part; uniforms.uGrow.value = shot.grow; uniforms.uStem.value = shot.stem;
    uniforms.uSpin.value = -7.5 * (1 - ease((clock - SHOT.lift[0]) / (SHOT.part[1] - SHOT.lift[0]))); // the helix turns, and stops where the strands part
    uniforms.uFacing.value.setFromMatrix4(turnBack.makeRotationFromEuler(group.rotation).transpose());
    if (!woken && clock > SHOT.grow[1] - 0.2) { woken = true; cortex.poke(0.45, 0.35, 0.75, 0.19); cortex.poke(-0.45, 0.35, 0.75, 0.19); } // the first thought
    if (group.visible) {
      if (awake > 0 && !still) cortex.advance(dt);
      warm();
    }
    fibreMat.uniforms.uOn.value = awake * (1 - 0.7 * dive); threads.visible = awake > 0.01;
    nerve?.update(time, S, view, dive, onHit);
    dustMat.uniforms.uTime.value = drift; dustMat.uniforms.uOn.value = MathUtils.smoothstep(drift, 0, 1.6);
    dustMat.uniforms.uEye.value.x = (W / 2 - cx) * unit; dustMat.uniforms.uEye.value.y = camera.position.y;
    if (composer) {
      const { blur, light, hush } = focusAt(S, heroH, aiH);
      soften.enabled = blur > 0.02;
      soften.uniforms.uStep.value.set(blur / W, blur / H); soften.uniforms.uLight.value = light; soften.uniforms.uHush.value = hush; uniforms.uHush.value = nerve.uniforms.uHush.value = hush;
      const mid = S + view * 0.5, gx = cx + (nerve.xAt(mid) - cx) * dive, gy = cy + (view * 0.5 - cy) * dive;
      grade.uniforms.uFocus.value.set(gx / W, 1 - (gy + OVER) / H);
      haze = MathUtils.damp(haze, waiting || follow ? -0.8 : 0, 1.6, dt); // the film has its own light: no haze round its edges
      grade.uniforms.uTime.value = time; grade.uniforms.uGlow.value = haze + 0.25 * Math.sin(drift * 0.8) + 2.4 * opened * (1 - opened) + 1.1 * shot.lift * (1 - shot.grow);
      if (soften.enabled) { renderer.setRenderTarget(wiring); renderer.clear(); renderer.render(sharp, camera); renderer.setRenderTarget(null); }
      composer.render(dt);
    } else renderer.render(scene, camera);
    // with a film the first frame held the whole brain (see above): only a frame without it may be shown
    if (ready || !clip) { if (!told) { told = true; onReady?.(renderer.domElement); } }
    ready = true;
  };

  // render only while the artwork is on screen and the tab is visible
  let onScreen = true;
  const sync = () => { t0 = performance.now(); renderer.setAnimationLoop(onScreen && !document.hidden ? frame : null); };
  const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; sync(); }); io.observe(root);
  document.addEventListener('visibilitychange', sync);
  sync();

  return {
    /** The film has reached the brain: show ours where the film's is. */
    enter(mediaTime) {
      if (!waiting) return;
      waiting = false; follow = mediaTime; clock = (mediaTime() ?? 0) + CLIP.clock; time = clock + CLIP.time - CLIP.clock;
    },
    destroy() {
      renderer.setAnimationLoop(null); io.disconnect(); ro.disconnect();
      document.removeEventListener('visibilitychange', sync); document.removeEventListener('toggle', relay, true);
      section.removeEventListener('pointermove', onMove); section.removeEventListener('pointerdown', onMove); section.removeEventListener('pointerleave', onLeave);
      for (const x of [film, nerve, cordMetal, ring, metal, dark, fibres.geometry, fibreMat, dust, dustMat, env, pmrem, bloom, grade, soften, wiring, composer, ...bodies.map((b) => b.geometry)]) x?.dispose();
      renderer.dispose(); renderer.domElement.remove();
    },
  };
}
