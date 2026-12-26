// Real Chrome, real mouse or touch events, simulated people: whole runs from the first press to the board and the next start.
// Reports the pace, the frame times, the sound and every error.
// usage: node checks/whole-runs.mjs [beginner|average|good|trackpad] [runs] [WxH] [mouse|touch]
import { closeBrowser, openBrowser, serveGame } from './lib/open.mjs';

const [kind = 'average', runs = '3', size = '1280x720', mode = 'mouse'] = process.argv.slice(2);
const [width, height] = size.split('x').map(Number);
const touch = mode === 'touch';
const { url, stop } = await serveGame();
const browser = await openBrowser('chromium', ['--autoplay-policy=user-gesture-required']);

async function play(number) {
  const device = touch ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {};
  const context = await browser.newContext({ viewport: { width, height }, locale: 'en-US', ...device });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  const devtools = await context.newCDPSession(page);
  let held = false;

  await page.exposeBinding('__send', (_, type, x, y) => {
    if (touch && type !== 'down' && !held) return;
    const wasHeld = held;
    held = type === 'down' || (type === 'move' && held);
    const sent = touch
      ? devtools.send('Input.dispatchTouchEvent', {
        type: { down: 'touchStart', move: 'touchMove', up: 'touchEnd' }[type],
        touchPoints: type === 'up' ? [] : [{ x, y }],
      })
      : devtools.send('Input.dispatchMouseEvent', {
        type: { down: 'mousePressed', move: 'mouseMoved', up: 'mouseReleased' }[type],
        x,
        y,
        button: type === 'move' && !wasHeld ? 'none' : 'left',
        buttons: held ? 1 : 0,
        clickCount: type === 'move' ? 0 : 1,
      });
    sent.catch(() => {});
  });
  await page.goto(`${url}?seed=${100 + number}`);
  await page.waitForFunction(() => window.__fsc && __fsc.stats.gaps.length > 5);
  await (touch ? page.touchscreen.tap(width * 0.3, height * 0.63) : page.mouse.click(width * 0.3, height * 0.63));

  await page.evaluate(
    async ([kind, number, touch]) => {
      const load = (path) => import(new URL(path, location.href).href);
      const { createBot } = await load('js/page/demo.js');
      const { rngOf } = await load('js/core/random.js');
      const { game } = __fsc;
      const scale = Math.min(innerWidth / 1280, innerHeight / 720);
      const toPage = (x, y) => [
        x * scale + (innerWidth - 1280 * scale) / 2,
        y * scale + (innerHeight - 720 * scale) / 2,
      ];
      let down = false;
      // where a mouse only moves, a finger has to be put down first
      const slides = () => {
        const { id, task } = game.run || {};
        if (!task) return false;
        return (
          ['catch', 'guard'].includes(id) ||
          (id === 'beam' && task.state !== 'cut') ||
          (id === 'final' && !task.current)
        );
      };
      const send = (type, x, y) => {
        if (touch && type === 'move' && !down && slides()) {
          down = true;
          __send('down', ...toPage(x, y));
          return;
        }

        if (touch && type === 'down' && down) {
          __send('up', ...toPage(x, y));
        }
        down = type === 'down' || (type === 'move' && down);
        __send(type, ...toPage(x, y));
      };
      const bot = createBot(game, kind, rngOf(number * 77 + 5), send);
      const tick = () => {
        if (game.mode === 'result') return;
        bot();
        requestAnimationFrame(tick);
      };
      tick();
    },
    [kind, number, touch],
  );

  let loudest = 0;
  const started = Date.now();
  while (Date.now() - started < 200000) {
    const { over, level } = await page.evaluate(() => ({
      over: __fsc.game.mode === 'result',
      level: __fsc.audio.meter(),
    }));
    loudest = Math.max(loudest, level);
    if (over) break;
    await page.waitForTimeout(400);
  }

  const report = await page.evaluate(() => {
    const { game, stats } = __fsc;
    const { run, log } = game;
    const at = (list, share) => list.toSorted((a, b) => a - b)[Math.floor(list.length * share)] ?? 0;
    const pauses = log.slice(1).map((entry, i) => entry.at - entry.time - log[i].at);
    return {
      ended: game.mode === 'result',
      score: run.score,
      seconds: +(run.duration || 0).toFixed(1),
      tasks: log.length,
      solved: run.wins,
      champion: !!run.champ,
      'next task after s': +at(pauses, 0.5).toFixed(2),
      'frame ms, 95%': +at(stats.gaps, 0.95).toFixed(1),
      'work ms, 95%': +at(stats.work, 0.95).toFixed(1),
    };
  });

  if (report.ended) {
    // the big AGAIN button starts the next run
    await page.waitForTimeout(400);
    const scale = Math.min(width / 1280, height / 720);
    const button = [width / 2 + (350 - 640) * scale, height / 2 + (620 - 360) * scale];
    await (touch ? page.touchscreen.tap(...button) : page.mouse.click(...button));
    await page.waitForFunction(() => __fsc.game.mode === 'play' && __fsc.game.run.score === 0);
  }
  await context.close();
  if (errors.length) {
    console.log(errors.slice(0, 3));
  }
  return { ...report, 'loudest 0-1': +loudest.toFixed(2), errors: errors.length };
}

const reports = await Promise.all(Array.from({ length: Number(runs) }, (_, i) => play(i)));
await closeBrowser(browser);
stop();
console.log(`${kind}, ${size}, ${mode}`);
console.table(reports);
process.exit(reports.every((report) => report.ended && !report.errors) ? 0 : 1);
