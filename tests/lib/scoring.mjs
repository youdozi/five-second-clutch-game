import assert from 'node:assert/strict';
import { createGame } from '../../js/core/game.js';

export function step(id = 'stop', stage = 1, { half = false, boss = false } = {}) {
  return { id, variant: '', stage, half, boss, place: boss ? 5 : 0 };
}

export function startGame(plan, lives = 0, seed = 11) {
  const game = createGame({ seed, headless: true, chance: () => 0.5, plan });
  game.step(0);
  game.start();
  // none given: as many as the game itself hands out
  if (lives) game.run.lives = lives;
  return game;
}

export function nextLive(game) {
  for (let frame = 0; frame < 100 && game.run.phase !== 'live'; frame++) {
    game.step(game.now + 0.1);
  }
  assert.equal(game.run.phase, 'live', 'the next task should start');
  assert.deepEqual(game.faults, []);
}