// Every task, twist and boss: the fuse may run out, and a good player may win, in normal play and on the last life.
// The long version with random presses, both languages and the last stage is "npm run check:endings".
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { playToTheEnd } from './lib/endings.mjs';
import { stepFor } from '../checks/lib/open.mjs';
import { BOSSES } from '../js/bosses/index.js';
import { KEYS } from '../js/core/plan.js';
import { TASKS } from '../js/tasks/index.js';

const everything = [...KEYS, ...Object.keys(BOSSES).map((id) => 'boss.' + id)];
// where standing still can be enough
const PATIENT = ['catch.dodge'];

for (const key of everything) {
  test(`${key}: the fuse runs out and the ending is drawn`, () => {
    const { ended, stuck } = playToTheEnd(stepFor(key, TASKS), { hands: 'nobody', lives: 1 });
    assert.ok(!stuck);
    if (!PATIENT.includes(key)) {
      assert.equal(ended, 'fail');
    }
  });

  test(`${key}: can be won`, () => {
    // good players slip too, so they get three attempts
    const endings = [0, 1, 2].map((attempt) =>
      playToTheEnd(stepFor(key, TASKS), { hands: 'good', korean: true, attempt }),
    );
    assert.ok(endings.every(({ stuck }) => !stuck));
    assert.ok(endings.some(({ ended }) => ended === 'win'));
  });
}
