import Phaser from 'phaser';
import { ArenaContext, ArenaMode } from '../arena-mode.interface';

// ============================================================================
// M1 OPÇÃO 3 — FROGGER: TRAVESSIA DO CABO SUBMARINO (< 1950)
// ============================================================================

interface ScannerBar {
  x: number;
  readonly y: number;
  readonly width: number;
  readonly speed: number;
  readonly rect: Phaser.GameObjects.Rectangle;
}

export class TelegraphFroggerMode implements ArenaMode {
  readonly title = 'TRAVESSIA DO CABO SUBMARINO — Estilo Frogger';
  readonly subtitle = 'MÁQUINA 01 · OPÇÃO 3 · STEALTH TELEGRÁFICO';
  readonly objectiveText =
    'Atravesse as 4 faixas de escuta até a zona verde no topo 3 vezes! ESPAÇO ativa Camuflagem Cifrada (1,5s).';
  readonly controlsText = 'WASD / Setas: Atravessar · ESPAÇO: Camuflagem Cifrada (imune por 1,5s)';
  readonly accentColor = 0xe8a849;
  readonly durationSec = 38;

  private scanners: ScannerBar[] = [];
  private delivered = 0;
  private readonly targetDeliveries = 3;
  private lives = 3;
  private stealthTimer = 0;
  private stealthCooldown = 0;
  private hitCooldown = 0;
  private finished = false;

  create(ctx: ArenaContext): void {
    const { scene } = ctx;
    this.finished = false;
    this.delivered = 0;
    this.lives = 3;
    this.stealthTimer = 0;
    this.stealthCooldown = 0;
    this.hitCooldown = 0;
    this.scanners = [];

    scene.add.image(0, 0, 'era01-bg-far').setOrigin(0, 0).setAlpha(0.28).setDepth(1);

    // Top destination zone (Embaixada Segura) & Bottom start zone
    const g = scene.add.graphics().setDepth(4);
    g.fillStyle(0x143828, 0.85);
    g.fillRect(100, 126, 1080, 62);
    g.lineStyle(2, 0x38e58c, 0.85);
    g.strokeRect(100, 126, 1080, 62);

    g.fillStyle(0x101a24, 0.85);
    g.fillRect(100, 584, 1080, 64);
    g.lineStyle(1.5, 0x38e58c, 0.45);
    g.strokeRect(100, 584, 1080, 64);

    scene.add
      .text(640, 156, 'TERMINAL DIPLOMÁTICO SEGURO — ENTREGUE O DESPACHO AQUI', {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#38E58C',
      })
      .setOrigin(0.5)
      .setDepth(6);

    const laneConfigs = [
      { y: 245, speed: 240, count: 3, width: 140 },
      { y: 335, speed: -280, count: 3, width: 155 },
      { y: 425, speed: 260, count: 3, width: 145 },
      { y: 515, speed: -220, count: 3, width: 165 },
    ];

    for (const lane of laneConfigs) {
      g.fillStyle(0x0c131b, 0.72);
      g.fillRect(100, lane.y - 34, 1080, 68);
      g.lineStyle(1, 0x263847, 0.5);
      g.strokeRect(100, lane.y - 34, 1080, 68);

      for (let i = 0; i < lane.count; i += 1) {
        const x = 160 + i * 360;
        const rect = scene.add
          .rectangle(x, lane.y, lane.width, 32, 0xe05a4f, 0.82)
          .setStrokeStyle(2, 0xffd166, 0.9)
          .setDepth(14);
        this.scanners.push({ x, y: lane.y, width: lane.width, speed: lane.speed, rect });
      }
    }

    ctx.player.setPosition(640, 622).setScale(1.45).setDepth(24);
    ctx.playerShadow.setPosition(640, 625).setScale(0.72).setDepth(23);
  }

