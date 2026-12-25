// The picture is only a picture: a run comes out the same whether it is drawn or not, and in either language.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fakeCanvas } from './lib/fake-canvas.mjs';
import { createGame } from '../js/core/game.js';
import { rngOf } from '../js/core/random.js';
import { createBot } from '../js/page/demo.js';

function playRun(kind, { draw = false, korean = false, calm = false, headless = true } = {}) {
  const store = { get: () => null, set() {} };
  const game = createGame({ seed: 21, store, headless });
  Object.assign(game, { korean, calm });
  game.resize(1280, 720, 1);
  let now = 0;
  const bot = createBot(game, kind, rngOf(5), (type, x, y) => game.input(type, x, y, now, false));
  game.step(0);
  game.start();
  while (game.mode === 'play' && now < 400) {
    now += 1 / 60;
    bot();
    game.step(now);
    if (draw) {
      game.draw(fakeCanvas);
    }
  }
  return { log: game.log, score: game.run.score, faults: game.faults };
}

for (const kind of ['beginner', 'average']) {
  test(`drawing does not change the run of a player who is ${kind}`, () => {
    const unseen = playRun(kind);
    assert.ok(unseen.log.length > 5);
    assert.deepEqual(playRun(kind, { draw: true, headless: false }), unseen);
  });

  test(`calm mode does not change the run of a player who is ${kind}`, () => {
    assert.deepEqual(playRun(kind, { draw: true, headless: false, calm: true }), playRun(kind));
  });
}
