// Where the strands run. Pure geometry: page sizes in, lines out (px, from the top of <main>).
// One bundle leaves the underside of the brain and wanders down the page; beside every section title one thin
// strand leaves it and stops just short of the title's full stop, which is where the messengers cross.

/** The artwork's own size; positions on it are given in its pixels. */
export const ART = { w: 1612, h: 976 };

/** Centripetal Catmull–Rom through `pts` ({x, y, w}), sampled about every `step` px. */
export function curve(pts, step = 8) {
  const out = [], P = [{ ...pts[0], x: 2 * pts[0].x - pts[1].x, y: 2 * pts[0].y - pts[1].y }, ...pts, { ...pts.at(-1), x: 2 * pts.at(-1).x - pts.at(-2).x, y: 2 * pts.at(-1).y - pts.at(-2).y }];
  const gap = (a, b) => Math.max(1e-3, Math.hypot(b.x - a.x, b.y - a.y) ** 0.5);
  for (let i = 1; i < P.length - 2; i++) {
    const [a, b, c, d] = P.slice(i - 1, i + 3), t1 = gap(a, b), t2 = t1 + gap(b, c), t3 = t2 + gap(c, d);
    const n = Math.max(2, Math.ceil((Math.hypot(c.x - b.x, c.y - b.y) * 1.15) / step));
    for (let k = 0; k < n; k++) {
      const t = t1 + ((t2 - t1) * k) / n, p = {};
      for (const q of ['x', 'y', 'w']) {
        const A1 = ((t1 - t) * a[q] + t * b[q]) / t1, A2 = ((t2 - t) * b[q] + (t - t1) * c[q]) / (t2 - t1), A3 = ((t3 - t) * c[q] + (t - t2) * d[q]) / (t3 - t2);
        const B1 = ((t2 - t) * A1 + t * A2) / t2, B2 = ((t3 - t) * A2 + (t - t1) * A3) / (t3 - t1);
        p[q] = ((t2 - t) * B1 + (t - t1) * B2) / (t2 - t1);
      }
      out.push(p);
    }
  }
  out.push({ x: pts.at(-1).x, y: pts.at(-1).y, w: pts.at(-1).w });
  return out;
}

/** Rounds a sampled line off: every point becomes the mean of its neighbours, `passes` times. The ends stay. */
export function soften(line, reach, passes = 2) {
  let l = line;
  for (let k = 0; k < passes; k++) {
    const X = [0], Y = [0]; l.forEach((p, i) => { X.push(X[i] + p.x); Y.push(Y[i] + p.y); });
    l = l.map((p, i) => { const r = Math.min(reach, i, l.length - 1 - i), n = 2 * r + 1; return { ...p, x: (X[i + r + 1] - X[i - r]) / n, y: (Y[i + r + 1] - Y[i - r]) / n }; });
  }
  return l;
}

/** Adds the unit normal (nx, ny) and the distance run (s) to every point. */
export function measure(line, s0 = 0) {
  let s = s0;
  return line.map((p, i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    if (i) s += Math.hypot(p.x - a.x, p.y - a.y);
    return { ...p, nx: -(b.y - a.y) / l, ny: (b.x - a.x) / l, s };
  });
}

/**
 * L: { W, mobile, hero: {y, h}, art: {x, y, k}, ai, branding, work, web: {y, h}, ends: {ai, branding, work, web: {x, y, r}}, foot }
 * The bundle's middle line, with w = how far its strands spread to either side.
 */
