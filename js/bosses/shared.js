import { trailOf } from '../core/controls.js';
import { CX, clamp } from '../core/math.js';
import {
  GREEN,
  INK,
  IRON,
  RED,
  drawAt,
  box,
  circle,
  ellipse,
  line,
  metal,
  polygon,
  shadow,
  text,
} from '../draw/brush.js';
import { king, person } from '../draw/people.js';
import { heart, puffs } from '../draw/props.js';

export const hearts = (ctx, task, x, y) => {
  for (let i = 0; i < task.hitsNeeded; i++) {
    heart(ctx, x + (i - (task.hitsNeeded - 1) / 2) * 46, y, 0.46, i < task.hitsLeft ? '#b06bff' : '#3a2f58');
  }
};

export const flyOff = (ctx, ot, x, y, s = 1.2) => {
  const a = ot * 9;
  const X = x + ot * 340 + Math.sin(a) * 60;
  const Y = y - ot * ot * 420 - ot * 120;
  for (let i = 0; i < 4; i++) {
    puffs(ctx, X - 50 * i * (0.4 + ot) - 40, Y + 46 * i * (0.5 + ot) + 40, 26 - i * 4, '#d8d3e6', ot + i, 5, i);
  }
  king(ctx, X, Y, Math.max(0.1, s * (1 - ot * 0.55)), { mood: 'hurt', t: ot, rot: a });
};

export const cheer = (ctx, x, y, s, ot, w) => {
  const j = Math.abs(Math.sin(ot * 9)) * 34;
  shadow(ctx, x, y + 200 * s, 100 - j, 16);
  person(ctx, x, y - j, s, {
    mood: 'happy',
    t: w,
    legs: j > 14 ? 'jump' : 'wide',
    arms: [
      [-72, -20],
      [72, -20],
    ],
  });
};

export const sooty = (ctx, x, y, s, ot) => {
  shadow(ctx, x, y + 200 * s, 100, 16);
  person(ctx, x, y, s, {
    mood: ot < 0.1 ? 'shock' : 'soot',
    t: ot + 1,
    legs: 'stand',
    arms: [
      [-56, 112],
      [56, 112],
    ],
  });

  for (let i = 0; i < 2; i++) {
    puffs(ctx, x + (i ? 34 : -30), y - 90 - ot * 70 - i * 30, 22 + i * 6, '#6b5f80', ot + i, 5, i);
  }
};

// ---------------------------------------------------------------- three lanes, one is safe
export const LANES = [320, 640, 960];

export function lanes(game, HALF) {
  const FLOOR = 632;
  const own = (x) => (x < 480 ? 0 : x < 800 ? 1 : 2);
  const places = trailOf();
  return {
    walk(task, to, time) {
      const x = clamp(to, 90, 1190);
      places.put(time, x, task.x);
      task.x = x;
    },

    // sinceFired = how long the beam has burnt. It asks where the player was when no touch could still be on its way.
    hit(task, sinceFired, time) {
      const settled = sinceFired - game.wait;
      const x = game.wait ? places.at(time - game.wait, task.x) : task.x;
      return settled >= 0 && settled < 0.16 && own(x) !== task.safe && Math.abs(x - LANES[task.safe]) > HALF;
    },

    draw(ctx, safe, sinceWarned, warnFor, fire, wall, top, korean) {
      for (let i = 0; i < 3; i++) {
        const x = LANES[i];
        const isSafe = i === safe;
        const a = clamp(sinceWarned * 7 + (fire ? 1 : 0));
        const u = clamp(sinceWarned / warnFor);
        const blink = 0.5 + 0.5 * Math.sin(wall * (6 + u * 6));
        if (!isSafe) {
          if (fire) {
            const k = 1 - clamp(sinceWarned / 0.3) * 0.5;
            for (const [q, col] of [
              [132, '#ff5a3d'],
              [104, '#ffb23d'],
              [58, '#fffbe0'],
            ]) {
              ctx.fillStyle = col;
              ctx.beginPath();
              ctx.moveTo(x - 34 * k, top);
              ctx.lineTo(x + 34 * k, top);
              ctx.lineTo(x + q * k, FLOOR);
              ctx.lineTo(x - q * k, FLOOR);
              ctx.fill();
            }
          } else {
            ctx.fillStyle = `rgba(255,59,78,${a * (0.2 + 0.2 * u)})`;
            ctx.beginPath();
            ctx.moveTo(x - 30, top);
            ctx.lineTo(x + 30, top);
            ctx.lineTo(x + 140, FLOOR);
            ctx.lineTo(x - 140, FLOOR);
            ctx.fill();
          }
        }
        ctx.globalAlpha = a;
        ellipse(ctx, x, FLOOR + 8, 150, 34, isSafe ? '#1f9a5c' : '#8a1f35', 8);
        ellipse(ctx, x, FLOOR, 150, 34, isSafe ? GREEN : RED, 8);
        ellipse(ctx, x, FLOOR, 118, 23, null, 5);
        if (isSafe) {
          const y = 498 + Math.sin(wall * 9) * 10;
          if (!fire) {
            polygon(
              ctx,
              [
                [x, y + 54],
                [x - 46, y],
                [x - 19, y],
                [x - 19, y - 46],
                [x + 19, y - 46],
                [x + 19, y],
                [x + 46, y],
              ],
              GREEN,
              9,
            );
            const s = korean ? '안전' : 'SAFE';
            box(ctx, x - 64, y - 104, 128, 48, 14, GREEN, 7);
            text(ctx, s, x, y - 79, 34, INK, 0);
          }
        } else if (!fire) {
          drawAt(ctx, x, 520, 1 + 0.08 * blink, 0, (ctx) => {
            polygon(
              ctx,
              [
                [0, -56],
                [58, 44],
                [-58, 44],
              ],
              '#ffd23f',
              9,
            );
            line(ctx, 0, -20, 0, 10, 13, INK);
            circle(ctx, 0, 29, 8, INK, 0);
          });
        }
        ctx.globalAlpha = 1;
      }
    },
  };
}

export const gantry = (ctx, w, hot) => {
  for (const side of [-1, 1]) {
    box(ctx, CX + side * 512 - 22, 250, 44, 400, 8, IRON, 9);
    for (let i = 0; i < 4; i++) {
      line(ctx, CX + side * 512 - 16, 370 + i * 74, CX + side * 512 + 16, 410 + i * 74, 6, INK);
    }
  }
  box(ctx, 106, 306, 1068, 40, 10, metal(ctx, 0, 306, 0, 346, '#6b6796'), 9);
  for (let i = 0; i < 12; i++) {
    circle(ctx, 152 + i * 89, 326, 6, '#c9cee6', 3);
  }

  for (let i = 0; i < 3; i++) {
    box(ctx, LANES[i] - 46, 340, 92, 40, 12, '#4a4470', 8);
    ellipse(ctx, LANES[i], 382, 40, 12, hot === i ? '#fffbe0' : '#ff8a7a', 6);
  }
};

// ---------------------------------------------------------------- stand on green, then cut his cable
export const LINE = {
  dodge: ['{m}초록 칸으로 가서 광선을 피해!', '{m} to the green spot to dodge the beams!'],
  cut: ['노란 전선을 눌러서 잘라!', 'Press the yellow cable to cut it!'],
};
