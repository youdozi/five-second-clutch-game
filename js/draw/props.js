// Things on the table: food, bombs, tools, animals, and the small icons on the sign.
import { TAU, clamp, outCubic } from '../core/math.js';
import {
  BLUE,
  GOLD,
  GREEN,
  INK,
  IRON,
  SHAPES,
  RED,
  STEEL,
  VIOLET,
  WHITE,
  WOOD,
  alpha,
  drawAt,
  box,
  circle,
  curve,
  darker,
  ellipse,
  fillAndStroke,
  glow,
  blend,
  limb,
  line,
  lighter,
  metal,
  polygon,
  shape,
  star,
  text,
  tube,
} from './brush.js';
import { person } from './people.js';

// ------------------------------------------------------------ things
function burger(ctx, x, y, s, rot = 0) {
  drawAt(ctx, x, y, s, rot, (ctx) => {
    box(ctx, -45, 13, 90, 27, 13, '#e79a3c', 6);
    box(ctx, -50, 1, 100, 18, 8, '#6e3420', 5);
    polygon(
      ctx,
      [
        [-50, 0],
        [-34, 16],
        [-18, 1],
        [0, 18],
        [18, 1],
        [34, 15],
        [50, 0],
      ],
      '#ffc93a',
      5,
    );

    curve(
      ctx,
      [
        [-52, -4],
        [-26, 6],
        [0, -4],
        [26, 6],
        [52, -4],
      ],
      13,
      INK,
    );

    curve(
      ctx,
      [
        [-52, -4],
        [-26, 6],
        [0, -4],
        [26, 6],
        [52, -4],
      ],
      6,
      '#6fdc5a',
    );
    ctx.beginPath();
    ctx.moveTo(-48, -8);
    ctx.quadraticCurveTo(-46, -56, 0, -56);
    ctx.quadraticCurveTo(46, -56, 48, -8);
    ctx.closePath();
    fillAndStroke(ctx, '#f0a03c', 6, INK, [0, -30, 48, 34, 1]);
    for (const [a, b, q] of [
      [-24, -30, 0.4],
      [-4, -42, 0],
      [18, -34, -0.4],
      [6, -24, 0.2],
      [32, -20, 0.3],
    ]) {
      ellipse(ctx, a, b, 5, 3, '#fff3d6', 0, q);
    }
  });
}

function riceball(ctx, x, y, s, rot = 0) {
  drawAt(ctx, x, y, s, rot, (ctx) => {
    ctx.beginPath();
    ctx.moveTo(0, -52);
    ctx.quadraticCurveTo(22, -50, 48, 16);
    ctx.quadraticCurveTo(54, 40, 28, 40);
    ctx.lineTo(-28, 40);
    ctx.quadraticCurveTo(-54, 40, -48, 16);
    ctx.quadraticCurveTo(-22, -50, 0, -52);
    fillAndStroke(ctx, '#fffaf0', 6, INK, [0, 0, 50, 46, 1]);
    box(ctx, -19, 6, 38, 34, 4, '#2c4238', 5);
    for (const [a, b] of [
      [-10, -28],
      [12, -18],
      [-26, 2],
      [28, 6],
    ]) {
      ellipse(ctx, a, b, 4, 2.5, '#d9d2c4', 0, 0.5);
    }
  });
}

function hotdog(ctx, x, y, s, rot = 0) {
  drawAt(ctx, x, y, s, rot, (ctx) => {
    box(ctx, -56, -4, 112, 36, 18, '#e8a24a', 6);
    tube(
      ctx,
      [
        [-54, -4],
        [0, 6],
        [54, -4],
      ],
      24,
      '#c7452f',
    );
    box(ctx, -52, 8, 104, 22, 12, '#f2b45c', 5);
    curve(
      ctx,
      [
        [-40, -8],
        [-26, -16],
        [-13, -4],
        [0, -14],
        [13, -4],
        [26, -16],
        [40, -8],
      ],
      6,
      GOLD,
    );
  });
}

