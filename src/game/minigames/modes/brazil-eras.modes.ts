import Phaser from 'phaser';
import { ArenaDiagnosticTag } from '../../../app/domain/models/machine.models';
import { ArenaContext, ArenaMode } from '../arena-mode.interface';

const BR_GREEN = 0x2de085;
const BR_GOLD = 0xf2b84b;
const ALERT_RED = 0xe05a4f;

// ============================================================================
// BRASIL ERA 01 (< 1950) — REDESIGN: CÓDIGO ITAMARATY & RÁDIO DA FEB (1944)
// 3 bancadas de rádio/telégrafo alinhadas às alcovas reais + Frequency Hopping
// ============================================================================

interface RadioBench {
  readonly id: number;
  readonly x: number;
  readonly freqLabel: string;
  readonly codeWord: string;
  eavesdropped: boolean;
  warningTimer: number;
  readonly panelBg: Phaser.GameObjects.Rectangle;
  readonly badge: Phaser.GameObjects.Text;
  readonly statusTxt: Phaser.GameObjects.Text;
}

export class ItamaratyTelegraphMode implements ArenaMode {
  readonly title = 'CÓDIGO ITAMARATY — Rádio & Cifra da FEB (1944)';
  readonly subtitle = 'CONEXÃO BRASIL · ERA 01 · SIGILO DIPLOMÁTICO & FREQUÊNCIA';
  readonly objectiveText =
    'Vá a uma bancada LIVRE da escuta vermelha e aperte ESPAÇO para cifrar 6 blocos do despacho da FEB!';
  readonly controlsText = 'A/D Mover · SHIFT Salto Rápido · ESPAÇO Cifrar Bloco';
  readonly accentColor = BR_GOLD;
  readonly durationSec = 42;
  readonly theme = 'brazil' as const;
  readonly supportsDash = true;

  private readonly floorY = 606;
  private readonly walkBounds = new Phaser.Geom.Rectangle(115, 606, 1050, 1);
  private readonly dispatchWords = ['RIO', 'FEB', '1944', 'MONTE', 'CASTELO', 'SEGURO'];

  private benches: RadioBench[] = [];
  private waveGraphics?: Phaser.GameObjects.Graphics;
  private dispatchBanner?: Phaser.GameObjects.Text;
  private encryptedBlocks = 0;
  private lastBenchId = -1;
  private eavesdropIndex = 1;
  private sweepTimer = 2.6;
  private wavePhase = 0;
  private lives = 3;
  private maxLives = 3;
  private tappedCount = 0;
  private transmitCooldown = 0;
  private finished = false;

  create(ctx: ArenaContext): void {
    const { scene } = ctx;
    this.finished = false;
    this.encryptedBlocks = 0;
    this.lastBenchId = -1;
    this.eavesdropIndex = 1;
    this.sweepTimer = 2.6;
    this.wavePhase = 0;
    this.maxLives = 3 + ctx.modifiers.extraShieldCharges;
    this.lives = this.maxLives;
    this.tappedCount = 0;
    this.transmitCooldown = 0;

    scene.add.image(0, 0, 'arena-itamaraty-bg').setOrigin(0, 0).setDepth(1);
    this.waveGraphics = scene.add.graphics().setDepth(12);

    // Diplomatic teleprinter banner showing decoded/ciphered dispatch progress
    scene.add
      .rectangle(640, 146, 680, 44, 0x091318, 0.94)
      .setStrokeStyle(1.5, BR_GOLD, 0.78)
      .setDepth(14);
    this.dispatchBanner = scene.add
      .text(640, 146, 'DESPACHO FEB:  ███  ███  ████  █████  ███████  ██████', {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#F2B84B',
      })
      .setOrigin(0.5)
      .setDepth(15);

    const specs = [
      { x: 245, freqLabel: 'CANAL A · 7.2 MHz', codeWord: 'CHAVE ALFA' },
      { x: 640, freqLabel: 'CANAL B · 9.8 MHz', codeWord: 'CHAVE BRAVO' },
      { x: 1035, freqLabel: 'CANAL C · 12.4 MHz', codeWord: 'CHAVE CHARLIE' },
    ];

    this.benches = specs.map((s, id) => {
      const panelBg = scene.add
        .rectangle(s.x, 326, 224, 118, 0x09151c, 0.86)
        .setStrokeStyle(2, id === this.eavesdropIndex ? ALERT_RED : BR_GREEN, 0.9)
        .setDepth(11);

      const badge = scene.add
        .text(s.x, 282, s.freqLabel, {
          fontFamily: '"Cascadia Code", Consolas, monospace',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#F2B84B',
        })
        .setOrigin(0.5)
        .setDepth(14);

      const statusTxt = scene.add
        .text(s.x, 368, id === this.eavesdropIndex ? 'ESCUTA INIMIGA!' : 'CANAL LIMPO [ESPAÇO]', {
          fontFamily: '"Cascadia Code", Consolas, monospace',
          fontSize: '10.5px',
          fontStyle: 'bold',
          color: id === this.eavesdropIndex ? '#FF9C94' : '#2DE085',
        })
        .setOrigin(0.5)
        .setDepth(14);

      return {
        id,
        x: s.x,
        freqLabel: s.freqLabel,
        codeWord: s.codeWord,
        eavesdropped: id === this.eavesdropIndex,
        warningTimer: 0,
        panelBg,
        badge,
        statusTxt,
      };
    });

    ctx.player.setPosition(245, this.floorY).setScale(1.06).setDepth(24);
    ctx.playerShadow.setPosition(245, this.floorY + 2).setScale(1).setDepth(23);
    ctx.showConceptTicker('ITAMARATY & FEB (1944) · ALTERNE CANAIS PARA EVITAR ESCUTA!', '#F2B84B');
  }

  update(ctx: ArenaContext, dtSec: number, timeRemainingSec: number): void {
    if (this.finished) return;

    this.wavePhase += dtSec * 6.4;
    this.transmitCooldown = Math.max(0, this.transmitCooldown - dtSec);

    const moveDir = (ctx.input.right ? 1 : 0) - (ctx.input.left ? 1 : 0);
    if (ctx.input.dashPressed) {
      ctx.triggerMatrixDash(moveDir, 0, {
        speed: 920,
        durationSec: 0.19,
        cooldownSec: 0.75,
        tint: BR_GOLD,
        horizontalOnly: true,
      });
    }
    const vx = ctx.isDashing() ? ctx.getDashVelocity().vx : moveDir * 420;
    ctx.setPlayerMotion(vx, 0, dtSec, this.walkBounds);

    // Shift enemy eavesdropper sweep across the 3 radio channels
    this.sweepTimer -= dtSec;
    if (this.sweepTimer <= 0) {
      this.sweepTimer = Math.max(1.8, 2.85 - this.encryptedBlocks * 0.14);
      const nextIdx = (this.eavesdropIndex + 1 + Math.floor(Math.random() * 2)) % this.benches.length;
      this.eavesdropIndex = nextIdx;
      this.benches.forEach((b, idx) => {
        b.eavesdropped = idx === this.eavesdropIndex;
      });
      ctx.sfx.playLock(1);
    }

    let activeBench: RadioBench | null = null;
    for (const b of this.benches) {
      const isNear = Math.abs(ctx.player.x - b.x) <= 120;
      if (isNear) activeBench = b;
      const borderColor = b.eavesdropped ? ALERT_RED : isNear ? BR_GREEN : BR_GOLD;
      b.panelBg.setStrokeStyle(isNear ? 3 : 2, borderColor, 0.95);
      b.statusTxt
        .setText(
          b.eavesdropped
            ? 'ESCUTA INIMIGA!'
            : isNear
              ? 'LIMPO · APERTE ESPAÇO!'
              : 'CANAL LIMPO'
        )
        .setColor(b.eavesdropped ? '#FF9C94' : isNear ? '#2DE085' : '#A9BAC6');
    }

    if ((ctx.input.actionPressed || ctx.input.secondaryPressed) && activeBench && this.transmitCooldown <= 0) {
      this.transmitCooldown = 0.36;
      if (activeBench.eavesdropped) {
        this.lives -= 1;
        this.tappedCount += 1;
        ctx.resetCombo();
        ctx.sfx.playError();
        ctx.shakeCamera(0.008, 150);
        ctx.flashScreen(ALERT_RED, 0.2, 160);
        ctx.spawnFloatingText(activeBench.x, 250, 'SINAL GRAMPEADO! -1 SIGILO', '#FF9C94');
        ctx.showConceptTicker('ESCUTA ATIVA! MUDE DE FREQUÊNCIA ANTES DE TRANSMITIR!', '#FF9C94');
      } else {
        const hopped = this.lastBenchId !== -1 && this.lastBenchId !== activeBench.id;
        this.lastBenchId = activeBench.id;
        this.encryptedBlocks += 1;
        const combo = ctx.addCombo();
        ctx.hitStop(34);
        ctx.sfx.playHit(combo);
        ctx.spawnPulseRing(activeBench.x, 326, 98, hopped ? BR_GOLD : BR_GREEN);
        ctx.spawnBurst(activeBench.x, 326, hopped ? BR_GOLD : BR_GREEN, 16);
        ctx.spawnFloatingText(
          activeBench.x,
          250,
          hopped ? `SALTO DE FREQUÊNCIA x${combo}!` : 'BLOCO CIFRADO!',
          hopped ? '#F2B84B' : '#2DE085'
        );
        ctx.showConceptTicker(
          `LIVRO DE CÓDIGOS ITAMARATY · "${this.dispatchWords[this.encryptedBlocks - 1]}" CIFRADO`,
          '#2DE085'
        );
        this.updateDispatchBanner();
        // Enemy immediately hunts the channel you just used!
        this.eavesdropIndex = activeBench.id;
        this.sweepTimer = 2.1;
        this.benches.forEach((b, idx) => {
          b.eavesdropped = idx === this.eavesdropIndex;
        });
      }
    }

    this.drawOscilloscopes();

    ctx.updateHud({
      progressPercent: Math.round((this.encryptedBlocks / this.dispatchWords.length) * 100),
      progressLabel: `DESPACHOS FEB: ${this.encryptedBlocks} / ${this.dispatchWords.length}`,
      timeRemainingSec,
      statusText: `SIGILO: ${this.lives}/${this.maxLives} · SALTE ENTRE CANAIS LIMPOS`,
      statusColorHex: this.lives > 1 ? '#F2B84B' : '#FF9C94',
    });

    if (this.encryptedBlocks >= this.dispatchWords.length) {
      this.finished = true;
      ctx.finish({
        passed: true,
        scoreBonus: this.lives * 10 + 14,
        summaryMetric:
          'Despacho completo da FEB ("RIO FEB 1944 MONTE CASTELO SEGURO") cifrado com salto de frequência!',
        diagnosticTag: 'CLEAN_CONTAINMENT',
      });
    } else if (this.lives <= 0 || timeRemainingSec <= 0) {
      this.finished = true;
      ctx.finish({
        passed: false,
        scoreBonus: 0,
        summaryMetric:
          this.lives <= 0
            ? `${this.tappedCount} transmissões sob escuta comprometeram o canal diplomático`
            : `Apenas ${this.encryptedBlocks}/${this.dispatchWords.length} blocos cifrados no tempo`,
        diagnosticTag: this.tappedCount > 0 ? 'CHANNEL_EAVESDROPPED' : 'SCALE_TIMEOUT',
      });
    }
  }

