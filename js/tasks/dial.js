import { crankCore } from '../core/controls.js';
import { TAU, clamp, smooth, wrap } from '../core/math.js';
import {
  BLUE,
  GOLD,
  GREEN,
  IRON,
  RED,
  drawAt,
  box,
  circle,
  fillAndStroke,
  glow,
  line,
  metal,
  polygon,
  shadow,
} from '../draw/brush.js';
import { doneMark, answerMark } from '../draw/hints.js';
import { arm, person } from '../draw/people.js';
import { rivets, trophy } from '../draw/props.js';

export function dial(game) {
  const count = game.level < 7 ? 2 : 3;
  const tol = Math.max(0.24, 0.36 - game.level * 0.012);
  const DIAL_X = 700;
  const DIAL_Y = 410;
  const crank = crankCore(game, DIAL_X, DIAL_Y, 1);
  const marks = [];
  const dir = game.random() < 0.5 ? -1 : 1;
  crank.angle = -Math.PI / 2;
  let a = crank.angle;
  for (let i = 0; i < count; i++) {
    a += (i % 2 ? -1 : 1) * dir * (1.1 + game.random() * 0.9);
    marks.push(a);
  }

  const task = {
    line: [
      `다이얼을 돌려 흰 바늘을 초록 칸에 ${count < 3 ? '두' : '세'} 번 맞춰!`,
      `Turn the white arrow into the green zone. Do it ${count < 3 ? 'twice' : '3 times'}!`,
    ],
    limit: 3.2 + count * 1.35,
    comfortable: count * 1.45,
    paceEffect: 0.7,
    par: count * 0.75,
    crank: crank,
    marks,
    current: 0,
    dwell: 0,
    tol,
    hold: 0.16,
    dialX: DIAL_X,
    dialY: DIAL_Y,
    cameraTarget: [DIAL_X, DIAL_Y],
    lateText: ['바늘이 초록 칸에 못 갔어요. 더 돌리세요!', 'The arrow never reached the green. Keep turning!'],
    off() {
      return wrap(marks[Math.min(task.current, count - 1)] - crank.angle);
    },

    cursor() {
      return game.pointer.down ? 'grabbing' : 'grab';
    },

    down() {
      task.touch = 1;
      game.sound.press();
    },

    highlights() {
      return [{ x: DIAL_X, y: DIAL_Y, r: 236 }];
    },

    guide() {
      const o = task.off();
      const p = [];
      for (let i = 0; i <= 14; i++) {
        const q = crank.angle + (o * i) / 14;
        p.push([DIAL_X + Math.cos(q) * 118, DIAL_Y + Math.sin(q) * 118]);
      }
      return { kind: 'drag', points: p, tag: ['끌어서 돌리기', 'DRAG TO TURN'] };
    },

    move(x, y, time, lastX, lastY) {
      if (!game.result && game.pointer.down) {
        const outside = Math.abs(task.off()) >= tol;
        crank.move(x, y, lastX, lastY);
        if (outside && game.late) {
          task.dwell = Math.max(task.dwell, game.late);
        }
        if (time < 0 && Math.abs(crank.turned) > 0.3) {
          game.begin();
        }
      }
    },

    update(time, dt) {
      if (game.result || time < 0) return;
      if (Math.abs(task.off()) < tol) {
        task.dwell += dt;
        if (task.dwell > task.hold) {
          task.dwell = 0;
          game.sound.clang();
          game.zoomIn(0.35);
          const m = marks[task.current];
          game.effects.spark(DIAL_X + Math.cos(m) * 230, DIAL_Y + Math.sin(m) * 230, 16, GOLD);
          if (++task.current === count) {
            game.sound.power();
            game.effects.confetti(DIAL_X, DIAL_Y, 50);
            game.win(game.speed());
          }
        }
      } else {
        task.dwell = 0;
      }
    },

    draw(ctx, time, result, since) {
      const wall = game.wall;
      const win = result === 'win';
      const doorOpen = win ? smooth(since * 2.4) : 0;
      const shown = Math.min(task.current, count - 1);
      shadow(ctx, DIAL_X, 672, 360, 28, 0.55);
      box(ctx, DIAL_X - 324, 146, 648, 516, 34, '#4c4f78', 11);
      box(ctx, DIAL_X - 290, 172, 580, 464, 22, '#14102c', 8);
      if (win) {
        glow(ctx, DIAL_X, 420, 330, GOLD, 0.6);
        for (let i = 0; i < 7; i++) {
          trophy(ctx, DIAL_X - 190 + (i % 4) * 126 + (i > 3 ? 60 : 0), 540 - Math.floor(i / 4) * 130, 1);
        }
      }
      drawAt(ctx, DIAL_X - 284 * doorOpen, 0, [1 - doorOpen * 0.84, 1], 0, (ctx) => {
        ctx.beginPath();
        ctx.roundRect(-284, 178, 568, 452, 20);
        ctx.fillStyle = metal(ctx, -284, 178, 284, 630, '#8a90b8');
        ctx.fill();
        fillAndStroke(ctx, null, 9);
        rivets(
          ctx,
          [
            [-258, 204],
            [258, 204],
            [-258, 604],
            [258, 604],
          ],
          11,
        );
        circle(ctx, 0, DIAL_Y, 222, '#2c2850', 10);
        for (let i = 0; i < 36; i++) {
          const b = (i * TAU) / 36;
          line(
            ctx,
            Math.cos(b) * 192,
            DIAL_Y + Math.sin(b) * 192,
            Math.cos(b) * (i % 3 ? 206 : 212),
            DIAL_Y + Math.sin(b) * (i % 3 ? 206 : 212),
            i % 3 ? 4 : 7,
            '#cfd3ec',
          );
        }
        if (!win) {
          const m = marks[shown];
          const on = Math.abs(task.off()) < tol;
          ctx.beginPath();
          ctx.arc(0, DIAL_Y, 214, m - tol, m + tol);
          ctx.arc(0, DIAL_Y, 120, m + tol, m - tol, true);
          ctx.closePath();
          fillAndStroke(ctx, on ? '#8dffb8' : '#2fc777', 8);
          if (result) {
            answerMark(ctx, Math.cos(m) * 170, DIAL_Y + Math.sin(m) * 170, 44, since, game.korean, ['여기!', 'HERE!']);
          }
        }
        drawAt(ctx, 0, DIAL_Y, 1, crank.angle, (ctx) => {
          circle(ctx, 0, 0, 140, '#e8773a', 9);
          for (let i = 0; i < 14; i++) {
            const b = (i * TAU) / 14;
            line(ctx, Math.cos(b) * 116, Math.sin(b) * 116, Math.cos(b) * 132, Math.sin(b) * 132, 9, '#a8481f');
          }
          polygon(
            ctx,
            [
              [206, 0],
              [122, -34],
              [122, 34],
            ],
            '#ffffff',
            8,
          );
          circle(ctx, 0, 0, 66, '#ffb36b', 8);
        });
        if (task.dwell) {
          ctx.beginPath();
          ctx.arc(0, DIAL_Y, 92, -Math.PI / 2, -Math.PI / 2 + (TAU * task.dwell) / task.hold);
          fillAndStroke(ctx, null, 15, GREEN);
        }
      });
      for (let i = 0; i < count; i++) {
        if (i < task.current || win) {
          doneMark(ctx, 1100, 380 + i * 74, 1.2);
        } else {
          circle(ctx, 1100, 380 + i * 74, 25, '#2c2850', 7);
        }
      }
      const heroX = 200;
      const heroY = 432;
      const heroScale = 1.4;
      shadow(ctx, heroX, 690, 106, 16);
      if (win) {
        const j = Math.abs(Math.sin(since * 9)) * 32;
        person(ctx, heroX, heroY - j, heroScale, {
          mood: 'love',
          t: wall,
          legs: j > 14 ? 'jump' : 'wide',
          arms: [
            [-72, -20],
            [72, -20],
          ],
        });
      } else if (result) {
        person(ctx, heroX, heroY, heroScale, {
          mood: 'cry',
          t: wall,
          legs: 'stand',
          arms: [
            [-54, 112],
            [54, 112],
          ],
        });
        for (let i = 0; i < 2; i++) {
          drawAt(ctx, 1130, 180, 1 + 0.1 * Math.sin(since * 24), 0, (ctx) => {
            box(ctx, -34, -8, 68, 34, 8, IRON, 6);
            ctx.beginPath();
            ctx.arc(0, -8, 27, Math.PI, TAU);
            ctx.closePath();
            fillAndStroke(ctx, RED, 7);
          });
        }
      } else {
        const a = crank.angle + Math.PI;
        const handX = DIAL_X + Math.cos(a) * 60 - 40;
        const handY = DIAL_Y + Math.sin(a) * 60;
        person(ctx, heroX, heroY, heroScale, {
          mood: 'focus',
          t: wall,
          legs: 'stand',
          look: [1, 0],
          lean: 0.1,
          rot: 0.04,
          arms: [[-54, 108], null],
        });
        arm(
          ctx,
          heroX + 41 * heroScale + 12,
          heroY + 66 * heroScale,
          Math.min(handX, DIAL_X - 70),
          clamp(handY, 340, 500),
          BLUE,
          '#ffcf9f',
          {
            w: 30,
            r: 27,
            hand: 'open',
          },
        );
      }
    },
  };
  return task;
}
