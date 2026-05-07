// ============================================================================
// Q-Learning — Tabular Q-Learning implementation
//
// This is the core RL algorithm. It maintains a table (Q-table) that maps
// each (state, action) pair to an expected future reward value.
//
// The Bellman equation update:
//   Q(s,a) ← Q(s,a) + α[r + γ·max Q(s',a') - Q(s,a)]
//
// Where:
//   α = learning rate (how much new info overrides old)
//   γ = discount factor (importance of future rewards)
//   ε = exploration rate (probability of random action)
// ============================================================================

import { ActionType } from '@/game/types';
import { QTable, QLearningConfig, AI_ACTIONS, NUM_ACTIONS } from './types';

export class QLearningAgent {
  /** The Q-table: maps state key → array of Q-values for each action */
  private qTable: QTable;

  /** Hyperparameters */
  public config: QLearningConfig;

  /** Statistics */
  public totalUpdates: number = 0;

  constructor(config?: Partial<QLearningConfig>) {
    this.qTable = new Map();
    this.config = {
      learningRate: config?.learningRate ?? 0.1,
      discountFactor: config?.discountFactor ?? 0.95,
      epsilon: config?.epsilon ?? 1.0,
      epsilonDecay: config?.epsilonDecay ?? 0.995,
      epsilonMin: config?.epsilonMin ?? 0.05,
    };
  }

  /**
   * Get Q-values for a state. If the state hasn't been seen,
   * initialize with small random values (optimistic initialization
   * to encourage exploration of unseen states).
   */
  getQValues(stateKey: string): number[] {
    if (!this.qTable.has(stateKey)) {
      // Optimistic initialization with small positive values
      const values = Array.from({ length: NUM_ACTIONS }, () => Math.random() * 0.1);
      this.qTable.set(stateKey, values);
    }
    return this.qTable.get(stateKey)!;
  }

  /**
   * Choose an action using ε-greedy policy.
   *
   * With probability ε: choose a random action (exploration)
   * With probability 1-ε: choose the action with highest Q-value (exploitation)
   *
   * Returns the action and whether it was an exploration choice.
   */
  chooseAction(stateKey: string): { action: ActionType; actionIndex: number; wasExploration: boolean } {
    const qValues = this.getQValues(stateKey);

    // Exploration: random action
    if (Math.random() < this.config.epsilon) {
      const actionIndex = Math.floor(Math.random() * NUM_ACTIONS);
      return {
        action: AI_ACTIONS[actionIndex],
        actionIndex,
        wasExploration: true,
      };
    }

    // Exploitation: best action (greedy)
    let bestIndex = 0;
    let bestValue = qValues[0];
    for (let i = 1; i < qValues.length; i++) {
      if (qValues[i] > bestValue) {
        bestValue = qValues[i];
        bestIndex = i;
      }
    }

    return {
      action: AI_ACTIONS[bestIndex],
      actionIndex: bestIndex,
      wasExploration: false,
    };
  }

  /**
   * Update Q-value using the Bellman equation.
   *
   * Q(s,a) ← Q(s,a) + α[r + γ·max Q(s',a') - Q(s,a)]
   *
   * @param stateKey     Current state key
   * @param actionIndex  Index of the action taken
   * @param reward       Immediate reward received
   * @param nextStateKey Next state key (after taking the action)
   * @param done         Whether the episode is over
   */
  update(
    stateKey: string,
    actionIndex: number,
    reward: number,
    nextStateKey: string,
    done: boolean
  ): void {
    const qValues = this.getQValues(stateKey);
    const currentQ = qValues[actionIndex];

    // If the episode is done, there's no future reward
    let targetQ: number;
    if (done) {
      targetQ = reward;
    } else {
      // Max Q-value for the next state (best future action)
      const nextQValues = this.getQValues(nextStateKey);
      const maxNextQ = Math.max(...nextQValues);
      targetQ = reward + this.config.discountFactor * maxNextQ;
    }

    // Bellman update
    qValues[actionIndex] = currentQ + this.config.learningRate * (targetQ - currentQ);

    this.totalUpdates++;
  }

  /**
   * Decay epsilon after each episode.
   * This gradually shifts from exploration to exploitation.
   */
  decayEpsilon(): void {
    this.config.epsilon = Math.max(
      this.config.epsilonMin,
      this.config.epsilon * this.config.epsilonDecay
    );
  }

  /** Get the size of the Q-table (number of unique states seen) */
  getTableSize(): number {
    return this.qTable.size;
  }

  /** Get all Q-values as a record for the current state (for visualization) */
  getQValuesAsRecord(stateKey: string): Record<ActionType, number> {
    const values = this.getQValues(stateKey);
    const record: Record<ActionType, number> = {} as Record<ActionType, number>;
    AI_ACTIONS.forEach((action, i) => {
      record[action] = values[i];
    });
    return record;
  }

  /** Export the Q-table as a serializable object */
  exportQTable(): Record<string, number[]> {
    const obj: Record<string, number[]> = {};
    this.qTable.forEach((values, key) => {
      obj[key] = [...values];
    });
    return obj;
  }

  /** Import a Q-table from a serialized object */
  importQTable(data: Record<string, number[]>): void {
    this.qTable.clear();
    for (const [key, values] of Object.entries(data)) {
      this.qTable.set(key, [...values]);
    }
  }

  /** Reset the Q-table and epsilon */
  reset(): void {
    this.qTable.clear();
    this.config.epsilon = 1.0;
    this.totalUpdates = 0;
  }
}
