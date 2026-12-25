// Repeat a whole headless run with exactly the same recorded inputs.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createGame } from '../js/core/game.js';
import { planOf } from '../js/core/plan.js';
import { rngOf } from '../js/core/random.js';
import { createBot } from '../js/page/demo.js';

function play(seed, chanceSeed, recorded = null) {
  const game = createGame({ headless: true, seed, chance: rngOf(chanceSeed) });
  const inputs = [];
  let frame = 0;
  let now = 0;
  let next = 0;
  const send = (type, x, y) => {
    inputs.push({ frame, type, x, y });
    game.input(type, x, y, now, false);
  };
  const bot = recorded ? null : createBot(game, 'average', rngOf(5), send);
  game.step(0);
  game.start();
  const plan = structuredClone(game.run.plan);
  while (game.mode === 'play' && frame < 24000) {
    now = ++frame / 60;
    if (bot) bot();
    else {
      while (next < recorded.length && recorded[next].frame === frame) {
        const { type, x, y } = recorded[next++];
        send(type, x, y);
      }
    }
    game.step(now);
  }
  assert.equal(game.mode, 'result', `seed ${seed} did not finish`);
  assert.deepEqual(game.faults, []);
  if (recorded) assert.equal(next, recorded.length, 'not all recorded inputs were replayed');
  const { score, lives, wins, losses, revives, champ, duration } = game.run;
  return { inputs, plan, log: game.log, score, lives, wins, losses, revives, champ, duration };
}

function cutSetup(seed) {
  const step = { id: 'cut', variant: '', stage: 1, half: false, place: 0 };
  const game = createGame({ headless: true, seed, plan: Array(30).fill(step), chance: () => 0.5 });
  game.start();
  for (let frame = 1; frame <= 180 && !game.run.task; frame++) game.step(frame / 60);
  assert.equal(game.run.id, 'cut');
  const { cols, goal, seq, wireX } = game.run.task;
  return { colours: cols.map((colour) => colour.c), goal, seq, wire: cols.map((_, index) => wireX(index, 0.5, 0)) };
}

test('the same seed, history and newcomer status repeat the plan without changing history', () => {
  const history = { runs: 2, seen: { cut: 4, 'boss.beam': 3, 'catch.three': 1 } };
  const before = structuredClone(history);
  for (const newcomer of [true, false]) {
    for (const seed of [0, 1, 21, 0xffffffff]) {
      const first = planOf(seed, history, newcomer);
      assert.deepEqual(planOf(seed, history, newcomer), first, `seed ${seed}`);
    }
  }
  assert.deepEqual(history, before);
});

test('different seeds change plans for the same history', () => {
  const history = { runs: 2, seen: { cut: 4, 'boss.beam': 3 } };
  for (const newcomer of [true, false]) {
    assert.notDeepEqual(planOf(21, history, newcomer), planOf(22, history, newcomer));
  }
});

test('task setup is seeded even when the plan itself is fixed', () => {
  const first = cutSetup(21);
  assert.deepEqual(cutSetup(21), first);
  assert.notDeepEqual(cutSetup(22), first);
});

test('same seed and recorded inputs reproduce the whole run despite different cosmetic chance', () => {
  const first = play(21, 100);
  assert.ok(first.inputs.length > 10);
  assert.ok(first.log.length > 5);
  const replay = play(21, 200, first.inputs);
  assert.deepEqual(replay, first);
});

test('a different game seed changes the generated plan and the played run', () => {
  const first = play(21, 100);
  const second = play(22, 100);
  assert.notDeepEqual(second.plan, first.plan);
  assert.notDeepEqual(second.log, first.log);
});