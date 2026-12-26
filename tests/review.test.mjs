// One test for every fault that the code review by Junie found and that turned out to be real.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { solve } from '../js/core/controls.js';
import { createGame } from '../js/core/game.js';
import { rngOf } from '../js/core/random.js';
import { createBot } from '../js/page/demo.js';
import { TASKS } from '../js/tasks/index.js';
import { MOMENTS, play } from '../checks/lib/late-touches.mjs';
import { nextLive } from './lib/scoring.mjs';

const FRAME = 1 / 60;

// a game that stands at the start of one task, its fuse already burning
function at(id, variant = '', { stage = 3, boss = false, seed = 1, lives = 3 } = {}) {
  const step = { id, variant, stage, boss, half: boss, place: boss ? 5 : 1 };
  const game = createGame({ headless: true, seed, plan: [step, step], chance: () => 0.5 });
  game.step(0);
  game.start();
  game.run.lives = lives;
  nextLive(game);
  game.host.begin();
  return { game, task: game.run.task };
}

const wait = (game, seconds) => {
  for (let i = 0; i < seconds / FRAME; i++) game.step(game.now + FRAME);
};
const press = (game, x, y) => {
  game.input('down', x, y, game.now);
  game.input('up', x, y, game.now);
};

test('a crowd for "find this one" can always be drawn up, whatever the seed', () => {
  for (let seed = 0; seed < 60000; seed++) {
    const random = rngOf(Math.imul(seed, 2654435761) >>> 0);
    let draws = 0;
    TASKS.spot.make({
      variant: 'wanted',
      level: 8,
      pace: 3,
      random() {
        assert.ok(++draws < 5000, `seed ${seed} never finishes`);
        return random();
      },
    });
  }
});

test('pressing a king throws at that king, also with others standing in the way', () => {
  for (let seed = 1; seed <= 12; seed++) {
    for (let spot = 0; spot < 5; spot++) {
      const { game, task } = at('fakes', '', { boss: true, seed });
      const { real, hitsLeft } = task;
      press(game, task.X[spot], 250);
      wait(game, 1);
      if (spot === real) {
        assert.equal(task.hitsLeft, hitsLeft - 1, `seed ${seed}: the real king at ${spot} was not hit`);
        assert.equal(task.falls.length, 0, `seed ${seed}: the same tomato also hit a fake`);
      } else {
        assert.deepEqual(task.falls.map((fall) => fall.i), [spot], `seed ${seed}`);
      }
    }
  }
});

test('green dots mean a hit, also when the mouth is moving', () => {
  for (const [variant, stage] of [['', 5], ['run', 2], ['run', 5], ['both', 4]]) {
    let green = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const { game, task } = at('sling', variant, { stage, seed });
      const random = rngOf(seed);
      const { restX, restY } = task.sling;
      wait(game, random() * 0.8);
      game.input('down', restX, restY, game.now);
      for (let i = 0; i < 60 && task.sling.lock < 0; i++) {
        const angle = 0.1 + random() * 1.3;
        const pull = 60 + random() * 90;
        game.input('move', restX - Math.cos(angle) * pull, restY + Math.sin(angle) * pull, game.now);
        game.step(game.now + FRAME);
      }
      if (task.sling.lock < 0 || game.host.result) continue;
      green++;
      const eaters = task.left().length;
      game.input('up', 0, 0, game.now);
      wait(game, 2);
      assert.ok(task.left().length < eaters, `${variant} seed ${seed}: green, but nobody was fed`);
    }
    assert.ok(green > 30, `${variant}: too few green moments to judge`);
  }
});

test('a throw that starts after the time is up does not count', () => {
  const { game, task } = at('sling');
  const pull = (point) => {
    game.input('down', task.sling.restX, task.sling.restY, game.now);
    game.input('move', ...point, game.now);
    game.input('up', ...point, game.now);
  };
  wait(game, task.limit - 0.05);
  pull([task.sling.restX - 20, task.sling.restY + 140]);
  wait(game, 0.1);
  assert.ok(task.over, 'the first throw is still in the air');
  pull(solve(task.sling, task.target(game.run.time + 0.3)));
  wait(game, 2);
  assert.equal(game.log[0].result, 'fail');

  // a throw that is heard late is as far as one that was heard at once
  const thrown = (pictures, made, heard) => {
    const { game, task } = at('sling');
    const { restX, restY } = task.sling;
    const start = game.now;
    for (const [kind, x, y] of [
      ['down', restX, restY],
      ['move', restX - 90, restY + 70],
    ]) {
      game.input(kind, x, y, start, true);
    }
    let up = false;
    for (let k = 1; k <= pictures * 0.75; k++) {
      if (!up && start + heard < start + k / pictures) {
        game.input('up', restX - 90, restY + 70, start + made, true);
        up = true;
      }
      game.step(start + k / pictures);
    }
    return task.sling.shots[0];
  };
  const atOnce = thrown(240, 0.516, 0.516);
  const late = thrown(20, 0.5, 0.61);
  const apart = Math.hypot(atOnce.x - late.x, atOnce.y - late.y);
  assert.ok(apart < 25, `a throw heard 0.11 s late is ${Math.round(apart)} px away`);
});

test('a press at the very end of the shuffle picks the bucket that is under it', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const { game, task } = at('cups', '', { stage: 5, seed });
    wait(game, task.ready - 0.119);
    game.host.begin();
    const [x, y] = task.pos(task.prize[0], game.run.time);
    // on the side it is coming from, still well within the bucket
    const [endX] = task.pos(task.prize[0], 99);
    press(game, x + Math.sign(x - endX) * 40, y - 10);
    assert.equal(game.log[0].result, 'win', `seed ${seed}`);
  }
});

