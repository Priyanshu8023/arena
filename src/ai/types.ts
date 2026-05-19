// ============================================================================
// AI Types — Type definitions for the reinforcement learning module
// ============================================================================

import { ActionType } from '@/game/types';

/** Discretized distance bins */
export type DistanceBin = 'close' | 'medium' | 'far';

/** Discretized health bins */
export type HealthBin = 'low' | 'medium' | 'high';

/** Cooldown status */
export type CooldownStatus = 'ready' | 'cooling';

/** AI behavioral state for the FSM-driven opponent */
export type BehaviorState = 'approach' | 'engage' | 'disengage' | 'retreat';

/** Discretized state for Q-table lookup */
export interface DiscreteState {
  distance: DistanceBin;
  direction: string;            // 8 cardinal/intercardinal
  playerAction: string;         // 5 player action categories
  enemyHealth: HealthBin;
  playerHealth: HealthBin;
  attackCooldown: CooldownStatus;
}

/** Q-table entry — maps state key to action values */
export type QTable = Map<string, number[]>;

/** AI algorithm mode */
export type AIMode = 'qlearning' | 'dqn';

/** Hyperparameters for Q-learning */
export interface QLearningConfig {
  learningRate: number;      // α — how much new info overrides old (0.1)
  discountFactor: number;    // γ — importance of future rewards (0.95)
  epsilon: number;           // ε — exploration rate (starts at 1.0)
  epsilonDecay: number;      // per-episode epsilon decay rate
  epsilonMin: number;        // minimum epsilon (0.05)
}

/** Experience tuple for replay buffer (DQN) */
export interface Experience {
  state: number[];           // continuous state vector
  action: number;            // action index
  reward: number;
  nextState: number[];
  done: boolean;
}

/** Reward breakdown for a single step */
export interface RewardBreakdown {
  hitPlayer: number;
  gotHit: number;
  killedPlayer: number;
  died: number;
  survived: number;
  dodgedAttack: number;
  defendedAttack: number;
  wastedAttack: number;
  total: number;
}

/** All 7 actions the AI can choose from, indexed */
export const AI_ACTIONS: ActionType[] = [
  'move_toward',
  'move_away',
  'move_strafe',
  'attack',
  'defend',
  'dodge',
  'idle',
];

/** Number of actions available */
export const NUM_ACTIONS = AI_ACTIONS.length;

/** State vector dimension for DQN (continuous inputs) */
export const STATE_VECTOR_SIZE = 12;
