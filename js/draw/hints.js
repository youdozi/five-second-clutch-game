// The guide in a cue: the gesture shown on the real thing, the lights around it, and the marks for right and wrong.
import { TAU, clamp, lerp, loop, outBack, outCubic, smooth } from '../core/math.js';
import { GOLD, GREEN, INK, RED, VIOLET, drawAt, box, circle, line, polygon, text, textWidth } from './brush.js';
import { ghostHand } from './people.js';

// ------------------------------------------------------------ the guide
// Eight gestures, always drawn the same way, shown on the real thing.
const TAGS = {
  press: ['누르기', 'PRESS'],
  hold: ['꾹 누르고 있기', 'HOLD DOWN'],
  release: ['꾹 누르다가 떼기', 'HOLD, THEN LET GO'],
  drag: ['끌어서 놓기', 'DRAG'],
  pull: ['당겼다가 놓기', 'PULL, THEN LET GO'],
  circle: ['아무 쪽으로나 빙글빙글', 'ROUND AND ROUND, EITHER WAY'],
  rub: ['문지르기', 'RUB'],
  move: ['움직이기', 'MOVE'],
  seek: ['찾아서 누르기', 'FIND IT, PRESS IT'],
};

// A mouse only has to move; a finger has to slide. The words say which.
const mv = (ko, en) => (game) =>
  game.pointer.touch
    ? ['손가락 대고 ' + ko, 'SLIDE YOUR FINGER' + en]
    : ['누르지 말고 ' + ko, 'JUST MOVE' + (en || ', DON\'T PRESS')];

export const MOVE_SIDE = mv('좌우로 움직이기', '');
export const MOVE_GREEN = mv('초록 칸으로 가기', ' TO GREEN');
export const MOVE_SHIELD = mv('움직이기', '');

export const moved = (s, ko, touch) =>
  s &&
  s
    .replace('{b}', touch ? '손가락으로' : '마우스로')
    .replace(
      '{m}',
      ko ? (touch ? '손가락을 끌어 ' : '마우스를 움직여 ') : touch ? 'Slide your finger' : 'Move the mouse',
    );

export function tag(ctx, s, x, y, view, col = VIOLET) {
  const w = textWidth(ctx, s, 32) + 40;
  x = clamp(x, 14 - view.ex * 0.8 + w / 2, 1266 + view.ex * 0.8 - w / 2);
  y = clamp(y, 170, 650);
  box(ctx, x - w / 2, y - 25, w, 50, 25, INK, 0);
  box(ctx, x - w / 2 + 4, y - 21, w - 8, 42, 21, col, 0);
  text(ctx, s, x, y + 1, 32, '#fff', 0);
}

const dash = (ctx, p, t, calm, closed) => {
  for (const [w, col] of [
    [17, INK],
    [8, '#fff'],
  ]) {
    ctx.save();
    if (w < 10) {
      ctx.setLineDash([20, 17]);
      ctx.lineDashOffset = calm ? 0 : -t * 90;
    }
    ctx.beginPath();
    p.forEach((q, i) => ctx[i ? 'lineTo' : 'moveTo'](q[0], q[1]));
    if (closed) {
      ctx.closePath();
    }
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = col;
    ctx.stroke();
    ctx.restore();
  }
};

const tip = (ctx, a, b) => {
  const q = Math.atan2(b[1] - a[1], b[0] - a[0]);
  drawAt(ctx, b[0], b[1], 1, q, (ctx) =>
    polygon(
      ctx,
      [
        [16, 0],
        [-18, -23],
        [-18, 23],
      ],
      '#fff',
      6,
    ),
  );
};

const pulse = (ctx, x, y, u, r = 54) => {
  if (u < 0 || u > 1) return;
  ctx.globalAlpha *= 1 - u;
  circle(ctx, x, y, 14 + u * r, null, 13, INK);
  circle(ctx, x, y, 14 + u * r, null, 7, '#fff');
  ctx.globalAlpha /= Math.max(0.001, 1 - u);
};

const countRing = (ctx, x, y, share) => {
  for (const [width, colour, end] of [
    [17, INK, TAU],
    [9, GREEN, -Math.PI / 2 + TAU * clamp(share)],
  ]) {
    ctx.beginPath();
    ctx.arc(x, y, 40, colour === INK ? 0 : -Math.PI / 2, end);
    ctx.lineWidth = width;
    ctx.strokeStyle = colour;
    if (colour !== INK) {
      ctx.lineCap = 'round';
    }
    ctx.stroke();
  }
};

