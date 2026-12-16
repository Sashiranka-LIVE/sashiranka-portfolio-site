// The cord that runs down the home page from the brain stem, its nerves, and one wire to each main title.
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CatmullRomCurve3, DynamicDrawUsage, InstancedBufferAttribute,
  Matrix4, Mesh, Points, Quaternion, ShaderMaterial, Vector3,
} from 'three';
import { makeRandom } from './cortex.js';
import { cordPlan, drawAt, SIGNAL, sinceSignal, wirePlan } from './nervePath.js';

export const SIGNAL_GLSL = `
  // a front every GAP units: sharp ahead, fading behind; and fainter ones coming back up
  float signalAt(float dist, float time){
    float x = fract((time * ${SIGNAL.speed.toFixed(2)} - dist) / ${SIGNAL.gap.toFixed(2)}) * ${SIGNAL.gap.toFixed(2)};
    float y = fract((time * 1.1 + dist) / 7.3) * 7.3;
    return exp(-x * 2.6) + 0.35 * exp(-y * 5.0);
  }`;

const TWO_PI = Math.PI * 2, BEADS = 34;
const Zaxis = new Vector3(0, 0, 1);

/** Collects thin tubes into one mesh. info: t along the tube, distance from the stem, kind, wire number. */
class Tubes {
  constructor(sides) { this.sides = sides; this.pos = []; this.info = []; this.glow = []; this.index = []; }
  add(points, radius, dist, kind, id, glow) {
    const n = points.length, base = this.pos.length / 3, T = new Vector3(), N = new Vector3(), B = new Vector3();
    let run = 0;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), p = points[i];
      if (i) run += p.distanceTo(points[i - 1]);
      T.subVectors(points[Math.min(n - 1, i + 1)], points[Math.max(0, i - 1)]).normalize();
      N.crossVectors(T, Zaxis); if (N.lengthSq() < 1e-4) N.set(1, 0, 0); N.normalize(); B.crossVectors(T, N);
      const r = radius(t);
      for (let k = 0; k < this.sides; k++) {
        const a = (k / this.sides) * TWO_PI, c = Math.cos(a) * r, s = Math.sin(a) * r;
        this.pos.push(p.x + N.x * c + B.x * s, p.y + N.y * c + B.y * s, p.z + N.z * c + B.z * s);
        this.info.push(t, dist + run, kind, id); this.glow.push(glow(t));
        if (i < n - 1) { const x = base + i * this.sides + k, y = base + i * this.sides + ((k + 1) % this.sides); this.index.push(x, x + this.sides, y, y, x + this.sides, y + this.sides); }
      }
    }
    return run;
  }
  geometry() {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute('aInfo', new BufferAttribute(new Float32Array(this.info), 4));
    g.setAttribute('aGlow', new BufferAttribute(new Float32Array(this.glow), 1));
    g.setIndex(this.index);
    return g;
  }
}

const turnTo = (T, q, m = new Matrix4(), X = new Vector3(), Y = new Vector3()) => {
  X.crossVectors(T, Zaxis).normalize(); Y.crossVectors(T, X);
  return q.setFromRotationMatrix(m.makeBasis(X, Y, T));
};

/**
 * ring: makes the ribbed geometry; metal: its material (uDive carries the cord from the hero to the AI section);
 * world(x, y): page pixels → scene units.
 */
