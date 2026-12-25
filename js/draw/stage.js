// The five halls behind the tasks, their lights and their crowds.
import { TAU, lerp, outCubic } from '../core/math.js';
import { rngOf } from '../core/random.js';
import {
  GOLD,
  INK,
  SHAPES,
  alpha,
  drawAt,
  box,
  circle,
  darker,
  ellipse,
  fillAndStroke,
  glow,
  blend,
  line,
  polygon,
  starPath,
  text,
} from './brush.js';
import { person } from './people.js';
import { cat, plank, trophy } from './props.js';

const B = (ctx, x, y, w, h, r, f) => box(ctx, x, y, w, h, r, f, 0);
const P = (ctx, p, f) => polygon(ctx, p, f, 0);

const fillAll = (ctx, x0, x1, y0, y1, ...st) => {
  ctx.fillStyle = blend(ctx, 0, y0, 0, y1, ...st);
  ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
};

function seats(ctx, x0, x1, y, r, n, cols, rnd, bend = 0) {
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const x = lerp(x0, x1, u) + (rnd() - 0.5) * 6;
    const yy = y + bend * 4 * u * (1 - u) + (rnd() - 0.5) * 5;
    const k = cols[Math.floor(rnd() * cols.length)];
    ctx.fillStyle = darker(k, 0.35);
    ctx.beginPath();
    ctx.roundRect(x - r * 1.15, yy + r * 0.5, r * 2.3, r * 2, r * 0.8);
    ctx.fill();
    ctx.fillStyle = k;
    ctx.beginPath();
    ctx.arc(x, yy, r, 0, TAU);
    ctx.fill();
  }
}

