# How the game was made and checked

## The problem

A booth at an esports event has a queue. Each fan gets a few minutes, on a machine they have never touched, with people watching. Most games are wrong for that:

- They need an explanation, and somebody from the staff has to give it.
- A beginner is out after a few seconds, or a good player blocks the machine.
- Whoever loses early has nothing to look forward to.
- When nobody plays, the screen shows a menu.

## The answer

| Problem at the booth  | What the game does                                                                                                                                      | How it was checked                                            |
|-----------------------|---------------------------------------------------------------------------------------------------------------------------------------------------------|---------------------------------------------------------------|
| Nobody knows the game | Every task is one everyday action: cut, press, pull, wipe, turn. The cue names it and shows the hand movement on the real thing before the clock starts | Reading tests with fresh helpers, described below             |
| The queue             | A run ends by itself. No task can hold it up                                                                                                            | Longest simulated run: 177 s. Every task ends when left alone |
| Beginners             | A first run starts in a practice room with three free mistakes. Time gets shorter, targets stay easy to hit                                             | A simulated beginner plays about 100 s                        |
| Losing early          | The last life is the best one: quick wins give half hearts, and two bring a life back                                                                   | 10 tests about the comeback and the last heart                |
| Watching              | Loud pictures for winning and losing, a boss after every five tasks, a grand final                                                                      | Looked at, picture by picture                                 |
| An empty booth        | The game plays by itself, then shows the board                                                                                                          | A browser check waits for it                                  |
| The staff             | One press starts. The board can be saved, cleared and brought back. A broken picture does not stop the run                                              | Browser checks plant such a fault                             |

## How it was made

One person had the idea of what the game should be for, chose between versions, played them and said what was wrong. An AI coding agent, Claude, wrote the game, the tests and these documents. Junie, the JetBrains agent, reviewed the rules, wrote tests for them and built the score export. IntelliJ IDEA did the inspections, renames and formatting. See [how JetBrains tools were used](JETBRAINS.md).

**1. An earlier game was dropped.** The first idea was a different game: watch, wait and shoot at the right moment. After several rounds the owner's notes were that the controls did not match what they pressed, that it was "no fun or gets boring quickly", and that hand feel and presentation were weak. It was polished and tested, and it was not fun. So it was left behind.

**2. Two rough prototypes, side by side.** One was a 60-second arena where a drawn line becomes a dash. The other was a chain of five-second tasks with eight of them ready. They had plain shapes and were built only to be played. The owner played both and chose this one.

**3. Then the full game, and three plain notes.** The owner's notes on the finished version were that the instructions were too short to know what to do, that pressing and dragging felt awkward, and that the pictures were a let-down. The answer was more than a polish:

- Each cue got a full sentence and a moving hand that shows the gesture on the real object.
- Presses are taken while the cue is still up, targets are larger than they look, a drag may start a little beside the thing, and letting go outside the window counts.
- Every task was drawn again, with people who react.

The owner then approved it.

**4. Getting it ready for other people.** The code was made readable without changing the game, inspected, reviewed by a second agent, and tested again.

## How it was checked

**Reading tests.** Fresh AI helpers that had never seen the game got only still pictures of the cues and had to say what to do. In the last full round they were right on 46 of 46 cues in Korean and 46 of 46 in English, and sure of themselves on 32 and 35. This shows that a cue can be read. It does not show that a person in a noisy hall reads it in two seconds.

**Simulated players.** Four levels of skill with human-like delay and error, and five lazy ways of playing, 120 runs each, at 60 pictures a second:

| Player                                                    | Middle score | Middle length | Becomes champion |
|-----------------------------------------------------------|--------------|---------------|------------------|
| Beginner                                                  | 6,170        | 103 s         | 3%               |
| Average                                                   | 24,565       | 151 s         | 95%              |
| Good                                                      | 38,795       | 161 s         | 93%              |
| Unhurried, on a trackpad                                  | 7,685        | 119 s         | 13%              |
| Lazy tricks: nothing, one spot, anywhere, circles, wiping | 0 to 1,180   | 37 to 48 s    | 0%               |

They showed where a task was unfair and where a trick paid. The game became easier because of the owner's notes: the average simulated player used to win 40% of the runs and now wins 95%. The owner played that version and kept it. So a win is common, and the score is what separates people.

**Slower computers.** These numbers are for 60 pictures a second. With a mouse, a computer that draws fewer does not make the rules harder. The same 120 runs, with the share of champions (`node checks/balance.mjs 120 1 30 60` for 30 pictures and a steady hand, `30 30` for a waiting one):

| Pictures a second | Average, steady hand | Good, steady hand | Average, hand waits for each picture | Good, hand waits for each picture |
|-------------------|----------------------|-------------------|--------------------------------------|-----------------------------------|
| 60                | 95%                  | 93%               | 95%                                  | 93%                               |
| 30                | 94%                  | 92%               | 81%                                  | 96%                               |
| 20                | 93%                  | 91%               | 73%                                  | 83%                               |

