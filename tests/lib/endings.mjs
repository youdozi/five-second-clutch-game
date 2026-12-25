// Plays one task, twist or boss to its end and draws it frame by frame, ending included, without a browser.
import { fakeCanvas } from './fake-canvas.mjs';
import { createGame } from '../../js/core/game.js';
import { rngOf } from '../../js/core/random.js';
import { createBot } from '../../js/page/demo.js';

const FRAME = 1 / 60;
// no task, with its cue and its ending, takes longer than this many seconds
const LONGEST = 45;

export const HANDS = {
  // the fuse runs out
  nobody: () => () => {},
  random: (game, random, send) => {
    let frame = 0;
    let x = 640;
    let y = 400;
    return () => {
      const beat = frame++ % 9;
      if (beat === 0) {
        x = 60 + random() * 1160;
        y = 110 + random() * 560;
        send('move', x, y);
        send('down', x, y);
      } else if (beat < 6) {
        send('move', x + beat * 14, y + beat * 5);
      } else if (beat === 6) {
        send('up', x + 70, y + 25);
      }
    };
  },
  good: (game, random, send) => createBot(game, 'good', random, send),
};

/**
 * step = one entry of a plan. Returns { ended: 'win' | 'fail', seconds } or { stuck: true }.
 * Anything thrown while playing or drawing goes to the caller.
 */
export function playToTheEnd(step, { hands = 'nobody', lives = 3, korean = false, attempt = 0 } = {}) {
  const game = createGame({
    seed: 11 * step.stage + lives + 100 * attempt,
    plan: Array(12).fill(step),
    store: { get: () => null, set() {} },
  });
  game.korean = korean;
  game.resize(korean ? 1280 : 844, korean ? 720 : 390, 1);
  let now = 0;
  const send = (type, x, y) => game.input(type, x, y, now, !korean);
  const hand = HANDS[hands](game, rngOf(step.stage + attempt), send);
  game.step(0);
  game.start();
  game.run.helmets = 0;
  let ended = '';
  let frame = 0;
  while (now < LONGEST) {
    if (!ended) {
      game.run.lives = lives;
    }
    now += FRAME;
    hand();
    game.step(now);
    // the task in steps, the ending in full
    if (ended || ++frame % 4 === 0) {
      game.draw(fakeCanvas);
    }

    if (game.log.length && !ended) {
      ended = game.log[0].result;
    }
    // done when the ending has been drawn to its last frame and the game has gone on
    const movedOn = game.mode === 'result' || ['live', 'stage', 'last'].includes(game.run.phase);
    if (ended && movedOn) return { ended, seconds: now };
  }
  return { ended, stuck: true };
}