export const FOOD = [burger, riceball, hotdog];

export function trophy(ctx, x, y, s, rot = 0) {
  drawAt(ctx, x, y, s, rot, (ctx) => {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(side * 36, -20, 20, 0, TAU);
      fillAndStroke(ctx, null, 19);
      ctx.beginPath();
      ctx.arc(side * 36, -20, 20, 0, TAU);
      fillAndStroke(ctx, null, 8, side < 0 ? '#ffe27a' : '#e0a01c');
    }
    ctx.beginPath();
    ctx.moveTo(-8, 20);
    ctx.lineTo(8, 20);
    ctx.lineTo(15, 44);
    ctx.lineTo(-15, 44);
    ctx.closePath();
    fillAndStroke(ctx, '#e8a913', 6);
    box(ctx, -32, 40, 64, 20, 5, '#7a3b22', 6);
    box(ctx, -14, 45, 28, 9, 2, '#ffd23f', 0);
    ctx.beginPath();
    ctx.moveTo(-42, -56);
    ctx.lineTo(42, -56);
    ctx.quadraticCurveTo(40, 22, 0, 26);
    ctx.quadraticCurveTo(-40, 22, -42, -56);
    ctx.closePath();
    ctx.fillStyle = blend(
      ctx,
      -42,
      0,
      42,
      0,
      [0, '#ffe88a'],
      [0.2, '#fffbe0'],
      [0.34, '#ffd23f'],
      [0.7, '#f0ac18'],
      [0.88, '#ffd95c'],
      [1, '#c77f10'],
    );
    ctx.fill();
    fillAndStroke(ctx, null, 6);
    ellipse(ctx, 0, -56, 42, 7, '#a8690e', 5);
    star(ctx, 2, -20, 17, WHITE, 0);
  });
}

export function bomb(ctx, x, y, s, t = 0, rot = 0, face = true) {
  drawAt(ctx, x, y, s, rot, (ctx) => {
    curve(
      ctx,
      [
        [14, -38],
        [24, -68],
        [46, -60],
      ],
      13,
      INK,
    );

    curve(
      ctx,
      [
        [14, -38],
        [24, -68],
        [46, -60],
      ],
      6,
      '#d9b07a',
    );
    const r = 11 + 4 * Math.sin(t * 22);
    glow(ctx, 48, -61, 46, '#ffb23d', 0.7);
    star(ctx, 48, -61, r + 9, '#ff9b3d', 0, 6);
    circle(ctx, 48, -61, r * 0.5, '#fff', 0);
    drawAt(ctx, 14, -42, 1, 0.35, (ctx) => box(ctx, -14, -9, 28, 18, 5, '#7a7397', 5));
    circle(ctx, 0, 0, 43, '#443a63', 7);
    ctx.save();
    ctx.globalAlpha *= 0.75;
    ellipse(ctx, -17, -20, 14, 8, '#cfc6ee', 0, -0.6);
    ctx.restore();
    if (face) {
      for (const side of [-1, 1]) {
        line(ctx, side * 5, -3, side * 21, -11, 6, '#fff');
        circle(ctx, side * 14, 6, 6, '#fff', 0);
      }
      curve(
        ctx,
        [
          [-12, 24],
          [0, 18],
          [12, 24],
        ],
        5,
        '#fff',
      );
    }
  });
}

// a heap of smoke with one outline
export function puffs(ctx, x, y, r, col = '#d8d3e6', t = 0, n = 6, k = 0) {
  const p = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + k;
    p.push([Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.4, r * (0.46 + 0.08 * Math.sin(t * 3 + i * 2 + k))]);
  }
  p.push([0, 0, r * 0.6]);
  for (const q of p) {
    circle(ctx, x + q[0], y + q[1], q[2] + 5, INK, 0);
  }

  for (const q of p) {
    ctx.fillStyle = darker(col, 0.18);
    ctx.beginPath();
    ctx.arc(x + q[0], y + q[1], q[2], 0, TAU);
    ctx.fill();
  }

  for (const q of p) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(x + q[0] - q[2] * 0.1, y + q[1] - q[2] * 0.16, q[2] * 0.84, 0, TAU);
    ctx.fill();
  }
}

