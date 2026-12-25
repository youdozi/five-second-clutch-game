import { crankCore } from '../core/controls.js';
import { TAU, lerp } from '../core/math.js';
import {
  BLUE,
  GOLD,
  GREEN,
  INK,
  IRON,
  RED,
  WOOD,
  drawAt,
  box,
  circle,
  darker,
  fillAndStroke,
  limb,
  line,
  metal,
  shadow,
} from '../draw/brush.js';
import { arm, king, person } from '../draw/people.js';
import { burst, plank } from '../draw/props.js';
import { cheer, flyOff, hearts, sooty } from './shared.js';

// ---------------------------------------------------------------- wind the cannon, then one timed shot
function bossCannon(game) {
  const hpMax = game.stage < 3 ? 2 : 3;
  const kingSpeed = 2.15 * Math.pow(game.pace, 0.5);
  const RING_X = 860;
  const CRANK_X = 376;
  const CRANK_Y = 430;
  const CRANK_RADIUS = 118;
  const need = 1.05 + game.level * 0.05;
  const crank = crankCore(game, CRANK_X, CRANK_Y, need);
  const startPhase = game.random() * TAU;
  const task = {
    boss: 'cannon',
    fixedLimit: hpMax * (0.9 + 3.5 / Math.pow(game.pace, 0.7)) + (game.firstTime ? 1.8 : 1),
    par: hpMax * 1.7,
    crank: crank,
    gateX: RING_X,
    hitsLeft: hpMax,
    hitsNeeded: hpMax,
    loaded: false,
    hurt: 0,
    shot: 9,
    taunt: 0,
    hitRight: Math.max(92, 122 - game.level * 4),
    get cameraTarget() {
      return [RING_X, 300];
    },
    lateText: ['시간이 다 됐어요. 돌려서 채우고, 눌러서 쏘세요!', 'Too slow. Turn to load, press to shoot!'],
    phrase() {
      return task.loaded
        ? {
          kind: 'shoot',
          ko: '쏴!',
          en: 'SHOOT!',
          line: [
            '대왕이 동그라미 안에 들어올 때 아무 데나 눌러 쏴!',
            'Press anywhere when the king is inside the ring!',
          ],
        }
        : {
          kind: 'wind',
          ko: '돌려!',
          en: 'WIND IT!',
          line: ['손잡이를 빙글빙글 돌려서 대포를 장전해!', 'Turn the handle round and round to load the cannon!'],
        };
    },

    kingX(t) {
      return RING_X + 236 * Math.sin(startPhase + kingSpeed * Math.max(0, t));
    },

    highlights() {
      return [{ x: CRANK_X, y: CRANK_Y, r: 164 }];
    },

    guide() {
      return task.loaded
        ? { kind: 'press', points: [[RING_X, 590]], tag: ['안에 들어오면 누르기', 'PRESS WHEN INSIDE'] }
        : { kind: 'circle', points: [[CRANK_X, CRANK_Y]], r: CRANK_RADIUS };
    },

    cursor() {
      return task.loaded ? 'press' : game.pointer.down ? 'grabbing' : 'grab';
    },

    move(x, y, time, lastX, lastY) {
      if (task.loaded || game.result || (time < 0 && !game.pointer.down)) return;
      crank.move(x, y, lastX, lastY);
      if (time < 0 && crank.turned > 0.4) {
        game.begin();
      }
      if (crank.progress() >= 1) {
        task.loaded = true;
        task.ready = game.wall;
        game.sound.clang();
        game.effects.ring(RING_X, 540, GOLD);
        game.zoomIn(0.3);
      }
    },

    down(x, y, time) {
      if (!task.loaded || game.result || game.wall - task.ready < 0.12) return;
      task.loaded = false;
      task.shot = 0;
      game.sound.fling();
      game.sound.boom();
      game.shake(0.35);
      const kx = task.kingX(time);
      if (Math.abs(kx - RING_X) < task.hitRight) {
        task.hitsLeft--;
        task.hurt = 0.5;
        game.freeze(0.08);
        game.sound.bosshit();
        game.effects.spark(RING_X, 270, 26, GOLD);
        game.effects.confetti(RING_X, 270, 18);
        if (task.hitsLeft <= 0) {
          task.kend = kx;
          game.sound.roar();
          return game.win(game.speed());
        }
        crank.reset(need * 0.85);
      } else {
        task.taunt = 0.8;
        game.sound.laugh();
        crank.reset(need * 0.45);
      }
    },

    update(time, dt) {
      task.shot += dt;
      task.hurt = Math.max(0, task.hurt - dt);
      task.taunt = Math.max(0, task.taunt - dt);
      crank.speed *= Math.exp(-dt * 8);
      if (!task.loaded) {
        crank.turned = Math.max(0, crank.turned);
      }
    },

    draw(ctx, time, result, since) {
      const wall = game.wall;
      const x = task.kend ?? task.kingX(time);
      const on = Math.abs(x - RING_X) < task.hitRight;
      const win = result === 'win';
      const col = on ? GREEN : '#fff';

      // the shelf he runs along
      plank(ctx, 560, 352, 620, 30, WOOD);
      for (const q of [600, 1120]) {
        box(ctx, q, 380, 34, 280, 6, darker(WOOD, 0.3), 8);
      }
      if (!result) {
        ctx.globalAlpha = task.loaded ? 1 : 0.32;
        ctx.save();
        ctx.setLineDash([26, 20]);
        line(ctx, RING_X, 440, RING_X, 384, 12, task.loaded ? col : '#fff');
        ctx.restore();
        circle(ctx, RING_X, 262, task.hitRight + 6, null, 19, INK);
        circle(ctx, RING_X, 262, task.hitRight + 6, null, on && task.loaded ? 14 : 8, col);
        for (let i = 0; i < 4; i++) {
          const a = (i * TAU) / 4;
          line(
            ctx,
            RING_X + Math.cos(a) * (task.hitRight - 8),
            262 + Math.sin(a) * (task.hitRight - 8),
            RING_X + Math.cos(a) * (task.hitRight + 24),
            262 + Math.sin(a) * (task.hitRight + 24),
            9,
            col,
          );
        }
        ctx.globalAlpha = 1;
      }
      if (win) {
        flyOff(ctx, since, x, 262, 1);
      } else {
        const v = Math.cos(startPhase + kingSpeed * Math.max(0, time));
        for (const side of [-1, 1]) {
          line(ctx, x + side * 26, 330, x + side * 26 + Math.sin(wall * 22 + side) * 22, 356, 15, '#5a2a9a');
        }
        king(ctx, x, 262 - Math.abs(Math.sin(wall * 12)) * 8, 0.82, {
          mood: result || task.taunt ? 'laugh' : task.hurt ? 'hurt' : task.loaded ? 'sweat' : 'smug',
          t: wall,
          rot: v * 0.1,
          sq: task.hurt ? 0.15 * Math.sin(task.hurt * 60) : 0,
          look: [Math.sign(v), 0],
        });
      }
      if (task.shot < 0.16) {
        const u = task.shot / 0.16;
        circle(ctx, RING_X, lerp(430, 262, u), 34, IRON, 8);
        burst(ctx, RING_X, 430, 70 * (1 - u * 0.4), '#ff9b3d', '#fff3c4', u);
      }
      const rec = task.shot < 0.3 ? (1 - task.shot / 0.3) * 34 : 0;
      const pl = task.loaded ? 1 + 0.035 * Math.sin(wall * 14) : 1;
      const loaded = task.loaded ? 1 : crank.progress();
      shadow(ctx, RING_X, 664, 170, 20, 0.5);
      drawAt(ctx, RING_X, 560 + rec, pl, 0, (ctx) => {
        ctx.beginPath();
        ctx.moveTo(-54, -112);
        ctx.lineTo(54, -112);
        ctx.lineTo(76, 44);
        ctx.quadraticCurveTo(0, 90, -76, 44);
        ctx.closePath();
        ctx.fillStyle = metal(ctx, -76, 0, 76, 0, task.loaded ? '#3fae6a' : '#5b628f');
        ctx.fill();
        fillAndStroke(ctx, null, 10);
        box(ctx, -66, -134, 132, 36, 14, task.loaded ? '#fff' : '#8f97b8', 9);
        box(ctx, -34, -80, 68, 116, 14, '#1b1230', 6);
        box(ctx, -26, -72 + 100 * (1 - loaded), 52, 100 * loaded, 8, task.loaded ? GREEN : '#ff9b3d', 0);
        for (const side of [-1, 1]) {
          circle(ctx, side * 88, 58, 42, WOOD, 9);
          circle(ctx, side * 88, 58, 12, GOLD, 5);
        }
      });
      const DL = task.loaded || result ? 0.55 : 1;
      shadow(ctx, CRANK_X, 664, 170, 20, 0.5);
      for (const side of [-1, 1]) {
        limb(ctx, CRANK_X + side * 86, 652, CRANK_X, CRANK_Y, 26, '#5a4a8a');
      }
      circle(ctx, CRANK_X, CRANK_Y, 154, '#3c3264', 10);
      ctx.beginPath();
      ctx.arc(CRANK_X, CRANK_Y, 138, -Math.PI / 2, -Math.PI / 2 + TAU * loaded);
      ctx.lineWidth = 20;
      ctx.lineCap = 'round';
      ctx.strokeStyle = task.loaded ? '#7a7398' : GREEN;
      ctx.stroke();
      drawAt(ctx, CRANK_X, CRANK_Y, 1, crank.angle, (ctx) => {
        circle(ctx, 0, 0, 118, DL < 1 ? '#7a7398' : '#ff8a5c', 8);
        for (let i = 0; i < 5; i++) {
          const a = ((i + 0.5) * TAU) / 5;
          circle(ctx, Math.cos(a) * 74, Math.sin(a) * 74, 20, '#3c3264', 6);
        }
        limb(ctx, 0, 0, CRANK_RADIUS, 0, 22, GOLD);
        circle(ctx, 0, 0, 26, GOLD, 8);
        circle(ctx, CRANK_RADIUS, 0, 25, RED, 8);
      });
      const heroX = 118;
      const heroY = 436;
      const heroScale = 1.26;
      if (win) {
        cheer(ctx, heroX, heroY, heroScale, since, wall);
      } else if (result) {
        sooty(ctx, heroX, heroY, heroScale, since);
      } else {
        shadow(ctx, heroX, 684, 96, 16);
        const a = task.loaded
          ? [heroX + 130, heroY - 40]
          : [CRANK_X + Math.cos(crank.angle) * CRANK_RADIUS - 6, CRANK_Y + Math.sin(crank.angle) * CRANK_RADIUS];
        person(ctx, heroX, heroY, heroScale, {
          mood: task.loaded ? 'focus' : Math.abs(crank.speed) > 0.05 ? 'effort' : 'ok',
          look: [1, -0.4],
          t: wall,
          legs: 'wide',
          arms: [[-50, 104], null],
        });
        arm(ctx, heroX + 41 * heroScale + 8, heroY + 66 * heroScale, a[0], a[1], BLUE, '#ffcf9f', {
          w: 27,
          r: 24,
          bend: 0.35,
        });
        hearts(ctx, task, 1000, 402);
      }
    },
  };
  return task;
}

export const cannonBoss = {
  make: bossCannon,
  ko: '달리기 대왕!',
  en: 'RUNAWAY KING!',
  line: ['손잡이를 빙글빙글 돌려서 대포를 장전해!', 'Turn the handle round and round to load the cannon!'],
};
