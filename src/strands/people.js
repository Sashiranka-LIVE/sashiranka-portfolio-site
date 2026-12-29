// Where the strands meet the six heads on the team card. They keep well clear of the founder's photo above it.
// Pure geometry, in the same px as route.js. The group pictures lie on top of the strands, so an end is simply put behind a head.

// middle of each head on the group pictures, as a share of the picture (2200 × 560, or two of 1080 × 500)
const WIDE = { ratio: 2200 / 560, y: 0.45, size: 390 / 2200, x: [0.098, 0.262, 0.425, 0.585, 0.745, 0.905] };
const ROWS = { ratio: 1080 / 500, y: 0.47, size: 340 / 1080, x: [[0.185, 0.51, 0.825], [0.18, 0.505, 0.835]] };

/**
 * photo, stage: { x, y, w, h }. Returns { photo: its edges, trunk: where the bundle comes down beside it,
 * heads, size, order: the heads from the strand furthest left to the one furthest right, ways: for each head, the points from the trunk to it }.
 */
export function peopleOn(photo, stage, mobile) {
  const pic = mobile ? ROWS : WIDE, H = pic.size * stage.w, right = photo.x + photo.w, bottom = photo.y + photo.h, W = 2 * stage.x + stage.w, ways = [];
  const h = [0, 1, 2, 3, 4, 5].map((i) => (mobile
    ? { x: stage.x + ROWS.x[i < 3 ? 0 : 1][i % 3] * stage.w, y: i < 3 ? stage.y + (ROWS.y * stage.w) / ROWS.ratio : stage.y + stage.h - ((1 - ROWS.y) * stage.w) / ROWS.ratio }
    : { x: stage.x + WIDE.x[i] * stage.w, y: stage.y + (WIDE.y * stage.w) / WIDE.ratio }));
  const air = stage.y - bottom; // the space between the photo and the card
  // the last stretch: an easy bend from above into the back of the head
  const into = (i) => [{ x: h[i].x + (mobile ? 0.4 : 0.5) * H, y: h[i].y - (mobile ? 0.5 : 0.44) * H }, { x: h[i].x + 0.08 * H, y: h[i].y - 0.16 * H }];
  // The bundle opens into six, side by side, and they let go one by one. The one that goes furthest left keeps
  // to the inside and on top, so none ever crosses another.
  const order = mobile ? [0, 3, 1, 4, 2, 5] : [0, 1, 2, 3, 4, 5], step = mobile ? 5 : 0.007 * W;
  const first = mobile ? W - 0.6 * stage.x - 5 * step : Math.min(0.87 * W, right + 0.38 * photo.w) - 2.5 * step;
  order.forEach((i, k) => {
    const x = first + k * step, y = bottom + air * (mobile ? 0.62 : 0.6) + k * step, turn = mobile ? 38 : 0.045 * W, way = [{ x, y: bottom - (mobile ? 0.02 : 0.06) * photo.h }];
    const front = mobile && i > 2, gap = i === 5 ? stage.x * (mobile ? 1.5 : 1.55) + stage.w : front ? (h[i - 3].x + h[i - 2].x) / 2 + 0.09 * H : h[i].x + (mobile ? 0.46 : 0.62) * H; // the front row: down between two heads of the back row
    if (gap > x - turn) way.push({ x: (x + gap) / 2, y: y + (stage.y - y) * 0.35 }); // close to the trunk, or to its right
    else way.push({ x: x - turn * 0.25, y: y - turn * 0.3 }, { x: x - turn, y }, { x: gap + Math.min(turn, (x - turn - gap) * 0.4), y: y + air * 0.06 });
    if (front) way.push({ x: gap, y: h[Math.min(2, i - 3)].y - 0.2 * H }, { x: gap, y: h[Math.min(2, i - 3)].y + 0.25 * H });
    ways[i] = [...way, ...into(i)];
  });
  return { photo: { right, top: photo.y, bottom }, trunk: { x: first + 2.5 * step, y: bottom - (mobile ? 0.12 : 0.2) * photo.h, w: 2.2 * step }, heads: h, size: H, order, ways };
}