const PLACES = [
  // 1. a bedroom on a sunny afternoon: low, close and warm, light falling in from the left
  (ctx, x0, x1, y0, y1) => {
    const w = x1 - x0;
    const F = 548;
    fillAll(ctx, x0, x1, y0, F, '#f6bf82', '#f0a56d', '#e08a5b');
    for (let x = Math.floor(x0 / 74) * 74; x < x1; x += 148) {
      ctx.fillStyle = 'rgba(255,238,200,.13)';
      ctx.fillRect(x, y0, 74, F - y0);
    }
    B(ctx, x0, F - 34, w, 34, 0, '#8a4a32');
    B(ctx, x0, F - 34, w, 7, 0, '#b8694a');
    fillAll(ctx, x0, x1, F, y1, '#a05b38', '#7c3f2a');
    for (let i = -9; i < 12; i++) {
      line(ctx, 640 + i * 130, F, 640 + i * 230, y1, 3, 'rgba(60,20,10,.28)');
    }

    for (const y of [582, 632, 694]) {
      line(ctx, x0, y, x1, y, 2.5, 'rgba(60,20,10,.2)');
    }
    const wx = x0 + 34;
    B(ctx, wx - 12, 150, 236, 236, 12, '#7a3b26');
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(wx, 162, 212, 212, 6);
    ctx.clip();
    ctx.fillStyle = blend(ctx, 0, 162, 0, 374, '#8fdcff', '#d9f5ff', '#fff2c9');
    ctx.fillRect(wx, 162, 212, 212);
    circle(ctx, wx + 72, 236, 34, '#fff6c9', 0);
    for (let i = 0; i < 6; i++) {
      B(ctx, wx + i * 40 - 10, 330 - ((i * 37) % 40), 34, 90, 3, ['#7fb4d9', '#9cc6e0'][i % 2]);
    }
    ctx.restore();
    line(ctx, wx + 106, 162, wx + 106, 374, 9, '#7a3b26');
    line(ctx, wx, 268, wx + 212, 268, 9, '#7a3b26');
    P(
      ctx,
      [
        [wx - 30, 138],
        [wx + 40, 138],
        [wx + 14, 400],
        [wx - 34, 410],
      ],
      '#d9563f',
    );

    P(
      ctx,
      [
        [wx + 242, 138],
        [wx + 172, 138],
        [wx + 198, 400],
        [wx + 248, 410],
      ],
      '#c2452f',
    );
    B(ctx, wx - 40, 128, 292, 16, 8, '#5c2a1c');
    P(
      ctx,
      [
        [wx + 10, 374],
        [wx + 210, 374],
        [wx + 760, y1],
        [wx + 330, y1],
      ],
      'rgba(255,240,180,.2)',
    );

    P(
      ctx,
      [
        [wx + 214, 166],
        [wx + 214, 374],
        [wx + 860, 650],
        [wx + 700, 420],
      ],
      'rgba(255,240,180,.08)',
    );
    const px = x1 - 236;
    B(ctx, px, 146, 142, 190, 6, '#4a2a6b');
    P(
      ctx,
      [
        [px + 71, 176],
        [px + 116, 300],
        [px + 26, 300],
      ],
      'rgba(255,210,63,.75)',
    );
    circle(ctx, px + 71, 190, 24, '#ff8a5c', 0);
    B(ctx, px + 22, 306, 98, 12, 4, 'rgba(255,255,255,.6)');
    B(ctx, px + 162, 168, 60, 80, 4, '#2f8f8a');
    starPath(ctx, px + 192, 206, 22);
    ctx.fillStyle = '#ffe9a0';
    ctx.fill();
    plank(ctx, x1 - 262, 396, 250, 16, '#8a4a32', 4);
    drawAt(ctx, x1 - 216, 356, 0.62, 0, (ctx) => trophy(ctx, 0, 0, 1));
    for (let i = 0; i < 5; i++) {
      B(
        ctx,
        x1 - 162 + i * 25,
        330 + (i % 3) * 9,
        21,
        66 - (i % 3) * 9,
        3,
        ['#d9563f', '#3f8fc4', '#e8b43a', '#5aa86a', '#8a5ac4'][i],
      );
    }
    ellipse(ctx, 640, 654, 470, 62, '#c9473f', 0);
    ellipse(ctx, 640, 650, 430, 52, '#e8735a', 0);
    ellipse(ctx, 640, 650, 372, 42, '#f2a07a', 0);
  },

  // 2. a net cafe at night: a deep corridor of screens, lit only by them and by neon
  (ctx, x0, x1, y0, y1) => {
    fillAll(ctx, x0, x1, y0, y1, '#150c33', '#24124d', '#1a0d3a');
    const vx = 640;
    const vy = 330;
    const L = (x, y, u) => [lerp(x, vx, u), lerp(y, vy, u)];
    P(ctx, [L(x0, y0, 0), L(x1, y0, 0), L(x1, y0, 0.72), L(x0, y0, 0.72)], '#1b1040');
    P(ctx, [L(x0, y1, 0), L(x1, y1, 0), L(x1, y1, 0.72), L(x0, y1, 0.72)], '#2b1758');
    for (let i = 0; i < 6; i++) {
      const u = 1 - Math.pow(0.62, i + 0.4);
      for (const side of [-1, 1]) {
        const a = L(640 + side * 330, y0, u);
        const b = L(640 + side * 330, y0, u + 0.07);
        line(ctx, a[0], a[1], b[0], b[1], 16 * (1 - u), '#a9e8ff');
      }
    }
    P(ctx, [L(x0, y0, 0.72), L(x1, y0, 0.72), L(x1, y1, 0.72), L(x0, y1, 0.72)], '#2e1966');
    glow(ctx, 640, 330, 380, '#8a4bff', 0.55);
    text(ctx, 'OPEN', 640, 290, 58, '#ffb3ec', 0);
    ctx.globalAlpha = 0.5;
    glow(ctx, 640, 290, 150, '#ff5fd0', 0.8);
    ctx.globalAlpha = 1;
    for (let i = 4; i >= 0; i--) {
      const u = 1 - Math.pow(0.66, i);
      const u2 = 1 - Math.pow(0.66, i + 0.78);
      for (const side of [-1, 1]) {
        const ex = side < 0 ? x0 - 20 : x1 + 20;
        const a = L(ex, 250, u);
        const b = L(ex, 250, u2);
        const c2 = L(ex, 520, u2);
        const d = L(ex, 520, u);
        const col = [
          ['#5df2d9', '#ff7fd0'],
          ['#ffb85c', '#7fb4ff'],
        ][i % 2][side < 0 ? 0 : 1];
        const m = (p, q, k) => [lerp(p[0], q[0], k), lerp(p[1], q[1], k)];
        P(ctx, [L(ex, 548, u), L(ex, 548, u2), L(ex, y1 + 60, u2), L(ex, y1 + 60, u)], '#100828');
        P(ctx, [m(a, b, 0.04), m(a, b, 0.94), m(d, c2, 0.94), m(d, c2, 0.04)], '#0f0726');
        P(
          ctx,
          [
            m(m(a, d, 0.07), m(b, c2, 0.07), 0.1),
            m(m(a, d, 0.07), m(b, c2, 0.07), 0.88),
            m(m(a, d, 0.9), m(b, c2, 0.9), 0.88),
            m(m(a, d, 0.9), m(b, c2, 0.9), 0.1),
          ],
          darker(col, 0.3),
        );
        P(
          ctx,
          [
            m(m(a, d, 0.16), m(b, c2, 0.16), 0.18),
            m(m(a, d, 0.16), m(b, c2, 0.16), 0.6),
            m(m(a, d, 0.5), m(b, c2, 0.5), 0.5),
            m(m(a, d, 0.5), m(b, c2, 0.5), 0.18),
          ],
          col,
        );
        line(ctx, ...L(ex, 545, u), ...L(ex, 545, u2), 12 * (1 - u), '#4a2a8a');
      }
    }

    for (const side of [-1, 1]) {
      const gradient = ctx.createLinearGradient(640 + side * 640, 0, 640 + side * 200, 0);
      gradient.addColorStop(0, side < 0 ? 'rgba(93,242,217,.26)' : 'rgba(255,127,208,.28)');
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(side < 0 ? x0 : 640, y0, side < 0 ? 640 - x0 : x1 - 640, y1 - y0);
    }

    for (let i = 0; i < 7; i++) {
      const u = 1 - Math.pow(0.7, i);
      const a = L(x0, y1, u);
      const b = L(x1, y1, u);
      line(ctx, a[0], a[1], b[0], b[1], 3, 'rgba(180,140,255,.2)');
    }

    for (let i = -5; i <= 5; i++) {
      const a = [640 + i * 210, y1];
      const b = L(a[0], y1, 0.72);
      line(ctx, a[0], a[1], b[0], b[1], 3, 'rgba(180,140,255,.17)');
    }
    ellipse(ctx, 640, 660, 420, 50, 'rgba(255,150,230,.12)', 0);
  },

  // 3. a sports hall in the morning: wide, bright and cool, windows up high, flags across
  (ctx, x0, x1, y0, y1, r) => {
    const F = 470;
    fillAll(ctx, x0, x1, y0, F, '#8fc8d6', '#b9e2e4', '#d7efe6');
    for (let x = x0 - 40; x < x1; x += 176) {
      P(
        ctx,
        [
          [x + 20, y0],
          [x + 150, y0],
          [x + 150, 214],
          [x + 20, 214],
        ],
        '#eefcff',
      );
      line(ctx, x + 85, y0, x + 85, 214, 6, '#7fb0bd');
      line(ctx, x + 20, 128, x + 150, 128, 6, '#7fb0bd');
    }
    B(ctx, x0, 214, x1 - x0, 14, 0, '#5f97a6');
    for (let x = x0; x < x1; x += 352) {
      P(
        ctx,
        [
          [x + 20, 228],
          [x + 150, 228],
          [x + 420, y1],
          [x + 210, y1],
        ],
        'rgba(255,255,255,.17)',
      );
    }
    B(ctx, 500, 246, 280, 128, 12, '#24505e');
    B(ctx, 512, 258, 256, 104, 6, '#123440');
    text(ctx, '05:00', 640, 312, 74, '#ffb85c', 0);
    for (const side of [-1, 1]) {
      const X = side < 0 ? x0 : x1;
      for (let i = 0; i < 5; i++) {
        const w = 330 - i * 52;
        const y = 440 - i * 40;
        B(ctx, side < 0 ? X : X - w, y, w, 44, 0, ['#e2714a', '#d15f3c'][i % 2]);
        seats(
          ctx,
          side < 0 ? X + 12 : X - w + 14,
          side < 0 ? X + w - 16 : X - 12,
          y - 8,
          12,
          Math.max(2, Math.floor(w / 32)),
          ['#ffd9a8', '#f2b98a', '#c98a5c', '#8fd0e8', '#ffe27a'],
          r,
        );
      }
    }
    fillAll(ctx, x0, x1, F, y1, '#e8b46a', '#cf8f45');
    for (let i = -14; i < 15; i++) {
      line(ctx, 640 + i * 78, F, 640 + i * 190, y1, 2, 'rgba(120,60,10,.22)');
    }
    ctx.lineWidth = 9;
    ctx.strokeStyle = 'rgba(255,255,255,.75)';
    ctx.beginPath();
    ctx.ellipse(640, 640, 330, 74, 0, 0, TAU);
    ctx.stroke();
    line(ctx, x0, 500, x1, 500, 7, 'rgba(255,255,255,.65)');
    line(ctx, 640, 500, 640, 566, 7, 'rgba(255,255,255,.5)');
    B(ctx, x0, F - 6, x1 - x0, 10, 0, '#8a5a2c');
    for (let k = 0; k < 2; k++) {
      const p = (i) => {
        const u = (i % 12) / 12;
        return [lerp(x0, x1, i / 24), y0 + 88 + k * 34 + 60 * 4 * u * (1 - u)];
      };
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) {
        ctx[i ? 'lineTo' : 'moveTo'](...p(i));
      }
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#3f6f7c';
      ctx.stroke();
      for (let i = k; i < 24; i += 1) {
        const a = p(i);
        const b = p(i + 0.8);
        P(
          ctx,
          [a, b, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 36]],
          [SHAPES[0].c, SHAPES[1].c, SHAPES[2].c, SHAPES[3].c][(i + k) % 4],
        );
      }
    }
  },

  // 4. a stadium at dusk, seen from the pitch: open sky, a bowl of people, four floodlights
  (ctx, x0, x1, y0, y1, r) => {
    const w = x1 - x0;
    fillAll(ctx, x0, x1, y0, 420, '#141b52', '#3a2f86', '#a8558f', '#ff9a72');
    for (let i = 0; i < 46; i++) {
      circle(ctx, lerp(x0, x1, r()), lerp(y0, 190, r()), 1 + r() * 2, 'rgba(255,255,255,.7)', 0);
    }

    const rim = (y, d) => {
      ctx.beginPath();
      ctx.moveTo(x0, y - d);
      ctx.quadraticCurveTo(640, y + d, x1, y - d);
      ctx.lineTo(x1, 560);
      ctx.lineTo(x0, 560);
      ctx.closePath();
    };

    for (let k = 0; k < 6; k++) {
      rim(206 + k * 48, 74 - k * 11);
      ctx.fillStyle = ['#1d2560', '#232c70', '#29347f', '#303d90', '#3748a2', '#4054b4'][k];
      ctx.fill();
      if (k < 5) {
        seats(
          ctx,
          x0,
          x1,
          206 + k * 48 - (74 - k * 11) + 24,
          7 + k * 1.3,
          Math.floor(w / (19 + k * 3)),
          ['#8f9be8', '#6a78d0', '#ffd98a', '#ff9fb0', '#a8e0ff', '#4c5ab0'],
          r,
          74 - k * 11,
        );
      }
    }
    for (const [x, h] of [
      [x0 + 90, 1],
      [x0 + 330, 0.7],
      [x1 - 330, 0.7],
      [x1 - 90, 1],
    ]) {
      const y = 160 - (1 - h) * -36;
      line(ctx, x, y, x, 330, 13 * h, '#0f1440');
      B(ctx, x - 72 * h, y - 34 * h, 144 * h, 66 * h, 8, '#0f1440');
      for (let i = 0; i < 8; i++) {
        circle(ctx, x + (-51 + (i % 4) * 34) * h, y + (-15 + Math.floor(i / 4) * 30) * h, 11 * h, '#fffbe0', 0);
      }
      glow(ctx, x, y, 230 * h, '#fff3b8', 0.5);
    }

    for (const side of [-1, 1]) {
      const x = 640 + side * 250;
      B(ctx, x - 92, 196, 184, 100, 10, '#0f1440');
      B(ctx, x - 82, 206, 164, 80, 5, side < 0 ? '#ff6f8f' : '#4fc4ff');
      starPath(ctx, x, 246, 28);
      ctx.fillStyle = 'rgba(255,255,255,.8)';
      ctx.fill();
    }
    fillAll(ctx, x0, x1, 486, y1, '#2f9a62', '#1f7a4c');
    for (let i = -9; i < 9; i += 2) {
      P(
        ctx,
        [
          [640 + i * 110, 486],
          [640 + (i + 1) * 110, 486],
          [640 + (i + 1) * 260, y1],
          [640 + i * 260, y1],
        ],
        'rgba(255,255,255,.08)',
      );
    }
    B(ctx, x0, 468, w, 24, 0, '#121a4a');
    for (let i = 0; i < w / 170; i++) {
      text(ctx, ['5 · 4 · 3 · 2 · 1', '★ ★ ★'][i % 2], x0 + 85 + i * 170, 481, 17, ['#ffd23f', '#8fe0ff'][i % 2], 0);
    }
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(255,255,255,.55)';
    ctx.beginPath();
    ctx.ellipse(640, 650, 410, 80, 0, 0, TAU);
    ctx.stroke();
    ellipse(ctx, 640, 650, 560, 130, 'rgba(255,246,200,.12)', 0);
  },

  // 5. the grand final: black and gold, a stair up to a giant cup, everything pointing at the middle
  (ctx, x0, x1, y0, y1, r) => {
    fillAll(ctx, x0, x1, y0, y1, '#12041f', '#2a0a33', '#3b0f2e');
    for (let i = 0; i < 15; i++) {
      const a = -Math.PI + ((i + 0.5) / 15) * Math.PI;
      P(
        ctx,
        [
          [640, 470],
          [640 + Math.cos(a - 0.05) * 1200, 470 + Math.sin(a - 0.05) * 1200],
          [640 + Math.cos(a + 0.05) * 1200, 470 + Math.sin(a + 0.05) * 1200],
        ],
        'rgba(255,196,80,.12)',
      );
    }
    glow(ctx, 640, 330, 470, '#ffb23d', 0.5);
    for (const side of [-1, 1]) {
      for (let k = 0; k < 4; k++) {
        const X = side < 0 ? x0 : x1;
        const w = 360 - k * 62;
        const y = 470 - k * 58;
        P(
          ctx,
          [
            [X, y],
            [X - side * w, y + 24],
            [X - side * w, y + 80],
            [X, y + 80],
          ],
          ['#3a1140', '#4a1650', '#5a1c60', '#6a2270'][k],
        );
        seats(
          ctx,
          side < 0 ? X + 6 : X - w + 18,
          side < 0 ? X + w - 18 : X - 6,
          y + 2,
          9,
          Math.floor(w / 24),
          ['#ffd98a', '#ffb0c8', '#c79bff', '#7a4a8a', '#5a2a6a'],
          r,
        );
      }
      const cx = side < 0 ? x0 + 74 : x1 - 74;
      P(
        ctx,
        [
          [cx - 80, y0],
          [cx + 80, y0],
          [cx + 34 * side, 250],
          [cx - 80 * -side, 330],
        ],
        '#8a1638',
      );
      line(ctx, cx, y0, cx - side * 14, 260, 14, '#6a0f2a');
    }
    ctx.globalAlpha = 0.55;
    drawAt(ctx, 640, 330, 2.5, 0, (ctx) => trophy(ctx, 0, 0, 1));
    ctx.globalAlpha = 1;
    for (let i = 0; i < 4; i++) {
      const y = 474 + i * 26;
      const w = 230 + i * 74;
      B(ctx, 640 - w, y, w * 2, 30, 4, ['#7a4a12', '#93591a', '#ac6a20', '#c47c28'][i]);
      B(ctx, 640 - w, y, w * 2, 6, 3, '#ffd98a');
    }
    fillAll(ctx, x0, x1, 576, y1, '#5a1a3c', '#2f0c26');
    P(
      ctx,
      [
        [520, 576],
        [760, 576],
        [930, y1],
        [350, y1],
      ],
      '#a3203f',
    );

    P(
      ctx,
      [
        [520, 576],
        [534, 576],
        [376, y1],
        [350, y1],
      ],
      '#ffc24a',
    );

    P(
      ctx,
      [
        [760, 576],
        [746, 576],
        [904, y1],
        [930, y1],
      ],
      '#ffc24a',
    );

    for (let i = 0; i < 26; i++) {
      const x = lerp(x0, x1, (i + 0.5) / 26);
      circle(ctx, x, 577, 6, '#fff0b8', 0);
    }
  },
];

