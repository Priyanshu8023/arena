// ============================================================================
// Physics — Collision detection and movement resolution
// ============================================================================

import { Vector2, Entity, Barrier, ArenaConfig } from './types';

/** Distance between two points */
export function distance(a: Vector2, b: Vector2): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/** Normalize a vector */
export function normalize(v: Vector2): Vector2 {
  const len = Math.sqrt(v.x * v.x + v.y * v.y);
  if (len === 0) return { x: 0, y: 0 };
  return { x: v.x / len, y: v.y / len };
}

/** Get direction vector from angle (radians) */
export function directionFromAngle(angle: number): Vector2 {
  return { x: Math.cos(angle), y: Math.sin(angle) };
}

/** Angle from point a to point b */
export function angleBetween(a: Vector2, b: Vector2): number {
  return Math.atan2(b.y - a.y, b.x - a.x);
}

/** Check circle-circle collision */
export function circleCollision(a: Vector2, aRadius: number, b: Vector2, bRadius: number): boolean {
  return distance(a, b) < aRadius + bRadius;
}

/** Check if a circle overlaps a rectangle */
export function circleRectCollision(
  circle: Vector2,
  radius: number,
  rect: Barrier
): boolean {
  // Find the closest point on the rectangle to the circle center
  const closestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.width));
  const closestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.height));
  const dx = circle.x - closestX;
  const dy = circle.y - closestY;
  return (dx * dx + dy * dy) < (radius * radius);
}

/** Push a circle out of a rectangle */
export function resolveCircleRectCollision(
  circle: Vector2,
  radius: number,
  rect: Barrier
): Vector2 {
  const closestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.width));
  const closestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.height));
  const dx = circle.x - closestX;
  const dy = circle.y - closestY;
  const dist = Math.sqrt(dx * dx + dy * dy);

  if (dist === 0) {
    // Circle center is inside the rect — push out to nearest edge
    const toCenterX = circle.x - (rect.x + rect.width / 2);
    const toCenterY = circle.y - (rect.y + rect.height / 2);
    if (Math.abs(toCenterX) > Math.abs(toCenterY)) {
      return { x: toCenterX > 0 ? rect.x + rect.width + radius : rect.x - radius, y: circle.y };
    } else {
      return { x: circle.x, y: toCenterY > 0 ? rect.y + rect.height + radius : rect.y - radius };
    }
  }

  const overlap = radius - dist;
  if (overlap > 0) {
    const nx = dx / dist;
    const ny = dy / dist;
    return {
      x: circle.x + nx * overlap,
      y: circle.y + ny * overlap,
    };
  }

  return circle;
}

/** Keep an entity within the arena bounds */
export function clampToArena(pos: Vector2, radius: number, arena: ArenaConfig): Vector2 {
  return {
    x: Math.max(radius, Math.min(arena.width - radius, pos.x)),
    y: Math.max(radius, Math.min(arena.height - radius, pos.y)),
  };
}

/** Check if entity is in attack range of another entity */
export function inAttackRange(attacker: Entity, target: Entity, attackRange: number): boolean {
  return distance(attacker.position, target.position) <= attackRange + attacker.radius + target.radius;
}

/** Resolve all collisions for an entity against arena walls and barriers */
export function resolveCollisions(
  pos: Vector2,
  radius: number,
  arena: ArenaConfig
): Vector2 {
  let resolved = clampToArena(pos, radius, arena);

  // Check against all barriers
  for (const barrier of arena.barriers) {
    if (circleRectCollision(resolved, radius, barrier)) {
      resolved = resolveCircleRectCollision(resolved, radius, barrier);
    }
  }

  return resolved;
}

/** Determine the 8-direction from entity a to entity b */
export function getRelativeDirection(from: Vector2, to: Vector2): string {
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  const deg = ((angle * 180 / Math.PI) + 360) % 360;

  if (deg < 22.5 || deg >= 337.5) return 'E';
  if (deg < 67.5) return 'SE';
  if (deg < 112.5) return 'S';
  if (deg < 157.5) return 'SW';
  if (deg < 202.5) return 'W';
  if (deg < 247.5) return 'NW';
  if (deg < 292.5) return 'N';
  return 'NE';
}
