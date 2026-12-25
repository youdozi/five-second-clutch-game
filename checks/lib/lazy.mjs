// Ways of playing that must not pay: pressing without looking.
const press = (at) => (game, random, send) => {
  let frame = 0;
  let spot = [640, 400];
  return () => {
    const beat = frame++ % 7;
    if (beat === 0) {
      spot = at(random);
      send('move', ...spot);
      send('down', ...spot);
    } else if (beat === 4) {
      send('up', ...spot);
    }
  };
};

export const LAZY = {
  'does nothing': () => () => {},
  'presses the middle': press(() => [640, 400]),
  'presses anywhere': press((random) => [100 + random() * 1080, 140 + random() * 480]),

  'draws circles': (game, random, send) => {
    let frame = 0;
    return () => {
      const angle = ++frame * 0.42;
      const spot = [640 + Math.cos(angle) * 150, 400 + Math.sin(angle) * 150];
      if (frame % 40 === 1) {
        send('down', ...spot);
      }
      send('move', ...spot);
    };
  },

  'wipes across': (game, random, send) => {
    let frame = 0;
    return () => {
      const beat = frame++ % 24;
      if (beat < 20) {
        send('move', 90 + beat * 58, 420);
      }

      if (beat === 0) {
        send('down', 90, 420);
      } else if (beat === 20) {
        send('up', 1190, 420);
      }
    };
  },
};
