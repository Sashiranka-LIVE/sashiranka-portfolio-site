// Where the strands meet people: him (the photo in the studio section) and the six heads on the team card.
// Pure geometry, in the same px as route.js. Both pictures lie on top of the strands, so an end is simply put behind a head.

// middle of each head on the group pictures, as a share of the picture (tools: the picture is 2200 × 560, or two of 1080 × 500)
const WIDE = { ratio: 2200 / 560, y: 0.45, size: 390 / 2200, x: [0.098, 0.262, 0.425, 0.585, 0.745, 0.905] };
const ROWS = { ratio: 1080 / 500, y: 0.47, size: 340 / 1080, x: [[0.185, 0.51, 0.825], [0.18, 0.505, 0.835]] };

/** me, stage: { x, y, w, h }. Returns { me: his head and the photo's edges, ways: six lines of points, each from him to a head }. */
export function peopleOn(me, stage, mobile) {
  const at = (fx, fy) => ({ x: me.x + me.w * fx, y: me.y + me.h * fy });
  const him = { ...at(0.52, 0.25), top: me.y, left: me.x, right: me.x + me.w, bottom: me.y + me.h };
  const pic = mobile ? ROWS : WIDE, H = pic.size * stage.w, start = [him, at(0.52, 0.42)], out = [];
  const head = (i) => mobile
    ? { x: stage.x + ROWS.x[i < 3 ? 0 : 1][i % 3] * stage.w, y: i < 3 ? stage.y + (ROWS.y * stage.w) / ROWS.ratio : stage.y + stage.h - ((1 - ROWS.y) * stage.w) / ROWS.ratio }
    : { x: stage.x + WIDE.x[i] * stage.w, y: stage.y + (WIDE.y * stage.w) / WIDE.ratio };
  // the last stretch: down beside the head (side: -1 left, 1 right), then round into the back of the skull, above the ear
  const into = (i, side, near = 0.66) => { const h = head(i); return [{ x: h.x + side * near * H, y: h.y - 0.46 * H }, { x: h.x + side * near * 0.86 * H, y: h.y - 0.17 * H }, { x: h.x + side * 0.1 * H, y: h.y - 0.13 * H }]; };
  const air = stage.y - him.bottom; // the space between his photo and the card
  if (mobile) {
    const W = stage.x * 2 + stage.w, R = him.right, lane = (k) => R + (W - R) * k, low = (x, f) => ({ x, y: stage.y - air * f });
    const right = (y, k) => [at(0.9, y), { x: lane(k), y: me.y + me.h * (y + 0.16) }, { x: lane(k * 0.9 + 0.06), y: him.bottom + air * 0.3 }];
    const left = (y, x) => [at(0.1, y), { x, y: me.y + me.h * (y + 0.2) }, { x: x + 1, y: him.bottom + air * 0.3 }];
    const h = [0, 1, 2, 3, 4, 5].map(head), gap = (a, b) => (h[a].x + h[b].x) / 2;
    out.push([...left(0.42, stage.x * 0.55), low(stage.x * 0.8, 0.3), ...into(0, -1, 0.5)]);
    out.push([...right(0.62, 0.3), low(gap(1, 2) + 0.2 * H, 0.42), ...into(1, 1, 0.52)]);
    out.push([...right(0.5, 0.78), low(h[2].x + 0.5 * H, 0.3), ...into(2, 1, 0.5)]);
    // the front row: behind the back row's shoulders, and out again between the front heads
    out.push([...right(0.76, 0.12), low(gap(0, 1) + 0.25 * H, 0.36), { x: gap(0, 1) + 0.02 * H, y: h[0].y }, ...into(3, 1, 0.52)]);
    out.push([...right(0.7, 0.5), low(gap(1, 2) + 0.42 * H, 0.26), { x: gap(1, 2) + 0.04 * H, y: h[1].y + 0.1 * H }, ...into(4, 1, 0.5)]);
    out.push([...right(0.56, 0.95), { x: W - stage.x * 0.35, y: h[2].y }, ...into(5, 1, 0.52)]);
  } else {
    const L = him.left, R = him.right, g = me.w, low = (x, f) => ({ x, y: stage.y - air * f }), h = [0, 1, 2, 3, 4, 5].map(head);
    const side = (fx, y, x, y2) => [at(fx, y), { x, y: me.y + me.h * y2 }];
    out.push([...side(0.06, 0.4, L - 0.3 * g, 0.5), { x: (L + h[0].x) / 2, y: me.y + me.h * 0.92 }, low(h[0].x + 0.1 * H, 0.42), ...into(0, -1, 0.56)]);
    out.push([...side(0.05, 0.52, L - 0.2 * g, 0.66), { x: (L + h[1].x) / 2, y: me.y + me.h * 1.04 }, low(h[1].x + 0.75 * H, 0.3), ...into(1, 1, 0.62)]);
    out.push([...side(0.04, 0.28, L - 0.14 * g, 0.44), { x: L - 0.17 * g, y: me.y + me.h * 0.9 }, { x: L - 0.1 * g, y: him.bottom + air * 0.45 }, low(h[2].x + 0.66 * H, 0.2), ...into(2, 1, 0.56)]);
    out.push([...side(0.95, 0.72, R + 0.07 * g, 0.9), { x: R + 0.05 * g, y: him.bottom + air * 0.42 }, low((h[3].x + h[4].x) / 2 + 0.25 * H, 0.2), ...into(3, 1, 0.58)]);
    out.push([...side(0.95, 0.56, R + 0.16 * g, 0.78), { x: R + 0.2 * g, y: him.bottom + air * 0.3 }, low((h[4].x + h[5].x) / 2 + 0.1 * H, 0.28), ...into(4, 1, 0.55)]);
    out.push([...side(0.95, 0.42, R + 0.3 * g, 0.58), { x: h[5].x + 0.35 * H, y: him.bottom + air * 0.1 }, ...into(5, 1, 0.6)]);
  }
  return { me: him, heads: [0, 1, 2, 3, 4, 5].map(head), size: H, ways: out.map((w) => [...start, ...w]) };
}
