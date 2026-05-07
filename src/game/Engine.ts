// ============================================================================
// Engine — Main game loop manager
//
// Orchestrates the game: updates player, enemy, AI, physics, particles.
// Handles round lifecycle, scoring, and communicates with the React UI
// through callbacks.
// ============================================================================

import {
  GameState, GameMode, InputState, GameEvent, GameSnapshot,
  Particle, RoundResult, ActionType, EngineConfig, EngineCallbacks,
  AIStatsSnapshot, ArenaConfig,
} from './types';
import { createDefaultArena, getPlayerSpawn, getEnemySpawn } from './Arena';
import { Player, createPlayer, updatePlayer, checkPlayerAttack, damagePlayer, isPlayerAlive, getPlayerActionCategory, ATTACK_DAMAGE } from './Player';
import { Enemy, createEnemy, updateEnemy, checkEnemyAttack, damageEnemy, isEnemyAlive, ENEMY_ATTACK_DAMAGE } from './Enemy';
import { renderFrame, createHitParticles, updateParticles } from './Renderer';
import { distance, getRelativeDirection } from './Physics';
import { AIController } from '@/ai/AIController';

export class GameEngine {
  // --- Core state ---
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private arena: ArenaConfig;
  private player!: Player;
  private enemy!: Enemy;
  private ai: AIController;
  private particles: Particle[] = [];

  // --- Game state ---
  public gameState: GameState = 'menu';
  private roundNumber: number = 1;
  private roundTimer: number = 60;        // seconds remaining
  private playerScore: number = 0;
  private enemyScore: number = 0;

  // --- Input ---
  private input: InputState = {
    up: false, down: false, left: false, right: false,
    attack: false, defend: false, dodge: false,
  };
  private keysPressed: Set<string> = new Set();

  // --- Config ---
  public config: EngineConfig;

  // --- Callbacks to React ---
  private callbacks: EngineCallbacks;

  // --- Animation frame ---
  private animFrameId: number = 0;
  private lastTime: number = 0;
  private accumulator: number = 0;
  private readonly FIXED_STEP = 1000 / 60;  // 60fps physics

  // --- Events buffer for this frame ---
  private frameEvents: GameEvent[] = [];

  // --- Round transition ---
  private roundOverTimer: number = 0;
  private readonly ROUND_OVER_DELAY = 90; // frames between rounds

  // --- Training mode bot ---
  private trainingBotTimer: number = 0;

  // --- Stats update throttle ---
  private statsUpdateCounter: number = 0;

  constructor(callbacks: EngineCallbacks) {
    this.arena = createDefaultArena();
    this.ai = new AIController();
    this.callbacks = callbacks;
    this.config = {
      mode: 'play',
      trainingSpeed: 5,
      roundDuration: 60,
      canvasWidth: 800,
      canvasHeight: 600,
    };
    this.resetRound();
  }

  /** Attach to a canvas element */
  attach(canvas: HTMLCanvasElement): void {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    canvas.width = this.config.canvasWidth;
    canvas.height = this.config.canvasHeight;

    // Keyboard listeners
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }

  /** Detach from canvas and clean up */
  detach(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    if (this.animFrameId) cancelAnimationFrame(this.animFrameId);
    this.canvas = null;
    this.ctx = null;
  }

