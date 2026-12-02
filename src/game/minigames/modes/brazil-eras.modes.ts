import Phaser from 'phaser';
import { ArenaContext, ArenaMode } from '../arena-mode.interface';

const BR_GREEN = 0x2de085;
const BR_GOLD = 0xf2b84b;
const BR_NAVY = 0x0b1f38;
const BR_CYAN = 0x32bcad;
const ALERT_RED = 0xe05a4f;

// ============================================================================
// BRASIL ERA 01 (< 1950) — ITAMARATY & FEB: CABO SUBMARINO EM CÓDIGO MORSE
// Estilo: Stealth Dash / Morse Phase-Shift (Rio de Janeiro <-> Europa)
// ============================================================================

interface TelegraphSweep {
  readonly laneY: number;
  readonly dir: 1 | -1;
  readonly speed: number;
  readonly width: number;
  x: number;
  grazedThisDash: boolean;
  readonly bar: Phaser.GameObjects.Rectangle;
}

export class ItamaratyTelegraphMode implements ArenaMode {
  readonly title = 'DESPACHO DO ITAMARATY — Cabo Submarino & FEB (1874–1945)';
  readonly subtitle = 'CONEXÃO BRASIL · ERA 01 · CIFRAS DIPLOMÁTICAS EM MORSE';
  readonly objectiveText =
    'Leve 3 despachos cifrados do Rio até a estação FEB no topo! ESPAÇO dispara Dash Morse (atravessa feixes vermelhos com bônus!).';
  readonly controlsText = 'WASD / Setas: Navegar pelo Cabo · ESPAÇO: Dash Cifrado em Morse (0,55s)';
  readonly accentColor = BR_GOLD;
  readonly durationSec = 40;
  readonly theme = 'brazil' as const;

  private readonly arenaBounds = new Phaser.Geom.Rectangle(130, 148, 1020, 488);
  private sweeps: TelegraphSweep[] = [];
  private delivered = 0;
  private readonly targetDeliveries = 3;
  private lives = 3;
  private dashTimer = 0;
  private dashCooldown = 0;
  private hitCooldown = 0;
  private afterimageTimer = 0;
  private shieldRing?: Phaser.GameObjects.Arc;
  private finished = false;

  create(ctx: ArenaContext): void {
    const { scene } = ctx;
    this.finished = false;
    this.sweeps = [];
    this.delivered = 0;
    this.lives = 3 + ctx.modifiers.extraShieldCharges;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.hitCooldown = 0;
    this.afterimageTimer = 0;

    // Deep maritime Atlantic chart backdrop with emerald/gold Brazilian styling
    scene.add.rectangle(640, 395, 1280, 580, 0x071422, 0.96).setDepth(1);
    const chart = scene.add.graphics().setDepth(3);
    // Subtle latitude / longitude grid
    chart.lineStyle(1, BR_GOLD, 0.12);
    for (let x = 140; x <= 1140; x += 100) {
      chart.lineBetween(x, 140, x, 648);
    }
    for (let y = 190; y <= 590; y += 80) {
      chart.lineBetween(110, y, 1170, y);
    }
    // Stylized diamond motif in background (subtle nod to Brazilian flag geometry)
    chart.lineStyle(1.5, BR_GOLD, 0.14);
    chart.strokePoints(
      [
        new Phaser.Geom.Point(640, 200),
        new Phaser.Geom.Point(980, 395),
        new Phaser.Geom.Point(640, 590),
        new Phaser.Geom.Point(300, 395),
      ],
      true
    );

    // Top goal zone: EUROPA / FEB
    chart.fillStyle(0x0f3328, 0.92);
    chart.fillRect(110, 128, 1060, 62);
    chart.lineStyle(2, BR_GREEN, 0.9);
    chart.strokeRect(110, 128, 1060, 62);
    scene.add
      .text(640, 159, 'ESTAÇÃO FEB / ITAMARATY EUROPA  —  ZONA DE ENTREGA CIFRADA', {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#2DE085',
      })
      .setOrigin(0.5)
      .setDepth(6);

    // Bottom start zone: RIO DE JANEIRO
    chart.fillStyle(BR_NAVY, 0.94);
    chart.fillRect(110, 596, 1060, 54);
    chart.lineStyle(2, BR_GOLD, 0.85);
    chart.strokeRect(110, 596, 1060, 54);
    scene.add
      .text(640, 623, 'PALÁCIO ITAMARATY · RIO DE JANEIRO  (ORIGEM DOS DESPACHOS)', {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#F2B84B',
      })
      .setOrigin(0.5)
      .setDepth(6);

    // 4 Atlantic submarine cable lanes
    const lanes: readonly { y: number; dir: 1 | -1; speed: number; count: number; w: number }[] = [
      { y: 245, dir: 1, speed: 265, count: 2, w: 170 },
      { y: 345, dir: -1, speed: 300, count: 2, w: 185 },
      { y: 445, dir: 1, speed: 245, count: 3, w: 145 },
      { y: 540, dir: -1, speed: 280, count: 2, w: 175 },
    ];

    for (const lane of lanes) {
      chart.lineStyle(2, BR_GOLD, 0.22);
      chart.lineBetween(110, lane.y, 1170, lane.y);
      for (let i = 0; i < lane.count; i += 1) {
        const startX = 220 + i * (900 / lane.count);
        const bar = scene.add
          .rectangle(startX, lane.y, lane.w, 26, ALERT_RED, 0.82)
          .setStrokeStyle(2, 0xffb3ac, 0.9)
          .setDepth(12);
        this.sweeps.push({
          laneY: lane.y,
          dir: lane.dir,
          speed: lane.speed,
          width: lane.w,
          x: startX,
          grazedThisDash: false,
          bar,
        });
      }
    }

    this.shieldRing = scene.add
      .circle(640, 610, 34, BR_GOLD, 0.16)
      .setStrokeStyle(2.5, BR_GOLD, 0.95)
      .setVisible(false)
      .setDepth(22);

    ctx.player.setPosition(640, 622).setScale(0.72).setDepth(24);
    ctx.playerShadow.setPosition(640, 626).setScale(0.72).setDepth(23);
  }

  update(ctx: ArenaContext, dtSec: number, timeRemainingSec: number): void {
    if (this.finished) return;

    this.dashTimer = Math.max(0, this.dashTimer - dtSec);
    this.dashCooldown = Math.max(0, this.dashCooldown - dtSec);
    this.hitCooldown = Math.max(0, this.hitCooldown - dtSec);
    this.afterimageTimer = Math.max(0, this.afterimageTimer - dtSec);

    let vx = (ctx.input.right ? 1 : 0) - (ctx.input.left ? 1 : 0);
    let vy = (ctx.input.down ? 1 : 0) - (ctx.input.up ? 1 : 0);
    if (vx !== 0 && vy !== 0) {
      vx *= 0.7071;
      vy *= 0.7071;
    }

    // Morse Phase-Shift Dash (ESPAÇO or SHIFT!)
    if ((ctx.input.actionPressed || ctx.input.dashPressed) && this.dashCooldown <= 0) {
      this.dashTimer = 0.58;
      this.dashCooldown = 1.65;
      for (const sw of this.sweeps) {
        sw.grazedThisDash = false;
      }
      ctx.sfx.playDash();
      ctx.spawnPulseRing(ctx.player.x, ctx.player.y - 16, 86, BR_GOLD);
      ctx.spawnFloatingText(ctx.player.x, ctx.player.y - 42, '• — • CIFRA MORSE!', '#F2B84B');
      // Immediate forward surge in input direction (defaults upward toward goal)
      const dx = vx === 0 && vy === 0 ? 0 : vx;
      const dy = vx === 0 && vy === 0 ? -1 : vy;
      const dashX = Phaser.Math.Clamp(ctx.player.x + dx * 58, 130, 1150);
      const dashY = Phaser.Math.Clamp(ctx.player.y + dy * 58, 152, 634);
      ctx.spawnAfterimage(BR_GOLD);
      ctx.player.setPosition(dashX, dashY);
      ctx.playerShadow.setPosition(dashX, dashY + 4);
    }

    const speed = this.dashTimer > 0 ? 370 : 285;
    ctx.setPlayerMotion(vx * speed, vy * speed, dtSec, this.arenaBounds);

    if (this.shieldRing) {
      this.shieldRing.setVisible(this.dashTimer > 0);
      this.shieldRing.setPosition(ctx.player.x, ctx.player.y - 16);
    }
    if (this.dashTimer > 0 && this.afterimageTimer <= 0) {
      this.afterimageTimer = 0.1;
      ctx.spawnAfterimage(BR_GREEN);
    }

    // Move enemy listening sweeps
    for (const sw of this.sweeps) {
      sw.x += sw.dir * sw.speed * dtSec;
      if (sw.dir === 1 && sw.x > 1230) sw.x = 60;
      if (sw.dir === -1 && sw.x < 50) sw.x = 1220;
      sw.bar.setPosition(sw.x, sw.laneY);

      const inX = Math.abs(ctx.player.x - sw.x) <= sw.width / 2 + 12;
      const inY = Math.abs(ctx.player.y - 16 - sw.laneY) <= 22;
      if (inX && inY) {
        if (this.dashTimer > 0) {
          if (!sw.grazedThisDash) {
            sw.grazedThisDash = true;
            const combo = ctx.addCombo();
            ctx.hitStop(32);
            ctx.sfx.playHit(combo);
            ctx.spawnBurst(ctx.player.x, ctx.player.y - 16, BR_GOLD, 10);
            ctx.spawnFloatingText(ctx.player.x, ctx.player.y - 44, `DESVIO CIFRADO x${combo}!`, '#F2B84B');
          }
        } else if (this.hitCooldown <= 0) {
          this.lives -= 1;
          this.hitCooldown = 1.25;
          ctx.resetCombo();
          ctx.sfx.playError();
          ctx.flashScreen(ALERT_RED, 0.18, 150);
          ctx.shakeCamera(0.008, 150);
          ctx.spawnBurst(ctx.player.x, ctx.player.y - 14, ALERT_RED, 14);
          ctx.spawnFloatingText(ctx.player.x, ctx.player.y - 36, 'GRAMPO INTERCEPTOU!', '#FF9C94');
          ctx.player.setPosition(640, 622);
          ctx.playerShadow.setPosition(640, 626);
        }
      }
    }

    // Check top delivery zone
    if (ctx.player.y <= 190) {
      this.delivered += 1;
      const combo = ctx.addCombo();
      ctx.hitStop(48);
      ctx.sfx.playPowerup();
      ctx.flashScreen(BR_GREEN, 0.18, 170);
      ctx.spawnPulseRing(ctx.player.x, 162, 120, BR_GREEN);
      ctx.spawnFloatingText(ctx.player.x, 212, `DESPACHO ${this.delivered}/3 ENTREGUE! (x${combo})`, '#2DE085');
      ctx.player.setPosition(640, 622);
      ctx.playerShadow.setPosition(640, 626);
    }

    ctx.updateHud({
      progressPercent: Math.round((this.delivered / this.targetDeliveries) * 100),
      progressLabel: `DESPACHOS ITAMARATY: ${this.delivered} / ${this.targetDeliveries}`,
      timeRemainingSec,
      statusText:
        this.dashCooldown <= 0
          ? `MORSE PRONTO · VIDAS: ${this.lives}/3`
          : `RECARGA MORSE: ${this.dashCooldown.toFixed(1)}s`,
      statusColorHex: this.lives > 1 ? '#F2B84B' : '#FF9C94',
    });

    if (this.delivered >= this.targetDeliveries) {
      this.finished = true;
      ctx.finish({
        passed: true,
        scoreBonus: this.lives * 10,
        summaryMetric: '3 despachos cifrados do Itamaraty e FEB entregues pelo cabo submarino sem vazamento!',
      });
    } else if (this.lives <= 0 || timeRemainingSec <= 0) {
      this.finished = true;
      ctx.finish({
        passed: false,
        scoreBonus: 0,
        summaryMetric:
          this.lives <= 0
            ? 'Escutas no cabo submarino interceptaram os despachos antes da entrega'
            : `Apenas ${this.delivered}/${this.targetDeliveries} despachos entregues no tempo`,
      });
    }
  }