  update(ctx: ArenaContext, dtSec: number, timeRemainingSec: number): void {
    if (this.finished) {
      return;
    }

    this.stealthTimer = Math.max(0, this.stealthTimer - dtSec);
    this.stealthCooldown = Math.max(0, this.stealthCooldown - dtSec);
    this.hitCooldown = Math.max(0, this.hitCooldown - dtSec);

    if (ctx.input.actionPressed && this.stealthCooldown <= 0) {
      this.stealthTimer = 1.5;
      this.stealthCooldown = 3.5;
      ctx.spawnPulseRing(ctx.player.x, ctx.player.y - 12, 80, 0x38e58c);
      ctx.spawnFloatingText(ctx.player.x, ctx.player.y - 40, 'CIFRAGEM ATIVA!', '#38E58C');
    }

    ctx.player.setAlpha(this.stealthTimer > 0 ? 0.45 : 1);

    let vx = (ctx.input.right ? 1 : 0) - (ctx.input.left ? 1 : 0);
    let vy = (ctx.input.down ? 1 : 0) - (ctx.input.up ? 1 : 0);
    if (vx !== 0 && vy !== 0) {
      vx *= 0.7071;
      vy *= 0.7071;
    }
    ctx.setPlayerMotion(vx * 300, vy * 290, dtSec, new Phaser.Geom.Rectangle(125, 155, 1030, 480));

    for (const sc of this.scanners) {
      sc.x += sc.speed * dtSec;
      if (sc.speed > 0 && sc.x > 1220) {
        sc.x = 60;
      } else if (sc.speed < 0 && sc.x < 60) {
        sc.x = 1220;
      }
      sc.rect.setPosition(sc.x, sc.y);

      const hit =
        this.stealthTimer <= 0 &&
        this.hitCooldown <= 0 &&
        Math.abs(ctx.player.x - sc.x) <= sc.width / 2 + 16 &&
        Math.abs(ctx.player.y - 14 - sc.y) <= 24;

      if (hit) {
        this.lives -= 1;
        this.hitCooldown = 1.2;
        ctx.shakeCamera(0.008, 150);
        ctx.spawnBurst(ctx.player.x, ctx.player.y - 12, 0xe05a4f, 12);
        ctx.spawnFloatingText(ctx.player.x, ctx.player.y - 36, 'GRAMPO INTERCEPTOU!', '#FF9C94');
        ctx.player.setPosition(640, 622);
        ctx.playerShadow.setPosition(640, 625);
      }
    }

    // Reached safe terminal at top!
    if (ctx.player.y <= 185) {
      this.delivered += 1;
      ctx.spawnPulseRing(ctx.player.x, 160, 100, 0x38e58c);
      ctx.spawnBurst(ctx.player.x, 160, 0x38e58c, 14);
      ctx.spawnFloatingText(ctx.player.x, 150, `DESPACHO ${this.delivered}/${this.targetDeliveries} ENTREGUE!`, '#38E58C');
      ctx.player.setPosition(640, 622);
      ctx.playerShadow.setPosition(640, 625);
    }

    ctx.updateHud({
      progressPercent: Math.round((this.delivered / this.targetDeliveries) * 100),
      progressLabel: `DESPACHOS ENTREGUES: ${this.delivered} / ${this.targetDeliveries}`,
      timeRemainingSec,
      statusText:
        this.stealthCooldown <= 0
          ? `VIDAS: ${this.lives}/3 · CIFRA [ESPAÇO] PRONTA`
          : `VIDAS: ${this.lives}/3 · RECARGA ${this.stealthCooldown.toFixed(1)}s`,
      statusColorHex: this.lives > 1 ? '#38E58C' : '#FF9C94',
    });

    if (this.delivered >= this.targetDeliveries) {
      this.finished = true;
      ctx.finish({
        passed: true,
        scoreBonus: this.lives * 10,
        summaryMetric: '3 despachos diplomáticos atravessaram o cabo submarino sem vazamento',
      });
    } else if (this.lives <= 0 || timeRemainingSec <= 0) {
      this.finished = true;
      ctx.finish({
        passed: false,
        scoreBonus: 0,
        summaryMetric:
          this.lives <= 0
            ? 'Interceptações no cabo submarino comprometeram os despachos'
            : `Apenas ${this.delivered}/${this.targetDeliveries} despachos entregues no prazo`,
      });
    }
  }

  destroy(): void {
    for (const sc of this.scanners) {
      sc.rect.destroy();
    }
    this.scanners = [];
  }
}

// ============================================================================
// M2 OPÇÃO 3 — BREAKOUT / ARKANOID: AUDITORIA DE CARTÕES PERFURADOS (1960s)
// ============================================================================

interface PunchBrick {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  alive: boolean;
  readonly rect: Phaser.GameObjects.Rectangle;
}

export class PunchcardBreakoutMode implements ArenaMode {
  readonly title = 'AUDITORIA DE CARTÕES PERFURADOS — Estilo Breakout';
  readonly subtitle = 'MÁQUINA 02 · OPÇÃO 3 · ARKANOID DE MAINFRAME';
  readonly objectiveText =
    'Rebata o Pulso de Auditoria com seu personagem para destruir os 18 cartões corrompidos no topo sem deixar cair!';
  readonly controlsText = 'A / D ou ← / →: Mover Defletor · ESPAÇO: Impulso no Pulso';
  readonly accentColor = 0x38e58c;
  readonly durationSec = 42;

  private bricks: PunchBrick[] = [];
  private paddle?: Phaser.GameObjects.Rectangle;
  private ball?: Phaser.GameObjects.Arc;
  private ballX = 640;
  private ballY = 520;
  private ballVx = 240;
  private ballVy = -310;
  private lives = 3;
  private destroyedCount = 0;
  private finished = false;

  create(ctx: ArenaContext): void {
    const { scene } = ctx;
    this.finished = false;
    this.bricks = [];
    this.lives = 3;
    this.destroyedCount = 0;

    scene.add.image(0, 0, 'era01-bg-far').setOrigin(0, 0).setAlpha(0.24).setDepth(1);

    const frame = scene.add.graphics().setDepth(4);
    frame.fillStyle(0x0a1118, 0.88);
    frame.fillRect(140, 128, 1000, 540);
    frame.lineStyle(2, 0x38e58c, 0.45);
    frame.strokeRect(140, 128, 1000, 540);

    const colors = [0xe05a4f, 0xe8a849, 0x38e58c];
    for (let r = 0; r < 3; r += 1) {
      for (let c = 0; c < 6; c += 1) {
        const w = 136;
        const h = 34;
        const x = 235 + c * 158;
        const y = 185 + r * 48;
        const rect = scene.add
          .rectangle(x, y, w, h, colors[r], 0.85)
          .setStrokeStyle(1.5, 0xffffff, 0.55)
          .setDepth(10);
        this.bricks.push({ x, y, w, h, alive: true, rect });
      }
    }

    this.paddle = scene.add
      .rectangle(640, 588, 148, 16, 0x38e58c, 0.95)
      .setStrokeStyle(2, 0xffffff, 0.85)
      .setDepth(18);

    this.ballX = 640;
    this.ballY = 550;
    this.ballVx = 235;
    this.ballVy = -320;
    this.ball = scene.add
      .circle(this.ballX, this.ballY, 10, 0x38e58c, 1)
      .setStrokeStyle(2, 0xffffff, 0.95)
      .setDepth(20);

    ctx.player.setPosition(640, 646).setScale(1.4).setDepth(24);
    ctx.playerShadow.setPosition(640, 650).setScale(0.7).setDepth(23);
  }

