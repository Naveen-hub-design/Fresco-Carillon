import { PHYSICS, approach, applyGravity, lerp } from './physics.js';
import { resolveWorldCollisions } from './collision.js';

export const PLAYER_ANIM = {
  IDLE: 'idle',
  WALK: 'walk',
  RUN: 'run',
  JUMP: 'jump',
  FALL: 'fall',
  LAND: 'land',
  STRIKE: 'strike',
  HURT: 'hurt',
  VICTORY: 'victory'
};

export class Player {
  constructor(x = 80, y = 480) {
    this.width = 30;
    this.height = 46;
    this.spawnX = x;
    this.spawnY = y;
    this.checkpointX = x;
    this.checkpointY = y;
    this.checkpointName = 'Entrance';

    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.grounded = false;
    this.wasGrounded = false;
    this.standingOn = null;

    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;

    this.animState = PLAYER_ANIM.IDLE;
    this.animTime = 0;
    this.landTimer = 0;
    this.strikeTimer = 0;
    this.hurtTimer = 0;
    this.invulnTimer = 0;
    this.victory = false;
    this.dead = false;

    // Smooth visual interpolation parameters
    this.renderScaleX = 1;
    this.renderScaleY = 1;
    this.leanAngle = 0;
  }

  get centerX() {
    return this.x + this.width / 2;
  }

  get centerY() {
    return this.y + this.height / 2;
  }

  setSpawn(x, y, name = 'Entrance') {
    this.spawnX = x;
    this.spawnY = y;
    this.checkpointX = x;
    this.checkpointY = y;
    this.checkpointName = name;
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.grounded = false;
    this.wasGrounded = false;
    this.standingOn = null;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.landTimer = 0;
    this.strikeTimer = 0;
    this.hurtTimer = 0;
    this.invulnTimer = 0;
    this.victory = false;
    this.dead = false;
    this.animState = PLAYER_ANIM.IDLE;
    this.renderScaleX = 1;
    this.renderScaleY = 1;
    this.leanAngle = 0;
  }

  setCheckpoint(x, y, name) {
    this.checkpointX = x;
    this.checkpointY = y;
    this.checkpointName = name;
  }

  respawnAtCheckpoint() {
    this.x = this.checkpointX;
    this.y = this.checkpointY;
    this.vx = 0;
    this.vy = 0;
    this.grounded = false;
    this.wasGrounded = false;
    this.standingOn = null;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.hurtTimer = 0;
    this.invulnTimer = 0.8;
    this.dead = false;
    this.animState = PLAYER_ANIM.IDLE;
  }

  triggerStrikeAnimation() {
    this.strikeTimer = 0.3;
    this.renderScaleX = 1.08;
    this.renderScaleY = 0.94;
    this.animState = PLAYER_ANIM.STRIKE;
  }

  takeDamage(knockbackDir = -1) {
    if (this.invulnTimer > 0 || this.victory) return false;
    this.hurtTimer = 0.38;
    this.invulnTimer = 1.2;
    this.vy = -260;
    this.vx = knockbackDir * 190;
    this.grounded = false;
    this.renderScaleX = 0.85;
    this.renderScaleY = 1.15;
    this.animState = PLAYER_ANIM.HURT;
    return true;
  }

  triggerVictory() {
    this.victory = true;
    this.vx = 0;
    this.animState = PLAYER_ANIM.VICTORY;
  }

  update(dt, input, colliders, { audio = null, worldBounds = { width: 1600, height: 720 } } = {}) {
    this.animTime += dt;

    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.hurtTimer > 0) this.hurtTimer = Math.max(0, this.hurtTimer - dt);

    if (this.victory) {
      this.animState = PLAYER_ANIM.VICTORY;
      this.renderScaleX = lerp(this.renderScaleX, 1, dt * 10);
      this.renderScaleY = lerp(this.renderScaleY, 1, dt * 10);
      this.leanAngle = lerp(this.leanAngle, 0, dt * 10);
      return { fell: false, landed: false, standingOn: null };
    }

    let moveDir = 0;
    if (this.hurtTimer <= 0) {
      if (input.moveLeft) moveDir -= 1;
      if (input.moveRight) moveDir += 1;
    }

    if (moveDir !== 0) {
      this.facing = moveDir;
      const accel = this.grounded ? PHYSICS.GROUND_ACCEL : PHYSICS.AIR_ACCEL;
      this.vx = approach(this.vx, moveDir * PHYSICS.MOVE_SPEED, accel * dt);
      if (this.grounded && audio) {
        audio.playStep(dt);
      }
    } else if (this.hurtTimer <= 0) {
      const decel = this.grounded ? PHYSICS.GROUND_FRICTION : PHYSICS.AIR_ACCEL * 0.6;
      this.vx = approach(this.vx, 0, decel * dt);
    }

