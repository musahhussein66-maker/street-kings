// Procedural sound effects (WebAudio) - no audio files needed.
class AudioSystem {
  constructor() { this.ctx = null; this.master = null; this.muted = false; this._noise = null; }

  init() {
    if (!this.ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      this.ctx = new C();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.55;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.55;
  }

  get ok() { return this.ctx && !this.muted; }

  tone(f, dur, { type = 'sine', vol = 0.3, f2 = null, delay = 0 } = {}) {
    if (!this.ok) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  noise(dur, { vol = 0.3, freq = 1000, type = 'lowpass', delay = 0 } = {}) {
    if (!this.ok) return;
    if (!this._noise) {
      const len = this.ctx.sampleRate;
      this._noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this._noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    const t = this.ctx.currentTime + delay;
    const s = this.ctx.createBufferSource();
    s.buffer = this._noise;
    const f = this.ctx.createBiquadFilter();
    f.type = type; f.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.master);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }

  kick(p = 1) { this.tone(170, 0.12, { type: 'triangle', f2: 60, vol: 0.45 * p }); this.noise(0.05, { freq: 1800, vol: 0.22 }); }
  tackle() { this.noise(0.18, { freq: 700, vol: 0.5 }); this.tone(95, 0.15, { f2: 45, vol: 0.4 }); }
  swoosh() { this.noise(0.14, { type: 'bandpass', freq: 1300, vol: 0.12 }); }
  bounce() { this.tone(130, 0.06, { type: 'triangle', vol: 0.18 }); }
  post() { this.tone(950, 0.25, { type: 'triangle', f2: 700, vol: 0.3 }); }
  goal() {
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.22, { type: 'square', vol: 0.12, delay: i * 0.1 }));
    this.noise(1.4, { type: 'bandpass', freq: 900, vol: 0.16 });
  }
  whistle() {
    this.tone(2850, 0.22, { vol: 0.22 });
    this.tone(3000, 0.55, { vol: 0.22, delay: 0.26 });
  }
  beep(high) { this.tone(high ? 1320 : 880, high ? 0.35 : 0.14, { type: 'square', vol: 0.12 }); }
  click() { this.tone(620, 0.05, { type: 'square', vol: 0.08 }); }
  coin() { this.tone(988, 0.08, { type: 'square', vol: 0.1 }); this.tone(1319, 0.22, { type: 'square', vol: 0.1, delay: 0.08 }); }
  deny() { this.tone(160, 0.18, { type: 'sawtooth', vol: 0.12 }); }
  win() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => this.tone(f, 0.18, { type: 'triangle', vol: 0.2, delay: i * 0.12 })); }
  lose() { [392, 330, 262].forEach((f, i) => this.tone(f, 0.3, { type: 'triangle', vol: 0.2, delay: i * 0.2 })); }
}

export const Sfx = new AudioSystem();