export function makeNerve({ ring, metal, mobile }) {
  const uniforms = { uTime: { value: 0 }, uFront: { value: 1e4 }, uHush: { value: 0 }, uOn: { value: 0 }, uDraw: { value: new Float32Array(4) }, uSoft: { value: mobile ? 0.62 : 1 } };
  const glowMat = new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, premultipliedAlpha: true, uniforms,
    vertexShader: `attribute vec4 aInfo; attribute float aGlow; uniform float uDraw[4]; varying vec4 vI; varying float vG, vDraw;
      void main(){ vI = aInfo; vG = aGlow; vDraw = aInfo.z > 1.5 ? uDraw[int(aInfo.w + 0.5)] : 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uTime, uOn, uSoft, uFront, uHush; varying vec4 vI; varying float vG, vDraw; ${SIGNAL_GLSL}
      void main(){
        if (vI.y > uFront) discard;                          // the cord has not come down this far yet
        float s = signalAt(vI.y, uTime);
        vec3 c;
        if (vI.z > 1.5) {                                   // a wire to a title
          if (vI.x > vDraw) discard;
          float tip = exp(-(vDraw - vI.x) * 26.0) * (1.0 - smoothstep(0.97, 1.0, vDraw));
          c = vec3(0.62, 0.06, 0.016) * 0.62 + vec3(1.0, 0.2, 0.035) * (s * 1.7 + tip * 2.4) + vec3(1.0, 0.66, 0.4) * (pow(s, 6.0) * 3.4 + tip * tip * 3.0);
          c *= 1.0 - 0.45 * uHush;
        } else {
          c = vec3(0.5, 0.04, 0.012) * 0.34 + vec3(1.0, 0.17, 0.03) * s * 1.15 + vec3(1.0, 0.55, 0.28) * pow(s, 6.0) * 1.7;
          c = mix(c, vec3(0.5, 0.04, 0.012) * (0.34 + 0.5 * s), 0.75 * uHush) * uOn * uSoft;
        }
        gl_FragColor = vec4(c * vG, 0.0); // no alpha: only the cord and the brain hide what lies behind them
      }`,
  });
  const beadMat = new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uPx: { value: 1 }, uHush: uniforms.uHush },
    vertexShader: 'attribute float aSize; uniform float uPx; varying float vS; void main(){ vS = aSize; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = aSize * uPx; }',
    fragmentShader: 'uniform float uHush; varying float vS; void main(){ if (vS <= 0.0) discard; float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(1.0, 0.42, 0.16) * (smoothstep(1.0, 0.2, r) * 1.5 + smoothstep(0.45, 0.0, r) * 2.2) * (1.0 - 0.5 * uHush), 1.0); }',
  });
  const cordGeo = ring(), cord = new Mesh(cordGeo, metal), glow = new Mesh(new BufferGeometry(), glowMat), wire = new Mesh(new BufferGeometry(), glowMat);
  cord.frustumCulled = false; glow.frustumCulled = false; wire.frustumCulled = false;
  const beads = new BufferGeometry(), beadPos = new BufferAttribute(new Float32Array(4 * BEADS * 3), 3), beadSize = new BufferAttribute(new Float32Array(4 * BEADS), 1);
  beadPos.setUsage(DynamicDrawUsage); beadSize.setUsage(DynamicDrawUsage);
  beads.setAttribute('position', beadPos); beads.setAttribute('aSize', beadSize);
  const drops = new Points(beads, beadMat); drops.frustumCulled = false;

  let wires = [], line = [], hits = [], world1 = 0.004;
  const random = makeRandom(404), beadSeed = Array.from({ length: 4 * BEADS }, () => [random(), 0.55 + random() * 0.6, random() * TWO_PI, 0.5 + random()]);

  return {
    objects: [cord, glow], wires: [wire, drops], uniforms, // the wires are drawn apart: they stay in focus when the rest does not
    /** Where the cord is at a height on the page, in page pixels (after the dive). */
    xAt(y) {
      if (!line.length) return 0;
      let i = 1; while (i < line.length - 1 && line[i].py < y) i++;
      const a = line[i - 1], b = line[i], t = Math.min(1, Math.max(0, (y - a.py) / (b.py - a.py || 1)));
      return a.px + (b.px - a.px) * t;
    },
    top: () => line[0].p,

    build(L, tip, world, heading) {
      const plan = cordPlan(L, tip, { mobile });
      // both ends leave the stem the way it points
      [plan.from, plan.to].forEach((list, k) => { const s = list[0], v = heading[k], u = k ? 0.42 : 0.30, one = world(1, 0).x - world(0, 0).x; list.splice(1, 0, { x: s.x + (v.x * u) / one, y: s.y - (v.y * u) / one, z: s.z + v.z * u, r: s.r }); });
      const curve = (list) => {
        const c = new CatmullRomCurve3(list.map((p) => { const v = world(p.x, p.y); v.z = p.z; return v; }), false, 'centripetal');
        const radius = (t) => { const f = t * (list.length - 1), i = Math.min(list.length - 2, Math.floor(f)), k = f - i, e = k * k * (3 - 2 * k); return list[i].r + (list[i + 1].r - list[i].r) * e; };
        return { c, radius };
      };
      const A = curve(plan.from), B = curve(plan.to);

      // walk the cord once; rings are set closer where it is thin
      const STEPS = 2000, walk = []; let dist = 0, prev = null;
      for (let i = 0; i <= STEPS; i++) { const t = i / STEPS, p = B.c.getPoint(t); if (prev) dist += p.distanceTo(prev); prev = p; walk.push({ t, p, dist }); }
      const unit = world(1, 0).x - world(0, 0).x;
      const origin = world(0, 0);
      line = walk.filter((_, i) => i % 8 === 0 || i === STEPS).map(({ t, p, dist: d }) => ({ t, dist: d, p, px: (p.x - origin.x) / unit, py: (origin.y - p.y) / unit }));
      const distAt = (p) => { let best = line[0], bd = 1e9; for (const l of line) { const d = l.p.distanceToSquared(p); if (d < bd) { bd = d; best = l; } } return best; };

      // close enough both in the hero and after the dive, whichever stretches the cord more
      const rings = [walk[0]], gap = mobile ? 0.32 : 0.21; let full = 0, was = A.c.getPoint(0); walk[0].inHero = 0;
      for (let i = 1; i <= STEPS; i++) {
        const w = walk[i], f = A.c.getPoint(w.t);
        w.inHero = walk[i - 1].inHero + f.distanceTo(was); // its distance down the cord as it hangs in the hero
        full += Math.max((w.dist - walk[i - 1].dist) / B.radius(w.t), f.distanceTo(was) / A.radius(w.t) / (1 + (mobile ? 0.5 : 1.1) * Math.min(1, w.inHero / 0.9))) / gap; was = f;
        if (full >= 1) { rings.push(w); full = 0; }
      }
      const a = { aFrom: [], aFromQ: [], aTo: [], aToQ: [], aMore: [] }, q0 = new Quaternion(), q1 = new Quaternion();
      for (const w of rings) {
        const { t, p, dist: d } = w;
        const f = A.c.getPoint(t), r0 = A.radius(t), r1 = B.radius(t);
        turnTo(A.c.getTangent(t), q0); turnTo(B.c.getTangent(t), q1); if (q0.dot(q1) < 0) q1.set(-q1.x, -q1.y, -q1.z, -q1.w);
        a.aFrom.push(f.x, f.y, f.z, r0); a.aFromQ.push(q0.x, q0.y, q0.z, q0.w); a.aTo.push(p.x, p.y, p.z, r1); a.aToQ.push(q1.x, q1.y, q1.z, q1.w); a.aMore.push(r0, r1, d, w.inHero);
      }
      for (const [name, list] of Object.entries(a)) cordGeo.setAttribute(name, new InstancedBufferAttribute(new Float32Array(list), 4));
      cordGeo.setAttribute('aHeat', new InstancedBufferAttribute(new Float32Array(rings.length * 2), 2));
      cordGeo.instanceCount = rings.length; cordGeo._maxInstanceCount = undefined;

      const tubes = new Tubes(mobile ? 3 : 4), rnd = makeRandom(57), X = new Vector3(), Y = new Vector3(), T = new Vector3();
      const px = Math.abs(unit); // one page pixel in scene units
      const thin = Math.max(0.0034, px * 0.75);
      const around = (w, ang, out) => { T.copy(B.c.getTangent(w.t)); X.crossVectors(T, Zaxis).normalize(); Y.crossVectors(T, X); return w.p.clone().addScaledVector(X, Math.cos(ang) * out).addScaledVector(Y, Math.sin(ang) * out); };

      // the bundle inside the cord
      const inner = mobile ? 3 : 6;
      for (let s = 0; s < inner; s++) {
        const pts = walk.filter((_, i) => i % 5 === 0).map((w) => around(w, (s / inner) * TWO_PI + w.dist * 2.1 + Math.sin(w.dist * 1.3 + s) * 0.4, B.radius(w.t) * (0.42 + 0.16 * Math.sin(w.dist * 1.7 + s * 2))));
        tubes.add(pts, () => thin * 1.1, 0, 0, 0, (t) => Math.min(1, Math.max(0, (t * dist - 1.4) / 1.2))); // not at the top, which bends with the stem
      }
      // nerves leave in pairs, hang down and out, divide, and fade into the dark
      const grow = (p0, dir, len, w, d, level, side, dim) => {
        const pts = [p0.clone()], v = dir.clone(), n = level ? 12 : 20, bend = (rnd() - 0.5) * 1.2, f = 2 + rnd() * 3;
        for (let i = 1; i <= n; i++) {
          const t = i / n;
          v.x += (side * 0.05 - v.x * 0.02 + Math.sin(t * f * 3 + bend * 5) * 0.19); v.y -= 0.06 + 0.05 * t; v.z += (rnd() - 0.5) * 0.12;
          v.normalize(); pts.push(pts[i - 1].clone().addScaledVector(v, len / n));
        }
        const start = level ? 0.5 : 0.95;
        tubes.add(pts, (t) => w * (1 - 0.72 * t), d, 1, 0, (t) => dim * start * (1 - t) ** 1.25);
        if (level < 2) for (let k = 0, c = level ? 1 : 3; k < c; k++) {
          const i = Math.floor(n * (0.25 + 0.2 * k + rnd() * 0.12)), dirs = pts[i + 1].clone().sub(pts[i]).normalize();
          dirs.x += (rnd() - 0.35) * 1.3 * side; dirs.y += (rnd() - 0.5) * 0.9;
          grow(pts[i], dirs.normalize(), len * (0.38 + rnd() * 0.25), w * 0.62, d + (len * i) / n, level + 1, side, dim);
        }
      };
      let at = 0.12;
      while (at < dist - 0.3) {
        const w = walk[Math.min(STEPS, Math.max(0, walk.findIndex((q) => q.dist >= at)))], r = B.radius(w.t);
        for (const side of [-1, 1]) {
          if (mobile && side > 0) continue;
          // shorter and quieter beside the text columns
          const y = (origin.y - w.p.y) / unit, inside = (s) => y > s.y && y < s.y + s.h, quiet = mobile || (side < 0 && (inside(L.branding) || inside(L.web)));
          const p = w.p.clone(); p.x += side * r * 0.9; p.z -= r * 0.2;
          grow(p, new Vector3(side * 0.9, -0.35 - rnd() * 0.5, (rnd() - 0.6) * 0.5).normalize(), (0.75 + rnd() * 0.95) * (0.55 + r * 4.2) * (quiet ? 0.6 : 1), thin * (1 + r * 5), w.dist, 0, side, quiet ? 0.5 : 1);
        }
        at += (0.24 + r * 1.15) * (mobile ? 1.5 : 1);
      }
      // the cord ends in a horse's tail of roots that reaches the red contact band
      const end = walk[STEPS], bottom = world(0, L.web.y + L.web.h + 30).y, TAIL = mobile ? 7 : 15;
      const tailTop = walk[walk.findIndex((q) => q.dist >= dist - (mobile ? 0.5 : 0.75))];
      for (let i = 0; i < TAIL; i++) {
        const k = (i + 0.5) / TAIL, goal = world(L.width * (0.04 + 0.92 * k), 0); goal.y = bottom;
        const mid = tailTop.p.clone().lerp(goal, 0.5); mid.y = goal.y + (tailTop.p.y - goal.y) * 0.30; mid.x = tailTop.p.x + (goal.x - tailTop.p.x) * 0.42;
        const pts = new CatmullRomCurve3([tailTop.p.clone(), tailTop.p.clone().lerp(end.p, 0.4), mid, goal]).getPoints(40);
        tubes.add(pts, (t) => thin * (1.3 - 0.5 * t), tailTop.dist, 1, 0, (t) => 0.42 * Math.min(1, t * 3.2) * (1 - 0.35 * t));
      }

      const cables = new Tubes(mobile ? 3 : 4);
      // one cable to each main title, ending on its dot
      wires = wirePlan(L, (y) => this.xAt(y)).map((w, id) => {
        const c = new CatmullRomCurve3(w.points.map(([x, y], i) => { const v = world(x, y); if (!i) v.z = distAt(v).p.z; return v; }), false, 'centripetal');
        const pts = c.getSpacedPoints(110), begin = distAt(pts[0]).dist;
        let len = 0;
        for (let s = 0; s < 3; s++) {
          const braid = pts.map((p, i) => {
            const t = i / 110, o = px * (s ? 3.2 : 0) * Math.sin(Math.PI * Math.min(1, t * 1.04)) ** 0.5 || 0, an = t * 34 + s * Math.PI;
            return p.clone().add(new Vector3(0, Math.sin(an) * o, Math.cos(an) * o));
          });
          const l = cables.add(braid, () => Math.max(0.0026, px * (s ? 0.55 : 1.05)), begin, 2, id, () => (s ? 0.6 : 1));
          if (!s) len = l;
        }
        // the ending: fine fingers that close round the dot
        const goal = world(w.points.at(-1)[0], w.points.at(-1)[1]), R = w.r * px;
        for (let k = 0; k < 5; k++) {
          const a0 = (k / 5) * TWO_PI + 0.4, claw = [];
          for (let i = 0; i <= 10; i++) { const t = i / 10, a1 = a0 + t * 1.15, rr = R * (2.5 - 1.05 * t); claw.push(new Vector3(goal.x + Math.cos(a1) * rr, goal.y + Math.sin(a1) * rr, 0)); }
          const n0 = cables.info.length; cables.add(claw, () => Math.max(0.002, px * 0.6), begin + len, 2, id, (t) => 0.25 + 0.75 * t);
          for (let i = n0; i < cables.info.length; i += 4) cables.info[i] = 0.999; // they light once the wire has arrived
        }
        return { ...w, pts, begin, dist: begin + len, y: w.points.at(-1)[1] };
      });
      hits = wires.map(() => 9);
      glow.geometry.dispose(); glow.geometry = tubes.geometry();
      wire.geometry.dispose(); wire.geometry = cables.geometry();
    },

    /** scroll, view: in page pixels. onHit(dot) fires when a signal lands on a title that is on screen. */
    update(time, scroll, view, dive, onHit) {
      uniforms.uTime.value = time; uniforms.uOn.value = Math.min(1, Math.max(0, (dive - 0.9) / 0.1));
      const P = beadPos.array, S = beadSize.array;
      wires.forEach((w, i) => {
        const draw = drawAt(w.y, scroll, view) * Math.min(1, Math.max(0, uniforms.uFront.value - w.begin)) * (i ? 1 : Math.min(1, Math.max(0, (dive - 0.965) / 0.035))), near = w.y > scroll - view * 0.2 && w.y < scroll + view * 1.2;
        uniforms.uDraw.value[i] = draw;
        if (draw > 0.99 && near) {
          const since = sinceSignal(time, w.dist);
          if (since < hits[i]) onHit?.(w.dot);
          hits[i] = since;
        }
        for (let b = 0; b < BEADS; b++) {
          const k = i * BEADS + b, [s0, v, ph, big] = beadSeed[k];
          if (!near || draw < 0.02) { S[k] = 0; continue; }
          const t = (s0 + time * 0.11 * v) % 1, f = t * 110, n = Math.min(109, Math.floor(f)), a = w.pts[n], c = w.pts[n + 1], m = f - n;
          const wob = Math.sin(t * Math.PI) * (world1 * 5);
          P[k * 3] = a.x + (c.x - a.x) * m + Math.sin(ph + t * 40) * wob * 0.4;
          P[k * 3 + 1] = a.y + (c.y - a.y) * m + Math.sin(ph * 2 + t * 31) * wob;
          P[k * 3 + 2] = a.z + (c.z - a.z) * m;
          S[k] = t < draw ? big * Math.min(1, t * 12, (1.0 - t) * 14) : 0;
        }
      });
      beadPos.needsUpdate = true; beadSize.needsUpdate = true;
    },
    setPixel(unitPerPx, ratio) { world1 = unitPerPx; beadMat.uniforms.uPx.value = 5.2 * ratio; },
    dispose() { cordGeo.dispose(); glow.geometry.dispose(); wire.geometry.dispose(); beads.dispose(); glowMat.dispose(); beadMat.dispose(); },
  };
}
