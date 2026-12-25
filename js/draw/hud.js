// What stands around a task: the instruction sign, lives, score, stage dots, the burning fuse, banners and the shutter.
import { clamp, lerp, outBack, outCubic, smooth } from '../core/math.js';
import { TASKS_BEFORE_BOSS } from '../core/plan.js';
import {
  GOLD,
  GREEN,
  INK,
  PLATE,
  RED,
  WHITE,
  drawAt,
  box,
  circle,
  fitText,
  fillAndStroke,
  glow,
  line,
  polygon,
  starPath,
  text,
  textWidth,
} from './brush.js';
import { accessory, king, person } from './people.js';
import { ICONS, heart } from './props.js';

// what a score of five digits needs
const SCORE_WIDTH = 160;

export function createHud(game, show, view) {
  const host = game.host;
  // where the half heart on the fuse was last drawn, so it can fly from there
  const heartSpot = { x: 640, y: 680 };
  const cornerEdge = () => (game.mode === 'demo' ? game.demoEdge : Infinity);

  // The sign at the top: a big word and, under it, the whole instruction. It never comes down over the picture.
  function sign(ctx, word, ln, u, pop, col, icon) {
    const y0 = 8 - view.ey * 0.7;
    const h = lerp(128, 100, u);
    const a = lerp(60, 44, u);
    const b0 = lerp(43, 36, u);
    const max = Math.min(836 + view.ex, (cornerEdge() - SCORE_WIDTH - 640) * 2);
    const b = fitText(ctx, ln, max - 60, b0);
    const ww = Math.max(textWidth(ctx, word, a) + (icon ? a * 1.5 : 0), textWidth(ctx, ln, b)) + 62;
    const w = clamp(ww, 320, max);
    drawAt(ctx, 640, y0 + h / 2, pop, 0, (ctx) => {
      ctx.translate(-640, -y0 - h / 2);
      for (const side of [-1, 1]) {
        line(ctx, 640 + side * (w / 2 - 50), -view.ey - 20, 640 + side * (w / 2 - 50), y0 + 14, 9, INK);
      }
      box(ctx, 640 - w / 2, y0 + 7, w, h, 24, INK, 0);
      box(ctx, 640 - w / 2, y0, w, h, 24, col, 7);
      ctx.save();
      ctx.globalAlpha *= 0.22;
      box(ctx, 640 - w / 2 + 14, y0 + 8, w - 28, 10, 5, '#fff', 0);
      ctx.restore();
      const tw = textWidth(ctx, word, a);
      const ix = icon ? a * 0.72 : 0;
      if (icon) {
        drawAt(ctx, 640 - tw / 2 - a * 0.3, y0 + h * 0.31, a / 128, 0, (ctx) => {
          circle(ctx, 0, 0, 62, '#ffffff', 8);
          drawAt(ctx, 0, 0, 0.74, 0, ICONS[icon] || ((ctx) => king(ctx, 0, 14, 0.5, {})));
        });
      }
      text(ctx, word, 640 + ix * 0.55, y0 + h * 0.3, a, GOLD, a * 0.19);
      text(ctx, ln, 640, y0 + h * 0.73, b, '#fff', b * 0.16);
    });
  }

  function hud(ctx, run) {
    const task = run.task;
    const y = 48 - view.ey * 0.6;
    const xl = -view.ex * 0.8 + 52;
    const cl = run.lives === 1;
    for (let i = 0; i < 3; i++) {
      const x = xl + i * 68;
      const alive = i < run.lives;
      if (!run.saved && i === run.lostAt && run.sinceLost < 0.8 && !alive) {
        const u = run.sinceLost;
        person(ctx, x, y + u * u * 900 - u * 190, 0.42, { mood: 'dead', body: false, rot: u * 9 });
      }
      if (alive) {
        const pop = i === run.lives - 1 && run.sinceRevive < 0.5 ? outBack(run.sinceRevive * 3) * 1.25 : 1;
        const hat = i >= 3 - run.helmets;
        person(ctx, x, y + (cl ? Math.sin(game.wall * 14) * 2.5 : 0), 0.42 * pop, {
          mood: cl ? 'scared' : 'ok',
          body: false,
          headset: !hat,
          t: game.wall + i,
          acc: hat ? 'helmet' : null,
        });
      } else if (cl && i === 1) {
        const q = run.sinceHalf < 0.5 ? 1 + 0.5 * Math.sin(run.sinceHalf * 6.3) : 1 + 0.05 * Math.sin(game.wall * 8);
        heart(ctx, x, y + 2, 0.5 * q, run.halfHearts ? RED : 'rgba(26,18,48,0)', 1);
      } else {
        ctx.globalAlpha = 0.35;
        circle(ctx, x, y, 22, null, 6);
        ctx.globalAlpha = 1;
      }
      if (run.saved && run.sinceLost < 0.8 && i === 2 - run.helmets) {
        const u = run.sinceLost;
        drawAt(ctx, x + u * 160, y - u * 170 + u * u * 700, 0.46, u * 9, (ctx) => accessory(ctx, 'helmet'));
      }
      if (run.hatsOff && game.now - run.hatsOff < 0.8) {
        const u = game.now - run.hatsOff;
        drawAt(ctx, x + (i - 1) * u * 200, y - u * 300 + u * u * 700, 0.46, u * 9, (ctx) => accessory(ctx, 'helmet'));
      }
    }
    const xr = Math.min(1252 + view.ex * 0.8, cornerEdge());
    const sh = Math.round(run.shownScore / 5) * 5;
    text(
      ctx,
      String(sh),
      xr,
      y - 6,
      48 + (host.result === 'win' ? 12 * (1 - clamp(run.sinceResult * 4)) : 0),
      WHITE,
      11,
      'right',
    );
    const m = (1 + Math.min(Math.max(0, run.streak - 1), 15) * 0.1) * (cl ? 2 : 1);
    if (run.streak > 1 || cl) {
      const hot = cl || run.streak >= 8;
      const sz = cl ? 42 : 34;
      text(ctx, `x${m.toFixed(1)}`, xr, y + 46, sz, cl ? '#ff8f9c' : hot ? '#ff8a3d' : GOLD, 9, 'right');
    }

    if (run.step) {
      for (let i = 0; i <= TASKS_BEFORE_BOSS; i++) {
        const x = xl - 20 + i * 27;
        const yy = y + 47;
        const dn = i < run.step.place || (i === run.step.place && host.result);
        const now = i === run.step.place && !host.result;
        if (i === TASKS_BEFORE_BOSS) {
          drawAt(ctx, x + 6, yy - 1, 0.24, 0, (ctx) =>
            polygon(
              ctx,
              [
                [-38, 30],
                [-47, -36],
                [-19, -6],
                [0, -44],
                [19, -6],
                [47, -36],
                [38, 30],
              ],
              dn || now ? GOLD : '#8c82a8',
              14,
            ),
          );
        } else {
          circle(ctx, x, yy, now ? 10 : 7.5, dn ? GREEN : now ? WHITE : 'rgba(26,18,48,.55)', 4);
        }
      }
    }

    // the fuse: a rope that burns towards the bomb. It is not lit while the cue is up.
    if (task && run.phase === 'live' && run.time + run.cueLength >= run.entrance) {
      const wait = run.time < 0;
      const left = clamp(1 - Math.max(0, run.time) / task.limit);
      const ropeLeft = 110;
      const x1 = 1170;
      const ropeY = 690 + view.ey * 0.5;
      const alongRope = (q) => lerp(ropeLeft + 30, x1, q);
      const x = alongRope(left);
      const hot = left < 0.3 && !wait;
      const col = run.heart ? GOLD : hot ? '#ff9d8a' : '#e9d3a6';
      line(ctx, ropeLeft, ropeY, x1, ropeY, 10, 'rgba(20,10,40,.45)');
      line(ctx, ropeLeft, ropeY, x, ropeY, run.heart ? 29 : 23, INK);
      line(ctx, ropeLeft, ropeY, x, ropeY, run.heart ? 17 : 12, wait ? '#b9a98e' : col);
      ctx.save();
      ctx.beginPath();
      ctx.rect(ropeLeft, ropeY - 9, x - ropeLeft, 18);
      ctx.clip();
      for (let i = 0; i < 44; i++) {
        line(ctx, ropeLeft + i * 25, ropeY + 7, ropeLeft + 9 + i * 25, ropeY - 7, 3, 'rgba(90,50,20,.35)');
      }
      ctx.restore();
      if (run.heart && !run.burnt) {
        line(ctx, ropeLeft, ropeY, alongRope(clamp(1 - run.heartAt / task.limit)), ropeY, 17, '#ff4d5e');
      }
      drawAt(ctx, ropeLeft, ropeY - 4, 1 + (hot ? 0.1 * Math.sin(game.wall * 24) : 0), 0, (ctx) => {
        circle(ctx, 0, 0, 29, hot ? RED : '#443a63', 7);
        circle(ctx, -10, -10, 6, '#fff', 0);
      });
      if (run.heart) {
        const hx = Math.max(ropeLeft + 66, alongRope(clamp(1 - run.heartAt / task.limit)));
        const near = x - hx < 170;
        heartSpot.x = hx;
        heartSpot.y = ropeY - 14;
        if (!run.burnt) {
          drawAt(
            ctx,
            hx,
            ropeY - 14 - Math.abs(Math.sin(game.wall * (near ? 14 : 7))) * 9,
            1 + (near ? 0.12 * Math.sin(game.wall * 22) : 0),
            0,
            (ctx) => heart(ctx, 0, 0, 0.72, RED, 1),
          );
        } else if (run.sinceBurnt < 0.6) {
          ctx.globalAlpha = 1 - run.sinceBurnt / 0.6;
          heart(ctx, hx, ropeY - 14 - run.sinceBurnt * 90, 0.72, '#4a4150');
          ctx.globalAlpha = 1;
        }
      }
      if (!wait) {
        glow(ctx, x, ropeY, 58, '#ffb23d', 0.6);
        starPath(ctx, x, ropeY, (run.heart ? 30 : 23) + 6 * Math.sin(game.wall * 47), 8, 0.5, game.wall * 9);
        fillAndStroke(ctx, '#ff8a3d', 6);
        circle(ctx, x, ropeY, 9, '#fff', 0);
        host.effects.fuse(x, ropeY);
      }
    }

    if (run.gotHeart && run.sinceHalf < 0.5 && host.result === 'win') {
      const u = smooth(run.sinceHalf / 0.46);
      const tx = xl + 66;
      heart(
        ctx,
        lerp(heartSpot.x, tx, u),
        lerp(heartSpot.y, y, u) - Math.sin(u * 3.1) * 180,
        lerp(1.7, 0.5, u),
        RED,
        1,
      );
    }
  }

  function banner(ctx, t, col, s) {
    const v = outCubic(t * 7);
    const yy = 690 + view.ey * 0.4;
    ctx.save();
    ctx.translate(lerp(1600, 0, v), 0);
    polygon(
      ctx,
      [
        [-600, yy - 30],
        [2200, yy - 42],
        [2200, yy + 60],
        [-600, yy + 60],
      ],
      col,
      9,
    );
    text(ctx, s, 640, yy - 4, 44, WHITE, 11);
    ctx.restore();
  }

  // hides the cut between two tasks
  function shutter(ctx, u, s) {
    if (u <= 0 || u >= 2 || game.calm) return;
    const w = 1280 + view.ex * 2 + 460;
    const x = lerp(-view.ex - w - 230, 1280 + view.ex + 230, u / 2);
    for (const [d, col] of [
      [0, INK],
      [26, PLATE[s - 1]],
    ]) {
      polygon(
        ctx,
        [
          [x + d, 760 + view.ey],
          [x + 230 + d, -40 - view.ey],
          [x + w + 230 - d, -40 - view.ey],
          [x + w - d, 760 + view.ey],
        ],
        col,
        0,
      );
    }
  }

  return { sign, hud, banner, shutter };
}