export function burst(ctx, x, y, r, a, b, t = 0) {
  star(ctx, x, y, r, a, 8, 12, 0.68, t);
  star(ctx, x, y, r * 0.66, b, 0, 12, 0.66, -t);
}

// an explosion that follows through: flash of petals, then a mushroom of smoke
export function boomCloud(ctx, x, y, u, s = 1) {
  const o = outCubic(u * 3.4);
  const f = clamp(1 - (u - 0.12) * 4);
  if (f > 0) {
    burst(ctx, x, y, 250 * s * o, '#ff9b3d', '#fff3c4', u);
  }
  const k = clamp((u - 0.06) * 3);
  if (k > 0) {
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU + 0.4;
      const d = (90 + 90 * outCubic(u * 1.6)) * s;
      puffs(
        ctx,
        x + Math.cos(a) * d,
        y + Math.sin(a) * d * 0.7 - u * 50,
        64 * s * k * (1.1 - (i % 3) * 0.15),
        i % 2 ? '#7b6f8f' : '#5d526f',
        u * 2,
        5,
        i,
      );
    }
    puffs(ctx, x, y - 20 - u * 70, 108 * s * k, '#8c819f', u * 2, 6);
  }
}

export function heart(ctx, x, y, s, fill = RED, half = 0) {
  drawAt(ctx, x, y, s, 0, (ctx) => {
    const path = () => {
      ctx.beginPath();
      ctx.moveTo(0, 46);
      ctx.bezierCurveTo(-92, -12, -42, -78, 0, -28);
      ctx.bezierCurveTo(42, -78, 92, -12, 0, 46);
      ctx.closePath();
    };

    if (half) {
      path();
      fillAndStroke(ctx, 'rgba(26,18,48,.55)', 13);
      ctx.save();
      path();
      ctx.clip();
      ctx.fillStyle = fill;
      ctx.fillRect(-90, -90, half > 0 ? 90 : 180, 180);
      ctx.restore();
      path();
      fillAndStroke(ctx, null, 9);
    } else {
      path();
      fillAndStroke(ctx, fill, 12, INK, s > 0.3 ? [0, -8, 60, 52, 1] : null);
    }
    ellipse(ctx, -26, -28, 11, 7, 'rgba(255,255,255,.85)', 0, -0.6);
  });
}

export function bug(ctx, x, y, s, rot = 0, t = 0, squashed = false) {
  drawAt(ctx, x, y, squashed ? [s * 1.35, s * 0.5] : s, rot, (ctx) => {
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const w = squashed ? 0 : Math.sin(t * 28 + i * 2 + (side > 0 ? 3 : 0)) * 7;
        curve(
          ctx,
          [
            [side * 18, -14 + i * 16],
            [side * 40, -24 + i * 18 + w * 0.5],
            [side * 48, -8 + i * 20 + w],
          ],
          8,
          INK,
        );
      }
    }
    ellipse(ctx, 0, 6, 30, 37, '#86d63a', 6);
    line(ctx, 0, -22, 0, 40, 5, INK);
    for (const [a, b, r] of [
      [-13, 6, 7],
      [14, 0, 6],
      [-11, 25, 5],
      [13, 21, 7],
    ]) {
      circle(ctx, a, b, r, '#3f7a1c', 0);
    }
    ctx.save();
    ctx.globalAlpha *= 0.6;
    ellipse(ctx, -14, -12, 8, 5, '#f4ffd9', 0, -0.6);
    ctx.restore();
    circle(ctx, 0, -32, 21, '#4f9a28', 6);
    for (const side of [-1, 1]) {
      curve(
        ctx,
        [
          [side * 8, -48],
          [side * 12, -64],
          [side * 24, -66],
        ],
        5,
        INK,
      );
      circle(ctx, side * 24, -66, 4, INK, 0);
      if (squashed) {
        line(ctx, side * 8 - 5, -38, side * 8 + 5, -28, 4, '#fff');
        line(ctx, side * 8 + 5, -38, side * 8 - 5, -28, 4, '#fff');
      } else {
        circle(ctx, side * 9, -34, 9, '#ffffff', 3);
        circle(ctx, side * 9, -36, 4, INK, 0);
      }
    }
  });
}

