Write a unit test suite for the rules of this browser game. Read .junie/guidelines.md first, then the existing tests in tests/ so yours fit in with them.

What to cover:
1. Score: what a solved task pays, how quality, level and streak change it, the bonus on the last life, and that a miss pays nothing.
2. Streaks: they grow with every solved task, stop growing the multiplier at the limit, and start over after a miss.
3. The last life and the comeback: when it begins, what a fast or a slow success gives back, when a heart returns, and when the run ends.
4. The order of a run: five stages of five tasks and a boss, the final boss last, never the same task twice within a stage or close together, what a first-time player gets, and that twists appear only when they may.
5. Repeating a run: the same seed and the same input give exactly the same run, another seed gives another one.
6. The fuse: for every task, twist and boss, doing nothing ends it within its time and with the right outcome. Some are won by holding out, find out which and say so in the test.
7. The board: order, size, equal scores, names, clearing it and bringing it back, and a broken entry in storage.

How:
- Use node:test and node:assert, no new packages. Put the tests in tests/ as score.test.mjs, comeback.test.mjs, plan.test.mjs, repeat.test.mjs, fuse.test.mjs and board.test.mjs, and shared helpers in tests/lib/.
- Test through createGame, planOf and createBoard, as a caller would. Do not copy the formulas from the source into the tests: work out expected numbers by hand for clear cases and write them down.
- A test name says in a full sentence what holds. Few strong tests rather than many weak ones.
- Do not change any file outside tests/. If you find a fault in the game, write the test that shows it, mark it with todo, and report it.
- All tests together must finish within 30 seconds.
- Prove the tests: for each file, plant two mistakes in the source one after the other, run the tests, see which test fails, and put the source back exactly as it was. Report every mistake you planted and the test that caught it. Improve the tests where a mistake got through.

Finish with npm test and tell me the number of tests, the time, the planted mistakes and anything you could not cover.
