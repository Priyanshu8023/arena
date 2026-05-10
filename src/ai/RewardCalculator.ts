// ============================================================================
// RewardCalculator — Computes rewards for the AI based on game events
//
// Reward design is critical for RL behavior.  The values below encourage
// the enemy AI to:
//   1. Hit the player (big positive)
//   2. Avoid getting hit (big negative)
//   3. Stay alive (small positive per tick)
//   4. Use defensive abilities effectively (medium positive)
//   5. Not waste attacks when out of range (small negative)
// ============================================================================

import { GameEvent } from '@/game/types';
import { RewardBreakdown } from './types';

/** Reward values — tuned for good learning dynamics */
const REWARDS = {
  HIT_PLAYER: 150,       // Strongly encourage attacking
  KILLED_PLAYER: 300,    // Delivered the killing blow
  GOT_HIT: -30,          // Penalize getting hit to encourage defense (reduced to be less fearful)
  DIED: -150,            // Enemy was killed
  SURVIVAL_TICK: 0,      // Removed survival tick so it doesn't just run away
  DODGED_ATTACK: 20,     // Encourage dodging incoming attacks
  DEFENDED_ATTACK: 20,   // Encourage blocking with defend
  WASTED_ATTACK: -2,     // Reduced penalty so it swings more freely like a human
} as const;

/**
 * Calculate the total reward for a set of events that occurred
 * during one AI decision step.
 */
export function calculateStepReward(events: GameEvent[]): RewardBreakdown {
  const breakdown: RewardBreakdown = {
    hitPlayer: 0,
    gotHit: 0,
    killedPlayer: 0,
    died: 0,
    survived: 0,
    dodgedAttack: 0,
    defendedAttack: 0,
    wastedAttack: 0,
    total: 0,
  };

  let hasTick = false;

  for (const event of events) {
    switch (event.type) {
      case 'enemy_hit':
        // Enemy successfully hit the player
        breakdown.hitPlayer += REWARDS.HIT_PLAYER;
        break;
      case 'player_hit':
        // Enemy got hit by the player
        breakdown.gotHit += REWARDS.GOT_HIT;
        break;
      case 'player_death':
        // Enemy killed the player
        breakdown.killedPlayer += REWARDS.KILLED_PLAYER;
        break;
      case 'enemy_death':
        // Enemy was killed
        breakdown.died += REWARDS.DIED;
        break;
      case 'enemy_dodge_success':
        // Enemy dodged a player attack
        breakdown.dodgedAttack += REWARDS.DODGED_ATTACK;
        break;
      case 'enemy_defend_success':
        // Enemy blocked a player attack
        breakdown.defendedAttack += REWARDS.DEFENDED_ATTACK;
        break;
      case 'attack_miss':
        // Enemy attacked but missed (out of range)
        breakdown.wastedAttack += REWARDS.WASTED_ATTACK;
        break;
      case 'round_tick':
        hasTick = true;
        break;
    }
  }

  // Always award survival tick if alive
  if (hasTick) {
    breakdown.survived = REWARDS.SURVIVAL_TICK;
  }

  breakdown.total =
    breakdown.hitPlayer +
    breakdown.gotHit +
    breakdown.killedPlayer +
    breakdown.died +
    breakdown.survived +
    breakdown.dodgedAttack +
    breakdown.defendedAttack +
    breakdown.wastedAttack;

  return breakdown;
}

/** Get reward config for display purposes */
export function getRewardConfig() {
  return { ...REWARDS };
}
