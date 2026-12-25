// Every task by its short name. The order matters: a seed picks tasks by walking this list.
import { bugsTask } from './bugs.js';
import { catchTask } from './catch.js';
import { copyTask } from './copy.js';
import { cupsTask } from './cups.js';
import { cutTask } from './cut.js';
import { flyTask } from './fly.js';
import { guardTask } from './guard.js';
import { linkTask } from './link.js';
import { pumpTask } from './pump.js';
import { slingTask } from './sling.js';
import { sneakTask } from './sneak.js';
import { sortTask } from './sort.js';
import { spinTask } from './spin.js';
import { spotTask } from './spot.js';
import { stopTask } from './stop.js';
import { wipeTask } from './wipe.js';

export const TASKS = {
  cut: cutTask,
  copy: copyTask,
  sneak: sneakTask,
  stop: stopTask,
  catch: catchTask,
  spot: spotTask,
  sling: slingTask,
  spin: spinTask,
  wipe: wipeTask,
  bugs: bugsTask,
  sort: sortTask,
  pump: pumpTask,
  guard: guardTask,
  link: linkTask,
  cups: cupsTask,
  fly: flyTask,
};
