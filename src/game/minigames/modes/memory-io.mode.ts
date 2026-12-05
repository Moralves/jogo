import Phaser from 'phaser';
import {
  BotId,
  BotIntent,
  BotPersonality,
  decideBotAction,
} from '../../../app/domain/pure/memory-bot-ai.pure';
import {
  bridgeTrailStep,
  captureEnclosedTerritory,
  evaluateTrailRaceElimination,
  GridPoint,
  MemoryCellOwner,
} from '../../../app/domain/pure/memory-grid.pure';
import { ArenaContext, ArenaMode } from '../arena-mode.interface';

type GridCoord = GridPoint;
const BASE_PLAYER_SHIELDS = 4;

interface CellFlash {
  readonly col: number;
  readonly row: number;
  alpha: number;
  readonly color: number;
}

interface MemoryBot {
  readonly id: BotId;
  readonly name: string;
  readonly personality: BotPersonality;
  readonly color: number;
  readonly trailColor: number;
  readonly spawnCol: number;
  readonly spawnRow: number;
  x: number;
  y: number;
  dirX: number;
  dirY: number;
  readonly speed: number;
  intent: BotIntent;
  waypoints: readonly GridCoord[];
  thinkTimer: number;
  stunTimer: number;
  respawnTimer: number;
  trail: GridCoord[];
  hasCrossedPlayerTrail: boolean;
  readonly container: Phaser.GameObjects.Container;
  readonly body: Phaser.GameObjects.Rectangle;
  readonly label: Phaser.GameObjects.Text;
}

/**
 * MÁQUINA 02 — MEMORY.IO 2.0 (CTSS, 1962)
 * Verdadeira mecânica Paper.io + Cibersegurança em 60 FPS:
 * - Saia da área verde para traçar uma trilha ciano e volte à base para fechar um LAÇO e capturar toda a área interna!
 * - Corte a trilha brilhante dos bots invasores para ELIMINÁ-LOS e apagar o território deles!
 * - Envolva o cofre central PASSWD.SYS para blindá-lo com bônus de área + velocidade!
 * - Vitória cristalina: chegue a 50% da RAM (linha META) ou tenha mais RAM que os bots ao fim do tempo.
 */
export class MemoryIoMode implements ArenaMode {
  readonly title = 'MEMORY.IO — Guerra de Memória RAM (CTSS, 1962)';
  readonly subtitle = 'MÁQUINA 02 · ERA DOS MAINFRAMES · PAPER.IO CIBERNÉTICO';
  readonly objectiveText =
    'Feche laços na RAM até 50%! Para ELIMINAR um bot, passe pelo traçado dele e volte ao seu território verde ANTES que ele volte ao dele!';
  readonly controlsText =
    'WASD / Setas: Traçar e Fechar Laços · ESPAÇO: Pulso Bounds-Check (ancora 3×3 e atordoa bots)';
  readonly accentColor = 0x38e58c;
  readonly durationSec = 60;
  readonly supportsDash = true;

  private readonly cols = 24;
  private readonly rows = 13;
  private readonly cellW = 46;
  private readonly cellH = 34;
  private readonly gridOriginX = 88;
  private readonly gridOriginY = 172;
  private readonly targetWinPct = 50;

  private grid: MemoryCellOwner[][] = [];
  private playerTrail: GridCoord[] = [];
  private playerCrossedBots = new Set<BotId>();
  private flashes: CellFlash[] = [];
  private gridGraphics?: Phaser.GameObjects.Graphics;
  private tugBarGraphics?: Phaser.GameObjects.Graphics;
  private tugLeftLabel?: Phaser.GameObjects.Text;
  private tugRightLabel?: Phaser.GameObjects.Text;
  private onboardingHint?: Phaser.GameObjects.Text;
  private pulseReadyIndicator?: Phaser.GameObjects.Text;
  private passwdLabel?: Phaser.GameObjects.Text;

  private readonly passwdCol = 12;
  private readonly passwdRow = 6;
  private passwdSecured = false;
  private playerLives = BASE_PLAYER_SHIELDS;
  private maxLives = BASE_PLAYER_SHIELDS;
  private invulnTimer = 0;
  private pulseCooldown = 0;
  private readonly pulseMaxCooldown = 2.2;
  private pulseTime = 0;
  private loopsClosed = 0;
  private botsEliminated = 0;
  private bots: MemoryBot[] = [];
  private finished = false;

  private readonly gridBounds = new Phaser.Geom.Rectangle(
    this.gridOriginX + this.cellW / 2,
    this.gridOriginY + this.cellH / 2,
    (this.cols - 1) * this.cellW,
    (this.rows - 1) * this.cellH
  );

