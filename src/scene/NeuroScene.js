// The hero artwork (three.js). The AI section's ribbed loop folds itself into a brain.
//  - every ring has two homes: on the trefoil loop and on the folded cortex; the vertex shader
//    carries it from one to the other, so the fold runs along the line like a zip
//  - the glow is cortex.js solved live: waves in excitable tissue, set off at random, by the
//    long fibres, or by the pointer
//  - an HDR frame with bloom, then one grading pass (tone map, vignette, grain)
// Scrolling away unfolds the brain back into the loop, which is waiting in the next section.
// Loaded only through canRun3D() → import(); the still image stays otherwise.
import {
  AdditiveBlending, BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, CubicBezierCurve3, Curve,
  DirectionalLight, DynamicDrawUsage, HalfFloatType, IcosahedronGeometry, InstancedBufferAttribute, InstancedBufferGeometry,
  MathUtils, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PerspectiveCamera, PlaneGeometry, PMREMGenerator,
  Points, Quaternion, Scene, ShaderMaterial, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget,
} from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { makeCortex, makeRandom } from './cortex.js';
import { ARTWORK, hemisphere, lowerRings, outward } from './neuroMath.js';
import PATH from './neuroPath.js';
import { curvePoint, ribTwist } from './sculptureMath.js';

const POSE = { x: 0.14, y: -1.02, z: 0.02 }; // the brain faces the headline, turned a little to the viewer
const KNOT = 0.62; // size of the loop next to the brain
const FOV = 26, DISTANCE = 5.6;
const ease = (t) => { t = MathUtils.clamp(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); };

