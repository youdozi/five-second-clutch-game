import { TAU, clamp, lerp, outBack, outCubic } from '../core/math.js';
import { BLUE, INK, RED, drawAt, circle, curve, ellipse, fillAndStroke, limb, line, shadow } from '../draw/brush.js';
import { doneMark, missMark } from '../draw/hints.js';
import { arm, person } from '../draw/people.js';
import { bug, hamster, heart, splat } from '../draw/props.js';

// ---------------------------------------------------------------- press the bugs.  friend: not the hamsters | split: a fat one bursts into small ones
function bugs(game) {
  const variant = game.variant;
  const count =
    variant === 'split' ? (game.level < 5 ? 4 : 5) : Math.min(5, 3 + Math.floor(game.level / 4)) - (variant ? 1 : 0);
  const friendCount = variant === 'friend' ? (game.level < 6 ? 2 : 3) : 0;
  const all = [];
  const makeBug = (cx, cy, k) => ({
    a: game.random() * TAU,
    b: game.random() * TAU,
    w: (0.55 + game.random() * 0.35) * Math.pow(game.pace, 0.5) * (game.random() < 0.5 ? -1 : 1) * k,
    cx,
    cy,
    rx: 80 + game.random() * 60,
    ry: 56 + game.random() * 40,
    hit: 0,
  });

  if (variant === 'split') {
    all.push({ ...makeBug(690, 400, 0.8), rx: 170, ry: 80, big: 1 });
  } else {
    for (let i = 0; i < count + friendCount; i++) {
      all.push({
        ...makeBug(400 + ((i + 0.5) / (count + friendCount)) * 660, 300 + game.random() * 190, 1),
        friend: i >= count,
      });
    }
  }

  const task = {
    limit: 4.8,
    paceEffect: 0.7,
    comfortable: variant === 'split' ? count * 0.78 : count * 0.74,
    par: count * 0.42,
    all,
    total: count,
    count: 0,
    hot: null,
    tip: [380, 520],
    cameraTarget: [690, 420],
    lateText: ['벌레가 남았어요. 모두 눌러야 해요!', 'Some bugs got away. Press them all!'],
    at(b, t) {
      if (b.from && t < b.born + 0.3) {
        const u = outCubic((t - b.born) / 0.3);
        const e = task.at({ ...b, from: 0 }, b.born + 0.3);
        return [lerp(b.from[0], e[0], u), lerp(b.from[1], e[1], u)];
      }
      const q = Math.max(0, t) * b.w;
      return [
        clamp(b.cx + b.rx * Math.sin(b.a + q * 1.7), 330, 1130),
        clamp(b.cy + b.ry * Math.sin(b.b + q * 2.3), 210, 590),
      ];
    },

    left() {
      return all.filter((b) => !b.friend && !b.hit);
    },

    highlights() {
      return all
        .filter((b) => !b.hit)
        .map((b) => {
          const p = task.at(b, 0);
          return { x: p[0], y: p[1], r: b.big ? 108 : 66, quiet: !!b.friend };
        });
    },

    guide(time) {
      const L = task.left();
      return L.length
        ? {
          kind: 'press',
          points: (time > 0 ? L.slice(0, 1) : L).map((b) => {
            const p = task.at(b, time);
            return [p[0] + 6, p[1] + 22];
          }),
          any: true,
        }
        : null;
    },

    cursor() {
      return task.hot ? 'press' : 'ring';
    },

    near(x, y, t) {
      let m = null;
      let bd = 1;
      const rr = game.pointer.touch ? 108 : 96;
      for (const b of all) {
        if (b.hit) continue;
        const q = task.at(b, t);
        const d = Math.hypot(x - q[0], y - q[1]) / (rr + (b.big ? 34 : 0) - (b.friend ? 40 : 0));
        if (d < bd) {
          bd = d;
          m = b;
        }
      }
      if (m?.friend) {
        let e = 78;
        for (const b of all) {
          if (!b.hit && !b.friend) {
            const q = task.at(b, t);
            const d = Math.hypot(x - q[0], y - q[1]);
            if (d < e) {
              e = d;
              m = b;
            }
          }
        }
      }
      return m;
    },

    move(x, y, time) {
      task.hot = task.near(x, y, time);
    },

    down(x, y, time) {
      const under = task.near(x, y, time);
      task.tip = [clamp(x, 330, 1180), clamp(y, 200, 610)];
      task.swat = game.wall;
      if (!under) {
        game.sound.tap();
        game.effects.puff(x, y, 3, '#ffffff');
        return;
      }
      if (under.friend && time < 0.1) return;
      game.begin();
      under.hit = game.wall;
      under.p = task.at(under, time);
      task.tip = under.p;
      if (under.friend) {
        game.sound.squeak();
        game.effects.puff(...under.p, 10, '#ffcf8f');
        return game.fail('friend', [
          '햄스터를 눌렀어요. 초록 벌레만 누르세요!',
          'That was a hamster. Press only green bugs!',
        ]);
      }
      if (under.big) {
        for (let i = 0; i < count - 1; i++) {
          const a = (i * TAU) / (count - 1) + 0.5;
          all.push({
            ...makeBug(
              clamp(under.p[0] + Math.cos(a) * 190, 430, 1030),
              clamp(under.p[1] + Math.sin(a) * 110, 290, 500),
              1,
            ),
            born: Math.max(0, time),
            from: under.p,
          });
        }
      }
      task.count++;
      game.sound.squish(task.count);
      game.effects.spark(...under.p, 14, '#8bd13f');
      game.zoomIn(0.22);
      game.shake(0.12);
      if (task.count === count) {
        game.effects.confetti(690, 340, 40);
        game.win(game.speed());
      }
    },

    draw(ctx, time, result, since) {
      // a picnic cloth
      const wall = game.wall;
      const win = result === 'win';
      const lose = result === 'fail';
      ctx.save();
      ctx.translate(690, 0);
      shadow(ctx, 0, 664, 480, 30, 0.5);
      ctx.beginPath();
      ctx.moveTo(-392, 196);
      ctx.lineTo(392, 196);
      ctx.lineTo(478, 634);
      ctx.lineTo(-478, 634);
      ctx.closePath();
      fillAndStroke(ctx, '#fff3e0', 10);
      ctx.clip();
      for (let i = -6; i < 6; i++) {
        ctx.fillStyle = 'rgba(226,80,66,.5)';
        ctx.beginPath();
        ctx.moveTo(i * 74, 190);
        ctx.lineTo(i * 74 + 37, 190);
        ctx.lineTo(i * 92 + 46, 640);
        ctx.lineTo(i * 92, 640);
        ctx.fill();
      }
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = 'rgba(226,80,66,.38)';
        ctx.fillRect(-500, 214 + i * (74 + i * 3), 1000, 36 + i * 2);
      }
      ctx.restore();
      ellipse(ctx, 690, 424, 206, 104, '#e3d6f5', 8);
      ellipse(ctx, 690, 416, 168, 80, '#ffffff', 5);
      if (lose) {
        ellipse(ctx, 690, 410, 60, 22, '#e8a24a', 5);
        for (let i = 0; i < 6; i++) {
          circle(ctx, 610 + i * 32, 400 + (i % 3) * 16, 6, '#c97b3a', 3);
        }
      } else {
        ctx.beginPath();
        ctx.roundRect(580, 306, 220, 108, 24);
        fillAndStroke(ctx, '#f7b8cf', 8, INK, [690, 360, 110, 54]);
        ellipse(ctx, 690, 312, 110, 34, '#fff3f8', 8);
        for (let i = 0; i < 5; i++) {
          circle(ctx, 612 + i * 39, 312 + (i % 2) * 10, 15, '#e2314a', 5);
        }
        curve(
          ctx,
          [
            [582, 346],
            [616, 372],
            [650, 346],
            [690, 374],
            [730, 346],
            [764, 372],
            [798, 346],
          ],
          13,
          '#fff3f8',
        );
        if (win) {
          for (let i = 0; i < 3; i++) {
            heart(ctx, 610 + i * 80, 260 - Math.abs(Math.sin(since * 7 + i)) * 20, 0.42);
          }
        }
      }
      const L = all.slice().sort((a, b) => (a.hit ? 0 : 1) - (b.hit ? 0 : 1));
      for (const crawler of L) {
        if (crawler.hit) {
          const e = wall - crawler.hit;
          if (crawler.friend) {
            hamster(ctx, crawler.p[0], crawler.p[1] - Math.abs(Math.sin(since * 8)) * 16, 1.2, 0, 'dead');
            missMark(ctx, crawler.p[0] + 44, crawler.p[1] - 50, 1.2);
          } else {
            splat(ctx, crawler.p[0], crawler.p[1], (crawler.big ? 94 : 60) * outBack(e * 8), '#a8e05a', crawler.a);
            if (!crawler.big) {
              bug(ctx, crawler.p[0], crawler.p[1], 1, 0, 0, true);
            }
          }
          continue;
        }
        const p = task.at(crawler, result ? (task.frozenTime ??= time) : time);
        const q = task.at(crawler, time + 0.05);
        const r = Math.atan2(q[1] - p[1], q[0] - p[0]) + Math.PI / 2;
        const hot = task.hot === crawler && !result;
        const y = p[1] - (lose ? Math.abs(Math.sin(since * 12 + crawler.a)) * 24 : 0);
        shadow(ctx, p[0], p[1] + 34, crawler.big ? 84 : 44, crawler.big ? 26 : 14, 0.4);
        if (hot) {
          circle(ctx, p[0], y, crawler.big ? 104 : 68, null, 8, '#fff');
        }
        if (crawler.friend) {
          hamster(ctx, p[0], y - Math.abs(Math.sin(wall * 10 + crawler.a)) * 7, 1.2, wall);
        } else {
          bug(ctx, p[0], y, crawler.big ? 2.3 : 1.36, result ? 0 : r, wall);
        }
        if (lose && !crawler.friend && !task.all.some((z) => z.friend && z.hit)) {
          circle(ctx, p[0], y, 66, null, 8, RED);
        }
      }
      for (let i = 0; i < count; i++) {
        drawAt(ctx, 1200, 210 + i * 66, 0.54, 0, (ctx) => {
          circle(ctx, 0, 0, 52, i < task.count ? '#bff0c8' : '#fff8ea', 9);
          bug(ctx, 0, 6, 0.85);
          if (i < task.count) {
            doneMark(ctx, 26, 26, 1.1);
          }
        });
      }
      const heroX = 160;
      const heroY = 424;
      const heroScale = 1.38;
      const sw = clamp((wall - (task.swat || -9)) / 0.18);
      const swinging = sw < 1 && !result;
      shadow(ctx, heroX, 688, 104, 16);
      const swat = (x, y, r, k = 1) =>
        drawAt(ctx, x, y, k, r, (ctx) => {
          limb(ctx, 0, 0, -128, 60, 11, '#5fb8e8');
          ctx.beginPath();
          ctx.roundRect(-46, -52, 98, 92, 22);
          fillAndStroke(ctx, 'rgba(95,184,232,.72)', 8);
          for (let i = 0; i < 4; i++) {
            line(ctx, -28 + i * 20, -42, -28 + i * 20, 30, 4, '#2a6f9a');
            line(ctx, -38, -34 + i * 20, 44, -34 + i * 20, 4, '#2a6f9a');
          }
        });
      if (win) {
        const jump = Math.abs(Math.sin(since * 9)) * 32;
        person(ctx, heroX, heroY - jump, heroScale, {
          mood: 'happy',
          t: wall,
          legs: jump > 14 ? 'jump' : 'wide',
          arms: [
            [-72, -20],
            [70, -28],
          ],
        });
        swat(heroX + 170, heroY - jump - 130, -0.5);
      } else if (lose) {
        person(ctx, heroX, heroY, heroScale, {
          mood: 'shock',
          t: wall,
          legs: 'stand',
          arms: [
            [-34, 6],
            [34, 6],
          ],
          hands: ['open', 'open'],
        });
        swat(heroX + 150, 650, 0.9);
      } else {
        const malletX = swinging ? task.tip[0] : 348;
        const malletY = swinging ? task.tip[1] : 350 + 8 * Math.sin(wall * 4);
        person(ctx, heroX, heroY, heroScale, {
          mood: 'focus',
          t: wall,
          legs: 'wide',
          look: [1, 0],
          lean: swinging ? 0.2 : 0,
          arms: [[-54, 108], null],
        });
        swat(malletX, malletY, swinging ? 0.1 : -0.35, 1.05);
        arm(
          ctx,
          heroX + 41 * heroScale,
          heroY + 66 * heroScale,
          malletX - (swinging ? 128 : 98),
          malletY + (swinging ? 44 : 102),
          BLUE,
          '#ffcf9f',
          {
            w: 29,
            r: 24,
          },
        );
      }
    },
  };
  return task;
}

export const bugsTask = {
  make: bugs,
  ko: '잡아!',
  en: 'SQUASH!',
  fromStage: 1,
  line: ['초록 벌레를 하나씩 눌러서 다 잡아!', 'Press every green bug!'],
  variants: {
    friend: {
      fromStage: 3,
      ko: '벌레만 잡아!',
      en: 'ONLY THE BUGS!',
      line: ['초록 벌레만 다 눌러! 햄스터는 누르지 마!', 'Press every green bug. Not the hamsters!'],
    },
    split: {
      fromStage: 2,
      fromRun: 1,
      ko: '작은 벌레까지 잡아!',
      en: 'BIG BUG!',
      line: [
        '큰 벌레를 한 번 누르고, 튀어나온 작은 벌레도 다 눌러!',
        'Press the big bug, then all the little bugs inside!',
      ],
    },
  },
};
