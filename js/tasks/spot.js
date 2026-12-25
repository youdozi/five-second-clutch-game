import { clamp, nearest, outBack } from '../core/math.js';
import { shuffle } from '../core/random.js';
import {
  GOLD,
  INK,
  RED,
  WHITE,
  WOOD,
  drawAt,
  box,
  circle,
  fillAndStroke,
  blend,
  limb,
  line,
  shadow,
  text,
} from '../draw/brush.js';
import { doneMark, answerMark, missMark } from '../draw/hints.js';
import { CAST, person } from '../draw/people.js';

// ---------------------------------------------------------------- find a face.  '' the odd one out | wanted: the one on the poster | pair: the two who look the same
const ODD = {
  bald: [
    '헤드폰 안 쓴 사람을 눌러!',
    'Press the one with no headphones!',
    '헤드폰을 쓰고 있어요',
    'was wearing headphones',
  ],
  sleep: ['혼자 자는 사람을 눌러!', 'Press the one who is asleep!', '깨어 있어요', 'was awake'],
  imp: ['머리에 뿔 난 사람을 눌러!', 'Press the one with horns!', '뿔이 없어요', 'had no horns'],
  tongue: ['혀를 내민 사람을 눌러!', 'Press the one sticking a tongue out!', '혀를 안 내밀었어요', 'had no tongue out'],
  angry: ['혼자 화난 사람을 눌러!', 'Press the one who is angry!', '화나지 않았어요', 'was not angry'],
  cry: ['혼자 우는 사람을 눌러!', 'Press the one who is crying!', '울고 있지 않아요', 'was not crying'],
  party: ['고깔모자 쓴 사람을 눌러!', 'Press the one in the party hat!', '고깔모자가 없어요', 'had no party hat'],
};

const ACCS = [null, 'cap', 'bow', 'stache', 'patch', 'party', 'chef', 'crown'];

