import { distanceBetween } from './collision.js';

export class PendulumHazard {
  constructor({ pivotX, pivotY, length = 130, maxAngle = 0.85, speed = 2.0, phase = 0, radius = 18 }) {
    this.type = 'pendulum';
    this.pivotX = pivotX;
    this.pivotY = pivotY;
    this.length = length;
    this.maxAngle = maxAngle;
    this.speed = speed;
    this.phase = phase;
    this.radius = radius;

    this.elapsed = 0;
    this.angle = Math.sin(phase) * maxAngle;
    this.x = pivotX + Math.sin(this.angle) * length;
    this.y = pivotY + Math.cos(this.angle) * length;
  }

  update(dt, isPaused = false) {
    if (isPaused) return;
    this.elapsed += dt;
    this.angle = Math.sin(this.elapsed * this.speed + this.phase) * this.maxAngle;
    this.x = this.pivotX + Math.sin(this.angle) * this.length;
    this.y = this.pivotY + Math.cos(this.angle) * this.length;
  }

  reset() {
    this.elapsed = 0;
    this.angle = Math.sin(this.phase) * this.maxAngle;
    this.x = this.pivotX + Math.sin(this.angle) * this.length;
    this.y = this.pivotY + Math.cos(this.angle) * this.length;
  }

  hitsPlayer(player) {
    return distanceBetween(player.centerX, player.centerY, this.x, this.y) <= this.radius + 13;
  }

  render(ctx) {
    ctx.save();
    // Anchor bracket
    ctx.fillStyle = '#5a4635';
    ctx.beginPath();
    ctx.arc(this.pivotX, this.pivotY, 6, 0, Math.PI * 2);
    ctx.fill();

    // Bronze chain
    ctx.strokeStyle = '#9c7840';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(this.pivotX, this.pivotY);
    ctx.lineTo(this.x, this.y);
    ctx.stroke();

    // Heavy bronze counterweight with warning crimson glow
    const grad = ctx.createRadialGradient(this.x - 4, this.y - 4, 2, this.x, this.y, this.radius);
    grad.addColorStop(0, '#f2cb72');
    grad.addColorStop(0.6, '#8f472e');
    grad.addColorStop(1, '#3b2016');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ff8a75';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
}

export class FallingDebrisHazard {
  constructor({ x, startY = 40, floorY = 640, interval = 3.6, phase = 0, radius = 14 }) {
    this.type = 'debris';
    this.x = x;
    this.startY = startY;
    this.floorY = floorY;
    this.interval = interval;
    this.phase = phase;
    this.radius = radius;

    this.timer = phase % interval;
    this.state = 'waiting'; // waiting -> warning -> falling
    this.y = startY;
    this.vy = 0;
  }

  update(dt, isPaused = false, particles = null) {
    if (isPaused) return;
    this.timer += dt;

    if (this.state === 'waiting') {
      if (this.timer >= this.interval - 0.95) {
        this.state = 'warning';
      }
    } else if (this.state === 'warning') {
      if (this.timer >= this.interval) {
        this.state = 'falling';
        this.y = this.startY;
        this.vy = 180;
      }
    } else if (this.state === 'falling') {
      this.vy = Math.min(620, this.vy + 950 * dt);
      this.y += this.vy * dt;
      if (this.y >= this.floorY) {
        if (particles) {
          particles.emitPlasterDebris(this.x - 18, this.floorY - 6, 36, 7);
        }
        this.state = 'waiting';
        this.timer = 0;
        this.y = this.startY;
        this.vy = 0;
      }
    }
  }

  reset() {
    this.timer = this.phase % this.interval;
    this.state = 'waiting';
    this.y = this.startY;
    this.vy = 0;
  }

  hitsPlayer(player) {
    if (this.state !== 'falling') return false;
    return distanceBetween(player.centerX, player.centerY, this.x, this.y) <= this.radius + 12;
  }

  render(ctx) {
    ctx.save();
    if (this.state === 'warning') {
      const pulse = 0.5 + Math.sin(this.timer * 18) * 0.4;
      ctx.strokeStyle = `rgba(255, 111, 89, ${pulse})`;
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(this.x, this.startY);
      ctx.lineTo(this.x, this.floorY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = `rgba(255, 111, 89, ${pulse})`;
      ctx.beginPath();
      ctx.arc(this.x, this.startY + 12, 7, 0, Math.PI * 2);
      ctx.fill();
    } else if (this.state === 'falling') {
      ctx.fillStyle = '#c46345';
      ctx.strokeStyle = '#f6efe0';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
}
