// The cast: contestants, the king, their faces, hands and hats.
import { TAU } from '../core/math.js';
import {
  BLUE,
  GOLD,
  INK,
  RED,
  WHITE,
  alpha,
  drawAt,
  box,
  circle,
  curve,
  darker,
  ellipse,
  fillAndStroke,
  line,
  lighter,
  polygon,
  tube,
  turn,
} from './brush.js';
import { heart } from './props.js';

// ------------------------------------------------------------ people
// Everybody has a face of their own. The hero is the one with the gold headset and the blue hoodie.
export const CAST = [
  { skin: '#ffcf9f', hair: '#6b3a22', cut: 'short', col: '#ff8a3d' },
  { skin: '#c98552', hair: '#1f1626', cut: 'curls', col: '#2fd08a', top: 'stripe' },
  { skin: '#ffe0bd', hair: '#e8a92f', cut: 'bob', col: '#ff6fa3' },
  { skin: '#8d5a3a', hair: '#231a2c', cut: 'buzz', col: '#ffd23f', beard: 1 },
  { skin: '#ffd2ac', hair: '#c2412d', cut: 'tails', col: '#7d5cff', freckles: 1 },
  { skin: '#f0b98a', hair: '#8f93a8', cut: 'side', col: '#5a6b8f', glasses: 1, top: 'tie' },
  { skin: '#ffdcb8', hair: '#2b2340', cut: 'bun', col: '#22a6a1' },
  { skin: '#b8744a', hair: '#4a2a1c', cut: 'spike', col: '#e2455e', top: 'stripe' },
  { skin: '#ffc78f', hair: '#3a7bd5', cut: 'bob', col: '#ffffff', glasses: 1 },
  { skin: '#e9a877', hair: '#1f1626', cut: 'tall', col: '#8a3ffc', wide: 0.92 },
  { skin: '#ffd9b5', hair: '#b06a3b', cut: 'curls', col: '#46b8ff', freckles: 1 },
  { skin: '#a5663f', hair: '#e9e4f5', cut: 'side', col: '#c04cf0', beard: 1 },
];

const HERO = { skin: '#ffcf9f', hair: '#4a2b63', cut: 'hero', col: '#2f9bff', headset: true, top: 'hood' };

const BACK = {
  bob: (ctx) => {
    ctx.moveTo(-58, -10);
    ctx.quadraticCurveTo(-66, 40, -50, 54);
    ctx.quadraticCurveTo(0, 66, 50, 54);
    ctx.quadraticCurveTo(66, 40, 58, -10);
    ctx.closePath();
  },

  tails: (ctx) => {
    for (const side of [-1, 1]) {
      ctx.moveTo(side * 46, -10);
      ctx.quadraticCurveTo(side * 104, -22, side * 88, 48);
      ctx.quadraticCurveTo(side * 62, 40, side * 46, 14);
      ctx.closePath();
    }
  },

  bun: (ctx) => {
    ctx.arc(0, -68, 25, 0, TAU);
  },
};

const FRONT = {
  hero: (ctx) => {
    ctx.moveTo(-53, -4);
    ctx.quadraticCurveTo(-62, -58, -20, -62);
    ctx.lineTo(-30, -78);
    ctx.quadraticCurveTo(-4, -74, 8, -62);
    ctx.lineTo(16, -82);
    ctx.quadraticCurveTo(30, -70, 32, -56);
    ctx.quadraticCurveTo(62, -44, 53, -4);
    ctx.quadraticCurveTo(46, -26, 30, -30);
    ctx.lineTo(22, -14);
    ctx.quadraticCurveTo(12, -30, -2, -32);
    ctx.lineTo(-14, -14);
    ctx.quadraticCurveTo(-22, -30, -32, -28);
    ctx.quadraticCurveTo(-46, -24, -53, -4);
  },

  short: (ctx) => {
    ctx.moveTo(-53, -6);
    ctx.quadraticCurveTo(-58, -62, 0, -60);
    ctx.quadraticCurveTo(58, -62, 53, -6);
    ctx.quadraticCurveTo(30, -36, 6, -28);
    ctx.quadraticCurveTo(-20, -42, -53, -6);
  },

  curls: (ctx) => {
    for (const [x, y, r] of [
      [-46, -20, 19],
      [-36, -46, 22],
      [-10, -60, 23],
      [18, -58, 23],
      [40, -42, 21],
      [50, -16, 17],
    ]) {
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, TAU);
    }
  },

  bob: (ctx) => {
    ctx.moveTo(-57, 22);
    ctx.quadraticCurveTo(-64, -64, 0, -62);
    ctx.quadraticCurveTo(64, -64, 57, 22);
    ctx.quadraticCurveTo(46, 0, 44, -20);
    ctx.lineTo(-44, -20);
    ctx.quadraticCurveTo(-46, 0, -57, 22);
  },

  buzz: (ctx) => {
    ctx.moveTo(-51, -12);
    ctx.quadraticCurveTo(-50, -56, 0, -56);
    ctx.quadraticCurveTo(50, -56, 51, -12);
    ctx.quadraticCurveTo(28, -34, 0, -34);
    ctx.quadraticCurveTo(-28, -34, -51, -12);
  },

  tails: (ctx) => {
    ctx.moveTo(-54, -4);
    ctx.quadraticCurveTo(-58, -62, 0, -60);
    ctx.quadraticCurveTo(58, -62, 54, -4);
    ctx.quadraticCurveTo(44, -34, 0, -40);
    ctx.quadraticCurveTo(-44, -34, -54, -4);
  },

  side: (ctx) => {
    ctx.moveTo(-54, -2);
    ctx.quadraticCurveTo(-62, -60, -10, -62);
    ctx.quadraticCurveTo(62, -72, 54, -2);
    ctx.quadraticCurveTo(44, -28, 34, -30);
    ctx.quadraticCurveTo(0, -20, -30, -40);
    ctx.quadraticCurveTo(-46, -24, -54, -2);
  },

  bun: (ctx) => {
    ctx.moveTo(-53, -6);
    ctx.quadraticCurveTo(-56, -60, 0, -60);
    ctx.quadraticCurveTo(56, -60, 53, -6);
    ctx.quadraticCurveTo(24, -44, 0, -44);
    ctx.quadraticCurveTo(-24, -44, -53, -6);
  },

  spike: (ctx) => {
    [
      [-54, -4],
      [-66, -42],
      [-44, -44],
      [-46, -78],
      [-20, -60],
      [-6, -92],
      [12, -62],
      [38, -82],
      [40, -50],
      [66, -44],
      [54, -4],
      [34, -30],
      [14, -22],
      [-6, -34],
      [-28, -22],
    ].forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](...p));
    ctx.closePath();
  },

  tall: (ctx) => {
    ctx.moveTo(-50, -14);
    ctx.quadraticCurveTo(-60, -98, -4, -98);
    ctx.quadraticCurveTo(62, -100, 50, -14);
    ctx.quadraticCurveTo(26, -38, 0, -34);
    ctx.quadraticCurveTo(-26, -38, -50, -14);
  },
};

