export class PlasterDryingSystem {
  constructor() {
    this.enabled = false;
    this.durationSeconds = 120;
    this.elapsedSeconds = 0;
    this.cured = false;
  }

  configure({ enabled = false, durationSeconds = 120 } = {}) {
    this.enabled = Boolean(enabled);
    const safeDur = Number.isFinite(durationSeconds) ? durationSeconds : 120;
    this.durationSeconds = Math.max(10, safeDur);
    this.elapsedSeconds = 0;
    this.cured = false;
  }

  get progress() {
    if (!this.enabled) return 0;
    return Math.min(1, this.elapsedSeconds / this.durationSeconds);
  }

  get percent() {
    return Math.round(this.progress * 100);
  }

  get remainingSeconds() {
    if (!this.enabled) return Infinity;
    return Math.max(0, this.durationSeconds - this.elapsedSeconds);
  }

  get stage() {
    const p = this.progress;
    if (!this.enabled || p < 0.4) return 'fresh';
    if (p < 0.75) return 'setting';
    if (p < 1) return 'hardening';
    return 'cured';
  }

  get label() {
    if (!this.enabled) return 'Fresh & Moist';
    const stage = this.stage;
    if (stage === 'fresh') return `Fresh (${this.percent}%)`;
    if (stage === 'setting') return `Setting (${this.percent}%)`;
    if (stage === 'hardening') return `Drying Fast! (${this.percent}%)`;
    return 'Cured (100%)';
  }

  update(dtSeconds, isPaused = false) {
    if (!this.enabled || isPaused || this.cured) return;
    this.elapsedSeconds += dtSeconds;
    if (this.elapsedSeconds >= this.durationSeconds) {
      this.elapsedSeconds = this.durationSeconds;
      this.cured = true;
    }
  }

  reset() {
    this.elapsedSeconds = 0;
    this.cured = false;
  }

  /**
   * Returns an ambient wall tint color reflecting lime-plaster moisture.
   */
  getEnvironmentTint() {
    const p = this.progress;
    if (p < 0.4) return 'rgba(95, 133, 100, 0.04)';
    if (p < 0.75) return 'rgba(212, 165, 72, 0.08)';
    return `rgba(196, 99, 69, ${0.12 + (p - 0.75) * 0.3})`;
  }
}
