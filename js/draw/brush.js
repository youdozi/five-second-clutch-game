// Colours and the basic strokes. Everything in the game is drawn in code with these; there are no picture files.
import { TAU, lerp } from '../core/math.js';

export const INK = '#1b1230';
export const WHITE = '#fff8ea';
export const GOLD = '#ffd23f';
export const GREEN = '#37d67a';
export const RED = '#ff3b4e';
export const BLUE = '#2f9bff';
export const VIOLET = '#8a3ffc';
export const WOOD = '#b9743f';
export const STEEL = '#8f97b8';
export const IRON = '#4b4a6b';
// the sign's colour in each of the five stages
export const PLATE = ['#c4572a', '#6d38c9', '#147a92', '#2f55c4', '#a8700a'];

// colour is never the only signal: every entry has its own shape
export const SHAPES = [
  { c: '#ff4d5e', s: 'circle', ko: '동그라미', en: 'circle' },
  { c: '#2f9bff', s: 'square', ko: '네모', en: 'square' },
  { c: '#ffd23f', s: 'tri', ko: '세모', en: 'triangle' },
  { c: '#2fd08a', s: 'cross', ko: '십자', en: 'cross' },
  { c: '#fff8ea', s: 'star', ko: '별', en: 'star' },
];

const FONT = '"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR","Noto Sans CJK KR",system-ui,sans-serif';

// ------------------------------------------------------------ colour and light
const memo = new Map();

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

const mix = (a, b, u) => {
  const k = a + b + u;
  let v = memo.get(k);
  if (!v) {
    const x = rgb(a);
    const y = rgb(b);
    v =
      '#' +
      x
        .map((q, i) =>
          Math.round(lerp(q, y[i], u))
            .toString(16)
            .padStart(2, '0'),
        )
        .join('');
    memo.set(k, v);
  }
  return v;
};

export const lighter = (h, u = 0.3) => mix(h, '#fff7dd', u);
export const darker = (h, u = 0.3) => mix(h, '#2a1050', u);

export const alpha = (h, a) => {
  const [r, g, b] = rgb(h);
  return `rgba(${r},${g},${b},${a})`;
};

// how far the thing being drawn is turned, so light keeps coming from above
export const turn = { angle: 0 };

const hex = (f) => typeof f === 'string' && f.length === 7 && f[0] === '#';

// One light for the whole game: every solid shape gets a lit side and a shaded side, whichever way it is turned.
function tone(ctx, f, x, y, rx, ry, ball) {
  if (!hex(f) || f === INK || Math.max(rx, ry) < 9) return f;
  const a = -2.2 - turn.angle;
  const lx = Math.cos(a);
  const ly = Math.sin(a);
  if (ball) {
    const r = Math.max(rx, ry);
    const gradient = ctx.createRadialGradient(
      x + lx * r * 0.42,
      y + ly * r * 0.42,
      r * 0.08,
      x + lx * r * 0.16,
      y + ly * r * 0.16,
      r * 1.16,
    );
    gradient.addColorStop(0, lighter(f, 0.42));
    gradient.addColorStop(0.42, f);
    gradient.addColorStop(0.74, darker(f, 0.12));
    gradient.addColorStop(1, darker(f, 0.36));
    return gradient;
  }
  const e = Math.abs(lx) * rx + Math.abs(ly) * ry;
  const gradient = ctx.createLinearGradient(x + lx * e, y + ly * e, x - lx * e, y - ly * e);
  gradient.addColorStop(0, lighter(f, 0.3));
  gradient.addColorStop(0.36, f);
  gradient.addColorStop(0.66, darker(f, 0.06));
  gradient.addColorStop(1, darker(f, 0.3));
  return gradient;
}

export function blend(ctx, x0, y0, x1, y1, ...st) {
  const gradient = ctx.createLinearGradient(x0, y0, x1, y1);
  st.forEach((s, i) =>
    Array.isArray(s) ? gradient.addColorStop(s[0], s[1]) : gradient.addColorStop(i / (st.length - 1), s),
  );
  return gradient;
}

export function glow(ctx, x, y, r, col, a = 0.5, r0 = 0) {
  const gradient = ctx.createRadialGradient(x, y, r0, x, y, r);
  gradient.addColorStop(0, alpha(col, a));
  gradient.addColorStop(1, alpha(col, 0));
  ctx.fillStyle = gradient;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

export const metal = (ctx, x0, y0, x1, y1, b = STEEL) =>
  blend(
    ctx,
    x0,
    y0,
    x1,
    y1,
    [0, lighter(b, 0.15)],
    [0.18, lighter(b, 0.7)],
    [0.3, lighter(b, 0.2)],
    [0.62, darker(b, 0.22)],
    [0.84, lighter(b, 0.1)],
    [1, darker(b, 0.4)],
  );

export function shadow(ctx, x, y, rx, ry = rx * 0.2, a = 0.42) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  const gradient = ctx.createRadialGradient(0, 0, rx * 0.2, 0, 0, rx);
  gradient.addColorStop(0, `rgba(20,8,44,${a})`);
  gradient.addColorStop(0.6, `rgba(20,8,44,${a * 0.6})`);
  gradient.addColorStop(1, 'rgba(20,8,44,0)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, TAU);
  ctx.fill();
  ctx.restore();
}

export function fillAndStroke(ctx, fill, w = 6, stroke = INK, b) {
  if (fill) {
    ctx.fillStyle = b ? tone(ctx, fill, ...b) : fill;
    ctx.fill();
  }

  if (w) {
    ctx.lineWidth = w;
    ctx.strokeStyle = stroke;
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.stroke();
  }
}

export function circle(ctx, x, y, r, fill, w = 6, st) {
  r = Math.max(0, r);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  fillAndStroke(ctx, fill, w, st, fill && w ? [x, y, r, r, 1] : null);
}

export function ellipse(ctx, x, y, rx, ry, fill, w = 6, rot = 0) {
  rx = Math.max(0, rx);
  ry = Math.max(0, ry);
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
  fillAndStroke(ctx, fill, w, INK, fill && w ? [x, y, rx, ry, 1] : null);
}

export function box(ctx, x, y, w, h, r, fill, lw = 6, st) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  fillAndStroke(ctx, fill, lw, st, fill && lw ? [x + w / 2, y + h / 2, w / 2, h / 2] : null);
}

