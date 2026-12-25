// Tests the tests: plants one mistake at a time in a copy of the game and expects the right test file to notice it.
// usage: node checks/planted-mistakes.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

// [test file that has to fail, file with the mistake, right, wrong]
const MISTAKES = [
  ['score', 'js/core/game.js', '110 + 16 * run.level', '100 + 16 * run.level'],
  ['score', 'js/core/game.js', 'Math.min(run.streak - 1, 15)', 'Math.min(run.streak - 1, 14)'],
  ['comeback', 'js/core/game.js', 'run.halfHearts >= 2', 'run.halfHearts >= 3'],
  ['comeback', 'js/core/game.js', 'if (run.heart && !run.burnt) {', 'if (run.heart) {'],
  ['plan', 'js/core/plan.js', 'here.has(id) || recent.includes(id)', 'here.has(id)'],
  ['plan', 'js/core/plan.js', 'stage === 5 ? \'final\' : bosses[stage - 1]', 'stage === 5 ? \'beam\' : bosses[stage - 1]'],
  ['repeat', 'js/core/random.js', 'let a = s >>> 0;', 'let a = 1;'],
  ['repeat', 'js/core/game.js', 'rngOf(run.seed + 7919 * (run.index + 1)', 'rngOf(1 + 7919 * (run.index + 1)'],
  ['fuse', 'js/core/game.js', 'time >= task.limit &&', 'time >= task.limit * 1.1 &&'],
  ['fuse', 'js/tasks/catch.js', 'return game.win(clamp(1.35 - task.near / 420), task.near < 160);', 'return game.fail(\'bomb\');'],
  ['board', 'js/core/board.js', 'const SIZE = 10;', 'const SIZE = 9;'],
  ['board', 'js/core/board.js', 'store.set(BACKUP, JSON.stringify(board.entries));', 'store.set(BACKUP, \'[]\');'],
  ['board-csv', 'js/core/board-csv.js', 'if (FORMULA.test(text)) {', 'if (false) {'],
  ['letters', 'js/core/game.js', 'entry.savedAt = game.modeTime;', 'entry.savedAt = -9;'],
  ['review', 'js/core/controls.js', 'targets((i * h) / sling.flightPace).forEach', 'targets(0).forEach'],
  ['review', 'js/core/controls.js', 'const aimed = all.filter((q) => q.i === s.target);', 'const aimed = [];'],
];

const copy = mkdtempSync(join(tmpdir(), 'five-second-mistakes-'));
let missed = 0;
try {
  for (const name of ['js', 'checks', 'tests', 'package.json', 'serve.mjs']) {
    cpSync(join(ROOT, name), join(copy, name), { recursive: true });
  }
  for (const [suite, path, right, wrong] of MISTAKES) {
    const file = join(copy, path);
    const source = readFileSync(file, 'utf8');
    assert.equal(source.split(right).length, 2, `${path} must contain this once: ${right}`);
    writeFileSync(file, source.replace(right, wrong));
    const { status, stdout } = spawnSync(process.execPath, ['--test', `tests/${suite}.test.mjs`], {
      cwd: copy,
      encoding: 'utf8',
      timeout: 30000,
    });
    writeFileSync(file, source);
    // a crash or a time-out is not a test that noticed something
    const failed = (stdout.match(/^not ok \d+ - .*/gm) || []).map((line) => line.replace(/^not ok \d+ - /, ''));
    const noticed = status === 1 && failed.length > 0;
    missed += noticed ? 0 : 1;
    console.log(`${noticed ? 'noticed' : 'MISSED '}  ${path}: ${right}  ->  ${wrong}`);
    if (noticed) {
      console.log(`         by ${suite}: ${failed[0]}${failed.length > 1 ? ` (and ${failed.length - 1} more)` : ''}`);
    }
  }
} finally {
  rmSync(copy, { recursive: true, force: true });
}
console.log(`${MISTAKES.length - missed} of ${MISTAKES.length} mistakes noticed`);
process.exitCode = missed ? 1 : 0;
