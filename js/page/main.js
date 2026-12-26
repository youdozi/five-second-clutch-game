// The page around the game: canvas size, pointer and keys, buttons, the staff panel, and the frame loop.
import { boardCsv } from '../core/board-csv.js';
import { createGame } from '../core/game.js';
import { audio, musicTick } from './audio.js';
import { CURSORS } from './cursors.js';
import { createBot } from './demo.js';
import { device } from './device.js';
import { createTurnNotice } from './turn.js';

const { store } = device;
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d', { alpha: false, desynchronized: false });

// ?seed=7 repeats a run, ?lang=en and ?calm=1 set up a machine at a booth
const address = new URLSearchParams(location.search);
const seed = address.has('seed') ? Number(address.get('seed')) >>> 0 : null;
const language = address.get('lang') || store.get('fsc.lang') || navigator.language || 'en';
const savedCalm = store.get('fsc.calm');
const wantsCalm = savedCalm ? savedCalm === '1' : matchMedia('(prefers-reduced-motion: reduce)').matches;

const game = createGame({ seed });
game.korean = language.toLowerCase().startsWith('ko');
game.calm = address.has('calm') || wantsCalm;

audio.setMuted(store.get('fsc.mute') === '1');
const langButton = document.getElementById('lang');
const muteButton = document.getElementById('mute');
const calmButton = document.getElementById('calm');
const bar = document.getElementById('bar');
const turnNotice = createTurnNotice(game);

// tells the demo how much room the column of buttons leaves in the corner of the score
function placeBar() {
  bar.classList.toggle('demo', game.mode === 'demo');
  const column = getComputedStyle(bar).flexDirection === 'column';
  game.demoEdge = column ? game.toStage(bar.getBoundingClientRect().left, 0)[0] - 14 : Infinity;
}

function ui() {
  bar.classList.toggle('off', game.mode === 'play');
  placeBar();
  turnNotice.translate();
  document.documentElement.lang = game.korean ? 'ko' : 'en';
  document.title = game.korean ? '5초 클러치' : 'Five Second Clutch';
  langButton.textContent = game.korean ? 'EN' : '한국어';
  muteButton.textContent = audio.muted ? '🔇' : '🔊';
  muteButton.setAttribute('aria-label', game.korean ? '소리 (M)' : 'Sound (M)');
  calmButton.textContent = game.korean
    ? game.calm
      ? '흔들림 꺼짐'
      : '흔들림 켜짐'
    : game.calm
      ? 'MOTION OFF'
      : 'MOTION ON';
}

game.onChange(ui);
game.makeBot = (game, emit) => createBot(game, 'good', device.chance, emit);

const toggle = {
  l() {
    game.korean = !game.korean;
    store.set('fsc.lang', game.korean ? 'ko' : 'en');
  },

  m() {
    audio.setMuted(!audio.muted);
    store.set('fsc.mute', audio.muted ? '1' : '0');
  },

  r() {
    game.calm = !game.calm;
    store.set('fsc.calm', game.calm ? '1' : '0');
  },
};

for (const [b, k] of [
  [langButton, 'l'],
  [muteButton, 'm'],
  [calmButton, 'r'],
]) {
  b.addEventListener('pointerdown', (e) => e.stopPropagation());
  b.addEventListener('click', () => {
    audio.unlock();
    toggle[k]();
    ui();
    b.blur();
  });
}

const press = (e) => {
  audio.unlock();
  game.input('down', 640, 400, clock(e.timeStamp));
  game.input('up', 640, 400, clock(e.timeStamp));
};

