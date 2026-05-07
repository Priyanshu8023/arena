// ============================================================================
// Renderer — Canvas rendering with neon cyberpunk effects
// Draws the arena, entities, particles, health bars, and HUD
// ============================================================================

import { ArenaConfig, Particle, GameState, Vector2 } from './types';
import { Player } from './Player';
import { Enemy } from './Enemy';

/** Render the entire game frame */
export function renderFrame(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  player: Player,
  enemy: Enemy,
  arena: ArenaConfig,
  particles: Particle[],
  gameState: GameState,
  roundNumber: number,
  timer: number,
  playerScore: number,
  enemyScore: number,
): void {
  const w = canvas.width;
  const h = canvas.height;

  // Clear
  ctx.fillStyle = '#06060f';
  ctx.fillRect(0, 0, w, h);

  // Scale to fit arena into canvas
  const scaleX = w / arena.width;
  const scaleY = h / arena.height;
  ctx.save();
  ctx.scale(scaleX, scaleY);

  // Draw arena floor grid
  drawGrid(ctx, arena);

  // Draw barriers
  drawBarriers(ctx, arena);

  // Draw particles (behind entities)
  drawParticles(ctx, particles);

  // Draw attack effects
  if (player.stats.isAttacking || player.attackTimer > 0) {
    drawAttackArc(ctx, player.position, player.facingDirection, '#00ff88', 55 + player.radius);
  }
  if (enemy.stats.isAttacking || enemy.attackTimer > 0) {
    drawAttackArc(ctx, enemy.position, enemy.facingDirection, '#ff3355', 55 + enemy.radius);
  }

  // Draw defend shields
  if (player.stats.isDefending) {
    drawShield(ctx, player.position, player.radius, '#00ff88');
  }
  if (enemy.stats.isDefending) {
    drawShield(ctx, enemy.position, enemy.radius, '#ff3355');
  }

  // Draw entities
  drawEntity(ctx, player, '#00ff88', '#00ff8866');
  drawEntity(ctx, enemy, '#ff3355', '#ff335566');

  // Draw dodge trail
  if (player.stats.isDodging) {
    drawDodgeTrail(ctx, player.position, player.radius, '#00ff88');
  }
  if (enemy.stats.isDodging) {
    drawDodgeTrail(ctx, enemy.position, enemy.radius, '#ff3355');
  }

  // Draw health bars above entities
  drawHealthBar(ctx, player.position, player.radius, player.stats.health, player.stats.maxHealth, '#00ff88');
  drawHealthBar(ctx, enemy.position, enemy.radius, enemy.stats.health, enemy.stats.maxHealth, '#ff3355');

  // Draw stamina bars
  drawStaminaBar(ctx, player.position, player.radius, player.stats.stamina, player.stats.maxStamina);
  drawStaminaBar(ctx, enemy.position, enemy.radius, enemy.stats.stamina, enemy.stats.maxStamina, true);

  // Draw enemy decision label
  drawDecisionLabel(ctx, enemy);

  // Draw player label
  drawLabel(ctx, player.position, player.radius, 'YOU', '#00ff88');

  ctx.restore();

  // Draw HUD (not scaled)
  drawHUD(ctx, w, h, roundNumber, timer, playerScore, enemyScore);

  // Draw overlay states
  if (gameState === 'menu') {
    drawOverlay(ctx, w, h, 'ADAPTIVE AI ENEMY ARENA', 'Press ENTER to start', '#00f0ff');
  } else if (gameState === 'paused') {
    drawOverlay(ctx, w, h, 'PAUSED', 'Press ESC to resume', '#ffe600');
  } else if (gameState === 'round_over') {
    drawOverlay(ctx, w, h, 'ROUND OVER', 'Next round starting...', '#ff00aa');
  }
}

function drawGrid(ctx: CanvasRenderingContext2D, arena: ArenaConfig) {
  const gridSize = 40;
  ctx.strokeStyle = '#0f0f2a';
  ctx.lineWidth = 0.5;

  for (let x = 0; x <= arena.width; x += gridSize) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, arena.height);
    ctx.stroke();
  }
  for (let y = 0; y <= arena.height; y += gridSize) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(arena.width, y);
    ctx.stroke();
  }

  // Arena border glow
  ctx.strokeStyle = '#00f0ff22';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, arena.width - 2, arena.height - 2);
  ctx.strokeStyle = '#00f0ff11';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, arena.width - 6, arena.height - 6);
}

