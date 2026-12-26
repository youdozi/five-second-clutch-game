# How JetBrains tools were used

Two tools were used in December 2026:

- **IntelliJ IDEA 2026.2.5** (build IU-262.12573.28) on macOS, in its free mode: no licence, no trial, no sign-in in the IDE.
- **Junie**, the JetBrains coding agent, from its command line (version 26.12.2), signed in by the owner.

The game itself was written by another AI agent, Claude, directed by one person. Claude also operated the IDE, through its command line and through its built-in MCP server. This page lists what was really run. Each part says what it changed in the game.

## Junie

Junie got three jobs, each on a copy of the project. Its [prompts, its results and what was kept](junie/README.md) are in this repository, and so are [the guidelines](../.junie/guidelines.md) it worked with.

1. **A blind review of the rules and tasks.** 14 findings, all of them real. The worst: one task could freeze the game about once in 33,000 runs, and pressing the king at the edge usually hit the one beside him.
2. **Tests for the rules.** 78 tests, proved with 12 planted mistakes. They turned up one more real fault.
3. **A button for the staff** that saves the day's board as a file.

## Three inspections written for this project

The game rests on three promises. They are custom inspections in [the profile](../.idea/inspectionProfiles/Project_Default.xml), each limited to its files by a scope:

| Rule               | Files                              | Reports                                                                               |
|--------------------|------------------------------------|---------------------------------------------------------------------------------------|
| The seed decides   | `js/core`, `js/tasks`, `js/bosses` | `Math.random`, `Date.now`, `document`, `window`, timers, browser storage and the like |
| Drawing only looks | `js/draw`                          | Writing to a run or a task, or calling a function that ends or changes one            |
| No screen needed   | plan, board, arithmetic            | Loading pictures, sound or the page                                                   |

**The first rule found 11 breaks the first time it ran.** The run asked the browser for random numbers, for the clock and for storage by itself. That now lives only in `js/page`, and a check can pass in its own seed, clock and storage instead. This is why the same seed gives the same run, and why whole runs can be tested without a browser.

**Each rule was tested with planted mistakes.** Five lines were added to a copy: a random number in `random.js`, a clock in the wiping task, a page title in a boss, a changed score in the drawing code and a loaded brush in the plan. The next inspection reported exactly these five lines as errors.

These are pattern rules. They catch the ordinary ways of breaking a promise, not every possible one.

## Inspections

|                                                 | Findings | Errors | Warnings | Weak warnings | About wording                     |
|-------------------------------------------------|----------|--------|----------|---------------|-----------------------------------|
| The game as first finished, in long dense lines | 241      | 11     | 137      | 90            | 3                                 |
| After it was made readable                      | 128      | 0      | 58       | 64            | 5, and 1 note about repeated code |
| Now                                             | 67       | 0      | 1        | 62            | 4                                 |

What was done about them:

- 11 breaks of the project's own rule, 63 unused imports, 39 unused local names and 18 unused functions in the first run. Fixed, apart from the wrong reports below.
- Eight page lookups that ran again and again are now found once and kept.
- Copied code that set up the same figure more than once is one function now.
- The options of the main function had no description, so the inspection could not check calls to it. They have one now, and 18 notes went away with it.

**The inspection was wrong once, and we believed it.** It listed three food icons as unused. They are asked for by a name put together at run time. They were deleted, and the picture comparison described below caught it. They are back, with a `noinspection` comment and the reason.

What is left: 60 notes about names the inspection cannot look up, because the types of Node.js and of the test browser are not installed here; the test browser itself, also not installed; one loosely typed test; and four opinions about wording, three of them about British spelling.

## Rename and format

The first finished version had very long lines and many one-letter names. Making it readable without changing the game was a job for the IDE.

- **Rename refactoring**, 16 names over 34 files and 804 lines. For example `lit` became `lighter`, `circ` became `circle`, `fs` became `fillAndStroke`, `hp` became `hearts` and `at` became `drawAt`. A plain search and replace would have been a bad idea for `at`.
- **The formatter**, with the code style in `.idea/codeStyles`, over every script file.

After each step, 226 scenarios were played in Node: every task, twist and boss, whole runs, both languages, simulated players of four levels. Every drawing call, every sound and every score was compared with the version the owner had approved. After the renames and the formatting all 226 were identical.

## Runs started from the IDE

IntelliJ IDEA asks for confirmation before it runs anything on behalf of an agent. **The owner approved these five runs beforehand and approved marking this one folder as trusted. The agent pressed the button for these and for nothing else.** The option to skip the question ("brave mode") stayed off. The IDE used its own throwaway settings folder, which was then deleted.

| Configuration               | Result                                                       |
|-----------------------------|--------------------------------------------------------------|
| Unit tests                  | 183 of 183 passed, with the final code                       |
| Play the game               | The server started and the page answered. Stopped afterwards |
| Browser checks              | 41 of 41 passed in Chrome, at that point of the work         |
| JetBrains inspect           | 83 findings, no errors, at that point of the work            |
| Unit tests, in the debugger | See below                                                    |

### The debug session

**Question:** on the last life a quick win earns half a heart, until a certain moment. A player presses just after that moment, but the last picture they saw was from before it. Who decides, the picture or the press?

Junie's review and one of its tests had pointed at this. The *Unit tests* configuration was started in debug mode with a conditional breakpoint in `burnFuse()` in `js/core/game.js`, at the line where the half heart is lost: stop only if the time being judged is not the time of the last picture. It stopped in `act()`, the function that receives a press, with these values:

|                         | Seconds into the task |
|-------------------------|-----------------------|
| Last picture            | 2.677                 |
| The half heart runs out | 2.687                 |
| The press               | 2.707                 |

So the press is judged at its own moment, 0.020 s too late for the half heart, although the picture still showed it. Before the fix the same press would have earned the half heart.

That is the rule for a mouse press: its own moment counts, not the last picture. A touch can be judged up to 0.035 s later, because a browser may hand it over only after a later picture. At 30 and 20 pictures a second, touches made 40 to 100 ms before the deciding moment counted at least as often as at 60. That is the range that was measured, with simulated touches; closer to the moment it can be less. [METHODOLOGY.md](METHODOLOGY.md) says how it was checked.

After this stop the debugger could no longer read values from the other test processes, so the session was stopped there.

## Command line

```sh
npm run inspect    # idea inspect, on a copy, with .idea/inspectionProfiles
npm run format     # idea format, with .idea/codeStyles
```

Both use a throwaway settings folder, so an IDE that is open on the same computer keeps its settings. [tools/jetbrains.mjs](../tools/jetbrains.mjs) is the whole script.

## Not done

- No profiler, no Rider, no JetBrains Air.
- Junie was used only from the command line, not inside the IDE.
- No pictures of the IDE in this repository.

## Project files

| `.idea/`                                              | Purpose                                                                                          |
|-------------------------------------------------------|--------------------------------------------------------------------------------------------------|
| `runConfigurations/`                                  | Play the game, Unit tests, Browser checks, JetBrains inspect. All four were started from the IDE |
| `inspectionProfiles/`, `scopes/`                      | What the inspection checks, with the three project rules                                         |
| `codeStyles/`                                         | What the formatter applies                                                                       |
| `modules.xml`, `five-second-clutch.iml`, `.gitignore` | Project structure. Personal workspace files are left out                                         |
