// A browser may hand over a touch only after a later picture has been drawn. This plays that order: first the pictures, then
// the touch with its own time stamp.
//   node checks/late-touch.mjs
// First the moments that a touch can only just save, then the tasks that depend most on a moment, solved by the simulated
// player.
import { MOMENTS, share, solved } from './lib/late-touches.mjs';

const TRIES = 400;
const RATES = [60, 30, 20];
const BEFORE = [0.04, 0.06, 0.08, 0.1];
const TIMED = ['stop', 'stop.two', 'stop.move', 'pump', 'fly', 'fly.stars', 'boss.cannon'];
const percent = (value) => `${Math.round(value * 100)}%`;
const columns = (cells) => Object.fromEntries(cells);

console.log('Touches that still count, at 60 / 30 / 20 pictures a second, by how long before the moment they are made');
let worse = 0;
const moments = {};
for (const name of Object.keys(MOMENTS)) {
  moments[name] = columns(
    BEFORE.map((before) => {
      const shares = RATES.map((pictures) => share(name, pictures, before));
      worse += shares.some((value) => value < shares[0]) ? 1 : 0;
      return [`${before * 1000} ms`, shares.map(percent).join(' / ')];
    }),
  );
}
console.table(moments);

console.log(`\nSolved by the average simulated player, ${TRIES} tries`);
const tasks = {};
for (const key of TIMED) {
  tasks[key] = columns([
    ['mouse, 60', percent(solved(key, 60, false, TRIES))],
    ...RATES.map((pictures) => [`touch, ${pictures}`, percent(solved(key, pictures, true, TRIES))]),
  ]);
}
console.table(tasks);
if (worse) throw new Error(`${worse} times worse than at 60 pictures`);
console.log('nowhere worse than at 60 pictures');
