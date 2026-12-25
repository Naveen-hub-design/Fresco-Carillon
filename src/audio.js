export class AudioManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.volume = 0.75;
    this.muted = false;
    this.stepCooldown = 0;
    this._lastPlayTimes = new Map();
    this._scheduledTimers = [];
    this._ambientNodes = null;
    this.currentAmbientLevel = null;
  }

  ensureContext() {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.connect(this.ctx.destination);
      this._applyGain();
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  unlock() {
    this.ensureContext();
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, Number(val) || 0));
    this._applyGain();
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.muted) {
      this.clearScheduled();
      this.stopAmbient();
    } else if (this.currentAmbientLevel != null) {
      this.startLevelAmbient(this.currentAmbientLevel);
    }
    this._applyGain();
  }

  startLevelAmbient(levelId) {
    this.stopAmbient();
    this.currentAmbientLevel = levelId;
    if (this.muted) return;

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const freqsByLevel = {
      1: [130.81, 196.0],  // C3 + G3
      2: [146.83, 220.0],  // D3 + A3
      3: [164.81, 246.94], // E3 + B3
      4: [174.61, 261.63], // F3 + C4
      5: [196.0, 293.66],  // G3 + D4
      6: [220.0, 329.63]   // A3 + E4
    };
    const [f1, f2] = freqsByLevel[levelId] || freqsByLevel[1];

    const now = ctx.currentTime;
    const ambientGain = ctx.createGain();
    ambientGain.gain.setValueAtTime(0.0001, now);
    ambientGain.gain.exponentialRampToValueAtTime(0.032, now + 0.6);
    ambientGain.connect(this.masterGain);

    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(f1, now);
    osc1.connect(ambientGain);
    osc1.start(now);

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(f2, now);
    osc2.connect(ambientGain);
    osc2.start(now);

    this._ambientNodes = { osc1, osc2, gain: ambientGain, levelId };
  }

  stopAmbient() {
    if (!this._ambientNodes) return;
    const { osc1, osc2, gain } = this._ambientNodes;
    try {
      osc1.stop();
      osc1.disconnect();
    } catch {}
    try {
      osc2.stop();
      osc2.disconnect();
    } catch {}
    try {
      gain.disconnect();
    } catch {}
    this._ambientNodes = null;
  }

  clearScheduled() {
    for (const tid of this._scheduledTimers) {
      clearTimeout(tid);
    }
    this._scheduledTimers.length = 0;
  }

  _applyGain() {
    if (!this.masterGain || !this.ctx) return;
    const target = this.muted ? 0 : this.volume;
    this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.015);
  }

  _canPlay(key, minGapMs = 35) {
    const now = Date.now();
    const prev = this._lastPlayTimes.get(key) || 0;
    if (now - prev < minGapMs) return false;
    this._lastPlayTimes.set(key, now);
    return true;
  }

  playBellNote(frequency, duration = 0.9, volumeScale = 1) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    if (!this._canPlay(`bell-${Math.round(frequency)}`, 40)) return;

    const now = ctx.currentTime;
    const partials = [
      { ratio: 1, gain: 0.34 * volumeScale, decay: duration },
      { ratio: 2, gain: 0.15 * volumeScale, decay: duration * 0.7 },
      { ratio: 3, gain: 0.075 * volumeScale, decay: duration * 0.45 },
      { ratio: 2.4, gain: 0.055 * volumeScale, decay: duration * 0.35 }
    ];

    for (const p of partials) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = p.ratio === 1 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(frequency * p.ratio, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.001, p.gain), now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + p.decay + 0.03);
    }
  }

  playEchoBellNote(frequency) {
    this.playBellNote(frequency * 2, 0.75, 0.52);
  }

  playChordCompletion(frequencies = [261.63, 329.63, 392.0]) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;

    frequencies.forEach((freq, idx) => {
      const tid = setTimeout(() => {
        this.playBellNote(freq, 1.15);
      }, idx * 85);
      this._scheduledTimers.push(tid);
    });
  }

  playSequenceHint(frequencies = [], { stepMs = 340, onNote = null, onDone = null } = {}) {
    if (!frequencies.length) return;
    this.clearScheduled();
    const ctx = this.ensureContext();

    frequencies.forEach((freq, idx) => {
      const tid = setTimeout(() => {
        if (ctx && !this.muted) {
          this.playBellNote(freq, 0.75, 0.85);
        }
        if (typeof onNote === 'function') {
          onNote(idx);
        }
      }, idx * stepMs);
      this._scheduledTimers.push(tid);
    });

    if (typeof onDone === 'function') {
      const doneTid = setTimeout(() => {
        onDone();
      }, frequencies.length * stepMs);
      this._scheduledTimers.push(doneTid);
    }
  }

  playWrongNote() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted || !this._canPlay('wrong', 90)) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(124, now + 0.24);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.14, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  playHurt() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted || !this._canPlay('hurt', 160)) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.22);

    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  playGateOpening() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted || !this._canPlay('gate', 180)) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(196, now);
    osc.frequency.exponentialRampToValueAtTime(392, now + 0.65);
    osc2.frequency.setValueAtTime(293.66, now);
    osc2.frequency.exponentialRampToValueAtTime(587.33, now + 0.65);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.22, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.8);

    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.85);
    osc2.stop(now + 0.85);
  }

  playTileCrack() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted || !this._canPlay('crack', 90)) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(170, now + 0.07);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  playTileCollapse() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted || !this._canPlay('collapse', 120)) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.28);

    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  playLand() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted || !this._canPlay('land', 80)) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(62, now + 0.09);

    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  playStep(dt = 0.016) {
    this.stepCooldown -= dt;
    if (this.stepCooldown > 0) return;
    this.stepCooldown = 0.23;

    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.045);

    gain.gain.setValueAtTime(0.042, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  playJump() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted || !this._canPlay('jump', 80)) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(380, now + 0.12);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  playLevelComplete() {
    const notes = [261.63, 329.63, 392.0, 523.25];
    notes.forEach((freq, idx) => {
      const tid = setTimeout(() => this.playBellNote(freq, 1.3), idx * 110);
      this._scheduledTimers.push(tid);
    });
  }

  playGrandVictoryMelody() {
    // Original celebratory Renaissance dome carillon fanfare
    const sequence = [
      { freq: 261.63, delay: 0, dur: 0.9 },
      { freq: 329.63, delay: 140, dur: 0.9 },
      { freq: 392.0, delay: 280, dur: 0.9 },
      { freq: 523.25, delay: 430, dur: 1.2 },
      { freq: 493.88, delay: 620, dur: 0.85 },
      { freq: 587.33, delay: 780, dur: 0.95 },
      { freq: 783.99, delay: 980, dur: 1.8 },
      { freq: 523.25, delay: 980, dur: 1.8 }
    ];
    for (const n of sequence) {
      const tid = setTimeout(() => this.playBellNote(n.freq, n.dur, 0.95), n.delay);
      this._scheduledTimers.push(tid);
    }
  }

  cleanup() {
    for (const tid of this._scheduledTimers) {
      clearTimeout(tid);
    }
    this._scheduledTimers.length = 0;
  }
}
