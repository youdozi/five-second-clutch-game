import { CX, clamp, cross } from '../core/math.js';
import { BLUE, GOLD, box, circle, line, shadow, text, tube } from '../draw/brush.js';
import { MOVE_GREEN } from '../draw/hints.js';
import { arm, king, person } from '../draw/people.js';
import { scissors } from '../draw/props.js';
import { LANES, LINE, cheer, flyOff, gantry, hearts, lanes, sooty } from './shared.js';

function bossBeam(game) {
  const hpMax = game.stage < 3 ? 2 : 3;
  const HALF = game.opening ? 205 : game.stage < 3 ? 190 : 170;
  const beams = lanes(game, HALF);
  const warn = (i) => (game.opening ? (i ? 1.9 : 2.2) : game.firstTime && !i ? 1.95 : 1.75) / Math.pow(game.pace, 0.35);
  const CABLE_X = 640;
  const WY0 = 384;
  const WY1 = 600;
  let aims = 0;
  for (let i = 0; i < hpMax; i++) {
    aims += warn(i);
  }

  const task = {
    boss: 'beam',
    slashTrail: 1,
    follow: 1,
    fixedLimit: aims + hpMax * (0.4 + 1.9 / Math.pow(game.pace, 0.5)) + 1.4,
    par: aims + hpMax * 0.8,
    lanes: LANES,
    hitsLeft: hpMax,
    hitsNeeded: hpMax,
    state: 'aim',
    stateSince: 0,
    x: CX,
    heroX: CX,
    lastX: CX,
    lastY: 480,
    safe: game.random() < 0.5 ? 0 : 2,
    hurt: 0,
    get warning() {
      return warn(hpMax - task.hitsLeft);
    },

    get cameraTarget() {
      return [task.heroX, 420];
    },
    lateText: ['시간이 다 됐어요. 노란 전선을 눌러 자르세요!', 'Too slow. Press the yellow cable!'],
    phrase() {
      return task.state === 'cut'
        ? { kind: 'cut', ko: '잘라!', en: 'CUT!', line: LINE.cut }
        : { kind: 'aim', ko: '피해!', en: 'DODGE!', line: LINE.dodge };
    },

    highlights() {
      return [
        { x: LANES[task.safe], y: 560, r: 118 },
        { x: task.x, y: 520, r: 100, quiet: true },
      ];
    },

    guide() {
      return task.state === 'cut'
        ? { kind: 'press', points: [[CABLE_X, 500]] }
        : {
          kind: 'move',
          points: [
            [task.x, 604],
            [LANES[task.safe] + (Math.abs(task.x - LANES[task.safe]) < 40 ? 60 : 0), 604],
          ],
          oneWay: true,
          tag: MOVE_GREEN(game),
        };
    },

    cursor() {
      return task.state === 'cut' ? 'cut' : 'move';
    },
    near: (x, y) => Math.abs(x - CABLE_X) < 130 && y > 200,
    chop(y, t) {
      task.hitsLeft--;
      task.hurt = 0.5;
      task.cutY = clamp(y, 430, 560);
      task.cutAt = game.wall;
      game.sound.snip();
      game.sound.bosshit();
      game.effects.spark(CABLE_X, task.cutY, 24, GOLD);
      game.effects.confetti(CX, 230, 16);
      game.freeze(0.07);
      game.shake(0.5);
      if (task.hitsLeft <= 0) {
        game.sound.roar();
        return game.win(game.speed());
      }
      task.state = 'aim';
      task.stateSince = t + 0.3;
      let s;
      do {
        s = Math.floor(game.random() * 3);
      } while (s === task.safe);
      task.safe = s;
    },

    move(x, y, time, lastX, lastY) {
      task.x = clamp(x, 90, 1190);
      task.lastX = x;
      task.lastY = y;
      if (
        task.state === 'cut' &&
        !game.result &&
        game.pointer.down &&
        time > task.stateSince + 0.08 &&
        cross([lastX, lastY], [x, y], [CABLE_X, WY0], [CABLE_X, WY1])
      ) {
        task.chop(y, time);
      }
    },

    down(x, y, time) {
      task.x = clamp(x, 90, 1190);
      task.lastX = x;
      task.lastY = y;
      if (task.state === 'cut' && task.near(x, y)) {
        task.chop(y, time);
      }
    },

    update(time, dt) {
      task.heroX +=
        ((task.state === 'cut' ? CABLE_X - 250 : task.x) - task.heroX) *
        (1 - Math.exp(-dt * (task.state === 'cut' ? 14 : 60)));
      task.hurt = Math.max(0, task.hurt - dt);
      if (game.result) return;
      const e = time - task.stateSince;
      if (task.state === 'aim' && time > 0 && e > 0) {
        if (!task.warned) {
          task.warned = 1;
          game.sound.warn();
        }
        if (e > task.warning) {
          task.state = 'fire';
          task.stateSince = time;
          task.warned = 0;
          game.sound.beam();
          game.shake(0.45);
        }
      } else if (task.state === 'fire') {
        if (e < 0.16 && beams.hit(task.x, task.safe)) {
          game.sound.boom();
          game.effects.boom(task.x, 540);
          return game.fail('beam', ['빨간 칸에 있었어요. 초록 칸이 안전해요!', 'You stood on red. Green is safe!']);
        }
        if (e > 0.3) {
          task.state = 'cut';
          task.stateSince = time;
          game.sound.slam();
        }
      }
    },

    draw(ctx, time, result, since) {
      const wall = game.wall;
      const e = time < 0 ? 0.3 : Math.max(0, time - task.stateSince);
      const win = result === 'win';
      const cut = task.state === 'cut';
      if ((!result && !cut) || (result === 'fail' && since < 0.1)) {
        beams.draw(ctx, task.safe, e, task.warning, task.state === 'fire', wall, 390, game.korean);
      }
      gantry(ctx, wall, 9);
      if (!win) {
        king(ctx, CX + (task.hurt ? Math.sin(task.hurt * 80) * 20 : 0), 232, 0.82, {
          mood: result ? 'laugh' : task.hurt ? 'hurt' : cut ? 'dizzy' : task.state === 'fire' ? 'laugh' : 'charge',
          t: wall,
          sq: task.state === 'fire' ? 0.1 : 0,
          look: [clamp((task.x - CX) / 400, -1, 1), 0.6],
        });
      } else {
        flyOff(ctx, since, CX, 232, 0.9);
      }
      if ((cut && !result) || win || task.hurt > 0.1) {
        box(ctx, CABLE_X - 92, 596, 184, 66, 16, '#4a4470', 9);
        text(ctx, '⚡', CABLE_X, 630, 40, GOLD, 0);
        const b = task.hurt > 0.1 || win;
        if (!b) {
          const hot = task.near(task.lastX, task.lastY);
          if (hot) {
            line(ctx, CABLE_X, WY0 + 10, CABLE_X, WY1, 60, 'rgba(255,255,255,.75)');
          }
          tube(
            ctx,
            [
              [CABLE_X, WY0],
              [CABLE_X + Math.sin(wall * 9) * 9, 490],
              [CABLE_X, WY1],
            ],
            34,
            GOLD,
          );
          for (let i = 0; i < 4; i++) {
            const y = 410 + ((wall * 160 + i * 52) % 200);
            circle(ctx, CABLE_X, y, 6, '#fff', 0);
          }
        } else {
          const y = task.cutY || 490;
          tube(
            ctx,
            [
              [CABLE_X, WY0],
              [CABLE_X, y - 70],
              [CABLE_X + 44, y - 56],
            ],
            32,
            GOLD,
          );
          tube(
            ctx,
            [
              [CABLE_X, WY1],
              [CABLE_X, y + 70],
              [CABLE_X - 46, y + 50],
            ],
            32,
            GOLD,
          );
        }
      }
      const heroScale = 0.94;
      const heroY = 446;
      if (win) {
        cheer(ctx, task.heroX, heroY, heroScale, since, wall);
      } else if (result) {
        sooty(ctx, task.heroX, heroY, heroScale, since);
      } else {
        shadow(ctx, task.heroX, 634, 78, 14, 0.5);
        person(ctx, task.heroX, heroY, heroScale, {
          mood: cut ? 'focus' : 'scared',
          look: cut ? [1, 0] : [0, -1],
          t: wall,
          legs: 'wide',
          arms: cut
            ? [[-40, 96], null]
            : [
              [-62, 84],
              [62, 84],
            ],
        });
        if (cut) {
          const X = clamp(task.lastX, CABLE_X - 120, CABLE_X + 80);
          const Y = clamp(task.lastY, 420, 590);
          const q = task.near(task.lastX, task.lastY);
          scissors(ctx, X + 14, Y, 1.15, 0, q ? 0.95 : 0.6);
          arm(ctx, task.heroX + 41 * heroScale + 8, heroY + 66 * heroScale, X - 104, Y + 6, BLUE, '#ffcf9f', {
            w: 24,
            r: 22,
          });
        }
      }
      if (!result) {
        hearts(ctx, task, CX + 190, 262);
      }
    },
  };
  return task;
}

export const beamBoss = { make: bossBeam, ko: '광선 대왕!', en: 'BEAM KING!', line: LINE.dodge };