  update(ctx: ArenaContext, dtSec: number, timeRemainingSec: number): void {
    if (this.finished) {
      return;
    }

    const vx = ((ctx.input.right ? 1 : 0) - (ctx.input.left ? 1 : 0)) * 520;
    ctx.setPlayerMotion(vx, 0, dtSec, new Phaser.Geom.Rectangle(220, 646, 840, 1));
    this.paddle?.setPosition(ctx.player.x, 588);

    if (ctx.input.actionPressed) {
      this.ballVy *= 1.08;
      ctx.spawnPulseRing(ctx.player.x, 588, 65, 0x38e58c);
    }

    this.ballX += this.ballVx * dtSec;
    this.ballY += this.ballVy * dtSec;

    // Wall bounces
    if (this.ballX <= 152) {
      this.ballX = 152;
      this.ballVx = Math.abs(this.ballVx);
    } else if (this.ballX >= 1128) {
      this.ballX = 1128;
      this.ballVx = -Math.abs(this.ballVx);
    }
    if (this.ballY <= 140) {
      this.ballY = 140;
      this.ballVy = Math.abs(this.ballVy);
    }

    // Paddle bounce
    if (
      this.ballVy > 0 &&
      this.ballY >= 572 &&
      this.ballY <= 604 &&
      Math.abs(this.ballX - ctx.player.x) <= 84
    ) {
      const rel = (this.ballX - ctx.player.x) / 76;
      this.ballVx = Phaser.Math.Clamp(rel * 390, -390, 390);
      this.ballVy = -Math.max(310, Math.abs(this.ballVy));
      ctx.spawnBurst(this.ballX, 582, 0x38e58c, 6);
    }

    // Brick collisions
    for (const brick of this.bricks) {
      if (!brick.alive) {
        continue;
      }
      if (
        Math.abs(this.ballX - brick.x) <= brick.w / 2 + 10 &&
        Math.abs(this.ballY - brick.y) <= brick.h / 2 + 10
      ) {
        brick.alive = false;
        brick.rect.destroy();
        this.destroyedCount += 1;
        this.ballVy = -this.ballVy;
        ctx.spawnBurst(brick.x, brick.y, 0x38e58c, 8);
        break;
      }
    }

    // Missed ball
    if (this.ballY > 668) {
      this.lives -= 1;
      ctx.shakeCamera(0.007, 140);
      ctx.spawnFloatingText(ctx.player.x, 540, 'PULSO PERDIDO!', '#FF9C94');
      this.ballX = ctx.player.x;
      this.ballY = 540;
      this.ballVx = (Math.random() < 0.5 ? -1 : 1) * 230;
      this.ballVy = -310;
    }

    this.ball?.setPosition(this.ballX, this.ballY);

    ctx.updateHud({
      progressPercent: Math.round((this.destroyedCount / this.bricks.length) * 100),
      progressLabel: `CARTÕES AUDITADOS: ${this.destroyedCount} / ${this.bricks.length}`,
      timeRemainingSec,
      statusText: `INTEGRIDADE BARRAMENTO: ${this.lives}/3`,
      statusColorHex: this.lives > 1 ? '#38E58C' : '#FF9C94',
    });

    if (this.destroyedCount >= this.bricks.length) {
      this.finished = true;
      ctx.finish({
        passed: true,
        scoreBonus: this.lives * 10,
        summaryMetric: 'Todos os 18 lotes de cartões perfurados corrompidos foram auditados e limpos',
      });
    } else if (this.lives <= 0 || timeRemainingSec <= 0) {
      this.finished = true;
      ctx.finish({
        passed: false,
        scoreBonus: 0,
        summaryMetric: `Restaram ${this.bricks.length - this.destroyedCount} cartões corrompidos na fila do mainframe`,
      });
    }
  }

  destroy(): void {
    for (const b of this.bricks) {
      if (b.alive) {
        b.rect.destroy();
      }
    }
    this.paddle?.destroy();
    this.ball?.destroy();
    this.bricks = [];
  }
}

// ============================================================================
// M3 OPÇÃO 2 — PAC-MAN CIBERNÉTICO: LABIRINTO CREEPER & REAPER (1971–1972)
// ============================================================================

interface MazeOrb {
  readonly x: number;
  readonly y: number;
  readonly isPower: boolean;
  collected: boolean;
  readonly sprite: Phaser.GameObjects.Arc;
}

interface CreeperBot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alive: boolean;
  readonly container: Phaser.GameObjects.Container;
  readonly body: Phaser.GameObjects.Rectangle;
}