function drawBarriers(ctx: CanvasRenderingContext2D, arena: ArenaConfig) {
  for (const b of arena.barriers) {
    // Barrier body
    ctx.fillStyle = '#1a1a3e';
    ctx.fillRect(b.x, b.y, b.width, b.height);

    // Barrier glow edge
    ctx.strokeStyle = '#3333aa44';
    ctx.lineWidth = 1;
    ctx.strokeRect(b.x, b.y, b.width, b.height);

    // Top highlight
    ctx.fillStyle = '#4444cc22';
    ctx.fillRect(b.x, b.y, b.width, 2);
  }
}

function drawEntity(ctx: CanvasRenderingContext2D, entity: { position: Vector2; radius: number }, color: string, glow: string) {
  const { position, radius } = entity;

  // Outer glow
  ctx.beginPath();
  ctx.arc(position.x, position.y, radius + 8, 0, Math.PI * 2);
  ctx.fillStyle = glow.replace('66', '15');
  ctx.fill();

  // Mid glow
  ctx.beginPath();
  ctx.arc(position.x, position.y, radius + 4, 0, Math.PI * 2);
  ctx.fillStyle = glow.replace('66', '25');
  ctx.fill();

  // Main body
  ctx.beginPath();
  ctx.arc(position.x, position.y, radius, 0, Math.PI * 2);
  const gradient = ctx.createRadialGradient(
    position.x - radius * 0.3, position.y - radius * 0.3, 0,
    position.x, position.y, radius
  );
  gradient.addColorStop(0, lightenColor(color, 40));
  gradient.addColorStop(0.7, color);
  gradient.addColorStop(1, darkenColor(color, 30));
  ctx.fillStyle = gradient;
  ctx.fill();

  // Border
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Inner highlight
  ctx.beginPath();
  ctx.arc(position.x - radius * 0.25, position.y - radius * 0.25, radius * 0.3, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fill();
}

function drawHealthBar(
  ctx: CanvasRenderingContext2D,
  pos: Vector2,
  radius: number,
  health: number,
  maxHealth: number,
  color: string
) {
  const barWidth = 40;
  const barHeight = 4;
  const x = pos.x - barWidth / 2;
  const y = pos.y - radius - 16;
  const fill = (health / maxHealth) * barWidth;

  // Background
  ctx.fillStyle = '#0a0a1a';
  ctx.fillRect(x - 1, y - 1, barWidth + 2, barHeight + 2);

  // Health fill
  const healthColor = health / maxHealth > 0.5 ? color : (health / maxHealth > 0.25 ? '#ffe600' : '#ff3355');
  ctx.fillStyle = healthColor;
  ctx.fillRect(x, y, fill, barHeight);

  // Border
  ctx.strokeStyle = color + '66';
  ctx.lineWidth = 0.5;
  ctx.strokeRect(x - 1, y - 1, barWidth + 2, barHeight + 2);
}

function drawStaminaBar(
  ctx: CanvasRenderingContext2D,
  pos: Vector2,
  radius: number,
  stamina: number,
  maxStamina: number,
  isEnemy: boolean = false
) {
  const barWidth = 30;
  const barHeight = 2.5;
  const x = pos.x - barWidth / 2;
  const y = pos.y - radius - 10;
  const fill = (stamina / maxStamina) * barWidth;

  ctx.fillStyle = '#0a0a1a';
  ctx.fillRect(x, y, barWidth, barHeight);
  ctx.fillStyle = '#3377ff88';
  ctx.fillRect(x, y, fill, barHeight);
}

function drawAttackArc(
  ctx: CanvasRenderingContext2D,
  pos: Vector2,
  facing: string,
  color: string,
  range: number
) {
  const dirAngles: Record<string, number> = {
    'E': 0, 'SE': Math.PI / 4, 'S': Math.PI / 2, 'SW': 3 * Math.PI / 4,
    'W': Math.PI, 'NW': -3 * Math.PI / 4, 'N': -Math.PI / 2, 'NE': -Math.PI / 4,
  };
  const angle = dirAngles[facing] || 0;
  const spread = Math.PI / 3; // 60-degree arc

  ctx.beginPath();
  ctx.moveTo(pos.x, pos.y);
  ctx.arc(pos.x, pos.y, range, angle - spread / 2, angle + spread / 2);
  ctx.closePath();
  ctx.fillStyle = color.slice(0, 7) + '18';
  ctx.fill();
  ctx.strokeStyle = color.slice(0, 7) + '44';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function drawShield(ctx: CanvasRenderingContext2D, pos: Vector2, radius: number, color: string) {
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, radius + 10, 0, Math.PI * 2);
  ctx.strokeStyle = color.slice(0, 7) + '55';
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 4]);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.beginPath();
  ctx.arc(pos.x, pos.y, radius + 6, 0, Math.PI * 2);
  ctx.fillStyle = color.slice(0, 7) + '0a';
  ctx.fill();
}

