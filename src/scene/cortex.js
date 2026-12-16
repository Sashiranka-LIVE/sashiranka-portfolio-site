// The brain's activity, worked out live (no three.js, so it can be tested).
// Each point of the cortex follows the Aliev–Panfilov equations for excitable tissue:
//   dv/dt = D·∇²v − k·v(v−a)(v−1) − v·w        v: how strongly it fires
//   dw/dt = (e + m1·w/(m2+v))·(−w − k·v(v−a−1))  w: how tired it still is
// So a nudge spreads as a wave, waves that meet put each other out, and a spot that has just
// fired has to rest. Long fibres carry a signal to a far region and set off a new wave there.
const K = 8, A = 0.12, E = 0.02, M1 = 0.3, M2 = 0.3;

export function makeRandom(seed = 1) {
  let s = seed >>> 0;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}

/** points: [[x, y, z], …] on the surface; fibres: [[from, to], …] as point numbers. */
export function makeCortex(points, fibres = [], { reach = 0.2, spread = 1.6, seed = 5 } = {}) {
  const n = points.length, v = new Float32Array(n), w = new Float32Array(n), lap = new Float32Array(n);
  // who touches whom: neighbours along a fold and across to the next one
  const start = new Uint32Array(n + 1), to = [], weight = [];
  for (let i = 0; i < n; i++) {
    const p = points[i], own = [];
    for (let j = 0; j < n; j++) {
      const q = points[j], d2 = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;
      if (j !== i && d2 < reach * reach) own.push([j, Math.exp(-d2 / (reach * reach * 0.32))]);
    }
    const sum = own.reduce((t, [, g]) => t + g, 0) || 1;
    for (const [j, g] of own) { to.push(j); weight.push((g / sum) * spread); }
    start[i + 1] = to.length;
  }
  const random = makeRandom(seed);
  const age = new Float32Array(fibres.length).fill(-1); // 0→1 along the fibre, then its tail fades; −1 = quiet
  let next = 0.2;

  const poke = (x, y, z, r = 0.13) => {
    for (let i = 0; i < n; i++) {
      const p = points[i];
      if ((p[0] - x) ** 2 + (p[1] - y) ** 2 + (p[2] - z) ** 2 < r * r && w[i] < 0.6) v[i] = Math.max(v[i], 0.9);
    }
  };
  /** One thought that stays where it is and dies down: everything round it has just fired and is tired. */
  const spark = (x, y, z, r = 0.15) => {
    poke(x, y, z, r);
    for (let i = 0; i < n; i++) {
      const p = points[i], d = Math.sqrt((p[0] - x) ** 2 + (p[1] - y) ** 2 + (p[2] - z) ** 2);
      if (d < 0.7) w[i] = Math.max(w[i], d < r ? 0.35 : 1.6);
    }
    next = Math.max(next, 0.9);
  };
  const step = (dt) => {
    for (let i = 0; i < n; i++) {
      let s = 0; const vi = v[i];
      for (let e = start[i]; e < start[i + 1]; e++) s += weight[e] * (v[to[e]] - vi);
      lap[i] = s;
    }
    for (let i = 0; i < n; i++) {
      const a = v[i], b = w[i];
      v[i] = Math.min(1.2, Math.max(0, a + dt * (lap[i] - K * a * (a - A) * (a - 1) - a * b)));
      w[i] = Math.max(0, b + dt * (E + (M1 * b) / (M2 + a)) * (-b - K * a * (a - A - 1)));
    }
  };
  return {
    v, w, age, poke, spark,
    /** Move on by `seconds`; `rate` = model time per second. */
    advance(seconds, rate = 11) {
      let left = seconds * rate;
      while (left > 1e-6) { const dt = Math.min(0.1, left); step(dt); left -= dt; }
      next -= seconds;
      if (next < 0) { const p = points[Math.floor(random() * n)]; poke(...p); next = 1.1 + random() * 1.6; }
      fibres.forEach(([from, dest], f) => {
        if (age[f] < 0) { if (v[from] > 0.75 && w[from] < 0.6) age[f] = 0; return; }
        const was = age[f]; age[f] += seconds * 0.85;
        if (was < 1 && age[f] >= 1) poke(...points[dest]);
        if (age[f] > 2.4) age[f] = -1;
      });
    },
  };
}
