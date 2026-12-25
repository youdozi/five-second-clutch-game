import { TAU, clamp, outBack, segDist } from '../core/math.js';
import {
  BLUE,
  INK,
  IRON,
  RED,
  WHITE,
  drawAt,
  box,
  circle,
  darker,
  blend,
  limb,
  line,
  polygon,
  shadow,
  starPath,
  text,
} from '../draw/brush.js';
import { arm, person } from '../draw/people.js';
import { cat } from '../draw/props.js';

// ---------------------------------------------------------------- rub it clean.  cat: go round the sleeping cat
function wipe(game) {
  const variant = game.variant;
  const LEFT = 372;
  const TOP = 186;
  const COLUMNS = 8;
  const ROWS = 5;
  const CELL_WIDTH = 620 / COLUMNS;
  const CELL_HEIGHT = 380 / ROWS;
  const clean = new Uint8Array(COLUMNS * ROWS);
  const rubReach = game.level < 4 ? 98 : 88;
  const kind = Math.floor(game.random() * 3);
  const GOO = [
    ['#8bd13f', '#c4f07f', '초록 슬라임', 'slime'],
    ['#fff1d0', '#ffffff', '크림', 'cream'],
    ['#b07a48', '#d9a86f', '진흙', 'mud'],
  ][kind];
  const who = {
    who: Math.floor(game.random() * 12),
    mood: ['tongue', 'happy', 'munch', 'love'][Math.floor(game.random() * 4)],
    acc: ['bow', 'party', null, 'crown'][Math.floor(game.random() * 4)],
    headset: false,
  };
  const cx0 = LEFT + (game.random() < 0.5 ? 190 : 430);
  const cy0 = TOP + 110 + game.random() * 160;
  const catSpeed = 0.7 * Math.pow(game.pace, 0.5) * (game.random() < 0.5 ? -1 : 1);
  for (const i of [
    0,
    COLUMNS - 1,
    COLUMNS * ROWS - 1,
    COLUMNS * (ROWS - 1),
    ...(kind ? [1, COLUMNS * 2 - 1] : [COLUMNS, COLUMNS - 2]),
  ]) {
    clean[i] = 1;
  }
  let left = COLUMNS * ROWS - 6;
  const blob = [...Array(COLUMNS * ROWS)].map(() => [
    game.random() * 14 - 7,
    game.random() * 12 - 6,
    0.9 + game.random() * 0.25,
  ]);
  const at0 = (i) => [LEFT + ((i % COLUMNS) + 0.5) * CELL_WIDTH, TOP + (Math.floor(i / COLUMNS) + 0.5) * CELL_HEIGHT];
  const task = {
    limit: variant ? 6 : 4.8,
    comfortable: 2.6,
    paceEffect: 0.7,
    par: variant ? 1.5 : 1,
    clean,
    gridLeft: LEFT,
    gridTop: TOP,
    columns: COLUMNS,
    rows: ROWS,
    cellWidth: CELL_WIDTH,
    cellHeight: CELL_HEIGHT,
    toolX: 640,
    toolY: 610,
    awake: 0,
    tick: 0,
    spd: 0,
    cameraTarget: [680, 380],
    left: () => left,
    lateText: ['덜 닦았어요. 구석까지 문지르세요!', 'Not clean yet. Rub the corners too!'],
    cat(t) {
      return [cx0 + 90 * Math.sin(Math.max(0, t) * catSpeed), cy0];
    },

    highlights() {
      return variant
        ? [
          { x: LEFT + 310, y: TOP + 190, w: 620, h: 380 },
          { x: task.cat(0)[0], y: cy0, r: 84, quiet: true },
        ]
        : [{ x: LEFT + 310, y: TOP + 190, w: 620, h: 380 }];
    },

    guide() {
      const y = (i) => TOP + 70 + i * 118;
      const fromX = LEFT + 80;
      const toX = LEFT + 540;
      if (variant) {
        const q = cx0 < 680 ? toX - 120 : fromX;
        return {
          kind: 'rub',
          points: [
            [q, y(0)],
            [q + 140, y(0)],
            [q, y(1)],
            [q + 140, y(1)],
          ],
        };
      }
      return {
        kind: 'rub',
        points: [
          [fromX, y(0)],
          [toX, y(0)],
          [fromX, y(1)],
          [toX, y(1)],
        ],
      };
    },

    cursor() {
      return 'none';
    },

    rub(ax, ay, bx, by, t) {
      task.toolX = clamp(bx, LEFT - 40, LEFT + 660);
      task.toolY = clamp(by, TOP - 10, TOP + 440);
      task.spd = Math.min(60, task.spd + Math.hypot(bx - ax, by - ay));
      if (t < 0 && !game.pointer.down) return;
      const r = game.pointer.touch ? rubReach + 10 : rubReach;
      let hit = 0;
      for (let i = 0; i < COLUMNS * ROWS; i++) {
        if (clean[i]) continue;
        const [x, y] = at0(i);
        if (segDist(x, y, ax, ay, bx, by) < r) {
          clean[i] = 1;
          left--;
          hit++;
          if (game.chance() < 0.5) {
            game.effects.puff(x, y, 1, GOO[0]);
          }
        }
      }
      if (hit) {
        if (left < COLUMNS * ROWS * 0.62) {
          game.begin();
        }
        task.tick += hit;
        if (task.tick > 3) {
          task.tick = 0;
          game.sound.rub(1 - left / clean.length);
        }
      }
      if (variant && t > 0.25) {
        const q = task.cat(t);
        // the whole stroke counts, so a fast one cannot jump over the cat
        if (segDist(q[0] / 84, q[1] / 56, ax / 84, ay / 56, bx / 84, by / 56) < 1) {
          task.awake = 1;
          game.sound.meow();
          game.effects.spark(bx, by, 18, RED);
          return game.fail('cat', [
            '고양이를 건드렸어요. 고양이는 피해서 닦으세요!',
            'You touched the cat. Wipe around it!',
          ]);
        }
      }
      if (left <= 3) {
        clean.fill(1);
        left = 0;
        game.effects.confetti(680, 360, 40);
        game.win(game.speed());
      }
    },

    move(x, y, time, lastX, lastY) {
      if (!game.result) {
        task.rub(lastX, lastY, x, y, time);
      }
    },

    down(x, y, time) {
      task.rub(x, y, x, y, time);
    },

    update(time, dt) {
      task.spd *= Math.exp(-dt * 9);
    },

    draw(ctx, time, result, since) {
      const wall = game.wall;
      const win = result === 'win';
      const lose = result === 'fail';
      const CXx = LEFT + 310;
      const CYy = TOP + 190;
      shadow(ctx, CXx, 672, 330, 24, 0.5);
      for (const side of [-1, 1]) {
        limb(ctx, CXx + side * 130, 610, CXx + side * 210, 668, 26, IRON);
      }
      box(ctx, LEFT - 46, TOP - 34, 712, 462, 40, '#d9563f', 11);
      box(ctx, LEFT - 16, TOP - 14, 652, 408, 26, '#1b1230', 7);
      for (let i = 0; i < 3; i++) {
        circle(ctx, LEFT + 560 + i * 32, 602, 9, i ? '#ffd9a8' : RED, 4);
      }
      for (const side of [-1, 1]) {
        line(ctx, CXx + side * 20, 150, CXx + side * 80, 66, 8, INK);
      }
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(LEFT - 6, TOP - 4, 632, 388, 20);
      ctx.clip();
      ctx.fillStyle = blend(ctx, LEFT, TOP, LEFT + 620, TOP + 380, '#8fe4ff', '#4fb4f0');
      ctx.fillRect(LEFT - 10, TOP - 10, 700, 420);
      ctx.fillStyle = 'rgba(255,255,255,.28)';
      for (let i = 0; i < 7; i++) {
        const a = wall * 0.3 + (i * TAU) / 7;
        ctx.beginPath();
        ctx.moveTo(CXx, CYy);
        ctx.lineTo(CXx + Math.cos(a) * 700, CYy + Math.sin(a) * 700);
        ctx.lineTo(CXx + Math.cos(a + 0.4) * 700, CYy + Math.sin(a + 0.4) * 700);
        ctx.fill();
      }
      const hop = win ? Math.abs(Math.sin(since * 9)) * 24 : 0;
      person(ctx, CXx, CYy - 16 + Math.sin(wall * 4) * 5 - hop, 2.05, {
        ...who,
        mood: lose ? 'shock' : win ? 'happy' : who.mood,
        t: wall,
        arms: [
          [-68, win ? -10 : 40],
          [68, win ? -10 : 40],
        ],
      });
      box(ctx, LEFT + 16, TOP + 14, 106, 42, 10, RED, 5);
      text(ctx, 'LIVE', LEFT + 69, TOP + 36, 28, '#fff', 0);
      if (!win) {
        const bl = (r, col, dx, dy) => {
          ctx.fillStyle = col;
          ctx.beginPath();
          for (let i = 0; i < clean.length; i++) {
            if (clean[i]) continue;
            const [x, y] = at0(i);
            const b = blob[i];
            const q = r * b[2];
            ctx.moveTo(x + b[0] + dx + q, y + b[1] + dy);
            ctx.arc(x + b[0] + dx, y + b[1] + dy, q, 0, TAU);
          }
          ctx.fill();
        };
        bl(66, INK, 0, 0);
        bl(60, darker(GOO[0], 0.22), 0, 0);
        bl(56, GOO[0], -3, -4);
        bl(11, GOO[1], -20, -24);
        bl(6, GOO[1], -4, -32);
      }
      if (win) {
        const u = clamp(since * 1.8);
        ctx.fillStyle = `rgba(255,255,255,${0.5 * (1 - u)})`;
        polygon(
          ctx,
          [
            [LEFT - 200 + u * 900, TOP - 20],
            [LEFT - 60 + u * 900, TOP - 20],
            [LEFT - 200 + u * 900, TOP + 420],
            [LEFT - 340 + u * 900, TOP + 420],
          ],
          `rgba(255,255,255,.4)`,
          0,
        );
        for (let i = 0; i < 4; i++) {
          starPath(ctx, LEFT + 80 + i * 155, TOP + 70 + (i % 2) * 220, 26 * Math.abs(Math.sin(since * 6 + i)), 4, 0.25);
          ctx.fillStyle = '#fff';
          ctx.fill();
        }
      }
      ctx.restore();
      if (variant) {
        const catSpot = task.cat(result ? (task.frozenTime ??= time) : time);
        if (!task.awake) {
          if (!result) {
            circle(ctx, catSpot[0], catSpot[1], 92, null, 6, 'rgba(255,255,255,.75)');
          }
          for (let i = 0; i < 2; i++) {
            const u = (wall * 0.7 + i / 2) % 1;
            ctx.globalAlpha = 1 - u;
            text(ctx, 'z', catSpot[0] - 50 + u * 40, catSpot[1] - 56 - u * 46, 34 + i * 10, WHITE, 9);
            ctx.globalAlpha = 1;
          }
        }
        drawAt(
          ctx,
          catSpot[0] + 6,
          catSpot[1],
          task.awake ? 1.05 + 0.4 * outBack(since * 4) : 0.98,
          task.awake ? Math.sin(since * 40) * 0.08 : 0,
          (ctx) => cat(ctx, 0, 0, 1, wall, !!task.awake),
        );
      }
      const heroX = 178;
      const heroY = 426;
      const heroScale = 1.42;
      shadow(ctx, heroX, 690, 106, 16);
      const sponge = (x, y, r) =>
        drawAt(ctx, x, y, [1 + task.spd * 0.003, 1 - task.spd * 0.002], r, (ctx) => {
          for (let i = 0; i < 5; i++) {
            circle(ctx, -60 + i * 30, 34 + (i % 2) * 7, 15, 'rgba(255,255,255,.9)', 4);
          }
          box(ctx, -66, -40, 132, 74, 18, '#ffd23f', 9);
          for (const [a, b, q] of [
            [-30, -10, 9],
            [10, 8, 7],
            [36, -14, 8],
            [-6, -20, 5],
            [-44, 12, 6],
          ]) {
            circle(ctx, a, b, q, '#d99a10', 0);
          }
          box(ctx, -66, 14, 132, 22, 9, '#4fc46f', 7);
        });
      if (win) {
        const jump = Math.abs(Math.sin(since * 9)) * 32;
        person(ctx, heroX, heroY - jump, heroScale, {
          mood: 'happy',
          t: wall,
          legs: jump > 14 ? 'jump' : 'wide',
          arms: [
            [-72, -20],
            [76, -30],
          ],
        });
        sponge(heroX + 84 * heroScale, heroY - jump - 44 * heroScale, 0.3);
      } else if (lose) {
        person(ctx, heroX, heroY, heroScale, {
          mood: task.awake ? 'dead' : 'cry',
          t: wall,
          legs: 'stand',
          arms: [
            [-54, 112],
            [54, 112],
          ],
          rot: task.awake ? 0.1 * Math.sin(since * 20) * Math.exp(-since * 3) : 0,
        });
        if (task.awake) {
          for (let i = 0; i < 3; i++) {
            line(ctx, heroX - 34 + i * 26, heroY - 30, heroX - 18 + i * 26, heroY + 34, 8, RED);
          }
        }
        sponge(heroX + 110, 660, 0.2);
      } else {
        person(ctx, heroX, heroY, heroScale, {
          mood: task.spd > 8 ? 'effort' : 'focus',
          t: wall,
          legs: 'wide',
          look: [1, clamp((task.toolY - heroY) / 200, -1, 1)],
          lean: 0.12,
          arms: [[-54, 108], null],
        });
        sponge(task.toolX, task.toolY, clamp((task.toolX - 680) * 0.0006, -0.2, 0.2));
        arm(
          ctx,
          heroX + 41 * heroScale + 14,
          heroY + 66 * heroScale,
          task.toolX - 58,
          task.toolY - 6,
          BLUE,
          '#ffcf9f',
          { w: 30, r: 26 },
        );
      }
    },
  };
  return task;
}

export const wipeTask = {
  make: wipe,
  ko: '닦아!',
  en: 'WIPE!',
  fromStage: 1,
  line: ['화면에 묻은 걸 문질러서 다 닦아!', 'Wipe all the mess off the screen!'],
  variants: {
    cat: {
      fromStage: 3,
      ko: '고양이 피해 닦아!',
      en: 'NOT THE CAT!',
      line: ['고양이는 건드리지 말고 화면을 문질러 닦아!', 'Wipe the mess off the screen, but never touch the cat!'],
    },
  },
};