  create(ctx: ArenaContext): void {
    const { scene } = ctx;
    this.finished = false;
    this.playerTrail = [];
    this.playerCrossedBots.clear();
    this.flashes = [];
    this.passwdSecured = false;
    this.maxLives = BASE_PLAYER_SHIELDS + ctx.modifiers.extraShieldCharges;
    this.playerLives = this.maxLives;
    this.invulnTimer = 0;
    this.pulseCooldown = 0;
    this.pulseTime = 0;
    this.loopsClosed = 0;
    this.botsEliminated = 0;

    scene.add.image(0, 0, 'era01-bg-far').setOrigin(0, 0).setAlpha(0.22).setDepth(1);

    // Crystal-clear Tug-of-War Territory Progress Bar right above the RAM grid
    this.tugBarGraphics = scene.add.graphics().setDepth(14);
    this.tugLeftLabel = scene.add
      .text(this.gridOriginX, 118, '', {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#38E58C',
      })
      .setDepth(16);

    scene.add
      .text(640, 116, '▼ META 50% ▼', {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#EDF2F4',
      })
      .setOrigin(0.5, 0)
      .setDepth(16);

    this.tugRightLabel = scene.add
      .text(this.gridOriginX + this.cols * this.cellW, 118, '', {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#E8A849',
      })
      .setOrigin(1, 0)
      .setDepth(16);

    // Outer mainframe frame
    const frame = scene.add.graphics().setDepth(4);
    frame.fillStyle(0x081018, 0.94);
    frame.fillRect(
      this.gridOriginX - 8,
      this.gridOriginY - 8,
      this.cols * this.cellW + 16,
      this.rows * this.cellH + 16
    );
    frame.lineStyle(2, 0x38e58c, 0.52);
    frame.strokeRect(
      this.gridOriginX - 8,
      this.gridOriginY - 8,
      this.cols * this.cellW + 16,
      this.rows * this.cellH + 16
    );

    // Subtle hex RAM bank address labels down the left mainframe rail (0x00 .. 0xC0)
    for (let r = 0; r < this.rows; r += 1) {
      const hexAddr = `0x${(r * 16).toString(16).toUpperCase().padStart(2, '0')}`;
      scene.add
        .text(this.gridOriginX - 16, this.gridOriginY + r * this.cellH + this.cellH / 2, hexAddr, {
          fontFamily: '"Cascadia Code", Consolas, monospace',
          fontSize: '9.5px',
          color: '#4B657B',
        })
        .setOrigin(1, 0.5)
        .setDepth(6);
    }

    // Initialize the 24x13 RAM grid
    this.grid = Array.from({ length: this.rows }, () =>
      Array.from({ length: this.cols }, () => 'neutral' as MemoryCellOwner)
    );

    // Seed clean 3x3 home base for player on left, and 3 bot bases flanking right/top/bottom
    this.claimArea(2, 6, 1, 'player');
    this.claimArea(21, 1, 1, 'bot1');
    this.claimArea(21, 11, 1, 'bot2');
    this.claimArea(13, 1, 1, 'bot3');

    this.gridGraphics = scene.add.graphics().setDepth(6);

    // Golden strategic bonus vault PASSWD.SYS at center
    const vaultCenter = this.cellCenter(this.passwdCol, this.passwdRow);
    this.passwdLabel = scene.add
      .text(vaultCenter.x, vaultCenter.y, 'PASSWD\nBÔNUS', {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '9.5px',
        fontStyle: 'bold',
        color: '#E8A849',
        align: 'center',
        backgroundColor: '#0A141D',
        padding: { x: 3, y: 1 },
      })
      .setOrigin(0.5)
      .setDepth(12);

    // Crisp onboarding hint right above player's base (disappears after 1st closed loop)
    const startPos = this.cellCenter(2, 6);
    this.onboardingHint = scene.add
      .text(startPos.x + 125, startPos.y - 68, 'SAIA E FECHE UM LAÇO PARA CAPTURAR ÁREA!', {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '11.5px',
        fontStyle: 'bold',
        color: '#2CE5C6',
        backgroundColor: '#08121A',
        padding: { x: 8, y: 3 },
      })
      .setOrigin(0.5)
      .setDepth(28);

    ctx.player.setPosition(startPos.x, startPos.y).setScale(0.58).setDepth(24);
    ctx.playerShadow.setPosition(startPos.x, startPos.y + 4).setScale(0.58).setDepth(23);

    this.bots = [
      this.createBot(scene, 'bot1', 'BOT_ED', 'raider', 0xe05a4f, 0xff8a80, 21, 1, 115),
      this.createBot(scene, 'bot2', 'OVERFLOW', 'expander', 0xe8a849, 0xffd57e, 21, 11, 108),
      this.createBot(scene, 'bot3', 'ROOTKIT', 'hunter', 0xb56bff, 0xd8a8ff, 13, 1, 120),
    ];

    this.pulseReadyIndicator = scene.add
      .text(640, this.gridOriginY + this.rows * this.cellH + 18, '', {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#38E58C',
      })
      .setOrigin(0.5, 0)
      .setDepth(30);

    this.redrawGrid();
    this.redrawTugBar(this.computeTerritoryStats());
  }