addEventListener('keydown', (e) => {
  if (e.repeat || turnNotice.open) return;
  if (e.shiftKey && e.altKey && e.code === 'KeyB') {
    e.preventDefault();
    if (game.mode !== 'play') {
      staff(true);
    }
    return;
  }

  if (!staffPanel.hidden) {
    if (e.code === 'KeyY') {
      clear();
    } else if (e.code === 'KeyN' || e.code === 'Escape') {
      staff(false);
    }
    return;
  }
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const m = game.mode;
  const L = /^Key([A-Z])$/.exec(e.code);
  const entry = game.entry;
  if (m === 'result' && entry && !entry.done) {
    game.idle = 0;
    if (L || ['Backspace', 'Enter', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (L) return void game.type(L[1]);
    if (e.code === 'Backspace') return void game.type('<');
    if (e.code === 'Enter') return void game.type('ok');
    if (e.code === 'Escape') {
      entry.done = 1;
      return;
    }

    if (e.code === 'Space') {
      e.preventDefault();
      if (game.modeTime > 0.35) {
        audio.unlock();
        game.start();
        ui();
      }
      return;
    }
  }
  const k = L && 'LMR'.includes(L[1]) ? L[1].toLowerCase() : '';
  if (k) {
    toggle[k]();
    ui();
  } else if (e.code === 'Escape' && m === 'play') {
    game.pause(!game.paused);
  } else if (['Space', 'Enter'].includes(e.code) && e.target === document.body && (m !== 'play' || game.paused)) {
    e.preventDefault();
    if (m === 'result') {
      if (game.modeTime > 0.35) {
        audio.unlock();
        game.start();
        ui();
      }
    } else {
      press(e);
    }
  }
});

// staff only: Shift+Alt+B asks before it clears the board. It can be saved as a file first, and brought back later.
const byId = (id) => document.getElementById(id);
const staffPanel = byId('staff');
const question = byId('staff-question');
const yes = byId('staff-yes');
const save = byId('staff-save');
const no = byId('staff-no');
const undo = byId('staff-undo');

function staff(on) {
  staffPanel.hidden = !on;
  const n = game.board.length;
  const ko = game.korean;
  question.textContent = ko ? `기록 ${n}개를 모두 지울까요?` : `Clear all ${n} scores?`;
  yes.textContent = ko ? '지우기 (Y)' : 'Clear (Y)';
  save.textContent = ko ? 'CSV 저장' : 'Save CSV';
  no.textContent = ko ? '취소 (N)' : 'Cancel (N)';
  undo.textContent = ko ? '지운 기록 되돌리기' : 'Bring back cleared scores';
  undo.hidden = n > 0 || !game.boardStore.canRestore();
  yes.hidden = !n;
  save.hidden = !n;
  if (on) {
    no.focus();
  }
}

function clear() {
  if (game.board.length) {
    game.clearBoard();
  }
  staff(false);
}

yes.onclick = clear;
no.onclick = () => staff(false);

save.onclick = () => {
  const now = new Date();
  const date = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((part) => String(part).padStart(2, '0'))
    .join('-');
  const url = URL.createObjectURL(new Blob([boardCsv(game.board)], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `scores-${date}.csv`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  no.focus();
};

undo.onclick = () => {
  game.boardStore.restore();
  staff(false);
};

let shownCursor = '';

const showCursor = () => {
  const k = game.cursor();
  if (k !== shownCursor) {
    shownCursor = k;
    canvas.style.cursor = CURSORS[k] || CURSORS.ring;
  }
};

let offset = 0;
let last = performance.now();
// the last hitch: when it ended, and how much of it was not counted
let hitch = { end: 0, lost: 0 };

// milliseconds of the page as seconds of the game. What happened during a hitch and is heard after it belongs before its end
const clock = (ms) => (ms < hitch.end ? Math.min(ms + hitch.lost, hitch.end) - offset : ms - offset) / 1000;

function fit() {
  const w = innerWidth;
  const h = innerHeight;
  const d = Math.min(devicePixelRatio || 1, 1920 / Math.max(w, 1) < 1 ? 1 : 2);
  canvas.width = Math.round(w * d);
  canvas.height = Math.round(h * d);
  game.resize(w, h, d);
  placeBar();
}

addEventListener('resize', fit);
fit();
let active = null;

const toStage = (e) => {
  const r = canvas.getBoundingClientRect();
  return game.toStage(e.clientX - r.left, e.clientY - r.top);
};

canvas.addEventListener('pointerdown', (e) => {
  if (e.button > 0) return;
  e.preventDefault();
  audio.unlock();
  if (active !== null && e.pointerId !== active) return;
  active = e.pointerId;
  try {
    canvas.setPointerCapture(e.pointerId);
  } catch {}
  game.input('down', ...toStage(e), clock(e.timeStamp), e.pointerType === 'touch');
  showCursor();
});

addEventListener('pointermove', (e) => {
  if (active !== null && e.pointerId !== active) return;
  const l = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
  for (const s of l.length ? l : [e]) {
    game.input('move', ...toStage(s), clock(s.timeStamp), e.pointerType === 'touch');
  }
});

const up = (e) => {
  if (e.pointerId !== active) return;
  active = null;
  game.input('up', ...toStage(e), clock(e.timeStamp), e.pointerType === 'touch');
  showCursor();
};

addEventListener('pointerup', up);
addEventListener('pointercancel', up);
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener(
  'touchstart',
  (e) => {
    if (e.cancelable) {
      e.preventDefault();
    }
  },
  { passive: false },
);

document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.mode === 'play') {
    game.pause(true);
  }
});

const stats = { gaps: [], work: [] };

// go on with the next task, clean the canvas state, and still let the error be seen in the console and by the checks
function fault(err) {
  game.recover(err);
  for (let i = 0; i < 40; i++) {
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  if (game.faults.length < 50) {
    setTimeout(() => {
      throw err;
    });
  }
}

function frame(ms) {
  // first, so nothing that goes wrong below can stop the next frame
  requestAnimationFrame(frame);

  // a hitch never eats the player's time
  const gap = ms - last;
  last = ms;
  if (game.paused) {
    offset += gap;
  } else if (gap > 120) {
    offset += gap - 34;
    hitch = { end: ms, lost: gap - 34 };
  }
  const a = performance.now();
  try {
    if (!game.paused) {
      game.step(Math.max(game.now, clock(ms)));
    }
    game.draw(ctx);
  } catch (err) {
    fault(err);
  }
  showCursor();
  if (!game.paused) {
    musicTick(game.now, game.musicLayer(), 0, game.stageNumber());
  }

  if (stats.gaps.length < 20000) {
    stats.gaps.push(gap);
    stats.work.push(performance.now() - a);
  }
}

offset = last;
ui();
requestAnimationFrame(frame);
window.__fsc = { game, stats, audio };
