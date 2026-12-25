Review the rules and the task code of this browser game for real faults. Read .junie/guidelines.md first.

Look at js/core, js/tasks and js/bosses. Start with js/core/game.js, js/core/plan.js, js/core/board.js and js/core/controls.js, then go through every task and every boss.

Look for things a player or the staff of an event booth would notice: a wrong score or heart, a task that can get stuck, a win or a loss given wrongly, input that is lost or counted twice, a text that says something the task does not do, a difference between two runs with the same seed, state that leaks from one run into the next, a board that loses or mixes up entries, an error that would stop the game.

Do not change any file. Do not report style or naming.

For every finding give: file and line, what happens, the exact steps or values that lead to it, how sure you are (certain, likely, maybe), and the smallest fix. Check each one against the code before you report it, and run code in Node where that settles it. Order them by how much they hurt. If a file has no fault, say so. Finish with a short list of what you did not look at.