export function centre(L) {
  const { W } = L, at = (x, y, w) => ({ x: L.art.x + x * L.art.k, y: L.art.y + y * L.art.k, w: w * L.art.k });
  const p = (x, sec, f, w) => ({ x: x * W, y: sec.y + sec.h * f, w: w * W });
  const row = (x, end, dy, w) => ({ x: x * W, y: end.y + dy * W, w: w * W });
  const leave = (sec, d) => ({ x: 0.98 * W, y: sec.y + sec.h - d * W, w: 0.025 * W });
  const { ai, branding: br, work: wo, web: we, ends } = L, hb = L.hero.y + L.hero.h;
  const me = L.people?.me;
  if (L.mobile) return [
    at(1230, 560, 60), at(1300, 760, 60), { x: 0.9 * W, y: L.art.y + ART.h * L.art.k + 10, w: 0.07 * W }, { x: 0.965 * W, y: hb - 0.42 * W, w: 0.05 * W }, { x: 0.9 * W, y: hb, w: 0.07 * W },
    row(0.6, ends.ai, -0.34, 0.12), row(0.95, ends.ai, -0.1, 0.05), row(0.982, ends.ai, 0.16, 0.022), leave(ai, 0.12),
    row(0.6, ends.branding, -0.48, 0.12), row(0.965, ends.branding, -0.2, 0.04), p(0.985, br, 0.5, 0.022), leave(br, 0.12),
    row(0.64, ends.work, -0.24, 0.11), row(0.965, ends.work, -0.04, 0.045), p(0.985, wo, 0.5, 0.022), leave(wo, 0.12),
    row(0.56, ends.web, -0.47, 0.12), row(0.97, ends.web, -0.22, 0.035), ...(me ? [{ x: 0.985 * W, y: (ends.web.y + me.top) / 2, w: 0.022 * W }, { x: 0.965 * W, y: me.top - 0.02 * W, w: 0.025 * W }, { x: me.right - 0.03 * W, y: me.y - 0.06 * W, w: 0.04 * W }, { x: me.x, y: me.y, w: 0.02 * W }]
      : [p(0.985, we, 0.4, 0.022), leave(we, 0.42), { x: 0.72 * W, y: L.foot - 0.06 * W, w: 0.1 * W }, { x: 0.6 * W, y: L.foot + 60, w: 0.12 * W }]),
  ];
  return [
    at(1215, 520, 70), at(1330, 690, 70), { x: Math.min(0.94 * W, L.art.x + 1500 * L.art.k), y: L.hero.y + L.hero.h * 0.9, w: 0.04 * W }, { x: 0.93 * W, y: hb + 0.03 * W, w: 0.05 * W },
    p(0.79, ai, 0.17, 0.06), p(0.6, ai, 0.24, 0.07), p(0.57, ai, 0.42, 0.08), p(0.76, ai, 0.5, 0.09), p(0.93, ai, 0.6, 0.06), p(0.83, ai, 0.79, 0.08), p(0.62, ai, 0.93, 0.07),
    row(0.7, ends.branding, -0.035, 0.05), row(0.93, ends.branding, 0.01, 0.045), p(0.86, br, 0.6, 0.05), p(0.6, br, 0.985, 0.06),
    row(0.66, ends.work, -0.02, 0.055), row(0.92, ends.work, 0.0, 0.045), p(0.84, wo, 0.55, 0.04), { x: 0.83 * W, y: wo.y + wo.h - 0.1 * W, w: 0.045 * W }, { x: 0.63 * W, y: wo.y + wo.h + 0.02 * W, w: 0.06 * W },
    row(0.7, ends.web, -0.05, 0.055), row(0.94, ends.web, 0.015, 0.045), ...(me ? [{ x: Math.min(0.9 * W, me.right + 0.12 * W), y: me.y - 0.01 * W, w: 0.045 * W }, { x: me.right - 0.02 * W, y: me.y + 0.035 * W, w: 0.035 * W }, { x: me.x, y: me.y, w: 0.012 * W }]
      : [p(0.8, we, 0.6, 0.05), { x: 0.6 * W, y: L.foot - 0.05 * W, w: 0.09 * W }, { x: 0.42 * W, y: L.foot + 80, w: 0.12 * W }]),
  ];
}

/** How sharply the line turns at each point (k, signed towards the normal), evened out. */
function bend(line) {
  const n = 6, k = line.map((p, i) => { const a = line[Math.max(0, i - n)], b = line[Math.min(line.length - 1, i + n)], ds = Math.max(1, b.s - a.s); return ((b.nx - a.nx) * -p.ny * -1 + (b.ny - a.ny) * p.nx * -1) / ds * -1; });
  return line.map((p, i) => { let m = 0; for (let j = Math.max(0, i - 12); j <= Math.min(line.length - 1, i + 12); j++) if (Math.abs(k[j]) > Math.abs(m)) m = k[j]; return { ...p, k: m }; });
}

const BLUE = 0, ORANGE = 1, BONE = 2;
const KIN = [BLUE, ORANGE, BLUE, BONE, ORANGE, BLUE, BONE, ORANGE, BLUE];
const noise = (i) => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

/** How thick a strand is `d` px before its end, as a share of r: it swells into a bulb `R` times as wide and closes round. */
export const knob = (d, r, R = 1.9) => (d < R * r ? R * Math.sqrt(Math.max(0, 1 - ((R * r - d) / (R * r)) ** 2)) : 1 + (R - 1) * Math.exp(-(((d - R * r) / (1.5 * r)) ** 2)));