test('a shield that points the right way holds even when frames are missing', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const { game, task } = at('guard', '', { stage: 5, seed });
    while (!game.log.length) {
      const next = task.list.find((item) => !item.done) || task.list[0];
      game.input('move', task.heroX + Math.cos(next.a) * 200, task.heroY + Math.sin(next.a) * 200, game.now);
      game.step(game.now + 0.119);
    }
    assert.equal(game.log[0].result, 'win', `seed ${seed}`);
  }
});

test('a fast stroke cannot jump over the cat', () => {
  const { game, task } = at('wipe', 'cat', { stage: 5 });
  wait(game, 0.5);
  const [x, y] = task.cat(game.run.time);
  game.input('down', x - 130, y, game.now);
  game.input('move', x + 130, y, game.now);
  assert.equal(game.log[0]?.why, 'cat');
});

test('nobody walks through a hammer that is down', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const { game, task } = at('sneak', '', { stage: 2, seed });
    const random = rngOf(seed);
    let before = task.x;
    while (!game.log.length) {
      if (random() < 0.2) game.input(task.on ? 'up' : 'down', 640, 500, game.now);
      game.step(game.now + FRAME);
      for (const hammer of task.hammers) {
        const down = task.y(hammer, game.run.time) > 0.5;
        const under = (x) => Math.abs(x - hammer.x) < 84;
        assert.ok(!(down && !game.host.result && under(task.x) && !under(before)), `seed ${seed}`);
      }
      before = task.x;
    }
  }
});

test('one stroke over all the wires also cuts the one to keep', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const { game, task } = at('cut', 'keep', { stage: 2, seed });
    if (task.goal !== 1) continue; // on the left it is only touched before the fuse burns, on the right the task is won before
    game.run.time = -0.1;
    game.input('down', 280, 480, game.now);
    game.input('move', 1000, 480, game.now);
    assert.equal(game.log[0]?.result, 'fail', `seed ${seed}`);
    assert.equal(task.bad, task.goal);
  }
});

test('the last cable sits in its socket when the task is won', () => {
  const { game, task } = at('link');
  for (const plug of task.plugs) {
    press(game, plug.x, plug.y);
    const [x, y] = task.sockAt(task.home(plug), game.run.time);
    press(game, x, y);
    assert.ok(Math.abs(plug.x + 34 - x) < 1 && Math.abs(plug.y - y) < 1);
  }
  assert.equal(game.log[0].result, 'win');
});

test('what is being pulled goes back when the game pauses', () => {
  const { game, task } = at('sling');
  const { restX, restY } = task.sling;
  game.input('down', restX, restY, game.now);
  game.input('move', restX - 90, restY + 60, game.now);
  game.pause(true);
  game.input('up', restX - 90, restY + 60, game.now);
  press(game, 1000, 600);
  press(game, 1000, 600);
  wait(game, 0.5);
  assert.equal(task.sling.shotCount, 0);
});

test('holding out to the end earns the half heart', () => {
  for (const [id, variant] of [
    ['fly', ''],
    ['catch', 'dodge'],
  ]) {
    let wins = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const { game } = at(id, variant, { stage: 2, lives: 1, seed });
      const hand = createBot(game, 'good', rngOf(seed), (type, x, y) => game.input(type, x, y, game.now));
      while (!game.log.length) {
        hand();
        game.step(game.now + FRAME);
      }
      if (game.log[0].result !== 'win') continue;
      wins++;
      assert.equal(game.run.halfHearts, 1, `${id} seed ${seed}`);
    }
    assert.ok(wins > 10, `${id}: too few wins to judge`);
  }
});

test('a press between two frames is judged at its own moment', () => {
  for (const [late, burnt] of [
    [-0.002, false],
    [0.003, true],
  ]) {
    const { game } = at('cut', '', { stage: 2, lives: 1 });
    game.run.time = game.run.heartAt - 0.005;
    game.input('down', 40, 40, game.now + 0.005 + late);
    assert.equal(game.run.burnt, burnt);
  }
  // a browser may draw later pictures first and hand over the touch after them
  for (const name of Object.keys(MOMENTS)) {
    for (const pictures of [60, 30, 20]) {
      for (const phase of [0, 0.2, 0.4, 0.6, 0.8]) {
        for (const before of [0.06, 0.08, 0.1]) {
          const { saved } = play(name, pictures, before, phase);
          assert.ok(saved, `${name}: ${before} s before, ${pictures} pictures a second, phase ${phase}`);
        }
        const { saved } = play(name, pictures, -0.12, phase);
        assert.ok(!saved, `${name}: a touch 0.12 s too late, ${pictures} pictures a second, phase ${phase}`);
      }
    }
  }
  // nothing waits for a mouse, nor at 60 pictures a second
  for (const [touch, pictures, waits] of [
    [false, 20, false],
    [true, 60, false],
    [true, 20, true],
  ]) {
    const { game, task } = at('cut', '', { stage: 2 });
    game.input('move', 40, 40, game.now, touch);
    while (game.run.time + 1 / pictures < task.limit) game.step(game.now + 1 / pictures);
    game.step(game.now + 1 / pictures);
    assert.equal(!game.log.length, waits, `touch ${touch}, ${pictures} pictures a second`);
    wait(game, 0.3);
    assert.equal(game.log[0].why, 'time');
    assert.ok(waits ? game.log[0].time === +task.limit.toFixed(3) : game.log[0].time >= task.limit - 0.001);
  }
});
