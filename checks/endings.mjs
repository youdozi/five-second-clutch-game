// The long version of tests/endings.test.mjs: every task, twist and boss on its first stage and on the last,
// left alone, pressed at random and played well, with three lives and with one, in both languages.
// usage: node checks/endings.mjs [key,key,...]
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { stepFor } from './lib/open.mjs';
import { BOSSES } from '../js/bosses/index.js';
import { KEYS } from '../js/core/plan.js';
import { TASKS } from '../js/tasks/index.js';

if (isMainThread) {
  const everything = [...KEYS, ...Object.keys(BOSSES).map((id) => 'boss.' + id)];
  const wanted = process.argv[2] ? process.argv[2].split(',') : everything;
  const count = {};
  const problems = [];
  const work = async () => {
    for (let key = wanted.shift(); key; key = wanted.shift()) {
      const result = await new Promise((resolve, reject) => {
        new Worker(new URL(import.meta.url), { workerData: key }).on('message', resolve).on('error', reject);
      });
      problems.push(...result.problems);
      for (const [ending, times] of Object.entries(result.count)) {
        count[ending] = (count[ending] || 0) + times;
      }
    }
  };
  await Promise.all(Array.from({ length: Math.max(2, availableParallelism() - 2) }, work));
  const total = Object.values(count).reduce((sum, times) => sum + times, 0);
  console.log(`${total} endings drawn:`, count);
  console.log(problems.length ? problems.join('\n') : 'all fine');
  process.exitCode = problems.length || !total ? 1 : 0;
} else {
  const { HANDS, playToTheEnd } = await import('../tests/lib/endings.mjs');
  const key = workerData;
  const first = stepFor(key, TASKS);
  const count = {};
  const problems = [];
  for (const stage of new Set([key === 'boss.final' ? 5 : key.startsWith('boss.') ? 1 : first.stage, 5])) {
    for (const hands of Object.keys(HANDS)) {
      for (const lives of [3, 1]) {
        for (const korean of [true, false]) {
          const name = `${key} stage ${stage}, ${hands}, lives ${lives}, ${korean ? 'ko' : 'en'}`;
          try {
            const { ended, stuck } = playToTheEnd({ ...first, stage, half: stage > 2 }, { hands, lives, korean });
            const ending = `${hands}: ${ended || 'none'}`;
            count[ending] = (count[ending] || 0) + 1;
            if (stuck) {
              problems.push(`STUCK ${name}`);
            }
          } catch (error) {
            problems.push(`ERROR ${name}: ${error.message} ${/js\/[\w/]+\.js:\d+/.exec(error.stack)?.[0]}`);
          }
        }
      }
    }
  }
  parentPort.postMessage({ count, problems });
}