export function polygon(ctx, pts, fill, w = 6, close = true) {
  let x0 = 1e9;
  let x1 = -1e9;
  let y0 = 1e9;
  let y1 = -1e9;
  ctx.beginPath();
  pts.forEach((p, i) => {
    if (i) {
      ctx.lineTo(p[0], p[1]);
    } else {
      ctx.moveTo(p[0], p[1]);
    }
    x0 = Math.min(x0, p[0]);
    x1 = Math.max(x1, p[0]);
    y0 = Math.min(y0, p[1]);
    y1 = Math.max(y1, p[1]);
  });

  if (close) {
    ctx.closePath();
  }
  fillAndStroke(ctx, fill, w, INK, fill && w ? [(x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2] : null);
}

export function line(ctx, x0, y0, x1, y1, w, col) {
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.strokeStyle = col;
  ctx.stroke();
}

export function curve(ctx, p, w, col) {
  ctx.beginPath();
  ctx.moveTo(p[0][0], p[0][1]);
  if (p.length === 3) {
    ctx.quadraticCurveTo(p[1][0], p[1][1], p[2][0], p[2][1]);
  } else if (p.length === 4) {
    ctx.bezierCurveTo(p[1][0], p[1][1], p[2][0], p[2][1], p[3][0], p[3][1]);
  } else {
    for (const q of p) {
      ctx.lineTo(q[0], q[1]);
    }
  }
  ctx.lineWidth = w;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.strokeStyle = col;
  ctx.stroke();
}

// A round tube: outline, body, shade below, shine above.
export function tube(ctx, p, w, col) {
  curve(ctx, p, w + 11, INK);
  curve(ctx, p, w, darker(col, 0.2));
  ctx.save();
  ctx.translate(-w * 0.07, -w * 0.11);
  curve(ctx, p, w * 0.72, col);
  ctx.translate(-w * 0.06, -w * 0.13);
  curve(ctx, p, w * 0.2, lighter(col, 0.62));
  ctx.restore();
}

export function limb(ctx, x0, y0, x1, y1, w, col) {
  tube(
    ctx,
    [
      [x0, y0],
      [x1, y1],
    ],
    w,
    col,
  );
}

export function text(ctx, s, x, y, size, fill = WHITE, sw = size * 0.2, align = 'center', st = INK) {
  ctx.font = `900 ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  if (sw) {
    ctx.lineWidth = sw;
    ctx.strokeStyle = st;
    ctx.strokeText(s, x, y);
  }
  ctx.fillStyle = fill;
  ctx.fillText(s, x, y);
}

export const textWidth = (ctx, s, size) => {
  ctx.font = `900 ${size}px ${FONT}`;
  return ctx.measureText(s).width;
};

export const fitText = (ctx, s, max, size) => Math.min(size, max / (textWidth(ctx, s, 100) / 100));

export function drawAt(ctx, x, y, s, rot, f) {
  const o = turn.angle;
  ctx.save();
  ctx.translate(x, y);
  if (rot) {
    ctx.rotate(rot);
    turn.angle += rot;
  }

  if (Array.isArray(s)) {
    ctx.scale(s[0], s[1]);
  } else {
    ctx.scale(s, s);
  }
  f(ctx);
  ctx.restore();
  turn.angle = o;
}

export function starPath(ctx, x, y, r, n = 5, inner = 0.48, rot = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = rot + (i * Math.PI) / n;
    const q = i % 2 ? r * inner : r;
    ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  ctx.closePath();
}

export function star(ctx, x, y, r, fill = GOLD, w = 6, n = 5, inner = 0.48, rot) {
  starPath(ctx, x, y, r, n, inner, rot);
  fillAndStroke(ctx, fill, w, INK, w ? [x, y, r, r, 1] : null);
}

export function shape(ctx, kind, x, y, r, fill, w = 6) {
  if (kind === 'circle') {
    circle(ctx, x, y, r * 0.82, fill, w);
  } else if (kind === 'square') {
    box(ctx, x - r * 0.75, y - r * 0.75, r * 1.5, r * 1.5, r * 0.15, fill, w);
  } else if (kind === 'tri') {
    polygon(
      ctx,
      [
        [x, y - r * 0.9],
        [x + r * 0.95, y + r * 0.72],
        [x - r * 0.95, y + r * 0.72],
      ],
      fill,
      w,
    );
  } else if (kind === 'cross') {
    const a = r * 0.32;
    const b = r * 0.88;
    polygon(
      ctx,
      [
        [x - a, y - b],
        [x + a, y - b],
        [x + a, y - a],
        [x + b, y - a],
        [x + b, y + a],
        [x + a, y + a],
        [x + a, y + b],
        [x - a, y + b],
        [x - a, y + a],
        [x - b, y + a],
        [x - b, y - a],
        [x - a, y - a],
      ],
      fill,
      w,
    );
  } else {
    star(ctx, x, y, r, fill, w);
  }
}