  private drawOscilloscopes(): void {
    const g = this.waveGraphics;
    if (!g) return;
    g.clear();
    for (const b of this.benches) {
      const color = b.eavesdropped ? ALERT_RED : BR_GREEN;
      const amp = b.eavesdropped ? 24 : 14;
      const freq = b.eavesdropped ? 0.14 : 0.07;
      g.lineStyle(2.5, color, 0.92);
      g.beginPath();
      for (let dx = -92; dx <= 92; dx += 8) {
        const wy = 326 + Math.sin(dx * freq + this.wavePhase + b.id) * amp;
        if (dx === -92) g.moveTo(b.x + dx, wy);
        else g.lineTo(b.x + dx, wy);
      }
      g.strokePath();
    }
  }

  private updateDispatchBanner(): void {
    const line = this.dispatchWords
      .map((w, i) => (i < this.encryptedBlocks ? w : '█'.repeat(w.length)))
      .join('  ');
    this.dispatchBanner?.setText(`DESPACHO FEB:  ${line}`).setColor('#2DE085');
  }

  destroy(): void {
    this.waveGraphics?.destroy();
    this.dispatchBanner?.destroy();
    for (const b of this.benches) {
      b.panelBg.destroy();
      b.badge.destroy();
      b.statusTxt.destroy();
    }
    this.benches = [];
  }
}

