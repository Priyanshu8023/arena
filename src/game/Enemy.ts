// ============================================================================
// Enemy — AI-controlled enemy entity
// The enemy's actions are decided by the AI controller (Q-learning / DQN).
// This module handles executing those actions in the game world.
// ============================================================================

import { Entity, EntityStats, Vector2, ActionType, Direction, ArenaConfig } from './types';
import { resolveCollisions, normalize, angleBetween, distance, getRelativeDirection } from './Physics';

const ENEMY_SPEED = 2;
const ENEMY_RADIUS = 16;
const ATTACK_RANGE = 55;
const ATTACK_DAMAGE = 12;
const ATTACK_COOLDOWN = 30;
const DEFEND_COOLDOWN = 60;
const DODGE_COOLDOWN = 45;
const DODGE_SPEED = 7.5;
const DODGE_DURATION = 8;
const INVINCIBLE_FRAMES = 12;
const DEFEND_DAMAGE_REDUCTION = 0.3;
const STAMINA_REGEN = 0.35;

export interface Enemy extends Entity {
  dodgeDirection: Vector2;
  dodgeTimer: number;
  attackTimer: number;
  /** The last action chosen by the AI */
  pendingAction: ActionType;
  /** Text label of current decision for display */
  decisionLabel: string;
  /** Strafe direction: 1 = clockwise, -1 = counter-clockwise */
  strafeSign: number;
  /** Frame counter for periodically switching strafe direction */
  strafeSwitchTimer: number;
}

/** Create a fresh enemy entity at the given position */
export function createEnemy(spawnPos: Vector2): Enemy {
  return {
    position: { ...spawnPos },
    velocity: { x: 0, y: 0 },
    radius: ENEMY_RADIUS,
    stats: {
      health: 100,
      maxHealth: 100,
      stamina: 100,
      maxStamina: 100,
      attackCooldown: 0,
      defendCooldown: 0,
      dodgeCooldown: 0,
      invincibleFrames: 0,
      isDefending: false,
      isAttacking: false,
      isDodging: false,
    },
    currentAction: 'idle',
    facingDirection: 'SW',
    color: '#ff3355',
    glowColor: '#ff335566',
    dodgeDirection: { x: 0, y: 0 },
    dodgeTimer: 0,
    attackTimer: 0,
    pendingAction: 'idle',
    decisionLabel: 'INITIALIZING...',
    strafeSign: Math.random() > 0.5 ? 1 : -1,
    strafeSwitchTimer: 60 + Math.floor(Math.random() * 90),
  };
}

/**
 * Execute the AI's chosen action for this frame.
 * Called every frame, but the AI only picks a new action every N frames.
 */
