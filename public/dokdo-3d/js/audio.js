// Tiny Web Audio synth — every sound is generated, no audio files needed.

export class SoundKit {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
  }

  /** Must be called from a user gesture at least once (browsers block autoplay). */
  unlock() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.55;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
    } catch { /* audio is optional */ }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.55;
  }

  _now() { return this.ctx.currentTime; }

  _tone({ type = "sine", from = 440, to = null, start = 0, dur = 0.15, gain = 0.2, curve = "exp" }) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this._now() + start;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(from, t0);
      if (to != null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(gain, t0 + Math.min(0.02, dur * 0.25));
      if (curve === "exp") g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      else g.gain.linearRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g).connect(this.master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.03);
    } catch { /* ignore */ }
  }

  _noise({ start = 0, dur = 0.2, gain = 0.15, freq = 1200, q = 0.8 }) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this._now() + start;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = freq;
      filter.Q.value = q;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(gain, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filter).connect(g).connect(this.master);
      src.start(t0);
    } catch { /* ignore */ }
  }

  click() { this._tone({ type: "sine", from: 620, to: 820, dur: 0.07, gain: 0.12 }); }

  jump() { this._tone({ type: "sine", from: 320, to: 700, dur: 0.14, gain: 0.14 }); }

  ding() {
    this._tone({ type: "sine", from: 1318.5, dur: 0.16, gain: 0.22 });
    this._tone({ type: "sine", from: 1568, start: 0.11, dur: 0.28, gain: 0.22 });
    this._tone({ type: "triangle", from: 2093, start: 0.2, dur: 0.3, gain: 0.1 });
  }

  wrong() {
    this._tone({ type: "sawtooth", from: 185, to: 110, dur: 0.3, gain: 0.16 });
    this._tone({ type: "square", from: 150, to: 92, dur: 0.3, gain: 0.08 });
  }

  stamp() {
    this._tone({ type: "sine", from: 150, to: 52, dur: 0.22, gain: 0.4 });
    this._noise({ dur: 0.14, gain: 0.22, freq: 420, q: 0.6 });
    this._tone({ type: "sine", from: 988, start: 0.13, dur: 0.16, gain: 0.16 });
    this._tone({ type: "sine", from: 1319, start: 0.22, dur: 0.24, gain: 0.16 });
  }

  portal() {
    [523, 659, 784, 1047].forEach((f, i) => this._tone({ type: "triangle", from: f, start: i * 0.07, dur: 0.22, gain: 0.14 }));
  }

  horn() {
    // Ship horn: two low detuned saws through a low-pass sweep.
    if (!this.ctx) return;
    try {
      const t0 = this._now();
      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(260, t0);
      filter.frequency.linearRampToValueAtTime(520, t0 + 0.5);
      filter.frequency.linearRampToValueAtTime(240, t0 + 1.9);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.32, t0 + 0.12);
      g.gain.setValueAtTime(0.32, t0 + 1.5);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.1);
      filter.connect(g).connect(this.master);
      for (const f of [82.4, 110, 164.8]) {
        const osc = this.ctx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.value = f;
        osc.detune.value = (Math.random() - 0.5) * 12;
        osc.connect(filter);
        osc.start(t0);
        osc.stop(t0 + 2.2);
      }
      if (this.muted) g.gain.value = 0;
    } catch { /* ignore */ }
  }

  fanfare() {
    const notes = [
      [523.25, 0.0], [659.25, 0.13], [783.99, 0.26], [1046.5, 0.39],
      [783.99, 0.55], [1046.5, 0.68], [1318.5, 0.81],
    ];
    for (const [f, t] of notes) {
      this._tone({ type: "triangle", from: f, start: t, dur: 0.3, gain: 0.2 });
      this._tone({ type: "square", from: f / 2, start: t, dur: 0.26, gain: 0.05 });
    }
    // Final chord
    for (const f of [523.25, 659.25, 783.99, 1046.5, 1568]) {
      this._tone({ type: "triangle", from: f, start: 1.0, dur: 1.1, gain: 0.14 });
    }
    this._noise({ start: 1.0, dur: 0.5, gain: 0.08, freq: 5200, q: 0.5 });
  }
}
