import { TAU, clamp, outCubic, smooth } from '../core/math.js';
import {
  INK,
  IRON,
  STEEL,
  drawAt,
  box,
  circle,
  curve,
  darker,
  ellipse,
  fillAndStroke,
  limb,
  lighter,
  metal,
  polygon,
  shadow,
  tube,
} from '../draw/brush.js';
import { person } from '../draw/people.js';
import { burst } from '../draw/props.js';

// ---------------------------------------------------------------- hold to blow it up, let go in the green
function pump(game) {
  const grow = 1.55 / Math.pow(game.pace, 0.5);
  const tw = Math.max(0.27, 0.54 - game.level * 0.028);
  const START_SIZE = 66;
  const BALLOON_X = 780;
  const BALLOON_Y = 398;
  const goal = 158 + game.random() * 26;
  const growSpeed = (goal - START_SIZE) / grow;
  const bandLow = goal - (growSpeed * tw) / 2;
  const bandHigh = goal + (growSpeed * tw) / 2;
  const who = Math.floor(game.random() * 3);
  const col = ['#ff6fa3', '#ff9a3d', '#5fc4ff'][who];
  const task = {
    limit: 5.4,
    paceEffect: 0.7,
    comfortable: 2,
    par: grow + 0.15,
    size: START_SIZE,
    bandLow: bandLow,
    bandHigh: bandHigh,
    v: growSpeed,
    on: false,
    sinceSwitch: 0,
    vis: START_SIZE,
    walkPhase: 0,
    lateText: ['초록 띠까지 못 불었어요. 더 오래 누르세요!', 'Not big enough. Hold for longer!'],
    cameraTarget: [BALLOON_X, BALLOON_Y],
    highlights() {
      return [
        { x: BALLOON_X, y: BALLOON_Y, r: bandHigh + 8 },
        { x: 330, y: 520, r: 96, quiet: true },
      ];
    },

    guide() {
      return { kind: 'release', points: [[330, 500]] };
    },

    cursor() {
      return task.on ? 'pressed' : 'press';
    },

    down() {
      task.on = true;
      task.sinceSwitch = 0;
      task.size += growSpeed * game.late;
      game.sound.press();
    },

    up() {
      if (!task.on) return;
      task.on = false;
      task.size = Math.max(START_SIZE, task.size - growSpeed * game.late);
      // only while the bang waits for a touch can it be bigger than this
      if (!game.result && task.size > bandHigh) return task.burst();
      if (game.result || task.size <= START_SIZE + 4) return;
      if (task.size >= bandLow - 1.5) {
        const q = 1 - Math.abs(task.size - goal) / (bandHigh - goal);
        game.sound.clang();
        game.effects.confetti(BALLOON_X, BALLOON_Y - 60, 40);
        task.tied = 1;
        game.win(0.45 * clamp(q * 1.2 + 0.1) + 0.55 * game.speed(), q > 0.72);
      } else {
        game.sound.pfft();
        task.short = game.wall;
      }
    },

    burst() {
      task.size = bandHigh;
      game.sound.pop();
      game.effects.boom(BALLOON_X, BALLOON_Y);
      game.effects.chip(BALLOON_X, BALLOON_Y, 26, col);
      game.shake(0.4);
      game.fail('pop', ['너무 오래 눌렀어요. 초록 띠에서 떼세요!', 'Held too long. Let go in the green!']);
    },

    update(time, dt) {
      task.sinceSwitch += dt;
      if (time < 0) {
        if (task.on && task.sinceSwitch > 0.22) {
          game.begin();
        }
        return;
      }
      if (game.result) return;
      if (task.on) {
        task.size += growSpeed * dt;
        task.walkPhase += dt * 17;
        const q = Math.floor(task.walkPhase / Math.PI);
        if (q !== task.lastStep) {
          task.lastStep = q;
          game.sound.pump((task.size - START_SIZE) / (goal - START_SIZE));
        }
        if (task.size - growSpeed * game.wait > bandHigh) {
          task.burst();
        }
      } else {
        task.size = Math.max(START_SIZE, task.size - dt * 26);
      }
    },

    draw(ctx, time, result, since) {
      const wall = game.wall;
      const win = result === 'win';
      const lose = result === 'fail';
      const pop = lose && task.size >= bandHigh;
      const radius = pop ? 0 : task.size + (task.on ? Math.sin(task.walkPhase) * 2.4 : 0);
      const up = win ? smooth(since * 1.1) : 0;
      const inBand = task.size >= bandLow;
      const balloonY = BALLOON_Y - up * 210;
      const pushed =
        task.on && !result
          ? 0.5 - 0.5 * Math.cos(task.walkPhase)
          : win || lose
            ? 0.4
            : 0.12 + 0.06 * Math.sin(wall * 4);

      // done earlier
      for (const [x, y, q, s] of [
        [1130, 270, '#ffd23f', 0.9],
        [1192, 330, '#8a6bff', 0.7],
        [1078, 338, '#4fd6a0', 0.62],
      ]) {
        const yy = y + Math.sin(wall * 1.6 + x) * 7;
        curve(
          ctx,
          [
            [x, yy + 50 * s],
            [x + 12, 480],
            [1140, 640],
          ],
          4,
          INK,
        );
        ellipse(ctx, x, yy, 40 * s, 48 * s, q, 5);
        ellipse(ctx, x - 13 * s, yy - 17 * s, 8 * s, 12 * s, 'rgba(255,255,255,.7)', 0, 0.5);
      }
      box(ctx, 1106, 612, 68, 40, 8, '#c9573f', 6);
      shadow(ctx, BALLOON_X, 650, 120 + radius * 0.5, 20, 0.4);
      shadow(ctx, 330, 654, 170, 22, 0.5);
      if (!win) {
        const hose = [
          [330, 602],
          [470, 668],
          [BALLOON_X - 60, 640],
          [BALLOON_X, BALLOON_Y + Math.max(radius, 50) + 22],
        ];
        tube(ctx, hose, 17, '#5b6f9e');
        if (task.on && !result) {
          for (let i = 0; i < 2; i++) {
            const u = (wall * 2.4 + i / 2) % 1;
            const a = 1 - u;
            const p = (k) =>
              a * a * a * hose[0][k] + 3 * a * a * u * hose[1][k] + 3 * a * u * u * hose[2][k] + u * u * u * hose[3][k];
            circle(ctx, p(0), p(1), 15, '#7f97cc', 5);
          }
        }
      }
      if (!result || (!win && !pop)) {
        const mid = (bandLow + bandHigh) / 2;
        circle(ctx, BALLOON_X, BALLOON_Y, mid, null, bandHigh - bandLow + 12, INK);
        circle(ctx, BALLOON_X, BALLOON_Y, mid, null, bandHigh - bandLow, inBand ? '#7dffb0' : '#2fc777');
        circle(ctx, BALLOON_X, BALLOON_Y, bandHigh + 3, null, 6, '#ff4d5e');
        ctx.save();
        ctx.setLineDash([14, 12]);
        circle(ctx, BALLOON_X, BALLOON_Y, bandLow, null, 5, '#fff');
        ctx.restore();
      }

      // a balloon animal: ears, face, knot
      const skin = (x, y, r) => {
        const unit = r / 100;
        const ear = (toSide) => {
          if (who === 0) {
            polygon(
              ctx,
              [
                [x + toSide * 86 * unit, y - 74 * unit],
                [x + toSide * 30 * unit, y - 92 * unit],
                [x + toSide * 78 * unit, y - 26 * unit],
              ],
              darker(col, 0.12),
              7,
            );
          } else if (who === 1) {
            circle(ctx, x + toSide * 70 * unit, y - 72 * unit, 32 * unit, darker(col, 0.12), 7);
          } else {
            ellipse(
              ctx,
              x + toSide * 40 * unit,
              y - 122 * unit,
              19 * unit,
              46 * unit,
              darker(col, 0.12),
              7,
              toSide * 0.2,
            );
          }
        };
        ear(-1);
        ear(1);
        polygon(
          ctx,
          [
            [x - 15, y + r + 24],
            [x + 15, y + r + 24],
            [x, y + r - 6],
          ],
          darker(col, 0.2),
          6,
        );
        circle(ctx, x, y, r, col, 8);
        ellipse(ctx, x - r * 0.42, y - r * 0.5, r * 0.2, r * 0.11, 'rgba(255,255,255,.8)', 0, -0.7);
        ellipse(ctx, x - r * 0.68, y - r * 0.16, r * 0.06, r * 0.1, 'rgba(255,255,255,.6)', 0, 0.2);
        for (const side of [-1, 1]) {
          if (win) {
            ctx.beginPath();
            ctx.arc(x + side * 33 * unit, y - 6 * unit, 13 * unit, Math.PI, TAU);
            fillAndStroke(ctx, null, 7);
          } else {
            circle(ctx, x + side * 33 * unit, y - 8 * unit, (inBand ? 17 : 13) * unit, '#ffffff', 5);
            circle(ctx, x + side * 33 * unit, y - 8 * unit, (inBand ? 6 : 7) * unit, INK, 0);
          }
          ellipse(ctx, x + side * 58 * unit, y + 20 * unit, 13 * unit, 8 * unit, 'rgba(255,60,110,.4)', 0);
        }
        if (who === 0) {
          ellipse(ctx, x, y + 22 * unit, 25 * unit, 18 * unit, lighter(col, 0.4), 6);
          for (const side of [-1, 1]) {
            ellipse(ctx, x + side * 9 * unit, y + 22 * unit, 4 * unit, 7 * unit, INK, 0);
          }
        } else {
          ellipse(ctx, x, y + 14 * unit, 10 * unit, 7 * unit, INK, 0);
          ctx.beginPath();
          ctx.arc(x, y + 22 * unit, 14 * unit, 0.2, Math.PI - 0.2);
          fillAndStroke(ctx, null, 6);
        }
      };
      if (pop) {
        const u = clamp(since * 3);
        if (u < 1) {
          burst(ctx, BALLOON_X, BALLOON_Y, 240 * outCubic(u), '#ffe9a0', '#fff', since);
        }
        for (let i = 0; i < 9; i++) {
          const a = (i * TAU) / 9 + 0.3;
          const d = 60 + 250 * outCubic(since * 2.2);
          const x = BALLOON_X + Math.cos(a) * d;
          const y = BALLOON_Y + Math.sin(a) * d * 0.8 + since * since * 260;
          if (y < 660) {
            drawAt(ctx, x, y, 1, a + since * 5, (ctx) => {
              ctx.beginPath();
              ctx.moveTo(-26, 0);
              ctx.quadraticCurveTo(0, -26, 28, -6);
              ctx.quadraticCurveTo(6, 6, 10, 24);
              ctx.quadraticCurveTo(-16, 20, -26, 0);
              fillAndStroke(ctx, col, 5);
            });
          }
        }
      }
      if (win) {
        curve(
          ctx,
          [
            [BALLOON_X, balloonY + radius + 20],
            [BALLOON_X - 20, balloonY + radius + 90],
            [BALLOON_X - 6, balloonY + radius + 150],
          ],
          6,
          INK,
        );
        skin(BALLOON_X + Math.sin(since * 4) * 8, balloonY, radius + 4);
        person(ctx, BALLOON_X - 6, balloonY + radius + 196, 0.86, {
          mood: 'happy',
          t: wall,
          legs: 'jump',
          rot: Math.sin(since * 5) * 0.16,
          arms: [
            [-60, 96],
            [2, -58],
          ],
        });
      } else if (!pop) {
        skin(BALLOON_X, BALLOON_Y, radius);
      }
      drawAt(ctx, 330, 0, 1, 0, (ctx) => {
        ellipse(ctx, 0, 648, 92, 15, IRON, 6);
        for (const side of [-1, 1]) {
          ellipse(ctx, side * 74, 644, 26, 11, '#e2574a', 5);
        }
        ctx.beginPath();
        ctx.roundRect(-27, 566, 54, 78, 12);
        ctx.fillStyle = metal(ctx, -27, 0, 27, 0, '#e2574a');
        ctx.fill();
        fillAndStroke(ctx, null, 7);
        box(ctx, -32, 556, 64, 22, 8, STEEL, 6);
        limb(ctx, 0, 560, 0, 488 + pushed * 58, 12, STEEL);
        limb(ctx, -58, 488 + pushed * 58, 58, 488 + pushed * 58, 19, '#ffd23f');
      });
      if (!win) {
        const handleY = 488 + pushed * 58;
        const heroY = 366 + pushed * 26;
        if (pop) {
          const k = outCubic(since * 3);
          drawAt(ctx, 300 - 90 * k, 520 + 40 * k, 1.35, -1.1 * k, (ctx) =>
            person(ctx, 0, -60, 1, {
              mood: 'shock',
              legs: 'wide',
              t: wall,
              arms: [
                [-72, 10],
                [72, 10],
              ],
            }),
          );
          for (const [a, b, q] of [
            [190, 470, 0.3],
            [150, 545, 1.4],
          ]) {
            drawAt(ctx, a, b, k, q, (ctx) => {
              ctx.beginPath();
              ctx.moveTo(-26, 0);
              ctx.quadraticCurveTo(0, -22, 28, -6);
              ctx.quadraticCurveTo(6, 6, 10, 20);
              ctx.closePath();
              fillAndStroke(ctx, col, 5);
            });
          }
        } else {
          person(ctx, 330, heroY, 1.35, {
            mood: lose ? 'cry' : task.on ? 'effort' : 'ok',
            legs: 'wide',
            look: [0.9, 0.2],
            t: wall,
            lean: 0,
            sq: task.on ? 0.05 * Math.sin(task.walkPhase + 1) : 0,
            arms: [
              [-43, (handleY - heroY) / 1.35],
              [43, (handleY - heroY) / 1.35],
            ],
          });
        }
      }
      if (!result && task.short && wall - task.short < 0.7) {
        const u = (wall - task.short) / 0.7;
        for (let i = 0; i < 3; i++) {
          ctx.globalAlpha = 1 - u;
          circle(ctx, BALLOON_X + 30 + u * 90 + i * 20, BALLOON_Y + radius + 30 + i * 6, 10 + i * 5, '#fff', 4);
          ctx.globalAlpha = 1;
        }
      }
    },
  };
  return task;
}

export const pumpTask = {
  make: pump,
  ko: '불어!',
  en: 'PUMP IT UP!',
  fromStage: 1,
  line: ['꾹 눌러 불고, 초록 띠에 닿으면 떼!', 'Hold to pump. Let go when it reaches the green ring!'],
  variants: {},
};
