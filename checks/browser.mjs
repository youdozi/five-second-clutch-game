// The game as a visitor and the staff use it: buttons, keys, touch, letters, board, demo and its corner, an upright phone, last life, and what happens after a fault.
// usage: node checks/browser.mjs [chromium,webkit,firefox] [folder for pictures]
import { buffer } from 'node:stream/consumers';
import { closeBrowser, openBrowser, serveGame } from './lib/open.mjs';

const names = (process.argv[2] || 'chromium').split(',');
const pictures = process.argv[3];
const { url, stop } = await serveGame();
let passed = 0;
let failed = 0;

async function check(name) {
  const browser = await openBrowser(name);
  const ok = (what, value) => {
    if (value) {
      passed++;
    } else {
      failed++;
    }
    console.log(value ? 'ok  ' : 'FAIL', name, what);
  };

  async function open({ query = '', board, finger, ...options } = {}) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, locale: 'en-US', ...options });
    const page = await context.newPage();
    const errors = [];
    page.setDefaultTimeout(20000);
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('request', (request) => {
      if (!request.url().startsWith(url) && !request.url().startsWith('data:')) {
        errors.push('outside request ' + request.url());
      }
    });
    if (board) {
      await page.addInitScript((saved) => localStorage.setItem('fsc.board.v3', saved), JSON.stringify(board));
    }
    if (finger) {
      await page.addInitScript(() => {
        const ask = window.matchMedia.bind(window);
        window.matchMedia = (question) => ask(question.replace('(pointer: coarse)', '(min-width: 1px)'));
      });
    }
    await page.goto(url + query);
    await page.waitForFunction(() => window.__fsc && __fsc.stats.gaps.length > 5);
    return {
      page,
      errors,
      noErrors() {
        if (errors.length) {
          console.log(errors);
        }
        return !errors.length;
      },
      picture: (file) => pictures && page.screenshot({ path: `${pictures}/${name}-${file}.png` }),
      // what the page knows right now
      state: () =>
        page.evaluate(() => {
          const { game, audio } = __fsc;
          const { run, entry, board } = game;
          return {
            mode: game.mode,
            korean: game.korean,
            calm: game.calm,
            paused: game.paused,
            muted: audio.muted,
            time: run?.time,
            lives: run?.lives,
            helmets: run?.helmets,
            halfHearts: run?.halfHearts,
            newcomer: run?.newcomer,
            entries: board.length,
            bestName: board[0]?.name,
            letters: entry?.letters.join(''),
            lettersDone: entry?.done,
          };
        }),
      // loses the last life at once
      async endRun() {
        await page.waitForFunction(() => __fsc.game.run?.task);
        await page.evaluate(() => {
          const { run, host } = __fsc.game;
          Object.assign(run, { lives: 1, helmets: 0, score: 9000 });
          host.fail('time');
        });
        await page.waitForFunction(() => __fsc.game.mode === 'result' && __fsc.game.modeTime > 0.5);
      },
      // only this task from now on
      onlyTask: (step) =>
        page.evaluate((step) => {
          const { run } = __fsc.game;
          run.lives = 3;
          run.plan = Array(40).fill(step);
        }, step),
    };
  }

  async function visitor() {
    const { page, state, endRun, picture, noErrors } = await open();
    ok('the language follows the browser', !(await state()).korean);
    await page.waitForTimeout(300);
    await picture('title');
    await page.click('#lang');
    ok('the language button does not start the game', (await state()).korean && (await state()).mode === 'title');
    await page.keyboard.press('m');
    ok('M mutes', (await state()).muted);
    await page.click('#mute');
    ok('the sound button brings it back', !(await state()).muted);

    await page.mouse.click(1000, 400);
    const first = await state();
    ok('one press anywhere starts', first.mode === 'play');
    ok('the first run on a device wears three helmets', first.helmets === 3 && first.newcomer);
    await page.waitForFunction(() => __fsc.game.run.task && __fsc.game.run.time > 0.1);
    await page.keyboard.press('Escape');
    const paused = await state();
    await page.waitForTimeout(400);
    const later = await state();
    ok('Escape pauses and the clock stands', later.paused && paused.time === later.time);
    await page.mouse.click(640, 60);
    await page.waitForTimeout(150);
    const resumed = await state();
    ok('a press goes on', !resumed.paused && resumed.time < later.time + 0.5);
    await page.evaluate(() => {
      __fsc.game.run.score = 500;
      __fsc.game.host.fail('time');
    });
    const mistake = await state();
    ok('a mistake in the practice room costs a helmet, not a life', mistake.lives === 3 && mistake.helmets === 2);

    await page.waitForTimeout(900);
    await endRun();
    ok('letters open after a top ten score', (await state()).lettersDone === 0);
    await page.keyboard.type('sex');
    const refused = await state();
    ok('a rude word is refused', refused.letters === '' && refused.bestName === '');
    await page.keyboard.press('k');
    await page.keyboard.press('Backspace');
    await page.keyboard.type('m');
    const typed = await state();
    ok('typing a name does not mute', !typed.muted && typed.letters === 'M');
    await picture('letters');
    await page.mouse.click(772, 330);
    await page.mouse.click(772 + 67, 330);
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('fsc.board.v3'))[0].name);
    ok('three letters by key and by press are saved', (await state()).bestName === 'MAB' && saved === 'MAB');
    await page.waitForTimeout(500);
    await picture('result');

    await page.mouse.click(1000, 200);
    ok('one press starts the next run', (await state()).mode === 'play');
    ok('the second run wears one helmet', (await state()).helmets === 1);
    await endRun();
    await page.mouse.click(1000, 640);
    ok('a stray press does not skip the letters', (await state()).mode === 'result');
    await page.mouse.click(350, 620);
    ok('AGAIN skips the letters and starts', (await state()).mode === 'play');
    await endRun();
    await page.keyboard.press('Space');
    ok('Space starts too', (await state()).mode === 'play');
    ok('no errors and no outside requests', noErrors());
  }

  async function lastLife() {
    const { page, state, picture, noErrors } = await open({ query: '?seed=5', reducedMotion: 'reduce' });
    ok('calm mode follows the system', (await state()).calm);
    await page.mouse.click(400, 450);
    await page.waitForFunction(() => __fsc.game.run.task);
    await page.evaluate(() => {
      Object.assign(__fsc.game.run, { helmets: 0, lives: 2 });
      __fsc.game.host.fail('time');
    });
    ok('the last life begins', (await state()).lives === 1);
    await page.waitForFunction(() => __fsc.game.run.heart && __fsc.game.run.time > 0.05);
    await picture('last-life');
    await page.evaluate(() => __fsc.game.host.win(1));
    const half = await state();
    ok('a quick win gives half a heart', half.halfHearts === 1 && half.lives === 1);
    await page.waitForFunction(() => __fsc.game.run.phase === 'live' && __fsc.game.run.index === 2);
    await page.evaluate(() => __fsc.game.host.win(1));
    ok('the second half gives a life back', (await state()).lives === 2);
    ok('calm mode: no errors', noErrors());
  }

  async function phone() {
    const mobile = name === 'firefox' ? {} : { isMobile: true, deviceScaleFactor: 3 };
    const { page, state, endRun, picture, noErrors } = await open({
      query: '?seed=3',
      viewport: { width: 844, height: 390 },
      hasTouch: true,
      locale: 'ko-KR',
      ...mobile,
    });
    await picture('phone-title');
    const smallest = await page.evaluate(() =>
      Math.min(
        ...[...document.querySelectorAll('#bar button')].flatMap((button) => [button.offsetWidth, button.offsetHeight]),
      ),
    );
    ok(`buttons are at least 44 px: ${smallest}`, smallest >= 44);
    await page.touchscreen.tap(250, 250);
    await page.waitForFunction(() => __fsc.game.run?.task && __fsc.game.run.time > 0.4);
    await picture('phone-play');
    await endRun();
    const tap = (x, y) => page.touchscreen.tap(422 + ((x - 640) * 390) / 720, (y * 390) / 720);
    await tap(772, 330);
    await tap(839, 404);
    await tap(1174, 478);
    ok('letters by touch', (await state()).bestName === 'AIU');
    await picture('phone-result');
    ok('phone: no errors', noErrors());
  }

  // An upright phone asks to be turned and keeps the run. Only Chromium says "finger" here as a phone does; in the other
  // two the page is told so.
  async function uprightPhone(locale) {
    const real = name === 'chromium';
    const upright = { width: 390, height: 844 };
    const phone = { viewport: upright, hasTouch: true, locale, ...(real && { isMobile: true, deviceScaleFactor: 3 }) };
    const { page, state, picture, noErrors } = await open({ ...phone, finger: !real, query: '?seed=3' });
    const asked = () => page.isVisible('#turn');
    const turn = async (sideways) => {
      await page.setViewportSize(sideways ? { width: 844, height: 390 } : upright);
      await page.waitForFunction((open) => !document.getElementById('turn').hidden === open, !sideways);
    };
    ok(`${locale}: an upright phone is asked to turn before the first run`, await asked());
    const words = locale === 'ko-KR' ? '휴대폰을 옆으로 돌려 주세요' : 'Turn your phone sideways';
    ok(`${locale}: in the language of the game`, (await page.textContent('#turn-text')) === words);
    ok(`${locale}: nothing is said about a run`, !(await page.isVisible('#turn-waiting')));
    await picture(`upright-title-${locale}`);
    await turn(true);
    await page.waitForFunction(() => !__fsc.game.paused);
    ok(`${locale}: turning opens the title`, (await state()).mode === 'title');

    await page.touchscreen.tap(250, 250);
    // blowing up the balloon: a held press has to end when the phone is turned
    await page.evaluate(() => {
      const { run } = __fsc.game;
      run.plan = Array(40).fill({ id: 'pump', variant: '', stage: 1, half: false, place: 1 });
    });
    await page.waitForFunction(() => __fsc.game.run.id === 'pump' && __fsc.game.run.task && __fsc.game.run.time > -0.3);
    await page.evaluate(() => __fsc.game.input('down', 330, 500, __fsc.game.now, true));
    await page.waitForFunction(() => __fsc.game.run.time > 0.25);
    const now = () =>
      page.evaluate(() => {
        const { run, mode, paused } = __fsc.game;
        const { index, time, lives, helmets, score, task } = run;
        return { mode, paused, time, held: task.on, run: [index, lives, helmets, score].join() };
      });
    await turn(false);
    const stopped = await now();
    await picture(`upright-run-${locale}`);
    ok(`${locale}: the run waits`, stopped.paused && stopped.held && (await page.isVisible('#turn-waiting')));
    await page.keyboard.press('Space');
    await page.waitForTimeout(1200);
    const later = await now();
    ok(`${locale}: and its clock stands`, later.paused && later.time === stopped.time && later.run === stopped.run);
    await turn(true);
    await page.waitForFunction(() => !__fsc.game.paused);
    const back = await now();
    ok(
      `${locale}: after turning it goes on by itself, in the same place`,
      back.mode === 'play' && back.run === stopped.run && back.time >= stopped.time && back.time < stopped.time + 2,
    );
    ok(`${locale}: and the held press has ended`, !back.held);

    await turn(false);
    const again = await now();
    await page.click('#turn-skip');
    const stay = await now();
    ok(`${locale}: who cannot turn plays on upright`, !(await asked()) && !stay.paused && stay.run === again.run);
    ok(`${locale}: upright phone: no errors`, noErrors());
  }

  // where nobody can turn anything the notice must not appear
  async function uprightOthers() {
    for (const [what, width, height, finger] of [
      ['a narrow window on a computer', 390, 844, false],
      ['an upright booth screen with touch', 1080, 1920, true],
      ['a small upright booth screen with touch', 600, 1024, true],
      ['a phone held sideways', 667, 375, true],
    ]) {
      const { page, state } = await open({ viewport: { width, height }, hasTouch: finger, finger });
      const asked = await page.isVisible('#turn');
      await (finger ? page.touchscreen.tap(width / 2, height / 2) : page.mouse.click(width / 2, height / 2));
      ok(`${what} is not asked to turn and starts with one press`, !asked && (await state()).mode === 'play');
    }
  }

  // Nobody plays: the game shows itself, then the board. Staff can clear the board and bring it back.
  async function emptyBooth() {
    const board = [
      { score: 900, name: 'AAA', stage: 6, id: 1 },
      { score: 800, name: 'BBB', stage: 1, id: 2 },
    ];
    const { page, state, picture, noErrors } = await open({ board, locale: 'ko-KR' });
    const waitForDemo = async (idle) => {
      await page.evaluate((idle) => (__fsc.game.idle = idle), idle);
      await page.waitForFunction(() => __fsc.game.mode === 'demo');
    };
    await waitForDemo(19.8);
    await page.waitForFunction(() => __fsc.game.run.task && __fsc.game.run.wins > 0);
    await picture('demo');
    ok('left alone, the game plays by itself', true);
    await page.evaluate(() => (__fsc.game.modeTime = 30));
    await page.waitForFunction(() => __fsc.game.mode === 'attract');
    await page.waitForTimeout(200);
    await picture('board');
    ok('and then shows the board', (await state()).entries === 2);

    await page.keyboard.press('Shift+Alt+B');
    ok('the staff key asks first', (await page.isVisible('#staff')) && (await state()).entries === 2);
    ok('the save button speaks Korean too', (await page.textContent('#staff-save')) === 'CSV 저장');
    ok('cancel has the focus', await page.locator('#staff-no').evaluate((button) => document.activeElement === button));
    await picture('staff');
    const savedBoard = await page.evaluate(() => localStorage.getItem('fsc.board.v3'));
    const date = () => page.evaluate(() => new Date().toLocaleDateString('sv-SE'));
    const beforeDate = await date();
    await page.context().setOffline(true);
    const [download] = await Promise.all([page.waitForEvent('download'), page.click('#staff-save')]);
    const csv = (await buffer(await download.createReadStream())).toString();
    const afterDate = await date();
    await page.context().setOffline(false);
    const afterBoard = await page.evaluate(() => ({
      stored: localStorage.getItem('fsc.board.v3'),
      current: JSON.stringify(__fsc.game.board),
      focus: document.activeElement.id,
    }));
    ok(
      'the staff can save the board without a network',
      csv === '\ufeffRank,Name,Score,Stage (6 = champion)\r\n1,AAA,900,6\r\n2,BBB,800,1\r\n',
    );
    ok(
      'the file has the date in its name',
      [beforeDate, afterDate].some((day) => download.suggestedFilename() === `scores-${day}.csv`),
    );
    ok('saving leaves the board as it was', afterBoard.stored === savedBoard && afterBoard.current === savedBoard);
    ok('and the panel open with cancel in focus', afterBoard.focus === 'staff-no' && (await page.isVisible('#staff')));
    await page.keyboard.press('n');
    ok('cancel keeps the board', !(await page.isVisible('#staff')) && (await state()).entries === 2);
    await page.keyboard.press('Shift+Alt+B');
    await page.keyboard.press('Escape');
    ok('Escape closes the staff panel', !(await page.isVisible('#staff')) && (await state()).entries === 2);
    await page.keyboard.press('Shift+Alt+B');
    await page.keyboard.press('y');
    ok('confirm clears it', (await state()).entries === 0);
    await page.keyboard.press('Shift+Alt+B');
    ok('there is no save button for an empty board', !(await page.isVisible('#staff-save')));
    await page.click('#staff-undo');
    ok('and it can be brought back', (await state()).entries === 2);

    await waitForDemo(21);
    await page.mouse.click(300, 300);
    const visitor = await state();
    ok('one press leaves the demo and starts as a new visitor', visitor.mode === 'play' && visitor.newcomer);
    ok('the demo never writes a score', visitor.entries === 2);
    ok('empty booth: no errors', noErrors());
  }

  // The demo shows the score and the page's buttons in the same corner. Where a text was really drawn is noted down
  // while the widest sign is up and the score has five digits, and compared with the buttons.
  async function demoCorner(width, height, locale) {
    const { page, picture, noErrors } = await open({ viewport: { width, height }, hasTouch: height < 480, locale });
    await page.evaluate(() => (__fsc.game.idle = 19.9));
    await page.waitForFunction(() => __fsc.game.mode === 'demo' && __fsc.game.run.task);
    const { touching, seen, smallest } = await page.evaluate(async () => {
      const { game } = __fsc;
      const canvas = document.getElementById('c');
      const drawn = new Map();
      const { fillText } = CanvasRenderingContext2D.prototype;
      CanvasRenderingContext2D.prototype.fillText = function (words, x, y) {
        fillText.call(this, words, x, y);
        if (this.canvas !== canvas) return;
        const size = this.measureText(words);
        const matrix = this.getTransform().scale(1);
        const corners = [
          [x - size.actualBoundingBoxLeft, y - size.actualBoundingBoxAscent],
          [x + size.actualBoundingBoxRight, y + size.actualBoundingBoxDescent],
        ].map(([x, y]) => matrix.transformPoint({ x, y }));
        const [left, right] = corners.map((point) => (point.x * innerWidth) / canvas.width);
        const [top, bottom] = corners.map((point) => (point.y * innerHeight) / canvas.height);
        drawn.set(String(words), { left, right, top, bottom });
      };
      const { run } = game;
      run.plan = Array(40).fill({ id: 'guard', variant: '', stage: 1, half: false, place: 1 });
      Object.assign(run, { score: 23450, shownScore: 23450, streak: 5 });
      const next = () => new Promise(requestAnimationFrame);
      const until = async (wanted) => {
        for (let i = 0; i < 1200 && !wanted(); i++) {
          await next();
        }
      };
      await until(() => run.id === 'guard' && run.task && run.time > -1);
      drawn.clear();
      Object.assign(run, { score: 23450, shownScore: 23450, streak: 5 });
      await until(() => drawn.size);
      await next();
      const texts = [...drawn];
      const find = (pattern) => texts.find(([words]) => pattern.test(words))?.[1];
      // the plate of the sign is wider than its longest line, and the score has an outline
      const scale = Math.min(innerWidth / 1280, innerHeight / 720);
      const grown = (box, by) => box && { ...box, left: box.left - by * scale, right: box.right + by * scale };
      const wide = (box) => box.right - box.left;
      const lines = texts.filter(([words, box]) => /[!.]$/.test(words) && box.top < innerHeight / 4);
      const instruction = lines.map(([, box]) => box).sort((a, b) => wide(b) - wide(a))[0];
      const boxes = {
        score: grown(find(/^23450$/), 6),
        streak: grown(find(/^x\d/), 5),
        demo: find(/^DEMO$/),
        sign: instruction && { ...grown(instruction, 35), top: 0 },
      };
      const buttons = [...document.querySelectorAll('#bar button')].map((button) => [
        button.id,
        button.getBoundingClientRect(),
      ]);
      const all = [...Object.entries(boxes).filter(([, box]) => box), ...buttons];
      all.push(['the edge of the screen', { left: innerWidth, right: Infinity, top: -Infinity, bottom: Infinity }]);
      const touching = [];
      for (const [i, [one, a]] of all.entries()) {
        for (const [other, b] of all.slice(i + 1)) {
          if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) {
            touching.push(`${one} on ${other}`);
          }
        }
      }
      const smallest = Math.min(...buttons.flatMap(([, box]) => [box.width, box.height]));
      return { touching, seen: Object.values(boxes).filter(Boolean).length, smallest };
    });
    if (touching.length || seen < 4) {
      console.log(width, height, locale, touching, `${seen} of 4 texts seen`);
    }
    await picture(`demo-${width}-${locale}`);
    ok(
      `demo ${width}x${height} ${locale}: buttons, score, streak and signs are apart`,
      seen === 4 && !touching.length && smallest >= 44 && noErrors(),
    );
  }

  // A press is judged at once, inside its own event, although it is drawn later.
  async function pressInTime() {
    const { page, onlyTask } = await open({ query: '?seed=9' });
    await page.mouse.click(400, 450);
    await onlyTask({ id: 'stop', variant: '', stage: 5, half: true, place: 3 });
    await page.waitForFunction(() => __fsc.game.run.task && __fsc.game.run.time > 0.8);
    await page.evaluate(() => {
      const look = (event) => {
        const { host, toStage } = __fsc.game;
        const [x, y] = toStage(event.clientX, event.clientY);
        window.__seen = { result: host.result, off: Math.hypot(host.pointer.x - x, host.pointer.y - y) };
      };
      document.getElementById('c').addEventListener('pointerdown', look, { once: true });
    });
    await page.mouse.move(700, 500);
    await page.mouse.down();
    const { result, off } = await page.evaluate(() => window.__seen);
    ok('a press is judged inside its own event', !!result && off < 0.5);
    await page.mouse.up();

    // The page stands still for 0.3 s, and a press from the start of that is heard after it. Most of the 0.3 s was not
    // counted, so the press belongs just before the picture that ended it.
    const ago = await page.evaluate(
      () =>
        new Promise((resolve) => {
          requestAnimationFrame(() => {
            const { game } = __fsc;
            const press = new PointerEvent('pointerdown', { pointerId: 1, bubbles: true, clientX: 40, clientY: 700 });
            const end = performance.now() + 300;
            let time = 0;
            while (time < end) time = performance.now();
            const { input } = game;
            game.input = (kind, x, y, time) => resolve(game.now - time);
            requestAnimationFrame(() => {
              document.getElementById('c').dispatchEvent(press);
              game.input = input;
            });
          });
        }),
    );
    ok('a press from before a hitch is judged close to its end', ago >= 0 && ago < 0.06);
  }

  // The game once froze when the fuse ran out in the sorting task. Then a picture is broken on purpose:
  // the game must go on, and the error must still be seen.
  async function faults() {
    const { page, errors, onlyTask, noErrors } = await open({ query: '?seed=4' });
    await page.mouse.click(400, 450);
    await onlyTask({ id: 'sort', variant: '', stage: 2, half: false, place: 1 });
    await page.waitForFunction(() => {
      const { run } = __fsc.game;
      return run.id === 'sort' && run.task && run.time > 0.05;
    });
    await page.evaluate(() => (__fsc.game.run.time = __fsc.game.run.task.limit));
    await page.waitForFunction(() => __fsc.game.run.index >= 2 && __fsc.game.run.time > 0);
    ok('the fuse may run out in the sorting task', noErrors());

    const before = await page.evaluate(() => {
      const { run } = __fsc.game;
      run.task.draw = (ctx) => {
        ctx.save();
        ctx.globalAlpha = 0.1;
        throw new Error('planted fault');
      };
      return { index: run.index, lives: run.lives };
    });
    await page.waitForFunction((index) => {
      const { run } = __fsc.game;
      return run.index > index && run.task && run.time > 0.05;
    }, before.index);
    const after = await page.evaluate(() => ({ lives: __fsc.game.run.lives, faults: __fsc.game.faults.length }));
    ok('a broken picture neither stops the run nor costs a life', after.lives === before.lives && after.faults === 1);
    ok('and the error is reported', errors.length === 1 && errors[0].includes('planted fault'));

    await onlyTask({ id: 'final', variant: '', boss: true, stage: 5, half: true, place: 5 });
    await page.evaluate(() => {
      const { run } = __fsc.game;
      const { task } = run;
      task.draw = () => {
        throw new Error('planted fault');
      };
      Object.defineProperty(run, 'task', { get: () => task, set() {} });
    });
    await page.waitForFunction(() => __fsc.game.mode === 'result');
    ok('a final that cannot be drawn ends the run instead of repeating forever', true);
  }

  await Promise.all([visitor(), lastLife(), phone(), emptyBooth(), pressInTime(), faults()]);
  await Promise.all([uprightPhone('en-US'), uprightPhone('ko-KR'), uprightOthers()]);
  await Promise.all([
    demoCorner(1280, 720, 'en-US'),
    demoCorner(1280, 720, 'ko-KR'),
    demoCorner(844, 390, 'en-US'),
    demoCorner(844, 390, 'ko-KR'),
    demoCorner(667, 375, 'en-US'),
    demoCorner(667, 375, 'ko-KR'),
  ]);
  await closeBrowser(browser);
}

try {
  await Promise.all(names.map(check));
} finally {
  stop();
}
console.log(`${passed} passed, ${failed} failed in ${names.join(', ')}`);
process.exit(failed ? 1 : 0);
