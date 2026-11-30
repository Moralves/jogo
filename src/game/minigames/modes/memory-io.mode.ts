import Phaser from 'phaser';
import { ArenaContext, ArenaMode } from '../arena-mode.interface';

type CellOwner = 'neutral' | 'player' | 'bot1' | 'bot2';

interface MemoryBot {
  readonly id: 'bot1' | 'bot2';
  readonly name: string;
  readonly color: number;
  x: number;
  y: number;
  dirX: number;
  dirY: number;
  speed: number;
  decisionTimer: number;
  stunTimer: number;
  readonly container: Phaser.GameObjects.Container;
  readonly body: Phaser.GameObjects.Rectangle;
}

/**
 * MÁQUINA 02 — ATAQUE: MEMORY.IO (CTSS, 1962)
 * Mecânica .io de dominação de território na memória RAM compartilhada:
 * O jogador (pixel-art analyst) compete em tempo real contra 2 processos bots
 * invasores para conquistar e proteger blocos de memória e blindar PASSWD.SYS.
 */
export class MemoryIoMode implements ArenaMode {
  readonly title = 'MEMORY.IO — Disputa de Memória RAM (CTSS, 1962)';
  readonly subtitle = 'MÁQUINA 02 · ATAQUE · DOMINAÇÃO DE TERRITÓRIO';
  readonly objectiveText =
    'Domine 58% da RAM (verde) antes dos bots ou mantenha maioria ao fim do tempo! ESPAÇO dispara Pulso Bounds-Check.';
  readonly controlsText = 'WASD / Setas: Correr na RAM · ESPAÇO: Pulso Bounds-Check (limpa 3×3 e repele bots)';
  readonly accentColor = 0x38e58c;
  readonly durationSec = 36;

  private readonly cols = 16;
  private readonly rows = 9;
  private readonly cellW = 64;
  private readonly cellH = 54;
  private readonly gridOriginX = 128;
  private readonly gridOriginY = 148;

  private grid: CellOwner[][] = [];
  private gridGraphics?: Phaser.GameObjects.Graphics;
  private passwdCol = 8;
  private passwdRow = 4;
  private passwdBreaches = 0;
  private readonly maxBreaches = 3;
  private breachCooldown = 0;

  private bots: MemoryBot[] = [];
  private pulseCooldown = 0;
  private readonly pulseMaxCooldown = 2.1;
  private pulseReadyIndicator?: Phaser.GameObjects.Text;
  private passwdLabel?: Phaser.GameObjects.Text;
  private claimsCount = 0;
  private stunCount = 0;
  private finished = false;

  private get gridBounds(): Phaser.Geom.Rectangle {
    return new Phaser.Geom.Rectangle(
      this.gridOriginX + 18,
      this.gridOriginY + 18,
      this.cols * this.cellW - 36,
      this.rows * this.cellH - 36
    );
  }

  create(ctx: ArenaContext): void {
    const { scene } = ctx;
    this.finished = false;
    this.passwdBreaches = 0;
    this.breachCooldown = 0;
    this.pulseCooldown = 0;
    this.claimsCount = 0;
    this.stunCount = 0;

    // Subtle museum backdrop behind the cybernetic RAM grid
    scene.add.image(0, 0, 'era01-bg-far').setOrigin(0, 0).setAlpha(0.24).setDepth(1);

    // Outer mainframe frame
    const frame = scene.add.graphics().setDepth(4);
    frame.fillStyle(0x091017, 0.92);
    frame.fillRect(
      this.gridOriginX - 10,
      this.gridOriginY - 10,
      this.cols * this.cellW + 20,
      this.rows * this.cellH + 20
    );
    frame.lineStyle(2, 0x38e58c, 0.45);
    frame.strokeRect(
      this.gridOriginX - 10,
      this.gridOriginY - 10,
      this.cols * this.cellW + 20,
      this.rows * this.cellH + 20
    );

    // Initialize RAM grid
    this.grid = [];
    for (let r = 0; r < this.rows; r += 1) {
      const row: CellOwner[] = [];
      for (let c = 0; c < this.cols; c += 1) {
        row.push('neutral');
      }
      this.grid.push(row);
    }

    // Seed initial safe zone around player & PASSWD.SYS
    this.claimArea(2, 4, 1, 'player');
    this.claimArea(this.passwdCol, this.passwdRow, 0, 'player');
    // Seed initial bot footholds on the right side
    this.claimArea(13, 1, 1, 'bot1');
    this.claimArea(13, 7, 1, 'bot2');

    this.gridGraphics = scene.add.graphics().setDepth(6);

    // Protected PASSWD.SYS vault marker at center
    const vaultCenter = this.cellCenter(this.passwdCol, this.passwdRow);
    this.passwdLabel = scene.add
      .text(vaultCenter.x, vaultCenter.y, 'PASSWD\n.SYS', {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#EDF2F4',
        align: 'center',
        backgroundColor: '#0A141D',
        padding: { x: 4, y: 2 },
      })
      .setOrigin(0.5)
      .setDepth(12);

    // Position the museum pixel-art character inside the RAM grid
    const startPos = this.cellCenter(2, 4);
    ctx.player.setPosition(startPos.x, startPos.y).setScale(1.45).setDepth(24);
    ctx.playerShadow.setPosition(startPos.x, startPos.y + 4).setScale(0.75).setDepth(23);

    // Create 2 competitive AI bots (CTSS ED_LEAK & OVERFLOW)
    this.bots = [
      this.createBot(scene, 'bot1', 'BOT_ED', 0xe05a4f, 13, 1, 165),
      this.createBot(scene, 'bot2', 'OVERFLOW', 0xe8a849, 13, 7, 152),
    ];

    this.pulseReadyIndicator = scene.add
      .text(this.gridOriginX, this.gridOriginY + this.rows * this.cellH + 16, '', {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#38E58C',
      })
      .setDepth(30);

    this.redrawGrid();
  }

