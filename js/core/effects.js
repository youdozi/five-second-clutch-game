// The show around the rules: confetti, shaking, flashes, the camera and the trail behind the pointer.
// Nothing here is read by a task, so a run comes out the same with or without it.
import { GOLD, SHAPES, WHITE } from '../draw/brush.js';
import { TAU } from './math.js';

export const createShow = () => ({
  shake: 0,
  zoom: 0,
  // seconds the picture stands still on a hit
  hold: 0,
  flash: 0,
  flashColour: WHITE,
  // 0 to 1: how far the hall lights are down for the last life
  dark: 0,
  particles: [],
  presses: [],
  trail: [],
  camera: { x: 640, y: 380, z: 1 },
});

// chance is only for looks. quiet = no pictures at all, as in the simulated runs.
export function createEffects(game, show, chance, quiet) {
  const add = (p) => {
    if (!quiet && show.particles.length < 260) {
      show.particles.push(p);
    }
  };
  const few = (n) => (game.calm ? Math.ceil(n * 0.35) : n);
  const effects = {
    confetti(x, y, n) {
      for (let i = 0; i < few(n); i++) {
        const a = chance() * TAU;
        const v = 260 + chance() * 760;
        add({
          k: 0,
          x,
          y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v - 320,
          g: 1500,
          r: chance() * 6,
          vr: (chance() - 0.5) * 22,
          s: 11 + chance() * 13,
          c: SHAPES[i % 5].c,
          t: 0,
          l: 0.7 + chance() * 0.6,
          d: 2.2,
        });
      }
    },

    spark(x, y, n, c) {
      for (let i = 0; i < few(n); i++) {
        const a = chance() * TAU;
        const v = 300 + chance() * 800;
        add({
          k: 1,
          x,
          y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          g: 700,
          s: 5 + chance() * 5,
          c,
          t: 0,
          l: 0.16 + chance() * 0.24,
          d: 3,
        });
      }
    },

    puff(x, y, n, c) {
      for (let i = 0; i < few(n); i++) {
        const a = chance() * TAU;
        const v = 60 + chance() * 330;
        add({
          k: 2,
          x,
          y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v - 60,
          g: -120,
          s: 14 + chance() * 24,
          c,
          t: 0,
          l: 0.35 + chance() * 0.4,
          d: 3.5,
        });
      }
    },

    ring(x, y, c) {
      add({ k: 3, x, y, vx: 0, vy: 0, g: 0, s: 50, c, t: 0, l: 0.32, d: 0 });
    },

    chip(x, y, n, c) {
      for (let i = 0; i < few(n); i++) {
        const a = -Math.PI * chance();
        const v = 200 + chance() * 620;
        add({
          k: 0,
          x,
          y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          g: 1900,
          r: chance() * 6,
          vr: (chance() - 0.5) * 18,
          s: 10 + chance() * 14,
          c,
          t: 0,
          l: 0.5 + chance() * 0.4,
          d: 1,
        });
      }
    },

    boom(x, y) {
      effects.puff(x, y, 12, '#ff9b3d');
      effects.spark(x, y, 26, GOLD);
      effects.ring(x, y, WHITE);
      if (!game.calm) {
        show.flash = 0.3;
        show.flashColour = '#fff3c4';
      }
    },

    // the burning end of the fuse
    fuse(x, y) {
      if (game.calm || chance() >= 0.5) return;
      add({
        k: 1,
        x,
        y,
        vx: 100 + chance() * 260,
        vy: -100 - chance() * 260,
        g: 900,
        s: 5,
        c: GOLD,
        t: 0,
        l: 0.22,
        d: 1,
      });
    },
  };
  return effects;
}

export function stepShow(show, wall, dt) {
  show.shake = Math.max(0, show.shake - dt * 2.3);
  show.zoom *= Math.exp(-dt * 11);
  show.flash = Math.max(0, show.flash - dt * 2.6);
  for (const p of show.particles) {
    p.t += dt;
    p.vy += p.g * dt;
    const q = Math.exp(-p.d * dt);
    p.vx *= q;
    p.vy *= q;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.vr) {
      p.r += p.vr * dt;
    }
  }

  for (let i = show.particles.length; i--;) {
    if (show.particles[i].t > show.particles[i].l) {
      show.particles.splice(i, 1);
    }
  }

  for (const p of show.presses) {
    p.t += dt;
  }

  while (show.presses.length && show.presses[0].t > 0.3) {
    show.presses.shift();
  }

  while (show.trail.length && wall - show.trail[0][2] > 0.13) {
    show.trail.shift();
  }
}