    if (this.grounded) {
      this.coyoteTimer = PHYSICS.COYOTE_TIME;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (input.jumpPressed && this.hurtTimer <= 0) {
      this.jumpBufferTimer = PHYSICS.JUMP_BUFFER_TIME;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.vy = PHYSICS.JUMP_VELOCITY;
      this.grounded = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.renderScaleX = 0.86;
      this.renderScaleY = 1.16;
      if (audio) audio.playJump();
    }

    // Dampen upward velocity when jump is released early (variable jump height)
    const jumpCutVy = PHYSICS.JUMP_VELOCITY * PHYSICS.JUMP_CUT_MULTIPLIER;
    if (!input.jumpHeld && this.vy < jumpCutVy && this.hurtTimer <= 0) {
      this.vy = jumpCutVy;
    }

    applyGravity(this, dt);

    this.wasGrounded = this.grounded;
    const colResult = resolveWorldCollisions(this, colliders, dt);
    this.grounded = colResult.grounded;
    this.standingOn = colResult.standingOn;

    if (this.x < 0) {
      this.x = 0;
      this.vx = 0;
    } else if (this.x + this.width > worldBounds.width) {
      this.x = worldBounds.width - this.width;
      this.vx = 0;
    }

    const justLanded = !this.wasGrounded && this.grounded;
    if (justLanded) {
      this.landTimer = 0.16;
      this.renderScaleX = 1.18;
      this.renderScaleY = 0.82;
      if (audio) audio.playLand();
    }

    if (this.landTimer > 0) this.landTimer = Math.max(0, this.landTimer - dt);
    if (this.strikeTimer > 0) this.strikeTimer = Math.max(0, this.strikeTimer - dt);

    const speed = Math.abs(this.vx);
    if (this.hurtTimer > 0) {
      this.animState = PLAYER_ANIM.HURT;
    } else if (this.strikeTimer > 0) {
      this.animState = PLAYER_ANIM.STRIKE;
    } else if (!this.grounded) {
      this.animState = this.vy < 40 ? PLAYER_ANIM.JUMP : PLAYER_ANIM.FALL;
    } else if (this.landTimer > 0) {
      this.animState = PLAYER_ANIM.LAND;
    } else if (speed >= PHYSICS.RUN_THRESHOLD) {
      this.animState = PLAYER_ANIM.RUN;
    } else if (speed > 20) {
      this.animState = PLAYER_ANIM.WALK;
    } else {
      this.animState = PLAYER_ANIM.IDLE;
    }

    // Smoothly interpolate visual scale & torso lean
    const targetScaleX = this.animState === PLAYER_ANIM.JUMP ? 0.92 : this.animState === PLAYER_ANIM.FALL ? 0.95 : 1;
    const targetScaleY = this.animState === PLAYER_ANIM.JUMP ? 1.09 : this.animState === PLAYER_ANIM.FALL ? 1.05 : 1;
    this.renderScaleX = lerp(this.renderScaleX, targetScaleX, dt * 13);
    this.renderScaleY = lerp(this.renderScaleY, targetScaleY, dt * 13);

    const targetLean =
      this.animState === PLAYER_ANIM.RUN
        ? 0.12
        : this.animState === PLAYER_ANIM.WALK
          ? 0.05
          : this.animState === PLAYER_ANIM.HURT
            ? -0.22
            : 0;
    this.leanAngle = lerp(this.leanAngle, targetLean, dt * 12);

    const fell = this.y > worldBounds.height + 60;
    return {
      fell,
      landed: justLanded,
      standingOn: this.standingOn
    };
  }

