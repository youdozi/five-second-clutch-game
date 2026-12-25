// The only place where the game asks the browser for something: storage, chance, the date, a spare canvas.
// The rules get these passed in, so a check can replace them.
export const device = {
  // private windows and blocked storage must not stop the game
  store: {
    get(key) {
      try {
        return localStorage.getItem(key);
      } catch {
        return null;
      }
    },

    set(key, value) {
      try {
        localStorage.setItem(key, value);
      } catch {}
    },
  },

  chance: () => Math.random(),
  newSeed: () => crypto.getRandomValues(new Uint32Array(1))[0],
  newId: (chance) => Date.now() + '-' + chance(),

  canvas(width = 300, height = 150) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  },
};
