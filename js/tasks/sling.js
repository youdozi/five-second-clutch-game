import { slingCore, solve } from '../core/controls.js';
import { TAU, clamp, lerp, outBack, smooth } from '../core/math.js';
import {
  GOLD,
  GREEN,
  INK,
  IRON,
  STEEL,
  WOOD,
  drawAt,
  circle,
  darker,
  ellipse,
  limb,
  line,
  lighter,
  polygon,
  shadow,
  shape,
} from '../draw/brush.js';
import { person } from '../draw/people.js';
import { FOOD, heart, plank } from '../draw/props.js';

// ---------------------------------------------------------------- pull back and let go.  both: two mouths | run: he rides up and down
function sling(game) {
  const variant = game.variant;
  const mouthReach = Math.max(72, 98 - game.level * 3);
  const amp = variant || game.level < 4 ? 0 : Math.min(60, 20 + game.level * 5);
  const makeEater = (x, y, who) => ({ x, y, who, ph: game.random() * TAU, fed: 0 });
  const firstFace = Math.floor(game.random() * 12);
  const foodKind = Math.floor(game.random() * 3);
  const foodName = [
    ['햄버거를', 'burger'],
    ['주먹밥을', 'rice ball'],
    ['핫도그를', 'hot dog'],
  ][foodKind];
  const eaters =
    variant === 'both'
      ? [
        makeEater(730 + game.random() * 40, 380 + game.random() * 50, firstFace),
        makeEater(1080 + game.random() * 40, 330 + game.random() * 90, firstFace + 5),
      ]
      : [makeEater(880 + game.random() * 190, 340 + game.random() * 90, firstFace)];
  const food = (ctx, x, y, s, r) => FOOD[foodKind](ctx, x, y, s, r);
  const eaterScale = variant === 'both' ? 1.45 : 1.8;
  const task = {
    limit: { both: 7.6 }[variant] || 5.2,
    comfortable: variant === 'both' ? 4.7 : 2.5,
    paceEffect: variant === 'both' ? 0.6 : 0.8,
    par: { both: 1.9 }[variant] || 0.95,
    R: mouthReach,
    ms: eaters,
    t: 0,
    line:
      variant === 'both'
        ? [
          `${foodName[0]} 뒤로 당겼다가 놓아서 한 명에 하나씩 먹여!`,
          `Pull the ${foodName[1]} back and let go: one for each mouth!`,
        ]
        : variant === 'run'
          ? [
            `${foodName[0]} 뒤로 당겼다가 놓아서 지나가는 사람 입에 넣어!`,
            `Pull the ${foodName[1]} back, then let go to feed the moving man!`,
          ]
          : [
            `${foodName[0]} 뒤로 당겼다가 놓아서 입에 넣어!`,
            `Pull the ${foodName[1]} back and fling it into the mouth!`,
          ],
    lateText: () =>
      task.sling.shotCount
        ? ['안 들어갔어요. 점선이 초록일 때 놓으세요!', 'Missed! Let go when the dots turn green!']
        : ['뒤로 당겼다가 놓아야 날아가요', 'Pull it back, then let go'],
    target(t, i = 0) {
      const q = eaters[i];
      return {
        x: variant === 'run' ? 940 + 190 * Math.sin(q.ph + Math.max(0, t) * 1.25 * Math.pow(game.pace, 0.5)) : q.x,
        y: q.y + amp * Math.sin(q.ph + Math.max(0, t) * 2 * Math.pow(game.pace, 0.5)),
        r: mouthReach,
        i,
      };
    },

    left() {
      return eaters.map((_, i) => i).filter((i) => !eaters[i].fed);
    },

    highlights() {
      return [
        { x: 300, y: 442, r: 86 },
        ...task.left().map((i) => {
          const m = task.target(task.t, i);
          return { x: m.x, y: m.y, r: mouthReach };
        }),
      ];
    },

    guide() {
      const i = task.left()[0] ?? 0;
      const m = task.target(task.t, i);
      if (task.aimI !== i || variant === 'run') {
        task.aimI = i;
        task.aim = solve(task.sling, m);
      }
      return {
        kind: 'pull',
        points: [[300, 442], task.aim],
        item: (ctx, x, y) => food(ctx, x, y, 0.95, 0),
        arc: (u) => [lerp(300, m.x, u), lerp(442, m.y, u) - Math.sin(u * 3.14) * 130],
        fly: (ctx, u) =>
          u < 0.85 && food(ctx, lerp(300, m.x, u), lerp(442, m.y, u) - Math.sin(u * 3.14) * 130, 0.8, u * 7),
      };
    },
    icon: 'food' + foodKind,
    cursor(x, y) {
      return task.sling.held ? 'grabbing' : task.sling.over(x, y) ? 'grab' : 'ring';
    },

    get cameraTarget() {
      const m = task.target(task.t, 0);
      return [m.x, m.y];
    },

    down(x, y) {
      if (task.over) return;
      task.sling.down(x, y);
    },

    move(x, y) {
      task.sling.move(x, y);
    },

    up() {
      if (task.over) return;
      task.sling.up();
    },

    letGo() {
      task.sling.letGo();
    },

    update(time, dt) {
      task.t = time;
      task.sling.update(dt);
      if (task.over && !task.sling.shots.length && !game.result) {
        game.fail('time');
      }
    },

    timeout() {
      if (task.sling.shots.length) {
        task.over = true;
        return true;
      }
    },

    draw(ctx, time, result, since) {
      const sling = task.sling;
      const wall = game.wall;
      const win = result === 'win';
      const lose = result === 'fail';
      const ball = sling.ball;

      // the hungry ones, on their high chairs
      eaters.forEach((eater, i) => {
        const mouth = task['e' + i] || task.target(time, i);
        if (result && !task['e' + i]) {
          task['e' + i] = mouth;
        }
        const eaten = eater.fed ? wall - eater.fed : -1;
        const near = sling.shots.length > 0;
        const sag = lose && !eater.fed ? smooth(since * 2.2) : 0;
        const eaterX = mouth.x;
        const eaterY = mouth.y - 30 * eaterScale * 0.98 + sag * 70;
        const FLOOR = 640;
        shadow(ctx, eaterX, FLOOR + 8, 150, 24, 0.5);
        if (variant === 'run') {
          line(ctx, 690, FLOOR + 4, 1190, FLOOR + 4, 12, '#3a2a58');
          for (const side of [-1, 1]) {
            drawAt(ctx, eaterX + side * 62, FLOOR - 22, 1, eaterX / 26, (ctx) => {
              circle(ctx, 0, 0, 25, IRON, 6);
              line(ctx, -12, 0, 12, 0, 5, STEEL);
              line(ctx, 0, -12, 0, 12, 5, STEEL);
            });
          }
          plank(ctx, eaterX - 100, FLOOR - 64, 200, 26, '#e2574a');
        }
        const bot = variant === 'run' ? FLOOR - 64 : FLOOR;
        const st = mouth.y + 122 * eaterScale * 0.8;
        if (bot > st) {
          for (const side of [-1, 1]) {
            limb(ctx, eaterX + side * 40, st, eaterX + side * 66, bot, 15, WOOD);
          }
        }
        const chew = eaten >= 0 ? 0.05 * Math.sin(eaten * 22) : 0;
        const jmp = win ? Math.abs(Math.sin(since * 9 + i)) * 24 : 0;
        const hs = win
          ? [
            [-92, -30],
            [92, -30],
          ]
          : lose && !eater.fed
            ? [
              [-70, 128],
              [70, 128],
            ]
            : [
              [-86, 24 + Math.sin(wall * 11) * 9],
              [86, 24 - Math.sin(wall * 11) * 9],
            ];
        person(ctx, eaterX, eaterY - jmp, eaterScale, {
          who: eater.who,
          headset: false,
          mood: eaten >= 0 ? (eaten < 0.1 ? 'eat' : 'munch') : sag ? 'cry' : 'eat',
          t: wall,
          look: [-1, near ? -0.6 : 0],
          rot: sag * 0.16,
          sq: eaten >= 0 ? chew + (eaten < 0.14 ? -0.1 : 0) : sling.lock === i && sling.held ? -0.03 : 0,
          arms: hs,
        });
        polygon(
          ctx,
          [
            [eaterX - 40 * eaterScale, eaterY + 56 * eaterScale - jmp],
            [eaterX + 40 * eaterScale, eaterY + 56 * eaterScale - jmp],
            [eaterX + 30 * eaterScale, eaterY + 108 * eaterScale - jmp],
            [eaterX, eaterY + 118 * eaterScale - jmp],
            [eaterX - 30 * eaterScale, eaterY + 108 * eaterScale - jmp],
          ],
          '#fff8ea',
          6,
        );
        shape(ctx, 'star', eaterX, eaterY + 82 * eaterScale - jmp, 17 * eaterScale, eater.fed ? GOLD : '#ff8fa0', 0);
        if (eaten < 0 && !result) {
          const x0 = eaterX - 86 * eaterScale;
          const y0 = eaterY + (24 + Math.sin(wall * 11) * 9) * eaterScale;
          for (let k = -1; k < 2; k++) {
            line(ctx, x0 + k * 8, y0 - 62, x0 + k * 8, y0 - 36, 5, STEEL);
          }
          line(ctx, x0, y0 - 36, x0, y0 - 14, 9, STEEL);
        }
        if (!eater.fed && !result) {
          const on = sling.lock === i && sling.held;
          circle(ctx, mouth.x, mouth.y, mouthReach + (on ? 6 * Math.sin(wall * 16) : 0), null, 13, INK);
          circle(ctx, mouth.x, mouth.y, mouthReach + (on ? 6 * Math.sin(wall * 16) : 0), null, 6, on ? GREEN : '#fff');
        }
        if (eaten >= 0) {
          for (let j = 0; j < 4; j++) {
            const u = (eaten * 1.1 + j / 4) % 1;
            ctx.globalAlpha = 1 - u;
            heart(ctx, eaterX - 100 + j * 66, eaterY - 70 * eaterScale - u * 70, 0.4 * (1.2 - u * 0.5));
            ctx.globalAlpha = 1;
          }
        }
        if (sag) {
          for (let k = 0; k < 3; k++) {
            const u = (since * 0.9 + k / 3) % 1;
            ctx.globalAlpha = (1 - u) * sag;
            circle(ctx, eaterX + 60 + k * 30, eaterY - 40 * eaterScale - u * 50, 9 + k * 4, '#fff', 4);
            ctx.globalAlpha = 1;
          }
        }
      });
      sling.splats.forEach((p) => {
        const u = clamp((wall - p[2]) * 6);
        ellipse(ctx, p[0], 652, 52 * outBack(u), 13, '#ffb35c', 5);
        ellipse(ctx, p[0] + 12, 647, 20 * u, 7, '#5fd35f', 4);
      });

      // the catapult and the one who works it
      const x = sling.held ? ball.x : 300 + (sling.back > 0 ? 22 * Math.sin(sling.back * 30) * sling.back * 3 : 0);
      const y = sling.held ? ball.y : 442;
      const heroX = sling.held ? ball.x - 92 : 196;
      const GROUND = 640;
      shadow(ctx, 250, 650, 190, 24, 0.5);
      if (lose) {
        person(ctx, 168, 452, 1.08, {
          mood: 'dead',
          legs: 'stand',
          t: wall,
          arms: [
            [-56, 118],
            [56, 118],
          ],
          rot: 0.05 * Math.sin(since * 5),
          sq: since < 0.5 ? 0.14 * Math.sin(clamp(since * 5 - 1) * 3.1) : 0,
        });
        if (since > 0.1) {
          food(ctx, 168, lerp(200, 396, clamp((since - 0.1) * 5) ** 2), 1.1, clamp(since * 5) * 0.12);
        }
      } else if (win) {
        person(ctx, 190, 452 - Math.abs(Math.sin(since * 10)) * 60, 1.08, {
          mood: 'happy',
          legs: Math.sin(since * 10) > 0.3 ? 'jump' : 'wide',
          t: wall,
          arms: [
            [-74, -24],
            [74, -24],
          ],
        });
      }
      const front = (ctx) => {
        limb(ctx, 300, 560, 300, GROUND, 30, WOOD);
        limb(ctx, 344, 446, 303, 562, 23, lighter(WOOD, 0.08));
      };
      limb(ctx, 256, 446, 297, 562, 23, darker(WOOD, 0.15));
      if (!result) {
        limb(ctx, 256, 446, x, y, 11, '#e2453f');
      }
      if (!result) {
        person(ctx, heroX, 452 + (sling.held ? sling.pull * 0.06 : 0), 1.08, {
          mood: sling.held ? 'effort' : 'focus',
          legs: 'wide',
          t: wall,
          look: [1, -0.2],
          rot: sling.held ? -0.1 - sling.pull * 0.0012 : 0,
          lean: sling.held ? -0.12 : 0,
          arms: [
            [(x - heroX - 16) / 1.08, (y - 452 - 6) / 1.08],
            [(x - heroX - 6) / 1.08, (y - 452 + 16) / 1.08],
          ],
          hands: ['fist', 'fist'],
        });
      }
      if (!result && sling.held && sling.pull >= 30) {
        sling.drawArc(ctx);
      }
      if (!result && (sling.back <= 0 || sling.held)) {
        food(
          ctx,
          x,
          y,
          sling.hot || sling.held ? 1.04 : 0.94 + 0.03 * Math.sin(wall * 6),
          sling.held ? Math.atan2(442 - y, 300 - x) * 0.25 : 0,
        );
      }
      front(ctx);
      if (!result) {
        limb(ctx, 344, 446, x + 14, y, 11, '#ff5a50');
      }
      for (const s of sling.shots) {
        s.tr.forEach((p, i) => {
          ctx.globalAlpha = i / 16;
          circle(ctx, p[0], p[1], 14 + i * 2, '#fff', 0);
        });
        ctx.globalAlpha = 1;
        food(ctx, s.x, s.y, 0.95, s.r);
      }
    },
  };

  task.sling = slingCore(
    game,
    300,
    442,
    150,
    (ahead = 0) => task.left().map((i) => task.target(task.t + ahead, i)),
    (q) => {
      eaters[q.i].fed = game.wall;
      game.sound.splat();
      game.sound.munch();
      game.effects.chip(q.x, q.y, 10, '#ffb35c');
      if (!task.left().length) {
        game.win(
          clamp(game.speed() - (task.sling.shotCount - eaters.length) * 0.12),
          task.sling.shotCount === eaters.length && game.speed() > 0.6,
        );
      } else {
        game.zoomIn(0.3);
      }
    },
  );
  return task;
}

export const slingTask = {
  make: sling,
  ko: '먹여!',
  en: 'FEED ME!',
  fromStage: 2,
  variants: {
    both: { fromStage: 4, ko: '둘 다 먹여!', en: 'FEED BOTH!' },
    run: { fromStage: 3, fromRun: 2, ko: '지나갈 때 먹여!', en: 'FEED THE MOVING MAN!' },
  },
};
