// What more than one task uses: a sling to pull back and let go, a crank to turn, and a memory of the last moments.
import { GOLD, GREEN, circle } from '../draw/brush.js';
import { TAU, clamp, lerp } from './math.js';

// ------------------------------------------------------------ where something was a moment ago
// The rules look there when they have waited for a touch (game.wait).
export function trailOf() {
  let path = [];
  return {
    // before = what it was until now, for the first entry. A late touch replaces what was noted for the time after it.
    put(time, value, before = value) {
      if (!path.length) {
        path.push([-Infinity, before]);
      }
      const from = path.findLastIndex(([t]) => t < time - 0.5);
      path = path.filter(([t], i) => i >= from && t < time);
      path.push([time, value]);
    },

    // steps: it was where it had last been put
    at: (time, now) => (path.findLast(([t]) => t <= time) || [0, now])[1],

    // on the way from one entry to the next
    between(time, now) {
      const i = path.findLastIndex(([t]) => t <= time);
      if (i < 0) return now;
      const [t0, a] = path[i];
      const [t1, b] = path[i + 1] || [t0, a];
      return t1 > t0 && t0 > -Infinity ? lerp(a, b, (time - t0) / (t1 - t0)) : a;
    },
  };
}

// ------------------------------------------------------------ pull back and let go, used by the feeding task and a boss
export function slingCore(game, ax, ay, maxL, targets, onHit, opts = {}) {
  const P = opts.P || 11.5;
  const Gv = 2100;
  const sling = {
    restX: ax,
    restY: ay,
    maxPull: maxL,
    power: P,
    gravity: Gv,
    held: false,
    ball: { x: ax, y: ay },
    shots: [],
    splats: [],
    back: 0,
    shotCount: 0,
    flightPace: Math.pow(game.pace, 0.25) * (opts.kf || 1.1),
    hot: false,
    lock: -1,
    food: 0,
    over(x, y) {
      return Math.hypot(x - ax, y - ay) < (opts.grab || 175);
    },

    down(x, y) {
      if (sling.over(x, y)) {
        sling.held = true;
        sling.grabX = clamp(x - ax, -60, 60);
        sling.grabY = clamp(y - ay, -60, 60);
        sling.pullTo(x, y);
        game.sound.press();
        return true;
      }
      game.sound.tap();
      return false;
    },

    pullTo(x, y) {
      const dx = x - sling.grabX - ax;
      const dy = y - sling.grabY - ay;
      const l = Math.hypot(dx, dy);
      const q = l > maxL ? maxL / l : 1;
      const ol = sling.pull || 0;
      sling.pull = Math.min(l, maxL);
      sling.ball.x = ax + dx * q;
      sling.ball.y = ay + dy * q;
      if (Math.floor(ol / 22) !== Math.floor(sling.pull / 22)) {
        game.sound.stretch(sling.pull / maxL);
      }
      sling.aim();
    },

    move(x, y) {
      sling.hot = sling.over(x, y);
      if (sling.held) {
        sling.pullTo(x, y);
      }
    },

    // A near miss is bent into the target; the dotted line shows exactly where it will go.
    // targets(ahead) says where they will be that many seconds from now, so green holds for moving ones too.
    aim() {
      sling.lock = -1;
      sling.bend = [0, 0];
      if (sling.pull < 30) return;
      let vx = (ax - sling.ball.x) * P;
      let vy = (ay - sling.ball.y) * P;
      let x = sling.ball.x;
      let y = sling.ball.y;
      let best = 1e9;
      let bt = 0;
      let off = [0, 0];
      let lock = null;
      const h = 0.012;
      for (let i = 1; i < 130; i++) {
        vy += Gv * h;
        x += vx * h;
        y += vy * h;
        targets((i * h) / sling.flightPace).forEach((q) => {
          const d = Math.hypot(x - q.x, y - q.y) - q.r * (opts.help || 0.75);
          if (d < best) {
            best = d;
            lock = q;
            bt = i * h;
            off = [q.x - x, q.y - y];
          }
        });
        if (y > 700) break;
      }
      if (lock && best < lock.r * 0.25) {
        // somebody else may stand in the way: bend less, or not at all, before giving up on the target
        for (const strength of [0.9, 0.6, 0.3, 0]) {
          sling.bend = [(off[0] / bt) * strength, (off[1] / bt) * strength];
          sling.lock = sling.firstHit()?.i ?? -1;
          if (sling.lock === lock.i) return;
        }
        sling.bend = [(off[0] / bt) * 0.9, (off[1] / bt) * 0.9];
        sling.lock = sling.firstHit()?.i ?? -1;
      }
    },

    firstHit() {
      let vx = (ax - sling.ball.x) * P + sling.bend[0];
      let vy = (ay - sling.ball.y) * P + sling.bend[1];
      let { x, y } = sling.ball;
      const h = 0.012;
      for (let i = 1; i < 130; i++) {
        vy += Gv * h;
        x += vx * h;
        y += vy * h;
        const hit = targets((i * h) / sling.flightPace).find((q) => Math.hypot(x - q.x, y - q.y) < q.r);
        if (hit) return hit;
      }
      return null;
    },

    letGo() {
      sling.held = false;
      sling.lock = -1;
      sling.ball.x = ax;
      sling.ball.y = ay;
    },

    // target: throw at this one, whatever the arc would touch first. Without it, the one the green dots promise.
    up(target = sling.lock) {
      if (!sling.held) return;
      sling.held = false;
      if (sling.pull < 30) {
        sling.ball.x = ax;
        sling.ball.y = ay;
        game.sound.tap();
        return;
      }
      sling.shots.push({
        x: sling.ball.x,
        y: sling.ball.y,
        vx: (ax - sling.ball.x) * P + sling.bend[0],
        vy: (ay - sling.ball.y) * P + sling.bend[1],
        r: 0,
        k: sling.food,
        target,
        tr: [],
      });
      if (game.late) {
        sling.fly(sling.shots.slice(-1), game.late);
      }
      sling.food++;
      sling.shotCount++;
      sling.back = 0.3;
      sling.ball.x = ax;
      sling.ball.y = ay;
      game.begin();
      game.sound.fling();
      game.zoomIn(0.18);
    },

    update(d) {
      sling.back = Math.max(0, sling.back - d);
      if (sling.held) {
        sling.aim();
      }
      sling.fly(sling.shots, d);
      sling.shots = sling.shots.filter((s) => !s.dead);
    },

    fly(shots, d) {
      for (const s of shots) {
        const n = 6;
        const h = (d * sling.flightPace) / n;
        s.tr.push([s.x, s.y]);
        if (s.tr.length > 7) {
          s.tr.shift();
        }
        for (let i = 0; i < n && !s.dead; i++) {
          s.vy += Gv * h;
          s.x += s.vx * h;
          s.y += s.vy * h;
          s.r += h * 9;
          const all = targets();
          const aimed = all.filter((q) => q.i === s.target);
          for (const q of aimed.length ? aimed : all) {
            if (Math.hypot(s.x - q.x, s.y - q.y) < q.r) {
              s.dead = true;
              onHit(q, s);
              break;
            }
          }
          if (!s.dead && (s.y > (opts.floor || 632) || s.x > 1420 || s.x < -140)) {
            s.dead = true;
            if (s.x < 1300 && s.x > 0) {
              sling.splats.push([s.x, opts.floor || 632, game.wall]);
              game.effects.puff(s.x, opts.floor || 632, 7, '#ffb35c');
            }
            game.sound.splat();
            sling.missed = game.wall;
          }
        }
      }
    },

    drawArc(ctx) {
      let vx = (ax - sling.ball.x) * P + sling.bend[0];
      let vy = (ay - sling.ball.y) * P + sling.bend[1];
      let x = sling.ball.x;
      let y = sling.ball.y;
      const h = 0.02;
      const on = sling.lock >= 0;
      for (let i = 0; i < 90; i++) {
        const target = on && targets((i * h) / sling.flightPace).find((q) => q.i === sling.lock);
        vy += Gv * h;
        x += vx * h;
        y += vy * h;
        if (y > 640 || (target && Math.hypot(x - target.x, y - target.y) < target.r * 0.7)) break;
        if (i % 2 === 0 && i > 5) {
          circle(ctx, x, y, Math.max(6, 12 - i * 0.08), on ? GREEN : '#fff', 5);
        }
      }
    },
  };
  return sling;
}

