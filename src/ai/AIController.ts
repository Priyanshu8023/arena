// ============================================================================
// AIController — Unified AI interface for the game engine
//
// Manages the RL agent lifecycle: observing state, choosing actions,
// receiving rewards, and updating the model. Also logs decisions
// for the visualization dashboard.
// ============================================================================

import { ActionType, GameSnapshot, GameEvent, DecisionInfo, PlayerStyle, PlayerActionCategory } from '@/game/types';
import { AI_ACTIONS, AIMode, BehaviorState } from './types';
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

  // --- FSM Behavioral State ---
  /** Current behavioral state */
  private behavior: BehaviorState = 'approach';
  /** Frames remaining in current behavioral state */
  private behaviorTimer: number = 0;
  /** Number of attacks landed during current ENGAGE state */
  private attacksThisEngagement: number = 0;
  /** Was the enemy hit during the current state? */
  private gotHitThisState: boolean = false;

  constructor() {
    this.qAgent = new QLearningAgent();
    this.playerStyleTracker = new PlayerStyleTracker();
    this.initBehavior('approach');
  }

  /** Switch to a new behavioral state with a random commitment timer */
  private initBehavior(state: BehaviorState): void {
    this.behavior = state;
    this.attacksThisEngagement = 0;
    this.gotHitThisState = false;
    switch (state) {
      case 'approach':
        this.behaviorTimer = 180 + Math.floor(Math.random() * 120); // 3-5 sec
        break;
      case 'engage':
        this.behaviorTimer = 60 + Math.floor(Math.random() * 120);  // 1-3 sec
        break;
      case 'disengage':
        this.behaviorTimer = 120 + Math.floor(Math.random() * 120); // 2-4 sec
        break;
      case 'retreat':
        this.behaviorTimer = 120 + Math.floor(Math.random() * 60);  // 2-3 sec
        break;
    }
  }

  /** Evaluate FSM state transitions based on current game state */
  private updateBehaviorState(snapshot: GameSnapshot): void {
    const enemyHealthRatio = snapshot.enemyHealth / snapshot.enemyMaxHealth;
    this.behaviorTimer--;

    // Check for reactive interrupts
    const gotHitNow = this.pendingEvents.some(e => e.type === 'player_hit');
    if (gotHitNow) this.gotHitThisState = true;

    // Track attacks landed during engagement
    const landedHit = this.pendingEvents.some(e => e.type === 'enemy_hit');
    if (landedHit && this.behavior === 'engage') this.attacksThisEngagement++;

    // --- Priority: force RETREAT at very low health ---
    if (enemyHealthRatio < 0.25 && this.behavior !== 'retreat') {
      this.initBehavior('retreat');
      return;
    }

    switch (this.behavior) {
      case 'approach':
        // Transition to ENGAGE when close enough and cooldown ready
        if (snapshot.distance <= 100 && snapshot.enemyAttackCooldown === 0) {
          this.initBehavior('engage');
        }
        // Got hit while approaching — disengage briefly
        else if (this.gotHitThisState && Math.random() < 0.5) {
          this.initBehavior('disengage');
        }
        // Player idle and close — punish immediately
        else if (snapshot.playerAction === 'idle' && snapshot.distance <= 120) {
          this.initBehavior('engage');
        }
        // Timer expired — stay in approach (reset timer for variety)
        else if (this.behaviorTimer <= 0) {
          this.initBehavior('approach');
        }
        break;

      case 'engage':
        // Landed enough hits — disengage (don't overcommit)
        if (this.attacksThisEngagement >= 2 + Math.floor(Math.random() * 2)) {
          this.initBehavior('disengage');
        }
        // Timer expired — disengage
        else if (this.behaviorTimer <= 0) {
          this.initBehavior('disengage');
        }
        // Got hit too much — disengage early
        else if (this.gotHitThisState && Math.random() < 0.4) {
          this.initBehavior('disengage');
        }
        // Low health — retreat
        else if (enemyHealthRatio < 0.3) {
          this.initBehavior('retreat');
        }
        break;

      case 'disengage':
        // Timer expired — re-approach
        if (this.behaviorTimer <= 0) {
          this.initBehavior('approach');
        }
        // Player rushes in while we're disengaging — punish with engage
        else if (snapshot.playerAction === 'attacking' && snapshot.distance <= 80) {
          // Sometimes counter-engage, sometimes keep backing off
          if (Math.random() < 0.35) {
            this.initBehavior('engage');
          }
        }
        break;

      case 'retreat':
        // Timer expired — cautiously re-approach
        if (this.behaviorTimer <= 0) {
          this.initBehavior('approach');
        }
        // Player is idle at close range — desperate punish
        else if (snapshot.playerAction === 'idle' && snapshot.distance <= 85) {
          this.initBehavior('engage');
        }
        break;
    }
  }

  /** Select an action based on the current behavioral state */
  private selectBehaviorAction(snapshot: GameSnapshot): { action: ActionType; index: number; reason: string } {
    const rand = Math.random();

    // --- REACTIVE INTERRUPT: dodge/defend incoming attacks (applies in ALL states) ---
    if (snapshot.playerAction === 'attacking' && snapshot.distance <= 100) {
      if (rand < 0.4) {
        return { action: 'dodge', index: AI_ACTIONS.indexOf('dodge'), reason: `[${this.behavior.toUpperCase()}] Reactive dodge!` };
      } else if (rand < 0.65) {
        return { action: 'defend', index: AI_ACTIONS.indexOf('defend'), reason: `[${this.behavior.toUpperCase()}] Reactive block!` };
      }
      // 35% of the time, fall through to state behavior (sometimes ignoring incoming attacks is human-like)
    }

    switch (this.behavior) {
      case 'approach': {
        if (snapshot.distance > 200) {
          // Far away — close gap directly
          return { action: 'move_toward', index: AI_ACTIONS.indexOf('move_toward'), reason: '[APPROACH] Closing gap' };
        } else if (snapshot.distance > 100) {
          // Mid range — mix strafe and approach
          if (rand < 0.55) {
            return { action: 'move_strafe', index: AI_ACTIONS.indexOf('move_strafe'), reason: '[APPROACH] Circling, reading player' };
          } else {
            return { action: 'move_toward', index: AI_ACTIONS.indexOf('move_toward'), reason: '[APPROACH] Closing distance' };
          }
        } else {
          // Close but not engaging yet — circle and read
          if (rand < 0.7) {
            return { action: 'move_strafe', index: AI_ACTIONS.indexOf('move_strafe'), reason: '[APPROACH] Spacing, looking for opening' };
          } else {
            return { action: 'idle', index: AI_ACTIONS.indexOf('idle'), reason: '[APPROACH] Holding distance, reading' };
          }
        }
      }

      case 'engage': {
        if (snapshot.distance <= 85 && snapshot.enemyAttackCooldown === 0) {
          // In range, cooldown ready — attack most of the time
          if (rand < 0.75) {
            return { action: 'attack', index: AI_ACTIONS.indexOf('attack'), reason: '[ENGAGE] Striking!' };
          } else {
            // Reposition between attacks
            return { action: 'move_strafe', index: AI_ACTIONS.indexOf('move_strafe'), reason: '[ENGAGE] Repositioning' };
          }
        } else if (snapshot.distance > 85) {
          // Need to close gap to attack
          if (rand < 0.65) {
            return { action: 'move_toward', index: AI_ACTIONS.indexOf('move_toward'), reason: '[ENGAGE] Pressing in' };
          } else {
            return { action: 'move_strafe', index: AI_ACTIONS.indexOf('move_strafe'), reason: '[ENGAGE] Flanking in' };
          }
        } else {
          // In range but on cooldown — stay close, reposition
          if (rand < 0.5) {
            return { action: 'move_strafe', index: AI_ACTIONS.indexOf('move_strafe'), reason: '[ENGAGE] Waiting for cooldown' };
          } else if (rand < 0.8) {
            return { action: 'idle', index: AI_ACTIONS.indexOf('idle'), reason: '[ENGAGE] Holding, ready to strike' };
          } else {
            return { action: 'defend', index: AI_ACTIONS.indexOf('defend'), reason: '[ENGAGE] Guarding while waiting' };
          }
        }
      }

      case 'disengage': {
        if (snapshot.distance < 120) {
          // Too close — back off
          if (rand < 0.6) {
            return { action: 'move_away', index: AI_ACTIONS.indexOf('move_away'), reason: '[DISENGAGE] Backing off' };
          } else {
            return { action: 'move_strafe', index: AI_ACTIONS.indexOf('move_strafe'), reason: '[DISENGAGE] Circling out' };
          }
        } else {
          // At safe distance — circle and breathe
          if (rand < 0.6) {
            return { action: 'move_strafe', index: AI_ACTIONS.indexOf('move_strafe'), reason: '[DISENGAGE] Resetting position' };
          } else if (rand < 0.85) {
            return { action: 'idle', index: AI_ACTIONS.indexOf('idle'), reason: '[DISENGAGE] Pausing, reading player' };
          } else {
            return { action: 'defend', index: AI_ACTIONS.indexOf('defend'), reason: '[DISENGAGE] Defensive stance' };
          }
        }
      }

      case 'retreat': {
        if (snapshot.distance <= 85 && snapshot.enemyAttackCooldown === 0 && rand < 0.3) {
          // Desperate strike
          return { action: 'attack', index: AI_ACTIONS.indexOf('attack'), reason: '[RETREAT] Desperate strike!' };
        } else if (snapshot.distance < 150) {
          // Run away
          if (rand < 0.55) {
            return { action: 'move_away', index: AI_ACTIONS.indexOf('move_away'), reason: '[RETREAT] Fleeing!' };
          } else if (rand < 0.8) {
            return { action: 'dodge', index: AI_ACTIONS.indexOf('dodge'), reason: '[RETREAT] Dodge-retreating!' };
          } else {
            return { action: 'defend', index: AI_ACTIONS.indexOf('defend'), reason: '[RETREAT] Blocking while retreating' };
          }
        } else {
          // Safe distance — circle cautiously
          if (rand < 0.5) {
            return { action: 'move_strafe', index: AI_ACTIONS.indexOf('move_strafe'), reason: '[RETREAT] Cautious circling' };
          } else {
            return { action: 'idle', index: AI_ACTIONS.indexOf('idle'), reason: '[RETREAT] Recovering' };
          }
        }
      }
    }

    return { action: 'idle', index: AI_ACTIONS.indexOf('idle'), reason: '[IDLE] Fallback' };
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
    let choice = this.qAgent.chooseAction(newStateKey);
    let finalAction = choice.action;
    let finalActionIndex = choice.actionIndex;
    let reasoning = choice.wasExploration
      ? `Exploring: random ${choice.action.toUpperCase()}`
      : `Exploiting: ${choice.action.toUpperCase()} (Q=${this.qAgent.getQValuesAsRecord(newStateKey)[choice.action].toFixed(2)})`;

    // --- FSM-driven behavior: update state transitions ---
    this.updateBehaviorState(snapshot);

    // --- Select action based on current behavioral state ---
    const behaviorChoice = this.selectBehaviorAction(snapshot);
    finalAction = behaviorChoice.action;
    finalActionIndex = behaviorChoice.index;
    reasoning = behaviorChoice.reason;

    // 4. Track exploration/exploitation
    if (choice.wasExploration) {
      this.explorationCount++;
    } else {
      this.exploitationCount++;
    }

    // 5. Log the decision for visualization
    const qValues = this.qAgent.getQValuesAsRecord(newStateKey);
    const decision: DecisionInfo = {
      action: finalAction,
      qValues,
      wasExploration: choice.wasExploration,
      reasoning: reasoning,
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
    this.currentActionIndex = finalActionIndex;
    this.wasExploration = choice.wasExploration;
    this.pendingEvents = [];
    this.hasFirstDecision = true;
    return finalAction;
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

    // Reset FSM
    this.initBehavior('approach');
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
    this.initBehavior('approach');
  }
}
