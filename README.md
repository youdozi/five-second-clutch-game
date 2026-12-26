# Five Second Clutch

**A booth game of five-second tasks. Cut the right wire, fling a burger into a mouth, hit the real king. Fail twice and the last life begins, and that is where the comeback is.**

![A run of Five Second Clutch](docs/media/play.gif)

**[Play it in the browser](https://youdozi.github.io/five-second-clutch-game/)**

## Who it is for

- **Fans at an event booth.** There is a queue, everybody has two or three minutes, and most of them have never seen the game. Every task shows what to do on the real thing before the clock starts. One finger or one mouse button does everything.
- **The staff who run the booth.** Left alone, the game plays by itself and then shows the board. It starts with one press, a run ends by itself in under three minutes, and the day's scores can be saved and cleared.

It was made for Category 3, Event Mini Game, of the Cloud9 x JetBrains hackathon.

## Play

Online: <https://youdozi.github.io/five-second-clutch-game/>

On your own computer you need [Node.js](https://nodejs.org) 20 or newer and this repository:

```sh
git clone https://github.com/youdozi/five-second-clutch-game.git
cd five-second-clutch-game
```

From then on nothing has to be installed and no network is needed. One command starts it:

```sh
node serve.mjs
```

Then open <http://localhost:5005/>. If the port is taken: `node serve.mjs 5006`.

The folder also runs as it is from any static web host, in a sub-folder too.

### The rules

- Each task lasts about five seconds. A cue says and shows what to do. You may start while it is still up.
- Five stages of five tasks, each with a boss at the end. Time gets shorter. The targets do not get harder to hit.
- You have three lives. Quick and exact answers score more, and so do streaks.
- **On the last life every quick win gives half a heart. Two halves bring a life back**, so a run that looked lost can still end in the final.
- A first run starts in a practice room, where three mistakes are free.
- The ten best scores go on the board with three letters.

There are 36 tasks and twists and 5 bosses. The order is new every run.

| Key | What it does                         |
|-----|--------------------------------------|
| Esc | Pause                                |
| M   | Sound                                |
| L   | Korean or English                    |
| R   | Calm mode: no shaking, fewer flashes |

Everything also has a button. Nothing in a run needs the keyboard.

## At a booth

| What           | How                                                                                                              |
|----------------|------------------------------------------------------------------------------------------------------------------|
| Attract screen | After 20 seconds without a player the game plays by itself, then shows the board. One press starts a new visitor |
| Names          | Three letters by touch or keyboard. Rude ones are refused                                                        |
| Staff panel    | `Shift+Alt+B` opens it outside a run: save the board as a CSV file, clear it, or bring the cleared one back      |
| Fixed set-up   | `?lang=en` or `?lang=ko`, `?calm=1`. `?seed=7` repeats the same run                                              |
| Faults         | A task whose picture fails is dropped without costing a life, and the run goes on                                |

Scores stay in the browser of that one machine. Nothing is sent anywhere.

## How it is built

Plain JavaScript modules and a canvas. No build step, no packages at run time, no image and no sound files: every picture is drawn and every sound is made in code.

```
js/core/     the run: plan, score, hearts, input, board. The same seed gives the same run
js/tasks/    one file per task, with its rules and its drawing
js/bosses/   the five bosses
js/draw/     brushes, people, stage, screens. Reads the run and never changes it
js/page/     the page: canvas, pointer, keys, sound, storage, the staff panel
tests/       runs in Node, without a browser
checks/      runs in real browsers, or plays thousands of tasks
.idea/       the IntelliJ IDEA project: inspections, scopes, code style, run configurations
.junie/      the guidelines Junie worked with
```

- [How JetBrains tools were used](docs/JETBRAINS.md)
- [How the game was made and checked](docs/METHODOLOGY.md)
- [The story of building it with AI](AI_SHOWCASE.md)

## Checks

```sh
npm test                 # rules, plan, score, board, every ending, every picture. A few seconds
npm run check:tests      # plants 16 mistakes and expects the tests to notice each one
npm run check:endings    # every task on two stages, played, left alone and pressed at random
npm run balance          # simulated players of four levels, and five lazy tricks
npm run inspect          # the IntelliJ IDEA inspections with the project's own rules
```

These need the network once: `npm install`. They use the Chrome that is installed on the computer. For Safari's engine and Firefox: `npx playwright install webkit firefox`, then `node checks/browser.mjs webkit,firefox`.

```sh
npm run check            # buttons, keys, board, staff panel, attract screen, upright phone, faults
npm run check:input      # real presses, drags and touches on every task
npm run check:runs       # whole runs, with frame times
npm run pictures         # pictures of every task to look at
```

## Known limits

- It has not been tried on a real phone, tablet or touch table yet. Touch was checked with simulated touches in a desktop browser.
- The numbers about difficulty come from simulated players at 60 pictures a second. [At 30 and 20](docs/METHODOLOGY.md) a steady hand wins about as often. The only person who has play-tested it is its owner.
- On an upright phone the picture is very small. The game asks to turn the phone and keeps the run meanwhile. Whoever cannot turn it can play on upright.
- The board belongs to one machine. Two machines have two boards.
- The three-letter filter knows common rude words in English and Korean, not every one.

## Licence

[MIT](LICENSE). All pictures, music and sounds are original and made in code. This is an independent hackathon entry. It is not made, approved or sponsored by Cloud9 or JetBrains.

---

## 한국어 요약

**5초 클러치**는 행사 부스에서 줄 서서 한 판씩 하는 5초 과제 게임입니다. 선 자르기, 음식 날려 먹이기, 진짜 왕 맞히기처럼 짧은 과제가 이어지고, 과제마다 무엇을 해야 하는지 실제 물건 위에 먼저 보여 줍니다.

- **바로 하기:** <https://youdozi.github.io/five-second-clutch-game/>
- **내 컴퓨터에서 실행:** 저장소를 받은 뒤 Node.js 20 이상에서 `node serve.mjs`를 실행하고 <http://localhost:5005/>를 엽니다. 설치할 것도, 인터넷도 필요 없습니다.
- **조작:** 손가락 하나나 마우스 버튼 하나로 모두 합니다.
- **규칙:** 목숨은 셋, 스테이지는 다섯, 스테이지 끝마다 보스가 있습니다. 마지막 목숨에서는 빨리 성공할 때마다 하트 반 개를 얻고, 반 개 두 개가 모이면 목숨이 돌아옵니다. 첫 판은 연습실에서 시작하고 실수 세 번까지는 괜찮습니다.
- **부스 운영:** 20초 동안 아무도 안 누르면 혼자 시연하고 순위표를 보여 줍니다. 직원은 `Shift+Alt+B`로 순위표를 CSV 파일로 저장하거나, 지우거나, 되돌립니다.
- **한계:** 실제 휴대폰, 태블릿, 터치 테이블에서는 아직 해 보지 않았습니다. 난이도 숫자는 가상 플레이어로 초당 60장 화면에서 잰 것이고, 사람은 만든 이 한 명만 해 봤습니다. 휴대폰을 세로로 들면 그림이 아주 작아서 옆으로 돌려 달라고 안내하며, 하던 판은 기다립니다.