export function hamster(ctx, x, y, s, t = 0, mood = 'ok') {
  drawAt(ctx, x, y, s, 0, (ctx) => {
    for (const side of [-1, 1]) {
      circle(ctx, side * 29, -32, 14, '#f0a06a', 5);
      circle(ctx, side * 29, -31, 7, '#ff9f9f', 0);
    }
    ellipse(ctx, 0, 0, 47, 41, '#ffc986', 6);
    ellipse(ctx, 0, 15, 30, 22, '#fff3dc', 0);
    for (const side of [-1, 1]) {
      if (mood === 'dead') {
        line(ctx, side * 15 - 6, -12, side * 15 + 6, 0, 5, INK);
        line(ctx, side * 15 + 6, -12, side * 15 - 6, 0, 5, INK);
      } else {
        circle(ctx, side * 16, -7, 8, INK, 0);
        circle(ctx, side * 16 - 2, -10, 3, '#fff', 0);
      }
      ellipse(ctx, side * 28, 8, 8, 6, '#ff9f9f', 0);
      ellipse(ctx, side * 19, 39 + Math.sin(t * 18 + side * 2) * 4, 12, 7, '#f0a06a', 5);
    }

    polygon(
      ctx,
      [
        [-5, 5],
        [5, 5],
        [0, 11],
      ],
      '#ff6b7a',
      3,
    );
    box(ctx, -6, 13, 12, 10, 2, '#ffffff', 3);
  });
}

export function cat(ctx, x, y, s, t = 0, awake = false) {
  drawAt(ctx, x, y, s, 0, (ctx) => {
    const tail = [
      [60, 26],
      [116, 20 + Math.sin(t * 3) * 10],
      [104, -24],
    ];
    tube(ctx, tail, 17, '#ff9d4d');
    ellipse(ctx, 18, 14, 68, 40 + Math.sin(t * 3) * 2, '#ff9d4d', 6);
    for (let i = 0; i < 3; i++) {
      curve(
        ctx,
        [
          [8 + i * 22, -23],
          [16 + i * 22, -12],
          [14 + i * 22, 0],
        ],
        8,
        '#c9622a',
      );
    }

    for (const side of [-1, 1]) {
      polygon(
        ctx,
        [
          [-46 + side * 32, -20],
          [-46 + side * 36, -62],
          [-46 + side * 8, -38],
        ],
        '#ff9d4d',
        6,
      );
    }
    circle(ctx, -46, 0, 40, '#ff9d4d', 6);
    ellipse(ctx, -46, 13, 20, 13, '#ffe2c2', 0);
    polygon(
      ctx,
      [
        [-51, 5],
        [-41, 5],
        [-46, 11],
      ],
      '#ff6b7a',
      3,
    );

    for (const side of [-1, 1]) {
      if (awake) {
        ellipse(ctx, -46 + side * 16, -7, 12, 14, '#ffe95c', 5);
        ellipse(ctx, -46 + side * 16, -7, 3, 11, INK, 0);
      } else {
        ctx.beginPath();
        ctx.arc(-46 + side * 16, -8, 9, 0, Math.PI);
        fillAndStroke(ctx, null, 5);
      }
    }

    if (awake) {
      ctx.beginPath();
      ctx.arc(-46, 15, 13, 0, Math.PI);
      ctx.closePath();
      fillAndStroke(ctx, '#7a1b33', 5);
      polygon(
        ctx,
        [
          [-54, 15],
          [-48, 15],
          [-51, 24],
        ],
        '#fff',
        0,
      );
    } else {
      curve(
        ctx,
        [
          [-56, 16],
          [-51, 22],
          [-46, 14],
          [-41, 22],
          [-36, 16],
        ],
        4,
        INK,
      );
    }

    for (const side of [-1, 1]) {
      for (const q of [-4, 5]) {
        line(ctx, -46 + side * 24, 10 + q * 0.5, -46 + side * 46, 8 + q * 1.6, 3, INK);
      }
    }
  });
}