  update(ctx: ArenaContext, dtSec: number, timeRemainingSec: number): void {
    if (this.finished) return;

    this.pulseTime += dtSec;
    this.pulseCooldown = Math.max(0, this.pulseCooldown - dtSec);
    this.invulnTimer = Math.max(0, this.invulnTimer - dtSec);
    ctx.player.setAlpha(this.invulnTimer > 0 && Math.floor(this.pulseTime * 16) % 2 === 0 ? 0.45 : 1);

    // 1. Fluid 4-direction movement + tactical SHIFT Race-to-Base Dash!
    const moveSpeed = this.passwdSecured ? 335 : 295;
    let vx = (ctx.input.right ? 1 : 0) - (ctx.input.left ? 1 : 0);
    let vy = (ctx.input.down ? 1 : 0) - (ctx.input.up ? 1 : 0);
    if (vx !== 0 && vy !== 0) {
      vx *= 0.7071;
      vy *= 0.7071;
    }
    if (ctx.input.dashPressed) {
      ctx.triggerMatrixDash(vx, vy, { speed: 620, durationSec: 0.17, cooldownSec: 1.7 });
    }
    const dashVel = ctx.getDashVelocity();
    ctx.setPlayerMotion(
      ctx.isDashing() ? dashVel.vx : vx * moveSpeed,
      ctx.isDashing() ? dashVel.vy : vy * moveSpeed,
      dtSec,
      this.gridBounds
    );

    const playerCell = this.worldToCell(ctx.player.x, ctx.player.y - 12);

    // 2. Trail-Race Intercept: crossing a bot's active trail MARKS it — kill ONLY confirms
    //    when you complete entering your green territory BEFORE that bot returns to its own territory!
    if (playerCell) {
      for (const bot of this.bots) {
        if (bot.respawnTimer > 0 || bot.trail.length === 0) continue;
        const crossedTrail = bot.trail.some(
          (pt) => pt.col === playerCell.col && pt.row === playerCell.row
        );
        if (crossedTrail && !this.playerCrossedBots.has(bot.id)) {
          this.playerCrossedBots.add(bot.id);
          bot.thinkTimer = 0; // Bot immediately realizes the race is on!
          ctx.sfx.playLock(4);
          ctx.spawnBurst(ctx.player.x, ctx.player.y - 12, 0xf2b84b, 10);
          ctx.spawnFloatingText(
            ctx.player.x,
            ctx.player.y - 42,
            `TRAÇADO DE ${bot.name} MARCADO! VOLTE À BASE!`,
            '#F2B84B'
          );
        }
      }
    }

    // 3. Paper.io Watertight Trail & Loop Closure + Trail-Race Kill Confirmation!
    if (playerCell) {
      const cellOwner = this.grid[playerCell.row][playerCell.col];
      if (cellOwner === 'player') {
        // Returned to safe green territory: resolve any pending loop AND confirm marked trail-race kills!
        if (this.playerTrail.length > 0) {
          this.closePlayerLoop(ctx);
        } else {
          this.resolvePlayerReturnedToBase(ctx);
        }
      } else {
        const added = this.appendWatertightTrail(this.playerTrail, playerCell, 'player');
        if (added > 0) {
          ctx.sfx.playHit(Math.min(6, 1 + Math.floor(this.playerTrail.length / 4)));
        }
      }
    }

    // 4. SPACE — Bounds-Check Pulse (anchors 3×3 green RAM, resolves race-to-base if you crossed a bot's trail, and stuns nearby bots!)
    if (ctx.input.actionPressed && this.pulseCooldown <= 0) {
      this.pulseCooldown = this.pulseMaxCooldown;
      ctx.sfx.playDash();
      ctx.spawnAfterimage(0x38e58c);
      ctx.spawnPulseRing(ctx.player.x, ctx.player.y - 14, 150, 0x38e58c);
      ctx.shakeCamera(0.004, 110);

      if (playerCell) {
        const pulseCells = this.collectAreaCoords(playerCell.col, playerCell.row, 1);
        this.closePlayerLoop(ctx, pulseCells, true);
      }

      let hitAny = false;
      const pulseReach = 165 * ctx.modifiers.pulseRadiusMultiplier;
      for (const bot of this.bots) {
        if (bot.respawnTimer > 0) continue;
        const dist = Phaser.Math.Distance.Between(ctx.player.x, ctx.player.y - 12, bot.x, bot.y);
        if (dist <= pulseReach) {
          hitAny = true;
          // Bounds-Check stuns & knocks back bots (never kills unless you crossed their trail and entered your territory!)
          bot.stunTimer = 2.2;
          const angle = Math.atan2(bot.y - (ctx.player.y - 12), bot.x - ctx.player.x);
          bot.x = Phaser.Math.Clamp(bot.x + Math.cos(angle) * 85, this.gridBounds.left, this.gridBounds.right);
          bot.y = Phaser.Math.Clamp(bot.y + Math.sin(angle) * 85, this.gridBounds.top, this.gridBounds.bottom);
          bot.container.setPosition(bot.x, bot.y);
          ctx.spawnBurst(bot.x, bot.y, 0x38e58c, 12);
        }
      }

      if (hitAny) {
        ctx.hitStop(38);
      } else {
        ctx.spawnFloatingText(ctx.player.x, ctx.player.y - 44, 'BOUNDS-CHECK +3×3 RAM', '#38E58C');
      }
      this.checkPasswdSecured(ctx);
    }

    // 5. Update AI Bots (expand with trails -> loop back to capture, and try to cut player's open trail!)
    for (const bot of this.bots) {
      this.updateBot(ctx, bot, dtSec);
    }

    // Fade newly captured tile highlight flashes
    for (const f of this.flashes) {
      f.alpha -= dtSec * 2.8;
    }
    this.flashes = this.flashes.filter((f) => f.alpha > 0.02);

    // 6. Redraw & update clear Tug-of-War HUD
    const stats = this.computeTerritoryStats();
    this.redrawGrid();
    this.redrawTugBar(stats);

    if (this.pulseReadyIndicator) {
      const pulseStr =
        this.pulseCooldown <= 0
          ? '[ESPAÇO] PULSO BOUNDS-CHECK: PRONTO'
          : `[ESPAÇO] RECARREGANDO (${this.pulseCooldown.toFixed(1)}s)`;
      const playerDanger = this.bots.some((b) => b.respawnTimer <= 0 && b.hasCrossedPlayerTrail);
      const hasMarkedBots = this.playerCrossedBots.size > 0;
      const trailStr = playerDanger
        ? 'PERIGO! CORRA PARA O VERDE ANTES DO BOT CHEGAR NA BASE DELE!'
        : hasMarkedBots
          ? 'TRAÇADO MARCADO! ENTRE NO VERDE ANTES DO BOT PARA ELIMINÁ-LO!'
          : this.playerTrail.length > 0
            ? `TRILHA ABERTA (${this.playerTrail.length} BLOCOS) — VOLTE AO VERDE PARA CAPTURAR!`
            : 'SAIA DO VERDE E FECHE LAÇOS · PASSE NA TRILHA DO BOT E VOLTE PRIMEIRO PARA ELIMINAR';
      this.pulseReadyIndicator
        .setText(`${pulseStr}   ·   ${trailStr}`)
        .setColor(
          playerDanger
            ? '#FF8A80'
            : hasMarkedBots
              ? '#F2B84B'
              : this.playerTrail.length > 0
                ? '#2CE5C6'
                : '#38E58C'
        );
    }

    ctx.updateHud({
      progressPercent: Math.min(100, Math.round((stats.playerPct / this.targetWinPct) * 100)),
      progressLabel: `RAM SEGURA: ${stats.playerPct}% / ${this.targetWinPct}%`,
      timeRemainingSec,
      statusText: this.passwdSecured
        ? `PASSWD BLINDADO · ESCUDOS: ${this.playerLives}/${this.maxLives}`
        : `BOTS: ${stats.botPct}% · ESCUDOS: ${this.playerLives}/${this.maxLives}`,
      statusColorHex: stats.playerPct >= stats.botPct ? '#38E58C' : '#E8A849',
    });

    // 7. Crystal-clear Win / Loss conditions
    if (stats.playerPct >= this.targetWinPct) {
      this.finished = true;
      ctx.finish({
        passed: true,
        scoreBonus: Math.min(45, this.loopsClosed * 6 + this.botsEliminated * 10 + (this.passwdSecured ? 15 : 0)),
        summaryMetric: `${stats.playerPct}% da RAM conquistada com ${this.loopsClosed} laço(s) fechado(s) e ${this.botsEliminated} bot(s) isolado(s)!`,
      });
      return;
    }

    if (this.playerLives <= 0) {
      this.finished = true;
      ctx.finish({
        passed: false,
        scoreBonus: 0,
        summaryMetric: `Os processos invasores cortaram sua trilha na RAM ${this.maxLives} vezes sem isolamento`,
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
          ? `Vitória por maioria na RAM (${stats.playerPct}% vs ${stats.botPct}% dos bots)!`
          : `Os bots terminaram com mais território na RAM (${stats.botPct}% vs ${stats.playerPct}%)`,
      });
    }
  }

