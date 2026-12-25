// The player behind the attract screen. The balance checks use the same hands with other skill values.
import { solve } from '../core/controls.js';

// read = the part of a first cue they wait for before acting; pad = a trackpad: short strokes, slower, small overshoot
export const SKILL = {
  beginner: {
    rt: 0.62,
    novel: 0.7,
    read: 1,
    a: 0.17,
    b: 0.17,
    sd: 22,
    tsd: 0.085,
    lapse: 0.075,
    spin: 1.7,
    item: 0.055,
    pull: 12,
    settle: 0.28,
    tap: 0.21,
    v: 1500,
    track: 0.035,
  },

  average: {
    rt: 0.42,
    novel: 0.3,
    read: 0.9,
    a: 0.12,
    b: 0.125,
    sd: 12,
    tsd: 0.05,
    lapse: 0.035,
    spin: 2.4,
    item: 0.035,
    pull: 7.5,
    settle: 0.14,
    tap: 0.165,
    v: 2300,
    track: 0.016,
  },

  good: {
    rt: 0.29,
    novel: 0.12,
    read: 0.7,
    a: 0.09,
    b: 0.095,
    sd: 7,
    tsd: 0.029,
    lapse: 0.012,
    spin: 3.3,
    item: 0.022,
    pull: 4.5,
    settle: 0.06,
    tap: 0.13,
    v: 3300,
    track: 0.006,
  },

  trackpad: {
    rt: 0.46,
    novel: 0.3,
    read: 0.9,
    a: 0.2,
    b: 0.2,
    sd: 13,
    tsd: 0.055,
    lapse: 0.03,
    spin: 1.35,
    item: 0.035,
    pull: 10,
    settle: 0.18,
    tap: 0.2,
    v: 1250,
    track: 0.016,
    pad: 1,
  },
};

const TAU = Math.PI * 2;

const wrap = (a) => {
  a %= TAU;
  return a > Math.PI ? a - TAU : a < -Math.PI ? a + TAU : a;
};

const hyp = Math.hypot;

