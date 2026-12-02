import Phaser from 'phaser';
import { DEFAULT_CHARACTER_ID, getCharacterDefinition } from '../../app/domain/data/characters.data';
import { ArenaPrototypeId, getPrototypeById } from '../../app/domain/entities/arena-debrief';
import { CharacterDefinition, CharacterId } from '../../app/domain/models/character.models';
import { MachineId } from '../../app/domain/models/machine.models';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from '../config/phaser-config';
import { gameEventBus } from '../events/game-event-bus';
import { createArenaModeByPrototype } from '../minigames/arena-factory';
import {
  ArenaContext,
  ArenaFinishPayload,
  ArenaHudSnapshot,
  ArenaInputState,
  ArenaMinigameKind,
  ArenaMode,
} from '../minigames/arena-mode.interface';

export interface CyberArenaSceneData {
  readonly prototypeId: ArenaPrototypeId;
  readonly characterId?: CharacterId;
}

export class CyberArenaScene extends Phaser.Scene {
  private prototypeId: ArenaPrototypeId = 'm1-rotors';
  private machineId: MachineId = 'machine-1';
  private kind: ArenaMinigameKind = 'attack';
  private character: CharacterDefinition = getCharacterDefinition(DEFAULT_CHARACTER_ID);
  private mode!: ArenaMode;

  private player!: Phaser.GameObjects.Sprite;
  private playerShadow!: Phaser.GameObjects.Ellipse;
  private animState: 'idle' | 'walk' = 'idle';

  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private keyW?: Phaser.Input.Keyboard.Key;
  private keyA?: Phaser.Input.Keyboard.Key;
  private keyS?: Phaser.Input.Keyboard.Key;
  private keyD?: Phaser.Input.Keyboard.Key;
  private keySpace?: Phaser.Input.Keyboard.Key;
  private keyE?: Phaser.Input.Keyboard.Key;
  private keyR?: Phaser.Input.Keyboard.Key;

  private progressFill?: Phaser.GameObjects.Rectangle;
  private progressLabel?: Phaser.GameObjects.Text;
  private timerLabel?: Phaser.GameObjects.Text;
  private statusLabel?: Phaser.GameObjects.Text;

  private startedAt = 0;
  private timeRemainingSec = 35;
  private finished = false;
  private unsubscribers: (() => void)[] = [];

  constructor() {
    super({ key: 'CyberArenaScene' });
  }

