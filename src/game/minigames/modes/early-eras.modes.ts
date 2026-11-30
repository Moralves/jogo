import Phaser from 'phaser';
import { ArenaContext, ArenaMode } from '../arena-mode.interface';

// ============================================================================
// MÁQUINA 01 — ATAQUE: CORRIDA DOS ROTORES (ENIGMA, < 1950)
// ============================================================================

interface RotorStation {
  readonly index: number;
  readonly x: number;
  readonly targetCode: number;
  readonly revealChunk: string;
  phase: number;
  speed: number;
  locked: boolean;
  readonly needle: Phaser.GameObjects.Rectangle;
  readonly frame: Phaser.GameObjects.Rectangle;
  readonly badge: Phaser.GameObjects.Text;
}

export class EnigmaRotorRunMode implements ArenaMode {
  readonly title = 'INTERCEPTAÇÃO NO CANAL — Corrida dos Rotores (Enigma)';
  readonly subtitle = 'MÁQUINA 01 · ATAQUE · CRIPTOANÁLISE EM TEMPO REAL';
  readonly objectiveText =
    'Corra até cada Rotor e aperte ESPAÇO quando a agulha passar pela zona verde (frequência "E") para decifrar a mensagem!';
  readonly controlsText = 'A / D ou ← / →: Correr entre os 3 Rotores · ESPAÇO / E: Sintonizar Rotor';
  readonly accentColor = 0x38e58c;
  readonly durationSec = 38;

  private stations: RotorStation[] = [];
  private decodedBanner?: Phaser.GameObjects.Text;
  private interceptBar?: Phaser.GameObjects.Rectangle;
  private interceptProgress = 0;
  private misses = 0;
  private finished = false;
  private readonly floorY = 602;

  create(ctx: ArenaContext): void {
    const { scene } = ctx;
    this.finished = false;
    this.interceptProgress = 0;
    this.misses = 0;

    // Reuse museum gallery architecture!
    scene.add.image(0, 0, 'era01-bg-far').setOrigin(0, 0).setAlpha(0.75).setDepth(1);
    scene.add.image(0, 0, 'era01-bg-mid').setOrigin(0, 0).setAlpha(0.85).setDepth(2);

    // Live decoded message screen in the gallery
    scene.add
      .rectangle(640, 152, 620, 56, 0x0a1017, 0.92)
      .setStrokeStyle(1.5, 0x38e58c, 0.55)
      .setDepth(10);
    this.decodedBanner = scene.add
      .text(640, 152, 'CIFRADO:  UGGG  XJMZWE  JQLJRF', {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#E8A849',
      })
      .setOrigin(0.5)
      .setDepth(11);

    // Enemy intercept signal progress bar
    scene.add
      .text(640, 200, 'SINAL INTERCEPTADOR INIMIGO', {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '10px',
        color: '#FF9C94',
      })
      .setOrigin(0.5)
      .setDepth(10);
    scene.add.rectangle(640, 218, 420, 10, 0x1c2530, 0.9).setDepth(10);
    this.interceptBar = scene.add.rectangle(430, 218, 2, 10, 0xe05a4f, 1).setOrigin(0, 0.5).setDepth(11);

    const configs = [
      { x: 300, code: 3, speed: 2.3, chunk: 'REDE' },
      { x: 640, code: 5, speed: 2.8, chunk: 'SEGURA' },
      { x: 980, code: 2, speed: 3.3, chunk: 'ENIGMA' },
    ];

    this.stations = configs.map((cfg, idx) => {
      scene.add
        .image(cfg.x, this.floorY + 2, 'exhibit-arpanet')
        .setOrigin(0.5, 0.97)
        .setScale(0.75)
        .setDepth(8);

      const frame = scene.add
        .rectangle(cfg.x, 340, 190, 62, 0x0b1219, 0.94)
        .setStrokeStyle(2, 0xe8a849, 0.85)
        .setDepth(12);

      // Green "E" frequency target zone in center
      scene.add.rectangle(cfg.x, 345, 52, 18, 0x38e58c, 0.35).setStrokeStyle(1, 0x38e58c, 0.9).setDepth(13);
      scene.add.rectangle(cfg.x, 345, 160, 4, 0x2a3947, 1).setDepth(12);

      const needle = scene.add.rectangle(cfg.x, 345, 8, 28, 0xedf2f4, 1).setDepth(14);
      const badge = scene.add
        .text(cfg.x, 319, `ROTOR 0${idx + 1} · FREQ "E"`, {
          fontFamily: '"Cascadia Code", Consolas, monospace',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#E8A849',
        })
        .setOrigin(0.5)
        .setDepth(14);

      return {
        index: idx,
        x: cfg.x,
        targetCode: cfg.code,
        revealChunk: cfg.chunk,
        phase: idx * 1.6,
        speed: cfg.speed,
        locked: false,
        needle,
        frame,
        badge,
      };
    });

    ctx.player.setPosition(160, this.floorY).setScale(2.15).setDepth(24);
    ctx.playerShadow.setPosition(160, this.floorY + 2).setScale(1).setDepth(23);
  }