export function tomato(ctx, x, y, r, rot = 0) {
  drawAt(ctx, x, y, r / 40, rot, (ctx) => {
    ellipse(ctx, 0, 0, 42, 39, '#ff4a38', 6);
    ctx.save();
    ctx.globalAlpha *= 0.8;
    ellipse(ctx, -16, -14, 10, 7, '#ffd2c9', 0, -0.6);
    ctx.restore();
    star(ctx, 0, -31, 23, '#3fae52', 5, 5, 0.4);
    line(ctx, 0, -33, 3, -46, 8, INK);
  });
}

export function splat(ctx, x, y, r, col, rot = 0) {
  star(ctx, x, y, r, col, 5, 9, 0.62, rot);
  circle(ctx, x - r * 0.25, y - r * 0.25, r * 0.18, lighter(col, 0.7), 0);
  for (let i = 0; i < 4; i++) {
    const a = rot + i * 1.7;
    circle(ctx, x + Math.cos(a) * r * 1.35, y + Math.sin(a) * r * 1.25, r * 0.13, col, 4);
  }
}

export function gift(ctx, x, y, s, rot = 0) {
  drawAt(ctx, x, y, s, rot, (ctx) => {
    box(ctx, -38, -22, 76, 62, 7, '#ff8fc0', 6);
    box(ctx, -10, -22, 20, 62, 0, GOLD, 4);
    box(ctx, -44, -36, 88, 24, 6, '#ff6bab', 6);
    box(ctx, -10, -36, 20, 24, 0, GOLD, 4);
    ellipse(ctx, -17, -48, 18, 11, GOLD, 5, 0.4);
    ellipse(ctx, 17, -48, 18, 11, GOLD, 5, -0.4);
    circle(ctx, 0, -44, 7, '#ffe27a', 4);
  });
}

export function glove(ctx, x, y, s, rot = 0, col = VIOLET) {
  drawAt(ctx, x, y, s, rot, (ctx) => {
    box(ctx, -28, 26, 56, 28, 9, WHITE, 6);
    line(ctx, -20, 40, 20, 40, 4, alpha(INK, 0.3));
    circle(ctx, 0, 0, 42, col, 7);
    ellipse(ctx, -36, 12, 16, 23, col, 6, 0.5);
    for (let i = -1; i < 2; i++) {
      line(ctx, i * 15 + 4, -28, i * 15 + 4, -9, 5, INK);
    }
    ctx.save();
    ctx.globalAlpha *= 0.4;
    ellipse(ctx, -14, -22, 12, 7, '#fff', 0, -0.5);
    ctx.restore();
  });
}

export function spark(ctx, x, y, r, t, col = GOLD) {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + Math.floor(t * 9) * 1.3;
    const q = r * (0.7 + (0.5 * ((i * 37 + Math.floor(t * 9)) % 5)) / 5);
    const m = [x + Math.cos(a + 0.3) * q * 0.55, y + Math.sin(a + 0.3) * q * 0.55];
    for (const [w, k] of [
      [11, INK],
      [5, col],
    ]) {
      curve(
        ctx,
        [[x, y], m, [x + Math.cos(a) * q * 0.7, y + Math.sin(a) * q * 0.7], [x + Math.cos(a) * q, y + Math.sin(a) * q]],
        w,
        k,
      );
    }
  }
}

