import { CX, TAU, clamp, cross, lerp, outBack, outCubic, spring } from '../core/math.js';
import { shuffle } from '../core/random.js';
import {
  BLUE,
  GOLD,
  GREEN,
  INK,
  IRON,
  SHAPES,
  RED,
  WOOD,
  drawAt,
  box,
  circle,
  curve,
  darker,
  ellipse,
  fillAndStroke,
  glow,
  blend,
  line,
  metal,
  shadow,
  shape,
  text,
  tube,
} from '../draw/brush.js';
import { answerMark, missMark, tag } from '../draw/hints.js';
import { arm, person } from '../draw/people.js';
import { boomCloud, heart, plank, puffs, rivets, scissors } from '../draw/props.js';

// ---------------------------------------------------------------- press a wire (or slash across it).  keep: all but the one with the heart | order: in the order shown
function cut(game) {
  const variant = game.variant;
  const count =
    variant === 'keep'
      ? game.level < 5
        ? 3
        : 4
      : variant === 'order'
        ? 4
        : game.level < 2
          ? 3
          : game.level < 5
            ? 4
            : 5;
  const gap = [0, 0, 0, 186, 156, 128][count];
  const cols = shuffle(SHAPES.slice(), game.random).slice(0, count);
  const goal = Math.floor(game.random() * count);
  const seq =
    variant === 'order' ? shuffle([...Array(count).keys()], game.random).slice(0, game.level < 6 ? 2 : 3) : [goal];
  const sway = Math.min(22, game.level * 4);
  const WIRE_TOP = 340;
  const WIRE_BOTTOM = 606;
  const bend = cols.map(() => (game.random() - 0.5) * 60);
  const need = variant === 'keep' ? count - 1 : seq.length;
  const nameKo = (i) => cols[i].ko;
  const nameEn = (i) => cols[i].en;
  const LABEL_Y = 478;
  const task = {
    limit: { keep: 4.8, order: 4.8 }[variant] || 3.9,
    comfortable: variant ? 0.9 * need : 0.95,
    paceEffect: variant ? 0.85 : 1,
    par: { keep: 0.8, order: 0.8 }[variant] || 0.4,
    cols,
    goal,
    seq,
    total: count,
    done: [],
    bad: -1,
    hot: -1,
    slashTrail: 1,
    toolX: 330,
    toolY: 500,
    cutY: {},
    cutAt: {},
    get cameraTarget() {
      return [task.bad >= 0 ? task.wireX(task.bad, 0.5, 0) : CX, 420];
    },
    lateText: () =>
      variant === 'keep'
        ? ['시간이 다 됐어요. 하트 선만 남기세요!', 'Too slow. Cut all but the heart!']
        : [`시간이 다 됐어요. 정답은 ${nameKo(task.left()[0])} 선!`, `Too slow. It was the ${nameEn(task.left()[0])}!`],
    highlights() {
      return [
        variant === 'keep'
          ? { x: task.wireX(goal, 0.5, 0), y: LABEL_Y, r: 58, quiet: true }
          : { x: CX, y: 244, w: variant === 'order' ? 260 : 170, h: 150 },
        ...cols.map((_, i) => ({
          x: task.wireX(i, 0.5, 0),
          y: LABEL_Y,
          r: 50,
          quiet: variant !== 'keep' || i === goal,
        })),
        ...(variant === 'keep' ? [{ x: task.wireX(goal, 0.5, 0), y: LABEL_Y - 84, w: 190, h: 40, quiet: true }] : []),
      ];
    },

    guide() {
      return !game.opening && game.known
        ? { kind: 'seek', points: cols.map((_, i) => [task.wireX(i, 0.5, 0), LABEL_Y + 44]) }
        : {
          kind: 'press',
          any: variant === 'keep',
          points: (variant === 'keep' ? task.left() : seq).map((i) => [task.wireX(i, 0.5, 0), LABEL_Y + 44]),
        };
    },

    cursor() {
      return task.hot >= 0 ? 'cut' : 'ring';
    },

    wireX(i, u, t) {
      return (
        CX +
        (i - (count - 1) / 2) * gap +
        Math.sin(u * Math.PI) * (bend[i] * 0.5 + sway * Math.sin(t * 3 * game.pace + i * 1.3))
      );
    },

    wire(i, t) {
      const p = [];
      for (let j = 0; j <= 8; j++) {
        p.push([task.wireX(i, j / 8, t), lerp(WIRE_TOP, WIRE_BOTTOM, j / 8)]);
      }
      return p;
    },

    left() {
      return variant === 'keep'
        ? cols.map((_, i) => i).filter((i) => i !== goal && !task.done.includes(i))
        : seq.slice(task.done.length);
    },

    hit(i, x, y, t) {
      if (task.done.includes(i) || game.result) return;
      const next = seq[task.done.length];
      const right = variant === 'keep' ? i !== goal : i === next;
      // before the fuse burns a wrong wire costs nothing, unless this same stroke has already cut one
      if (!right && t < 0 && !task.done.length) return;
      game.begin();
      task.cutY[i] = clamp(y, WIRE_TOP + 70, WIRE_BOTTOM - 40);
      task.cutAt[i] = game.wall;
      task.last = game.wall;
      game.sound.snip();
      game.effects.spark(x, y, 16, cols[i].c);
      task.done.push(i);
      if (!right) {
        task.bad = i;
        game.sound.boom();
        game.effects.boom(CX, 250);
        game.shake(0.4);
        return game.fail(
          'wrong',
          variant === 'keep'
            ? ['하트 선을 잘랐어요. 그 선만 남기는 거예요!', 'You cut the heart. That one had to stay!']
            : variant === 'order'
              ? [
                `${nameKo(i)} 선을 잘랐어요. ${nameKo(next)} 선 차례!`,
                `You cut the ${nameEn(i)}. The ${nameEn(next)} was next!`,
              ]
              : [
                `${nameKo(i)} 선을 잘랐어요. 정답은 ${nameKo(goal)}!`,
                `You cut the ${nameEn(i)}. It was the ${nameEn(goal)}!`,
              ],
        );
      }
      if (task.done.length >= need) {
        game.effects.confetti(CX, 230, 34);
        game.win(game.speed());
      } else {
        game.zoomIn(0.15);
      }
    },

    near(x, y, t) {
      let b = -1;
      let bd = gap * 0.5 + 22;
      if (y < WIRE_TOP - 50 || y > WIRE_BOTTOM + 60) return -1;
      for (let i = 0; i < count; i++) {
        if (task.done.includes(i)) continue;
        const d = Math.abs(task.wireX(i, clamp((y - WIRE_TOP) / (WIRE_BOTTOM - WIRE_TOP)), t) - x);
        if (d < bd) {
          bd = d;
          b = i;
        }
      }
      return b;
    },

    down(x, y, time) {
      task.aim(x, y, time);
      const b = task.near(x, y, time);
      if (b >= 0) {
        task.hit(b, x, y, time);
      }
    },

    aim(x, y, t) {
      task.toolX = clamp(x, 336, 1010);
      task.toolY = clamp(y, 380, 600);
      task.hot = task.near(x, y, t);
    },

    move(x, y, time, lastX, lastY) {
      task.aim(x, y, time);
      if (!game.pointer.down) return;
      const hits = [];
      for (let i = 0; i < count; i++) {
        const w = task.wire(i, time);
        for (let j = 0; j < 8; j++) {
          if (cross([lastX, lastY], [x, y], w[j], w[j + 1])) {
            hits.push([Math.abs(w[j][0] - lastX), i]);
            break;
          }
        }
      }
      hits.sort((a, b) => a[0] - b[0]);
      for (const h of hits) {
        if (!game.result) {
          task.hit(h[1], task.wireX(h[1], 0.5, time), y, time);
        }
      }
    },

    draw(ctx, time, result, since) {
      const lose = result === 'fail';
      const win = result === 'win';
      const played = Math.max(0, time);
      const wall = game.wall;
      const u = clamp(time / game.limit);
      const jig = !result && !game.calm ? Math.sin(wall * 46) * 2.4 * u : 0;
      const boom = lose;
      shadow(ctx, CX, 668, 430, 30, 0.5);
      plank(ctx, 250, 628, 780, 34, WOOD);
      for (const x of [300, 936]) {
        box(ctx, x, 660, 44, 90, 4, darker(WOOD, 0.25), 7);
      }
      ctx.beginPath();
      ctx.roundRect(356, 566, 568, 68, 16);
      ctx.fillStyle = metal(ctx, 0, 566, 0, 634, IRON);
      ctx.fill();
      fillAndStroke(ctx, null, 8);
      rivets(ctx, [
        [380, 600],
        [900, 600],
      ]);
      text(ctx, '+', 420, 600, 40, '#ff9aa6', 0);
      text(ctx, '−', 860, 600, 40, '#a9d8ff', 0);
      for (let i = 0; i < count; i++) {
        const isCut = task.done.includes(i);
        const path = task.wire(i, played);
        const col = cols[i].c;
        const heartOn = variant === 'keep' && i === goal;
        const hot = task.hot === i && !result && !isCut;
        if (hot) {
          ctx.globalAlpha = 0.8;
          curve(ctx, path, 46, '#fff');
          ctx.globalAlpha = 1;
        }
        if (isCut) {
          const k = spring((wall - task.cutAt[i]) * 1.6, 20, 5);
          const y = task.cutY[i];
          const x = task.wireX(i, (y - WIRE_TOP) / (WIRE_BOTTOM - WIRE_TOP), 0);
          const s = i % 2 ? 1 : -1;
          tube(ctx, [path[0], [path[0][0], lerp(path[0][1], y, 0.6)], [x + s * 46 * k, y - 52 - 10 * k]], 21, col);
          tube(ctx, [path[8], [path[8][0], lerp(path[8][1], y, 0.5)], [x - s * 50 * k, y + 44 + 18 * k]], 21, col);
          for (const [ex, ey] of [
            [x + s * 46 * k, y - 52 - 10 * k],
            [x - s * 50 * k, y + 44 + 18 * k],
          ]) {
            for (let q = -1; q < 2; q++) {
              line(ctx, ex, ey, ex + q * 8, ey + (ey < y ? 17 : -17), 4, '#ffc58a');
            }
          }
          if (task.bad === i) {
            missMark(ctx, x, y - 6, 1.4 * outBack((wall - task.cutAt[i]) * 7));
          }
          continue;
        }
        tube(ctx, path, 21, col);
        const midX = task.wireX(i, 0.52, played);
        const k = hot ? 1.14 : 1;
        drawAt(ctx, midX, LABEL_Y, k, Math.sin(wall * 2 + i) * 0.04, (ctx) => {
          circle(ctx, 0, 0, 43, heartOn ? '#ffd3e0' : '#fff8ea', 7);
          shape(ctx, cols[i].s, 0, 0, 30, cols[i].c, 6);
          if (heartOn) {
            heart(ctx, 32, -32, 0.42 + 0.04 * Math.sin(wall * 7));
          }
        });
        if (heartOn && !result && time < 1.2) {
          tag(ctx, game.korean ? '이건 남기기' : 'NOT THIS ONE', midX, LABEL_Y - 84, { ex: 0 }, '#d8326e');
        }
        if (lose && (variant === 'keep' ? 0 : i === seq[task.done.length - (task.bad >= 0 ? 1 : 0)])) {
          answerMark(ctx, midX, LABEL_Y, 62, since, game.korean);
        } else if (lose && heartOn) {
          answerMark(ctx, midX, LABEL_Y, 62, since, game.korean, ['남길 선', 'KEEP THIS']);
        }
      }

      // the bomb: an iron belly with a screen on it
      if (boom) {
        boomCloud(ctx, CX, 268, clamp(since), 0.84);
      } else {
        drawAt(
          ctx,
          CX + jig,
          246,
          win
            ? [
              1 + 0.08 * Math.sin(since * 20) * Math.exp(-since * 5),
              1 - 0.08 * Math.sin(since * 20) * Math.exp(-since * 5),
            ]
            : 1 + u * 0.03,
          0,
          (ctx) => {
            if (win) {
              const q = spring(since * 1.5, 15, 4);
              drawAt(ctx, 0, -60, 1, Math.sin(since * 8) * 0.1, (ctx) => {
                curve(
                  ctx,
                  [
                    [0, 0],
                    [14, -40 * q],
                    [0, -96 * q],
                  ],
                  13,
                  INK,
                );
                curve(
                  ctx,
                  [
                    [0, 0],
                    [14, -40 * q],
                    [0, -96 * q],
                  ],
                  6,
                  '#4fbf5f',
                );
                for (let i = 0; i < 7; i++) {
                  const a = (i * TAU) / 7 + since;
                  ellipse(ctx, Math.cos(a) * 25 * q, -100 * q + Math.sin(a) * 25 * q, 15 * q, 11 * q, '#ffffff', 4, a);
                }
                circle(ctx, 0, -100 * q, 15 * q, GOLD, 4);
              });
            }
            ctx.beginPath();
            ctx.ellipse(0, 6, 304, 104, 0, 0, TAU);
            ctx.fillStyle = win
              ? blend(ctx, -300, -100, 300, 110, '#a8f0c4', '#46b477', '#1d6b4a')
              : blend(ctx, -300, -100, 300, 110, '#7d76a8', '#46406b', '#1f1938');
            ctx.fill();
            fillAndStroke(ctx, null, 9);
            ctx.save();
            ctx.globalAlpha = 0.5;
            ellipse(ctx, -170, -46, 62, 15, '#fff', 0, -0.32);
            ctx.restore();
            rivets(ctx, [
              [-262, 14],
              [-226, 52],
              [226, 52],
              [262, 14],
            ]);
            const screenWidth = variant === 'order' ? 236 : variant === 'keep' ? 250 : 164;
            box(ctx, -screenWidth / 2 - 12, -74, screenWidth + 24, 146, 24, '#c9cee6', 8);
            box(ctx, -screenWidth / 2, -62, screenWidth, 122, 14, '#160d2e', 0);
            glow(ctx, 0, 0, 100, win ? '#37d67a' : variant ? '#ff8fc0' : cols[goal].c, 0.35);
            if (win) {
              for (const side of [-1, 1]) {
                ctx.beginPath();
                ctx.arc(side * 34, -8, 16, Math.PI, TAU);
                fillAndStroke(ctx, null, 9, GREEN);
              }
              ctx.beginPath();
              ctx.arc(0, 8, 24, 0.1, Math.PI - 0.1);
              fillAndStroke(ctx, null, 9, GREEN);
            } else if (variant === 'keep') {
              heart(ctx, -62, 2, 0.78 + 0.04 * Math.sin(wall * 8));
              text(ctx, game.korean ? '남겨!' : 'KEEP', 50, 0, game.korean ? 46 : 42, '#ffb3cb', 0);
            } else if (variant === 'order') {
              seq.forEach((q, j) => {
                const x = (j - (seq.length - 1) / 2) * (seq.length > 2 ? 76 : 100);
                const on = j === task.done.length;
                ctx.globalAlpha = j < task.done.length ? 0.3 : 1;
                shape(ctx, cols[q].s, x, 12, seq.length > 2 ? 28 : 34, cols[q].c, 5);
                circle(ctx, x - 20, -40, 16, on ? GOLD : '#8c82a8', 4);
                text(ctx, j + 1, x - 20, -39, 22, INK, 0);
                ctx.globalAlpha = 1;
              });
            } else {
              shape(ctx, cols[goal].s, 0, 0, 50 * (1 + 0.05 * Math.sin(wall * 7)), cols[goal].c, 6);
            }
            for (const side of [-1, 1]) {
              circle(
                ctx,
                side * (screenWidth / 2 + 46),
                -30,
                15,
                win ? GREEN : Math.floor(wall * (2 + u * 3)) % 2 === (side > 0 ? 1 : 0) ? RED : '#5a2036',
                6,
              );
            }
          },
        );
      }
      if (!result) {
        glow(ctx, CX, 250, 330, '#ff5a3d', 0.12 + 0.14 * u);
      }

      // the hero reaches right into the picture
      const heroX = 150;
      const heroY = 420;
      const heroScale = 1.5;
      const blades = task.last && wall - task.last < 0.16 ? 0.1 : task.hot >= 0 ? 0.95 : 0.7;
      if (lose) {
        const k = outCubic(since * 4);
        shadow(ctx, heroX, 660, 110, 18);
        person(ctx, heroX - 24 * k, heroY + 16, heroScale, {
          mood: since < 0.1 ? 'shock' : 'soot',
          t: since + 1,
          legs: 'stand',
          rot: -0.1 * k,
          arms: [
            [-56, 116],
            [60, 104],
          ],
        });
        scissors(ctx, heroX + 190, heroY + 176, 1.15, 0.5, 0.5, true);
        for (let i = 0; i < 2; i++) {
          puffs(ctx, heroX + (i ? 40 : -30), heroY - 100 - since * 70 - i * 30, 20 + i * 7, '#6b5f80', since + i, 5, i);
        }
      } else if (win) {
        const jump = Math.abs(Math.sin(since * 9)) * 34;
        shadow(ctx, heroX, 660, 110 - jump, 18);
        person(ctx, heroX, heroY - jump, heroScale, {
          mood: 'happy',
          t: wall,
          legs: jump > 14 ? 'jump' : 'stand',
          arms: [
            [-66, -14],
            [74, -30],
          ],
        });
        scissors(ctx, heroX + 240, heroY - jump - 110, 1.1, -0.9, 0.8 + 0.4 * Math.sin(since * 16));
      } else {
        shadow(ctx, heroX, 660, 110, 18);
        const a = [task.toolX - 118, task.toolY + 6];
        person(ctx, heroX, heroY, heroScale, {
          mood: u > 0.6 ? 'scared' : 'focus',
          t: wall,
          legs: 'stand',
          look: [1, 0.2],
          lean: 0.1,
          arms: [[-20, 96], null],
        });
        scissors(ctx, task.toolX, task.toolY, 1.15, 0, blades);
        arm(ctx, heroX + 41 * heroScale + 15, heroY + 66 * heroScale, a[0], a[1], BLUE, '#ffcf9f', {
          w: 31,
          r: 26,
          bend: 0.3,
        });
      }
    },
  };
  return task;
}

export const cutTask = {
  make: cut,
  ko: '잘라!',
  en: 'CUT!',
  fromStage: 1,
  line: ['화면과 같은 모양이 달린 선을 잘라!', 'Cut the wire with the shape on the screen!'],
  variants: {
    keep: {
      fromStage: 2,
      ko: '하나만 남겨!',
      en: 'SAVE ONE!',
      line: ['하트 달린 선만 빼고 다 잘라!', 'Cut every wire except the one with a heart!'],
    },
    order: {
      fromStage: 3,
      ko: '순서대로 잘라!',
      en: 'CUT IN ORDER!',
      line: ['화면에 나온 순서대로 선을 잘라!', 'Cut the wires in the order on the screen!'],
    },
  },
};
