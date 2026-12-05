import Phaser from 'phaser';
import { DEFAULT_CHARACTER_ID, getCharacterDefinition } from '../../app/domain/data/characters.data';
import { ArenaPrototypeId, getPrototypeById } from '../../app/domain/entities/arena-debrief';
import { CharacterDefinition, CharacterId } from '../../app/domain/models/character.models';
import { MachineId } from '../../app/domain/models/machine.models';
import {
  ArenaSkillModifiers,
  DEFAULT_ARENA_SKILL_MODIFIERS,
  SkillId,
} from '../../app/domain/models/skill.models';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from '../config/phaser-config';
import { gameEventBus } from '../events/game-event-bus';
import { virtualInputState } from '../input/virtual-input.state';
import { createArenaModeByPrototype } from '../minigames/arena-factory';
import {
  ArenaContext,
  ArenaDashOptions,
  ArenaFinishPayload,
  ArenaHudSnapshot,
  ArenaInputState,
  ArenaMinigameKind,
  ArenaMode,
} from '../minigames/arena-mode.interface';
import { synthSfx } from '../systems/synth-sfx.system';

export interface CyberArenaSceneData {
  readonly prototypeId: ArenaPrototypeId;
  readonly characterId?: CharacterId;
  readonly unlockedSkillIds?: readonly SkillId[];
  readonly modifiers?: ArenaSkillModifiers;
}

export interface CyberArenaDebugSnapshot {
  readonly playerX: number;
  readonly timeRemainingSec: number;
  readonly baseDurationSec: number;
  readonly speedMultiplier: number;
}

declare global {
  interface Window {
    __CYBER_ERA_ARENA_DEBUG__?: () => CyberArenaDebugSnapshot;
  }
}

export class CyberArenaScene extends Phaser.Scene {
  private prototypeId: ArenaPrototypeId = 'm1-rotors';
  private machineId: MachineId = 'machine-1';
  private kind: ArenaMinigameKind = 'attack';
  private character: CharacterDefinition = getCharacterDefinition(DEFAULT_CHARACTER_ID);
  private unlockedSkillIds: readonly SkillId[] = [];
  private modifiers: ArenaSkillModifiers = DEFAULT_ARENA_SKILL_MODIFIERS;
  private mode!: ArenaMode;

  private player!: Phaser.GameObjects.Sprite;
  private playerShadow!: Phaser.GameObjects.Ellipse;
  private overclockEnabled = false;
  private ntpAura?: Phaser.GameObjects.Ellipse;
  private overclockTrailTimer = 0;
  private animState: 'idle' | 'walk' | 'dash' = 'idle';

  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private keyW?: Phaser.Input.Keyboard.Key;
  private keyA?: Phaser.Input.Keyboard.Key;
  private keyS?: Phaser.Input.Keyboard.Key;
  private keyD?: Phaser.Input.Keyboard.Key;
  private keySpace?: Phaser.Input.Keyboard.Key;
  private keyE?: Phaser.Input.Keyboard.Key;
  private keyR?: Phaser.Input.Keyboard.Key;
  private keyShift?: Phaser.Input.Keyboard.Key;
  private keyOne?: Phaser.Input.Keyboard.Key;
  private keyTwo?: Phaser.Input.Keyboard.Key;
  private keyThree?: Phaser.Input.Keyboard.Key;
  private pointerActive = false;

  private progressFill?: Phaser.GameObjects.Rectangle;
  private progressTip?: Phaser.GameObjects.Rectangle;
  private progressLabel?: Phaser.GameObjects.Text;
  private timerLabel?: Phaser.GameObjects.Text;
  private statusLabel?: Phaser.GameObjects.Text;
  private comboLabel?: Phaser.GameObjects.Text;
  private dashBadge?: Phaser.GameObjects.Text;
  private tickerBg?: Phaser.GameObjects.Rectangle;
  private tickerLabel?: Phaser.GameObjects.Text;
  private tickerTimerSec = 0;
  private ambientMotes: {
    readonly sprite: Phaser.GameObjects.Rectangle;
    readonly speedY: number;
    readonly driftX: number;
    phase: number;
  }[] = [];