  destroy(): void {
    this.shieldRing?.destroy();
    for (const sw of this.sweeps) {
      sw.bar.destroy();
    }
    this.sweeps = [];
  }
}

// ============================================================================
// BRASIL ERA 02 (1950–1970) — SERPRO (1964): COFRE DE FITAS & CARTÕES PERFURADOS
// Estilo: Arkanoid / Ricochet Cibernético de Mainframe com Smash Perfurante & Multi-Pulso
// ============================================================================

interface PunchcardBrick {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  hp: number;
  readonly maxHp: number;
  alive: boolean;
  readonly container: Phaser.GameObjects.Container;
  readonly bg: Phaser.GameObjects.Rectangle;
  readonly label: Phaser.GameObjects.Text;
}

interface AuditBall {
  x: number;
  y: number;
  vx: number;
  vy: number;
  pierceCharges: number;
  readonly history: { x: number; y: number }[];
  readonly sprite: Phaser.GameObjects.Arc;
}

interface SerproPowerup {
  readonly kind: 'multi' | 'wide';
  x: number;
  y: number;
  readonly container: Phaser.GameObjects.Container;
}

export class SerproBatchAuditMode implements ArenaMode {
  readonly title = 'CPD SERPRO (1964) — Ricochet de Cartões Perfurados';
  readonly subtitle = 'CONEXÃO BRASIL · ERA 02 · MAINFRAMES & FITAS MAGNÉTICAS DE BRASÍLIA';
  readonly objectiveText =
    'Rebata o Pulso de Auditoria para purgar os 15 cartões perfurados adulterados! Aperte ESPAÇO no contato para SMASH PERFURANTE e pegue cápsulas MULTI-PULSO!';
  readonly controlsText =
    'A / D ou ← / →: Mover Defletor Magnético · ESPAÇO: Smash Perfurante (atravessa 2 cartões!)';
  readonly accentColor = BR_GOLD;
  readonly durationSec = 45;
  readonly theme = 'brazil' as const;
  readonly supportsDash = true;

  private readonly arenaLeft = 152;
  private readonly arenaRight = 1128;
  private readonly arenaTop = 126;
  private readonly arenaBottom = 656;
  private readonly paddleY = 536;

  private bricks: PunchcardBrick[] = [];
  private balls: AuditBall[] = [];
  private powerups: SerproPowerup[] = [];
  private fxGraphics?: Phaser.GameObjects.Graphics;
  private reelGraphics?: Phaser.GameObjects.Graphics;
  private paddleOuter?: Phaser.GameObjects.Rectangle;
  private paddleCore?: Phaser.GameObjects.Rectangle;

  private paddleWidth = 152;
  private readonly paddleBounds = new Phaser.Geom.Rectangle(130, 648, 1020, 1);
  private basePaddleWidth = 152;
  private wideTimer = 0;
  private smashWindow = 0;
  private smashCooldown = 0;
  private launchPauseTimer = 0;
  private afterimageTimer = 0;
  private reelAngle = 0;

  private purgedCount = 0;
  private readonly totalBricks = 15;
  private lives = 3;
  private maxLives = 3;
  private finished = false;

