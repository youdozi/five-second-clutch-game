import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nextLive, startGame, step } from './lib/scoring.mjs';

test('A task win adds the rounded quality and level points to the score.', () => {
  const cases = [
    { stage: 1, half: false, quality: 0, points: 110 },
    { stage: 1, half: false, quality: 0.5, points: 205 },
    { stage: 2, half: true, quality: 0.5, points: 255 },
    { stage: 4, half: false, quality: 0.5, points: 300 },
    { stage: 2, half: false, quality: 1, points: 330 },
    { stage: 2, half: false, quality: -1, points: 140 },
    { stage: 2, half: false, quality: 2, points: 330 },
  ];
  for (const { stage, half, quality, points } of cases) {
    const task = step('stop', stage, { half });
    const game = startGame([task, task]);
    nextLive(game);
    game.host.win(quality);
    assert.equal(game.run.score, points, JSON.stringify({ stage, half, quality }));
    assert.equal(game.run.points, points);
    assert.equal(game.log[0].points, points);
    assert.equal(game.run.bestPoints, points);
    assert.equal(game.run.wins, 1);
    assert.equal(game.run.streak, 1);
  }
});

test('A real successful stop press awards the expected task points.', () => {
  const task = step();
  const game = startGame([task, task]);
  nextLive(game);
  game.host.begin();
  game.step(game.now + 1);
  game.input('down', 660, 600, game.now, false);
  assert.equal(game.log[0].result, 'win');
  assert.equal(game.log[0].quality, 0.94);
  assert.equal(game.log[0].points, 290);
  assert.equal(game.run.score, 290);
});

test('Consecutive wins increase the multiplier through sixteen wins and then cap it.', () => {
  const task = step();
  const game = startGame(Array(19).fill(task));
  const points = [110, 120, 130, 145, 155, 165, 175, 185, 200, 210, 220, 230, 240, 255, 265, 275, 275];
  for (const [index, expected] of points.entries()) {
    nextLive(game);
    game.host.win(0);
    assert.equal(game.log[index].points, expected, `win ${index + 1}`);
    assert.equal(game.run.streak, index + 1);
  }
  assert.equal(game.run.score, 3355);
  assert.equal(game.run.bestStreak, 17);
  assert.equal(game.run.bestPoints, 275);
});

test('A failure resets the streak without removing previously earned points.', () => {
  const task = step();
  const game = startGame(Array(5).fill(task));
  nextLive(game);
  game.host.win(0);
  nextLive(game);
  game.host.win(0);
  nextLive(game);
  game.host.fail('time');
  assert.equal(game.run.score, 230);
  assert.equal(game.run.streak, 0);
  assert.equal(game.run.bestStreak, 2);
  nextLive(game);
  game.host.win(0);
  assert.equal(game.log[3].points, 110);
  assert.equal(game.run.score, 340);
});

test('A boss win uses boss points and the last life doubles the streak multiplier.', () => {
  const boss = step('beam', 2, { boss: true, half: true });
  for (const [lives, expected] of [[3, 750], [1, 1500]]) {
    const game = startGame([boss, boss], lives);
    nextLive(game);
    game.host.win(0.5);
    assert.equal(game.run.score, expected);
    assert.equal(game.log[0].points, expected);
    assert.equal(game.run.bossWins, 1);
    assert.equal(game.log[0].clutch, lives === 1);
  }
});

test('A final win adds the final boss points and the champion bonus separately.', () => {
  const final = step('final', 5, { boss: true, half: true });
  const game = startGame([final, final]);
  assert.equal(game.run.score, 3000);
  assert.equal(game.run.lives, 1);
  nextLive(game);
  game.host.win(0.5);
  assert.equal(game.log[0].points, 2300);
  assert.equal(game.run.bonus, 4000);
  assert.equal(game.run.score, 9300);
  assert.equal(game.run.phase, 'champ');
  assert.equal(game.run.champ, true);
});

test('A streak earned before the final multiplies its last-life boss points.', () => {
  const task = step('stop', 4);
  const final = step('final', 5, { boss: true, half: true });
  const game = startGame([task, task, final, final]);
  nextLive(game);
  game.host.win(0);
  nextLive(game);
  game.host.win(0);
  assert.equal(game.run.score, 430);
  nextLive(game);
  assert.equal(game.run.lives, 1);
  assert.equal(game.run.score, 3430);
  game.host.win(0.5);
  assert.equal(game.log[2].points, 2760);
  assert.equal(game.run.bonus, 4000);
  assert.equal(game.run.score, 10190);
});

test('Only the first result for a task changes the score or the log.', () => {
  const task = step();
  const game = startGame([task, task]);
  nextLive(game);
  game.host.win(0);
  game.host.win(1);
  game.host.fail('time');
  assert.equal(game.run.score, 110);
  assert.equal(game.run.wins, 1);
  assert.equal(game.run.losses, 0);
  assert.equal(game.log.length, 1);
});