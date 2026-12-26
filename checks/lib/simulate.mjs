// One whole run by a simulated player, without a screen. The game and the hand can go at different speeds, so that what a
// slower computer does to the rules is not mixed up with what it does to the simulated hand.
import { LAZY } from './lazy.mjs';
import { createGame } from '../../js/core/game.js';
import { rngOf } from '../../js/core/random.js';
import { SKILL, createBot } from '../../js/page/demo.js';

// The game as the hand sees it between two pictures. A person follows a movement on, so time goes on, and so does the
// walker who has to pass the hammers. Everything else stands still until the next picture.
export function seenBy(game, clock) {
  const ahead = () => Math.max(0, clock() - game.now);
  let run = null;
  let seenRun = null;
  let task = null;
  let seenTask = null;
  const lookAtTask = () => {
    if (run.task !== task) {
      task = run.task;
      seenTask = task;
      if (task && run.id === 'sneak') {
        const x = { get: () => task.x + (task.on && run.time > 0 ? task.speed * ahead() : 0) };
        seenTask = Object.defineProperties(Object.create(task), { x });
      }
    }
    return seenTask;
  };
  return Object.defineProperties(Object.create(game), {
    now: { get: clock },
    run: {
      get() {
        if (game.run !== run) {
          run = game.run;
          const time = { get: () => run.time + ahead() };
          seenRun = run && Object.defineProperties(Object.create(run), { time, task: { get: lookAtTask } });
        }
        return seenRun;
      },
    },
  });
}

// pictures = how often a second the game goes on, hand = how often a second the player acts: 60, 30 or 20 each
export function playRun(kind, seed, { pictures = 60, hand = 60 } = {}) {
  const rate = Math.max(pictures, hand);
  const game = createGame({ headless: true, seed });
  const random = rngOf(seed * 31 + 7);
  let now = 0;
  const send = (type, x, y) => game.input(type, x, y, now, false);
  const view = hand > pictures ? seenBy(game, () => now - 1 / rate) : game;
  const act = SKILL[kind] ? createBot(view, kind, random, send) : LAZY[kind](view, random, send);
  game.step(0);
  game.start();
  for (let tick = 1; game.mode === 'play' && now < 400; tick++) {
    now += 1 / rate;
    if (tick % (rate / hand) === 0) act();
    if (tick % (rate / pictures) === 0) game.step(now);
  }
  const { run, log } = game;
  return {
    score: run.score,
    seconds: run.duration,
    champion: !!run.champ,
    comeback: run.revives > 0,
    tasks: log.map(({ key, result, why }) => [key, result === 'win', why]),
  };
}