  create(ctx: ArenaContext): void {
    const { scene } = ctx;
    this.finished = false;
    this.bricks = [];
    this.balls = [];
    this.powerups = [];
    this.purgedCount = 0;
    this.maxLives = 3 + ctx.modifiers.extraShieldCharges;
    this.lives = this.maxLives;
    this.basePaddleWidth = Math.round(152 * ctx.modifiers.pulseRadiusMultiplier);
    this.paddleWidth = this.basePaddleWidth;
    this.wideTimer = 0;
    this.smashWindow = 0;
    this.smashCooldown = 0;
    this.launchPauseTimer = 0;
    this.afterimageTimer = 0;
    this.reelAngle = 0;

    // Deep Brazilian SERPRO 1964 CPD mainframe chamber backdrop
    scene.add.rectangle(640, 395, 1280, 580, 0x071316, 0.96).setDepth(1);

    const frame = scene.add.graphics().setDepth(4);
    // Mainframe playfield chassis
    frame.fillStyle(0x0a191f, 0.94);
    frame.fillRect(
      this.arenaLeft,
      this.arenaTop,
      this.arenaRight - this.arenaLeft,
      this.arenaBottom - this.arenaTop
    );
    // Subtle retro CPD grid inside playfield
    frame.lineStyle(1, BR_GREEN, 0.08);
    for (let x = this.arenaLeft + 60; x < this.arenaRight; x += 61) {
      frame.lineBetween(x, this.arenaTop, x, this.arenaBottom);
    }
    for (let y = this.arenaTop + 54; y < this.arenaBottom; y += 54) {
      frame.lineBetween(this.arenaLeft, y, this.arenaRight, y);
    }
    // Chassis emerald + gold borders (open bottom danger rail)
    frame.lineStyle(2.5, BR_GOLD, 0.85);
    frame.lineBetween(this.arenaLeft, this.arenaTop, this.arenaRight, this.arenaTop);
    frame.lineStyle(2, BR_GREEN, 0.72);
    frame.lineBetween(this.arenaLeft, this.arenaTop, this.arenaLeft, this.arenaBottom);
    frame.lineBetween(this.arenaRight, this.arenaTop, this.arenaRight, this.arenaBottom);
    // Subtle red laser warning line at bottom floor
    frame.lineStyle(1.5, ALERT_RED, 0.35);
    frame.lineBetween(this.arenaLeft + 4, this.arenaBottom - 2, this.arenaRight - 4, this.arenaBottom - 2);

    // Side mainframe tape-drive cabinets (left & right decorative 1964 IBM racks)
    for (const sideX of [78, 1202]) {
      frame.fillStyle(0x0c1b21, 0.94);
      frame.fillRect(sideX - 54, 148, 108, 488);
      frame.lineStyle(1.5, BR_GOLD, 0.45);
      frame.strokeRect(sideX - 54, 148, 108, 488);
    }
    scene.add
      .text(78, 474, 'CPD\nSERPRO\nBRASÍLIA\n1964', {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#F2B84B',
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(6);
    scene.add
      .text(1202, 474, 'FITAS\nFISCAIS\nIBM-360\nCUSTÓDIA', {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#2DE085',
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(6);

    this.reelGraphics = scene.add.graphics().setDepth(6);
    this.fxGraphics = scene.add.graphics().setDepth(18);

    // Build 3×5 Matrix of 15 authentic perforated punchcards (Top row = 2-HP armored seals!)
    const rowSpecs: readonly { readonly hp: number; readonly labels: readonly string[] }[] = [
      { hp: 2, labels: ['SELO-64 [2x]', 'LOTE-IR [2x]', 'CPF-REG [2x]', 'SERPRO [2x]', 'FITA-01 [2x]'] },
      { hp: 1, labels: ['FURO-ADULT.', 'JOB-FRAUDE', 'ERRO-BATCH', 'CARD-FAKE', 'SOMA-ERRADA'] },
      { hp: 1, labels: ['LOTE-NULO', 'ADULT-1964', 'DUPLICADO', 'FALHA-CPD', 'VAZAMENTO'] },
    ];

    const cardW = 166;
    const cardH = 40;
    const stepX = 184;
    const startX = 272;
    const startY = 178;

    rowSpecs.forEach((spec, r) => {
      spec.labels.forEach((txt, c) => {
        const bx = startX + c * stepX;
        const by = startY + r * 54;
        const isArmored = spec.hp === 2;
        const bg = scene.add
          .rectangle(0, 0, cardW, cardH, isArmored ? 0x2c220e : 0x2a1116, 0.96)
          .setStrokeStyle(2, isArmored ? BR_GOLD : ALERT_RED, 0.95);

        // Authentic IBM 80-column punchcard perforations across top strip
        const holes = scene.add.graphics();
        holes.fillStyle(isArmored ? BR_GOLD : 0xff9c94, 0.85);
        for (let hx = -64; hx <= 64; hx += 16) {
          holes.fillRect(hx - 3, -15, 7, 4);
        }

        const label = scene.add
          .text(0, 5, txt, {
            fontFamily: '"Cascadia Code", Consolas, monospace',
            fontSize: '11.5px',
            fontStyle: 'bold',
            color: isArmored ? '#F2B84B' : '#FF9C94',
          })
          .setOrigin(0.5);

        const container = scene.add.container(bx, by, [bg, holes, label]).setDepth(14);
        this.bricks.push({
          x: bx,
          y: by,
          w: cardW,
          h: cardH,
          hp: spec.hp,
          maxHp: spec.hp,
          alive: true,
          container,
          bg,
          label,
        });
      });
    });

    // Magnetic Deflector Paddle hovering right above Roberto/Carla
    this.paddleOuter = scene.add
      .rectangle(640, this.paddleY, this.paddleWidth, 16, 0x0d2d24, 0.96)
      .setStrokeStyle(2.5, BR_GREEN, 1)
      .setDepth(21);
    this.paddleCore = scene.add
      .rectangle(640, this.paddleY, Math.round(this.paddleWidth * 0.42), 6, BR_GOLD, 0.95)
      .setDepth(22);

    ctx.player.setPosition(640, 648).setScale(0.64).setDepth(24);
    ctx.playerShadow.setPosition(640, 651).setScale(0.68).setDepth(23);

    // Spawn initial Audit Pulse ball launching upward into the punchcard matrix
    this.spawnAuditBall(scene, 640, this.paddleY - 22, 235, -365);
  }

  update(ctx: ArenaContext, dtSec: number, timeRemainingSec: number): void {
    if (this.finished) return;

    this.smashWindow = Math.max(0, this.smashWindow - dtSec);
    this.smashCooldown = Math.max(0, this.smashCooldown - dtSec);
    this.afterimageTimer = Math.max(0, this.afterimageTimer - dtSec);
    if (this.wideTimer > 0) {
      this.wideTimer = Math.max(0, this.wideTimer - dtSec);
      this.paddleWidth =
        this.wideTimer > 0 ? Math.round(this.basePaddleWidth * 1.38) : this.basePaddleWidth;
    }

    // Animate spinning 1964 magnetic tape reels on left & right mainframe cabinets
    this.reelAngle += dtSec * (2.6 + ctx.getCombo() * 0.45);
    this.drawTapeReels();

    // Horizontal movement + clutch SHIFT Save-Dash for Roberto / Carla + Magnetic Deflector
    const moveDir = (ctx.input.right ? 1 : 0) - (ctx.input.left ? 1 : 0);
    if (ctx.input.dashPressed) {
      ctx.triggerMatrixDash(moveDir, 0, {
        speed: 920,
        durationSec: 0.16,
        cooldownSec: 0.8,
        tint: BR_GOLD,
        horizontalOnly: true,
      });
    }
    const halfPad = this.paddleWidth / 2;
    this.paddleBounds.setTo(
      this.arenaLeft + halfPad + 6,
      648,
      this.arenaRight - this.arenaLeft - this.paddleWidth - 12,
      1
    );
    ctx.setPlayerMotion(
      ctx.isDashing() ? ctx.getDashVelocity().vx : moveDir * 520,
      0,
      dtSec,
      this.paddleBounds
    );

    if (moveDir !== 0 && this.afterimageTimer <= 0) {
      this.afterimageTimer = 0.14;
      ctx.spawnAfterimage(this.smashWindow > 0 ? BR_GOLD : BR_GREEN);
    }

    const padX = ctx.player.x;
    this.paddleOuter?.setPosition(padX, this.paddleY).setSize(this.paddleWidth, 16);
    this.paddleOuter?.setStrokeStyle(2.5, this.smashWindow > 0 ? BR_GOLD : BR_GREEN, 1);
    this.paddleOuter?.setFillStyle(this.smashWindow > 0 ? 0x3b2c0d : 0x0d2d24, 0.96);
    this.paddleCore
      ?.setPosition(padX, this.paddleY)
      .setSize(Math.round(this.paddleWidth * 0.42), 6);

    // Tactile SPACE: SMASH MAGNÉTICO PERFURANTE (or instant relaunch if waiting)
    if (ctx.input.actionPressed) {
      if (this.launchPauseTimer > 0) {
        this.launchPauseTimer = 0;
        ctx.sfx.playDash();
        ctx.spawnPulseRing(padX, this.paddleY - 12, 72, BR_GOLD);
      } else if (this.smashCooldown <= 0) {
        this.smashWindow = 0.28;
        this.smashCooldown = 0.52;
        ctx.sfx.playDash();
        ctx.spawnPulseRing(padX, this.paddleY - 6, 84, BR_GOLD);

        // Immediately supercharge any ball currently hovering right near the deflector!
        for (const ball of this.balls) {
          const nearPad =
            Math.abs(ball.x - padX) <= halfPad + 24 &&
            Math.abs(ball.y - this.paddleY) <= 58;
          if (nearPad) {
            this.triggerSmashOnBall(ctx, ball, padX);
          }
        }
      }
    }

    // Handle brief ball-docking on paddle after losing a backup tape
    if (this.launchPauseTimer > 0) {
      this.launchPauseTimer = Math.max(0, this.launchPauseTimer - dtSec);
      for (const ball of this.balls) {
        ball.x = padX;
        ball.y = this.paddleY - 22;
        ball.sprite.setPosition(ball.x, ball.y);
      }
    } else {
      this.updateBalls(ctx, dtSec, padX, halfPad);
    }

    // Update falling power-up capsules (MULTI-PULSO / DEFLETOR +)
    this.updatePowerups(ctx, dtSec, padX, halfPad);

    // Redraw glowing comet trails for all active Audit Pulse balls
    this.drawBallTrails();

    ctx.updateHud({
      progressPercent: Math.round((this.purgedCount / this.totalBricks) * 100),
      progressLabel: `CARTÕES PURGADOS: ${this.purgedCount} / ${this.totalBricks}`,
      timeRemainingSec,
      statusText:
        this.balls.length > 1
          ? `MULTI-PULSO (${this.balls.length}x) · FITAS: ${this.lives}/${this.maxLives}`
          : `FITAS BACKUP: ${this.lives}/${this.maxLives} · SMASH [ESPAÇO]`,
      statusColorHex: this.lives > 1 ? '#F2B84B' : '#FF9C94',
    });

    if (this.purgedCount >= this.totalBricks) {
      this.finished = true;
      ctx.finish({
        passed: true,
        scoreBonus: this.lives * 10 + this.balls.length * 4,
        summaryMetric:
          'Todos os 15 cartões perfurados adulterados foram purgados na auditoria do CPD SERPRO (1964)!',
      });
    } else if (this.lives <= 0 || timeRemainingSec <= 0) {
      this.finished = true;
      ctx.finish({
        passed: false,
        scoreBonus: 0,
        summaryMetric:
          this.lives <= 0
            ? 'Todas as fitas de backup do SERPRO foram perdidas durante a auditoria'
            : `Apenas ${this.purgedCount}/${this.totalBricks} cartões adulterados purgados no tempo`,
      });
    }
  }

  private updateBalls(
    ctx: ArenaContext,
    dtSec: number,
    padX: number,
    halfPad: number
  ): void {
    const survivingBalls: AuditBall[] = [];

    for (const ball of this.balls) {
      ball.history.push({ x: ball.x, y: ball.y });
      if (ball.history.length > 7) {
        ball.history.shift();
      }

      ball.x += ball.vx * dtSec;
      ball.y += ball.vy * dtSec;

      // Left / Right / Top mainframe chassis wall reflections
      if (ball.x <= this.arenaLeft + 11) {
        ball.x = this.arenaLeft + 11;
        ball.vx = Math.abs(ball.vx);
        ctx.sfx.playLock(1);
      } else if (ball.x >= this.arenaRight - 11) {
        ball.x = this.arenaRight - 11;
        ball.vx = -Math.abs(ball.vx);
        ctx.sfx.playLock(1);
      }
      if (ball.y <= this.arenaTop + 11) {
        ball.y = this.arenaTop + 11;
        ball.vy = Math.abs(ball.vy);
        ctx.sfx.playLock(2);
      }

      // Magnetic Deflector Paddle bounce (with Smash Perfurante timing!)
      if (
        ball.vy > 0 &&
        ball.y >= this.paddleY - 18 &&
        ball.y <= this.paddleY + 14 &&
        Math.abs(ball.x - padX) <= halfPad + 12
      ) {
        if (this.smashWindow > 0) {
          this.triggerSmashOnBall(ctx, ball, padX);
        } else {
          const relOffset = Phaser.Math.Clamp((ball.x - padX) / halfPad, -1, 1);
          const speed = Math.min(540, Math.max(430, Math.hypot(ball.vx, ball.vy) * 1.015));
          const bounceAngle = relOffset * 1.02; // up to ~58 deg
          ball.vx = Math.sin(bounceAngle) * speed;
          ball.vy = -Math.max(180, Math.cos(bounceAngle) * speed);
          ball.y = this.paddleY - 19;
          ctx.sfx.playLock(3);
          ctx.spawnBurst(ball.x, this.paddleY - 8, BR_GREEN, 6);
        }
      }

      // Punchcard Matrix Collisions
      for (const brick of this.bricks) {
        if (!brick.alive) continue;
        const hitX = Math.abs(ball.x - brick.x) <= brick.w / 2 + 10;
        const hitY = Math.abs(ball.y - brick.y) <= brick.h / 2 + 10;
        if (!hitX || !hitY) continue;

        if (ball.pierceCharges > 0) {
          // SMASH PERFURANTE slices straight through without reversing!
          ball.pierceCharges -= 1;
          brick.hp = 0; // Instant break even on 2-HP armored seals!
          if (ball.pierceCharges === 0) {
            ball.sprite.setFillStyle(BR_GREEN, 1).setStrokeStyle(2, 0xffffff, 0.95);
          }
        } else {
          brick.hp -= 1;
          // Reflect along the shallower penetration axis
          const overlapX = brick.w / 2 + 10 - Math.abs(ball.x - brick.x);
          const overlapY = brick.h / 2 + 10 - Math.abs(ball.y - brick.y);
          if (overlapX < overlapY) {
            ball.vx = ball.x < brick.x ? -Math.abs(ball.vx) : Math.abs(ball.vx);
          } else {
            ball.vy = ball.y < brick.y ? -Math.abs(ball.vy) : Math.abs(ball.vy);
          }
        }

        // Prevent flat horizontal bounce stalls
        if (Math.abs(ball.vy) < 155) {
          ball.vy = ball.vy >= 0 ? 185 : -185;
        }

        if (brick.hp <= 0) {
          brick.alive = false;
          brick.container.destroy();
          this.purgedCount += 1;
          const combo = ctx.addCombo();
          ctx.hitStop(28);
          ctx.sfx.playHit(combo);
          ctx.spawnBurst(brick.x, brick.y, brick.maxHp === 2 ? BR_GOLD : BR_GREEN, 14);
          ctx.spawnFloatingText(
            brick.x,
            brick.y - 14,
            combo >= 2 ? `PURGADO x${combo}!` : 'CARTÃO PURGADO!',
            combo >= 3 ? '#F2B84B' : '#2DE085'
          );

          // Drop an exciting SERPRO Power-Up capsule every 3 purged cards!
          if (this.purgedCount % 3 === 0 && this.purgedCount < this.totalBricks) {
            const kind: 'multi' | 'wide' = this.balls.length < 3 ? 'multi' : 'wide';
            this.spawnPowerup(ctx.scene, brick.x, brick.y, kind);
          }
        } else {
          // Cracked 2-HP armored card -> shifts to bright red for final purge
          brick.bg.setFillStyle(0x3a1419, 0.96).setStrokeStyle(2.5, ALERT_RED, 1);
          brick.label.setText('SELO RACHADO!').setColor('#FF9C94');
          ctx.sfx.playLock(4);
          ctx.spawnBurst(brick.x, brick.y, BR_GOLD, 9);
        }
        break; // At most 1 card per sub-frame per ball for crisp physics
      }

      ball.sprite.setPosition(ball.x, ball.y);

      if (ball.y > this.arenaBottom + 18) {
        ball.sprite.destroy();
        continue;
      }
      survivingBalls.push(ball);
    }

    this.balls = survivingBalls;

    // Only lose a Backup Tape if ALL active balls fall out of the playfield
    if (this.balls.length === 0 && !this.finished) {
      this.lives -= 1;
      ctx.resetCombo();
      ctx.sfx.playError();
      ctx.flashScreen(ALERT_RED, 0.18, 160);
      ctx.shakeCamera(0.008, 150);
      ctx.spawnFloatingText(padX, this.paddleY - 40, 'PULSO PERDIDO! -1 FITA BACKUP', '#FF9C94');
      if (this.lives > 0) {
        this.launchPauseTimer = 0.72;
        this.spawnAuditBall(ctx.scene, padX, this.paddleY - 22, 220, -375);
      }
    }
  }

  private triggerSmashOnBall(ctx: ArenaContext, ball: AuditBall, padX: number): void {
    const halfPad = Math.max(40, this.paddleWidth / 2);
    const relOffset = Phaser.Math.Clamp((ball.x - padX) / halfPad, -0.85, 0.85);
    const smashSpeed = 545;
    ball.vx = Math.sin(relOffset * 0.92) * smashSpeed;
    ball.vy = -Math.max(290, Math.cos(relOffset * 0.92) * smashSpeed);
    ball.y = this.paddleY - 20;
    ball.pierceCharges = 2;
    ball.sprite.setFillStyle(BR_GOLD, 1).setStrokeStyle(3, 0xffffff, 1);
    ctx.hitStop(40);
    ctx.sfx.playPowerup();
    ctx.flashScreen(BR_GOLD, 0.14, 140);
    ctx.spawnBurst(ball.x, this.paddleY - 12, BR_GOLD, 16);
    ctx.spawnFloatingText(ball.x, this.paddleY - 44, 'SMASH PERFURANTE!', '#F2B84B');
  }

  private spawnAuditBall(
    scene: Phaser.Scene,
    x: number,
    y: number,
    vx: number,
    vy: number
  ): void {
    const sprite = scene.add
      .circle(x, y, 10, BR_GREEN, 1)
      .setStrokeStyle(2, 0xffffff, 0.95)
      .setDepth(20);
    this.balls.push({ x, y, vx, vy, pierceCharges: 0, history: [], sprite });
  }

  private spawnPowerup(scene: Phaser.Scene, x: number, y: number, kind: 'multi' | 'wide'): void {
    const isMulti = kind === 'multi';
    const bg = scene.add
      .rectangle(0, 0, 104, 24, isMulti ? 0x16382b : 0x332710, 0.96)
      .setStrokeStyle(2, isMulti ? BR_GREEN : BR_GOLD, 1);
    const txt = scene.add
      .text(0, 0, isMulti ? '+ MULTI-PULSO' : '+ DEFLETOR', {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '9.5px',
        fontStyle: 'bold',
        color: isMulti ? '#2DE085' : '#F2B84B',
      })
      .setOrigin(0.5);
    const container = scene.add.container(x, y, [bg, txt]).setDepth(19);
    this.powerups.push({ kind, x, y, container });
  }

  private updatePowerups(
    ctx: ArenaContext,
    dtSec: number,
    padX: number,
    halfPad: number
  ): void {
    const remaining: SerproPowerup[] = [];
    for (const p of this.powerups) {
      p.y += 172 * dtSec;
      p.container.setPosition(p.x, p.y);

      const caught =
        Math.abs(p.x - padX) <= halfPad + 46 && Math.abs(p.y - this.paddleY) <= 28;
      if (caught) {
        ctx.sfx.playPowerup();
        ctx.spawnPulseRing(padX, this.paddleY, 96, p.kind === 'multi' ? BR_GREEN : BR_GOLD);
        if (p.kind === 'multi') {
          const ref = this.balls[0];
          const spawnX = ref ? ref.x : padX;
          const spawnY = ref ? Math.min(ref.y, this.paddleY - 26) : this.paddleY - 26;
          this.spawnAuditBall(ctx.scene, spawnX, spawnY, -245, -385);
          ctx.spawnFloatingText(padX, this.paddleY - 46, 'OVERDRIVE: MULTI-PULSO ATIVO!', '#2DE085');
        } else {
          this.wideTimer = 9.0;
          this.paddleWidth = Math.round(this.basePaddleWidth * 1.38);
          ctx.spawnFloatingText(padX, this.paddleY - 46, 'DEFLETOR MAGNÉTICO AMPLIADO!', '#F2B84B');
        }
        p.container.destroy();
        continue;
      }

      if (p.y > this.arenaBottom + 24) {
        p.container.destroy();
        continue;
      }
      remaining.push(p);
    }
    this.powerups = remaining;
  }

  private drawBallTrails(): void {
    const g = this.fxGraphics;
    if (!g) return;
    g.clear();
    for (const ball of this.balls) {
      const color = ball.pierceCharges > 0 ? BR_GOLD : BR_GREEN;
      ball.history.forEach((pt, idx) => {
        const ratio = (idx + 1) / (ball.history.length + 1);
        g.fillStyle(color, ratio * 0.45);
        g.fillCircle(pt.x, pt.y, 4 + ratio * 5);
      });
    }
  }

  private drawTapeReels(): void {
    const g = this.reelGraphics;
    if (!g) return;
    g.clear();
    const reels = [
      { x: 78, y: 222, dir: 1 },
      { x: 78, y: 342, dir: -1 },
      { x: 1202, y: 222, dir: -1 },
      { x: 1202, y: 342, dir: 1 },
    ];
    for (const r of reels) {
      g.fillStyle(0x102229, 1);
      g.fillCircle(r.x, r.y, 34);
      g.lineStyle(2, BR_GOLD, 0.72);
      g.strokeCircle(r.x, r.y, 34);
      g.lineStyle(1.5, BR_GREEN, 0.45);
      g.strokeCircle(r.x, r.y, 16);
      // 3 rotating reel spokes
      g.lineStyle(2, BR_GOLD, 0.85);
      for (let i = 0; i < 3; i += 1) {
        const a = this.reelAngle * r.dir + (i * Math.PI * 2) / 3;
        g.lineBetween(
          r.x + Math.cos(a) * 6,
          r.y + Math.sin(a) * 6,
          r.x + Math.cos(a) * 30,
          r.y + Math.sin(a) * 30
        );
      }
      g.fillStyle(BR_GREEN, 0.9);
      g.fillCircle(r.x, r.y, 5);
    }
  }

  destroy(): void {
    this.fxGraphics?.destroy();
    this.reelGraphics?.destroy();
    this.paddleOuter?.destroy();
    this.paddleCore?.destroy();
    for (const b of this.bricks) {
      if (b.alive) b.container.destroy();
    }
    for (const ball of this.balls) {
      ball.sprite.destroy();
    }
    for (const p of this.powerups) {
      p.container.destroy();
    }
    this.bricks = [];
    this.balls = [];
    this.powerups = [];
  }
}

// ============================================================================
// BRASIL ERA 03 (1970–1990) — RNP (1989) & VÍRUS DE DISQUETE (STONED/PING-PONG)
// Estilo: Chain-Dash Network Rescue no Mapa Acadêmico Brasileiro
// ============================================================================

interface RnpNode {
  readonly code: string;
  readonly x: number;
  readonly y: number;
  infected: boolean;
  virusName: string;
  readonly ring: Phaser.GameObjects.Arc;
  readonly core: Phaser.GameObjects.Arc;
  readonly label: Phaser.GameObjects.Text;
}

export class RnpBackboneChainMode implements ArenaMode {
  readonly title = 'BACKBONE RNP (1989) — Quarentena de Disquetes 5¼"';
  readonly subtitle = 'CONEXÃO BRASIL · ERA 03 · RESERVA DE MERCADO & REDE NACIONAL DE PESQUISA';
  readonly objectiveText =
    'Corra pelo mapa da RNP e aperte ESPAÇO perto de polos infectados (STONED / PING-PONG) para desmagnetizar em cadeia (Chain Dash)!';
  readonly controlsText = 'WASD / Setas: Percorrer a RNP · ESPAÇO: Dash Desmagnetizador';
  readonly accentColor = BR_GREEN;
  readonly durationSec = 38;
  readonly theme = 'brazil' as const;
  readonly supportsDash = true;

  private readonly arenaBounds = new Phaser.Geom.Rectangle(240, 150, 800, 480);
  private nodes: RnpNode[] = [];
  private linkPulsesGraphics?: Phaser.GameObjects.Graphics;
  private readonly backboneLinks: readonly [number, number][] = [
    [0, 1], [0, 2], [1, 2], [1, 4], [2, 3], [2, 4], [3, 4], [4, 5],
  ];
  private pulseClock = 0;
  private purged = 0;
  private readonly targetPurged = 8;
  private infectTimer = 1.6;
  private dashCooldown = 0;
  private chainWindow = 0;
  private finished = false;

  create(ctx: ArenaContext): void {
    const { scene } = ctx;
    this.finished = false;
    this.nodes = [];
    this.purged = 0;
    this.infectTimer = 1.6;
    this.dashCooldown = 0;
    this.chainWindow = 0;

    scene.add.rectangle(640, 395, 1280, 580, 0x071514, 0.96).setDepth(1);

    // Stylized polygonal silhouette of Brazil in emerald/gold wireframe
    const mapG = scene.add.graphics().setDepth(3);
    const brOutline = [
      new Phaser.Geom.Point(560, 152),
      new Phaser.Geom.Point(760, 178),
      new Phaser.Geom.Point(940, 260),
      new Phaser.Geom.Point(915, 395),
      new Phaser.Geom.Point(790, 520),
      new Phaser.Geom.Point(640, 622),
      new Phaser.Geom.Point(535, 525),
      new Phaser.Geom.Point(410, 415),
      new Phaser.Geom.Point(345, 290),
      new Phaser.Geom.Point(445, 195),
    ];
    mapG.fillStyle(0x0c241d, 0.72);
    mapG.fillPoints(brOutline, true);
    mapG.lineStyle(2, BR_GOLD, 0.45);
    mapG.strokePoints(brOutline, true);

    const defs = [
      { code: 'UFPE · PE', x: 870, y: 270 },
      { code: 'UnB · DF', x: 635, y: 345 },
      { code: 'UFMG · MG', x: 765, y: 425 },
      { code: 'UFRJ · RJ', x: 845, y: 495 },
      { code: 'USP · SP', x: 675, y: 505 },
      { code: 'UFRGS · RS', x: 625, y: 598 },
    ];

    // Glowing fiber optic backbone links connecting pioneer Brazilian universities
    mapG.lineStyle(2.5, BR_GREEN, 0.35);
    for (const [a, b] of this.backboneLinks) {
      mapG.lineBetween(defs[a].x, defs[a].y, defs[b].x, defs[b].y);
    }
    this.pulseClock = 0;
    this.linkPulsesGraphics = scene.add.graphics().setDepth(6);

    this.nodes = defs.map((d) => {
      const ring = scene.add.circle(d.x, d.y, 34, BR_GREEN, 0.1).setStrokeStyle(2, BR_GREEN, 0.85).setDepth(7);
      const core = scene.add.circle(d.x, d.y, 16, 0x0b2a20, 0.95).setStrokeStyle(2, BR_GOLD, 0.9).setDepth(9);
      const label = scene.add
        .text(d.x, d.y + 38, d.code, {
          fontFamily: '"Cascadia Code", Consolas, monospace',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#2DE085',
          backgroundColor: '#071514',
          padding: { x: 4, y: 1 },
        })
        .setOrigin(0.5)
        .setDepth(10);
      return {
        code: d.code,
        x: d.x,
        y: d.y,
        infected: false,
        virusName: '',
        ring,
        core,
        label,
      };
    });

    // Start with 2 floppy-disk outbreaks active
    this.infectNode(this.nodes[0], 'STONED');
    this.infectNode(this.nodes[4], 'PING-PONG');

    ctx.player.setPosition(635, 355).setScale(0.74).setDepth(24);
    ctx.playerShadow.setPosition(635, 359).setScale(0.72).setDepth(23);
  }

  update(ctx: ArenaContext, dtSec: number, timeRemainingSec: number): void {
    if (this.finished) return;

    this.dashCooldown = Math.max(0, this.dashCooldown - dtSec);
    this.chainWindow = Math.max(0, this.chainWindow - dtSec);

    // Live fiber-optic packets traveling between Brazilian RNP universities
    this.pulseClock += dtSec;
    if (this.linkPulsesGraphics && this.nodes.length >= 6) {
      this.linkPulsesGraphics.clear();
      this.backboneLinks.forEach(([aIdx, bIdx], i) => {
        const a = this.nodes[aIdx];
        const b = this.nodes[bIdx];
        const t = (this.pulseClock * 0.55 + i * 0.19) % 1;
        const px = Phaser.Math.Linear(a.x, b.x, t);
        const py = Phaser.Math.Linear(a.y, b.y, t);
        const alertLink = a.infected || b.infected;
        this.linkPulsesGraphics?.fillStyle(alertLink ? ALERT_RED : BR_GOLD, 0.9);
        this.linkPulsesGraphics?.fillCircle(px, py, 3.5);
      });
    }

    let vx = (ctx.input.right ? 1 : 0) - (ctx.input.left ? 1 : 0);
    let vy = (ctx.input.down ? 1 : 0) - (ctx.input.up ? 1 : 0);
    if (vx !== 0 && vy !== 0) {
      vx *= 0.7071;
      vy *= 0.7071;
    }
    if (ctx.input.dashPressed) {
      ctx.triggerMatrixDash(vx, vy, { speed: 740, durationSec: 0.18, cooldownSec: 0.95, tint: BR_GREEN });
    }
    const dashVel = ctx.getDashVelocity();
    ctx.setPlayerMotion(
      ctx.isDashing() ? dashVel.vx : vx * 345,
      ctx.isDashing() ? dashVel.vy : vy * 345,
      dtSec,
      this.arenaBounds
    );

    // Demagnetize Dash (SPACE / E)
    if (ctx.input.actionPressed && this.dashCooldown <= 0) {
      this.dashCooldown = 0.45;
      ctx.sfx.playDash();
      ctx.spawnAfterimage(BR_GOLD);

      // Snap-dash slightly toward nearest infected node within 140px for fluid feel!
      const nearestInfected = this.nodes
        .filter((n) => n.infected)
        .map((n) => ({ node: n, dist: Phaser.Math.Distance.Between(ctx.player.x, ctx.player.y - 12, n.x, n.y) }))
        .sort((a, b) => a.dist - b.dist)[0];

      const snapReach = 135 * ctx.modifiers.pulseRadiusMultiplier;
      if (nearestInfected && nearestInfected.dist <= snapReach) {
        const node = nearestInfected.node;
        ctx.player.setPosition(node.x, node.y + 8);
        ctx.playerShadow.setPosition(node.x, node.y + 12);
        ctx.spawnAfterimage(BR_GREEN);
        this.cleanNode(node);
        this.purged += 1;
        const isChain = this.chainWindow > 0;
        this.chainWindow = 2.6;
        if (isChain) {
          this.dashCooldown = 0.1; // Instant Chain-Dash reset!
        }
        const combo = ctx.addCombo();
        ctx.hitStop(40);
        ctx.sfx.playHit(combo);
        ctx.spawnPulseRing(node.x, node.y, 115, BR_GREEN);
        ctx.spawnBurst(node.x, node.y, isChain ? BR_GOLD : BR_GREEN, 16);
        ctx.spawnFloatingText(
          node.x,
          node.y - 34,
          isChain ? `CHAIN RNP x${combo}!` : `${node.code} LIMPO!`,
          isChain ? '#F2B84B' : '#2DE085'
        );
      } else {
        ctx.spawnPulseRing(ctx.player.x, ctx.player.y - 14, 75, BR_GOLD);
      }
    }

    // Periodic floppy-disk virus spread
    this.infectTimer -= dtSec;
    if (this.infectTimer <= 0) {
      this.infectTimer = 2.5;
      const cleanNodes = this.nodes.filter((n) => !n.infected);
      if (cleanNodes.length > 0) {
        const pick = cleanNodes[Math.floor(Math.random() * cleanNodes.length)];
        const viruses = ['STONED', 'PING-PONG', 'BRAIN 5¼"'];
        const vName = viruses[Math.floor(Math.random() * viruses.length)];
        this.infectNode(pick, vName);
        ctx.spawnPulseRing(pick.x, pick.y, 70, ALERT_RED);
      }
    }

    const infectedCount = this.nodes.filter((n) => n.infected).length;
    ctx.updateHud({
      progressPercent: Math.round((this.purged / this.targetPurged) * 100),
      progressLabel: `POLOS RNP LIMPOS: ${this.purged} / ${this.targetPurged}`,
      timeRemainingSec,
      statusText: `INFECTADOS: ${infectedCount}/6 (LIMITE: 5)`,
      statusColorHex: infectedCount < 4 ? '#2DE085' : '#FF9C94',
    });

    if (this.purged >= this.targetPurged) {
      this.finished = true;
      ctx.finish({
        passed: true,
        scoreBonus: (6 - infectedCount) * 6,
        summaryMetric: 'Backbone acadêmico da RNP (1989) estabilizado contra surtos de vírus de disquete!',
      });
    } else if (infectedCount >= 5 || timeRemainingSec <= 0) {
      this.finished = true;
      ctx.finish({
        passed: false,
        scoreBonus: 0,
        summaryMetric:
          infectedCount >= 5
            ? 'Vírus de disquete paralisaram a maioria dos polos universitários da RNP'
            : `Apenas ${this.purged}/${this.targetPurged} surtos contidos na RNP`,
      });
    }
  }

  private infectNode(node: RnpNode, virusName: string): void {
    node.infected = true;
    node.virusName = virusName;
    node.ring.setFillStyle(ALERT_RED, 0.22).setStrokeStyle(2.5, ALERT_RED, 1);
    node.core.setFillStyle(0x4a1618, 0.95).setStrokeStyle(2, 0xff9c94, 1);
    node.label.setText(`${node.code} [${virusName}]`).setColor('#FF9C94');
  }

  private cleanNode(node: RnpNode): void {
    node.infected = false;
    node.virusName = '';
    node.ring.setFillStyle(BR_GREEN, 0.12).setStrokeStyle(2, BR_GREEN, 0.9);
    node.core.setFillStyle(0x0b2a20, 0.95).setStrokeStyle(2, BR_GOLD, 0.9);
    node.label.setText(node.code).setColor('#2DE085');
  }

  destroy(): void {
    this.linkPulsesGraphics?.destroy();
    for (const n of this.nodes) {
      n.ring.destroy();
      n.core.destroy();
      n.label.destroy();
    }
    this.nodes = [];
  }
}

// ============================================================================
// BRASIL ERA 04 (1990–2010) — CERT.BR (1997): ESCUDO ANTI-TROJAN BANCÁRIO
// Estilo: Tactical Pop-Up Smasher / Threat Triage em 4 Terminais Bancários
// ============================================================================

interface BankTerminal {
  readonly name: string;
  readonly x: number;
  readonly y: number;
  underAttack: boolean;
  threatTimer: number;
  readonly maxThreatSec: number;
  readonly frame: Phaser.GameObjects.Rectangle;
  readonly statusTxt: Phaser.GameObjects.Text;
  readonly meterBg: Phaser.GameObjects.Rectangle;
  readonly meterFill: Phaser.GameObjects.Rectangle;
}

export class CertBrBankerShieldMode implements ArenaMode {
  readonly title = 'OPERAÇÃO CERT.BR (1997) — Escudo Anti-Trojan Bancário';
  readonly subtitle = 'CONEXÃO BRASIL · ERA 04 · INTERNET BANKING & CSIRT NACIONAL';
  readonly objectiveText =
    'Corra até os terminais invadidos por Trojan Banker (vermelho) e aperte ESPAÇO para derrubar a tela falsa antes do roubo de senha! Não bloqueie terminais HTTPS verdes!';
  readonly controlsText = 'WASD / Setas: Patrulhar Terminais · ESPAÇO: Bloqueio CERT.br';
  readonly accentColor = BR_GOLD;
  readonly durationSec = 38;
  readonly theme = 'brazil' as const;
  readonly supportsDash = true;

  private readonly arenaBounds = new Phaser.Geom.Rectangle(140, 165, 1000, 455);
  private terminals: BankTerminal[] = [];
  private spawnTimer = 0.7;
  private blocked = 0;
  private readonly targetBlocked = 9;
  private bankIntegrity = 4;
  private actionCooldown = 0;
  private finished = false;

  create(ctx: ArenaContext): void {
    const { scene } = ctx;
    this.finished = false;
    this.terminals = [];
    this.blocked = 0;
    this.bankIntegrity = 4 + ctx.modifiers.extraShieldCharges;
    this.spawnTimer = 0.7;
    this.actionCooldown = 0;

    scene.add.rectangle(640, 395, 1280, 580, 0x07121b, 0.96).setDepth(1);
    const bg = scene.add.graphics().setDepth(3);
    bg.lineStyle(1.5, BR_GOLD, 0.22);
    bg.strokeRect(110, 145, 1060, 495);
    bg.lineStyle(1, BR_GREEN, 0.18);
    bg.lineBetween(640, 145, 640, 640);
    bg.lineBetween(110, 392, 1170, 392);

    // Central CERT.br emblem
    scene.add
      .circle(640, 392, 54, BR_NAVY, 0.95)
      .setStrokeStyle(2, BR_GOLD, 0.8)
      .setDepth(5);
    scene.add
      .text(640, 392, 'CERT.br\nCSIRT\n1997', {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#F2B84B',
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(6);

    const coords = [
      { name: 'INTERNET BANKING 01', x: 345, y: 268 },
      { name: 'TECLADO VIRTUAL 02', x: 935, y: 268 },
      { name: 'TOKEN OTP 03', x: 345, y: 518 },
      { name: 'CERTIFICADO TLS 04', x: 935, y: 518 },
    ];

    this.terminals = coords.map((c) => {
      const frame = scene.add
        .rectangle(c.x, c.y, 240, 110, 0x0d2129, 0.95)
        .setStrokeStyle(2, BR_GREEN, 0.85)
        .setDepth(8);
      scene.add
        .text(c.x, c.y - 36, c.name, {
          fontFamily: '"Cascadia Code", Consolas, monospace',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#EDF2F4',
        })
        .setOrigin(0.5)
        .setDepth(10);
      const statusTxt = scene.add
        .text(c.x, c.y - 4, 'HTTPS LEGÍTIMO · OK', {
          fontFamily: '"Cascadia Code", Consolas, monospace',
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#2DE085',
        })
        .setOrigin(0.5)
        .setDepth(10);
      const meterBg = scene.add.rectangle(c.x, c.y + 30, 196, 10, 0x1a2835, 1).setVisible(false).setDepth(10);
      const meterFill = scene.add
        .rectangle(c.x - 98, c.y + 30, 4, 10, ALERT_RED, 1)
        .setOrigin(0, 0.5)
        .setVisible(false)
        .setDepth(11);

      return {
        name: c.name,
        x: c.x,
        y: c.y,
        underAttack: false,
        threatTimer: 0,
        maxThreatSec: 5.0,
        frame,
        statusTxt,
        meterBg,
        meterFill,
      };
    });

    this.triggerTrojan(this.terminals[0]);

    ctx.player.setPosition(640, 392).setScale(0.75).setDepth(24);
    ctx.playerShadow.setPosition(640, 396).setScale(0.74).setDepth(23);
  }

  update(ctx: ArenaContext, dtSec: number, timeRemainingSec: number): void {
    if (this.finished) return;

    this.actionCooldown = Math.max(0, this.actionCooldown - dtSec);

    let vx = (ctx.input.right ? 1 : 0) - (ctx.input.left ? 1 : 0);
    let vy = (ctx.input.down ? 1 : 0) - (ctx.input.up ? 1 : 0);
    if (vx !== 0 && vy !== 0) {
      vx *= 0.7071;
      vy *= 0.7071;
    }
    if (ctx.input.dashPressed) {
      ctx.triggerMatrixDash(vx, vy, { speed: 780, durationSec: 0.18, cooldownSec: 0.9, tint: BR_GOLD });
    }
    const dashVel = ctx.getDashVelocity();
    ctx.setPlayerMotion(
      ctx.isDashing() ? dashVel.vx : vx * 380,
      ctx.isDashing() ? dashVel.vy : vy * 380,
      dtSec,
      this.arenaBounds
    );

    // Action: Smash Trojan Banker pop-up!
    if (ctx.input.actionPressed && this.actionCooldown <= 0) {
      this.actionCooldown = 0.28;
      ctx.sfx.playDash();
      ctx.spawnAfterimage(BR_GOLD);

      const nearest = this.terminals
        .map((t) => ({ t, dist: Phaser.Math.Distance.Between(ctx.player.x, ctx.player.y - 12, t.x, t.y) }))
        .sort((a, b) => a.dist - b.dist)[0];

      if (nearest && nearest.dist <= 165) {
        const term = nearest.t;
        if (term.underAttack) {
          this.clearTrojan(term);
          this.blocked += 1;
          const combo = ctx.addCombo();
          ctx.hitStop(42);
          ctx.sfx.playHit(combo);
          ctx.spawnPulseRing(term.x, term.y, 125, BR_GREEN);
          ctx.spawnBurst(term.x, term.y, BR_GOLD, 16);
          ctx.spawnFloatingText(
            term.x,
            term.y - 54,
            combo >= 2 ? `TROJAN DERRUBADO x${combo}!` : 'TROJAN BANKER BLOQUEADO!',
            '#2DE085'
          );
        } else {
          this.bankIntegrity -= 1;
          ctx.resetCombo();
          ctx.sfx.playError();
          ctx.shakeCamera(0.006, 120);
          ctx.spawnFloatingText(term.x, term.y - 54, 'TERMINAL LEGÍTIMO! (FALSO POSITIVO)', '#F2B84B');
        }
      }
    }

    // Spawn new Banker Trojans
    this.spawnTimer -= dtSec;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = Math.max(1.35, 2.2 - this.blocked * 0.08);
      const safe = this.terminals.filter((t) => !t.underAttack);
      if (safe.length > 0) {
        const pick = safe[Math.floor(Math.random() * safe.length)];
        this.triggerTrojan(pick);
        ctx.spawnPulseRing(pick.x, pick.y, 85, ALERT_RED);
      }
    }

    // Advance threat timers
    for (const term of this.terminals) {
      if (!term.underAttack) continue;
      term.threatTimer += dtSec;
      const ratio = Phaser.Math.Clamp(term.threatTimer / term.maxThreatSec, 0, 1);
      term.meterFill.width = Math.max(4, ratio * 196);
      if (term.threatTimer >= term.maxThreatSec) {
        this.clearTrojan(term);
        this.bankIntegrity -= 1;
        ctx.resetCombo();
        ctx.sfx.playError();
        ctx.flashScreen(ALERT_RED, 0.18, 160);
        ctx.shakeCamera(0.008, 150);
        ctx.spawnBurst(term.x, term.y, ALERT_RED, 16);
        ctx.spawnFloatingText(term.x, term.y - 52, 'SENHA CAPTURADA PELO TROJAN!', '#FF9C94');
      }
    }

    ctx.updateHud({
      progressPercent: Math.round((this.blocked / this.targetBlocked) * 100),
      progressLabel: `TROJANS BLOQUEADOS: ${this.blocked} / ${this.targetBlocked}`,
      timeRemainingSec,
      statusText: `CONFIANÇA BANKING: ${this.bankIntegrity}/4`,
      statusColorHex: this.bankIntegrity > 1 ? '#2DE085' : '#FF9C94',
    });

    if (this.blocked >= this.targetBlocked) {
      this.finished = true;
      ctx.finish({
        passed: true,
        scoreBonus: this.bankIntegrity * 8,
        summaryMetric: '9 Trojans Bancários neutralizados em tempo real com protocolo de resposta CERT.br!',
      });
    } else if (this.bankIntegrity <= 0 || timeRemainingSec <= 0) {
      this.finished = true;
      ctx.finish({
        passed: false,
        scoreBonus: 0,
        summaryMetric:
          this.bankIntegrity <= 0
            ? 'Trojans Bancários roubaram credenciais dos clientes'
            : `Apenas ${this.blocked}/${this.targetBlocked} Trojans contidos no tempo`,
      });
    }
  }

  private triggerTrojan(term: BankTerminal): void {
    const fakes = ['POP-UP: BANC0-BR.NET!', 'TROJAN KEYLOGGER ATIVO!', 'TELA FALSA DETECTADA!'];
    term.underAttack = true;
    term.threatTimer = 0;
    term.frame.setFillStyle(0x2c1116, 0.96).setStrokeStyle(2.5, ALERT_RED, 1);
    term.statusTxt.setText(fakes[Math.floor(Math.random() * fakes.length)]).setColor('#FF9C94');
    term.meterBg.setVisible(true);
    term.meterFill.setVisible(true).width = 4;
  }

  private clearTrojan(term: BankTerminal): void {
    term.underAttack = false;
    term.threatTimer = 0;
    term.frame.setFillStyle(0x0d2129, 0.95).setStrokeStyle(2, BR_GREEN, 0.85);
    term.statusTxt.setText('HTTPS LEGÍTIMO · OK').setColor('#2DE085');
    term.meterBg.setVisible(false);
    term.meterFill.setVisible(false);
  }

  destroy(): void {
    for (const t of this.terminals) {
      t.frame.destroy();
      t.statusTxt.destroy();
      t.meterBg.destroy();
      t.meterFill.destroy();
    }
    this.terminals = [];
  }
}

// ============================================================================
// BRASIL ERA 05 (2010–PRESENTE) — ESCUDO PIX & LGPD (MED EM BULLET-TIME!)
// Estilo: Katana ZERO Bullet-Time Slash / Bloqueio Cautelar Instantâneo
// ============================================================================

interface PixBeam {
  readonly isFraud: boolean;
  readonly label: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  readonly container: Phaser.GameObjects.Container;
}

export class PixLgpdBulletTimeMode implements ArenaMode {
  readonly title = 'ESCUDO PIX & LGPD — Bloqueio Cautelar em Bullet-Time';
  readonly subtitle = 'CONEXÃO BRASIL · ERA 05 · BANCO CENTRAL, DICT & ANPD';
  readonly objectiveText =
    'Intercepte 10 fraudes PIX/LGPD (vermelhas) usando ESPAÇO (Dash MED com Bullet-Time)! Deixe transferências PIX legítimas (ciano/verde) chegarem ao Banco Central!';
  readonly controlsText = 'WASD / Setas: Interceptar Rotas PIX · ESPAÇO: Corte MED (Bullet-Time)';
  readonly accentColor = BR_CYAN;
  readonly durationSec = 40;
  readonly theme = 'brazil' as const;
  readonly supportsDash = true;

  private readonly arenaBounds = new Phaser.Geom.Rectangle(120, 150, 1040, 480);
  private beams: PixBeam[] = [];
  private coreHalo?: Phaser.GameObjects.Graphics;
  private coreAngle = 0;
  private spawnTimer = 0.55;
  private slashCooldown = 0;
  private bulletTimeSec = 0;
  private blockedFrauds = 0;
  private readonly targetFrauds = 10;
  private trustScore = 4;
  private finished = false;

  create(ctx: ArenaContext): void {
    const { scene } = ctx;
    this.finished = false;
    this.beams = [];
    this.blockedFrauds = 0;
    this.trustScore = 4 + ctx.modifiers.extraShieldCharges;
    this.slashCooldown = 0;
    this.bulletTimeSec = 0;

    // Sleek Brazilian PIX + Banco Central dark emerald/cyan command surface
    scene.add.rectangle(640, 395, 1280, 580, 0x061417, 0.96).setDepth(1);
    const g = scene.add.graphics().setDepth(3);

    // Concentric DICT/PIX settlement rings centered at (640, 395)
    g.lineStyle(1.5, BR_CYAN, 0.25);
    g.strokeCircle(640, 395, 120);
    g.strokeCircle(640, 395, 225);
    g.lineStyle(1.5, BR_GOLD, 0.18);
    g.strokeCircle(640, 395, 330);

    // Central PIX / DICT / LGPD Core (destination of all instant payments)
    const diamond = [
      new Phaser.Geom.Point(640, 345),
      new Phaser.Geom.Point(690, 395),
      new Phaser.Geom.Point(640, 445),
      new Phaser.Geom.Point(590, 395),
    ];
    g.fillStyle(0x0c2c2b, 0.95);
    g.fillPoints(diamond, true);
    g.lineStyle(2.5, BR_CYAN, 0.95);
    g.strokePoints(diamond, true);

    this.coreAngle = 0;
    this.coreHalo = scene.add.graphics().setDepth(5);

    scene.add
      .text(640, 395, 'PIX\nDICT\nLGPD', {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#32BCAD',
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(6);

    ctx.player.setPosition(640, 520).setScale(0.75).setDepth(24);
    ctx.playerShadow.setPosition(640, 524).setScale(0.74).setDepth(23);
  }

  update(ctx: ArenaContext, dtSec: number, timeRemainingSec: number): void {
    if (this.finished) return;

    this.slashCooldown = Math.max(0, this.slashCooldown - dtSec);
    this.bulletTimeSec = Math.max(0, this.bulletTimeSec - dtSec);
    const timeScale = this.bulletTimeSec > 0 ? 0.34 : 1.0;

    // Subtle rotating geometric PIX / DICT aura around the Banco Central core
    this.coreAngle += dtSec * (this.bulletTimeSec > 0 ? 0.45 : 1.15);
    if (this.coreHalo) {
      this.coreHalo.clear();
      const radius = this.bulletTimeSec > 0 ? 78 : 68;
      const pts: Phaser.Geom.Point[] = [];
      for (let i = 0; i < 4; i += 1) {
        const a = this.coreAngle + (i * Math.PI) / 2;
        pts.push(new Phaser.Geom.Point(640 + Math.cos(a) * radius, 395 + Math.sin(a) * radius));
      }
      this.coreHalo.lineStyle(2, this.bulletTimeSec > 0 ? BR_GOLD : BR_CYAN, 0.55);
      this.coreHalo.strokePoints(pts, true);
    }

    let vx = (ctx.input.right ? 1 : 0) - (ctx.input.left ? 1 : 0);
    let vy = (ctx.input.down ? 1 : 0) - (ctx.input.up ? 1 : 0);
    if (vx !== 0 && vy !== 0) {
      vx *= 0.7071;
      vy *= 0.7071;
    }
    if (ctx.input.dashPressed) {
      ctx.triggerMatrixDash(vx, vy, { speed: 760, durationSec: 0.18, cooldownSec: 0.95, tint: BR_CYAN });
    }
    const dashVel = ctx.getDashVelocity();
    ctx.setPlayerMotion(
      ctx.isDashing() ? dashVel.vx : vx * 365,
      ctx.isDashing() ? dashVel.vy : vy * 365,
      dtSec,
      this.arenaBounds
    );

    // MED Cautelar Bullet-Time Slash (SPACE / E)!
    if (ctx.input.actionPressed && this.slashCooldown <= 0) {
      this.slashCooldown = 0.65;
      this.bulletTimeSec = 0.38;
      ctx.sfx.playDash();
      ctx.spawnAfterimage(BR_CYAN);

      const startX = ctx.player.x;
      const startY = ctx.player.y - 14;
      if (vx !== 0 || vy !== 0) {
        const nextX = Phaser.Math.Clamp(ctx.player.x + vx * 82, this.arenaBounds.left, this.arenaBounds.right);
        const nextY = Phaser.Math.Clamp(ctx.player.y + vy * 82, this.arenaBounds.top, this.arenaBounds.bottom);
        ctx.player.setPosition(nextX, nextY);
        ctx.playerShadow.setPosition(nextX, nextY + 4);
        ctx.spawnAfterimage(BR_GOLD);
      }

      // Crisp Katana-style emerald/cyan slash line
      const slash = ctx.scene.add.graphics().setDepth(25);
      slash.lineStyle(5, BR_CYAN, 0.95);
      slash.lineBetween(startX, startY, ctx.player.x, ctx.player.y - 14);
      ctx.scene.tweens.add({
        targets: slash,
        alpha: 0,
        duration: 240,
        onComplete: () => slash.destroy(),
      });
      ctx.spawnPulseRing(ctx.player.x, ctx.player.y - 14, 152, BR_CYAN);

      let fraudsCut = 0;
      let legitCut = 0;
      const slashReach = 154 * ctx.modifiers.pulseRadiusMultiplier;
      this.beams = this.beams.filter((b) => {
        const dist = Phaser.Math.Distance.Between(ctx.player.x, ctx.player.y - 14, b.x, b.y);
        if (dist <= slashReach) {
          if (b.isFraud) {
            fraudsCut += 1;
            this.blockedFrauds += 1;
            const combo = ctx.addCombo();
            ctx.sfx.playHit(combo);
            ctx.spawnBurst(b.x, b.y, BR_GOLD, 14);
            ctx.spawnFloatingText(b.x, b.y - 20, `MED ESTORNADO x${combo}!`, '#F2B84B');
          } else {
            legitCut += 1;
            this.trustScore -= 1;
            ctx.resetCombo();
            ctx.sfx.playError();
            ctx.spawnBurst(b.x, b.y, BR_CYAN, 8);
            ctx.spawnFloatingText(b.x, b.y - 20, 'PIX LEGÍTIMO BLOQUEADO!', '#FF9C94');
          }
          b.container.destroy();
          return false;
        }
        return true;
      });

      if (fraudsCut >= 2) {
        ctx.hitStop(55);
        ctx.sfx.playPowerup();
        ctx.flashScreen(BR_GOLD, 0.18, 170);
        ctx.spawnFloatingText(ctx.player.x, ctx.player.y - 54, `MULTI-BLOQUEIO ANPD (x${fraudsCut})!`, '#2DE085');
      } else if (fraudsCut === 1) {
        ctx.hitStop(38);
      } else if (legitCut > 0) {
        ctx.shakeCamera(0.006, 120);
      }
    }

    this.spawnTimer -= dtSec * timeScale;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = 0.85;
      this.spawnBeam(ctx.scene);
    }

    const remaining: PixBeam[] = [];
    for (const b of this.beams) {
      b.x += b.vx * dtSec * timeScale;
      b.y += b.vy * dtSec * timeScale;
      b.container.setPosition(b.x, b.y);

      const distToCore = Phaser.Math.Distance.Between(b.x, b.y, 640, 395);
      if (distToCore <= 54) {
        if (b.isFraud) {
          this.trustScore -= 1;
          ctx.resetCombo();
          ctx.sfx.playError();
          ctx.flashScreen(ALERT_RED, 0.18, 160);
          ctx.shakeCamera(0.008, 150);
          ctx.spawnBurst(640, 395, ALERT_RED, 16);
          ctx.spawnFloatingText(640, 345, `GOLPE LIQUIDADO (${b.label})!`, '#FF9C94');
        } else {
          ctx.spawnPulseRing(640, 395, 76, BR_CYAN);
        }
        b.container.destroy();
        continue;
      }
      remaining.push(b);
    }
    this.beams = remaining;

    ctx.updateHud({
      progressPercent: Math.round((this.blockedFrauds / this.targetFrauds) * 100),
      progressLabel: `FRAUDES ESTORNADAS: ${this.blockedFrauds} / ${this.targetFrauds}`,
      timeRemainingSec,
      statusText:
        this.bulletTimeSec > 0
          ? 'BULLET-TIME MED ATIVO!'
          : `CONFORMIDADE PIX/LGPD: ${this.trustScore}/4`,
      statusColorHex: this.bulletTimeSec > 0 ? '#F2B84B' : this.trustScore > 1 ? '#32BCAD' : '#FF9C94',
    });

    if (this.blockedFrauds >= this.targetFrauds) {
      this.finished = true;
      ctx.finish({
        passed: true,
        scoreBonus: this.trustScore * 8,
        summaryMetric: '10 fraudes PIX e vazamentos LGPD bloqueados via MED com liquidação legítima preservada!',
      });
    } else if (this.trustScore <= 0 || timeRemainingSec <= 0) {
      this.finished = true;
      ctx.finish({
        passed: false,
        scoreBonus: 0,
        summaryMetric:
          this.trustScore <= 0
            ? 'Fraudes PIX ou bloqueios indevidos comprometeram a conformidade LGPD/DICT'
            : `Apenas ${this.blockedFrauds}/${this.targetFrauds} fraudes estornadas no tempo`,
      });
    }
  }

  private spawnBeam(scene: Phaser.Scene): void {
    const isFraud = Math.random() < 0.64;
    const angle = Math.random() * Math.PI * 2;
    const radius = 560;
    const x = Phaser.Math.Clamp(640 + Math.cos(angle) * radius, 85, 1195);
    const y = Phaser.Math.Clamp(395 + Math.sin(angle) * 320, 138, 650);

    const toCore = Math.atan2(395 - y, 640 - x);
    const speed = isFraud ? 132 + Math.random() * 48 : 155 + Math.random() * 45;
    const fraudLabels = ['GOLPE DEEPFAKE', 'CONTA LARANJA', 'VAZAMENTO CPF'];
    const legitLabels = ['PIX R$ 48 OK', 'DICT VERIF.', 'LGPD OK'];
    const label = isFraud
      ? fraudLabels[Math.floor(Math.random() * fraudLabels.length)]
      : legitLabels[Math.floor(Math.random() * legitLabels.length)];

    const stroke = isFraud ? ALERT_RED : BR_CYAN;
    const fill = isFraud ? 0x2c1014 : 0x0a2526;
    const pill = scene.add.rectangle(0, 0, 128, 30, fill, 0.95).setStrokeStyle(2, stroke, 1);
    const txt = scene.add
      .text(0, 0, label, {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '10.5px',
        fontStyle: 'bold',
        color: isFraud ? '#FF9C94' : '#32BCAD',
      })
      .setOrigin(0.5);

    const container = scene.add.container(x, y, [pill, txt]).setDepth(17);
    this.beams.push({
      isFraud,
      label,
      x,
      y,
      vx: Math.cos(toCore) * speed,
      vy: Math.sin(toCore) * speed,
      container,
    });
  }

  destroy(): void {
    this.coreHalo?.destroy();
    for (const b of this.beams) {
      b.container.destroy();
    }
    this.beams = [];
  }
}
