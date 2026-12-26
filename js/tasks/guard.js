import { trailOf } from '../core/controls.js';
import { CX, clamp, lerp, outBack, wrap } from '../core/math.js';
import { shuffle } from '../core/random.js';
import { GOLD, INK, WHITE, drawAt, circle, ellipse, line, polygon, shadow, star } from '../draw/brush.js';
import { MOVE_SHIELD, doneMark, tag } from '../draw/hints.js';
import { king, person } from '../draw/people.js';
import { gift, splat, tomato } from '../draw/props.js';

// ---------------------------------------------------------------- turn the shield towards what flies in.  gift: let the presents through
function guard(game) {
  const variant = game.variant;
  const count = Math.min(5, 3 + Math.floor(game.level / 3)) + (variant ? 1 : 0);
  const HERO_X = CX;
  const HERO_Y = 398;
  const SHIELD_REACH = 146;
  const half = Math.max(0.58, 0.84 - game.level * 0.032);
  const gap = 1.08 / Math.pow(game.pace, 0.5);
  const fly = 1.5 / Math.pow(game.pace, 0.3);
  const list = [];
  const SECTORS = [
    [-0.32, 0.55],
    [Math.PI - 0.55, Math.PI + 0.32],
    [-0.95, -0.5],
    [Math.PI + 0.5, Math.PI + 0.95],
  ];
  let last = -1;
  const pick = () => {
    let k;
    do {
      k = Math.floor(game.random() * 4);
    } while (k === last);
    last = k;
    return lerp(SECTORS[k][0], SECTORS[k][1], game.random());
  };

  for (let i = 0; i < count; i++) {
    list.push({ a: pick(), d: (game.level < 6 ? 0.4 : 0.2) + i * gap, gift: false });
  }

  if (variant) {
    const ks = shuffle(
      [...Array(count - 1).keys()].map((i) => i + 1),
      game.random,
    ).slice(0, game.level < 6 ? 1 : 2);
    for (const k of ks) {
      list[k].gift = true;
      for (
        let j = 0;
        j < 30 && [list[0], list[k - 1], list[k + 1]].some((q) => q && Math.abs(wrap(q.a - list[k].a)) < 0.7);
        j++
      ) {
        list[k].a = pick();
      }
    }
  }
  const START_FAR = 640;
  const turns = trailOf();
  const task = {
    timed: true,
    fixedLimit: list[count - 1].d + fly + 0.05,
    par: 0,
    list,
    total: count,
    a: -Math.PI / 2,
    half,
    heroX: HERO_X,
    heroY: HERO_Y,
    count: 0,
    cameraTarget: [HERO_X, HERO_Y],
    r(p, t) {
      return Math.max(58, START_FAR - ((t - p.d) / fly) * (START_FAR - 58));
    },

    aim(x, y, time) {
      if (Math.hypot(x - HERO_X, y - HERO_Y) > 20) {
        const a = Math.atan2(y - HERO_Y, x - HERO_X);
        turns.put(time, a, task.a);
        task.a = a;
      }
    },

    move(x, y, time) {
      task.aim(x, y, time);
    },

    down(x, y, time) {
      task.aim(x, y, time);
    },

    cursor() {
      return 'move';
    },

    src(p) {
      const x = HERO_X + Math.cos(p.a) * 500;
      const y = HERO_Y + Math.sin(p.a) * 500;
      return [clamp(x, 90, 1190), clamp(y, 256, 590)];
    },

    highlights() {
      return [
        { x: HERO_X, y: HERO_Y, r: SHIELD_REACH + 34 },
        { x: task.src(list[0])[0], y: task.src(list[0])[1], r: 74 },
        ...list
          .filter((p) => p === task.gift0)
          .map((p) => ({ x: task.src(p)[0], y: task.src(p)[1] + 14, w: 190, h: 210, quiet: true })),
        ...(variant ? [{ x: task.src(list[0])[0], y: task.src(list[0])[1] + 108, w: 140, h: 40, quiet: true }] : []),
      ];
    },

    guide() {
      const p = list.find((q) => !q.done && !q.gift) || list[0];
      const a0 = task.a;
      const d = wrap(p.a - a0);
      const pts = [];
      for (let i = 0; i <= 12; i++) {
        pts.push([HERO_X + Math.cos(a0 + (d * i) / 12) * 216, HERO_Y + Math.sin(a0 + (d * i) / 12) * 216]);
      }
      return { kind: 'move', oneWay: true, points: pts, tag: MOVE_SHIELD(game), at: [HERO_X, 606] };
    },
    gift0: list.find((p) => p.gift),
    update(time) {
      if (game.result || time < 0) return;
      for (const item of list) {
        if (item.done || time < item.d) continue;
        const now = task.r(item, time);
        // after a slow frame it may have flown past the shield since the last look
        const atShield = (r, before = START_FAR) =>
          r < SHIELD_REACH + 26 && (r > SHIELD_REACH - 34 || before >= SHIELD_REACH + 26);
        const blocked = !item.gift && atShield(now, item.now) && Math.abs(wrap(item.a - task.a)) < half;
        // a tomato is stopped at once; what goes wrong waits for a touch that is still on its way
        let settled = time - game.wait;
        if (game.wait && !item.gift) {
          // not later than the last moment at the shield
          const passes = item.d + ((START_FAR - SHIELD_REACH + 33) / (START_FAR - 58)) * fly;
          if ((item.r ?? START_FAR) > SHIELD_REACH - 32) settled = Math.min(settled, passes);
        }
        const r = blocked ? now : task.r(item, settled);
        const turned = blocked || !game.wait ? task.a : turns.at(settled, task.a);
        const d = Math.abs(wrap(item.a - turned));
        const stopped = blocked || (atShield(r, item.r) && d < half);
        item.now = now;
        item.r = r;
        if (stopped) {
          item.done = game.wall;
          item.hit = 1;
          const x = HERO_X + Math.cos(item.a) * SHIELD_REACH;
          const y = HERO_Y + Math.sin(item.a) * SHIELD_REACH;
          if (item.gift) {
            game.sound.wrong();
            task.why = 'gift';
            game.effects.puff(x, y, 10, '#ff8fc0');
            return game.fail('gift', [
              '선물을 막았어요. 선물은 그냥 받으세요!',
              'You blocked a present. Let presents in!',
            ]);
          }
          task.count++;
          task.countick = game.wall;
          task.q = Math.min(task.q ?? 1, clamp(1.25 - d / half));
          game.sound.block(task.count);
          game.effects.spark(x, y, 16, WHITE);
          game.zoomIn(0.2);
        } else if (r <= 70) {
          item.done = game.wall;
          if (item.gift) {
            game.sound.pad(3);
            game.effects.ring(HERO_X, HERO_Y, '#ff8fc0');
            task.count++;
            task.gifts = (task.gifts || 0) + 1;
          } else {
            task.hurt = item;
            game.sound.splat();
            game.effects.spark(HERO_X, HERO_Y, 20, '#ff5340');
            game.shake(0.3);
            return game.fail('hit', [
              '토마토에 맞았어요. 방패를 그쪽으로 돌리세요!',
              'Splat! Turn the shield towards the tomato!',
            ]);
          }
        }
      }
      if (task.count === count) {
        game.effects.confetti(HERO_X, HERO_Y, 44);
        game.win(task.q ?? 0.7, task.q > 0.85);
      }
    },

    timeout() {
      return true;
    },

    draw(ctx, time, result, since) {
      // a little round stage
      const wall = game.wall;
      const win = result === 'win';
      const lose = result === 'fail';
      const heroScale = 1.22;
      const figureY = HERO_Y - 60;
      ellipse(ctx, HERO_X, 640, 210, 44, '#7a4a2a', 9);
      ellipse(ctx, HERO_X, 628, 210, 44, '#c98f5a', 8);
      ellipse(ctx, HERO_X, 626, 168, 31, null, 5);
      shadow(ctx, HERO_X, 620, 90, 16, 0.5);
      for (const item of list) {
        const thrower = task.src(item);
        const W0 = time - item.d + 0.6;
        const up = result
          ? 0
          : time < 0 && (item === list[0] || item === task.gift0)
            ? 1
            : clamp(W0 * 5) * clamp((item.d + fly * 0.75 - time) * 5);
        if (up <= 0 || (item.done && !result)) continue;
        const dx = thrower[0] < CX ? -1 : 1;
        drawAt(ctx, thrower[0] + dx * (1 - up) * 160, thrower[1], 0.62, 0, (ctx) =>
          king(ctx, 0, 0, 1, { mood: 'laugh', t: wall, col: item.gift ? '#ff7fb8' : '#8a3ffc' }),
        );
        if (time < item.d) {
          (item.gift ? gift : (ctx, x, y, s) => tomato(ctx, x, y, 42 * s))(
            ctx,
            thrower[0] - dx * 62,
            thrower[1] - 40 - Math.abs(Math.sin(wall * 8)) * 10,
            0.95,
          );
        }
        const m = [HERO_X + Math.cos(item.a) * 262, HERO_Y + Math.sin(item.a) * 262];
        if (time < 0 && variant) {
          tag(
            ctx,
            item.gift ? (game.korean ? '막지 않기' : 'DON\'T BLOCK') : game.korean ? '막기' : 'BLOCK',
            thrower[0],
            thrower[1] + (item.gift ? 84 : 108),
            { ex: 0 },
            item.gift ? '#d8488c' : '#c2264a',
          );
        }
        if (time > 0 && time < item.d + fly * 0.4) {
          drawAt(ctx, m[0], m[1], 1 + 0.12 * Math.sin(wall * 12), item.a + Math.PI, (ctx) =>
            polygon(
              ctx,
              [
                [36, 0],
                [-14, -30],
                [-14, 30],
              ],
              item.gift ? '#ff8fc0' : '#ff4d5e',
              8,
            ),
          );
        }
      }
      if (win) {
        const jump = Math.abs(Math.sin(since * 9)) * 34;
        person(ctx, HERO_X, figureY + 20 - jump, heroScale, {
          mood: 'happy',
          t: wall,
          legs: jump > 14 ? 'jump' : 'wide',
          arms: [
            [-72, -14],
            [30, -70],
          ],
        });
        drawAt(ctx, HERO_X + 40, figureY - jump - 92, 0.9, 0, (ctx) => lid(ctx));
        if (task.gifts) {
          gift(ctx, HERO_X - 92, figureY - 40 - jump, 0.9, 0.2);
        }
      } else if (lose) {
        person(ctx, HERO_X, figureY + 20, heroScale, {
          mood: task.why === 'gift' ? 'cry' : 'dead',
          t: wall,
          legs: 'stand',
          rot: task.hurt ? -Math.cos(task.hurt.a) * 0.16 * Math.exp(-since * 2) : 0,
          arms: [
            [-54, 112],
            [54, 112],
          ],
        });
        if (task.hurt) {
          const x = HERO_X + Math.cos(task.hurt.a) * 26;
          const y = figureY + 14 + Math.sin(task.hurt.a) * 18;
          splat(ctx, x, y, 60 * outBack(since * 8), '#ff5340', 1);
          for (let i = 0; i < 3; i++) {
            line(ctx, x - 24 + i * 24, y + 20, x - 24 + i * 24, y + 40 + (i % 2) * 24 + since * 30, 11, '#ff5340');
          }
          star(ctx, x, y - 26, 20, '#3fae52', 5, 5, 0.4);
        } else if (task.why === 'gift') {
          for (let i = 0; i < 2; i++) {
            drawAt(ctx, HERO_X + 190, 600, 1, 0.5 + i, (ctx) => gift(ctx, 0, 0, 0.9, 0));
          }
        }
      } else {
        const k = task.countick ? Math.exp(-(wall - task.countick) * 12) * 16 : 0;
        const shieldX = HERO_X + Math.cos(task.a) * (SHIELD_REACH - k);
        const shieldY = HERO_Y + Math.sin(task.a) * (SHIELD_REACH - k);
        const front = Math.sin(task.a) > -0.2;
        const drawShield = () =>
          drawAt(ctx, shieldX, shieldY, 1, task.a, (ctx) => {
            ctx.beginPath();
            ctx.arc(-SHIELD_REACH, 0, SHIELD_REACH, -half, half);
            ctx.lineWidth = 58;
            ctx.lineCap = 'round';
            ctx.strokeStyle = INK;
            ctx.stroke();
            ctx.lineWidth = 40;
            ctx.strokeStyle = '#2f7fe0';
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(-SHIELD_REACH, 0, SHIELD_REACH + 8, -half * 0.9, half * 0.9);
            ctx.lineWidth = 11;
            ctx.strokeStyle = '#a9d8ff';
            ctx.stroke();
            star(ctx, 0, 0, 25, GOLD, 5);
          });
        if (!front) {
          drawShield();
        }
        const lx = (shieldX - HERO_X) / heroScale;
        const ly = (shieldY - figureY - 20) / heroScale;
        person(ctx, HERO_X, figureY + 20, heroScale, {
          mood: task.count ? 'focus' : 'scared',
          look: [Math.cos(task.a), Math.sin(task.a)],
          t: wall,
          legs: 'wide',
          lean: Math.cos(task.a) * 0.08,
          arms:
            Math.cos(task.a) < 0
              ? [
                [lx * 0.8, ly * 0.8],
                [54, 100],
              ]
              : [
                [-54, 100],
                [lx * 0.8, ly * 0.8],
              ],
        });
        if (front) {
          drawShield();
        }
      }
      for (const item of list) {
        const e = item.done ? wall - item.done : 0;
        if (item.done) {
          if (!item.hit || e > 0.5) continue;
          const x = HERO_X + Math.cos(item.a + e) * (SHIELD_REACH + e * 900);
          const y = HERO_Y + Math.sin(item.a + e) * (SHIELD_REACH + e * 700) + e * e * 900;
          if (item.gift) {
            gift(ctx, x, y, 0.9, e * 14);
          } else {
            tomato(ctx, x, y, 42, e * 14);
          }
          continue;
        }
        if (time < item.d || result) continue;
        const r = task.r(item, time);
        const x = HERO_X + Math.cos(item.a) * r;
        const y = HERO_Y + Math.sin(item.a) * r;
        for (let i = 1; i < 4; i++) {
          ctx.globalAlpha = 0.34 - i * 0.08;
          circle(
            ctx,
            x + Math.cos(item.a) * i * 30,
            y + Math.sin(item.a) * i * 30,
            34 - i * 7,
            item.gift ? '#ff8fc0' : '#ff5340',
            0,
          );
        }
        ctx.globalAlpha = 1;
        if (item.gift) {
          gift(ctx, x, y, 1.02, Math.sin(time * 9) * 0.2);
        } else {
          tomato(ctx, x, y, 46, time * 9);
        }
      }
      for (let i = 0; i < count; i++) {
        if (i < task.count) {
          doneMark(ctx, CX + (i - (count - 1) / 2) * 46, 652, 0.72);
        } else {
          circle(ctx, CX + (i - (count - 1) / 2) * 46, 652, 12, '#2a1f48', 5);
        }
      }
    },
  };
  return task;
}

const lid = (ctx) => {
  circle(ctx, 0, 0, 62, '#2f7fe0', 9);
  circle(ctx, 0, 0, 40, null, 7, '#a9d8ff');
  star(ctx, 0, 0, 24, GOLD, 5);
};

export const guardTask = {
  make: guard,
  ko: '막아!',
  en: 'BLOCK!',
  fromStage: 2,
  line: ['{m}토마토가 날아오는 쪽을 방패로 막아!', '{m} to turn the shield towards each tomato!'],
  variants: {
    gift: {
      fromStage: 3,
      ko: '토마토만 막아!',
      en: 'BLOCK TOMATOES ONLY!',
      line: ['{b} 방패를 돌려 토마토만 막고, 선물은 막지 마!', 'Turn the shield to block tomatoes, not presents!'],
    },
  },
};
