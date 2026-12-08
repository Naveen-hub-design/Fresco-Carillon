export const GATE_STATE = {
  LOCKED: 'locked',
  RECEIVING_ENERGY: 'receiving_energy',
  UNLOCKED: 'unlocked',
  OPENING: 'opening',
  OPEN: 'open'
};

export class AcousticGate {
  constructor({ id, x, y, width = 34, height = 140, requiredNetworks = [], label = 'Acoustic Gate' }) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.requiredNetworks = requiredNetworks.slice();
    this.label = label;

    this.receivedNetworks = new Set();
    this.state = GATE_STATE.LOCKED;
    this.stateTimer = 0;
    this.openProgress = 0;
    this.glowStrength = 0;
    this.solid = true;
  }

  receiveHarmonicEnergy(networkId, audio = null, particles = null) {
    if (!this.requiredNetworks.includes(networkId)) return false;
    if (this.receivedNetworks.has(networkId)) return false;
    this.receivedNetworks.add(networkId);

    const cx = this.x + this.width / 2;
    const cy = this.y + this.height / 2;
    if (particles) {
      particles.emitSoundWave(cx, cy, '#ffe6a3', 105, 3.5);
    }

    const allSatisfied = this.requiredNetworks.every((id) => this.receivedNetworks.has(id));
    if (allSatisfied && this.state === GATE_STATE.LOCKED) {
      this.state = GATE_STATE.RECEIVING_ENERGY;
      this.stateTimer = 0.45;
      this.glowStrength = 1;
      if (audio) audio.playGateOpening();
      if (particles) {
        particles.emitSoundWave(cx, cy, '#8fd19e', 150, 4);
        particles.emitBurst(cx, cy, '#ffe6a3', 16, 150);
      }
      return true;
    }
    return false;
  }

  update(dt, isPaused = false) {
    if (isPaused) return;
    if (this.glowStrength > 0 && this.state === GATE_STATE.OPEN) {
      this.glowStrength = Math.max(0, this.glowStrength - dt * 0.9);
    }

    if (this.state === GATE_STATE.RECEIVING_ENERGY) {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.state = GATE_STATE.UNLOCKED;
        this.stateTimer = 0.14;
      }
    } else if (this.state === GATE_STATE.UNLOCKED) {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.state = GATE_STATE.OPENING;
      }
    } else if (this.state === GATE_STATE.OPENING) {
      this.openProgress = Math.min(1, this.openProgress + dt * 1.45);
      if (this.openProgress >= 1) {
        this.state = GATE_STATE.OPEN;
        this.solid = false;
      }
    } else if (this.state === GATE_STATE.OPEN) {
      this.solid = false;
    }
  }

  reset() {
    this.receivedNetworks.clear();
    this.state = GATE_STATE.LOCKED;
    this.stateTimer = 0;
    this.openProgress = 0;
    this.glowStrength = 0;
    this.solid = true;
  }

  render(ctx, time = 0) {
    const lift = this.openProgress * (this.height - 14);
    const visibleHeight = Math.max(12, this.height - lift);

    ctx.save();

    // Unlocking glow aura
    if (this.state !== GATE_STATE.LOCKED && this.glowStrength > 0.05) {
      ctx.save();
      ctx.globalAlpha = 0.35 * this.glowStrength;
      ctx.fillStyle = '#ffe6a3';
      ctx.fillRect(this.x - 10, this.y - 10, this.width + 20, this.height + 16);
      ctx.restore();
    }

    // Stone archway frame around gate
    ctx.strokeStyle = '#5a4635';
    ctx.lineWidth = 4;
    ctx.strokeRect(this.x - 4, this.y - 4, this.width + 8, this.height + 4);

    if (this.state !== GATE_STATE.OPEN) {
      const pulse = 0.68 + Math.sin(time * 4) * 0.16;
      const grad = ctx.createLinearGradient(this.x, this.y, this.x + this.width, this.y + visibleHeight);
      if (this.state === GATE_STATE.LOCKED) {
        grad.addColorStop(0, `rgba(46, 94, 138, ${0.86 * pulse})`);
        grad.addColorStop(0.5, `rgba(212, 165, 72, ${0.58 * pulse})`);
        grad.addColorStop(1, `rgba(46, 94, 138, ${0.86 * pulse})`);
      } else {
        grad.addColorStop(0, 'rgba(255, 230, 163, 0.94)');
        grad.addColorStop(1, 'rgba(143, 209, 158, 0.88)');
      }

      ctx.fillStyle = grad;
      ctx.fillRect(this.x, this.y, this.width, visibleHeight);

      ctx.strokeStyle = '#d4a548';
      ctx.lineWidth = 2;
      for (let ry = this.y + 18; ry < this.y + visibleHeight - 10; ry += 26) {
        ctx.beginPath();
        ctx.moveTo(this.x + 3, ry);
        ctx.lineTo(this.x + this.width - 3, ry);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = 'rgba(255, 230, 163, 0.12)';
      ctx.fillRect(this.x, this.y, this.width, this.height);
    }

    const sealX = this.x + this.width / 2;
    const sealY = this.y - 16;
    ctx.fillStyle = this.state === GATE_STATE.OPEN ? '#5f8564' : this.state === GATE_STATE.LOCKED ? '#2e5e8a' : '#f2cb72';
    ctx.beginPath();
    ctx.arc(sealX, sealY, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f6efe0';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    if (this.requiredNetworks.length > 1) {
      this.requiredNetworks.forEach((netId, idx) => {
        const px = sealX + (idx - (this.requiredNetworks.length - 1) / 2) * 14;
        const py = sealY - 16;
        ctx.fillStyle = this.receivedNetworks.has(netId) ? '#ffe6a3' : '#3b2c22';
        ctx.beginPath();
        ctx.arc(px, py, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#d4a548';
        ctx.lineWidth = 1;
        ctx.stroke();
      });
    }

    ctx.restore();
  }
}
