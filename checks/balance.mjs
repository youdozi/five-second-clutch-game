// Plays whole runs without a screen and counts how they go. The players are simulated: four levels of skill and five lazy ways.
// They showed where a task was unfair or a trick paid. They do not show whether people have fun.
// usage: node checks/balance.mjs [runs] [first seed]
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { LAZY } from './lib/lazy.mjs';
import { createGame } from '../js/core/game.js';
import { rngOf } from '../js/core/random.js';
import { SKILL, createBot } from '../js/page/demo.js';

function playRun(kind, seed) {
  const game = createGame({ headless: true, seed });
  const random = rngOf(seed * 31 + 7);
  let now = 0;
  const send = (type, x, y) => game.input(type, x, y, now, false);
  const hand = SKILL[kind] ? createBot(game, kind, random, send) : LAZY[kind](game, random, send);
  game.step(0);
  game.start();
  while (game.mode === 'play' && now < 400) {
    now += 1 / 60;
    hand();
    game.step(now);
  }
  const { run, log } = game;
  return {
    score: run.score,
    seconds: run.duration,
    champion: !!run.champ,
    comeback: run.revives > 0,
    tasks: log.map(({ key, result }) => [key, result === 'win']),
  };
}

const at = (list, share) => list.toSorted((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * share))];
const percent = (list, test) => Math.round((100 * list.filter(test).length) / list.length);

if (isMainThread) {
  const runs = Number(process.argv[2] || 120);
  const firstSeed = Number(process.argv[3] || 1);
  const kinds = [...Object.keys(SKILL), ...Object.keys(LAZY)];
  const PART = 20;
  const jobs = [];
  for (const kind of kinds) {
    for (let from = 0; from < runs; from += PART) {
      jobs.push({ kind, from: firstSeed + from, to: firstSeed + Math.min(runs, from + PART) });
    }
  }
  const results = Object.fromEntries(kinds.map((kind) => [kind, []]));
  const work = async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      const { kind } = job;
      const part = await new Promise((resolve, reject) => {
        new Worker(new URL(import.meta.url), { workerData: job }).on('message', resolve).on('error', reject);
      });
      results[kind].push(...part);
    }
  };
  await Promise.all(Array.from({ length: Math.max(2, availableParallelism() - 2) }, work));

  const table = {};
  for (const [kind, list] of Object.entries(results)) {
    const scores = list.map((run) => run.score);
    const seconds = list.map((run) => run.seconds);
    table[kind] = {
      'middle score': at(scores, 0.5),
      'best score': Math.max(...scores),
      'middle seconds': Math.round(at(seconds, 0.5)),
      'longest seconds': Math.round(Math.max(...seconds)),
      'champion %': percent(list, (run) => run.champion),
      'comeback %': percent(list, (run) => run.comeback),
    };
  }
  console.log(`${runs} runs each, seeds from ${firstSeed}. Simulated players only.`);
  console.table(table);

  // how often each task is solved, for the four skills
  const solved = {};
  for (const kind of Object.keys(SKILL)) {
    for (const [key, won] of results[kind].flatMap((run) => run.tasks)) {
      const cell = ((solved[key] ??= {})[kind] ??= { won: 0, all: 0 });
      cell.all++;
      cell.won += won ? 1 : 0;
    }
  }
  const share = (cell) => (cell?.all > 5 ? Math.round((100 * cell.won) / cell.all) : '-');
  const rows = Object.entries(solved).sort(([a], [b]) => a.localeCompare(b));
  console.log('Solved, in percent of the times it came up (- = too few):');
  console.table(
    Object.fromEntries(
      rows.map(([key, cells]) => [
        key,
        Object.fromEntries(Object.keys(SKILL).map((kind) => [kind, share(cells[kind])])),
      ]),
    ),
  );
} else {
  const { kind, from, to } = workerData;
  parentPort.postMessage(Array.from({ length: to - from }, (_, i) => playRun(kind, from + i)));
}
