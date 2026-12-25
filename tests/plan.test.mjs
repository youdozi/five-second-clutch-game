// Plans are checked across fixed seeds, including both new and returning players.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BOSSES } from '../js/bosses/index.js';
import { createGame } from '../js/core/game.js';
import { planOf } from '../js/core/plan.js';
import { TASKS } from '../js/tasks/index.js';

const SEEDS = Array.from({ length: 256 }, (_, seed) => seed);
const OPENERS = ['cut', 'catch', 'stop', 'spot', 'wipe', 'bugs'];
const EARLY_TWISTS = ['spot.wanted', 'catch.three', 'stop.two', 'copy.back'];
const FAMILIAR = Object.fromEntries(Object.keys(TASKS).map((id) => [id, 1]));
const key = (step) => step.variant ? `${step.id}.${step.variant}` : step.id;

test('every plan has five stages of five different tasks and one boss', () => {
  for (const [runs, newcomer] of [[0, true], [2, false]]) {
    for (const seed of SEEDS) {
      const plan = planOf(seed, { runs, seen: {} }, newcomer);
      assert.equal(plan.length, 30, `seed ${seed}`);
      const families = [];
      const bosses = [];
      for (let stage = 1; stage <= 5; stage++) {
        const group = plan.slice((stage - 1) * 6, stage * 6);
        const tasks = group.slice(0, 5);
        assert.equal(new Set(tasks.map((step) => step.id)).size, 5, `seed ${seed}, stage ${stage}`);
        tasks.forEach((step, place) => {
          assert.ok(!step.boss && TASKS[step.id], `seed ${seed}: ${key(step)}`);
          assert.equal(step.stage, stage);
          assert.equal(step.place, place);
          assert.equal(step.half, place >= 3);
          if (step.variant) assert.ok(TASKS[step.id].variants[step.variant], key(step));
          families.push(step.id);
        });
        const boss = group[5];
        assert.ok(boss.boss && BOSSES[boss.id], `seed ${seed}: boss ${boss.id}`);
        assert.equal(boss.stage, stage);
        assert.equal(boss.place, 5);
        assert.equal(boss.half, true);
        assert.equal(boss.variant, '');
        bosses.push(boss.id);
      }
      assert.deepEqual(new Set(bosses.slice(0, 4)), new Set(['beam', 'cannon', 'fakes', 'rally']));
      assert.equal(bosses[4], 'final');
      for (let index = 0; index < families.length; index++) {
        assert.ok(
          !families.slice(Math.max(0, index - 3), index).includes(families[index]),
          `seed ${seed}: ${families[index]} repeated within three tasks at ${index}`,
        );
      }
    }
  }
});

test('newcomers get a simple opener, no practice-room twists and beam first', () => {
  for (const seed of SEEDS) {
    const plan = planOf(seed, { runs: 0, seen: {} }, true);
    assert.ok(OPENERS.includes(plan[0].id), `seed ${seed}: ${key(plan[0])}`);
    assert.ok(plan.slice(0, 5).every((step) => !step.variant), `seed ${seed}`);
    assert.equal(plan[5].id, 'beam', `seed ${seed}`);
    assert.ok(plan.some((step) => step.variant), `seed ${seed}: no twists in the run`);
  }
});

test('returning players can meet each easy twist early, but never start against rally', () => {
  const found = new Set();
  for (const seed of SEEDS) {
    const plan = planOf(seed, { runs: 2, seen: FAMILIAR }, false);
    assert.ok(OPENERS.includes(plan[0].id), `seed ${seed}`);
    assert.notEqual(plan[5].id, 'rally', `seed ${seed}`);
    for (const step of plan.slice(0, 5).filter((entry) => entry.variant)) {
      assert.ok(EARLY_TWISTS.includes(key(step)), `seed ${seed}: ${key(step)}`);
      found.add(key(step));
    }
  }
  assert.deepEqual(found, new Set(EARLY_TWISTS));
});

test('stage and run unlocks are respected, and locked twists eventually appear', () => {
  const found = new Set();
  for (const runs of [0, 1, 2]) {
    for (const seed of SEEDS) {
      const plan = planOf(seed, { runs, seen: FAMILIAR }, false);
      for (const step of plan.filter((entry) => !entry.boss)) {
        const rules = step.variant ? TASKS[step.id].variants[step.variant] : TASKS[step.id];
        const early = step.stage === 1 && EARLY_TWISTS.includes(key(step));
        assert.ok(step.stage >= rules.fromStage || early, `seed ${seed}: ${key(step)} at stage ${step.stage}`);
        assert.ok(runs >= (rules.fromRun || 0), `seed ${seed}: ${key(step)} on run ${runs}`);
        if (key(step) === 'cut.order') assert.ok(step.stage >= 3, `seed ${seed}: cut.order at stage ${step.stage}`);
        if (key(step) === 'bugs.split') assert.ok(runs >= 1 && step.stage >= 2, `seed ${seed}: bugs.split`);
        if (key(step) === 'catch.dodge') assert.ok(runs >= 2 && step.stage >= 2, `seed ${seed}: catch.dodge`);
        if (runs === 1 && key(step) === 'bugs.split') found.add('bugs.split');
        if (runs === 2 && key(step) === 'catch.dodge') found.add('catch.dodge');
      }
    }
  }
  assert.deepEqual(found, new Set(['bugs.split', 'catch.dodge']));
});

test('a returning player meets an unseen non-rally boss before familiar bosses', () => {
  const history = { runs: 2, seen: { 'boss.beam': 3, 'boss.cannon': 3, 'boss.rally': 3 } };
  for (const seed of SEEDS) {
    assert.equal(planOf(seed, history, false)[5].id, 'fakes', `seed ${seed}`);
  }
});

test('a returning player only meets an early twist after seeing its plain task', () => {
  for (const seed of SEEDS) {
    const seen = new Set();
    for (const step of planOf(seed, { runs: 1, seen: {} }, false).slice(0, 5)) {
      if (step.variant) assert.ok(seen.has(step.id), `seed ${seed}: ${key(step)} appeared before ${step.id}`);
      else seen.add(step.id);
    }
  }
});

test('createGame passes the seed and evolving newcomer history to the planner', () => {
  const history = { runs: 1, seen: { catch: 1, stop: 2 } };
  const first = structuredClone(history);
  const game = createGame({ headless: true, history, pickSeed: () => 73, chance: () => 0.5 });
  game.start();
  assert.equal(game.run.seed, 73);
  assert.equal(game.run.newcomer, true);
  assert.equal(game.run.helmets, 3);
  assert.deepEqual(game.run.plan, planOf(73, first, true));
  assert.equal(history.runs, 2);
  const second = structuredClone(history);
  game.start();
  assert.equal(game.run.newcomer, false);
  assert.equal(game.run.helmets, 1);
  assert.deepEqual(game.run.plan, planOf(73, second, false));
  assert.equal(history.runs, 3);
});