  update(ctx: ArenaContext, dtSec: number, timeRemainingSec: number): void {
    if (this.finished) {
      return;
    }

    this.pulseCooldown = Math.max(0, this.pulseCooldown - dtSec);
    this.breachCooldown = Math.max(0, this.breachCooldown - dtSec);

    // 1. Move player smoothly in 4 directions
    const moveSpeed = 265;
    let vx = (ctx.input.right ? 1 : 0) - (ctx.input.left ? 1 : 0);
    let vy = (ctx.input.down ? 1 : 0) - (ctx.input.up ? 1 : 0);
    if (vx !== 0 && vy !== 0) {
      vx *= 0.7071;
      vy *= 0.7071;
    }
    ctx.setPlayerMotion(vx * moveSpeed, vy * moveSpeed, dtSec, this.gridBounds);

    // Claim cell under player
    const playerCell = this.worldToCell(ctx.player.x, ctx.player.y - 12);
    if (playerCell) {
      const prev = this.grid[playerCell.row][playerCell.col];
      if (prev !== 'player') {
        this.grid[playerCell.row][playerCell.col] = 'player';
        this.claimsCount += 1;
        if (prev === 'bot1' || prev === 'bot2') {
          ctx.spawnBurst(ctx.player.x, ctx.player.y - 10, 0x38e58c, 5);
        }
      }
    }

    // 2. Bounds-Check Pulse (SPACE / E) — clears 3x3 RAM & stuns nearby bots!
    if (ctx.input.actionPressed && this.pulseCooldown <= 0) {
      this.pulseCooldown = this.pulseMaxCooldown;
      ctx.spawnPulseRing(ctx.player.x, ctx.player.y - 14, 130, 0x38e58c);
      ctx.shakeCamera(0.004, 110);

      if (playerCell) {
        this.claimArea(playerCell.col, playerCell.row, 1, 'player');
      }

      let hitBot = false;
      for (const bot of this.bots) {
        const dist = Phaser.Math.Distance.Between(ctx.player.x, ctx.player.y - 12, bot.x, bot.y);
        if (dist <= 155) {
          bot.stunTimer = 2.0;
          this.stunCount += 1;
          hitBot = true;
          const angle = Math.atan2(bot.y - (ctx.player.y - 12), bot.x - ctx.player.x);
          bot.x = Phaser.Math.Clamp(bot.x + Math.cos(angle) * 75, this.gridBounds.left, this.gridBounds.right);
          bot.y = Phaser.Math.Clamp(bot.y + Math.sin(angle) * 75, this.gridBounds.top, this.gridBounds.bottom);
          bot.container.setPosition(bot.x, bot.y);
          ctx.spawnBurst(bot.x, bot.y, 0x38e58c, 12);
        }
      }

      ctx.spawnFloatingText(
        ctx.player.x,
        ctx.player.y - 44,
        hitBot ? 'BOUNDS CHECK! BOT ISOLADO!' : 'BOUNDS CHECK +3×3 RAM',
        '#38E58C'
      );
    }

    // 3. Update AI bots competing for RAM space
    for (const bot of this.bots) {
      this.updateBot(ctx, bot, dtSec);
    }

    // 4. Recalculate territory percentages
    const stats = this.computeTerritoryStats();
    this.redrawGrid();

    if (this.pulseReadyIndicator) {
      const pulseText =
        this.pulseCooldown <= 0
          ? 'PULSO BOUNDS-CHECK [ESPAÇO]: PRONTO'
          : `PULSO BOUNDS-CHECK: RECARREGANDO (${this.pulseCooldown.toFixed(1)}s)`;
      this.pulseReadyIndicator.setText(
        `${pulseText}   |   SEGURO: ${stats.playerPct}%   |   BOTS: ${stats.botPct}%   |   INTEGRIDADE PASSWD.SYS: ${this.maxBreaches - this.passwdBreaches}/${this.maxBreaches}`
      );
    }

    ctx.updateHud({
      progressPercent: Math.min(100, Math.round((stats.playerPct / 58) * 100)),
      progressLabel: `RAM LIBERADA: ${stats.playerPct}% / 58%  (BOTS: ${stats.botPct}%)`,
      timeRemainingSec,
      statusText:
        this.passwdBreaches > 0
          ? `ALERTA: PASSWD.SYS TOCADO ${this.passwdBreaches}/${this.maxBreaches}`
          : 'COMPETIÇÃO ATIVA NA RAM',
      statusColorHex: stats.playerPct >= stats.botPct ? '#38E58C' : '#E8A849',
    });

    // 5. Win / Loss conditions
    if (stats.playerPct >= 58) {
      this.finished = true;
      ctx.finish({
        passed: true,
        scoreBonus: Math.min(40, this.stunCount * 10 + 15),
        summaryMetric: `${stats.playerPct}% da RAM dominada e PASSWD.SYS blindado contra os bots invasores`,
      });
      return;
    }

    if (stats.botPct >= 66 || this.passwdBreaches >= this.maxBreaches) {
      this.finished = true;
      ctx.finish({
        passed: false,
        scoreBonus: 0,
        summaryMetric:
          this.passwdBreaches >= this.maxBreaches
            ? 'Os bots alcançaram PASSWD.SYS 3 vezes sem isolamento de memória'
            : `Os bots dominaram ${stats.botPct}% da memória RAM do mainframe`,
      });
      return;
    }

    if (timeRemainingSec <= 0) {
      this.finished = true;
      const wonByMajority = stats.playerPct > stats.botPct;
      ctx.finish({
        passed: wonByMajority,
        scoreBonus: wonByMajority ? 20 : 0,
        summaryMetric: wonByMajority
          ? `Maioria da RAM conquistada ao fim do ciclo (${stats.playerPct}% vs ${stats.botPct}% dos bots)`
          : `Bots terminaram com mais território na RAM (${stats.botPct}% vs ${stats.playerPct}%)`,
      });
    }
  }