  private closePlayerLoop(
    ctx: ArenaContext,
    extraCells: readonly GridCoord[] = [],
    silentIfSmall = false
  ): void {
    const hadOpenTrail = this.playerTrail.length > 0;
    const capture = captureEnclosedTerritory(
      this.grid,
      [...this.playerTrail, ...extraCells],
      'player'
    );
    this.grid = capture.nextGrid;
    this.playerTrail = [];
    if (hadOpenTrail) {
      this.loopsClosed += 1;
      if (this.onboardingHint) {
        this.onboardingHint.destroy();
        this.onboardingHint = undefined;
      }
    }

    for (const pt of capture.newlyCapturedCoords) {
      this.flashes.push({ col: pt.col, row: pt.row, alpha: 0.9, color: 0x6dffb3 });
    }

    // Strict Trail-Race elimination: ONLY eliminates a bot if the player crossed its active trail
    // AND completed entering green territory BEFORE the bot returned to its own territory!
    this.resolvePlayerReturnedToBase(ctx);

    if (capture.totalNewCells > 0) {
      const combo = ctx.addCombo();
      if (capture.capturedEnclosed > 0) {
        ctx.hitStop(45);
        ctx.sfx.playPowerup();
        ctx.flashScreen(0x38e58c, 0.14, 150);
        ctx.spawnPulseRing(ctx.player.x, ctx.player.y - 14, 140, 0x38e58c);
        ctx.spawnFloatingText(
          ctx.player.x,
          ctx.player.y - 44,
          `LAÇO FECHADO! +${capture.totalNewCells} BLOCOS (x${combo})`,
          '#38E58C'
        );
      } else if (!silentIfSmall) {
        ctx.sfx.playHit(combo);
        ctx.spawnBurst(ctx.player.x, ctx.player.y - 14, 0x38e58c, 8);
        ctx.spawnFloatingText(
          ctx.player.x,
          ctx.player.y - 40,
          `+${capture.totalNewCells} BLOCOS RAM`,
          '#38E58C'
        );
      }
    }

    this.checkPasswdSecured(ctx);
  }

  private resolvePlayerReturnedToBase(ctx: ArenaContext): void {
    // Player reached green territory safely -> cancel any bot's pending mark on the player's trail!
    for (const bot of this.bots) {
      if (bot.hasCrossedPlayerTrail) {
        bot.hasCrossedPlayerTrail = false;
      }
    }

    if (this.playerCrossedBots.size === 0) {
      return;
    }

    for (const bot of this.bots) {
      if (bot.respawnTimer > 0) continue;
      const verdict = evaluateTrailRaceElimination(
        this.playerCrossedBots.has(bot.id),
        bot.trail
      );
      if (verdict.eliminated) {
        this.eliminateBot(ctx, bot, verdict.reason);
      }
    }
    this.playerCrossedBots.clear();
  }