let sheet = null;
let key = '';

// V = { ex, ey, sc, dpr }
export function place(ctx, s, view) {
  const q = Math.min(1.5, view.sc * view.dpr);
  const M = 60;
  const w = 1280 + (view.ex + M) * 2;
  const h = 720 + (view.ey + M) * 2;
  const k = [s, view.ex | 0, view.ey | 0, q.toFixed(3)].join();
  if (k !== key) {
    key = k;
    sheet ||= document.createElement('canvas');
    sheet.width = Math.ceil(w * q);
    sheet.height = Math.ceil(h * q);
    const d = sheet.getContext('2d');
    d.setTransform(q, 0, 0, q, (view.ex + M) * q, (view.ey + M) * q);
    PLACES[s - 1](d, -view.ex - M, 1280 + view.ex + M, -view.ey - M, 720 + view.ey + M, rngOf(s * 77));
  }
  ctx.drawImage(sheet, -view.ex - M, -view.ey - M, w, h);
}

// slow lamps, never a strobe
export function lights(ctx, s, t, view, calm, hot) {
  if (s === 1) {
    for (let i = 0; i < 9; i++) {
      const u = (t * 0.05 + i * 0.37) % 1;
      const x = -view.ex + 190 + i * 62 + Math.sin(t * 0.4 + i) * 20;
      circle(ctx, x, 330 + u * 300, 3.5, `rgba(255,246,200,${0.5 * Math.sin(u * 3.1)})`, 0);
    }
    return;
  }
  if (s === 2 || s === 3) return;
  const n = s === 4 ? 4 : 5;
  for (let i = 0; i < n; i++) {
    const x = lerp(-view.ex + 90, 1190 + view.ex, i / (n - 1));
    const a = calm ? 0 : Math.sin(t * 0.8 + i * 1.7) * 200;
    const gradient = ctx.createLinearGradient(0, -view.ey, 0, 640);
    gradient.addColorStop(0, s === 5 ? 'rgba(255,214,120,.34)' : 'rgba(255,250,214,.3)');
    gradient.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = gradient;
    ctx.globalAlpha = hot ? 1 : 0.7;
    ctx.beginPath();
    ctx.moveTo(x - 10, -view.ey);
    ctx.lineTo(x + 10, -view.ey);
    ctx.lineTo(x + 130 + a, 680);
    ctx.lineTo(x - 130 + a, 680);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (s === 5) {
    for (let i = 0; i < 18; i++) {
      const u = (t * 0.09 + i * 0.137) % 1;
      starPath(
        ctx,
        lerp(-view.ex, 1280 + view.ex, (i * 0.618) % 1) + Math.sin(t + i) * 14,
        lerp(-view.ey, 640, u),
        5 + (i % 3) * 2,
        4,
        0.3,
        t + i,
      );
      ctx.fillStyle = 'rgba(255,220,130,.6)';
      ctx.fill();
    }
  }
}

// The backs of the people in front: the nearest layer of every picture. mood: 0 bounce, 1 slump, 2 party, 3 on their feet
const DARK = ['#5a2a1c', '#120a2c', '#1f5666', '#0f1746', '#1c0620'];

const RIM = ['#ffcf8a', '#5df2d9', '#dff6f2', '#aeb8ff', '#ffc24a'];

export function crowd(ctx, s, mood, t, beat, view) {
  const w = 1280 + view.ex * 2;
  const base = 744 + view.ey;
  const g = s === 1 ? 330 : 78;
  const n = Math.ceil(w / g) + 1;
  if (s === 1) {
    for (const [x, who, sc] of [
      [-view.ex + 30, 4, 0.74],
      [1262 + view.ex, 1, 0.74],
    ]) {
      const up = mood === 2 ? Math.abs(Math.sin(t * 12 + x)) * 24 : mood === 1 ? -12 : (1 - outCubic(beat % 1)) * 7;
      person(ctx, x, base - 46 - up, sc, {
        who,
        t,
        mood: mood === 2 ? 'happy' : mood === 1 ? 'cry' : mood === 3 ? 'shock' : 'ok',
        look: [x < 640 ? 0.8 : -0.8, -0.8],
        arms:
          mood >= 2
            ? [
              [-70, -14],
              [70, -14],
            ]
            : undefined,
      });
    }
    drawAt(ctx, 1140 + view.ex, 704 + view.ey, 0.5, 0, (ctx) => cat(ctx, 0, 0, 1, t, mood === 2));
    return;
  }

  for (let i = 0; i < n; i++) {
    const x = -view.ex + i * g + (((i * 7919) % 13) - 6);
    const up =
      mood === 2
        ? Math.abs(Math.sin(t * 12 + i)) * 28
        : mood === 1
          ? -14
          : (1 - outCubic((beat + (i % 3) * 0.08) % 1)) * (mood === 3 ? 12 : 7);
    const mid = Math.abs(x - 640) / (640 + view.ex);
    const y = base - up - mid * mid * 26 + (i % 2) * 9 - (mood === 3 ? 12 : 0);
    const r = 26 + ((i * 31) % 7);
    ctx.fillStyle = DARK[s - 1];
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.roundRect(x - r * 1.35, y + r * 0.72, r * 2.7, 90, 20);
    if ((mood === 2 && i % 2) || (mood === 3 && i % 4 === 0)) {
      ctx.roundRect(x - r * 1.3, y - 40, 13, 66, 6);
      ctx.roundRect(x + r * 1.3 - 13, y - 40, 13, 66, 6);
    }
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, r - 2, Math.PI * 1.12, Math.PI * 1.7);
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = alpha(RIM[s - 1], 0.55);
    ctx.stroke();
    if (s >= 4 && i % 3 === 1) {
      const a = Math.sin(beat * Math.PI + i * 0.7) * 0.4;
      const yy = y - 26;
      line(
        ctx,
        x + 20,
        yy + 30,
        x + 20 + Math.sin(a) * 44,
        yy + 30 - Math.cos(a) * 44,
        10,
        s === 5 ? 'rgba(255,206,90,.85)' : 'rgba(140,220,255,.8)',
      );
    }
  }
}