  destroy(): void {
    this.gridGraphics?.destroy();
    this.pulseReadyIndicator?.destroy();
    this.passwdLabel?.destroy();
    for (const bot of this.bots) {
      bot.container.destroy();
    }
    this.bots = [];
  }

  private createBot(
    scene: Phaser.Scene,
    id: 'bot1' | 'bot2',
    name: string,
    color: number,
    col: number,
    row: number,
    speed: number
  ): MemoryBot {
    const pos = this.cellCenter(col, row);
    const body = scene.add
      .rectangle(0, 0, 34, 34, color, 0.92)
      .setStrokeStyle(2, 0xffffff, 0.8);
    const core = scene.add.rectangle(0, 0, 12, 12, 0x0a0e12, 0.9);
    const label = scene.add
      .text(0, -25, name, {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#EDF2F4',
        backgroundColor: '#0A0E12',
        padding: { x: 3, y: 1 },
      })
      .setOrigin(0.5);

    const container = scene.add.container(pos.x, pos.y, [body, core, label]).setDepth(22);

    return {
      id,
      name,
      color,
      x: pos.x,
      y: pos.y,
      dirX: -1,
      dirY: 0,
      speed,
      decisionTimer: 0.4,
      stunTimer: 0,
      container,
      body,
    };
  }

