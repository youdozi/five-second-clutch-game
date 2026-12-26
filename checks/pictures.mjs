// Contact sheets of every task, twist and boss: the cue, the middle, won and lost. For looking at, not a pass or fail check.
// usage: node checks/pictures.mjs <folder> [en|ko] [key,key,...]
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { closeBrowser, openBrowser, serveGame, stepFor } from './lib/open.mjs';
import { BOSSES } from '../js/bosses/index.js';
import { KEYS } from '../js/core/plan.js';
import { TASKS } from '../js/tasks/index.js';

const [folder = 'out', language = 'en', only] = process.argv.slice(2);
const wanted = only ? only.split(',') : [...KEYS, ...Object.keys(BOSSES).map((id) => 'boss.' + id)];
const ROWS = 5;
await mkdir(folder, { recursive: true });
const { url, stop } = await serveGame();
const browser = await openBrowser();

async function sheet(keys, number) {
  const page = await browser.newPage({ viewport: { width: 1000, height: 800 } });
  page.on('pageerror', (error) => {
    console.log(error.message);
    process.exitCode = 1;
  });
  await page.goto(url + '?seed=1');
  const steps = keys.map((key) => stepFor(key, TASKS));
  const data = await page.evaluate(
    async ([steps, korean]) => {
      const load = (path) => import(new URL(path, location.href).href);
      const { createGame } = await load('js/core/game.js');
      const { rngOf } = await load('js/core/random.js');
      const { createBot } = await load('js/page/demo.js');
      const WIDTH = 512;
      const HEIGHT = 288;
      const canvas = (width, height) => Object.assign(document.createElement('canvas'), { width, height });
      const all = canvas(WIDTH * 4, HEIGHT * steps.length);

      // steps one game to the wanted moment and draws only that
      const shot = (step, moment) => {
        const cell = canvas(WIDTH, HEIGHT);
        const game = createGame({ seed: 11, store: { get: () => null, set() {} }, plan: Array(9).fill(step) });
        game.korean = korean;
        game.resize(WIDTH, HEIGHT, 1);
        let now = 0;
        let ended = 0;
        const bot = createBot(game, 'good', rngOf(3), (type, x, y) => game.input(type, x, y, now, false));
        game.step(0);
        game.start();
        game.run.helmets = 0;
        for (let frame = 0; frame < 2400; frame++) {
          now += 1 / 60;
          const { run, host } = game;
          if (moment === 'won' && run.phase === 'live') {
            bot();
          }
          game.step(now);
          if (moment === 'cue' && run.task && run.time > -0.3) break;
          if (moment === 'middle' && run.task && run.time > Math.min(run.task.limit * 0.45, 1.15)) break;
          if (host.result) {
            ended += 1 / 60;
            if (ended > 0.45) break;
          }
        }
        game.draw(cell.getContext('2d', { alpha: false }));
        return cell;
      };
      steps.forEach((step, row) => {
        ['cue', 'middle', 'won', 'lost'].forEach((moment, column) => {
          all.getContext('2d').drawImage(shot(step, moment), column * WIDTH, row * HEIGHT);
        });
      });
      return all.toDataURL('image/jpeg', 0.86);
    },
    [steps, language === 'ko'],
  );
  const file = join(folder, `tasks-${language}-${number + 1}.jpg`);
  await writeFile(file, Buffer.from(data.split(',')[1], 'base64'));
  console.log(file, keys.join(' '));
  await page.close();
}

const groups = [];
for (let i = 0; i < wanted.length; i += ROWS) {
  groups.push(wanted.slice(i, i + ROWS));
}
await Promise.all(groups.map(sheet));
await closeBrowser(browser);
stop();
