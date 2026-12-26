import { trailOf } from '../core/controls.js';
import { CX, clamp, lerp, outBack, outCubic } from '../core/math.js';
import {
  GOLD,
  INK,
  WOOD,
  drawAt,
  curve,
  ellipse,
  fillAndStroke,
  line,
  polygon,
  shadow,
  star,
  starPath,
} from '../draw/brush.js';
import { MOVE_SIDE } from '../draw/hints.js';
import { person } from '../draw/people.js';
import { bomb, boomCloud, burst, plank, puffs, trophy } from '../draw/props.js';

// ---------------------------------------------------------------- move the basket.  '' catch the cup, mind the bombs | three: one after another | dodge: let every bomb fall past
function catchIt(game) {
  const variant = game.variant;
  const fallTime = (1.95 / Math.pow(game.pace, 0.75)) * (game.stage === 1 ? 1.1 : 1);
  const side = game.random() < 0.5 ? -1 : 1;
  const thrownFrom = CX + side * (60 + game.random() * 220);
  const halfWidth = Math.max(66, 106 - game.level * 4.4) + (variant === 'three' ? 6 : 0);
  const RIM_Y = 498;
  const TOP = 262;
  const items = [];
  const fall = (sx, x1, kind, d, A = 0, f = fallTime) => ({
    x1,
    kind,
    d,
    f,
    sx,
    x: (u) => lerp(sx, x1, u) + A * Math.sin(u * Math.PI * 2) * (1 - u),
    y: (u) => lerp(TOP, RIM_Y, u * u * 0.8 + u * 0.2),
  });
  const sway = Math.min(170, 20 + game.level * 18) * (game.random() < 0.5 ? -1 : 1);
  const who = Math.floor(game.random() * 12);
  if (variant === 'three') {
    let x = CX;
    for (let i = 0; i < 3; i++) {
      let nx;
      do {
        nx = 200 + game.random() * 880;
      } while (Math.abs(nx - x) < 170 || Math.abs(nx - x) > 430);
      items.push(
        fall(
          thrownFrom + (i - 1) * 40,
          nx,
          'cup',
          (i * 1.02) / Math.pow(game.pace, 0.4),
          0,
          Math.max(fallTime * 1.05, 1.25),
        ),
      );
      x = nx;
    }
  } else if (variant === 'dodge') {
    const n = Math.min(6, 4 + Math.floor(game.level / 4));
    let hole = CX;
    for (let i = 0; i < n; i++) {
      const aim = i % 2 === 0;
      const x = clamp(aim ? hole + (game.random() - 0.5) * 60 : 150 + game.random() * 980, 120, 1160);
      if (aim) {
        hole = clamp(hole + (game.random() < 0.5 ? -1 : 1) * (230 + game.random() * 170), 170, 1110);
      }
      items.push(
        fall(
          thrownFrom + ((i % 3) - 1) * 50,
          x,
          'bomb',
          (i * 0.46) / Math.pow(game.pace, 0.5),
          i % 2 ? sway * 0.4 : 0,
          fallTime * 1.05,
        ),
      );
    }
  } else {
    let landsAt;
    do {
      landsAt = 200 + game.random() * 880;
    } while (Math.abs(landsAt - thrownFrom) < 190 || Math.abs(landsAt - thrownFrom) > 620);
    items.push(fall(thrownFrom, landsAt, 'cup', 0, sway));
    const nb = game.level < 1 || (game.firstTime && game.stage < 2) ? 0 : game.level < 5 ? 1 : 2;
    for (let i = 0; i < nb; i++) {
      let bx;
      let k = 0;
      do {
        bx = 150 + game.random() * 980;
      } while ((Math.abs(bx - landsAt) < 240 || (items[1] && Math.abs(bx - items[1].x1) < 160)) && k++ < 99);
      items.push(fall(thrownFrom, bx, 'bomb', 0.1 + i * 0.14, -sway));
    }
  }
  const places = trailOf();
  const cups = items.filter((i) => i.kind === 'cup');
  const hasBomb = items.some((i) => i.kind === 'bomb');
  const end = Math.max(...(cups.length ? cups : items).map((i) => i.d + i.f)) + (variant === 'dodge' ? 0.12 : 0);
  const task = {
    timed: true,
    follow: 1,
    fixedLimit: end,
    par: 0,
    items,
    hw: halfWidth,
    x: CX,
    held: 0,
    vx: 0,
    line:
      variant === 'three'
        ? ['{m}떨어지는 트로피 3개를 바구니로 다 받아!', '{m} to catch all 3 trophies!']
        : variant === 'dodge'
          ? ['{m}떨어지는 폭탄을 다 피해!', '{m} left and right to dodge every bomb!']
          : hasBomb
            ? ['{m}트로피를 받아! 폭탄은 피해!', '{m} to catch the trophy, not the bomb!']
            : ['{m}떨어지는 트로피를 바구니로 받아!', '{m} to catch the falling trophy!'],
    get cameraTarget() {
      return [task.x, 480];
    },

    phaseOf(it, t) {
      return clamp((t - it.d) / it.f, 0, 1.2);
    },

    move(x, y, time) {
      const n = clamp(x, 80, 1200);
      places.put(time, n, task.x);
      task.vx = clamp(n - task.x, -40, 40);
      task.x = n;
    },

    down(x, y, time) {
      task.move(x, y, time);
    },

    cursor() {
      return 'move';
    },

    highlights() {
      return [
        { x: task.x, y: variant === 'dodge' ? 560 : 520, r: 112 },
        { x: thrownFrom, y: 254, r: 72 },
      ];
    },

    guide() {
      const a = clamp(task.x, 260, 1020);
      const b = variant === 'dodge' ? (a < CX ? a + 260 : a - 260) : items[0].x1;
      const d = Math.abs(b - a) < 150 ? (a < CX ? a + 240 : a - 240) : b;
      return {
        kind: 'move',
        points: [
          [a, 600],
          [clamp(d, a - 330, a + 330), 600],
        ],
        tag: MOVE_SIDE(game),
      };
    },

    update(time, dt) {
      task.vx *= Math.exp(-dt * 9);
      if (game.result || time < 0) return;
      const basket = game.wait ? places.at(time - game.wait, task.x) : task.x;
      // a bomb that is down, but still waits for a touch: until it is settled no cup is caught early
      const bombWaits =
        game.wait && items.some((i) => i.kind !== 'cup' && !i.done && (time - i.d) / i.f >= 0.955);
      for (const item of items) {
        const now = (time - item.d) / item.f;
        if (now < 0.955 || item.done) continue;
        const bad = item.kind !== 'cup';
        const u = (time - game.wait - item.d) / item.f;
        // a cup is caught at once; what goes wrong waits for a touch that is still on its way
        const caught = !bad && !bombWaits && now <= 1.12 && Math.abs(item.x(Math.min(now, 1)) - task.x) < halfWidth + 6;
        if (u < 0.955 && !caught) continue;
        const itemX = item.x(Math.min(caught ? now : u, 1));
        const d = Math.abs(itemX - (caught ? task.x : basket));
        if (d < halfWidth + (bad ? -28 : 6)) {
          item.done = true;
          if (bad) {
            task.hitB = item;
            game.sound.boom();
            game.effects.boom(task.x, RIM_Y);
            game.shake(0.4);
            return game.fail(
              'bomb',
              variant === 'dodge'
                ? ['폭탄에 맞았어요. 빈 곳으로 피하세요!', 'A bomb hit you. Move to the gap!']
                : ['폭탄을 받았어요. 트로피만 받으세요!', 'That was a bomb. Catch the trophy!'],
            );
          }
          task.held++;
          task.got = game.wall;
          task.q = Math.min(task.q ?? 1, clamp(1.15 - d / halfWidth));
          game.sound.clang();
          game.effects.ring(itemX, RIM_Y - 30, GOLD);
          if (task.held === cups.length) {
            game.effects.confetti(itemX, RIM_Y - 90, 44);
            return game.win(task.q, task.q > 0.88);
          }
          game.effects.confetti(itemX, RIM_Y - 90, 14);
          game.zoomIn(0.25);
          continue;
        }
        if (u > 1.12) {
          item.done = true;
          if (!bad) {
            game.effects.spark(itemX, 630, 20, GOLD);
            game.effects.chip(itemX, 630, 10, GOLD);
            task.miss = itemX;
            game.sound.smash();
            return game.fail('drop', [
              '트로피를 놓쳤어요. 노란 그림자로 가세요!',
              'You missed it. Go to the yellow shadow!',
            ]);
          }
          game.sound.puff();
          item.boom = game.wall;
          if (variant === 'dodge') {
            task.near = Math.min(task.near ?? 999, d);
            if (items.every((q) => q.done)) {
              game.sound.clang();
              game.effects.confetti(task.x, 440, 40);
              return game.win(clamp(1.35 - task.near / 420), task.near < 160);
            }
          }
        }
      }
    },

    timeout() {
      return true;
    },

    draw(ctx, time, result, since) {
      // a shelf with a clumsy friend on it
      const played = Math.max(0, time);
      const wall = game.wall;
      const win = result === 'win';
      const lose = result === 'fail';
      const dodge = variant === 'dodge';
      const heroScale = 1.12;
      const heroY = 642 - 196 * heroScale;
      plank(ctx, thrownFrom - 150, 292, 300, 30, WOOD);
      for (const side of [-1, 1]) {
        curve(
          ctx,
          [
            [thrownFrom + side * 130, 292],
            [thrownFrom + side * 130, 40],
            [thrownFrom + side * 130, -60],
          ],
          9,
          INK,
        );
      }
      person(ctx, thrownFrom, 210, 0.78, {
        who,
        headset: false,
        mood: lose ? 'scared' : win ? 'happy' : played > 0 ? 'shock' : 'ok',
        t: wall,
        look: [0, 1],
        arms:
          played > 0
            ? [
              [-64, 6],
              [64, 6],
            ]
            : [
              [-24, 70],
              [24, 70],
            ],
        hands: ['open', 'open'],
      });
      if (played <= 0 && !result) {
        (dodge ? bomb : trophy)(ctx, thrownFrom, 262, 0.72, dodge ? wall : 0);
      }
      for (const item of items) {
        if (item.boom && wall - item.boom < 0.5) {
          const u = (wall - item.boom) / 0.5;
          ctx.globalAlpha = 1 - u;
          burst(ctx, item.x1, 626, 74 * outCubic(u * 2), '#ff9b3d', '#fff3c4', u);
          ctx.globalAlpha = 1;
        }
        if (item.done || result) continue;
        const u = task.phaseOf(item, played);
        if (u <= 0 && (variant || item.d > 0)) continue;
        const r = lerp(34, 92, u);
        const cupc = item.kind === 'cup';
        ctx.save();
        ctx.globalAlpha = 0.4 + 0.5 * u;
        ellipse(ctx, item.x1, 650, r, r * 0.22, cupc ? GOLD : '#ff4d5e', 6);
        if (cupc) {
          polygon(
            ctx,
            [
              [item.x1, 622],
              [item.x1 - 17, 600 - Math.abs(Math.sin(wall * 7)) * 9],
              [item.x1 + 17, 600 - Math.abs(Math.sin(wall * 7)) * 9],
            ],
            GOLD,
            5,
          );
        } else {
          line(ctx, item.x1 - 13, 640, item.x1 + 13, 660, 8, INK);
          line(ctx, item.x1 + 13, 640, item.x1 - 13, 660, 8, INK);
        }
        ctx.restore();
      }
      shadow(ctx, task.x, 654, 90, 16, 0.5);
      const run = Math.abs(task.vx) > 3;
      const lean = clamp(task.vx * 0.012, -0.3, 0.3);
      const it0 = items.find((i) => !i.done) || items[0];
      const look = [clamp((it0.x(task.phaseOf(it0, played)) - task.x) / 200, -1, 1), -0.9];
      const basket = (x, y, k, tilt = 0) =>
        drawAt(ctx, x, y, k, tilt, (ctx) => {
          ellipse(ctx, 0, -30, halfWidth, 22, '#5a2f1a', 8);
          for (let i = 0; i < task.held; i++) {
            trophy(ctx, (i - (task.held - 1) / 2) * 56, -48 - (i % 2) * 8, 0.72, (i - 1) * 0.2);
          }
          ctx.beginPath();
          ctx.moveTo(-halfWidth, -30);
          ctx.quadraticCurveTo(-halfWidth * 0.9, 52, -halfWidth * 0.62, 56);
          ctx.lineTo(halfWidth * 0.62, 56);
          ctx.quadraticCurveTo(halfWidth * 0.9, 52, halfWidth, -30);
          ctx.quadraticCurveTo(0, 6, -halfWidth, -30);
          ctx.closePath();
          fillAndStroke(ctx, '#e8a24a', 8, INK, [0, 10, halfWidth, 44]);
          ctx.save();
          ctx.clip();
          for (let i = -6; i < 7; i++) {
            line(ctx, i * 26 - 14, -34, i * 26 + 10, 60, 4, 'rgba(110,50,16,.45)');
            line(ctx, i * 26 + 14, -34, i * 26 - 10, 60, 4, 'rgba(110,50,16,.45)');
          }
          ctx.restore();
          curve(
            ctx,
            [
              [-halfWidth, -30],
              [0, 6],
              [halfWidth, -30],
            ],
            13,
            INK,
          );
          curve(
            ctx,
            [
              [-halfWidth, -30],
              [0, 6],
              [halfWidth, -30],
            ],
            6,
            '#ffd08a',
          );
        });
      if (lose && task.hitB) {
        boomCloud(ctx, task.x, 420, clamp(since), 0.66);
        person(ctx, task.x, heroY + 8, heroScale, {
          mood: 'soot',
          t: since + 1,
          legs: 'stand',
          arms: [
            [-58, 112],
            [58, 112],
          ],
        });
        drawAt(ctx, task.x + 120, 640, 0.8, 2.4, (ctx) =>
          dodge ? 0 : ellipse(ctx, 0, 0, halfWidth * 0.8, 18, '#5a2f1a', 7),
        );
      } else if (lose) {
        const m = task.miss ?? cups[0].x1;
        person(ctx, task.x, heroY + 66, heroScale, {
          mood: 'cry',
          t: since + 0.4,
          legs: 'sit',
          look: [Math.sign(m - task.x), 0.5],
          arms: [
            [-46, 40],
            [46, 40],
          ],
        });
        drawAt(ctx, m, 632, 1, 0, (ctx) => {
          trophy(ctx, -30, -6, 0.8, -1.3);
          for (let i = 0; i < 4; i++) {
            star(ctx, 30 + i * 22, -4 - Math.abs(Math.sin(since * 6 + i)) * 26 * Math.exp(-since * 2), 10, GOLD, 4);
          }
        });
      } else if (win) {
        const hop = Math.abs(Math.sin(since * 10)) * 34;
        if (dodge) {
          for (let i = 0; i < 4; i++) {
            puffs(ctx, 180 + i * 300, 640, 34, '#8c819f', wall + i, 5, i);
          }
          person(ctx, task.x, heroY - hop, heroScale, {
            mood: 'smug',
            t: wall,
            legs: 'wide',
            arms: [
              [-60, 100],
              [68, -30],
            ],
          });
        } else {
          starPath(ctx, task.x, 316 - hop, 150 * outBack(since * 4), 12, 0.55, since);
          ctx.fillStyle = 'rgba(255,240,170,.7)';
          ctx.fill();
          person(ctx, task.x, heroY - hop, heroScale, {
            mood: 'happy',
            t: wall,
            legs: hop > 14 ? 'jump' : 'stand',
            arms: [
              [-30, -84],
              [30, -84],
            ],
            hands: ['open', 'open'],
          });
          trophy(ctx, task.x, 316 - hop, 1.35, Math.sin(since * 8) * 0.08);
          for (let i = 1; i < task.held; i++) {
            trophy(ctx, task.x + (i % 2 ? 1 : -1) * 124, 366 - hop, 0.95, (i % 2 ? 1 : -1) * 0.25);
          }
        }
      } else {
        person(ctx, task.x, heroY, heroScale, {
          mood: dodge ? 'scared' : 'focus',
          look: look,
          t: wall,
          lean,
          legs: run ? wall * 22 : 'wide',
          arms: dodge
            ? [
              [-64, 30],
              [64, 30],
            ]
            : [
              [(-halfWidth * 0.78) / heroScale, 46],
              [(halfWidth * 0.78) / heroScale, 46],
            ],
          hands: dodge ? ['open', 'open'] : ['fist', 'fist'],
        });
        if (!dodge) {
          const k = task.got ? Math.exp(-(wall - task.got) * 9) : 0;
          basket(task.x, heroY + 86 + k * 14, [1 + k * 0.08, 1 - k * 0.08], lean * 0.5);
        }
      }
      if (!result || dodge) {
        for (const item of items) {
          if (item.done) continue;
          const u = task.phaseOf(item, played);
          const x = item.x(Math.min(1, u));
          const y = item.y(u);
          if (played <= item.d) continue;
          ctx.save();
          ctx.globalAlpha *= 0.4;
          line(ctx, x, y - 70 - u * 50, x, y - 56, 12, '#fff');
          ctx.restore();
          if (item.kind === 'bomb') {
            bomb(ctx, x, y, 1.05, wall, Math.sin(time * 7) * 0.4);
          } else {
            trophy(ctx, x, y, 1.05, Math.sin(time * 7) * 0.4);
          }
        }
      }
    },
  };
  return task;
}

export const catchTask = {
  make: catchIt,
  ko: '받아!',
  en: 'CATCH!',
  fromStage: 1,
  variants: {
    three: { fromStage: 2, ko: '셋 다 받아!', en: 'CATCH ALL 3!' },
    dodge: { fromStage: 2, fromRun: 2, ko: '피해!', en: 'DODGE!', icon: 'bomb' },
  },
};
