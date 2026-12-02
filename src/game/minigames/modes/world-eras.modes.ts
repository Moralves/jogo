import Phaser from 'phaser';
import { ArenaContext, ArenaMode } from '../arena-mode.interface';

// ============================================================================
// MÁQUINA 01 — MISSÃO MUNDIAL: ENIGMA LOCKPICK (3 ROTORES, < 1950)
// ============================================================================

interface RotorStation {
  readonly index: number;
  readonly x: number;
  readonly dialY: number;
  readonly targetCode: number;
  readonly revealChunk: string;
  angle: number;
  speed: number;
  direction: 1 | -1;
  stage: 0 | 1 | 2; // 0 = initial, 1 = fine-tune, 2 = locked
  readonly dialGraphics: Phaser.GameObjects.Graphics;
  readonly spotlight: Phaser.GameObjects.Triangle;
  readonly badge: Phaser.GameObjects.Text;
  readonly stageDots: Phaser.GameObjects.Text;
}

export class EnigmaRotorRunMode implements ArenaMode {
  readonly title = 'ENIGMA LOCKPICK — Criptoanálise dos 3 Rotores (< 1950)';
  readonly subtitle = 'MÁQUINA 01 · ERA DOS PRIMÓRDIOS · BLETCHLEY PARK';
  readonly objectiveText =
    'Corra até cada Rotor e aperte ESPAÇO quando o ponteiro cruzar o arco verde ("E") 2 vezes por rotor! Acertos PERFECT reduzem a interceptação.';
  readonly controlsText =
    'A / D ou ← / →: Correr · SHIFT: Matrix Dash · ESPAÇO / E: Sintonizar Engrenagem';
  readonly accentColor = 0x38e58c;
  readonly durationSec = 40;
  readonly supportsDash = true;

  private readonly floorY = 602;
  private readonly targetAngle = -Math.PI / 2; // 12 o'clock green frequency arc
  private readonly walkBounds = new Phaser.Geom.Rectangle(110, 602, 1060, 1);

  private stations: RotorStation[] = [];
  private decodedBanner?: Phaser.GameObjects.Text;
  private interceptBar?: Phaser.GameObjects.Rectangle;
  private interceptProgress = 0;
  private misses = 0;
  private perfects = 0;
  private afterimageTimer = 0;
  private finished = false;

  create(ctx: ArenaContext): void {
    const { scene } = ctx;
    this.finished = false;
    this.interceptProgress = 0;
    this.misses = 0;
    this.perfects = 0;
    this.afterimageTimer = 0;

    // Atmospheric museum gallery backdrop
    scene.add.image(0, 0, 'era01-bg-far').setOrigin(0, 0).setAlpha(0.72).setDepth(1);
    scene.add.image(0, 0, 'era01-bg-mid').setOrigin(0, 0).setAlpha(0.84).setDepth(2);

    // Live decoded teleprinter banner
    scene.add
      .rectangle(640, 146, 650, 52, 0x091017, 0.94)
      .setStrokeStyle(1.5, 0x38e58c, 0.65)
      .setDepth(10);
    this.decodedBanner = scene.add
      .text(640, 146, 'CIFRADO:  UGGG   XJMZWE   JQLJRF', {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#E8A849',
      })
      .setOrigin(0.5)
      .setDepth(11);

    // Enemy intercept signal progress bar
    scene.add
      .text(640, 188, 'SINAL INTERCEPTADOR INIMIGO (ENIGMA)', {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#FF9C94',
      })
      .setOrigin(0.5)
      .setDepth(10);
    scene.add.rectangle(640, 206, 440, 10, 0x1c2530, 0.92).setDepth(10);
    this.interceptBar = scene.add
      .rectangle(420, 206, 2, 10, 0xe05a4f, 1)
      .setOrigin(0, 0.5)
      .setDepth(11);

    const configs = [
      { x: 300, code: 3, speed: 2.35, chunk: 'REDE' },
      { x: 640, code: 5, speed: 2.75, chunk: 'SEGURA' },
      { x: 980, code: 2, speed: 3.1, chunk: 'ENIGMA' },
    ];

    this.stations = configs.map((cfg, idx) => {
      const dialY = 330;
      const spotlight = scene.add
        .triangle(cfg.x, 470, 0, -140, -105, 140, 105, 140, 0x38e58c, 0.06)
        .setDepth(6);

      scene.add
        .image(cfg.x, this.floorY + 2, 'exhibit-arpanet')
        .setOrigin(0.5, 0.97)
        .setScale(0.75)
        .setDepth(8);

      const dialGraphics = scene.add.graphics().setDepth(13);
      const badge = scene.add
        .text(cfg.x, dialY - 76, `ROTOR 0${idx + 1} · FREQ "E"`, {
          fontFamily: '"Cascadia Code", Consolas, monospace',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#E8A849',
          backgroundColor: '#0A1017',
          padding: { x: 6, y: 2 },
        })
        .setOrigin(0.5)
        .setDepth(14);

      const stageDots = scene.add
        .text(cfg.x, dialY + 72, '○ ○', {
          fontFamily: '"Cascadia Code", Consolas, monospace',
          fontSize: '14px',
          fontStyle: 'bold',
          color: '#9AAAB8',
        })
        .setOrigin(0.5)
        .setDepth(14);

      return {
        index: idx,
        x: cfg.x,
        dialY,
        targetCode: cfg.code,
        revealChunk: cfg.chunk,
        angle: idx * 1.9,
        speed: cfg.speed,
        direction: idx % 2 === 0 ? 1 : -1,
        stage: 0,
        dialGraphics,
        spotlight,
        badge,
        stageDots,
      };
    });

    ctx.player.setPosition(160, this.floorY).setScale(1.08).setDepth(24);
    ctx.playerShadow.setPosition(160, this.floorY + 2).setScale(1).setDepth(23);
  }

