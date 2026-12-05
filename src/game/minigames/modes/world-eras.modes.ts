import Phaser from 'phaser';
import { ArenaDiagnosticTag } from '../../../app/domain/models/machine.models';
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
  stage: 0 | 1 | 2;
  readonly dialGraphics: Phaser.GameObjects.Graphics;
  readonly spotlight: Phaser.GameObjects.Triangle;
  readonly badge: Phaser.GameObjects.Text;
  readonly stageDots: Phaser.GameObjects.Text;
}

export class EnigmaRotorRunMode implements ArenaMode {
  readonly title = 'ENIGMA LOCKPICK — 3 Rotores (< 1950)';
  readonly subtitle = 'MÁQUINA 01 · PRIMÓRDIOS · BLETCHLEY PARK';
  readonly objectiveText =
    'Acerte o arco verde ("E") 2x em cada rotor com ESPAÇO! PERFECT recua o sinal inimigo.';
  readonly controlsText = 'A/D Correr · SHIFT Dash · ESPAÇO Travar';
  readonly accentColor = 0x38e58c;
  readonly durationSec = 42;
  readonly supportsDash = true;

  private readonly floorY = 602;
  private readonly targetAngle = -Math.PI / 2;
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

    scene.add.image(0, 0, 'era01-bg-far').setOrigin(0, 0).setAlpha(0.72).setDepth(1);
    scene.add.image(0, 0, 'era01-bg-mid').setOrigin(0, 0).setAlpha(0.84).setDepth(2);

    scene.add
      .rectangle(640, 148, 640, 48, 0x091017, 0.94)
      .setStrokeStyle(1.5, 0x38e58c, 0.65)
      .setDepth(10);
    this.decodedBanner = scene.add
      .text(640, 148, 'CIFRADO:  UGGG   XJMZWE   JQLJRF', {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#E8A849',
      })
      .setOrigin(0.5)
      .setDepth(11);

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
    if (this.finished) return;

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

    const triggerPressed = ctx.input.actionPressed || ctx.input.secondaryPressed;
    if (triggerPressed && nearestStation && nearestStation.stage < 2) {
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
          ctx.showConceptTicker('ANÁLISE DE FREQUÊNCIA "E" · BLETCHLEY PARK', '#E8A849');
        }