function mitt(ctx, x, y, r, col, rot = 0, kind = 'fist') {
  drawAt(ctx, x, y, r / 16, rot, (ctx) => {
    if (kind === 'open') {
      for (let i = 0; i < 4; i++) {
        const a = -2.35 + i * 0.52;
        line(ctx, Math.cos(a) * 8, Math.sin(a) * 8, Math.cos(a) * 24, Math.sin(a) * 24, 16, INK);
      }
      line(ctx, 8, 4, 23, 2, 16, INK);
      circle(ctx, 0, 0, 15, col, 5);
      for (let i = 0; i < 4; i++) {
        const a = -2.35 + i * 0.52;
        line(ctx, Math.cos(a) * 6, Math.sin(a) * 6, Math.cos(a) * 24, Math.sin(a) * 24, 8.5, col);
      }
      line(ctx, 6, 3, 23, 2, 8.5, col);
    } else {
      circle(ctx, 0, 0, 17, col, 5);
      for (let i = -1; i < 2; i++) {
        line(ctx, i * 7 + 1, -13, i * 7 + 1, -4, 3.5, INK);
      }
      ellipse(ctx, -13, 5, 6, 9, col, 4, 0.5);
    }
  });
}

// shoulder, hand; bends at an elbow
export function arm(ctx, x0, y0, x1, y1, col, skin, o = {}) {
  const { w = 21, bend = 0.28, hand = 'fist', r = 16, side = x1 < x0 ? -1 : 1 } = o;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const l = Math.hypot(dx, dy) || 1;
  const b = l < 150 ? bend * Math.max(40, 130 - l) : bend * 26;
  const ex = (x0 + x1) / 2 - (dy / l) * b * -side;
  const ey = (y0 + y1) / 2 + Math.abs(dx / l) * b * 0.8 + b * 0.3;
  tube(
    ctx,
    [
      [x0, y0],
      [ex, ey],
      [x1, y1],
    ],
    w,
    col,
  );
  const a = Math.atan2(y1 - ey, x1 - ex);
  drawAt(ctx, x1 - Math.cos(a) * 10, y1 - Math.sin(a) * 10, 1, a, (ctx) =>
    box(ctx, -7, -w * 0.62, 12, w * 1.24, 5, lighter(col, 0.45), 4.5),
  );
  mitt(ctx, x1 + Math.cos(a) * 5, y1 + Math.sin(a) * 5, r, skin, a + Math.PI / 2, hand);
}

const eyeWhite = (ctx, x, y, rx, ry) => ellipse(ctx, x, y, rx, ry, '#ffffff', 4);

// Moves the brush to a figure: place, tilt, size and squash. Gives back the angle to restore at the end.
function stand(ctx, x, y, rot, scale, squash) {
  const angleBefore = turn.angle;
  turn.angle += rot;
  ctx.save();
  ctx.translate(x, y);
  if (rot) {
    ctx.rotate(rot);
  }
  ctx.scale(scale * (1 + squash), scale * (1 - squash));
  return angleBefore;
}

