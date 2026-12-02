export type MemoryCellOwner = 'neutral' | 'player' | 'bot1' | 'bot2' | 'bot3';

export interface GridPoint {
  readonly col: number;
  readonly row: number;
}

export interface TerritoryCaptureResult {
  readonly nextGrid: MemoryCellOwner[][];
  readonly capturedFromTrail: number;
  readonly capturedEnclosed: number;
  readonly totalNewCells: number;
  readonly newlyCapturedCoords: readonly GridPoint[];
}

/**
 * Bridges diagonal or multi-cell step jumps into strictly 4-connected (orthogonal) grid steps
 * so closed Paper.io loops never leak flood-fill through diagonal corners.
 */
export function bridgeTrailStep(from: GridPoint, to: GridPoint): readonly GridPoint[] {
  const steps: GridPoint[] = [];
  let curCol = from.col;
  let curRow = from.row;

  while (curCol !== to.col || curRow !== to.row) {
    const dc = to.col - curCol;
    const dr = to.row - curRow;
    if (Math.abs(dc) >= Math.abs(dr)) {
      curCol += Math.sign(dc);
    } else {
      curRow += Math.sign(dr);
    }
    steps.push({ col: curCol, row: curRow });
  }
  return steps;
}

/**
 * Pure Paper.io-style flood-fill territory capture:
 * 1. Converts all cells belonging to `trailCoords` into `owner`.
 * 2. Runs a 4-way BFS from outside the grid boundary through every cell NOT owned by `owner`.
 * 3. Any cell unreachable from the exterior is strictly enclosed by `owner` and captured immediately.
 * 4. `newlyCapturedCoords` contains STRICTLY the cells whose ownership changed to `owner` during THIS capture.
 */
export function captureEnclosedTerritory(
  grid: readonly (readonly MemoryCellOwner[])[],
  trailCoords: readonly GridPoint[],
  owner: Exclude<MemoryCellOwner, 'neutral'>
): TerritoryCaptureResult {
  const rows = grid.length;
  const cols = rows > 0 ? grid[0].length : 0;
  const nextGrid: MemoryCellOwner[][] = grid.map((row) => [...row]);
  const newlyCapturedCoords: GridPoint[] = [];

  let capturedFromTrail = 0;
  for (const pt of trailCoords) {
    if (pt.row >= 0 && pt.row < rows && pt.col >= 0 && pt.col < cols) {
      if (nextGrid[pt.row][pt.col] !== owner) {
        nextGrid[pt.row][pt.col] = owner;
        capturedFromTrail += 1;
        newlyCapturedCoords.push({ col: pt.col, row: pt.row });
      }
    }
  }

  // BFS from all exterior border cells that are not owned by `owner`
  const reachable = new Uint8Array(rows * cols);
  const queue: number[] = [];

  const enqueue = (r: number, c: number) => {
    if (r < 0 || r >= rows || c < 0 || c >= cols) return;
    const idx = r * cols + c;
    if (reachable[idx] === 1 || nextGrid[r][c] === owner) return;
    reachable[idx] = 1;
    queue.push(idx);
  };

  for (let c = 0; c < cols; c += 1) {
    enqueue(0, c);
    enqueue(rows - 1, c);
  }
  for (let r = 0; r < rows; r += 1) {
    enqueue(r, 0);
    enqueue(r, cols - 1);
  }

  let head = 0;
  while (head < queue.length) {
    const idx = queue[head];
    head += 1;
    const c = idx % cols;
    const r = (idx - c) / cols;
    enqueue(r - 1, c);
    enqueue(r + 1, c);
    enqueue(r, c - 1);
    enqueue(r, c + 1);
  }

  // Any unreached cell is strictly enclosed inside the closed loop -> capture it!
  let capturedEnclosed = 0;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (nextGrid[r][c] !== owner && reachable[r * cols + c] === 0) {
        nextGrid[r][c] = owner;
        capturedEnclosed += 1;
        newlyCapturedCoords.push({ col: c, row: r });
      }
    }
  }

  return {
    nextGrid,
    capturedFromTrail,
    capturedEnclosed,
    totalNewCells: capturedFromTrail + capturedEnclosed,
    newlyCapturedCoords,
  };
}

export function countCellsOwnedBy(
  grid: readonly (readonly MemoryCellOwner[])[],
  owner: MemoryCellOwner
): number {
  let count = 0;
  for (const row of grid) {
    for (const cell of row) {
      if (cell === owner) {
        count += 1;
      }
    }
  }
  return count;
}

/**
 * Pure Trail-Race elimination rule (Corrida de Corte à Base):
 * A bot is ONLY eliminated when the player:
 * 1. Crossed that bot's active open trail (`wasTrailCrossed === true`), AND
 * 2. Completed entering their own territory BEFORE the bot returned to its own territory
 *    (i.e. `botTrail.length > 0` at the moment the player enters their territory).
 *
 * Explicitly does NOT eliminate bots via unrelated loop captures, enclosing a bot's body/base
 * without crossing its trail, or touching a bot's trail without returning to base first.
 */
export function evaluateTrailRaceElimination(
  wasTrailCrossed: boolean,
  botTrail: readonly GridPoint[]
): { readonly eliminated: boolean; readonly reason: string } {
  if (wasTrailCrossed && botTrail.length > 0) {
    return { eliminated: true, reason: 'CORTE CONFIRMADO NA BASE!' };
  }
  return { eliminated: false, reason: '' };
}

/**
 * Legacy helper kept strictly aligned with the Trail-Race rule:
 * closing a loop alone NEVER eliminates a bot unless its trail was crossed first
 * and it has not yet returned to its own territory.
 */
export function evaluateBotEliminationAfterCapture(
  _capture: TerritoryCaptureResult,
  _botId: Exclude<MemoryCellOwner, 'neutral' | 'player'>,
  _botCell: GridPoint | null,
  botTrail: readonly GridPoint[],
  wasTrailCrossed = false
): { readonly eliminated: boolean; readonly reason: string } {
  return evaluateTrailRaceElimination(wasTrailCrossed, botTrail);
}
