import { GridPoint, MemoryCellOwner } from './memory-grid.pure';

export type BotId = Exclude<MemoryCellOwner, 'neutral' | 'player'>;
export type BotPersonality = 'raider' | 'expander' | 'hunter';
export type BotIntent = 'evade-bank' | 'hunt-player-trail' | 'hunt-rival-trail' | 'loop-expand' | 'return-home';

export interface BotAiInput {
  readonly botId: BotId;
  readonly personality: BotPersonality;
  readonly botCell: GridPoint;
  readonly botTrail: readonly GridPoint[];
  readonly playerCell: GridPoint | null;
  readonly playerTrail: readonly GridPoint[];
  readonly rivalTrails: readonly { readonly id: BotId; readonly trail: readonly GridPoint[] }[];
  readonly grid: readonly (readonly MemoryCellOwner[])[];
  readonly existingWaypoints: readonly GridPoint[];
  readonly isTrailCrossedByPlayer?: boolean;
  readonly hasCrossedPlayerTrail?: boolean;
}

export interface BotAiDecision {
  readonly intent: BotIntent;
  readonly targetCell: GridPoint;
  readonly waypoints: readonly GridPoint[];
}

const PERSONALITY_CONFIG: Record<
  BotPersonality,
  {
    readonly maxSafeTrail: number;
    readonly evadePlayerDist: number;
    readonly huntPlayerRange: number;
    readonly loopOutDist: number;
    readonly loopSideDist: number;
  }
> = {
  raider: {
    maxSafeTrail: 9,
    evadePlayerDist: 3.4,
    huntPlayerRange: 6.0,
    loopOutDist: 3,
    loopSideDist: 3,
  },
  expander: {
    maxSafeTrail: 12,
    evadePlayerDist: 3.8,
    huntPlayerRange: 4.5,
    loopOutDist: 4,
    loopSideDist: 4,
  },
  hunter: {
    maxSafeTrail: 7,
    evadePlayerDist: 3.2,
    huntPlayerRange: 8.5,
    loopOutDist: 2,
    loopSideDist: 3,
  },
};

function dist(a: GridPoint, b: GridPoint): number {
  return Math.hypot(a.col - b.col, a.row - b.row);
}

function clampCell(col: number, row: number, cols: number, rows: number): GridPoint {
  return {
    col: Math.max(0, Math.min(cols - 1, col)),
    row: Math.max(0, Math.min(rows - 1, row)),
  };
}

/**
 * Finds the safest owned territory cell to return to (minimizing bot distance while avoiding the player).
 */
export function findBestReturnCell(
  grid: readonly (readonly MemoryCellOwner[])[],
  botId: BotId,
  botCell: GridPoint,
  playerCell: GridPoint | null
): GridPoint {
  let best: GridPoint = botCell;
  let bestScore = Number.POSITIVE_INFINITY;

  for (let r = 0; r < grid.length; r += 1) {
    const row = grid[r];
    for (let c = 0; c < row.length; c += 1) {
      if (row[c] !== botId) continue;
      const pt = { col: c, row: r };
      const dBot = dist(botCell, pt);
      const dPlayer = playerCell ? dist(playerCell, pt) : 10;
      // Prefer nearby home cells, penalizing cells right next to the player
      const score = dBot - Math.min(4, dPlayer) * 0.45;
      if (score < bestScore) {
        bestScore = score;
        best = pt;
      }
    }
  }
  return best;
}

/**
 * Plans a smart 3-waypoint rectangular Paper.io loop starting from `botCell`:
 * 1) Push outward toward high-value territory (neutral/player) away from walls and player danger.
 * 2) Sweep perpendicularly to enclose a real multi-cell interior.
 * 3) Return directly into owned territory to trigger flood-fill capture!
 */
export function planSmartLoopWaypoints(
  grid: readonly (readonly MemoryCellOwner[])[],
  botId: BotId,
  personality: BotPersonality,
  botCell: GridPoint,
  playerCell: GridPoint | null
): readonly GridPoint[] {
  const rows = grid.length;
  const cols = rows > 0 ? grid[0].length : 0;
  const cfg = PERSONALITY_CONFIG[personality];

  const cardinals: readonly GridPoint[] = [
    { col: -1, row: 0 },
    { col: 1, row: 0 },
    { col: 0, row: -1 },
    { col: 0, row: 1 },
  ];

  let bestWaypoints: GridPoint[] | null = null;
  let bestScore = Number.NEGATIVE_INFINITY;

  for (const outDir of cardinals) {
    const p1 = clampCell(
      botCell.col + outDir.col * cfg.loopOutDist,
      botCell.row + outDir.row * cfg.loopOutDist,
      cols,
      rows
    );
    if (p1.col === botCell.col && p1.row === botCell.row) continue;

    // Two perpendicular sweep choices for each outward direction
    const perps: readonly GridPoint[] =
      outDir.col !== 0
        ? [
            { col: 0, row: -1 },
            { col: 0, row: 1 },
          ]
        : [
            { col: -1, row: 0 },
            { col: 1, row: 0 },
          ];

    for (const sideDir of perps) {
      const p2 = clampCell(
        p1.col + sideDir.col * cfg.loopSideDist,
        p1.row + sideDir.row * cfg.loopSideDist,
        cols,
        rows
      );
      if (p2.col === p1.col && p2.row === p1.row) continue;

      const returnPt = findBestReturnCell(grid, botId, p2, playerCell);

      // Score candidate rectangle by potential capture value & safety from player
      const minC = Math.min(botCell.col, p1.col, p2.col);
      const maxC = Math.max(botCell.col, p1.col, p2.col);
      const minR = Math.min(botCell.row, p1.row, p2.row);
      const maxR = Math.max(botCell.row, p1.row, p2.row);

      let value = 0;
      for (let r = minR; r <= maxR; r += 1) {
        for (let c = minC; c <= maxC; c += 1) {
          const owner = grid[r][c];
          if (owner === 'neutral') value += 2.2;
          else if (owner === 'player') value += personality === 'raider' ? 3.8 : 2.6;
          else if (owner !== botId) value += 2.8;
        }
      }

      // Avoid expanding straight into the player's body
      if (playerCell) {
        const dP1 = dist(p1, playerCell);
        const dP2 = dist(p2, playerCell);
        if (Math.min(dP1, dP2) < 2.8) {
          value -= 16;
        }
      }

      if (value > bestScore) {
        bestScore = value;
        bestWaypoints = [p1, p2, returnPt];
      }
    }
  }

  return bestWaypoints ?? [findBestReturnCell(grid, botId, botCell, playerCell)];
}