// ============================================================================
// BRASIL ERA 02 (1950–1970) — SERPRO (1964): COFRE DE FITAS & CARTÕES PERFURADOS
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
  readonly subtitle = 'CONEXÃO BRASIL · ERA 02 · MAINFRAMES & FITAS DE BRASÍLIA';
  readonly objectiveText =
    'Rebata o Pulso de Auditoria para purgar 15 cartões adulterados! ESPAÇO ativa SMASH perfurante.';
  readonly controlsText = 'A/D Defletor · ESPAÇO Smash · SHIFT Dash';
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

    scene.add.rectangle(640, 395, 1280, 580, 0x071316, 0.96).setDepth(1);
    const frame = scene.add.graphics().setDepth(4);
    frame.fillStyle(0x0a191f, 0.94);
    frame.fillRect(
      this.arenaLeft,
      this.arenaTop,
      this.arenaRight - this.arenaLeft,
      this.arenaBottom - this.arenaTop
    );
    frame.lineStyle(1, BR_GREEN, 0.08);
    for (let x = this.arenaLeft + 60; x < this.arenaRight; x += 61) {
      frame.lineBetween(x, this.arenaTop, x, this.arenaBottom);
    }
    for (let y = this.arenaTop + 54; y < this.arenaBottom; y += 54) {
      frame.lineBetween(this.arenaLeft, y, this.arenaRight, y);
    }
    frame.lineStyle(2.5, BR_GOLD, 0.85);
    frame.lineBetween(this.arenaLeft, this.arenaTop, this.arenaRight, this.arenaTop);
    frame.lineStyle(2, BR_GREEN, 0.72);
    frame.lineBetween(this.arenaLeft, this.arenaTop, this.arenaLeft, this.arenaBottom);
    frame.lineBetween(this.arenaRight, this.arenaTop, this.arenaRight, this.arenaBottom);
    frame.lineStyle(1.5, ALERT_RED, 0.35);
    frame.lineBetween(this.arenaLeft + 4, this.arenaBottom - 2, this.arenaRight - 4, this.arenaBottom - 2);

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

    const rowSpecs: readonly { readonly hp: number; readonly labels: readonly string[] }[] = [
      { hp: 2, labels: ['SELO-64 [2x]', 'LOTE-IR [2x]', 'CPF-REG [2x]', 'SERPRO [2x]', 'FITA-01 [2x]'] },
      { hp: 1, labels: ['FURO-ADULT.', 'JOB-FRAUDE', 'ERRO-BATCH', 'CARD-FAKE', 'SOMA-ERRADA'] },
      { hp: 1, labels: ['LOTE-NULO', 'ADULT-1964', 'DUPLICADO', 'FALHA-CPD', 'VAZAMENTO'] },
    ];

    const cardW = 166;
    const cardH = 40;
    rowSpecs.forEach((spec, r) => {
      spec.labels.forEach((txt, c) => {
        const bx = 272 + c * 184;
        const by = 178 + r * 54;
        const isArmored = spec.hp === 2;
        const bg = scene.add
          .rectangle(0, 0, cardW, cardH, isArmored ? 0x2c220e : 0x2a1116, 0.96)
          .setStrokeStyle(2, isArmored ? BR_GOLD : ALERT_RED, 0.95);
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

    this.paddleOuter = scene.add
      .rectangle(640, this.paddleY, this.paddleWidth, 16, 0x0d2d24, 0.96)
      .setStrokeStyle(2.5, BR_GREEN, 1)
      .setDepth(21);
    this.paddleCore = scene.add
      .rectangle(640, this.paddleY, Math.round(this.paddleWidth * 0.42), 6, BR_GOLD, 0.95)
      .setDepth(22);

    ctx.player.setPosition(640, 648).setScale(0.64).setDepth(24);
    ctx.playerShadow.setPosition(640, 651).setScale(0.68).setDepth(23);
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

    this.reelAngle += dtSec * (2.6 + ctx.getCombo() * 0.45);
    this.drawTapeReels();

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
    this.paddleCore?.setPosition(padX, this.paddleY).setSize(Math.round(this.paddleWidth * 0.42), 6);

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
        for (const ball of this.balls) {
          if (Math.abs(ball.x - padX) <= halfPad + 24 && Math.abs(ball.y - this.paddleY) <= 58) {
            this.triggerSmashOnBall(ctx, ball, padX);
          }
        }
      }
    }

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

    this.updatePowerups(ctx, dtSec, padX, halfPad);
    this.drawBallTrails();

    ctx.updateHud({
      progressPercent: Math.round((this.purgedCount / this.totalBricks) * 100),
      progressLabel: `CARTÕES PURGADOS: ${this.purgedCount} / ${this.totalBricks}`,
      timeRemainingSec,
      statusText: `FITAS BACKUP: ${this.lives}/${this.maxLives} · SMASH [ESPAÇO]`,
      statusColorHex: this.lives > 1 ? '#F2B84B' : '#FF9C94',
    });

    if (this.purgedCount >= this.totalBricks) {
      this.finished = true;
      ctx.finish({
        passed: true,
        scoreBonus: this.lives * 10 + this.balls.length * 4,
        summaryMetric: 'Todos os 15 cartões perfurados adulterados foram purgados na auditoria SERPRO (1964)!',
        diagnosticTag: 'CLEAN_CONTAINMENT',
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
        diagnosticTag: 'SCALE_TIMEOUT',
      });
    }
  }

  private updateBalls(ctx: ArenaContext, dtSec: number, padX: number, halfPad: number): void {
    const survivingBalls: AuditBall[] = [];
    for (const ball of this.balls) {
      ball.history.push({ x: ball.x, y: ball.y });
      if (ball.history.length > 7) ball.history.shift();
      ball.x += ball.vx * dtSec;
      ball.y += ball.vy * dtSec;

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
          const bounceAngle = relOffset * 1.02;
          ball.vx = Math.sin(bounceAngle) * speed;
          ball.vy = -Math.max(180, Math.cos(bounceAngle) * speed);
          ball.y = this.paddleY - 19;
          ctx.sfx.playLock(3);
          ctx.spawnBurst(ball.x, this.paddleY - 8, BR_GREEN, 6);
        }
      }

      for (const brick of this.bricks) {
        if (!brick.alive) continue;
        if (
          Math.abs(ball.x - brick.x) <= brick.w / 2 + 10 &&
          Math.abs(ball.y - brick.y) <= brick.h / 2 + 10
        ) {
          if (ball.pierceCharges > 0) {
            ball.pierceCharges -= 1;
            brick.hp = 0;
            if (ball.pierceCharges === 0) {
              ball.sprite.setFillStyle(BR_GREEN, 1).setStrokeStyle(2, 0xffffff, 0.95);
            }
          } else {
            brick.hp -= 1;
            const overlapX = brick.w / 2 + 10 - Math.abs(ball.x - brick.x);
            const overlapY = brick.h / 2 + 10 - Math.abs(ball.y - brick.y);
            if (overlapX < overlapY) {
              ball.vx = ball.x < brick.x ? -Math.abs(ball.vx) : Math.abs(ball.vx);
            } else {
              ball.vy = ball.y < brick.y ? -Math.abs(ball.vy) : Math.abs(ball.vy);
            }
          }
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
            ctx.spawnFloatingText(brick.x, brick.y - 14, `PURGADO x${combo}!`, '#2DE085');
            if (this.purgedCount % 3 === 0 && this.purgedCount < this.totalBricks) {
              this.spawnPowerup(ctx.scene, brick.x, brick.y, this.balls.length < 3 ? 'multi' : 'wide');
            }
          } else {
            brick.bg.setFillStyle(0x3a1419, 0.96).setStrokeStyle(2.5, ALERT_RED, 1);
            brick.label.setText('SELO RACHADO!').setColor('#FF9C94');
            ctx.sfx.playLock(4);
            ctx.spawnBurst(brick.x, brick.y, BR_GOLD, 9);
          }
          break;
        }
      }

      ball.sprite.setPosition(ball.x, ball.y);
      if (ball.y > this.arenaBottom + 18) {
        ball.sprite.destroy();
        continue;
      }
      survivingBalls.push(ball);
    }

    this.balls = survivingBalls;
    if (this.balls.length === 0 && !this.finished) {
      this.lives -= 1;
      ctx.resetCombo();
      ctx.sfx.playError();
      ctx.flashScreen(ALERT_RED, 0.18, 160);
      ctx.shakeCamera(0.008, 150);
      ctx.spawnFloatingText(padX, this.paddleY - 40, '-1 FITA BACKUP!', '#FF9C94');
      if (this.lives > 0) {
        this.launchPauseTimer = 0.72;
        this.spawnAuditBall(ctx.scene, padX, this.paddleY - 22, 220, -375);
      }
    }
  }

  private triggerSmashOnBall(ctx: ArenaContext, ball: AuditBall, padX: number): void {
    const halfPad = Math.max(40, this.paddleWidth / 2);
    const relOffset = Phaser.Math.Clamp((ball.x - padX) / halfPad, -0.85, 0.85);
    ball.vx = Math.sin(relOffset * 0.92) * 545;
    ball.vy = -Math.max(290, Math.cos(relOffset * 0.92) * 545);
    ball.y = this.paddleY - 20;
    ball.pierceCharges = 2;
    ball.sprite.setFillStyle(BR_GOLD, 1).setStrokeStyle(3, 0xffffff, 1);
    ctx.hitStop(40);
    ctx.sfx.playPowerup();
    ctx.flashScreen(BR_GOLD, 0.14, 140);
    ctx.spawnBurst(ball.x, this.paddleY - 12, BR_GOLD, 16);
    ctx.spawnFloatingText(ball.x, this.paddleY - 44, 'SMASH PERFURANTE!', '#F2B84B');
  }

  private spawnAuditBall(scene: Phaser.Scene, x: number, y: number, vx: number, vy: number): void {
    const sprite = scene.add.circle(x, y, 10, BR_GREEN, 1).setStrokeStyle(2, 0xffffff, 0.95).setDepth(20);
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

  private updatePowerups(ctx: ArenaContext, dtSec: number, padX: number, halfPad: number): void {
    const remaining: SerproPowerup[] = [];
    for (const p of this.powerups) {
      p.y += 172 * dtSec;
      p.container.setPosition(p.x, p.y);
      if (Math.abs(p.x - padX) <= halfPad + 46 && Math.abs(p.y - this.paddleY) <= 28) {
        ctx.sfx.playPowerup();
        ctx.spawnPulseRing(padX, this.paddleY, 96, p.kind === 'multi' ? BR_GREEN : BR_GOLD);
        if (p.kind === 'multi') {
          const ref = this.balls[0];
          this.spawnAuditBall(ctx.scene, ref ? ref.x : padX, this.paddleY - 26, -245, -385);
          ctx.spawnFloatingText(padX, this.paddleY - 46, 'MULTI-PULSO ATIVO!', '#2DE085');
        } else {
          this.wideTimer = 9.0;
          this.paddleWidth = Math.round(this.basePaddleWidth * 1.38);
          ctx.spawnFloatingText(padX, this.paddleY - 46, 'DEFLETOR AMPLIADO!', '#F2B84B');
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
    for (const r of [
      { x: 78, y: 222, dir: 1 },
      { x: 78, y: 342, dir: -1 },
      { x: 1202, y: 222, dir: -1 },
      { x: 1202, y: 342, dir: 1 },
    ]) {
      g.fillStyle(0x102229, 1);
      g.fillCircle(r.x, r.y, 34);
      g.lineStyle(2, BR_GOLD, 0.72);
      g.strokeCircle(r.x, r.y, 34);
      g.lineStyle(1.5, BR_GREEN, 0.45);
      g.strokeCircle(r.x, r.y, 16);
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
      g.fillStyle(BR_GREEN, 1);
      g.fillCircle(r.x, r.y, 5);
    }
  }

  destroy(): void {
    this.fxGraphics?.destroy();
    this.reelGraphics?.destroy();
    this.paddleOuter?.destroy();
    this.paddleCore?.destroy();
    for (const b of this.bricks) b.container.destroy();
    for (const ball of this.balls) ball.sprite.destroy();
    for (const p of this.powerups) p.container.destroy();
    this.bricks = [];
    this.balls = [];
    this.powerups = [];
  }
}

// ============================================================================
// BRASIL ERA 03 (1970–1990) — REDESIGN: CONSTRUTOR RNP (1989) NO MAPA DO BRASIL
// Construtividade real: erguer o backbone universitário + instalar quarentenas
// ============================================================================

interface RnpCampus {
  readonly id: number;
  readonly name: string;
  readonly state: string;
  readonly x: number;
  readonly y: number;
  connected: boolean;
  infected: boolean;
  virusName: string;
  quarantineTimer: number;
  readonly label: Phaser.GameObjects.Text;
  readonly statusTxt: Phaser.GameObjects.Text;
}

export class RnpBackboneChainMode implements ArenaMode {
  readonly title = 'CONSTRUTOR RNP (1989) — Erguendo a Internet Brasileira';
  readonly subtitle = 'CONEXÃO BRASIL · ERA 03 · BACKBONE ACADÊMICO & DISQUETES';
  readonly objectiveText =
    'Leve Módulos Dourados da UnB aos 5 polos apagados (ESPAÇO) para ligar 100% da RNP! E instala Quarentena.';
  readonly controlsText = 'WASD Mapa Brasil · ESPAÇO Conectar/Limpar · E Quarentena · SHIFT Dash';
  readonly accentColor = BR_GREEN;
  readonly durationSec = 48;
  readonly theme = 'brazil' as const;
  readonly supportsDash = true;

  private readonly bounds = new Phaser.Geom.Rectangle(125, 148, 1030, 510);
  private readonly virusPool = ['STONED', 'BRAIN', 'PING-PONG'];

  private campuses: RnpCampus[] = [];
  private builtLinks: [number, number][] = [];
  private netGraphics?: Phaser.GameObjects.Graphics;
  private carryingModule = false;
  private moduleOriginId = 0;
  private quarantineCredits = 2;
  private floppyTimer = 3.2;
  private packetT = 0;
  private finished = false;

  create(ctx: ArenaContext): void {
    const { scene } = ctx;
    this.finished = false;
    this.builtLinks = [];
    this.carryingModule = true; // Start already carrying 1st Backbone Cable from UnB!
    this.moduleOriginId = 0;
    this.quarantineCredits = 2;
    this.floppyTimer = 3.4;
    this.packetT = 0;

    scene.add.image(0, 0, 'arena-rnp-brasil-bg').setOrigin(0, 0).setDepth(1);
    this.netGraphics = scene.add.graphics().setDepth(9);

    // True geographic positions on our 1280x720 pixel-art topographic Brazil map!
    const specs = [
      { name: 'UnB', state: 'DF', x: 638, y: 344, connected: true },
      { name: 'UFPE', state: 'PE', x: 836, y: 266, connected: false },
      { name: 'UFMG', state: 'MG', x: 730, y: 408, connected: false },
      { name: 'UFRJ', state: 'RJ', x: 794, y: 500, connected: false },
      { name: 'USP', state: 'SP', x: 646, y: 504, connected: false },
      { name: 'UFRGS', state: 'RS', x: 598, y: 600, connected: false },
    ];

    this.campuses = specs.map((s, id) => {
      const label = scene.add
        .text(s.x, s.y + 34, `${s.name} · ${s.state}`, {
          fontFamily: '"Cascadia Code", Consolas, monospace',
          fontSize: '11px',
          fontStyle: 'bold',
          color: s.connected ? '#2DE085' : '#A9BAC6',
          backgroundColor: '#081218',
          padding: { x: 6, y: 2 },
        })
        .setOrigin(0.5)
        .setDepth(14);

      const statusTxt = scene.add
        .text(s.x, s.y - 34, s.connected ? 'BASE RNP · ATIVO' : 'OFFLINE · CONECTAR', {
          fontFamily: '"Cascadia Code", Consolas, monospace',
          fontSize: '9.5px',
          fontStyle: 'bold',
          color: s.connected ? '#F2B84B' : '#9AAAB8',
        })
        .setOrigin(0.5)
        .setDepth(14);

      return {
        id,
        name: s.name,
        state: s.state,
        x: s.x,
        y: s.y,
        connected: s.connected,
        infected: false,
        virusName: '',
        quarantineTimer: 0,
        label,
        statusTxt,
      };
    });

    ctx.player.setPosition(642, 386).setScale(0.64).setDepth(24);
    ctx.playerShadow.setPosition(642, 389).setScale(0.66).setDepth(23);
    ctx.showConceptTicker('VOCÊ CARREGA UM CABO RNP! LEVE ATÉ UM CAMPUS APAGADO E APERTE ESPAÇO!', '#F2B84B');
  }

  update(ctx: ArenaContext, dtSec: number, timeRemainingSec: number): void {
    if (this.finished) return;

    this.packetT = (this.packetT + dtSec * 0.85) % 1;

    const ix = (ctx.input.right ? 1 : 0) - (ctx.input.left ? 1 : 0);
    const iy = (ctx.input.down ? 1 : 0) - (ctx.input.up ? 1 : 0);
    if (ctx.input.dashPressed) {
      ctx.triggerMatrixDash(ix, iy, { speed: 840, durationSec: 0.18, cooldownSec: 0.78, tint: BR_GOLD });
    }
    if (ctx.isDashing()) {
      const dv = ctx.getDashVelocity();
      ctx.setPlayerMotion(dv.vx, dv.vy, dtSec, this.bounds);
    } else {
      const mag = Math.hypot(ix, iy) || 1;
      ctx.setPlayerMotion((ix / mag) * 345, (iy / mag) * 345, dtSec, this.bounds);
    }

    const px = ctx.player.x;
    const py = ctx.player.y - 24;

    // Auto-pickup Backbone Module when passing near any connected & clean campus!
    if (!this.carryingModule) {
      for (const c of this.campuses) {
        if (c.connected && !c.infected && Math.hypot(px - c.x, py - c.y) <= 58) {
          this.carryingModule = true;
          this.moduleOriginId = c.id;
          ctx.sfx.playLock(2);
          ctx.spawnPulseRing(c.x, c.y, 58, BR_GOLD);
          ctx.spawnFloatingText(c.x, c.y - 44, 'CABO BACKBONE COLETADO!', '#F2B84B');
          break;
        }
      }
    }

    // Primary [SPACE]: Connect offline campus OR Purge floppy infection!
    if (ctx.input.actionPressed) {
      const reach = 84 * ctx.modifiers.pulseRadiusMultiplier;
      let nearest: RnpCampus | null = null;
      let bestD = reach;
      for (const c of this.campuses) {
        const d = Math.hypot(px - c.x, py - c.y);
        if (d < bestD) {
          bestD = d;
          nearest = c;
        }
      }

      if (nearest) {
        if (nearest.infected) {
          nearest.infected = false;
          nearest.virusName = '';
          const combo = ctx.addCombo();
          ctx.hitStop(30);
          ctx.sfx.playHit(combo);
          ctx.spawnPulseRing(nearest.x, nearest.y, 82, BR_GREEN);
          ctx.spawnBurst(nearest.x, nearest.y, BR_GREEN, 14);
          ctx.spawnFloatingText(nearest.x, nearest.y - 48, 'DISQUETE PURGADO!', '#2DE085');
        } else if (!nearest.connected && this.carryingModule) {
          nearest.connected = true;
          this.carryingModule = false;
          this.quarantineCredits += 1;
          this.builtLinks.push([this.moduleOriginId, nearest.id]);
          const combo = ctx.addCombo();
          ctx.hitStop(40);
          ctx.sfx.playPowerup();
          ctx.flashScreen(BR_GOLD, 0.14, 150);
          ctx.spawnPulseRing(nearest.x, nearest.y, 110, BR_GOLD);
          ctx.spawnBurst(nearest.x, nearest.y, BR_GOLD, 18);
          ctx.spawnFloatingText(nearest.x, nearest.y - 48, `${nearest.name} CONECTADA À RNP x${combo}!`, '#F2B84B');
          ctx.showConceptTicker(`BACKBONE RNP EXPANDIDO: ${nearest.name} (${nearest.state}) ONLINE · +1 QUARENTENA [E]!`, '#2DE085');
        }
      }
    }

    // Secondary [E]: Install local Floppy Quarantine Station at nearest connected campus!
    if (ctx.input.secondaryPressed && this.quarantineCredits > 0) {
      const target = this.campuses.find(
        (c) => c.connected && Math.hypot(px - c.x, py - c.y) <= 84 * ctx.modifiers.pulseRadiusMultiplier
      );
      if (target) {
        this.quarantineCredits -= 1;
        target.infected = false;
        target.quarantineTimer = 15;
        ctx.sfx.playLock(5);
        ctx.spawnPulseRing(target.x, target.y, 92, 0x4fc3f7);
        ctx.spawnFloatingText(target.x, target.y - 48, 'QUARENTENA 5¼" ATIVA!', '#4FC3F7');
        ctx.showConceptTicker(`ESTAÇÃO DE QUARENTENA EM ${target.name} · BLOQUEIA DISQUETES POR 15s`, '#4FC3F7');
      }
    }

    // Update floppy outbreaks on connected unprotected campuses
    this.floppyTimer -= dtSec;
    if (this.floppyTimer <= 0) {
      this.floppyTimer = 3.8;
      const vulnerable = this.campuses.filter((c) => c.connected && !c.infected && c.quarantineTimer <= 0);
      if (vulnerable.length > 0) {
        const victim = vulnerable[Math.floor(Math.random() * vulnerable.length)];
        victim.infected = true;
        victim.virusName = this.virusPool[Math.floor(Math.random() * this.virusPool.length)];
        ctx.sfx.playError();
        ctx.spawnPulseRing(victim.x, victim.y, 70, ALERT_RED);
        ctx.spawnFloatingText(victim.x, victim.y - 44, `DISQUETE ${victim.virusName}!`, '#FF9C94');
      }
    }

    for (const c of this.campuses) {
      if (c.quarantineTimer > 0) c.quarantineTimer = Math.max(0, c.quarantineTimer - dtSec);
      c.label.setColor(c.infected ? '#FF9C94' : c.connected ? '#2DE085' : '#9AAAB8');
      c.statusTxt
        .setText(
          c.infected
            ? `VÍRUS ${c.virusName}!`
            : c.quarantineTimer > 0
              ? `QUARENTENA ${Math.ceil(c.quarantineTimer)}s`
              : c.connected
                ? 'RNP ONLINE'
                : this.carryingModule
                  ? 'ESPAÇO P/ LIGAR!'
                  : 'OFFLINE'
        )
        .setColor(
          c.infected ? '#FF9C94' : c.quarantineTimer > 0 ? '#4FC3F7' : c.connected ? '#2DE085' : '#F2B84B'
        );
    }

    this.drawBackbone(px, py);

    const connectedCount = this.campuses.filter((c) => c.connected).length;
    const infectedCount = this.campuses.filter((c) => c.infected).length;

    ctx.updateHud({
      progressPercent: Math.round(((connectedCount - 1) / (this.campuses.length - 1)) * 100),
      progressLabel: `BACKBONE RNP: ${connectedCount} / ${this.campuses.length} POLOS`,
      timeRemainingSec,
      statusText: `${this.carryingModule ? 'CABO PRONTO!' : 'PEGUE CABO EM POLO ATIVO'} · QUARENTENAS [E]: ${this.quarantineCredits}`,
      statusColorHex: infectedCount >= 3 ? '#FF9C94' : '#F2B84B',
    });

    if (connectedCount >= this.campuses.length && infectedCount === 0) {
      this.finished = true;
      ctx.finish({
        passed: true,
        scoreBonus: 26 + this.quarantineCredits * 6,
        summaryMetric:
          'Backbone nacional da RNP (1989) 100% construído ligando UnB, UFPE, UFMG, UFRJ, USP e UFRGS sem vírus!',
        diagnosticTag: 'CLEAN_CONTAINMENT',
      });
    } else if (infectedCount >= 4 || timeRemainingSec <= 0) {
      this.finished = true;
      ctx.finish({
        passed: false,
        scoreBonus: 0,
        summaryMetric:
          infectedCount >= 4
            ? 'Surtos simultâneos de vírus de disquete comprometeram 4 polos universitários da RNP'
            : `Apenas ${connectedCount}/${this.campuses.length} polos ligados ao backbone da RNP no tempo`,
        diagnosticTag: infectedCount >= 4 ? 'UNPROTECTED_EXPANSION' : 'SCALE_TIMEOUT',
      });
    }
  }

  private drawBackbone(px: number, py: number): void {
    const g = this.netGraphics;
    if (!g) return;
    g.clear();

    // Draw permanent golden-emerald constructed fiber backbone links across Brazil!
    for (const [aId, bId] of this.builtLinks) {
      const a = this.campuses[aId];
      const b = this.campuses[bId];
      g.lineStyle(5, BR_GREEN, 0.25);
      g.lineBetween(a.x, a.y, b.x, b.y);
      g.lineStyle(2.5, BR_GOLD, 0.92);
      g.lineBetween(a.x, a.y, b.x, b.y);
      const dx = Phaser.Math.Linear(a.x, b.x, this.packetT);
      const dy = Phaser.Math.Linear(a.y, b.y, this.packetT);
      g.fillStyle(BR_GREEN, 1);
      g.fillCircle(dx, dy, 4.5);
    }

    // Tether line when carrying a new Backbone Cable Module!
    if (this.carryingModule) {
      const origin = this.campuses[this.moduleOriginId];
      g.lineStyle(2.5, BR_GOLD, 0.72);
      g.lineBetween(origin.x, origin.y, px, py);
      g.fillStyle(BR_GOLD, 1);
      g.fillCircle(px, py - 24, 6);
    }

    // Campus nodes
    for (const c of this.campuses) {
      const color = c.infected ? ALERT_RED : c.connected ? BR_GREEN : 0x566b7a;
      g.fillStyle(color, c.connected || c.infected ? 0.18 : 0.08);
      g.fillCircle(c.x, c.y, 28);
      g.fillStyle(0x0b161d, 0.95);
      g.fillCircle(c.x, c.y, 17);
      g.lineStyle(2.5, c.connected ? BR_GOLD : color, 0.96);
      g.strokeCircle(c.x, c.y, 17);
      g.fillStyle(color, 1);
      g.fillCircle(c.x, c.y, 7);

      if (c.quarantineTimer > 0) {
        g.lineStyle(2.5, 0x4fc3f7, 0.85);
        g.strokeCircle(c.x, c.y, 33);
      }
    }
  }

  destroy(): void {
    this.netGraphics?.destroy();
    for (const c of this.campuses) {
      c.label.destroy();
      c.statusTxt.destroy();
    }
    this.campuses = [];
    this.builtLinks = [];
  }
}

// ============================================================================
// BRASIL ERA 04 (1990–2010) — REDESIGN: SALA DE CRISE CERT.BR (DEFESA EM CAMADAS)
// 3 contramedidas brasileiras reais: [1] Teclado Virtual · [2] TLS · [3] Token OTP
// ============================================================================

type BankThreatTool = 1 | 2 | 3;

interface BankingStation {
  readonly id: number;
  readonly name: string;
  readonly x: number;
  readonly y: number;
  activeTool: BankThreatTool | null;
  progress: number;
  readonly cardBg: Phaser.GameObjects.Rectangle;
  readonly titleTxt: Phaser.GameObjects.Text;
  readonly alertTxt: Phaser.GameObjects.Text;
  readonly hintTxt: Phaser.GameObjects.Text;
  readonly meterFill: Phaser.GameObjects.Rectangle;
}

export class CertBrBankerShieldMode implements ArenaMode {
  readonly title = 'SALA DE CRISE CERT.BR (1997) — Defesa em Camadas';
  readonly subtitle = 'CONEXÃO BRASIL · ERA 04 · INTERNET BANKING & CSIRT';
  readonly objectiveText =
    'Equipe [1] Teclado Virtual · [2] Certificado TLS · [3] Token OTP e aperte ESPAÇO nos 10 ataques!';
  readonly controlsText = 'WASD Patrulhar · 1/2/3 ou E Trocar Defesa · ESPAÇO Aplicar · SHIFT Dash';
  readonly accentColor = BR_GOLD;
  readonly durationSec = 48;
  readonly theme = 'brazil' as const;
  readonly supportsDash = true;

  private readonly bounds = new Phaser.Geom.Rectangle(145, 165, 990, 480);
  private readonly toolSpecs: Record<
    BankThreatTool,
    { readonly name: string; readonly threat: string; readonly color: number; readonly hex: string }
  > = {
    1: { name: '[1] TECLADO VIRTUAL', threat: 'KEYLOGGER ATIVO!', color: BR_GOLD, hex: '#F2B84B' },
    2: { name: '[2] CERTIFICADO TLS', threat: 'TELA FALSA PHISHING!', color: 0x4fc3f7, hex: '#4FC3F7' },
    3: { name: '[3] TOKEN OTP', threat: 'SEQUESTRO DE SESSÃO!', color: BR_GREEN, hex: '#2DE085' },
  };

  private stations: BankingStation[] = [];
  private equippedTool: BankThreatTool = 1;
  private toolBadge?: Phaser.GameObjects.Text;
  private toolAura?: Phaser.GameObjects.Arc;
  private blocked = 0;
  private readonly targetBlocked = 10;
  private csirtCharge = 0;
  private trust = 4;
  private maxTrust = 4;
  private wrongToolHits = 0;
  private spawnTimer = 0.8;
  private finished = false;

  create(ctx: ArenaContext): void {
    const { scene } = ctx;
    this.finished = false;
    this.equippedTool = 1;
    this.blocked = 0;
    this.csirtCharge = 0;
    this.maxTrust = 4 + ctx.modifiers.extraShieldCharges;
    this.trust = this.maxTrust;
    this.wrongToolHits = 0;
    this.spawnTimer = 0.8;

    scene.add.image(0, 0, 'arena-certbr-bg').setOrigin(0, 0).setDepth(1);

    // Central CERT.br 1997 CSIRT Emblem Hub
    scene.add
      .circle(640, 392, 48, 0x0b1f24, 0.94)
      .setStrokeStyle(2.5, BR_GOLD, 0.9)
      .setDepth(8);
    scene.add
      .text(640, 392, 'CERT.br\nCSIRT\n1997', {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#F2B84B',
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(9);

    // Equipped Brazilian Countermeasure Bar at top of playfield
    this.toolBadge = scene.add
      .text(640, 130, '', {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#F2B84B',
        backgroundColor: '#0A1219',
        padding: { x: 12, y: 4 },
      })
      .setOrigin(0.5)
      .setDepth(30);

    const coords = [
      { name: 'TERMINAL BANCO 01', x: 350, y: 266 },
      { name: 'TERMINAL BANCO 02', x: 930, y: 266 },
      { name: 'TERMINAL BANCO 03', x: 350, y: 526 },
      { name: 'TERMINAL BANCO 04', x: 930, y: 526 },
    ];

    this.stations = coords.map((c, id) => {
      const cardBg = scene.add
        .rectangle(c.x, c.y, 246, 114, 0x0b1a20, 0.94)
        .setStrokeStyle(2, BR_GREEN, 0.85)
        .setDepth(10);
      const titleTxt = scene.add
        .text(c.x, c.y - 36, c.name, {
          fontFamily: '"Cascadia Code", Consolas, monospace',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#EDF2F4',
        })
        .setOrigin(0.5)
        .setDepth(12);
      const alertTxt = scene.add
        .text(c.x, c.y - 8, 'HTTPS SEGURO', {
          fontFamily: '"Cascadia Code", Consolas, monospace',
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#2DE085',
        })
        .setOrigin(0.5)
        .setDepth(12);
      const hintTxt = scene.add
        .text(c.x, c.y + 14, 'SESSÃO LEGÍTIMA', {
          fontFamily: '"Cascadia Code", Consolas, monospace',
          fontSize: '10px',
          fontStyle: 'bold',
          color: '#9AAAB8',
        })
        .setOrigin(0.5)
        .setDepth(12);
      scene.add.rectangle(c.x, c.y + 38, 196, 8, 0x1a2835, 1).setDepth(11);
      const meterFill = scene.add
        .rectangle(c.x - 98, c.y + 38, 2, 8, ALERT_RED, 1)
        .setOrigin(0, 0.5)
        .setDepth(12);
      return { id, name: c.name, x: c.x, y: c.y, activeTool: null, progress: 0, cardBg, titleTxt, alertTxt, hintTxt, meterFill };
    });

    this.toolAura = scene.add
      .circle(640, 392, 34, BR_GOLD, 0.14)
      .setStrokeStyle(2, BR_GOLD, 0.85)
      .setDepth(21);

    ctx.player.setPosition(640, 412).setScale(0.7).setDepth(24);
    ctx.playerShadow.setPosition(640, 415).setScale(0.72).setDepth(23);

    this.triggerBankAttack(this.stations[0], 1);
    this.refreshToolVisual();
    ctx.showConceptTicker('USE [1] TECLADO VIRTUAL · [2] TLS · [3] TOKEN OTP PARA CADA VETOR!', '#F2B84B');
  }

  update(ctx: ArenaContext, dtSec: number, timeRemainingSec: number): void {
    if (this.finished) return;

    // Switch Brazilian Countermeasure via 1/2/3 or E cycle!
    if (ctx.input.slotPressed) {
      this.equippedTool = ctx.input.slotPressed;
      ctx.sfx.playLock(this.equippedTool);
      this.refreshToolVisual();
    } else if (ctx.input.secondaryPressed) {
      this.equippedTool = ((this.equippedTool % 3) + 1) as BankThreatTool;
      ctx.sfx.playLock(this.equippedTool);
      this.refreshToolVisual();
    }

    const ix = (ctx.input.right ? 1 : 0) - (ctx.input.left ? 1 : 0);
    const iy = (ctx.input.down ? 1 : 0) - (ctx.input.up ? 1 : 0);
    if (ctx.input.dashPressed) {
      ctx.triggerMatrixDash(ix, iy, {
        speed: 860,
        durationSec: 0.18,
        cooldownSec: 0.78,
        tint: this.toolSpecs[this.equippedTool].color,
      });
    }
    if (ctx.isDashing()) {
      const dv = ctx.getDashVelocity();
      ctx.setPlayerMotion(dv.vx, dv.vy, dtSec, this.bounds);
    } else {
      const mag = Math.hypot(ix, iy) || 1;
      ctx.setPlayerMotion((ix / mag) * 365, (iy / mag) * 365, dtSec, this.bounds);
    }

    const px = ctx.player.x;
    const py = ctx.player.y - 24;
    this.toolAura?.setPosition(px, py);

    // Spawn banking attacks
    this.spawnTimer -= dtSec;
    if (this.spawnTimer <= 0) {
      const idle = this.stations.filter((s) => s.activeTool === null);
      if (idle.length > 0) {
        const pick = idle[Math.floor(Math.random() * idle.length)];
        const tool = (1 + Math.floor(Math.random() * 3)) as BankThreatTool;
        this.triggerBankAttack(pick, tool);
      }
      this.spawnTimer = 2.55;
    }

    // Apply equipped Brazilian Countermeasure on SPACE
    if (ctx.input.actionPressed) {
      const reach = 148 * ctx.modifiers.pulseRadiusMultiplier;
      let target: BankingStation | null = null;
      let bestD = reach;
      for (const s of this.stations) {
        const d = Math.hypot(px - s.x, py - s.y);
        if (d < bestD) {
          bestD = d;
          target = s;
        }
      }

      if (target && target.activeTool !== null) {
        if (target.activeTool === this.equippedTool) {
          const spec = this.toolSpecs[target.activeTool];
          this.clearStation(target);
          this.blocked += 1;
          this.csirtCharge += 1;
          const combo = ctx.addCombo();
          ctx.hitStop(32);
          ctx.sfx.playHit(combo);
          ctx.spawnPulseRing(target.x, target.y, 98, spec.color);
          ctx.spawnBurst(target.x, target.y, spec.color, 15);
          ctx.spawnFloatingText(target.x, target.y - 54, `${spec.name} OK x${combo}!`, spec.hex);

          // Every 3 matched defenses triggers automatic BOLETIM CERT.BR national wave!
          if (this.csirtCharge >= 3) {
            this.csirtCharge = 0;
            ctx.sfx.playPowerup();
            ctx.flashScreen(BR_GREEN, 0.18, 200);
            ctx.spawnPulseRing(640, 392, 340, BR_GOLD);
            ctx.showConceptTicker('BOLETIM NACIONAL CERT.BR! TODOS OS TERMINAIS BLINDADOS!', '#F2B84B');
            for (const other of this.stations) {
              if (other.activeTool !== null) {
                this.clearStation(other);
                this.blocked += 1;
                ctx.spawnBurst(other.x, other.y, BR_GOLD, 12);
              }
            }
          }
        } else {
          const needed = this.toolSpecs[target.activeTool];
          this.wrongToolHits += 1;
          ctx.resetCombo();
          ctx.sfx.playError();
          ctx.shakeCamera(0.006, 120);
          ctx.spawnFloatingText(target.x, target.y - 54, `USE ${needed.name}!`, needed.hex);
          ctx.showConceptTicker(`CONTRAMEDIDA ERRADA! ${needed.threat} EXIGE ${needed.name}`, needed.hex);
        }
      }
    }

    // Advance active banking threats
    for (const s of this.stations) {
      if (s.activeTool === null) {
        s.meterFill.width = 2;
        continue;
      }
      s.progress += dtSec * 0.145;
      s.meterFill.width = Math.max(4, Math.min(1, s.progress) * 196);
      if (s.progress >= 1) {
        this.clearStation(s);
        this.trust -= 1;
        ctx.resetCombo();
        ctx.sfx.playError();
        ctx.flashScreen(ALERT_RED, 0.2, 160);
        ctx.shakeCamera(0.008, 150);
        ctx.spawnFloatingText(s.x, s.y - 46, 'FRAUDE CONCLUÍDA! -1 CONFIANÇA', '#FF9C94');
      }
    }

    ctx.updateHud({
      progressPercent: Math.round((this.blocked / this.targetBlocked) * 100),
      progressLabel: `FRAUDES BARRADAS: ${this.blocked} / ${this.targetBlocked}`,
      timeRemainingSec,
      statusText: `CONFIANÇA: ${this.trust}/${this.maxTrust} · BOLETIM CERT.BR: ${this.csirtCharge}/3`,
      statusColorHex: this.trust > 1 ? '#F2B84B' : '#FF9C94',
    });

    if (this.blocked >= this.targetBlocked) {
      this.finished = true;
      ctx.finish({
        passed: true,
        scoreBonus: this.trust * 10 + (this.wrongToolHits === 0 ? 18 : 0),
        summaryMetric: `${this.blocked} ataques bancários neutralizados com Teclado Virtual, TLS e Token OTP (CERT.br 1997)!`,
        diagnosticTag: 'CLEAN_CONTAINMENT',
      });
    } else if (this.trust <= 0 || timeRemainingSec <= 0) {
      this.finished = true;
      ctx.finish({
        passed: false,
        scoreBonus: 0,
        summaryMetric:
          this.wrongToolHits >= 3
            ? 'Contramedidas incompatíveis atrasaram o bloqueio dos Trojans Bancários'
            : `Apenas ${this.blocked}/${this.targetBlocked} fraudes bancárias neutralizadas`,
        diagnosticTag: this.wrongToolHits >= 2 ? 'WRONG_COUNTERMEASURE' : 'SCALE_TIMEOUT',
      });
    }
  }

  private triggerBankAttack(s: BankingStation, tool: BankThreatTool): void {
    const spec = this.toolSpecs[tool];
    s.activeTool = tool;
    s.progress = 0;
    s.cardBg.setFillStyle(0x281319, 0.96).setStrokeStyle(2.5, spec.color, 1);
    s.alertTxt.setText(spec.threat).setColor('#FF9C94');
    s.hintTxt.setText(`DEFESA: ${spec.name}`).setColor(spec.hex);
  }

  private clearStation(s: BankingStation): void {
    s.activeTool = null;
    s.progress = 0;
    s.cardBg.setFillStyle(0x0b1a20, 0.94).setStrokeStyle(2, BR_GREEN, 0.85);
    s.alertTxt.setText('HTTPS SEGURO').setColor('#2DE085');
    s.hintTxt.setText('SESSÃO LEGÍTIMA').setColor('#9AAAB8');
  }

  private refreshToolVisual(): void {
    const spec = this.toolSpecs[this.equippedTool];
    this.toolAura?.setFillStyle(spec.color, 0.16).setStrokeStyle(2.5, spec.color, 0.92);
    this.toolBadge
      ?.setText(`EQUIPADO: ${spec.name}   ·   [1] TECLADO  [2] TLS  [3] OTP`)
      .setColor(spec.hex);
  }

  destroy(): void {
    this.toolBadge?.destroy();
    this.toolAura?.destroy();
    for (const s of this.stations) {
      s.cardBg.destroy();
      s.titleTxt.destroy();
      s.alertTxt.destroy();
      s.hintTxt.destroy();
      s.meterFill.destroy();
    }
    this.stations = [];
  }
}

// ============================================================================
// BRASIL ERA 05 (2010–HOJE) — GRAND FINALE REDESIGN: CORREDOR SPI PIX & LGPD
// Perspectiva 2.5D estilo Katana ZERO na passarela do Banco Central + Bullet-Time!
// ============================================================================

interface SpiCapsule {
  readonly kind: 'pix-legit' | 'pix-fraud' | 'lgpd-leak';
  x: number;
  readonly y: number;
  readonly speed: number;
  alive: boolean;
  readonly container: Phaser.GameObjects.Container;
}

export class PixLgpdBulletTimeMode implements ArenaMode {
  readonly title = 'OPERAÇÃO PIX & LGPD — Corredor SPI Banco Central';
  readonly subtitle = 'CONEXÃO BRASIL · ERA 05 · MED, DICT, ICP-BRASIL & ANPD';
  readonly objectiveText =
    'Salte (W/↑) e intercepte 10 fraudes/vazamentos com ESPAÇO (Corte MED)! E ativa Bullet-Time · Preserve PIX verdes!';
  readonly controlsText = 'A/D Correr · W/↑ Pular · ESPAÇO Corte MED · E Bullet-Time · SHIFT Dash';
  readonly accentColor = BR_GREEN;
  readonly durationSec = 48;
  readonly theme = 'brazil' as const;
  readonly supportsDash = true;

  private readonly floorY = 610;
  private readonly portalX = 1152;
  private readonly walkBounds = new Phaser.Geom.Rectangle(110, 610, 960, 1);

  private capsules: SpiCapsule[] = [];
  private fxGraphics?: Phaser.GameObjects.Graphics;
  private bulletOverlay?: Phaser.GameObjects.Rectangle;
  private overdriveBanner?: Phaser.GameObjects.Text;

  private playerY = 610;
  private playerVy = 0;
  private grounded = true;
  private slashCooldown = 0;
  private bulletTimeSec = 0;
  private overdriveCharge = 0;
  private readonly maxOverdrive = 3;
  private spawnTimer = 0.7;

  private intercepted = 0;
  private readonly targetIntercepted = 10;
  private compliance = 4;
  private maxCompliance = 4;
  private falsePositives = 0;
  private missedFrauds = 0;
  private finished = false;

  create(ctx: ArenaContext): void {
    const { scene } = ctx;
    this.finished = false;
    this.capsules = [];
    this.playerY = this.floorY;
    this.playerVy = 0;
    this.grounded = true;
    this.slashCooldown = 0;
    this.bulletTimeSec = 0;
    this.overdriveCharge = 2; // Almost ready so player feels Bullet-Time fast!
    this.spawnTimer = 0.7;
    this.intercepted = 0;
    this.maxCompliance = 4 + ctx.modifiers.extraShieldCharges;
    this.compliance = this.maxCompliance;
    this.falsePositives = 0;
    this.missedFrauds = 0;

    scene.add.image(0, 0, 'arena-pix-spi-bg').setOrigin(0, 0).setDepth(1);
    this.fxGraphics = scene.add.graphics().setDepth(12);

    // Subtle Bullet-Time emerald vignette
    this.bulletOverlay = scene.add
      .rectangle(640, 360, 1280, 720, 0x0b3a2e, 0)
      .setDepth(37);

    // Golden-Emerald SPI Instant Settlement Portal on the right!
    scene.add
      .rectangle(this.portalX, 468, 92, 290, 0x0a1f1e, 0.86)
      .setStrokeStyle(3, BR_GOLD, 0.95)
      .setDepth(10);
    scene.add
      .text(this.portalX, 468, 'PORTAL\nSPI\nPIX\n< 10s', {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#F2B84B',
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(11);

    this.overdriveBanner = scene.add
      .text(640, 130, '', {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '11.5px',
        fontStyle: 'bold',
        color: '#F2B84B',
        backgroundColor: '#0A1219',
        padding: { x: 12, y: 4 },
      })
      .setOrigin(0.5)
      .setDepth(30);

    ctx.player.setPosition(620, this.floorY).setScale(0.95).setDepth(24);
    ctx.playerShadow.setPosition(620, this.floorY + 2).setScale(0.95).setDepth(23);

    this.spawnCapsule(scene, 'pix-fraud');
    ctx.showConceptTicker('CORREDOR SPI BANCO CENTRAL · CORTE FRAUDES [ESPAÇO] · BULLET-TIME [E]!', '#2DE085');
  }

  update(ctx: ArenaContext, dtSec: number, timeRemainingSec: number): void {
    if (this.finished) return;

    this.slashCooldown = Math.max(0, this.slashCooldown - dtSec);
    if (this.bulletTimeSec > 0) {
      this.bulletTimeSec = Math.max(0, this.bulletTimeSec - dtSec);
      this.bulletOverlay?.setFillStyle(0x0d4034, 0.22);
    } else {
      this.bulletOverlay?.setFillStyle(0x0d4034, 0);
    }
    const worldScale = this.bulletTimeSec > 0 ? 0.34 : 1.0;

    // Trigger Bullet-Time Sentinel Overdrive with [E]!
    if (ctx.input.secondaryPressed && this.overdriveCharge >= this.maxOverdrive && this.bulletTimeSec <= 0) {
      this.overdriveCharge = 0;
      this.bulletTimeSec = 4.2;
      ctx.sfx.playPowerup();
      ctx.flashScreen(BR_GREEN, 0.2, 200);
      ctx.spawnPulseRing(ctx.player.x, this.playerY - 60, 220, BR_GOLD);
      ctx.showConceptTicker('MODO SENTINELA BULLET-TIME · BLOQUEIO CAUTELAR MED EM MILISSEGUNDOS!', '#F2B84B');
    }

    // 2.5D Horizontal Movement + Jump + Matrix Dash
    const moveDir = (ctx.input.right ? 1 : 0) - (ctx.input.left ? 1 : 0);
    if (ctx.input.dashPressed) {
      ctx.triggerMatrixDash(moveDir, 0, {
        speed: 960,
        durationSec: 0.18,
        cooldownSec: 0.72,
        tint: BR_GOLD,
        horizontalOnly: true,
      });
    }
    const vx = ctx.isDashing() ? ctx.getDashVelocity().vx : moveDir * 440;
    ctx.setPlayerMotion(vx, 0, dtSec, this.walkBounds);

    if (ctx.input.up && this.grounded) {
      this.playerVy = -640;
      this.grounded = false;
      ctx.sfx.playLock(4);
    }
    if (!this.grounded) {
      this.playerVy += 1520 * dtSec;
      this.playerY += this.playerVy * dtSec;
      if (this.playerY >= this.floorY) {
        this.playerY = this.floorY;
        this.playerVy = 0;
        this.grounded = true;
      }
    }
    ctx.player.setY(this.playerY);
    ctx.playerShadow.setPosition(ctx.player.x, this.floorY + 2).setScale(this.grounded ? 0.95 : 0.62);

    // MED / LGPD Slash on SPACE!
    const px = ctx.player.x;
    const py = this.playerY - 68;
    if (ctx.input.actionPressed && this.slashCooldown <= 0) {
      this.slashCooldown = 0.24;
      const slashRadius = 152 * ctx.modifiers.pulseRadiusMultiplier;
      ctx.sfx.playDash();
      ctx.spawnPulseRing(px, py, slashRadius, BR_GOLD);

      let hitAny = false;
      for (const cap of this.capsules) {
        if (!cap.alive) continue;
        if (Math.hypot(cap.x - px, cap.y - py) <= slashRadius) {
          cap.alive = false;
          hitAny = true;
          if (cap.kind === 'pix-legit') {
            this.falsePositives += 1;
            this.compliance = Math.max(0, this.compliance - 1);
            ctx.resetCombo();
            ctx.sfx.playError();
            ctx.flashScreen(ALERT_RED, 0.18, 160);
            ctx.shakeCamera(0.008, 140);
            ctx.spawnFloatingText(cap.x, cap.y - 26, 'FALSO POSITIVO! PIX LEGÍTIMO', '#FF9C94');
            ctx.showConceptTicker('BLOQUEAR PIX LEGÍTIMO QUEBRA DISPONIBILIDADE FINANCEIRA!', '#FF9C94');
          } else {
            this.intercepted += 1;
            this.overdriveCharge = Math.min(this.maxOverdrive, this.overdriveCharge + 1);
            const combo = ctx.addCombo();
            ctx.hitStop(45);
            ctx.sfx.playHit(combo);
            ctx.flashScreen(BR_GOLD, 0.12, 120);
            ctx.spawnBurst(cap.x, cap.y, cap.kind === 'lgpd-leak' ? 0x4fc3f7 : BR_GOLD, 16);
            const tag = cap.kind === 'lgpd-leak' ? 'LGPD · ANPD OK!' : 'MED ESTORNADO!';
            ctx.spawnFloatingText(cap.x, cap.y - 28, `${tag} x${combo}`, '#F2B84B');
            ctx.showConceptTicker(
              cap.kind === 'lgpd-leak'
                ? 'VAZAMENTO DE CPF BLOQUEADO · CONFORMIDADE LGPD (LEI 13.709/2018)'
                : 'MECANISMO ESPECIAL DE DEVOLUÇÃO (MED) · VALOR DEVOLVIDO À VÍTIMA!',
              '#2DE085'
            );
          }
        }
      }
      if (!hitAny) {
        ctx.spawnBurst(px + (ctx.player.flipX ? -40 : 40), py, BR_GREEN, 6);
      }
    }

    // Spawn high-speed SPI transaction capsules along the 2 corridor rails
    this.spawnTimer -= dtSec * worldScale;
    if (this.spawnTimer <= 0 && this.capsules.length < 5) {
      this.spawnTimer = Math.max(0.95, 1.45 - this.intercepted * 0.04);
      const roll = Math.random();
      const kind: SpiCapsule['kind'] =
        roll < 0.3 ? 'pix-legit' : roll < 0.72 ? 'pix-fraud' : 'lgpd-leak';
      this.spawnCapsule(ctx.scene, kind);
    }

    // Advance capsules toward the SPI Settlement Portal
    const aliveCaps: SpiCapsule[] = [];
    for (const cap of this.capsules) {
      if (!cap.alive) {
        cap.container.destroy();
        continue;
      }
      cap.x += cap.speed * dtSec * worldScale;
      cap.container.setPosition(cap.x, cap.y);

      if (cap.x >= this.portalX - 42) {
        cap.container.destroy();
        if (cap.kind === 'pix-legit') {
          this.overdriveCharge = Math.min(this.maxOverdrive, this.overdriveCharge + 1);
          ctx.sfx.playLock(3);
          ctx.spawnBurst(this.portalX - 40, cap.y, BR_GREEN, 10);
          ctx.spawnFloatingText(this.portalX - 70, cap.y - 22, 'PIX LIQUIDADO OK!', '#2DE085');
        } else {
          this.missedFrauds += 1;
          this.compliance = Math.max(0, this.compliance - 1);
          ctx.resetCombo();
          ctx.sfx.playError();
          ctx.flashScreen(ALERT_RED, 0.2, 170);
          ctx.shakeCamera(0.008, 150);
          ctx.spawnFloatingText(
            this.portalX - 80,
            cap.y - 24,
            cap.kind === 'lgpd-leak' ? 'CPF VAZOU! LGPD -1' : 'FRAUDE LIQUIDOU!',
            '#FF9C94'
          );
        }
        continue;
      }
      aliveCaps.push(cap);
    }
    this.capsules = aliveCaps;

    this.drawCorridorRails();

    this.overdriveBanner?.setText(
      this.bulletTimeSec > 0
        ? `MODO SENTINELA BULLET-TIME ATIVO (${this.bulletTimeSec.toFixed(1)}s)`
        : this.overdriveCharge >= this.maxOverdrive
          ? 'BULLET-TIME CARREGADO! APERTE [E] PARA DESACELERAR O CORREDOR SPI!'
          : `CARGA BULLET-TIME [E]: ${this.overdriveCharge} / ${this.maxOverdrive}`
    );

    ctx.updateHud({
      progressPercent: Math.round((this.intercepted / this.targetIntercepted) * 100),
      progressLabel: `FRAUDES/LGPD CONTIDAS: ${this.intercepted} / ${this.targetIntercepted}`,
      timeRemainingSec,
      statusText: `CONFORMIDADE PIX/LGPD: ${this.compliance}/${this.maxCompliance}`,
      statusColorHex: this.compliance > 1 ? '#2DE085' : '#FF9C94',
    });

    if (this.intercepted >= this.targetIntercepted) {
      this.finished = true;
      ctx.finish({
        passed: true,
        scoreBonus: this.compliance * 12 + (this.falsePositives === 0 ? 18 : 0),
        summaryMetric: `${this.intercepted} fraudes PIX e vazamentos LGPD interceptados no Corredor SPI com MED e ANPD!`,
        diagnosticTag: 'CLEAN_CONTAINMENT',
      });
    } else if (this.compliance <= 0 || timeRemainingSec <= 0) {
      this.finished = true;
      const tag: ArenaDiagnosticTag =
        this.falsePositives > this.missedFrauds
          ? 'FALSE_POSITIVE_OVERBLOCK'
          : this.missedFrauds > 0
            ? 'MED_DELAY'
            : 'SCALE_TIMEOUT';
      ctx.finish({
        passed: false,
        scoreBonus: 0,
        summaryMetric:
          tag === 'FALSE_POSITIVE_OVERBLOCK'
            ? `${this.falsePositives} transferências PIX legítimas bloqueadas quebraram a confiança do SPI`
            : `Apenas ${this.intercepted}/${this.targetIntercepted} ameaças interceptadas antes da liquidação`,
        diagnosticTag: tag,
      });
    }
  }

  private spawnCapsule(scene: Phaser.Scene, kind: SpiCapsule['kind']): void {
    const laneY = Math.random() < 0.52 ? 536 : 422;
    const isLegit = kind === 'pix-legit';
    const isLgpd = kind === 'lgpd-leak';
    const fill = isLegit ? 0x0e2f26 : isLgpd ? 0x2d1833 : 0x3b1318;
    const stroke = isLegit ? BR_GREEN : isLgpd ? 0xe8a849 : ALERT_RED;
    const text = isLegit ? 'PIX · ICP-BR OK' : isLgpd ? 'VAZAMENTO CPF' : 'CONTA LARANJA!';
    const hex = isLegit ? '#2DE085' : isLgpd ? '#F2B84B' : '#FF9C94';

    const bg = scene.add.rectangle(0, 0, 146, 36, fill, 0.96).setStrokeStyle(2.5, stroke, 1);
    const lbl = scene.add
      .text(0, 0, text, {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: hex,
      })
      .setOrigin(0.5);
    const container = scene.add.container(86, laneY, [bg, lbl]).setDepth(18);
    const speed = isLegit ? 265 : 295 + this.intercepted * 8;
    this.capsules.push({ kind, x: 86, y: laneY, speed, alive: true, container });
  }

  private drawCorridorRails(): void {
    const g = this.fxGraphics;
    if (!g) return;
    g.clear();
    for (const laneY of [422, 536]) {
      g.lineStyle(2, BR_GREEN, 0.25);
      g.lineBetween(76, laneY, this.portalX - 48, laneY);
    }
    // Glowing reflective walkway edge
    g.lineStyle(2, BR_GOLD, 0.6);
    g.lineBetween(76, this.floorY + 2, this.portalX - 48, this.floorY + 2);
  }

  destroy(): void {
    this.fxGraphics?.destroy();
    this.bulletOverlay?.destroy();
    this.overdriveBanner?.destroy();
    for (const c of this.capsules) c.container.destroy();
    this.capsules = [];
  }
}
