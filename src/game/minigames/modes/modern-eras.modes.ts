import Phaser from 'phaser';
import { ArenaContext, ArenaMode } from '../arena-mode.interface';

// ============================================================================
// MÁQUINA 04 — ATAQUE: PACKET DEFENDER (ILOVEYOU & CODE RED, 1990–2010)
// ============================================================================

interface IncomingPacket {
  readonly lane: number;
  readonly isMalicious: boolean;
  readonly speed: number;
  x: number;
  readonly y: number;
  readonly container: Phaser.GameObjects.Container;
}

export class PacketDefenderMode implements ArenaMode {
  readonly title = 'PACKET DEFENDER — Tempestade ILOVEYOU & Code Red';
  readonly subtitle = 'MÁQUINA 04 · ATAQUE · TRIAGEM EM TEMPO REAL';
  readonly objectiveText =
    'Mova entre as 3 faixas e aperte ESPAÇO para colocar em QUARENTENA pacotes vermelhos (.TXT.vbs / default.ida) — DEIXE PASSAR pacotes verdes!';
  readonly controlsText = 'W / S ou ↑ / ↓: Trocar Faixa · ESPAÇO: Disparar Quarentena';
  readonly accentColor = 0xe8a849;
  readonly durationSec = 36;

  private readonly lanesY = [245, 395, 545];
  private currentLane = 1;
  private laneSwitchCooldown = 0;
  private fireCooldown = 0;
  private spawnTimer = 0.6;
  private packets: IncomingPacket[] = [];
  private blockedThreats = 0;
  private readonly targetThreats = 9;
  private serverHp = 4;
  private finished = false;

  create(ctx: ArenaContext): void {
    const { scene } = ctx;
    this.finished = false;
    this.packets = [];
    this.blockedThreats = 0;
    this.serverHp = 4;
    this.currentLane = 1;
    this.laneSwitchCooldown = 0;
    this.fireCooldown = 0;

    scene.add.image(0, 0, 'era01-bg-far').setOrigin(0, 0).setAlpha(0.35).setDepth(1);

    const g = scene.add.graphics().setDepth(4);
    for (const y of this.lanesY) {
      g.fillStyle(0x0d151e, 0.85);
      g.fillRect(180, y - 48, 1020, 96);
      g.lineStyle(1, 0x38e58c, 0.28);
      g.strokeRect(180, y - 48, 1020, 96);
    }

    // Corporate server line on the left
    g.fillStyle(0x163829, 0.88);
    g.fillRect(110, 185, 70, 420);
    g.lineStyle(2, 0x38e58c, 0.9);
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

    ctx.player.setPosition(240, this.lanesY[this.currentLane] + 28).setScale(1.65).setDepth(24);
    ctx.playerShadow.setPosition(240, this.lanesY[this.currentLane] + 32).setScale(0.8).setDepth(23);
  }