/**
 * Pure tactical AI brain for MEMORY.IO bots:
 * Priority 1: Self-preservation (evade & bank loop if player threatens open trail or trail is long).
 * Priority 2: Opportunistic hunt (intercept player's open cyan trail within strike range).
 * Priority 3: Rival trail interception (slice adjacent enemy bot trail).
 * Priority 4: Execute / plan structured rectangular Paper.io loops to conquer large RAM blocks.
 */
export function decideBotAction(input: BotAiInput): BotAiDecision {
  const cfg = PERSONALITY_CONFIG[input.personality];
  const { botId, botCell, botTrail, playerCell, playerTrail, rivalTrails, grid } = input;

  // 0. URGENT RACE TO BASE: If player crossed our trail OR we crossed player's trail, sprint straight home!
  if ((input.isTrailCrossedByPlayer && botTrail.length > 0) || input.hasCrossedPlayerTrail) {
    const home = findBestReturnCell(grid, botId, botCell, playerCell);
    return {
      intent: 'evade-bank',
      targetCell: home,
      waypoints: [home],
    };
  }

  // 1. SELF-PRESERVATION: If carrying an open trail and threatened (or long trail), rush home to bank it!
  if (botTrail.length > 0) {
    let playerThreatensTrail = false;
    if (playerCell) {
      for (const pt of botTrail) {
        if (dist(playerCell, pt) <= cfg.evadePlayerDist) {
          playerThreatensTrail = true;
          break;
        }
      }
    }

    if (playerThreatensTrail || botTrail.length >= cfg.maxSafeTrail) {
      const home = findBestReturnCell(grid, botId, botCell, playerCell);
      return {
        intent: playerThreatensTrail ? 'evade-bank' : 'return-home',
        targetCell: home,
        waypoints: [home],
      };
    }
  }

  // 2. OPPORTUNISTIC HUNT: Slice the player's open cyan trail if within strike range & bot isn't overextended!
  if (playerTrail.length >= 2 && botTrail.length <= Math.max(4, cfg.maxSafeTrail - 3)) {
    let nearestTrailPt: GridPoint | null = null;
    let nearestDist = Number.POSITIVE_INFINITY;
    for (const pt of playerTrail) {
      const d = dist(botCell, pt);
      if (d < nearestDist) {
        nearestDist = d;
        nearestTrailPt = pt;
      }
    }
    if (nearestTrailPt && nearestDist <= cfg.huntPlayerRange) {
      return {
        intent: 'hunt-player-trail',
        targetCell: nearestTrailPt,
        waypoints: [nearestTrailPt],
      };
    }
  }

  // 3. RIVAL TRAIL INTERCEPTION: Slice a neighboring rival bot's open trail if very close!
  if (botTrail.length <= 4) {
    let bestRivalPt: GridPoint | null = null;
    let bestRivalDist = 3.8;
    for (const rival of rivalTrails) {
      if (rival.id === botId || rival.trail.length === 0) continue;
      for (const pt of rival.trail) {
        const d = dist(botCell, pt);
        if (d < bestRivalDist) {
          bestRivalDist = d;
          bestRivalPt = pt;
        }
      }
    }
    if (bestRivalPt) {
      return {
        intent: 'hunt-rival-trail',
        targetCell: bestRivalPt,
        waypoints: [bestRivalPt],
      };
    }
  }

  // 4. STRUCTURED PAPER.IO LOOP EXPANSION
  const remaining = input.existingWaypoints.filter((wp) => dist(botCell, wp) > 0.85);
  if (remaining.length > 0) {
    return {
      intent: 'loop-expand',
      targetCell: remaining[0],
      waypoints: remaining,
    };
  }

  const nextLoop = planSmartLoopWaypoints(grid, botId, input.personality, botCell, playerCell);
  return {
    intent: 'loop-expand',
    targetCell: nextLoop[0],
    waypoints: nextLoop,
  };
}
