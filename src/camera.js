import { clamp } from './physics.js';

export class Camera {
  constructor(viewWidth = 1200, viewHeight = 675) {
    this.x = 0;
    this.y = 0;
    this.viewWidth = viewWidth;
    this.viewHeight = viewHeight;
    this.worldWidth = 1600;
    this.worldHeight = 720;

    this.shakeTimer = 0;
    this.shakeDuration = 0;
    this.shakeMagnitude = 0;
    this.shakeX = 0;
    this.shakeY = 0;
    this.reducedMotion = false;
  }

  setReducedMotion(enabled) {
    this.reducedMotion = Boolean(enabled);
    if (this.reducedMotion) {
      this.shakeTimer = 0;
      this.shakeDuration = 0;
      this.shakeMagnitude = 0;
      this.shakeX = 0;
      this.shakeY = 0;
    }
  }

  setViewSize(width, height) {
    this.viewWidth = Math.max(320, width);
    this.viewHeight = Math.max(240, height);
  }

  setWorldSize(width, height) {
    this.worldWidth = width;
    this.worldHeight = height;
  }

  snapTo(targetX, targetY) {
    const desiredX = targetX - this.viewWidth * 0.45;
    const desiredY = targetY - this.viewHeight * 0.55;
    this.x = this._clampX(desiredX);
    this.y = this._clampY(desiredY);
  }

  addShake(magnitude = 4, duration = 0.18) {
    if (this.reducedMotion) return;
    const safeMag = Number.isFinite(magnitude) && magnitude > 0 ? magnitude : 0;
    const safeDur = Number.isFinite(duration) && duration > 0 ? duration : 0;
    if (safeMag === 0 || safeDur === 0) return;
    // Keep shake subtle and comfortable
    this.shakeMagnitude = Math.min(8, Math.max(this.shakeMagnitude, safeMag));
    this.shakeDuration = Math.max(this.shakeDuration, safeDur);
    this.shakeTimer = Math.max(this.shakeTimer, safeDur);
  }

  update(dt, targetX, targetY, facing = 1) {
    const lookAhead = facing * 65;
    const desiredX = this._clampX(targetX + lookAhead - this.viewWidth * 0.45);
    const desiredY = this._clampY(targetY - this.viewHeight * 0.54);

    // Frame-rate independent smooth exponential easing
    const smoothFactor = 1 - Math.exp(-6.5 * dt);
    this.x += (desiredX - this.x) * smoothFactor;
    this.y += (desiredY - this.y) * smoothFactor;

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      const decay = this.shakeDuration > 0 ? this.shakeTimer / this.shakeDuration : 0;
      const mag = this.shakeMagnitude * decay;
      this.shakeX = (Math.random() * 2 - 1) * mag;
      this.shakeY = (Math.random() * 2 - 1) * mag;
      if (this.shakeTimer === 0) {
        this.shakeMagnitude = 0;
        this.shakeDuration = 0;
        this.shakeX = 0;
        this.shakeY = 0;
      }
    }
  }

  _clampX(x) {
    if (this.worldWidth <= this.viewWidth) {
      return -(this.viewWidth - this.worldWidth) / 2;
    }
    return clamp(x, 0, this.worldWidth - this.viewWidth);
  }

  _clampY(y) {
    if (this.worldHeight <= this.viewHeight) {
      return -(this.viewHeight - this.worldHeight) / 2;
    }
    return clamp(y, 0, this.worldHeight - this.viewHeight);
  }
}