// a small picture of each place for the stage card and the result
export const BADGES = [
  (ctx) => {
    box(ctx, -54, -48, 108, 84, 10, '#ffb46b', 8);
    box(ctx, -34, -32, 44, 44, 4, '#9fe3ff', 5);
    line(ctx, -12, -32, -12, 12, 4, INK);
    drawAt(ctx, 30, 8, 0.34, 0, (ctx) => trophy(ctx, 0, 0, 1));
    box(ctx, -48, 32, 96, 14, 5, '#7a3b22', 5);
  },

  (ctx) => {
    box(ctx, -54, -44, 108, 74, 10, '#2a1658', 8);
    box(ctx, -42, -32, 84, 50, 5, '#5df2d9', 0);
    starPath(ctx, 0, -7, 17);
    ctx.fillStyle = '#ff5fd0';
    ctx.fill();
    line(ctx, 0, 30, 0, 46, 12, INK);
    line(ctx, -28, 48, 28, 48, 10, INK);
  },

  (ctx) => {
    polygon(
      ctx,
      [
        [-40, -52],
        [40, -52],
        [40, 50],
        [0, 26],
        [-40, 50],
      ],
      '#2f9bff',
      8,
    );
    starPath(ctx, 0, -10, 24);
    fillAndStroke(ctx, GOLD, 5);
  },

  (ctx) => {
    ellipse(ctx, 0, 10, 58, 36, '#3748a2', 8);
    ellipse(ctx, 0, 12, 34, 18, '#2fd08a', 6);
    for (const side of [-1, 1]) {
      line(ctx, side * 44, -10, side * 44, -46, 8, INK);
      circle(ctx, side * 44, -48, 12, '#fff3a8', 6);
    }
  },
  (ctx) => trophy(ctx, 0, 4, 0.98),
];
