// Small arithmetic shared by the rules and the pictures.

export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, u) => a + (b - a) * u;

export const smooth = (u) => {
  u = clamp(u);
  return u * u * (3 - 2 * u);
};

export const outBack = (u) => {
  u = clamp(u) - 1;
  return 1 + 2.9 * u * u * u + 1.9 * u * u;
};

export const outCubic = (u) => 1 - Math.pow(1 - clamp(u), 3);

// overshoots, then settles
export const spring = (u, k = 22, d = 6) => 1 - Math.exp(-u * d) * Math.cos(u * k);

export const CX = 640;

export const segDist = (px, py, ax, ay, bx, by) => {
  const dx = bx - ax;
  const dy = by - ay;
  const l = dx * dx + dy * dy;
  const u = l ? clamp(((px - ax) * dx + (py - ay) * dy) / l) : 0;
  return Math.hypot(px - ax - dx * u, py - ay - dy * u);
};

export const cross = (a, b, c, d) => {
  const s = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  return s(a, b, c) * s(a, b, d) < 0 && s(c, d, a) * s(c, d, b) < 0;
};

export const loop = (t, n) => (((t % n) + n) % n) / n;

export const wrap = (a) => {
  a %= TAU;
  return a > Math.PI ? a - TAU : a < -Math.PI ? a + TAU : a;
};

// The nearest thing within reach. Reach is generous, so where areas overlap the closest one wins.
export function nearest(list, x, y, reach) {
  let b = -1;
  let bd = 1;
  list.forEach((p, i) => {
    if (!p || p.off) return;
    const r = p.reach || reach;
    const d = p.w
      ? Math.max(Math.abs(x - p.x) / (p.w / 2 + 26), Math.abs(y - p.y) / (p.h / 2 + 26))
      : Math.hypot(x - p.x, y - p.y) / r;
    if (d < bd) {
      bd = d;
      b = i;
    }
  });
  return b;
}