  /** Start the game loop */
  start(): void {
    this.gameState = 'playing';
    this.callbacks.onGameStateChange('playing');
    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  /** Pause the game */
  pause(): void {
    if (this.gameState === 'playing') {
      this.gameState = 'paused';
      this.callbacks.onGameStateChange('paused');
    }
  }

  /** Resume the game */
  resume(): void {
    if (this.gameState === 'paused') {
      this.gameState = 'playing';
      this.callbacks.onGameStateChange('playing');
      this.lastTime = performance.now();
      this.loop(this.lastTime);
    }
  }

  /** Toggle pause */
  togglePause(): void {
    if (this.gameState === 'playing') this.pause();
    else if (this.gameState === 'paused') this.resume();
  }

  /** Set game mode */
  setMode(mode: GameMode): void {
    this.config.mode = mode;
    this.ai.isTraining = mode === 'training';
  }

  /** Set training speed multiplier */
  setTrainingSpeed(speed: number): void {
    this.config.trainingSpeed = Math.max(1, Math.min(20, speed));
  }

  // --- Key handling ---

  /** Keys used by the game — prevent browser default for these */
  private static GAME_KEYS = new Set([' ', 'shift', 'e', 'w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'enter']);

  private onKeyDown = (e: KeyboardEvent): void => {
    const key = e.key.toLowerCase();

    // Prevent browser defaults (Space scrolling / clicking focused buttons, etc.)
    if (GameEngine.GAME_KEYS.has(key) || GameEngine.GAME_KEYS.has(e.key)) {
      e.preventDefault();
    }

    this.keysPressed.add(key);
    this.updateInputState();

    if (e.key === 'Enter' && this.gameState === 'menu') {
      this.start();
    }
    if (e.key === 'Escape') {
      this.togglePause();
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    const key = e.key.toLowerCase();
    if (GameEngine.GAME_KEYS.has(key) || GameEngine.GAME_KEYS.has(e.key)) {
      e.preventDefault();
    }
    this.keysPressed.delete(key);
    this.updateInputState();
  };

  private updateInputState(): void {
    this.input = {
      up: this.keysPressed.has('w') || this.keysPressed.has('arrowup'),
      down: this.keysPressed.has('s') || this.keysPressed.has('arrowdown'),
      left: this.keysPressed.has('a') || this.keysPressed.has('arrowleft'),
      right: this.keysPressed.has('d') || this.keysPressed.has('arrowright'),
      attack: this.keysPressed.has(' '),
      defend: this.keysPressed.has('shift'),
      dodge: this.keysPressed.has('e'),
    };
  }

  // --- Main loop ---

  private loop = (time: number): void => {
    if (this.gameState !== 'playing' && this.gameState !== 'round_over') {
      this.render();
      if (this.gameState !== 'paused') return;
      this.animFrameId = requestAnimationFrame(this.loop);
      return;
    }

    const dt = time - this.lastTime;
    this.lastTime = time;

    // In training mode, run multiple ticks per frame
    const iterations = this.config.mode === 'training' ? this.config.trainingSpeed : 1;

    for (let i = 0; i < iterations; i++) {
      this.fixedUpdate();
    }

    this.render();
    this.animFrameId = requestAnimationFrame(this.loop);
  };

  /** Fixed timestep physics/logic update */
  private fixedUpdate(): void {
    if (this.gameState === 'round_over') {
      this.roundOverTimer--;
      if (this.roundOverTimer <= 0) {
        this.resetRound();
        this.gameState = 'playing';
        this.callbacks.onGameStateChange('playing');
      }
      return;
    }

    this.frameEvents = [];

    // --- Update timer ---
    this.roundTimer -= 1 / 60;

    // --- Update player ---
    if (this.config.mode === 'training') {
      this.updateTrainingBot();
    } else {
      updatePlayer(this.player, this.input, this.arena, this.enemy.position);
    }

    // --- AI decision ---
    const snapshot = this.createSnapshot();
    this.frameEvents.push({ type: 'round_tick', timestamp: Date.now() });
    const aiAction = this.ai.tick(snapshot, this.frameEvents);
    this.enemy.pendingAction = aiAction;
    this.enemy.decisionLabel = aiAction.toUpperCase().replace('_', ' ');

    // --- Update enemy ---
    updateEnemy(this.enemy, this.player.position, this.arena);

    // --- Combat resolution ---
    this.resolveCombat();

    // --- Update particles ---
    this.particles = updateParticles(this.particles);

    // --- Check round end conditions ---
    if (!isPlayerAlive(this.player)) {
      this.frameEvents.push({ type: 'player_death', timestamp: Date.now() });
      this.enemyScore++;
      this.endRound(true);
    } else if (!isEnemyAlive(this.enemy)) {
      this.frameEvents.push({ type: 'enemy_death', timestamp: Date.now() });
      this.playerScore++;
      this.endRound(false);
    } else if (this.roundTimer <= 0) {
      // Time up — draw, or whoever has more health wins
      const enemyWon = this.enemy.stats.health > this.player.stats.health;
      if (enemyWon) this.enemyScore++;
      else this.playerScore++;
      this.endRound(enemyWon);
    }

    // --- Send stats to UI (throttled) ---
    this.statsUpdateCounter++;
    if (this.statsUpdateCounter % 15 === 0) {
      this.sendStats();
    }
  }

  /** Simple bot player for training mode */
  private updateTrainingBot(): void {
    this.trainingBotTimer++;

    // Simple behavior: move toward enemy, attack when close, occasionally defend/dodge
    const dist = distance(this.player.position, this.enemy.position);
    const rand = Math.random();

    const botInput: InputState = {
      up: false, down: false, left: false, right: false,
      attack: false, defend: false, dodge: false,
    };

    if (dist > 80) {
      // Move toward enemy
      const dx = this.enemy.position.x - this.player.position.x;
      const dy = this.enemy.position.y - this.player.position.y;
      if (dx > 10) botInput.right = true;
      else if (dx < -10) botInput.left = true;
      if (dy > 10) botInput.down = true;
      else if (dy < -10) botInput.up = true;
    } else {
      // In range — attack most of the time
      if (rand < 0.5) {
        botInput.attack = true;
      } else if (rand < 0.65) {
        botInput.defend = true;
      } else if (rand < 0.75) {
        botInput.dodge = true;
      } else {
        // Random movement
        const dir = Math.floor(Math.random() * 4);
        if (dir === 0) botInput.up = true;
        else if (dir === 1) botInput.down = true;
        else if (dir === 2) botInput.left = true;
        else botInput.right = true;
      }
    }

    updatePlayer(this.player, botInput, this.arena, this.enemy.position);
  }

  /** Resolve combat: check attacks and apply damage */
  private resolveCombat(): void {
    // Player attacks enemy
    if (checkPlayerAttack(this.player, this.enemy.position, this.enemy.radius)) {
      const dmg = damageEnemy(this.enemy, ATTACK_DAMAGE);
      if (dmg > 0) {
        this.frameEvents.push({ type: 'player_hit', timestamp: Date.now() });
        this.particles.push(...createHitParticles(
          this.enemy.position.x, this.enemy.position.y, '#ff3355', 10
        ));

        // Check if enemy defended
        if (this.enemy.stats.isDefending) {
          this.frameEvents.push({ type: 'enemy_defend_success', timestamp: Date.now() });
        }
      } else if (this.enemy.stats.invincibleFrames > 0) {
        // Enemy dodged it
        this.frameEvents.push({ type: 'enemy_dodge_success', timestamp: Date.now() });
      }
    }

    // Enemy attacks player
    if (checkEnemyAttack(this.enemy, this.player.position, this.player.radius)) {
      const dmg = damagePlayer(this.player, ENEMY_ATTACK_DAMAGE);
      if (dmg > 0) {
        this.frameEvents.push({ type: 'enemy_hit', timestamp: Date.now() });
        this.particles.push(...createHitParticles(
          this.player.position.x, this.player.position.y, '#00ff88', 10
        ));
      }
    } else if (this.enemy.stats.isAttacking) {
      // Enemy attacked but missed (out of range)
      this.frameEvents.push({ type: 'attack_miss', timestamp: Date.now() });
    }
  }

  /** Create a game snapshot for the AI */
  private createSnapshot(): GameSnapshot {
    const dist = distance(this.player.position, this.enemy.position);
    const relDir = getRelativeDirection(this.enemy.position, this.player.position);

    return {
      playerPosition: { ...this.player.position },
      enemyPosition: { ...this.enemy.position },
      playerHealth: this.player.stats.health,
      enemyHealth: this.enemy.stats.health,
      playerMaxHealth: this.player.stats.maxHealth,
      enemyMaxHealth: this.enemy.stats.maxHealth,
      playerAction: getPlayerActionCategory(this.player),
      playerVelocity: { ...this.player.velocity },
      enemyVelocity: { ...this.enemy.velocity },
      distance: dist,
      relativeDirection: relDir as any,
      playerAttackCooldown: this.player.stats.attackCooldown,
      enemyAttackCooldown: this.enemy.stats.attackCooldown,
      arenaWidth: this.arena.width,
      arenaHeight: this.arena.height,
      elapsedTime: this.config.roundDuration - this.roundTimer,
    };
  }

  /** End the current round */
  private endRound(enemyWon: boolean): void {
    const snapshot = this.createSnapshot();
    this.ai.onEpisodeEnd(snapshot, this.frameEvents, enemyWon);

    const result: RoundResult = {
      roundNumber: this.roundNumber,
      winner: enemyWon ? 'enemy' : 'player',
      playerHealthRemaining: this.player.stats.health,
      enemyHealthRemaining: this.enemy.stats.health,
      totalReward: this.ai.rewardHistory[this.ai.rewardHistory.length - 1] || 0,
      duration: this.config.roundDuration - this.roundTimer,
      epsilon: this.ai.getEpsilon(),
      decisionsCount: this.ai.explorationCount + this.ai.exploitationCount,
      explorationCount: this.ai.explorationCount,
      exploitationCount: this.ai.exploitationCount,
    };

    this.callbacks.onRoundEnd(result);
    this.sendStats();

    this.gameState = 'round_over';
    this.callbacks.onGameStateChange('round_over');
    this.roundOverTimer = this.config.mode === 'training' ? 10 : this.ROUND_OVER_DELAY;
    this.roundNumber++;
  }

  /** Reset for a new round */
  private resetRound(): void {
    const playerSpawn = getPlayerSpawn(this.arena);
    const enemySpawn = getEnemySpawn(this.arena);
    this.player = createPlayer(playerSpawn);
    this.enemy = createEnemy(enemySpawn);
    this.roundTimer = this.config.roundDuration;
    this.particles = [];
    this.frameEvents = [];
  }

  /** Render current frame */
  private render(): void {
    if (!this.ctx || !this.canvas) return;
    renderFrame(
      this.ctx, this.canvas,
      this.player, this.enemy, this.arena,
      this.particles, this.gameState,
      this.roundNumber, Math.max(0, this.roundTimer),
      this.playerScore, this.enemyScore,
    );
  }

  /** Send AI stats to React UI */
  private sendStats(): void {
    const stats: AIStatsSnapshot = {
      episodeNumber: this.ai.episodeNumber,
      totalReward: this.ai.episodeReward,
      currentEpsilon: this.ai.getEpsilon(),
      learningRate: this.ai.getLearningRate(),
      discountFactor: this.ai.getDiscountFactor(),
      qTableSize: this.ai.getQTableSize(),
      playerStyle: this.ai.getPlayerStyle(),
      playerActionDistribution: this.ai.getPlayerActionDistribution(),
      currentQValues: this.ai.getCurrentQValues(),
      winRate: this.ai.getWinRate(),
      avgReward: this.ai.getAvgReward(),
      rewardHistory: this.ai.rewardHistory,
      epsilonHistory: this.ai.epsilonHistory,
      winHistory: this.ai.winHistory,
    };
    this.callbacks.onStatsUpdate(stats);

    // Send latest decision
    const lastDecisions = this.ai.getLastDecisions(1);
    if (lastDecisions.length > 0) {
      this.callbacks.onDecision(lastDecisions[0]);
    }
  }

  // --- Public API for React ---

  getAIController(): AIController {
    return this.ai;
  }

  /** Save AI model to localStorage */
  saveModel(): void {
    try {
      const data = this.ai.exportModel();
      localStorage.setItem('ai-arena-model', data);
      localStorage.setItem('ai-arena-scores', JSON.stringify({
        playerScore: this.playerScore,
        enemyScore: this.enemyScore,
        roundNumber: this.roundNumber,
      }));
    } catch (e) {
      console.error('Failed to save model:', e);
    }
  }

  /** Load AI model from localStorage */
  loadModel(): boolean {
    try {
      const data = localStorage.getItem('ai-arena-model');
      if (!data) return false;
      this.ai.importModel(data);

      const scores = localStorage.getItem('ai-arena-scores');
      if (scores) {
        const parsed = JSON.parse(scores);
        this.playerScore = parsed.playerScore || 0;
        this.enemyScore = parsed.enemyScore || 0;
        this.roundNumber = parsed.roundNumber || 1;
      }

      this.sendStats();
      return true;
    } catch (e) {
      console.error('Failed to load model:', e);
      return false;
    }
  }

  /** Reset all training data */
  resetTraining(): void {
    this.ai.resetTraining();
    this.playerScore = 0;
    this.enemyScore = 0;
    this.roundNumber = 1;
    this.resetRound();
    this.sendStats();
  }

  /** Export model as downloadable JSON */
  exportModelAsFile(): void {
    const data = this.ai.exportModel();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ai-arena-model-ep${this.ai.episodeNumber}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  /** Import model from file */
  importModelFromFile(file: File): Promise<void> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          this.ai.importModel(reader.result as string);
          this.sendStats();
          resolve();
        } catch (e) {
          reject(e);
        }
      };
      reader.onerror = reject;
      reader.readAsText(file);
    });
  }

  /** Update hyperparameters */
  setLearningRate(value: number): void {
    this.ai.setLearningRate(value);
  }

  setDiscountFactor(value: number): void {
    this.ai.setDiscountFactor(value);
  }

  setEpsilon(value: number): void {
    this.ai.setEpsilon(value);
  }

  /** Get current scores */
  getScores() {
    return { playerScore: this.playerScore, enemyScore: this.enemyScore };
  }

  /** Get round number */
  getRoundNumber(): number {
    return this.roundNumber;
  }
}