export function person(ctx, x, y, s, o = {}) {
  const looks = o.who == null ? HERO : CAST[o.who % CAST.length];
  const {
    mood = 'ok',
    look = [0, 0],
    arms,
    hands = ['fist', 'fist'],
    body = true,
    legs = null,
    rot = 0,
    sq = 0,
    t = 0,
    acc = null,
    fist = 1,
    lean = 0,
  } = o;
  const col = o.col || looks.col;
  const headset = o.headset ?? looks.headset;
  const soot = mood === 'soot';
  let skin = o.skin || looks.skin;
  skin = soot
    ? '#5a4d5e'
    : mood === 'sick'
      ? '#a8d98a'
      : mood === 'red' || mood === 'steam'
        ? '#ff8f7a'
        : mood === 'cold'
          ? '#a9d4f5'
          : skin;
  const cloth = soot ? '#43394b' : col;
  const widthOf = looks.wide || 1;
  const angleBefore = stand(ctx, x, y, rot, s, sq);

  // feet: stand, run(phase) or sit
  if (legs) {
    const ph = typeof legs === 'number' ? legs : null;
    const pant = soot ? '#322a3a' : darker('#4a5a8f', 0.1);
    const asFigure = (g) =>
      ph == null
        ? legs === 'sit'
          ? [
            [g * 20, 120],
            [g * 48, 124],
            [g * 50, 168],
          ]
          : legs === 'jump'
            ? [
              [g * 18, 120],
              [g * 40, 150],
              [g * 16, 172],
            ]
            : legs === 'wide'
              ? [
                [g * 18, 120],
                [g * 40, 156],
                [g * 46, 194],
              ]
              : [
                [g * 18, 120],
                [g * 24, 158],
                [g * 22, 194],
              ]
        : [
          [g * 13, 120],
          [g * 10 + Math.sin(ph + (g > 0 ? Math.PI : 0)) * 30 + 14, 150],
          [Math.sin(ph + (g > 0 ? Math.PI : 0)) * 50, 184 - Math.max(0, Math.cos(ph + (g > 0 ? Math.PI : 0))) * 34],
        ];
    for (const side of [-1, 1]) {
      const p = asFigure(side);
      tube(ctx, p, 23, pant);
      ellipse(ctx, p[2][0] + (ph == null ? side * 7 : 9), p[2][1] + 7, 23, 13, soot ? '#2a2230' : WHITE, 5);
    }
  }

  if (body) {
    ctx.save();
    if (lean) {
      ctx.transform(1, 0, -lean, 1, lean * 40, 0);
    }

    if (looks.top === 'hood') {
      ellipse(ctx, 0, 46, 47, 21, darker(cloth, 0.28), 6);
    }
    ctx.beginPath();
    ctx.moveTo(-32, 40);
    ctx.quadraticCurveTo(-56, 50, -53, 126);
    ctx.quadraticCurveTo(0, 138, 53, 126);
    ctx.quadraticCurveTo(56, 50, 32, 40);
    ctx.closePath();
    fillAndStroke(ctx, cloth, 6, INK, [0, 86, 54, 48]);
    ctx.save();
    ctx.clip();
    if (looks.top === 'stripe') {
      for (let i = 0; i < 3; i++) {
        line(ctx, -60, 74 + i * 22, 60, 78 + i * 22, 9, alpha('#fff8ea', 0.55));
      }
    } else if (looks.top === 'tie') {
      polygon(
        ctx,
        [
          [-15, 38],
          [15, 38],
          [0, 62],
        ],
        WHITE,
        4,
      );
      polygon(
        ctx,
        [
          [-7, 52],
          [7, 52],
          [10, 96],
          [0, 106],
          [-10, 96],
        ],
        RED,
        4,
      );
    } else if (looks.top === 'hood') {
      curve(
        ctx,
        [
          [-27, 134],
          [-26, 94],
          [26, 94],
          [27, 134],
        ],
        5,
        darker(cloth, 0.4),
      );
      for (const side of [-1, 1]) {
        line(ctx, side * 11, 52, side * 13, 76, 5, WHITE);
        circle(ctx, side * 13, 78, 4, WHITE, 0);
      }
    }
    ctx.fillStyle = 'rgba(30,8,60,.22)';
    ctx.beginPath();
    ctx.ellipse(4, 42, 44, 17, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.restore();
    if (arms) {
      for (const side of [-1, 1]) {
        const h = side < 0 ? arms[0] : arms[1];
        if (h) {
          arm(ctx, side * 41 + lean * 10, 64, h[0], h[1], cloth, skin, {
            hand: hands[side < 0 ? 0 : 1],
            r: 16 * fist,
            side: side,
          });
        }
      }
    }
  }
  const hx = lean * 26;
  ctx.translate(hx, 0);
  ctx.scale(widthOf, 1);
  if (BACK[looks.cut] && !soot) {
    ctx.beginPath();
    BACK[looks.cut](ctx);
    fillAndStroke(ctx, darker(looks.hair, 0.15), 6, INK, [0, 0, 60, 60]);
  }

  for (const side of [-1, 1]) {
    ellipse(ctx, side * 51, 4, 9, 13, skin, 5);
  }
  circle(ctx, 0, 0, 52, skin, 6);
  if (!soot) {
    ctx.globalAlpha *= 0.5;
    for (const side of [-1, 1]) {
      ellipse(ctx, side * 33, 17, 9, 6, '#ff7f7a', 0);
    }
    ctx.globalAlpha /= 0.5;
  }

  if (looks.freckles && !soot) {
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        circle(ctx, side * (26 + i * 6), 12 + (i % 2) * 5, 2, '#b9683c', 0);
      }
    }
  }

  if (looks.beard && !soot) {
    ctx.beginPath();
    ctx.moveTo(-50, 8);
    ctx.quadraticCurveTo(-46, 58, 0, 57);
    ctx.quadraticCurveTo(46, 58, 50, 8);
    ctx.quadraticCurveTo(34, 26, 22, 14);
    ctx.quadraticCurveTo(0, 8, -22, 14);
    ctx.quadraticCurveTo(-34, 26, -50, 8);
    fillAndStroke(ctx, looks.hair, 0);
  }

  if (soot || mood === 'zap') {
    polygon(
      ctx,
      [
        [-48, -18],
        [-74, -52],
        [-46, -50],
        [-52, -92],
        [-22, -64],
        [-8, -104],
        [10, -66],
        [38, -96],
        [38, -60],
        [70, -64],
        [48, -18],
        [20, -36],
        [-20, -36],
      ],
      soot ? '#2a2230' : looks.hair,
      6,
    );
  } else if (o.bald) {
    curve(
      ctx,
      [
        [-26, -40],
        [-8, -50],
        [8, -46],
      ],
      5,
      lighter(skin, 0.8),
    );
  } else {
    ctx.beginPath();
    FRONT[looks.cut](ctx);
    fillAndStroke(ctx, looks.hair, looks.cut === 'curls' ? 0 : 6, INK, [0, -34, 58, 40]);
    if (looks.cut === 'curls') {
      ctx.beginPath();
      ctx.arc(0, -8, 62, Math.PI * 1.02, Math.PI * 1.98);
      fillAndStroke(ctx, null, 5);
    }

    curve(
      ctx,
      [
        [-34, -46],
        [-18, -55],
        [0, -55],
      ],
      6,
      alpha(lighter(looks.hair, 0.6), 0.7),
    );
  }

  if (headset && !soot) {
    const hc = o.headCol || GOLD;
    ctx.beginPath();
    ctx.arc(0, -4, 60, Math.PI * 1.05, Math.PI * 1.95);
    fillAndStroke(ctx, null, 16, INK);
    ctx.beginPath();
    ctx.arc(0, -4, 60, Math.PI * 1.05, Math.PI * 1.95);
    fillAndStroke(ctx, null, 7, '#e9e4f5');
    for (const side of [-1, 1]) {
      box(ctx, side < 0 ? -76 : 52, -17, 24, 44, 11, hc, 6);
      line(ctx, side * 64 - 5, -6, side * 64 - 5, 14, 4, lighter(hc, 0.7));
    }

    if (o.who == null) {
      curve(
        ctx,
        [
          [-62, 24],
          [-56, 46],
          [-30, 42],
        ],
        9,
        INK,
      );
      circle(ctx, -28, 41, 7, INK, 0);
    }
  }
  face(ctx, mood, look, t, o);
  if (looks.glasses && !soot && mood !== 'smug') {
    for (const side of [-1, 1]) {
      circle(ctx, side * 20, -2, 18, 'rgba(190,230,255,.28)', 5);
      line(ctx, side * 2, -4, side * 4, -4, 5, INK);
    }
  }

  if (acc) {
    accessory(ctx, acc);
  }
  ctx.restore();
  turn.angle = angleBefore;
}

