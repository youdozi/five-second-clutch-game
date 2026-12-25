# Building a booth game with one person and three kinds of help

Five Second Clutch was made by one person who directed and played, and by tools that did the rest. This is what each of them did, including what did not work.

| Who                                   | What they did                                                                                |
|---------------------------------------|----------------------------------------------------------------------------------------------|
| **The owner**, one person             | Said what the game is for, played every version, chose, rejected, approved. Wrote no code    |
| **Claude**, an AI coding agent        | Wrote the game, the art, the sound, the first tests and the documents. Operated the IDE      |
| **Junie**, the JetBrains coding agent | Reviewed the rules without knowing our opinion, wrote tests for them, built the score export |
| **IntelliJ IDEA**                     | Guarded three rules of this project, inspected, renamed, formatted, ran and debugged         |

## 1. Throwing away a finished game

The first game for this event was a shooting game about waiting for the right moment. It had tests, pictures and documents. The owner played it and said that the controls did not match what they pressed and that it was "no fun or gets boring quickly". A few more rounds did not change that.

An AI can polish the wrong idea very quickly, and all its checks will be green. Only a person playing it can say that it is boring. So the next step was not a better version. It was two rough games, built side by side with plain shapes, and a choice made by playing. This one won.

## 2. "I don't know what to do"

The finished version had short, punchy cues such as "CUT!". The owner's note was that they were too short to know what to do.

Now every cue has a sentence, and a hand shows the gesture on the real object. To check the cues, fresh AI helpers got still pictures and nothing else, and had to say what to do. That is a cheap test for one question only: can it be read at all? In the last full round all 46 cues were read rightly in both languages. We do not call these helpers players.

## 3. Rules that the IDE watches

The whole game rests on "the same seed gives the same run". With it, thousands of runs can be played without a screen, a fault can be repeated, and two versions can be compared drawing call by drawing call.

An agent can break such a rule in one careless line, so it became an inspection in IntelliJ IDEA. The first time it ran, it found 11 places where our own code broke it. Two more rules followed: drawing code only looks, and the arithmetic needs no screen. Planted mistakes prove that all three work.

## 4. Renaming 800 lines without changing the game

The code an AI writes for itself is dense: `lit`, `circ`, `fs`, `at`. A judge or a colleague should not have to read that. Over the IDE's MCP server the agent used IntelliJ's rename refactoring for 16 names in 34 files. Then 226 scenarios were played in the old and the new version, and every drawing call, sound and score was the same.

## 5. The reader who did not write it

This was the most useful step. Junie was asked to review the rules, with values and steps for every finding, and was told nothing about what we thought of the code.

It came back after nine minutes with 14 findings. All 14 were real:

- One task could search forever for a free face and freeze the booth, about once in 33,000 runs.
- Pressing the king at the edge usually hit the one beside him. A player would have thought that the game was unfair, and would have been right.
- Green dots promised a hit on a moving mouth and did not keep it.

The checks we had were many, and they had all passed. They had been written by the agent that wrote the game, so they asked the questions it had already thought of. Junie then wrote 78 tests and proved them by planting 12 mistakes in the game. It also reported what it could not check, which made its work easy to trust and easy to finish.

It was not perfect. A browser check that it could not run was wrong, and one guard was larger than needed. Both were visible, because every result was read as a full diff before it was taken over. [The prompts, the results and what was kept](docs/junie/README.md) are in this repository.

## 6. One question for the debugger

A player presses two hundredths of a second too late, but the last picture they saw was from before that. Does the picture count, or the press? In the IDE's debugger, stopped at exactly that press: last picture at 2.677 s, limit at 2.687 s, press at 2.707 s. The press counts. The result no longer depends on how fast a computer draws.

## What we would tell somebody who tries this

- **Let a person play before anything is polished.** Every large change in this game came from a sentence by the owner, never from a green check.
- **Let two different agents work on it, and do not tell the second one what you think.**
- **Plant mistakes.** A test that has never failed has not shown anything.
- **Make rules the machine can check**, and let the IDE check them.
- **Write down what was not tested.** Here that is every player except the owner, and every real phone and tablet.