  update(ctx: ArenaContext, dtSec: number, timeRemainingSec: number): void {
    if (this.finished) {
      return;
    }

    const vx = ((ctx.input.right ? 1 : 0) - (ctx.input.left ? 1 : 0)) * 340;
    const walkBounds = new Phaser.Geom.Rectangle(110, this.floorY, 1060, 1);
    ctx.setPlayerMotion(vx, 0, dtSec, walkBounds);

    let lockedCount = 0;
    let nearestStation: RotorStation | null = null;
    for (const st of this.stations) {
      if (st.locked) {
        lockedCount += 1;
        continue;
      }
      st.phase += dtSec * st.speed;
      const offsetX = Math.sin(st.phase) * 74;
      st.needle.x = st.x + offsetX;
      const inZone = Math.abs(offsetX) <= 28;
      st.needle.setFillStyle(inZone ? 0x38e58c : 0xedf2f4);

      if (Math.abs(ctx.player.x - st.x) <= 95) {
        nearestStation = st;
      }
    }

    if (ctx.input.actionPressed && nearestStation && !nearestStation.locked) {
      const offsetX = Math.abs(nearestStation.needle.x - nearestStation.x);
      if (offsetX <= 30) {
        nearestStation.locked = true;
        nearestStation.needle.x = nearestStation.x;
        nearestStation.needle.setFillStyle(0x38e58c);
        nearestStation.frame.setStrokeStyle(2, 0x38e58c, 1);
        nearestStation.badge.setText(`ROTOR 0${nearestStation.index + 1} · TRAVADO [${nearestStation.targetCode}]`).setColor('#38E58C');
        ctx.spawnPulseRing(nearestStation.x, 345, 90, 0x38e58c);
        ctx.spawnBurst(nearestStation.x, 345, 0x38e58c, 12);
        ctx.spawnFloatingText(nearestStation.x, 295, `ALINHADO! (${nearestStation.revealChunk})`, '#38E58C');
        this.updateDecodedBanner();
      } else {
        this.misses += 1;
        this.interceptProgress = Math.min(1, this.interceptProgress + 0.09);
        ctx.shakeCamera(0.005, 110);
        ctx.spawnFloatingText(nearestStation.x, 295, 'FORA DE FREQUÊNCIA!', '#FF9C94');
      }
    }

    this.interceptProgress = Math.min(1, this.interceptProgress + dtSec / this.durationSec);
    if (this.interceptBar) {
      this.interceptBar.width = Math.max(4, this.interceptProgress * 420);
    }

    const totalLocked = this.stations.filter((s) => s.locked).length;
    ctx.updateHud({
      progressPercent: Math.round((totalLocked / 3) * 100),
      progressLabel: `ROTORES ALINHADOS: ${totalLocked} / 3`,
      timeRemainingSec,
      statusText: nearestStation ? 'PERTO DO ROTOR — APERTE ESPAÇO NA ZONA VERDE!' : 'CORRA ATÉ UM ROTOR ATIVO',
      statusColorHex: nearestStation ? '#38E58C' : '#E8A849',
    });

    if (totalLocked === 3) {
      this.finished = true;
      ctx.finish({
        passed: true,
        scoreBonus: Math.max(0, 30 - this.misses * 5),
        summaryMetric: '3 rotores (3-5-2) sintonizados revelando "REDE SEGURA ENIGMA"',
      });
    } else if (timeRemainingSec <= 0 || this.interceptProgress >= 1) {
      this.finished = true;
      ctx.finish({
        passed: false,
        scoreBonus: 0,
        summaryMetric: `Apenas ${totalLocked}/3 rotores alinhados antes da interceptação inimiga`,
      });
    }
  }

  private updateDecodedBanner(): void {
    const words = this.stations.map((s) => (s.locked ? s.revealChunk : '█████')).join('  ');
    this.decodedBanner?.setText(`DECIFRADO:  ${words}`).setColor('#38E58C');
  }

  destroy(): void {
    this.stations = [];
  }
}

// ============================================================================
// MÁQUINA 01 — DEFESA: ONE-TIME PAD SHIELD (CHAVE ALEATÓRIA XOR, 1949)
// ============================================================================