// The pull whose arc goes through a point without touching the others on its way:
// for the guide's hand, for pressing a target instead of pulling, and for the simulated players.
export function solve(sling, m, others = []) {
  let best = [sling.restX - 90, sling.restY + 70];
  let bd = 1e9;
  const side = m.x < sling.restX ? -1 : 1;
  for (let a = 0.1; a < 1.5; a += 0.05) {
    for (let l = 70; l <= sling.maxPull; l += 8) {
      const x0 = sling.restX - side * Math.cos(a) * l;
      const y0 = sling.restY + Math.sin(a) * l;
      let x = x0;
      let y = y0;
      let vx = (sling.restX - x) * sling.power;
      let vy = (sling.restY - y) * sling.power;
      for (let i = 0; i < 110; i++) {
        vy += sling.gravity * 0.012;
        x += vx * 0.012;
        y += vy * 0.012;
        if (others.some((q) => Math.hypot(x - q.x, y - q.y) < q.r + 12)) break;
        const d = Math.hypot(x - m.x, y - m.y) + l * 0.05;
        if (d < bd - 1) {
          bd = d;
          best = [x0, y0];
        }
        if (y > 700) break;
      }
    }
  }
  return best;
}

// ------------------------------------------------------------ turning things. Any way round counts, back and forth too, near or far from the middle.
export function crankCore(game, x, y, need) {
  const crank = {
    x,
    y,
    need,
    turned: 0,
    angle: -0.8,
    clicks: 0,
    speed: 0,
    move(px, py, qx, qy) {
      const rx = (px + qx) / 2 - x;
      const ry = (py + qy) / 2 - y;
      const dx = px - qx;
      const dy = py - qy;
      const l = Math.hypot(dx, dy);
      if (l > 420 || l < 0.01) return;
      const r = clamp(Math.hypot(rx, ry), 90, 260);
      const rr = Math.hypot(rx, ry) || 1;
      const d = clamp((rx * dy - ry * dx) / rr / r, -1.6, 1.6);
      crank.angle += d;
      crank.speed = d;
      crank.turned += Math.abs(d);
      const q = Math.floor(crank.turned / 0.5);
      if (q > crank.clicks) {
        crank.clicks = q;
        game.sound.crank(crank.progress());
        if (game.chance() < 0.6) {
          game.effects.spark(px, py, 2, GOLD);
        }
      }
    },

    progress() {
      return clamp(crank.turned / (crank.need * TAU));
    },

    reset(n) {
      crank.turned = 0;
      crank.need = n;
      crank.clicks = 0;
    },
  };
  return crank;
}