  private appendWatertightTrail(
    trail: GridCoord[],
    target: GridCoord,
    owner: Exclude<MemoryCellOwner, 'neutral'>
  ): number {
    const last = trail[trail.length - 1];
    if (last && last.col === target.col && last.row === target.row) {
      return 0;
    }

    const steps = last ? bridgeTrailStep(last, target) : [target];
    let added = 0;
    for (const step of steps) {
      if (this.grid[step.row][step.col] === owner) {
        continue;
      }
      const exists = trail.some((pt) => pt.col === step.col && pt.row === step.row);
      if (!exists) {
        trail.push(step);
        added += 1;
      }
    }
    return added;
  }

  private collectAreaCoords(centerCol: number, centerRow: number, radius: number): GridCoord[] {
    const coords: GridCoord[] = [];
    for (let r = centerRow - radius; r <= centerRow + radius; r += 1) {
      for (let c = centerCol - radius; c <= centerCol + radius; c += 1) {
        if (r >= 0 && r < this.rows && c >= 0 && c < this.cols) {
          coords.push({ col: c, row: r });
        }
      }
    }
    return coords;
  }

  private checkPasswdSecured(ctx: ArenaContext): void {
    if (this.passwdSecured) return;
    if (this.grid[this.passwdRow][this.passwdCol] === 'player') {
      this.passwdSecured = true;
      this.claimArea(this.passwdCol, this.passwdRow, 2, 'player', true);
      const center = this.cellCenter(this.passwdCol, this.passwdRow);
      this.passwdLabel?.setText('PASSWD\nBLINDADO').setColor('#38E58C');
      ctx.hitStop(55);
      ctx.sfx.playPowerup();
      ctx.flashScreen(0xe8a849, 0.18, 190);
      ctx.spawnPulseRing(center.x, center.y, 190, 0xe8a849);
      ctx.spawnFloatingText(center.x, center.y - 36, 'PASSWD.SYS BLINDADO! +5×5 RAM & VELOCIDADE!', '#E8A849');
      for (const bot of this.bots) {
        if (bot.respawnTimer <= 0) {
          bot.stunTimer = Math.max(bot.stunTimer, 3.0);
        }
      }
    }
  }

  private eliminateBot(ctx: ArenaContext, bot: MemoryBot, reason: string): void {
    this.botsEliminated += 1;
    const combo = ctx.addCombo();
    ctx.hitStop(52);
    ctx.sfx.playPowerup();
    ctx.flashScreen(0x38e58c, 0.16, 170);
    ctx.shakeCamera(0.006, 130);
    ctx.spawnPulseRing(bot.x, bot.y, 120, bot.color);
    ctx.spawnBurst(bot.x, bot.y, bot.color, 18);
    ctx.spawnFloatingText(bot.x, bot.y - 26, `${bot.name} ELIMINADO! ${reason} (x${combo})`, '#38E58C');

    // Wipe bot territory & trail back to neutral RAM
    bot.trail = [];
    bot.hasCrossedPlayerTrail = false;
    this.playerCrossedBots.delete(bot.id);
    for (let r = 0; r < this.rows; r += 1) {
      for (let c = 0; c < this.cols; c += 1) {
        if (this.grid[r][c] === bot.id) {
          this.grid[r][c] = 'neutral';
          this.flashes.push({ col: c, row: r, alpha: 0.65, color: bot.color });
        }
      }
    }
    bot.respawnTimer = 4.2;
    bot.container.setVisible(false);
  }

