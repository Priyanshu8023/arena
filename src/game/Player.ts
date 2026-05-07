// ============================================================================
// Player — Player entity with keyboard-controlled movement and combat
// ============================================================================

import { Entity, EntityStats, InputState, Vector2, ActionType, PlayerActionCategory, Direction } from './types';
import { ArenaConfig } from './types';
import { resolveCollisions, normalize, getRelativeDirection } from './Physics';

const PLAYER_SPEED = 3.5;
const PLAYER_RADIUS = 16;
const ATTACK_RANGE = 55;
const ATTACK_DAMAGE = 12;
const ATTACK_COOLDOWN = 30;     // frames (~0.5s at 60fps)
const DEFEND_COOLDOWN = 60;     // frames (~1s)
const DODGE_COOLDOWN = 45;      // frames (~0.75s)
const DODGE_SPEED = 8;
const DODGE_DURATION = 8;       // frames of dodge movement
const INVINCIBLE_FRAMES = 12;   // i-frames during dodge
const DEFEND_DAMAGE_REDUCTION = 0.3; // take 30% damage when defending
const STAMINA_COST_ATTACK = 15;
const STAMINA_COST_DEFEND = 10;
const STAMINA_COST_DODGE = 20;
const STAMINA_REGEN = 0.4;     // per frame

export interface Player extends Entity {
  score: number;
  dodgeDirection: Vector2;
  dodgeTimer: number;
  attackTimer: number;        // frames the attack animation lasts
}

/** Create a fresh player entity at the given position */
export function createPlayer(spawnPos: Vector2): Player {
  return {
    position: { ...spawnPos },
    velocity: { x: 0, y: 0 },
    radius: PLAYER_RADIUS,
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
    facingDirection: 'NE',
    color: '#00ff88',
    glowColor: '#00ff8866',
    score: 0,
    dodgeDirection: { x: 0, y: 0 },
    dodgeTimer: 0,
    attackTimer: 0,
  };
}

