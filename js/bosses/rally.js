import { CX, TAU, clamp, lerp, segDist } from '../core/math.js';
import {
  BLUE,
  GOLD,
  INK,
  WHITE,
  WOOD,
  drawAt,
  circle,
  curve,
  ellipse,
  fillAndStroke,
  limb,
  line,
  polygon,
  shadow,
} from '../draw/brush.js';
import { arm, king, person } from '../draw/people.js';
import { bomb } from '../draw/props.js';
import { cheer, flyOff, hearts, sooty } from './shared.js';

// ---------------------------------------------------------------- press the falling bomb to knock it back; it returns faster
function bossRally(game) {
  const hpMax = game.stage < 3 ? 3 : 4;
  const flightTime = (i) => Math.max(1, 1.95 * Math.pow(0.9, i)) / Math.pow(game.pace, 0.25);
  let sum = 0;
  for (let i = 0; i < hpMax; i++) {
    sum += flightTime(i) + 0.34;
  }

  const LANDS = 616;
  const pick = (x) => {
    let n;
    do {
      n = 260 + game.random() * 760;
    } while (Math.abs(n - x) < 200 || Math.abs(n - x) > 480);
    return n;
  };

  const task = {
    boss: 'rally',
    timed: true,
    follow: 1,
    fixedLimit: sum + 0.6,
    par: 0,
    hitsLeft: hpMax,
    hitsNeeded: hpMax,
    k: 0,
    x: CX,
    state: 'down',
    stateSince: 0.1,
    bombX: pick(CX),
    hurt: 0,
    q: 1,
    get cameraTarget() {
      return [task.x, 430];
    },
    phrase() {
      return {
        kind: 'hit',
        ko: '받아쳐!',
        en: 'HIT IT BACK!',
        line: [
          '떨어지는 폭탄을 땅에 닿기 전에 눌러서 받아쳐!',
          'Press the falling bomb before it lands to hit it back!',
        ],
      };
    },

    highlights() {
      return [
        { x: CX, y: 262, r: 116, quiet: true },
        { x: task.bombX, y: 520, r: 92 },
      ];
    },

    guide(time) {
      const b = time > 0 && task.state === 'down' ? task.ball(time) : [task.bombX, 500];
      return {
        kind: 'press',
        points: [[b[0], Math.min(b[1], 560) + 20]],
        tag: ['떨어지는 폭탄 누르기', 'PRESS THE FALLING BOMB'],
      };
    },

    cursor() {
      return 'press';
    },

    ball(t) {
      if (task.state === 'down') {
        const u = Math.max(0, (t - task.stateSince) / flightTime(task.k));
        return [lerp(CX, task.bombX, Math.min(1, u)), 262 - 210 * u + 545 * u * u, u];
      }
      const u = clamp((t - task.stateSince) / 0.3);
      return [lerp(task.heroX, CX, u), lerp(task.heroY, 262, u) - Math.sin(u * 3.1) * 60, u];
    },

    can(t, y = 316) {
      if (game.wait && task.ball(t)[1] > LANDS) return false;
      return task.state === 'down' && t >= task.stateSince && task.ball(t)[2] > 0.42 && task.ball(t)[1] > y;
    },

    smack(t) {
      const ball = task.ball(t);
      task.state = 'up';
      task.stateSince = t;
      task.heroX = ball[0];
      task.heroY = ball[1];
      task.x = clamp(ball[0] - 70, 70, 1210);
      task.q = Math.min(task.q, clamp((640 - ball[1]) / 200));
      task.swingAt = game.wall;
      game.sound.smack(task.k);
      game.effects.spark(ball[0], ball[1], 22, WHITE);
      game.effects.ring(ball[0], ball[1], GOLD);
      game.freeze(0.05);
      game.shake(0.3);
      game.zoomIn(0.35);
    },

    move(x, y, time, lastX, lastY) {
      task.x = clamp(x, 70, 1210);
      if (!game.result && game.pointer.down && task.can(time)) {
        const b = task.ball(time);
        if (segDist(b[0], b[1], lastX, lastY, x, y) < 90 && Math.hypot(x - lastX, y - lastY) > 2) {
          task.smack(time);
        }
      }
    },

    down(x, y, time) {
      task.x = clamp(x, 70, 1210);
      if (!game.result && task.can(time, 270)) {
        const b = task.ball(time);
        if (Math.hypot(b[0] - x, b[1] - y) < (game.pointer.touch ? 136 : 124)) {
          task.smack(time);
        }
      }
    },

    update(time, dt) {
      task.hurt = Math.max(0, task.hurt - dt);
      if (game.result) return;
      const ball = task.ball(time);
      if (task.state === 'down' && task.ball(time - game.wait)[1] > LANDS) {
        game.sound.boom();
        game.effects.boom(ball[0], 590);
        return game.fail('miss', [
          '폭탄이 떨어졌어요. 땅에 닿기 전에 누르세요!',
          'It landed. Press the bomb before it lands!',
        ]);
      }
      if (task.state === 'up' && ball[2] >= 1) {
        task.hitsLeft--;
        task.k++;
        task.hurt = 0.35;
        game.sound.bosshit();
        game.effects.spark(CX, 260, 20, GOLD);
        game.shake(0.3);
        if (task.hitsLeft <= 0) {
          game.sound.roar();
          game.effects.boom(CX, 262);
          return game.win(Math.max(0.4, task.q), task.q > 0.85);
        }
        task.state = 'down';
        task.stateSince = time + 0.05;
        task.bombX = pick(task.bombX);
      }
    },

    timeout() {
      return true;
    },

    draw(ctx, time, result, since) {
      const wall = game.wall;
      const win = result === 'win';
      shadow(ctx, CX, 372, 180, 18, 0.5);
      polygon(
        ctx,
        [
          [CX - 190, 356],
          [CX + 190, 356],
          [CX + 230, 400],
          [CX - 230, 400],
        ],
        '#7a3fd0',
        9,
      );
      polygon(
        ctx,
        [
          [CX - 230, 400],
          [CX + 230, 400],
          [CX + 230, 424],
          [CX - 230, 424],
        ],
        '#5a2a9a',
        9,
      );
      for (const side of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          bomb(
            ctx,
            CX + side * (158 + i * 6 - (i > 1 ? 24 : 0)),
            338 - (i > 1 ? 56 : 0) + (i % 2) * 6,
            0.5,
            wall,
            0,
            false,
          );
        }
      }
      if (win) {
        flyOff(ctx, since, CX, 262, 1.05);
      } else {
        king(ctx, CX + (task.hurt ? Math.sin(task.hurt * 70) * 16 : 0), 262, 0.98, {
          mood: result ? 'laugh' : task.hurt ? 'hurt' : task.state === 'up' ? 'sweat' : 'charge',
          t: wall,
          look: [clamp((task.bombX - CX) / 300, -1, 1), 0.6],
        });
      }
      const heroScale = 1.02;
      const heroY = 446;
      if (win) {
        cheer(ctx, task.x, heroY, heroScale, since, wall);
      } else if (result) {
        sooty(ctx, task.x, heroY, heroScale, since);
      } else {
        const u = clamp((wall - (task.swingAt || -9)) / 0.22);
        const up = u < 1;
        shadow(ctx, task.x, 652, 80, 15, 0.5);
        person(ctx, task.x, heroY, heroScale, {
          mood: up ? 'effort' : 'focus',
          look: [clamp((task.ball(time)[0] - task.x) / 200, -1, 1), -1],
          t: wall,
          legs: 'wide',
          arms: [[-58, 90], null],
        });
        const a = up ? lerp(-1.6, 0.5, u) : 0.4;
        const hx = task.x + 88;
        const hh = heroY + (up ? 10 : 40);
        drawAt(ctx, hx, hh, 1.05, a, (ctx) => {
          limb(ctx, 0, 20, 0, -30, 13, WOOD);
          ctx.beginPath();
          ctx.ellipse(0, -84, 52, 60, 0, 0, TAU);
          fillAndStroke(ctx, '#ff5a50', 9, INK, [0, -84, 52, 60, 1]);
          ctx.beginPath();
          ctx.ellipse(0, -84, 37, 44, 0, 0, TAU);
          ctx.fillStyle = '#fff3e0';
          ctx.fill();
          for (let i = -2; i < 3; i++) {
            line(ctx, i * 14, -120, i * 14, -48, 3, '#c9a98a');
            line(ctx, -32, -84 + i * 15, 32, -84 + i * 15, 3, '#c9a98a');
          }
        });
        arm(ctx, task.x + 41 * heroScale, heroY + 64 * heroScale, hx, hh + 18, BLUE, '#ffcf9f', { w: 22, r: 20 });
      }
      if (time < 0) {
        ctx.save();
        ctx.setLineDash([18, 16]);
        curve(
          ctx,
          [
            [CX, 330],
            [lerp(CX, task.bombX, 0.7), 330],
            [task.bombX, 440],
          ],
          8,
          '#fff',
        );
        ctx.restore();
        ctx.globalAlpha = 0.75;
        bomb(ctx, task.bombX, 510, 1.05, wall);
        ctx.globalAlpha = 1;
      }
      if (!result) {
        const ball = task.ball(time);
        // it lies on the floor while the bang waits for a touch
        ball[1] = Math.min(ball[1], LANDS);
        const u = clamp(ball[2]);
        if (task.state === 'down') {
          const q = lerp(44, 110, u);
          ellipse(ctx, task.bombX, 652, q, q * 0.2, '#ff4d5e', 7);
          for (const side of [-1, 1]) {
            line(ctx, task.bombX - side * 16, 643, task.bombX + side * 16, 661, 8, INK);
          }
          if (task.can(time)) {
            circle(ctx, ball[0], ball[1], 80 + 5 * Math.sin(wall * 14), null, 17, INK);
            circle(ctx, ball[0], ball[1], 80 + 5 * Math.sin(wall * 14), null, 9, '#7dffb0');
          }
        }
        for (let i = 1; i < 5 && time > 0; i++) {
          const p = task.ball(Math.max(task.stateSince, time - i * 0.025));
          ctx.globalAlpha = 0.34 - i * 0.07;
          circle(ctx, p[0], p[1], 44 - i * 5, task.state === 'up' ? WHITE : '#ff9b3d', 0);
        }
        ctx.globalAlpha = 1;
        if (time > 0) {
          bomb(ctx, ball[0], ball[1], 1.12, wall, time * 6);
        }
        hearts(ctx, task, CX + 330, 290);
      }
    },
  };
  return task;
}

export const rallyBoss = {
  make: bossRally,
  ko: '폭탄 대왕!',
  en: 'BOMB KING!',
  line: ['떨어지는 폭탄을 땅에 닿기 전에 눌러서 받아쳐!', 'Press the falling bomb before it lands to hit it back!'],
};
