import assert from 'node:assert/strict';
import { test } from 'node:test';
import { stepFor } from '../checks/lib/open.mjs';
import { BOSSES } from '../js/bosses/index.js';
import { createGame } from '../js/core/game.js';
import { KEYS } from '../js/core/plan.js';
import { TASKS } from '../js/tasks/index.js';

const FRAME = 1 / 60;
// The log rounds both time and limit to milliseconds.
const FRAME_AND_ROUNDING = FRAME + 0.001;
// The rope of these tasks ends when the last thing reaches the basket; what misses it still has to reach the floor.
const THINGS_STILL_FALL = 0.35;
const EVERYTHING = [...KEYS, ...Object.keys(BOSSES).map((id) => 'boss.' + id)];
const HAZARDS = {
  catch: 'drop',
  'catch.three': 'drop',
  'catch.dodge': 'bomb',
  guard: 'hit',
  'guard.gift': 'hit',
  fly: 'crash',
  'fly.stars': 'miss',
  'boss.beam': 'beam',
  'boss.rally': 'miss',
  'boss.final': 'beam',
};

function idle(step, { seed = 1, lives = 3, pointerX = 640 } = {}) {
  const game = createGame({ headless: true, seed, plan: Array(12).fill(step), chance: () => 0.5 });
  game.step(0);
  if (pointerX !== 640) game.input('move', pointerX, 420, 0, false);
  game.start();
  game.run.helmets = 0;
  if (step.stage !== 5) game.run.lives = lives;

  let limit;
  for (let frame = 1; frame <= 45 / FRAME && !game.log.length; frame++) {
    game.step(frame * FRAME);
    if (game.run.phase === 'live' && limit === undefined) limit = game.run.task.limit;
  }
  assert.deepEqual(game.faults, []);
  assert.ok(Number.isFinite(limit) && limit > 0 && limit < 30, `invalid task limit: ${limit}`);
  assert.equal(game.log.length, 1, `no outcome; phase=${game.run.phase}, time=${game.run.time}, limit=${limit}`);
  const entry = game.log[0];
  assert.equal(entry.stage, step.stage);
  assert.equal(entry.clutch, step.stage === 5 || lives === 1);
  assert.ok(Math.abs(entry.limit - limit) <= 0.0005 + Number.EPSILON);
  assert.ok(entry.time >= 0, `outcome before the cue ended: ${entry.time}`);
  const startingLives = step.stage === 5 ? 1 : lives;
  assert.equal(game.run.lives, startingLives - (entry.result === 'fail' ? 1 : 0));
  assert.equal(game.run.losses, entry.result === 'fail' ? 1 : 0);
  assert.equal(game.run.wins, entry.result === 'win' ? 1 : 0);
  return entry;
}

function withinFuse(entry, grace = 0) {
  assert.ok(
    entry.time <= entry.limit + grace + FRAME_AND_ROUNDING,
    `resolved at ${entry.time}s, after the ${entry.limit}s fuse`,
  );
}

for (const key of EVERYTHING) {
  const initial = stepFor(key, TASKS);
  const first = initial.boss ? { ...initial, half: true } : initial;
  const stages = key === 'boss.final' ? [first] : [first, { ...first, stage: 4, half: true }];
  if (first.boss && key !== 'boss.final' && key !== 'boss.rally') stages.unshift({ ...first, stage: 1 });
  if (!first.boss) stages.push({ ...first, stage: 5, half: true });

  test(`Doing nothing in ${key} produces the expected outcome on each tested stage and life.`, () => {
    for (const step of stages) {
      for (const lives of step.stage === 5 ? [1] : [3, 1]) {
        const entry = idle(step, { lives });
        const scenario = `stage ${step.stage}, ${lives} lives`;
        assert.equal(entry.key, key, scenario);
        assert.equal(entry.result, 'fail', scenario);
        assert.equal(entry.why, HAZARDS[key] || 'time', scenario);
        if (entry.why === 'time') assert.ok(entry.time >= entry.limit - 0.001);
        withinFuse(entry, HAZARDS[key] === 'drop' ? THINGS_STILL_FALL : 0);
      }
    }
  });
}

test('A stationary basket can catch a trophy without input.', () => {
  const entry = idle(stepFor('catch', TASKS), { seed: 14 });
  assert.equal(entry.key, 'catch');
  assert.equal(entry.result, 'win');
  withinFuse(entry);
});

test('Holding out in a safe starting lane wins catch.dodge without further input.', () => {
  const entry = idle(stepFor('catch.dodge', TASKS), { pointerX: 80 });
  assert.equal(entry.key, 'catch.dodge');
  assert.equal(entry.result, 'win');
  withinFuse(entry, THINGS_STILL_FALL);
});