/** Update the player each frame based on input */
export function updatePlayer(
  player: Player,
  input: InputState,
  arena: ArenaConfig,
  enemyPos: Vector2,
): void {
  // Decrement cooldowns
  if (player.stats.attackCooldown > 0) player.stats.attackCooldown--;
  if (player.stats.defendCooldown > 0) player.stats.defendCooldown--;
  if (player.stats.dodgeCooldown > 0) player.stats.dodgeCooldown--;
  if (player.stats.invincibleFrames > 0) player.stats.invincibleFrames--;
  if (player.attackTimer > 0) player.attackTimer--;
  if (player.dodgeTimer > 0) player.dodgeTimer--;

  // Regenerate stamina
  if (player.stats.stamina < player.stats.maxStamina) {
    player.stats.stamina = Math.min(player.stats.maxStamina, player.stats.stamina + STAMINA_REGEN);
  }

  // Reset per-frame states
  player.stats.isAttacking = false;
  player.stats.isDefending = false;
  player.stats.isDodging = player.dodgeTimer > 0;

  // --- Handle dodge (active dodge in progress) ---
  if (player.dodgeTimer > 0) {
    player.currentAction = 'dodge';
    player.velocity = { x: player.dodgeDirection.x * DODGE_SPEED, y: player.dodgeDirection.y * DODGE_SPEED };
    player.position.x += player.velocity.x;
    player.position.y += player.velocity.y;
    player.position = resolveCollisions(player.position, player.radius, arena);
    return;
  }

  // --- Handle new dodge input ---
  if (input.dodge && player.stats.dodgeCooldown === 0 && player.stats.stamina >= STAMINA_COST_DODGE) {
    player.stats.stamina -= STAMINA_COST_DODGE;
    player.stats.dodgeCooldown = DODGE_COOLDOWN;
    player.stats.invincibleFrames = INVINCIBLE_FRAMES;
    player.dodgeTimer = DODGE_DURATION;
    player.stats.isDodging = true;

    // Dodge in movement direction, or away from enemy if idle
    const moveDir = getMovementDirection(input);
    if (moveDir.x !== 0 || moveDir.y !== 0) {
      player.dodgeDirection = normalize(moveDir);
    } else {
      const awayX = player.position.x - enemyPos.x;
      const awayY = player.position.y - enemyPos.y;
      player.dodgeDirection = normalize({ x: awayX, y: awayY });
    }
    player.currentAction = 'dodge';
    return;
  }

  // --- Handle defend ---
  if (input.defend && player.stats.stamina >= STAMINA_COST_DEFEND * 0.02) {
    player.stats.isDefending = true;
    player.stats.stamina -= STAMINA_COST_DEFEND * 0.02; // drain stamina while defending
    player.currentAction = 'defend';
    player.velocity = { x: 0, y: 0 };
    // Can still face enemy while defending
    player.facingDirection = getRelativeDirection(player.position, enemyPos) as Direction;
    return;
  }

  // --- Handle attack ---
  if (input.attack && player.stats.attackCooldown === 0 && player.stats.stamina >= STAMINA_COST_ATTACK) {
    player.stats.stamina -= STAMINA_COST_ATTACK;
    player.stats.attackCooldown = ATTACK_COOLDOWN;
    player.stats.isAttacking = true;
    player.attackTimer = 10;
    player.currentAction = 'attack';
    player.facingDirection = getRelativeDirection(player.position, enemyPos) as Direction;
    // velocity reduced during attack
    player.velocity = { x: 0, y: 0 };
    return;
  }

  // --- Handle movement ---
  const moveDir = getMovementDirection(input);
  if (moveDir.x !== 0 || moveDir.y !== 0) {
    const dir = normalize(moveDir);
    player.velocity = { x: dir.x * PLAYER_SPEED, y: dir.y * PLAYER_SPEED };
    player.currentAction = 'move_toward'; // generic "moving" for player
    player.facingDirection = getRelativeDirection({ x: 0, y: 0 }, dir) as Direction;
  } else {
    player.velocity = { x: 0, y: 0 };
    player.currentAction = 'idle';
  }

  // Apply velocity
  player.position.x += player.velocity.x;
  player.position.y += player.velocity.y;
  player.position = resolveCollisions(player.position, player.radius, arena);
}

/** Get movement direction from input state */
function getMovementDirection(input: InputState): Vector2 {
  let x = 0, y = 0;
  if (input.up) y -= 1;
  if (input.down) y += 1;
  if (input.left) x -= 1;
  if (input.right) x += 1;
  return { x, y };
}

/** Get the player's current action category for AI observation */
export function getPlayerActionCategory(player: Player): PlayerActionCategory {
  if (player.stats.isAttacking || player.attackTimer > 0) return 'attacking';
  if (player.stats.isDefending) return 'defending';
  if (player.stats.isDodging) return 'dodging';
  if (player.velocity.x !== 0 || player.velocity.y !== 0) return 'moving';
  return 'idle';
}

/** Check if the player's attack hits a target */
export function checkPlayerAttack(player: Player, targetPos: Vector2, targetRadius: number): boolean {
  if (!player.stats.isAttacking) return false;
  const dist = Math.sqrt(
    (player.position.x - targetPos.x) ** 2 +
    (player.position.y - targetPos.y) ** 2
  );
  return dist <= ATTACK_RANGE + player.radius + targetRadius;
}

/** Apply damage to the player */
export function damagePlayer(player: Player, amount: number): number {
  const actualDamage = player.stats.isDefending
    ? amount * DEFEND_DAMAGE_REDUCTION
    : (player.stats.invincibleFrames > 0 ? 0 : amount);

  player.stats.health = Math.max(0, player.stats.health - actualDamage);
  return actualDamage;
}

/** Check if player is alive */
export function isPlayerAlive(player: Player): boolean {
  return player.stats.health > 0;
}

// Export constants for use by enemy and renderer
export { ATTACK_RANGE, ATTACK_DAMAGE, PLAYER_RADIUS, DEFEND_DAMAGE_REDUCTION };
