import { TAU, clamp, nearest } from '../core/math.js';
import { shuffle } from '../core/random.js';
import {
  GOLD,
  GREEN,
  INK,
  IRON,
  SHAPES,
  RED,
  WHITE,
  drawAt,
  box,
  circle,
  darker,
  fillAndStroke,
  glow,
  limb,
  line,
  lighter,
  shadow,
  shape,
  tube,
} from '../draw/brush.js';
import { missMark } from '../draw/hints.js';
import { person } from '../draw/people.js';
import { spark } from '../draw/props.js';

// ---------------------------------------------------------------- plug to socket, by dragging or by pressing one and then the other.  move: the sockets slide
function link(game) {
  const variant = game.variant;
  const count = variant ? (game.level < 8 ? 2 : 3) : game.level < 3 ? 2 : 3;
  const kinds = shuffle([0, 1, 2, 3, 4], game.random).slice(0, count);
  const sock = shuffle(kinds.slice(), game.random);
  if (kinds.every((k, i) => k === sock[i])) {
    sock.push(sock.shift());
  }
  const step = Math.min(152, 460 / count);
  const HXp = 470;
  const SOCKET_X = 880;
  const slideSpeed = variant ? 62 * Math.pow(game.pace, 0.5) : 0;
  const plugs = kinds.map((k, i) => ({ k, hx: HXp, hy: 412 + (i - (count - 1) / 2) * step, x: 0, y: 0, in: false }));
  plugs.forEach((p) => {
    p.x = p.hx;
    p.y = p.hy;
  });

  const task = {
    limit: 2.4 + count * 1.3,
    comfortable: count * 1.6,
    paceEffect: 0.7,
    par: count * 0.55,
    plugs,
    sock,
    total: count,
    held: null,
    selected: null,
    shuffleTime: 0,
    cameraTarget: [980, 400],
    lateText: () => {
      const p = plugs.find((q) => !q.in) || plugs[0];
      return [
        `${SHAPES[p.k].ko} 플러그가 남았어요. 같은 모양에 꽂으세요!`,
        `The ${SHAPES[p.k].en} plug was left. Match the shapes!`,
      ];
    },

    sockAt(j, t = task.shuffleTime) {
      return [
        SOCKET_X,
        412 + (j - (count - 1) / 2) * step + (variant ? Math.sin((Math.max(0, t) * slideSpeed) / 46 + 0.4) * 46 : 0),
      ];
    },

    home(p) {
      return sock.indexOf(p.k);
    },

    highlights() {
      const p = plugs[0];
      const s = task.sockAt(task.home(p), 0);
      return [
        { x: p.x - 10, y: p.y, r: 74 },
        { x: s[0] + 14, y: s[1], r: 80 },
        ...(variant
          ? sock.map((_, j) => ({ x: s[0] + 158, y: task.sockAt(j, 0)[1], w: 50, h: 104, quiet: true }))
          : []),
      ];
    },

    guide() {
      const p = plugs.find((q) => !q.in) || plugs[0];
      const s = task.sockAt(task.home(p));
      return {
        kind: 'drag',
        points: [
          [p.hx, p.hy],
          [s[0] - 40, s[1]],
        ],
        item: (ctx, x, y) => plug(ctx, x, y, p.k, 1),
      };
    },

    cursor(x, y) {
      return task.held ? 'grabbing' : task.over(x, y) >= 0 ? 'grab' : task.selected ? 'press' : 'ring';
    },

    over(x, y) {
      return nearest(
        plugs.map((p) => ({ x: p.x - 8, y: p.y, off: p.in })),
        x,
        y,
        112,
      );
    },

    near(x, y, t) {
      return nearest(
        sock.map((_, j) => {
          const s = task.sockAt(j, t);
          return { x: s[0], y: s[1], off: plugs.some((p) => p.in && p.k === sock[j]) };
        }),
        x,
        y,
        112,
      );
    },

    down(x, y, time) {
      const j = task.selected ? task.near(x, y, time) : -1;
      if (j >= 0) {
        task.plug(task.selected, j, time);
        return;
      }
      const i = task.over(x, y);
      task.selected = null;
      if (i < 0) {
        game.sound.tap();
        return;
      }
      const p = plugs[i];
      task.held = p;
      task.grabX = p.x - x;
      task.grabY = p.y - y;
      task.toolX = x;
      task.toolY = y;
      task.far = 0;
      game.sound.press();
    },

    plug(p, j, t) {
      if (sock[j] !== p.k) {
        task.wrong = { j, t: game.wall };
        game.sound.wrong();
        task.held = task.selected = null;
        p.back = 1;
        return false;
      }
      game.begin();
      p.in = true;
      task.held = task.selected = null;
      game.sound.plug(plugs.filter((q) => q.in).length);
      const s = task.sockAt(j, t);
      p.x = s[0] - 34;
      p.y = s[1];
      game.effects.spark(s[0] - 30, s[1], 18, GOLD);
      game.zoomIn(0.25);
      if (plugs.every((q) => q.in)) {
        game.sound.power();
        game.effects.confetti(1000, 360, 40);
        game.win(game.speed());
      }
      return true;
    },

    move(x, y, time) {
      task.hot = task.over(x, y);
      const p = task.held;
      if (!p || !game.pointer.down) return;
      task.far = Math.max(task.far, Math.hypot(x - task.toolX, y - task.toolY));
      p.x = clamp(x + task.grabX, 120, 1120);
      p.y = clamp(y + task.grabY, 170, 640);
      p.back = 0;
      const s = task.sockAt(task.home(p), time);
      if (Math.hypot(s[0] - 40 - p.x, s[1] - p.y) < 84) {
        task.plug(p, task.home(p), time);
      }
    },

    up(x, y, time) {
      const p = task.held;
      if (!p) return;
      task.held = null;
      if (task.far < 14) {
        task.selected = p;
        p.back = 1;
        return;
      }
      const j = task.near(x, y, time);
      if (j >= 0 && task.plug(p, j, time)) return;
      p.back = 1;
      game.sound.boing();
    },

    letGo() {
      if (task.held) {
        task.held.back = 1;
        task.held = null;
      }
    },

    update(time, dt) {
      task.shuffleTime = time;
      for (const cable of plugs) {
        if (cable.in) {
          const s = task.sockAt(task.home(cable), time);
          cable.x = s[0] - 34;
          cable.y = s[1];
        } else if (cable !== task.held && cable.back) {
          const q = 1 - Math.exp(-dt * 16);
          cable.x += (cable.hx - cable.x) * q;
          cable.y += (cable.hy - cable.y) * q;
        }
      }
    },

    draw(ctx, time, result, since) {
      // a robot asleep until it is plugged in
      const wall = game.wall;
      const win = result === 'win';
      const lose = result === 'fail';
      const powered = plugs.filter((p) => p.in).length / count;
      shadow(ctx, 1020, 676, 230, 24, 0.5);
      drawAt(ctx, 1050, 0, win ? [1, 1 + 0.02 * Math.sin(since * 18)] : 1, 0, (ctx) => {
        box(ctx, -150, 168, 300, 470, 40, '#6f7fae', 11);
        for (const side of [-1, 1]) {
          circle(ctx, side * 152, 250, 26, GOLD, 7);
          box(ctx, side * 80 - 40, 630, 80, 40, 12, IRON, 8);
        }
        line(ctx, 40, 168, 40, 120, 9, INK);
        circle(ctx, 40, 116, 16, win ? GREEN : powered ? GOLD : '#8c82a8', 6);
        box(ctx, -20, 206, 150, 112, 22, '#14102c', 8);
        for (const s of [0, 1]) {
          const x = 22 + s * 66;
          if (win) {
            ctx.beginPath();
            ctx.arc(x, 256, 17, Math.PI, TAU);
            fillAndStroke(ctx, null, 9, GREEN);
          } else if (lose) {
            line(ctx, x - 12, 240, x + 12, 264, 8, RED);
            line(ctx, x + 12, 240, x - 12, 264, 8, RED);
          } else if (powered) {
            circle(ctx, x, 252, 9 + 9 * powered, GOLD, 0);
          } else {
            line(ctx, x - 14, 254, x + 14, 254, 8, '#6a7ab0');
          }
        }
        if (win) {
          ctx.beginPath();
          ctx.arc(55, 276, 18, 0.1, Math.PI - 0.1);
          fillAndStroke(ctx, null, 8, GREEN);
        } else {
          line(ctx, 38, 292, 72, 292, 7, lose ? RED : powered ? GOLD : '#6a7ab0');
        }
        if (win) {
          for (const side of [-1, 1]) {
            limb(ctx, side * 152, 340, side * 220, 230 + Math.sin(since * 16) * 26 * side, 30, '#6f7fae');
          }
        }
      });
      if (win) {
        glow(ctx, 1080, 260, 260, GREEN, 0.4);
      }
      sock.forEach((kd, j) => {
        const s = task.sockAt(j, result ? (task.frozenTime ??= time) : time);
        const on = plugs.find((p) => p.k === kd).in;
        const me = !result && (task.held || task.selected) && (task.held || task.selected).k === kd;
        const bad = task.wrong && task.wrong.j === j && wall - task.wrong.t < 0.4;
        drawAt(
          ctx,
          s[0],
          s[1],
          bad ? 1 + 0.05 * Math.sin(wall * 60) : me ? 1.06 : 1,
          bad ? 0.05 * Math.sin(wall * 50) : 0,
          (ctx) => {
            box(
              ctx,
              -52,
              -60,
              172,
              120,
              24,
              on ? lighter(SHAPES[kd].c, 0.1) : '#eef0fa',
              me ? 12 : 9,
              me ? '#ffffff' : INK,
            );
            if (me) {
              box(ctx, -46, -54, 160, 108, 20, null, 6);
            }
            box(ctx, -40, -46, 52, 92, 16, '#2a2450', 6);
            circle(ctx, -14, -20, 9, '#0c0820', 0);
            circle(ctx, -14, 20, 9, '#0c0820', 0);
            shape(ctx, SHAPES[kd].s, 66, 0, 36, SHAPES[kd].c, 7);
            if (bad) {
              missMark(ctx, 66, 0, 1.6);
            }
          },
        );
      });
      if (variant && time < 0.8 && !result) {
        for (let j = 0; j < count; j++) {
          const s = task.sockAt(j, time);
          const q = 5 * Math.sin(wall * 7);
          for (const [lw, col] of [
            [14, INK],
            [6, '#fff'],
          ]) {
            line(ctx, s[0] + 150, s[1] - 38 - q, s[0] + 150, s[1] + 38 + q, lw, col);
            for (const d of [-1, 1]) {
              for (const e of [-1, 1]) {
                line(ctx, s[0] + 150, s[1] + d * (40 + q), s[0] + 150 + e * 13, s[1] + d * (26 + q), lw, col);
              }
            }
          }
        }
      }
      const heroX = 170;
      const heroY = 430;
      const heroScale = 1.34;
      shadow(ctx, heroX, 688, 104, 16);
      for (const cable of plugs) {
        const off = lose && !cable.in ? Math.sin(since * 46) * 5 : 0;
        const hx = heroX + 62;
        const hy = heroY + 90 + (plugs.indexOf(cable) - (count - 1) / 2) * 12;
        const sag = clamp((cable.x - hx) * 0.26, 24, 150);
        tube(
          ctx,
          [
            [hx, hy],
            [hx + 90, hy + sag],
            [cable.x - 160, cable.y + sag * 0.7],
            [cable.x - 62, cable.y + off],
          ],
          17,
          SHAPES[cable.k].c,
        );
      }
      if (win) {
        const j = Math.abs(Math.sin(since * 9)) * 32;
        person(ctx, heroX, heroY - j, heroScale, {
          mood: 'happy',
          t: wall,
          legs: j > 14 ? 'jump' : 'wide',
          arms: [
            [-72, -20],
            [72, -20],
          ],
        });
      } else if (lose) {
        person(ctx, heroX, heroY, heroScale, {
          mood: 'zap',
          t: wall,
          legs: 'wide',
          arms: [
            [-74, 20],
            [46, 72],
          ],
          rot: Math.sin(since * 60) * 0.04,
        });
        spark(ctx, heroX + 90, heroY + 60, 80, wall);
        spark(ctx, heroX - 60, heroY - 40, 60, wall + 1);
      } else {
        person(ctx, heroX, heroY, heroScale, {
          mood: task.held ? 'effort' : 'focus',
          t: wall,
          legs: 'stand',
          look: [1, task.held ? clamp((task.held.y - heroY) / 200, -1, 1) : 0],
          arms: [
            [30, 86],
            [52, 70],
          ],
        });
      }
      for (const cable of plugs) {
        const off = lose && !cable.in ? Math.sin(since * 46) * 5 : 0;
        const on = cable === task.held || cable === task.selected;
        const hot = task.hot === plugs.indexOf(cable) && !cable.in && !task.held && !result;
        if ((hot || on) && !cable.in) {
          circle(ctx, cable.x - 10, cable.y, 74, null, 8, on ? GOLD : '#fff');
        }
        plug(ctx, cable.x, cable.y + off, cable.k, on ? 1.1 : 1, cable.in);
        if (lose && !cable.in) {
          spark(ctx, cable.x + 60, cable.y, 50, wall + cable.k);
        }
      }
    },
  };
  return task;
}