  private updateBot(ctx: ArenaContext, bot: MemoryBot, dtSec: number): void {
    if (bot.stunTimer > 0) {
      bot.stunTimer = Math.max(0, bot.stunTimer - dtSec);
      bot.body.setAlpha(0.42);
      return;
    }
    bot.body.setAlpha(0.95);

    bot.decisionTimer -= dtSec;
    if (bot.decisionTimer <= 0) {
      bot.decisionTimer = 0.65 + Math.random() * 0.55;
      // Pick strategic target: either PASSWD.SYS or a nearby player/neutral tile
      const targetVault = Math.random() < 0.38;
      let targetX = this.cellCenter(this.passwdCol, this.passwdRow).x;
      let targetY = this.cellCenter(this.passwdCol, this.passwdRow).y;

      if (!targetVault) {
        const randCol = Math.floor(Math.random() * this.cols);
        const randRow = Math.floor(Math.random() * this.rows);
        const target = this.cellCenter(randCol, randRow);
        targetX = target.x;
        targetY = target.y;
      }

      const angle = Math.atan2(targetY - bot.y, targetX - bot.x);
      bot.dirX = Math.cos(angle);
      bot.dirY = Math.sin(angle);
    }

    bot.x = Phaser.Math.Clamp(bot.x + bot.dirX * bot.speed * dtSec, this.gridBounds.left, this.gridBounds.right);
    bot.y = Phaser.Math.Clamp(bot.y + bot.dirY * bot.speed * dtSec, this.gridBounds.top, this.gridBounds.bottom);
    bot.container.setPosition(bot.x, bot.y);

    // Bot claims the RAM cell it walks over
    const cell = this.worldToCell(bot.x, bot.y);
    if (cell) {
      if (cell.col === this.passwdCol && cell.row === this.passwdRow) {
        if (this.breachCooldown <= 0) {
          this.passwdBreaches += 1;
          this.breachCooldown = 2.6;
          bot.stunTimer = 1.4;
          ctx.shakeCamera(0.008, 180);
          ctx.spawnFloatingText(bot.x, bot.y - 30, 'VAZAMENTO PASSWD.SYS!', '#FF9C94');
          ctx.spawnBurst(bot.x, bot.y, 0xe05a4f, 14);
          // Bounce bot away from vault
          bot.x = this.cellCenter(this.cols - 2, bot.id === 'bot1' ? 1 : this.rows - 2).x;
          bot.y = this.cellCenter(this.cols - 2, bot.id === 'bot1' ? 1 : this.rows - 2).y;
          bot.container.setPosition(bot.x, bot.y);
        }
      } else {
        this.grid[cell.row][cell.col] = bot.id;
      }
    }
  }

  private claimArea(centerCol: number, centerRow: number, radius: number, owner: CellOwner): void {
    for (let r = centerRow - radius; r <= centerRow + radius; r += 1) {
      for (let c = centerCol - radius; c <= centerCol + radius; c += 1) {
        if (r >= 0 && r < this.rows && c >= 0 && c < this.cols) {
          this.grid[r][c] = owner;
        }
      }
    }
  }

  private cellCenter(col: number, row: number): { x: number; y: number } {
    return {
      x: this.gridOriginX + col * this.cellW + this.cellW / 2,
      y: this.gridOriginY + row * this.cellH + this.cellH / 2,
    };
  }

  private worldToCell(x: number, y: number): { col: number; row: number } | null {
    const col = Math.floor((x - this.gridOriginX) / this.cellW);
    const row = Math.floor((y - this.gridOriginY) / this.cellH);
    if (col < 0 || col >= this.cols || row < 0 || row >= this.rows) {
      return null;
    }
    return { col, row };
  }

  private computeTerritoryStats(): { playerPct: number; botPct: number } {
    let playerCells = 0;
    let botCells = 0;
    const total = this.cols * this.rows;
    for (let r = 0; r < this.rows; r += 1) {
      for (let c = 0; c < this.cols; c += 1) {
        const owner = this.grid[r][c];
        if (owner === 'player') {
          playerCells += 1;
        } else if (owner === 'bot1' || owner === 'bot2') {
          botCells += 1;
        }
      }
    }
    return {
      playerPct: Math.round((playerCells / total) * 100),
      botPct: Math.round((botCells / total) * 100),
    };
  }

  private redrawGrid(): void {
    const g = this.gridGraphics;
    if (!g) {
      return;
    }
    g.clear();

    for (let r = 0; r < this.rows; r += 1) {
      for (let c = 0; c < this.cols; c += 1) {
        const x = this.gridOriginX + c * this.cellW;
        const y = this.gridOriginY + r * this.cellH;
        const owner = this.grid[r][c];

        let fill = 0x121c26;
        let alpha = 0.85;
        let stroke = 0x223242;

        if (owner === 'player') {
          fill = 0x1b5c3e;
          alpha = 0.92;
          stroke = 0x38e58c;
        } else if (owner === 'bot1') {
          fill = 0x5c2020;
          alpha = 0.92;
          stroke = 0xe05a4f;
        } else if (owner === 'bot2') {
          fill = 0x5e4118;
          alpha = 0.92;
          stroke = 0xe8a849;
        }

        g.fillStyle(fill, alpha);
        g.fillRect(x + 2, y + 2, this.cellW - 4, this.cellH - 4);
        g.lineStyle(1, stroke, owner === 'neutral' ? 0.35 : 0.75);
        g.strokeRect(x + 2, y + 2, this.cellW - 4, this.cellH - 4);

        // Highlight protected PASSWD.SYS block
        if (c === this.passwdCol && r === this.passwdRow) {
          g.lineStyle(2.5, 0x38e58c, 1);
          g.strokeRect(x + 1, y + 1, this.cellW - 2, this.cellH - 2);
        }
      }
    }
  }
}