export class ReaperMazeMode implements ArenaMode {
  readonly title = 'LABIRINTO CREEPER & REAPER — Estilo Pac-Man';
  readonly subtitle = 'MÁQUINA 03 · OPÇÃO 2 · PRIMEIRO WORM VS PRIMEIRO ANTIVÍRUS';
  readonly objectiveText =
    'Colete os 12 pacotes de dados no labirinto! Pegue um Orbe REAPER grande (verde) para caçar e purgar os bots Creeper!';
  readonly controlsText = 'WASD / Setas: Correr no Labirinto · Orbe REAPER ativa Modo Caçador (6s)';
  readonly accentColor = 0x38e58c;
  readonly durationSec = 40;

  private walls: Phaser.Geom.Rectangle[] = [];
  private orbs: MazeOrb[] = [];
  private creepers: CreeperBot[] = [];
  private collectedDots = 0;
  private readonly targetDots = 12;
  private reaperPowerTimer = 0;
  private lives = 3;
  private hitCooldown = 0;
  private finished = false;

  create(ctx: ArenaContext): void {
    const { scene } = ctx;
    this.finished = false;
    this.collectedDots = 0;
    this.reaperPowerTimer = 0;
    this.lives = 3;
    this.hitCooldown = 0;
    this.orbs = [];
    this.creepers = [];

    scene.add.image(0, 0, 'era01-bg-far').setOrigin(0, 0).setAlpha(0.2).setDepth(1);

    // Symmetrical server-rack walls
    this.walls = [
      new Phaser.Geom.Rectangle(280, 230, 180, 32),
      new Phaser.Geom.Rectangle(820, 230, 180, 32),
      new Phaser.Geom.Rectangle(540, 345, 200, 36),
      new Phaser.Geom.Rectangle(280, 495, 180, 32),
      new Phaser.Geom.Rectangle(820, 495, 180, 32),
    ];

    const g = scene.add.graphics().setDepth(5);
    g.fillStyle(0x0a1017, 0.92);
    g.fillRect(130, 132, 1020, 520);
    g.lineStyle(2, 0x38e58c, 0.55);
    g.strokeRect(130, 132, 1020, 520);

    for (const w of this.walls) {
      g.fillStyle(0x1b2c3b, 1);
      g.fillRect(w.x, w.y, w.width, w.height);
      g.lineStyle(2, 0x38e58c, 0.7);
      g.strokeRect(w.x, w.y, w.width, w.height);
    }

    // 12 normal data dots + 2 big REAPER power orbs
    const dotCoords = [
      [210, 185], [470, 185], [810, 185], [1070, 185],
      [210, 390], [410, 390], [870, 390], [1070, 390],
      [210, 595], [470, 595], [810, 595], [1070, 595],
    ];
    for (const [x, y] of dotCoords) {
      const sprite = scene.add.circle(x, y, 8, 0xe8a849, 0.95).setDepth(10);
      this.orbs.push({ x, y, isPower: false, collected: false, sprite });
    }

    const powerCoords = [
      [640, 190],
      [640, 590],
    ];
    for (const [x, y] of powerCoords) {
      const sprite = scene.add
        .circle(x, y, 16, 0x38e58c, 0.92)
        .setStrokeStyle(3, 0xffffff, 0.9)
        .setDepth(12);
      this.orbs.push({ x, y, isPower: true, collected: false, sprite });
    }

    // 2 Creeper bots patrolling the maze
    this.creepers = [
      this.makeCreeper(scene, 240, 300, 155, 115),
      this.makeCreeper(scene, 1040, 440, -150, -125),
    ];

    ctx.player.setPosition(640, 455).setScale(1.45).setDepth(24);
    ctx.playerShadow.setPosition(640, 459).setScale(0.72).setDepth(23);
  }