export function updateEnemy(
  enemy: Enemy,
  playerPos: Vector2,
  arena: ArenaConfig,
): void {
  // Decrement cooldowns
  if (enemy.stats.attackCooldown > 0) enemy.stats.attackCooldown--;
  if (enemy.stats.defendCooldown > 0) enemy.stats.defendCooldown--;
  if (enemy.stats.dodgeCooldown > 0) enemy.stats.dodgeCooldown--;
  if (enemy.stats.invincibleFrames > 0) enemy.stats.invincibleFrames--;
  if (enemy.attackTimer > 0) enemy.attackTimer--;
  if (enemy.dodgeTimer > 0) enemy.dodgeTimer--;

  // Regenerate stamina
  if (enemy.stats.stamina < enemy.stats.maxStamina) {
    enemy.stats.stamina = Math.min(enemy.stats.maxStamina, enemy.stats.stamina + STAMINA_REGEN);
  }

  // Reset per-frame states
  enemy.stats.isAttacking = false;
  enemy.stats.isDefending = false;
  enemy.stats.isDodging = enemy.dodgeTimer > 0;

  // --- Active dodge in progress ---
  if (enemy.dodgeTimer > 0) {
    enemy.currentAction = 'dodge';
    enemy.velocity = { x: enemy.dodgeDirection.x * DODGE_SPEED, y: enemy.dodgeDirection.y * DODGE_SPEED };
    enemy.position.x += enemy.velocity.x;
    enemy.position.y += enemy.velocity.y;
    enemy.position = resolveCollisions(enemy.position, enemy.radius, arena);
    return;
  }

  // Execute the pending action from AI
  const action = enemy.pendingAction;
  enemy.currentAction = action;

  // Always face the player
  enemy.facingDirection = getRelativeDirection(enemy.position, playerPos) as Direction;

  // Periodically switch strafe direction (like a real player changing patterns)
  enemy.strafeSwitchTimer--;
  if (enemy.strafeSwitchTimer <= 0) {
    enemy.strafeSign *= -1;
    enemy.strafeSwitchTimer = 50 + Math.floor(Math.random() * 100);
  }

  // Slight angle wobble to avoid perfectly straight lines
  const wobble = (Math.random() - 0.5) * 0.05;

  switch (action) {
    case 'move_toward': {
      const angle = angleBetween(enemy.position, playerPos) + wobble;
      const dir = { x: Math.cos(angle), y: Math.sin(angle) };
      enemy.velocity.x += (dir.x * ENEMY_SPEED - enemy.velocity.x) * 0.15;
      enemy.velocity.y += (dir.y * ENEMY_SPEED - enemy.velocity.y) * 0.15;
      break;
    }

    case 'move_away': {
      const angle = angleBetween(enemy.position, playerPos) + wobble;
      const dir = { x: -Math.cos(angle), y: -Math.sin(angle) };
      enemy.velocity.x += (dir.x * ENEMY_SPEED - enemy.velocity.x) * 0.15;
      enemy.velocity.y += (dir.y * ENEMY_SPEED - enemy.velocity.y) * 0.15;
      break;
    }

    case 'move_strafe': {
      // Circle strafe — alternate direction like a real player
      const angle = angleBetween(enemy.position, playerPos);
      const strafeAngle = angle + (Math.PI / 2) * enemy.strafeSign + wobble;
      // Slightly drift toward player while strafing (not purely perpendicular)
      const driftAngle = angle * 0.15 + strafeAngle * 0.85;
      const dir = { x: Math.cos(driftAngle), y: Math.sin(driftAngle) };
      enemy.velocity.x += (dir.x * ENEMY_SPEED - enemy.velocity.x) * 0.15;
      enemy.velocity.y += (dir.y * ENEMY_SPEED - enemy.velocity.y) * 0.15;
      break;
    }

    case 'attack': {
      if (enemy.stats.attackCooldown === 0 && enemy.stats.stamina >= 15) {
        enemy.stats.stamina -= 15;
        enemy.stats.attackCooldown = ATTACK_COOLDOWN;
        enemy.stats.isAttacking = true;
        enemy.attackTimer = 10;
        enemy.velocity.x *= 0.8;
        enemy.velocity.y *= 0.8;
      } else {
        // Can't attack — move toward instead as fallback
        const angle = angleBetween(enemy.position, playerPos);
        enemy.velocity.x += (Math.cos(angle) * ENEMY_SPEED * 0.5 - enemy.velocity.x) * 0.15;
        enemy.velocity.y += (Math.sin(angle) * ENEMY_SPEED * 0.5 - enemy.velocity.y) * 0.15;
      }
      break;
    }

    case 'defend': {
      enemy.stats.isDefending = true;
      enemy.stats.stamina -= 0.2;
      enemy.velocity.x *= 0.8;
      enemy.velocity.y *= 0.8;
      break;
    }

    case 'dodge': {
      if (enemy.stats.dodgeCooldown === 0 && enemy.stats.stamina >= 20) {
        enemy.stats.stamina -= 20;
        enemy.stats.dodgeCooldown = DODGE_COOLDOWN;
        enemy.stats.invincibleFrames = INVINCIBLE_FRAMES;
        enemy.dodgeTimer = DODGE_DURATION;
        // Dodge perpendicular to player direction
        const angle = angleBetween(enemy.position, playerPos) + (Math.random() > 0.5 ? Math.PI / 2 : -Math.PI / 2);
        enemy.dodgeDirection = normalize({ x: Math.cos(angle), y: Math.sin(angle) });
        enemy.stats.isDodging = true;
      }
      enemy.velocity.x *= 0.8;
      enemy.velocity.y *= 0.8;
      break;
    }

    case 'idle':
    default:
      enemy.velocity.x *= 0.8;
      enemy.velocity.y *= 0.8;
      break;
  }

  // Apply velocity
  enemy.position.x += enemy.velocity.x;
  enemy.position.y += enemy.velocity.y;
  enemy.position = resolveCollisions(enemy.position, enemy.radius, arena);
}

/** Check if the enemy's attack hits a target */
export function checkEnemyAttack(enemy: Enemy, targetPos: Vector2, targetRadius: number): boolean {
  if (!enemy.stats.isAttacking) return false;
  return distance(enemy.position, targetPos) <= ATTACK_RANGE + enemy.radius + targetRadius;
}

/** Apply damage to the enemy */
export function damageEnemy(enemy: Enemy, amount: number): number {
  const actualDamage = enemy.stats.isDefending
    ? amount * DEFEND_DAMAGE_REDUCTION
    : (enemy.stats.invincibleFrames > 0 ? 0 : amount);

  enemy.stats.health = Math.max(0, enemy.stats.health - actualDamage);
  return actualDamage;
}

/** Check if enemy is alive */
export function isEnemyAlive(enemy: Enemy): boolean {
  return enemy.stats.health > 0;
}

export { ATTACK_RANGE as ENEMY_ATTACK_RANGE, ATTACK_DAMAGE as ENEMY_ATTACK_DAMAGE, ENEMY_RADIUS };
