import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  bridgeTrailStep,
  captureEnclosedTerritory,
  evaluateBotEliminationAfterCapture,
  evaluateTrailRaceElimination,
  MemoryCellOwner,
} from '../../src/app/domain/pure/memory-grid.pure';

function makeGrid(rows: number, cols: number): MemoryCellOwner[][] {
  return Array.from({ length: rows }, () => Array.from({ length: cols }, () => 'neutral' as const));
}

describe('MEMORY.IO Pure Flood-Fill & Elimination Rules', () => {
  it('captura toda a área interna ao fechar um laço ao redor de células neutras e de bots', () => {
    const grid = makeGrid(6, 6);
    grid[1][1] = 'player';
    grid[2][1] = 'player';
    grid[3][1] = 'player';
    grid[4][1] = 'player';
    grid[2][2] = 'bot1';
    grid[3][3] = 'bot2';

    const trail = [
      { row: 1, col: 2 },
      { row: 1, col: 3 },
      { row: 1, col: 4 },
      { row: 2, col: 4 },
      { row: 3, col: 4 },
      { row: 4, col: 4 },
      { row: 4, col: 3 },
      { row: 4, col: 2 },
    ];

    const result = captureEnclosedTerritory(grid, trail, 'player');

    assert.equal(result.capturedFromTrail, 8);
    assert.equal(result.capturedEnclosed, 4);
    assert.equal(result.totalNewCells, 12);
    assert.equal(result.nextGrid[2][2], 'player');
    assert.equal(result.nextGrid[3][3], 'player');
    assert.equal(result.nextGrid[0][0], 'neutral');
    assert.equal(result.nextGrid[5][5], 'neutral');
  });

  it('NÃO elimina um bot invadindo território pré-existente quando o jogador fecha laço no lado oposto', () => {
    const grid = makeGrid(7, 9);
    // Pre-existing player territory in the middle (cols 3..5, rows 2..4)
    for (let r = 2; r <= 4; r += 1) {
      for (let c = 3; c <= 5; c += 1) {
        grid[r][c] = 'player';
      }
    }
    // Bot1 base on the far left (col 0, rows 2..3)
    grid[2][0] = 'bot1';
    grid[3][0] = 'bot1';

    // Bot1 is actively invading pre-existing player territory at (col 3, row 3) with trail on left
    const botCell = { col: 3, row: 3 };
    const botTrail = [
      { col: 1, row: 3 },
      { col: 2, row: 3 },
      { col: 3, row: 3 },
    ];

    // Player walks out on the OPPOSITE side (right, col 6) and steps back into green territory
    const oppositeTrail = [
      { col: 6, row: 2 },
      { col: 6, row: 3 },
    ];

    const capture = captureEnclosedTerritory(grid, oppositeTrail, 'player');
    const verdict = evaluateBotEliminationAfterCapture(capture, 'bot1', botCell, botTrail);

    assert.equal(verdict.eliminated, false);
  });

  it('SÓ elimina o bot se o jogador passou pelo traçado dele E voltou à base antes do bot voltar à dele', () => {
    // Player crossed bot's trail and returned to green base while bot STILL has open trail -> KILL!
    const killVerdict = evaluateTrailRaceElimination(true, [
      { col: 5, row: 3 },
      { col: 6, row: 3 },
    ]);
    assert.equal(killVerdict.eliminated, true);
    assert.equal(killVerdict.reason, 'CORTE CONFIRMADO NA BASE!');

    // Bot returned to its own base BEFORE player returned (botTrail became empty) -> SURVIVES!
    const escapedVerdict = evaluateTrailRaceElimination(true, []);
    assert.equal(escapedVerdict.eliminated, false);

    // Player did NOT cross bot's trail -> SURVIVES even if bot has an open trail!
    const uncrossedVerdict = evaluateTrailRaceElimination(false, [{ col: 5, row: 3 }]);
    assert.equal(uncrossedVerdict.eliminated, false);
  });

  it('NÃO elimina um bot apenas ao fechar laço ao redor dele ou da base sem cruzar seu traçado', () => {
    const grid = makeGrid(6, 6);
    grid[1][1] = 'player';
    grid[2][1] = 'player';
    grid[3][1] = 'player';
    grid[4][1] = 'player';
    grid[2][2] = 'bot1';

    const trail = [
      { row: 1, col: 2 },
      { row: 1, col: 3 },
      { row: 2, col: 3 },
      { row: 3, col: 3 },
      { row: 3, col: 2 },
    ];
    const capture = captureEnclosedTerritory(grid, trail, 'player');
    const verdict = evaluateBotEliminationAfterCapture(capture, 'bot1', { col: 2, row: 2 }, [], false);

    assert.equal(verdict.eliminated, false);
  });

  it('conecta movimentos diagonais em passos ortogonais sem vazamento de laço', () => {
    const steps = bridgeTrailStep({ col: 2, row: 2 }, { col: 3, row: 3 });
    assert.equal(steps.length, 2);
    assert.deepEqual(steps[steps.length - 1], { col: 3, row: 3 });
  });

  it('não captura o exterior quando o laço não fecha completamente uma região', () => {
    const grid = makeGrid(5, 5);
    grid[2][0] = 'player';
    const openTrail = [
      { row: 2, col: 1 },
      { row: 2, col: 2 },
    ];

    const result = captureEnclosedTerritory(grid, openTrail, 'player');

    assert.equal(result.capturedFromTrail, 2);
    assert.equal(result.capturedEnclosed, 0);
    assert.equal(result.nextGrid[0][0], 'neutral');
    assert.equal(result.nextGrid[4][4], 'neutral');
  });
});
