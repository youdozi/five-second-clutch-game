import { slingCore, solve } from '../core/controls.js';
import { CX, lerp, nearest, outBack } from '../core/math.js';
import { BLUE, GREEN, WOOD, drawAt, circle, darker, fillAndStroke, limb, shadow } from '../draw/brush.js';
import { arm, king, person } from '../draw/people.js';
import { plank, tomato } from '../draw/props.js';
import { cheer, flyOff, hearts } from './shared.js';

// ---------------------------------------------------------------- five kings, one alive. Aim the slingshot at him (pressing him works too)
function bossFakes(game) {
  const hpMax = game.stage < 3 ? 2 : 3;
  const SPOTS = [190, 415, 640, 865, 1090];
  const KING_Y = 268;
  const SLING_X = 640;
  const SLING_Y = 508;
  const y = (i) => KING_Y + (i === real ? Math.sin(game.wall * 5) * 16 : 0);
  let real = [0, 1, 3, 4][Math.floor(game.random() * 4)];
  const gone = new Set();
  const task = {
    boss: 'fakes',
    fixedLimit: (hpMax * 4.2) / Math.pow(game.pace, 0.6) + (game.firstTime ? 3 : 1.6),
    par: hpMax * 1.4,
    hitsLeft: hpMax,
    hitsNeeded: hpMax,
    X: SPOTS,
    hurt: 0,
    pop: 0,
    falls: [],
    sling: null,
    y,
    get real() {
      return real;
    },

    get cameraTarget() {
      return [SPOTS[real], 300];
    },
    lateText: ['시간이 다 됐어요. 움직이는 대왕이 진짜예요!', 'Too slow. The one that moves is real!'],
    phrase() {
      return {
        kind: 'aim',
        ko: '진짜를 쏴!',
        en: 'HIT THE REAL ONE!',
        line: [
          '토마토를 뒤로 당겼다가 놓아서 땀 흘리는 대왕을 맞혀!',
          'Pull the tomato back and let go to hit the sweating king!',
        ],
      };
    },

    highlights() {
      return [
        { x: SLING_X, y: SLING_Y, r: 78 },
        { x: SPOTS[real], y: KING_Y - 10, r: 108 },
      ];
    },

    // the pull that hits this king and none of those standing before him
    pullFor(i) {
      const others = task.targets().filter((q) => q.i !== i);
      return solve(task.sling, { x: SPOTS[i], y: KING_Y }, others);
    },

    targets() {
      return SPOTS.map((x, i) => ({ x, y: y(i), r: 98, i })).filter((q) => !gone.has(q.i));
    },

    guide() {
      if (task.aimFor !== real) {
        task.aimFor = real;
        task.aim = task.pullFor(real);
      }
      return {
        kind: 'pull',
        points: [[SLING_X, SLING_Y], task.aim],
        item: (ctx, x, y) => tomato(ctx, x, y, 34),
        arc: (u) => [lerp(SLING_X, SPOTS[real], u), lerp(SLING_Y, KING_Y, u) - Math.sin(u * 3.1) * 60],
        fly: (ctx, u) =>
          u < 0.8 &&
          tomato(ctx, lerp(SLING_X, SPOTS[real], u), lerp(SLING_Y, KING_Y, u) - Math.sin(u * 3.1) * 60, 30, u * 8),
      };
    },

    cursor(x, y) {
      return task.sling.held ? 'grabbing' : task.sling.over(x, y) ? 'grab' : task.at(x, y) >= 0 ? 'press' : 'ring';
    },

    at(x, y) {
      return y > 390
        ? -1
        : nearest(
          SPOTS.map((q, i) => ({ x: q, y: KING_Y - 10, off: gone.has(i) })),
          x,
          y,
          116,
        );
    },

    down(x, y) {
      if (task.over) return;
      const i = task.at(x, y);
      if (i >= 0 && !task.sling.shots.length) {
        const a = task.pullFor(i);
        task.sling.held = true;
        task.sling.grabX = task.sling.grabY = 0;
        task.sling.pullTo(...a);
        task.sling.up(i);
        return;
      }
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

    timeout() {
      if (task.sling.shots.length) {
        task.over = true;
        return true;
      }
    },

    update(time, dt) {
      task.hurt = Math.max(0, task.hurt - dt);
      task.pop += dt;
      task.sling.update(dt);
      for (const f of task.falls) {
        f.t += dt;
      }
      if (task.over && !task.sling.shots.length && !game.result) {
        game.fail('time');
      }
    },

    draw(ctx, time, result, since) {
      const wall = game.wall;
      const sling = task.sling;
      const win = result === 'win';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(CX + side * 640, 120);
        ctx.lineTo(CX + side * 560, 120);
        ctx.quadraticCurveTo(CX + side * 520, 330, CX + side * 600, 440);
        ctx.lineTo(CX + side * 640, 440);
        ctx.closePath();
        fillAndStroke(ctx, '#b3264a', 8);
      }
      for (const f of task.falls) {
        if (f.t < 1) {
          drawAt(ctx, SPOTS[f.i] + f.t * 80 * f.d, KING_Y + f.t * f.t * 700, 0.72, f.t * 4 * f.d, (ctx) =>
            king(ctx, 0, 0, 1, { flat: true, col: '#a99bc4', crown: '#d8c9a0', t: 0 }),
          );
        }
      }
      SPOTS.forEach((x, i) => {
        if (gone.has(i)) return;
        const q = task.pop < 0.25 ? outBack(task.pop * 4) : 1;
        if (i === real) {
          if (win) return;
          if (sling.lock === i && sling.held) {
            circle(ctx, x, y(i) - 10, 108, null, 9, GREEN);
          }
          king(ctx, x, y(i), 0.8 * q * (result ? 1.2 : 1), {
            mood: result ? 'laugh' : task.hurt ? 'hurt' : 'sweat',
            t: wall,
            rot: Math.sin(wall * 7) * 0.06,
          });
        } else {
          king(ctx, x, KING_Y, 0.74 * q, {
            mood: 'smug',
            flat: true,
            col: game.stage < 3 ? '#a99bc4' : '#9f86cf',
            crown: '#d8c9a0',
            t: 0,
          });
        }
      });
      if (win) {
        flyOff(ctx, since, SPOTS[real], KING_Y, 1);
      }
      plank(ctx, 60, 384, 1160, 44, WOOD);
      ctx.fillStyle = 'rgba(30,8,40,.35)';
      ctx.fillRect(66, 428, 1148, 22);
      if (!result) {
        hearts(ctx, task, CX, 407);
      }
      const b = sling.ball;
      const heroX = 424;
      const heroY = 458;
      const heroScale = 1;
      const x = sling.held ? b.x : SLING_X + (sling.back > 0 ? 18 * Math.sin(sling.back * 30) * sling.back * 3 : 0);
      const ballY = sling.held ? b.y : SLING_Y;
      shadow(ctx, SLING_X, 668, 130, 18, 0.5);
      limb(ctx, SLING_X - 56, SLING_Y - 6, SLING_X - 6, 596, 22, darker(WOOD, 0.12));
      if (!result) {
        limb(ctx, SLING_X - 56, SLING_Y - 4, x, ballY, 11, '#e2453f');
      }
      if (win) {
        cheer(ctx, heroX, heroY, heroScale, since, wall);
      } else if (result) {
        shadow(ctx, heroX, 660, 90, 16);
        person(ctx, heroX, heroY, heroScale, {
          mood: 'cry',
          t: wall,
          legs: 'stand',
          arms: [
            [-54, 112],
            [54, 112],
          ],
        });
      } else {
        shadow(ctx, heroX, 660, 90, 16);
        person(ctx, heroX, heroY, heroScale, {
          mood: sling.held ? 'effort' : 'focus',
          look: [0.7, -1],
          t: wall,
          legs: 'wide',
          arms: [[-46, 100], null],
        });
      }
      if (!result && sling.held && sling.pull >= 30) {
        sling.drawArc(ctx);
      }
      if (!result && (sling.back <= 0 || sling.held)) {
        if (sling.hot || sling.held) {
          circle(ctx, x, ballY, 52, null, 7, '#fff');
        }
        tomato(ctx, x, ballY, 40, 0);
      }
      limb(ctx, SLING_X, 594, SLING_X, 660, 30, WOOD);
      limb(ctx, SLING_X + 56, SLING_Y - 6, SLING_X + 6, 596, 22, WOOD);
      if (!result) {
        limb(ctx, SLING_X + 56, SLING_Y - 4, x + 12, ballY, 11, '#ff5a50');
        arm(ctx, heroX + 41 * heroScale, heroY + 64 * heroScale, x - 40, ballY + 10, BLUE, '#ffcf9f', { w: 22, r: 20 });
      }
      for (const s of sling.shots) {
        s.tr.forEach((p, i) => {
          ctx.globalAlpha = i / 16;
          circle(ctx, p[0], p[1], 12 + i * 2, '#ff8a7a', 0);
        });
        ctx.globalAlpha = 1;
        tomato(ctx, s.x, s.y, 36, s.r);
      }
    },
  };

  task.sling = slingCore(
    game,
    SLING_X,
    SLING_Y,
    140,
    () => task.targets(),
    (q, s) => {
      game.sound.splat();
      game.effects.spark(s.x, s.y, 22, '#ff5a50');
      if (q.i !== real) {
        gone.add(q.i);
        task.falls.push({ i: q.i, t: 0, d: q.i < 2 ? -1 : 1 });
        game.sound.boing();
        game.sound.laugh();
        return;
      }
      task.hitsLeft--;
      game.freeze(0.07);
      game.shake(0.45);
      game.sound.bosshit();
      game.effects.confetti(q.x, q.y, 22);
      if (task.hitsLeft <= 0) {
        game.sound.roar();
        return game.win(game.speed());
      }
      if (task.over) return;
      task.hurt = 0.3;
      let r;
      do {
        r = Math.floor(game.random() * 5);
      } while (r === real);
      real = r;
      gone.clear();
      task.pop = 0;
      SPOTS.forEach((x) => game.effects.puff(x, KING_Y, 7, '#c79bff'));
      for (const other of task.sling.shots) {
        other.dead = true;
      }
    },
    { floor: 760, kf: 1.2, grab: 150, help: 0.8 },
  );
  return task;
}

export const fakesBoss = {
  make: bossFakes,
  ko: '가짜 대왕!',
  en: 'KING OF FAKES!',
  line: [
    '토마토를 뒤로 당겼다가 놓아서 땀 흘리는 대왕을 맞혀!',
    'Pull the tomato back and let go to hit the sweating king!',
  ],
};
