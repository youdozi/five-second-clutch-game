import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nextLive, startGame, step } from './lib/scoring.mjs';

test('Two missed tasks and two quick button presses bring a player back from the last life.', () => {
  const task = step('stop', 2);
  const game = startGame(Array(6).fill(task));
  for (let misses = 0; misses < 2; misses++) {
    nextLive(game);
    for (let frame = 0; frame < 3000 && game.log.length === misses; frame++) game.step(game.now + 1 / 120);
    assert.equal(game.log[misses].result, 'fail');
    assert.equal(game.run.lives, 2 - misses);
  }
  for (let wins = 0; wins < 2; wins++) {
    nextLive(game);
    assert.equal(game.run.clutch, true);
    for (let frame = 0; frame < 3000 && game.log.length === wins + 2; frame++) {
      game.step(game.now + 1 / 120);
      if (game.run.time >= 0.12 && game.run.task.inZone(game.run.time)) {
        game.input('down', 660, 600, game.now, false);
      }
    }
    assert.equal(game.log[wins + 2].result, 'win');
    assert.equal(game.log[wins + 2].heart, 1);
  }
  assert.equal(game.run.lives, 2);
  assert.equal(game.run.revives, 1);
});

test('Two early wins on the last life restore one life and consume both half hearts.', () => {
  const task = step();
  const game = startGame(Array(4).fill(task), 1);
  nextLive(game);
  assert.equal(game.run.clutch, true);
  assert.equal(game.run.heart, true);
  game.host.win(0);
  assert.equal(game.run.lives, 1);
  assert.equal(game.run.halfHearts, 1);
  assert.equal(game.run.gotHeart, 1);
  assert.equal(game.log[0].heart, 1);
  assert.equal(game.log[0].points, 220);

  nextLive(game);
  game.host.win(0);
  assert.equal(game.run.lives, 2);
  assert.equal(game.run.halfHearts, 0);
  assert.equal(game.run.revives, 1);
  assert.equal(game.run.gotHeart, 2);
  assert.equal(game.log[1].heart, 1);
  assert.equal(game.log[1].revive, 1);
  assert.equal(game.log[1].points, 240);
  nextLive(game);
  assert.equal(game.run.clutch, false);
  assert.equal(game.run.heart, false);
  game.host.win(0);
  assert.equal(game.log[2].points, 130);
  assert.equal(game.run.halfHearts, 0);
  assert.equal(game.run.score, 590);
});

test('The heart survives at the burn threshold but is lost immediately after it.', () => {
  const task = step();
  for (const [after, burnt, halfHearts] of [[0, false, 1], [0.001, true, 0]]) {
    const game = startGame([task, task], 1);
    nextLive(game);
    game.run.time = game.run.heartAt;
    game.step(game.now + after);
    assert.equal(game.run.burnt, burnt);
    game.host.win(0);
    assert.equal(game.run.halfHearts, halfHearts);
    assert.equal(game.run.lives, 1);
  }
});

test('A late win preserves an earlier half heart but does not award another.', () => {
  const task = step();
  const game = startGame(Array(4).fill(task), 1);
  nextLive(game);
  game.host.win(0);
  nextLive(game);
  game.run.time = game.run.heartAt + 0.01;
  game.step(game.now);
  assert.equal(game.run.burnt, true);
  game.host.win(0);
  assert.equal(game.run.halfHearts, 1);
  assert.equal(game.run.revives, 0);
  assert.equal(game.log[1].heart, undefined);
  nextLive(game);
  game.host.win(0);
  assert.equal(game.run.lives, 2);
  assert.equal(game.run.revives, 1);
});

test('A timed task does not burn its heart while the player holds out.', () => {
  const task = step('catch');
  const game = startGame([task, task], 1);
  nextLive(game);
  assert.equal(game.run.task.timed, true);
  game.run.time = game.run.heartAt + 0.001;
  game.step(game.now);
  assert.equal(game.run.burnt, false);
  game.host.win(0);
  assert.equal(game.run.halfHearts, 1);
});

test('A helmet protects a life in practice but not in later stages.', () => {
  for (const [stage, lives, helmets, saved] of [[1, 3, 2, 1], [2, 2, 0, undefined]]) {
    const task = step('stop', stage);
    const game = startGame([task, task]);
    nextLive(game);
    game.host.fail('time');
    assert.equal(game.run.lives, lives);
    assert.equal(game.run.helmets, helmets);
    assert.equal(game.log[0].saved, saved);
    assert.equal(game.run.losses, 1);
  }
});

test('Losing a life to reach the last life clears an old half heart.', () => {
  const task = step();
  const game = startGame([task, task], 2);
  game.run.helmets = 0;
  game.run.halfHearts = 1;
  nextLive(game);
  game.host.fail('time');
  assert.equal(game.run.lives, 1);
  assert.equal(game.run.halfHearts, 0);
  nextLive(game);
  assert.equal(game.run.clutch, true);
  assert.equal(game.run.heart, true);
});

test('Failing on the last life ends the run without spending a heart twice.', () => {
  const task = step();
  const game = startGame([task, task], 1);
  game.run.helmets = 0;
  nextLive(game);
  game.host.fail('time');
  game.host.fail('time');
  game.host.win(1);
  assert.equal(game.run.lives, 0);
  assert.equal(game.run.phase, 'dead');
  assert.equal(game.run.losses, 1);
  assert.equal(game.run.wins, 0);
  assert.equal(game.log.length, 1);
});

test('Entering the final stakes spare lives and clears an unfinished half heart.', () => {
  const task = step();
  const final = step('final', 5, { boss: true, half: true });
  for (const [lives, taskPoints, stake] of [[1, 220, 0], [2, 110, 1500], [3, 110, 3000]]) {
    const game = startGame([task, final, final], lives);
    nextLive(game);
    game.host.win(0);
    game.run.halfHearts = 1;
    nextLive(game);
    assert.equal(game.run.heartsStaked, lives - 1);
    assert.equal(game.run.lives, 1);
    assert.equal(game.run.halfHearts, 0);
    assert.equal(game.run.score, taskPoints + stake);
    assert.equal(game.run.clutch, true);
  }
});

test('A press after the heart deadline cannot earn a half heart between frames.', () => {
  const task = step();
  const game = startGame([task, task], 1, 3246599);
  nextLive(game);
  game.host.begin();
  game.step(game.now + game.run.heartAt - 0.01);
  assert.ok(game.run.time < game.run.heartAt);
  assert.ok(game.run.time + 0.03 > game.run.heartAt);
  const pressTime = game.now + 0.03;
  game.input('down', 660, 600, pressTime, false);
  assert.equal(game.log[0].result, 'win');
  assert.equal(game.run.halfHearts, 0);
});