  update(ctx: ArenaContext, dtSec: number, timeRemainingSec: number): void {
    if (this.finished) {
      return;
    }

    const moveDir = (ctx.input.right ? 1 : 0) - (ctx.input.left ? 1 : 0);
    if (ctx.input.dashPressed) {
      ctx.triggerMatrixDash(moveDir, 0, {
        speed: 860,
        durationSec: 0.2,
        cooldownSec: 0.85,
        horizontalOnly: true,
      });
    }
    const vx = ctx.isDashing() ? ctx.getDashVelocity().vx : moveDir * 390;
    ctx.setPlayerMotion(vx, 0, dtSec, this.walkBounds);

    this.afterimageTimer = Math.max(0, this.afterimageTimer - dtSec);
    if (moveDir !== 0 && this.afterimageTimer <= 0) {
      this.afterimageTimer = 0.16;
      ctx.spawnAfterimage(0x38e58c);
    }

    let nearestStation: RotorStation | null = null;
    for (const st of this.stations) {
      const isNear = Math.abs(ctx.player.x - st.x) <= 105;
      if (isNear && st.stage < 2) {
        nearestStation = st;
      }
      st.spotlight.setFillStyle(
        st.stage === 2 ? 0x38e58c : isNear ? 0x38e58c : 0xe8a849,
        st.stage === 2 ? 0.1 : isNear ? 0.13 : 0.03
      );

      if (st.stage < 2) {
        const mult = st.stage === 1 ? 1.24 : 1.0;
        st.angle = Phaser.Math.Angle.Wrap(st.angle + dtSec * st.speed * mult * st.direction);
      }
      this.drawRotorDial(st, isNear);
    }

    if (ctx.input.actionPressed && nearestStation && nearestStation.stage < 2) {
      const diff = Math.abs(
        Phaser.Math.Angle.ShortestBetween(
          Phaser.Math.RadToDeg(nearestStation.angle),
          Phaser.Math.RadToDeg(this.targetAngle)
        )
      );

      if (diff <= 34) {
        const isPerfect = diff <= 14;
        const combo = ctx.addCombo();
        ctx.hitStop(45);
        ctx.sfx.playLock(nearestStation.index + nearestStation.stage + 1);
        ctx.spawnPulseRing(nearestStation.x, nearestStation.dialY, isPerfect ? 105 : 80, 0x38e58c);
        ctx.spawnBurst(nearestStation.x, nearestStation.dialY, isPerfect ? 0xe8a849 : 0x38e58c, 14);

        if (isPerfect) {
          this.perfects += 1;
          this.interceptProgress = Math.max(0, this.interceptProgress - 0.08);
          ctx.flashScreen(0x38e58c, 0.14, 150);
        }

        if (nearestStation.stage === 0) {
          nearestStation.stage = 1;
          nearestStation.direction = nearestStation.direction === 1 ? -1 : 1;
          nearestStation.stageDots.setText('● ○').setColor('#38E58C');
          ctx.spawnFloatingText(
            nearestStation.x,
            nearestStation.dialY - 96,
            isPerfect ? `PERFECT x${combo}! TRAVE NOVAMENTE!` : 'ENGRENAGEM 1/2! REVERSO!',
            isPerfect ? '#E8A849' : '#38E58C'
          );
        } else {
          nearestStation.stage = 2;
          nearestStation.angle = this.targetAngle;
          nearestStation.stageDots.setText('● ●').setColor('#38E58C');
          nearestStation.badge
            .setText(`ROTOR 0${nearestStation.index + 1} · TRAVADO [${nearestStation.targetCode}]`)
            .setColor('#38E58C');
          ctx.flashScreen(0x38e58c, 0.18, 170);
          ctx.spawnFloatingText(
            nearestStation.x,
            nearestStation.dialY - 96,
            `${isPerfect ? 'PERFECT · ' : ''}${nearestStation.revealChunk} DECIFRADO!`,
            '#38E58C'
          );
          this.updateDecodedBanner();
        }
      } else {
        this.misses += 1;
        ctx.resetCombo();
        ctx.sfx.playError();
        this.interceptProgress = Math.min(1, this.interceptProgress + 0.08);
        ctx.shakeCamera(0.006, 120);
        ctx.flashScreen(0xe05a4f, 0.14, 130);
        ctx.spawnFloatingText(nearestStation.x, nearestStation.dialY - 96, 'FORA DE FREQUÊNCIA!', '#FF9C94');
      }
    }

    this.interceptProgress = Math.min(1, this.interceptProgress + dtSec / this.durationSec);
    if (this.interceptBar) {
      this.interceptBar.width = Math.max(4, this.interceptProgress * 440);
    }

    const totalLocks = this.stations.reduce((sum, s) => sum + s.stage, 0);
    ctx.updateHud({
      progressPercent: Math.round((totalLocks / 6) * 100),
      progressLabel: `CALIBRAÇÕES ENIGMA: ${totalLocks} / 6`,
      timeRemainingSec,
      statusText: nearestStation
        ? 'NO ALCANCE — APERTE ESPAÇO NO ARCO VERDE!'
        : 'CORRA ATÉ UM ROTOR ATIVO (A / D · SHIFT DASH)',
      statusColorHex: nearestStation ? '#38E58C' : '#E8A849',
    });

    if (totalLocks >= 6) {
      this.finished = true;
      ctx.finish({
        passed: true,
        scoreBonus: Math.max(0, 25 + this.perfects * 6 - this.misses * 4),
        summaryMetric: `3 rotores Enigma (3-5-2) sintonizados (${this.perfects} acertos PERFECT) revelando "REDE SEGURA ENIGMA"`,
      });
    } else if (timeRemainingSec <= 0 || this.interceptProgress >= 1) {
      this.finished = true;
      ctx.finish({
        passed: false,
        scoreBonus: 0,
        summaryMetric: `Apenas ${totalLocks}/6 calibrações concluídas antes da interceptação inimiga`,
      });
    }
  }

  private drawRotorDial(st: RotorStation, isNear: boolean): void {
    const g = st.dialGraphics;
    g.clear();
    const r = 54;

    const glowColor = st.stage === 2 ? 0x38e58c : isNear ? 0x38e58c : 0xe8a849;
    g.fillStyle(glowColor, isNear || st.stage === 2 ? 0.12 : 0.05);
    g.fillCircle(st.x, st.dialY, r + 14);

    g.fillStyle(0x0a1119, 0.94);
    g.fillCircle(st.x, st.dialY, r + 4);
    g.lineStyle(2.5, glowColor, 0.92);
    g.strokeCircle(st.x, st.dialY, r + 4);
    g.lineStyle(1, 0x2b3e50, 0.75);
    g.strokeCircle(st.x, st.dialY, r - 20);

    g.lineStyle(1.5, 0x3b4e63, 0.85);
    for (let i = 0; i < 12; i += 1) {
      const a = (Math.PI * 2 * i) / 12;
      g.lineBetween(
        st.x + Math.cos(a) * (r - 8),
        st.dialY + Math.sin(a) * (r - 8),
        st.x + Math.cos(a) * r,
        st.dialY + Math.sin(a) * r
      );
    }

    const arcHalf = Phaser.Math.DegToRad(34);
    g.lineStyle(9, 0x38e58c, st.stage === 2 ? 0.95 : 0.42);
    g.beginPath();
    g.arc(st.x, st.dialY, r - 12, this.targetAngle - arcHalf, this.targetAngle + arcHalf, false);
    g.strokePath();

    const perfHalf = Phaser.Math.DegToRad(14);
    g.lineStyle(5, 0xe8a849, 0.95);
    g.beginPath();
    g.arc(st.x, st.dialY, r - 12, this.targetAngle - perfHalf, this.targetAngle + perfHalf, false);
    g.strokePath();

    g.fillStyle(0x16222e, 1);
    g.fillCircle(st.x, st.dialY, 13);
    g.lineStyle(1.5, st.stage === 2 ? 0x38e58c : 0xe8a849, 0.9);
    g.strokeCircle(st.x, st.dialY, 13);

    const diff = Math.abs(
      Phaser.Math.Angle.ShortestBetween(
        Phaser.Math.RadToDeg(st.angle),
        Phaser.Math.RadToDeg(this.targetAngle)
      )
    );
    const inZone = diff <= 34;
    const tipX = st.x + Math.cos(st.angle) * (r - 5);
    const tipY = st.dialY + Math.sin(st.angle) * (r - 5);
    g.lineStyle(4, st.stage === 2 || inZone ? 0x38e58c : 0xedf2f4, 1);
    g.lineBetween(st.x, st.dialY, tipX, tipY);
    g.fillStyle(st.stage === 2 || inZone ? 0x38e58c : 0xe8a849, 1);
    g.fillCircle(tipX, tipY, 4);
  }

