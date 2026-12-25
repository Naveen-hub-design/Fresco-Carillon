export const TILE_STATE = {
  STABLE: 'stable',
  TRIGGERED: 'triggered',
  CRACKING: 'cracking',
  COLLAPSING: 'collapsing',
  MISSING: 'missing'
};

export const COLLAPSE_DURATION_MS = 2000;

export class CollapsingTile {
  constructor({ id, x, y, width = 96, height = 22, durationMs = COLLAPSE_DURATION_MS }) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.durationMs = durationMs;
    this.isFast = durationMs < COLLAPSE_DURATION_MS;
    this.isCollapsingTile = true;

    this.state = TILE_STATE.STABLE;
    this.elapsedMs = 0;
    this.solid = true;
    this.oneWay = false;
    this._playedCrack = false;
    this._playedCollapse = false;
    this._crumbleTick = 0;
  }

  get remainingMs() {
    if (this.state === TILE_STATE.STABLE) return this.durationMs;
    if (this.state === TILE_STATE.MISSING) return 0;
    return Math.max(0, this.durationMs - this.elapsedMs);
  }

  get progress() {
    if (this.state === TILE_STATE.STABLE) return 0;
    if (this.state === TILE_STATE.MISSING) return 1;
    return Math.min(1, this.elapsedMs / this.durationMs);
  }

  trigger() {
    if (this.state !== TILE_STATE.STABLE) return false;
    this.state = TILE_STATE.TRIGGERED;
    this.elapsedMs = 0;
    return true;
  }

  update(dtSeconds, isPaused = false, { audio = null, particles = null } = {}) {
    if (isPaused) return;
    if (this.state === TILE_STATE.STABLE || this.state === TILE_STATE.MISSING) return;

    this.elapsedMs += dtSeconds * 1000;

    if (this.elapsedMs >= this.durationMs) {
      this.elapsedMs = this.durationMs;
      this.state = TILE_STATE.MISSING;
      this.solid = false;
      if (!this._playedCollapse) {
        this._playedCollapse = true;
        if (audio) audio.playTileCollapse();
        if (particles) particles.emitPlasterDebris(this.x, this.y, this.width, 14);
      }
      return;
    }

    const ratio = this.elapsedMs / this.durationMs;
    if (ratio >= 0.75) {
      this.state = TILE_STATE.COLLAPSING;
      this._crumbleTick += dtSeconds;
      if (particles && this._crumbleTick >= 0.14) {
        this._crumbleTick = 0;
        particles.emitPlasterDebris(this.x, this.y + this.height * 0.5, this.width, 2);
      }
    } else if (ratio >= 0.35) {
      this.state = TILE_STATE.CRACKING;
      if (!this._playedCrack) {
        this._playedCrack = true;
        if (audio) audio.playTileCrack();
        if (particles) particles.emitPlasterDebris(this.x, this.y, this.width, 5);
      }
    } else {
      this.state = TILE_STATE.TRIGGERED;
    }
  }

  reset() {
    this.state = TILE_STATE.STABLE;
    this.elapsedMs = 0;
    this.solid = true;
    this._playedCrack = false;
    this._playedCollapse = false;
    this._crumbleTick = 0;
  }

  render(ctx, { reducedMotion = false } = {}) {
    if (this.state === TILE_STATE.MISSING) {
      ctx.save();
      ctx.strokeStyle = 'rgba(212, 165, 72, 0.22)';
      if (typeof ctx.setLineDash === 'function') {
        ctx.setLineDash([5, 5]);
      }
      ctx.strokeRect(this.x, this.y, this.width, this.height);
      ctx.restore();
      return;
    }

    const shakeX = reducedMotion
      ? 0
      : this.state === TILE_STATE.COLLAPSING
        ? Math.sin(this.elapsedMs * 0.18) * 3
        : this.state === TILE_STATE.CRACKING
          ? Math.sin(this.elapsedMs * 0.12) * 1.2
          : 0;
    const dropY = !reducedMotion && this.state === TILE_STATE.COLLAPSING ? 3 : 0;

    ctx.save();
    ctx.translate(shakeX, dropY);

    if (this.state === TILE_STATE.STABLE) {
      ctx.fillStyle = this.isFast ? '#e2c5ab' : '#e7dcc6';
    } else if (this.state === TILE_STATE.TRIGGERED) {
      ctx.fillStyle = '#e0c097';
    } else if (this.state === TILE_STATE.CRACKING) {
      ctx.fillStyle = '#d1926d';
    } else {
      ctx.fillStyle = '#c46345';
    }

    ctx.fillRect(this.x, this.y, this.width, this.height);
    ctx.strokeStyle = '#3b2c22';
    ctx.lineWidth = 2;
    ctx.strokeRect(this.x, this.y, this.width, this.height);

    // Mosaic accent border (amber-red for fast tiles, blue for standard 2s tiles)
    ctx.fillStyle = this.isFast ? '#c46345' : '#2e5e8a';
    ctx.fillRect(this.x + 4, this.y + 3, this.width - 8, 4);

    if (this.state !== TILE_STATE.STABLE) {
      ctx.strokeStyle = '#3b2c22';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(this.x + this.width * 0.25, this.y + 2);
      ctx.lineTo(this.x + this.width * 0.34, this.y + this.height * 0.55);
      ctx.lineTo(this.x + this.width * 0.28, this.y + this.height - 2);
      if (this.state === TILE_STATE.CRACKING || this.state === TILE_STATE.COLLAPSING) {
        ctx.moveTo(this.x + this.width * 0.65, this.y + 2);
        ctx.lineTo(this.x + this.width * 0.58, this.y + this.height * 0.6);
        ctx.lineTo(this.x + this.width * 0.72, this.y + this.height - 2);
        ctx.moveTo(this.x + this.width * 0.45, this.y + this.height * 0.4);
        ctx.lineTo(this.x + this.width * 0.54, this.y + this.height - 2);
      }
      ctx.stroke();

      const ratio = Math.max(0, this.remainingMs / this.durationMs);
      ctx.fillStyle = 'rgba(34, 24, 18, 0.78)';
      ctx.fillRect(this.x + 6, this.y + this.height - 7, this.width - 12, 4);

      if (!reducedMotion) {
        const dustCount =
          this.state === TILE_STATE.CRACKING || this.state === TILE_STATE.COLLAPSING ? 4 : 2;
        ctx.fillStyle = 'rgba(231, 220, 198, 0.55)';
        for (let i = 0; i < dustCount; i++) {
          const phase = ((this.elapsedMs * 0.0022 + i * 0.31) % 1);
          const dx = this.x + ((i + 0.5) / dustCount) * this.width;
          const dy = this.y + this.height + phase * 18;
          ctx.beginPath();
          ctx.arc(dx, dy, 1.8 * (1 - phase * 0.5), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.fillStyle = ratio > 0.35 ? '#ffe6a3' : '#ff6f59';
      ctx.fillRect(this.x + 6, this.y + this.height - 7, (this.width - 12) * ratio, 4);
    }

    ctx.restore();
  }
}

export class CollapsingTileManager {
  constructor() {
    this.tiles = [];
  }

  load(tileSpecs = []) {
    this.tiles = tileSpecs.map((spec) => new CollapsingTile(spec));
  }

  update(dtSeconds, isPaused = false, standingCollider = null, fx = {}) {
    if (standingCollider && standingCollider.isCollapsingTile) {
      standingCollider.trigger();
    }
    for (const tile of this.tiles) {
      tile.update(dtSeconds, isPaused, fx);
    }
  }

  getMostUrgentTile() {
    let urgent = null;
    for (const tile of this.tiles) {
      if (tile.state !== TILE_STATE.STABLE && tile.state !== TILE_STATE.MISSING) {
        if (!urgent || tile.remainingMs < urgent.remainingMs) {
          urgent = tile;
        }
      }
    }
    return urgent;
  }

  resetAll() {
    for (const tile of this.tiles) {
      tile.reset();
    }
  }

  render(ctx, options = {}) {
    for (const tile of this.tiles) {
      tile.render(ctx, options);
    }
  }
}
