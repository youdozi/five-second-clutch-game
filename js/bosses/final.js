import { crankCore } from '../core/controls.js';
import { CX, TAU, clamp, cross, lerp, nearest, outCubic } from '../core/math.js';
import { BLUE, GOLD, GREEN, IRON, RED, drawAt, box, circle, limb, line, shadow, tube } from '../draw/brush.js';
import { MOVE_GREEN } from '../draw/hints.js';
import { arm, king, person } from '../draw/people.js';
import { burst, glove, scissors, trophy } from '../draw/props.js';
import { LANES, LINE, cheer, flyOff, hearts, lanes, sooty } from './shared.js';

// ---------------------------------------------------------------- the grand final: dodge, slap the hands, blow him up like a balloon, cut the string
function bossFinal(game) {
  const HALF = 185;
  const beams = lanes(game, HALF);
  const WARNING = 1.3;
  const CRANK_X = 360;
  const CRANK_Y = 436;
  const CRANK_RADIUS = 118;
  const crank = crankCore(game, CRANK_X, CRANK_Y, 1.4);
  const ROPE_X = 830;
  const HANDS = [
    [250, 330],
    [1030, 320],
    [350, 555],
    [930, 555],
  ].map((p) => ({ x: p[0] + game.random() * 40 - 20, y: p[1] + game.random() * 20 - 10, hit: 0 }));
  const task = {
    boss: 'final',
    slashTrail: 1,
    fixedLimit: 17,
    par: 8.6,
    hitsLeft: 4,
    hitsNeeded: 4,
    current: 0,
    stateSince: 0,
    x: CX,
    heroX: CX,
    lastX: CX,
    lastY: 500,
    lanes: LANES,
    safe: game.random() < 0.5 ? 0 : 2,
    fire: 0,
    rounds: 0,
    hurt: 0,
    hands: HANDS,
    crank: crank,
    hot: -1,
    get follow() {
      return task.current === 0;
    },

    get cameraTarget() {
      return task.current > 1 ? [ROPE_X, 330] : [task.heroX, 420];
    },
    lateText: ['시간이 다 됐어요. 거의 다 왔어요!', 'Out of time. So close!'],
    phrase() {
      return [
        { kind: 'f0', ko: '피해!', en: 'DODGE!', line: LINE.dodge },
        {
          kind: 'f1',
          ko: '손을 때려!',
          en: 'SLAP HIS HANDS!',
          line: ['대왕의 큰 손 네 개를 하나씩 눌러!', 'Press each of the king\'s four big hands!'],
        },
        {
          kind: 'f2',
          ko: '돌려!',
          en: 'INFLATE HIM!',
          line: [
            '손잡이를 빙글빙글 돌려서 대왕을 부풀려!',
            'Turn the handle round and round to fill the king with air!',
          ],
        },
        {
          kind: 'f3',
          ko: '끝내!',
          en: 'FINISH HIM!',
          line: ['대왕을 묶은 노란 끈을 눌러서 잘라!', 'Press the yellow rope under the king to cut it!'],
        },
      ][task.current];
    },

    highlights() {
      return [{ x: LANES[task.safe], y: 560, r: 118 }];
    },

    guide() {
      if (task.current === 0) {
        return {
          kind: 'move',
          points: [
            [task.x, 604],
            [LANES[task.safe] + (Math.abs(task.x - LANES[task.safe]) < 40 ? 60 : 0), 604],
          ],
          oneWay: true,
          tag: MOVE_GREEN(game),
        };
      }
      if (task.current === 1) {
        const q = HANDS.filter((h) => !h.hit);
        return q.length ? { kind: 'press', points: [[q[0].x, q[0].y + 30]] } : null;
      }
      if (task.current === 2) return { kind: 'circle', points: [[CRANK_X, CRANK_Y]], r: CRANK_RADIUS };
      return { kind: 'press', points: [[ROPE_X, 560]] };
    },

    cursor() {
      return task.current === 0
        ? 'move'
        : task.current === 1
          ? task.hot >= 0
            ? 'press'
            : 'ring'
          : task.current === 2
            ? game.pointer.down
              ? 'grabbing'
              : 'grab'
            : 'cut';
    },

    next(t) {
      task.hitsLeft--;
      task.hurt = 0.5;
      task.current++;
      task.stateSince = t + 0.1;
      game.sound.bosshit();
      game.freeze(0.09);
      game.shake(0.6);
      game.effects.confetti(CX, 250, 26);
      if (task.current === 3) {
        game.sound.power();
      }
    },
    over: (x, y) =>
      nearest(
        HANDS.map((h) => ({ x: h.x, y: h.y, off: h.hit })),
        x,
        y,
        128,
      ),
    near: (x, y) => Math.abs(x - ROPE_X) < 130 && y > 300,
    move(x, y, time, lastX, lastY) {
      task.lastX = x;
      task.lastY = y;
      task.x = clamp(x, 90, 1190);
      if (game.result) return;
      if (task.current === 1) {
        task.hot = task.over(x, y);
      }
      if (task.current === 2 && time > task.stateSince) {
        crank.move(x, y, lastX, lastY);
        if (crank.progress() >= 1) {
          task.next(time);
        }
      } else if (
        task.current === 3 &&
        game.pointer.down &&
        time > task.stateSince + 0.1 &&
        cross([lastX, lastY], [x, y], [ROPE_X, 440], [ROPE_X, 640])
      ) {
        task.kill(time, y);
      }
    },

    down(x, y, time) {
      task.lastX = x;
      task.lastY = y;
      task.x = clamp(x, 90, 1190);
      if (game.result) return;
      if (task.current === 1) {
        const i = task.over(x, y);
        if (i >= 0) {
          const h = HANDS[i];
          h.hit = game.wall;
          game.sound.squish(HANDS.filter((q) => q.hit).length);
          game.effects.spark(h.x, h.y, 20, '#c79bff');
          game.zoomIn(0.3);
          if (HANDS.every((q) => q.hit)) {
            task.next(time);
          }
        }
      } else if (task.current === 3 && time > task.stateSince && task.near(x, y)) {
        task.kill(time, y);
      }
    },

    kill(t, y) {
      task.hitsLeft = 0;
      game.sound.snip();
      game.sound.boom();
      game.sound.roar();
      game.effects.spark(ROPE_X, y, 30, GOLD);
      game.effects.confetti(ROPE_X, 300, 90);
      game.freeze(0.16);
      game.shake(1);
      game.win(game.speed());
    },

    update(time, dt) {
      task.heroX +=
        ((task.current === 0 ? task.x : task.current === 1 ? CX : task.current === 2 ? 118 : ROPE_X - 240) -
          task.heroX) *
        (1 - Math.exp(-dt * (task.current ? 12 : 60)));
      crank.speed *= Math.exp(-dt * 8);
      task.hurt = Math.max(0, task.hurt - dt);
      if (task.current !== 0 || game.result) return;
      const e = time - task.stateSince;
      if (!task.fire) {
        if (time > 0 && !task.warned) {
          task.warned = 1;
          game.sound.warn();
        }
        if (e > WARNING + (task.rounds ? 0 : 0.35)) {
          task.fire = time;
          game.sound.beam();
          game.shake(0.5);
        }
      } else {
        const f = time - task.fire;
        if (f < 0.16 && beams.hit(task.x, task.safe)) {
          game.sound.boom();
          game.effects.boom(task.x, 540);
          return game.fail('beam', ['빨간 칸에 있었어요. 초록 칸이 안전해요!', 'You stood on red. Green is safe!']);
        }
        if (f > 0.3) {
          task.fire = 0;
          task.warned = 0;
          if (++task.rounds === 2) return task.next(time);
          task.stateSince = time;
          let s;
          do {
            s = Math.floor(game.random() * 3);
          } while (s === task.safe);
          task.safe = s;
        }
      }
    },

    draw(ctx, time, result, since) {
      const wall = game.wall;
      const i = task.current;
      const win = result === 'win';
      const lose = result === 'fail';
      const col = '#a52cf0';
      const e = time < 0 ? 0.3 : Math.max(0, time - task.stateSince);
      const jx = task.hurt ? Math.sin(task.hurt * 70) * 22 : 0;
      if (i === 0 && !result) {
        beams.draw(ctx, task.safe, task.fire ? time - task.fire : e, WARNING, !!task.fire, wall, 330, game.korean);
      }
      if (i < 2 || (lose && i < 2)) {
        king(ctx, CX + jx, 292, lose ? 1.3 : 1.12, {
          mood: lose ? 'laugh' : task.hurt ? 'hurt' : i ? 'smug' : 'charge',
          t: wall,
          col,
          look: [clamp((task.x - CX) / 400, -1, 1), 0.5],
        });
      } else {
        const p = i === 2 ? crank.progress() : 1;
        const s = lerp(0.78, 1.42, p) * (1 + 0.03 * Math.sin(wall * 16) * clamp(Math.abs(crank.speed) * 9));
        const y = i === 2 ? 400 - 60 * p : 316 + Math.sin(wall * 3) * 8;
        if (win) {
          shadow(ctx, ROPE_X, 650, 120, 18);
          flyOff(ctx, since * 0.85, ROPE_X, 316, 1.6);
          trophy(ctx, ROPE_X, lerp(80, 480, clamp(since * 2) ** 2), 2, Math.sin(since * 9) * 0.16);
        } else {
          shadow(ctx, ROPE_X, 664, 150, 20, 0.5);
          if (i === 2) {
            tube(
              ctx,
              [
                [CRANK_X + 100, 610],
                [CRANK_X + 240, 690],
                [ROPE_X - 120, 690],
                [ROPE_X - 20, y + 80 * s],
              ],
              22,
              '#e2574a',
            );
          } else {
            const hot = task.near(task.lastX, task.lastY);
            if (hot) {
              line(ctx, ROPE_X, y + 80 * s, ROPE_X, 612, 58, 'rgba(255,255,255,.75)');
            }
            tube(
              ctx,
              [
                [ROPE_X, y + 80 * s],
                [ROPE_X + Math.sin(wall * 6) * 12, 530],
                [ROPE_X, 622],
              ],
              30,
              GOLD,
            );
            box(ctx, ROPE_X - 80, 612, 160, 48, 14, IRON, 9);
          }
          king(ctx, ROPE_X + jx, y, s, {
            mood: lose ? 'laugh' : task.hurt ? 'hurt' : i === 3 ? 'dizzy' : 'sweat',
            t: wall,
            col,
            sq: i === 2 ? 0.04 * Math.sin(wall * 12) : 0.06,
          });
        }
      }
      if (i === 1 && !result) {
        HANDS.forEach((h, j) => {
          if (h.hit) {
            const u = clamp((wall - h.hit) * 3);
            if (u < 1) {
              burst(ctx, h.x, h.y, 90 * outCubic(u), '#c79bff', '#fff', u);
            }
            return;
          }
          const s = Math.sign(h.x - CX);
          const hot = task.hot === j;
          limb(ctx, CX + s * 96, 320, h.x - s * 20, h.y + 10, 30, col);
          if (hot) {
            circle(ctx, h.x, h.y, 94, null, 9, '#fff');
          }
          glove(ctx, h.x, h.y + Math.sin(wall * 8 + h.x) * 8, 1.5, s * 0.5, col);
        });
      }
      if (i === 2 && !result) {
        shadow(ctx, CRANK_X, 664, 160, 20, 0.5);
        for (const side of [-1, 1]) {
          limb(ctx, CRANK_X + side * 86, 652, CRANK_X, CRANK_Y, 26, '#5a4a8a');
        }
        circle(ctx, CRANK_X, CRANK_Y, 154, '#3c3264', 10);
        ctx.beginPath();
        ctx.arc(CRANK_X, CRANK_Y, 138, -Math.PI / 2, -Math.PI / 2 + TAU * crank.progress());
        ctx.lineWidth = 20;
        ctx.lineCap = 'round';
        ctx.strokeStyle = GREEN;
        ctx.stroke();
        drawAt(ctx, CRANK_X, CRANK_Y, 1, crank.angle, (ctx) => {
          circle(ctx, 0, 0, 118, '#ffb23d', 8);
          for (let q = 0; q < 5; q++) {
            const a = ((q + 0.5) * TAU) / 5;
            circle(ctx, Math.cos(a) * 74, Math.sin(a) * 74, 20, '#3c3264', 6);
          }
          limb(ctx, 0, 0, CRANK_RADIUS, 0, 22, GOLD);
          circle(ctx, 0, 0, 26, GOLD, 8);
          circle(ctx, CRANK_RADIUS, 0, 25, RED, 8);
        });
      }
      const heroScale = i === 2 ? 1.2 : 0.96;
      const heroY = i === 2 ? 440 : 446;
      const x = task.heroX;
      if (win) {
        cheer(ctx, ROPE_X - 260, heroY, 1.1, since, wall);
      } else if (lose) {
        sooty(ctx, x, heroY, heroScale, since);
      } else {
        shadow(ctx, x, heroY + 200 * heroScale, 84, 15, 0.5);
        person(ctx, x, heroY, heroScale, {
          mood: i === 0 ? 'scared' : i === 2 ? 'effort' : 'focus',
          look: i > 1 ? [1, -0.4] : [0, -1],
          t: wall,
          legs: 'wide',
          arms:
            i > 1
              ? [[-46, 100], null]
              : i === 1
                ? [
                  [-60, 10],
                  [60, 10],
                ]
                : [
                  [-62, 84],
                  [62, 84],
                ],
        });
        if (i === 2) {
          arm(
            ctx,
            x + 41 * heroScale + 8,
            heroY + 66 * heroScale,
            CRANK_X + Math.cos(crank.angle) * CRANK_RADIUS - 6,
            CRANK_Y + Math.sin(crank.angle) * CRANK_RADIUS,
            BLUE,
            '#ffcf9f',
            { w: 27, r: 24, bend: 0.35 },
          );
        }
        if (i === 3) {
          const X = clamp(task.lastX, ROPE_X - 120, ROPE_X + 80);
          const Y = clamp(task.lastY, 480, 600);
          scissors(ctx, X + 14, Y, 1.2, 0, task.near(task.lastX, task.lastY) ? 0.95 : 0.6);
          arm(ctx, x + 41 * heroScale + 8, heroY + 66 * heroScale, X - 108, Y + 6, BLUE, '#ffcf9f', { w: 24, r: 22 });
        }
      }
      if (!result) {
        hearts(ctx, task, i > 1 ? 1130 : 1100, 190);
      }
    },
  };
  return task;
}

export const finalBoss = { make: bossFinal, ko: '최종 대왕!', en: 'THE FINAL KING!', line: LINE.dodge };
