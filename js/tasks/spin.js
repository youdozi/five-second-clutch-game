import { crankCore } from '../core/controls.js';
import { TAU, clamp, lerp } from '../core/math.js';
import {
  BLUE,
  GOLD,
  GREEN,
  INK,
  RED,
  WOOD,
  alpha,
  drawAt,
  box,
  circle,
  ellipse,
  fillAndStroke,
  glow,
  limb,
  line,
  metal,
  polygon,
  shadow,
  tube,
} from '../draw/brush.js';
import { arm, person } from '../draw/people.js';
import { plank, puffs } from '../draw/props.js';
import { dial } from './dial.js';

// ---------------------------------------------------------------- go round, any way you like.  dial: turn the pointer onto each mark
function spin(game) {
  if (game.variant === 'dial') return dial(game);
  const need = Math.min(2.5, 1.5 + game.level * 0.11);
  const CRANK_X = 600;
  const CRANK_Y = 418;
  const CRANK_RADIUS = 128;
  const crank = crankCore(game, CRANK_X, CRANK_Y, need);
  const face = Math.floor(game.random() * 12);
  return {
    limit: 4.8,
    paceEffect: 0.6,
    comfortable: need * 1.08,
    par: need * 0.42,
    crank,
    need,
    cameraTarget: [900, 360],
    lateText: ['덜 돌렸어요. 계속 빙글빙글 돌리세요!', 'Not enough turns. Keep going round!'],
    highlights() {
      return [{ x: CRANK_X, y: CRANK_Y, r: 184 }];
    },

    guide() {
      return { kind: 'circle', points: [[CRANK_X, CRANK_Y]], r: CRANK_RADIUS };
    },

    cursor() {
      return game.pointer.down ? 'grabbing' : 'grab';
    },

    move(x, y, time, lastX, lastY) {
      if (game.result) return;
      if (time < 0 && !game.pointer.down) return;
      crank.move(x, y, lastX, lastY);
      if (time < 0 && crank.turned > 0.4) {
        game.begin();
      }
      if (crank.progress() >= 1) {
        game.sound.power();
        game.effects.confetti(940, 300, 60);
        game.win(game.speed());
      }
    },

    update(time, dt) {
      crank.speed *= Math.exp(-dt * 8);
    },

    draw(ctx, time, result, since) {
      const progress = crank.progress();
      const wall = game.wall;
      const win = result === 'win';
      const lose = result === 'fail';
      const SCREEN_X = 990;
      const SCREEN_Y = 330;
      const glowing = win ? 1 : lose ? 0 : progress;
      const dk = win ? 0 : lose ? 0.8 : 0.5 * (1 - progress);
      if (dk > 0) {
        ctx.fillStyle = `rgba(10,4,30,${dk})`;
        ctx.fillRect(-900, -300, 3200, 1400);
      }
      if (glowing > 0.02) {
        glow(ctx, SCREEN_X, SCREEN_Y, 200 + 380 * glowing, '#ffe27a', 0.25 + 0.55 * glowing);
      }
      shadow(ctx, CRANK_X, 668, 220, 22, 0.5);
      shadow(ctx, SCREEN_X, 668, 150, 18, 0.5);
      for (let i = 0; i < 2; i++) {
        tube(
          ctx,
          [
            [CRANK_X + 120, 600],
            [CRANK_X + 230, 690 - i * 26],
            [SCREEN_X - 40, 690 - i * 26],
            [SCREEN_X - 20 + i * 40, 600],
          ],
          11,
          i ? '#e2574a' : '#3a4a8a',
        );
      }

      // the lamp, a face in a glass bulb
      box(ctx, SCREEN_X - 74, 520, 148, 140, 18, '#5a4a8a', 9);
      ctx.beginPath();
      ctx.roundRect(SCREEN_X - 50, 440, 100, 92, 14);
      ctx.fillStyle = metal(ctx, SCREEN_X - 50, 0, SCREEN_X + 50, 0);
      ctx.fill();
      fillAndStroke(ctx, null, 8);
      for (let i = 0; i < 3; i++) {
        line(ctx, SCREEN_X - 46, 462 + i * 24, SCREEN_X + 46, 468 + i * 24, 6, INK);
      }
      const br = lose && since > 0.06;
      if (!br) {
        circle(ctx, SCREEN_X, SCREEN_Y, 124 * (win ? 1 + 0.04 * Math.sin(since * 20) : 1), mixc(glowing), 9);
        ctx.save();
        ctx.globalAlpha *= 0.75;
        ellipse(ctx, SCREEN_X - 50, SCREEN_Y - 54, 26, 15, '#fff', 0, -0.7);
        ctx.restore();
        for (const side of [-1, 1]) {
          if (win) {
            ctx.beginPath();
            ctx.arc(SCREEN_X + side * 40, SCREEN_Y - 6, 16, Math.PI, TAU);
            fillAndStroke(ctx, null, 8);
          } else if (progress < 0.25) {
            ctx.beginPath();
            ctx.arc(SCREEN_X + side * 40, SCREEN_Y - 10, 14, 0, Math.PI);
            fillAndStroke(ctx, null, 7);
          } else {
            circle(ctx, SCREEN_X + side * 40, SCREEN_Y - 8, 16, '#fff', 5);
            circle(ctx, SCREEN_X + side * 40 - 4, SCREEN_Y - 6, 7, INK, 0);
          }
        }
        ctx.beginPath();
        ctx.arc(SCREEN_X, SCREEN_Y + 22, 8 + 22 * glowing, 0.1, Math.PI - 0.1);
        if (glowing > 0.4) {
          ctx.closePath();
        }
        fillAndStroke(ctx, glowing > 0.4 ? '#8f3a1f' : null, 7);
        if (glowing > 0.1) {
          for (let i = 0; i < 12; i++) {
            const a = (i * TAU) / 12 + wall * 0.4;
            const r = 150 + 6 * Math.sin(wall * 9 + i);
            line(
              ctx,
              SCREEN_X + Math.cos(a) * r,
              SCREEN_Y + Math.sin(a) * r,
              SCREEN_X + Math.cos(a) * (r + 40 * glowing),
              SCREEN_Y + Math.sin(a) * (r + 40 * glowing),
              11,
              alpha('#ffe27a', 0.3 + 0.7 * glowing),
            );
          }
        }
      } else {
        polygon(
          ctx,
          [
            [SCREEN_X - 60, 440],
            [SCREEN_X - 84, 380],
            [SCREEN_X - 50, 400],
            [SCREEN_X - 30, 350],
            [SCREEN_X - 4, 398],
            [SCREEN_X + 26, 360],
            [SCREEN_X + 44, 404],
            [SCREEN_X + 80, 386],
            [SCREEN_X + 60, 440],
          ],
          '#a9c4d9',
          7,
        );
        for (let i = 0; i < 3; i++) {
          puffs(
            ctx,
            SCREEN_X + Math.sin(since * 3 + i) * 26,
            330 - since * 60 - i * 54,
            34 + i * 10,
            '#6b5f80',
            since + i,
            6,
            i,
          );
        }
      }

      // the wheel and its handle, held by the hero
      plank(ctx, CRANK_X - 170, 620, 340, 40, WOOD);
      for (const side of [-1, 1]) {
        limb(ctx, CRANK_X + side * 110, 626, CRANK_X, CRANK_Y, 30, '#5a4a8a');
      }
      circle(ctx, CRANK_X, CRANK_Y, 172, '#3c3264', 10);
      ctx.beginPath();
      ctx.arc(CRANK_X, CRANK_Y, 154, -Math.PI / 2, -Math.PI / 2 + TAU * progress);
      ctx.lineWidth = 22;
      ctx.lineCap = 'round';
      ctx.strokeStyle = lose ? '#8c82a8' : GREEN;
      ctx.stroke();
      drawAt(ctx, CRANK_X, CRANK_Y, 1, crank.angle, (ctx) => {
        circle(ctx, 0, 0, 132, '#8f7fd0', 8);
        for (let i = 0; i < 5; i++) {
          const a = ((i + 0.5) * TAU) / 5;
          circle(ctx, Math.cos(a) * 82, Math.sin(a) * 82, 24, '#3c3264', 6);
        }
        if (!lose) {
          limb(ctx, 0, 0, CRANK_RADIUS, 0, 24, GOLD);
        }
        circle(ctx, 0, 0, 30, GOLD, 8);
      });
      const handX = CRANK_X + Math.cos(crank.angle) * CRANK_RADIUS;
      const handY = CRANK_Y + Math.sin(crank.angle) * CRANK_RADIUS;
      const heroX = 236;
      const heroY = 424;
      const heroScale = 1.42;
      const spd = clamp(Math.abs(crank.speed) * 9);
      const bob = Math.sin(crank.angle);
      shadow(ctx, heroX, 688, 110, 16);
      if (lose) {
        person(ctx, heroX, heroY + 14, heroScale, {
          mood: 'dizzy',
          t: since + 0.5,
          legs: 'wide',
          rot: -0.12 * clamp(since * 4),
          arms: [
            [-60, 110],
            [70, 40],
          ],
        });
        drawAt(ctx, heroX + 70 * heroScale, heroY + 40 * heroScale, 1, 0.7 + since, (ctx) => {
          limb(ctx, -10, 0, 104, 0, 22, GOLD);
          circle(ctx, 104, 0, 24, RED, 7);
        });
      } else if (win) {
        const j = Math.abs(Math.sin(since * 9)) * 32;
        person(ctx, heroX, heroY - j, heroScale, {
          mood: 'happy',
          t: wall,
          legs: j > 14 ? 'jump' : 'wide',
          arms: [
            [-72, -20],
            [72, -20],
          ],
        });
        circle(ctx, handX, handY, 27, RED, 8);
        person(ctx, 1210, 470 - Math.abs(Math.sin(since * 9 + 1)) * 26, 1, {
          who: face,
          headset: false,
          mood: 'happy',
          t: wall,
          legs: 'wide',
          arms: [
            [-72, -20],
            [72, -20],
          ],
        });
      } else {
        person(ctx, heroX + bob * 6, heroY + bob * 8, heroScale, {
          mood: spd > 0.1 ? 'effort' : 'focus',
          t: wall,
          legs: 'wide',
          look: [1, 0.1],
          rot: 0.07 + bob * 0.06,
          arms: [[-20, 100], null],
        });
        circle(ctx, handX, handY, 27, game.pointer.down ? '#ff7a88' : RED, 8);
        arm(ctx, heroX + 41 * heroScale + 10, heroY + 66 * heroScale, handX - 8, handY, BLUE, '#ffcf9f', {
          w: 30,
          r: 27,
          bend: 0.35,
        });
      }
    },
  };
}

const mixc = (u) => (u < 0.1 ? '#8c9ab8' : lerpCol('#8c9ab8', '#ffe27a', u));

const lerpCol = (a, b, u) =>
  u >= 1
    ? b
    : (([x, y]) =>
      '#' +
      x
        .map((q, i) =>
          Math.round(lerp(q, y[i], u))
            .toString(16)
            .padStart(2, '0'),
        )
        .join(''))([a, b].map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))));

export const spinTask = {
  make: spin,
  ko: '돌려!',
  en: 'TURN IT!',
  fromStage: 2,
  line: ['손잡이를 빙글빙글 돌려서 불을 켜!', 'Turn the handle round and round to light the lamp!'],
  variants: {
    dial: {
      fromStage: 3,
      ko: '금고 열어!',
      en: 'OPEN THE SAFE!',
      line: [
        '다이얼을 끌어 돌려 흰 바늘을 초록 칸에 맞춰!',
        'Drag the dial round until the white arrow is in the green!',
      ],
    },
  },
};
