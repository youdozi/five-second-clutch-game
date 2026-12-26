// How late Chrome hands over a press, and how late the game judges it: with mouse and touch, at 60, 30 and 20 pictures a
// second. A slower computer is imitated by work in every picture. The touches are simulated ones, not a finger on glass.
//   node checks/touch-delay.mjs
import { closeBrowser, openBrowser, serveGame } from './lib/open.mjs';

const PRESSES = 40;
const EXTRA_WORK = [0, 25, 42];
const { url, stop } = await serveGame();
const browser = await openBrowser();

async function measure(chrome, touch, work) {
  const context = await chrome.newContext({
    viewport: { width: 844, height: 390 },
    hasTouch: touch,
    isMobile: touch,
  });
  const page = await context.newPage();
  const session = await context.newCDPSession(page);
  await page.addInitScript((ms) => {
    const ask = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (callback) =>
      ask((time) => {
        let now = performance.now();
        const end = now + ms;
        callback(time);
        while (ms && now < end) now = performance.now();
      });
  }, work);
  await page.goto(`${url}?seed=4`);
  await page.waitForFunction(() => window.__fsc && __fsc.stats.gaps.length > 5);
  await page.evaluate(() => {
    const { game } = __fsc;
    game.start();
    game.run.plan = Array(400).fill({ id: 'stop', variant: '', stage: 1, half: false, place: 1 });
    const { input } = game;
    window.__presses = [];
    game.input = (kind, x, y, now, isTouch) => {
      const { run } = game;
      const { task } = run;
      if (kind === 'down' && task && run.phase === 'live') {
        const time = run.time + run.overtime;
        const heard = game.now - now;
        // the press itself does nothing, so the task goes on for the next one
        task.down = (_x, _y, judged) => time > 0.2 && window.__presses.push([heard, judged - time + heard]);
      }
      input(kind, x, y, now, isTouch);
    };
  });
  const send = (type, points) => session.send('Input.dispatchTouchEvent', { type, touchPoints: points });
  while ((await page.evaluate(() => window.__presses.length)) < PRESSES) {
    await page.waitForTimeout(30 + Math.random() * 60);
    if (touch) {
      await send('touchStart', [{ x: 420, y: 200 }]);
      await send('touchEnd', []);
    } else {
      await page.mouse.click(420, 200);
    }
  }
  const { gaps, presses } = await page.evaluate(() => ({ gaps: __fsc.stats.gaps.slice(10), presses: __presses }));
  await context.close();
  const sorted = (values) => values.map((value) => Math.max(0, value)).sort((a, b) => a - b);
  const summary = (values) => {
    const list = sorted(values);
    return `${Math.round(list[list.length >> 1] * 1000)} / ${Math.round(list.at(-1) * 1000)}`;
  };
  return {
    'with': touch ? 'touch' : 'mouse',
    'a picture every': `${Math.round(sorted(gaps)[gaps.length >> 1])} ms`,
    'pictures drawn before it is heard, ms (middle / most)': summary(presses.map(([heard]) => heard)),
    'judged after its own moment, ms (middle / most)': summary(presses.map(([, judged]) => judged)),
    'presses': presses.length,
  };
}

const lines = [];
for (const touch of [false, true]) {
  for (const work of EXTRA_WORK) lines.push(await measure(browser, touch, work));
}
await closeBrowser(browser);
stop();
console.table(lines);