interface FallingKeyPacket {
  readonly isOtpSafe: boolean;
  readonly speed: number;
  readonly container: Phaser.GameObjects.Container;
  x: number;
  y: number;
}

export class OtpBitStreamMode implements ArenaMode {
  readonly title = 'PROTOCOLO ONE-TIME PAD — Escudo XOR de Shannon';
  readonly subtitle = 'MÁQUINA 01 · DEFESA · SIGILO PERFEITO (1949)';
  readonly objectiveText =
    'Colete 8 chaves ALEATÓRIAS ÚNICAS (verdes) e desvie ou destrua (ESPAÇO) chaves REUTILIZADAS (vermelhas)!';
  readonly controlsText = 'A / D ou ← / →: Mover · ESPAÇO: Pulso de Descarte contra chaves reutilizadas';
  readonly accentColor = 0x38e58c;
  readonly durationSec = 36;

  private packets: FallingKeyPacket[] = [];
  private spawnTimer = 0.4;
  private collectedOtp = 0;
  private readonly targetOtp = 8;
  private integrity = 3;
  private pulseCooldown = 0;
  private finished = false;
  private readonly floorY = 602;

  create(ctx: ArenaContext): void {
    const { scene } = ctx;
    this.finished = false;
    this.packets = [];
    this.collectedOtp = 0;
    this.integrity = 3;
    this.pulseCooldown = 0;

    scene.add.image(0, 0, 'era01-bg-far').setOrigin(0, 0).setAlpha(0.7).setDepth(1);
    scene.add.image(0, 0, 'era01-bg-mid').setOrigin(0, 0).setAlpha(0.8).setDepth(2);

    ctx.player.setPosition(640, this.floorY).setScale(2.15).setDepth(24);
    ctx.playerShadow.setPosition(640, this.floorY + 2).setScale(1).setDepth(23);
  }

  update(ctx: ArenaContext, dtSec: number, timeRemainingSec: number): void {
    if (this.finished) {
      return;
    }

    this.pulseCooldown = Math.max(0, this.pulseCooldown - dtSec);
    const vx = ((ctx.input.right ? 1 : 0) - (ctx.input.left ? 1 : 0)) * 410;
    ctx.setPlayerMotion(vx, 0, dtSec, new Phaser.Geom.Rectangle(110, this.floorY, 1060, 1));

    // Action pulse destroys nearby reused red keys!
    if (ctx.input.actionPressed && this.pulseCooldown <= 0) {
      this.pulseCooldown = 1.1;
      ctx.spawnPulseRing(ctx.player.x, ctx.player.y - 60, 145, 0x38e58c);
      this.packets = this.packets.filter((pkt) => {
        if (!pkt.isOtpSafe && Phaser.Math.Distance.Between(ctx.player.x, ctx.player.y - 60, pkt.x, pkt.y) <= 155) {
          ctx.spawnBurst(pkt.x, pkt.y, 0xe8a849, 8);
          ctx.spawnFloatingText(pkt.x, pkt.y, 'CHAVE REUSADA DESCARTADA!', '#38E58C');
          pkt.container.destroy();
          return false;
        }
        return true;
      });
    }

    this.spawnTimer -= dtSec;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = 0.62;
      this.spawnPacket(ctx.scene);
    }

    const remaining: FallingKeyPacket[] = [];
    for (const pkt of this.packets) {
      pkt.y += pkt.speed * dtSec;
      pkt.container.setPosition(pkt.x, pkt.y);

      const hitPlayer =
        Math.abs(pkt.x - ctx.player.x) <= 56 &&
        pkt.y >= this.floorY - 125 &&
        pkt.y <= this.floorY + 10;

      if (hitPlayer) {
        if (pkt.isOtpSafe) {
          this.collectedOtp += 1;
          ctx.spawnBurst(pkt.x, pkt.y, 0x38e58c, 10);
          ctx.spawnFloatingText(pkt.x, pkt.y - 20, '+OTP XOR ÚNICO', '#38E58C');
        } else {
          this.integrity -= 1;
          ctx.shakeCamera(0.008, 150);
          ctx.spawnBurst(pkt.x, pkt.y, 0xe05a4f, 12);
          ctx.spawnFloatingText(pkt.x, pkt.y - 20, 'CHAVE REUTILIZADA! VAZAMENTO!', '#FF9C94');
        }
        pkt.container.destroy();
        continue;
      }

      if (pkt.y > 670) {
        pkt.container.destroy();
        continue;
      }
      remaining.push(pkt);
    }
    this.packets = remaining;

