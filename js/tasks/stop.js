import { TAU, clamp, spring } from '../core/math.js';
import {
  BLUE,
  GOLD,
  GREEN,
  INK,
  IRON,
  RED,
  drawAt,
  box,
  circle,
  curve,
  ellipse,
  fillAndStroke,
  glow,
  line,
  metal,
  polygon,
  shadow,
} from '../draw/brush.js';
import { doneMark, answerMark } from '../draw/hints.js';
import { arm, person } from '../draw/people.js';
import { mallet, puffs, rivets } from '../draw/props.js';

// ---------------------------------------------------------------- press when the needle is in the green.  two: twice | move: the green slides about
function stop(game) {
  const variant = game.variant;
  const zoneWidth = (variant === 'move' ? 1.2 : 1) * Math.max(0.135, 0.28 - game.level * 0.018);
  const period = (1.5 / Math.pow(game.pace, 0.7)) * (variant === 'two' ? 1.25 : 1);
  const RADIUS = 300;
  const GAUGE_X = 660;
  const GAUGE_Y = 548;
  const zones =
    variant === 'two' ? [0.14 + game.random() * 0.16, 0.64 + game.random() * 0.18] : [0.32 + game.random() * 0.38];
  const angleOf = (u) => Math.PI + u * Math.PI;
  const slide = variant === 'move' ? (game.random() < 0.5 ? -1 : 1) : 0;
  const zoneCentre = (t) => 0.5 + slide * 0.26 * Math.sin(Math.max(0, t) * 1.2 * Math.pow(game.pace, 0.5) + 0.4);
  const task = {
    limit: variant === 'two' ? 5.2 : 4.6,
    comfortable: variant === 'two' ? 2.1 : 1.45,
    paceEffect: 0.8,
    par: variant === 'two' ? 1.4 : 0.75,
    w: zoneWidth,
    zones,
    P: period,
    at: null,
    hits: [],
    slide,
    zoneCentre: zoneCentre,
    cameraTarget: [GAUGE_X, 420],
    lateText: ['시간이 다 됐어요. 초록 칸에서 누르세요!', 'Too slow. Press when it is in the green!'],
    phaseOf(t) {
      const q = (Math.max(0, t) / period) % 2;
      return q < 1 ? q : 2 - q;
    },

    left() {
      return zones.filter((z) => !task.hits.includes(z));
    },

    update(time) {
      if (slide && !game.result) {
        zones[0] = zoneCentre(time);
      }
    },

    inZone(t) {
      const u = task.phaseOf(t);
      return task.left().some((z) => Math.abs(u - z) < zoneWidth / 2);
    },

    highlights() {
      return [
        ...zones.map((z) => ({
          x: GAUGE_X + Math.cos(angleOf(z)) * RADIUS * 0.74,
          y: GAUGE_Y + Math.sin(angleOf(z)) * RADIUS * 0.74,
          r: 74,
        })),
        { x: GAUGE_X, y: GAUGE_Y + 40, r: 88, quiet: true },
      ];
    },

    guide() {
      return {
        kind: 'press',
        points: [[GAUGE_X, GAUGE_Y + 54]],
        tag:
          variant === 'two'
            ? ['칸마다 한 번씩 누르기', 'PRESS ONCE PER ZONE']
            : ['바늘이 초록 칸에 오면 누르기', 'PRESS ON GREEN'],
      };
    },

    cursor() {
      return game.wall - (task.press || -9) < 0.14 ? 'pressed' : 'press';
    },

    down(x, y, time) {
      if (time < 0.12) return;
      if (slide) {
        zones[0] = zoneCentre(time);
      }
      const u = task.phaseOf(time);
      const L = task.left();
      if (!L.length) return;
      const closest = L.reduce((a, b) => (Math.abs(b - u) < Math.abs(a - u) ? b : a));
      const d = Math.abs(u - closest);
      task.press = game.wall;
      const a = angleOf(u);
      const nx = GAUGE_X + Math.cos(a) * RADIUS * 0.8;
      const ny = GAUGE_Y + Math.sin(a) * RADIUS * 0.8;
      game.sound.clang();
      if (d <= zoneWidth / 2 + 0.012) {
        const pr = 1 - d / (zoneWidth / 2 + 0.012);
        task.hits.push(closest);
        game.effects.ring(nx, ny, GREEN);
        game.effects.confetti(nx, ny, 22);
        if (task.hits.length === zones.length) {
          task.at = u;
          game.win(0.55 * clamp(pr * 1.25) + 0.45 * game.speed(), pr > 0.72);
        } else {
          game.zoomIn(0.3);
        }
      } else {
        task.at = u;
        task.miss = closest;
        task.early = u < closest === (Math.floor(time / period) % 2 === 0);
        game.sound.smash();
        game.shake(0.3);
        game.fail(
          task.early ? 'early' : 'late',
          task.early
            ? ['너무 빨랐어요. 초록 칸에 들어오면 누르세요!', 'Too early. Wait for the green!']
            : ['조금 늦었어요. 초록 칸 안에서 누르세요!', 'Too late. Press inside the green!'],
        );
      }
    },

    draw(ctx, time, result, since) {
      const wall = game.wall;
      const u = task.at ?? task.phaseOf(time);
      const win = result === 'win';
      const lose = result === 'fail';
      const inn = !result && time > 0 && task.inZone(time);
      const burnt = lose && !task.early;
      const TOWER_X = 1130;
      shadow(ctx, GAUGE_X, 670, 380, 26, 0.5);
      shadow(ctx, TOWER_X, 672, 130, 18, 0.5);
      drawAt(
        ctx,
        GAUGE_X,
        GAUGE_Y,
        win ? 1 + 0.04 * Math.sin(since * 24) * Math.exp(-since * 5) : 1,
        lose ? Math.sin(since * 44) * 0.03 * Math.exp(-since * 4) : 0,
        (ctx) => {
          ctx.beginPath();
          ctx.arc(0, 0, RADIUS + 34, Math.PI, TAU);
          ctx.lineTo(RADIUS + 34, 96);
          ctx.quadraticCurveTo(RADIUS + 34, 116, RADIUS + 12, 116);
          ctx.lineTo(-RADIUS - 12, 116);
          ctx.quadraticCurveTo(-RADIUS - 34, 116, -RADIUS - 34, 96);
          ctx.closePath();
          ctx.fillStyle = metal(ctx, -RADIUS, -RADIUS, RADIUS, 90, '#d9803a');
          ctx.fill();
          fillAndStroke(ctx, null, 10);
          rivets(
            ctx,
            [
              [-RADIUS - 6, 84],
              [RADIUS + 6, 84],
              [-RADIUS + 34, 90],
              [RADIUS - 34, 90],
            ],
            9,
          );
          ctx.beginPath();
          ctx.arc(0, 0, RADIUS + 4, Math.PI, TAU);
          ctx.closePath();
          fillAndStroke(ctx, INK, 0);
          const seg = (a, b, col, r = RADIUS - 6, r0 = RADIUS * 0.42) => {
            ctx.beginPath();
            ctx.arc(0, 0, r, angleOf(clamp(a)), angleOf(clamp(b)));
            ctx.arc(0, 0, r0, angleOf(clamp(b)), angleOf(clamp(a)), true);
            ctx.closePath();
            ctx.fillStyle = col;
            ctx.fill();
          };
          seg(0, 1, '#fbe3cf');
          for (let i = 1; i < 20; i++) {
            const a = angleOf(i / 20);
            line(
              ctx,
              Math.cos(a) * (RADIUS - 12),
              Math.sin(a) * (RADIUS - 12),
              Math.cos(a) * (RADIUS - (i % 5 ? 28 : 42)),
              Math.sin(a) * (RADIUS - (i % 5 ? 28 : 42)),
              5,
              '#c98f7a',
            );
          }
          for (const z of zones) {
            const hit = task.hits.includes(z);
            seg(z - zoneWidth / 2 - 0.008, z + zoneWidth / 2 + 0.008, INK, RADIUS + 8, RADIUS * 0.38);
            seg(
              z - zoneWidth / 2,
              z + zoneWidth / 2,
              hit ? GOLD : inn && Math.abs(u - z) < zoneWidth / 2 ? '#8dffb8' : '#2fc777',
              RADIUS + 2,
              RADIUS * 0.4,
            );
            if (hit) {
              const a = angleOf(z);
              doneMark(ctx, Math.cos(a) * RADIUS * 0.7, Math.sin(a) * RADIUS * 0.7, 1.3);
            }
          }
          const a = angleOf(u);
          const k = lose ? clamp(since * 2.4) : 0;
          drawAt(
            ctx,
            0,
            k * k * 60,
            1,
            a + Math.PI / 2 + (lose ? 0.5 * Math.sin(since * 30) * Math.exp(-since * 4) : 0),
            (ctx) =>
              polygon(
                ctx,
                [
                  [-15, 8],
                  [0, -RADIUS + 26],
                  [15, 8],
                ],
                '#e2314a',
                8,
              ),
          );
          circle(ctx, 0, 0, 36, GOLD, 9);
          if (lose && task.miss != null) {
            const p = angleOf(task.miss);
            ctx.beginPath();
            ctx.arc(0, 0, RADIUS + 22, Math.min(a, p), Math.max(a, p));
            fillAndStroke(ctx, null, 15, INK);
            ctx.beginPath();
            ctx.arc(0, 0, RADIUS + 22, Math.min(a, p), Math.max(a, p));
            fillAndStroke(ctx, null, 8, RED);
            answerMark(ctx, Math.cos(p) * RADIUS * 0.72, Math.sin(p) * RADIUS * 0.72, 54, since, game.korean, [
              '여기!',
              'HERE!',
            ]);
          }
        },
      );
      const dn = result || wall - (task.press || -9) < 0.14 ? 16 : 0;
      box(ctx, GAUGE_X - 100, GAUGE_Y + 66, 200, 50, 20, IRON, 8);
      box(ctx, GAUGE_X - 78, GAUGE_Y + 26 + dn, 156, 60 - dn, 24, inn ? '#ff6b7a' : '#d92a42', 9);
      ellipse(ctx, GAUGE_X, GAUGE_Y + 32 + dn, 66, 17, inn ? '#ffb3bb' : '#ff7785', 0);

      // a toaster hangs on the timing: pale if too early, black if too late
      const up = result ? spring(since * 1.5, 14, 4) : 0;
      const br = result ? (win ? 1 : task.early ? 0.15 : 2.4) : 0.25;
      for (let i = 0; i < 2; i++) {
        drawAt(
          ctx,
          TOWER_X - 34 + i * 52,
          512 - up * (win ? 200 : task.early ? 60 : 110) + (i ? 8 : 0),
          1,
          win ? Math.sin(since * 5 + i) * 0.2 : task.early && result ? 0.3 : 0,
          (ctx) => {
            const col = burnt ? '#2e2430' : lerpc(br);
            ctx.beginPath();
            ctx.moveTo(-46, 50);
            ctx.lineTo(-46, -20);
            ctx.quadraticCurveTo(-58, -58, 0, -56);
            ctx.quadraticCurveTo(58, -58, 46, -20);
            ctx.lineTo(46, 50);
            ctx.closePath();
            fillAndStroke(ctx, col, 7, INK, [0, 0, 50, 50]);
            if (win) {
              for (const side of [-1, 1]) {
                circle(ctx, side * 15, -12, 5, INK, 0);
              }
              ctx.beginPath();
              ctx.arc(0, 0, 13, 0.2, Math.PI - 0.2);
              fillAndStroke(ctx, null, 5);
            } else if (burnt) {
              for (let q = 0; q < 2; q++) {
                puffs(ctx, -10 + q * 22, -78 - since * 70 - q * 34, 18 + q * 8, '#6b5f80', since + q, 5, q);
              }
            }
          },
        );
      }
      ctx.beginPath();
      ctx.roundRect(TOWER_X - 104, 528, 208, 140, 40);
      ctx.fillStyle = metal(ctx, TOWER_X - 104, 528, TOWER_X + 60, 668, '#8fb8d9');
      ctx.fill();
      fillAndStroke(ctx, null, 9);
      line(ctx, TOWER_X - 70, 542, TOWER_X + 70, 542, 13, INK);
      box(ctx, TOWER_X + 92, 566, 26, 34, 8, '#e2314a', 6);
      circle(ctx, TOWER_X - 40, 612, 9, INK, 0);
      circle(ctx, TOWER_X + 30, 612, 9, INK, 0);
      ctx.beginPath();
      if (win) {
        ctx.arc(TOWER_X - 5, 620, 18, 0.1, Math.PI - 0.1);
      } else {
        ctx.arc(TOWER_X - 5, 640, 14, Math.PI + 0.2, TAU - 0.2);
      }
      fillAndStroke(ctx, null, 6);
      if (!result) {
        glow(ctx, TOWER_X, 520, 110, '#ff7a3d', 0.25 + 0.15 * Math.sin(wall * 7));
      }
      curve(
        ctx,
        [
          [GAUGE_X + RADIUS + 30, 640],
          [970, 690],
          [TOWER_X - 100, 640],
        ],
        12,
        INK,
      );
      const heroX = 172;
      const heroY = 430;
      const heroScale = 1.38;
      const sincePress = wall - (task.press || -9);
      shadow(ctx, heroX, 684, 100, 16);
      if (win) {
        person(ctx, heroX, heroY - Math.abs(Math.sin(since * 9)) * 30, heroScale, {
          mood: 'happy',
          t: wall,
          legs: 'wide',
          arms: [
            [-70, -20],
            [74, -36],
          ],
        });
        mallet(ctx, heroX + 74 * heroScale, heroY - 40 * heroScale - Math.abs(Math.sin(since * 9)) * 30, 0.9, 0.5);
      } else if (lose) {
        person(ctx, heroX, heroY, heroScale, {
          mood: task.early || !task.press ? 'cry' : 'dizzy',
          t: since + 0.4,
          legs: 'stand',
          arms: [
            [-52, 114],
            [58, 112],
          ],
        });
        mallet(ctx, heroX + 110, heroY + 230, 0.9, 1.8);
      } else {
        const sm = sincePress < 0.14 ? 1 : 0;
        const hx1 = sm ? GAUGE_X - 190 : heroX + 92;
        const hy1 = sm ? GAUGE_Y + 36 : heroY + 60;
        mallet(ctx, hx1, hy1, 1.05, sm ? 1.5 : -0.3 + 0.06 * Math.sin(wall * 5));
        person(ctx, heroX, heroY, heroScale, {
          mood: inn ? 'shock' : 'focus',
          look: [1, -0.4],
          t: wall,
          legs: 'stand',
          lean: sm ? 0.2 : 0,
          arms: [null, null],
        });
        for (const side of [-1, 1]) {
          arm(
            ctx,
            heroX + side * 40 * heroScale,
            heroY + 64 * heroScale,
            hx1 - (side < 0 ? 6 : -4),
            hy1 + (side < 0 ? 12 : -12),
            BLUE,
            '#ffcf9f',
            { w: 28, r: 22 },
          );
        }
      }
    },
  };
  return task;
}

const lerpc = (u) => (u < 0.3 ? '#ffe9b8' : '#e8a24a');

export const stopTask = {
  make: stop,
  ko: '멈춰!',
  en: 'STOP IT!',
  fromStage: 1,
  line: ['바늘이 초록 칸에 들어올 때 눌러!', 'Press when the needle is in the green!'],
  variants: {
    two: {
      fromStage: 2,
      ko: '두 번 맞춰!',
      en: 'STOP IT TWICE!',
      line: ['바늘이 초록 칸을 지날 때마다 버튼을 눌러!', 'Press the button each time the needle is in a green zone!'],
    },
    move: {
      fromStage: 3,
      fromRun: 1,
      ko: '움직이는 칸에 맞춰!',
      en: 'THE GREEN ZONE MOVES!',
      line: ['바늘이 움직이는 초록 칸과 겹칠 때 눌러!', 'Press when the needle is over the moving green zone!'],
    },
  },
};