  render(ctx) {
    // Blink briefly during invulnerability
    if (this.invulnTimer > 0 && Math.floor(this.invulnTimer * 16) % 2 === 1) {
      return;
    }

    ctx.save();
    ctx.translate(this.x + this.width / 2, this.y + this.height);

    let bobY = 0;
    let breathScale = 1;
    if (this.animState === PLAYER_ANIM.IDLE) {
      bobY = Math.sin(this.animTime * 2.8) * 1.4;
      breathScale = 1 + Math.sin(this.animTime * 2.8) * 0.025;
    } else if (this.animState === PLAYER_ANIM.WALK) {
      bobY = Math.abs(Math.sin(this.animTime * 10)) * -2.8;
    } else if (this.animState === PLAYER_ANIM.RUN) {
      bobY = Math.abs(Math.sin(this.animTime * 15)) * -4.2;
    } else if (this.animState === PLAYER_ANIM.VICTORY) {
      bobY = Math.abs(Math.sin(this.animTime * 6)) * -7;
    }

    ctx.scale(this.facing * this.renderScaleX, this.renderScaleY * breathScale);
    ctx.rotate(this.leanAngle);
    ctx.translate(0, bobY);

    // Flowing Renaissance cape behind character
    const capeWave =
      this.animState === PLAYER_ANIM.FALL
        ? Math.sin(this.animTime * 14) * 5 - 8
        : this.animState === PLAYER_ANIM.RUN
          ? -8 + Math.sin(this.animTime * 15) * 3
          : Math.sin(this.animTime * 3) * 1.5;
    ctx.fillStyle = '#9e3e2c';
    ctx.beginPath();
    ctx.moveTo(-8, -32);
    ctx.quadraticCurveTo(-17 + capeWave * 0.5, -20, -14 + capeWave, -6);
    ctx.lineTo(-4, -10);
    ctx.closePath();
    ctx.fill();

    // Legs with distinct walk/run/jump/fall poses
    let leftLegX = -4;
    let rightLegX = 4;
    let leftLegY = -2;
    let rightLegY = -2;

    if (this.animState === PLAYER_ANIM.WALK) {
      const s = Math.sin(this.animTime * 10) * 6;
      leftLegX = -4 - s;
      rightLegX = 4 + s;
    } else if (this.animState === PLAYER_ANIM.RUN) {
      const s = Math.sin(this.animTime * 15) * 9;
      leftLegX = -4 - s;
      rightLegX = 4 + s;
      leftLegY = -2 - Math.max(0, Math.cos(this.animTime * 15)) * 4;
      rightLegY = -2 - Math.max(0, -Math.cos(this.animTime * 15)) * 4;
    } else if (this.animState === PLAYER_ANIM.JUMP) {
      leftLegX = -6;
      leftLegY = -7;
      rightLegX = 5;
      rightLegY = -3;
    } else if (this.animState === PLAYER_ANIM.FALL) {
      leftLegX = -7;
      leftLegY = -4;
      rightLegX = 7;
      rightLegY = -5;
    }

    ctx.strokeStyle = '#2b1e16';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -14);
    ctx.lineTo(leftLegX, leftLegY);
    ctx.moveTo(4, -14);
    ctx.lineTo(rightLegX, rightLegY);
    ctx.stroke();

    // Renaissance tunic
    ctx.fillStyle = this.animState === PLAYER_ANIM.HURT ? '#d9534f' : '#2e5e8a';
    ctx.strokeStyle = '#f2cb72';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-11, -34, 22, 22, 4);
    ctx.fill();
    ctx.stroke();

    // Crimson sash
    ctx.fillStyle = '#c46345';
    ctx.fillRect(-11, -20, 22, 4);

    // Head
    ctx.fillStyle = '#f2d3b1';
    ctx.beginPath();
    ctx.arc(0, -40, 8.5, 0, Math.PI * 2);
    ctx.fill();

    // Artist beret
    const beretTilt = this.animState === PLAYER_ANIM.RUN ? -0.25 : -0.14;
    ctx.fillStyle = '#c46345';
    ctx.beginPath();
    ctx.ellipse(-1, -46, 11, 4.5, beretTilt, 0, Math.PI * 2);
    ctx.fill();

    // Eye
    ctx.fillStyle = '#221812';
    ctx.beginPath();
    ctx.arc(4, -40, 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Tuning mallet arm
    ctx.save();
    let armAngle = 0.25 + Math.sin(this.animTime * 2.8) * 0.04;
    if (this.animState === PLAYER_ANIM.STRIKE) {
      const p = 1 - this.strikeTimer / 0.3;
      armAngle = -1.6 + p * 1.4;
    } else if (this.animState === PLAYER_ANIM.VICTORY) {
      armAngle = -1.85 + Math.sin(this.animTime * 10) * 0.28;
    } else if (this.animState === PLAYER_ANIM.WALK) {
      armAngle = Math.sin(this.animTime * 10) * 0.35;
    } else if (this.animState === PLAYER_ANIM.RUN) {
      armAngle = Math.sin(this.animTime * 15) * 0.6;
    } else if (this.animState === PLAYER_ANIM.FALL) {
      armAngle = -0.65;
    }
    ctx.translate(4, -30);
    ctx.rotate(armAngle);
    ctx.strokeStyle = '#d4a548';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(13, 4);
    ctx.stroke();
    ctx.fillStyle = '#ffe6a3';
    ctx.beginPath();
    ctx.arc(14, 4, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }
}
