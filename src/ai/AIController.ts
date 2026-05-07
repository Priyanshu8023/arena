// ============================================================================
// AIController — Unified AI interface for the game engine
//
// Manages the RL agent lifecycle: observing state, choosing actions,
// receiving rewards, and updating the model. Also logs decisions
// for the visualization dashboard.
// ============================================================================

import { ActionType, GameSnapshot, GameEvent, DecisionInfo, PlayerStyle, PlayerActionCategory } from '@/game/types';
import { AI_ACTIONS, AIMode } from './types';
import { QLearningAgent } from './QLearning';
import { discretizeState, stateToKey, PlayerStyleTracker } from './StateManager';
import { calculateStepReward } from './RewardCalculator';

/** Decision tick interval: the AI makes a new decision every N game frames */
const DECISION_INTERVAL_PLAY = 12;    // ~5 decisions/sec at 60fps
const DECISION_INTERVAL_TRAIN = 4;    // faster decisions in training

export class AIController {
  /** The Q-Learning agent */
  private qAgent: QLearningAgent;

  /** Current AI mode */
  public mode: AIMode = 'qlearning';

  /** Frame counter for decision timing */
  private frameCount: number = 0;

  /** Current state key (from last decision) */
  private currentStateKey: string = '';

  /** Current action index (from last decision) */
  private currentActionIndex: number = 6; // idle

  /** Whether the current action was exploration */
  private wasExploration: boolean = false;

  /** Accumulated events since last decision */
  private pendingEvents: GameEvent[] = [];

  /** Total episode reward */
  public episodeReward: number = 0;

  /** Episode number */
  public episodeNumber: number = 1;

  /** Decision history for this episode */
  public decisions: DecisionInfo[] = [];

  /** Player style tracker */
  public playerStyleTracker: PlayerStyleTracker;

  /** Reward history across episodes */
  public rewardHistory: number[] = [];

  /** Epsilon history across episodes */
  public epsilonHistory: number[] = [];

  /** Win history (true = enemy won) */
  public winHistory: boolean[] = [];

  /** Count of exploration vs exploitation this episode */
  public explorationCount: number = 0;
  public exploitationCount: number = 0;

  /** Is training mode (faster decisions)? */
  public isTraining: boolean = false;

  /** Has the first decision been made yet this episode? */
  private hasFirstDecision: boolean = false;

  constructor() {
    this.qAgent = new QLearningAgent();
    this.playerStyleTracker = new PlayerStyleTracker();
  }

  /**
   * Called every game frame. Decides whether it's time for a new decision.
   * Returns the action the enemy should take.
   */
  tick(snapshot: GameSnapshot, events: GameEvent[]): ActionType {
    // Accumulate events
    this.pendingEvents.push(...events);

    // Track player behavior
    this.playerStyleTracker.record(snapshot.playerAction);

    this.frameCount++;
    const interval = this.isTraining ? DECISION_INTERVAL_TRAIN : DECISION_INTERVAL_PLAY;

    // Only make a new decision every N frames
    if (this.frameCount % interval !== 0 && this.hasFirstDecision) {
      return AI_ACTIONS[this.currentActionIndex];
    }

    // --- Make a new decision ---

    // 1. Get the current discretized state
    const discreteState = discretizeState(snapshot);
    const newStateKey = stateToKey(discreteState);

    // 2. If we have a previous state, update Q-values with the reward
    if (this.hasFirstDecision) {
      const reward = calculateStepReward(this.pendingEvents);
      this.episodeReward += reward.total;

      this.qAgent.update(
        this.currentStateKey,
        this.currentActionIndex,
        reward.total,
        newStateKey,
        false // not done yet (done is handled in onEpisodeEnd)
      );
    }

    // 3. Choose a new action
    const choice = this.qAgent.chooseAction(newStateKey);

    // 4. Track exploration/exploitation
    if (choice.wasExploration) {
      this.explorationCount++;
    } else {
      this.exploitationCount++;
    }

    // 5. Log the decision for visualization
    const qValues = this.qAgent.getQValuesAsRecord(newStateKey);
    const bestAction = Object.entries(qValues).sort((a, b) => b[1] - a[1])[0];
    const decision: DecisionInfo = {
      action: choice.action,
      qValues,
      wasExploration: choice.wasExploration,
      reasoning: choice.wasExploration
        ? `Exploring: random ${choice.action.toUpperCase()}`
        : `Exploiting: ${choice.action.toUpperCase()} (Q=${qValues[choice.action].toFixed(2)}) beats ${bestAction[0] !== choice.action ? bestAction[0].toUpperCase() : 'others'}`,
      stateKey: newStateKey,
      timestamp: Date.now(),
    };
    this.decisions.push(decision);
    // Keep last 100 decisions for display
    if (this.decisions.length > 100) {
      this.decisions = this.decisions.slice(-100);
    }

    // 6. Update tracking state
    this.currentStateKey = newStateKey;
    this.currentActionIndex = choice.actionIndex;
    this.wasExploration = choice.wasExploration;
    this.pendingEvents = [];
    this.hasFirstDecision = true;

    return choice.action;
  }

