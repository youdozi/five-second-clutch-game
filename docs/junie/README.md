# What Junie did here

Junie, the JetBrains coding agent (command line version 26.12.2), was given three jobs on 26 December 2026. Each job ran on a copy of the project. The result was read as a full diff, and only the good parts were taken over. Junie never worked in this folder directly.

The three prompts are here word for word: [review](1-review.md), [tests](2-tests.md), [export](3-export.md). Each one tells Junie to read [the guidelines](../../.junie/guidelines.md) first. No setting was changed and no extension added.

| Job | Time | What came back | What was kept |
|---|---|---|---|
| Review of rules and tasks | 9 min 15 s | 14 findings, no file changed | All 14 were real. All are fixed, by the main agent |
| Tests for the rules | 5 min 57 s | 78 tests, 12 planted mistakes, 3 more suspected faults | All tests, with the changes described below |
| Saving the board for the staff | 2 min 13 s | A button, a small module, tests, a browser check | The feature, with a simpler formula guard and a repaired browser check |

## The review

Junie was not told what we thought of the code or where a fault might be. Every finding was judged on its own before anything was changed.

| # | Finding | What it did to a player | Fix |
|---|---|---|---|
| 1 | "Find this one" could search forever for a face that was not taken yet | **The game froze.** About one run in 33,000 | It takes any other face when all pairs are used up |
| 2 | On the last life, holding out to the end could not earn the half heart | A win that gave nothing | Where the task is to hold out, the heart does not burn |
| 3 | A shield pointing the right way let a tomato through when frames were missing | An undeserved loss on a slow computer | The crossing counts, not the single picture |
| 4 | A press on the king at the edge threw at the one beside him | 158 of 395 simulated presses hit somebody else | The throw goes at the king that was pressed: 0 of 395 |
| 5 | The last moment of the bucket shuffle was judged by where the buckets were going to be | A right press could count as wrong | Judged by the bucket under the finger |
| 6 | A press just after the half heart ran out still earned it, until the next picture | A gift that depended on the frame rate | Judged at the moment of the press |
| 7 | Something held while the game paused was let go on return | A lost throw | It goes back to its place |
| 8 | The green dots promised a hit on a moving mouth, and it missed | Up to 121 misses in 400 green moments | The dots look ahead: 0 misses in 3,200 |
| 9 | A new throw could start after the time was up | A win after the end | Refused |
| 10 | One stroke over all wires could win where one wire had to stay | A trick | The stroke counts every wire once it has cut one |
| 11 | A fast stroke jumped over the sleeping cat | A trick, or luck | The whole stroke is tested |
| 12 | One could walk under a hammer that was already down | It looked wrong | The hammer is a wall from close by too |
| 13 | One tomato could hit two kings | A gift | One tomato, one king |
| 14 | In the picture of the win the last cable hung beside its socket | It looked wrong | The cable sits in its socket |

These faults had survived our own tests, the simulated balance runs and a check of every ending. [tests/review.test.mjs](../../tests/review.test.mjs) now holds 13 tests for them. All 13 pass, and all 13 fail when they are run against the code from before the review.

## The tests

78 tests came back for score, comeback, plan, repeatability, fuse and board. While writing them, Junie marked three more things as faults:

- A twist of a task could appear in the practice room before the plain task had ever been seen. Real, fixed in `js/core/plan.js`.
- Finding 6 from the review, met again from the other side. The first fix had not covered it fully. Fixed now.
- Two falling-object tasks end up to 0.35 s after the fuse. Not a fault: the last object is already in the air and may land. The test now allows it and says why.

Changed by us: the tests marked "to do" became ordinary tests once the faults were fixed, the check of early twists covers 256 runs, and the check with planted mistakes moved to [checks/planted-mistakes.mjs](../../checks/planted-mistakes.mjs), prints one line per mistake and has 16 instead of 12.

## Saving the board

The staff panel has one more button. It saves the names and scores as a CSV file, so the board can be cleared for the next day without losing the winners. The board and the panel stay as they are, and "cancel" keeps the focus.

- Kept: the module, the button, the texts, the file name with the date, the tests.
- Simplified: the guard against values that a spreadsheet would run as a formula. The first version also covered wide and invisible characters. Names in this game have three letters from A to Z.
- Repaired: Junie had no browser for its browser check and said so. In the browser the check failed. The file was right, but the check read it in a way that drops the first character. It now reads the raw bytes.

## What this showed

The blind review was the most useful part. The game had been checked by the agent that wrote it, and those checks asked that agent's questions. A second reader with the same rules and no opinion found a freeze, a boss that could hardly be hit at the edge and a promise that the picture did not keep.
