// The beat of the music. The run changes scene on it, so cuts and drums fall together.
export const beat = {
  t0: 0,
  bpm: 118,
  next: 0,
  at(now) {
    return ((now - this.t0) * this.bpm) / 60;
  },

  time(b) {
    return this.t0 + (b * 60) / this.bpm;
  },

  set(bpm, now) {
    const b = this.at(now);
    this.bpm = bpm;
    this.t0 = now - (b * 60) / bpm;
  },

  start(now, bpm) {
    this.t0 = now;
    this.bpm = bpm;
    this.next = 0;
  },

  // next half beat
  snap(now, minDelay) {
    const b = Math.ceil(this.at(now + minDelay) * 2 - 1e-6) / 2;
    return this.time(b);
  },
};
