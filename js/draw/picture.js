// Puts a frame together: hall, crowd, task, hints, particles, and what stands around them.
// It reads the run and never changes it.
import { beat } from '../core/beat.js';
import { TAU, clamp, lerp, outBack, outCubic, smooth } from '../core/math.js';
import { device } from '../page/device.js';
import {
  GREEN,
  INK,
  PLATE,
  RED,
  VIOLET,
  WHITE,
  drawAt,
  box,
  circle,
  darker,
  fitText,
  line,
  text,
  textWidth,
} from './brush.js';
import { gesture, moved, spotlight } from './hints.js';
import { createHud } from './hud.js';
import { createScreens } from './screens.js';
import { crowd, lights, place } from './stage.js';

const PHOTO = { width: 560, height: 317 };

/**
 * The stage is always 1280 by 720. view says how it sits in the real canvas:
 * sc = scale, dpr = device pixels, ex and ey = how much wider and taller the window is than the stage, on each side.
 */
export function createPicture(game, show) {
  const host = game.host;
  const view = { ex: 0, ey: 0, sc: 1, dpr: 1 };
  let left = 0;
  let top = 0;

  function resize(width, height, dpr) {
    view.sc = Math.min(width / 1280, height / 720);
    left = (width - 1280 * view.sc) / 2;
    top = (height - 720 * view.sc) / 2;
    view.ex = left / view.sc;
    view.ey = top / view.sc;
    view.dpr = dpr;
  }

  const toStage = (x, y) => [(x - left) / view.sc, (y - top) / view.sc];
  const full = (ctx) => ctx.fillRect(-view.ex, -view.ey, 1280 + view.ex * 2, 720 + view.ey * 2);
  const lang = (p) => (game.korean ? (p.ko ?? p[0]) : (p.en ?? p[1]));
  const live = () => game.mode === 'play' || game.mode === 'demo';

  // the shade around the spotlights is built aside, so its edges stay soft and holes may overlap
  const veil = game.headless ? null : device.canvas();
  view.shade = (ctx, a, spots) => {
    const q = 0.25;
    const w = Math.ceil((1280 + view.ex * 2) * q);
    const h = Math.ceil((720 + view.ey * 2) * q);
    if (veil.width !== w || veil.height !== h) {
      veil.width = w;
      veil.height = h;
    }
    const d = veil.getContext('2d');
    d.setTransform(1, 0, 0, 1, 0, 0);
    d.globalCompositeOperation = 'source-over';
    d.clearRect(0, 0, w, h);
    d.fillStyle = '#100624';
    d.fillRect(0, 0, w, h);
    d.setTransform(q, 0, 0, q, view.ex * q, view.ey * q);
    d.globalCompositeOperation = 'destination-out';
    for (const s of spots) {
      d.beginPath();
      if (s.w) {
        d.roundRect(s.x - s.w / 2 - 14, s.y - s.h / 2 - 14, s.w + 28, s.h + 28, 34);
      } else {
        d.arc(s.x, s.y, s.r + 14, 0, TAU);
      }
      d.fill();
    }
    ctx.globalAlpha = a;
    ctx.drawImage(veil, -view.ex, -view.ey, 1280 + view.ex * 2, 720 + view.ey * 2);
    ctx.globalAlpha = 1;
  };

  const hud = createHud(game, show, view);
  const screens = createScreens({ game, view, particles, lang, full });

  function particles(ctx) {
    for (const p of show.particles) {
      const u = p.t / p.l;
      if (p.k === 0) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.r);
        const q = 1 - u * u;
        const f = Math.cos(p.r * 1.7);
        ctx.fillStyle = f > 0 ? p.c : darker(p.c, 0.25);
        ctx.scale(1, Math.max(0.2, Math.abs(f)));
        ctx.fillRect((-p.s / 2) * q, (-p.s / 3) * q, p.s * q, p.s * 0.66 * q);
        ctx.restore();
      } else if (p.k === 1) {
        line(ctx, p.x, p.y, p.x - p.vx * 0.035, p.y - p.vy * 0.035, p.s * (1 - u), p.c);
      } else if (p.k === 2) {
        ctx.globalAlpha = (1 - u) * 0.85;
        circle(ctx, p.x, p.y, p.s * (0.5 + u), p.c, 0);
        ctx.globalAlpha = 1;
      } else {
        ctx.globalAlpha = 1 - u;
        circle(ctx, p.x, p.y, p.s + outCubic(u) * 130, null, 18 * (1 - u) + 2, p.c);
        ctx.globalAlpha = 1;
      }
    }
  }

  function drawPlay(ctx) {
    const run = game.run;
    const shaking = game.calm ? 0 : show.shake * show.shake;
    const t = game.wall;
    const zoom = (game.calm ? 1 : 1 + show.zoom * 0.05) * show.camera.z;
    const sx = shaking * 20 * (Math.sin(t * 71) + Math.sin(t * 113 + 1)) * 0.6;
    const sy = shaking * 17 * (Math.sin(t * 83 + 2) + Math.sin(t * 127)) * 0.6;
    const fail = host.result === 'fail';
    const win = host.result === 'win';
    const cl = run.lives === 1 && run.phase !== 'champ';
    const bt = beat.at(game.now);
    const stage = run.stage;
    ctx.save();
    if (!game.calm) {
      const q = 1 + (show.camera.z - 1) * 0.5;
      ctx.translate(640 + sx * 0.5, 380 + sy * 0.5);
      ctx.scale(q, q);
      ctx.translate(-lerp(640, show.camera.x, 0.5), -lerp(380, show.camera.y, 0.5));
    }
    place(ctx, stage, view);
    lights(ctx, stage, t, view, game.calm, win);
    ctx.restore();
    if (show.dark > 0.02) {
      ctx.globalAlpha = show.dark * 0.4;
      ctx.fillStyle = '#12061f';
      full(ctx);
      ctx.globalAlpha = 1;
      const gradient = ctx.createRadialGradient(640, 420, 60, 640, 420, 620);
      gradient.addColorStop(0, `rgba(255,214,190,${0.24 * show.dark})`);
      gradient.addColorStop(1, 'rgba(255,214,190,0)');
      ctx.fillStyle = gradient;
      full(ctx);
    }
    crowd(ctx, stage, win ? 2 : fail && !cl ? 1 : cl ? 3 : 0, t, bt, view);
    if (run.phase === 'stage') {
      screens.stageCard(ctx, run);
      return;
    }

    if (run.phase === 'last') {
      screens.lastLife(ctx, run);
      return;
    }
    const inT = run.time + run.cueLength;
    const s = zoom * (run.phase === 'live' && !game.calm ? lerp(1.1, 1, outCubic(inT / 0.28)) : 1);
    ctx.save();
    ctx.translate(640 + sx, 380 + sy);
    ctx.scale(s, s);
    if (shaking) {
      ctx.rotate(shaking * 0.014 * Math.sin(t * 61));
    }
    ctx.translate(-show.camera.x, -show.camera.y);
    const cue =
      run.phase === 'live' && run.time < 0 && inT >= run.entrance
        ? Math.min(clamp((inT - run.entrance) / 0.16), clamp(-run.time / 0.16))
        : 0;
    if (run.task) {
      if (run.entrance && inT < run.entrance) {
        screens.entrance(ctx, run, inT / run.entrance);
      } else {
        run.task.draw(ctx, run.time, host.result, run.sinceResult);
      }
      if (show.trail.length > 1 && run.task.slashTrail) {
        for (let i = 1; i < show.trail.length; i++) {
          const a = 1 - (game.wall - show.trail[i][2]) / 0.13;
          line(
            ctx,
            show.trail[i - 1][0],
            show.trail[i - 1][1],
            show.trail[i][0],
            show.trail[i][1],
            13 * a,
            `rgba(255,255,255,${0.8 * a})`,
          );
        }
      }
      if (cue > 0) {
        spotlight(ctx, run.task.highlights && run.task.highlights(run.time), cue, t, view, game.calm);
        ctx.globalAlpha = cue;
        if (host.firstTime || run.time > -0.2) {
          gesture(ctx, host.firstTime && run.task.guide(run.time), inT - run.entrance, {
            view,
            korean: game.korean,
            calm: game.calm,
            touch: host.pointer.touch,
          });
        }
        ctx.globalAlpha = 1;
      } else if (run.phase === 'live' && run.time > 0 && !run.demo && !host.result) {
        const fresh = run.newPhrase && run.sinceWords < 2.2 && !run.acted;
        const idle =
          (!run.acted && run.sinceAction - run.cueLength > (host.firstTime ? 1.1 : 1.6)) ||
          (run.acted && run.sinceAction > Math.max(1.5, run.task.limit * 0.4));
        if (fresh || idle) {
          ctx.globalAlpha = 0.85;
          gesture(ctx, run.task.guide(run.time), run.sinceWords, {
            view,
            korean: game.korean,
            calm: game.calm,
            touch: host.pointer.touch,
          });
          ctx.globalAlpha = 1;
        }
      }
      particles(ctx);
    }
    ctx.restore();
    if (show.dark > 0.02) {
      const p = 1 - ((bt / 2) % 1);
      const gradient = ctx.createRadialGradient(640, 370, 460, 640, 370, 860 + view.ex * 0.6);
      gradient.addColorStop(0, 'rgba(120,8,40,0)');
      gradient.addColorStop(1, `rgba(150,8,44,${show.dark * (0.3 + 0.16 * p)})`);
      ctx.fillStyle = gradient;
      full(ctx);
    }

    if (run.phase === 'champ') {
      screens.champ(ctx, run);
      return;
    }
    hud.hud(ctx, run);
    if (run.phase === 'live') {
      if (inT >= run.entrance) {
        const q = run.task.phrase && run.task.phrase();
        const w = lang(q || run.words);
        const ln = moved(lang(q ? q.line : run.line), game.korean, host.pointer.touch);
        const u = smooth(run.time / 0.22 + 1);
        const k = inT - run.entrance;
        const pop = game.calm
          ? 1
          : (k < 0.4 ? lerp(0.55, 1, outBack(k * 5)) : 1) *
          (q && run.time > 0 ? 1 + 0.14 * (1 - clamp(run.sinceWords * 4)) : 1);
        hud.sign(
          ctx,
          w,
          ln,
          run.time < -0.22 ? 0 : u,
          pop,
          q && run.time > 0 ? '#c2264a' : run.boss ? '#8f1f5e' : PLATE[stage - 1],
          run.boss ? 'boss' : run.task.icon || run.words.icon || run.id,
        );
      }
    } else if (win) {
      const q = outBack(run.sinceResult * 7 + 0.15);
      const big = run.gotHeart === 2 ? 1.25 : 1;
      drawAt(ctx, 640, 62 - view.ey * 0.6 + (big > 1 ? 10 : 0), q * big, -0.03, (ctx) => {
        const a = lang(run.call);
        const n = '+' + run.points;
        const wa = textWidth(ctx, a, 76);
        const wn = textWidth(ctx, n, 76) + 26;
        text(ctx, a, -(wa + wn) / 2, 0, 76, run.callColour, 19, 'left');
        text(ctx, n, (wa + wn) / 2, 0, 76, run.clutch ? '#ff8fa0' : WHITE, 19, 'right');
      });
    } else if (fail) {
      const q = outBack(run.sinceResult * 7 + 0.15);
      const say = lang(run.why);
      const w = 780 + view.ex * 0.5;
      const z = fitText(ctx, say, w - 60, 46);
      const bw = Math.max(textWidth(ctx, say, z) + 64, 340);
      const sub = run.saved
        ? game.korean
          ? '연습 단계라 하트는 그대로!'
          : 'Practice stage: no heart lost!'
        : run.lives === 1
          ? game.korean
            ? '하트가 하나 남았어요!'
            : 'One heart left!'
          : '';
      drawAt(ctx, 640, 56 - view.ey * 0.6, [q, q], 0, (ctx) => {
        box(ctx, -bw / 2, -41, bw, 82, 24, INK, 0);
        box(ctx, -bw / 2, -46, bw, 82, 24, '#c2264a', 7);
        text(ctx, say, 0, -4, z, '#fff', z * 0.16);
      });
      if (sub && run.sinceResult > 0.25) {
        drawAt(ctx, 640, 122 - view.ey * 0.6, outBack((run.sinceResult - 0.25) * 6), 0, (ctx) => {
          const w = textWidth(ctx, sub, 30) + 40;
          box(ctx, -w / 2, -22, w, 44, 22, run.saved ? GREEN : INK, 5);
          text(ctx, sub, 0, 1, 30, run.saved ? INK : '#ff9aa6', 0);
        });
      }
    }

    if (host.result && run.phase !== 'dead' && run.sinceResult > (win ? 0.1 : 0.6)) {
      const o = run.sinceResult - (win ? 0.1 : 0.6);
      if (run.toFinal) {
        hud.banner(ctx, o, VIOLET, game.korean ? '결승으로 직행! ▶▶▶' : 'STRAIGHT TO THE FINAL! ▶▶▶');
      } else if (run.toBoss) {
        hud.banner(ctx, o, RED, game.korean ? '보스가 온다!' : 'THE BOSS IS COMING!');
      } else if (run.faster) {
        hud.banner(ctx, o, '#e8702a', game.korean ? '이제 더 빨라져요! ▶▶▶' : 'NOW A BIT FASTER! ▶▶▶');
      }
    }

    if (run.phase === 'live') {
      hud.shutter(ctx, 1 + inT / 0.17, stage);
    } else if (host.result && run.phase === 'out') {
      hud.shutter(ctx, 1 - (run.nextAt - game.now) / 0.13, stage);
    }

    if (show.flash > 0 && !game.calm) {
      ctx.globalAlpha = show.flash;
      ctx.fillStyle = show.flashColour;
      full(ctx);
      ctx.globalAlpha = 1;
    }
  }

  // The best moment of a run, kept for the result screen.
  const photo = { canvas: null, run: null, number: 0 };
  view.photoOf = (run) => (photo.run === run ? photo.canvas : null);

  function takePhoto(ctx, run) {
    const due = run.photoNumber > 0 && (photo.run !== run || photo.number !== run.photoNumber);
    if (!due || run.demo || !(host.result || run.phase === 'champ') || run.sinceResult <= 0.22) return;
    const { width, height } = PHOTO;
    const scale = view.sc * view.dpr;
    const x = (left + 120 * view.sc) * view.dpr;
    const y = (top + 120 * view.sc) * view.dpr;
    photo.canvas ||= device.canvas(width, height);
    photo.canvas.getContext('2d').drawImage(ctx.canvas, x, y, 1040 * scale, 556 * scale, 0, 0, width, height);
    photo.run = run;
    photo.number = run.photoNumber;
  }

  function draw(ctx) {
    ctx.setTransform(view.sc * view.dpr, 0, 0, view.sc * view.dpr, left * view.dpr, top * view.dpr);
    const run = game.run;
    if (live() && run) {
      drawPlay(ctx);
      takePhoto(ctx, run);
      if (run.demo) {
        screens.demo(ctx, host.pointer);
      }
    } else if (game.mode === 'title') {
      screens.title(ctx);
    } else if (game.mode === 'attract') {
      if (game.attractPage === 1) {
        screens.boardOnly(ctx);
      } else {
        screens.title(ctx);
      }
    } else if (game.mode === 'result') {
      screens.result(ctx, run);
    }

    for (const p of show.presses) {
      const u = p.t / 0.3;
      ctx.globalAlpha = 1 - u;
      circle(ctx, p.x, p.y, 16 + outCubic(u) * 30, null, 9 * (1 - u) + 1, WHITE);
      ctx.globalAlpha = 1;
    }

    if (game.paused) {
      ctx.fillStyle = 'rgba(26,18,48,.75)';
      full(ctx);
      text(ctx, game.korean ? '눌러서 계속' : 'PRESS TO RESUME', 640, 360, 92, WHITE, 20);
    }
  }

  return { view, resize, toStage, draw };
}