// blades point right, the tip is at 0,0
export function scissors(ctx, x, y, s, rot, open, bent = false) {
  drawAt(ctx, x, y, s, rot, (ctx) => {
    for (const side of [-1, 1]) {
      drawAt(ctx, -58, 0, 1, side * open * 0.5, (ctx) => {
        circle(ctx, -44, side * 17, 21, null, 21, INK);
        circle(ctx, -44, side * 17, 21, null, 11, RED);
        circle(ctx, -48, side * 17 - 14, 4, '#ffb3bb', 0);
        ctx.beginPath();
        ctx.moveTo(-26, side * 9);
        ctx.lineTo(0, -side * 9);
        if (bent) {
          ctx.lineTo(34, -side * 28);
        }
        ctx.lineTo(66, bent ? -side * 6 : -side * 2);
        ctx.lineTo(2, side * 6);
        ctx.closePath();
        ctx.fillStyle = metal(ctx, 0, -14, 0, 14);
        ctx.fill();
        fillAndStroke(ctx, null, 5);
      });
    }
    circle(ctx, -58, 0, 8, STEEL, 5);
  });
}

export function mallet(ctx, x, y, s, rot) {
  drawAt(ctx, x, y, s, rot, (ctx) => {
    limb(ctx, 0, 0, 0, -120, 15, WOOD);
    box(ctx, -58, -168, 116, 66, 14, '#e8503f', 7);
    box(ctx, -58, -168, 20, 66, 8, '#ffb36b', 6);
    box(ctx, 38, -168, 20, 66, 8, '#ffb36b', 6);
    line(ctx, -28, -154, 26, -154, 6, 'rgba(255,255,255,.5)');
  });
}

export function plank(ctx, x, y, w, h, col = WOOD, r = 10) {
  box(ctx, x, y, w, h, r, col, 7);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.clip();
  for (let i = 0; i < w / 150; i++) {
    curve(
      ctx,
      [
        [x + 20 + i * 150, y + h * 0.3],
        [x + 70 + i * 150, y + h * 0.22],
        [x + 126 + i * 150, y + h * 0.34],
      ],
      4,
      alpha('#4a1f10', 0.35),
    );
  }
  ctx.fillStyle = 'rgba(255,240,200,.35)';
  ctx.fillRect(x, y + 3, w, 6);
  ctx.restore();
}

export function rivets(ctx, pts, r = 7) {
  for (const [x, y] of pts) {
    circle(ctx, x, y, r, '#c9cee6', 3.5);
    circle(ctx, x - r * 0.3, y - r * 0.3, r * 0.28, '#fff', 0);
  }
}