function face(ctx, mood, look, t, o) {
  const ex = 20;
  const lx = look[0] * 6;
  const ly = look[1] * 5;
  const blink = (t * 0.37 + (o.who || 0) * 0.23) % 1 < 0.035;
  const eyes = (rx = 12, ry = 14, p = 6.5) => {
    for (const side of [-1, 1]) {
      if (blink) {
        line(ctx, side * ex - 9, 0, side * ex + 9, 0, 5, INK);
        continue;
      }
      eyeWhite(ctx, side * ex, -2, rx, ry);
      circle(ctx, side * ex + lx, -2 + ly, p, INK, 0);
      circle(ctx, side * ex + lx - p * 0.34, -2 + ly - p * 0.4, p * 0.36, '#fff', 0);
    }
  };

  const brow = (a, b, w = 6) => {
    for (const side of [-1, 1]) {
      line(ctx, side * 33, a, side * 10, b, w, INK);
    }
  };

  const mouth = (y, w, h, teeth) => {
    ctx.beginPath();
    ctx.moveTo(-w, y);
    ctx.quadraticCurveTo(0, y - h * 0.12, w, y);
    ctx.quadraticCurveTo(w * 0.8, y + h, 0, y + h);
    ctx.quadraticCurveTo(-w * 0.8, y + h, -w, y);
    ctx.closePath();
    fillAndStroke(ctx, '#7a1b33', 5);
    ctx.save();
    ctx.clip();
    if (teeth) {
      ctx.fillStyle = '#fff';
      ctx.fillRect(-w, y - 6, w * 2, h * 0.3 + 4);
    }
    ellipse(ctx, 0, y + h * 0.95, w * 0.6, h * 0.42, '#ff7b8f', 0);
    ctx.restore();
  };

  const arc = (y0, r, a0, a1, w = 5.5) => {
    ctx.beginPath();
    ctx.arc(0, y0, r, a0, a1);
    fillAndStroke(ctx, null, w);
  };

  const happyEyes = () => {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(side * ex, 4, 11, Math.PI * 1.05, Math.PI * 1.95);
      fillAndStroke(ctx, null, 6);
    }
  };

  switch (mood) {
    case 'happy':
      happyEyes();
      brow(-24, -26, 5);
      mouth(16, 22, 25, 1);
      break;
    case 'scared':
      eyes(14, 17, 4.5);
      brow(-22, -32);
      ctx.beginPath();
      ctx.moveTo(-18, 30);
      for (let i = 1; i < 7; i++) {
        ctx.lineTo(-18 + i * 6, 30 + (i % 2 ? -6 : 0));
      }
      fillAndStroke(ctx, null, 5);
      drop(ctx, 46, -30 + ((t * 60) % 26), 8);
      break;
    case 'shock':
      eyes(16, 19, 4.5);
      brow(-30, -34);
      ellipse(ctx, 0, 32, 11, 16, '#7a1b33', 5);
      break;
    case 'dead':
      for (const side of [-1, 1]) {
        line(ctx, side * ex - 9, -11, side * ex + 9, 7, 6, INK);
        line(ctx, side * ex + 9, -11, side * ex - 9, 7, 6, INK);
      }
      arc(38, 12, Math.PI * 1.1, Math.PI * 1.9);
      break;
    case 'soot':
      for (const side of [-1, 1]) {
        circle(ctx, side * ex, -2, 14, '#ffffff', 3);
        if ((t * 1.6) % 1 > 0.8) {
          line(ctx, side * ex - 10, -2, side * ex + 10, -2, 5, INK);
        } else {
          circle(ctx, side * ex, -2, 5, INK, 0);
        }
      }
      line(ctx, -11, 30, 11, 30, 6, '#fff');
      break;
    case 'zap':
      for (const side of [-1, 1]) {
        circle(ctx, side * ex, -2, 15, '#ffffff', 5);
        ctx.beginPath();
        for (let a = 0; a < 11; a += 0.6) {
          ctx.lineTo(side * ex + Math.cos(a + t * 5) * a, -2 + Math.sin(a + t * 5) * a);
        }
        fillAndStroke(ctx, null, 3.5);
      }
      box(ctx, -20, 22, 40, 15, 5, '#ffffff', 5);
      for (let i = -1; i < 2; i++) {
        line(ctx, i * 10, 23, i * 10, 36, 3, INK);
      }
      break;
    case 'sick':
    case 'dizzy':
      for (const side of [-1, 1]) {
        ctx.beginPath();
        for (let a = 0; a < 12; a += 0.5) {
          ctx.lineTo(side * ex + Math.cos(a + t * 6) * a, -2 + Math.sin(a + t * 6) * a);
        }
        fillAndStroke(ctx, null, 4);
      }
      curve(
        ctx,
        [
          [-15, 28],
          [-5, 20],
          [3, 36],
          [15, 27],
        ],
        6,
        INK,
      );
      break;
    case 'steam':
      for (const side of [-1, 1]) {
        line(ctx, side * 30, -10, side * 12, -2, 6, INK);
        line(ctx, side * 30, 6, side * 12, -2, 6, INK);
      }
      ellipse(ctx, 0, 30, 15, 11, '#7a1b33', 5);
      break;
    case 'sleep':
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(side * ex, -5, 11, 0.05, Math.PI - 0.05);
        fillAndStroke(ctx, null, 6);
      }
      ellipse(ctx, 4, 29, 8, 7, '#7a1b33', 4);
      circle(ctx, 24, 22, 8 + 5 * Math.sin(t * 3), 'rgba(170,225,255,.75)', 3);
      break;
    case 'angry':
    case 'red':
      eyes(12, 12, 6);
      brow(-28, -14, 8);
      arc(42, 15, Math.PI * 1.12, Math.PI * 1.88, 7);
      break;
    case 'smug':
      box(ctx, -41, -15, 37, 22, 7, INK, 3);
      box(ctx, 4, -15, 37, 22, 7, INK, 3);
      line(ctx, -10, -9, 10, -9, 6, INK);
      line(ctx, -33, -10, -25, -10, 4, '#fff');
      line(ctx, 12, -10, 20, -10, 4, '#fff');
      curve(
        ctx,
        [
          [-8, 27],
          [10, 32],
          [20, 17],
        ],
        6,
        INK,
      );
      break;
    case 'eat':
      eyes(12, 14, 6);
      brow(-26, -30, 5);
      mouth(10, 27, 40, 1);
      break;
    case 'munch':
      happyEyes();
      for (const side of [-1, 1]) {
        ellipse(ctx, side * 31, 24, 19 + 3 * Math.sin(t * 24 + side), 17 + 2 * Math.sin(t * 24 + side), '#ffb08a', 5);
      }
      curve(
        ctx,
        [
          [-10, 30 + 3 * Math.sin(t * 24)],
          [0, 26],
          [10, 30 - 3 * Math.sin(t * 24)],
        ],
        6,
        INK,
      );
      break;
    case 'tongue':
      eyes();
      brow(-24, -22, 5);
      arc(16, 14, 0.1, Math.PI - 0.1);
      ellipse(ctx, 5, 38, 10, 14, '#ff5c7a', 4.5);
      line(ctx, 5, 30, 5, 40, 3, '#c43a58');
      break;
    case 'focus':
      eyes(12, 12, 6.5);
      brow(-24, -17, 7);
      line(ctx, -10, 29, 11, 27, 6, INK);
      break;
    case 'love':
      for (const side of [-1, 1]) {
        heart(ctx, side * ex, -2, 0.28 + 0.05 * Math.sin(t * 9));
      }
      mouth(16, 20, 24);
      break;
    case 'cry':
      for (const side of [-1, 1]) {
        curve(
          ctx,
          [
            [side * 32, -10],
            [side * 20, 2],
            [side * 9, -6],
          ],
          6,
          INK,
        );
        for (let i = 0; i < 4; i++) {
          const u = (t * 1.6 + i / 4) % 1;
          drop(ctx, side * (32 + u * 50), -6 - Math.sin(u * 3.1) * 28 + u * 70, 8);
        }
      }
      brow(-20, -32);
      ctx.beginPath();
      ctx.ellipse(0, 32, 21, 13, 0, Math.PI, TAU);
      ctx.closePath();
      fillAndStroke(ctx, '#7a1b33', 5);
      break;
    case 'effort':
      for (const side of [-1, 1]) {
        line(ctx, side * 31, -8, side * 11, -1, 6, INK);
        line(ctx, side * 31, 7, side * 11, -1, 6, INK);
      }
      brow(-28, -17, 7);
      box(ctx, -18, 22, 36, 14, 5, '#ffffff', 5);
      line(ctx, -17, 29, 17, 29, 3, INK);
      drop(ctx, -46, -34 + ((t * 50) % 24), 7);
      break;
    case 'cold':
      eyes(13, 15, 4);
      box(ctx, -17, 23, 34, 13, 5, '#ffffff', 5);
      for (let i = -1; i < 2; i++) {
        line(ctx, i * 8, 24, i * 8, 35, 3, INK);
      }
      break;
    default:
      eyes();
      brow(-25, -25, 5);
      arc(15, 14, 0.25, Math.PI - 0.25);
  }
}

