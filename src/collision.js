export function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

export function pointInCircle(px, py, cx, cy, radius) {
  const dx = px - cx;
  const dy = py - cy;
  return dx * dx + dy * dy <= radius * radius;
}

export function distanceBetween(x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return Math.hypot(dx, dy);
}

/**
 * Resolves AABB movement against solid rectangular colliders.
 * Carries entity cleanly if standing on a moving platform.
 */
export function resolveWorldCollisions(entity, colliders, dt) {
  const result = {
    grounded: false,
    hitCeiling: false,
    hitWall: false,
    standingOn: null
  };

  // Carry with moving platform from previous frame if grounded on one
  if (entity.grounded && entity.standingOn && entity.standingOn.isMoving) {
    entity.x += entity.standingOn.deltaX || 0;
    entity.y += entity.standingOn.deltaY || 0;
  }

  // Horizontal pass
  entity.x += entity.vx * dt;
  for (const col of colliders) {
    if (col.solid === false || col.oneWay) continue;
    if (!rectsOverlap(entity, col)) continue;

    if (entity.vx > 0) {
      entity.x = col.x - entity.width;
      entity.vx = 0;
      result.hitWall = true;
    } else if (entity.vx < 0) {
      entity.x = col.x + col.width;
      entity.vx = 0;
      result.hitWall = true;
    }
  }

  // Vertical pass
  const prevBottom = entity.y + entity.height;
  entity.y += entity.vy * dt;

  for (const col of colliders) {
    if (col.solid === false) continue;
    if (!rectsOverlap(entity, col)) continue;

    if (col.oneWay) {
      const tolerance = col.isMoving ? 14 : 9;
      if (entity.vy >= 0 && prevBottom <= col.y + tolerance) {
        entity.y = col.y - entity.height;
        entity.vy = 0;
        result.grounded = true;
        result.standingOn = col;
      }
      continue;
    }

    if (entity.vy >= 0) {
      entity.y = col.y - entity.height;
      entity.vy = 0;
      result.grounded = true;
      result.standingOn = col;
    } else if (entity.vy < 0) {
      entity.y = col.y + col.height;
      entity.vy = 0;
      result.hitCeiling = true;
    }
  }

  return result;
}
