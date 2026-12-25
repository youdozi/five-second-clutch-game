// Mouse pointers that show what the hand can do here: open hand, closed hand, finger, scissors, or a plain ring.
// White with a dark edge, so they never look like the violet guide.
const svg = (w, x, y, body, key) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${w}' viewBox='0 0 48 48'><g stroke='#1b1230' stroke-width='3.4' stroke-linejoin='round' stroke-linecap='round' fill='#fff'>${body}</g></svg>`)}") ${x} ${y}, ${key}`;

const PALM =
  '<path d=\'M13 27V14a3.4 3.4 0 0 1 6.8 0v-3a3.4 3.4 0 0 1 6.8 0v2.4a3.4 3.4 0 0 1 6.8 0V18a3.2 3.2 0 0 1 6.4 0v12c0 8-5 13-12.500 13C19 43 16 40 12.500 34.500L7.600 27.500a3.300 3.300 0 0 1 5.400-3.600z\'/><path d=\'M19.800 13v10M26.600 13v10M33.400 17v7\' fill=\'none\' stroke-width=\'2.600\'/>';

const FIST =
  '<path d=\'M12 25v-3.500a3.600 3.600 0 0 1 7 0V20a3.600 3.600 0 0 1 7.200 0 3.600 3.600 0 0 1 7.200 1 3.400 3.400 0 0 1 6.600 1.200V31c0 7-5 12-12.500 12S14 40 11.500 35L9 30c-1-3 1-5 3-5z\'/><path d=\'M19 21v6M26.200 20.500V27M33.400 21.500V27\' fill=\'none\' stroke-width=\'2.600\'/>';

const FINGER =
  '<path d=\'M17 27V9a3.700 3.700 0 0 1 7.400 0v11a3.400 3.400 0 0 1 6.600 1 3.400 3.400 0 0 1 6.500 1.500 3.200 3.200 0 0 1 5 2.500v7c0 7-5 12-12 12-8 0-11-3-14.500-8.500L11 29.500a3.400 3.400 0 0 1 6-2.500z\'/>';

// Which one to show is decided by the task on screen, see cursor() in core/game.js.
export const CURSORS = {
  ring: svg(
    44,
    22,
    22,
    '<circle cx=\'24\' cy=\'24\' r=\'13\' fill=\'none\' stroke-width=\'8\'/><circle cx=\'24\' cy=\'24\' r=\'13\' fill=\'none\' stroke=\'#fff\'/><circle cx=\'24\' cy=\'24\' r=\'3.500\'/>',
    'crosshair',
  ),
  press: svg(44, 19, 6, FINGER, 'pointer'),
  pressed: svg(38, 16, 5, FINGER, 'pointer'),
  grab: svg(44, 23, 23, PALM, 'grab'),
  grabbing: svg(44, 23, 25, FIST, 'grabbing'),
  move: svg(44, 22, 22, '<path d=\'M3 24l10-9v5h22v-5l10 9-10 9v-5H13v5z\'/>', 'ew-resize'),
  cut: svg(
    44,
    22,
    22,
    '<path d=\'M22 20L37 5M26 20L11 5\' stroke-width=\'9\'/><path d=\'M22 20L37 5M26 20L11 5\' stroke=\'#fff\' stroke-width=\'4\'/><circle cx=\'15\' cy=\'33\' r=\'7\' fill=\'#ff5a6a\'/><circle cx=\'33\' cy=\'33\' r=\'7\' fill=\'#ff5a6a\'/>',
    'pointer',
  ),
  none: 'none',
};
