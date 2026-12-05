import Phaser from 'phaser';
import { DEFAULT_CHARACTER_ID } from '../../app/domain/data/characters.data';
import { CharacterId } from '../../app/domain/models/character.models';
import { DEFAULT_ERA_ID, getEraDefinition } from '../data/eras.registry';
import { EraDefinition } from '../data/era.models';
import { PlayerEntity } from '../entities/player.entity';
import { gameEventBus } from '../events/game-event-bus';
import { virtualInputState } from '../input/virtual-input.state';
import { AtmosphereSystem } from '../systems/atmosphere.system';
import { ExhibitInteractionSystem } from '../systems/exhibit-interaction.system';

export interface GallerySceneData {
  readonly eraId?: string;
}

export interface CyberEraDebugSnapshot {
  readonly eraId: string;
  readonly characterId: CharacterId;
  readonly playerTextureKey: string;
  readonly playerX: number;
  readonly speedMultiplier: number;
  readonly elapsedSec: number;
  readonly minWalkX: number;
  readonly maxWalkX: number;
  readonly anim: string;
  readonly facing: string;
  readonly inputLocked: boolean;
  readonly nearbyExhibitId: string | null;
  readonly cameraScrollX: number;
  readonly busListeners: number;
}

declare global {
  interface Window {
    __CYBER_ERA_DEBUG__?: () => CyberEraDebugSnapshot | null;
  }
}

export class GalleryScene extends Phaser.Scene {
  private era!: EraDefinition;
  private player!: PlayerEntity;
  private exhibitsSystem!: ExhibitInteractionSystem;
  private atmosphere!: AtmosphereSystem;

  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private keyA?: Phaser.Input.Keyboard.Key;
  private keyD?: Phaser.Input.Keyboard.Key;
  private keyW?: Phaser.Input.Keyboard.Key;
  private keyE?: Phaser.Input.Keyboard.Key;
  private keySpace?: Phaser.Input.Keyboard.Key;
  private keyShift?: Phaser.Input.Keyboard.Key;

  private inputLocked = true;
  private elapsedSec = 0;
  private activeCharacterId: CharacterId = DEFAULT_CHARACTER_ID;
  private unsubscribers: (() => void)[] = [];

  constructor() {
    super({ key: 'GalleryScene' });
  }

  init(data?: GallerySceneData): void {
    const eraId = data?.eraId ?? DEFAULT_ERA_ID;
    this.era = getEraDefinition(eraId);
    this.inputLocked = true;
    this.elapsedSec = 0;
  }