export function createBot(game, kind, rnd, emit) {
  const skill = SKILL[kind];
  const noise = (s) => s * Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(6.283 * rnd());
  const between = (a, b) => a + rnd() * (b - a);
  const hand = { x: 640, y: 420 };
  const now = () => game.now;
  const moveTo = (x, y) => {
    hand.x = x;
    hand.y = y;
    emit('move', x, y);
  };
  const down = () => emit('down', hand.x, hand.y);
  const up = () => emit('up', hand.x, hand.y);
  const over = () => game.host.result;
  let plan = null;
  let key = '';

  function* wait(s) {
    const e = now() + s;
    while (now() < e) {
      yield;
    }
  }

  function* sweep(x, y, dur) {
    const x0 = hand.x;
    const y0 = hand.y;
    const t0 = now();
    for (; ;) {
      const u = Math.min(1, (now() - t0) / dur);
      const e = u * u * u * (10 - 15 * u + 6 * u * u);
      moveTo(x0 + (x - x0) * e, y0 + (y - y0) * e);
      if (u >= 1) return;
      yield;
    }
  }

  // a finger on a trackpad covers about 300 px, lifts, and goes again; it runs a little past the end and comes back
  function* glide(x, y, dur, held) {
    if (!skill.pad) return yield* sweep(x, y, dur);
    const x0 = hand.x;
    const y0 = hand.y;
    const L = hyp(x - x0, y - y0);
    const n = Math.max(1, Math.ceil(L / 300));
    for (let i = 1; i <= n; i++) {
      const o = i === n ? 1 + Math.min(0.06, 14 / Math.max(1, L)) : 1;
      yield* sweep(x0 + (((x - x0) * i) / n) * o, y0 + (((y - y0) * i) / n) * o, Math.max(0.09, dur / n));
      if (i < n) {
        yield* wait(held ? 0.07 : 0.05);
      }
    }
    yield* sweep(x, y, 0.06);
  }

  const moveTime = (x, y, w) =>
    Math.max(0.07, (skill.a + skill.b * Math.log2(hyp(x - hand.x, y - hand.y) / w + 1)) * between(0.88, 1.2));

  function* go(x, y, w = 100, held) {
    if (hyp(x - hand.x, y - hand.y) < 6) return;
    yield* glide(x + noise(skill.sd), y + noise(skill.sd), moveTime(x, y, w), held);
  }

  function* tap() {
    down();
    yield* wait(0.055);
    up();
  }

  // a twist met for the first time is misread more often
  const slip = (m = 1) => rnd() < skill.lapse * m * (game.host.firstTime && game.run.variant ? 1.6 : 1);

  function* sling(sling, target) {
    for (; ;) {
      yield* go(sling.restX, sling.restY, 120);
      down();
      const m = target(0.62);
      const p = solve(sling, m);
      const q = skill.pull;
      yield* glide(
        hand.x + (p[0] - sling.restX) + noise(q),
        hand.y + (p[1] - sling.restY) + noise(q),
        (skill.a + skill.b * 1.5) * between(0.9, 1.2),
        1,
      );
      yield* wait(skill.settle * between(0.7, 1.4));
      up();
      yield* wait(0.45 / sling.flightPace + skill.rt * 0.6);
    }
  }

  function* spin(crank, done, R = 130) {
    yield* go(crank.x + Math.cos(crank.angle) * R, crank.y + Math.sin(crank.angle) * R);
    down();
    let a = Math.atan2(hand.y - crank.y, hand.x - crank.x);
    let last = now();
    let sw = 0;
    const v = skill.spin * between(0.88, 1.1);
    while (!done()) {
      const d = Math.min(0.05, now() - last);
      last = now();
      if (skill.pad) {
        sw += d;
        if (sw > 0.55) {
          yield* wait(0.08);
          sw = 0;
          last = now();
        }
      }
      a += v * 6.283 * d;
      moveTo(crank.x + Math.cos(a) * (R + noise(6)), crank.y + Math.sin(a) * (R + noise(6)));
      yield;
    }
    up();
  }

  // see it coming, press on time
  function* timed(u, cen, sd = 1) {
    for (; ;) {
      const l = 0.22;
      const d = u(l) - cen();
      const e = u(l + 1 / 60) - cen();
      if (d * e <= 0) {
        yield* wait(Math.max(0, l + noise(skill.tsd * sd)));
        yield* tap();
        return;
      }
      yield;
    }
  }

  const plans = {
    * cut(run, task) {
      const all = task.cols.length;
      yield* wait(all * skill.item * (run.variant ? 1.6 : 1));
      while (!over()) {
        let i = task.left()[0];
        if (i === undefined) return;
        if (slip(run.variant ? 0.8 : 1)) {
          i = (i + 1) % all;
        }
        const n = task.done.length;
        yield* go(task.wireX(i, 0.5, Math.max(0, run.time)), 478, 100);
        yield* tap();
        yield* wait(skill.rt * (task.done.length === n ? 0.4 : 0.22));
      }
    },

    * copy(run, task) {
      while (run.time < task.ready) {
        yield;
      }
      yield* wait(skill.rt * (run.variant ? 0.8 : 0.55));
      const e = skill.lapse * (0.5 + (task.total - 3) * 0.45) * (run.variant ? 1.5 : 1);
      for (const s of task.want) {
        const p = task.pos(rnd() < e ? (s + 1) % 4 : s);
        yield* go(p[0] + between(-20, 20), p[1] + between(-20, 20), 180);
        yield* tap();
        if (run.variant === 'back') {
          yield* wait(skill.rt * 0.25);
        }
      }
    },

    * sneak(run, task) {
      yield* go(task.x + 60, 560, 300);
      let on = false;
      const set = (v) => {
        if (v !== on) {
          on = v;
          if (v) {
            down();
          } else {
            up();
          }
        }
      };
      if (run.variant) {
        while (!over()) {
          while (!task.asleep(run.time)) {
            yield;
          }
          yield* wait(skill.rt * between(0.35, 0.7));
          set(true);
          const lag = skill.rt * between(0.5, 0.95);
          let seen = 0;
          let last = now();
          while (!over()) {
            const d = now() - last;
            last = now();
            if (task.warn(run.time) > 0 || !task.asleep(run.time)) {
              seen += d;
            }
            if (seen > lag) break;
            yield;
          }
          set(false);
          while (!over() && task.asleep(run.time) && task.warn(run.time) > 0) {
            yield;
          }
        }
        return;
      }
      const jit = task.hammers.map(() => noise(skill.tsd * 1.3));
      while (!over()) {
        const i = task.hammers.findIndex((h) => h.x + 86 > task.x);
        const h = task.hammers[i];
        let safe = true;
        if (h) {
          const a = (h.x - 112 - task.x) / task.speed;
          if (a > 0.06) {
            safe = true;
          } else {
            const need = (h.x + 90 - task.x) / task.speed;
            const u = task.phaseOf(h, run.time + jit[i]);
            const left = (0.62 - u) * h.P;
            safe = task.x > h.x - 78 || ((u > 0.93 || u < 0.5) && (u > 0.93 ? 1 : left > need + 0.02));
          }
        }
        if (safe !== on) {
          yield* wait(skill.rt * 0.12);
          set(safe);
        }
        yield;
      }
      set(false);
    },

    * stop(run, task) {
      yield* wait(skill.rt * 0.35);
      while (!over()) {
        if (task.slide) {
          yield* timed(
            (l) => task.phaseOf(run.time + l) - task.zoneCentre(run.time + l),
            () => 0,
            1.25,
          );
        } else {
          yield* timed(
            (l) => task.phaseOf(run.time + l),
            () => {
              const L = task.left();
              const u = task.phaseOf(run.time + 0.22);
              return L.reduce((a, b) => (Math.abs(b - u) < Math.abs(a - u) ? b : a), L[0] ?? 0);
            },
          );
        }
        yield* wait(skill.rt * 0.3);
      }
    },

    * catch(run, task) {
      if (run.variant === 'three') {
        for (const it of task.items) {
          while (run.time < it.d + 0.1) {
            yield;
          }
          yield* wait(skill.rt * 0.4);
          yield* go(it.x1, 560, 90);
          while (!it.done && !over()) {
            yield;
          }
        }
        return;
      }
      if (run.variant === 'dodge') {
        while (!over()) {
          const s = [130, 300, 470, 640, 810, 980, 1150]
            .map((x) => [
              Math.min(
                ...task.items
                  .filter((i) => !i.done && run.time > i.d + skill.rt * 0.5 && run.time < i.d + i.f * 1.07)
                  .map((i) => Math.abs(i.x1 - x)),
                400,
              ) -
              Math.abs(x - task.x) * 0.25,
              x,
            ])
            .sort((a, b) => b[0] - a[0])[0][1];
          if (Math.abs(s - task.x) > 60) {
            yield* go(s, 560, 120);
          }
          yield* wait(skill.rt * 0.22);
        }
        return;
      }
      while (run.time < 0.12) {
        yield;
      }
      const it = slip(run.variant ? 1.8 : 1) && task.items[1] ? task.items[1] : task.items[0];
      yield* go(it.x1 + noise(skill.sd), 560, 90);
      yield* wait(0.12);
      yield* go(it.x1 + noise(skill.sd * 0.5), 560, 90);
    },

    * spot(run, task) {
      const v = run.variant;
      const hard = v === 'wanted' ? 1.7 : v === 'pair' ? 2.8 : ['tongue', 'sleep'].includes(task.kind) ? 1.4 : 1;
      yield* wait(task.count * skill.item * between(0.25, 1) * hard);
      let i = slip(v ? 1.2 : 1) ? (task.goal + 1) % task.count : task.goal;
      let p = task.pos(i);
      yield* go(p[0], p[1], task.cellWidth * 0.8);
      yield* tap();
      if (v === 'pair' && !over()) {
        yield* wait(skill.rt * 0.4);
        p = task.pos(task.twin);
        yield* go(p[0], p[1], task.cellWidth * 0.8);
        yield* tap();
      }
    },

    * sling(run, task) {
      yield* sling(task.sling, (l) => {
        const i = task.left()[0] ?? 0;
        const m = task.target(Math.max(0, run.time) + l, i);
        return { x: m.x, y: m.y + 12 };
      });
    },

    * spin(run, task) {
      if (run.variant === 'dial') {
        const R = 170;
        yield* go(task.dialX + Math.cos(task.crank.angle) * R, task.dialY + Math.sin(task.crank.angle) * R);
        while (!over()) {
          down();
          yield* wait(skill.rt * 0.5);
          const i = task.current;
          const b0 = Math.atan2(hand.y - task.dialY, hand.x - task.dialX);
          const d = task.off() + noise(skill.sd / 150);
          const dur = (skill.a + skill.b * Math.log2(Math.abs(d) / 0.3 + 1)) * 1.3;
          const t0 = now();
          for (; ;) {
            const u = Math.min(1, (now() - t0) / dur);
            const e = u * u * (3 - 2 * u);
            moveTo(task.dialX + Math.cos(b0 + d * e) * R, task.dialY + Math.sin(b0 + d * e) * R);
            if (u >= 1) break;
            yield;
          }
          const s = now();
          while (task.current === i && !over() && now() - s < 0.25 + skill.rt * 0.4) {
            yield;
          }
        }
        up();
        return;
      }
      yield* spin(task.crank, over);
    },

    * wipe(run, task) {
      const cat = run.variant === 'cat';
      const cell = (i) => [
        task.gridLeft + ((i % task.columns) + 0.5) * task.cellWidth,
        task.gridTop + (Math.floor(i / task.columns) + 0.5) * task.cellHeight,
      ];
      const q0 = kind === 'beginner' ? 1.42 : 1.55;
      const near = (x, y, l = 0) => {
        if (!cat) return 9;
        const c = task.cat(run.time + l);
        return hyp((x - c[0]) / 84, (y - c[1]) / 56);
      };
      if (!cat) {
        yield* go(task.gridLeft + 50, task.gridTop + 62, 160);
        down();
        for (let row = 0; row < 3 && !over(); row++) {
          const y = task.gridTop + 62 + row * 128 + noise(skill.sd * 0.6);
          const e = row % 2 ? task.gridLeft + 36 : task.gridLeft + 584;
          yield* glide(e + noise(skill.sd), y, Math.max(0.16, 548 / skill.v), 1);
          if (row < 2) {
            yield* glide(hand.x, y + 128, 0.1, 1);
          }
        }
      } else {
        down();
      }
      let last = now();
      while (!over()) {
        const d = Math.min(0.05, now() - last);
        last = now();
        let b = -1;
        let bd = 1e9;
        for (let i = 0; i < task.clean.length; i++) {
          if (task.clean[i]) continue;
          const [x, y] = cell(i);
          if (near(x, y, 0.15) < q0) continue;
          const q = hyp(x - hand.x, y - hand.y);
          if (q < bd) {
            bd = q;
            b = i;
          }
        }
        let dx = 0;
        let dy = 0;
        if (b >= 0) {
          const [x, y] = cell(b);
          const l = Math.max(1, bd);
          dx = (x - hand.x) / l;
          dy = (y - hand.y) / l;
        }
        if (cat) {
          const c = task.cat(run.time + 0.1 + noise(skill.track));
          const ux = hand.x - c[0];
          const uy = hand.y - c[1];
          const n = near(hand.x, hand.y, 0.1);
          if (n < q0 + 0.4) {
            const l = hyp(ux, uy) || 1;
            dx = dx * 0.3 + (ux / l) * 1.3 - (uy / l) * 0.6;
            dy = dy * 0.3 + (uy / l) * 1.3 + (ux / l) * 0.6;
          }
        }
        const sp = skill.v * 0.5 * d;
        moveTo(
          Math.min(1010, Math.max(360, hand.x + dx * sp + noise(1.5))),
          Math.min(585, Math.max(180, hand.y + dy * sp + noise(1.5))),
        );
        yield;
      }
      up();
    },

    * bugs(run, task) {
      while (!over()) {
        const L = task.left();
        if (!L.length) return;
        L.sort((a, b) => {
          const p = task.at(a, run.time);
          const q = task.at(b, run.time);
          return hyp(p[0] - hand.x, p[1] - hand.y) - hyp(q[0] - hand.x, q[1] - hand.y);
        });
        const b = slip(0.4) && task.all.some((q) => q.friend) ? task.all.find((q) => q.friend) : L[0];
        const p0 = task.at(b, run.time);
        const d = moveTime(p0[0], p0[1], 110);
        const p = task.at(b, run.time + d + 0.02);
        yield* glide(p[0] + noise(skill.sd), p[1] + noise(skill.sd), d);
        yield* tap();
        yield* wait(skill.rt * 0.22);
      }
    },

    * sort(run, task) {
      while (!over() && task.current < task.total) {
        const d = (slip(0.5) ? -1 : 1) * task.want();
        const i = task.current;
        yield* wait(skill.rt * between(0.4, 0.7));
        if (kind === 'average') {
          yield* go(640 + d * 372, 420, 200);
          yield* tap();
        } else {
          yield* go(640 + noise(30), 420, 170);
          down();
          yield* glide(hand.x + d * 175, hand.y + noise(12), 0.1 + skill.a * 0.5, 1);
          up();
        }
        if (task.current === i && !over()) {
          yield* wait(0.05);
        }
        yield* wait(0.05);
      }
    },

    * pump(run, task) {
      yield* go(330, 500, 300);
      while (!over()) {
        down();
        while (!over() && task.size < (task.bandLow + task.bandHigh) / 2 + task.v * noise(0)) {
          const left = ((task.bandLow + task.bandHigh) / 2 - task.size) / task.v;
          if (left < 0.2) {
            yield* wait(Math.max(0, left + noise(skill.tsd * 1.4)));
            break;
          }
          yield;
        }
        up();
        yield* wait(skill.rt * 0.6);
      }
    },

    * guard(run, task) {
      while (!over()) {
        const p = task.list.find((q) => !q.done && !q.gift && run.time > q.d - 0.45 + skill.rt * 0.5);
        if (!p) {
          yield;
          continue;
        }
        const g = task.list.find((q) => !q.done && q.gift && q.d < p.d);
        if (g && Math.abs(wrap(g.a - p.a)) < task.half + 0.1) {
          while (!g.done && !over()) {
            yield;
          }
        }
        const d = wrap(p.a - task.a);
        if (Math.abs(d) > 0.12) {
          const from = task.a;
          const dur = (skill.a + skill.b * Math.log2(Math.abs(d) / 0.5 + 1)) * between(0.9, 1.2);
          const t0 = now();
          const to = d + noise(skill.sd / 130);
          for (; ;) {
            const u = Math.min(1, (now() - t0) / dur);
            const e = u * u * (3 - 2 * u);
            moveTo(task.heroX + Math.cos(from + to * e) * 210, task.heroY + Math.sin(from + to * e) * 210);
            if (u >= 1 || over()) break;
            yield;
          }
        }
        const n = task.list.find((q) => !q.done && q.gift && q.d < p.d);
        if (n && Math.abs(wrap(n.a - task.a)) < task.half + 0.1 && !slip(2)) {
          moveTo(task.heroX - Math.cos(n.a) * 210, task.heroY - Math.sin(n.a) * 210);
          while (!n.done && !over()) {
            yield;
          }
          continue;
        }
        while (!p.done && !over()) {
          yield;
        }
        yield* wait(skill.rt * 0.12);
      }
    },

    * link(run, task) {
      while (!over()) {
        const p = task.plugs.find((q) => !q.in);
        if (!p) return;
        yield* wait(skill.item * task.total * (slip(2) ? 6 : 1));
        yield* go(p.x, p.y, 110);
        down();
        const j = task.home(p);
        let s = task.sockAt(j, run.time);
        const d = moveTime(s[0] - 40, s[1], 150);
        s = task.sockAt(j, run.time + d);
        yield* glide(s[0] - 40 + noise(skill.sd), s[1] + noise(skill.sd), d, 1);
        for (let k = 0; k < 40 && !p.in && !over(); k++) {
          s = task.sockAt(j, run.time);
          moveTo(s[0] - 40, hand.y + (s[1] - hand.y) * 0.15);
          yield;
        }
        up();
      }
    },

    * cups(run, task) {
      let lost = 0;
      const e = skill.track * (0.44 / task.beatLength) * (task.total > 3 ? 1.6 : 1);
      for (let i = 0; i < task.target; i++) {
        if (rnd() < e) {
          lost = 1;
        }
      }
      while (run.time < task.ready) {
        yield;
      }
      yield* wait(skill.rt * between(0.4, 0.8));
      const L = task.prize.slice();
      if (lost && rnd() < 0.7) {
        L[L.length - 1] = [0, 1, 2, 3].slice(0, task.total).filter((q) => !task.prize.includes(q))[0];
      }
      for (const i of L) {
        const p = task.pos(i, 99);
        yield* go(p[0], p[1], 180);
        yield* tap();
        yield* wait(0.06);
      }
    },

    * fly(run, task) {
      let on = false;
      let chk = 0;
      while (!over()) {
        if (now() >= chk) {
          chk = now() + skill.rt * 0.16 * between(0.7, 1.3);
          const q =
            task.gates.find((q) => !q.ok && q.x - task.scrollSpeed * run.time > task.X - 64) ||
            task.gates[task.gates.length - 1];
          const h = skill.rt * 0.3;
          const want = task.y + task.speedY * h + noise(skill.sd * 0.7) > q.y + 8;
          if (want !== on) {
            on = want;
            if (on) {
              down();
            } else {
              up();
            }
          }
        }
        yield;
      }
      if (on) {
        up();
      }
    },

    * beam(run, task) {
      while (!over()) {
        if (task.state === 'cut') {
          const n = task.hitsLeft;
          yield* wait(skill.rt * 0.75);
          yield* go(640, 490, 160);
          yield* tap();
          if (task.hitsLeft === n) {
            yield* wait(0.1);
          }
        } else {
          const s = task.safe;
          yield* wait(skill.rt * between(0.7, 1.2));
          yield* go(task.lanes[slip() ? (s + 1) % 3 : s], 580, 220);
          while (task.safe === s && task.state !== 'cut' && !over()) {
            yield;
          }
        }
      }
    },

    * cannon(run, task) {
      while (!over()) {
        if (!task.loaded) {
          yield* spin(task.crank, () => task.loaded || over(), 118);
        } else {
          yield* wait(skill.rt * 0.5);
          if (task.loaded && !over()) {
            yield* timed(
              (l) => task.kingX(run.time + l),
              () => task.gateX,
            );
          }
          yield;
        }
      }
    },

    * fakes(run, task) {
      while (!over()) {
        const real = task.real;
        yield* wait(skill.rt * 0.5);
        const q = sling(task.sling, () => ({ x: task.X[slip() ? (real + 1) % 5 : real], y: 268 }));
        while (task.real === real && !over()) {
          q.next();
          yield;
        }
        up();
      }
    },

    * rally(run, task) {
      while (!over()) {
        while (task.state !== 'down' && !over()) {
          yield;
        }
        const k = task.k;
        yield* wait(skill.rt * between(0.3, 0.55));
        yield* go(task.bombX, 480, 160);
        while (task.state === 'down' && task.k === k && !over()) {
          const l = 0.1 + skill.a * 0.6;
          if (task.ball(run.time + l)[1] > 380) {
            const b = task.ball(run.time + l);
            yield* glide(b[0] + noise(skill.sd), b[1] + noise(skill.sd), Math.max(0.08, l + noise(skill.tsd * 0.5)), 0);
            yield* tap();
            yield* wait(skill.rt * 0.2);
          }
          yield;
        }
        yield;
      }
    },

    * final(run, task) {
      while (!over()) {
        const i = task.current;
        if (i === 0) {
          const s = task.safe;
          const n = task.rounds;
          yield* wait(skill.rt * between(0.7, 1.1));
          yield* go(task.lanes[slip(0.7) ? (s + 1) % 3 : s], 580, 220);
          while (task.current === 0 && task.rounds === n && !over()) {
            yield;
          }
        } else if (i === 1) {
          if (!task.seenH) {
            task.seenH = 1;
            yield* wait(skill.rt * 0.8);
          }
          const h = task.hands.find((q) => !q.hit);
          if (h) {
            yield* wait(skill.rt * 0.25);
            yield* go(h.x, h.y, 130);
            yield* tap();
          } else {
            yield;
          }
        } else if (i === 2) {
          yield* wait(skill.rt * 0.8);
          yield* spin(task.crank, () => task.current !== 2 || over(), 118);
        } else {
          yield* wait(skill.rt * 0.9);
          yield* go(830, 550, 160);
          yield* tap();
          yield* wait(0.1);
        }
      }
    },
  };

  return () => {
    const run = game.run;
    if ((game.mode !== 'play' && game.mode !== 'demo') || !run || run.phase !== 'live' || over()) {
      if (plan) {
        plan = null;
        key = '';
        emit('up', hand.x, hand.y);
      }
      return;
    }
    const k = run.seed + ':' + run.index + ':' + (run.tries || 0);
    if (k !== key) {
      key = k;
      const task = run.task;
      const f = game.host.firstTime;
      const at = f
        ? -run.cueLength + run.entrance + (run.cueLength - run.entrance) * skill.read
        : -run.cueLength + run.entrance + 0.15;
      plan = (function* () {
        while (run.time < at) {
          yield;
        }
        yield* wait(f ? skill.rt * between(0.35, 0.8) + skill.novel * between(0.1, 0.8) : skill.rt * between(0.8, 1.3));
        yield* plans[run.id](run, task);
      })();
    }

    if (plan && plan.next().done) {
      plan = null;
      if (!over()) {
        plan = (function* () {
          yield* wait(skill.rt);
          yield* plans[run.id](run, run.task);
        })();
      }
    }
  };
}