  update(ctx: ArenaContext, dtSec: number, timeRemainingSec: number): void {
    if (this.finished) {
      return;
    }

    this.reaperPowerTimer = Math.max(0, this.reaperPowerTimer - dtSec);
    this.hitCooldown = Math.max(0, this.hitCooldown - dtSec);

    let vx = (ctx.input.right ? 1 : 0) - (ctx.input.left ? 1 : 0);
    let vy = (ctx.input.down ? 1 : 0) - (ctx.input.up ? 1 : 0);
    if (vx !== 0 && vy !== 0) {
      vx *= 0.7071;
      vy *= 0.7071;
    }

    const prevX = ctx.player.x;
    const prevY = ctx.player.y;
    const speed = this.reaperPowerTimer > 0 ? 335 : 290;
    ctx.setPlayerMotion(vx * speed, vy * speed, dtSec, new Phaser.Geom.Rectangle(155, 160, 970, 465));

    // Simple wall slide collision
    for (const w of this.walls) {
      if (Phaser.Geom.Rectangle.Contains(new Phaser.Geom.Rectangle(w.x - 18, w.y - 12, w.width + 36, w.height + 34), ctx.player.x, ctx.player.y)) {
        ctx.player.setPosition(prevX, prevY);
        ctx.playerShadow.setPosition(prevX, prevY + 4);
        break;
      }
    }

    // Collect orbs
    for (const orb of this.orbs) {
      if (orb.collected) {
        continue;
      }
      if (Phaser.Math.Distance.Between(ctx.player.x, ctx.player.y - 12, orb.x, orb.y) <= 34) {
        orb.collected = true;
        orb.sprite.destroy();
        if (orb.isPower) {
          this.reaperPowerTimer = 6.0;
          ctx.spawnPulseRing(orb.x, orb.y, 130, 0x38e58c);
          ctx.spawnFloatingText(orb.x, orb.y - 26, 'MODO REAPER ATIVO! CACE OS CREEPERS!', '#38E58C');
        } else {
          this.collectedDots += 1;
          ctx.spawnBurst(orb.x, orb.y, 0xe8a849, 6);
        }
      }
    }

    // Move Creepers
    for (const bot of this.creepers) {
      if (!bot.alive) {
        continue;
      }
      bot.body.setFillStyle(this.reaperPowerTimer > 0 ? 0x38a3e5 : 0xe05a4f, 0.92);
      bot.x += bot.vx * dtSec;
      bot.y += bot.vy * dtSec;
      if (bot.x <= 160 || bot.x >= 1120) bot.vx = -bot.vx;
      if (bot.y <= 160 || bot.y >= 620) bot.vy = -bot.vy;
      bot.container.setPosition(bot.x, bot.y);

      if (Phaser.Math.Distance.Between(ctx.player.x, ctx.player.y - 12, bot.x, bot.y) <= 36) {
        if (this.reaperPowerTimer > 0) {
          bot.alive = false;
          bot.container.destroy();
          ctx.spawnBurst(bot.x, bot.y, 0x38e58c, 16);
          ctx.spawnFloatingText(bot.x, bot.y - 24, 'CREEPER PURGADO PELO REAPER!', '#38E58C');
        } else if (this.hitCooldown <= 0) {
          this.lives -= 1;
          this.hitCooldown = 1.4;
          ctx.shakeCamera(0.008, 150);
          ctx.spawnBurst(ctx.player.x, ctx.player.y - 12, 0xe05a4f, 12);
          ctx.spawnFloatingText(ctx.player.x, ctx.player.y - 36, 'CREEPER INFECTOU!', '#FF9C94');
          ctx.player.setPosition(640, 455);
          ctx.playerShadow.setPosition(640, 459);
        }
      }
    }

    const aliveCreepers = this.creepers.filter((c) => c.alive).length;
    ctx.updateHud({
      progressPercent: Math.round((this.collectedDots / this.targetDots) * 100),
      progressLabel: `PACOTES: ${this.collectedDots}/${this.targetDots} · CREEPERS: ${aliveCreepers}`,
      timeRemainingSec,
      statusText:
        this.reaperPowerTimer > 0
          ? `MODO REAPER: ${this.reaperPowerTimer.toFixed(1)}s`
          : `VIDAS: ${this.lives}/3`,
      statusColorHex: this.reaperPowerTimer > 0 ? '#38E58C' : '#E8A849',
    });

    if (this.collectedDots >= this.targetDots || aliveCreepers === 0) {
      this.finished = true;
      ctx.finish({
        passed: true,
        scoreBonus: (this.lives + (2 - aliveCreepers)) * 8,
        summaryMetric:
          aliveCreepers === 0
            ? 'Todos os bots Creeper foram purgados pelo módulo Reaper no labirinto!'
            : 'Todos os 12 pacotes de integridade da ARPANET foram recuperados!',
      });
    } else if (this.lives <= 0 || timeRemainingSec <= 0) {
      this.finished = true;
      ctx.finish({
        passed: false,
        scoreBonus: 0,
        summaryMetric: 'Os bots Creeper dominaram o labirinto antes da limpeza pelo Reaper',
      });
    }
  }

  private makeCreeper(scene: Phaser.Scene, x: number, y: number, vx: number, vy: number): CreeperBot {
    const body = scene.add.rectangle(0, 0, 30, 30, 0xe05a4f, 0.92).setStrokeStyle(2, 0xffffff, 0.8);
    const label = scene.add
      .text(0, -23, 'CREEPER', {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#FF9C94',
      })
      .setOrigin(0.5);
    const container = scene.add.container(x, y, [body, label]).setDepth(20);
    return { x, y, vx, vy, alive: true, container, body };
  }

  destroy(): void {
    for (const o of this.orbs) {
      if (!o.collected) o.sprite.destroy();
    }
    for (const c of this.creepers) {
      if (c.alive) c.container.destroy();
    }
    this.orbs = [];
    this.creepers = [];
  }
}

// ============================================================================
// M4 OPÇÃO 2 — SPACE INVADERS: PORT INVADERS (CHUVA DE EXPLOITS 2000s)
// ============================================================================

interface InvaderUnit {
  x: number;
  y: number;
  alive: boolean;
  readonly container: Phaser.GameObjects.Container;
}

interface BoltProj {
  x: number;
  y: number;
  readonly vy: number;
  readonly isPlayer: boolean;
  readonly rect: Phaser.GameObjects.Rectangle;
}

export class PortInvadersMode implements ArenaMode {
  readonly title = 'PORT INVADERS — Estilo Space Invaders';
  readonly subtitle = 'MÁQUINA 04 · OPÇÃO 2 · DEFESA CONTRA EXPLOITS & TROJANS';
  readonly objectiveText =
    'Mova-se na base e aperte ESPAÇO para disparar Filtros Stateful eliminando os 15 Exploits antes que atinjam a LAN!';
  readonly controlsText = 'A / D ou ← / →: Mover · ESPAÇO: Disparar Filtro Stateful';
  readonly accentColor = 0xe8a849;
  readonly durationSec = 40;