  create(): void {
    this.cameras.main.setBounds(0, 0, this.era.worldWidth, this.era.worldHeight);
    this.cameras.main.setBackgroundColor('#0A0E12');

    // Layer 0: Far museum architecture background with soft parallax
    this.add
      .image(0, 0, this.era.assets.bgFarKey)
      .setOrigin(0, 0)
      .setScrollFactor(0.35, 1)
      .setDepth(5);

    // Layer 1 & 2: Main panoramic gallery wall, alcoves and industrial concrete walkway
    this.add
      .image(0, 0, this.era.assets.bgMidKey)
      .setOrigin(0, 0)
      .setScrollFactor(1, 1)
      .setDepth(15);

    // Subtle floor guide track line unifying the museum promenade
    const guideLine = this.add.graphics().setDepth(20);
    guideLine.lineStyle(1, this.era.palette.primaryColor, 0.22);
    guideLine.lineBetween(this.era.minWalkX - 40, this.era.floorY + 18, this.era.maxWalkX + 40, this.era.floorY + 18);

    // Exhibits & proximity system
    this.exhibitsSystem = new ExhibitInteractionSystem(this, this.era, (exhibitId) => {
      if (!this.inputLocked) {
        gameEventBus.emit('game:exhibit-interact', { exhibitId });
      }
    });

    // Playable visitor character
    this.player = new PlayerEntity(this, {
      characterId: this.activeCharacterId,
      startX: this.era.playerStartX,
      floorY: this.era.floorY,
      minX: this.era.minWalkX,
      maxX: this.era.maxWalkX,
      scale: 1.15,
      speedPxPerSec: 265,
    });

    // Atmospheric spotlights, dust motes and subtle foreground depth beams
    this.atmosphere = new AtmosphereSystem(this, this.era);

    // Smooth horizontal-only camera follow (zero vertical jitter when jumping!)
    this.cameras.main.startFollow(this.player.sprite, true, 0.085, 0);
    this.cameras.main.setFollowOffset(0, -110);

    // Keyboard controls (A/D, Left/Right, W/Up/Space Jump, Shift Dash, E Interact)
    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.keyA = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A, false);
      this.keyD = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D, false);
      this.keyW = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W, false);
      this.keyE = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E, false);
      this.keySpace = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE, false);
      this.keyShift = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT, false);
    }

    this.bindBusEvents();
    this.events.on(Phaser.Scenes.Events.WAKE, () => {
      this.input.keyboard?.resetKeys();
      virtualInputState.reset();
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanup());
    this.events.once(Phaser.Scenes.Events.DESTROY, () => this.cleanup());

    window.__CYBER_ERA_DEBUG__ = () => ({
      eraId: this.era.id,
      characterId: this.player.currentCharacterId,
      playerTextureKey: this.player.currentTextureKey,
      playerX: Math.round(this.player.x),
      speedMultiplier: this.player.currentSpeedMultiplier,
      elapsedSec: this.elapsedSec,
      minWalkX: this.era.minWalkX,
      maxWalkX: this.era.maxWalkX,
      anim: this.player.currentAnim,
      facing: this.player.currentFacing,
      inputLocked: this.inputLocked,
      nearbyExhibitId: this.exhibitsSystem.getActiveExhibit()?.id ?? null,
      cameraScrollX: Math.round(this.cameras.main.scrollX),
      busListeners: gameEventBus.listenerCount(),
    });

    gameEventBus.emit('game:scene-ready', {
      eraId: this.era.id,
      totalExhibits: this.era.exhibits.length,
    });
  }

  override update(_time: number, delta: number): void {
    this.elapsedSec += Math.min(delta, 100) / 1000;
    const moveLeft = Boolean(this.cursors?.left?.isDown || this.keyA?.isDown || virtualInputState.left);
    const moveRight = Boolean(this.cursors?.right?.isDown || this.keyD?.isDown || virtualInputState.right);
    const jumpPressed = Boolean(
      (this.keySpace && Phaser.Input.Keyboard.JustDown(this.keySpace)) ||
        (this.keyW && Phaser.Input.Keyboard.JustDown(this.keyW)) ||
        (this.cursors?.up && Phaser.Input.Keyboard.JustDown(this.cursors.up)) ||
        virtualInputState.consumeJump()
    );
    const dashPressed = Boolean(
      (this.keyShift && Phaser.Input.Keyboard.JustDown(this.keyShift)) ||
        virtualInputState.consumeDash()
    );

    this.player.update(delta, moveLeft, moveRight, this.inputLocked, jumpPressed, dashPressed);
    this.atmosphere.update(delta, this.era.floorY);

    const proximity = this.exhibitsSystem.evaluateProximity(
      this.player.x,
      delta,
      this.inputLocked
    );

    if (proximity.changed) {
      gameEventBus.emit('game:proximity-changed', { exhibit: proximity.active });
    }

    if (!this.inputLocked && this.keyE && Phaser.Input.Keyboard.JustDown(this.keyE)) {
      this.tryInteract();
    }
  }

  private tryInteract(): void {
    const nearby = this.exhibitsSystem.getActiveExhibit();
    if (nearby) {
      gameEventBus.emit('game:exhibit-interact', { exhibitId: nearby.id });
    }
  }

  private bindBusEvents(): void {
    this.unsubscribers.push(
      gameEventBus.on('ui:set-input-locked', ({ locked }) => {
        this.inputLocked = locked;
        if (locked) {
          virtualInputState.reset();
          this.player.update(16, false, false, true);
        }
      }),
      gameEventBus.on('ui:set-character', ({ characterId }) => {
        this.activeCharacterId = characterId;
        this.player.setCharacter(characterId);
      }),
      gameEventBus.on('ui:trigger-interact', () => {
        if (!this.inputLocked) {
          this.tryInteract();
        }
      }),
      gameEventBus.on('ui:mark-visited', ({ visitedIds }) => {
        this.exhibitsSystem.setVisitedIds(visitedIds);
      }),
      gameEventBus.on('ui:sync-machine-statuses', ({ machines }) => {
        this.exhibitsSystem.setMachineStatuses(machines);
      }),
      gameEventBus.on('ui:sync-skills', ({ modifiers }) => {
        this.player.setSpeedMultiplier(modifiers.speedMultiplier);
      }),
      gameEventBus.on('ui:focus-machine', ({ machineId }) => {
        const target = this.era.exhibits.find((exhibit) => exhibit.id === machineId);
        if (!target) {
          return;
        }
        this.player.moveToX(target.worldX);
        const proximity = this.exhibitsSystem.evaluateProximity(
          this.player.x,
          16,
          this.inputLocked
        );
        gameEventBus.emit('game:proximity-changed', { exhibit: proximity.active });
      }),
      gameEventBus.on('ui:start-arena', ({ prototypeId, characterId, unlockedSkillIds, modifiers }) => {
        this.activeCharacterId = characterId;
        this.player.setCharacter(characterId);
        this.inputLocked = true;
        this.player.update(16, false, false, true);
        if (this.scene.isActive('CyberArenaScene')) {
          this.scene.stop('CyberArenaScene');
        }
        this.scene.launch('CyberArenaScene', {
          prototypeId,
          characterId: this.activeCharacterId,
          unlockedSkillIds,
          modifiers,
        });
        this.scene.sleep();
      }),
      gameEventBus.on('ui:restart-era', () => {
        this.player.reset();
        this.exhibitsSystem.setVisitedIds([]);
        this.cameras.main.scrollX = 0;
        const proximity = this.exhibitsSystem.evaluateProximity(
          this.player.x,
          16,
          this.inputLocked
        );
        gameEventBus.emit('game:proximity-changed', { exhibit: proximity.active });
      })
    );
  }

  private cleanup(): void {
    virtualInputState.reset();
    for (const unsub of this.unsubscribers) {
      unsub();
    }
    this.unsubscribers = [];
    this.exhibitsSystem?.destroy();
    this.atmosphere?.destroy();
    this.player?.destroy();
    window.__CYBER_ERA_DEBUG__ = undefined;
  }
}
