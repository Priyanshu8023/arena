// ============================================================================
// Arena — Defines the game arena dimensions and barriers
// ============================================================================

import { ArenaConfig, Barrier } from './types';

/** Default arena with some tactical barriers */
export function createDefaultArena(): ArenaConfig {
  const width = 800;
  const height = 600;

  // Tactical barriers placed around the arena for cover
  const barriers: Barrier[] = [
    // Center cross barriers
    { x: 370, y: 260, width: 60, height: 12 },
    { x: 394, y: 235, width: 12, height: 60 },
    // Corner cover (top-left)
    { x: 120, y: 100, width: 50, height: 12 },
    { x: 120, y: 100, width: 12, height: 50 },
    // Corner cover (top-right)
    { x: 630, y: 100, width: 50, height: 12 },
    { x: 668, y: 100, width: 12, height: 50 },
    // Corner cover (bottom-left)
    { x: 120, y: 488, width: 50, height: 12 },
    { x: 120, y: 450, width: 12, height: 50 },
    // Corner cover (bottom-right)
    { x: 630, y: 488, width: 50, height: 12 },
    { x: 668, y: 450, width: 12, height: 50 },
  ];

  return { width, height, barriers };
}

/** Get the player spawn position (bottom-left quadrant) */
export function getPlayerSpawn(arena: ArenaConfig) {
  return { x: arena.width * 0.2, y: arena.height * 0.8 };
}

/** Get the enemy spawn position (top-right quadrant) */
export function getEnemySpawn(arena: ArenaConfig) {
  return { x: arena.width * 0.8, y: arena.height * 0.2 };
}