  private invaders: InvaderUnit[] = [];
  private bolts: BoltProj[] = [];
  private formationDir = 1;
  private fireCooldown = 0;
  private enemyFireTimer = 1.1;
  private lives = 3;
  private eliminated = 0;
  private finished = false;

  create(ctx: ArenaContext): void {
    const { scene } = ctx;
    this.finished = false;
    this.invaders = [];
    this.bolts = [];
    this.formationDir = 1;
    this.fireCooldown = 0;
    this.enemyFireTimer = 1.0;
    this.lives = 3;
    this.eliminated = 0;

    scene.add.image(0, 0, 'era01-bg-far').setOrigin(0, 0).setAlpha(0.28).setDepth(1);
    scene.add.rectangle(640, 588, 1080, 3, 0x38e58c, 0.5).setDepth(5);

    const names = ['BLASTER', 'TROJAN', 'SPAMBOT'];
    const colors = [0xe05a4f, 0xe8a849, 0xd96b8a];
    for (let r = 0; r < 3; r += 1) {
      for (let c = 0; c < 5; c += 1) {
        const x = 320 + c * 155;
        const y = 175 + r * 60;
        const box = scene.add.rectangle(0, 0, 96, 32, colors[r], 0.9).setStrokeStyle(1.5, 0xffffff, 0.7);
        const txt = scene.add
          .text(0, 0, names[r], {
            fontFamily: '"Cascadia Code", Consolas, monospace',
            fontSize: '11px',
            fontStyle: 'bold',
            color: '#0A0E12',
          })
          .setOrigin(0.5);
        const container = scene.add.container(x, y, [box, txt]).setDepth(14);
        this.invaders.push({ x, y, alive: true, container });
      }
    }

    ctx.player.setPosition(640, 640).setScale(1.65).setDepth(24);
    ctx.playerShadow.setPosition(640, 644).setScale(0.8).setDepth(23);
  }

  update(ctx: ArenaContext, dtSec: number, timeRemainingSec: number): void {
    if (this.finished) {
      return;
    }

    this.fireCooldown = Math.max(0, this.fireCooldown - dtSec);
    const vx = ((ctx.input.right ? 1 : 0) - (ctx.input.left ? 1 : 0)) * 420;
    ctx.setPlayerMotion(vx, 0, dtSec, new Phaser.Geom.Rectangle(140, 640, 1000, 1));

    if ((ctx.input.actionPressed || ctx.input.actionHeld) && this.fireCooldown <= 0) {
      this.fireCooldown = 0.24;
      const rect = ctx.scene.add.rectangle(ctx.player.x, 578, 6, 22, 0x38e58c, 1).setDepth(18);
      this.bolts.push({ x: ctx.player.x, y: 578, vy: -520, isPlayer: true, rect });
    }

    // Move invader formation
    const aliveList = this.invaders.filter((i) => i.alive);
    let hitEdge = false;
    for (const inv of aliveList) {
      inv.x += this.formationDir * 110 * dtSec;
      if (inv.x >= 1120 || inv.x <= 160) {
        hitEdge = true;
      }
    }
    if (hitEdge) {
      this.formationDir = -this.formationDir;
      for (const inv of aliveList) {
        inv.y += 28;
      }
    }
    for (const inv of aliveList) {
      inv.container.setPosition(inv.x, inv.y);
      if (inv.y >= 560) {
        this.finished = true;
        ctx.finish({
          passed: false,
          scoreBonus: 0,
          summaryMetric: 'Os exploits romperam a linha do firewall perimetral',
        });
        return;
      }
    }

    // Enemy shoots exploit packet
    this.enemyFireTimer -= dtSec;
    if (this.enemyFireTimer <= 0 && aliveList.length > 0) {
      this.enemyFireTimer = 1.05;
      const shooter = aliveList[Math.floor(Math.random() * aliveList.length)];
      const rect = ctx.scene.add.rectangle(shooter.x, shooter.y + 20, 8, 18, 0xe05a4f, 1).setDepth(18);
      this.bolts.push({ x: shooter.x, y: shooter.y + 20, vy: 270, isPlayer: false, rect });
    }

    // Update bolts
    const nextBolts: BoltProj[] = [];
    for (const bolt of this.bolts) {
      bolt.y += bolt.vy * dtSec;
      bolt.rect.setPosition(bolt.x, bolt.y);

      if (bolt.y < 115 || bolt.y > 675) {
        bolt.rect.destroy();
        continue;
      }

      if (bolt.isPlayer) {
        const hitInv = aliveList.find(
          (inv) => inv.alive && Math.abs(bolt.x - inv.x) <= 50 && Math.abs(bolt.y - inv.y) <= 22
        );
        if (hitInv) {
          hitInv.alive = false;
          hitInv.container.destroy();
          this.eliminated += 1;
          ctx.spawnBurst(hitInv.x, hitInv.y, 0x38e58c, 10);
          bolt.rect.destroy();
          continue;
        }
      } else if (Math.abs(bolt.x - ctx.player.x) <= 34 && Math.abs(bolt.y - (ctx.player.y - 36)) <= 36) {
        this.lives -= 1;
        ctx.shakeCamera(0.008, 140);
        ctx.spawnBurst(ctx.player.x, ctx.player.y - 30, 0xe05a4f, 10);
        ctx.spawnFloatingText(ctx.player.x, ctx.player.y - 75, 'EXPLOIT ACERTOU!', '#FF9C94');
        bolt.rect.destroy();
        continue;
      }

      nextBolts.push(bolt);
    }
    this.bolts = nextBolts;

    ctx.updateHud({
      progressPercent: Math.round((this.eliminated / this.invaders.length) * 100),
      progressLabel: `EXPLOITS ELIMINADOS: ${this.eliminated} / ${this.invaders.length}`,
      timeRemainingSec,
      statusText: `ESCUDO FIREWALL: ${this.lives}/3`,
      statusColorHex: this.lives > 1 ? '#38E58C' : '#FF9C94',
    });

    if (this.eliminated >= this.invaders.length) {
      this.finished = true;
      ctx.finish({
        passed: true,
        scoreBonus: this.lives * 10,
        summaryMetric: 'Todos os 15 exploits Blaster, Trojans e Spambots neutralizados no perímetro',
      });
    } else if (this.lives <= 0 || timeRemainingSec <= 0) {
      this.finished = true;
      ctx.finish({
        passed: false,
        scoreBonus: 0,
        summaryMetric: `Apenas ${this.eliminated}/${this.invaders.length} exploits filtrados antes do colapso`,
      });
    }
  }