function drop(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y - r * 1.8);
  ctx.quadraticCurveTo(x + r * 1.3, y, x, y + r);
  ctx.quadraticCurveTo(x - r * 1.3, y, x, y - r * 1.8);
  fillAndStroke(ctx, '#8fdcff', 3);
}

// The boss: a smug lump of lag with a crooked crown.
export function king(ctx, x, y, s, o = {}) {
  const { mood = 'smug', t = 0, col = '#8a3ffc', sq = 0, rot = 0, crown = GOLD, flat = false, look = [0, 0] } = o;
  const angleBefore = stand(ctx, x, y, rot, s, sq);
  if (flat) {
    line(ctx, 0, 60, 0, 190, 26, INK);
    line(ctx, 0, 60, 0, 190, 13, '#c79a62');
  }
  ctx.beginPath();
  const n = 34;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * TAU;
    const w = flat ? 0 : Math.sin(a * 5 + t * 5) * 4;
    const r = 92 + w;
    ctx.lineTo(Math.cos(a) * r * 1.12, Math.sin(a) * r * 0.94 + (Math.sin(a) > 0.5 ? 7 : 0));
  }
  ctx.closePath();
  fillAndStroke(ctx, col, 8, INK, flat ? null : [0, 0, 100, 92, 1]);
  if (!flat) {
    ctx.save();
    ctx.clip();
    for (let i = 0; i < 4; i++) {
      const yy = -52 + i * 34;
      const ox = Math.sin(Math.floor(t * 7) * 3 + i * 2) * 11;
      box(ctx, -104 + ox, yy, 40, 8, 2, alpha('#d9b8ff', 0.75), 0);
      box(ctx, 60 - ox, yy + 14, 44, 7, 2, alpha('#7af4ff', 0.7), 0);
    }
    ctx.fillStyle = 'rgba(255,255,255,.2)';
    ctx.beginPath();
    ctx.ellipse(-44, -52, 34, 17, -0.55, 0, TAU);
    ctx.fill();
    ctx.restore();
    for (const side of [-1, 1]) {
      ellipse(ctx, side * 58, 86, 29, 14, darker(col, 0.2), 7);
    }
  } else {
    ctx.strokeStyle = INK;
  }

  polygon(
    ctx,
    [
      [-64, -66],
      [-78, -132],
      [-38, -98],
      [0, -146],
      [38, -98],
      [78, -132],
      [64, -66],
    ],
    crown,
    8,
  );

  if (!flat) {
    line(ctx, -58, -74, 58, -74, 9, darker(crown, 0.25));
    for (const [px, py, pc] of [
      [-76, -134, '#5df2ff'],
      [0, -148, RED],
      [76, -134, '#5df2ff'],
    ]) {
      circle(ctx, px, py, 10, pc, 5);
    }
    line(ctx, -46, -92, -56, -118, 6, '#fff6cf');
  }
  circle(ctx, 0, -92, 10, RED, 5);
  const eye = (r, p, px = 0, py = 0) => {
    for (const side of [-1, 1]) {
      ellipse(ctx, side * 35, -14, r, r * 1.08, '#ffffff', 6);
      circle(ctx, side * 35 + px + look[0] * 10, -14 + py + look[1] * 8, p, INK, 0);
      circle(ctx, side * 35 + px + look[0] * 10 - p * 0.3, -14 + py + look[1] * 8 - p * 0.4, p * 0.32, '#fff', 0);
    }
  };

  const maw = (y, w, h, fang) => {
    ctx.beginPath();
    ctx.moveTo(-w, y);
    ctx.quadraticCurveTo(0, y + 6, w, y);
    ctx.quadraticCurveTo(w * 0.86, y + h, 0, y + h);
    ctx.quadraticCurveTo(-w * 0.86, y + h, -w, y);
    ctx.closePath();
    fillAndStroke(ctx, '#3a0f3f', 7);
    ctx.save();
    ctx.clip();
    ellipse(ctx, 0, y + h, w * 0.6, h * 0.4, '#ff5c9a', 0);
    ctx.restore();
    if (fang) {
      for (const side of [-1, 1]) {
        polygon(
          ctx,
          [
            [side * w * 0.62, y + 2],
            [side * w * 0.3, y + 4],
            [side * w * 0.44, y + 20],
          ],
          '#ffffff',
          4,
        );
      }
    }
  };

  if (mood === 'hurt') {
    for (const side of [-1, 1]) {
      line(ctx, side * 34 - 15, -29, side * 34 + 15, 1, 9, INK);
      line(ctx, side * 34 + 15, -29, side * 34 - 15, 1, 9, INK);
    }
    maw(26, 27, 34);
  } else if (mood === 'dizzy') {
    for (const side of [-1, 1]) {
      circle(ctx, side * 34, -14, 25, '#ffffff', 6);
      ctx.beginPath();
      for (let a = 0; a < 17; a += 0.6) {
        ctx.lineTo(side * 34 + Math.cos(a + t * 8) * a, -14 + Math.sin(a + t * 8) * a);
      }
      fillAndStroke(ctx, null, 4);
    }

    curve(
      ctx,
      [
        [-26, 44],
        [-8, 30],
        [6, 56],
        [26, 40],
      ],
      8,
      INK,
    );
  } else if (mood === 'charge') {
    for (const side of [-1, 1]) {
      circle(ctx, side * 35, -14, 25, '#ff4d5e', 6);
      circle(ctx, side * 35, -14, 10 + 3 * Math.sin(t * 14), '#fff', 0);
      line(ctx, side * 64, -50, side * 14, -30, 10, INK);
    }
    ctx.beginPath();
    ctx.moveTo(-42, 36);
    for (let i = 1; i < 9; i++) {
      ctx.lineTo(-42 + i * 10.5, 36 + (i % 2 ? 14 : 0));
    }
    fillAndStroke(ctx, null, 7);
  } else if (mood === 'laugh') {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(side * 35, -8, 19, Math.PI * 1.04, Math.PI * 1.96);
      fillAndStroke(ctx, null, 9);
    }
    maw(14, 44, 46, 1);
  } else if (mood === 'sweat') {
    eye(24, 7, Math.sin(t * 9) * 12);
    for (const side of [-1, 1]) {
      line(ctx, side * 56, -52, side * 18, -60, 8, INK);
    }
    ellipse(ctx, 0, 42, 14, 9, '#3a0f3f', 6);
    drop(ctx, 82, -46 + ((t * 70) % 50), 14);
    drop(ctx, -84, -30 + ((t * 70 + 25) % 50), 12);
  } else if (mood === 'sleep') {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(side * 35, -20, 21, 0.1, Math.PI - 0.1);
      fillAndStroke(ctx, null, 9);
    }
    ellipse(ctx, 0, 40, 16, 12 + 3 * Math.sin(t * 2.4), '#3a0f3f', 6);
  } else {
    eye(22, 10, 0, 4);
    line(ctx, -60, -48, -16, -32, 10, INK);
    line(ctx, 60, -48, 16, -32, 10, INK);
    curve(
      ctx,
      [
        [-30, 36],
        [6, 60],
        [38, 26],
      ],
      8,
      INK,
    );

    polygon(
      ctx,
      [
        [14, 45],
        [30, 37],
        [28, 55],
      ],
      '#ffffff',
      4,
    );
  }
  ctx.restore();
  turn.angle = angleBefore;
}