  private updateDecodedBanner(): void {
    const words = this.stations.map((s) => (s.stage === 2 ? s.revealChunk : '█████')).join('   ');
    this.decodedBanner?.setText(`DECIFRADO:  ${words}`).setColor('#38E58C');
  }

  destroy(): void {
    for (const st of this.stations) {
      st.dialGraphics.destroy();
      st.spotlight.destroy();
      st.badge.destroy();
      st.stageDots.destroy();
    }
    this.stations = [];
  }
}

// ============================================================================
// MÁQUINA 03 — MISSÃO MUNDIAL: LABIRINTO CREEPER & REAPER (1971–1972)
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
  readonly title = 'LABIRINTO CREEPER & REAPER — Pac-Man Cibernético (1971)';
  readonly subtitle = 'MÁQUINA 03 · EXPANSÃO DA COMPUTAÇÃO · 1º WORM VS 1º ANTIVÍRUS';
  readonly objectiveText =
    'Colete os 12 pacotes da ARPANET no labirinto! Pegue um Orbe REAPER (verde) para ativar o Modo Caçador e purgar os bots Creeper!';
  readonly controlsText =
    'WASD / Setas: Correr no Labirinto · SHIFT: Matrix Dash · Orbe REAPER ativa Modo Caçador';
  readonly accentColor = 0x38e58c;
  readonly durationSec = 42;
  readonly supportsDash = true;

  private readonly bounds = new Phaser.Geom.Rectangle(155, 160, 970, 465);
  private readonly targetDots = 12;

  private walls: Phaser.Geom.Rectangle[] = [];
  private orbs: MazeOrb[] = [];
  private creepers: CreeperBot[] = [];
  private hunterAura?: Phaser.GameObjects.Arc;
  private collectedDots = 0;
  private reaperPowerTimer = 0;
  private afterimageTimer = 0;
  private lives = 3;
  private hitCooldown = 0;
  private finished = false;

  create(ctx: ArenaContext): void {
    const { scene } = ctx;
    this.finished = false;
    this.collectedDots = 0;
    this.reaperPowerTimer = 0;
    this.afterimageTimer = 0;
    this.lives = 3 + ctx.modifiers.extraShieldCharges;
    this.hitCooldown = 0;
    this.orbs = [];
    this.creepers = [];

    scene.add.image(0, 0, 'era01-bg-far').setOrigin(0, 0).setAlpha(0.2).setDepth(1);

    this.walls = [
      new Phaser.Geom.Rectangle(280, 230, 180, 32),
      new Phaser.Geom.Rectangle(820, 230, 180, 32),
      new Phaser.Geom.Rectangle(540, 345, 200, 36),
      new Phaser.Geom.Rectangle(280, 495, 180, 32),
      new Phaser.Geom.Rectangle(820, 495, 180, 32),
    ];

    const g = scene.add.graphics().setDepth(5);
    g.fillStyle(0x091017, 0.94);
    g.fillRect(130, 132, 1020, 520);
    g.lineStyle(1, 0x1b2c3b, 0.45);
    for (let x = 180; x < 1150; x += 64) {
      g.lineBetween(x, 132, x, 652);
    }
    for (let y = 182; y < 652; y += 64) {
      g.lineBetween(130, y, 1150, y);
    }
    g.lineStyle(2.5, 0x38e58c, 0.65);
    g.strokeRect(130, 132, 1020, 520);

    for (const w of this.walls) {
      g.fillStyle(0x162636, 1);
      g.fillRect(w.x, w.y, w.width, w.height);
      g.lineStyle(2, 0x38e58c, 0.78);
      g.strokeRect(w.x, w.y, w.width, w.height);
      g.lineStyle(1, 0x38e58c, 0.28);
      g.strokeRect(w.x + 4, w.y + 4, w.width - 8, w.height - 8);
      g.fillStyle(0x38e58c, 0.9);
      g.fillRect(w.x + 5, w.y + 5, 4, 4);
      g.fillRect(w.x + w.width - 9, w.y + 5, 4, 4);
      g.fillRect(w.x + 5, w.y + w.height - 9, 4, 4);
      g.fillRect(w.x + w.width - 9, w.y + w.height - 9, 4, 4);
    }

    const dotCoords = [
      [210, 185], [470, 185], [810, 185], [1070, 185],
      [210, 390], [410, 390], [870, 390], [1070, 390],
      [210, 595], [470, 595], [810, 595], [1070, 595],
    ];
    for (const [x, y] of dotCoords) {
      const sprite = scene.add
        .circle(x, y, 8, 0xe8a849, 0.95)
        .setStrokeStyle(1.5, 0xffffff, 0.6)
        .setDepth(10);
      this.orbs.push({ x, y, isPower: false, collected: false, sprite });
    }

    const powerCoords = [
      [640, 190],
      [640, 590],
    ];
    for (const [x, y] of powerCoords) {
      const sprite = scene.add
        .circle(x, y, 16, 0x38e58c, 0.94)
        .setStrokeStyle(3, 0xffffff, 0.95)
        .setDepth(12);
      scene.tweens.add({
        targets: sprite,
        scale: 1.18,
        duration: 460,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      this.orbs.push({ x, y, isPower: true, collected: false, sprite });
    }

    this.hunterAura = scene.add
      .circle(640, 443, 36, 0x38e58c, 0.14)
      .setStrokeStyle(2.5, 0x38e58c, 0.9)
      .setVisible(false)
      .setDepth(21);

    this.creepers = [
      this.makeCreeper(scene, 240, 300, 162, 120),
      this.makeCreeper(scene, 1040, 440, -158, -128),
    ];

    ctx.player.setPosition(640, 455).setScale(0.74).setDepth(24);
    ctx.playerShadow.setPosition(640, 459).setScale(0.72).setDepth(23);
  }

  update(ctx: ArenaContext, dtSec: number, timeRemainingSec: number): void {
    if (this.finished) {
      return;
    }

    this.reaperPowerTimer = Math.max(0, this.reaperPowerTimer - dtSec);
    this.afterimageTimer = Math.max(0, this.afterimageTimer - dtSec);
    this.hitCooldown = Math.max(0, this.hitCooldown - dtSec);

    let vx = (ctx.input.right ? 1 : 0) - (ctx.input.left ? 1 : 0);
    let vy = (ctx.input.down ? 1 : 0) - (ctx.input.up ? 1 : 0);
    if (vx !== 0 && vy !== 0) {
      vx *= 0.7071;
      vy *= 0.7071;
    }

    if (ctx.input.dashPressed) {
      ctx.triggerMatrixDash(vx, vy, { speed: 640, durationSec: 0.17, cooldownSec: 1.15 });
    }

    const speed = this.reaperPowerTimer > 0 ? 350 : 300;
    const dashVel = ctx.getDashVelocity();
    const moveVx = ctx.isDashing() ? dashVel.vx : vx * speed;
    const moveVy = ctx.isDashing() ? dashVel.vy : vy * speed;

    // Axis-separated movement so Roberto/Carla glide & dash cleanly around maze walls
    const beforeX = ctx.player.x;
    const beforeY = ctx.player.y;
    ctx.setPlayerMotion(moveVx, 0, dtSec, this.bounds);
    if (this.hitsAnyWall(ctx.player.x, ctx.player.y)) {
      ctx.player.x = beforeX;
      ctx.playerShadow.x = beforeX;
    }
    ctx.setPlayerMotion(0, moveVy, dtSec, this.bounds);
    if (this.hitsAnyWall(ctx.player.x, ctx.player.y)) {
      ctx.player.y = beforeY;
      ctx.playerShadow.y = beforeY + 4;
    }

    if (this.hunterAura) {
      this.hunterAura.setVisible(this.reaperPowerTimer > 0);
      this.hunterAura.setPosition(ctx.player.x, ctx.player.y - 16);
    }

    if (this.reaperPowerTimer > 0 && (vx !== 0 || vy !== 0) && this.afterimageTimer <= 0) {
      this.afterimageTimer = 0.13;
      ctx.spawnAfterimage(0x38e58c);
    }

    for (const orb of this.orbs) {
      if (orb.collected) {
        continue;
      }
      if (Phaser.Math.Distance.Between(ctx.player.x, ctx.player.y - 12, orb.x, orb.y) <= 36) {
        orb.collected = true;
        orb.sprite.destroy();
        const combo = ctx.addCombo();
        if (orb.isPower) {
          this.reaperPowerTimer = 6.5;
          ctx.hitStop(42);
          ctx.sfx.playPowerup();
          ctx.flashScreen(0x38e58c, 0.16, 170);
          ctx.spawnPulseRing(orb.x, orb.y, 145, 0x38e58c);
          ctx.spawnFloatingText(orb.x, orb.y - 26, 'MODO REAPER ATIVO! CACE OS CREEPERS!', '#38E58C');
        } else {
          this.collectedDots += 1;
          ctx.sfx.playHit(combo);
          ctx.spawnBurst(orb.x, orb.y, 0xe8a849, 7);
        }
      }
    }

    for (const bot of this.creepers) {
      if (!bot.alive) {
        continue;
      }
      bot.body.setFillStyle(this.reaperPowerTimer > 0 ? 0x38a3e5 : 0xe05a4f, 0.94);
      const speedMult = this.reaperPowerTimer > 0 ? 0.85 : 1.0;
      bot.x += bot.vx * speedMult * dtSec;
      bot.y += bot.vy * speedMult * dtSec;
      if (bot.x <= 160 || bot.x >= 1120) bot.vx = -bot.vx;
      if (bot.y <= 160 || bot.y >= 620) bot.vy = -bot.vy;
      bot.container.setPosition(bot.x, bot.y);

      if (Phaser.Math.Distance.Between(ctx.player.x, ctx.player.y - 12, bot.x, bot.y) <= 38) {
        if (this.reaperPowerTimer > 0) {
          bot.alive = false;
          bot.container.destroy();
          const combo = ctx.addCombo();
          ctx.hitStop(55);
          ctx.sfx.playPowerup();
          ctx.flashScreen(0x38e58c, 0.2, 180);
          ctx.shakeCamera(0.006, 140);
          ctx.spawnPulseRing(bot.x, bot.y, 110, 0x38e58c);
          ctx.spawnBurst(bot.x, bot.y, 0x38e58c, 18);
          ctx.spawnFloatingText(bot.x, bot.y - 24, `CREEPER PURGADO x${combo}!`, '#38E58C');
        } else if (this.hitCooldown <= 0) {
          this.lives -= 1;
          this.hitCooldown = 1.4;
          ctx.resetCombo();
          ctx.sfx.playError();
          ctx.flashScreen(0xe05a4f, 0.18, 160);
          ctx.shakeCamera(0.008, 150);
          ctx.spawnBurst(ctx.player.x, ctx.player.y - 12, 0xe05a4f, 14);
          ctx.spawnFloatingText(ctx.player.x, ctx.player.y - 36, 'CREEPER INFECTOU!', '#FF9C94');
          ctx.player.setPosition(640, 455);
          ctx.playerShadow.setPosition(640, 459);
        }
      }
    }

    const aliveCreepers = this.creepers.filter((c) => c.alive).length;
    ctx.updateHud({
      progressPercent: Math.round((this.collectedDots / this.targetDots) * 100),
      progressLabel: `PACOTES: ${this.collectedDots}/${this.targetDots} · BOTS: ${aliveCreepers}`,
      timeRemainingSec,
      statusText:
        this.reaperPowerTimer > 0
          ? `MODO REAPER: ${this.reaperPowerTimer.toFixed(1)}s`
          : `INTEGRIDADE: ${this.lives}/3`,
      statusColorHex: this.reaperPowerTimer > 0 ? '#38E58C' : '#E8A849',
    });

    if (this.collectedDots >= this.targetDots || aliveCreepers === 0) {
      this.finished = true;
      ctx.finish({
        passed: true,
        scoreBonus: (this.lives + (2 - aliveCreepers)) * 8,
        summaryMetric:
          aliveCreepers === 0
            ? 'Todos os bots Creeper (1971) foram purgados pelo antivírus Reaper (1972) no labirinto!'
            : 'Todos os 12 pacotes de integridade da ARPANET foram recuperados no labirinto!',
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

  private hitsAnyWall(x: number, y: number): boolean {
    for (const w of this.walls) {
      if (x >= w.x - 16 && x <= w.x + w.width + 16 && y >= w.y - 10 && y <= w.y + w.height + 20) {
        return true;
      }
    }
    return false;
  }

  private makeCreeper(scene: Phaser.Scene, x: number, y: number, vx: number, vy: number): CreeperBot {
    const body = scene.add.rectangle(0, 0, 34, 34, 0xe05a4f, 0.94).setStrokeStyle(2, 0xffffff, 0.85);
    const eyeLeft = scene.add.rectangle(-7, -4, 6, 6, 0x0a0e12, 0.95);
    const eyeRight = scene.add.rectangle(7, -4, 6, 6, 0x0a0e12, 0.95);
    const glintL = scene.add.rectangle(-6, -5, 2, 2, 0xffd166, 1);
    const glintR = scene.add.rectangle(8, -5, 2, 2, 0xffd166, 1);
    const mouth = scene.add.rectangle(0, 7, 12, 4, 0x0a0e12, 0.9);
    const label = scene.add
      .text(0, -25, 'CREEPER', {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#FF9C94',
        backgroundColor: '#0A0E12',
        padding: { x: 3, y: 1 },
      })
      .setOrigin(0.5);
    const container = scene.add
      .container(x, y, [body, eyeLeft, eyeRight, glintL, glintR, mouth, label])
      .setDepth(20);
    return { x, y, vx, vy, alive: true, container, body };
  }

  destroy(): void {
    this.hunterAura?.destroy();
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
// MÁQUINA 04 — MISSÃO MUNDIAL: PACKET DEFENDER (ILOVEYOU & CODE RED, 1990–2010)
// ============================================================================

interface IncomingPacket {
  readonly lane: number;
  readonly isMalicious: boolean;
  readonly disguised: boolean;
  revealed: boolean;
  readonly trueLabel: string;
  readonly speed: number;
  x: number;
  readonly y: number;
  readonly container: Phaser.GameObjects.Container;
  readonly bg: Phaser.GameObjects.Rectangle;
  readonly txt: Phaser.GameObjects.Text;
}

export class PacketDefenderMode implements ArenaMode {
  readonly title = 'PACKET DEFENDER — Firewall Heurístico (ILOVEYOU & Code Red)';
  readonly subtitle = 'MÁQUINA 04 · INTERNET & CONECTIVIDADE · TRIAGEM HEURÍSTICA';
  readonly objectiveText =
    'Dispare Quarentena (ESPAÇO) nos pacotes vermelhos! Atenção: Trojans disfarçados revelam o vírus ao cruzar o Scanner Heurístico central!';
  readonly controlsText = 'W / S ou ↑ / ↓: Trocar Faixa · ESPAÇO: Feixe de Quarentena';
  readonly accentColor = 0xe8a849;
  readonly durationSec = 38;

  private readonly lanesY = [245, 395, 545];
  private readonly scannerX = 685;
  private readonly laneBounds = new Phaser.Geom.Rectangle(240, 200, 1, 420);
  private readonly targetThreats = 9;

  private currentLane = 1;
  private laneSwitchCooldown = 0;
  private fireCooldown = 0;
  private spawnTimer = 0.55;
  private packets: IncomingPacket[] = [];
  private fiberGraphics?: Phaser.GameObjects.Graphics;
  private fiberOffset = 0;
  private blockedThreats = 0;
  private serverHp = 4;
  private finished = false;

  create(ctx: ArenaContext): void {
    const { scene } = ctx;
    this.finished = false;
    this.packets = [];
    this.blockedThreats = 0;
    this.serverHp = 4 + ctx.modifiers.extraShieldCharges;
    this.currentLane = 1;
    this.laneSwitchCooldown = 0;
    this.fireCooldown = 0;
    this.fiberOffset = 0;

    scene.add.image(0, 0, 'era01-bg-far').setOrigin(0, 0).setAlpha(0.35).setDepth(1);
    this.fiberGraphics = scene.add.graphics().setDepth(5);

    const g = scene.add.graphics().setDepth(4);
    for (const y of this.lanesY) {
      g.fillStyle(0x0c141d, 0.88);
      g.fillRect(180, y - 48, 1020, 96);
      g.lineStyle(1, 0x38e58c, 0.28);
      g.strokeRect(180, y - 48, 1020, 96);
      g.lineStyle(1, 0x26384a, 0.5);
      g.lineBetween(185, y, 1195, y);
    }

    g.fillStyle(0xe8a849, 0.08);
    g.fillRect(this.scannerX - 18, 185, 36, 420);
    g.lineStyle(2, 0xe8a849, 0.85);
    g.lineBetween(this.scannerX, 185, this.scannerX, 605);
    scene.add
      .text(this.scannerX, 174, 'SCANNER HEURÍSTICO', {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#E8A849',
        backgroundColor: '#0A1017',
        padding: { x: 6, y: 2 },
      })
      .setOrigin(0.5)
      .setDepth(14);

    g.fillStyle(0x163829, 0.9);
    g.fillRect(110, 185, 70, 420);
    g.lineStyle(2, 0x38e58c, 0.95);
    g.strokeRect(110, 185, 70, 420);

    scene.add
      .text(145, 395, 'LAN\nCORP', {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#38E58C',
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(6);

    ctx.player.setPosition(240, this.lanesY[this.currentLane] + 28).setScale(0.82).setDepth(24);
    ctx.playerShadow.setPosition(240, this.lanesY[this.currentLane] + 32).setScale(0.8).setDepth(23);
  }

  update(ctx: ArenaContext, dtSec: number, timeRemainingSec: number): void {
    if (this.finished) {
      return;
    }

    this.laneSwitchCooldown = Math.max(0, this.laneSwitchCooldown - dtSec);
    this.fireCooldown = Math.max(0, this.fireCooldown - dtSec);

    this.fiberOffset = (this.fiberOffset + dtSec * 140) % 64;
    if (this.fiberGraphics) {
      this.fiberGraphics.clear();
      this.fiberGraphics.fillStyle(0x38e58c, 0.24);
      for (const y of this.lanesY) {
        for (let x = 1190 - this.fiberOffset; x > 190; x -= 64) {
          this.fiberGraphics.fillRect(x, y - 1, 14, 2);
        }
      }
      const scanPulse = 0.08 + Math.sin(this.fiberOffset * 0.1) * 0.05;
      this.fiberGraphics.fillStyle(0xe8a849, scanPulse);
      this.fiberGraphics.fillRect(this.scannerX - 24, 185, 48, 420);
    }

    if (this.laneSwitchCooldown <= 0) {
      if (ctx.input.up && this.currentLane > 0) {
        ctx.spawnAfterimage(0xe8a849);
        this.currentLane -= 1;
        this.laneSwitchCooldown = 0.14;
      } else if (ctx.input.down && this.currentLane < 2) {
        ctx.spawnAfterimage(0xe8a849);
        this.currentLane += 1;
        this.laneSwitchCooldown = 0.14;
      }
    }

    const targetY = this.lanesY[this.currentLane] + 28;
    const dy = (targetY - ctx.player.y) * 16;
    ctx.setPlayerMotion(0, dy, dtSec, this.laneBounds);

    if (ctx.input.actionPressed && this.fireCooldown <= 0) {
      this.fireCooldown = 0.22;
      ctx.sfx.playDash();
      const laneY = this.lanesY[this.currentLane];
      const beamOuter = ctx.scene.add.rectangle(725, laneY, 930, 14, 0x38e58c, 0.26).setDepth(19);
      const beamCore = ctx.scene.add.rectangle(725, laneY, 930, 5, 0xedf2f4, 0.92).setDepth(20);
      ctx.scene.tweens.add({
        targets: [beamOuter, beamCore],
        alpha: 0,
        duration: 180,
        onComplete: () => {
          beamOuter.destroy();
          beamCore.destroy();
        },
      });

      const lanePackets = this.packets
        .filter((p) => p.lane === this.currentLane && p.x > 220)
        .sort((a, b) => a.x - b.x);
      const hit = lanePackets[0];

      if (hit) {
        if (hit.isMalicious) {
          this.blockedThreats += 1;
          const combo = ctx.addCombo();
          ctx.hitStop(34);
          ctx.sfx.playHit(combo);
          ctx.spawnPulseRing(hit.x, hit.y, 75, 0x38e58c);
          ctx.spawnBurst(hit.x, hit.y, 0x38e58c, 14);
          ctx.spawnFloatingText(
            hit.x,
            hit.y - 26,
            combo >= 2 ? `QUARENTENA x${combo}!` : 'QUARENTENA OK!',
            '#38E58C'
          );
        } else {
          this.serverHp -= 1;
          ctx.resetCombo();
          ctx.sfx.playError();
          ctx.flashScreen(0xe8a849, 0.14, 140);
          ctx.shakeCamera(0.006, 120);
          ctx.spawnBurst(hit.x, hit.y, 0xe8a849, 10);
          ctx.spawnFloatingText(hit.x, hit.y - 26, 'FALSO POSITIVO!', '#E8A849');
        }
        hit.container.destroy();
        this.packets = this.packets.filter((p) => p !== hit);
      }
    }

    this.spawnTimer -= dtSec;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = 0.88;
      this.spawnPacket(ctx.scene);
    }

    const remaining: IncomingPacket[] = [];
    for (const pkt of this.packets) {
      pkt.x -= pkt.speed * dtSec;
      pkt.container.setPosition(pkt.x, pkt.y);

      if (pkt.disguised && !pkt.revealed && pkt.x <= this.scannerX) {
        pkt.revealed = true;
        pkt.bg.setStrokeStyle(2.5, 0xe05a4f, 1).setFillStyle(0x281014, 0.96);
        pkt.txt.setText(pkt.trueLabel).setColor('#FF9C94');
        ctx.spawnPulseRing(this.scannerX, pkt.y, 46, 0xe05a4f);
        ctx.spawnFloatingText(this.scannerX, pkt.y - 30, 'TROJAN REVELADO!', '#FF9C94');
      }

      if (pkt.x <= 190) {
        if (pkt.isMalicious) {
          this.serverHp -= 1;
          ctx.resetCombo();
          ctx.sfx.playError();
          ctx.flashScreen(0xe05a4f, 0.16, 150);
          ctx.shakeCamera(0.008, 150);
          ctx.spawnBurst(185, pkt.y, 0xe05a4f, 14);
          ctx.spawnFloatingText(235, pkt.y - 20, 'INVASÃO NA LAN!', '#FF9C94');
        } else {
          ctx.spawnFloatingText(225, pkt.y - 20, 'TRÁFEGO LEGÍTIMO OK', '#38E58C');
        }
        pkt.container.destroy();
        continue;
      }
      remaining.push(pkt);
    }
    this.packets = remaining;

    ctx.updateHud({
      progressPercent: Math.round((this.blockedThreats / this.targetThreats) * 100),
      progressLabel: `AMEAÇAS BLOQUEADAS: ${this.blockedThreats} / ${this.targetThreats}`,
      timeRemainingSec,
      statusText: `INTEGRIDADE DA REDE: ${this.serverHp}/4`,
      statusColorHex: this.serverHp > 1 ? '#38E58C' : '#FF9C94',
    });

    if (this.blockedThreats >= this.targetThreats) {
      this.finished = true;
      ctx.finish({
        passed: true,
        scoreBonus: this.serverHp * 8,
        summaryMetric:
          '9 ameaças (ILOVEYOU .TXT.vbs, Trojans disfarçados e Code Red) contidas sem derrubar a LAN',
      });
    } else if (this.serverHp <= 0 || timeRemainingSec <= 0) {
      this.finished = true;
      ctx.finish({
        passed: false,
        scoreBonus: 0,
        summaryMetric:
          this.serverHp <= 0
            ? 'Tempestade de e-mails e worms HTTP comprometeu o servidor corporativo'
            : `Apenas ${this.blockedThreats}/${this.targetThreats} ameaças bloqueadas`,
      });
    }
  }

  private spawnPacket(scene: Phaser.Scene): void {
    const lane = Math.floor(Math.random() * 3);
    const isMalicious = Math.random() < 0.65;
    const disguised = isMalicious && Math.random() < 0.42;
    const badLabels = ['LOVE.TXT.vbs', '/default.ida?', 'FATURA.PDF.vbs'];
    const goodLabels = ['HTTPS TLS', 'ATA-2001.pdf', 'GET /index'];
    const trueLabel = isMalicious
      ? badLabels[Math.floor(Math.random() * badLabels.length)]
      : goodLabels[Math.floor(Math.random() * goodLabels.length)];

    const initialLabel = disguised ? 'ANEXO.PDF ?' : trueLabel;
    const initialColor = disguised ? 0xe8a849 : isMalicious ? 0xe05a4f : 0x38e58c;
    const initialHex = disguised ? '#E8A849' : isMalicious ? '#FF9C94' : '#38E58C';

    const bg = scene.add.rectangle(0, 0, 152, 42, 0x0b1219, 0.96).setStrokeStyle(2, initialColor, 1);
    const txt = scene.add
      .text(0, 0, initialLabel, {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: initialHex,
      })
      .setOrigin(0.5);

    const y = this.lanesY[lane];
    const container = scene.add.container(1170, y, [bg, txt]).setDepth(16);
    this.packets.push({
      lane,
      isMalicious,
      disguised,
      revealed: !disguised,
      trueLabel,
      speed: disguised ? 215 + Math.random() * 45 : 230 + Math.random() * 75,
      x: 1170,
      y,
      container,
      bg,
      txt,
    });
  }

  destroy(): void {
    this.fiberGraphics?.destroy();
    for (const pkt of this.packets) {
      pkt.container.destroy();
    }
    this.packets = [];
  }
}

// ============================================================================
// MÁQUINA 05 — MISSÃO MUNDIAL: RANSOMWARE.IO (DEFESA SOC & ZERO TRUST)
// ============================================================================

interface RansomEnemy {
  readonly isDeepfake: boolean;
  x: number;
  y: number;
  speed: number;
  readonly container: Phaser.GameObjects.Container;
}

export class RansomwareSurvivalMode implements ArenaMode {
  readonly title = 'RANSOMWARE.IO — Defesa SOC, Zero Trust & Escudo PIX';
  readonly subtitle = 'MÁQUINA 05 · ERA DIGITAL & IA · SOBREVIVÊNCIA SOC';
  readonly objectiveText =
    'Neutralize 12 bots WannaCry e Deepfake IA com Dash EDR (ESPAÇO)! Ao atingir 4 eliminações, desbloqueie o Escudo Orbital Zero Trust!';
  readonly controlsText =
    'WASD / Setas: Mover na Arena SOC · SHIFT: Matrix Dash · ESPAÇO: Pulso EDR';
  readonly accentColor = 0x38e58c;
  readonly durationSec = 38;
  readonly supportsDash = true;

  private readonly vaults = [
    { name: 'FIN', x: 340, y: 265 },
    { name: 'PIX', x: 940, y: 265 },
    { name: 'LGPD', x: 340, y: 525 },
    { name: 'CLOUD', x: 940, y: 525 },
  ];
  private readonly arenaBounds = new Phaser.Geom.Rectangle(120, 155, 1040, 465);
  private readonly targetNeutralized = 12;

  private enemies: RansomEnemy[] = [];
  private orbitShields: Phaser.GameObjects.Arc[] = [];
  private radarSweep?: Phaser.GameObjects.Graphics;
  private radarAngle = 0;
  private orbitAngle = 0;
  private orbitalUnlocked = false;
  private spawnTimer = 0.45;
  private pulseCooldown = 0;
  private neutralized = 0;
  private vaultHp = 4;
  private finished = false;

  create(ctx: ArenaContext): void {
    const { scene } = ctx;
    this.finished = false;
    this.enemies = [];
    this.orbitShields = [];
    this.orbitalUnlocked = false;
    this.radarAngle = 0;
    this.orbitAngle = 0;
    this.neutralized = 0;
    this.vaultHp = 4 + ctx.modifiers.extraShieldCharges;
    this.pulseCooldown = 0;

    scene.add.image(0, 0, 'era01-bg-far').setOrigin(0, 0).setAlpha(0.24).setDepth(1);

    const conduits = scene.add.graphics().setDepth(4);
    conduits.lineStyle(1.5, 0x38e58c, 0.2);
    conduits.strokeCircle(640, 395, 160);
    conduits.strokeCircle(640, 395, 290);
    for (const v of this.vaults) {
      conduits.lineBetween(640, 395, v.x, v.y);
    }

    this.radarSweep = scene.add.graphics().setDepth(5);

    for (const v of this.vaults) {
      scene.add
        .rectangle(v.x, v.y, 92, 64, 0x0e1f29, 0.94)
        .setStrokeStyle(2, 0x38e58c, 0.88)
        .setDepth(6);
      scene.add
        .text(v.x, v.y, `VAULT\n${v.name}`, {
          fontFamily: '"Cascadia Code", Consolas, monospace',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#38E58C',
          align: 'center',
        })
        .setOrigin(0.5)
        .setDepth(8);
    }

    ctx.player.setPosition(640, 395).setScale(0.75).setDepth(24);
    ctx.playerShadow.setPosition(640, 399).setScale(0.75).setDepth(23);
  }

  update(ctx: ArenaContext, dtSec: number, timeRemainingSec: number): void {
    if (this.finished) {
      return;
    }

    this.radarAngle = Phaser.Math.Angle.Wrap(this.radarAngle + dtSec * 1.4);
    if (this.radarSweep) {
      this.radarSweep.clear();
      this.radarSweep.fillStyle(0x38e58c, 0.075);
      this.radarSweep.slice(640, 395, 285, this.radarAngle - 0.42, this.radarAngle, false);
      this.radarSweep.fillPath();
      this.radarSweep.lineStyle(2.5, 0x38e58c, 0.45);
      this.radarSweep.lineBetween(
        640,
        395,
        640 + Math.cos(this.radarAngle) * 285,
        395 + Math.sin(this.radarAngle) * 285
      );
    }

    this.pulseCooldown = Math.max(0, this.pulseCooldown - dtSec);
    let vx = (ctx.input.right ? 1 : 0) - (ctx.input.left ? 1 : 0);
    let vy = (ctx.input.down ? 1 : 0) - (ctx.input.up ? 1 : 0);
    if (vx !== 0 && vy !== 0) {
      vx *= 0.7071;
      vy *= 0.7071;
    }
    if (ctx.input.dashPressed) {
      ctx.triggerMatrixDash(vx, vy, { speed: 740, durationSec: 0.18, cooldownSec: 0.95 });
    }
    const dashVel = ctx.getDashVelocity();
    ctx.setPlayerMotion(
      ctx.isDashing() ? dashVel.vx : vx * 345,
      ctx.isDashing() ? dashVel.vy : vy * 345,
      dtSec,
      this.arenaBounds
    );

    if (ctx.input.actionPressed && this.pulseCooldown <= 0) {
      this.pulseCooldown = 0.7;
      ctx.sfx.playDash();
      ctx.spawnAfterimage(0x38e58c);

      if (vx !== 0 || vy !== 0) {
        const dashX = Phaser.Math.Clamp(
          ctx.player.x + vx * 64,
          this.arenaBounds.left,
          this.arenaBounds.right
        );
        const dashY = Phaser.Math.Clamp(
          ctx.player.y + vy * 64,
          this.arenaBounds.top,
          this.arenaBounds.bottom
        );
        ctx.player.setPosition(dashX, dashY);
        ctx.playerShadow.setPosition(dashX, dashY + 4);
        ctx.spawnAfterimage(0xe8a849);
      }

      ctx.spawnPulseRing(ctx.player.x, ctx.player.y - 14, 155, 0x38e58c);
      const edrReach = 160 * ctx.modifiers.pulseRadiusMultiplier;
      let killsThisPulse = 0;
      this.enemies = this.enemies.filter((enemy) => {
        if (Phaser.Math.Distance.Between(ctx.player.x, ctx.player.y - 12, enemy.x, enemy.y) <= edrReach) {
          this.neutralizeEnemy(ctx, enemy);
          killsThisPulse += 1;
          return false;
        }
        return true;
      });
      if (killsThisPulse > 0) {
        ctx.hitStop(40);
        ctx.shakeCamera(0.005, 110);
      }
    }

    if (!this.orbitalUnlocked && this.neutralized >= 4) {
      this.orbitalUnlocked = true;
      ctx.sfx.playPowerup();
      ctx.flashScreen(0x38e58c, 0.18, 180);
      ctx.spawnFloatingText(ctx.player.x, ctx.player.y - 54, 'UPGRADE: ESCUDO ORBITAL ZERO TRUST!', '#38E58C');
      for (let i = 0; i < 2; i += 1) {
        const orb = ctx.scene.add
          .circle(ctx.player.x, ctx.player.y, 11, 0x38e58c, 0.92)
          .setStrokeStyle(2.5, 0xedf2f4, 0.95)
          .setDepth(26);
        this.orbitShields.push(orb);
      }
    }

    if (this.orbitalUnlocked && this.orbitShields.length > 0) {
      this.orbitAngle = Phaser.Math.Angle.Wrap(this.orbitAngle + dtSec * 3.8);
      this.orbitShields.forEach((orb, idx) => {
        const a = this.orbitAngle + idx * Math.PI;
        const ox = ctx.player.x + Math.cos(a) * 78;
        const oy = ctx.player.y - 14 + Math.sin(a) * 78;
        orb.setPosition(ox, oy);

        this.enemies = this.enemies.filter((enemy) => {
          if (Phaser.Math.Distance.Between(ox, oy, enemy.x, enemy.y) <= 30) {
            this.neutralizeEnemy(ctx, enemy, 'ZERO TRUST ORBITAL!');
            return false;
          }
          return true;
        });
      });
    }

    this.spawnTimer -= dtSec;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = this.orbitalUnlocked ? 0.85 : 1.0;
      this.spawnEnemy(ctx.scene);
    }

    const remaining: RansomEnemy[] = [];
    for (const enemy of this.enemies) {
      let closest = this.vaults[0];
      let minDist = Number.POSITIVE_INFINITY;
      for (const v of this.vaults) {
        const d = Phaser.Math.Distance.Between(enemy.x, enemy.y, v.x, v.y);
        if (d < minDist) {
          minDist = d;
          closest = v;
        }
      }
      const angle = Math.atan2(closest.y - enemy.y, closest.x - enemy.x);
      enemy.x += Math.cos(angle) * enemy.speed * dtSec;
      enemy.y += Math.sin(angle) * enemy.speed * dtSec;
      enemy.container.setPosition(enemy.x, enemy.y);

      if (minDist <= 42) {
        this.vaultHp -= 1;
        ctx.resetCombo();
        ctx.sfx.playError();
        ctx.flashScreen(0xe05a4f, 0.18, 160);
        ctx.shakeCamera(0.008, 150);
        ctx.spawnBurst(closest.x, closest.y, 0xe05a4f, 14);
        ctx.spawnFloatingText(closest.x, closest.y - 34, `${closest.name}.WNCRY!`, '#FF9C94');
        enemy.container.destroy();
        continue;
      }

      remaining.push(enemy);
    }
    this.enemies = remaining;

    ctx.updateHud({
      progressPercent: Math.round((this.neutralized / this.targetNeutralized) * 100),
      progressLabel: `AMEAÇAS ISOLADAS (EDR): ${this.neutralized} / ${this.targetNeutralized}`,
      timeRemainingSec,
      statusText: this.orbitalUnlocked
        ? `ORBITAL ZERO TRUST ON · COFRES: ${this.vaultHp}/4`
        : `COFRES PROTEGIDOS: ${this.vaultHp}/4`,
      statusColorHex: this.vaultHp > 1 ? '#38E58C' : '#FF9C94',
    });

    if (this.neutralized >= this.targetNeutralized) {
      this.finished = true;
      ctx.finish({
        passed: true,
        scoreBonus: this.vaultHp * 8,
        summaryMetric: '12 bots WannaCry SMBv1 e Deepfake isolados via EDR + Escudo Orbital Zero Trust',
      });
    } else if (this.vaultHp <= 0 || timeRemainingSec <= 0) {
      this.finished = true;
      ctx.finish({
        passed: false,
        scoreBonus: 0,
        summaryMetric:
          this.vaultHp <= 0
            ? 'Ransomware criptografou os cofres corporativos (.WNCRY)'
            : `Apenas ${this.neutralized}/${this.targetNeutralized} ameaças isoladas no tempo`,
      });
    }
  }

  private neutralizeEnemy(ctx: ArenaContext, enemy: RansomEnemy, customText?: string): void {
    this.neutralized += 1;
    const combo = ctx.addCombo();
    ctx.sfx.playHit(combo);
    ctx.spawnBurst(enemy.x, enemy.y, 0x38e58c, 12);
    ctx.spawnFloatingText(
      enemy.x,
      enemy.y - 16,
      customText ?? (enemy.isDeepfake ? `DEEPFAKE BLOQUEADO x${combo}!` : `EDR ISOLADO x${combo}!`),
      '#38E58C'
    );
    enemy.container.destroy();
  }

  private spawnEnemy(scene: Phaser.Scene): void {
    const isDeepfake = Math.random() < 0.35;
    const edge = Math.floor(Math.random() * 4);
    let x = 80;
    let y = 395;
    if (edge === 0) {
      x = 80;
      y = 170 + Math.random() * 420;
    } else if (edge === 1) {
      x = 1200;
      y = 170 + Math.random() * 420;
    } else if (edge === 2) {
      x = 160 + Math.random() * 960;
      y = 140;
    } else {
      x = 160 + Math.random() * 960;
      y = 650;
    }

    const color = isDeepfake ? 0xe8a849 : 0xe05a4f;
    const box = scene.add.rectangle(0, 0, 28, 28, color, 0.92).setStrokeStyle(2, 0xffffff, 0.75);
    const label = scene.add
      .text(0, -22, isDeepfake ? 'DEEPFAKE' : 'WNCRY', {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: isDeepfake ? '#E8A849' : '#FF9C94',
      })
      .setOrigin(0.5);

    const container = scene.add.container(x, y, [box, label]).setDepth(18);
    this.enemies.push({
      isDeepfake,
      x,
      y,
      speed: isDeepfake ? 115 : 98 + Math.random() * 26,
      container,
    });
  }

  destroy(): void {
    this.radarSweep?.destroy();
    for (const orb of this.orbitShields) {
      orb.destroy();
    }
    this.orbitShields = [];
    for (const enemy of this.enemies) {
      enemy.container.destroy();
    }
    this.enemies = [];
  }
}
