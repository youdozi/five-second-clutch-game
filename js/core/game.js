// The run: a cue that says and shows what to do, then five seconds; three lives, five stages, and the last-life rule.
import { BOSSES } from '../bosses/index.js';
import { GOLD, WHITE } from '../draw/brush.js';
import { moved } from '../draw/hints.js';
import { createPicture } from '../draw/picture.js';
import { audio, sfx } from '../page/audio.js';
import { device } from '../page/device.js';
import { TASKS } from '../tasks/index.js';
import { beat } from './beat.js';
import { createBoard, isRude, letterAt, readJson, titleOf } from './board.js';
import { createEffects, createShow, stepShow } from './effects.js';
import { clamp, lerp } from './math.js';
import { TASKS_BEFORE_BOSS, bpmOf, keyOf, levelOf, planOf, speedOf } from './plan.js';
import { rngOf } from './random.js';

const HISTORY = 'fsc.seen.v2';
// after this many seconds the run goes straight to the grand final
const LONG_RUN = 132;
// time gets shorter from stage to stage; targets never get hard to hit
const TIGHTER = [0.95, 0.8, 0.62, 0.5, 0.42];
// and never shorter than this many times what an unhurried player on a trackpad needs
const AT_LEAST = [1.4, 1.05, 0.96, 0.92, 0.88];
// a boss walks on for this long before his cue
const ENTRANCE = 0.95;
// The browser may hand over a touch only after a later picture. At 60 pictures a second it is one or two pictures late, never
// more than HEARD_LATE, and is judged at the last picture. A slower computer takes longer: there the touch is dated back to
// ONE_PICTURE after its own moment.
const HEARD_LATE = 0.035;
const ONE_PICTURE = 0.016;
// a computer is slow when a picture takes longer than this; a touch can then be this many pictures on its way
const SLOW_PICTURE = 0.018;
const ON_ITS_WAY = 2.5;
const LONGEST_WAIT = 0.2;

const NO_STORE = { get: () => null, set() {} };
const NO_SOUND = new Proxy({}, { get: () => () => {} });

/**
 * One game, from the title to the board.
 * @param {object} [options] all of them are for the checks; the page itself passes a seed at most
 * @param {boolean} [options.headless] rules only: no sound, no pictures and no storage
 * @param {number|null} [options.seed] the same seed gives the same run
 * @param {{get: Function, set: Function}} [options.store] where the board and the history are kept
 * @param {object[]|null} [options.plan] play these steps instead of a drawn plan
 * @param {object|null} [options.history] what this device has already seen
 * @param {function(): number} [options.pickSeed] where a normal run gets its seed
 * @param {function(): number} [options.chance] for confetti and the like, never for the rules
 */