  /**
   * Called when an episode (round) ends.
   * Final Q-update, epsilon decay, and stats recording.
   */
  onEpisodeEnd(finalSnapshot: GameSnapshot, finalEvents: GameEvent[], enemyWon: boolean): void {
    // Final reward calculation
    const reward = calculateStepReward(finalEvents);
    this.episodeReward += reward.total;

    // Final Q-update (done = true)
    if (this.hasFirstDecision) {
      const finalState = stateToKey(discretizeState(finalSnapshot));
      this.qAgent.update(
        this.currentStateKey,
        this.currentActionIndex,
        reward.total,
        finalState,
        true
      );
    }

    // Record episode stats
    this.rewardHistory.push(this.episodeReward);
    this.epsilonHistory.push(this.qAgent.config.epsilon);
    this.winHistory.push(enemyWon);

    // Decay epsilon for next episode
    this.qAgent.decayEpsilon();

    // Increment episode counter
    this.episodeNumber++;

    // Reset per-episode state
    this.episodeReward = 0;
    this.explorationCount = 0;
    this.exploitationCount = 0;
    this.decisions = [];
    this.pendingEvents = [];
    this.frameCount = 0;
    this.hasFirstDecision = false;
    this.currentActionIndex = 6; // idle
  }

  // --- Accessors for dashboard ---

  getEpsilon(): number {
    return this.qAgent.config.epsilon;
  }

  getLearningRate(): number {
    return this.qAgent.config.learningRate;
  }

  getDiscountFactor(): number {
    return this.qAgent.config.discountFactor;
  }

  getQTableSize(): number {
    return this.qAgent.getTableSize();
  }

  getCurrentQValues(): Record<ActionType, number> {
    if (!this.currentStateKey) {
      const empty: Record<ActionType, number> = {} as Record<ActionType, number>;
      AI_ACTIONS.forEach(a => empty[a] = 0);
      return empty;
    }
    return this.qAgent.getQValuesAsRecord(this.currentStateKey);
  }

  getPlayerStyle(): PlayerStyle {
    return this.playerStyleTracker.classify();
  }

  getPlayerActionDistribution(): Record<PlayerActionCategory, number> {
    return this.playerStyleTracker.getDistribution();
  }

  getWinRate(): number {
    if (this.winHistory.length === 0) return 0;
    const wins = this.winHistory.filter(w => w).length;
    return wins / this.winHistory.length;
  }

  getAvgReward(): number {
    if (this.rewardHistory.length === 0) return 0;
    const recent = this.rewardHistory.slice(-10);
    return recent.reduce((a, b) => a + b, 0) / recent.length;
  }

  getLastDecisions(count: number = 20): DecisionInfo[] {
    return this.decisions.slice(-count);
  }

  // --- Hyperparameter setters ---

  setLearningRate(value: number): void {
    this.qAgent.config.learningRate = value;
  }

  setDiscountFactor(value: number): void {
    this.qAgent.config.discountFactor = value;
  }

  setEpsilon(value: number): void {
    this.qAgent.config.epsilon = value;
  }

  // --- Persistence ---

  exportModel(): string {
    return JSON.stringify({
      qTable: this.qAgent.exportQTable(),
      config: this.qAgent.config,
      episodeNumber: this.episodeNumber,
      rewardHistory: this.rewardHistory,
      epsilonHistory: this.epsilonHistory,
      winHistory: this.winHistory,
    });
  }

  importModel(json: string): void {
    try {
      const data = JSON.parse(json);
      this.qAgent.importQTable(data.qTable);
      if (data.config) {
        this.qAgent.config = { ...this.qAgent.config, ...data.config };
      }
      if (data.episodeNumber) this.episodeNumber = data.episodeNumber;
      if (data.rewardHistory) this.rewardHistory = data.rewardHistory;
      if (data.epsilonHistory) this.epsilonHistory = data.epsilonHistory;
      if (data.winHistory) this.winHistory = data.winHistory;
    } catch (e) {
      console.error('Failed to import model:', e);
    }
  }

  /** Reset all learning — start from scratch */
  resetTraining(): void {
    this.qAgent.reset();
    this.episodeNumber = 1;
    this.episodeReward = 0;
    this.rewardHistory = [];
    this.epsilonHistory = [];
    this.winHistory = [];
    this.decisions = [];
    this.pendingEvents = [];
    this.explorationCount = 0;
    this.exploitationCount = 0;
    this.frameCount = 0;
    this.hasFirstDecision = false;
    this.playerStyleTracker.reset();
  }
}
