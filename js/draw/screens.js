// Everything that is not a task: title, stage cards, last life, champion, result, board.
import { beat } from '../core/beat.js';
import { LETTERS, letterSpot } from '../core/board.js';
import { TAU, clamp, lerp, outBack, outCubic, smooth } from '../core/math.js';
import { STAGES } from '../core/plan.js';
import {
  BLUE,
  GOLD,
  GREEN,
  INK,
  IRON,
  PLATE,
  RED,
  WHITE,
  drawAt,
  box,
  circle,
  ellipse,
  fitText,
  fillAndStroke,
  glow,
  line,
  polygon,
  shadow,
  star,
  starPath,
  text,
  tube,
  textWidth,
} from './brush.js';
import { arm, hand, king, person } from './people.js';
import { bomb, heart, scissors, trophy } from './props.js';
import { BADGES, crowd, lights, place } from './stage.js';

const KIT = [null, 'cap', 'cap', 'party', 'crown', 'crown', 'crown'];

export function createScreens({ game, view, particles, lang, full }) {
  const say = (a, b) => (game.korean ? a : b);
  const dark = (ctx, a, col = '#12061f') => {
    ctx.globalAlpha = a;
    ctx.fillStyle = col;
    full(ctx);
    ctx.globalAlpha = 1;
  };

  const beam = (ctx, x, w, y1 = 690, a = 0.4) => {
    const gradient = ctx.createLinearGradient(0, -view.ey, 0, y1);
    gradient.addColorStop(0, `rgba(255,244,205,${a})`);
    gradient.addColorStop(1, 'rgba(255,240,190,.04)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.16, -view.ey - 10);
    ctx.lineTo(x + w * 0.16, -view.ey - 10);
    ctx.lineTo(x + w, y1);
    ctx.lineTo(x - w, y1);
    ctx.fill();
    ellipse(ctx, x, y1, w, w * 0.13, `rgba(255,240,190,${a * 0.7})`, 0);
  };

  function button(ctx, x, y, label, t, s = 1) {
    const q = game.calm ? 0 : Math.sin(t * 7);
    const dn = q < -0.5 ? 10 : 0;
    drawAt(ctx, x, y, s * (1 + 0.025 * q), 0, (ctx) => {
      box(ctx, -215, -40, 430, 116, 58, INK, 10);
      box(ctx, -215, -38, 430, 108, 54, '#a81f3a', 0);
      box(ctx, -215, -58 + dn, 430, 108, 54, RED, 9);
      ctx.save();
      ctx.globalAlpha *= 0.35;
      box(ctx, -184, -48 + dn, 368, 14, 7, '#fff', 0);
      ctx.restore();
      polygon(
        ctx,
        [
          [-150, -30 + dn],
          [-104, -3 + dn],
          [-150, 24 + dn],
        ],
        WHITE,
        0,
      );
      text(ctx, label, 32, -2 + dn, 60, WHITE, 0);
    });
    hand(ctx, x + (178 + 10 * q) * s, y + (48 + 10 * q) * s, q < -0.5, 0.8 * s);
  }

  function logo(ctx, x, y, s) {
    const b = game.calm ? 0 : 1 - outCubic((beat.at(game.now) / 2) % 1);
    drawAt(ctx, x, y, s * (1 + b * 0.025), -0.04, (ctx) => {
      if (game.korean) {
        text(ctx, '5초', -12, -84, 196, GOLD, 44);
        text(ctx, '클러치', 0, 82, 152, WHITE, 36);
      } else {
        text(ctx, 'FIVE SECOND', 0, -62, 88, GOLD, 24);
        text(ctx, 'CLUTCH', 0, 54, 154, WHITE, 36);
      }
      const x1 = game.korean ? 236 : 318;
      const y1 = game.korean ? -96 : -92;
      line(ctx, x1, y1, x1 + 40, y1 - 44, 12, INK);
      line(ctx, x1, y1, x1 + 40, y1 - 44, 5, WHITE);
      circle(ctx, x1 - 14, y1 + 18, 34, '#3a3150', 9);
      circle(ctx, x1 - 24, y1 + 6, 8, '#fff', 0);
      starPath(ctx, x1 + 42, y1 - 48, 20 + 6 * Math.sin(game.wall * 30), 8, 0.5, game.wall * 6);
      fillAndStroke(ctx, '#ff8a3d', 6);
    });
  }

  // The title plays the whole game in one picture: five seconds, a bomb, one wire, and the king leaning in.
  function title(ctx) {
    const t = game.wall;
    const u = t % 6.4;
    const st = 1 + (Math.floor(t / 6.4) % 5);
    const saved = u > 5;
    const k = clamp((u - 5) / 1.4);
    const n = Math.max(1, 5 - Math.floor(u));
    const X = 930;
    place(ctx, st, view);
    lights(ctx, st, t, view, game.calm);
    dark(ctx, 0.2);
    beam(ctx, X, 330, 670, 0.3);
    crowd(ctx, st, saved ? 2 : 0, t, beat.at(game.now), view);
    if (!saved) {
      king(ctx, X + 30, 262 + 8 * Math.sin(t * 2) - 14 * clamp(u / 5), 1.3 + (0.1 * u) / 5, {
        mood: u > 4 ? 'laugh' : 'smug',
        t,
        look: [-0.3, 0.8],
      });
    } else {
      king(ctx, X + 30 + k * 420, 250 - k * k * 300, 1.4 * (1 - k * 0.5), { mood: 'hurt', t, rot: k * 5 });
    }
    shadow(ctx, X, 664, 330, 30, 0.55);
    for (const [x, who, i] of [
      [X + 262, 4, 0],
      [X - 278, 1, 1],
    ]) {
      const j = saved ? Math.abs(Math.sin(t * 9 + i)) * 26 : 0;
      person(ctx, x, 500 - j, 0.92, {
        who,
        headset: true,
        mood: saved ? 'happy' : u > 3 ? 'scared' : 'ok',
        t: t + i,
        legs: j > 12 ? 'jump' : 'stand',
        look: [i ? 1 : -1, 0.3],
        arms: saved
          ? [
            [-72, -16],
            [72, -16],
          ]
          : u > 3
            ? [
              [-34, 8],
              [34, 8],
            ]
            : [
              [-54, 110],
              [54, 110],
            ],
      });
    }
    const by = 548;
    const jig = !saved && !game.calm ? Math.sin(t * 40) * u * 0.5 : 0;
    drawAt(ctx, X + 74 + jig, by, 1, 0, (ctx) => {
      const gradient = ctx.createRadialGradient(-44, -50, 10, 0, 0, 128);
      gradient.addColorStop(0, '#8d84b8');
      gradient.addColorStop(0.4, '#4a4170');
      gradient.addColorStop(1, '#1d1736');
      circle(ctx, 0, 0, 112, gradient, 11);
      ellipse(ctx, -44, -58, 24, 13, 'rgba(255,255,255,.75)', 0, -0.7);
      box(ctx, -30, -136, 60, 34, 9, IRON, 9);
      circle(ctx, 0, 8, 62, '#160d2e', 9);
      if (saved) {
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.arc(side * 24, 0, 12, Math.PI, TAU);
          fillAndStroke(ctx, null, 8, GREEN);
        }
        ctx.beginPath();
        ctx.arc(0, 12, 19, 0.1, Math.PI - 0.1);
        fillAndStroke(ctx, null, 8, GREEN);
      } else {
        text(ctx, n, 0, 10, 96 * (1 + 0.14 * (1 - clamp((u % 1) * 5))), n < 3 ? '#ff6a78' : GOLD, 0);
      }
    });
    const f = [
      [X + 74, by - 132],
      [X + 90, by - 200],
      [X - 20, by - 190],
      [X - 60, by - 120],
    ];
    tube(ctx, saved ? [f[0], [X + 86, by - 170], [X + 60, by - 186]] : f, 13, '#d9b27a');
    if (saved) {
      tube(
        ctx,
        [
          [X - 60, by - 120],
          [X - 44, by - 150],
          [X - 14, by - 160],
        ],
        13,
        '#d9b27a',
      );
    }

    if (!saved) {
      glow(ctx, X - 60, by - 116, 60, '#ffb23d', 0.7);
      star(ctx, X - 60, by - 116, 22 + 6 * Math.sin(t * 40), '#ff8a3d', 6, 8, 0.5, t * 8);
    }
    const hx = X - 118;
    const hj = saved ? Math.abs(Math.sin(t * 9)) * 30 : 0;
    person(ctx, hx, 452 - hj, 1.18, {
      mood: saved ? 'happy' : u > 3.4 ? 'scared' : 'focus',
      t,
      legs: hj > 12 ? 'jump' : 'wide',
      look: [1, -0.1],
      arms: [saved ? [-72, -20] : [-56, 100], saved ? [70, -30] : null],
    });

    if (saved) {
      scissors(ctx, hx + 170, 360 - hj, 1, -0.8, 0.5);
    } else {
      const q = u > 4.7 ? clamp((u - 4.7) * 4) : 0;
      scissors(
        ctx,
        lerp(X + 26, X + 40, q),
        lerp(by - 150, by - 178, q),
        1.05,
        -0.4,
        0.5 + 0.4 * Math.sin(t * 5) * (1 - q),
      );
      arm(ctx, hx + 56, 532, X - 74, by - 118, BLUE, '#ffcf9f', { w: 26, r: 23 });
    }
    ctx.save();
    const gradient = ctx.createLinearGradient(-view.ex, 0, 660, 0);
    gradient.addColorStop(0, 'rgba(20,8,44,.72)');
    gradient.addColorStop(1, 'rgba(20,8,44,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(-view.ex, -view.ey, 660 + view.ex, 720 + view.ey * 2);
    ctx.restore();
    logo(ctx, 335, 210, 1);
    button(ctx, 335, 470, say('시작!', 'START!'), t);
    const b = game.board[0];
    const s = say('5초 안에 하나씩! 하트는 3개!', 'FIVE SECONDS EACH. THREE LIVES!');
    if (b) {
      text(ctx, `${say('최고 기록', 'BEST')}  ${b.name || '???'}  ${b.score}`, 335, 606, 38, GOLD, 10);
    } else {
      text(ctx, s, 335, 606, fitText(ctx, s, 560, 34), WHITE, 9);
    }
    particles(ctx);
  }

  // the hero walks into the next place while its name comes in on a beat
  function stageCard(ctx, run) {
    const len = run.phaseTime + Math.max(0, run.nextAt - game.now);
    const u = outCubic(run.phaseTime / 0.24);
    const o = clamp((run.phaseTime - (len - 0.16)) / 0.16);
    const s = run.stage;
    const S = STAGES[s - 1];
    const x = lerp(-1700, 0, u) - o * o * 1900;
    const w = lang(S);
    const t = game.wall;
    dark(ctx, 0.28);
    if (s === 5) {
      beam(ctx, 640, 380, 690, 0.35);
    }
    ctx.save();
    ctx.translate(x, 0);
    polygon(
      ctx,
      [
        [-560, 150],
        [1960, 118],
        [1900, 440],
        [-620, 470],
      ],
      INK,
      0,
    );

    polygon(
      ctx,
      [
        [-560, 164],
        [1960, 132],
        [1900, 426],
        [-620, 456],
      ],
      PLATE[s - 1],
      0,
    );
    ctx.globalAlpha = 0.16;
    for (let i = 0; i < 9; i++) {
      polygon(
        ctx,
        [
          [-300 + i * 220, 160],
          [-220 + i * 220, 160],
          [-300 + i * 220, 440],
          [-380 + i * 220, 440],
        ],
        '#fff',
        0,
      );
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    ctx.save();
    ctx.translate(-x * 0.5, 0);
    drawAt(ctx, 262, 296, 1.62 * outBack(run.phaseTime * 4), -0.08, (ctx) => {
      circle(ctx, 0, 5, 88, INK, 0);
      circle(ctx, 0, 0, 86, WHITE, 10);
      BADGES[s - 1](ctx);
    });
    text(ctx, say(`${s}단계`, `STAGE ${s}`), 800, 212, 62, GOLD, 15);
    text(ctx, w, 800, 326, fitText(ctx, w, 740, 128), WHITE, 28);
    ctx.restore();

    // the road so far
    ctx.save();
    ctx.translate(x * 0.7, 0);
    const P = (i) => [210 + i * 215, 610 - (i % 2) * 34];
    for (let i = 0; i < 4; i++) {
      const a = P(i);
      const b = P(i + 1);
      line(ctx, ...a, ...b, 24, INK);
      line(ctx, ...a, ...b, 12, i + 1 < s ? GREEN : '#8c82a8');
    }

    for (let i = 0; i < 5; i++) {
      const p = P(i);
      const q = i + 1;
      circle(ctx, p[0], p[1], 36, q < s ? GREEN : q === s ? WHITE : '#5a5078', 8);
      if (q < s) {
        line(ctx, p[0] - 13, p[1] + 1, p[0] - 3, p[1] + 12, 9, '#fff');
        line(ctx, p[0] - 3, p[1] + 12, p[0] + 15, p[1] - 11, 9, '#fff');
      } else if (q === 5) {
        trophy(ctx, p[0], p[1] - 4, 0.42);
      } else {
        text(ctx, q, p[0], p[1] + 1, 38, q === s ? INK : '#cfc6e6', 0);
      }
    }
    const from = P(Math.max(0, s - 2));
    const to = P(s - 1);
    const k = s === 1 ? 1 : smooth((run.phaseTime - 0.15) / 0.6);
    const hx = lerp(from[0], to[0], k);
    const hy = lerp(from[1], to[1], k) - 112 - Math.sin(k * Math.PI) * 60;
    if (s === 1 || run.lives) {
      person(ctx, hx, hy, 0.5, {
        mood: s === 5 ? 'focus' : 'happy',
        t,
        legs: k < 1 ? t * 16 : 'stand',
        headset: !(s === 1 && run.helmets),
        acc: s === 1 && run.helmets ? 'helmet' : null,
        arms:
          k < 1
            ? [
              [-66, 20],
              [66, 20],
            ]
            : [
              [-54, 104],
              [70, -10],
            ],
      });
    }
    ctx.restore();
    if (s === 1 && run.helmets && run.phaseTime > 0.25) {
      const q = say('연습실에서는 헬멧 3개가 하트를 지켜 줘요!', 'Here three helmets protect your hearts!');
      const z = fitText(ctx, q, 900, 36);
      drawAt(ctx, 700, 500, outBack((run.phaseTime - 0.25) * 5), 0, (ctx) => {
        const W = textWidth(ctx, q, z) + 50;
        box(ctx, -W / 2, -30, W, 60, 30, WHITE, 7);
        text(ctx, q, 0, 1, z, INK, 0);
      });
    }

    if (s === 5 && run.phaseTime > 0.5) {
      drawAt(ctx, 640, 500, outBack((run.phaseTime - 0.5) * 5), 0, (ctx) => {
        const q =
          say('이제 하트 하나로 결승!', 'ONE HEART FOR THE FINAL!') +
          (run.heartsStaked ? `  +${1500 * run.heartsStaked}` : '');
        const z = 44;
        const W = textWidth(ctx, q, z) + 60;
        box(ctx, -W / 2, -36, W, 72, 36, GOLD, 8);
        text(ctx, q, 0, 1, z, INK, 0);
      });
    }

    if (o <= 0) {
      particles(ctx);
    }
  }

  // One heart left: the room goes dark, one lamp stays on, and the way back is said once.
  function lastLife(ctx, run) {
    const t = run.phaseTime;
    const wall = game.wall;
    const u = clamp(t / 0.25);
    const long = run.nextAt - game.now + t > 1.2;
    dark(ctx, 0.72 * u, '#0d0418');
    const X = 640;
    beam(ctx, X, 250, 652, 0.5 * u);
    for (let i = 0; i < 2; i++) {
      const q = clamp((t - 0.05 - i * 0.12) * 1.3);
      const x = X + (i ? 250 : -250);
      if (q < 1) {
        person(ctx, x + (i ? 60 : -60) * q, 470 + q * q * 420, 0.8, {
          mood: 'dead',
          body: false,
          rot: (i ? 1 : -1) * q * 4,
        });
      }
    }
    shadow(ctx, X, 654, 130, 20, 0.6);
    const up = clamp((t - 0.35) * 4);
    person(ctx, X, 452 + 14 * (1 - up), 1.06, {
      mood: up > 0.5 ? 'focus' : 'scared',
      t: wall,
      legs: 'wide',
      look: [0, up > 0.5 ? 0 : 1],
      arms:
        up > 0.5
          ? [
            [-60, 40],
            [60, 40],
          ]
          : [
            [-34, 60],
            [34, 60],
          ],
    });
    const b = game.calm ? 0 : Math.max(0, Math.sin(wall * 7)) ** 6;
    heart(ctx, X, 326, 1.16 * outBack(t * 4) * (1 + b * 0.12), RED);
    drawAt(ctx, X, 128, outBack(t * 4), 0, (ctx) => {
      const s = say('하트가 하나 남았다!', 'ONE HEART LEFT!');
      text(ctx, s, 0, 0, fitText(ctx, s, 900, 104), WHITE, 24);
    });

    if (long && t > 0.3) {
      const s = say(
        '불이 도화선의 하트에 닿기 전에 성공하면 하트를 되찾아요',
        'Finish before the flame reaches the heart to win one back',
      );
      const z = fitText(ctx, s, 1080, 38);
      const W = textWidth(ctx, s, z) + 56;
      drawAt(ctx, X, 226, outBack((t - 0.3) * 5), 0, (ctx) => {
        box(ctx, -W / 2, -32, W, 64, 32, '#5a0f2c', 7);
        text(ctx, s, 0, 1, z, '#ffd3dc', 0);
      });
    }
  }

  // Each king arrives in his own way: he drops in, the ground gives, his name slams down.
  function entrance(ctx, run, u) {
    const id = run.id;
    const wall = game.wall;
    const e = u * run.entrance;
    const d = clamp(e / 0.42);
    const land = e > 0.42;
    const k = e - 0.42;
    const sq = land ? 0.3 * Math.exp(-k * 9) * Math.cos(k * 32) : -0.12 * d;
    const X = 640;
    const fin = id === 'final';
    const S = fin ? 1.75 : 1.4;
    const y = land ? 372 : lerp(-260, 372, d * d);
    dark(ctx, 0.5);
    beam(ctx, X, fin ? 520 : 400, 600, fin ? 0.6 : 0.45);
    if (land) {
      const q = clamp(k * 3);
      ctx.globalAlpha = 1 - q;
      ellipse(ctx, X, 540, 180 + q * 560, 30 + q * 50, null, 16);
      ctx.globalAlpha = 1;
      for (let i = 0; i < 7; i++) {
        const a = (-Math.PI * (i + 0.5)) / 7;
        line(
          ctx,
          X + Math.cos(a) * 190,
          540 + Math.sin(a) * 30,
          X + Math.cos(a) * (200 + q * 330),
          540 + Math.sin(a) * (30 + q * 190),
          12 * (1 - q),
          '#fff3c4',
        );
      }
    }
    shadow(ctx, X, 540, 210 * (0.4 + 0.6 * d), 30, 0.6 * d);
    const kg = (x, y, s, o) =>
      king(ctx, x, y, s, { mood: land ? 'laugh' : 'charge', t: wall, sq, col: fin ? '#a52cf0' : undefined, ...o });
    if (id === 'fakes') {
      for (const q of [-2, -1, 1, 2]) {
        const v = outBack((k - 0.02 * Math.abs(q)) * 5);
        if (v > 0) {
          king(ctx, X + q * 215, 400, 0.84 * v, { flat: true, col: '#a99bc4', crown: '#d8c9a0', t: 0 });
        }
      }
    }

    if (id === 'cannon') {
      for (let i = 1; i < 4 && land; i++) {
        ctx.globalAlpha = 0.28 - i * 0.06;
        king(ctx, X - i * 90, y, S * 0.94, { mood: 'laugh', t: 0 });
        ctx.globalAlpha = 1;
      }
    }

    if (fin) {
      for (const side of [-1, 1]) {
        polygon(
          ctx,
          [
            [X + side * 90, y - 50],
            [X + side * 300, y + 160 + 12 * Math.sin(wall * 6)],
            [X + side * 170, y + 180],
            [X + side * 60, y + 130],
          ],
          '#c4173f',
          9,
        );
      }
    }
    kg(X, y, S);
    if (id === 'rally') {
      for (const side of [-1, 1]) {
        bomb(
          ctx,
          X + side * 220,
          420 - (land ? Math.abs(Math.sin(k * 9)) * 60 : 300 * (1 - d)),
          1.1,
          wall,
          side * k * 4,
        );
      }
    }

    if (id === 'beam' && land) {
      for (const side of [-1, 1]) {
        ctx.fillStyle = 'rgba(255,90,70,.5)';
        ctx.beginPath();
        ctx.moveTo(X + side * 50, y - 20);
        ctx.lineTo(X + side * 720, y + 60 + Math.sin(wall * 8) * 60);
        ctx.lineTo(X + side * 720, y + 140 + Math.sin(wall * 8) * 60);
        ctx.fill();
      }
    }

    if (land) {
      const n = lang(run.definition);
      const z = fitText(ctx, n, 860, 132);
      const v = outBack(k * 6);
      drawAt(ctx, X, 598, [v, v], -0.03, (ctx) => {
        polygon(
          ctx,
          [
            [-560, -74],
            [580, -86],
            [540, 74],
            [-580, 82],
          ],
          INK,
          0,
        );
        polygon(
          ctx,
          [
            [-545, -62],
            [562, -73],
            [524, 61],
            [-564, 69],
          ],
          fin ? '#a3203f' : '#7a2fd0',
          0,
        );
        text(ctx, n, 0, 2, z, fin ? GOLD : WHITE, 26);
        box(ctx, -250 - 80, -112, 170, 50, 12, RED, 7);
        text(ctx, say('보스', 'BOSS'), -245, -86, 34, WHITE, 0);
      });
    }
  }

  function champ(ctx, run) {
    const t = run.phaseTime;
    const wall = game.wall;
    const X = 640;
    const rise = outCubic((t - 0.2) * 1.3);
    const a = game.calm ? 0 : t * 0.3;
    dark(ctx, clamp(t * 3) * 0.45, '#1c0620');
    ctx.globalAlpha = clamp(t * 2) * 0.55;
    for (let i = 0; i < 14; i++) {
      const q = a + (i * TAU) / 14;
      ctx.fillStyle = i % 2 ? '#ffd23f' : '#ff9b3d';
      ctx.beginPath();
      ctx.moveTo(X, 330);
      ctx.lineTo(X + Math.cos(q) * 1500, 330 + Math.sin(q) * 1500);
      ctx.lineTo(X + Math.cos(q + 0.2) * 1500, 330 + Math.sin(q + 0.2) * 1500);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    glow(ctx, X, 330, 430, '#fff3b8', 0.8);
    for (const [i, x, h] of [
      [1, X - 250, 66],
      [2, X + 250, 50],
    ]) {
      const y = 720 + view.ey - h * rise;
      box(ctx, x - 120, y, 240, 400, 14, ['', '#cfd3ec', '#e59a5a'][i], 9);
      text(ctx, i + 1, x, y + 46, 64, INK, 0);
      person(ctx, x, y - 196 * 0.86 - 8 - Math.abs(Math.sin(t * 8 + i)) * 26, 0.86, {
        who: i === 1 ? 4 : 1,
        mood: 'happy',
        t: wall,
        legs: 'wide',
        arms: [
          [-72, -16],
          [72, -16],
        ],
      });
    }
    const y = 720 + view.ey - 112 * rise;
    box(ctx, X - 140, y, 280, 500, 16, GOLD, 10);
    text(ctx, '1', X, y + 62, 96, INK, 0);
    const j = Math.abs(Math.sin(t * 7)) * 20;
    person(ctx, X, y - 196 * 0.94 - 6 - j, 0.94, {
      mood: t < 0.8 ? 'cry' : 'happy',
      t: wall,
      legs: 'wide',
      acc: 'crown',
      headset: true,
      arms: [
        [-60, -76],
        [60, -76],
      ],
    });
    drawAt(ctx, X, y - 346 - j, 1.12 * outBack((t - 0.1) * 2.6), Math.sin(t * 5) * 0.06, (ctx) => trophy(ctx, 0, 0, 1));
    drawAt(ctx, X, 80 - view.ey * 0.4, outBack(t * 3), -0.03, (ctx) => {
      const s = say('챔피언!', 'CHAMPION!');
      text(ctx, s, 0, 0, fitText(ctx, s, 1000, 124), WHITE, 30);
    });

    if (t > 0.9) {
      drawAt(ctx, 1050, 210, outBack((t - 0.9) * 4), 0.06, (ctx) => {
        const s = `+${run.bonus}`;
        box(ctx, -140, -46, 280, 92, 24, RED, 9);
        text(ctx, s, 0, 2, 66, WHITE, 0);
      });
    }
    particles(ctx);
  }

  const dot = (ctx, x, y, col) => {
    starPath(ctx, x, y, 10);
    ctx.fillStyle = col;
    ctx.fill();
  };

  function rows(ctx, me, x = 712, y0 = 92) {
    const B = game.board;
    box(ctx, x, y0, 520, 560, 26, 'rgba(26,18,48,.84)', 0);
    text(ctx, 'TOP 10', x + 260, y0 + 36, 38, GOLD, 0);
    for (let i = 0; i < 10; i++) {
      const e = B[i];
      const y = y0 + 90 + i * 47;
      const on = e && e === me;
      if (on) {
        box(ctx, x + 14, y - 22, 492, 44, 12, RED, 0);
      }
      if (i < 3) {
        circle(ctx, x + 48, y, 18, [GOLD, '#d8d8e6', '#e59a5a'][i], 0);
        text(ctx, i + 1, x + 48, y + 1, 26, INK, 0);
      } else {
        text(ctx, i + 1, x + 48, y, 28, '#b9a8e8', 0);
      }
      text(
        ctx,
        e ? (e.name || '???').padEnd(3, ' ').split('').join(' ') : '· · ·',
        x + 96,
        y,
        32,
        e ? WHITE : '#6f5fa3',
        0,
        'left',
      );
      if (e) {
        for (let k = 0; k < 5; k++) {
          dot(ctx, x + 236 + k * 23, y, k < Math.min(5, e.stage || 1) ? (e.stage > 5 ? GOLD : '#8fdcff') : '#3f3163');
        }
        text(ctx, e.score, x + 494, y, 32, on ? WHITE : GOLD, 0, 'right');
      }
    }
  }

  function entry(ctx, entry, run) {
    const x = 712;
    const sh = entry.sinceRefused < 0.5 ? Math.sin(entry.sinceRefused * 60) * 12 * (1 - entry.sinceRefused * 2) : 0;
    box(ctx, x, 92, 520, 560, 26, 'rgba(26,18,48,.88)', 0);
    const h =
      entry.sinceRefused < 1.6
        ? say('다른 이름으로 해 주세요!', 'TRY ANOTHER NAME!')
        : say(`${run.place}위! 이름 세 글자를 골라요`, `RANK ${run.place}! PICK 3 LETTERS`);
    text(ctx, h, 972, 130, fitText(ctx, h, 470, 38), entry.sinceRefused < 1.6 ? '#ff8fa0' : GOLD, 0);
    for (let i = 0; i < 3; i++) {
      const X = 972 + (i - 1) * 104 + sh;
      const on = i === entry.letters.length;
      box(ctx, X - 44, 166, 88, 104, 16, on ? '#4c3a86' : '#2f2454', on ? 6 : 0, GOLD);
      text(ctx, entry.letters[i] || (on && (game.wall * 1.6) % 1 < 0.5 ? '_' : ''), X, 220, 76, WHITE, 0);
    }

    LETTERS.forEach((k, i) => {
      const [X, Y] = letterSpot(i);
      const ok = k === 'ok';
      box(ctx, X - 30, Y - 33, 60, 66, 13, ok ? GREEN : k === '<' ? '#8c82a8' : WHITE, 0);
      if (k === '<') {
        polygon(
          ctx,
          [
            [X - 16, Y],
            [X + 2, Y - 14],
            [X + 2, Y + 14],
          ],
          INK,
          0,
        );
        line(ctx, X, Y, X + 16, Y, 8, INK);
      } else {
        text(ctx, ok ? 'OK' : k, X, Y + 1, ok ? 28 : 38, INK, 0);
      }
    });
    const q = say('그냥 넘어가려면 “한 번 더!”', 'PRESS “AGAIN!” TO SKIP');
    text(ctx, q, 972, 624, fitText(ctx, q, 480, 26), '#c9bcf0', 0);
  }

  function result(ctx, run) {
    const t = game.modeTime;
    const wall = game.wall;
    const top = run.place === 1;
    const st = run.champ ? 5 : run.step.stage;
    const good = run.score > 4000 || run.champ;
    place(ctx, st, view);
    lights(ctx, st, wall, view, game.calm, top);
    dark(ctx, 0.38);
    crowd(ctx, st, top || run.champ ? 2 : 0, wall, beat.at(game.now), view);
    beam(ctx, 548, 200, 560, 0.3);
    const ti = lang(run.title);
    const n = Math.round((run.score * outCubic(t * 1.8)) / 5) * 5;
    drawAt(ctx, 362, 70, outBack(t * 4), -0.02, (ctx) => text(ctx, ti, 0, 0, fitText(ctx, ti, 640, 60), GOLD, 15));
    text(ctx, n, 362, 172, 124, WHITE, 30);
    drawAt(ctx, 206, 372, outBack((t - 0.1) * 4), -0.06, (ctx) => {
      box(ctx, -182, -122, 364, 262, 8, INK, 0);
      box(ctx, -186, -130, 364, 262, 8, WHITE, 7);
      const photo = view.photoOf(run);
      if (photo) {
        ctx.drawImage(photo, 0, 0, 560, 317, -172, -116, 336, 190);
      } else {
        box(ctx, -172, -116, 336, 190, 0, '#4a3f5e', 0);
        king(ctx, -4, -14, 0.8, { mood: 'laugh', t: wall });
      }
      const q = run.bestWord
        ? `${say('최고의 순간', 'BEST MOMENT')} +${run.bestPoints}`
        : say('기념 사진', 'SOUVENIR PHOTO');
      text(ctx, q, -4, 104, fitText(ctx, q, 330, 34), INK, 0);
    });
    const j = good ? Math.abs(Math.sin(wall * 5)) * 12 : 0;
    shadow(ctx, 548, 540, 84, 14);
    person(ctx, 548, 340 - j, 1.02 * outBack((t - 0.15) * 4), {
      mood: run.champ ? 'happy' : run.revives ? 'love' : good ? 'happy' : run.wins < 3 ? 'cry' : 'ok',
      t: wall,
      acc: KIT[run.champ ? 6 : st - 1],
      legs: 'stand',
      arms: good
        ? [
          [-70, -12],
          [70, -12],
        ]
        : [
          [-54, 108],
          [54, 108],
        ],
    });
    const chips = [
      [say('최고 연속', 'STREAK'), run.bestStreak],
      [say('완벽', 'PERFECT'), run.perfects],
      [say('보스', 'BOSSES'), `${run.bossWins}/5`],
    ];

    chips.forEach(([k, v], i) => {
      const s = `${k} ${v}`;
      const X = 130 + i * 176;
      box(ctx, X - 82, 524, 164, 40, 20, 'rgba(20,8,44,.78)', 0);
      text(ctx, s, X, 545, fitText(ctx, s, 148, 26), WHITE, 0);
    });
    button(ctx, 350, 620, say('한 번 더!', 'AGAIN!'), wall, 0.78);
    const E = game.entry;
    if (E && !E.done) {
      entry(ctx, E, run);
    } else {
      rows(ctx, run.entry);
      if (!run.place && run.ahead) {
        text(
          ctx,
          say(`순위권까지 ${run.ahead.score - run.score + 5}점`, `${run.ahead.score - run.score + 5} TO THE BOARD`),
          972,
          676,
          28,
          WHITE,
          8,
        );
      }
    }

    if (run.wasBest && t > 0.5) {
      drawAt(ctx, 604, 232, outBack((t - 0.5) * 4), 0.12, (ctx) => {
        box(ctx, -96, -26, 192, 52, 14, GREEN, 7);
        text(ctx, say('신기록!', 'NEW BEST!'), 0, 1, 32, INK, 0);
      });
    }
    particles(ctx);
  }

  function boardOnly(ctx) {
    const t = game.wall;
    place(ctx, 5, view);
    lights(ctx, 5, t, view, game.calm);
    dark(ctx, 0.3);
    crowd(ctx, 5, 0, t, beat.at(game.now), view);
    logo(ctx, 335, 210, 0.92);
    rows(ctx, null);
    button(ctx, 335, 470, say('도전!', 'PLAY!'), t);
    const s = game.board.length
      ? say('이 기록 깰 수 있어요?', 'CAN YOU BEAT THIS?')
      : say('첫 기록의 주인공은?', 'BE THE FIRST!');
    text(ctx, s, 335, 606, 38, WHITE, 10);
    particles(ctx);
  }

  function demo(ctx, p) {
    hand(ctx, p.x, p.y, p.contact);
    const q = game.calm ? 1 : 1 + 0.04 * Math.sin(game.wall * 6);
    const y = 604 + view.ey * 0.3;
    drawAt(ctx, 640, y, q, 0, (ctx) => {
      box(ctx, -300, -44, 600, 88, 44, RED, 9);
      text(ctx, say('눌러서 도전!', 'PRESS TO PLAY!'), 0, 1, 56, WHITE, 0);
    });

    drawAt(ctx, Math.min(1160 + view.ex * 0.8, game.demoEdge - 80), 170, 1, 0.1, (ctx) => {
      box(ctx, -72, -28, 144, 56, 12, INK, 0);
      text(ctx, 'DEMO', 0, 1, 38, GOLD, 0);
    });
  }

  return { title, stageCard, lastLife, entrance, champ, result, boardOnly, demo };
}