  private startedAt = 0;
  private pausedAtMs = 0;
  private paused = false;
  private timeRemainingSec = 35;
  private hitStopRemainingSec = 0;
  private comboCount = 0;
  private comboDecaySec = 0;
  private dashTimer = 0;
  private dashDuration = 0.2;
  private dashCooldown = 0;
  private dashVx = 0;
  private dashVy = 0;
  private dashTint = 0x38e58c;
  private dashTrailTimer = 0;
  private dashTrailStep = 0;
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
    this.unlockedSkillIds = data.unlockedSkillIds ?? [];
    this.modifiers = data.modifiers ?? DEFAULT_ARENA_SKILL_MODIFIERS;
    this.mode = createArenaModeByPrototype(this.prototypeId);
    this.finished = false;
    this.paused = false;
    this.pausedAtMs = 0;
    this.timeRemainingSec = this.mode.durationSec + this.modifiers.extraTimeSec;
    this.hitStopRemainingSec = 0;
    this.comboCount = this.modifiers.startingCombo;
    this.comboDecaySec = this.modifiers.startingCombo > 0 ? 6 : 0;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.dashVx = 0;
    this.dashVy = 0;
    this.dashTrailTimer = 0;
    this.dashTrailStep = 0;
    this.overclockTrailTimer = 0;
    this.overclockEnabled = this.unlockedSkillIds.includes('chrono-overclock');
    this.ntpAura = undefined;
    this.dashBadge = undefined;
    this.progressFill = undefined;
    this.progressTip = undefined;
    this.progressLabel = undefined;
    this.timerLabel = undefined;
    this.statusLabel = undefined;
    this.comboLabel = undefined;
    this.tickerBg = undefined;
    this.tickerLabel = undefined;
    this.tickerTimerSec = 0;
    this.pointerActive = false;
    this.startedAt = Date.now();
    this.animState = 'idle';
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#080C11');
    this.ensurePlayerAnimations();

    // Subtle atmospheric museum scanlines + volumetric spotlights + drifting data motes
    this.buildArenaAtmosphere();

    const scanlines = this.add.graphics().setDepth(38);
    scanlines.fillStyle(0x000000, 0.08);
    for (let y = 104; y < LOGICAL_HEIGHT - 36; y += 4) {
      scanlines.fillRect(0, y, LOGICAL_WIDTH, 1);
    }

    // Shared playable museum pixel-art character (Roberto or Carla)
    this.playerShadow = this.add
      .ellipse(640, 364, 68, 16, 0x05080b, 0.58)
      .setDepth(23);
    this.player = this.add
      .sprite(640, 360, this.character.textureKey, 0)
      .setOrigin(0.5, 0.97)
      .setScale(0.8)
      .setDepth(24);
    this.player.anims.timeScale = this.modifiers.speedMultiplier;
    this.player.play(this.character.idleAnimKey);

    if (this.unlockedSkillIds.includes('chrono-dilation')) {
      this.ntpAura = this.add
        .ellipse(this.player.x, this.player.y - 4, 82, 24, 0x4fc3f7, 0.1)
        .setStrokeStyle(2, 0x4fc3f7, 0.8)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(23.4);
    }

