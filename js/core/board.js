// The ten best scores on this device, the three letters behind them, and the title a player gets.

export const LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ', '<', 'ok'];
export const letterSpot = (i) => [772 + (i % 7) * 67, 330 + Math.floor(i / 7) * 74];

// Which letter was pressed. 'again' is the big button on the left.
export function letterAt(x, y) {
  if (Math.abs(x - 350) < 210 && y > 545 && y < 690) return 'again';
  let found = null;
  let nearest = 42;
  LETTERS.forEach((letter, i) => {
    const [lx, ly] = letterSpot(i);
    const distance = Math.max(Math.abs(x - lx), Math.abs(y - ly));
    if (distance < nearest) {
      nearest = distance;
      found = letter;
    }
  });
  return found;
}

const KEY = 'fsc.board.v3';
const BACKUP = KEY + '.bak';
const SIZE = 10;

// store = { get, set }, the browser's storage or a stand-in. Broken or missing data gives an empty board.
export const readJson = (store, key, fallback) => {
  try {
    return JSON.parse(store.get(key)) || fallback;
  } catch {
    return fallback;
  }
};

export function createBoard(store) {
  const saved = readJson(store, KEY, []);
  const isEntry = (entry) => entry && Number.isFinite(entry.score);
  const board = {
    entries: (Array.isArray(saved) ? saved : []).filter(isEntry).slice(0, SIZE),

    save() {
      store.set(KEY, JSON.stringify(board.entries));
    },

    // the entry just above a score, or null if it would be the best
    above(score) {
      const higher = board.entries.filter((entry) => entry.score >= score);
      return higher[higher.length - 1] || null;
    },

    // returns the place, 0 if it did not make the board
    add(entry) {
      board.entries = [...board.entries, entry].sort((a, b) => b.score - a.score).slice(0, SIZE);
      board.save();
      return board.entries.indexOf(entry) + 1;
    },

    // staff only. The cleared board is kept once, in case it was a mistake.
    clear() {
      store.set(BACKUP, JSON.stringify(board.entries));
      board.entries = [];
      board.save();
    },

    canRestore: () => !!store.get(BACKUP),

    restore() {
      board.entries = readJson(store, BACKUP, []);
      board.save();
    },
  };
  return board;
}

// What a player is called when this task ended the run.
const NEMESIS = {
  cut: ['일단 자르고 보는 사람', 'SNIPS FIRST, THINKS LATER'],
  copy: ['금붕어 기억력', 'GOLDFISH MEMORY'],
  sneak: ['세상에서 제일 시끄러운 닌자', 'LOUDEST NINJA ALIVE'],
  stop: ['브레이크 고장', 'NO BRAKES'],
  catch: ['버터 손가락', 'BUTTERFINGERS'],
  spot: ['안경이 필요한 탐정', 'DETECTIVE WITHOUT GLASSES'],
  sling: ['음식 던지기 상습범', 'SERIAL FOOD THROWER'],
  spin: ['손목이 먼저 퇴근', 'WRISTS CLOCKED OUT'],
  wipe: ['고양이 알람시계', 'HUMAN CAT ALARM'],
  bugs: ['벌레들의 친구', 'FRIEND OF BUGS'],
  sort: ['분리수거 빌런', 'RECYCLING VILLAIN'],
  pump: ['풍선 학살자', 'BALLOON MENACE'],
  guard: ['토마토 맛집', 'TOMATO MAGNET'],
  link: ['인간 정전', 'WALKING BLACKOUT'],
  cups: ['야바위 단골손님', 'THE SHELL GAME\'S BEST CUSTOMER'],
  fly: ['땅이 좋은 파일럿', 'PILOT WHO LOVES THE GROUND'],
  beam: ['바싹 구운 도전자', 'EXTRA CRISPY CHALLENGER'],
  cannon: ['허공 저격수', 'SNIPER OF THIN AIR'],
  fakes: ['가짜 뉴스 피해자', 'FOOLED BY FAKES'],
  rally: ['폭탄 수집가', 'BOMB COLLECTOR'],
  final: ['결승 한 끗 차이', 'ONE BLINK FROM GLORY'],
};

export function titleOf(run) {
  if (run.champ && !run.losses) return ['흠집 하나 없는 전설', 'UNTOUCHABLE LEGEND'];
  if (run.champ && run.revives) return ['죽다 살아난 챔피언', 'COMEBACK CHAMPION'];
  if (run.champ) return ['오늘의 챔피언', 'CHAMPION OF THE DAY'];
  if (!run.wins) return ['완벽한 평화주의자', 'TOTAL PACIFIST'];
  if (run.revives > 1) return ['불사조', 'THE PHOENIX'];
  if (run.closeCalls > 3) return ['0.1초 장인', 'MASTER OF THE LAST SECOND'];
  if (run.bestStreak > 22) return ['멈추지 않는 손', 'UNSTOPPABLE HANDS'];
  return NEMESIS[run.id] || ['용감한 도전자', 'BRAVE CHALLENGER'];
}

// Three letters the board refuses, in English and Korean typing.
const RUDE = new Set(
  'ASS AZZ ARS FUK FUC FUX FUQ FCK FKU FKN PHK SEX SXX XXX CUM KUM JIZ TIT TTT DIK DIC DCK DIX COK COC COQ KOK CNT CUN KNT KUN VAG VAJ PUS PSY PIS PSS SHT SHI SHT POO BCH BTH BIT BJS HOE HOR WHR SLT SUK SUC NIG NGR NGA NIP JAP CHK GOK GUK SPC SPK KKK NAZ SSA HTL FAG FGT DYK TRN KYS KMS DIE KIL RPE GTF STF WTF OMF LSD WED MTH SSB SBL SIB CIB TLQ QKF JOT ZOT JAZ JAJ GSK GSG MCN ANL ANU ANS CLT ORG PNS PEN PNI BLO BBC STD TWT PDO PED RCT'.split(
    ' ',
  ),
);

export const isRude = (letters) => RUDE.has(letters) || RUDE.has(letters.replace(/V/g, 'U'));