        if (nearestStation.stage === 0) {
          nearestStation.stage = 1;
          nearestStation.direction = nearestStation.direction === 1 ? -1 : 1;
          nearestStation.stageDots.setText('● ○').setColor('#38E58C');
          ctx.spawnFloatingText(
            nearestStation.x,
            nearestStation.dialY - 96,
            isPerfect ? `PERFECT x${combo}! REVERSO!` : 'ENGRENAGEM 1/2!',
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
            `${nearestStation.revealChunk} DECIFRADO!`,
            '#38E58C'
          );
          ctx.showConceptTicker(`ROTOR 0${nearestStation.index + 1} QUEBRADO · ENTROPIA EXPOSTA`, '#38E58C');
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
      statusText: nearestStation ? 'APERTE ESPAÇO NO ARCO VERDE!' : 'CORRA ATÉ UM ROTOR ATIVO',
      statusColorHex: nearestStation ? '#38E58C' : '#E8A849',
    });

    if (totalLocks >= 6) {
      this.finished = true;
      ctx.finish({
        passed: true,
        scoreBonus: Math.max(0, 25 + this.perfects * 6 - this.misses * 4),
        summaryMetric: `3 rotores Enigma (3-5-2) sintonizados (${this.perfects} PERFECT) decifrando "REDE SEGURA ENIGMA"`,
        diagnosticTag: 'CLEAN_CONTAINMENT',
      });
    } else if (timeRemainingSec <= 0 || this.interceptProgress >= 1) {
      this.finished = true;
      ctx.finish({
        passed: false,
        scoreBonus: 0,
        summaryMetric: `Apenas ${totalLocks}/6 calibrações antes da interceptação inimiga`,
        diagnosticTag: 'SCALE_TIMEOUT',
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
// MÁQUINA 03 — MISSÃO MUNDIAL (REDESIGN): ARPANET OUTBREAK — GRAFO & REAPER
// ============================================================================

interface ArpanetNode {
  readonly id: number;
  readonly name: string;
  readonly role: string;
  readonly x: number;
  readonly y: number;
  infected: boolean;
  immuneTimer: number;
  spreadCharge: number;
  readonly label: Phaser.GameObjects.Text;
  readonly stateText: Phaser.GameObjects.Text;
}

interface ArpanetEdge {
  readonly a: number;
  readonly b: number;
  quarantineTimer: number;
  packetT: number;
}

export class ReaperMazeMode implements ArenaMode {
  readonly title = 'ARPANET OUTBREAK — Grafo & Vacina Reaper (1971–1988)';
  readonly subtitle = 'MÁQUINA 03 · EXPANSÃO · CONTENÇÃO EM GRAFO';
  readonly objectiveText =
    'ESPAÇO aplica Vacina Reaper nos nós vermelhos · E isola cabos críticos para frear a propagação!';
  readonly controlsText = 'WASD Mover · ESPAÇO Vacina Reaper · E Cortar Enlace · SHIFT Dash';
  readonly accentColor = 0xe05a4f;
  readonly durationSec = 42;
  readonly supportsDash = true;

  private readonly bounds = new Phaser.Geom.Rectangle(96, 152, 1088, 496);
  private nodes: ArpanetNode[] = [];
  private edges: ArpanetEdge[] = [];
  private graphGraphics?: Phaser.GameObjects.Graphics;
  private purged = 0;
  private readonly targetPurges = 10;
  private linksIsolated = 0;
  private waveSpawnTimer = 2.6;
  private finished = false;

  create(ctx: ArenaContext): void {
    const { scene } = ctx;
    this.finished = false;
    this.purged = 0;
    this.linksIsolated = 0;
    this.waveSpawnTimer = 2.8;

    scene.add.image(0, 0, 'arena-arpanet-bg').setOrigin(0, 0).setDepth(1);
    this.graphGraphics = scene.add.graphics().setDepth(9);

    const specs = [
      { name: 'MIT', role: 'EAST', x: 265, y: 240, infected: true },
      { name: 'STANFORD', role: 'WEST', x: 1015, y: 240, infected: false },
      { name: 'UCLA', role: 'IMP-01', x: 265, y: 530, infected: false },
      { name: 'BERKELEY', role: 'HUB CENTRAL', x: 640, y: 385, infected: false },
      { name: 'CMU', role: 'CERT/CC', x: 640, y: 200, infected: false },
      { name: 'BBN', role: 'ROUTING', x: 640, y: 575, infected: true },
      { name: 'HARVARD', role: 'NODE-07', x: 1015, y: 530, infected: false },
    ];

    this.nodes = specs.map((s, id) => {
      const label = scene.add
        .text(s.x, s.y + 44, `${s.name} · ${s.role}`, {
          fontFamily: '"Cascadia Code", Consolas, monospace',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#EDF2F4',
          backgroundColor: '#0A1017',
          padding: { x: 6, y: 2 },
        })
        .setOrigin(0.5)
        .setDepth(14);

      const stateText = scene.add
        .text(s.x, s.y - 44, s.infected ? 'WORM ATIVO!' : 'ONLINE', {
          fontFamily: '"Cascadia Code", Consolas, monospace',
          fontSize: '10px',
          fontStyle: 'bold',
          color: s.infected ? '#FF9C94' : '#38E58C',
        })
        .setOrigin(0.5)
        .setDepth(14);

      return {
        id,
        name: s.name,
        role: s.role,
        x: s.x,
        y: s.y,
        infected: s.infected,
        immuneTimer: 0,
        spreadCharge: 0,
        label,
        stateText,
      };
    });

    const edgePairs: readonly [number, number][] = [
      [0, 4],
      [0, 3],
      [0, 2],
      [4, 3],
      [4, 1],
      [3, 1],
      [3, 2],
      [3, 5],
      [3, 6],
      [2, 5],
      [5, 6],
      [1, 6],
    ];
    this.edges = edgePairs.map(([a, b]) => ({ a, b, quarantineTimer: 0, packetT: Math.random() }));

    ctx.player.setPosition(640, 385).setScale(0.68).setDepth(24);
    ctx.playerShadow.setPosition(640, 388).setScale(0.7).setDepth(23);
    ctx.showConceptTicker('ARPANET (1971–1988) · CORTE ENLACES [E] PARA FREAR O GRAFO!', '#E8A849');
  }

  update(ctx: ArenaContext, dtSec: number, timeRemainingSec: number): void {
    if (this.finished) return;

    const ix = (ctx.input.right ? 1 : 0) - (ctx.input.left ? 1 : 0);
    const iy = (ctx.input.down ? 1 : 0) - (ctx.input.up ? 1 : 0);
    if (ctx.input.dashPressed) {
      ctx.triggerMatrixDash(ix, iy, { speed: 820, durationSec: 0.18, cooldownSec: 0.8 });
    }
    if (ctx.isDashing()) {
      const dv = ctx.getDashVelocity();
      ctx.setPlayerMotion(dv.vx, dv.vy, dtSec, this.bounds);
    } else {
      const mag = Math.hypot(ix, iy) || 1;
      ctx.setPlayerMotion((ix / mag) * 335, (iy / mag) * 335, dtSec, this.bounds);
    }

    const px = ctx.player.x;
    const py = ctx.player.y - 26;

    // 1. Primary Action [SPACE]: Inject REAPER Vaccine into nearest infected node
    if (ctx.input.actionPressed) {
      const reach = 96 * ctx.modifiers.pulseRadiusMultiplier;
      let target: ArpanetNode | null = null;
      let bestDist = reach;
      for (const n of this.nodes) {
        if (!n.infected) continue;
        const d = Math.hypot(px - n.x, py - n.y);
        if (d <= bestDist) {
          bestDist = d;
          target = n;
        }
      }

      if (target) {
        target.infected = false;
        target.spreadCharge = 0;
        target.immuneTimer = 9.5;
        this.purged += 1;
        const combo = ctx.addCombo();
        ctx.hitStop(36);
        ctx.sfx.playHit(combo);
        ctx.spawnPulseRing(target.x, target.y, 92, 0x38e58c);
        ctx.spawnBurst(target.x, target.y, 0x38e58c, 16);
        ctx.spawnFloatingText(
          target.x,
          target.y - 54,
          combo >= 2 ? `REAPER VACINA x${combo}!` : 'NÓ VACINADO (9s)!',
          '#38E58C'
        );
        ctx.showConceptTicker(`${target.name} VACINADO PELO REAPER · IMUNIDADE TEMPORÁRIA`, '#38E58C');
      } else {
        ctx.spawnPulseRing(px, py, 64, 0x38e58c);
      }
    }

    // 2. Secondary Action [E]: Quarantine / Cut nearest link to break exponential graph spread!
    if (ctx.input.secondaryPressed) {
      let bestEdge: ArpanetEdge | null = null;
      let bestEdgeDist = 110 * ctx.modifiers.pulseRadiusMultiplier;
      for (const e of this.edges) {
        if (e.quarantineTimer > 0) continue;
        const na = this.nodes[e.a];
        const nb = this.nodes[e.b];
        const d = this.distPointToSegment(px, py, na.x, na.y, nb.x, nb.y);
        if (d < bestEdgeDist) {
          bestEdgeDist = d;
          bestEdge = e;
        }
      }
      if (bestEdge) {
        bestEdge.quarantineTimer = 9.5;
        this.linksIsolated += 1;
        const na = this.nodes[bestEdge.a];
        const nb = this.nodes[bestEdge.b];
        const mx = (na.x + nb.x) / 2;
        const my = (na.y + nb.y) / 2;
        ctx.sfx.playLock(4);
        ctx.spawnBurst(mx, my, 0xe8a849, 12);
        ctx.spawnFloatingText(mx, my - 14, 'ENLACE ISOLADO!', '#E8A849');
        ctx.showConceptTicker(
          `CABO ${na.name}↔${nb.name} CORTADO · PROPAGAÇÃO EM GRAFO BLOQUEADA`,
          '#E8A849'
        );
      }
    }

    // 3. Update edge quarantine & exponential worm spread along active links
    for (const e of this.edges) {
      if (e.quarantineTimer > 0) {
        e.quarantineTimer = Math.max(0, e.quarantineTimer - dtSec);
      }
      e.packetT = (e.packetT + dtSec * 0.55) % 1;
    }

    let infectedCount = 0;
    for (const n of this.nodes) {
      if (n.immuneTimer > 0) {
        n.immuneTimer = Math.max(0, n.immuneTimer - dtSec);
      }
      if (n.infected) {
        infectedCount += 1;
        n.spreadCharge += dtSec * 0.2;
        if (n.spreadCharge >= 1) {
          n.spreadCharge = 0;
          // Propagate to a connected non-quarantined, non-immune neighbor
          const candidates = this.edges
            .filter((e) => e.quarantineTimer <= 0 && (e.a === n.id || e.b === n.id))
            .map((e) => this.nodes[e.a === n.id ? e.b : e.a])
            .filter((nb) => !nb.infected && nb.immuneTimer <= 0);
          if (candidates.length > 0) {
            const victim = candidates[Math.floor(Math.random() * candidates.length)];
            victim.infected = true;
            ctx.sfx.playError();
            ctx.flashScreen(0xe05a4f, 0.1, 110);
            ctx.spawnBurst(victim.x, victim.y, 0xe05a4f, 10);
            ctx.spawnFloatingText(victim.x, victim.y - 52, 'WORM PROPAGOU!', '#FF9C94');
          }
        }
      }

      n.stateText
        .setText(
          n.infected
            ? `WORM ${Math.round(n.spreadCharge * 100)}%`
            : n.immuneTimer > 0
              ? `IMUNE ${Math.ceil(n.immuneTimer)}s`
              : 'ONLINE'
        )
        .setColor(n.infected ? '#FF9C94' : n.immuneTimer > 0 ? '#4FC3F7' : '#38E58C');
    }

    // Periodic external Morris Worm injection so there's always momentum
    this.waveSpawnTimer -= dtSec;
    if (this.waveSpawnTimer <= 0 && infectedCount < 4) {
      this.waveSpawnTimer = infectedCount === 0 ? 1.4 : 4.2;
      const healthy = this.nodes.filter((n) => !n.infected && n.immuneTimer <= 0);
      if (healthy.length > 0) {
        const pick = healthy[Math.floor(Math.random() * healthy.length)];
        pick.infected = true;
        ctx.spawnPulseRing(pick.x, pick.y, 62, 0xe05a4f);
      }
    }

    this.drawGraph(px, py);

    const activeInfected = this.nodes.filter((n) => n.infected).length;
    ctx.updateHud({
      progressPercent: Math.round((this.purged / this.targetPurges) * 100),
      progressLabel: `SURTOS PURGADOS: ${this.purged} / ${this.targetPurges}`,
      timeRemainingSec,
      statusText: `INFECTADOS: ${activeInfected}/7 (LIMITE 5) · ENLACES CORTADOS: ${this.linksIsolated}`,
      statusColorHex: activeInfected >= 4 ? '#FF9C94' : '#38E58C',
    });

    if (this.purged >= this.targetPurges || (timeRemainingSec <= 0 && activeInfected <= 3)) {
      this.finished = true;
      ctx.finish({
        passed: true,
        scoreBonus: 24 + this.linksIsolated * 6,
        summaryMetric: `${this.purged} surtos purgados com Reaper e ${this.linksIsolated} enlaces isolados na ARPANET!`,
        diagnosticTag: 'CLEAN_CONTAINMENT',
      });
    } else if (activeInfected >= 5 || timeRemainingSec <= 0) {
      this.finished = true;
      ctx.finish({
        passed: false,
        scoreBonus: 0,
        summaryMetric: `O Morris Worm tomou ${activeInfected}/7 servidores da ARPANET em propagação exponencial`,
        diagnosticTag: 'EXPONENTIAL_SPREAD',
      });
    }
  }

  private drawGraph(px: number, py: number): void {
    const g = this.graphGraphics;
    if (!g) return;
    g.clear();

    // Draw cables & worm packets
    for (const e of this.edges) {
      const na = this.nodes[e.a];
      const nb = this.nodes[e.b];
      const quarantined = e.quarantineTimer > 0;
      const danger = !quarantined && (na.infected || nb.infected);
      const nearPlayer = this.distPointToSegment(px, py, na.x, na.y, nb.x, nb.y) < 78;

      if (quarantined) {
        g.lineStyle(3, 0xe8a849, 0.45);
        g.lineBetween(na.x, na.y, (na.x + nb.x) / 2 - 14, (na.y + nb.y) / 2 - 6);
        g.lineBetween(nb.x, nb.y, (na.x + nb.x) / 2 + 14, (na.y + nb.y) / 2 + 6);
        g.fillStyle(0xe8a849, 0.95);
        g.fillCircle((na.x + nb.x) / 2, (na.y + nb.y) / 2, 7);
      } else {
        g.lineStyle(danger ? 3.5 : nearPlayer ? 3 : 2, danger ? 0xe05a4f : nearPlayer ? 0xe8a849 : 0x38e58c, danger ? 0.85 : 0.42);
        g.lineBetween(na.x, na.y, nb.x, nb.y);

        if (danger) {
          const from = na.infected ? na : nb;
          const to = na.infected ? nb : na;
          const bx = Phaser.Math.Linear(from.x, to.x, e.packetT);
          const by = Phaser.Math.Linear(from.y, to.y, e.packetT);
          g.fillStyle(0xff6f61, 1);
          g.fillCircle(bx, by, 5);
        }
      }
    }

    // Draw detailed ARPANET server nodes (hexagonal pedestals + LED status)
    for (const n of this.nodes) {
      const color = n.infected ? 0xe05a4f : n.immuneTimer > 0 ? 0x4fc3f7 : 0x38e58c;
      g.fillStyle(color, n.infected ? 0.16 : 0.08);
      g.fillCircle(n.x, n.y, 42);

      // Server rack silhouette
      g.fillStyle(0x0b151e, 0.96);
      g.fillRoundedRect(n.x - 24, n.y - 26, 48, 52, 6);
      g.lineStyle(2.5, color, 0.96);
      g.strokeRoundedRect(n.x - 24, n.y - 26, 48, 52, 6);

      // Tape reels / indicator bars inside node
      g.fillStyle(color, 0.85);
      g.fillRect(n.x - 16, n.y - 16, 32, 6);
      g.fillStyle(0x1b2b3a, 1);
      g.fillRect(n.x - 16, n.y - 4, 32, 8);
      g.fillStyle(color, 0.95);
      g.fillRect(n.x - 14, n.y - 2, n.infected ? Math.max(4, n.spreadCharge * 28) : 28, 4);
      g.fillCircle(n.x - 10, n.y + 14, 4);
      g.fillCircle(n.x + 10, n.y + 14, 4);
    }
  }

  private distPointToSegment(
    px: number,
    py: number,
    x1: number,
    y1: number,
    x2: number,
    y2: number
  ): number {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy || 1;
    const t = Phaser.Math.Clamp(((px - x1) * dx + (py - y1) * dy) / lenSq, 0, 1);
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  destroy(): void {
    this.graphGraphics?.destroy();
    for (const n of this.nodes) {
      n.label.destroy();
      n.stateText.destroy();
    }
    this.nodes = [];
    this.edges = [];
  }
}

// ============================================================================
// MÁQUINA 04 — MISSÃO MUNDIAL (REDESIGN): AHO-CORASICK OVERDRIVE (ARENA SHOOTER)
// Movimentação 360° livre, tiro + coleta magnética de Orbes de Informação (APA!)
// ============================================================================

interface NetTarget {
  readonly kind: 'iloveyou' | 'codered' | 'blaster' | 'legit';
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  revealed: boolean;
  readonly container: Phaser.GameObjects.Container;
  readonly body: Phaser.GameObjects.Rectangle;
  readonly label: Phaser.GameObjects.Text;
}

interface DataBolt {
  x: number;
  y: number;
  vx: number;
  vy: number;
  readonly sprite: Phaser.GameObjects.Rectangle;
}

interface IntelOrb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  readonly tag: string;
  readonly container: Phaser.GameObjects.Container;
}

export class PacketDefenderMode implements ArenaMode {
  readonly title = 'AHO-CORASICK OVERDRIVE — Arena Shooter & Intel (2000s)';
  readonly subtitle = 'MÁQUINA 04 · INTERNET · BUSCA MULTIPADRÃO O(n+m+z)';
  readonly objectiveText =
    'Mova-se livremente, abata ameaças vermelhas e consuma 16 Orbes de Informação! Preserve HTTPS verde.';
  readonly controlsText = 'WASD 360° · ESPAÇO ou Clique Atirar · SHIFT Dash';
  readonly accentColor = 0xe8a849;
  readonly durationSec = 48;
  readonly supportsDash = true;

  private readonly arenaBounds = new Phaser.Geom.Rectangle(96, 136, 1088, 520);
  private readonly intelTags = ['SIG:VBS', 'CVE-01', 'AHO-O(n)', 'TLS-1.2', 'AES-256', 'IDS-DPI'];

  private targets: NetTarget[] = [];
  private bolts: DataBolt[] = [];
  private orbs: IntelOrb[] = [];
  private scannerGraphics?: Phaser.GameObjects.Graphics;
  private algoBanner?: Phaser.GameObjects.Text;

  private aimAngle = 0;
  private fireCooldown = 0;
  private spawnTimer = 0.6;
  private orbsCollected = 0;
  private readonly targetOrbs = 16;
  private integrity = 4;
  private maxIntegrity = 4;
  private falsePositives = 0;
  private breaches = 0;
  private ahoTriggered = false;
  private finished = false;

  create(ctx: ArenaContext): void {
    const { scene } = ctx;
    this.finished = false;
    this.targets = [];
    this.bolts = [];
    this.orbs = [];
    this.orbsCollected = 0;
    this.maxIntegrity = 4 + ctx.modifiers.extraShieldCharges;
    this.integrity = this.maxIntegrity;
    this.falsePositives = 0;
    this.breaches = 0;
    this.ahoTriggered = false;
    this.fireCooldown = 0;
    this.spawnTimer = 0.5;
    this.aimAngle = 0;

    scene.add.image(0, 0, 'arena-internet2000-bg').setOrigin(0, 0).setDepth(1);
    this.scannerGraphics = scene.add.graphics().setDepth(9);

    this.algoBanner = scene.add
      .text(640, 128, 'MOTOR: BUSCA INGÊNUA O(n·m)  ·  COLETA 5 ORBES P/ EVOLUIR', {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#E8A849',
        backgroundColor: '#0A1017',
        padding: { x: 10, y: 3 },
      })
      .setOrigin(0.5)
      .setDepth(30);

    ctx.player.setPosition(640, 392).setScale(0.66).setDepth(24);
    ctx.playerShadow.setPosition(640, 395).setScale(0.68).setDepth(23);

    this.spawnTarget(scene, 'codered');
    this.spawnTarget(scene, 'iloveyou');
    ctx.showConceptTicker('ABATA WORMS E CONSUMA OS ORBES PARA ATIVAR AHO-CORASICK O(n+m+z)!', '#E8A849');
  }

  update(ctx: ArenaContext, dtSec: number, timeRemainingSec: number): void {
    if (this.finished) return;

    this.fireCooldown = Math.max(0, this.fireCooldown - dtSec);

    const ix = (ctx.input.right ? 1 : 0) - (ctx.input.left ? 1 : 0);
    const iy = (ctx.input.down ? 1 : 0) - (ctx.input.up ? 1 : 0);
    if (ctx.input.dashPressed) {
      ctx.triggerMatrixDash(ix, iy, { speed: 860, durationSec: 0.18, cooldownSec: 0.78, tint: 0xe8a849 });
    }
    if (ctx.isDashing()) {
      const dv = ctx.getDashVelocity();
      ctx.setPlayerMotion(dv.vx, dv.vy, dtSec, this.arenaBounds);
    } else {
      const mag = Math.hypot(ix, iy) || 1;
      ctx.setPlayerMotion((ix / mag) * 340, (iy / mag) * 340, dtSec, this.arenaBounds);
    }

    const px = ctx.player.x;
    const py = ctx.player.y - 26;
    const scanRadius = 225 * ctx.modifiers.pulseRadiusMultiplier;

    // Determine aim direction: mouse pointer when moved, otherwise smart-lock nearest hostile or movement vector
    if (ctx.input.pointerActive && ctx.input.pointerDown) {
      this.aimAngle = Math.atan2(ctx.input.pointerY - py, ctx.input.pointerX - px);
    } else {
      const nearestHostile = this.findNearestHostile(px, py);
      if (nearestHostile) {
        this.aimAngle = Math.atan2(nearestHostile.y - py, nearestHostile.x - px);
      } else if (ix !== 0 || iy !== 0) {
        this.aimAngle = Math.atan2(iy, ix);
      }
    }

    // Algorithm tier driven by consumed Intel Orbs!
    const tier: 1 | 2 | 3 = this.orbsCollected >= 10 ? 3 : this.orbsCollected >= 5 ? 2 : 1;
    if (tier === 3 && !this.ahoTriggered) {
      this.ahoTriggered = true;
      ctx.sfx.playPowerup();
      ctx.flashScreen(0x38e58c, 0.2, 220);
      ctx.spawnPulseRing(px, py, 200, 0x38e58c);
      ctx.showConceptTicker('AUTÔMATO AHO-CORASICK O(n+m+z) ATIVO · FEIXE MULTIPADRÃO!', '#38E58C');
    }

    if (this.algoBanner) {
      if (tier === 3) {
        this.algoBanner
          .setText('MOTOR: AHO-CORASICK O(n+m+z) · FEIXE TRIPLO MULTIPADRÃO ATIVO!')
          .setColor('#38E58C');
      } else if (tier === 2) {
        this.algoBanner
          .setText(`MOTOR: HEURÍSTICA INDEXADA (2x) · ${10 - this.orbsCollected} ORBES P/ AHO-CORASICK`)
          .setColor('#4FC3F7');
      } else {
        this.algoBanner
          .setText(`MOTOR: BUSCA INGÊNUA O(n·m) · ${5 - this.orbsCollected} ORBES P/ EVOLUIR`)
          .setColor('#E8A849');
      }
    }

    // Shoot on SPACE (hold or tap) or Mouse Click
    const wantsFire = ctx.input.actionPressed || ctx.input.actionHeld || ctx.input.pointerDown;
    if (wantsFire && this.fireCooldown <= 0) {
      this.fireCooldown = tier === 3 ? 0.16 : tier === 2 ? 0.22 : 0.26;
      this.fireBolts(ctx, px, py, tier);
    }

    // Spawn waves around arena edges
    this.spawnTimer -= dtSec;
    if (this.spawnTimer <= 0 && this.targets.length < 7) {
      this.spawnTimer = Math.max(0.85, 1.55 - this.orbsCollected * 0.03);
      const roll = Math.random();
      const kind: NetTarget['kind'] =
        roll < 0.22 ? 'legit' : roll < 0.5 ? 'iloveyou' : roll < 0.78 ? 'codered' : 'blaster';
      this.spawnTarget(ctx.scene, kind);
    }

    // Update bolts
    const aliveBolts: DataBolt[] = [];
    for (const b of this.bolts) {
      b.x += b.vx * dtSec;
      b.y += b.vy * dtSec;
      b.sprite.setPosition(b.x, b.y);
      if (b.x < 70 || b.x > 1210 || b.y < 110 || b.y > 670) {
        b.sprite.destroy();
        continue;
      }

      let hit = false;
      for (const t of this.targets) {
        if (t.hp <= 0) continue;
        if (Math.hypot(b.x - t.x, b.y - t.y) <= 34) {
          hit = true;
          if (t.kind === 'legit') {
            t.hp = 0;
            this.falsePositives += 1;
            this.integrity = Math.max(0, this.integrity - 1);
            ctx.resetCombo();
            ctx.sfx.playError();
            ctx.flashScreen(0xe05a4f, 0.16, 150);
            ctx.shakeCamera(0.007, 130);
            ctx.spawnFloatingText(t.x, t.y - 20, 'FALSO POSITIVO! HTTPS', '#FF9C94');
            ctx.showConceptTicker('FALSO POSITIVO · BLOQUEAR HTTPS VIOLA DISPONIBILIDADE!', '#FF9C94');
          } else {
            t.hp -= 1;
            if (t.hp <= 0) {
              const combo = ctx.addCombo();
              ctx.hitStop(20);
              ctx.sfx.playHit(combo);
              ctx.spawnBurst(t.x, t.y, tier === 3 ? 0x38e58c : 0xe8a849, 12);
              this.spawnIntelOrb(ctx.scene, t.x, t.y);
              if (t.kind === 'blaster') {
                this.spawnIntelOrb(ctx.scene, t.x + 18, t.y - 12);
              }
            } else {
              ctx.sfx.playLock(2);
              ctx.spawnBurst(t.x, t.y, 0xe8a849, 6);
            }
          }
          break;
        }
      }

      if (hit) {
        b.sprite.destroy();
      } else {
        aliveBolts.push(b);
      }
    }
    this.bolts = aliveBolts;

    // Update targets & heuristic scanner reveal
    const aliveTargets: NetTarget[] = [];
    for (const t of this.targets) {
      if (t.hp <= 0) {
        t.container.destroy();
        continue;
      }

      if (t.kind !== 'legit') {
        const ang = Math.atan2(py - t.y, px - t.x);
        const spd = t.kind === 'codered' ? 132 : t.kind === 'blaster' ? 98 : 108;
        t.vx = Phaser.Math.Linear(t.vx, Math.cos(ang) * spd, dtSec * 1.4);
        t.vy = Phaser.Math.Linear(t.vy, Math.sin(ang) * spd, dtSec * 1.4);
      }
      t.x += t.vx * dtSec;
      t.y += t.vy * dtSec;
      t.container.setPosition(t.x, t.y);

      const distToPlayer = Math.hypot(t.x - px, t.y - py);
      if (t.kind === 'iloveyou' && !t.revealed && distToPlayer <= scanRadius) {
        t.revealed = true;
        t.body.setFillStyle(0x3a1419, 0.96).setStrokeStyle(2.5, 0xe05a4f, 1);
        t.label.setText('ILOVEYOU.vbs').setColor('#FF9C94');
        ctx.spawnFloatingText(t.x, t.y - 24, 'TROJAN .VBS DETECTADO!', '#E8A849');
      }

      if (t.kind === 'legit') {
        if (t.x < 80 || t.x > 1200 || t.y < 115 || t.y > 670) {
          t.container.destroy();
          continue;
        }
      } else if (distToPlayer <= 34 && !ctx.isDashing()) {
        this.breaches += 1;
        this.integrity = Math.max(0, this.integrity - 1);
        ctx.resetCombo();
        ctx.sfx.playError();
        ctx.flashScreen(0xe05a4f, 0.18, 160);
        ctx.shakeCamera(0.008, 140);
        ctx.spawnFloatingText(px, py - 36, 'INFECÇÃO! -1 INTEGRIDADE', '#FF9C94');
        t.container.destroy();
        continue;
      }

      aliveTargets.push(t);
    }
    this.targets = aliveTargets;

    // Update magnetic Intel Orbs (Consume Information -> High Score + APA Overdrive!)
    const aliveOrbs: IntelOrb[] = [];
    const magnetRange = 175 * ctx.modifiers.pulseRadiusMultiplier;
    for (const orb of this.orbs) {
      const dist = Math.hypot(px - orb.x, py - orb.y);
      if (dist <= magnetRange) {
        const ang = Math.atan2(py - orb.y, px - orb.x);
        orb.vx = Math.cos(ang) * 460;
        orb.vy = Math.sin(ang) * 460;
      } else {
        orb.vx *= 0.94;
        orb.vy *= 0.94;
      }
      orb.x = Phaser.Math.Clamp(orb.x + orb.vx * dtSec, 110, 1170);
      orb.y = Phaser.Math.Clamp(orb.y + orb.vy * dtSec, 150, 640);
      orb.container.setPosition(orb.x, orb.y);

      if (dist <= 36) {
        this.orbsCollected += 1;
        const combo = ctx.addCombo();
        ctx.sfx.playLock(Math.min(6, (this.orbsCollected % 6) + 1));
        ctx.spawnBurst(orb.x, orb.y, 0x38e58c, 8);
        ctx.spawnFloatingText(orb.x, orb.y - 18, `+${orb.tag} x${combo}`, '#38E58C');
        orb.container.destroy();
        continue;
      }
      aliveOrbs.push(orb);
    }
    this.orbs = aliveOrbs;

    this.drawScannerAndAim(px, py, scanRadius, tier);

    ctx.updateHud({
      progressPercent: Math.round((this.orbsCollected / this.targetOrbs) * 100),
      progressLabel: `INTEL COLETADA: ${this.orbsCollected} / ${this.targetOrbs}`,
      timeRemainingSec,
      statusText: `INTEGRIDADE: ${this.integrity}/${this.maxIntegrity} · ${tier === 3 ? 'AHO-CORASICK O(n+m+z)' : `NÍVEL ${tier}`}`,
      statusColorHex: this.integrity > 1 ? '#38E58C' : '#FF9C94',
    });

    if (this.orbsCollected >= this.targetOrbs) {
      this.finished = true;
      ctx.finish({
        passed: true,
        scoreBonus: this.integrity * 10 + (this.falsePositives === 0 ? 18 : 0),
        summaryMetric: `${this.orbsCollected} Orbes de Assinatura coletados com motor Aho-Corasick O(n+m+z) e ${this.falsePositives} falsos positivos!`,
        diagnosticTag: 'CLEAN_CONTAINMENT',
      });
    } else if (this.integrity <= 0 || timeRemainingSec <= 0) {
      this.finished = true;
      const tag: ArenaDiagnosticTag =
        this.falsePositives > this.breaches
          ? 'FALSE_POSITIVE_OVERBLOCK'
          : this.breaches > 0
            ? 'FALSE_NEGATIVE_BREACH'
            : 'SCALE_TIMEOUT';
      ctx.finish({
        passed: false,
        scoreBonus: 0,
        summaryMetric:
          tag === 'FALSE_POSITIVE_OVERBLOCK'
            ? `${this.falsePositives} falsos positivos em tráfego HTTPS legítimo derrubaram a rede`
            : `Apenas ${this.orbsCollected}/${this.targetOrbs} Orbes de Assinatura coletados antes do colapso`,
        diagnosticTag: tag,
      });
    }
  }

  private fireBolts(ctx: ArenaContext, px: number, py: number, tier: 1 | 2 | 3): void {
    const angles =
      tier === 3
        ? [this.aimAngle - 0.22, this.aimAngle, this.aimAngle + 0.22]
        : tier === 2
          ? [this.aimAngle - 0.1, this.aimAngle + 0.1]
          : [this.aimAngle];

    ctx.sfx.playDash();
    for (const a of angles) {
      const bolt = ctx.scene.add
        .rectangle(px + Math.cos(a) * 24, py + Math.sin(a) * 24, 18, 6, tier === 3 ? 0x38e58c : 0xe8a849, 1)
        .setRotation(a)
        .setDepth(21);
      this.bolts.push({
        x: bolt.x,
        y: bolt.y,
        vx: Math.cos(a) * 760,
        vy: Math.sin(a) * 760,
        sprite: bolt,
      });
    }
  }

  private findNearestHostile(px: number, py: number): NetTarget | null {
    let best: NetTarget | null = null;
    let bestD = Infinity;
    for (const t of this.targets) {
      if (t.kind === 'legit' || t.hp <= 0) continue;
      const d = Math.hypot(t.x - px, t.y - py);
      if (d < bestD) {
        bestD = d;
        best = t;
      }
    }
    return best;
  }

  private spawnTarget(scene: Phaser.Scene, kind: NetTarget['kind']): void {
    const edge = Math.floor(Math.random() * 4);
    const x = edge === 0 ? 105 : edge === 1 ? 1175 : 180 + Math.random() * 920;
    const y = edge === 2 ? 148 : edge === 3 ? 640 : 180 + Math.random() * 420;
    const toCenter = Math.atan2(392 - y, 640 - x);

    const isLegit = kind === 'legit';
    const isDisguised = kind === 'iloveyou';
    const w = kind === 'blaster' ? 108 : 118;
    const body = scene.add
      .rectangle(
        0,
        0,
        w,
        34,
        isLegit ? 0x0e2a22 : isDisguised ? 0x262112 : 0x361318,
        0.95
      )
      .setStrokeStyle(2, isLegit ? 0x38e58c : isDisguised ? 0xe8a849 : 0xe05a4f, 0.96);

    const textStr =
      kind === 'legit'
        ? 'HTTPS · OK'
        : kind === 'iloveyou'
          ? 'ANEXO.PDF ?'
          : kind === 'codered'
            ? 'CODE RED'
            : 'BLASTER [2x]';

    const label = scene.add
      .text(0, 0, textStr, {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: isLegit ? '#38E58C' : isDisguised ? '#E8A849' : '#FF9C94',
      })
      .setOrigin(0.5);

    const container = scene.add.container(x, y, [body, label]).setDepth(16);
    const spd = isLegit ? 115 : 105;
    this.targets.push({
      kind,
      x,
      y,
      vx: Math.cos(toCenter) * spd,
      vy: Math.sin(toCenter) * spd,
      hp: kind === 'blaster' ? 2 : 1,
      revealed: !isDisguised,
      container,
      body,
      label,
    });
  }

  private spawnIntelOrb(scene: Phaser.Scene, x: number, y: number): void {
    const tag = this.intelTags[Math.floor(Math.random() * this.intelTags.length)];
    const ring = scene.add.circle(0, 0, 14, 0x38e58c, 0.24).setStrokeStyle(2, 0x38e58c, 0.95);
    const core = scene.add.circle(0, 0, 6, 0xe8a849, 1);
    const txt = scene.add
      .text(0, -18, tag, {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#A8FFE0',
      })
      .setOrigin(0.5);
    const container = scene.add.container(x, y, [ring, core, txt]).setDepth(18);
    const ang = Math.random() * Math.PI * 2;
    this.orbs.push({ x, y, vx: Math.cos(ang) * 90, vy: Math.sin(ang) * 90, tag, container });
  }

  private drawScannerAndAim(px: number, py: number, radius: number, tier: 1 | 2 | 3): void {
    const g = this.scannerGraphics;
    if (!g) return;
    g.clear();
    const color = tier === 3 ? 0x38e58c : 0xe8a849;
    g.lineStyle(1.5, color, 0.34);
    g.strokeCircle(px, py, radius);
    g.fillStyle(color, 0.04);
    g.fillCircle(px, py, radius);
    // Crisp aim reticle indicator
    const ax = px + Math.cos(this.aimAngle) * 52;
    const ay = py + Math.sin(this.aimAngle) * 52;
    g.lineStyle(2, color, 0.85);
    g.lineBetween(px + Math.cos(this.aimAngle) * 24, py + Math.sin(this.aimAngle) * 24, ax, ay);
    g.strokeCircle(ax, ay, 6);
  }

  destroy(): void {
    this.scannerGraphics?.destroy();
    this.algoBanner?.destroy();
    for (const t of this.targets) t.container.destroy();
    for (const b of this.bolts) b.sprite.destroy();
    for (const o of this.orbs) o.container.destroy();
    this.targets = [];
    this.bolts = [];
    this.orbs = [];
  }
}

// ============================================================================
// MÁQUINA 05 — MISSÃO MUNDIAL (REBALANCED + UPGRADES): SOC COMMANDER ZERO TRUST
// ============================================================================

interface SocVault {
  readonly id: number;
  readonly name: string;
  readonly x: number;
  readonly y: number;
  integrity: number; // 0..100
  encrypted: boolean;
  readonly label: Phaser.GameObjects.Text;
  readonly hpText: Phaser.GameObjects.Text;
}

interface SocThreat {
  readonly kind: 'wannacry' | 'deepfake';
  x: number;
  y: number;
  hp: number;
  targetVaultId: number;
  revealed: boolean;
  readonly container: Phaser.GameObjects.Container;
  readonly body: Phaser.GameObjects.Rectangle;
  readonly label: Phaser.GameObjects.Text;
}

interface SocBolt {
  x: number;
  y: number;
  vx: number;
  vy: number;
  readonly color: number;
  readonly sprite: Phaser.GameObjects.Arc;
}

export class RansomwareSurvivalMode implements ArenaMode {
  readonly title = 'SOC COMMANDER — Defesa Zero Trust (WannaCry & IA)';
  readonly subtitle = 'MÁQUINA 05 · ERA DIGITAL & IA · 3 ONDAS + UPGRADES';
  readonly objectiveText =
    'Dispare Pulso EDR (ESPAÇO) protegendo os 4 cofres! A cada 4 abates instale [1] Torreta [2] Zero Trust [3] Backup WORM.';
  readonly controlsText = 'WASD Mover · ESPAÇO Tiro EDR · 1/2/3 Upgrade · SHIFT Dash';
  readonly accentColor = 0x38e58c;
  readonly durationSec = 50;
  readonly supportsDash = true;

  private readonly arenaBounds = new Phaser.Geom.Rectangle(128, 146, 1024, 510);
  private vaults: SocVault[] = [];
  private threats: SocThreat[] = [];
  private bolts: SocBolt[] = [];
  private fxGraphics?: Phaser.GameObjects.Graphics;
  private upgradeBanner?: Phaser.GameObjects.Text;

  private kills = 0;
  private readonly targetKills = 14;
  private upgradeCredits = 0;
  private turretLevel = 0;
  private turretFireTimer = 0;
  private microSegmented = false;
  private fireCooldown = 0;
  private spawnTimer = 0.7;
  private finished = false;

  create(ctx: ArenaContext): void {
    const { scene } = ctx;
    this.finished = false;
    this.vaults = [];
    this.threats = [];
    this.bolts = [];
    this.kills = 0;
    this.upgradeCredits = 0;
    this.turretLevel = 0;
    this.turretFireTimer = 0;
    this.microSegmented = false;
    this.fireCooldown = 0;
    this.spawnTimer = 0.8;

    scene.add.image(0, 0, 'arena-soc-bg').setOrigin(0, 0).setDepth(1);
    this.fxGraphics = scene.add.graphics().setDepth(10);

    // Exact alignment with the 4 armored vault pads in arena-soc-bg.png!
    const vaultSpecs = [
      { name: 'COFRE FIN', x: 318, y: 238 },
      { name: 'COFRE CLOUD', x: 962, y: 238 },
      { name: 'COFRE MFA', x: 318, y: 492 },
      { name: 'COFRE DADOS', x: 962, y: 492 },
    ];

    this.vaults = vaultSpecs.map((v, id) => {
      const label = scene.add
        .text(v.x, v.y - 10, v.name, {
          fontFamily: '"Cascadia Code", Consolas, monospace',
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#38E58C',
        })
        .setOrigin(0.5)
        .setDepth(15);

      const hpText = scene.add
        .text(v.x, v.y + 12, '100%', {
          fontFamily: '"Cascadia Code", Consolas, monospace',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#EDF2F4',
        })
        .setOrigin(0.5)
        .setDepth(15);

      return { id, name: v.name, x: v.x, y: v.y, integrity: 100, encrypted: false, label, hpText };
    });

    this.upgradeBanner = scene.add
      .text(640, 128, 'UPGRADE ZERO TRUST EM: 4 ABATES', {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#9AAAB8',
        backgroundColor: '#0A1017',
        padding: { x: 10, y: 3 },
      })
      .setOrigin(0.5)
      .setDepth(30);

    ctx.player.setPosition(640, 386).setScale(0.68).setDepth(24);
    ctx.playerShadow.setPosition(640, 389).setScale(0.7).setDepth(23);

    this.spawnThreat(scene, 'wannacry');
    ctx.showConceptTicker('ONDA 1 · WANNACRY SMBv1 — ABATA 4 PARA LIBERAR UPGRADES ZERO TRUST!', '#38E58C');
  }

  update(ctx: ArenaContext, dtSec: number, timeRemainingSec: number): void {
    if (this.finished) return;

    this.fireCooldown = Math.max(0, this.fireCooldown - dtSec);

    const ix = (ctx.input.right ? 1 : 0) - (ctx.input.left ? 1 : 0);
    const iy = (ctx.input.down ? 1 : 0) - (ctx.input.up ? 1 : 0);
    if (ctx.input.dashPressed) {
      ctx.triggerMatrixDash(ix, iy, { speed: 860, durationSec: 0.18, cooldownSec: 0.78 });
    }
    if (ctx.isDashing()) {
      const dv = ctx.getDashVelocity();
      ctx.setPlayerMotion(dv.vx, dv.vy, dtSec, this.arenaBounds);
    } else {
      const mag = Math.hypot(ix, iy) || 1;
      ctx.setPlayerMotion((ix / mag) * 345, (iy / mag) * 345, dtSec, this.arenaBounds);
    }

    const px = ctx.player.x;
    const py = ctx.player.y - 26;

    // 1. Medium-range EDR Pulse Shot (auto-aims nearest threat — super responsive & fair!)
    if ((ctx.input.actionPressed || ctx.input.actionHeld) && this.fireCooldown <= 0) {
      this.fireCooldown = 0.24;
      const nearest = this.findNearestThreat(px, py);
      const angle = nearest
        ? Math.atan2(nearest.y - py, nearest.x - px)
        : ix !== 0 || iy !== 0
          ? Math.atan2(iy, ix)
          : ctx.player.flipX
            ? Math.PI
            : 0;
      this.spawnBolt(ctx.scene, px, py, angle, 0x38e58c);
      ctx.sfx.playDash();
    }

    // 2. Spend Zero Trust Upgrade Credit with [1], [2], or [3]!
    if (this.upgradeCredits > 0 && ctx.input.slotPressed) {
      this.applyUpgrade(ctx, ctx.input.slotPressed);
    }

    // 3. Autonomous EDR Turret at central Zero Trust Hexagon!
    if (this.turretLevel > 0) {
      this.turretFireTimer -= dtSec;
      if (this.turretFireTimer <= 0) {
        const target = this.findNearestThreat(640, 360);
        if (target) {
          this.turretFireTimer = Math.max(0.55, 1.15 - this.turretLevel * 0.22);
          const ang = Math.atan2(target.y - 360, target.x - 640);
          this.spawnBolt(ctx.scene, 640, 360, ang, 0xe8a849);
          ctx.sfx.playLock(5);
        }
      }
    }

    // 4. Fair 3-Wave Spawner
    const wave: 1 | 2 | 3 = this.kills >= 9 ? 3 : this.kills >= 4 ? 2 : 1;
    this.spawnTimer -= dtSec;
    if (this.spawnTimer <= 0 && this.threats.length < (wave === 3 ? 5 : 4)) {
      this.spawnTimer = wave === 1 ? 2.15 : wave === 2 ? 1.85 : 1.55;
      const kind: SocThreat['kind'] = wave >= 2 && Math.random() < 0.42 ? 'deepfake' : 'wannacry';
      this.spawnThreat(ctx.scene, kind);
    }

    // 5. Update EDR Bolts
    const aliveBolts: SocBolt[] = [];
    for (const b of this.bolts) {
      b.x += b.vx * dtSec;
      b.y += b.vy * dtSec;
      b.sprite.setPosition(b.x, b.y);
      if (b.x < 90 || b.x > 1190 || b.y < 120 || b.y > 670) {
        b.sprite.destroy();
        continue;
      }

      let hit = false;
      for (const th of this.threats) {
        if (th.hp <= 0) continue;
        if (Math.hypot(b.x - th.x, b.y - th.y) <= 34) {
          hit = true;
          th.hp -= 1;
          if (th.hp <= 0) {
            this.kills += 1;
            const combo = ctx.addCombo();
            ctx.hitStop(22);
            ctx.sfx.playHit(combo);
            ctx.spawnBurst(th.x, th.y, 0x38e58c, 12);
            ctx.spawnFloatingText(th.x, th.y - 18, `EDR ISOLADO x${combo}!`, '#38E58C');

            if (this.kills % 4 === 0 && this.kills < this.targetKills) {
              this.upgradeCredits += 1;
              ctx.sfx.playPowerup();
              ctx.flashScreen(0xe8a849, 0.14, 160);
              ctx.showConceptTicker('CRÉDITO ZERO TRUST! APERTE [1] TORRETA · [2] SEGMENTAR · [3] BACKUP WORM', '#E8A849');
            }
          } else {
            ctx.sfx.playLock(2);
            ctx.spawnBurst(th.x, th.y, 0xe8a849, 6);
          }
          break;
        }
      }
      if (hit) {
        b.sprite.destroy();
      } else {
        aliveBolts.push(b);
      }
    }
    this.bolts = aliveBolts;

    // 6. Update Threats & Fair Vault Encryption
    const aliveThreats: SocThreat[] = [];
    for (const th of this.threats) {
      if (th.hp <= 0) {
        th.container.destroy();
        continue;
      }

      let vault = this.vaults[th.targetVaultId];
      if (!vault || vault.encrypted) {
        const nextVault = this.vaults.find((v) => !v.encrypted);
        if (nextVault) {
          th.targetVaultId = nextVault.id;
          vault = nextVault;
        }
      }

      if (vault && !vault.encrypted) {
        const dx = vault.x - th.x;
        const dy = vault.y - th.y;
        const d = Math.hypot(dx, dy);
        if (th.kind === 'deepfake' && !th.revealed && (Math.hypot(px - th.x, py - th.y) < 190 || d < 140)) {
          th.revealed = true;
          th.body.setFillStyle(0x3a1426, 0.96).setStrokeStyle(2.5, 0xe05a4f, 1);
          th.label.setText('DEEPFAKE IA').setColor('#FF9C94');
        }

        const speed = (th.kind === 'deepfake' ? 88 : 78) * (this.microSegmented && d < 120 ? 0.58 : 1);
        if (d > 48) {
          th.x += (dx / d) * speed * dtSec;
          th.y += (dy / d) * speed * dtSec;
        } else {
          // Fair 4.2s encryption rate (halved with Zero Trust Micro-Segmentation!)
          const drainRate = this.microSegmented ? 12 : 22;
          vault.integrity = Math.max(0, vault.integrity - drainRate * dtSec);
          if (vault.integrity <= 0 && !vault.encrypted) {
            vault.encrypted = true;
            ctx.sfx.playError();
            ctx.flashScreen(0xe05a4f, 0.2, 180);
            ctx.shakeCamera(0.008, 160);
            ctx.spawnFloatingText(vault.x, vault.y - 36, '.WNCRY CRIPTOGRAFADO!', '#FF9C94');
            ctx.showConceptTicker(`${vault.name} CRIPTOGRAFADO! USE [3] BACKUP WORM PARA RESTAURAR`, '#FF9C94');
          }
        }
      }

      th.container.setPosition(th.x, th.y);
      aliveThreats.push(th);
    }
    this.threats = aliveThreats;

    // Update vault labels & banner
    let intactVaults = 0;
    for (const v of this.vaults) {
      if (!v.encrypted) intactVaults += 1;
      v.label.setColor(v.encrypted ? '#FF9C94' : v.integrity < 60 ? '#E8A849' : '#38E58C');
      v.hpText
        .setText(v.encrypted ? '.WNCRY' : `${Math.ceil(v.integrity)}%`)
        .setColor(v.encrypted ? '#FF9C94' : '#EDF2F4');
    }

    if (this.upgradeBanner) {
      if (this.upgradeCredits > 0) {
        this.upgradeBanner
          .setText(`UPGRADE PRONTO (${this.upgradeCredits}x): [1] TORRETA EDR · [2] MICRO-SEGMENTAR · [3] BACKUP WORM`)
          .setColor('#E8A849');
      } else {
        const rem = 4 - (this.kills % 4);
        this.upgradeBanner
          .setText(`ONDA ${wave}/3 · PRÓXIMO UPGRADE ZERO TRUST EM ${rem} ABATE(S)`)
          .setColor('#38E58C');
      }
    }

    this.drawSocFx();

    ctx.updateHud({
      progressPercent: Math.round((this.kills / this.targetKills) * 100),
      progressLabel: `AMEAÇAS ISOLADAS: ${this.kills} / ${this.targetKills}`,
      timeRemainingSec,
      statusText: `COFRES: ${intactVaults}/4 · TORRETA NV${this.turretLevel}${this.microSegmented ? ' · ZERO TRUST' : ''}`,
      statusColorHex: intactVaults >= 2 ? '#38E58C' : '#FF9C94',
    });

    if (this.kills >= this.targetKills) {
      this.finished = true;
      ctx.finish({
        passed: true,
        scoreBonus: intactVaults * 12 + this.turretLevel * 6,
        summaryMetric: `${this.kills} ameaças WannaCry/IA isoladas com ${intactVaults}/4 cofres protegidos (Zero Trust ativo)!`,
        diagnosticTag: 'CLEAN_CONTAINMENT',
      });
    } else if (intactVaults <= 0 || timeRemainingSec <= 0) {
      this.finished = true;
      ctx.finish({
        passed: false,
        scoreBonus: 0,
        summaryMetric:
          intactVaults <= 0
            ? 'Todos os 4 cofres foram criptografados (.WNCRY) por propagação lateral'
            : `Apenas ${this.kills}/${this.targetKills} ameaças isoladas no tempo`,
        diagnosticTag: intactVaults <= 0 ? 'LATERAL_ENCRYPTION' : 'SCALE_TIMEOUT',
      });
    }
  }

  private applyUpgrade(ctx: ArenaContext, slot: 1 | 2 | 3): void {
    this.upgradeCredits -= 1;
    ctx.sfx.playPowerup();
    ctx.flashScreen(0x38e58c, 0.16, 160);
    if (slot === 1) {
      this.turretLevel += 1;
      ctx.spawnPulseRing(640, 360, 120, 0xe8a849);
      ctx.spawnFloatingText(640, 324, `TORRETA EDR NV ${this.turretLevel}!`, '#E8A849');
      ctx.showConceptTicker('TORRETA EDR AUTÔNOMA ATIVA NO NÚCLEO ZERO TRUST!', '#E8A849');
    } else if (slot === 2) {
      this.microSegmented = true;
      for (const v of this.vaults) {
        if (!v.encrypted) ctx.spawnPulseRing(v.x, v.y, 95, 0x38e58c);
      }
      ctx.spawnFloatingText(640, 324, 'MICRO-SEGMENTAÇÃO ZERO TRUST!', '#38E58C');
      ctx.showConceptTicker('MICRO-SEGMENTAÇÃO ATIVA · PROPAGAÇÃO LATERAL CONTIDA!', '#38E58C');
    } else {
      // Restore ALL encrypted/damaged vaults via Immutable WORM Snapshot!
      for (const v of this.vaults) {
        v.encrypted = false;
        v.integrity = 100;
        ctx.spawnPulseRing(v.x, v.y, 95, 0x4fc3f7);
      }
      ctx.spawnFloatingText(640, 324, 'BACKUP WORM RESTAURADO!', '#4FC3F7');
      ctx.showConceptTicker('SNAPSHOT IMUTÁVEL (WORM) RESTAUROU OS COFRES SEM PAGAR RESGATE!', '#4FC3F7');
    }
  }

  private spawnBolt(scene: Phaser.Scene, x: number, y: number, angle: number, color: number): void {
    const sprite = scene.add.circle(x, y, 6, color, 1).setStrokeStyle(2, 0xffffff, 0.9).setDepth(21);
    this.bolts.push({ x, y, vx: Math.cos(angle) * 680, vy: Math.sin(angle) * 680, color, sprite });
  }

  private spawnThreat(scene: Phaser.Scene, kind: SocThreat['kind']): void {
    const intact = this.vaults.filter((v) => !v.encrypted);
    if (intact.length === 0) return;
    const target = intact[Math.floor(Math.random() * intact.length)];
    const fromLeft = target.x < 640;
    const x = fromLeft ? 105 : 1175;
    const y = target.y + (Math.random() * 140 - 70);

    const isDeepfake = kind === 'deepfake';
    const body = scene.add
      .rectangle(0, 0, 96, 30, isDeepfake ? 0x1e2532 : 0x381318, 0.95)
      .setStrokeStyle(2, isDeepfake ? 0xe8a849 : 0xe05a4f, 0.96);
    const label = scene.add
      .text(0, 0, isDeepfake ? 'EMAIL CEO ?' : 'WANNACRY', {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '10.5px',
        fontStyle: 'bold',
        color: isDeepfake ? '#E8A849' : '#FF9C94',
      })
      .setOrigin(0.5);
    const container = scene.add.container(x, y, [body, label]).setDepth(17);
    this.threats.push({
      kind,
      x,
      y,
      hp: kind === 'wannacry' ? 2 : 1,
      targetVaultId: target.id,
      revealed: !isDeepfake,
      container,
      body,
      label,
    });
  }

  private findNearestThreat(x: number, y: number): SocThreat | null {
    let best: SocThreat | null = null;
    let bestD = Infinity;
    for (const th of this.threats) {
      if (th.hp <= 0) continue;
      const d = Math.hypot(th.x - x, th.y - y);
      if (d < bestD) {
        bestD = d;
        best = th;
      }
    }
    return best;
  }

  private drawSocFx(): void {
    const g = this.fxGraphics;
    if (!g) return;
    g.clear();

    // Central Zero Trust Turret visual
    if (this.turretLevel > 0) {
      g.lineStyle(3, 0xe8a849, 0.92);
      g.strokeCircle(640, 360, 28 + this.turretLevel * 4);
      g.fillStyle(0xe8a849, 0.2);
      g.fillCircle(640, 360, 22);
    }

    // Vault integrity rings & Zero Trust Micro-Segmentation shields
    for (const v of this.vaults) {
      const color = v.encrypted ? 0xe05a4f : v.integrity < 60 ? 0xe8a849 : 0x38e58c;
      g.lineStyle(3, color, 0.9);
      g.strokeRoundedRect(v.x - 56, v.y - 48, 112, 96, 8);
      if (this.microSegmented && !v.encrypted) {
        g.lineStyle(2, 0x38e58c, 0.52);
        g.strokeCircle(v.x, v.y, 76);
      }
    }
  }

  destroy(): void {
    this.fxGraphics?.destroy();
    this.upgradeBanner?.destroy();
    for (const v of this.vaults) {
      v.label.destroy();
      v.hpText.destroy();
    }
    for (const th of this.threats) th.container.destroy();
    for (const b of this.bolts) b.sprite.destroy();
    this.vaults = [];
    this.threats = [];
    this.bolts = [];
  }
}
