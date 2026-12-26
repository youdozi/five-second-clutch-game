import { TAU, clamp, lerp } from '../core/math.js';
import {
  GOLD,
  GREEN,
  INK,
  RED,
  drawAt,
  box,
  circle,
  ellipse,
  fillAndStroke,
  blend,
  line,
  polygon,
  star,
} from '../draw/brush.js';
import { person } from '../draw/people.js';

// ---------------------------------------------------------------- hold to rise, let go to sink.  stars: fly through every star
function fly(game) {
  const variant = game.variant;
  const stars = variant === 'stars';
  const count = stars ? 4 + (game.level > 5 ? 1 : 0) : Math.min(4, 2 + Math.floor(game.level / 3));
  const gapHeight = Math.max(222, 344 - game.level * 15);
  const view = (game.level < 4 ? 330 : 390) * Math.pow(game.pace, 0.38);
  const PILOT_X = 330;
  const gates = [];
  let y = 390;
  for (let i = 0; i < count; i++) {
    const d = stars ? 60 + game.random() * 70 : 70 + game.random() * 80;
    const s = y > 450 ? -1 : y < 330 ? 1 : game.random() < 0.5 ? -1 : 1;
    y = clamp(y + s * d, 290, 490);
    gates.push(stars ? { x: 900 + i * 330, y } : { x: 1010 + i * 460, y });
  }
  const end = (gates[count - 1].x + 80 - PILOT_X) / view;
  const STAR_REACH = 104;
  const flown = [];
  const task = {
    timed: true,
    fixedLimit: end,
    par: 0,
    gates,
    h: gapHeight,
    X: PILOT_X,
    y: 390,
    speedY: 0,
    on: false,
    sinceSwitch: 0,
    q: 1,
    count: 0,
    scrollSpeed: view,
    go: 0,
    t: 0,
    get cameraTarget() {
      return [PILOT_X, task.y];
    },

    down(x, y, time) {
      task.steer(true, time);
      task.sinceSwitch = 0;
      game.sound.jet();
    },

    up(x, y, time) {
      task.steer(false, time);
    },

    // a touch heard late is flown again from its own moment
    steer(on, time) {
      const from = game.late && flown.findLastIndex((q) => q.time <= time);
      if (game.late && from >= 0) {
        const steps = flown.splice(from + 1);
        const { time: since, y, speedY, go } = flown[from];
        Object.assign(task, { y, speedY, go });
        let last = since;
        for (const end of [time, ...steps.map((q) => q.time).filter((t) => t > time)]) {
          if (end > last) task.glide(end, end - last);
          last = end;
          task.on = on;
        }
      }
      task.on = on;
    },

    glide(time, dt) {
      if (task.on) {
        task.go = 1;
      }
      const live = task.go || time > (game.level < 4 ? 1.1 : 0.6);
      if (live) {
        task.speedY = clamp(task.speedY + (task.on ? -1250 : 950) * dt, -340, 340);
        task.y += task.speedY * dt;
      }
      if (task.y < 192) {
        task.y = 192;
        task.speedY = 0;
      }
      if (task.y > 596) {
        task.y = 596;
        task.speedY = 0;
      }
      flown.push({ time, y: task.y, speedY: task.speedY, go: task.go });
      if (flown.length > 40) {
        flown.shift();
      }
    },

    // how high he was at that time
    heightAt(time) {
      const i = flown.findLastIndex((q) => q.time <= time);
      const next = flown[i + 1];
      if (i < 0 || !next) return task.y;
      return lerp(flown[i].y, next.y, (time - flown[i].time) / (next.time - flown[i].time));
    },

    cursor() {
      return task.on ? 'pressed' : 'press';
    },

    highlights() {
      return [{ x: PILOT_X, y: task.y, r: 92 }];
    },

    guide() {
      return {
        kind: 'hold',
        points: [[PILOT_X + 150, 540]],
        tag: ['꾹 누르면 위로, 떼면 아래로', 'HOLD TO RISE, LET GO TO SINK'],
      };
    },

    update(time, dt) {
      task.sinceSwitch += dt;
      if (time < 0) {
        if (task.on) {
          task.go = 1;
        }
        if (task.on && task.sinceSwitch > 0.22) {
          game.begin();
        }
        return;
      }
      if (game.result) return;
      task.t = time;
      task.glide(time, dt);
      if (task.on && game.chance() < dt * 40) {
        game.effects.puff(PILOT_X - 40, task.y + 60, 1, '#ffffff');
      }
      // where he was when no touch could still be on its way
      const settled = time - game.wait;
      const y = game.wait ? task.heightAt(settled) : task.y;
      for (const gate of gates) {
        const x = gate.x - view * settled;
        if (stars) {
          const near = Math.hypot(gate.x - view * time - PILOT_X, task.y - gate.y) < STAR_REACH;
          if (!gate.ok && (near || Math.hypot(x - PILOT_X, y - gate.y) < STAR_REACH)) {
            gate.ok = 1;
            task.count++;
            game.sound.pass(task.count);
            game.effects.spark(PILOT_X + 20, gate.y, 16, GOLD);
            game.zoomIn(0.2);
            if (task.count === count) {
              game.effects.confetti(PILOT_X + 100, task.y, 44);
              return game.win(1, true);
            }
          } else if (!gate.ok && x < PILOT_X - STAR_REACH) {
            game.sound.wrong();
            task.lost = gate;
            return game.fail(
              'miss',
              y > gate.y
                ? ['별이 위에 있었어요. 더 오래 누르세요!', 'The star was above. Hold longer!']
                : ['별이 아래에 있었어요. 손을 떼세요!', 'The star was below. Let go!'],
            );
          }
          continue;
        }
        if (Math.abs(x - PILOT_X) < 62 && Math.abs(y - gate.y) > gapHeight / 2 - 34) {
          game.sound.smash();
          game.effects.puff(PILOT_X, task.y, 18, '#5a5170');
          game.shake(0.4);
          task.lost = gate;
          return game.fail(
            'crash',
            y > gate.y
              ? ['아래쪽에 부딪혔어요. 더 오래 누르세요!', 'You hit the bottom. Hold longer!']
              : ['위쪽에 부딪혔어요. 손을 떼면 내려가요!', 'You hit the top. Let go to come down!'],
          );
        }
        if (!gate.ok && x < PILOT_X - 62) {
          gate.ok = 1;
          task.count++;
          task.q = Math.min(task.q, clamp(1.2 - Math.abs(y - gate.y) / (gapHeight / 2)));
          game.sound.pass(task.count);
          game.effects.ring(PILOT_X, task.y, GOLD);
          game.zoomIn(0.2);
          if (task.count === count) {
            game.effects.confetti(PILOT_X + 100, task.y, 44);
            return game.win(Math.max(0.35, task.q), task.q > 0.8);
          }
        }
      }
    },

    timeout() {
      return true;
    },

    draw(ctx, time, result, since) {
      const played = Math.max(0, result ? task.t : time);
      const wall = game.wall;
      const win = result === 'win';
      const lose = result === 'fail';
      ctx.fillStyle = blend(ctx, 0, 120, 0, 720, 'rgba(130,205,255,.72)', 'rgba(205,240,255,.5)');
      ctx.fillRect(-900, -300, 3200, 1400);
      for (let L = 0; L < 2; L++) {
        for (let i = 0; i < 6; i++) {
          const x = ((((i * 330 + L * 150 - played * view * (L ? 0.7 : 0.35)) % 1980) + 1980) % 1980) - 330;
          const y = (L ? 560 : 210) + ((i * 97) % 150);
          const k = L ? 1.35 : 0.85;
          ctx.fillStyle = L ? 'rgba(255,255,255,.8)' : 'rgba(255,255,255,.55)';
          ctx.beginPath();
          for (const [a, b, r] of [
            [-54, 8, 32],
            [-8, -14, 46],
            [44, 4, 36],
            [80, 14, 24],
          ]) {
            ctx.moveTo(x + (a + r) * k, y + b * k);
            ctx.arc(x + a * k, y + b * k, r * k, 0, TAU);
          }
          ctx.roundRect(x - 80 * k, y + 6 * k, 180 * k, 32 * k, 16 * k);
          ctx.fill();
        }
      }
      gates.forEach((gate, i) => {
        const x = gate.x - view * played;
        if (x < -200 || x > 1900) return;
        if (stars) {
          if (!gate.ok) {
            circle(ctx, x, gate.y, STAR_REACH - 26, 'rgba(255,240,150,.4)', 0);
            star(
              ctx,
              x,
              gate.y,
              62 + 4 * Math.sin(wall * 8 + i),
              lose && gate === task.lost ? '#a99fc4' : GOLD,
              9,
              5,
              0.52,
              -Math.PI / 2 + Math.sin(wall * 3 + i) * 0.15,
            );
            circle(ctx, x - 11, gate.y - 2, 6, INK, 0);
            circle(ctx, x + 11, gate.y - 2, 6, INK, 0);
            ctx.beginPath();
            ctx.arc(x, gate.y + 8, 9, 0.2, Math.PI - 0.2);
            fillAndStroke(ctx, null, 5);
          }
          return;
        }
        for (const side of [-1, 1]) {
          const e = gate.y + (side * gapHeight) / 2;
          const far = side < 0 ? -80 : 820;
          ctx.beginPath();
          ctx.roundRect(x - 58, Math.min(e, far), 116, Math.abs(far - e), 12);
          ctx.fillStyle = blend(ctx, x - 58, 0, x + 58, 0, '#ff9a7a', '#d9483a', '#8f2436');
          ctx.fill();
          fillAndStroke(ctx, null, 9);
          for (let k = 0; k < 5; k++) {
            const yy = e + side * (70 + k * 74);
            line(ctx, x - 54, yy, x + 54, yy - 26, 13, 'rgba(255,248,234,.75)');
          }
          box(
            ctx,
            x - 74,
            e - (side < 0 ? 40 : 0),
            148,
            40,
            12,
            gate.ok ? GREEN : lose && gate === task.lost ? RED : '#ffd23f',
            9,
          );
        }
        if (!gate.ok) {
          ctx.save();
          ctx.setLineDash([16, 14]);
          line(ctx, x, gate.y - gapHeight / 2 + 12, x, gate.y + gapHeight / 2 - 12, 6, 'rgba(255,255,255,.9)');
          ctx.restore();
          for (let k = 0; k < 2; k++) {
            polygon(
              ctx,
              [
                [x + 20 - k * 34 + 12, gate.y],
                [x - 8 - k * 34, gate.y - 22],
                [x - 8 - k * 34, gate.y + 22],
              ],
              '#fff',
              6,
            );
          }
        }
      });
      const pose = (y, o, rot = 0) => {
        const sp = Math.cos(wall * 50);
        drawAt(ctx, PILOT_X, y, 1.12, rot, (ctx) => {
          line(ctx, 0, -62, 0, -96, 12, INK);
          for (const side of [-1, 1]) {
            ellipse(ctx, side * 48 * Math.abs(sp) + side * 6, -100, 50 * Math.abs(sp) + 8, 10, '#d8f4ff', 6);
          }
          circle(ctx, 0, -100, 11, RED, 5);
          person(ctx, 0, 0, 0.92, { t: wall, legs: 'jump', ...o });
          if (task.on && !result) {
            for (const side of [-1, 1]) {
              polygon(
                ctx,
                [
                  [side * 24 - 13, 170],
                  [side * 24 + 13, 170],
                  [side * 24, 214 + Math.sin(wall * 60) * 14],
                ],
                '#ff8a3d',
                5,
              );
            }
          }
          ctx.beginPath();
          ctx.arc(0, -4, 56, Math.PI * 1.12, Math.PI * 1.88);
          fillAndStroke(ctx, null, 10, '#e2574a');
        });
      };
      if (win) {
        pose(
          task.y - since * 40,
          {
            mood: 'happy',
            arms: [
              [-72, -14],
              [72, -14],
            ],
          },
          Math.sin(since * 8) * 0.14,
        );
      } else if (lose && !stars) {
        drawAt(ctx, PILOT_X - 20, task.y + since * since * 420, 1, -since * 2.4, (ctx) =>
          person(ctx, 0, 0, 1.03, {
            mood: 'dead',
            legs: 'wide',
            t: since,
            arms: [
              [-80, 20],
              [80, 20],
            ],
          }),
        );
        for (let i = 0; i < 4; i++) {
          const a = since * 6 + (i * TAU) / 4;
          star(ctx, PILOT_X + 30 + Math.cos(a) * 90, task.y - 40 + Math.sin(a) * 26, 14, GOLD, 5);
        }
      } else if (lose) {
        pose(task.y, {
          mood: 'cry',
          arms: [
            [-50, 104],
            [50, 104],
          ],
        });
      } else {
        pose(
          task.y,
          {
            mood: task.on ? 'focus' : 'ok',
            look: [1, clamp(task.speedY / 200, -1, 1)],
            arms: [
              [-66, 50],
              [70, 44],
            ],
          },
          clamp(task.speedY * 0.0004, -0.16, 0.16),
        );
      }
      if (stars) {
        for (let i = 0; i < count; i++) {
          star(ctx, 1000 + i * 52, 656, 20, i < task.count ? GOLD : '#6f7fb0', 5);
        }
      }
    },
  };
  return task;
}

export const flyTask = {
  make: fly,
  ko: '날아!',
  en: 'FLY!',
  fromStage: 2,
  line: ['꾹 누르면 위로, 떼면 아래로! 틈으로 지나가!', 'Hold to go up, let go to sink. Fly through the gaps!'],
  variants: {
    stars: {
      fromStage: 3,
      fromRun: 3,
      ko: '별 다 먹어!',
      en: 'GRAB THE STARS!',
      line: ['꾹 누르면 위로, 떼면 아래로! 별을 다 먹어!', 'Hold to go up, let go to sink. Touch every star!'],
    },
  },
};