  destroy(): void {
    for (const i of this.invaders) {
      if (i.alive) i.container.destroy();
    }
    for (const b of this.bolts) {
      b.rect.destroy();
    }
    this.invaders = [];
    this.bolts = [];
  }
}

// ============================================================================
// M5 OPÇÃO 2 — SLITHER.IO / SNAKE MODERNO: CYBERTRACE.IO (BOTNET IA)
// ============================================================================

interface BotnetDrone {
  x: number;
  y: number;
  vx: number;
  vy: number;
  readonly container: Phaser.GameObjects.Container;
}

export class CyberTraceSnakeMode implements ArenaMode {
  readonly title = 'CYBERTRACE.IO — Estilo Slither.io / Snake Moderno';
  readonly subtitle = 'MÁQUINA 05 · OPÇÃO 2 · RASTREAMENTO DE TELEMETRIA SOC';
  readonly objectiveText =
    'Colete 10 pacotes IOC verdes para expandir sua cadeia Zero Trust e desvie dos 3 Drones Botnet IA! ESPAÇO dá Boost EDR.';
  readonly controlsText = 'WASD / Setas: Guiar Cadeia · ESPAÇO: Boost EDR (velocidade + escudo breve)';
  readonly accentColor = 0x38e58c;
  readonly durationSec = 40;

  private trailPoints: { x: number; y: number }[] = [];
  private trailGraphics?: Phaser.GameObjects.Graphics;
  private iocOrb?: Phaser.GameObjects.Container;
  private iocX = 800;
  private iocY = 380;
  private collected = 0;
  private readonly targetCollected = 10;
  private drones: BotnetDrone[] = [];
  private boostTimer = 0;
  private boostCooldown = 0;
  private lives = 3;
  private hitCooldown = 0;
  private finished = false;

  create(ctx: ArenaContext): void {
    const { scene } = ctx;
    this.finished = false;
    this.trailPoints = [];
    this.collected = 0;
    this.boostTimer = 0;
    this.boostCooldown = 0;
    this.lives = 3;
    this.hitCooldown = 0;
    this.drones = [];

    scene.add.image(0, 0, 'era01-bg-far').setOrigin(0, 0).setAlpha(0.22).setDepth(1);

    const frame = scene.add.graphics().setDepth(4);
    frame.fillStyle(0x091017, 0.9);
    frame.fillRect(110, 130, 1060, 520);
    frame.lineStyle(2, 0x38e58c, 0.5);
    frame.strokeRect(110, 130, 1060, 520);

    this.trailGraphics = scene.add.graphics().setDepth(12);

    this.spawnIocOrb(scene);

    const droneSpecs = [
      [250, 220, 175, 130],
      [1020, 240, -165, 145],
      [640, 560, 185, -135],
    ];
    for (const [x, y, vx, vy] of droneSpecs) {
      const shape = scene.add.circle(0, 0, 18, 0xe05a4f, 0.9).setStrokeStyle(2, 0xffd166, 0.9);
      const lbl = scene.add
        .text(0, -25, 'BOT_IA', {
          fontFamily: '"Cascadia Code", Consolas, monospace',
          fontSize: '9px',
          fontStyle: 'bold',
          color: '#FF9C94',
        })
        .setOrigin(0.5);
      const container = scene.add.container(x, y, [shape, lbl]).setDepth(18);
      this.drones.push({ x, y, vx, vy, container });
    }

    ctx.player.setPosition(420, 390).setScale(1.45).setDepth(24);
    ctx.playerShadow.setPosition(420, 394).setScale(0.72).setDepth(23);
  }

