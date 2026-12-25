import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boardCsv } from '../js/core/board-csv.js';

test('the file has the useful columns in the order of the board and leaves the board alone', () => {
  const entries = [
    { name: '김', score: 900, stage: 6, id: 'private' },
    { name: 'LEE', score: 800, stage: 2, id: 'other' },
    { score: 500 },
  ];
  const before = structuredClone(entries);
  assert.equal(
    boardCsv(entries),
    '\ufeffRank,Name,Score,Stage (6 = champion)\r\n1,김,900,6\r\n2,LEE,800,2\r\n3,,500,\r\n',
  );
  assert.deepEqual(entries, before);
  assert.equal(boardCsv([]), '\ufeffRank,Name,Score,Stage (6 = champion)\r\n');
});

test('commas, quotes and line breaks stay inside their cell', () => {
  assert.equal(
    boardCsv([{ name: 'Kim, "Ace"\r\nLee', score: 10, stage: 1 }]),
    '\ufeffRank,Name,Score,Stage (6 = champion)\r\n1,"Kim, ""Ace""\r\nLee",10,1\r\n',
  );
});

test('nothing in the file can start a formula', () => {
  const names = ['=1+1', '+1', '-1', '@cmd', '\ttext', '\r=2'];
  const lines = boardCsv(names.map((name) => ({ name, score: 10, stage: 1 })));
  for (const name of names) {
    assert.ok(lines.includes(`'${name}`), JSON.stringify(name));
  }
});