// Small pictures for the title and the boss plate.
// noinspection JSUnusedGlobalSymbols (the tasks ask for their icon by name)
export const ICONS = {
  bomb(ctx) {
    bomb(ctx, -6, 12, 1.05);
  },

  cut(ctx) {
    limb(ctx, 18, -60, 18, 60, 15, '#ff4d5e');
    scissors(ctx, 34, 4, 0.82, 0, 0.7);
  },

  copy(ctx) {
    SHAPES.slice(0, 4).forEach((p, i) => {
      const x = i % 2 ? 31 : -31;
      const y = i > 1 ? 31 : -31;
      box(ctx, x - 28, y - 28, 56, 56, 12, p.c, 6);
      shape(ctx, p.s, x, y, 15, WHITE, 0);
    });
  },

  sneak(ctx) {
    person(ctx, -14, -18, 0.52, {
      legs: 1.1,
      mood: 'focus',
      arms: [
        [-54, 60],
        [54, 84],
      ],
    });
    puffs(ctx, 46, 34, 24, '#e6e1f2');
  },

  stop(ctx) {
    ctx.beginPath();
    ctx.arc(0, 32, 62, Math.PI, TAU);
    ctx.closePath();
    fillAndStroke(ctx, WHITE, 7);
    ctx.beginPath();
    ctx.moveTo(0, 32);
    ctx.arc(0, 32, 56, -1.9, -1.2);
    ctx.closePath();
    fillAndStroke(ctx, GREEN, 0);
    line(ctx, 0, 32, 5, -18, 9, RED);
    circle(ctx, 0, 32, 11, INK, 0);
  },

  catch(ctx) {
    trophy(ctx, 0, -20, 0.8);
    box(ctx, -46, 40, 92, 22, 11, '#ff8fc0', 6);
  },

  spot(ctx) {
    person(ctx, -10, 0, 0.6, { who: 4, body: false });
    circle(ctx, -10, -4, 46, 'rgba(190,234,255,.35)', 9);
    limb(ctx, 26, 30, 54, 56, 12, GOLD);
  },

  sling(ctx) {
    burger(ctx, 6, 6, 1);
  },

  // the feeding task asks for these three by number
  food0(ctx) {
    burger(ctx, 6, 6, 1);
  },

  food1(ctx) {
    riceball(ctx, 4, 6, 1);
  },

  food2(ctx) {
    hotdog(ctx, 4, 6, 0.9);
  },

  spin(ctx) {
    circle(ctx, 0, 0, 44, IRON, 7);
    line(ctx, 0, 0, 30, -30, 26, INK);
    line(ctx, 0, 0, 30, -30, 14, GOLD);
    circle(ctx, 32, -32, 16, RED, 6);
  },

  wipe(ctx) {
    for (const [x, y, r] of [
      [-30, -22, 22],
      [-2, -34, 18],
      [30, -24, 20],
    ]) {
      circle(ctx, x, y, r, '#8bd13f', 5);
    }

    drawAt(ctx, 4, 22, 1, -0.2, (ctx) => {
      box(ctx, -46, -24, 92, 48, 12, GOLD, 7);
      box(ctx, -46, 8, 92, 16, 7, '#5fd35f', 6);
    });
  },

  bugs(ctx) {
    bug(ctx, 0, 6, 1.05, -0.3);
  },

  sort(ctx) {
    bomb(ctx, -32, 12, 0.7);
    burger(ctx, 30, 4, 0.5);
  },

  pump(ctx) {
    ellipse(ctx, 0, -8, 42, 48, '#ff5f8f', 7);
    polygon(
      ctx,
      [
        [-9, 50],
        [9, 50],
        [0, 36],
      ],
      '#ff5f8f',
      6,
    );
    ellipse(ctx, -15, -28, 8, 12, 'rgba(255,255,255,.8)', 0, 0.5);
  },

  guard(ctx) {
    tomato(ctx, 24, -12, 32);
    ctx.beginPath();
    ctx.arc(40, 10, 74, 2.5, 3.9);
    fillAndStroke(ctx, null, 26);
    ctx.beginPath();
    ctx.arc(40, 10, 74, 2.5, 3.9);
    fillAndStroke(ctx, null, 13, BLUE);
  },

  link(ctx) {
    drawAt(ctx, -6, 0, 1, 0, (ctx) => {
      line(ctx, -60, 26, -30, 8, 16, INK);
      line(ctx, -60, 26, -30, 8, 7, '#ff4d5e');
      for (const y of [-12, 14]) {
        line(ctx, 24, y, 46, y, 10, INK);
      }
      box(ctx, -36, -30, 62, 62, 13, '#ff4d5e', 7);
      shape(ctx, 'star', -6, 1, 17, WHITE, 0);
    });
  },

  cups(ctx) {
    polygon(
      ctx,
      [
        [-26, -40],
        [26, -40],
        [42, 44],
        [-42, 44],
      ],
      '#ff8a3d',
      7,
    );
    box(ctx, -32, -52, 64, 18, 7, '#ffb36b', 6);
    text(ctx, '?', 0, 6, 54, WHITE, 9);
  },

  fly(ctx) {
    person(ctx, 0, 10, 0.55, { body: false, mood: 'happy' });
    for (const side of [-1, 1]) {
      line(ctx, 0, -28, side * 34, -46, 8, INK);
      ellipse(ctx, side * 34, -50, 26, 7, '#9fe3ff', 5);
    }
  },
};
