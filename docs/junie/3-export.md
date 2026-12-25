Add one small thing for the staff of the booth: saving the board of the day as a file. Read .junie/guidelines.md first, then js/core/board.js, js/page/main.js, index.html, style.css and the part of checks/browser.mjs about the staff panel.

What the staff need: at the end of the day they want the names and scores to announce the winners or to keep them, before they clear the board for the next day. The panel that opens with Shift+Alt+B already asks before clearing. Give it one more button that saves the scores as a CSV file. It must work without a network.

Requirements:
- The button shows only when there is something to save. It leaves the board as it is and keeps the panel open, so the staff can clear afterwards.
- Look at what a board entry really contains and pick the columns that help the staff. Opens correctly in a spreadsheet program, also with Korean settings. A value must never be read as a formula.
- The file name contains the date of the day.
- Text in Korean and English like the other buttons. The keyboard still works: Y clears, N or Escape closes. The safe choice stays the one that has the focus.
- Making the text of the file is a plain function without page or clock, in js/core/, with unit tests in tests/. Only js/page/ touches the page, and the clock is read there.
- Extend checks/browser.mjs with one check: the staff save the file, its content is right, the board is untouched. That check needs a browser and may not run here; say so if it does not.
- The game itself does not change: no task, word, picture, sound or rule.
- Keep it small. If you think a part is not worth it, leave it out and say so.

Run npm test at the end and tell me what you changed, what you decided and what you could not check.