// The guide's hand: a see-through violet glove, so nobody takes it for their own pointer.
export function ghostHand(ctx, x, y, down, s = 1, a = 1) {
  drawAt(ctx, x, y, s * (down ? 0.92 : 1), -0.32, (ctx) => {
    ctx.globalAlpha *= a;
    const path = () => {
      ctx.beginPath();
      ctx.moveTo(-12, 8);
      ctx.quadraticCurveTo(-13, -8, 0, -8);
      ctx.quadraticCurveTo(13, -8, 12, 8);
      ctx.lineTo(12, 40);
      ctx.quadraticCurveTo(54, 32, 55, 64);
      ctx.quadraticCurveTo(56, 92, 46, 108);
      ctx.lineTo(-10, 108);
      ctx.quadraticCurveTo(-40, 78, -36, 60);
      ctx.quadraticCurveTo(-26, 48, -12, 62);
      ctx.closePath();
    };
    path();
    ctx.fillStyle = 'rgba(150,84,255,.62)';
    ctx.fill();
    ctx.lineWidth = 12;
    ctx.strokeStyle = INK;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    line(ctx, 26, 50, 26, 70, 5, '#fff');
    line(ctx, 40, 54, 40, 70, 5, '#fff');
  });
}

// a plain white hand: buttons on the title and result
export function hand(ctx, x, y, down, s = 1) {
  drawAt(ctx, x, y, s * (down ? 0.9 : 1), -0.35, (ctx) => {
    ctx.beginPath();
    ctx.moveTo(-11, 6);
    ctx.quadraticCurveTo(-13, -8, 0, -8);
    ctx.quadraticCurveTo(13, -8, 11, 6);
    ctx.lineTo(11, 40);
    ctx.quadraticCurveTo(50, 34, 52, 62);
    ctx.lineTo(46, 104);
    ctx.lineTo(-10, 104);
    ctx.quadraticCurveTo(-40, 76, -34, 58);
    ctx.quadraticCurveTo(-24, 50, -11, 62);
    ctx.closePath();
    fillAndStroke(ctx, '#ffffff', 7, INK, [6, 50, 48, 60]);
    line(ctx, 24, 48, 24, 66, 5, INK);
    line(ctx, 38, 50, 38, 66, 5, INK);
    box(ctx, -14, 102, 64, 18, 6, BLUE, 6);
  });
}