A steady hand acts 60 times a second whatever the screen shows, as a person can. The simulated player first acted only once per picture. Then it often misses the moment it is waiting for, mostly in "Stop it!" and at the cannon king. That is a fault of the hand, not of a rule. Every task, twist and boss was also played alone at 60, 30 and 20 pictures a second with a steady hand, and at 15, 12 and uneven ones too. None was solved less often than chance explains, and dodging gets a little easier. In a real Chrome that drew only 30 or only 20 pictures, the steady hand solved 92 of 97 tasks both times. That was measured once; there is no command for it here.

**Touch on a slower computer.** One thing did get harder there, and only with touch. A browser may hand over a touch only after a later picture. With simulated touches in Chrome that was up to 32 ms after the touch at 60 pictures a second, up to 50 ms at 30 and up to 115 ms at 20 (`node checks/touch-delay.mjs`; the longest of several measurements). With a mouse there was no such delay.

So by the time a touch was heard, a later picture could already have decided. With these longest delays, all touches made 60 ms before the end of the time counted at 60 pictures a second, and none at 20. The half heart, the falling bomb, the beam, the shield, the balloon, the hammer and the king's eyes had the same fault. A first repair only dated the touch back, and that does not undo a decision. An independent review found this.

- With touch, and only if a picture takes longer than 18 ms, the game now waits two and a half pictures, at most 0.2 s, before it settles something that a touch in time could have prevented. If the time is up, the picture stands still for so long. Nothing is shown as failed and then taken back.
- At 60 pictures a second a touch is judged one or two pictures after its own moment, at most 0.035 s. On a slower computer it is dated back to 0.016 s after it.
- With a mouse nothing waits, and nothing changed at 60 pictures a second.

`node checks/late-touch.mjs` plays 15 such moments with the longest delays, and the tasks that depend most on timing. Touches made 40 to 100 ms before the moment count at 30 and 20 pictures a second at least as often as at 60. That does not hold for every touch closer to the moment: on the dial, touches in the last 10 ms count less often on a slower computer. The average simulated player solves:

| Task                      | Mouse, 60 | Touch, 60 | Touch, 30 | Touch, 20 | Touch, 20, before |
|---------------------------|-----------|-----------|-----------|-----------|-------------------|
| Stop the needle           | 80%       | 78%       | 77%       | 77%       | 69%               |
| Stop it twice             | 78%       | 73%       | 75%       | 74%       | 64%               |
| Stop it in a moving zone  | 73%       | 70%       | 71%       | 72%       | 68%               |
| Pump the balloon          | 99%       | 98%       | 98%       | 98%       | 94%               |
| Fly through the gaps      | 94%       | 91%       | 92%       | 93%       | 83%               |

The price is that a loss is shown up to 0.2 s later there. All of this was measured with simulated touches, not on a real phone or tablet.

So `npm run check:runs` and `npm run check:input` say something about the game only on a computer that is not busy. There, too, the hand waits for each picture, and on a busy computer the presses also arrive late.

**Tests without a browser.** 183 tests: score, comeback, plan, repeatability, fuse, board, every ending of every task, every picture on a stand-in canvas. 16 planted mistakes check the tests themselves.

**Real browsers.** Chrome, Safari's engine and Firefox: buttons, keys, touch, letters, the staff panel, the attract screen, an upright phone, a fault in the middle of a run. Real presses, drags and touches on every task.

**Comparison with the approved version.** While the code was cleaned up, 226 scenarios were played in both versions, and every drawing call, sound and score had to be the same.

**An upright phone.** The game is wide, so on an upright phone the picture and the cue would be tiny. There it asks to be turned sideways. A run in progress waits, and goes on by itself a moment after turning. A press that was held when the phone was turned counts as let go.

- The notice appears when three things are true: the window is upright, it is at most 500 px wide, and the main pointer is a finger. So a narrow window on a computer does not get it, and neither does an upright booth screen or tablet, which is wider.
- It never blocks play. Whoever cannot turn the screen presses "Play like this" and goes on upright. It asks again only after the screen has been turned sideways and back.
- The orientation is not locked.

## What went wrong

- **A freeze reached the owner's version.** If the time ran out in the sorting task, the drawing code failed on every picture and the run stood still. Earlier checks had only looked at tasks that were played. Now every task, twist and boss is also left alone, pressed at random and lost on purpose, and one failed picture can no longer stop a run.
- **A second freeze was found by Junie**, in a different task, about once in 33,000 runs.
- **The inspection said three icons were unused, and they were deleted.** They were in use. The comparison caught it.
- **Filming the video turned up one more fault.** The name is saved with the third letter, but the simulated hand still pressed OK out of habit, and that press started a new run at once. A press within the first second after the last letter is ignored now.
- **Our own tests agreed with our own mistakes.** Fourteen real faults were found by a reader who had not written the game.

## What has not been checked

- Real people, apart from the owner. The word "fan" in these documents means the person the game is made for, not somebody who has played it.
- Real phones, tablets, touch tables and trackpads.
- A whole day at a booth.
