// The moments of the game that are settled by a picture and that a touch in time could have changed.
import { stepFor } from './open.mjs';
import { seenBy } from './simulate.mjs';
import { createGame } from '../../js/core/game.js';
import { rngOf } from '../../js/core/random.js';
import { createBot } from '../../js/page/demo.js';
import { TASKS } from '../../js/tasks/index.js';

// How many seconds after its own time stamp a touch is handed over, at least and at most: measured in Chrome with
// simulated touches (node checks/touch-delay.mjs)
const HEARD_AFTER = { 60: [0.016, 0.032], 30: [0.01, 0.05], 20: [0.015, 0.115] };
const PHASES = 40;

const mark = (list, kept) => list.forEach((item, i) => (item.done = i === kept ? item.done : 1));
const won = (game) => game.log[0]?.result === 'win';
const unhurt = (game) => game.log[0]?.result !== 'fail';

// first() puts the player where only the touch can help, touch() is that touch, saved() tells whether it counted
export const MOMENTS = {
  'the end of the time': {
    step: ['cut'],
    due: ({ task }) => task.limit,
    touch: ({ task }, at) => ['down', task.wireX(task.goal, 0.5, at), 478],
    saved: won,
  },
  'the half heart': {
    step: ['cut'],
    due: ({ run }) => run.heartAt,
    touch: ({ task }, at) => ['down', task.wireX(task.goal, 0.5, at), 478],
    saved: (game) => game.run.halfHearts === 1,
  },
  'a throw at the end of the time': {
    step: ['sling'],
    first: ({ task }) => [['down', 300, 442], ['move', ...task.guide().points[1]]],
    due: ({ task }) => task.limit,
    touch: ({ task }) => ['up', ...task.guide().points[1]],
    saved: (game) => game.run.task.sling.shotCount === 1,
  },
  'the dial, held to the end': {
    step: ['spin', 'dial'],
    first({ task }) {
      task.current = task.marks.length - 1;
      task.crank.angle = task.marks[task.current] + task.tol + 0.1;
      return [['down', 700, 210]];
    },
    due: ({ task }) => task.limit - task.hold,
    touch: () => ['move', 640, 218],
    saved: won,
  },
  'the bomb lands (rally)': {
    step: ['rally', '', true],
    touch: ({ task }, at) => ['down', ...task.ball(at)],
    saved: unhurt,
  },
  'the beam (first boss)': {
    step: ['beam', '', true],
    first: ({ task }) => [['down', task.lanes[2 - task.safe], 600]],
    touch: ({ task }) => ['move', task.lanes[task.safe], 600],
    saved: unhurt,
  },
  'the beam (last boss)': {
    step: ['final', '', true],
    first: ({ task }) => [['down', task.lanes[2 - task.safe], 600]],
    touch: ({ task }) => ['move', task.lanes[task.safe], 600],
    saved: unhurt,
  },
  'a bomb falls into the basket': {
    step: ['catch', 'dodge'],
    first({ task }) {
      mark(task.items, 0);
      return [['down', task.items[0].x1, 600]];
    },
    touch: ({ task }) => ['move', task.items[0].x1 + (task.items[0].x1 < 640 ? 400 : -400), 600],
    saved: unhurt,
  },
  'the cup falls past the basket': {
    step: ['catch'],
    first({ task }) {
      mark(task.items, 0);
      return [['down', task.items[0].x1 + (task.items[0].x1 < 640 ? 400 : -400), 600]];
    },
    touch: ({ task }) => ['move', task.items[0].x1, 600],
    saved: won,
  },
  'a tomato passes the shield': {
    step: ['guard'],
    first({ task }) {
      mark(task.list, 0);
      return turnTo(task, task.list[0].a + Math.PI);
    },
    // from here on it is inside the shield
    due: ({ task }) => crossing((time) => task.r(task.list[0], time) < 112),
    touch: ({ task }) => turnTo(task, task.list[0].a)[0],
    saved: (game) => game.run.task.list[0].hit === 1,
  },
  'a present reaches the shield': {
    step: ['guard', 'gift'],
    first({ task }) {
      mark(task.list, task.list.indexOf(task.gift0));
      return turnTo(task, task.gift0.a);
    },
    touch: ({ task }) => turnTo(task, task.gift0.a + Math.PI)[0],
    saved: unhurt,
  },
  'the balloon bursts': {
    step: ['pump'],
    first: () => [['down', 330, 500]],
    touch: () => ['up', 330, 500],
    saved: won,
  },
  // He rests under the ceiling, a hair too high for the gap: to let go at the last moment is just enough.
  'the wall comes (flying)': {
    step: ['fly'],
    first({ task }) {
      task.y = 192;
      task.gates[0].x = task.X + 62 + task.scrollSpeed * 0.5;
      task.gates[0].y = 192.1 + task.h / 2 - 34;
      return [['down', 480, 540]];
    },
    touch: () => ['up', 480, 540],
    saved: unhurt,
  },
  'the hammer comes down': {
    step: ['sneak'],
    first({ task }) {
      task.x = task.hammers[0].x + 76;
      return [];
    },
    touch: () => ['down', 330, 500],
    saved: unhurt,
  },
  'the king opens his eyes': {
    step: ['sneak', 'guard'],
    first: () => [['down', 330, 500]],
    touch: () => ['up', 330, 500],
    saved: unhurt,
  },
};