/** Extra points where keep(p) holds, so a bulb is drawn round. */
function finer(pts, keep, by = 6) {
  return pts.flatMap((p, i) => { const q = pts[i + 1]; if (!q || !keep(p)) return [p]; return Array.from({ length: by }, (_, k) => { const o = {}; for (const f in p) o[f] = p[f] + ((q[f] - p[f]) * k) / by; return o; }); });
}

/** Everything to draw: strands [{ pts: [{x, y, nx, ny, s, r, sway}], kin, id }], and the gaps the messengers cross. */
export function plan(L) {
  const u = L.mobile ? L.W / 700 : L.W / 1440, mid = bend(measure(soften(curve(centre(L), L.mobile ? 6 : 9), L.mobile ? 7 : 14))), strands = [], gaps = [];
  const n = L.mobile ? 5 : 8, total = mid.at(-1).s;
  for (let i = 0; i < n; i++) {
    const a = noise(i) * 6.28, f1 = 0.0026 + 0.0016 * noise(i + 20), f2 = 0.0062 + 0.003 * noise(i + 40), lane = (i / (n - 1) - 0.5) * 1.15, r = (L.mobile ? 7.5 : 11) * u * (0.8 + 0.85 * noise(i + 60));
    const pts = measure(soften(mid.map((p) => {
      const s = p.s / u, free = p.w * (0.62 * Math.sin(s * f1 + a) + 0.2 * Math.sin(s * f2 + a * 2) + lane * 0.5);
      const o = free * p.k > 0 ? Math.sign(free) * Math.min(Math.abs(free), 0.62 / Math.max(1e-6, Math.abs(p.k))) : free; // on the inside of a bend there is only so much room
      return { x: p.x + p.nx * o, y: p.y + p.ny * o, at: p.s };
    }), L.mobile ? 8 : 15, 4)).map((p) => ({ ...p, s: p.at, r, sway: Math.min(1, p.at / (260 * u)) }));
    strands.push({ pts, r, kin: KIN[i], id: i });
  }
  // a few strands stop and start again where the bundle opens widest in the AI section: the synapse
  const where = mid.reduce((b, p) => (Math.abs(p.y - (L.ai.y + L.ai.h * (L.mobile ? 0.62 : 0.505))) + (p.s < 400 ? 1e5 : 0) < b.d ? { d: Math.abs(p.y - (L.ai.y + L.ai.h * (L.mobile ? 0.62 : 0.505))), s: p.s } : b), { d: 1e9, s: 0 }).s;
  if (!L.mobile) for (const [i, shift] of [[1, -70], [5, 60], [6, -10]]) {
    const st = strands[i], c = where + shift * u, g = 46 * u, r = st.pts[0].r, head = st.pts.filter((p) => p.s < c - g), tail = st.pts.filter((p) => p.s > c + g);
    if (head.length < 9 || tail.length < 9) continue;
    const e = head.at(-1), b = tail[0];
    st.pts = finer(head, (p) => e.s - p.s < 7 * r).map((p) => ({ ...p, r: r * knob(e.s - p.s, r), sway: p.sway * Math.min(1, (e.s - p.s) / (220 * u)) }));
    strands.push({ pts: finer(tail, (p) => p.s - b.s < 7 * r).map((p) => ({ ...p, r: r * knob(p.s - b.s, r), sway: p.sway * Math.min(1, (p.s - b.s) / (220 * u)) })), r, kin: st.kin, id: i + 20 });
    gaps.push({ from: { x: e.x, y: e.y }, to: { x: b.x, y: b.y }, r: r * 2, s: e.s, to_s: b.s, kin: st.kin, count: 10 });
  }
  // the strand to each title
  Object.entries(L.ends).forEach(([name, end], k) => {
    const host = strands[[4, 0, n > 7 ? 7 : 4, 2][k]], goal = { x: end.x + end.r + (L.mobile ? 26 : 40 * u), y: end.y };
    const near = mid.reduce((b, p, i) => { const d = Math.hypot(p.x - goal.x, (p.y - goal.y) * 1.2) + (p.y > goal.y + 30 * u ? 400 : 0) + (p.x < goal.x + 50 * u ? 400 : 0); return d < b.d ? { d, i } : b; }, { d: 1e9, i: 0 }).i;
    const i0 = host.pts.findIndex((p) => p.s >= mid[Math.max(0, near - (L.mobile ? 8 : 14))].s), a = host.pts[i0 - 14], b = host.pts[i0];
    if (!a || !b) return;
    const dx = goal.x - b.x, rr = 4.6 * u * (L.mobile ? 1.15 : 1);
    const lead = host.pts.slice(Math.max(0, i0 - 26), i0).map((p) => ({ x: p.x, y: p.y, w: 0 }));
    const line = [...lead.filter((_, i) => i % 5 === 0), { x: b.x, y: b.y, w: 0 }, { x: b.x + dx * 0.24, y: goal.y + (b.y - goal.y) * 0.3 + 4 * u, w: 0 }, { x: b.x + dx * 0.6, y: goal.y + 16 * u, w: 0 }, { x: goal.x, y: goal.y, w: 0 }];
    const s0 = host.pts[Math.max(0, i0 - 26)].s, pts = measure(curve(line, 5), s0), last = pts.at(-1).s;
    strands.push({ pts: finer(pts, (p) => last - p.s < 8 * rr).map((p) => ({ ...p, r: rr * knob(last - p.s, rr, 2.1) * Math.min(1, 0.25 + (p.s - s0) / (110 * u)), sway: 0.6 * Math.min(1, (last - p.s) / (160 * u), (p.s - s0) / (200 * u)) })), kin: [ORANGE, BLUE, ORANGE, BLUE][k], r: rr, id: 40 + k, title: name });
    gaps.push({ from: goal, to: { x: end.x, y: end.y }, r: rr * 1.7, s: last, kin: [ORANGE, BLUE, ORANGE, BLUE][k], count: L.mobile ? 6 : 9, title: name });
  });
  // how far down the page the front has got, for every distance along the bundle
  let low = -1e9; const reach = mid.map((p) => ({ s: p.s, y: (low = Math.max(low, p.y)) }));
  // the bundle has reached him: from behind him one strand goes on to every head of the team
  L.people?.ways.forEach((way, i) => {
    const r = (L.mobile ? 6 : 8.6) * u * (0.85 + 0.4 * noise(i + 90)), line = measure(soften(curve(way.map((p) => ({ ...p, w: 0 })), 5), L.mobile ? 5 : 12, 2), total), end = line.at(-1).s, a = noise(i + 70) * 6.28;
    const ease = (p, over) => Math.min(1, (p.s - total) / over, (end - p.s) / over);
    strands.push({ pts: line.map((p) => ({ ...p, r: r * (0.75 + 0.25 * Math.min(1, (p.s - total) / (260 * u))), sway: 0.75 * Math.min(1, (p.s - total) / (200 * u), (end - p.s) / (240 * u)) })), r, kin: [BLUE, ORANGE, BONE, BLUE, ORANGE, BLUE][i], id: 60 + i, head: i });
    // a thinner one keeps it company, winding from one side to the other, as in the bundle
    const thin = r * 0.46, wind = measure(line.map((p) => { const o = r * 1.45 * Math.sin((p.s / u) * (L.mobile ? 0.013 : 0.0088) + a) * ease(p, 90 * u); return { x: p.x + p.nx * o, y: p.y + p.ny * o, at: p.s }; }));
    strands.splice(i % 2 ? strands.length : strands.length - 1, 0, { pts: wind.map((p) => ({ ...p, s: p.at, r: thin, sway: 0.75 * ease({ s: p.at }, 220 * u) })), r: thin, kin: [BONE, BLUE, ORANGE, ORANGE, BONE, ORANGE][i], id: 70 + i });
  });
  if (L.people) {
    const far = Math.max(...strands.filter((s) => s.head != null).map((s) => s.pts.at(-1).s)), y0 = low, y1 = Math.max(y0 + 1, ...L.people.ways.map((w) => w.at(-1).y));
    for (let k = 1; k <= 40; k++) reach.push({ s: total + ((far - total) * k) / 40, y: y0 + ((y1 - y0) * k) / 40 });
  }
  return { strands, gaps, total, reach, unit: u };
}

/** The distance the strands may have grown to when the reader can see down to page position `y`. */
export function frontAt(reach, y) {
  let a = 0, b = reach.length - 1;
  while (a < b) { const m = (a + b + 1) >> 1; if (reach[m].y <= y) a = m; else b = m - 1; }
  return reach[a].s;
}
