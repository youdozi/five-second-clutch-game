# Working on Five Second Clutch

A browser game for an event booth. Plain JavaScript modules, a canvas, no build step and no packages at run time.

## Where things are

- `js/core/` holds the run: `game.js` (steps, score, hearts, input), `plan.js` (which task comes when), `board.js`, `controls.js`.
- `js/tasks/` and `js/bosses/` hold one file per task. Each file has the rules and the drawing of that task.
- `js/draw/` paints. It reads the run and never changes it.
- `js/page/` is the only part that knows about the page, the clock, storage and the browser's own random numbers.
- `tests/` runs in Node without a browser, on a canvas that swallows every stroke. `checks/` needs a browser.

## Rules that must hold

- The same seed gives the same run. Rules and tasks use `game.random()`; effects that do not count use `game.chance()`.
- Nothing in `js/core`, `js/tasks` or `js/bosses` asks for `Math.random`, a clock, `window` or `document`.
- Drawing never changes the run. A run without a picture ends the same as one with a picture.
- The task's words, its picture, its difficulty and its order are settled. Do not change them.
- Every text exists in Korean and English.
- Both a mouse and a finger can do everything.

## Style

- 120 columns, two spaces, single quotes, semicolons.
- Names in full words. A comment says why, not what, in a short plain sentence.
- No new packages.

## Commands

- `npm test` runs the tests in Node.
- `npm start` serves the game at http://localhost:5005/.