export function createGame({
  headless = false,
  seed = null,
  store = headless ? NO_STORE : device.store,
  plan = null,
  history: fixedHistory = null,
  pickSeed = headless ? () => 1 : device.newSeed,
  chance = device.chance,
} = {}) {
  const game = {
    mode: 'title',
    now: 0,
    wall: 0,
    calm: false,
    // in the demo the page's buttons cover the corner of the score: nothing is drawn there right of this line
    demoEdge: Infinity,
    korean: true,
    run: null,
    modeTime: 0,
    idle: 0,
    paused: false,
    headless,
    log: [],
    faults: [],
    fresh: true,
  };
  const pointer = { x: 640, y: 420, down: false, contact: false, touch: false };
  // how long a picture takes at present; one slow picture is remembered for a moment
  let pictureTime = 0;
  const board = createBoard(store);
  const show = createShow();
  const effects = createEffects(game, show, chance, headless);
  const host = {
    pointer,
    effects,
    chance,
    get sound() {
      return headless || game.mode === 'demo' ? NO_SOUND : sfx;
    },

    get wall() {
      return game.wall;
    },

    get korean() {
      return game.korean;
    },

    get calm() {
      return game.calm;
    },

    zoomIn(v) {
      show.zoom = Math.max(show.zoom, v);
    },

    shake(v) {
      show.shake = Math.min(1, show.shake + v);
    },

    freeze(s) {
      show.hold = Math.max(show.hold, s);
    },
    result: null,
    gag: 0,

    // How long a touch that was made in time may still be on its way. For so long the rules put off whatever such a touch
    // could prevent. With a mouse, and at 60 pictures a second, nothing is put off.
    get wait() {
      return pointer.touch && pictureTime > SLOW_PICTURE ? Math.min(pictureTime * ON_ITS_WAY, LONGEST_WAIT) : 0;
    },
    // how far the game has gone on since the touch that is being judged
    late: 0,

    // the right move during the cue starts the clock at once
    begin() {
      const run = game.run;
      if (run && run.phase === 'live' && run.time < 0) {
        run.time = 0;
        run.early = true;
      }
    },
  };
  const live = () => game.mode === 'play' || game.mode === 'demo';

  // ------------------------------------------------------------ run
  function start(demo = false) {
    const fixed = seed != null;
    const history = fixedHistory || (fixed ? { runs: 0, seen: {} } : readJson(store, HISTORY, { runs: 0, seen: {} }));
    const newcomer = fixed || game.fresh || !history.runs;
    const runSeed = !demo && fixed ? seed : pickSeed();
    game.mode = demo ? 'demo' : 'play';
    game.modeTime = 0;
    game.idle = 0;
    beat.start(game.now, bpmOf(1, 0));
    host.sound.start();
    game.log = [];
    show.particles.length = show.trail.length = 0;
    host.result = null;
    show.dark = 0;
    pointer.down = false;
    game.run = {
      seed: runSeed,
      demo,
      newcomer,
      plan: plan ? plan.slice() : planOf(runSeed, history, newcomer),
      index: -1,
      lives: 3,
      helmets: newcomer ? 3 : 1,
      halfHearts: 0,
      score: 0,
      shownScore: 0,
      streak: 0,
      bestStreak: 0,
      wins: 0,
      closeCalls: 0,
      perfects: 0,
      revives: 0,
      losses: 0,
      stage: 0,
      startedAt: game.now,
      phase: 'out',
      nextAt: 0,
      task: null,
      level: 0,
      seen: new Set(),
      phrasesSeen: new Set(),
      sinceLost: 9,
      sinceHalf: 9,
      sinceRevive: 9,
      bossWins: 0,
      bestPoints: 0,
      photoNumber: 0,
    };

    if (!demo && seed == null) {
      history.runs++;
      game.history = history;
      game.fresh = false;
    }

    if (demo) {
      game.run.index = (TASKS_BEFORE_BOSS + 1) * Math.floor(chance() * 4) - 1 + Math.floor(chance() * 3);
      game.run.helmets = 0;
      game.run.score = 0;
    }
    effects.confetti(pointer.x, pointer.y, 26);
    show.zoom = 0.5;
    stageCard(game.run.plan[game.run.index + 1].stage, 0.9);
  }

  function stageCard(s, len = 1.25) {
    const run = game.run;
    run.stage = s;
    run.phase = 'stage';
    run.phaseTime = 0;
    run.id = null;
    run.task = null;
    host.result = null;
    show.camera.z = 1;
    beat.set(bpmOf(s, 0), game.now);
    run.nextAt = beat.snap(game.now, len);
    if (s === 5) {
      run.heartsStaked = run.lives - 1;
      run.lives = 1;
      run.halfHearts = 0;
      run.lostAt = -1;
      run.score += 1500 * run.heartsStaked;
      host.sound.clutch();
    }

    if (s > 1) {
      host.sound.stage(s);
      if (run.helmets) {
        run.hatsOff = game.now;
        run.helmets = 0;
      }
    }
  }

  // How long the cue stays: long enough to read the line once if the player has not met the task, a glance if they have.
  const readTime = (q) => {
    const s = q || ['', ''];
    return game.korean ? s[0].length * 0.06 : s[1].length * 0.033;
  };

  function nextTask() {
    const run = game.run;
    run.index++;
    const step = run.plan[run.index];
    const definition = step.boss ? BOSSES[step.id] : TASKS[step.id];
    const key = keyOf(step.boss ? 'boss.' + step.id : step.id, step.variant);
    run.step = step;
    run.id = step.id;
    run.variant = step.variant;
    run.definition = definition;
    run.words = step.variant ? definition.variants[step.variant] : definition;
    run.boss = !!step.boss;
    run.key = key;
    run.level = levelOf(step.stage, step.half);
    run.sinceResult = 0;
    run.phase = 'live';
    run.why = null;
    run.retry = run.lastKey === key;
    run.lastKey = key;
    run.clutch = run.lives === 1;
    run.heart = run.clutch && run.lives < 3;
    run.burnt = false;
    run.early = false;
    run.gotHeart = 0;
    const before = (fixedHistory || game.history || { seen: {} }).seen[key] || 0;
    Object.assign(host, {
      result: null,
      level: run.level,
      stage: step.stage,
      pace: speedOf(step.stage, step.half),
      variant: step.variant,
      opening: step.stage === 1,
      firstTime: !run.seen.has(key),
      known: before > 1,
      gag: Math.floor(chance() * 1e6),
      random: rngOf(run.seed + 7919 * (run.index + 1) + (run.tries || 0) * 131),
    });
    run.seen.add(key);
    run.lastTick = 99;
    run.sinceWords = 0;
    pointer.down = false;
    show.trail.length = 0;
    show.camera.x = 640;
    show.camera.y = 380;
    show.camera.z = 1;
    const task = (run.task = definition.make(host));
    run.line = (task.line || run.words.line)?.map((text, i) => moved(text, !i, pointer.touch));
    const reading = readTime(run.line);
    run.entrance = run.boss && host.firstTime ? ENTRANCE : 0;
    run.cueLength =
      run.entrance +
      (!host.firstTime ? 0.5 : before > 1 ? 0.45 + reading * 0.55 : 0.7 + reading + (run.index < 1 ? 0.35 : 0));
    run.time = -run.cueLength;
    run.overtime = 0;
    run.acted = false;
    run.sinceAction = 0;
    run.phraseKey = '';
    task.limit =
      task.fixedLimit ??
      Math.max(
        (task.limit / Math.pow(host.pace, task.paceEffect || 1)) * TIGHTER[step.stage - 1],
        (task.comfortable || 0) * AT_LEAST[step.stage - 1],
      ) *
      (host.firstTime ? (step.stage < 3 ? 1.15 : 1.06) : 1) *
      (run.clutch ? 0.92 : 1);
    host.limit = task.limit;
    if (task.follow) {
      task.x = clamp(pointer.x, 70, 1210);
    }
    run.heartAt = task.timed ? task.limit * 0.985 : task.par + (task.limit - task.par) * (host.firstTime ? 0.5 : 0.42);
    beat.set(bpmOf(step.stage, step.half) + (run.clutch ? 6 : 0), game.now);
    host.sound.slam();
    if (run.entrance) {
      host.sound.roar();
    }
    show.shake = Math.min(1, show.shake + (run.boss ? 0.3 : 0.1));
    if (show.particles.length > 60) {
      show.particles.splice(0, show.particles.length - 60);
    }

    if (!run.demo && game.history) {
      game.history.seen[key] = (game.history.seen[key] || 0) + 1;
    }
  }

  host.speed = () => {
    const task = game.run.task;
    const t = Math.max(0, game.run.time);
    const p = task.par * 0.5;
    return clamp(1 - (t - p) / Math.max(0.45, task.limit - p));
  };

  // closes the task and writes one line about it in the log
  function close(kind, q) {
    const run = game.run;
    run.phase = 'out';
    run.sinceResult = 0;
    run.phaseTime = 0;
    host.result = kind;
    game.log.push({
      index: run.index,
      id: run.id,
      variant: run.variant,
      key: run.key,
      stage: run.step.stage,
      level: run.level,
      result: kind,
      clutch: run.clutch,
      time: +run.time.toFixed(3),
      cue: +(run.early ? 0 : run.cueLength).toFixed(2),
      limit: +run.task.limit.toFixed(3),
      quality: +(q || 0).toFixed(3),
      at: +(game.now - run.startedAt).toFixed(3),
    });
    return game.log[game.log.length - 1];
  }

  // quality = 0 to 1, how early or how exact
  host.win = (quality, perfect) => {
    const run = game.run;
    if (host.result) return;
    host.begin();
    const q = clamp(quality);
    const entry = close('win', q);
    run.streak++;
    run.bestStreak = Math.max(run.bestStreak, run.streak);
    run.wins++;
    if (run.boss) {
      run.bossWins++;
    }
    const multiplier = (1 + Math.min(run.streak - 1, 15) * 0.1) * (run.clutch ? 2 : 1);
    const points =
      Math.round(
        ((run.boss ? (run.id === 'final' ? 900 : 500) + 500 * q : 110 + 16 * run.level + 190 * q) * multiplier) / 5,
      ) * 5;
    run.score += points;
    entry.points = points;
    run.points = points;
    if (points > run.bestPoints) {
      run.bestPoints = points;
      run.photoNumber++;
      run.bestWord = run.words;
    }
    const left = 1 - run.time / run.task.limit;
    const narrow = !run.task.timed && !run.boss && left < 0.16;
    const great = perfect || q > 0.8;
    if (narrow) {
      run.closeCalls++;
    }

    if (great) {
      run.perfects++;
    }
    run.call = narrow
      ? ['아슬아슬!', 'SO CLOSE!']
      : run.boss
        ? ['격파!', 'BOSS DOWN!']
        : great
          ? ['완벽!', 'PERFECT!']
          : q > 0.5
            ? ['좋아!', 'NICE!']
            : ['성공!', 'GOT IT!'];
    run.callColour = narrow ? '#ff8a3d' : great || run.boss ? GOLD : WHITE;
    let pause = run.boss ? 1 : 0.56;
    run.gotHeart = 0;
    if (run.heart && !run.burnt) {
      run.halfHearts++;
      run.sinceHalf = 0;
      run.gotHeart = 1;
      entry.heart = 1;
      host.sound.half();
      if (run.halfHearts >= 2) {
        run.halfHearts = 0;
        run.lives++;
        run.revives++;
        run.gotHeart = 2;
        run.sinceRevive = 0;
        entry.revive = 1;
        run.call = ['하트 부활!', 'LIFE BACK!'];
        run.callColour = '#ff8fc0';
        host.sound.revive();
        host.freeze(0.14);
        effects.confetti(640, 300, 90);
        pause = 0.95;
      }
    }
    host.sound.won(run.id, run.streak);
    if (great || narrow) {
      host.sound.perfect();
    }
    host.freeze(run.boss ? 0.1 : 0.045);
    host.zoomIn(run.boss ? 0.8 : great ? 0.45 : 0.3);
    if (run.id === 'final') {
      run.champ = true;
      run.bonus = 3000 + 1000 * run.lives;
      run.score += run.bonus;
      run.duration = game.now - run.startedAt;
      run.phase = 'champ';
      run.phaseTime = 0;
      run.nextAt = game.now + 4.2;
      host.sound.champ();
      for (let i = 0; i < 4; i++) {
        effects.confetti(200 + i * 290, 200, 60);
      }
      return;
    }
    finish(pause);
  };

  // say = [ko, en]: what went wrong and what was right, in a few words
  host.fail = (why, say) => {
    const run = game.run;
    if (host.result) return;
    const entry = close('fail', 0);
    entry.why = why;
    run.why = say || (why === 'time' && run.task.lateText) || ['시간이 다 됐어요', 'Out of time'];
    if (typeof run.why === 'function') {
      run.why = run.why();
    }
    run.streak = 0;
    run.sinceLost = 0;
    run.losses++;
    show.shake = 0.8;
    host.freeze(0.09);
    if (run.step.stage === 1 && run.helmets > 0) {
      run.helmets--;
      run.saved = true;
      entry.saved = 1;
      host.sound.helmet();
      host.sound.failed(run.id, why);
      return finish(1.3);
    }
    run.saved = false;
    run.lives--;
    run.lostAt = run.lives;
    if (run.lives <= 0) {
      run.nextAt = game.now + 1.7;
      run.phase = 'dead';
      run.duration = game.now - run.startedAt;
      host.sound.over();
      return;
    }
    host.sound.failed(run.id, why);
    if (run.lives === 1) {
      run.halfHearts = 0;
      run.last = true;
      return finish(1.15);
    }
    finish(1.15);
  };

  function finish(min) {
    const run = game.run;
    const n = run.plan[run.index + 1];
    run.nextAt = beat.snap(game.now, min);
    if (run.nextAt - game.now > min + 0.18) {
      run.nextAt -= 15 / beat.bpm;
    }
    const late = game.now - run.startedAt > LONG_RUN;
    run.toFinal = late && run.step.stage < 5;
    run.faster = !run.toFinal && n && n.stage === run.step.stage && n.half && !run.step.half;
    run.toBoss = !run.toFinal && n && n.boss && run.id !== 'final';
    if (run.faster) {
      host.sound.faster();
    }

    if (run.toBoss) {
      host.sound.warn();
    }
  }

  // called when the pause after a task is over
  function advance() {
    const run = game.run;
    if (run.demo && (run.lives <= 0 || run.wins > 7)) return attract(1);
    if (run.phase === 'stage' || run.phase === 'last') return nextTask();
    if (run.phase === 'dead' || run.phase === 'champ') return run.demo ? attract(1) : result();
    if (run.last) {
      run.last = false;
      if (run.id !== 'final' && run.step.stage < 5) {
        run.phase = 'last';
        run.phaseTime = 0;
        host.result = null;
        show.camera.z = 1;
        host.sound.clutch();
        run.nextAt = beat.snap(game.now, run.lastSeen ? 0.9 : 1.7);
        run.lastSeen = 1;
        const n = run.plan[run.index + 1];
        run.then = run.toFinal || n.stage !== run.step.stage;
        if (!run.then) return;
        run.phase = 'out';
      }
    }

    // the last boss is fought until somebody falls
    if (run.id === 'final') {
      run.index--;
      run.tries = (run.tries || 0) + 1;
      return nextTask();
    }

    if (run.toFinal) {
      run.index = run.plan.length - 2;
      return stageCard(5, 1.8);
    }

    if (run.plan[run.index + 1].stage !== run.step.stage) {
      const s = run.plan[run.index + 1].stage;
      return stageCard(s, s === 5 ? 1.8 : 1.25);
    }
    nextTask();
  }

  function result() {
    const run = game.run;
    const entry = {
      score: run.score,
      name: '',
      stage: run.champ ? 6 : run.step.stage,
      id: device.newId(chance),
    };
    const best = board.entries[0];
    run.ahead = board.above(run.score);
    run.wasBest = run.score > 0 && (!best || run.score > best.score);
    run.entry = entry;
    run.place = run.score > 0 ? board.add(entry) : 0;
    if (game.history) {
      store.set(HISTORY, JSON.stringify(game.history));
    }
    run.title = titleOf(run);
    game.mode = 'result';
    game.modeTime = 0;
    game.idle = 0;
    host.result = null;
    pointer.down = false;
    beat.set(116, game.now);
    game.entry = run.place ? { letters: [], sinceRefused: 9, done: 0 } : null;
    if (run.place === 1) {
      effects.confetti(320, 250, 70);
      host.sound.crowd(1);
    }
    ui();
  }

  let ui = () => {};

  // ------------------------------------------------------------ three letters for the board
  // 'A'-'Z', '<' or 'ok'
  function type(ch) {
    const entry = game.entry;
    if (!entry || entry.done) return false;
    if (ch === '<') {
      entry.letters.pop();
      host.sound.tick();
      return true;
    }

    if (ch !== 'ok' && entry.letters.length < 3) {
      entry.letters.push(ch);
      host.sound.press();
      entry.drawAt = game.modeTime;
    }

    if (ch === 'ok' && !entry.letters.length) {
      entry.done = 1;
      return true;
    }

    if (ch === 'ok' || entry.letters.length === 3) {
      const name = entry.letters.join('');
      if (isRude(name)) {
        entry.letters = [];
        entry.sinceRefused = 0;
        host.sound.wrong();
        return true;
      }
      game.run.entry.name = name;
      entry.done = 1;
      entry.savedAt = game.modeTime;
      board.save();
      host.sound.named();
      effects.confetti(972, 300, 30);
    }
    return true;
  }

  // ------------------------------------------------------------ nobody here: show the game, then the board
  function attract(n) {
    game.mode = 'attract';
    game.modeTime = 0;
    game.attractPage = n;
    game.fresh = true;
    game.run = null;
    host.result = null;
    game.entry = null;
    show.particles.length = 0;
    beat.set(116, game.now);
    ui();
  }

  function idleTick(dt) {
    if (game.mode === 'play' || headless) return;
    game.idle += dt;
    if ((game.mode === 'title' || game.mode === 'result') && game.idle > 20) {
      demo();
      return;
    }

    if (game.mode === 'demo' && game.modeTime > 24) {
      attract(1);
    }

    if (game.mode === 'attract' && game.modeTime > (game.attractPage === 1 ? 7 : 5)) {
      if (game.attractPage === 1) {
        game.attractPage = 2;
        game.modeTime = 0;
      } else {
        demo();
      }
    }
  }

  function demo() {
    game.fresh = true;
    start(true);
    game.demoBot = game.makeBot ? game.makeBot(game, (t, x, y) => act(t, x, y, game.now, false)) : null;
    ui();
  }

  // ------------------------------------------------------------ input: acts inside the event, judged at the event's own time
  function input(kind, x, y, now, touch) {
    const down = kind === 'down';
    if (game.mode === 'demo' || game.mode === 'attract') {
      if (down) {
        pointer.x = x;
        pointer.y = y;
        if (!headless) {
          show.presses.push({ x, y, t: 0 });
        }
        start();
        ui();
      }
      return;
    }

    if (kind !== 'move' || game.mode !== 'title') {
      game.idle = 0;
    }
    act(kind, x, y, now, touch);
  }

  // the half heart goes first, then the time is up
  function burnFuse(time) {
    const { run } = game;
    const { task } = run;
    if (host.result) return;
    // where the task is to hold out to the end, holding out is what earns the half heart
    if (run.heart && !run.burnt && !task.timed && time > run.heartAt) {
      run.burnt = true;
      run.sinceBurnt = 0;
      host.sound.burnt();
    }
    if (time >= task.limit && !(task.timeout && task.timeout())) {
      host.sound.boom();
      host.fail('time');
    }
  }

  function act(kind, x, y, now, touch) {
    const px = pointer.x;
    const py = pointer.y;
    const down = kind === 'down';
    pointer.x = x;
    pointer.y = y;
    pointer.touch = !!touch;
    if (down) {
      pointer.down = pointer.contact = true;
      if (!headless) {
        show.presses.push({ x, y, t: 0 });
      }
    }

    if (kind === 'up') {
      pointer.down = pointer.contact = false;
    }

    if (game.paused) {
      if (down) {
        pause(false);
      }
      return;
    }

    if (game.mode === 'title') {
      if (down) {
        start();
        ui();
      }
      return;
    }

    if (game.mode === 'result') {
      if (down && game.modeTime > 0.35) {
        const k = letterAt(x, y);
        if (game.entry && !game.entry.done && k) {
          if (k !== 'again') {
            type(k);
            return;
          }
        } else if (game.entry && !game.entry.done) return;
        // the third letter saves the name. Whoever still presses OK out of habit wants to see the board, not a new run
        if (k && k !== 'again' && game.modeTime - game.entry?.savedAt < 1) return;
        start();
        ui();
      }
      return;
    }

    if (pointer.contact && kind === 'move' && !headless) {
      show.trail.push([x, y, game.wall]);
      if (show.trail.length > 24) {
        show.trail.shift();
      }
    }

    // who has read enough may go on
    const run = game.run;
    if (!run) return;
    if (down && run.phase === 'out' && host.result === 'fail' && run.sinceResult > 0.5 && !run.demo) {
      run.nextAt = Math.min(run.nextAt, game.now + 0.05);
      return;
    }

    if (down && run.phase === 'last' && run.phaseTime > 0.45) {
      run.nextAt = Math.min(run.nextAt, game.now + 0.05);
      return;
    }
    if (run.phase !== 'live' || !run.task) return;
    const task = run.task;
    const since = now - game.now;
    const last = run.time + run.overtime;
    let t = last;
    let made = last;
    const standing = show.hold > 0;
    if (run.time >= 0 && since < 0 && host.wait) {
      made = Math.max(0, last + since);
      t = standing ? last : Math.min(last, made + ONE_PICTURE);
    } else if (run.time >= 0 && !standing) {
      const shift = since < 0 ? clamp(since + HEARD_LATE, -0.15, 0) : Math.min(since, 0.05);
      t = made = Math.max(0, last + shift);
    }
    // the press is judged at its own moment, and so is the fuse
    burnFuse(made);
    if (host.result) return;
    if (!host.wait || t >= run.time) return play(task, kind, x, y, t, px, py);
    // the points, too, are those of that moment
    const shown = run.time;
    host.late = shown - t;
    run.time = t;
    play(task, kind, x, y, t, px, py);
    host.late = 0;
    if (!host.result) {
      run.time = shown;
    }
  }

  function play(task, kind, x, y, t, px, py) {
    const { run } = game;
    if (kind === 'down') {
      run.acted = true;
      run.sinceAction = 0;
      if (task.down) {
        task.down(x, y, t);
      }
      if (!host.result) {
        show.zoom = Math.max(show.zoom, 0.06);
      }
    } else if (kind === 'move') {
      if (task.move) {
        task.move(x, y, t, px, py);
      }
      if (Math.hypot(x - px, y - py) > 6 && (pointer.down || task.crank || task.follow || task.timed) && run.time > 0) {
        run.acted = true;
        run.sinceAction = 0;
      }
    } else {
      if (task.up) {
        task.up(x, y, t);
      }
    }
  }

  function pause(p) {
    if (game.paused === p) return;
    game.paused = p;
    if (p && live()) {
      // the release may never arrive: what is being dragged goes back instead of flying off later
      game.run?.task?.letGo?.();
    }
    if (!headless) {
      if (p) {
        audio.suspend();
      } else {
        audio.resume();
      }
    }
  }

  // the pointer the player should see now: open or closed hand, finger, sponge, or a plain ring
  function cursor() {
    if (game.paused || !live()) return 'press';
    const run = game.run;
    if (game.mode === 'demo' || !run || run.phase !== 'live' || !run.task) return 'ring';
    return run.task.cursor ? run.task.cursor(pointer.x, pointer.y) : 'ring';
  }

  // ------------------------------------------------------------ frame
  // seconds of game wall clock, hitches already removed
  function step(now) {
    const dt = Math.max(0, now - game.now);
    game.now = now;
    pictureTime = Math.max(dt, pictureTime * 0.9);
    game.wall += dt;
    game.modeTime += dt;
    const h = Math.min(show.hold, dt);
    const sd = dt - h;
    show.hold -= h;
    idleTick(dt);
    if (game.entry) {
      game.entry.sinceRefused += dt;
    }
    stepShow(show, game.wall, dt);
    if (!live()) return;
    if (game.mode === 'demo' && game.demoBot) {
      game.demoBot();
    }
    const run = game.run;
    if (!run) return;
    run.sinceLost += dt;
    run.sinceHalf += dt;
    run.sinceRevive += dt;
    run.shownScore += (run.score - run.shownScore) * (1 - Math.exp(-dt * 14));
    const cl = run.lives === 1 && (run.phase !== 'stage' || run.stage === 5) && run.phase !== 'champ';
    show.dark += ((cl ? 1 : 0) - show.dark) * (1 - Math.exp(-dt * 7));
    if (run.phase === 'live') {
      const t0 = run.time;
      run.time += sd;
      if (t0 < 0 && run.time > 0) {
        run.time = Math.min(run.time, 1 / 60);
      }
      run.sinceWords += dt;
      run.sinceAction += dt;
      const task = run.task;
      const { wait } = host;
      // The time is up, but a touch made before that may still arrive: until then the picture stands still.
      const over = wait && !task.timeout ? Math.max(0, run.time - task.limit) : 0;
      run.time -= over;
      run.overtime += over;
      if (run.entrance && t0 < -run.cueLength + 0.42 && run.time >= -run.cueLength + 0.42) {
        show.shake = 1;
        host.sound.boom();
      }
      if (task.update) {
        task.update(run.time, sd - over);
      }
      const q = task.phrase && task.phrase();
      if (q && q.kind !== run.phraseKey) {
        run.phraseKey = q.kind;
        run.sinceWords = 0;
        run.newPhrase = !run.phrasesSeen.has(q.kind);
        run.phrasesSeen.add(q.kind);
        run.sinceAction = 0;
        run.acted = false;
      }
      burnFuse(run.time + run.overtime - wait);
      if (run.burnt) {
        run.sinceBurnt += dt;
      }
      if (!host.result && !task.timed) {
        const left = (task.limit - run.time) / task.limit;
        if (left < 0.4 && !(wait && left < 0)) {
          const q = Math.floor((task.limit - run.time) * 4);
          if (q !== run.lastTick) {
            run.lastTick = q;
            host.sound.tick(left < 0.2);
          }
        }
      }
    } else {
      run.sinceResult += sd;
      run.phaseTime = (run.phaseTime || 0) + dt;
      if (run.phase === 'champ' && !headless && chance() < dt * 7) {
        effects.confetti(120 + chance() * 1040, 120 + chance() * 200, 22);
      }
      if (now >= run.nextAt) {
        advance();
      }
    }

    if (host.result && run.task && run.phase !== 'champ' && !game.calm) {
      const q = 1 - Math.exp(-dt * 9);
      const e = run.task.cameraTarget || [640, 400];
      const z = host.result === 'fail' ? 1.09 : 1.07;
      show.camera.z += (z - show.camera.z) * q;
      show.camera.x += (lerp(640, e[0], 0.14) - show.camera.x) * q;
      show.camera.y += (lerp(380, e[1], 0.2) - show.camera.y) * q;
    }
  }

  // One broken picture must not stop the evening: the run leaves that task, without a lost life, and goes on. The checks read G.faults.
  function recover(err) {
    game.faults.push(String((err && err.stack) || err));
    const run = game.run;
    if (!live() || !run) return;
    run.faults = (run.faults || 0) + 1;
    run.nextAt = game.now;
    if (run.phase === 'dead' || run.phase === 'champ' || run.phase === 'stage' || run.phase === 'last') return;

    // the last boss is repeated until somebody falls, so stop if he cannot be drawn
    if (run.id === 'final' && run.faults > 2) {
      run.phase = 'dead';
      run.duration = game.now - run.startedAt;
      return;
    }
    run.phase = 'out';
    run.phaseTime = 0;
    run.sinceResult = 0;
    run.task = null;
    host.result = null;
  }

  // how busy the music is: 0 quiet, 1 normal, 2 on a streak, 3 boss, 4 last life, 5 champion
  function musicLayer() {
    const run = game.run;
    if (!live() || game.mode === 'demo') return 0;
    if (run.phase === 'champ') return 5;
    if (run.lives === 1) return 4;
    if (run.boss && run.task) return 3;
    return run.streak >= 6 ? 2 : 1;
  }

  function clearBoard() {
    board.clear();
    if (game.run) {
      game.run.place = 0;
    }
    game.entry = null;
  }

  Object.assign(game, {
    host,
    boardStore: board,
    step,
    recover,
    input,
    cursor,
    start,
    pause,
    type,
    attract,
    demo,
    clearBoard,
    musicLayer,
    // called whenever the page's buttons may have to change
    onChange(callback) {
      ui = callback;
    },
    stageNumber: () => (live() && game.run ? game.run.stage : 0),
  });
  Object.defineProperty(game, 'board', { get: () => board.entries });
  const picture = createPicture(game, show);
  return Object.assign(game, picture);
}
