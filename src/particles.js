const MAX_PARTICLES = 180;

export class ParticleSystem {
  constructor(worldWidth = 1600, worldHeight = 720) {
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;
    this.particles = [];
    this._particlePool = [];
    this.soundWaves = [];
    this.harmonicPulses = [];
    this.noteGlyphs = [];
    this.ambientMotes = [];
    this.reducedMotion = false;
    this._seedAmbient();
  }

  setReducedMotion(enabled) {
    this.reducedMotion = Boolean(enabled);
  }

  setWorldSize(width, height) {
    this.worldWidth = width;
    this.worldHeight = height;
    this._seedAmbient();
  }

  _seedAmbient() {
    this.ambientMotes = [];
    const count = 48;
    for (let i = 0; i < count; i++) {
      this.ambientMotes.push({
        x: Math.random() * this.worldWidth,
        y: Math.random() * this.worldHeight,
        r: 1.2 + Math.random() * 2.4,
        vx: -8 + Math.random() * 16,
        vy: -14 + Math.random() * 8,
        alpha: 0.22 + Math.random() * 0.48,
        phase: Math.random() * Math.PI * 2,
        kind: i % 4 === 0 ? 'glow' : i % 3 === 0 ? 'plaster' : 'dust'
      });
    }
  }

  _pushParticle(spec) {
    let p;
    if (this.particles.length >= MAX_PARTICLES) {
      p = this.particles.shift();
    } else if (this._particlePool.length > 0) {
      p = this._particlePool.pop();
    } else {
      p = {};
    }
    p.x = spec.x;
    p.y = spec.y;
    p.vx = spec.vx;
    p.vy = spec.vy;
    p.size = spec.size;
    p.color = spec.color;
    p.life = spec.life;
    p.maxLife = spec.maxLife;
    p.gravity = spec.gravity;
    this.particles.push(p);
  }

  emitBurst(x, y, color, count = 12, speed = 130) {
    const actualCount = this.reducedMotion ? Math.min(count, 2) : count;
    for (let i = 0; i < actualCount; i++) {
      const angle = (Math.PI * 2 * i) / actualCount + (Math.random() - 0.5) * 0.4;
      const spd = speed * (0.45 + Math.random() * 0.7);
      this._pushParticle({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 35,
        size: 2.5 + Math.random() * 3.5,
        color,
        life: 0.45 + Math.random() * 0.4,
        maxLife: 0.85,
        gravity: 340
      });
    }
  }

  emitPlasterDebris(x, y, width, count = 8) {
    const colors = ['#f6efe0', '#d8cbb5', '#c46345', '#a9977f'];
    for (let i = 0; i < count; i++) {
      this._pushParticle({
        x: x + Math.random() * width,
        y: y + Math.random() * 10,
        vx: -45 + Math.random() * 90,
        vy: 30 + Math.random() * 110,
        size: 3 + Math.random() * 4,
        color: colors[i % colors.length],
        life: 0.6 + Math.random() * 0.45,
        maxLife: 1.05,
        gravity: 680
      });
    }
  }

  emitNoteGlyph(x, y, color, text = '♪') {
    if (this.noteGlyphs.length >= 28) {
      this.noteGlyphs.shift();
    }
    this.noteGlyphs.push({
      x: x + (Math.random() - 0.5) * 16,
      y: y - 14,
      vx: (Math.random() - 0.5) * 24,
      vy: -48 - Math.random() * 20,
      color,
      text,
      life: 0.95,
      maxLife: 0.95
    });
  }

  emitSoundWave(x, y, color, maxRadius = 110, lineWidth = 3) {
    if (this.soundWaves.length >= 36) {
      this.soundWaves.shift();
    }
    this.soundWaves.push({
      x,
      y,
      color,
      radius: 10,
      maxRadius,
      lineWidth,
      life: 0.65,
      maxLife: 0.65
    });
  }

  emitHarmonicPulse(fromX, fromY, toX, toY, color) {
    this.harmonicPulses.push({
      fromX,
      fromY,
      toX,
      toY,
      x: fromX,
      y: fromY,
      color,
      progress: 0,
      duration: 0.65
    });
  }

  update(dt) {
    for (const mote of this.ambientMotes) {
      mote.phase += dt * 2.1;
      mote.x += mote.vx * dt;
      mote.y += mote.vy * dt;
      if (mote.x < 0) mote.x = this.worldWidth;
      if (mote.x > this.worldWidth) mote.x = 0;
      if (mote.y < 0) mote.y = this.worldHeight;
      if (mote.y > this.worldHeight) mote.y = 0;
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        if (this._particlePool.length < MAX_PARTICLES) {
          this._particlePool.push(p);
        }
      }
    }

    for (let i = this.noteGlyphs.length - 1; i >= 0; i--) {
      const g = this.noteGlyphs[i];
      g.x += g.vx * dt;
      g.y += g.vy * dt;
      g.life -= dt;
      if (g.life <= 0) {
        this.noteGlyphs.splice(i, 1);
      }
    }

    for (let i = this.soundWaves.length - 1; i >= 0; i--) {
      const w = this.soundWaves[i];
      w.life -= dt;
      const t = 1 - w.life / w.maxLife;
      w.radius = 10 + (w.maxRadius - 10) * t;
      if (w.life <= 0) {
        this.soundWaves.splice(i, 1);
      }
    }

    for (let i = this.harmonicPulses.length - 1; i >= 0; i--) {
      const hp = this.harmonicPulses[i];
      hp.progress += dt / hp.duration;
      const t = Math.min(1, hp.progress);
      const arc = Math.sin(t * Math.PI) * -45;
      hp.x = hp.fromX + (hp.toX - hp.fromX) * t;
      hp.y = hp.fromY + (hp.toY - hp.fromY) * t + arc;
      if (hp.progress >= 1) {
        this.emitBurst(hp.toX, hp.toY, hp.color, 10, 120);
        this.soundWaves.push({
          x: hp.toX,
          y: hp.toY,
          color: hp.color,
          radius: 12,
          maxRadius: 90,
          lineWidth: 3.5,
          life: 0.55,
          maxLife: 0.55
        });
        this.harmonicPulses.splice(i, 1);
      }
    }
  }

  render(ctx) {
    for (const m of this.ambientMotes) {
      const shimmer = 0.75 + Math.sin(m.phase) * 0.25;
      ctx.save();
      ctx.globalAlpha = m.alpha * shimmer;
      ctx.fillStyle = m.kind === 'glow' ? '#ffd97d' : m.kind === 'plaster' ? '#f6efe0' : '#ffe6a3';
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.kind === 'glow' ? m.r * 1.3 : m.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const w of this.soundWaves) {
      const alpha = Math.max(0, w.life / w.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha * 0.85;
      ctx.strokeStyle = w.color;
      ctx.lineWidth = w.lineWidth || 3;
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (const hp of this.harmonicPulses) {
      ctx.save();
      ctx.fillStyle = hp.color;
      ctx.shadowColor = hp.color;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(hp.x, hp.y, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
      ctx.restore();
    }

    for (const g of this.noteGlyphs) {
      const alpha = Math.max(0, g.life / g.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = g.color;
      ctx.font = 'bold 18px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(g.text, g.x, g.y);
      ctx.restore();
    }
  }
}
