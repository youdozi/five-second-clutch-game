import { clamp, nearest, outBack } from '../core/math.js';
import {
  BLUE,
  GOLD,
  GREEN,
  INK,
  SHAPES,
  VIOLET,
  WHITE,
  drawAt,
  box,
  circle,
  darker,
  ellipse,
  glow,
  line,
  lighter,
  polygon,
  shadow,
  shape,
  text,
} from '../draw/brush.js';
import { answerMark, missMark } from '../draw/hints.js';
import { arm, person } from '../draw/people.js';
import { puffs } from '../draw/props.js';

// ---------------------------------------------------------------- watch, then press the same.  back: the other way round
function copy(game) {
  const variant = game.variant;
  const count = Math.max(3, (game.level < 2 ? 3 : game.level < 6 ? 4 : 5) - (variant && game.level > 3 ? 1 : 0));
  const seq = [];
  for (let i = 0; i < count; i++) {
    let p;
    do {
      p = Math.floor(game.random() * 4);
    } while (p === seq[i - 1]);
    seq.push(p);
  }
  const want = variant ? seq.slice().reverse() : seq;
  const dt = Math.max(0.27, 0.46 / Math.pow(game.pace, 0.7));
  const ready = count * dt + 0.12;
  const PAD = 196;
  const PAD_GAP = 18;
  const MACHINE_X = 668;
  const MACHINE_Y = 408;
  const home = [0, 1, 2, 3].map((i) => [
    MACHINE_X + ((i % 2 ? 1 : -1) * (PAD + PAD_GAP)) / 2,
    MACHINE_Y + ((i > 1 ? 1 : -1) * (PAD + PAD_GAP)) / 2,
  ]);
  const friend = 1 + Math.floor(game.random() * 10);
  const showExample = game.firstTime || game.opening;
  const task = {
    seq,
    want,
    total: count,
    ready,
    step: 0,
    litPad: -1,
    sinceLit: 9,
    lastPlayed: -1,
    bad: -1,
    eyes: 0,
    hot: -1,
    fixedLimit: ready + (1.6 + count * 0.82) / Math.pow(game.pace, 0.42),
    par: ready + count * 0.24,
    get cameraTarget() {
      return task.bad >= 0 ? home[task.bad] : [MACHINE_X, MACHINE_Y];
    },
    lateText: () => [
      `시간이 다 됐어요. ${SHAPES[want[task.step]].ko} 차례였어요!`,
      `Too slow. The ${SHAPES[want[task.step]].en} was next!`,
    ],

    phrase() {
      if (game.result || task.t < 0 || task.t === undefined) return null;
      return task.t < ready && !task.step
        ? {
          kind: 'watch',
          ko: '잘 봐!',
          en: 'WATCH!',
          line: ['불이 켜지는 순서를 기억해!', 'Remember the order they light up!'],
        }
        : variant
          ? {
            kind: 'back',
            ko: '거꾸로 눌러!',
            en: 'NOW BACKWARDS!',
            line: ['마지막에 켜진 것부터 거꾸로 눌러!', 'Press them from the last one to the first!'],
          }
          : {
            kind: 'go',
            ko: '이제 눌러!',
            en: 'NOW PRESS!',
            line: ['방금 켜진 순서대로 눌러!', 'Press them in the same order!'],
          };
    },

    highlights() {
      return [
        { x: MACHINE_X, y: MACHINE_Y, w: PAD * 2 + PAD_GAP + 20, h: PAD * 2 + PAD_GAP + 20 },
        ...(showExample ? [{ x: 1142, y: 412, w: 196, h: 372, quiet: true }] : []),
      ];
    },

    guide(time) {
      if (time > 0) {
        if (time < ready || !game.opening) return null;
        return { kind: 'press', points: [[home[want[task.step]][0], home[want[task.step]][1] + 40]] };
      }
      return {
        kind: 'press',
        any: true,
        bare: true,
        points: [
          [1094, 558],
          [1190, 558],
        ],
        tag: variant ? ['거꾸로 누르기', 'REVERSE ORDER'] : ['같은 순서로 누르기', 'SAME ORDER'],
        at: [1130, 630],
      };
    },

    cursor() {
      return task.t >= ready && task.hot >= 0 ? 'press' : 'ring';
    },
    pos: (i) => home[i],
    over(x, y) {
      return nearest(
        home.map((p) => ({ x: p[0], y: p[1], w: PAD, h: PAD })),
        x,
        y,
      );
    },

    move(x, y) {
      task.hot = task.over(x, y);
    },

    update(time, d) {
      task.t = time;
      task.sinceLit += d;
      task.eyes = Math.max(0, task.eyes - d * 4);
      const i = Math.floor(time / dt);
      if (time >= 0 && i < count && i > task.lastPlayed && !task.step) {
        task.lastPlayed = i;
        task.litPad = seq[i];
        task.sinceLit = 0;
        game.sound.pad(seq[i]);
      }
    },

    down(x, y, time) {
      const pad = task.over(x, y);
      task.hot = pad;
      if (pad < 0) return;
      if (time < ready - 0.1 && !task.step) {
        task.eyes = 1;
        return;
      }
      if (pad !== want[task.step]) {
        task.bad = pad;
        game.sound.wrong();
        game.sound.boom();
        game.effects.puff(...home[pad], 10, '#5a5170');
        game.fail('wrong', [
          `${SHAPES[pad].ko}를 눌렀어요. ${SHAPES[want[task.step]].ko} 차례였어요!`.replace('십자를', '십자를'),
          `You pressed the ${SHAPES[pad].en}. The ${SHAPES[want[task.step]].en} was next!`,
        ]);
        return;
      }
      task.litPad = pad;
      task.sinceLit = 0;
      task.step++;
      game.sound.pad(pad);
      game.effects.ring(...home[pad], SHAPES[pad].c);
      game.zoomIn(0.12);
      if (task.step === count) {
        game.effects.confetti(MACHINE_X, MACHINE_Y, 40);
        game.win(game.speed());
      }
    },

    draw(ctx, time, result, since) {
      const watch = time < ready && !task.step && !result;
      const wall = game.wall;
      const win = result === 'win';
      const lose = result === 'fail';
      const litSpot = task.litPad >= 0 && task.sinceLit < 0.3 ? home[task.litPad] : null;

      // the big drum machine
      shadow(ctx, MACHINE_X, 664, 330, 26, 0.5);
      for (const side of [-1, 1]) {
        box(ctx, MACHINE_X + side * 300 - 62, 208, 124, 424, 20, '#4b2f86', 9);
        for (const y of [296, 420, 544]) {
          const p = litSpot || win ? 1 + 0.1 * Math.sin(wall * 40) : 1;
          circle(ctx, MACHINE_X + side * 300, y, 46 * p, '#2a1b52', 7);
          circle(ctx, MACHINE_X + side * 300, y, 26 * p, '#6a51b0', 5);
          circle(ctx, MACHINE_X + side * 300, y, 9, INK, 0);
        }
      }
      box(ctx, MACHINE_X - 246, 174, 492, 476, 34, '#6a45c4', 10);
      box(ctx, MACHINE_X - 224, 192, 448, 440, 24, '#21123f', 7);
      for (let i = 0; i < 4; i++) {
        const spot = home[i];
        const on = task.litPad === i ? clamp(1 - task.sinceLit / 0.3) : 0;
        const all = win ? 0.5 + 0.5 * Math.sin(since * 12 + i * 1.6) : 0;
        const light = Math.max(on, all);
        const hot = task.hot === i && !watch && !result;
        const pressed = light * 7;
        const dead = lose && since > 0.05;
        drawAt(ctx, spot[0], spot[1], 1 + light * 0.03, 0, (ctx) => {
          box(ctx, -PAD / 2, -PAD / 2 + 12, PAD, PAD - 4, 30, darker(SHAPES[i].c, 0.5), 8);
          box(
            ctx,
            -PAD / 2,
            -PAD / 2 + pressed,
            PAD,
            PAD - 10,
            30,
            dead
              ? mix2(SHAPES[i].c)
              : light
                ? lighter(SHAPES[i].c, 0.25 + light * 0.5)
                : watch
                  ? darker(SHAPES[i].c, 0.32)
                  : SHAPES[i].c,
            hot ? 11 : 8,
            hot ? '#ffffff' : INK,
          );
          ctx.translate(0, pressed - 4);
          shape(ctx, SHAPES[i].s, 0, 0, 52, SHAPES[i].s === 'star' ? '#8a5ad8' : WHITE, 7);
          if (task.bad === i) {
            missMark(ctx, 0, 0, 2.2 * outBack(since * 7));
          }
        });
        if (light > 0.1) {
          glow(ctx, spot[0], spot[1], 170, SHAPES[i].c === WHITE ? '#ffffff' : SHAPES[i].c, light * 0.5);
        }
      }

      // a worked example, so nobody has to guess which order is meant
      if (time < 0 && !result && showExample) {
        const two = seq.slice(0, 2);
        const pr = variant ? two.slice().reverse() : two;
        const u = (wall * 1.1) % 1;
        const boardX = 1142;
        box(ctx, boardX - 98, 226, 196, 372, 24, '#fff8ea', 8);
        text(ctx, game.korean ? '예시' : 'EXAMPLE', boardX, 256, 30, VIOLET, 0);
        [
          [game.korean ? '불빛' : 'LIGHTS', two],
          [game.korean ? '누르기' : 'PRESS', pr],
        ].forEach(([s, l], k) => {
          const y = 296 + k * 160;
          text(ctx, s, boardX, y, 30, INK, 0);
          l.forEach((p, i) => {
            const x = boardX + (i ? 48 : -48);
            const on = Math.floor(u * 4) === k * 2 + i;
            box(ctx, x - 34, y + 26, 68, 68, 14, on ? lighter(SHAPES[p].c, 0.45) : SHAPES[p].c, 6);
            shape(ctx, SHAPES[p].s, x, y + 60, 20, SHAPES[p].s === 'star' ? '#8a5ad8' : WHITE, 4);
          });
          polygon(
            ctx,
            [
              [boardX - 7, y + 48],
              [boardX + 9, y + 60],
              [boardX - 7, y + 72],
            ],
            INK,
            0,
          );
        });
        line(ctx, boardX - 78, 426, boardX + 78, 426, 4, '#d9cdb8');
      }
      if (lose) {
        answerMark(ctx, ...home[want[task.step]], 84, since, game.korean);
        for (let i = 0; i < 3; i++) {
          puffs(ctx, MACHINE_X - 260 + i * 260, 190 - since * 60 - i * 9, 34 + i * 6, '#6b5f80', since + i, 6, i);
        }
      }
      for (let i = 0; i < count; i++) {
        const x = MACHINE_X + (i - (count - 1) / 2) * 44;
        const k = variant && !watch ? count - 1 - i : i;
        const on = watch ? i <= task.lastPlayed : k < task.step;
        const nx = !watch && k === task.step && !result;
        circle(ctx, x, 654, on ? 14 : nx ? 15 : 10, on ? (watch ? '#ffffff' : GREEN) : nx ? GOLD : '#3a2a68', 5);
      }
      const sway = Math.sin(wall * 6) * 0.05;
      const heroX = 156;
      const heroY = 432;
      const heroScale = 1.35;
      const friendX = 1140;
      shadow(ctx, heroX, 684, 100, 16);
      shadow(ctx, friendX, 684, 100, 16);
      if (win) {
        for (const [x, who, k] of [
          [heroX, null, 0],
          [friendX, friend, 1.5],
        ]) {
          person(ctx, x, heroY - Math.abs(Math.sin(since * 10 + k)) * 36, heroScale, {
            who,
            mood: 'happy',
            t: wall,
            legs: 'wide',
            rot: Math.sin(since * 10 + k) * 0.14,
            arms: [
              [-70, Math.sin(since * 10 + k) * 40 - 6],
              [70, -Math.sin(since * 10 + k) * 40 - 6],
            ],
          });
        }
        return;
      }
      const lk = litSpot
        ? [clamp((litSpot[0] - friendX) / 300, -1, 1), clamp((litSpot[1] - 420) / 160, -1, 1)]
        : [-0.8, 0];
      if (time >= 0 || result || !showExample) {
        person(ctx, friendX, heroY, heroScale, {
          who: friend,
          headset: false,
          mood: lose ? 'shock' : watch ? 'happy' : 'ok',
          look: lk,
          t: wall,
          legs: 'stand',
          rot: sway,
          arms:
            watch && litSpot
              ? [
                [(MACHINE_X + 200 - friendX) / heroScale, (litSpot[1] - heroY) / heroScale],
                [52, 108],
              ]
              : [
                [-54, 108],
                [54, 108],
              ],
          hands: ['open', 'fist'],
        });
      }
      const tap = !watch && litSpot && !lose;
      const a = tap ? [litSpot[0] - 76, litSpot[1] + 30] : [heroX + 120, heroY + 120];
      if (lose) {
        person(ctx, heroX, heroY + 6, heroScale, {
          mood: 'zap',
          t: since,
          legs: 'wide',
          arms: [
            [-76, 20],
            [76, 20],
          ],
          rot: Math.sin(since * 50) * 0.04 * Math.exp(-since * 2),
        });
        return;
      }
      person(ctx, heroX, heroY, heroScale, {
        mood: watch ? 'ok' : 'focus',
        look: litSpot ? [1, clamp((litSpot[1] - 420) / 160, -1, 1)] : [1, 0],
        t: wall,
        legs: 'stand',
        rot: watch ? sway : 0,
        arms: [[-54, 108], tap ? null : [54, 108]],
      });
      if (tap) {
        arm(ctx, heroX + 41 * heroScale, heroY + 64 * heroScale, a[0], a[1], BLUE, '#ffcf9f', { w: 28, r: 24 });
      }
      if (task.eyes) {
        drawAt(ctx, heroX + 90, heroY - 96, 1 + task.eyes * 0.3, 0, (ctx) => {
          ellipse(ctx, 0, 0, 44, 27, '#fff', 7);
          circle(ctx, 6, 0, 15, BLUE, 5);
          circle(ctx, 6, 0, 6, INK, 0);
        });
      }
    },
  };
  return task;
}

const mix2 = (ctx) => darker(ctx, 0.55);

export const copyTask = {
  make: copy,
  ko: '따라 해!',
  en: 'COPY!',
  fromStage: 1,
  line: ['불이 켜지는 순서를 보고 똑같이 눌러!', 'Watch the lights, then press them in the same order!'],
  variants: {
    back: {
      fromStage: 2,
      ko: '거꾸로 눌러!',
      en: 'BACKWARDS!',
      line: [
        '불이 켜지는 순서를 보고, 마지막 불부터 차례로 눌러!',
        'Watch the lights, then press them in reverse order!',
      ],
    },
  },
};
