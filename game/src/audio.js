// Aurora Cup — sound: tiny WebAudio synth, no audio files.
// Everything is generated, so the game stays offline and self-contained.

const AudioSys = {
  ctx: null,
  muted: false,
  enabled: true,

  init() {
    if (this.ctx || !this.enabled) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
    } catch (e) {
      this.enabled = false;
    }
  },

  resume() {
    this.init();
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  },

  // A short tone with a pitch slide and a volume envelope.
  tone(freqStart, freqEnd, duration, type, volume) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freqStart, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t + duration);
    gain.gain.setValueAtTime(volume || 0.15, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  },

  // Filtered noise burst (crowd, whistle air, kick thud).
  noise(duration, filterFreq, volume) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq || 1200;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume || 0.2, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(t);
  },

  kick(power) {
    this.noise(0.09, 300, 0.25);
    this.tone(140, 55, 0.1, 'triangle', 0.2 * (power || 1));
  },

  bounce() {
    this.tone(220, 140, 0.06, 'sine', 0.08);
  },

  pass() {
    this.tone(500, 700, 0.07, 'sine', 0.1);
  },

  whistle(long) {
    const d = long ? 0.7 : 0.28;
    this.tone(2350, 2350, d, 'square', 0.06);
    this.tone(2450, 2450, d, 'square', 0.04);
  },

  goalCheer() {
    this.noise(1.4, 900, 0.3);
    this.noise(1.0, 1600, 0.16);
    this.tone(523, 523, 0.16, 'triangle', 0.14);
    setTimeout(() => this.tone(659, 659, 0.16, 'triangle', 0.14), 140);
    setTimeout(() => this.tone(784, 784, 0.3, 'triangle', 0.16), 280);
  },

  click() {
    this.tone(800, 900, 0.05, 'sine', 0.08);
  },
};