  update(ctx: ArenaContext, dtSec: number, timeRemainingSec: number): void {
    if (this.finished) {
      return;
    }

    this.laneSwitchCooldown = Math.max(0, this.laneSwitchCooldown - dtSec);
    this.fireCooldown = Math.max(0, this.fireCooldown - dtSec);

    if (this.laneSwitchCooldown <= 0) {
      if (ctx.input.up && this.currentLane > 0) {
        this.currentLane -= 1;
        this.laneSwitchCooldown = 0.16;
      } else if (ctx.input.down && this.currentLane < 2) {
        this.currentLane += 1;
        this.laneSwitchCooldown = 0.16;
      }
    }

    const targetY = this.lanesY[this.currentLane] + 28;
    const dy = (targetY - ctx.player.y) * 14;
    ctx.setPlayerMotion(0, dy, dtSec, new Phaser.Geom.Rectangle(240, 200, 1, 420));

    // Fire Quarantine beam down current lane
    if (ctx.input.actionPressed && this.fireCooldown <= 0) {
      this.fireCooldown = 0.25;
      const laneY = this.lanesY[this.currentLane];
      const beam = ctx.scene.add.rectangle(720, laneY, 920, 8, 0x38e58c, 0.85).setDepth(20);
      ctx.scene.tweens.add({
        targets: beam,
        alpha: 0,
        duration: 180,
        onComplete: () => beam.destroy(),
      });

      const lanePackets = this.packets
        .filter((p) => p.lane === this.currentLane && p.x > 220)
        .sort((a, b) => a.x - b.x);
      const hit = lanePackets[0];

      if (hit) {
        if (hit.isMalicious) {
          this.blockedThreats += 1;
          ctx.spawnBurst(hit.x, hit.y, 0x38e58c, 12);
          ctx.spawnFloatingText(hit.x, hit.y - 26, 'QUARENTENA OK!', '#38E58C');
        } else {
          this.serverHp -= 1;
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
      this.spawnTimer = 0.92;
      this.spawnPacket(ctx.scene);
    }

    const remaining: IncomingPacket[] = [];
    for (const pkt of this.packets) {
      pkt.x -= pkt.speed * dtSec;
      pkt.container.setPosition(pkt.x, pkt.y);

      if (pkt.x <= 190) {
        if (pkt.isMalicious) {
          this.serverHp -= 1;
          ctx.shakeCamera(0.008, 150);
          ctx.spawnBurst(185, pkt.y, 0xe05a4f, 12);
          ctx.spawnFloatingText(230, pkt.y - 20, 'INVASÃO NA LAN!', '#FF9C94');
        } else {
          ctx.spawnFloatingText(220, pkt.y - 20, 'TRÁFEGO LEGÍTIMO OK', '#38E58C');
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
        summaryMetric: '9 ameaças (ILOVEYOU .TXT.vbs, Code Red e Melissa) neutralizadas sem derrubar tráfego legítimo',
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
    const isMalicious = Math.random() < 0.64;
    const badLabels = ['LOVE.TXT.vbs', '/default.ida?', 'MACRO.doc'];
    const goodLabels = ['HTTPS TLS', 'ATA-2001.pdf', 'GET /index'];
    const labelText = isMalicious
      ? badLabels[Math.floor(Math.random() * badLabels.length)]
      : goodLabels[Math.floor(Math.random() * goodLabels.length)];
    const color = isMalicious ? 0xe05a4f : 0x38e58c;

    const bg = scene.add.rectangle(0, 0, 146, 40, 0x0b1219, 0.95).setStrokeStyle(2, color, 1);
    const txt = scene.add
      .text(0, 0, labelText, {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: isMalicious ? '#FF9C94' : '#38E58C',
      })
      .setOrigin(0.5);

    const y = this.lanesY[lane];
    const container = scene.add.container(1170, y, [bg, txt]).setDepth(16);
    this.packets.push({
      lane,
      isMalicious,
      speed: 225 + Math.random() * 75,
      x: 1170,
      y,
      container,
    });
  }

  destroy(): void {
    for (const pkt of this.packets) {
      pkt.container.destroy();
    }
    this.packets = [];
  }
}

// ============================================================================
// MÁQUINA 04 — DEFESA: FIREWALL PORTALS (PORTAS 135/445 & HEURÍSTICA)
// ============================================================================

interface PortGate {
  readonly id: string;
  readonly portLabel: string;
  readonly shouldBeClosed: boolean;
  readonly x: number;
  readonly y: number;
  closed: boolean;
  readonly box: Phaser.GameObjects.Rectangle;
  readonly stateLabel: Phaser.GameObjects.Text;
}

interface WormBot {
  readonly targetGate: PortGate;
  x: number;
  y: number;
  readonly sprite: Phaser.GameObjects.Rectangle;
}

export class FirewallPortalsMode implements ArenaMode {
  readonly title = 'FIREWALL PERIMETRAL — Bloqueio de Portas 135/445 & Heurística';
  readonly subtitle = 'MÁQUINA 04 · DEFESA · FIREWALL STATEFUL';
  readonly objectiveText =
    'Corra e aperte ESPAÇO para FECHAR (DENY) as portas 135 e 445, manter 443 e 53 ABERTAS, e ativar o Motor Heurístico no centro!';
  readonly controlsText = 'WASD / Setas: Correr entre Portais · ESPAÇO: Alternar DENY/ALLOW ou Ativar Heurística';
  readonly accentColor = 0x38e58c;
  readonly durationSec = 36;

  private gates: PortGate[] = [];
  private heuristicActive = false;
  private heuristicBox?: Phaser.GameObjects.Rectangle;
  private heuristicLabel?: Phaser.GameObjects.Text;
  private bots: WormBot[] = [];
  private spawnTimer = 0.8;
  private perimeterHp = 4;
  private holdTimer = 0;
  private finished = false;

  create(ctx: ArenaContext): void {
    const { scene } = ctx;
    this.finished = false;
    this.heuristicActive = false;
    this.bots = [];
    this.perimeterHp = 4;
    this.holdTimer = 0;

    scene.add.image(0, 0, 'era01-bg-far').setOrigin(0, 0).setAlpha(0.24).setDepth(1);

    const specs = [
      { id: 'tcp-135', portLabel: 'TCP 135 · RPC', shouldBeClosed: true, x: 260, y: 245, initialClosed: false },
      { id: 'tcp-445', portLabel: 'TCP 445 · SMB', shouldBeClosed: true, x: 1020, y: 245, initialClosed: false },
      { id: 'tcp-443', portLabel: 'TCP 443 · HTTPS', shouldBeClosed: false, x: 260, y: 545, initialClosed: true },
      { id: 'udp-53', portLabel: 'UDP 53 · DNS', shouldBeClosed: false, x: 1020, y: 545, initialClosed: false },
    ];

    this.gates = specs.map((spec) => {
      const box = scene.add.rectangle(spec.x, spec.y, 200, 92, 0x0d151e, 0.94).setDepth(8);
      scene.add
        .text(spec.x, spec.y - 16, spec.portLabel, {
          fontFamily: '"Cascadia Code", Consolas, monospace',
          fontSize: '13px',
          fontStyle: 'bold',
          color: '#EDF2F4',
        })
        .setOrigin(0.5)
        .setDepth(10);
      const stateLabel = scene.add
        .text(spec.x, spec.y + 14, '', {
          fontFamily: '"Cascadia Code", Consolas, monospace',
          fontSize: '12px',
          fontStyle: 'bold',
        })
        .setOrigin(0.5)
        .setDepth(10);

      const gate: PortGate = {
        id: spec.id,
        portLabel: spec.portLabel,
        shouldBeClosed: spec.shouldBeClosed,
        x: spec.x,
        y: spec.y,
        closed: spec.initialClosed,
        box,
        stateLabel,
      };
      this.refreshGateVisual(gate);
      return gate;
    });

    // Central Heuristic Engine console
    this.heuristicBox = scene.add
      .rectangle(640, 395, 220, 94, 0x0e161f, 0.94)
      .setStrokeStyle(2, 0xe8a849, 0.9)
      .setDepth(8);
    this.heuristicLabel = scene.add
      .text(640, 395, 'MOTOR HEURÍSTICO\n[DESATIVADO]', {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#E8A849',
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(10);

    ctx.player.setPosition(640, 520).setScale(1.5).setDepth(24);
    ctx.playerShadow.setPosition(640, 524).setScale(0.75).setDepth(23);
  }

  update(ctx: ArenaContext, dtSec: number, timeRemainingSec: number): void {
    if (this.finished) {
      return;
    }

    let vx = (ctx.input.right ? 1 : 0) - (ctx.input.left ? 1 : 0);
    let vy = (ctx.input.down ? 1 : 0) - (ctx.input.up ? 1 : 0);
    if (vx !== 0 && vy !== 0) {
      vx *= 0.7071;
      vy *= 0.7071;
    }
    ctx.setPlayerMotion(vx * 330, vy * 330, dtSec, new Phaser.Geom.Rectangle(140, 165, 1000, 445));

    if (ctx.input.actionPressed) {
      // Check heuristic core first
      if (Phaser.Math.Distance.Between(ctx.player.x, ctx.player.y - 12, 640, 395) <= 115) {
        this.heuristicActive = true;
        this.heuristicBox?.setStrokeStyle(2.5, 0x38e58c, 1).setFillStyle(0x143325, 0.95);
        this.heuristicLabel?.setText('MOTOR HEURÍSTICO\n[ATIVO · PROTEGIDO]').setColor('#38E58C');
        ctx.spawnPulseRing(640, 395, 130, 0x38e58c);
        ctx.spawnFloatingText(640, 335, 'HEURÍSTICA COMPORTAMENTAL ON!', '#38E58C');
      } else {
        const nearGate = this.gates.find(
          (g) => Phaser.Math.Distance.Between(ctx.player.x, ctx.player.y - 12, g.x, g.y) <= 115
        );
        if (nearGate) {
          nearGate.closed = !nearGate.closed;
          this.refreshGateVisual(nearGate);
          ctx.spawnPulseRing(nearGate.x, nearGate.y, 90, nearGate.closed ? 0xe05a4f : 0x38e58c);
          ctx.spawnFloatingText(
            nearGate.x,
            nearGate.y - 54,
            `${nearGate.portLabel}: ${nearGate.closed ? 'DENY' : 'ALLOW'}`,
            nearGate.closed === nearGate.shouldBeClosed ? '#38E58C' : '#E8A849'
          );
        }
      }
    }

    // Spawn Blaster/Sasser worms targeting open dangerous gates (135/445)
    this.spawnTimer -= dtSec;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = 1.65;
      const openDangerous = this.gates.filter((g) => g.shouldBeClosed && !g.closed);
      if (openDangerous.length > 0) {
        const targetGate = openDangerous[Math.floor(Math.random() * openDangerous.length)];
        const startX = targetGate.x < 640 ? 40 : 1240;
        const sprite = ctx.scene.add
          .rectangle(startX, targetGate.y, 22, 22, 0xe05a4f, 0.95)
          .setStrokeStyle(2, 0xffffff, 0.8)
          .setDepth(16);
        this.bots.push({ targetGate, x: startX, y: targetGate.y, sprite });
      }
    }

    const nextBots: WormBot[] = [];
    for (const bot of this.bots) {
      const dir = bot.targetGate.x > bot.x ? 1 : -1;
      bot.x += dir * 135 * dtSec;
      bot.sprite.setPosition(bot.x, bot.y);

      if (Math.abs(bot.x - bot.targetGate.x) <= 95) {
        if (bot.targetGate.closed) {
          ctx.spawnBurst(bot.x, bot.y, 0x38e58c, 8);
          ctx.spawnFloatingText(bot.x, bot.y - 24, 'BLOQUEADO PELO FIREWALL!', '#38E58C');
        } else {
          this.perimeterHp -= 1;
          ctx.shakeCamera(0.008, 140);
          ctx.spawnBurst(bot.x, bot.y, 0xe05a4f, 12);
          ctx.spawnFloatingText(bot.x, bot.y - 24, `WORM ENTROU NA ${bot.targetGate.portLabel}!`, '#FF9C94');
        }
        bot.sprite.destroy();
        continue;
      }
      nextBots.push(bot);
    }
    this.bots = nextBots;

    const correctGates = this.gates.filter((g) => g.closed === g.shouldBeClosed).length;
    const totalChecks = correctGates + (this.heuristicActive ? 1 : 0);

    if (totalChecks === 5) {
      this.holdTimer += dtSec;
    } else {
      this.holdTimer = 0;
    }

    ctx.updateHud({
      progressPercent: Math.round((totalChecks / 5) * 100),
      progressLabel: `POLÍTICA PERIMETRAL: ${totalChecks} / 5 CONFIGURAÇÕES CORRETAS`,
      timeRemainingSec,
      statusText: `INTEGRIDADE PERIMETRAL: ${this.perimeterHp}/4`,
      statusColorHex: totalChecks === 5 ? '#38E58C' : '#E8A849',
    });

    if (this.holdTimer >= 0.9) {
      this.finished = true;
      ctx.finish({
        passed: true,
        scoreBonus: this.perimeterHp * 8,
        summaryMetric: 'Portas 135/445 bloqueadas (DENY), 443/53 liberadas (ALLOW) e Heurística ativa',
      });
    } else if (this.perimeterHp <= 0 || timeRemainingSec <= 0) {
      this.finished = true;
      ctx.finish({
        passed: false,
        scoreBonus: 0,
        summaryMetric:
          this.perimeterHp <= 0
            ? 'Worms Blaster/Sasser invadiram pelas portas RPC/SMB expostas'
            : `Política incompleta (${totalChecks}/5 configurações aplicadas)`,
      });
    }
  }

  private refreshGateVisual(gate: PortGate): void {
    const color = gate.closed ? 0xe05a4f : 0x38e58c;
    gate.box.setStrokeStyle(2, color, 0.95);
    gate.stateLabel
      .setText(gate.closed ? 'DENY · BLOQUEADA' : 'ALLOW · ABERTA')
      .setColor(gate.closed ? '#FF9C94' : '#38E58C');
  }

  destroy(): void {
    for (const bot of this.bots) {
      bot.sprite.destroy();
    }
    this.bots = [];
  }
}

// ============================================================================
// MÁQUINA 05 — ATAQUE: RANSOMWARE.IO (WANNACRY & DEEPFAKE SURVIVAL, 2017+)
// ============================================================================

interface RansomEnemy {
  readonly isDeepfake: boolean;
  x: number;
  y: number;
  speed: number;
  readonly container: Phaser.GameObjects.Container;
}

export class RansomwareSurvivalMode implements ArenaMode {
  readonly title = 'RANSOMWARE.IO — Contenção WannaCry SMBv1 & Bots IA';
  readonly subtitle = 'MÁQUINA 05 · ATAQUE · SOBREVIVÊNCIA SOC EM TEMPO REAL';
  readonly objectiveText =
    'Neutralize 10 bots WannaCry/Deepfake com Pulso EDR (ESPAÇO) antes que criptografem os 4 Cofres de Dados!';
  readonly controlsText = 'WASD / Setas: Mover na Arena SOC · ESPAÇO: Pulso de Isolamento EDR';
  readonly accentColor = 0x38e58c;
  readonly durationSec = 36;

  private readonly vaults = [
    { name: 'FIN', x: 340, y: 265 },
    { name: 'PIX', x: 940, y: 265 },
    { name: 'LGPD', x: 340, y: 525 },
    { name: 'CLOUD', x: 940, y: 525 },
  ];

  private enemies: RansomEnemy[] = [];
  private spawnTimer = 0.5;
  private pulseCooldown = 0;
  private neutralized = 0;
  private readonly targetNeutralized = 10;
  private vaultHp = 4;
  private finished = false;

  create(ctx: ArenaContext): void {
    const { scene } = ctx;
    this.finished = false;
    this.enemies = [];
    this.neutralized = 0;
    this.vaultHp = 4;
    this.pulseCooldown = 0;

    scene.add.image(0, 0, 'era01-bg-far').setOrigin(0, 0).setAlpha(0.24).setDepth(1);

    for (const v of this.vaults) {
      scene.add
        .rectangle(v.x, v.y, 88, 62, 0x10212b, 0.92)
        .setStrokeStyle(2, 0x38e58c, 0.85)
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

    ctx.player.setPosition(640, 395).setScale(1.5).setDepth(24);
    ctx.playerShadow.setPosition(640, 399).setScale(0.75).setDepth(23);
  }

  update(ctx: ArenaContext, dtSec: number, timeRemainingSec: number): void {
    if (this.finished) {
      return;
    }

    this.pulseCooldown = Math.max(0, this.pulseCooldown - dtSec);
    let vx = (ctx.input.right ? 1 : 0) - (ctx.input.left ? 1 : 0);
    let vy = (ctx.input.down ? 1 : 0) - (ctx.input.up ? 1 : 0);
    if (vx !== 0 && vy !== 0) {
      vx *= 0.7071;
      vy *= 0.7071;
    }
    ctx.setPlayerMotion(vx * 335, vy * 335, dtSec, new Phaser.Geom.Rectangle(120, 155, 1040, 465));

    if (ctx.input.actionPressed && this.pulseCooldown <= 0) {
      this.pulseCooldown = 0.75;
      ctx.spawnPulseRing(ctx.player.x, ctx.player.y - 14, 145, 0x38e58c);
      this.enemies = this.enemies.filter((enemy) => {
        if (Phaser.Math.Distance.Between(ctx.player.x, ctx.player.y - 12, enemy.x, enemy.y) <= 150) {
          this.neutralized += 1;
          ctx.spawnBurst(enemy.x, enemy.y, 0x38e58c, 10);
          ctx.spawnFloatingText(
            enemy.x,
            enemy.y - 16,
            enemy.isDeepfake ? 'DEEPFAKE BLOQUEADO!' : 'EDR ISOLADO!',
            '#38E58C'
          );
          enemy.container.destroy();
          return false;
        }
        return true;
      });
    }

    this.spawnTimer -= dtSec;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = 1.05;
      this.spawnEnemy(ctx.scene);
    }

    const remaining: RansomEnemy[] = [];
    for (const enemy of this.enemies) {
      // Chase nearest vault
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
      statusText: `COFRES PROTEGIDOS: ${this.vaultHp}/4`,
      statusColorHex: this.vaultHp > 1 ? '#38E58C' : '#FF9C94',
    });

    if (this.neutralized >= this.targetNeutralized) {
      this.finished = true;
      ctx.finish({
        passed: true,
        scoreBonus: this.vaultHp * 8,
        summaryMetric: '10 bots WannaCry SMBv1 e Deepfake isolados via EDR sem perda dos cofres',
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

  private spawnEnemy(scene: Phaser.Scene): void {
    const isDeepfake = Math.random() < 0.35;
    const edge = Math.floor(Math.random() * 4);
    let x = 80;
    let y = 395;
    if (edge === 0) { x = 80; y = 170 + Math.random() * 420; }
    else if (edge === 1) { x = 1200; y = 170 + Math.random() * 420; }
    else if (edge === 2) { x = 160 + Math.random() * 960; y = 140; }
    else { x = 160 + Math.random() * 960; y = 650; }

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
    for (const enemy of this.enemies) {
      enemy.container.destroy();
    }
    this.enemies = [];
  }
}

// ============================================================================
// MÁQUINA 05 — DEFESA: ZERO TRUST PULSE (EDR + MFA FIDO2 + BACKUP WORM)
// ============================================================================

interface ZeroTrustPillar {
  readonly name: string;
  readonly x: number;
  readonly y: number;
  charge: number;
  readonly bar: Phaser.GameObjects.Rectangle;
  readonly ring: Phaser.GameObjects.Arc;
  readonly status: Phaser.GameObjects.Text;
}

interface PhishingOrb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  readonly sprite: Phaser.GameObjects.Arc;
}

export class ZeroTrustPulseMode implements ArenaMode {
  readonly title = 'ZERO TRUST PULSE — Ativação EDR, MFA FIDO2 & Backup WORM';
  readonly subtitle = 'MÁQUINA 05 · DEFESA · ARQUITETURA ZERO TRUST (NIST SP 800-207)';
  readonly objectiveText =
    'Aproxime-se de cada um dos 3 Pilares e SEGURE ESPAÇO para carregá-los a 100%, desviando das rajadas de Phishing IA!';
  readonly controlsText = 'WASD / Setas: Mover · Segurar ESPAÇO perto do Pilar: Carregar Defesa';
  readonly accentColor = 0x38e58c;
  readonly durationSec = 36;

  private pillars: ZeroTrustPillar[] = [];
  private orbs: PhishingOrb[] = [];
  private orbTimer = 0.8;
  private shieldHp = 4;
  private hitCooldown = 0;
  private finished = false;

  create(ctx: ArenaContext): void {
    const { scene } = ctx;
    this.finished = false;
    this.orbs = [];
    this.shieldHp = 4;
    this.hitCooldown = 0;

    scene.add.image(0, 0, 'era01-bg-far').setOrigin(0, 0).setAlpha(0.24).setDepth(1);

    const specs = [
      { name: '1. EDR ISOLATION', x: 280, y: 310 },
      { name: '2. MFA FIDO2', x: 640, y: 230 },
      { name: '3. BACKUP WORM', x: 1000, y: 310 },
    ];

    this.pillars = specs.map((spec) => {
      const ring = scene.add
        .circle(spec.x, spec.y, 58, 0x10202b, 0.8)
        .setStrokeStyle(2.5, 0xe8a849, 0.9)
        .setDepth(6);
      scene.add
        .text(spec.x, spec.y - 12, spec.name, {
          fontFamily: '"Cascadia Code", Consolas, monospace',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#EDF2F4',
          align: 'center',
        })
        .setOrigin(0.5)
        .setDepth(8);
      scene.add.rectangle(spec.x, spec.y + 14, 96, 8, 0x1d2b38, 1).setDepth(8);
      const bar = scene.add.rectangle(spec.x - 48, spec.y + 14, 2, 8, 0x38e58c, 1).setOrigin(0, 0.5).setDepth(9);
      const status = scene.add
        .text(spec.x, spec.y + 30, '0%', {
          fontFamily: '"Cascadia Code", Consolas, monospace',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#E8A849',
        })
        .setOrigin(0.5)
        .setDepth(9);

      return { name: spec.name, x: spec.x, y: spec.y, charge: 0, bar, ring, status };
    });

    ctx.player.setPosition(640, 520).setScale(1.5).setDepth(24);
    ctx.playerShadow.setPosition(640, 524).setScale(0.75).setDepth(23);
  }

  update(ctx: ArenaContext, dtSec: number, timeRemainingSec: number): void {
    if (this.finished) {
      return;
    }

    this.hitCooldown = Math.max(0, this.hitCooldown - dtSec);

    let vx = (ctx.input.right ? 1 : 0) - (ctx.input.left ? 1 : 0);
    let vy = (ctx.input.down ? 1 : 0) - (ctx.input.up ? 1 : 0);
    if (vx !== 0 && vy !== 0) {
      vx *= 0.7071;
      vy *= 0.7071;
    }
    ctx.setPlayerMotion(vx * 325, vy * 325, dtSec, new Phaser.Geom.Rectangle(140, 165, 1000, 445));

    // Charge nearby pillar while holding SPACE / E
    for (const pillar of this.pillars) {
      if (pillar.charge >= 100) {
        continue;
      }
      const near = Phaser.Math.Distance.Between(ctx.player.x, ctx.player.y - 12, pillar.x, pillar.y) <= 95;
      if (near && ctx.input.actionHeld) {
        pillar.charge = Math.min(100, pillar.charge + dtSec * 52);
        pillar.bar.width = Math.max(2, (pillar.charge / 100) * 96);
        pillar.status.setText(`${Math.round(pillar.charge)}%`);
        if (pillar.charge >= 100) {
          pillar.ring.setStrokeStyle(3, 0x38e58c, 1).setFillStyle(0x143828, 0.9);
          pillar.status.setText('ATIVO').setColor('#38E58C');
          ctx.spawnPulseRing(pillar.x, pillar.y, 120, 0x38e58c);
          ctx.spawnBurst(pillar.x, pillar.y, 0x38e58c, 14);
          ctx.spawnFloatingText(pillar.x, pillar.y - 54, `${pillar.name} ONLINE!`, '#38E58C');
        }
      }
    }

    // AI Phishing drone orbs sweep across the arena
    this.orbTimer -= dtSec;
    if (this.orbTimer <= 0) {
      this.orbTimer = 0.85;
      const fromLeft = Math.random() < 0.5;
      const startX = fromLeft ? 90 : 1190;
      const startY = 175 + Math.random() * 410;
      const angle = Math.atan2(ctx.player.y - 12 - startY, ctx.player.x - startX);
      const speed = 195 + Math.random() * 60;
      const sprite = ctx.scene.add
        .circle(startX, startY, 12, 0xe05a4f, 0.92)
        .setStrokeStyle(2, 0xffd166, 0.9)
        .setDepth(18);
      this.orbs.push({ x: startX, y: startY, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, sprite });
    }

    const nextOrbs: PhishingOrb[] = [];
    for (const orb of this.orbs) {
      orb.x += orb.vx * dtSec;
      orb.y += orb.vy * dtSec;
      orb.sprite.setPosition(orb.x, orb.y);

      if (
        this.hitCooldown <= 0 &&
        Phaser.Math.Distance.Between(ctx.player.x, ctx.player.y - 12, orb.x, orb.y) <= 34
      ) {
        this.shieldHp -= 1;
        this.hitCooldown = 1.0;
        ctx.shakeCamera(0.008, 150);
        ctx.spawnBurst(orb.x, orb.y, 0xe05a4f, 10);
        ctx.spawnFloatingText(ctx.player.x, ctx.player.y - 44, 'PHISHING IA ACERTOU!', '#FF9C94');
        orb.sprite.destroy();
        continue;
      }

      if (orb.x < 40 || orb.x > 1240 || orb.y < 120 || orb.y > 680) {
        orb.sprite.destroy();
        continue;
      }
      nextOrbs.push(orb);
    }
    this.orbs = nextOrbs;

    const avgProgress = Math.round(
      this.pillars.reduce((acc, p) => acc + p.charge, 0) / this.pillars.length
    );
    const activePillars = this.pillars.filter((p) => p.charge >= 100).length;

    ctx.updateHud({
      progressPercent: avgProgress,
      progressLabel: `PILARES ZERO TRUST: ${activePillars} / 3 (${avgProgress}%)`,
      timeRemainingSec,
      statusText: `ESCUDO ANALISTA: ${this.shieldHp}/4`,
      statusColorHex: this.shieldHp > 1 ? '#38E58C' : '#FF9C94',
    });

    if (activePillars === 3) {
      this.finished = true;
      ctx.finish({
        passed: true,
        scoreBonus: this.shieldHp * 8,
        summaryMetric: '3 pilares Zero Trust (EDR, MFA FIDO2 e Backup Imutável WORM) ativados sob ataque IA',
      });
    } else if (this.shieldHp <= 0 || timeRemainingSec <= 0) {
      this.finished = true;
      ctx.finish({
        passed: false,
        scoreBonus: 0,
        summaryMetric:
          this.shieldHp <= 0
            ? 'Rajadas de phishing automatizado derrubaram o escudo do analista'
            : `Apenas ${activePillars}/3 pilares Zero Trust ativados`,
      });
    }
  }

  destroy(): void {
    for (const orb of this.orbs) {
      orb.sprite.destroy();
    }
    this.orbs = [];
  }
}
