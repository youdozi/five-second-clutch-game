// What a run is made of: five stages of five tasks and a boss. Data and arithmetic only, no drawing.
import { TASKS } from '../tasks/index.js';
import { rngOf, shuffle } from './random.js';

export const STAGES = [
  { ko: '연습실', en: 'PRACTICE ROOM' },
  { ko: '동네 PC방 대회', en: 'CORNER CAFE CUP' },
  { ko: '지역 예선', en: 'REGIONAL HALL' },
  { ko: '대형 경기장', en: 'BIG STADIUM' },
  { ko: '그랜드 파이널', en: 'GRAND FINAL' },
];

export const TASKS_BEFORE_BOSS = 5;

// Speed stops rising where hands stop: from there on the twists make it harder.
// secondHalf = the last two tasks of a stage and its boss.
export const speedOf = (stage, secondHalf) => [1, 1.45, 2.05, 2.8, 3.5][stage - 1] + (secondHalf ? 0.08 : 0);
export const levelOf = (stage, secondHalf) => [0, 2, 4, 6, 8][stage - 1] + (secondHalf ? 1 : 0);
export const bpmOf = (stage, secondHalf) => [120, 134, 146, 158, 168][stage - 1] + (secondHalf ? 6 : 0);

// Easy twists that may already appear in the practice room once somebody on this device knows the plain task.
const EARLY_TWISTS = ['spot.wanted', 'catch.three', 'stop.two', 'copy.back'];
// The very first task of a run is one of these: they need no more than one look.
const OPENERS = ['cut', 'catch', 'stop', 'spot', 'wipe', 'bugs'];
// How much more often twists turn up from stage to stage.
const TWIST_WEIGHT = [0.7, 1, 1.6, 2.2, 2.2];

// "cut" is the plain task, "cut.keep" one of its twists.
export const keyOf = (id, variant) => (variant ? id + '.' + variant : id);

export const KEYS = Object.entries(TASKS).flatMap(([id, task]) => [
  id,
  ...Object.keys(task.variants).map((variant) => keyOf(id, variant)),
]);

/**
 * Picks the tasks of one run. The same seed and history always give the same run.
 * history = { runs, seen: { key: how often this device has shown it } }
 */
export function planOf(seed, history = { runs: 0, seen: {} }, newcomer = true) {
  const { runs = 0, seen } = history;
  const random = rngOf(seed ^ 0x51f15e);
  const steps = [];
  const used = new Set();
  const recent = [];
  const timesSeen = (key) => seen[key] || 0;

  // How likely a task or twist is. 0 = not allowed here.
  const weightOf = (id, variant, { fromStage, fromRun = 0 }, stage, place) => {
    const key = keyOf(id, variant);
    if (runs < fromRun) return 0;
    const knowsPlain = used.has(id) || timesSeen(id) > 0;
    const early = variant && stage === 1 && !newcomer && knowsPlain && EARLY_TWISTS.includes(key);
    if (fromStage > stage && !early) return 0;
    if (stage === 1 && place === 0 && !OPENERS.includes(id)) return 0;
    let weight = fromStage === stage ? 2.4 : 1;
    if (fromRun && !timesSeen(key) && !used.has(key)) {
      // something new to find: almost certain in the run that unlocks it
      weight *= runs === fromRun ? 60 : 8;
    } else if (fromRun) {
      weight *= 0.8;
    }
    if (used.has(key)) {
      weight *= 0.03;
    }
    weight /= Math.pow(1 + timesSeen(key), 1.3);
    if (variant) {
      // a twist makes sense only to somebody who knows the plain task
      if (!knowsPlain) {
        weight *= 0.3;
      }
      weight *= TWIST_WEIGHT[stage - 1];
    } else if (stage > 3) {
      weight *= 0.25;
    }
    return weight;
  };

  const draw = (pool) => {
    let left = pool.reduce((sum, entry) => sum + entry.weight, 0) * random();
    return pool.find((entry) => (left -= entry.weight) <= 0) || pool[0];
  };

  const bosses = bossOrder(random, timesSeen, newcomer);
  for (let stage = 1; stage <= 5; stage++) {
    const here = new Set();
    for (let place = 0; place < TASKS_BEFORE_BOSS; place++) {
      const pool = [];
      const add = (id, variant, rules) => {
        const weight = weightOf(id, variant, rules, stage, place);
        if (weight) {
          pool.push({ id, variant, weight });
        }
      };
      for (const [id, task] of Object.entries(TASKS)) {
        if (here.has(id) || recent.includes(id)) continue;
        add(id, '', task);
        for (const [variant, twist] of Object.entries(task.variants)) {
          add(id, variant, twist);
        }
      }
      const { id, variant } = draw(pool);
      here.add(id);
      used.add(keyOf(id, variant));
      recent.push(id);
      if (recent.length > 3) {
        recent.shift();
      }
      steps.push({ id, variant, stage, half: place >= 3, place });
    }
    const boss = stage === 5 ? 'final' : bosses[stage - 1];
    steps.push({ id: boss, variant: '', stage, half: true, boss: true, place: TASKS_BEFORE_BOSS });
  }
  return steps;
}

function bossOrder(random, timesSeen, newcomer) {
  const bosses = shuffle(['beam', 'cannon', 'fakes', 'rally'], random);
  bosses.sort((a, b) => timesSeen('boss.' + a) - timesSeen('boss.' + b));
  // the bomb boss is the hardest to read, so never first
  if (bosses[0] === 'rally') {
    bosses.push(bosses.shift());
  }
  return newcomer ? ['beam', ...bosses.filter((boss) => boss !== 'beam')] : bosses;
}
