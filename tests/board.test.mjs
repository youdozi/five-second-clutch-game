import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createBoard } from '../js/core/board.js';

function memoryStore(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    get: (key) => values.get(key) ?? null,
    set: (key, value) => values.set(key, value),
  };
}

test('The board ranks the ten best scores and keeps equal scores in arrival order.', () => {
  const store = memoryStore();
  const board = createBoard(store);
  const first = { name: 'KIM', score: 500 };
  const second = { name: 'LEE', score: 500 };
  assert.equal(board.add(first), 1);
  assert.equal(board.add(second), 2);
  assert.equal(board.above(500), second);
  assert.equal(board.above(501), null);

  for (const score of [900, 100, 800, 200, 700, 300, 600, 400, 50]) {
    board.add({ name: `P${score}`, score });
  }
  assert.deepEqual(board.entries.map((entry) => entry.score), [900, 800, 700, 600, 500, 500, 400, 300, 200, 100]);
  assert.deepEqual(board.entries.slice(4, 6).map((entry) => entry.name), ['KIM', 'LEE']);
  assert.equal(board.add({ name: 'LOW', score: 99 }), 0);
  assert.equal(board.add({ name: 'TIE', score: 100 }), 0);
  assert.deepEqual(createBoard(store).entries, board.entries);
});

test('Clearing a board saves its names and scores so they can be restored after reopening.', () => {
  const store = memoryStore();
  const board = createBoard(store);
  board.add({ name: 'ANA', score: 100, stage: 2 });
  board.add({ name: 'BOB', score: 250, stage: 3 });
  const saved = structuredClone(board.entries);
  assert.equal(board.canRestore(), false);

  board.clear();
  assert.deepEqual(board.entries, []);
  const reopened = createBoard(store);
  assert.deepEqual(reopened.entries, []);
  assert.equal(reopened.canRestore(), true);
  reopened.restore();
  assert.deepEqual(reopened.entries, saved);
  assert.deepEqual(createBoard(store).entries, saved);
});

test('A broken stored entry is discarded without losing valid names and scores.', () => {
  const store = memoryStore({
    'fsc.board.v3': JSON.stringify([
      { name: 'AVA', score: 300 }, null, { name: 'BAD', score: 'broken' }, { name: 'BO', score: 100 },
    ]),
  });
  assert.deepEqual(createBoard(store).entries, [{ name: 'AVA', score: 300 }, { name: 'BO', score: 100 }]);
  assert.deepEqual(createBoard(memoryStore({ 'fsc.board.v3': '{broken' })).entries, []);
});