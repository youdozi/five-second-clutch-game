// A stand-in for the browser's canvas, so the drawing code can run in Node. It draws nothing and knows only what a real
// context knows: a misspelt method is an error here as it is in a browser. A coordinate that is not a number is an error
// too, where a browser would silently draw nothing.
// noinspection JSUnusedGlobalSymbols
const gradient = { addColorStop() {} };

// noinspection JSUnusedGlobalSymbols
export const fakeCanvas = {
  canvas: { width: 1280, height: 720 },
  font: '10px sans-serif',
  globalAlpha: 1,
  measureText(text) {
    const size = parseFloat(this.font.slice(this.font.search(/[\d.]+px/)));
    return { width: String(text).length * size * 0.62 };
  },
  createLinearGradient: () => gradient,
  createRadialGradient: () => gradient,
};

const METHODS = `save restore translate scale rotate transform setTransform beginPath closePath moveTo lineTo arc arcTo
  ellipse rect roundRect quadraticCurveTo bezierCurveTo fill stroke clip fillRect strokeRect clearRect fillText
  strokeText drawImage setLineDash`.split(/\s+/);

for (const name of METHODS) {
  fakeCanvas[name] = (...values) => {
    if (values.some(Number.isNaN)) {
      throw new Error(`${name}(${values.join(', ')})`);
    }
  };
}

// noinspection JSUnusedGlobalSymbols
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => fakeCanvas }) };