// Each gesture draws its own marks and says where the hand is and whether it presses.
function pressHand(ctx, guide, time) {
  const { points } = guide;
  const several = points.length > 1;
  const EACH = 0.78;
  const now = Math.floor(time / EACH) % points.length;
  const u = (time / EACH) % 1;
  const from = points[(now + points.length - 1) % points.length];
  const to = points[now];
  const travel = several ? smooth(u * 2.4) : 1;
  if (several && !guide.any) {
    points.forEach((p, i) => {
      circle(ctx, p[0] - 34, p[1] - 34, 22, VIOLET, 5);
      text(ctx, i + 1, p[0] - 34, p[1] - 33, 28, '#fff', 0);
    });
  }
  const down = u > 0.46 && u < 0.74;
  const lifted = !several && !down;
  if (!guide.bare) {
    circle(ctx, to[0], to[1], 30, null, 11, INK);
    circle(ctx, to[0], to[1], 30, null, 5, '#fff');
    pulse(ctx, to[0], to[1], (u - 0.46) * 1.9);
  }
  return {
    x: lerp(from[0], to[0], travel) + (lifted ? 14 : 0),
    y: lerp(from[1], to[1], travel) + (lifted ? 20 : 0),
    down,
  };
}

function holdHand(ctx, guide, time) {
  const [x, y] = guide.points[0];
  const u = loop(time, 1.6);
  countRing(ctx, x, y, (u - 0.12) / 0.8);
  return { x, y, down: u > 0.12 };
}

function releaseHand(ctx, guide, time) {
  const [x, y] = guide.points[0];
  const u = loop(time, 1.9);
  countRing(ctx, x, y, (u - 0.1) / 0.58);
  if (u < 0.68) return { x, y, down: u > 0.1 };
  const lift = clamp((u - 0.68) * 5);
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6;
    const inner = 50 + lift * 14;
    const outer = 62 + lift * 26;
    line(
      ctx,
      x + Math.cos(a) * inner,
      y + Math.sin(a) * inner,
      x + Math.cos(a) * outer,
      y + Math.sin(a) * outer,
      7,
      '#fff',
    );
  }
  return { x: x + 22 * lift, y: y - 34 * lift, down: false };
}

function circleHand(ctx, guide, time, calm) {
  const [cx, cy] = guide.points[0];
  const radius = guide.r || 130;
  const START = -0.9;
  const path = [];
  for (let i = 0; i <= 30; i++) {
    const a = START + (i / 30) * 5.2;
    path.push([cx + Math.cos(a) * radius, cy + Math.sin(a) * radius]);
  }
  dash(ctx, path, time, calm);
  tip(ctx, path[28], path[30]);
  const angle = START + time * 4.6;
  return { x: cx + Math.cos(angle) * radius, y: cy + Math.sin(angle) * radius, down: true };
}

// how long one trip along the path takes
const TRIP = { rub: 1.9, move: 1.8, seek: 2.6, drag: 1.45, pull: 1.45 };

function pathHand(ctx, guide, time, calm, touch) {
  const { kind, points } = guide;
  const lengths = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
  const total = lengths.reduce((sum, length) => sum + length, 0);
  const backAndForth = kind === 'move' || kind === 'seek';
  const u = loop(time, TRIP[kind]);
  const share = kind === 'rub' ? u : backAndForth ? 0.5 - 0.5 * Math.cos(u * TAU) : smooth((u - 0.16) / 0.5);
  let along = share * total;
  let part = 0;
  while (part < lengths.length - 1 && along > lengths[part]) {
    along -= lengths[part++];
  }
  const f = lengths[part] ? along / lengths[part] : 0;
  const x = lerp(points[part][0], points[part + 1][0], f);
  const y = lerp(points[part][1], points[part + 1][1], f);
  if (kind !== 'seek') {
    dash(ctx, points, time, calm);
    tip(ctx, points[points.length - 2], points[points.length - 1]);
  }

  if (kind === 'move' && !guide.oneWay) {
    tip(ctx, points[1], points[0]);
  }

  if (guide.item) {
    ctx.globalAlpha *= 0.62;
    guide.item(ctx, x, y);
    ctx.globalAlpha /= 0.62;
  }

  if (kind === 'pull' && guide.arc && u > 0.3) {
    for (let j = 1; j < 11; j++) {
      const dot = guide.arc(j / 11);
      circle(ctx, dot[0], dot[1], 11 - j * 0.4, GREEN, 5);
    }
  }

  if (kind === 'pull' && u >= 0.74 && guide.fly) {
    guide.fly(ctx, clamp((u - 0.74) / 0.24));
  }
  // a mouse moves without pressing, a finger cannot
  const down = kind === 'rub' || (kind === 'move' ? touch : kind !== 'seek' && u > 0.1 && u < 0.74);
  return { x, y, down };
}