    // Keyboard controls (WASD / Arrows / SPACE / E / R)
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
      this.keyShift = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT, false);
      this.keyOne = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ONE, false);
      this.keyTwo = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.TWO, false);
      this.keyThree = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.THREE, false);
    }

    this.input.on('pointermove', () => {
      this.pointerActive = true;
    });
    this.input.on('pointerdown', () => {
      this.pointerActive = true;
    });

    // Build crisp 60fps in-canvas HUD (zero Angular CD per frame!)
    this.buildArenaHud();
    if (this.comboCount >= 2) {
      this.updateComboVisual();
    }

    // Initialize selected era minigame mode
    this.mode.create(this.buildContext(this.readInput()));
    window.__CYBER_ERA_ARENA_DEBUG__ = () => ({
      playerX: this.player.x,
      timeRemainingSec: this.timeRemainingSec,
      baseDurationSec: this.mode.durationSec,
      speedMultiplier: this.modifiers.speedMultiplier,
    });

    // Listen for pause / restart / abort / character swap from Angular
    this.unsubscribers.push(
      gameEventBus.on('ui:set-arena-paused', ({ paused }) => {
        if (this.finished || this.paused === paused) {
          return;
        }
        this.paused = paused;
        if (paused) {
          this.pausedAtMs = Date.now();
          virtualInputState.reset();
          this.tweens.pauseAll();
          this.anims.pauseAll();
        } else {
          if (this.pausedAtMs > 0) {
            this.startedAt += Date.now() - this.pausedAtMs;
            this.pausedAtMs = 0;
          }
          this.input.keyboard?.resetKeys();
          virtualInputState.reset();
          this.tweens.resumeAll();
          this.anims.resumeAll();
        }
      }),
      gameEventBus.on('ui:restart-arena', () => {
        if (!this.finished) {
          this.paused = false;
          this.tweens.resumeAll();
          this.anims.resumeAll();
          this.scene.restart({
            prototypeId: this.prototypeId,
            characterId: this.character.id,
            unlockedSkillIds: this.unlockedSkillIds,
            modifiers: this.modifiers,
          });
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
    if (this.finished || this.paused) {
      return;
    }

    if (this.keyR && Phaser.Input.Keyboard.JustDown(this.keyR)) {
      this.scene.restart({
        prototypeId: this.prototypeId,
        characterId: this.character.id,
        unlockedSkillIds: this.unlockedSkillIds,
        modifiers: this.modifiers,
      });
      return;
    }

    const dtSec = Math.min(delta, 100) / 1000;

    // Brief tactile hit-stop freeze on big impacts
    if (this.hitStopRemainingSec > 0) {
      this.hitStopRemainingSec = Math.max(0, this.hitStopRemainingSec - dtSec);
      return;
    }

    // Combo decay timer
    if (this.comboCount > 0) {
      this.comboDecaySec -= dtSec;
      if (this.comboDecaySec <= 0) {
        this.comboCount = 0;
        this.updateComboVisual();
      }
    }

    this.timeRemainingSec = Math.max(0, this.timeRemainingSec - dtSec);
    this.overclockTrailTimer = Math.max(0, this.overclockTrailTimer - dtSec);
    this.updateArenaDash(dtSec);
    this.updateAmbientMotes(dtSec);
    this.updateConceptTicker(dtSec);

    const ctx = this.buildContext(this.readInput());
    this.mode.update(ctx, dtSec, this.timeRemainingSec);
    this.updateNtpVisual(_time);
  }

  private updateNtpVisual(time: number): void {
    this.ntpAura
      ?.setPosition(this.player.x, this.player.y - 4)
      .setAlpha(0.72 + Math.sin(time * 0.004) * 0.18);
  }

  private spawnOverclockTrail(deltaX: number, deltaY: number): void {
    const magnitude = Math.hypot(deltaX, deltaY);
    const dirX = deltaX / magnitude;
    const dirY = deltaY / magnitude;
    const sideX = -dirY;
    const sideY = dirX;
    const ghost = this.add
      .sprite(
        this.player.x - dirX * 16,
        this.player.y - dirY * 16,
        this.character.textureKey,
        this.player.frame.name
      )
      .setOrigin(this.player.originX, this.player.originY)
      .setScale(this.player.scaleX, this.player.scaleY)
      .setFlipX(this.player.flipX)
      .setTint(0x69ffc1)
      .setAlpha(0.42)
      .setDepth(23.6);
    this.tweens.add({
      targets: ghost,
      alpha: 0,
      x: ghost.x - dirX * 24,
      y: ghost.y - dirY * 24,
      duration: 190,
      onComplete: () => ghost.destroy(),
    });

    const angle = Math.atan2(dirY, dirX);
    const bodyY = this.player.y - 55 * this.player.scaleY;
    for (let index = 0; index < 3; index += 1) {
      const distance = 30 + index * 15;
      const offset = (index - 1) * 17;
      const line = this.add
        .rectangle(
          this.player.x - dirX * distance + sideX * offset,
          bodyY - dirY * distance + sideY * offset,
          38 - index * 5,
          2,
          index === 1 ? 0x9dffe0 : 0x38e58c,
          0.82
        )
        .setRotation(angle)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(23.7);
      this.tweens.add({
        targets: line,
        x: line.x - dirX * 28,
        y: line.y - dirY * 28,
        alpha: 0,
        duration: 180,
        onComplete: () => line.destroy(),
      });
    }
  }

  private updateArenaDash(dtSec: number): void {
    this.dashCooldown = Math.max(0, this.dashCooldown - dtSec);
    this.dashTrailTimer = Math.max(0, this.dashTrailTimer - dtSec);

    if (this.dashTimer > 0) {
      this.dashTimer = Math.max(0, this.dashTimer - dtSec);
      const progress = 1 - this.dashTimer / Math.max(0.05, this.dashDuration);
      const dashFrame = progress < 0.22 ? 13 : progress < 0.8 ? 14 : 15;
      this.animState = 'dash';
      this.player.anims.stop();
      this.player.setFrame(dashFrame);

      if (this.dashTrailTimer <= 0) {
        this.dashTrailTimer = 0.028;
        this.dashTrailStep += 1;
        this.spawnArenaDashTrail(this.dashTrailStep);
      }

      if (this.dashTimer <= 0) {
        this.dashVx = 0;
        this.dashVy = 0;
      }
    }

    if (this.dashBadge?.active) {
      if (this.dashTimer > 0) {
        this.dashBadge.setText('SHIFT DASH: ATIVO').setColor('#A8FFE0');
      } else if (this.dashCooldown <= 0) {
        this.dashBadge.setText('SHIFT DASH: PRONTO').setColor('#38E58C');
      } else {
        this.dashBadge.setText(`SHIFT DASH: ${this.dashCooldown.toFixed(1)}s`).setColor('#E8A849');
      }
    }
  }

  private spawnArenaDashTrail(step: number): void {
    const frameIdx = Number(this.player.frame.name) || 14;
    const tint = step % 2 === 0 ? this.dashTint : 0x7dffbe;
    const facingDir = this.player.flipX ? -1 : 1;

    const ghost = this.add
      .sprite(this.player.x, this.player.y, this.character.textureKey, frameIdx)
      .setOrigin(this.player.originX, this.player.originY)
      .setScale(this.player.scaleX, this.player.scaleY)
      .setFlipX(this.player.flipX)
      .setTint(tint)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.72)
      .setDepth(22);

    this.tweens.add({
      targets: ghost,
      alpha: 0,
      duration: 280,
      ease: 'Cubic.easeOut',
      onComplete: () => ghost.destroy(),
    });

    // Crisp kinetic cyber speed streaks proportional to arena player scale
    const bodyHeight = Math.round(140 * this.player.scaleY);
    for (let i = 0; i < 2; i += 1) {
      const yOffset = i === 0 ? -bodyHeight * 0.72 : -bodyHeight * 0.3;
      const streak = this.add
        .rectangle(
          this.player.x - facingDir * (14 + Math.random() * 10),
          this.player.y + yOffset,
          28 + Math.random() * 24,
          2,
          i === 0 ? 0xa8ffe0 : this.dashTint,
          0.8
        )
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(23);
      this.tweens.add({
        targets: streak,
        alpha: 0,
        scaleX: 0.25,
        x: streak.x - facingDir * 22,
        duration: 210,
        ease: 'Quad.easeOut',
        onComplete: () => streak.destroy(),
      });
    }
  }

  private buildArenaAtmosphere(): void {
    const isBrazil = this.mode.theme === 'brazil';
    const primaryGlow = isBrazil ? 0x2de085 : this.mode.accentColor;
    const secondaryGlow = isBrazil ? 0xf2b84b : 0x38e58c;

    // Soft multi-ring volumetric spotlights behind playfield (smooth radial falloff, zero hard edges)
    const drawSoftGlow = (cx: number, cy: number, maxR: number, color: number, peakAlpha: number) => {
      const steps = [1.0, 0.76, 0.54, 0.34];
      for (const ratio of steps) {
        this.add.circle(cx, cy, maxR * ratio, color, peakAlpha / steps.length).setDepth(2.5);
      }
    };
    drawSoftGlow(260, 260, 240, primaryGlow, 0.06);
    drawSoftGlow(1020, 480, 260, secondaryGlow, 0.055);
    drawSoftGlow(640, 385, 320, primaryGlow, 0.04);

    // Subtle drifting dust/telemetry motes for cinematic indie pixel art depth
    this.ambientMotes = [];
    for (let i = 0; i < 20; i += 1) {
      const mx = 40 + ((i * 197) % (LOGICAL_WIDTH - 80));
      const my = 120 + ((i * 89) % (LOGICAL_HEIGHT - 170));
      const size = i % 3 === 0 ? 3 : 2;
      const color = i % 2 === 0 ? primaryGlow : secondaryGlow;
      const sprite = this.add
        .rectangle(mx, my, size, size, color, 0.16 + (i % 4) * 0.06)
        .setDepth(3.5);
      this.ambientMotes.push({
        sprite,
        speedY: 9 + (i % 5) * 4,
        driftX: (i % 2 === 0 ? 1 : -1) * (4 + (i % 3) * 3),
        phase: i * 0.7,
      });
    }
  }

  private updateAmbientMotes(dtSec: number): void {
    for (const mote of this.ambientMotes) {
      mote.phase += dtSec * 1.4;
      mote.sprite.y -= mote.speedY * dtSec;
      mote.sprite.x += Math.sin(mote.phase) * mote.driftX * dtSec;
      if (mote.sprite.y < 108) {
        mote.sprite.y = LOGICAL_HEIGHT - 42;
      }
    }
  }

  private buildArenaHud(): void {
    const isBrazil = this.mode.theme === 'brazil';

    // Top bar backdrop + crisp corner tech brackets
    this.add
      .rectangle(LOGICAL_WIDTH / 2, 54, LOGICAL_WIDTH - 24, 92, isBrazil ? 0x081818 : 0x0b1219, 0.95)
      .setStrokeStyle(1.5, isBrazil ? 0xf2b84b : this.mode.accentColor, 0.78)
      .setDepth(40);

    const brackets = this.add.graphics().setDepth(42);
    brackets.lineStyle(2, isBrazil ? 0x2de085 : this.mode.accentColor, 0.92);
    // Top-right and bottom-right micro brackets
    brackets.lineBetween(LOGICAL_WIDTH - 28, 10, LOGICAL_WIDTH - 14, 10);
    brackets.lineBetween(LOGICAL_WIDTH - 14, 10, LOGICAL_WIDTH - 14, 24);
    brackets.lineBetween(LOGICAL_WIDTH - 28, 98, LOGICAL_WIDTH - 14, 98);
    brackets.lineBetween(LOGICAL_WIDTH - 14, 84, LOGICAL_WIDTH - 14, 98);

    // Subtle accent bar on top left (dual emerald + gold stripe for Brazil arenas!)
    if (isBrazil) {
      this.add.rectangle(15, 54, 4, 92, 0x2de085, 0.98).setDepth(41);
      this.add.rectangle(20, 54, 3, 92, 0xf2b84b, 0.98).setDepth(41);
    } else {
      this.add.rectangle(16, 54, 4, 92, this.mode.accentColor, 0.95).setDepth(41);
    }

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
        fontSize: '17px',
        fontStyle: 'bold',
        color: '#EDF2F4',
      })
      .setDepth(42);

    this.add
      .text(28, 58, this.mode.objectiveText, {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '11.5px',
        color: '#A9BAC6',
        wordWrap: { width: 635 },
      })
      .setDepth(42);

    // Progress bar + timer + combo in dedicated center-right column (x = 680..930, clear of right buttons)
    this.progressLabel = this.add
      .text(680, 20, 'PROGRESSO: 0%', {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#38E58C',
      })
      .setDepth(42);

    this.comboLabel = this.add
      .text(930, 20, '', {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '11.5px',
        fontStyle: 'bold',
        color: '#E8A849',
      })
      .setOrigin(1, 0)
      .setDepth(42);

    this.add.rectangle(805, 44, 250, 11, 0x1b2733, 1).setDepth(41);
    this.progressFill = this.add
      .rectangle(680, 44, 4, 11, 0x38e58c, 1)
      .setOrigin(0, 0.5)
      .setDepth(42);
    this.progressTip = this.add
      .rectangle(684, 44, 3, 13, 0xedf2f4, 0.92)
      .setOrigin(0.5)
      .setDepth(43);

    this.timerLabel = this.add
      .text(680, 62, `${Math.ceil(this.timeRemainingSec)}s`, {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '11.5px',
        fontStyle: 'bold',
        color: '#EDF2F4',
      })
      .setDepth(42);

    this.statusLabel = this.add
      .text(762, 62, 'SISTEMA ATIVO', {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#38E58C',
      })
      .setDepth(42);

    // Bottom controls strip
    this.add
      .rectangle(LOGICAL_WIDTH / 2, LOGICAL_HEIGHT - 20, LOGICAL_WIDTH - 24, 30, 0x0a1017, 0.92)
      .setStrokeStyle(1, 0x263646, 0.8)
      .setDepth(40);

    const skillsSummary = this.buildSkillsStripLabel();
    const hasShiftInControls = /\bshift\b/i.test(this.mode.controlsText);
    const dashHint = this.mode.supportsDash && !hasShiftInControls ? ' · SHIFT: Dash' : '';
    this.add
      .text(
        this.mode.supportsDash ? 706 : LOGICAL_WIDTH / 2,
        LOGICAL_HEIGHT - 20,
        `${this.mode.controlsText}${dashHint} · P Pausar · R Reiniciar${skillsSummary}`,
        {
          fontFamily: '"Cascadia Code", Consolas, monospace',
          fontSize: '11px',
          color: '#C7D5E0',
        }
      )
      .setOrigin(0.5)
      .setDepth(42);

    if (this.mode.supportsDash) {
      this.dashBadge = this.add
        .text(24, LOGICAL_HEIGHT - 20, 'SHIFT DASH: PRONTO', {
          fontFamily: '"Cascadia Code", Consolas, monospace',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#38E58C',
        })
        .setOrigin(0, 0.5)
        .setDepth(43);
    }

    // Diegetic 1-line SOC Concept Ticker above bottom controls strip (zero overlap with top banners)
    this.tickerBg = this.add
      .rectangle(LOGICAL_WIDTH / 2, LOGICAL_HEIGHT - 50, 620, 24, 0x070d13, 0.9)
      .setStrokeStyle(1, 0x38e58c, 0.65)
      .setAlpha(0)
      .setDepth(44);
    this.tickerLabel = this.add
      .text(LOGICAL_WIDTH / 2, LOGICAL_HEIGHT - 50, '', {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#38E58C',
      })
      .setOrigin(0.5)
      .setAlpha(0)
      .setDepth(45);
  }

  private updateConceptTicker(dtSec: number): void {
    if (this.tickerTimerSec <= 0) {
      return;
    }
    this.tickerTimerSec = Math.max(0, this.tickerTimerSec - dtSec);
    if (this.tickerTimerSec <= 0.35) {
      const fade = Phaser.Math.Clamp(this.tickerTimerSec / 0.35, 0, 1);
      this.tickerBg?.setAlpha(fade * 0.88);
      this.tickerLabel?.setAlpha(fade);
    }
  }

  private buildSkillsStripLabel(): string {
    if (this.unlockedSkillIds.length === 0) {
      return '';
    }
    const tags: string[] = [];
    if (this.modifiers.speedMultiplier > 1) tags.push(`VEL ${this.modifiers.speedMultiplier}x`);
    if (this.modifiers.extraTimeSec > 0) tags.push(`+${this.modifiers.extraTimeSec}s`);
    if (this.modifiers.pulseRadiusMultiplier > 1) tags.push(`PULSO ${this.modifiers.pulseRadiusMultiplier}x`);
    if (this.modifiers.extraShieldCharges > 0) tags.push(`AEGIS +${this.modifiers.extraShieldCharges}`);
    if (this.modifiers.scoreMultiplier > 1) tags.push(`PTS ${this.modifiers.scoreMultiplier}x`);
    return `   ·   [${tags.join(' · ')}]`;
  }

  private updateComboVisual(): void {
    if (!this.comboLabel) {
      return;
    }
    if (this.comboCount >= 2) {
      this.comboLabel.setText(`COMBO x${this.comboCount}`);
      this.comboLabel.setColor(this.comboCount >= 4 ? '#38E58C' : '#E8A849');
      this.tweens.killTweensOf(this.comboLabel);
      this.comboLabel.setScale(1.22);
      this.tweens.add({
        targets: this.comboLabel,
        scale: 1,
        duration: 160,
        ease: 'Back.easeOut',
      });
    } else {
      this.comboLabel.setText('');
    }
  }

  private ensurePlayerAnimations(): void {
    if (!this.anims.exists(this.character.idleAnimKey)) {
      this.anims.create({
        key: this.character.idleAnimKey,
        frames: this.anims.generateFrameNumbers(this.character.textureKey, { start: 0, end: 3 }),
        frameRate: 3.5,
        repeat: -1,
      });
    }
    if (!this.anims.exists(this.character.walkAnimKey)) {
      this.anims.create({
        key: this.character.walkAnimKey,
        frames: this.anims.generateFrameNumbers(this.character.textureKey, { start: 4, end: 9 }),
        frameRate: 10.5,
        repeat: -1,
      });
    }
  }

  private readInput(): ArenaInputState {
    const left = Boolean(this.cursors?.left?.isDown || this.keyA?.isDown || virtualInputState.left);
    const right = Boolean(this.cursors?.right?.isDown || this.keyD?.isDown || virtualInputState.right);
    const up = Boolean(
      this.cursors?.up?.isDown || this.keyW?.isDown || virtualInputState.up || virtualInputState.consumeJump()
    );
    const down = Boolean(this.cursors?.down?.isDown || this.keyS?.isDown || virtualInputState.down);
    const spaceJust = Boolean(this.keySpace && Phaser.Input.Keyboard.JustDown(this.keySpace));
    const eJust = Boolean(this.keyE && Phaser.Input.Keyboard.JustDown(this.keyE));
    const dashJust = Boolean(
      (this.keyShift && Phaser.Input.Keyboard.JustDown(this.keyShift)) ||
        virtualInputState.consumeDash()
    );
    const actionJust = spaceJust || virtualInputState.consumeAction();
    const secondaryJust = eJust || virtualInputState.consumeSecondary();
    const actionHeld = Boolean(this.keySpace?.isDown || virtualInputState.actionHeld);
    const oneJust = Boolean(this.keyOne && Phaser.Input.Keyboard.JustDown(this.keyOne));
    const twoJust = Boolean(this.keyTwo && Phaser.Input.Keyboard.JustDown(this.keyTwo));
    const threeJust = Boolean(this.keyThree && Phaser.Input.Keyboard.JustDown(this.keyThree));
    const slotPressed: 1 | 2 | 3 | null =
      (oneJust ? 1 : twoJust ? 2 : threeJust ? 3 : null) ?? virtualInputState.consumeSlot();
    const pointer = this.input.activePointer;

    return {
      left,
      right,
      up,
      down,
      actionPressed: actionJust,
      actionHeld,
      secondaryPressed: secondaryJust,
      dashPressed: dashJust,
      slotPressed,
      pointerX: pointer ? pointer.worldX : LOGICAL_WIDTH / 2,
      pointerY: pointer ? pointer.worldY : LOGICAL_HEIGHT / 2,
      pointerDown: Boolean(pointer?.isDown),
      pointerActive: this.pointerActive,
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
      modifiers: this.modifiers,
      sfx: {
        playHit: (combo) => synthSfx.playHit(combo ?? Math.max(1, this.comboCount)),
        playLock: (step) => synthSfx.playLock(step),
        playDash: () => synthSfx.playDash(),
        playError: () => synthSfx.playError(),
        playPowerup: () => synthSfx.playPowerup(),
      },
      setPlayerMotion: (vx, vy, dtSec, bounds) => {
        const minX = bounds ? bounds.left : 60;
        const maxX = bounds ? bounds.right : LOGICAL_WIDTH - 60;
        const minY = bounds ? bounds.top : 130;
        const maxY = bounds ? bounds.bottom : LOGICAL_HEIGHT - 55;

        const speedScale = this.modifiers.speedMultiplier;
        const nextX = Phaser.Math.Clamp(this.player.x + vx * speedScale * dtSec, minX, maxX);
        const nextY = Phaser.Math.Clamp(this.player.y + vy * speedScale * dtSec, minY, maxY);
        const deltaX = nextX - this.player.x;
        const deltaY = nextY - this.player.y;
        const moving = Math.abs(deltaX) > 0.08 || Math.abs(deltaY) > 0.08;

        this.player.setPosition(nextX, nextY);
        this.playerShadow.setPosition(nextX, nextY + 3);

        if (moving && this.overclockEnabled && this.dashTimer <= 0 && this.overclockTrailTimer <= 0) {
          this.overclockTrailTimer = 0.09;
          this.spawnOverclockTrail(deltaX, deltaY);
        }

        if (vx < -2) {
          this.player.setFlipX(true);
        } else if (vx > 2) {
          this.player.setFlipX(false);
        }

        // Preserve dedicated HD Matrix Dash frames (13..15) while dashing!
        if (this.dashTimer > 0) {
          return;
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
      triggerMatrixDash: (dirX: number, dirY: number, opts?: ArenaDashOptions): boolean => {
        if (this.dashCooldown > 0 || this.dashTimer > 0) {
          return false;
        }
        let dx = dirX;
        let dy = opts?.horizontalOnly ? 0 : dirY;
        if (dx === 0 && dy === 0) {
          dx = this.player.flipX ? -1 : 1;
        }
        const mag = Math.hypot(dx, dy) || 1;
        dx /= mag;
        dy /= mag;

        const speed = opts?.speed ?? 780;
        this.dashDuration = opts?.durationSec ?? 0.19;
        this.dashTimer = this.dashDuration;
        this.dashCooldown = opts?.cooldownSec ?? 1.0;
        this.dashVx = dx * speed;
        this.dashVy = dy * speed;
        this.dashTint = opts?.tint ?? (this.mode.theme === 'brazil' ? 0x2de085 : 0x38e58c);
        this.dashTrailTimer = 0;
        this.dashTrailStep = 0;

        if (dx < -0.1) {
          this.player.setFlipX(true);
        } else if (dx > 0.1) {
          this.player.setFlipX(false);
        }
        this.animState = 'dash';
        this.player.anims.stop();
        this.player.setFrame(13);
        synthSfx.playDash();

        // Ignition cyber shock ring
        const ring = this.add
          .ellipse(
            this.player.x - dx * 10,
            this.player.y - 44 * this.player.scaleY,
            18,
            52 * this.player.scaleY,
            this.dashTint,
            0.2
          )
          .setStrokeStyle(2, 0x7dffbe, 0.92)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setDepth(22);
        this.tweens.add({
          targets: ring,
          scaleX: 2.1,
          scaleY: 1.4,
          alpha: 0,
          duration: 220,
          ease: 'Cubic.easeOut',
          onComplete: () => ring.destroy(),
        });

        return true;
      },
      isDashing: () => this.dashTimer > 0,
      getDashCooldown: () => this.dashCooldown,
      getDashVelocity: () => ({ vx: this.dashVx, vy: this.dashVy }),
      updateHud: (snapshot: ArenaHudSnapshot) => {
        const pct = Phaser.Math.Clamp(snapshot.progressPercent, 0, 100);
        if (this.progressFill) {
          const fillWidth = Math.max(4, (pct / 100) * 250);
          this.progressFill.width = fillWidth;
          this.progressTip?.setPosition(680 + fillWidth, 44);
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
            padding: { x: 6, y: 2 },
          })
          .setOrigin(0.5)
          .setDepth(50);

        this.tweens.add({
          targets: label,
          y: y - 38,
          alpha: 0,
          duration: 820,
          ease: 'Cubic.easeOut',
          onComplete: () => label.destroy(),
        });
      },
      showConceptTicker: (text, colorHex = '#38E58C') => {
        if (!this.tickerBg || !this.tickerLabel) {
          return;
        }
        const strokeColor = Phaser.Display.Color.HexStringToColor(colorHex).color;
        this.tickerLabel.setText(`▸ ${text}`).setColor(colorHex).setAlpha(1);
        const width = Phaser.Math.Clamp(this.tickerLabel.width + 28, 280, 920);
        this.tickerBg.setSize(width, 24).setStrokeStyle(1, strokeColor, 0.72).setAlpha(0.9);
        this.tickerTimerSec = 2.6;
      },
      spawnPulseRing: (x, y, radius, color) => {
        const scaledRadius = radius * this.modifiers.pulseRadiusMultiplier;
        const ring = this.add
          .circle(x, y, 16, color, 0.14)
          .setStrokeStyle(3, color, 0.95)
          .setDepth(35);
        this.tweens.add({
          targets: ring,
          scale: scaledRadius / 16,
          alpha: 0,
          duration: 320,
          ease: 'Cubic.easeOut',
          onComplete: () => ring.destroy(),
        });
      },
      spawnBurst: (x, y, color, count = 10) => {
        for (let i = 0; i < count; i += 1) {
          const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
          const dist = 24 + Math.random() * 44;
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
      spawnAfterimage: (tint = 0x38e58c) => {
        const frameIdx = Number(this.player.frame.name) || 0;
        const ghost = this.add
          .sprite(this.player.x, this.player.y, this.character.textureKey, frameIdx)
          .setOrigin(this.player.originX, this.player.originY)
          .setScale(this.player.scaleX, this.player.scaleY)
          .setFlipX(this.player.flipX)
          .setTint(tint)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setAlpha(0.68)
          .setDepth(22);

        this.tweens.add({
          targets: ghost,
          alpha: 0,
          duration: 280,
          ease: 'Cubic.easeOut',
          onComplete: () => ghost.destroy(),
        });
      },
      hitStop: (durationMs = 42) => {
        this.hitStopRemainingSec = Math.max(this.hitStopRemainingSec, durationMs / 1000);
      },
      flashScreen: (color = 0x38e58c, alpha = 0.14, durationMs = 150) => {
        const flash = this.add
          .rectangle(LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2, LOGICAL_WIDTH, LOGICAL_HEIGHT, color, alpha)
          .setDepth(45);
        this.tweens.add({
          targets: flash,
          alpha: 0,
          duration: durationMs,
          ease: 'Quad.easeOut',
          onComplete: () => flash.destroy(),
        });
      },
      addCombo: () => {
        this.comboCount += 1;
        this.comboDecaySec = 4.2;
        this.updateComboVisual();
        return this.comboCount;
      },
      resetCombo: () => {
        this.comboCount = 0;
        this.comboDecaySec = 0;
        this.updateComboVisual();
      },
      getCombo: () => this.comboCount,
      shakeCamera: (intensity = 0.005, durationMs = 120) => {
        this.cameras.main.shake(durationMs, intensity);
      },
      finish: (payload: ArenaFinishPayload) => {
        if (this.finished) {
          return;
        }
        this.finished = true;
        if (payload.passed) {
          synthSfx.playWin();
        } else {
          synthSfx.playFail();
        }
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
          scoreBonus: payload.scoreBonus + Math.min(40, this.comboCount * 5),
          responseTimeMs,
          summaryMetric: payload.summaryMetric,
          diagnosticTag: payload.diagnosticTag,
        });
      },
    };
  }

  private exitToGallery(): void {
    this.paused = false;
    this.tweens.resumeAll();
    this.anims.resumeAll();
    if (this.scene.isSleeping('GalleryScene')) {
      this.scene.wake('GalleryScene');
    }
    this.scene.stop();
  }

  private cleanup(): void {
    virtualInputState.reset();
    for (const unsub of this.unsubscribers) {
      unsub();
    }
    this.unsubscribers = [];
    for (const mote of this.ambientMotes) {
      mote.sprite.destroy();
    }
    this.ambientMotes = [];
    this.dashBadge = undefined;
    this.progressFill = undefined;
    this.progressTip = undefined;
    this.progressLabel = undefined;
    this.timerLabel = undefined;
    this.statusLabel = undefined;
    this.comboLabel = undefined;
    this.tickerBg = undefined;
    this.tickerLabel = undefined;
    this.tickerTimerSec = 0;
    this.overclockEnabled = false;
    this.ntpAura = undefined;
    window.__CYBER_ERA_ARENA_DEBUG__ = undefined;
    this.mode?.destroy();
  }
}