const plug = (ctx, x, y, k, s, inn) =>
  drawAt(ctx, x, y, s, 0, (ctx) => {
    for (const q of [-20, 20]) {
      line(ctx, 30, q, inn ? 34 : 58, q, 15, INK);
      line(ctx, 30, q, inn ? 34 : 56, q, 7, '#e8ecff');
    }
    box(ctx, -66, -46, 104, 92, 20, SHAPES[k].c, 9);
    box(ctx, -76, -22, 18, 44, 6, darker(SHAPES[k].c, 0.3), 6);
    shape(ctx, SHAPES[k].s, -12, 0, 29, k === 4 ? '#8a5ad8' : WHITE, 6);
  });

export const linkTask = {
  make: link,
  ko: '꽂아!',
  en: 'PLUG IN!',
  fromStage: 2,
  line: ['플러그를 하나씩 끌어서 모양이 같은 구멍에 꽂아!', 'Drag every plug into the socket with the same shape!'],
  variants: {
    move: {
      fromStage: 4,
      ko: '움직이는 구멍에 꽂아!',
      en: 'MOVING SOCKETS!',
      line: ['플러그를 하나씩 끌어서 모양이 같은 구멍에 꽂아!', 'Drag each plug to its matching socket. They move!'],
    },
  },
};