function drawDodgeTrail(ctx: CanvasRenderingContext2D, pos: Vector2, radius: number, color: string) {
  for (let i = 1; i <= 3; i++) {
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, radius + i * 3, 0, Math.PI * 2);
    ctx.fillStyle = color.slice(0, 7) + (Math.floor(20 / i)).toString(16).padStart(2, '0');
    ctx.fill();
  }
}

function drawDecisionLabel(ctx: CanvasRenderingContext2D, enemy: Enemy) {
  const label = enemy.decisionLabel;
  ctx.font = '8px "Orbitron", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff335599';
  ctx.fillText(label, enemy.position.x, enemy.position.y + enemy.radius + 20);
}

function drawLabel(ctx: CanvasRenderingContext2D, pos: Vector2, radius: number, text: string, color: string) {
  ctx.font = '7px "Orbitron", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = color + '88';
  ctx.fillText(text, pos.x, pos.y + radius + 20);
}

function drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]) {
  for (const p of particles) {
    const alpha = p.life / p.maxLife;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
    ctx.fillStyle = p.color + Math.floor(alpha * 200).toString(16).padStart(2, '0');
    ctx.fill();
  }
}

function drawHUD(
  ctx: CanvasRenderingContext2D,
  w: number, h: number,
  roundNumber: number,
  timer: number,
  playerScore: number,
  enemyScore: number
) {
  // Top center - round and timer
  ctx.font = '12px "Orbitron", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#00f0ff';
  ctx.fillText(`ROUND ${roundNumber}`, w / 2, 22);

  ctx.font = '16px "JetBrains Mono", monospace';
  ctx.fillStyle = '#ffe600';
  const minutes = Math.floor(timer / 60);
  const seconds = Math.floor(timer % 60);
  ctx.fillText(`${minutes}:${seconds.toString().padStart(2, '0')}`, w / 2, 42);

  // Scores
  ctx.font = '11px "Orbitron", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#00ff88';
  ctx.fillText(`PLAYER: ${playerScore}`, 12, 22);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ff3355';
  ctx.fillText(`AI: ${enemyScore}`, w - 12, 22);

  // Controls hint (bottom)
  ctx.font = '9px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#444466';
  ctx.fillText('WASD: Move  |  SPACE: Attack  |  SHIFT: Defend  |  E: Dodge  |  ESC: Pause', w / 2, h - 10);
}

function drawOverlay(ctx: CanvasRenderingContext2D, w: number, h: number, title: string, subtitle: string, color: string) {
  // Dim background
  ctx.fillStyle = 'rgba(6, 6, 15, 0.8)';
  ctx.fillRect(0, 0, w, h);

  // Title
  ctx.font = '28px "Orbitron", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 20;
  ctx.fillText(title, w / 2, h / 2 - 15);

  // Subtitle
  ctx.font = '12px "JetBrains Mono", monospace';
  ctx.fillStyle = '#8888aa';
  ctx.shadowBlur = 0;
  ctx.fillText(subtitle, w / 2, h / 2 + 15);
}

// --- Color utility helpers ---
function lightenColor(hex: string, percent: number): string {
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.min(255, (num >> 16) + Math.round(2.55 * percent));
  const g = Math.min(255, ((num >> 8) & 0x00FF) + Math.round(2.55 * percent));
  const b = Math.min(255, (num & 0x0000FF) + Math.round(2.55 * percent));
  return `rgb(${r},${g},${b})`;
}

function darkenColor(hex: string, percent: number): string {
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.max(0, (num >> 16) - Math.round(2.55 * percent));
  const g = Math.max(0, ((num >> 8) & 0x00FF) - Math.round(2.55 * percent));
  const b = Math.max(0, (num & 0x0000FF) - Math.round(2.55 * percent));
  return `rgb(${r},${g},${b})`;
}

/** Create hit particles at a position */
export function createHitParticles(x: number, y: number, color: string, count: number = 12): Particle[] {
  const particles: Particle[] = [];
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
    const speed = 1.5 + Math.random() * 3;
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 20 + Math.random() * 15,
      maxLife: 35,
      color: color.slice(0, 7),
      size: 2 + Math.random() * 3,
    });
  }
  return particles;
}

/** Update particles (advance positions, reduce life) */
export function updateParticles(particles: Particle[]): Particle[] {
  return particles
    .map(p => ({
      ...p,
      x: p.x + p.vx,
      y: p.y + p.vy,
      vx: p.vx * 0.95,
      vy: p.vy * 0.95,
      life: p.life - 1,
    }))
    .filter(p => p.life > 0);
}
