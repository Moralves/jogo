import Phaser from 'phaser';
import { DEFAULT_CHARACTER_ID, getCharacterDefinition } from '../../app/domain/data/characters.data';
import { CharacterDefinition, CharacterId } from '../../app/domain/models/character.models';

export type PlayerAnimState = 'idle' | 'walk';
export type FacingDirection = 'left' | 'right';

export interface PlayerConfig {
  readonly characterId?: CharacterId;
  readonly startX: number;
  readonly floorY: number;
  readonly minX: number;
  readonly maxX: number;
  readonly scale?: number;
  readonly speedPxPerSec?: number;
}

export class PlayerEntity {
  public readonly sprite: Phaser.GameObjects.Sprite;
  private readonly scene: Phaser.Scene;
  private readonly shadow: Phaser.GameObjects.Ellipse;
  private readonly minX: number;
  private readonly maxX: number;
  private readonly speedPxPerSec: number;
  private readonly startX: number;
  private readonly floorY: number;

  private character: CharacterDefinition;
  private animState: PlayerAnimState = 'idle';
  private facing: FacingDirection = 'right';

  constructor(scene: Phaser.Scene, config: PlayerConfig) {
    this.scene = scene;
    this.minX = config.minX;
    this.maxX = config.maxX;
    this.startX = config.startX;
    this.floorY = config.floorY;
    this.speedPxPerSec = config.speedPxPerSec ?? 225;
    const scale = config.scale ?? 2.25;

    this.character = getCharacterDefinition(config.characterId ?? DEFAULT_CHARACTER_ID);
    this.ensureAnimations(this.character);

    this.shadow = scene.add
      .ellipse(config.startX, config.floorY + 2, 74, 16, 0x05080b, 0.56)
      .setDepth(39);

    this.sprite = scene.add
      .sprite(config.startX, config.floorY, this.character.textureKey, 0)
      .setOrigin(0.5, 0.96)
      .setScale(scale)
      .setDepth(40);

    this.sprite.play(this.character.idleAnimKey);
  }

  setCharacter(characterId: CharacterId): void {
    const nextCharacter = getCharacterDefinition(characterId);
    if (nextCharacter.id === this.character.id && this.sprite.texture.key === nextCharacter.textureKey) {
      return;
    }

    this.character = nextCharacter;
    this.ensureAnimations(this.character);
    this.sprite.setTexture(this.character.textureKey, 0);
    this.sprite.play(
      this.animState === 'walk' ? this.character.walkAnimKey : this.character.idleAnimKey,
      true
    );
  }

  private ensureAnimations(character: CharacterDefinition): void {
    if (!this.scene.anims.exists(character.idleAnimKey)) {
      this.scene.anims.create({
        key: character.idleAnimKey,
        frames: this.scene.anims.generateFrameNumbers(character.textureKey, { start: 0, end: 3 }),
        frameRate: 5,
        repeat: -1,
      });
    }

    if (!this.scene.anims.exists(character.walkAnimKey)) {
      this.scene.anims.create({
        key: character.walkAnimKey,
        frames: this.scene.anims.generateFrameNumbers(character.textureKey, { start: 4, end: 9 }),
        frameRate: 9,
        repeat: -1,
      });
    }
  }

  update(deltaMs: number, moveLeft: boolean, moveRight: boolean, locked: boolean): void {
    if (locked) {
      this.setIdle();
      return;
    }

    const direction = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);

    if (direction === 0) {
      this.setIdle();
      return;
    }

    const dtSec = Math.min(deltaMs, 100) / 1000;
    const nextX = Phaser.Math.Clamp(
      this.sprite.x + direction * this.speedPxPerSec * dtSec,
      this.minX,
      this.maxX
    );

    const moved = Math.abs(nextX - this.sprite.x) > 0.01;
    this.sprite.x = nextX;
    this.shadow.x = nextX;

    this.facing = direction < 0 ? 'left' : 'right';
    this.sprite.setFlipX(this.facing === 'left');

    if (moved) {
      this.setWalk();
    } else {
      this.setIdle();
    }
  }

  reset(): void {
    this.sprite.x = this.startX;
    this.sprite.y = this.floorY;
    this.shadow.x = this.startX;
    this.shadow.y = this.floorY + 2;
    this.facing = 'right';
    this.sprite.setFlipX(false);
    this.setIdle();
  }

  moveToX(targetX: number): void {
    const clampedX = Phaser.Math.Clamp(targetX, this.minX, this.maxX);
    if (clampedX < this.sprite.x) {
      this.facing = 'left';
      this.sprite.setFlipX(true);
    } else if (clampedX > this.sprite.x) {
      this.facing = 'right';
      this.sprite.setFlipX(false);
    }
    this.sprite.x = clampedX;
    this.shadow.x = clampedX;
    this.setIdle();
  }

  get x(): number {
    return this.sprite.x;
  }

  get currentAnim(): PlayerAnimState {
    return this.animState;
  }

  get currentFacing(): FacingDirection {
    return this.facing;
  }

  get currentCharacterId(): CharacterId {
    return this.character.id;
  }

  get currentTextureKey(): string {
    return this.sprite.texture.key;
  }

  destroy(): void {
    this.shadow.destroy();
    this.sprite.destroy();
  }

  private setIdle(): void {
    if (this.animState !== 'idle') {
      this.animState = 'idle';
      this.sprite.play(this.character.idleAnimKey, true);
    }
  }

  private setWalk(): void {
    if (this.animState !== 'walk') {
      this.animState = 'walk';
      this.sprite.play(this.character.walkAnimKey, true);
    }
  }
}