  init(data: CyberArenaSceneData): void {
    const proto = getPrototypeById(data.prototypeId);
    this.prototypeId = proto.id;
    this.machineId = proto.machineId;
    this.kind = proto.slotKind;
    this.character = getCharacterDefinition(data.characterId ?? DEFAULT_CHARACTER_ID);
    this.mode = createArenaModeByPrototype(this.prototypeId);
    this.finished = false;
    this.timeRemainingSec = this.mode.durationSec;
    this.startedAt = Date.now();
    this.animState = 'idle';
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#080C11');
    this.ensurePlayerAnimations();

    // Shared playable museum pixel-art character
    this.playerShadow = this.add
      .ellipse(640, 364, 68, 16, 0x05080b, 0.58)
      .setDepth(23);
    this.player = this.add
      .sprite(640, 360, this.character.textureKey, 0)
      .setOrigin(0.5, 0.92)
      .setScale(1.6)
      .setDepth(24);
    this.player.play(this.character.idleAnimKey);

    // Keyboard controls (WASD / Arrows / SPACE / E)
    if (this.input.keyboard) {
      this.input.keyboard.resetKeys();
      this.cursors = this.input.keyboard.createCursorKeys();
      this.keyW = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W, false);
      this.keyA = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A, false);
      this.keyS = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S, false);
      this.keyD = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D, false);
      this.keySpace = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE, false);
      this.keyE = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E, false);
      this.keyR = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.R, false);
    }

    // Build crisp 60fps in-canvas HUD (zero Angular CD per frame!)
    this.buildArenaHud();

    // Initialize selected era minigame mode
    this.mode.create(this.buildContext(this.readInput()));

    // Listen for restart / abort / character swap from Angular
    this.unsubscribers.push(
      gameEventBus.on('ui:restart-arena', () => {
        if (!this.finished) {
          this.scene.restart({ prototypeId: this.prototypeId, characterId: this.character.id });
        }
      }),
      gameEventBus.on('ui:set-character', ({ characterId }) => {
        this.character = getCharacterDefinition(characterId);
        this.ensurePlayerAnimations();
        this.player.setTexture(this.character.textureKey, 0);
        this.player.play(
          this.animState === 'walk' ? this.character.walkAnimKey : this.character.idleAnimKey,
          true
        );
      }),
      gameEventBus.on('ui:abort-arena', () => {
        this.exitToGallery();
      }),
      gameEventBus.on('ui:restart-era', () => {
        this.exitToGallery();
      })
    );

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanup());
    this.events.once(Phaser.Scenes.Events.DESTROY, () => this.cleanup());
  }

  override update(_time: number, delta: number): void {
    if (this.finished) {
      return;
    }

    if (this.keyR && Phaser.Input.Keyboard.JustDown(this.keyR)) {
      this.scene.restart({ prototypeId: this.prototypeId, characterId: this.character.id });
      return;
    }

    const dtSec = Math.min(delta, 100) / 1000;
    this.timeRemainingSec = Math.max(0, this.timeRemainingSec - dtSec);

    const ctx = this.buildContext(this.readInput());
    this.mode.update(ctx, dtSec, this.timeRemainingSec);
  }

  private buildArenaHud(): void {
    // Top bar backdrop
    this.add
      .rectangle(LOGICAL_WIDTH / 2, 54, LOGICAL_WIDTH - 24, 92, 0x0b1219, 0.92)
      .setStrokeStyle(1.5, this.mode.accentColor, 0.65)
      .setDepth(40);

    this.add
      .text(28, 18, this.mode.subtitle, {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#E8A849',
      })
      .setDepth(42);

    this.add
      .text(28, 34, this.mode.title, {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#EDF2F4',
      })
      .setDepth(42);

    this.add
      .text(28, 60, this.mode.objectiveText, {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '12px',
        color: '#A9BAC6',
      })
      .setDepth(42);

    // Progress bar + timer on top-right (leaving right edge clear for Angular ESC button)
    this.progressLabel = this.add
      .text(850, 22, 'PROGRESSO: 0%', {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#38E58C',
      })
      .setDepth(42);

    this.add.rectangle(975, 46, 250, 12, 0x1b2733, 1).setDepth(41);
    this.progressFill = this.add
      .rectangle(850, 46, 4, 12, 0x38e58c, 1)
      .setOrigin(0, 0.5)
      .setDepth(42);

    this.timerLabel = this.add
      .text(850, 62, `${Math.ceil(this.timeRemainingSec)}s`, {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#EDF2F4',
      })
      .setDepth(42);

    this.statusLabel = this.add
      .text(915, 62, 'SISTEMA ATIVO', {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#38E58C',
      })
      .setDepth(42);

    // Bottom controls strip
    this.add
      .rectangle(LOGICAL_WIDTH / 2, LOGICAL_HEIGHT - 20, LOGICAL_WIDTH - 24, 30, 0x0a1017, 0.9)
      .setStrokeStyle(1, 0x263646, 0.8)
      .setDepth(40);

    this.add
      .text(LOGICAL_WIDTH / 2, LOGICAL_HEIGHT - 20, `${this.mode.controlsText}   ·   R: Reiniciar   ·   ESC: Opções`, {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '12px',
        color: '#C7D5E0',
      })
      .setOrigin(0.5)
      .setDepth(42);
  }

  private ensurePlayerAnimations(): void {
    if (!this.anims.exists(this.character.idleAnimKey)) {
      this.anims.create({
        key: this.character.idleAnimKey,
        frames: this.anims.generateFrameNumbers(this.character.textureKey, { start: 0, end: 3 }),
        frameRate: 5,
        repeat: -1,
      });
    }
    if (!this.anims.exists(this.character.walkAnimKey)) {
      this.anims.create({
        key: this.character.walkAnimKey,
        frames: this.anims.generateFrameNumbers(this.character.textureKey, { start: 4, end: 9 }),
        frameRate: 9,
        repeat: -1,
      });
    }
  }

  private readInput(): ArenaInputState {
    const left = Boolean(this.cursors?.left?.isDown || this.keyA?.isDown);
    const right = Boolean(this.cursors?.right?.isDown || this.keyD?.isDown);
    const up = Boolean(this.cursors?.up?.isDown || this.keyW?.isDown);
    const down = Boolean(this.cursors?.down?.isDown || this.keyS?.isDown);
    const spaceJust = Boolean(this.keySpace && Phaser.Input.Keyboard.JustDown(this.keySpace));
    const eJust = Boolean(this.keyE && Phaser.Input.Keyboard.JustDown(this.keyE));
    const actionHeld = Boolean(this.keySpace?.isDown || this.keyE?.isDown);

    return {
      left,
      right,
      up,
      down,
      actionPressed: spaceJust || eJust,
      actionHeld,
    };
  }

  private buildContext(input: ArenaInputState): ArenaContext {
    return {
      scene: this,
      width: LOGICAL_WIDTH,
      height: LOGICAL_HEIGHT,
      machineId: this.machineId,
      kind: this.kind,
      player: this.player,
      playerShadow: this.playerShadow,
      input,
      setPlayerMotion: (vx, vy, dtSec, bounds) => {
        const minX = bounds ? bounds.left : 60;
        const maxX = bounds ? bounds.right : LOGICAL_WIDTH - 60;
        const minY = bounds ? bounds.top : 130;
        const maxY = bounds ? bounds.bottom : LOGICAL_HEIGHT - 55;

        const nextX = Phaser.Math.Clamp(this.player.x + vx * dtSec, minX, maxX);
        const nextY = Phaser.Math.Clamp(this.player.y + vy * dtSec, minY, maxY);
        const moving = Math.abs(nextX - this.player.x) > 0.08 || Math.abs(nextY - this.player.y) > 0.08;

        this.player.setPosition(nextX, nextY);
        this.playerShadow.setPosition(nextX, nextY + 3);

        if (vx < -2) {
          this.player.setFlipX(true);
        } else if (vx > 2) {
          this.player.setFlipX(false);
        }

        const targetAnim = moving ? 'walk' : 'idle';
        if (this.animState !== targetAnim) {
          this.animState = targetAnim;
          this.player.play(
            targetAnim === 'walk' ? this.character.walkAnimKey : this.character.idleAnimKey,
            true
          );
        }
      },
      updateHud: (snapshot: ArenaHudSnapshot) => {
        const pct = Phaser.Math.Clamp(snapshot.progressPercent, 0, 100);
        if (this.progressFill) {
          this.progressFill.width = Math.max(4, (pct / 100) * 250);
        }
        this.progressLabel?.setText(snapshot.progressLabel);
        this.timerLabel?.setText(`TEMPO: ${Math.ceil(snapshot.timeRemainingSec)}s`);
        if (this.statusLabel) {
          this.statusLabel.setText(snapshot.statusText);
          if (snapshot.statusColorHex) {
            this.statusLabel.setColor(snapshot.statusColorHex);
          }
        }
      },
      spawnFloatingText: (x, y, text, colorHex = '#38E58C') => {
        const label = this.add
          .text(x, y, text, {
            fontFamily: '"Cascadia Code", Consolas, monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: colorHex,
            backgroundColor: '#0A0E12',
            padding: { x: 5, y: 2 },
          })
          .setOrigin(0.5)
          .setDepth(50);

        this.tweens.add({
          targets: label,
          y: y - 34,
          alpha: 0,
          duration: 850,
          ease: 'Cubic.easeOut',
          onComplete: () => label.destroy(),
        });
      },
      spawnPulseRing: (x, y, radius, color) => {
        const ring = this.add.circle(x, y, 16, color, 0.14).setStrokeStyle(3, color, 0.95).setDepth(35);
        this.tweens.add({
          targets: ring,
          scale: radius / 16,
          alpha: 0,
          duration: 320,
          ease: 'Cubic.easeOut',
          onComplete: () => ring.destroy(),
        });
      },
      spawnBurst: (x, y, color, count = 10) => {
        for (let i = 0; i < count; i += 1) {
          const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
          const dist = 24 + Math.random() * 38;
          const dot = this.add.rectangle(x, y, 5, 5, color, 1).setDepth(36);
          this.tweens.add({
            targets: dot,
            x: x + Math.cos(angle) * dist,
            y: y + Math.sin(angle) * dist,
            alpha: 0,
            duration: 360,
            ease: 'Quad.easeOut',
            onComplete: () => dot.destroy(),
          });
        }
      },
      shakeCamera: (intensity = 0.005, durationMs = 120) => {
        this.cameras.main.shake(durationMs, intensity);
      },
      finish: (payload: ArenaFinishPayload) => {
        if (this.finished) {
          return;
        }
        this.finished = true;
        const responseTimeMs = Math.max(500, Date.now() - this.startedAt);
        const machineId = this.machineId;
        const prototypeId = this.prototypeId;
        const kind = this.kind;

        this.exitToGallery();
        gameEventBus.emit('game:arena-finished', {
          machineId,
          prototypeId,
          kind,
          passed: payload.passed,
          scoreBonus: payload.scoreBonus,
          responseTimeMs,
          summaryMetric: payload.summaryMetric,
        });
      },
    };
  }

  private exitToGallery(): void {
    if (this.scene.isSleeping('GalleryScene')) {
      this.scene.wake('GalleryScene');
    }
    this.scene.stop();
  }

  private cleanup(): void {
    for (const unsub of this.unsubscribers) {
      unsub();
    }
    this.unsubscribers = [];
    this.mode?.destroy();
  }
}
