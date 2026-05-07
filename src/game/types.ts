// ============================================================================
// Game Types — Shared type definitions for the entire game engine
// ============================================================================

/** Cardinal + intercardinal directions for movement */
export type Direction = 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW';

/** All possible actions an entity (player or enemy) can take */
export type ActionType = 'idle' | 'move_toward' | 'move_away' | 'move_strafe' | 'attack' | 'defend' | 'dodge';

/** Simplified player action categories for state observation */
export type PlayerActionCategory = 'idle' | 'moving' | 'attacking' | 'defending' | 'dodging';

/** Player behavior classification based on action history */
export type PlayerStyle = 'aggressive' | 'defensive' | 'evasive' | 'balanced';

/** Game mode toggle */
export type GameMode = 'play' | 'training';

/** Overall game state machine */
export type GameState = 'menu' | 'playing' | 'paused' | 'round_over' | 'game_over';

/** 2D vector */
export interface Vector2 {
  x: number;
  y: number;
}

/** Entity stats (health, stamina, cooldowns) */
export interface EntityStats {
  health: number;
  maxHealth: number;
  stamina: number;
  maxStamina: number;
  attackCooldown: number;    // frames until can attack again
  defendCooldown: number;    // frames until can defend again
  dodgeCooldown: number;     // frames until can dodge again
  invincibleFrames: number;  // i-frames remaining (from dodge)
  isDefending: boolean;
  isAttacking: boolean;
  isDodging: boolean;
}

/** A game entity (player or enemy) */
export interface Entity {
  position: Vector2;
  velocity: Vector2;
  radius: number;
  stats: EntityStats;
  currentAction: ActionType;
  facingDirection: Direction;
  color: string;
  glowColor: string;
}

/** Arena barrier/wall */
export interface Barrier {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Arena configuration */
export interface ArenaConfig {
  width: number;
  height: number;
  barriers: Barrier[];
}

/** Game event for reward calculation and logging */
export interface GameEvent {
  type: 'player_hit' | 'enemy_hit' | 'player_dodge_success' | 'enemy_dodge_success'
    | 'player_defend_success' | 'enemy_defend_success' | 'player_death' | 'enemy_death'
    | 'attack_miss' | 'round_tick';
  timestamp: number;
  data?: Record<string, unknown>;
}

/** Full snapshot of the game for AI to observe */
export interface GameSnapshot {
  playerPosition: Vector2;
  enemyPosition: Vector2;
  playerHealth: number;
  enemyHealth: number;
  playerMaxHealth: number;
  enemyMaxHealth: number;
  playerAction: PlayerActionCategory;
  playerVelocity: Vector2;
  enemyVelocity: Vector2;
  distance: number;
  relativeDirection: Direction;
  playerAttackCooldown: number;
  enemyAttackCooldown: number;
  arenaWidth: number;
  arenaHeight: number;
  elapsedTime: number;
}

/** Round result for history tracking */
export interface RoundResult {
  roundNumber: number;
  winner: 'player' | 'enemy' | 'draw';
  playerHealthRemaining: number;
  enemyHealthRemaining: number;
  totalReward: number;
  duration: number;
  epsilon: number;
  decisionsCount: number;
  explorationCount: number;
  exploitationCount: number;
}

/** Particle effect for visual feedback */
export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

/** Input state from keyboard */
export interface InputState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  attack: boolean;
  defend: boolean;
  dodge: boolean;
}

/** Engine configuration */
export interface EngineConfig {
  mode: GameMode;
  trainingSpeed: number;       // multiplier for training mode (1-20)
  roundDuration: number;       // seconds per round
  canvasWidth: number;
  canvasHeight: number;
}

/** Callback events from engine to React UI */
export interface EngineCallbacks {
  onStatsUpdate: (stats: AIStatsSnapshot) => void;
  onRoundEnd: (result: RoundResult) => void;
  onDecision: (decision: DecisionInfo) => void;
  onGameStateChange: (state: GameState) => void;
}

/** A single AI decision with reasoning */
export interface DecisionInfo {
  action: ActionType;
  qValues: Record<ActionType, number>;
  wasExploration: boolean;
  reasoning: string;
  stateKey: string;
  timestamp: number;
}

/** Snapshot of AI stats for the dashboard */
export interface AIStatsSnapshot {
  episodeNumber: number;
  totalReward: number;
  currentEpsilon: number;
  learningRate: number;
  discountFactor: number;
  qTableSize: number;
  playerStyle: PlayerStyle;
  playerActionDistribution: Record<PlayerActionCategory, number>;
  currentQValues: Record<ActionType, number>;
  winRate: number;
  avgReward: number;
  rewardHistory: number[];
  epsilonHistory: number[];
  winHistory: boolean[];
}