  private createBot(
    scene: Phaser.Scene,
    id: BotId,
    name: string,
    personality: BotPersonality,
    color: number,
    trailColor: number,
    spawnCol: number,
    spawnRow: number,
    speed: number
  ): MemoryBot {
    const pos = this.cellCenter(spawnCol, spawnRow);
    const body = scene.add
      .rectangle(0, 0, 26, 26, color, 0.94)
      .setStrokeStyle(2, 0xffffff, 0.85);
    const core = scene.add.rectangle(0, 0, 10, 10, 0x0a0e12, 0.92);
    const label = scene.add
      .text(0, -20, name, {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '9.5px',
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
      personality,
      color,
      trailColor,
      spawnCol,
      spawnRow,
      x: pos.x,
      y: pos.y,
      dirX: -1,
      dirY: 0,
      speed,
      intent: 'loop-expand',
      waypoints: [],
      thinkTimer: 0.1,
      stunTimer: 0,
      respawnTimer: 0,
      trail: [],
      hasCrossedPlayerTrail: false,
      container,
      body,
      label,
    };
  }

  private updateBot(ctx: ArenaContext, bot: MemoryBot, dtSec: number): void {
    if (bot.respawnTimer > 0) {
      bot.respawnTimer -= dtSec;
      if (bot.respawnTimer <= 0) {
        const respawnCell = this.findSafeBotRespawnCell(ctx.player.x, ctx.player.y, bot);
        const pos = this.cellCenter(respawnCell.col, respawnCell.row);
        bot.x = pos.x;
        bot.y = pos.y;
        bot.trail = [];
        bot.hasCrossedPlayerTrail = false;
        this.playerCrossedBots.delete(bot.id);
        bot.intent = 'loop-expand';
        bot.waypoints = [];
        bot.thinkTimer = 0.05;
        bot.label.setText(bot.name).setColor('#EDF2F4');
        // Claim 3x3 foothold without overwriting secured PASSWD.SYS
        for (const pt of this.collectAreaCoords(respawnCell.col, respawnCell.row, 1)) {
          if (this.passwdSecured && pt.col === this.passwdCol && pt.row === this.passwdRow) {
            continue;
          }
          this.grid[pt.row][pt.col] = bot.id;
        }
        bot.container.setPosition(bot.x, bot.y).setVisible(true);
        ctx.spawnPulseRing(bot.x, bot.y, 70, bot.color);
      }
      return;
    }

    if (bot.stunTimer > 0) {
      bot.stunTimer = Math.max(0, bot.stunTimer - dtSec);
      bot.body.setAlpha(0.4);
      return;
    }
    bot.body.setAlpha(0.95);

    const botCell = this.worldToCell(bot.x, bot.y) ?? { col: bot.spawnCol, row: bot.spawnRow };
    const playerCell = this.worldToCell(ctx.player.x, ctx.player.y - 12);

    // Smart tactical AI decision cycle (reactive to threats, hunts open trails, plans clean rectangular loops)
    bot.thinkTimer -= dtSec;
    const currentWp = bot.waypoints[0];
    const reachedWp =
      currentWp != null &&
      Phaser.Math.Distance.Between(bot.x, bot.y, this.cellCenter(currentWp.col, currentWp.row).x, this.cellCenter(currentWp.col, currentWp.row).y) <= 18;

    if (bot.thinkTimer <= 0 || reachedWp) {
      bot.thinkTimer = 0.35;
      const decision = decideBotAction({
        botId: bot.id,
        personality: bot.personality,
        botCell,
        botTrail: bot.trail,
        playerCell,
        playerTrail: this.playerTrail,
        rivalTrails: this.bots
          .filter((other) => other.id !== bot.id && other.respawnTimer <= 0)
          .map((other) => ({ id: other.id, trail: other.trail })),
        grid: this.grid,
        existingWaypoints: bot.waypoints,
        isTrailCrossedByPlayer: this.playerCrossedBots.has(bot.id),
        hasCrossedPlayerTrail: bot.hasCrossedPlayerTrail,
      });

      bot.intent = decision.intent;
      bot.waypoints = decision.waypoints;

      // Clear visual AI telegraphing so players can read bot intent and race status!
      if (this.playerCrossedBots.has(bot.id)) {
        bot.label.setText(`${bot.name} ««`).setColor('#F2B84B');
      } else if (bot.hasCrossedPlayerTrail) {
        bot.label.setText(`${bot.name} !!`).setColor('#FF6B6B');
      } else if (bot.intent === 'hunt-player-trail') {
        bot.label.setText(`${bot.name} !`).setColor('#FF6B6B');
      } else if (bot.intent === 'evade-bank') {
        bot.label.setText(`${bot.name} «`).setColor('#F2B84B');
      } else {
        bot.label.setText(bot.name).setColor('#EDF2F4');
      }

      const targetPos = this.cellCenter(decision.targetCell.col, decision.targetCell.row);
      const angle = Math.atan2(targetPos.y - bot.y, targetPos.x - bot.x);
      bot.dirX = Math.cos(angle);
      bot.dirY = Math.sin(angle);
    }

    const intentSpeedBoost =
      bot.intent === 'hunt-player-trail' ? 1.05 : bot.intent === 'evade-bank' ? 1.08 : 1.0;

    bot.x = Phaser.Math.Clamp(
      bot.x + bot.dirX * bot.speed * intentSpeedBoost * dtSec,
      this.gridBounds.left,
      this.gridBounds.right
    );
    bot.y = Phaser.Math.Clamp(
      bot.y + bot.dirY * bot.speed * intentSpeedBoost * dtSec,
      this.gridBounds.top,
      this.gridBounds.bottom
    );
    bot.container.setPosition(bot.x, bot.y);

    const cell = this.worldToCell(bot.x, bot.y);
    if (!cell) return;

    // Symmetric Trail-Race: if a bot crosses the player's open trail, it MARKS the player
    // and sprints home — the player only loses a shield if the bot reaches its own base FIRST!
    if (this.invulnTimer <= 0 && this.playerTrail.length > 0) {
      const hitPlayerTrail = this.playerTrail.some(
        (pt) => pt.col === cell.col && pt.row === cell.row
      );
      if (hitPlayerTrail && !bot.hasCrossedPlayerTrail) {
        bot.hasCrossedPlayerTrail = true;
        bot.thinkTimer = 0;
        ctx.sfx.playError();
        ctx.spawnBurst(bot.x, bot.y, 0xe05a4f, 10);
        ctx.spawnFloatingText(
          ctx.player.x,
          ctx.player.y - 42,
          `PERIGO! VOLTE AO VERDE ANTES DE ${bot.name}!`,
          '#FF9C94'
        );
      }
    }

    // Bot trail & loop capture (bots cannot overwrite secured PASSWD.SYS)
    if (this.passwdSecured && cell.col === this.passwdCol && cell.row === this.passwdRow) {
      return;
    }

    if (this.grid[cell.row][cell.col] === bot.id) {
      // Bot beat the player back to base -> cancels player's cut mark!
      if (this.playerCrossedBots.has(bot.id)) {
        this.playerCrossedBots.delete(bot.id);
        ctx.spawnFloatingText(bot.x, bot.y - 26, `${bot.name} CHEGOU À BASE!`, '#E8A849');
      }

      // If this bot had marked the player's open trail and beat the player home -> snap player's trail!
      if (bot.hasCrossedPlayerTrail) {
        bot.hasCrossedPlayerTrail = false;
        if (this.invulnTimer <= 0 && this.playerTrail.length > 0) {
          this.damagePlayerTrail(ctx);
        }
      }

      if (bot.trail.length > 0) {
        const res = captureEnclosedTerritory(this.grid, bot.trail, bot.id);
        this.grid = res.nextGrid;
        if (this.passwdSecured) {
          this.grid[this.passwdRow][this.passwdCol] = 'player';
        }
        bot.trail = [];
        bot.waypoints = [];
        bot.thinkTimer = 0.08;
      }
    } else {
      this.appendWatertightTrail(bot.trail, cell, bot.id);
    }
  }

  private damagePlayerTrail(ctx: ArenaContext): void {
    this.playerLives -= 1;
    this.invulnTimer = 1.65;
    this.playerTrail = [];
    this.playerCrossedBots.clear();
    for (const bot of this.bots) {
      bot.hasCrossedPlayerTrail = false;
    }
    ctx.resetCombo();
    ctx.sfx.playError();
    ctx.flashScreen(0xe05a4f, 0.2, 170);
    ctx.shakeCamera(0.009, 160);
    ctx.spawnBurst(ctx.player.x, ctx.player.y - 12, 0xe05a4f, 16);
    ctx.spawnFloatingText(ctx.player.x, ctx.player.y - 38, 'TRILHA CORTADA! -1 ESCUDO', '#FF9C94');
    const safe = this.findNearestOwnedCell('player', ctx.player.x, ctx.player.y) ?? { col: 2, row: 6 };
    if (this.grid[safe.row][safe.col] !== 'player') {
      this.claimArea(safe.col, safe.row, 1, 'player');
    }
    const safePos = this.cellCenter(safe.col, safe.row);
    ctx.player.setPosition(safePos.x, safePos.y);
    ctx.playerShadow.setPosition(safePos.x, safePos.y + 4);
  }

  private findSafeBotRespawnCell(
    playerX: number,
    playerY: number,
    bot: MemoryBot
  ): GridCoord {
    const candidates: readonly GridCoord[] = [
      { col: bot.spawnCol, row: bot.spawnRow },
      { col: 21, row: 1 },
      { col: 21, row: 11 },
      { col: 13, row: 1 },
      { col: 13, row: 11 },
      { col: 2, row: 1 },
      { col: 2, row: 11 },
    ];
    let best = candidates[0];
    let bestScore = Number.NEGATIVE_INFINITY;
    for (const c of candidates) {
      const pos = this.cellCenter(c.col, c.row);
      const distToPlayer = Phaser.Math.Distance.Between(playerX, playerY, pos.x, pos.y);
      const neutralBonus = this.grid[c.row][c.col] === 'neutral' ? 400 : 0;
      const nonPlayerBonus = this.grid[c.row][c.col] !== 'player' ? 250 : 0;
      const score = distToPlayer + neutralBonus + nonPlayerBonus;
      if (score > bestScore) {
        bestScore = score;
        best = c;
      }
    }
    return best;
  }

  private findNearestOwnedCell(
    owner: Exclude<MemoryCellOwner, 'neutral'>,
    worldX: number,
    worldY: number
  ): GridCoord | null {
    let best: GridCoord | null = null;
    let minDist = Number.POSITIVE_INFINITY;
    for (let r = 0; r < this.rows; r += 1) {
      for (let c = 0; c < this.cols; c += 1) {
        if (this.grid[r][c] !== owner) continue;
        const pos = this.cellCenter(c, r);
        const d = Phaser.Math.Distance.Between(worldX, worldY, pos.x, pos.y);
        if (d < minDist) {
          minDist = d;
          best = { col: c, row: r };
        }
      }
    }
    return best;
  }

  private claimArea(
    centerCol: number,
    centerRow: number,
    radius: number,
    owner: MemoryCellOwner,
    addFlash = false
  ): void {
    for (let r = centerRow - radius; r <= centerRow + radius; r += 1) {
      for (let c = centerCol - radius; c <= centerCol + radius; c += 1) {
        if (r >= 0 && r < this.rows && c >= 0 && c < this.cols) {
          this.grid[r][c] = owner;
          if (addFlash) {
            this.flashes.push({ col: c, row: r, alpha: 0.75, color: 0x6dffb3 });
          }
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

  private worldToCell(x: number, y: number): GridCoord | null {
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
        if (owner === 'player') playerCells += 1;
        else if (owner === 'bot1' || owner === 'bot2' || owner === 'bot3') botCells += 1;
      }
    }
    return {
      playerPct: Math.round((playerCells / total) * 100),
      botPct: Math.round((botCells / total) * 100),
    };
  }

  private redrawTugBar(stats: { playerPct: number; botPct: number }): void {
    const g = this.tugBarGraphics;
    if (!g) return;
    const barX = this.gridOriginX;
    const barY = 138;
    const barW = this.cols * this.cellW;
    const barH = 16;

    g.clear();
    g.fillStyle(0x111b26, 0.96);
    g.fillRect(barX, barY, barW, barH);

    // Player green progress from left
    const playerW = Math.round((stats.playerPct / 100) * barW);
    if (playerW > 0) {
      g.fillStyle(0x38e58c, 0.92);
      g.fillRect(barX, barY, playerW, barH);
    }

    // Bots crimson/amber progress from right
    const botW = Math.round((stats.botPct / 100) * barW);
    if (botW > 0) {
      g.fillStyle(0xe05a4f, 0.88);
      g.fillRect(barX + barW - botW, barY, botW, barH);
    }

    // Crisp outer frame + bright 50% WIN GOAL vertical marker!
    g.lineStyle(1.5, 0x2c4054, 0.9);
    g.strokeRect(barX, barY, barW, barH);
    const goalX = barX + Math.round((this.targetWinPct / 100) * barW);
    g.lineStyle(3, 0xedf2f4, 1);
    g.lineBetween(goalX, barY - 4, goalX, barY + barH + 4);

    const shields =
      '● '.repeat(Math.max(0, this.playerLives)).trim() +
      (this.playerLives < this.maxLives
        ? ' ' + '○ '.repeat(this.maxLives - this.playerLives).trim()
        : '');
    this.tugLeftLabel?.setText(`SUA RAM: ${stats.playerPct}%`);
    this.tugRightLabel?.setText(`BOTS: ${stats.botPct}%  ·  ESCUDOS: ${shields.trim()}`);
  }

  private redrawGrid(): void {
    const g = this.gridGraphics;
    if (!g) return;
    g.clear();

    const pulseAlpha = 0.58 + Math.sin(this.pulseTime * 9) * 0.25;

    for (let r = 0; r < this.rows; r += 1) {
      for (let c = 0; c < this.cols; c += 1) {
        const x = this.gridOriginX + c * this.cellW;
        const y = this.gridOriginY + r * this.cellH;
        const owner = this.grid[r][c];

        let fill = 0x101923;
        let alpha = 0.88;
        let stroke = 0x1e2e3e;

        if (owner === 'player') {
          fill = 0x175a3b;
          alpha = 0.94;
          stroke = 0x38e58c;
        } else if (owner === 'bot1') {
          fill = 0x591e20;
          alpha = 0.92;
          stroke = 0xe05a4f;
        } else if (owner === 'bot2') {
          fill = 0x5c3e16;
          alpha = 0.92;
          stroke = 0xe8a849;
        } else if (owner === 'bot3') {
          fill = 0x3b1f59;
          alpha = 0.92;
          stroke = 0xb56bff;
        }

        g.fillStyle(fill, alpha);
        g.fillRect(x + 2, y + 2, this.cellW - 4, this.cellH - 4);
        if (owner !== 'neutral') {
          // Subtle illuminated top specular bevel on claimed mainframe RAM cells
          g.fillStyle(stroke, 0.22);
          g.fillRect(x + 3, y + 3, this.cellW - 6, 4);
        }
        g.lineStyle(1, stroke, owner === 'neutral' ? 0.35 : 0.78);
        g.strokeRect(x + 2, y + 2, this.cellW - 4, this.cellH - 4);
      }
    }

    // Draw glowing bot active trails (marked bots pulse urgent gold to signal Race-to-Base!)
    for (const bot of this.bots) {
      if (bot.respawnTimer > 0) continue;
      const markedByPlayer = this.playerCrossedBots.has(bot.id);
      for (const pt of bot.trail) {
        const x = this.gridOriginX + pt.col * this.cellW;
        const y = this.gridOriginY + pt.row * this.cellH;
        g.fillStyle(markedByPlayer ? 0xf2b84b : bot.trailColor, pulseAlpha);
        g.fillRect(x + 6, y + 6, this.cellW - 12, this.cellH - 12);
        g.lineStyle(markedByPlayer ? 2.5 : 2, markedByPlayer ? 0xfff3b0 : 0xffffff, 0.88);
        g.strokeRect(x + 6, y + 6, this.cellW - 12, this.cellH - 12);
      }
    }

    // Draw player's bright pulsing cyan-green active loop trail (flashes coral-amber if a bot marked you!)
    const playerInRaceDanger = this.bots.some((b) => b.respawnTimer <= 0 && b.hasCrossedPlayerTrail);
    for (const pt of this.playerTrail) {
      const x = this.gridOriginX + pt.col * this.cellW;
      const y = this.gridOriginY + pt.row * this.cellH;
      g.fillStyle(playerInRaceDanger ? 0xff7b6b : 0x2ce5c6, pulseAlpha);
      g.fillRect(x + 5, y + 5, this.cellW - 10, this.cellH - 10);
      g.lineStyle(2, playerInRaceDanger ? 0xf2b84b : 0xedf2f4, 0.92);
      g.strokeRect(x + 5, y + 5, this.cellW - 10, this.cellH - 10);
    }

    // Draw capture cascade flashes
    for (const f of this.flashes) {
      const x = this.gridOriginX + f.col * this.cellW;
      const y = this.gridOriginY + f.row * this.cellH;
      g.fillStyle(f.color, f.alpha * 0.55);
      g.fillRect(x + 2, y + 2, this.cellW - 4, this.cellH - 4);
    }

    // Highlight central PASSWD.SYS golden bonus vault with pulsing outer halo
    const vx = this.gridOriginX + this.passwdCol * this.cellW;
    const vy = this.gridOriginY + this.passwdRow * this.cellH;
    const vaultHalo = 4 + Math.sin(this.pulseTime * 5) * 3;
    g.lineStyle(2, this.passwdSecured ? 0x38e58c : 0xe8a849, 0.38);
    g.strokeRect(
      vx - vaultHalo,
      vy - vaultHalo,
      this.cellW + vaultHalo * 2,
      this.cellH + vaultHalo * 2
    );
    g.lineStyle(2.5, this.passwdSecured ? 0x38e58c : 0xe8a849, 1);
    g.strokeRect(vx + 1, vy + 1, this.cellW - 2, this.cellH - 2);
  }

  destroy(): void {
    this.gridGraphics?.destroy();
    this.tugBarGraphics?.destroy();
    this.tugLeftLabel?.destroy();
    this.tugRightLabel?.destroy();
    this.onboardingHint?.destroy();
    this.pulseReadyIndicator?.destroy();
    this.passwdLabel?.destroy();
    for (const bot of this.bots) {
      bot.container.destroy();
    }
    this.bots = [];
  }
}
