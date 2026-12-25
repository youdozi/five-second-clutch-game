import { clamp, lerp, nearest, outBack, smooth } from '../core/math.js';
import { shuffle } from '../core/random.js';
import {
  BLUE,
  GOLD,
  INK,
  RED,
  WOOD,
  drawAt,
  box,
  circle,
  ellipse,
  fillAndStroke,
  blend,
  line,
  polygon,
  shadow,
  star,
} from '../draw/brush.js';
import { doneMark, answerMark, missMark } from '../draw/hints.js';
import { king, person } from '../draw/people.js';
import { glove, plank, trophy } from '../draw/props.js';

// ---------------------------------------------------------------- keep your eye on the cup.  two: two prizes, four cups
function cups(game) {
  const variant = game.variant;
  const count = variant ? 4 : 3;
  const swaps = Math.min(variant ? 6 : 8, (variant ? 2 : 3) + Math.floor(game.level * 0.6));
  const dt = Math.max(0.21, 0.48 / Math.pow(game.pace, 0.7));
  const show = 0.5;
  const gap = variant ? 228 : 270;
  const prize = shuffle([...Array(count).keys()], game.random).slice(0, variant ? 2 : 1);
  const swapped = [];
  const CUP_Y = 506;
  let perm = [...Array(count).keys()];
  let last = -1;
  const perms = [perm.slice()];
  for (let i = 0; i < swaps; i++) {
    let a;
    let b;
    let q;
    do {
      a = Math.floor(game.random() * count);
      b = Math.floor(game.random() * count);
      q = Math.min(a, b) * 9 + Math.max(a, b);
    } while (a === b || q === last);
    last = q;
    swapped.push([a, b]);
    perm = perm.map((s) => (s === a ? b : s === b ? a : s));
    perms.push(perm.slice());
  }
  const firstSwap = show + 0.2;
  const ready = firstSwap + swaps * dt;
  const need = prize.length;
  const TABLE_X = 672;
  const task = {
    fixedLimit: ready + (1.9 + need * 0.6) / Math.pow(game.pace, 0.45),
    par: ready + need * 0.32,
    ready,
    total: count,
    target: swaps,
    prize,
    swingAt: swapped,
    found: [],
    bad: -1,
    eyes: 0,
    hot: -1,
    shuffleTime: 0,
    beatLength: dt,
    get cameraTarget() {
      return task.pos(prize[0], 99);
    },
    lateText: ['시간이 다 됐어요. 트로피는 여기 있었어요!', 'Too slow. The trophy was here!'],
    phrase() {
      if (task.shuffleTime < 0 || game.result) return null;
      return task.shuffleTime < ready
        ? {
          kind: 'watch',
          ko: '잘 봐!',
          en: 'WATCH!',
          line: variant
            ? ['트로피가 든 컵 두 개를 눈으로 따라가!', 'Keep your eyes on the two trophy buckets!']
            : ['트로피가 든 컵을 눈으로 따라가!', 'Keep your eyes on the trophy bucket!'],
        }
        : {
          kind: 'go' + variant,
          ko: '이제 눌러!',
          en: 'NOW PRESS!',
          line: variant
            ? ['트로피가 든 컵 두 개를 눌러!', 'Press the two buckets with trophies!']
            : ['트로피가 든 컵을 눌러!', 'Press the bucket with the trophy!'],
        };
    },

    pos(i, t = task.shuffleTime) {
      const slotX = (s) => TABLE_X + (s - (count - 1) / 2) * gap;
      const k = clamp((t - firstSwap) / dt, 0, swaps);
      const j = Math.min(swaps - 1, Math.floor(k));
      const u = k - j;
      if (k <= 0) return [slotX(perms[0][i]), CUP_Y];
      const a = perms[j][i];
      const b = perms[j + 1][i];
      const e = u * u * (3 - 2 * u);
      return [lerp(slotX(a), slotX(b), e), CUP_Y + (a === b ? 0 : (a < b ? -1 : 1) * Math.sin(e * Math.PI) * 66)];
    },

    highlights() {
      return prize.map((i) => ({ x: task.pos(i, 0)[0], y: CUP_Y - 40, r: 118 }));
    },

    guide(time) {
      if (time > 0) return null;
      return {
        kind: 'press',
        any: true,
        points: prize.map((i) => [task.pos(i, 0)[0] + 10, CUP_Y + 20]),
        tag: ['섞은 뒤에 누르기', 'PRESS AFTER THE SHUFFLE'],
      };
    },

    cursor() {
      return task.shuffleTime >= ready && task.hot >= 0 ? 'press' : 'ring';
    },

    over(x, y, t = 99) {
      return nearest(
        [...Array(count).keys()].map((i) => {
          const p = task.pos(i, t);
          return { x: p[0], y: p[1] - 10, w: gap - 30, h: 240, off: task.found.includes(i) };
        }),
        x,
        y,
      );
    },

    move(x, y) {
      task.hot = task.shuffleTime >= ready ? task.over(x, y) : -1;
    },

    update(time, d) {
      task.shuffleTime = time;
      task.eyes = Math.max(0, task.eyes - d * 4);
      const j = Math.floor((time - firstSwap) / dt);
      if (j >= 0 && j < swaps && j !== task.j) {
        task.j = j;
        game.sound.shuffle(j);
      }
    },

    down(x, y, time) {
      if (time < ready - 0.12) {
        task.eyes = 1;
        return;
      }
      // a press just before the shuffle ends counts for the bucket that is under it now
      const cup = task.over(x, y, time);
      if (cup < 0) return;
      if (!prize.includes(cup)) {
        task.bad = cup;
        game.sound.wrong();
        return game.fail('wrong', ['빈 컵이에요. 트로피는 여기 있었어요!', 'That one was empty. The trophy was here!']);
      }
      task.found.push(cup);
      game.sound.clang();
      const p = task.pos(cup, 99);
      game.effects.ring(p[0], p[1], GOLD);
      if (task.found.length === need) {
        game.effects.confetti(p[0], p[1] - 40, 44);
        game.win(game.speed());
      } else {
        game.zoomIn(0.25);
      }
    },

    draw(ctx, time, result, since) {
      const wall = game.wall;
      const win = result === 'win';
      const lose = result === 'fail';
      const busy = time > firstSwap && time < ready;
      const cupTime = result ? 99 : time;
      shadow(ctx, TABLE_X, 676, 520, 26, 0.5);

      // the king's own table
      king(ctx, TABLE_X, 296 + (lose ? -Math.abs(Math.sin(since * 10)) * 16 : 0), 1.22, {
        mood: lose ? 'laugh' : win ? 'dizzy' : time < ready ? 'smug' : 'sweat',
        t: wall,
        look: [0, 0.6],
      });
      ctx.beginPath();
      ctx.moveTo(TABLE_X - 470, 556);
      ctx.lineTo(TABLE_X + 470, 556);
      ctx.lineTo(TABLE_X + 540, 626);
      ctx.lineTo(TABLE_X - 540, 626);
      ctx.closePath();
      fillAndStroke(ctx, '#2f8f6a', 9);
      plank(ctx, TABLE_X - 548, 620, 1096, 42, WOOD);
      const swapNow = clamp((time - firstSwap) / dt, 0, swaps - 1);
      const moving = busy ? swapped[Math.floor(swapNow)] : null;
      for (const q of [-1, 1]) {
        let x = TABLE_X + q * 250;
        let y = 410;
        if (moving && !result) {
          const X = (s) => TABLE_X + (s - (count - 1) / 2) * gap;
          x = lerp(
            X(q < 0 ? Math.min(...moving) : Math.max(...moving)),
            X(q < 0 ? Math.max(...moving) : Math.min(...moving)),
            smooth((time - firstSwap) / dt - Math.floor(swapNow)),
          );
          y = 404 - q * 26;
        }
        glove(ctx, x, y + Math.sin(wall * 4 + q) * 5, 0.86, q * 0.35 + Math.PI, '#8a3ffc');
      }
      for (const i of [...Array(count).keys()].sort((a, b) => task.pos(a, cupTime)[1] - task.pos(b, cupTime)[1])) {
        const spot = task.pos(i, cupTime);
        const up0 = time < show + 0.1 ? 1 - smooth((time - show + 0.16) / 0.22) : 0;
        const open = task.found.includes(i) || task.bad === i || result;
        const lift = open ? (result ? outBack(since * 6) : 1) : prize.includes(i) ? up0 : 0;
        const hot = task.hot === i && !result && !open;
        shadow(ctx, spot[0], spot[1] + 92, 92, 16, 0.45);
        if (lift > 0.04) {
          if (prize.includes(i)) {
            trophy(ctx, spot[0], spot[1] + 34, 1.12);
          } else if (result) {
            for (let k = 0; k < 2; k++) {
              line(ctx, spot[0] - 20 + k * 40, spot[1] + 20, spot[0] + 20 - k * 40, spot[1] + 60, 9, '#d8cdf0');
            }
          }
        }
        drawAt(
          ctx,
          spot[0],
          spot[1] - lift * 150,
          hot ? 1.06 : 1,
          lift * 0.26 + (busy ? Math.sin(wall * 20 + i) * 0.03 : 0),
          (ctx) => {
            ctx.beginPath();
            ctx.moveTo(-70, -96);
            ctx.lineTo(70, -96);
            ctx.quadraticCurveTo(84, 0, 98, 92);
            ctx.lineTo(-98, 92);
            ctx.quadraticCurveTo(-84, 0, -70, -96);
            ctx.closePath();
            ctx.fillStyle = blend(ctx, -98, 0, 98, 0, '#ffb07a', '#f0702f', '#b8441a');
            ctx.fill();
            fillAndStroke(ctx, null, hot ? 13 : 9, hot ? '#fff' : INK);
            box(ctx, -80, -114, 160, 32, 12, '#ffb36b', 8);
            polygon(
              ctx,
              [
                [-84, -16],
                [84, -16],
                [91, 34],
                [-91, 34],
              ],
              '#fff3e0',
              7,
            );
            star(ctx, 0, 9, 19, RED, 0);
          },
        );
        if (lose && prize.includes(i)) {
          answerMark(ctx, spot[0], spot[1] + 28, 78, since, game.korean, ['여기!', 'HERE!']);
        }
        if (task.bad === i) {
          missMark(ctx, spot[0], spot[1] + 40, 1.5);
        }
        if (task.found.includes(i) && !result) {
          doneMark(ctx, spot[0] + 70, spot[1] - 10, 1.2);
        }
      }
      const heroX = 104;
      const heroY = 452;
      const S = 1.24;
      const j = win ? Math.abs(Math.sin(since * 9)) * 30 : 0;
      person(ctx, heroX, heroY - j, S, {
        mood: win ? 'happy' : lose ? 'cry' : time < ready ? 'shock' : 'focus',
        t: wall,
        legs: 'stand',
        look: [clamp((task.pos(prize[0], cupTime)[0] - heroX) / 500, 0, 1), 0.3],
        arms: win
          ? [
            [-72, -20],
            [72, -20],
          ]
          : lose
            ? [
              [-54, 110],
              [54, 110],
            ]
            : [
              [-24, 50],
              [24, 50],
            ],
      });
      if (task.eyes) {
        drawAt(ctx, heroX + 90, heroY - 100, 1 + task.eyes * 0.3, 0, (ctx) => {
          ellipse(ctx, 0, 0, 44, 27, '#fff', 7);
          circle(ctx, 6, 0, 15, BLUE, 5);
          circle(ctx, 6, 0, 6, INK, 0);
        });
      }
    },
  };
  return task;
}

export const cupsTask = {
  make: cups,
  ko: '어디 있게?',
  en: 'WHERE IS IT?',
  fromStage: 1,
  line: ['트로피가 든 컵을 잘 보고, 섞은 뒤에 눌러!', 'Follow the trophy, then press its bucket!'],
  variants: {
    two: {
      fromStage: 3,
      ko: '두 개 다 찾아!',
      en: 'FIND BOTH!',
      line: ['트로피가 든 컵 2개를 잘 보고, 섞은 뒤에 눌러!', 'Follow both trophies, then press their two buckets!'],
    },
  },
};
