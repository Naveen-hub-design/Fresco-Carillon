export const PHYSICS = {
  GRAVITY: 1550,
  MAX_FALL_SPEED: 880,
  MOVE_SPEED: 300,
  RUN_THRESHOLD: 225,
  GROUND_ACCEL: 2200,
  AIR_ACCEL: 1700,
  GROUND_FRICTION: 2400,
  JUMP_VELOCITY: -630,
  JUMP_CUT_MULTIPLIER: 0.65,
  COYOTE_TIME: 0.11,
  JUMP_BUFFER_TIME: 0.12
};

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function lerp(a, b, t) {
  return a + (b - a) * clamp(t, 0, 1);
}

export function approach(current, target, maxDelta) {
  if (current < target) {
    return Math.min(current + maxDelta, target);
  }
  if (current > target) {
    return Math.max(current - maxDelta, target);
  }
  return target;
}

export function applyGravity(entity, dt) {
  entity.vy = clamp(entity.vy + PHYSICS.GRAVITY * dt, -PHYSICS.MAX_FALL_SPEED, PHYSICS.MAX_FALL_SPEED);
}