const HANDS = { press: pressHand, hold: holdHand, release: releaseHand, circle: circleHand };

/**
 * Shows with a ghost hand what to do, right on the thing itself, and says it in two or three words.
 * guide = { kind, points, tag, at, any, bare, oneWay, item, arc, fly }, given by the task. time = seconds since the cue came up.
 */
export function gesture(ctx, guide, time, { view, korean, calm, touch }) {
  if (!guide) return;
  const { x, y, down } = (HANDS[guide.kind] || pathHand)(ctx, guide, time, calm, touch);
  if (!guide.bare) {
    ghostHand(ctx, x, y, down, 0.92, 1);
  }
  const label = (guide.tag || TAGS[guide.kind])[korean ? 0 : 1];
  const width = textWidth(ctx, label, 32) + 40;
  const right = x + 62 + width / 2;
  const fits = right + width / 2 <= 1262 + view.ex * 0.8;
  const [tx, ty] = guide.at || [fits ? right : x - 60 - width / 2, y + 62];
  tag(ctx, label, tx, ty, view);
}

// Everything but the spots goes a little darker; each spot gets a ring. The picture itself is never covered.
export function spotlight(ctx, spots, a, t, view, calm) {
  if (!spots || !spots.length || a <= 0) return;
  const p = (q, m) => {
    if (q.w) {
      ctx.roundRect(q.x - q.w / 2 - m, q.y - q.h / 2 - m, q.w + m * 2, q.h + m * 2, 26 + m);
    } else {
      ctx.moveTo(q.x + q.r + m, q.y);
      ctx.arc(q.x, q.y, q.r + m, 0, TAU);
    }
  };

  if (view.shade) {
    view.shade(ctx, a * 0.42, spots);
  }
  const m = calm ? 4 : 4 + 5 * Math.sin(t * 6);
  for (const q of spots) {
    if (q.quiet) continue;
    ctx.globalAlpha = a;
    for (const [w, col] of [
      [14, INK],
      [7, GOLD],
    ]) {
      ctx.beginPath();
      p(q, m);
      ctx.lineWidth = w;
      ctx.strokeStyle = col;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}

export const answerMark = (ctx, x, y, r, ot, ko, s = ['정답', 'THIS ONE']) => {
  const R = lerp(r + 160, r, outCubic(ot * 5));
  circle(ctx, x, y, R, null, 17, INK);
  circle(ctx, x, y, R, null, 9, GREEN);
  if (ot > 0.12) {
    const q = outBack((ot - 0.12) * 6);
    const w = textWidth(ctx, ko ? s[0] : s[1], 34) + 36;
    const yy = y - r - 34 < 150 ? y + r - 6 : y - r - 34;
    drawAt(ctx, x, yy, q, 0, (ctx) => {
      box(ctx, -w / 2, -25, w, 50, 25, GREEN, 6);
      text(ctx, ko ? s[0] : s[1], 0, 1, 34, INK, 0);
    });
  }
};

export const doneMark = (ctx, x, y, s) =>
  drawAt(ctx, x, y, s, 0, (ctx) => {
    circle(ctx, 0, 0, 25, GREEN, 6);
    line(ctx, -11, 1, -3, 10, 8, '#fff');
    line(ctx, -3, 10, 12, -9, 8, '#fff');
  });

export const missMark = (ctx, x, y, s) =>
  drawAt(ctx, x, y, s, 0, (ctx) => {
    circle(ctx, 0, 0, 25, RED, 6);
    line(ctx, -9, -9, 9, 9, 8, '#fff');
    line(ctx, 9, -9, -9, 9, 8, '#fff');
  });
