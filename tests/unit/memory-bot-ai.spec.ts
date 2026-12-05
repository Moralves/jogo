import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  decideBotAction,
  planSmartLoopWaypoints,
} from '../../src/app/domain/pure/memory-bot-ai.pure';
import { MemoryCellOwner } from '../../src/app/domain/pure/memory-grid.pure';

function makeGrid(rows: number, cols: number): MemoryCellOwner[][] {
  return Array.from({ length: rows }, () => Array.from({ length: cols }, () => 'neutral' as const));
}

describe('MEMORY.IO Smart Tactical Bot AI', () => {
  it('prioriza recuar para a base (evade-bank) quando o jogador ameaça a trilha aberta do bot', () => {
    const grid = makeGrid(13, 24);
    grid[1][21] = 'bot1';
    grid[2][21] = 'bot1';

    const decision = decideBotAction({
      botId: 'bot1',
      personality: 'raider',
      botCell: { col: 17, row: 2 },
      botTrail: [
        { col: 20, row: 2 },
        { col: 19, row: 2 },
        { col: 18, row: 2 },
        { col: 17, row: 2 },
      ],
      playerCell: { col: 18, row: 4 }, // Only 2 cells from bot's open trail!
      playerTrail: [{ col: 16, row: 4 }],
      rivalTrails: [],
      grid,
      existingWaypoints: [{ col: 15, row: 2 }],
    });

    assert.equal(decision.intent, 'evade-bank');
    assert.equal(decision.targetCell.col, 21);
  });

  it('caça a trilha aberta do jogador (hunt-player-trail) quando está ao alcance do ROOTKIT', () => {
    const grid = makeGrid(13, 24);
    grid[1][13] = 'bot3';

    const decision = decideBotAction({
      botId: 'bot3',
      personality: 'hunter',
      botCell: { col: 11, row: 3 },
      botTrail: [],
      playerCell: { col: 9, row: 5 },
      playerTrail: [
        { col: 7, row: 4 },
        { col: 8, row: 4 },
        { col: 9, row: 4 },
      ],
      rivalTrails: [],
      grid,
      existingWaypoints: [],
    });

    assert.equal(decision.intent, 'hunt-player-trail');
    assert.equal(decision.targetCell.col, 9);
    assert.equal(decision.targetCell.row, 4);
  });

  it('mantém a expansão quando a trilha do jogador está longe do bot caçador', () => {
    const grid = makeGrid(13, 24);
    grid[1][13] = 'bot3';

    const decision = decideBotAction({
      botId: 'bot3',
      personality: 'hunter',
      botCell: { col: 12, row: 2 },
      botTrail: [],
      playerCell: { col: 4, row: 6 },
      playerTrail: [
        { col: 5, row: 4 },
        { col: 6, row: 4 },
      ],
      rivalTrails: [],
      grid,
      existingWaypoints: [{ col: 12, row: 5 }],
    });

    assert.equal(decision.intent, 'loop-expand');
    assert.deepEqual(decision.targetCell, { col: 12, row: 5 });
  });

  it('planeja um laço retangular estruturado (3 waypoints) dentro dos limites da RAM', () => {
    const grid = makeGrid(13, 24);
    grid[10][20] = 'bot2';
    grid[10][21] = 'bot2';
    grid[11][20] = 'bot2';
    grid[11][21] = 'bot2';

    const waypoints = planSmartLoopWaypoints(grid, 'bot2', 'expander', { col: 20, row: 10 }, { col: 3, row: 6 });

    assert.equal(waypoints.length, 3);
    for (const wp of waypoints) {
      assert.ok(wp.col >= 0 && wp.col < 24);
      assert.ok(wp.row >= 0 && wp.row < 13);
    }
    // Last waypoint returns into bot2's owned base to close the loop!
    const last = waypoints[waypoints.length - 1];
    assert.equal(grid[last.row][last.col], 'bot2');
  });

  it('dispara corrida imediata para a base (evade-bank) quando o jogador marca o traçado do bot', () => {
    const grid = makeGrid(13, 24);
    grid[1][21] = 'bot1';

    const decision = decideBotAction({
      botId: 'bot1',
      personality: 'raider',
      botCell: { col: 14, row: 5 },
      botTrail: [{ col: 20, row: 1 }, { col: 15, row: 5 }],
      playerCell: { col: 3, row: 6 }, // Far away, yet trail was already crossed!
      playerTrail: [{ col: 5, row: 6 }],
      rivalTrails: [],
      grid,
      existingWaypoints: [{ col: 10, row: 5 }],
      isTrailCrossedByPlayer: true,
    });

    assert.equal(decision.intent, 'evade-bank');
    assert.equal(decision.targetCell.col, 21);
    assert.equal(decision.targetCell.row, 1);
  });
});
