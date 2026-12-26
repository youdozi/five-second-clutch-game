// Starts the game for a check: its own server on a free port, under a sub-path like the one on a project page.
import { createRequire } from 'node:module';
import { createStaticServer } from '../../serve.mjs';

export const BASE = '/five-second-clutch-game/';
const REAL_GRAPHICS = ['--use-angle=metal', '--enable-gpu'];

// Playwright comes from "npm install", or from the folder named in PLAYWRIGHT_FROM.
async function playwright() {
  const folder = process.env.PLAYWRIGHT_FROM;
  return folder ? createRequire(`${folder}/x.js`)('playwright-core') : import('playwright');
}

// name = chromium, webkit or firefox. Chromium means the installed Chrome.
export async function openBrowser(name = 'chromium', args = []) {
  const browsers = await playwright();
  if (name !== 'chromium') return browsers[name].launch();
  return browsers.chromium.launch({ channel: 'chrome', args: [...REAL_GRAPHICS, ...args] });
}

// A browser that does not answer when it is told to close must not hold up a check that is done: Playwright ends what is
// left of it when the check itself ends.
export function closeBrowser(browser) {
  let timer;
  const patience = new Promise((resolve) => (timer = setTimeout(resolve, 15000)));
  return Promise.race([browser.close(), patience]).finally(() => clearTimeout(timer));
}

// Gives the address of the game and a way to stop. GAME_URL checks a copy that is already online.
export async function serveGame() {
  if (process.env.GAME_URL) return { url: process.env.GAME_URL, stop() {} };
  const server = createStaticServer(undefined, BASE);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return {
    url: `http://127.0.0.1:${server.address().port}${BASE}`,
    stop() {
      server.close();
      server.closeAllConnections();
    },
  };
}

// "cut.keep" or "boss.beam" as one step of a run
export function stepFor(key, tasks, half = false) {
  const [id, variant = ''] = key.split('.');
  if (id === 'boss') {
    return { id: variant, variant: '', boss: true, stage: variant === 'final' ? 5 : 2, half, place: 5 };
  }
  const { fromStage } = variant ? tasks[id].variants[variant] : tasks[id];
  return { id, variant, boss: false, stage: fromStage, half, place: 2 };
}
