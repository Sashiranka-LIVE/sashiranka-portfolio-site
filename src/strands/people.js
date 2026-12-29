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
  const h = [0, 1, 2, 3, 4, 5].map(head), air = stage.y - him.bottom; // air: the space between his photo and the card
  // the last stretch: an easy bend from above into the back of the head
  const into = (i) => [{ x: h[i].x + (mobile ? 0.4 : 0.5) * H, y: h[i].y - (mobile ? 0.5 : 0.44) * H }, { x: h[i].x + 0.08 * H, y: h[i].y - 0.16 * H }];
  // Six thin strands leave him side by side, go round his name together and let go one by one. The one that goes
  // furthest left keeps to the inside and on top, so no strand ever crosses another.
  const order = mobile ? [0, 3, 1, 4, 2, 5] : [0, 1, 2, 3, 4, 5], gapX = mobile ? 5 : 0.026 * me.w;
  const first = mobile ? him.right + 0.3 * (stage.x + stage.w + stage.x - him.right) : him.right + 0.1 * me.w;
  order.forEach((i, k) => {
    const x = first + k * gapX, y = him.bottom + air * (mobile ? 0.52 : 0.5) + k * gapX, turn = (mobile ? 0.12 : 0.16) * me.w;
    const down = [at(0.8, 0.62 - k * 0.022), { x, y: me.y + me.h * (0.86 - k * 0.022) }];
    const behind = mobile && i > 2, gap = i === 5 ? stage.x * 1.55 + stage.w : behind ? (h[i - 3].x + h[i - 2].x) / 2 + 0.09 * H : h[i].x + (mobile ? 0.46 : 0.62) * H; // the front row: down between two heads of the back row
    if (gap > x - turn) down.push({ x: (x + gap) / 2, y: y + (stage.y - y) * 0.35 }); // close to the trunk, or to its right
    else down.push({ x: x - turn * 0.25, y: y - turn * 0.3 }, { x: x - turn, y }, { x: gap + Math.min(turn, (x - turn - gap) * 0.4), y: y + air * 0.06 });
    if (behind) down.push({ x: gap, y: h[Math.min(2, i - 3)].y - 0.2 * H }, { x: gap, y: h[Math.min(2, i - 3)].y + 0.25 * H });
    out[i] = [...down, ...into(i)];
  });
  return { me: him, heads: h, size: H, ways: out.map((w) => [...start, ...w]) };
}
