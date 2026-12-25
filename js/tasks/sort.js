import { CX, clamp, lerp, outBack } from '../core/math.js';
import {
  GOLD,
  GREEN,
  INK,
  drawAt,
  box,
  circle,
  curve,
  ellipse,
  fillAndStroke,
  line,
  metal,
  polygon,
  shadow,
  text,
} from '../draw/brush.js';
import { doneMark } from '../draw/hints.js';
import { person } from '../draw/people.js';
import { FOOD, bomb, puffs } from '../draw/props.js';

// ---------------------------------------------------------------- food to the mouth, bombs to the chest. Drag the thing, or just press the side.
function sort(game) {
  const count = Math.min(5, 3 + Math.floor(game.level / 3));
  const cards = [];
  for (let i = 0; i < count; i++) {
    cards.push({ good: game.random() < 0.5, k: Math.floor(game.random() * 3) });
  }

  if (cards.every((q) => q.good === cards[0].good)) {
    cards[1].good = !cards[0].good;
  }
  const side = game.random() < 0.5 ? 1 : -1;
  const who = Math.floor(game.random() * 12);
  const SIDE_X = 372;
  const task = {
    limit: 2.6 + count * 0.95,
    comfortable: count * 1.05,
    paceEffect: 0.7,
    par: count * 0.5,
    cards,
    total: count,
    current: 0,
    side,
    dx: 0,
    dy: 0,
    from: null,
    flown: [],
    hot: 0,
    cameraTarget: [CX, 420],
    want() {
      return cards[Math.min(task.current, count - 1)].good ? side : -side;
    },
    lateText: ['시간이 다 됐어요. 음식은 입에, 폭탄은 상자에!', 'Too slow. Food to the mouth, bombs to the box!'],
    highlights() {
      return [
        { x: CX, y: 420, r: 96 },
        { x: CX + side * SIDE_X, y: 400, r: 130, quiet: true },
        { x: CX - side * SIDE_X, y: 440, r: 130, quiet: true },
      ];
    },

    guide() {
      const d = task.want();
      return {
        kind: 'drag',
        points: [
          [CX, 440],
          [CX + d * (SIDE_X - 66), 440],
        ],
        item: (ctx, x, y) => thing(ctx, cards[Math.min(task.current, count - 1)], x, y - 20, 1.1, game.wall),
      };
    },

    cursor(x) {
      return task.from != null ? 'grabbing' : Math.abs(x - CX) > 230 ? 'press' : 'grab';
    },

    down(x, y, time) {
      if (Math.abs(x - CX) > 230 && y > 150) return task.throw(Math.sign(x - CX), time);
      task.from = [x, y];
      task.dx = task.dy = 0;
      game.sound.press();
    },

    move(x, y, time) {
      task.hot = Math.abs(x - CX) > 230 ? Math.sign(x - CX) : 0;
      if (task.from == null || !game.pointer.down) return;
      task.dx = x - task.from[0];
      task.dy = clamp(y - task.from[1], -90, 90);
      if (Math.abs(task.dx) > 150) {
        task.throw(Math.sign(task.dx), time);
      }
    },

    up(x, y, time) {
      if (task.from != null && Math.abs(task.dx) > 44) {
        task.throw(Math.sign(task.dx), time);
      }
      task.from = null;
      task.dx = task.dy = 0;
    },

    letGo() {
      task.from = null;
      task.dx = task.dy = 0;
    },

    throw(toSide, t) {
      if (game.result) return;
      const card = cards[task.current];
      const right = toSide === task.want();
      if (!right && t < 0) {
        task.letGo();
        return;
      }
      game.begin();
      task.flown.push({ ...card, d: toSide, x: task.dx, y: task.dy, t: game.wall });
      task.from = null;
      task.dx = task.dy = 0;
      if (!right) {
        task.bad = card;
        task.badD = toSide;
        game.sound.wrong();
        if (!card.good) {
          game.sound.boom();
          game.effects.boom(CX + toSide * SIDE_X, 400);
          game.shake(0.4);
        }
        return game.fail(
          'wrong',
          card.good
            ? ['음식을 상자에 넣었어요. 음식은 입으로!', 'You put food in the bomb box. It goes in the mouth!']
            : ['폭탄을 먹였어요. 폭탄은 상자로!', 'You fed a bomb. Bombs go in the box!'],
        );
      }
      game.sound.flick(task.current);
      game.effects.ring(CX + toSide * SIDE_X, 420, card.good ? GREEN : GOLD);
      game.zoomIn(0.16);
      if (card.good) {
        task.ate = game.wall;
      } else {
        task.shut = game.wall;
      }
      if (++task.current === count) {
        game.effects.confetti(CX, 360, 40);
        return game.win(game.speed());
      }
    },

    draw(ctx, time, result, since) {
      // a conveyor belt from the back to the front
      const wall = game.wall;
      const win = result === 'win';
      const lose = result === 'fail';
      const mouthX = CX + side * SIDE_X;
      const boxX = CX - side * SIDE_X;
      const fed = lose && task.bad && !task.bad.good;
      const cry = lose && !fed;

      // the hero feeds the belt from behind the hatch
      ctx.beginPath();
      ctx.moveTo(560, 330);
      ctx.lineTo(720, 330);
      ctx.lineTo(800, 662);
      ctx.lineTo(480, 662);
      ctx.closePath();
      fillAndStroke(ctx, '#4a4168', 9);
      for (let i = 0; i < 7; i++) {
        const u = ((i / 7 + (result ? 0 : wall * 0.12)) % 1) ** 1.4;
        const y = lerp(332, 660, u);
        const h = lerp(76, 156, u);
        line(ctx, CX - h, y, CX + h, y, 6, '#6a5f96');
      }
      for (const side of [-1, 1]) {
        curve(
          ctx,
          [
            [CX + side * 80, 330],
            [CX + side * 160, 662],
          ],
          15,
          INK,
        );
      }
      for (const side of [-1, 1]) {
        curve(
          ctx,
          [
            [CX + side * 80, 330],
            [CX + side * 160, 662],
          ],
          6,
          '#c9cee6',
        );
      }
      box(ctx, 530, 236, 220, 104, 22, '#e2574a', 9);
      box(ctx, 560, 262, 160, 78, 14, '#2a1230', 7);
      {
        if (!result) {
          person(ctx, CX, 206, 0.74, {
            mood: 'focus',
            t: wall,
            look: [clamp(task.dx / 80, -1, 1), 1],
            arms: [
              [-70, 62],
              [70, 62],
            ],
          });
        }
        box(ctx, 530, 262, 220, 78, 18, '#e2574a', 9);
        box(ctx, 552, 292, 176, 48, 10, '#2a1230', 6);
      }

      // the mouth
      const eat = task.ate && wall - task.ate < 0.55;
      const eaterScale = 1.72;
      shadow(ctx, mouthX, 676, 140, 20, 0.5);
      if (fed) {
        person(ctx, mouthX, 380, eaterScale, {
          who,
          headset: false,
          mood: 'soot',
          t: since + 1,
          legs: 'stand',
          arms: [
            [-60, 112],
            [60, 112],
          ],
        });
        for (let i = 0; i < 2; i++) {
          puffs(ctx, mouthX + (i ? 34 : -34), 270 - since * 60 - i * 26, 26 + i * 6, '#6b5f80', since, 5, i);
        }
      } else {
        person(ctx, mouthX, 380 - (win ? Math.abs(Math.sin(since * 9)) * 26 : 0), eaterScale, {
          who,
          headset: false,
          mood: cry ? 'cry' : win ? 'love' : eat ? 'munch' : 'eat',
          t: wall,
          look: [-side, 0.2],
          legs: 'stand',
          sq: eat ? 0.05 * Math.sin((wall - task.ate) * 26) : task.hot === side ? -0.03 : 0,
          arms: win
            ? [
              [-70, -16],
              [70, -16],
            ]
            : [
              [-62, 112],
              [62, 112],
            ],
        });
      }
      if (!result && (task.hot === side || time < 0)) {
        circle(ctx, mouthX, 430, 84, null, 7, '#fff');
      }

      // the chest
      const shutting = task.shut && wall - task.shut < 0.4;
      const lid = shutting ? 1 - Math.sin(clamp((wall - task.shut) * 4) * Math.PI) : 0;
      shadow(ctx, boxX, 676, 150, 20, 0.5);
      drawAt(ctx, boxX, 0, shutting ? [1.05, 0.97] : task.hot === -side && !result ? 1.03 : 1, 0, (ctx) => {
        if (task.hot === -side && !result) {
          ctx.translate(0, -14);
        }
        drawAt(ctx, -112, 470, 1, lid > 0.5 ? 0 : -0.55, (ctx) => {
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(224, 0);
          ctx.lineTo(224, -30);
          ctx.quadraticCurveTo(112, -104, 0, -30);
          ctx.closePath();
          ctx.fillStyle = metal(ctx, 0, -90, 0, 0, '#5b628f');
          ctx.fill();
          fillAndStroke(ctx, null, 9);
        });
        ellipse(ctx, 0, 474, 110, 24, '#120a24', 7);
        ctx.beginPath();
        ctx.roundRect(-118, 474, 236, 190, 18);
        ctx.fillStyle = metal(ctx, -118, 474, 60, 664, '#5b628f');
        ctx.fill();
        fillAndStroke(ctx, null, 10);
        box(ctx, -118, 486, 236, 26, 6, '#ffd23f', 6);
        for (let i = 0; i < 7; i++) {
          polygon(
            ctx,
            [
              [-104 + i * 34, 511],
              [-90 + i * 34, 511],
              [-78 + i * 34, 488],
              [-92 + i * 34, 488],
            ],
            INK,
            0,
          );
        }
        bomb(ctx, -4, 590, 0.92, 0);
        if (cry && task.bad) {
          thing(ctx, task.bad, 0, 448 - Math.abs(Math.sin(since * 7)) * 20, 1, wall);
        }
      });
      for (const s of [-1, 1]) {
        const q = 190 + 9 * Math.sin(wall * 7);
        if (!result && task.from == null) {
          polygon(
            ctx,
            [
              [CX + s * (q + 34), 440],
              [CX + s * q, 410],
              [CX + s * q, 470],
            ],
            s === side ? '#7dffb0' : '#ffd23f',
            7,
          );
        }
      }
      const label = (x, s, col, y) => {
        const W = Math.max(150, s.length * (game.korean ? 32 : 19) + 34);
        box(ctx, x - W / 2, y, W, 50, 14, col, 7);
        text(ctx, s, x, y + 26, 32, INK, 0);
      };
      label(mouthX, game.korean ? '음식' : 'FOOD', '#7dffb0', 186);
      label(boxX, game.korean ? '폭탄' : 'BOMBS', GOLD, 316);
      if (!result) {
        for (let j = Math.min(count - 1, task.current + 1); j > task.current; j--) {
          thing(ctx, cards[j], CX, 300, 0.62, wall);
        }
        const pop = task.flown.length ? outBack((wall - task.flown[task.flown.length - 1].t) * 6) : 1;
        shadow(ctx, CX + task.dx, 540, 84, 18, 0.5);
        thing(
          ctx,
          cards[task.current],
          CX + task.dx,
          420 + task.dy + (task.from ? -12 : 5 * Math.sin(wall * 4)),
          lerp(0.7, 1.5, pop) * (task.from ? 1.06 : 1),
          wall,
          task.dx * 0.0016,
        );
      }
      for (const flying of task.flown) {
        const u = (wall - flying.t) / 0.24;
        if (u < 1) {
          thing(
            ctx,
            flying,
            lerp(CX + flying.x, CX + flying.d * SIDE_X, u),
            lerp(420 + flying.y, 440, u) - Math.sin(u * 3) * 90,
            1.45 - u * 0.7,
            wall,
            flying.d * u * 4,
          );
        }
      }
      for (let i = 0; i < count; i++) {
        if (i < task.current) {
          doneMark(ctx, CX + (i - (count - 1) / 2) * 46, 636, 0.72);
        } else {
          circle(ctx, CX + (i - (count - 1) / 2) * 46, 636, 12, '#2a1f48', 5);
        }
      }
      if (result) {
        const j = win ? Math.abs(Math.sin(since * 9)) * 30 : 0;
        person(ctx, CX, 430 - j, 1.1, {
          mood: win ? 'happy' : 'shock',
          t: wall,
          legs: j > 14 ? 'jump' : 'stand',
          arms: win
            ? [
              [-70, -20],
              [70, -20],
            ]
            : [
              [-34, 6],
              [34, 6],
            ],
          hands: ['open', 'open'],
        });
      }
    },
  };
  return task;
}

// card.k = which of three foods or bombs
const thing = (ctx, card, x, y, scale, time, turn = 0) =>
  card.good ? FOOD[card.k](ctx, x, y, scale, turn) : bomb(ctx, x, y + 6, scale * [1, 0.92, 1.08][card.k], time, turn);

export const sortTask = {
  make: sort,
  ko: '골라 넣어!',
  en: 'SORT!',
  fromStage: 2,
  line: ['음식은 입으로, 폭탄은 상자로 끌어 넣어!', 'Drag food into the mouth and bombs into the bomb box!'],
  variants: {},
};