    ctx.updateHud({
      progressPercent: Math.round((this.collectedOtp / this.targetOtp) * 100),
      progressLabel: `CHAVES OTP ÚNICAS: ${this.collectedOtp} / ${this.targetOtp}`,
      timeRemainingSec,
      statusText: `SIGILO INTEGRIDADE: ${this.integrity}/3`,
      statusColorHex: this.integrity > 1 ? '#38E58C' : '#FF9C94',
    });

    if (this.collectedOtp >= this.targetOtp) {
      this.finished = true;
      ctx.finish({
        passed: true,
        scoreBonus: this.integrity * 10,
        summaryMetric: '8 chaves aleatórias únicas aplicadas via XOR sem reutilização',
      });
    } else if (this.integrity <= 0 || timeRemainingSec <= 0) {
      this.finished = true;
      ctx.finish({
        passed: false,
        scoreBonus: 0,
        summaryMetric:
          this.integrity <= 0
            ? 'Chaves reutilizadas comprometeram o sigilo perfeito (ataque de dois tempos)'
            : `Apenas ${this.collectedOtp}/${this.targetOtp} chaves OTP coletadas no ciclo`,
      });
    }
  }

  private spawnPacket(scene: Phaser.Scene): void {
    const isOtpSafe = Math.random() < 0.56;
    const x = 150 + Math.random() * 980;
    const y = 118;
    const color = isOtpSafe ? 0x38e58c : 0xe05a4f;
    const bg = scene.add
      .rectangle(0, 0, 114, 34, 0x0b1219, 0.94)
      .setStrokeStyle(2, color, 0.95);
    const txt = scene.add
      .text(0, 0, isOtpSafe ? 'OTP 101101' : 'REUSO 1011', {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: isOtpSafe ? '#38E58C' : '#FF9C94',
      })
      .setOrigin(0.5);

    const container = scene.add.container(x, y, [bg, txt]).setDepth(18);
    this.packets.push({
      isOtpSafe,
      speed: 195 + Math.random() * 95,
      container,
      x,
      y,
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
// MÁQUINA 02 — DEFESA: MULTICS PROTECTION RINGS (ORBITAL GUARDIAN, 1965)
// ============================================================================

interface RingIntruder {
  readonly isAuthorizedAcl: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  readonly container: Phaser.GameObjects.Container;
}

export class MulticsRingsMode implements ArenaMode {
  readonly title = 'MULTICS PROTECTION RINGS — Guardião do Ring 0';
  readonly subtitle = 'MÁQUINA 02 · DEFESA · ANÉIS DE PRIVILÉGIO & ACL';
  readonly objectiveText =
    'Defenda o Núcleo RING 0! Aperte ESPAÇO perto de bots vermelhos (RING 3) para bloqueá-los e colete 6 selos ACL verdes.';
  readonly controlsText = 'WASD / Setas: Patrulhar os Anéis · ESPAÇO: Pulso ACL (bloqueia invasores)';
  readonly accentColor = 0x38e58c;
  readonly durationSec = 36;

  private readonly centerX = 640;
  private readonly centerY = 395;
  private entities: RingIntruder[] = [];
  private spawnTimer = 0.5;
  private aclCollected = 0;
  private readonly targetAcl = 6;
  private ring0Hp = 3;
  private pulseCooldown = 0;
  private finished = false;

  create(ctx: ArenaContext): void {
    const { scene } = ctx;
    this.finished = false;
    this.entities = [];
    this.aclCollected = 0;
    this.ring0Hp = 3;
    this.pulseCooldown = 0;

    scene.add.image(0, 0, 'era01-bg-far').setOrigin(0, 0).setAlpha(0.24).setDepth(1);

    const g = scene.add.graphics().setDepth(4);
    const rings = [
      { r: 235, color: 0x334759, label: 'RING 3 · USER' },
      { r: 175, color: 0x45657d, label: 'RING 2 · LIBS' },
      { r: 115, color: 0xe8a849, label: 'RING 1 · ACL / FS' },
      { r: 58, color: 0x38e58c, label: 'RING 0\nKERNEL' },
    ];

    for (const ring of rings) {
      g.fillStyle(ring.color, ring.r === 58 ? 0.25 : 0.08);
      g.fillCircle(this.centerX, this.centerY, ring.r);
      g.lineStyle(2, ring.color, 0.72);
      g.strokeCircle(this.centerX, this.centerY, ring.r);

      scene.add
        .text(this.centerX, this.centerY - (ring.r === 58 ? 0 : ring.r - 14), ring.label, {
          fontFamily: '"Cascadia Code", Consolas, monospace',
          fontSize: ring.r === 58 ? '11px' : '10px',
          fontStyle: 'bold',
          color: ring.r === 58 ? '#38E58C' : '#A9BAC6',
          align: 'center',
        })
        .setOrigin(0.5)
        .setDepth(6);
    }

    ctx.player.setPosition(this.centerX - 150, this.centerY).setScale(1.5).setDepth(24);
    ctx.playerShadow.setPosition(this.centerX - 150, this.centerY + 4).setScale(0.75).setDepth(23);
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
    ctx.setPlayerMotion(vx * 300, vy * 300, dtSec, new Phaser.Geom.Rectangle(180, 150, 920, 490));

    if (ctx.input.actionPressed && this.pulseCooldown <= 0) {
      this.pulseCooldown = 0.9;
      ctx.spawnPulseRing(ctx.player.x, ctx.player.y - 14, 125, 0x38e58c);
      this.entities = this.entities.filter((ent) => {
        if (!ent.isAuthorizedAcl && Phaser.Math.Distance.Between(ctx.player.x, ctx.player.y - 12, ent.x, ent.y) <= 135) {
          ctx.spawnBurst(ent.x, ent.y, 0x38e58c, 10);
          ctx.spawnFloatingText(ent.x, ent.y - 16, 'PRIVILÉGIO NEGADO!', '#38E58C');
          ent.container.destroy();
          return false;
        }
        return true;
      });
    }

    this.spawnTimer -= dtSec;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = 0.9;
      this.spawnEntity(ctx.scene);
    }

    const next: RingIntruder[] = [];
    for (const ent of this.entities) {
      ent.x += ent.vx * dtSec;
      ent.y += ent.vy * dtSec;
      ent.container.setPosition(ent.x, ent.y);

      const distToPlayer = Phaser.Math.Distance.Between(ctx.player.x, ctx.player.y - 12, ent.x, ent.y);
      if (ent.isAuthorizedAcl && distToPlayer <= 44) {
        this.aclCollected += 1;
        ctx.spawnBurst(ent.x, ent.y, 0x38e58c, 10);
        ctx.spawnFloatingText(ent.x, ent.y - 16, '+SELO ACL VERIFICADO', '#38E58C');
        ent.container.destroy();
        continue;
      }

      const distToCenter = Phaser.Math.Distance.Between(this.centerX, this.centerY, ent.x, ent.y);
      if (distToCenter <= 56) {
        if (!ent.isAuthorizedAcl) {
          this.ring0Hp -= 1;
          ctx.shakeCamera(0.009, 160);
          ctx.spawnBurst(this.centerX, this.centerY, 0xe05a4f, 14);
          ctx.spawnFloatingText(this.centerX, this.centerY - 40, 'RING 0 VIOLADO!', '#FF9C94');
        }
        ent.container.destroy();
        continue;
      }

      next.push(ent);
    }
    this.entities = next;

    ctx.updateHud({
      progressPercent: Math.round((this.aclCollected / this.targetAcl) * 100),
      progressLabel: `SELOS ACL ATIVADOS: ${this.aclCollected} / ${this.targetAcl}`,
      timeRemainingSec,
      statusText: `INTEGRIDADE RING 0: ${this.ring0Hp}/3`,
      statusColorHex: this.ring0Hp > 1 ? '#38E58C' : '#FF9C94',
    });

    if (this.aclCollected >= this.targetAcl) {
      this.finished = true;
      ctx.finish({
        passed: true,
        scoreBonus: this.ring0Hp * 10,
        summaryMetric: '4 Protection Rings blindados e 6 políticas de Menor Privilégio ACL aplicadas',
      });
    } else if (this.ring0Hp <= 0 || timeRemainingSec <= 0) {
      this.finished = true;
      ctx.finish({
        passed: false,
        scoreBonus: 0,
        summaryMetric:
          this.ring0Hp <= 0
            ? 'Processos de Ring 3 violaram o Núcleo Supervisor Ring 0'
            : `Apenas ${this.aclCollected}/${this.targetAcl} selos ACL aplicados no ciclo`,
      });
    }
  }

  private spawnEntity(scene: Phaser.Scene): void {
    const isAuthorizedAcl = Math.random() < 0.42;
    const angle = Math.random() * Math.PI * 2;
    const radius = 320;
    const x = this.centerX + Math.cos(angle) * radius;
    const y = this.centerY + Math.sin(angle) * radius;
    const speed = isAuthorizedAcl ? 88 : 112 + Math.random() * 35;
    const vx = -Math.cos(angle) * speed;
    const vy = -Math.sin(angle) * speed;

    const color = isAuthorizedAcl ? 0x38e58c : 0xe05a4f;
    const shape = scene.add.rectangle(0, 0, 26, 26, color, 0.92).setStrokeStyle(2, 0xffffff, 0.7);
    const label = scene.add
      .text(0, -21, isAuthorizedAcl ? 'ACL' : 'USER_R3', {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: isAuthorizedAcl ? '#38E58C' : '#FF9C94',
      })
      .setOrigin(0.5);

    const container = scene.add.container(x, y, [shape, label]).setDepth(18);
    this.entities.push({ isAuthorizedAcl, x, y, vx, vy, container });
  }

  destroy(): void {
    for (const ent of this.entities) {
      ent.container.destroy();
    }
    this.entities = [];
  }
}

// ============================================================================
// MÁQUINA 03 — ATAQUE: WORM.IO — CONTENÇÃO DO MORRIS WORM NA ARPANET (1988)
// ============================================================================

interface ArpanetNodeObj {
  readonly id: string;
  readonly name: string;
  readonly x: number;
  readonly y: number;
  state: 'clean' | 'infected' | 'patched';
  readonly circle: Phaser.GameObjects.Arc;
  readonly statusText: Phaser.GameObjects.Text;
}

export class ArpanetWormMode implements ArenaMode {
  readonly title = 'WORM.IO — Contenção do Morris Worm na ARPANET (1988)';
  readonly subtitle = 'MÁQUINA 03 · ATAQUE · CONTENÇÃO DE REDE EM TEMPO REAL';
  readonly objectiveText =
    'Corra pelos 8 nós da ARPANET e aperte ESPAÇO nos servidores vermelhos para aplicar patch (fingerd/sendmail) e blindar 6 nós!';
  readonly controlsText = 'WASD / Setas: Correr pela ARPANET · ESPAÇO / E: Purgar & Blindar Nó';
  readonly accentColor = 0xe05a4f;
  readonly durationSec = 36;

  private nodes: ArpanetNodeObj[] = [];
  private spreadTimer = 3.2;
  private finished = false;

  create(ctx: ArenaContext): void {
    const { scene } = ctx;
    this.finished = false;
    this.spreadTimer = 3.0;

    scene.add.image(0, 0, 'era01-bg-far').setOrigin(0, 0).setAlpha(0.24).setDepth(1);

    const specs: { id: string; name: string; x: number; y: number; infected?: boolean }[] = [
      { id: 'ucla', name: 'UCLA', x: 220, y: 260 },
      { id: 'sri', name: 'SRI', x: 480, y: 210 },
      { id: 'cornell', name: 'CORNELL', x: 790, y: 220, infected: true },
      { id: 'mit', name: 'MIT', x: 1050, y: 270, infected: true },
      { id: 'ucb', name: 'BERKELEY', x: 250, y: 530, infected: true },
      { id: 'cmu', name: 'CMU-CERT', x: 520, y: 550 },
      { id: 'harvard', name: 'HARVARD', x: 810, y: 540 },
      { id: 'rand', name: 'RAND', x: 1040, y: 500 },
    ];

    // Draw ARPANET fiber links
    const links = scene.add.graphics().setDepth(4);
    links.lineStyle(2, 0x38e58c, 0.28);
    const pairs = [
      [0, 1], [1, 2], [2, 3], [0, 4], [4, 5], [5, 6], [6, 7], [1, 5], [2, 6], [3, 7], [1, 4],
    ];
    for (const [a, b] of pairs) {
      links.lineBetween(specs[a].x, specs[a].y, specs[b].x, specs[b].y);
    }

    this.nodes = specs.map((spec) => {
      const state = spec.infected ? 'infected' : 'clean';
      const color = state === 'infected' ? 0xe05a4f : 0x52697d;
      const circle = scene.add
        .circle(spec.x, spec.y, 38, color, 0.28)
        .setStrokeStyle(3, color, 0.95)
        .setDepth(8);

      scene.add
        .text(spec.x, spec.y - 8, spec.name, {
          fontFamily: '"Cascadia Code", Consolas, monospace',
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#EDF2F4',
        })
        .setOrigin(0.5)
        .setDepth(10);

      const statusText = scene.add
        .text(spec.x, spec.y + 10, state === 'infected' ? 'WORM ATIVO' : 'EXPOSTO', {
          fontFamily: '"Cascadia Code", Consolas, monospace',
          fontSize: '9px',
          fontStyle: 'bold',
          color: state === 'infected' ? '#FF9C94' : '#A9BAC6',
        })
        .setOrigin(0.5)
        .setDepth(10);

      return { id: spec.id, name: spec.name, x: spec.x, y: spec.y, state, circle, statusText };
    });

    ctx.player.setPosition(640, 385).setScale(1.5).setDepth(24);
    ctx.playerShadow.setPosition(640, 389).setScale(0.75).setDepth(23);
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
    ctx.setPlayerMotion(vx * 320, vy * 320, dtSec, new Phaser.Geom.Rectangle(140, 165, 1000, 440));

    // Patch nearest node when pressing SPACE / E
    if (ctx.input.actionPressed) {
      const target = this.nodes.find(
        (n) => n.state !== 'patched' && Phaser.Math.Distance.Between(ctx.player.x, ctx.player.y - 12, n.x, n.y) <= 78
      );
      if (target) {
        target.state = 'patched';
        target.circle.setFillStyle(0x38e58c, 0.3).setStrokeStyle(3, 0x38e58c, 1);
        target.statusText.setText('BLINDADO').setColor('#38E58C');
        ctx.spawnPulseRing(target.x, target.y, 75, 0x38e58c);
        ctx.spawnBurst(target.x, target.y, 0x38e58c, 12);
        ctx.spawnFloatingText(target.x, target.y - 44, `${target.name} PATCHED!`, '#38E58C');
      }
    }

    // Worm spreads periodically from infected nodes to clean unpatched nodes
    this.spreadTimer -= dtSec;
    if (this.spreadTimer <= 0) {
      this.spreadTimer = 3.1;
      const hasInfected = this.nodes.some((n) => n.state === 'infected');
      const cleanNodes = this.nodes.filter((n) => n.state === 'clean');
      if (hasInfected && cleanNodes.length > 0) {
        const victim = cleanNodes[Math.floor(Math.random() * cleanNodes.length)];
        victim.state = 'infected';
        victim.circle.setFillStyle(0xe05a4f, 0.32).setStrokeStyle(3, 0xe05a4f, 1);
        victim.statusText.setText('WORM ATIVO').setColor('#FF9C94');
        ctx.spawnPulseRing(victim.x, victim.y, 65, 0xe05a4f);
        ctx.spawnFloatingText(victim.x, victim.y - 42, `WORM EM ${victim.name}!`, '#FF9C94');
      }
    }

    const patchedCount = this.nodes.filter((n) => n.state === 'patched').length;
    const infectedCount = this.nodes.filter((n) => n.state === 'infected').length;

    ctx.updateHud({
      progressPercent: Math.round((patchedCount / 6) * 100),
      progressLabel: `NÓS BLINDADOS: ${patchedCount} / 6  (INFECTADOS: ${infectedCount})`,
      timeRemainingSec,
      statusText: infectedCount === 0 ? 'WORM NEUTRALIZADO!' : 'MORRIS WORM SE PROPAGANDO',
      statusColorHex: infectedCount <= 2 ? '#38E58C' : '#FF9C94',
    });

    if (patchedCount >= 6 || (infectedCount === 0 && patchedCount >= 3)) {
      this.finished = true;
      ctx.finish({
        passed: true,
        scoreBonus: Math.max(0, (8 - infectedCount) * 4),
        summaryMetric: `${patchedCount} nós da ARPANET blindados contra fingerd/sendmail DEBUG`,
      });
    } else if (infectedCount >= 7 || timeRemainingSec <= 0) {
      this.finished = true;
      ctx.finish({
        passed: false,
        scoreBonus: 0,
        summaryMetric: `Morris Worm sobrecarregou ${infectedCount} nós da ARPANET`,
      });
    }
  }

  destroy(): void {
    this.nodes = [];
  }
}

// ============================================================================
// MÁQUINA 03 — DEFESA: REAPER HEX HUNT (CAÇA AO VÍRUS BRAIN, 1986)
// ============================================================================

interface BrainSectorCell {
  readonly offset: string;
  readonly x: number;
  readonly y: number;
  infected: boolean;
  readonly rect: Phaser.GameObjects.Rectangle;
  readonly label: Phaser.GameObjects.Text;
}

export class BrainHexHuntMode implements ArenaMode {
  readonly title = 'REAPER HEX HUNT — Caça ao Vírus Brain (Setor 0 / 512B)';
  readonly subtitle = 'MÁQUINA 03 · DEFESA · ANTIVÍRUS REAPER & BOOT SECTOR';
  readonly objectiveText =
    'Corra sobre os blocos vermelhos "(c) Brain" no Setor 0 e aperte ESPAÇO para limpá-los até purgar 8 infecções!';
  readonly controlsText = 'WASD / Setas: Mover Scanner Reaper · ESPAÇO: Purgar "(c) Brain"';
  readonly accentColor = 0x38e58c;
  readonly durationSec = 36;

  private cells: BrainSectorCell[] = [];
  private purged = 0;
  private readonly targetPurged = 8;
  private infectTimer = 1.8;
  private finished = false;

  create(ctx: ArenaContext): void {
    const { scene } = ctx;
    this.finished = false;
    this.purged = 0;
    this.infectTimer = 1.6;

    scene.add.image(0, 0, 'era01-bg-far').setOrigin(0, 0).setAlpha(0.22).setDepth(1);

    const cols = 4;
    const rows = 3;
    const cellW = 210;
    const cellH = 122;
    const startX = 220;
    const startY = 175;
    this.cells = [];

    let idx = 0;
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const x = startX + c * (cellW + 18) + cellW / 2;
        const y = startY + r * (cellH + 18) + cellH / 2;
        const offset = `0x${(idx * 32).toString(16).toUpperCase().padStart(4, '0')}`;
        const rect = scene.add
          .rectangle(x, y, cellW, cellH, 0x101a24, 0.92)
          .setStrokeStyle(2, 0x2a3b4c, 0.85)
          .setDepth(6);
        const label = scene.add
          .text(x, y, `${offset}\nSETOR LIMPO`, {
            fontFamily: '"Cascadia Code", Consolas, monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#7D95A8',
            align: 'center',
          })
          .setOrigin(0.5)
          .setDepth(8);

        this.cells.push({ offset, x, y, infected: false, rect, label });
        idx += 1;
      }
    }

    // Seed 3 initial Brain infections
    this.infectCell(this.cells[0]);
    this.infectCell(this.cells[5]);
    this.infectCell(this.cells[10]);

    ctx.player.setPosition(640, 390).setScale(1.5).setDepth(24);
    ctx.playerShadow.setPosition(640, 394).setScale(0.75).setDepth(23);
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
    ctx.setPlayerMotion(vx * 335, vy * 335, dtSec, new Phaser.Geom.Rectangle(180, 170, 920, 440));

    if (ctx.input.actionPressed) {
      const hit = this.cells.find(
        (c) => c.infected && Math.abs(ctx.player.x - c.x) <= 115 && Math.abs(ctx.player.y - 12 - c.y) <= 72
      );
      if (hit) {
        hit.infected = false;
        hit.rect.setFillStyle(0x163829, 0.92).setStrokeStyle(2, 0x38e58c, 0.9);
        hit.label.setText(`${hit.offset}\n512B RESTAURADO`).setColor('#38E58C');
        this.purged += 1;
        ctx.spawnPulseRing(hit.x, hit.y, 95, 0x38e58c);
        ctx.spawnBurst(hit.x, hit.y, 0x38e58c, 12);
        ctx.spawnFloatingText(hit.x, hit.y - 36, 'REAPER PURGE!', '#38E58C');
      }
    }

    this.infectTimer -= dtSec;
    if (this.infectTimer <= 0) {
      this.infectTimer = 2.0;
      const clean = this.cells.filter((c) => !c.infected);
      if (clean.length > 0) {
        const pick = clean[Math.floor(Math.random() * clean.length)];
        this.infectCell(pick);
        ctx.spawnPulseRing(pick.x, pick.y, 70, 0xe05a4f);
      }
    }

    const infectedCount = this.cells.filter((c) => c.infected).length;
    ctx.updateHud({
      progressPercent: Math.round((this.purged / this.targetPurged) * 100),
      progressLabel: `SETORES PURGADOS: ${this.purged} / ${this.targetPurged}  (BAD SECTORS: ${infectedCount}/12)`,
      timeRemainingSec,
      statusText: infectedCount >= 8 ? 'ALERTA: CORRUPÇÃO CRÍTICA DO DISQUETE!' : 'SCANNER REAPER ATIVO',
      statusColorHex: infectedCount < 7 ? '#38E58C' : '#FF9C94',
    });

    if (this.purged >= this.targetPurged) {
      this.finished = true;
      ctx.finish({
        passed: true,
        scoreBonus: Math.max(0, (12 - infectedCount) * 3),
        summaryMetric: '8 blocos "(c) Brain" purgados e Setor 0 (512 bytes) restaurado com integridade',
      });
    } else if (infectedCount >= 10 || timeRemainingSec <= 0) {
      this.finished = true;
      ctx.finish({
        passed: false,
        scoreBonus: 0,
        summaryMetric: `Vírus Brain corrompeu ${infectedCount}/12 blocos do Setor de Boot`,
      });
    }
  }

  private infectCell(cell: BrainSectorCell): void {
    cell.infected = true;
    cell.rect.setFillStyle(0x4a1919, 0.94).setStrokeStyle(2, 0xe05a4f, 1);
    cell.label.setText(`${cell.offset}\n(c) Brain [BAD]`).setColor('#FF9C94');
  }

  destroy(): void {
    this.cells = [];
  }
}
