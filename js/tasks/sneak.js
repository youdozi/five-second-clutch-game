import { trailOf } from '../core/controls.js';
import { CX, TAU, clamp, lerp, loop, outBack, smooth } from '../core/math.js';
import {
  GOLD,
  GREEN,
  INK,
  RED,
  WHITE,
  drawAt,
  box,
  circle,
  ellipse,
  fillAndStroke,
  glow,
  blend,
  line,
  polygon,
  shadow,
  star,
  text,
} from '../draw/brush.js';
import { king, person } from '../draw/people.js';
import { trophy } from '../draw/props.js';

// ---------------------------------------------------------------- hold to walk, let go to stand still.  '' past the stamping hammers | guard: only while the king sleeps
function sneak(game) {
  const variant = game.variant;
  const guard = variant === 'guard';
  const START_X = 150;
  const GOAL_X = 1080;
  const walkSpeed = (guard ? 440 : 400) * Math.pow(game.pace, 0.3);
  const FLOOR_Y = 640;
  const heroScale = 1.02;
  const HAMMER_WIDTH = 78;
  const places = trailOf();
  // the part of a hammer's turn at which it lands
  const LANDS = 0.62 + 0.06 * Math.sqrt(0.6);
  const ham = [];
  const nh = game.level < 4 ? 2 : 3;
  if (!guard) {
    for (let i = 0; i < nh; i++) {
      const P = Math.max(1.25, 1.75 - game.level * 0.045) / Math.pow(game.pace, 0.3);
      ham.push({
        x: lerp(420, 850, nh === 2 ? i : i / 2),
        P,
        ph: i ? game.random() * P * 0.5 + P * 0.35 * i : game.random() * P * 0.4 + P * 0.06,
      });
    }
  }
  const sched = [];
  if (guard) {
    let a = 0;
    let open = false;
    while (a < 16) {
      const d = open
        ? 0.52 + game.random() * 0.26
        : ((sched.length ? 1.2 : 1.45) + game.random() * 0.5) / Math.pow(game.pace, 0.35);
      sched.push([a, a + d, open]);
      a += d;
      open = !open;
    }
  }

  const task = {
    limit: guard ? 7.4 : 6.2,
    comfortable: guard ? 4.7 : 4,
    paceEffect: 0.5,
    par: guard ? 2.9 : 2.7,
    x: START_X,
    on: false,
    sinceSwitch: 0,
    walkPhase: 0,
    schedule: sched,
    hammers: ham,
    gateX: GOAL_X,
    speed: walkSpeed,
    hold: 1,
    get cameraTarget() {
      return [task.x, 500];
    },
    lateText: ['꾹 누르고 있어야 걸어가요!', 'Hold down to keep walking!'],

    // 0 up, 1 down on the floor
    phaseOf(h, t) {
      return loop(Math.max(0, t) + h.ph, h.P);
    },

    y(h, t) {
      const u = task.phaseOf(h, t);
      return u < 0.52
        ? 0
        : u < 0.62
          ? -0.08 * Math.sin((u - 0.52) * 31)
          : u < 0.68
            ? ((u - 0.62) / 0.06) ** 2
            : u < 0.84
              ? 1
              : 1 - smooth((u - 0.84) / 0.16);
    },

    asleep(t) {
      const s = sched.find((q) => t < q[1]) || [0, 0, false];
      return t < 0 || !s[2];
    },

    warn(t) {
      const s = sched.find((q) => t < q[1]);
      return s && !s[2] && t > 0 ? clamp(1 - (s[1] - t) / 0.38) : 0;
    },

    highlights() {
      return guard
        ? [
          { x: START_X, y: 500, r: 100 },
          { x: CX, y: 300, r: 150 },
        ]
        : [
          { x: START_X, y: 500, r: 100 },
          ...ham.map((h) => ({ x: h.x, y: lerp(262, FLOOR_Y - 84, task.y(h, task.now || 0)), r: 96 })),
        ];
    },

    guide() {
      return {
        kind: 'hold',
        points: [[task.x + 14, 560]],
        tag: ['꾹 누르면 걷고, 떼면 멈춤', 'HOLD TO WALK, LET GO TO STOP'],
      };
    },

    cursor() {
      return task.on ? 'pressed' : 'press';
    },

    down(x, y, time) {
      if (game.late) {
        places.put(time, places.between(time, task.x));
        task.x = task.upTo(task.x, task.x + walkSpeed * game.late, time + game.late);
        places.put(time + game.late, task.x);
      }
      task.on = true;
      task.sinceSwitch = 0;
      game.sound.press();
    },

    up(x, y, time) {
      if (game.late && task.on) {
        task.x = places.between(time, task.x);
        places.put(time, task.x);
      }
      // let go too late, while his anger still waits for a touch that came in time
      if (game.wait && task.on && task.was && !task.asleep(time) && time - task.openAt > 0.24) return task.caught();
      task.on = false;
    },

    // a hammer that is down is a wall; whoever already stands close to it waits there
    upTo(from, to, time) {
      let x = to;
      for (const falling of ham) {
        const edge = falling.x - HAMMER_WIDTH - 34;
        if (task.y(falling, time) > 0.3 && x > edge && from < falling.x - HAMMER_WIDTH - 5) {
          x = Math.max(from, edge);
          task.bump = game.wall;
        }
      }
      return x;
    },

    caught() {
      game.sound.warn();
      game.sound.laugh();
      game.fail('seen', ['왕이 눈을 떴을 때 걸었어요. 그땐 떼세요!', 'He was awake! Let go when his eyes open!']);
    },

    update(time, dt) {
      task.now = time;
      task.sinceSwitch += dt;
      if (time < 0) {
        if (task.on && task.sinceSwitch > 0.22) {
          game.begin();
        }
        return;
      }
      if (game.result) return;
      const ax = task.x;
      const nextX = task.on ? task.upTo(ax, ax + walkSpeed * dt, time) : ax;
      for (const falling of ham) {
        const y = task.y(falling, time);
        const was = falling.was ?? y;
        falling.was = y;
        if (y > 0.6 && was <= 0.6) {
          game.sound.slam();
          game.shake(0.18);
          game.effects.puff(falling.x, FLOOR_Y, 6, '#e8dcc8');
          falling.landed = time - (task.phaseOf(falling, time) - LANDS) * falling.P;
        }
        // who stood under it is hit, as soon as no touch can still arrive that led out of there in time
        if (falling.landed == null || time - game.wait < falling.landed) continue;
        const under = game.wait ? places.between(falling.landed, ax) : ax;
        falling.landed = null;
        if (Math.abs(under - falling.x) < HAMMER_WIDTH + 6) {
          task.flat = falling;
          task.x = under;
          game.effects.spark(under, FLOOR_Y - 40, 16, GOLD);
          game.shake(0.5);
          return game.fail('hammer', [
            '망치 밑에 있었어요. 올라갔을 때 지나가세요!',
            'Under the hammer! Go when it is up!',
          ]);
        }
      }
      if (guard) {
        const o = !task.asleep(time);
        if (o && !task.was) {
          task.openAt = time;
          game.sound.tick(true);
        }
        task.was = o;
        // nobody reaches the goal under his eyes while that waits for a touch
        const waits = nextX > GOAL_X ? 0 : game.wait;
        if (o && task.on && time - waits - task.openAt > 0.24) return task.caught();
      }
      if (nextX !== ax) {
        task.walkPhase += (nextX - ax) * 0.042;
        const q = Math.floor(task.walkPhase / Math.PI);
        if (q !== task.lastStep) {
          task.lastStep = q;
          game.sound.tap();
        }
      }
      task.x = nextX;
      places.put(time, nextX, ax);
      if (task.x > GOAL_X) {
        game.effects.confetti(GOAL_X + 40, 420, 44);
        game.win(game.speed());
      }
    },

    draw(ctx, time, result, since) {
      const wall = game.wall;
      const win = result === 'win';
      const lose = result === 'fail';
      const walk = task.on && !result && time > 0;
      const heroY = FLOOR_Y - 196 * heroScale;
      ctx.fillStyle = blend(ctx, 0, FLOOR_Y - 26, 0, 720, '#8a5a3a', '#5e3826');
      ctx.fillRect(-900, FLOOR_Y - 14, 3200, 300);
      ctx.fillStyle = '#c98f5a';
      ctx.fillRect(-900, FLOOR_Y - 14, 3200, 9);
      line(ctx, -900, FLOOR_Y - 16, 2300, FLOOR_Y - 16, 6, INK);
      for (let i = -4; i < 14; i++) {
        line(ctx, 100 * i + 60, FLOOR_Y - 5, 100 * i + 30, 720, 4, 'rgba(40,16,8,.4)');
      }
      drawAt(ctx, 1160, FLOOR_Y - 16, 1, 0, (ctx) => {
        box(ctx, -78, -300, 156, 300, 18, '#2f8f6a', 9);
        box(ctx, -58, -276, 116, 276, 10, '#12352c', 6);
        glow(ctx, 0, -140, 150, '#8dffc4', 0.5);
        trophy(ctx, 0, -118 + Math.sin(wall * 4) * 5, win ? 0.01 : 1);
        box(ctx, -60, -344, 120, 46, 12, GREEN, 7);
        text(ctx, game.korean ? '도착' : 'GOAL', 0, -320, 32, INK, 0);
      });

      // the king asleep on his throne
      if (guard) {
        const awake = !task.asleep(time) && !result;
        const warning = task.warn(time);
        const GUARD_X = CX;
        const GUARD_Y = 330;
        box(ctx, GUARD_X - 190, 176, 380, FLOOR_Y - 192, 30, '#8a1f4a', 10);
        box(ctx, GUARD_X - 160, 204, 320, FLOOR_Y - 260, 20, '#b8325f', 6);
        for (const side of [-1, 1]) {
          circle(ctx, GUARD_X + side * 176, 186, 25, GOLD, 7);
          box(ctx, GUARD_X + side * 176 - 34, 432, 68, FLOOR_Y - 448, 14, '#8a1f4a', 8);
        }
        if (awake || (lose && task.x)) {
          ctx.fillStyle = 'rgba(255,80,80,.24)';
          ctx.beginPath();
          ctx.moveTo(GUARD_X, GUARD_Y);
          ctx.lineTo(task.x - 130, FLOOR_Y);
          ctx.lineTo(task.x + 130, FLOOR_Y);
          ctx.fill();
        }
        king(ctx, GUARD_X, GUARD_Y + (awake ? -10 * Math.abs(Math.sin(wall * 9)) : 5 * Math.sin(wall * 2)), 1.32, {
          mood: lose ? (task.on ? 'laugh' : 'sleep') : win ? 'dizzy' : awake ? 'charge' : 'sleep',
          t: wall,
          look: [clamp((task.x - GUARD_X) / 300, -1, 1), 0.8],
        });
        if (!result) {
          if (awake) {
            drawAt(ctx, GUARD_X - 312, 300, 1 + 0.05 * Math.sin(wall * 20), 0, (ctx) => {
              box(ctx, -100, -33, 200, 66, 20, RED, 8);
              text(ctx, game.korean ? '멈춰!' : 'STOP!', 0, 1, 46, '#fff', 0);
            });
          } else {
            drawAt(ctx, GUARD_X - 312, 300, 1, 0, (ctx) => {
              box(ctx, -100, -33, 200, 66, 20, warning > 0 ? '#ff9a3d' : GREEN, 8);
              text(
                ctx,
                warning > 0 ? (game.korean ? '곧 깬다!' : 'WAKING!') : game.korean ? '걸어!' : 'WALK!',
                0,
                1,
                warning > 0 ? 38 : 46,
                INK,
                0,
              );
            });
            if (!warning) {
              for (let i = 0; i < 3; i++) {
                const q = (wall * 0.7 + i / 3) % 1;
                ctx.globalAlpha = 1 - q;
                text(ctx, 'Z', GUARD_X + 150 + q * 70 + i * 10, GUARD_Y - 60 - q * 60, 40 + i * 12, WHITE, 10);
                ctx.globalAlpha = 1;
              }
            }
          }
        }
      }
      const hammer = (h) => {
        const u = task.phaseOf(h, time);
        const y = lerp(262, FLOOR_Y - 84, task.y(h, result ? (task.frozenTime ??= time) : time));
        const dng = u > 0.52 && u < 0.84;
        ellipse(
          ctx,
          h.x,
          FLOOR_Y - 4,
          HAMMER_WIDTH + 16,
          17,
          dng ? 'rgba(255,59,78,.85)' : 'rgba(30,10,30,.4)',
          dng ? 5 : 0,
        );
        box(ctx, h.x - 20, -60, 40, y + 20, 6, '#8f97b8', 7);
        ctx.beginPath();
        ctx.roundRect(h.x - HAMMER_WIDTH, y - 62, HAMMER_WIDTH * 2, 128, 18);
        ctx.fillStyle = blend(ctx, h.x - HAMMER_WIDTH, 0, h.x + HAMMER_WIDTH, 0, '#ff9a7a', '#e8503f', '#a82a35');
        ctx.fill();
        fillAndStroke(ctx, null, 9);
        box(ctx, h.x - HAMMER_WIDTH - 8, y + 40, HAMMER_WIDTH * 2 + 16, 30, 9, '#c9cee6', 8);
        box(ctx, h.x - HAMMER_WIDTH - 8, y - 72, HAMMER_WIDTH * 2 + 16, 26, 9, '#ffb36b', 8);
        polygon(
          ctx,
          [
            [h.x, y + 26],
            [h.x - 30, y - 18],
            [h.x + 30, y - 18],
          ],
          '#ffd23f',
          6,
        );
        line(ctx, h.x, y - 8, h.x, y + 6, 6, INK);
      };
      const flat = task.flat;
      ham.forEach((h) => {
        if (h !== flat) {
          hammer(h);
        }
      });
      shadow(ctx, task.x, FLOOR_Y + 4, 66, 13, 0.5);
      if (flat) {
        hammerUp();
        drawAt(ctx, task.x, FLOOR_Y - 14, [1.5 + 0.1 * Math.sin(since * 30) * Math.exp(-since * 6), 0.24], 0, (ctx) =>
          person(ctx, 0, -150, heroScale, {
            mood: 'dead',
            legs: 'wide',
            arms: [
              [-90, 100],
              [90, 100],
            ],
            t: since,
          }),
        );
        for (let i = 0; i < 4; i++) {
          const a = since * 6 + (i * TAU) / 4;
          star(ctx, task.x + Math.cos(a) * 90, FLOOR_Y - 110 + Math.sin(a) * 20, 15, GOLD, 5);
        }
      } else if (lose) {
        person(ctx, task.x, heroY, heroScale, {
          mood: 'cold',
          legs: 'wide',
          t: wall,
          rot: Math.sin(since * 60) * 0.03,
          arms: [
            [-60, 30],
            [60, 30],
          ],
          hands: ['open', 'open'],
        });
        if (guard) {
          const q = outBack(since * 5);
          ctx.globalAlpha = 0.55;
          box(ctx, task.x - 90 * q, heroY - 80, 180 * q, 276, 18, '#ff6b6b', 7);
          ctx.globalAlpha = 1;
          for (let i = -2; i < 3; i++) {
            line(ctx, task.x + i * 36, heroY - 80, task.x + i * 36, heroY + 196, 11, '#5a5f80');
          }
        }
      } else if (win) {
        const jump = Math.abs(Math.sin(since * 9)) * 40;
        person(ctx, Math.min(1130, task.x + since * 60), heroY - jump, heroScale, {
          mood: 'happy',
          t: wall,
          legs: jump > 14 ? 'jump' : 'stand',
          arms: [
            [-16, -76],
            [16, -76],
          ],
        });
        trophy(ctx, Math.min(1130, task.x + since * 60), heroY - jump - 130, 1.05);
      } else {
        const b = task.bump && wall - task.bump < 0.2;
        person(ctx, task.x, heroY - (walk ? Math.abs(Math.sin(task.walkPhase)) * 7 : 0), heroScale, {
          mood: guard && !task.asleep(time) ? 'cold' : walk ? 'focus' : 'ok',
          legs: walk ? task.walkPhase : 'stand',
          t: wall,
          look: [1, -0.3],
          lean: walk ? 0.16 : 0,
          sq: b ? 0.08 : 0,
          arms: guard
            ? [
              [-44, 30],
              [62, 34],
            ]
            : walk
              ? [
                [-34 - Math.sin(task.walkPhase) * 26, 96],
                [44 + Math.sin(task.walkPhase) * 26, 92],
              ]
              : [
                [-54, 104],
                [54, 104],
              ],
          hands: guard ? ['open', 'open'] : ['fist', 'fist'],
        });
      }

      function hammerUp() {
        const y = lerp(FLOOR_Y - 84, 300, smooth((since - 0.12) * 2.4));
        const o = task.y;
        const r = task.frozenTime;
        task.y = () => (y - 262) / (FLOOR_Y - 84 - 262);
        hammer(flat);
        task.y = o;
        task.frozenTime = r;
      }
    },
  };
  return task;
}

export const sneakTask = {
  make: sneak,
  ko: '지나가!',
  en: 'GET PAST!',
  fromStage: 2,
  line: ['꾹 눌러서 걷고, 망치가 올라갔을 때 지나가!', 'Hold to walk! Go under when the hammer is up!'],
  variants: {
    guard: {
      fromStage: 3,
      ko: '들키지 마!',
      en: 'DON\'T GET SEEN!',
      line: ['왕이 잘 때 꾹 눌러 걷고, 눈 뜨면 떼!', 'Hold to walk while he sleeps. Eyes open? Let go!'],
    },
  },
};