  update(ctx: ArenaContext, dtSec: number, timeRemainingSec: number): void {
    if (this.finished) {
      return;
    }

    this.boostTimer = Math.max(0, this.boostTimer - dtSec);
    this.boostCooldown = Math.max(0, this.boostCooldown - dtSec);
    this.hitCooldown = Math.max(0, this.hitCooldown - dtSec);

    if (ctx.input.actionPressed && this.boostCooldown <= 0) {
      this.boostTimer = 1.2;
      this.boostCooldown = 3.0;
      ctx.spawnPulseRing(ctx.player.x, ctx.player.y - 12, 95, 0x38e58c);
      ctx.spawnFloatingText(ctx.player.x, ctx.player.y - 38, 'BOOST EDR!', '#38E58C');
    }

    let vx = (ctx.input.right ? 1 : 0) - (ctx.input.left ? 1 : 0);
    let vy = (ctx.input.down ? 1 : 0) - (ctx.input.up ? 1 : 0);
    if (vx !== 0 && vy !== 0) {
      vx *= 0.7071;
      vy *= 0.7071;
    }
    const speed = this.boostTimer > 0 ? 430 : 300;
    ctx.setPlayerMotion(vx * speed, vy * speed, dtSec, new Phaser.Geom.Rectangle(140, 160, 1000, 465));

    // Record luminous telemetry chain behind character
    this.trailPoints.unshift({ x: ctx.player.x, y: ctx.player.y - 14 });
    const maxLen = 14 + this.collected * 9;
    if (this.trailPoints.length > maxLen) {
      this.trailPoints.length = maxLen;
    }

    // Draw Slither-style telemetry tail
    const g = this.trailGraphics;
    if (g) {
      g.clear();
      for (let i = this.trailPoints.length - 1; i >= 0; i -= 1) {
        const pt = this.trailPoints[i];
        const ratio = 1 - i / Math.max(1, this.trailPoints.length);
        g.fillStyle(0x38e58c, 0.16 + ratio * 0.52);
        g.fillCircle(pt.x, pt.y, 5 + ratio * 9);
      }
    }

    // Collect IOC orb
    if (Phaser.Math.Distance.Between(ctx.player.x, ctx.player.y - 12, this.iocX, this.iocY) <= 38) {
      this.collected += 1;
      ctx.spawnBurst(this.iocX, this.iocY, 0x38e58c, 12);
      ctx.spawnFloatingText(this.iocX, this.iocY - 24, `+IOC #${this.collected}`, '#38E58C');
      this.iocOrb?.destroy();
      if (this.collected < this.targetCollected) {
        this.spawnIocOrb(ctx.scene);
      }
    }

    // Move AI Botnet Drones
    for (const drone of this.drones) {
      drone.x += drone.vx * dtSec;
      drone.y += drone.vy * dtSec;
      if (drone.x <= 135 || drone.x >= 1145) drone.vx = -drone.vx;
      if (drone.y <= 155 || drone.y >= 625) drone.vy = -drone.vy;
      drone.container.setPosition(drone.x, drone.y);

      if (
        this.boostTimer <= 0 &&
        this.hitCooldown <= 0 &&
        Phaser.Math.Distance.Between(ctx.player.x, ctx.player.y - 12, drone.x, drone.y) <= 36
      ) {
        this.lives -= 1;
        this.hitCooldown = 1.3;
        ctx.shakeCamera(0.008, 150);
        ctx.spawnBurst(ctx.player.x, ctx.player.y - 12, 0xe05a4f, 12);
        ctx.spawnFloatingText(ctx.player.x, ctx.player.y - 38, 'DRONE BOTNET COLIDIU!', '#FF9C94');
      }
    }

    ctx.updateHud({
      progressPercent: Math.round((this.collected / this.targetCollected) * 100),
      progressLabel: `EVIDÊNCIAS IOC: ${this.collected} / ${this.targetCollected}`,
      timeRemainingSec,
      statusText:
        this.boostCooldown <= 0
          ? `VIDAS: ${this.lives}/3 · BOOST [ESPAÇO] PRONTO`
          : `VIDAS: ${this.lives}/3 · BOOST ${this.boostCooldown.toFixed(1)}s`,
      statusColorHex: this.lives > 1 ? '#38E58C' : '#FF9C94',
    });

    if (this.collected >= this.targetCollected) {
      this.finished = true;
      ctx.finish({
        passed: true,
        scoreBonus: this.lives * 10,
        summaryMetric: 'Cadeia de telemetria Zero Trust correlacionou 10 IOCs sem queda do SOC',
      });
    } else if (this.lives <= 0 || timeRemainingSec <= 0) {
      this.finished = true;
      ctx.finish({
        passed: false,
        scoreBonus: 0,
        summaryMetric: `Drones Botnet IA interromperam a telemetria após ${this.collected}/${this.targetCollected} IOCs`,
      });
    }
  }

  private spawnIocOrb(scene: Phaser.Scene): void {
    this.iocX = 180 + Math.random() * 920;
    this.iocY = 190 + Math.random() * 410;
    const circle = scene.add.circle(0, 0, 15, 0x38e58c, 0.95).setStrokeStyle(2, 0xffffff, 0.9);
    const txt = scene.add
      .text(0, 0, 'IOC', {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#0A0E12',
      })
      .setOrigin(0.5);
    this.iocOrb = scene.add.container(this.iocX, this.iocY, [circle, txt]).setDepth(16);
  }

  destroy(): void {
    this.trailGraphics?.destroy();
    this.iocOrb?.destroy();
    for (const d of this.drones) {
      d.container.destroy();
    }
    this.drones = [];
  }
}