function spot(game) {
  const variant = game.variant;
  const [columns, rows] =
    variant === 'wanted'
      ? [
        [3, 2],
        [3, 2],
        [4, 2],
        [4, 2],
        [4, 3],
        [4, 3],
        [5, 3],
      ][Math.min(6, game.level)]
      : variant === 'pair'
        ? game.level < 5
          ? [3, 2]
          : [4, 2]
        : [
          [3, 2],
          [4, 2],
          [4, 3],
          [4, 3],
          [5, 3],
          [5, 3],
          [6, 3],
        ][Math.min(6, game.level)];
  const count = columns * rows;
  const goal = Math.floor(game.random() * count);
  const kinds =
    game.level < 1
      ? ['imp', 'sleep', 'party']
      : game.level < 4
        ? ['sleep', 'bald', 'tongue', 'cry']
        : ['tongue', 'bald', 'angry', 'cry', 'sleep'];
  const kind = kinds[Math.floor(game.random() * kinds.length)];
  const L = 312;
  const W = 900;
  const H = 500;
  const cellWidth = Math.min(236, W / columns);
  const cellHeight = Math.min(246, H / rows);
  const centreX = L + W / 2;
  const centreY = 404;
  const faceScale = Math.min(cellWidth / 168, cellHeight / 158);
  const whos = shuffle([...CAST.keys()], game.random);
  const faces = [];
  let twin = -1;
  for (let i = 0; i < count; i++) {
    faces.push({ who: whos[i % 12], acc: null, mood: 'ok', headset: !variant });
  }

  if (variant === 'wanted') {
    const m = { who: whos[0], acc: ACCS[1 + Math.floor(game.random() * 7)], mood: 'ok', headset: false };
    const used = new Set([m.who + '|' + m.acc]);
    for (let i = 0; i < count; i++) {
      if (i === goal) {
        faces[i] = m;
        continue;
      }
      // one person has only eight things to wear; once all are taken, somebody else has to stand here
      const allWorn = ACCS.every((acc) => used.has(m.who + '|' + acc));
      let f;
      do {
        f =
          i % 3 === 0 && !allWorn
            ? { ...m, acc: ACCS[Math.floor(game.random() * 8)] }
            : i % 3 === 1
              ? { ...m, who: whos[Math.floor(game.random() * 12)] }
              : { ...m, who: whos[Math.floor(game.random() * 12)], acc: ACCS[Math.floor(game.random() * 8)] };
      } while (used.has(f.who + '|' + f.acc));
      used.add(f.who + '|' + f.acc);
      faces[i] = f;
    }
  } else if (variant === 'pair') {
    do {
      twin = Math.floor(game.random() * count);
    } while (twin === goal);
    for (let i = 0; i < count; i++) {
      faces[i].acc = ACCS[Math.floor(game.random() * 8)];
    }
    const k = [...Array(count).keys()].map((i) => i);
    faces.forEach((f, i) => {
      f.who = whos[k[i]];
    });
    faces[twin] = { ...faces[goal] };
  } else {
    const f = faces[goal];
    if (kind === 'bald') {
      f.headset = false;
    } else if (kind === 'imp') {
      f.acc = 'horns';
    } else if (kind === 'party') {
      f.acc = 'party';
    } else {
      f.mood = kind;
    }
  }
  const spotOf = (i) => [
    centreX + ((i % columns) - (columns - 1) / 2) * cellWidth,
    centreY + (Math.floor(i / columns) - (rows - 1) / 2) * cellHeight,
  ];
  const task = {
    limit: { wanted: 5.2, pair: 5.8 }[variant] || 4.2,
    comfortable: variant === 'pair' ? 2.2 : 1.45,
    paceEffect: variant === 'pair' ? 0.75 : 0.9,
    par: { wanted: 0.8, pair: 1.5 }[variant] || 0.55,
    count: count,
    goal,
    twin,
    kind,
    v: variant,
    cellWidth: cellWidth,
    cellHeight: cellHeight,
    hit: -1,
    found: [],
    hot: -1,
    line: variant ? null : ODD[kind].slice(0, 2),
    get cameraTarget() {
      return task.pos(goal);
    },
    lateText: () => ['시간이 다 됐어요. 정답은 여기!', 'Too slow. It was this one!'],
    pos: spotOf,
    highlights() {
      return variant === 'wanted'
        ? [
          { x: 160, y: 400, w: 236, h: 330 },
          { x: centreX, y: centreY, w: columns * cellWidth, h: rows * cellHeight, quiet: true },
        ]
        : [
          { x: centreX, y: centreY, w: columns * cellWidth, h: rows * cellHeight, quiet: true },
          ...(game.opening && !variant
            ? [{ x: spotOf(goal)[0], y: spotOf(goal)[1], w: cellWidth - 14, h: cellHeight - 14 }]
            : []),
        ];
    },

    guide(time) {
      if (time > 0 && !game.opening) return { kind: 'seek', points: row() };
      const q = (i) => [spotOf(i)[0], spotOf(i)[1] + cellHeight * 0.24];
      return game.opening && !variant
        ? { kind: 'press', points: [q(goal)] }
        : game.firstTime && !game.known && variant
          ? { kind: 'press', any: true, points: variant === 'pair' ? [q(goal), q(twin)] : [q(goal)] }
          : { kind: 'seek', points: row() };
    },

    cursor(x, y) {
      return task.over(x, y) >= 0 ? 'press' : 'ring';
    },

    over(x, y) {
      return nearest(
        faces.map((f, i) => ({
          x: spotOf(i)[0],
          y: spotOf(i)[1],
          w: cellWidth,
          h: cellHeight,
          off: task.found.includes(i),
        })),
        x,
        y,
      );
    },

    move(x, y) {
      task.hot = task.over(x, y);
    },

    down(x, y, time) {
      const picked = task.over(x, y);
      if (picked < 0) return;
      const right = picked === goal || picked === twin;
      if (!right && time < 0.1) return;
      game.begin();
      task.hit = picked;
      if (!right) {
        game.sound.wrong();
        game.sound.laugh();
        return game.fail(
          'wrong',
          variant === 'wanted'
            ? ['포스터와 다른 얼굴이에요. 정답은 여기!', 'Not the face on the poster. It was this one!']
            : variant === 'pair'
              ? ['이 사람은 짝이 없어요. 똑같은 둘은 여기!', 'No twin there. These two match!']
              : [`이 사람은 ${ODD[kind][2]}. 정답은 여기!`, `That one ${ODD[kind][3]}. It was this one!`],
        );
      }
      task.found.push(picked);
      game.effects.ring(...spotOf(picked), GOLD);
      if (variant === 'pair' && task.found.length < 2) {
        game.sound.pad(1);
        game.zoomIn(0.2);
        return;
      }
      game.effects.confetti(...spotOf(picked), 34);
      game.win(game.speed());
    },

    draw(ctx, time, result, since) {
      const wall = game.wall;
      const win = result === 'win';
      const lose = result === 'fail';
      shadow(ctx, centreX, 672, columns * cellWidth * 0.55, 24, 0.5);
      box(
        ctx,
        centreX - (columns * cellWidth) / 2 - 26,
        centreY - (rows * cellHeight) / 2 - 22,
        columns * cellWidth + 52,
        rows * cellHeight + 44,
        26,
        '#a8542f',
        10,
      );
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(
        centreX - (columns * cellWidth) / 2 - 20,
        centreY - (rows * cellHeight) / 2 - 16,
        columns * cellWidth + 40,
        rows * cellHeight + 32,
        20,
      );
      ctx.clip();
      for (let y = 0; y < 14; y++) {
        for (let x = 0; x < 16; x++) {
          ctx.fillStyle = (x + y) % 3 ? 'rgba(90,30,16,.14)' : 'rgba(255,220,180,.12)';
          ctx.fillRect(
            centreX - (columns * cellWidth) / 2 - 60 + x * 72 + (y % 2) * 36,
            centreY - (rows * cellHeight) / 2 - 18 + y * 40,
            66,
            35,
          );
        }
      }
      ctx.restore();

      // each one looks out of a window
      for (let i = 0; i < count; i++) {
        const seat = spotOf(i);
        const face = faces[i];
        const odd = i === goal || i === twin;
        const isFound = task.found.includes(i);
        const bad = lose && task.hit === i;
        const hot = task.hot === i && !result && !isFound;
        const halfWidth = cellWidth * 0.44;
        const halfHeight = cellHeight * 0.43;
        const jump = result && odd ? Math.abs(Math.sin(since * 11)) * 16 * faceScale : 0;
        const bob = Math.sin(wall * 3 + i * 1.3) * 3;
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(seat[0] - halfWidth, seat[1] - halfHeight, halfWidth * 2, halfHeight * 2, 16);
        ctx.fillStyle = blend(
          ctx,
          0,
          seat[1] - halfHeight,
          0,
          seat[1] + halfHeight,
          (result && odd) || isFound ? '#fff0b0' : bad ? '#ffb3b3' : hot ? '#fffbe8' : '#bfe6f2',
          (result && odd) || isFound ? '#ffd23f' : bad ? '#ff7a85' : hot ? '#ffe9a8' : '#86bfd6',
        );
        ctx.fill();
        ctx.clip();
        ctx.fillStyle = 'rgba(255,255,255,.35)';
        ctx.beginPath();
        ctx.moveTo(seat[0] - halfWidth, seat[1] - halfHeight);
        ctx.lineTo(seat[0] - halfWidth * 0.2, seat[1] - halfHeight);
        ctx.lineTo(seat[0] - halfWidth * 0.8, seat[1] + halfHeight);
        ctx.lineTo(seat[0] - halfWidth, seat[1] + halfHeight);
        ctx.fill();
        person(ctx, seat[0], seat[1] + 12 * faceScale + bob - jump, faceScale * (hot ? 1.06 : 1), {
          who: face.who,
          acc: face.acc,
          headset: face.headset,
          headCol: GOLD,
          mood: bad ? 'angry' : win && odd && !variant ? 'shock' : face.mood,
          t: wall + i * 0.31,
          look: [0, 0],
        });
        if (lose && !odd && !bad) {
          ctx.fillStyle = 'rgba(40,16,60,.45)';
          ctx.fillRect(seat[0] - halfWidth, seat[1] - halfHeight, halfWidth * 2, halfHeight * 2);
        }
        ctx.restore();
        ctx.beginPath();
        ctx.roundRect(seat[0] - halfWidth, seat[1] - halfHeight, halfWidth * 2, halfHeight * 2, 16);
        fillAndStroke(ctx, null, hot ? 15 : 9, INK);
        if (hot) {
          ctx.beginPath();
          ctx.roundRect(seat[0] - halfWidth, seat[1] - halfHeight, halfWidth * 2, halfHeight * 2, 16);
          fillAndStroke(ctx, null, 7, WHITE);
        }
        box(ctx, seat[0] - halfWidth - 8, seat[1] + halfHeight - 6, halfWidth * 2 + 16, 15, 5, '#ffe2c2', 5);
        if (isFound) {
          doneMark(ctx, seat[0] + halfWidth - 12, seat[1] - halfHeight + 12, 1.1);
        }
        if (bad) {
          missMark(ctx, seat[0] + halfWidth - 12, seat[1] - halfHeight + 12, 1.3 * outBack(since * 7));
        }
      }
      if (lose) {
        for (const i of twin >= 0 ? [goal, twin] : [goal]) {
          answerMark(ctx, ...spotOf(i), Math.min(cellWidth, cellHeight) * 0.5, since, game.korean);
        }
      }
      if (variant === 'wanted') {
        drawAt(ctx, 160, 402, 1, -0.03 + Math.sin(wall * 2) * 0.012, (ctx) => {
          shadow(ctx, 10, 176, 120, 14, 0.4);
          box(ctx, -116, -168, 232, 336, 8, '#f6dfae', 9);
          circle(ctx, 0, -156, 9, RED, 5);
          text(ctx, game.korean ? '이 사람!' : 'FIND ME', 0, -120, 42, RED, 0);
          ctx.save();
          ctx.beginPath();
          ctx.roundRect(-92, -88, 184, 200, 8);
          fillAndStroke(ctx, '#fffaf0', 6);
          ctx.clip();
          person(ctx, 0, 24, 1.3, { ...faces[goal], t: 1 });
          ctx.restore();
          text(ctx, '? ? ?', 0, 142, 32, '#8a4a22', 0);
        });
      } else {
        const heroX = 148;
        const heroY = 424;
        const heroScale = 1.42;
        shadow(ctx, heroX, 690, 104, 16);
        const p = task.hot >= 0 ? spotOf(task.hot) : [centreX, centreY];
        const look = [1, clamp((p[1] - heroY) / 200, -1, 1)];
        if (lose) {
          person(ctx, heroX, heroY, heroScale, {
            mood: 'red',
            t: wall,
            legs: 'stand',
            arms: [
              [-22, 20],
              [22, 20],
            ],
            hands: ['open', 'open'],
          });
        } else {
          const jump = win ? Math.abs(Math.sin(since * 9)) * 30 : 0;
          person(ctx, heroX, heroY - jump, heroScale, {
            mood: win ? 'happy' : 'focus',
            look: look,
            t: wall,
            legs: jump > 14 ? 'jump' : 'stand',
            arms: [
              [-54, 108],
              [58, win ? -40 : 44],
            ],
          });
          drawAt(
            ctx,
            heroX + 58 * heroScale + 6,
            heroY - jump + (win ? -44 : 42) * heroScale,
            1,
            0.3 + (win ? Math.sin(since * 9) * 0.3 : 0),
            (ctx) => {
              limb(ctx, 0, 0, 6, -46, 12, WOOD);
              circle(ctx, 10, -92, 44, 'rgba(200,240,255,.45)', 13);
              circle(ctx, 10, -92, 44, null, 5, '#c9cee6');
              line(ctx, -8, -112, 6, -120, 6, '#fff');
            },
          );
        }
      }
    },
  };

  const row = () => {
    const r = Math.min(rows - 1, 1);
    return [
      [spotOf(r * columns)[0], spotOf(r * columns)[1] + cellHeight * 0.3],
      [spotOf(r * columns + columns - 1)[0], spotOf(r * columns)[1] + cellHeight * 0.3],
    ];
  };
  return task;
}

export const spotTask = {
  make: spot,
  ko: '찾아!',
  en: 'WHO IS IT?',
  fromStage: 1,
  variants: {
    wanted: {
      fromStage: 2,
      ko: '이 사람 찾아!',
      en: 'FIND THIS FACE!',
      line: ['왼쪽 그림과 똑같은 사람을 눌러!', 'Press the person who matches the picture!'],
    },
    pair: {
      fromStage: 3,
      ko: '쌍둥이 찾아!',
      en: 'FIND THE TWINS!',
      line: ['똑같이 생긴 두 사람을 눌러!', 'Press the two people who look the same!'],
    },
  },
};