class Loop extends Curve {
  getPoint(t, target = new Vector3()) { const p = curvePoint(t); return target.set(p.x, p.y, p.z); }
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

function layRings({ fold, low }) {
  const brain = new CatmullRomCurve3(cortexPoints().slice(0, PATH.length / 3).map((p) => new Vector3(...p)), true, 'centripetal');
  brain.arcLengthDivisions = 1600;
  const loop = new Loop(), frames = loop.computeFrenetFrames(fold * 2, true);
  const total = fold * 2 + lowerRings(low).length;
  const a = { aFrom: [], aFromQ: [], aTo: [], aToQ: [], aMore: [] }; // loop place+width, turn; brain place+width, turn; heights, u, part
  const X = new Vector3(), Y = new Vector3(), Z = new Vector3(), m = new Matrix4(), q = new Quaternion(), q0 = new Quaternion(), spin = new Quaternion();
  const axis = new Vector3(0, 0, 1);
  const push = (slot, u, part, p, w, h) => {
    const k = slot % (fold * 2), v = k / (fold * 2), from = loop.getPoint(v).multiplyScalar(KNOT);
    q0.setFromRotationMatrix(m.makeBasis(frames.normals[k], frames.binormals[k], frames.tangents[k])).multiply(spin.setFromAxisAngle(axis, ribTwist(v)));
    q.setFromRotationMatrix(m.makeBasis(X, Y, Z));
    if (q.dot(q0) < 0) q.set(-q.x, -q.y, -q.z, -q.w);
    a.aFrom.push(from.x, from.y, from.z, 0.6 * KNOT); a.aFromQ.push(q0.x, q0.y, q0.z, q0.w);
    a.aTo.push(p.x, p.y, p.z, w); a.aToQ.push(q.x, q.y, q.z, q.w); a.aMore.push(0.18 * KNOT, h, u, part);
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
  lowerRings(low).forEach((r, i) => {
    X.set(1, 0, 0); Z.set(0, Math.cos(r.tilt), -Math.sin(r.tilt)); Y.crossVectors(Z, X);
    push(Math.round((i / lowerRings(low).length) * fold * 2), r.u, 2 + r.part, new Vector3(0, r.y, r.z), r.w, r.d);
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
      c += vec3(0.0105, 0.0009, 0.0007) * exp(-dot(d, d) * 5.5) * (1.0 + uGlow); // haze behind the artwork
      c = film(c * 1.25);
      c = pow(c, vec3(1.0 / 2.2));
      c = mix(vec3(0.0314, 0.0118, 0.0196), vec3(1.0), c); // blacks sit on the page's own ink
      c += (hash(vUv * uSize + fract(uTime) * 61.0) - 0.5) * 0.022;
      gl_FragColor = vec4(c, 1.0);
    }`,
};

/**
 * root: the full-bleed layer the canvas fills; frame: the box the artwork is composed in.
 * opening: false starts with the brain already folded.
 * still: draw the finished brain once on a clear ground (for the fallback picture).
 */
export function mountNeuro(root, { frame: box = root, mobile = false, still = false, opening = true, onReady } = {}) {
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
  const uniforms = { uTime: { value: 0 }, uFold: { value: 1 }, uWire: { value: size.thick } };
  const metal = new MeshStandardMaterial({ color: new Color('#a50f02'), roughness: 0.27, metalness: 0.2, envMapIntensity: 1.5 });
  metal.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec4 aFrom, aFromQ, aTo, aToQ, aMore; attribute vec2 aHeat;
        uniform float uTime, uFold, uWire; varying vec2 vHeat; varying float vOpen;
        vec3 turn(vec4 q, vec3 v){ return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }`)
      .replace('#include <beginnormal_vertex>', `
        float u = aMore.z, part = aMore.w;
        float along = part < 1.5 ? u : part < 2.5 ? u * 0.556 : 0.556 + u * 0.444;  // place on the loop
        float late = part > 1.5 ? 0.75 : 0.5 + 0.5 * sin(u * 6.2832);            // the fold runs along the line
        float k = clamp(uFold * 1.7 - late * 0.7, 0.0, 1.0); k = k * k * k * (k * (k * 6.0 - 15.0) + 10.0);
        vec4 q = normalize(mix(aFromQ, aToQ, k));
        vec2 oval = mix(vec2(aFrom.w, aMore.x), vec2(aTo.w, aMore.y), k);
        oval *= 1.0 + mix(0.09 * sin(along * 31.4 - uTime * 1.6), 0.025 * sin(u * 150.0 - uTime * 1.4) + 0.12 * aHeat.x, k);
        vec3 objectNormal = turn(q, normalize(vec3(normal.xy / max(oval / max(oval.x, oval.y), 0.25), normal.z)));
        vec3 at = mix(aFrom.xyz, aTo.xyz, k);
        float mid = 4.0 * k * (1.0 - k), sw = mid * 0.9;                          // halfway it swings wide and round
        at.xz = mat2(cos(sw), -sin(sw), sin(sw), cos(sw)) * at.xz; at *= 1.0 + 0.28 * mid;`)
      .replace('#include <begin_vertex>', `
        vec3 transformed = at + turn(q, vec3(position.xy * oval, 0.0) + normal * uWire * mix(1.25, 1.0, k) * (1.0 + 0.5 * aHeat.x));
        vHeat = aHeat * k;
        float dip = part < 1.5 ? mix(0.1, 1.0, smoothstep(-0.5, 0.8, position.y)) : 0.5;
        vOpen = mix(1.0, dip, k) * mix(0.1, 1.0, smoothstep(-0.8, 0.55, (modelMatrix * vec4(at, 1.0)).z));`);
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
  const rings = new Mesh(ring, metal); rings.frustumCulled = false;

  const group = new Object3D(), dark = new MeshBasicMaterial({ color: new Color('#050001') });
  const bodies = [1, -1].map((side) => new Mesh(coreGeometry(side), dark));
  group.add(rings, ...bodies);
  scene.add(group);

  // ----- activity: waves over the cortex, signals down the fibres
  const points = cortexPoints(), half = points.length / 2;
  const fibres = layFibres(points, size.fibres);
  const cortex = makeCortex(points, fibres.pairs);
  const fibreMat = new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, defines: { COUNT: fibres.pairs.length },
    uniforms: { uAge: { value: cortex.age }, uOn: { value: 0 } },
    vertexShader: `attribute vec2 aInfo; uniform float uAge[COUNT]; varying float vT, vAge;
      void main(){ vT = aInfo.x; vAge = uAge[int(aInfo.y + 0.5)]; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uOn; varying float vT, vAge;
      void main(){
        float ends = smoothstep(0.0, 0.08, vT) * smoothstep(1.0, 0.92, vT), d = vAge - vT;
        float run = vAge < 0.0 ? 0.0 : step(0.0, d) * exp(-d * 4.5), head = vAge < 0.0 ? 0.0 : exp(-d * d * 900.0);
        gl_FragColor = vec4((vec3(0.5, 0.045, 0.012) * 0.28 * ends + vec3(1.0, 0.22, 0.04) * run * 1.8 + vec3(1.0, 0.8, 0.6) * head * 7.0) * uOn, 1.0);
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
      if (part > 1) { out[i * 2] = part > 2 ? 0.55 * Math.exp(-(((spot[i] + uniforms.uTime.value * 0.35) % 1) * 9)) : 0; continue; }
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
    transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uTime: uniforms.uTime, uPx: { value: 1 }, uOn: { value: 0 } },
    vertexShader: `uniform float uTime, uPx; varying float vA; varying vec3 vC;
      void main(){
        vec3 p = (fract(position + vec3(0.004, 0.011, 0.0) * uTime) - 0.5) * vec3(9.0, 5.0, 6.0);
        p += 0.28 * vec3(sin(p.y * 1.7 + uTime * 0.21) + cos(p.z * 1.3), sin(p.z * 1.9 + uTime * 0.17) + cos(p.x * 1.1), sin(p.x * 1.5 + uTime * 0.19) + cos(p.y * 1.6));
        vec4 mv = modelViewMatrix * vec4(p, 1.0); float z = -mv.z, blur = abs(z - 5.2) / z;
        float s = 0.006 + 0.05 * blur * blur * 3.0;
        gl_PointSize = max(1.0, s * uPx / z); gl_Position = projectionMatrix * mv;
        float tw = 0.55 + 0.45 * sin(uTime * (0.6 + position.x) + position.y * 40.0);
        vA = tw * min(1.0, 0.00006 / (s * s)) * smoothstep(0.6, 1.6, z);
        vC = mix(vec3(1.0, 0.12, 0.02), vec3(1.0, 0.5, 0.25), position.z);
      }`,
    fragmentShader: `uniform float uOn; varying float vA; varying vec3 vC;
      void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vC * vA * uOn * 0.8 * smoothstep(1.0, 0.75, r), 1.0); }`,
  });
  const embers = new Points(dust, dustMat); embers.frustumCulled = false;
  if (!still) scene.add(embers);

  // ----- the frame: HDR, bloom, grade
  let composer, bloom, grade;
  if (!still) {
    composer = new EffectComposer(renderer, new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: 4 }));
    bloom = new UnrealBloomPass(new Vector2(4, 4), 0.42, 0.55, 0.9);
    grade = new ShaderPass(GRADE);
    composer.addPass(new RenderPass(scene, camera)); composer.addPass(bloom); composer.addPass(grade);
  } else { renderer.toneMapping = 4; renderer.toneMappingExposure = 1.12; } // ACES filmic

  // ----- pointer: the brain leans toward it, and wherever it passes a wave starts
  const target = { x: 0, y: 0 }, cur = { x: 0, y: 0 }, last = new Vector3(9, 9, 9);
  const ray = new Vector3(), from = new Vector3(), inv = new Matrix4(), hit = new Vector3();
  const section = root.closest('section') || root;
  let fold = still ? 1 : 0;
  const onMove = (e) => {
    const b = box.getBoundingClientRect(), r = root.getBoundingClientRect();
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

  let distance = DISTANCE;
  const resize = () => {
    const W = root.offsetWidth, H = root.offsetHeight; // not the rect: the hero turns and zooms on scroll
    if (!W || !H) return;
    const w = box === root ? W : box.offsetWidth, h = box === root ? H : box.offsetHeight;
    const cx = box === root ? W / 2 : box.offsetLeft + w / 2, cy = box === root ? H / 2 : box.offsetTop + h / 2;
    renderer.setPixelRatio(ratio); renderer.setSize(W, H, false);
    composer?.setPixelRatio(ratio); composer?.setSize(W, H);
    // the lens is aimed at the middle of the artwork's box, and the box keeps its own scale
    camera.fov = MathUtils.radToDeg(2 * Math.atan(Math.tan(MathUtils.degToRad(FOV / 2)) * (H / h)));
    camera.aspect = W / H;
    distance = DISTANCE * Math.max(1, (1.12 * h) / w);
    camera.setViewOffset(W, H, W / 2 - cx, H / 2 - cy, W, H);
    dustMat.uniforms.uPx.value = (H * ratio) / Math.tan(MathUtils.degToRad(camera.fov / 2)) / 2;
    if (grade) { grade.uniforms.uSize.value.set(W, H); grade.uniforms.uFocus.value.set(cx / W, 1 - cy / H); }
  };
  const ro = new ResizeObserver(resize); ro.observe(root); resize();

  // too slow over the first seconds? draw fewer pixels, then drop the bloom
  let seen = 0, spent = 0, drops = 0;
  const watch = (ms) => {
    if (drops > 2 || ms > 400) return;
    seen++; spent += ms;
    if (seen < 50) return;
    if (spent / seen > 25) { drops++; if (drops < 3) { ratio = Math.max(0.75, ratio * 0.72); resize(); } else bloom.enabled = false; } else if (time > 12) drops = 3;
    seen = 0; spent = 0;
  };

  // opening shot: the loop turns alone, folds up, then the brain wakes
  const START = 0.7, FOLD = 4.4;
  let t0 = performance.now(), time = still ? 20 : opening ? 0 : START + FOLD, ready = false, away = 0;
  if (still) { for (let i = 0; i < 90; i++) cortex.advance(1 / 30); }
  const frame = (now) => {
    if (ready && !still) watch(now - t0);
    const dt = Math.min(0.05, Math.max(0, (now - t0) / 1000)); t0 = now; if (ready) time += dt;
    const opened = ease((time - START) / FOLD);
    // scrolling away lets it unfold again
    const gone = still ? 0 : MathUtils.clamp((scrollY / Math.max(1, section.offsetHeight) - 0.06) / 0.62, 0, 1);
    away = MathUtils.damp(away, gone, 7, dt);
    fold = opened * (1 - ease(away));
    const awake = MathUtils.smoothstep(fold, 0.9, 1);
    cur.x = MathUtils.damp(cur.x, target.x, 2.6, dt); cur.y = MathUtils.damp(cur.y, target.y, 2.6, dt);
    const calm = Math.max(0, time - START - FOLD * 0.8);
    group.rotation.set(
      POSE.x + Math.sin(calm * 0.4) * 0.04 + cur.y * 0.14 - (1 - fold) * 0.5,
      POSE.y + Math.sin(calm * 0.2) * 0.36 + cur.x * 0.22 - (1 - opened) * 2.6 + time * 0.12 * (1 - opened) + ease(away) * 1.5,
      POSE.z + (1 - fold) * 0.12,
    );
    group.position.y = 0.11 + Math.sin(time * 0.7) * 0.02;
    camera.position.set(Math.sin(time * 0.13) * 0.12 * awake, 0.05, distance * (1 + 0.2 * (1 - opened) - 0.04 * Math.sin(calm * 0.11)));
    camera.lookAt(0, 0.02, 0); camera.updateProjectionMatrix();
    const body = MathUtils.smoothstep(fold, 0.72, 0.94);
    bodies.forEach((b) => { b.visible = body > 0.01; b.scale.setScalar(0.5 + 0.5 * body); });
    uniforms.uTime.value = time; uniforms.uFold.value = fold;
    if (awake > 0 && !still) cortex.advance(dt);
    warm();
    fibreMat.uniforms.uOn.value = awake; threads.visible = awake > 0.01;
    dustMat.uniforms.uOn.value = MathUtils.smoothstep(time, 0, 2.5);
    if (composer) {
      grade.uniforms.uTime.value = time; grade.uniforms.uGlow.value = 0.25 * Math.sin(time * 0.8) + 1.0 * 4 * opened * (1 - opened);
      composer.render(dt);
    } else renderer.render(scene, camera);
    if (!ready) { ready = true; onReady?.(renderer.domElement); }
  };

  // render only while the hero is on screen and the tab is visible
  let onScreen = true;
  const sync = () => { t0 = performance.now(); renderer.setAnimationLoop(onScreen && !document.hidden ? frame : null); };
  const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; sync(); }); io.observe(root);
  document.addEventListener('visibilitychange', sync);
  sync();

  return {
    destroy() {
      renderer.setAnimationLoop(null); io.disconnect(); ro.disconnect();
      document.removeEventListener('visibilitychange', sync);
      section.removeEventListener('pointermove', onMove); section.removeEventListener('pointerdown', onMove); section.removeEventListener('pointerleave', onLeave);
      for (const x of [ring, metal, dark, fibres.geometry, fibreMat, dust, dustMat, env, pmrem, bloom, grade, composer, ...bodies.map((b) => b.geometry)]) x?.dispose();
      renderer.dispose(); renderer.domElement.remove();
    },
  };
}