export function accessory(ctx, a) {
  if (a === 'cap') {
    ctx.beginPath();
    ctx.arc(0, -26, 49, Math.PI, TAU);
    ctx.closePath();
    fillAndStroke(ctx, '#ff4d5e', 6, INK, [0, -46, 48, 30, 1]);
    box(ctx, 6, -35, 70, 14, 7, '#c72c41', 6);
    circle(ctx, 0, -74, 6, WHITE, 5);
  } else if (a === 'bow') {
    polygon(
      ctx,
      [
        [0, -60],
        [-38, -84],
        [-38, -36],
      ],
      '#ff8fc0',
      6,
    );

    polygon(
      ctx,
      [
        [0, -60],
        [38, -84],
        [38, -36],
      ],
      '#ff8fc0',
      6,
    );
    circle(ctx, 0, -60, 11, '#ff4d8d', 6);
  } else if (a === 'stache') {
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.quadraticCurveTo(26, 6, 42, 24);
    ctx.quadraticCurveTo(20, 30, 0, 20);
    ctx.quadraticCurveTo(-20, 30, -42, 24);
    ctx.quadraticCurveTo(-26, 6, 0, 14);
    fillAndStroke(ctx, INK, 3);
  } else if (a === 'patch') {
    line(ctx, -50, -26, 50, -8, 6, INK);
    ctx.beginPath();
    ctx.arc(20, -3, 18, 0, TAU);
    fillAndStroke(ctx, INK, 0);
  } else if (a === 'helmet') {
    ctx.beginPath();
    ctx.arc(0, -8, 62, Math.PI * 0.98, TAU * 1.01);
    ctx.closePath();
    fillAndStroke(ctx, '#ff8a3d', 6, INK, [0, -38, 62, 34, 1]);
    box(ctx, -68, -16, 136, 15, 7, '#ffb36b', 6);
    box(ctx, -9, -72, 18, 52, 6, '#ffd9ae', 5);
  } else if (a === 'crown') {
    polygon(
      ctx,
      [
        [-38, -44],
        [-48, -90],
        [-19, -68],
        [0, -102],
        [19, -68],
        [48, -90],
        [38, -44],
      ],
      GOLD,
      6,
    );
    circle(ctx, 0, -58, 6, RED, 3);
  } else if (a === 'party') {
    polygon(
      ctx,
      [
        [-26, -48],
        [6, -116],
        [30, -46],
      ],
      '#2fd08a',
      6,
    );
    circle(ctx, 6, -116, 11, GOLD, 5);
    line(ctx, -14, -68, 18, -62, 6, WHITE);
  } else if (a === 'horns') {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 18, -48);
      ctx.quadraticCurveTo(side * 30, -92, side * 58, -88);
      ctx.quadraticCurveTo(side * 48, -62, side * 44, -34);
      ctx.closePath();
      fillAndStroke(ctx, RED, 5, INK, [side * 38, -62, 20, 28]);
    }
  } else if (a === 'chef') {
    box(ctx, -36, -66, 72, 26, 5, '#ffffff', 5);
    for (const [x, y, r] of [
      [-28, -84, 24],
      [0, -96, 28],
      [28, -84, 24],
    ]) {
      circle(ctx, x, y, r, '#ffffff', 5);
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-30, -88, 60, 26);
  }
}