function turnTo(task, angle) {
  return [['move', task.heroX + Math.cos(angle) * 200, task.heroY + Math.sin(angle) * 200]];
}

function crossing(passed) {
  let time = 0;
  while (!passed(time) && time < 20) time += 0.001;
  return time;
}

// the last life, the fuse already burning, a finger on the screen
function begin({ step: [id, variant = '', boss = false], first }) {
  const step = { id, variant, stage: 3, half: boss, boss, place: boss ? 5 : 1 };
  const game = createGame({ headless: true, seed: 3, plan: [step, step], chance: () => 0.5 });
  game.step(0);
  game.start();
  while (game.run.phase !== 'live') game.step(game.now + 1 / 60);
  game.run.lives = 1;
  game.run.clutch = game.run.heart = true;
  game.host.begin();
  const { run } = game;
  const at = { run, task: run.task };
  for (const [kind, x, y] of first?.(at) || []) game.input(kind, x, y, game.now, true);
  game.input('move', game.host.pointer.x, game.host.pointer.y, game.now, true);
  return { game, at, start: game.now };
}

const dues = {};

// when it is too late: told by the rule, or found by letting it happen, a thousand pictures a second
function dueOf(name) {
  if (!dues[name]) {
    const moment = MOMENTS[name];
    const { game, at, start } = begin(moment);
    if (!moment.due) while (!game.log.length) game.step(game.now + 0.001);
    dues[name] = moment.due ? moment.due(at) : game.now - start;
  }
  return dues[name];
}

/** Plays one moment. before = how many seconds in advance the touch is made, phase = where the pictures fall, 0 to 1. */
export function play(name, pictures, before, phase = 0, late = HEARD_AFTER[pictures][1]) {
  const moment = MOMENTS[name];
  const made = dueOf(name) - before;
  const { game, at, start } = begin(moment);
  let heard = false;
  for (let k = 1; k < 2000; k++) {
    const next = start + (k - phase) / pictures;
    if (!heard && start + made + late < next) {
      const [kind, x, y] = moment.touch(at, made);
      game.input(kind, x, y, start + made, true);
      heard = true;
    }
    if (game.log.length || next > start + made + before + 0.35) break;
    game.step(next);
  }
  return { game, saved: moment.saved(game) };
}

export function share(name, pictures, before) {
  let saved = 0;
  for (let i = 0; i < PHASES; i++) saved += play(name, pictures, before, i / PHASES).saved;
  return saved / PHASES;
}

/** The share of tries in which the average simulated player solves one task, with a steady hand and touches heard late. */
export function solved(key, pictures, touch, tries) {
  let wins = 0;
  for (let seed = 1; seed <= tries; seed++) {
    const step = { ...stepFor(key, TASKS, seed % 2 === 0), stage: 3 + (seed % 3) };
    const game = createGame({ headless: true, seed, plan: [step, step], chance: rngOf(seed + 5) });
    const random = rngOf(seed * 17 + 3);
    const [least, most] = HEARD_AFTER[pictures];
    const waiting = [];
    let now = 0;
    const send = (kind, x, y) => {
      const heard = touch ? now + least + random() * (most - least) : now;
      waiting.push([Math.max(heard, waiting.at(-1)?.[0] || 0), kind, x, y, now, touch]);
    };
    const act = createBot(seenBy(game, () => now), 'average', rngOf(seed * 31 + 7), send);
    game.step(0);
    game.start();
    for (let tick = 1; !game.log.length && now < 60; tick++) {
      now = tick / 60;
      while (waiting.length && waiting[0][0] < now) game.input(...waiting.shift().slice(1));
      if (tick % (60 / pictures) === 0) game.step(now);
      act();
    }
    wins += game.log[0]?.result === 'win';
  }
  return wins / tries;
}
