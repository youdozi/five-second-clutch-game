// Real mouse or touch events on every task, twist and boss: presses while the cue is still up, presses at the very edge of a
// target, drags in one jump, letting go outside the window, and then finishing the task by hand.
// usage: node checks/input.mjs [mouse|touch] [WxH] [key,key,...]
import { closeBrowser, openBrowser, serveGame, stepFor } from './lib/open.mjs';
import { BOSSES } from '../js/bosses/index.js';
import { KEYS } from '../js/core/plan.js';
import { TASKS } from '../js/tasks/index.js';

const [mode = 'mouse', size, only] = process.argv.slice(2);
const touch = mode === 'touch';
const [width, height] = (size || (touch ? '844x390' : '1280x720')).split('x').map(Number);
const everything = [...KEYS, ...Object.keys(BOSSES).map((id) => 'boss.' + id)];
const wanted = only ? only.split(',') : everything;
const PAGES = 9;

const scale = Math.min(width / 1280, height / 720);
const left = (width - 1280 * scale) / 2;
const top = (height - 720 * scale) / 2;
const table = {};
let problems = 0;

const { url, stop } = await serveGame();
const browser = await openBrowser();

async function playPart(keys) {
  const ctx = await browser.newContext({
    viewport: { width, height },
    hasTouch: touch,
    isMobile: touch,
    deviceScaleFactor: touch ? 2 : 1,
    locale: 'ko-KR',
  });
  const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p);
  p.on('pageerror', (e) => {
    problems++;
    console.log('ERR', e.message);
  });
  let held = false;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const evaluate = (f, a) => p.evaluate(f, a);
  const send = (t, x, y) => {
    x = x * scale + left;
    y = y * scale + top;
    if (touch) {
      if (t === 'move' && !held) return null;
      held = t !== 'up';
      return cdp.send('Input.dispatchTouchEvent', {
        type: { down: 'touchStart', move: 'touchMove', up: 'touchEnd' }[t],
        touchPoints: t === 'up' ? [] : [{ x, y }],
      });
    }

    if (t === 'down') {
      held = true;
    }

    const r = cdp.send('Input.dispatchMouseEvent', {
      type: { down: 'mousePressed', move: 'mouseMoved', up: 'mouseReleased' }[t],
      x,
      y,
      button: t === 'move' && !held ? 'none' : 'left',
      buttons: held ? 1 : 0,
      clickCount: t === 'move' ? 0 : 1,
    });

    if (t === 'up') {
      held = false;
    }
    return r;
  };

  const tap = async (x, y, straight) => {
    if (!straight) {
      await send('move', x, y);
    }
    await send('down', x, y);
    const r = await evaluate(() => window.__state());
    await send('up', x, y);
    return r;
  };
  await p.goto(`${url}?seed=50`);
  await p.waitForFunction(() => window.__fsc && __fsc.stats.gaps.length > 5);
  await (touch ? p.touchscreen.tap(width * 0.3, height * 0.6) : p.mouse.click(width * 0.3, height * 0.6));
  await evaluate(async () => {
    const game = __fsc.game;
    window.__state = () => ({
      res: game.host.result,
      t: game.run.time,
      why: game.log.at(-1)?.why,
      done: window.__hit ? !!window.__hit() : null,
    });

    window.__fresh = (it) => {
      if (it.id === 'final' || game.mode !== 'play' || game.run.phase === 'champ') {
        game.start();
      }
      const run = game.run;
      run.lives = 3;
      run.helmets = 0;
      run.seen.clear();
      run.plan = Array(400).fill(it);
      if (!run.task || game.host.result) {
        if (run.phase !== 'live') {
          run.nextAt = game.now;
        }
      } else {
        game.host.win(1);
        run.nextAt = game.now;
      }
    };

    // where the thing to press is, how far its edge is from the middle, and how to tell that the press took it
    window.__edge = (q) => {
      const run = game.run;
      const task = run.task;
      const id = run.id;
      const P = (x, y, hx, hy, hit) => ({ p: [x + q[0] * hx, y + q[1] * hy], hit });
      const t = run.time;
      let e;
      if (id === 'cut') {
        const i = task.left()[0];
        e = P(task.wireX(i, 0.5, t), 478, 48, 60, () => task.done.includes(i));
      } else if (id === 'copy') {
        if (t < task.ready + 0.05) return null;
        const c = task.pos(task.want[0]);
        e = P(c[0], c[1], 94, 94, () => task.step > 0);
      } else if (id === 'spot') {
        const c = task.pos(task.goal);
        e = P(
          c[0],
          c[1],
          task.cellWidth * 0.46,
          task.cellHeight * 0.46,
          () => game.host.result === 'win' || task.found.length,
        );
      } else if (id === 'bugs') {
        const o = task.left()[0];
        const c = task.at(o, t);
        e = P(c[0], c[1], 58, 48, () => task.all.some((b) => b.hit && !b.friend));
      } else if (id === 'sort') {
        e = P(640, 420, 80, 60, () => task.from != null);
      } else if (id === 'link') {
        const o = task.plugs.find((z) => !z.in);
        e = P(o.x, o.y, 66, 34, () => task.held === o);
      } else if (id === 'cups') {
        if (t < task.ready + 0.05) return null;
        const c = task.pos(task.prize[0], 99);
        e = P(c[0], c[1], 84, 90, () => task.found.length);
      } else if (id === 'sling' || id === 'fakes') {
        e = P(task.sling.restX, task.sling.restY, 88, 70, () => task.sling.held);
      } else if (id === 'beam') {
        if (task.state !== 'cut') {
          task.state = 'cut';
          task.stateSince = t;
        }
        const n = task.hitsLeft;
        e = P(640, 480, 122, 100, () => task.hitsLeft < n);
      } else if (id === 'rally') {
        if (!task.can(t + 0.03)) return null;
        const c = task.ball(t + 0.02);
        e = P(c[0], c[1], 70, 60, () => task.state === 'up');
      } else if (id === 'cannon') {
        if (!task.loaded) {
          task.loaded = true;
          task.ready = -9;
        }
        if (Math.abs(task.kingX(t + 0.02) - task.gateX) > 50) return null;
        const n = task.hitsLeft;
        e = { p: [640 + q[0] * 560, 400 + q[1] * 240], hit: () => task.hitsLeft < n };
      } else if (id === 'final') {
        task.current = 1;
        const o = task.hands.find((z) => !z.hit);
        e = P(o.x, o.y, 86, 80, () => o.hit);
      } else if (id === 'stop') {
        const z = task.slide ? task.zoneCentre(t) : task.left()[0];
        if (Math.abs(task.phaseOf(t + 0.015) - z) > 0.035) return null;
        e = { p: [640 + q[0] * 560, 400 + q[1] * 240], hit: () => game.host.result === 'win' || task.hits.length };
      } else if (['pump', 'sneak', 'fly'].includes(id)) {
        e = { p: [640 + q[0] * 560, 400 + q[1] * 240], hit: () => task.on };
      } else if (id === 'catch') {
        e = { p: [640 + q[0] * 500, 400 + q[1] * 200], hit: () => Math.abs(task.x - (640 + q[0] * 500)) < 2 };
      } else if (id === 'guard') {
        e = {
          p: [task.heroX + q[0] * 520, task.heroY + q[1] * 200],
          hit: () => Math.abs(task.a - Math.atan2(q[1] * 200, q[0] * 520)) < 0.05,
        };
      } else {
        return { skip: 1 };
      }
      window.__hit = e.hit;
      return { p: e.p };
    };
    const { createBot } = await import(new URL('js/page/demo.js', location.href).href);
    const { rngOf } = await import(new URL('js/core/random.js', location.href).href);
    window.__bot = createBot(game, 'average', rngOf(4), (t, x, y) => window.__send(t, x, y));
    window.__play = (on) => {
      window.__on = on;
    };

    const loop = () => {
      if (window.__on) {
        window.__bot();
      }
      requestAnimationFrame(loop);
    };
    loop();
  });

  await p.exposeBinding('__send', (_, t, x, y) => {
    if (touch && t === 'move' && !held) {
      if (hover) return send('down', x, y).catch(() => {});
      return;
    }

    if (t === 'down' && held && touch) {
      send('up', x, y);
    }
    send(t, x, y)?.catch(() => {});
  });
  let hover = false;
  for (const key of keys) {
    const step = stepFor(key, TASKS);
    const { id, variant } = step;
    const row = (table[key] = {});
    const fresh = async (live) => {
      if (held) {
        await send('up', 640, 400);
      }
      await evaluate((i) => {
        window.__hit = null;
        window.__fresh(i);
      }, step);
      await p
        .waitForFunction(
          ([id, variant, live]) => {
            const run = __fsc.game.run;
            return (
              run.phase === 'live' &&
              run.task &&
              run.id === id &&
              run.variant === variant &&
              !__fsc.game.host.result &&
              (live ? run.time > 0.12 : run.time > -run.cueLength + run.entrance + 0.12)
            );
          },
          [id, variant, live],
          { polling: 16, timeout: 8000 },
        )
        .catch(async () => {
          problems++;
          console.log(
            'NEVER CAME',
            key,
            JSON.stringify(
              await evaluate(() => {
                const run = __fsc.game.run;
                return [
                  __fsc.game.mode,
                  __fsc.game.paused,
                  run.phase,
                  run.id,
                  run.variant,
                  run.time,
                  run.cueLength,
                  run.entrance,
                  __fsc.game.host.result,
                  run.lives,
                ];
              }),
            ),
          );
        });
    };
    const skipCue = () =>
      evaluate(() => {
        if (__fsc.game.run.time < -0.02) {
          __fsc.game.run.time = -0.02;
        }
      });

    // 1. presses all over the picture while the cue is up
    let n = 0;
    let wrong = 0;
    for (let k = 0; k < 3; k++) {
      await fresh(false);
      for (let j = 0; j < 14; j++) {
        const s = await evaluate(() => window.__state());
        if (s.t >= -0.05 || s.res) break;
        const a = (j * 5 + k * 3) % 15;
        const z = await tap(200 + (a % 5) * 220, 290 + Math.floor(a / 5) * 140);
        n++;
        if (z.res === 'fail') {
          wrong++;
          break;
        }
      }
      await wait(60);
      const s = await evaluate(() => window.__state());
      if (s.res === 'fail' && s.t < 0.1) {
        wrong++;
      }
    }
    row['cue presses'] = n;
    row['counted wrong'] = wrong;
    problems += wrong;

    // 2. presses at the edge of what is drawn
    let hits = 0;
    let tries = 0;
    for (const q of [
      [-1, -0.7],
      [1, -0.7],
      [-1, 0.7],
      [1, 0.7],
    ]) {
      await fresh(false);
      await skipCue();
      let e = null;
      for (let j = 0; j < 900 && !e; j++) {
        e = await evaluate((q) => (__fsc.game.run.time > 0.02 && !__fsc.game.host.result ? window.__edge(q) : null), q);
        if (!e) {
          await wait(4);
        }
        if (!e && (await evaluate(() => !!__fsc.game.host.result))) {
          await fresh(false);
          await skipCue();
        }
      }
      if (!e || e.skip) break;
      tries++;
      const z = await tap(...e.p, id === 'rally');
      if (z.done) {
        hits++;
      } else {
        row.missed = (row.missed || '') + `${q}:${z.res || 'no hit'} ${z.res === 'fail' ? z.why : ''} `;
      }
    }
    row.edge = tries ? `${hits}/${tries}` : '-';
    if (hits < tries) {
      problems++;
    }

    // 3. drags in one jump, 4. letting go outside the window, then playing on
    if (['link', 'sort', 'sling', 'fakes', 'spin', 'wipe'].includes(id)) {
      await fresh(false);
      await skipCue();
      await wait(120);
      const d = await evaluate(() => {
        const game = __fsc.game;
        const task = game.run.task;
        const id = game.run.id;
        if (id === 'link') {
          const o = task.plugs.find((z) => !z.in);
          const s = task.sockAt(task.home(o), game.run.time + 0.03);
          window.__hit = () => o.in;
          return [
            [o.x, o.y],
            [s[0] - 40, s[1]],
          ];
        }
        if (id === 'sort') {
          window.__hit = () => task.current > 0 || game.host.result;
          return [
            [640, 420],
            [640 + task.want() * 260, 430],
          ];
        }
        if (id === 'sling' || id === 'fakes') {
          window.__hit = () => task.sling.shotCount > 0;
          return [
            [task.sling.restX, task.sling.restY],
            [task.sling.restX - 120, task.sling.restY + 70],
          ];
        }
        if (id === 'spin') {
          const X = task.crank.x ?? task.dialX;
          const Y = task.crank.y ?? task.dialY;
          const a0 = task.crank.angle;
          window.__hit = () => Math.abs(task.crank.angle - a0) > 0.5;
          return [
            [X + 140, Y],
            [X + 60, Y + 130],
            [X - 90, Y + 110],
          ];
        }
        const l = task.left();
        window.__hit = () => task.left() < l - 2;
        return [
          [task.gridLeft + 30, task.gridTop + 330],
          [task.gridLeft + 590, task.gridTop + 330],
        ];
      });
      await send('move', ...d[0]);
      await send('down', ...d[0]);
      for (const q of d.slice(1)) {
        await send('move', ...q);
      }
      await send('up', ...d.at(-1));
      await wait(30);
      row.jump = (await evaluate(() => !!window.__hit())) ? 'ok' : 'NO';
      if (row.jump === 'NO') {
        problems++;
      }
    }
    await fresh(false);
    await skipCue();
    const c = await evaluate(() => {
      const game = __fsc.game;
      const task = game.run.task;
      return task.sling
        ? [task.sling.restX, task.sling.restY]
        : task.plugs
          ? [task.plugs[0].x, task.plugs[0].y]
          : game.run.id === 'sort'
            ? [640, 420]
            : task.crank
              ? [task.crank.x + 120, task.crank.y]
              : [60, 690];
    });
    const safe = await evaluate(() =>
      ['link', 'sort', 'sling', 'fakes', 'spin', 'wipe', 'pump', 'sneak', 'fly', 'cannon', 'bugs'].includes(
        __fsc.game.run.id,
      ),
    );

    if (safe) {
      await send('move', ...c);
      await send('down', ...c);
      await send('move', c[0] - 40, c[1] + 20);
      await send('move', -left / scale - 160, 300);
      await wait(50);
      await send('up', -left / scale - 160, 300);
      await wait(30);
      row.outside = await evaluate(() => {
        const game = __fsc.game;
        const task = game.run.task;
        return game.host.result === 'fail' && game.run.id !== 'sort'
          ? 'FAIL ' + game.log.at(-1).why
          : task.held || task.on || (task.sling && task.sling.held) || game.host.pointer.down
            ? 'STUCK'
            : 'ok';
      });
      if (row.outside !== 'ok') {
        problems++;
      }
    }

    // 5. and the task can still be finished by hand
    let win = '';
    for (let k = 0; k < 3 && win !== 'win'; k++) {
      await fresh(false);
      hover = ['catch', 'guard', 'beam', 'final'].includes(id);
      await evaluate(() => window.__play(true));
      await p.waitForFunction(() => !!__fsc.game.host.result, null, { timeout: 25000 }).catch(() => {});
      win = (await evaluate(() => window.__state())).res;
      await evaluate(() => window.__play(false));
      hover = false;
      await wait(40);
    }
    row.finished = win;
    if (win !== 'win') {
      problems++;
    }
  }
  await ctx.close();
}

await Promise.all(Array.from({ length: PAGES }, (_, page) => playPart(wanted.filter((_, i) => i % PAGES === page))));
await closeBrowser(browser);
stop();
console.log(`${mode}, ${width}x${height}`);
console.table(Object.fromEntries(wanted.map((key) => [key, table[key]])));
console.log(problems ? `${problems} PROBLEMS` : `all fine, ${wanted.length} tasks, twists and bosses`);
process.exit(problems || !wanted.length ? 1 : 0);
