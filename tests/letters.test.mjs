// Writing three letters for the board.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { letterSpot, LETTERS } from '../js/core/board.js';
import { nextLive, startGame, step } from './lib/scoring.mjs';

function resultScreen() {
  const task = step('stop', 1);
  const game = startGame([task, task, task, task], 1);
  nextLive(game);
  game.host.win(0.5);
  nextLive(game);
  game.run.helmets = 0;
  game.host.fail('time');
  for (let i = 0; i < 600 && game.mode !== 'result'; i++) game.step(game.now + 0.1);
  game.step(game.now + 0.5);
  return game;
}

const press = (game, key) => {
  game.input('down', ...letterSpot(LETTERS.indexOf(key)), game.now);
  game.input('up', ...letterSpot(LETTERS.indexOf(key)), game.now);
};

test('pressing OK out of habit after the third letter does not start a new run', () => {
  const game = resultScreen();
  assert.equal(game.mode, 'result');
  for (const letter of 'KIM') press(game, letter);
  assert.equal(game.board[0].name, 'KIM');
  game.step(game.now + 0.4);
  press(game, 'ok');
  assert.equal(game.mode, 'result');
  game.step(game.now + 0.5);
  game.step(game.now + 0.5);
  press(game, 'ok');
  assert.equal(game.mode, 'play');
});

test('AGAIN starts at once after the third letter', () => {
  const game = resultScreen();
  for (const letter of 'KIM') press(game, letter);
  game.input('down', 350, 600, game.now);
  assert.equal(game.mode, 'play');
});
