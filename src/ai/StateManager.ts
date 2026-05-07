// ============================================================================
// StateManager — Converts raw game state to discretized state for Q-table
// Also handles player behavior classification
// ============================================================================

import { GameSnapshot, PlayerActionCategory, PlayerStyle, Direction } from '@/game/types';
import { DiscreteState, DistanceBin, HealthBin, CooldownStatus } from './types';

/**
 * Discretize distance into bins.
 * close: < 100 units, medium: 100-250 units, far: > 250 units
 */
function discretizeDistance(dist: number): DistanceBin {
  if (dist < 100) return 'close';
  if (dist < 250) return 'medium';
  return 'far';
}

/** Discretize health into bins */
function discretizeHealth(health: number, maxHealth: number): HealthBin {
  const ratio = health / maxHealth;
  if (ratio < 0.33) return 'low';
  if (ratio < 0.66) return 'medium';
  return 'high';
}

/** Convert attack cooldown to binary status */
function discretizeCooldown(cooldown: number): CooldownStatus {
  return cooldown === 0 ? 'ready' : 'cooling';
}

/**
 * Convert a game snapshot to a discrete state for Q-table lookup.
 * This creates a compact string key representing the current situation.
 *
 * Total state space: 3 × 8 × 5 × 3 × 3 × 2 = 2,160 unique states
 */
export function discretizeState(snapshot: GameSnapshot): DiscreteState {
  return {
    distance: discretizeDistance(snapshot.distance),
    direction: snapshot.relativeDirection,
    playerAction: snapshot.playerAction,
    enemyHealth: discretizeHealth(snapshot.enemyHealth, snapshot.enemyMaxHealth),
    playerHealth: discretizeHealth(snapshot.playerHealth, snapshot.playerMaxHealth),
    attackCooldown: discretizeCooldown(snapshot.enemyAttackCooldown),
  };
}

/** Serialize a discrete state to a string key for the Q-table */
export function stateToKey(state: DiscreteState): string {
  return `${state.distance}|${state.direction}|${state.playerAction}|${state.enemyHealth}|${state.playerHealth}|${state.attackCooldown}`;
}

/**
 * Convert a game snapshot to a normalized continuous vector for DQN.
 * All values are scaled to roughly [0, 1] or [-1, 1].
 *
 * Vector: [
 *   0: enemy x (normalized)
 *   1: enemy y (normalized)
 *   2: player x (normalized)
 *   3: player y (normalized)
 *   4: distance (normalized)
 *   5: relative angle (sin component)
 *   6: relative angle (cos component)
 *   7: enemy health ratio
 *   8: player health ratio
 *   9: attack cooldown (normalized)
 *   10: player action one-hot index (normalized)
 *   11: elapsed time (normalized)
 * ]
 */
export function stateToVector(snapshot: GameSnapshot): number[] {
  const angle = Math.atan2(
    snapshot.playerPosition.y - snapshot.enemyPosition.y,
    snapshot.playerPosition.x - snapshot.enemyPosition.x
  );

  // Map player action to index
  const actionMap: Record<PlayerActionCategory, number> = {
    'idle': 0, 'moving': 0.25, 'attacking': 0.5, 'defending': 0.75, 'dodging': 1,
  };

  return [
    snapshot.enemyPosition.x / snapshot.arenaWidth,
    snapshot.enemyPosition.y / snapshot.arenaHeight,
    snapshot.playerPosition.x / snapshot.arenaWidth,
    snapshot.playerPosition.y / snapshot.arenaHeight,
    Math.min(1, snapshot.distance / 500),
    Math.sin(angle),
    Math.cos(angle),
    snapshot.enemyHealth / snapshot.enemyMaxHealth,
    snapshot.playerHealth / snapshot.playerMaxHealth,
    Math.min(1, snapshot.enemyAttackCooldown / 30),
    actionMap[snapshot.playerAction] || 0,
    Math.min(1, snapshot.elapsedTime / 60),
  ];
}

// ============================================================================
// Player Behavior Classification
// ============================================================================

/** Sliding window to track player actions over time */
export class PlayerStyleTracker {
  private actionHistory: PlayerActionCategory[] = [];
  private windowSize: number = 100;

  /** Record a player action */
  record(action: PlayerActionCategory): void {
    this.actionHistory.push(action);
    if (this.actionHistory.length > this.windowSize) {
      this.actionHistory.shift();
    }
  }

  /** Get the distribution of actions as percentages */
  getDistribution(): Record<PlayerActionCategory, number> {
    const counts: Record<PlayerActionCategory, number> = {
      idle: 0, moving: 0, attacking: 0, defending: 0, dodging: 0,
    };

    if (this.actionHistory.length === 0) {
      return counts;
    }

    for (const action of this.actionHistory) {
      counts[action]++;
    }

    const total = this.actionHistory.length;
    return {
      idle: counts.idle / total,
      moving: counts.moving / total,
      attacking: counts.attacking / total,
      defending: counts.defending / total,
      dodging: counts.dodging / total,
    };
  }

  /**
   * Classify the player's overall style:
   * - Aggressive: >40% attacking
   * - Defensive: >30% defending
   * - Evasive: >30% dodging
   * - Balanced: otherwise
   */
  classify(): PlayerStyle {
    const dist = this.getDistribution();
    if (dist.attacking > 0.4) return 'aggressive';
    if (dist.defending > 0.3) return 'defensive';
    if (dist.dodging > 0.3) return 'evasive';
    return 'balanced';
  }

  /** Reset the tracker */
  reset(): void {
    this.actionHistory = [];
  }
}
