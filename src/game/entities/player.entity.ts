import Phaser from 'phaser';
import { DEFAULT_CHARACTER_ID, getCharacterDefinition } from '../../app/domain/data/characters.data';
import { CharacterDefinition, CharacterId } from '../../app/domain/models/character.models';
import { synthSfx } from '../systems/synth-sfx.system';

export type PlayerAnimState = 'idle' | 'walk' | 'jump' | 'dash';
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
  private readonly overclockLabel: Phaser.GameObjects.Text;
  private readonly minX: number;
  private readonly maxX: number;
  private readonly speedPxPerSec: number;
  private readonly baseScale: number;
  private readonly startX: number;
  private readonly floorY: number;

  private character: CharacterDefinition;
  private speedMultiplier = 1;
  private animState: PlayerAnimState = 'idle';
  private facing: FacingDirection = 'right';

  // Tactile Lobby Jump & Matrix Shift-Dash state
  private velocityY = 0;
  private isGrounded = true;
  private dashTimer = 0;
  private readonly dashDuration = 0.22;
  private dashCooldown = 0;
  private dashDir: 1 | -1 = 1;
  private afterimageTimer = 0;
  private afterimageStep = 0;
  private overclockTrailTimer = 0;
  private squashTimer = 0;

  constructor(scene: Phaser.Scene, config: PlayerConfig) {
    this.scene = scene;
    this.minX = config.minX;
    this.maxX = config.maxX;
    this.startX = config.startX;
    this.floorY = config.floorY;
    this.speedPxPerSec = config.speedPxPerSec ?? 225;
    this.baseScale = config.scale ?? 1.15;

    this.character = getCharacterDefinition(config.characterId ?? DEFAULT_CHARACTER_ID);
    this.ensureAnimations(this.character);

    this.shadow = scene.add
      .ellipse(config.startX, config.floorY + 2, 74, 16, 0x05080b, 0.56)
      .setDepth(39);

    this.overclockLabel = scene.add
      .text(config.startX, config.floorY - 238, '', {
        fontFamily: '"Cascadia Code", Consolas, monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#38E58C',
        backgroundColor: '#081018',
        padding: { x: 5, y: 2 },
      })
      .setOrigin(0.5)
      .setDepth(41)
      .setVisible(false);

    this.sprite = scene.add
      .sprite(config.startX, config.floorY, this.character.textureKey, 0)
      .setOrigin(0.5, 0.97)
      .setScale(this.baseScale)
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

  setSpeedMultiplier(multiplier: number): void {
    this.speedMultiplier = Math.max(0.5, Math.min(2, multiplier));
    this.sprite.anims.timeScale = this.speedMultiplier;
    const active = this.speedMultiplier > 1;
    this.overclockLabel
      .setText(active ? `OVERCLOCK +${Math.round((this.speedMultiplier - 1) * 100)}% VEL` : '')
      .setVisible(active);
  }

  private ensureAnimations(character: CharacterDefinition): void {
    if (!this.scene.anims.exists(character.idleAnimKey)) {
      this.scene.anims.create({
        key: character.idleAnimKey,
        frames: this.scene.anims.generateFrameNumbers(character.textureKey, { start: 0, end: 3 }),
        frameRate: 3.5,
        repeat: -1,
      });
    }

    if (!this.scene.anims.exists(character.walkAnimKey)) {
      this.scene.anims.create({
        key: character.walkAnimKey,
        frames: this.scene.anims.generateFrameNumbers(character.textureKey, { start: 4, end: 9 }),
        frameRate: 10.5,
        repeat: -1,
      });
    }
  }

  update(
    deltaMs: number,
    moveLeft: boolean,
    moveRight: boolean,
    locked: boolean,
    jumpPressed = false,
    dashPressed = false
  ): void {
    const dtSec = Math.min(deltaMs, 100) / 1000;
    this.dashCooldown = Math.max(0, this.dashCooldown - dtSec);
    this.afterimageTimer = Math.max(0, this.afterimageTimer - dtSec);
    this.overclockTrailTimer = Math.max(0, this.overclockTrailTimer - dtSec);

    if (locked) {
      this.landImmediately();
      this.setIdle();
      this.updateOverclockLabel();
      return;
    }

    const direction = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);

    // 1. Trigger Matrix Shift Dash (works on ground and mid-air!)
    if (dashPressed && this.dashCooldown <= 0 && this.dashTimer <= 0) {
      this.dashDir =
        direction !== 0 ? (direction > 0 ? 1 : -1) : this.facing === 'right' ? 1 : -1;
      this.facing = this.dashDir < 0 ? 'left' : 'right';
      this.sprite.setFlipX(this.facing === 'left');
      this.dashTimer = this.dashDuration;
      this.dashCooldown = 0.52;
      this.velocityY = 0;
      this.afterimageTimer = 0;
      this.afterimageStep = 0;
      this.updateDashPose(0);
      synthSfx.playDash();
      this.spawnDashIgnitionFx(this.sprite.x, this.sprite.y - 84, this.dashDir);
    }

    // 2. Trigger Athletic Jump (SPACE / W / UP when grounded)
    if (jumpPressed && this.isGrounded && this.dashTimer <= 0) {
      this.isGrounded = false;
      this.velocityY = -560;
      this.squashTimer = 0.11;
      this.sprite.setScale(this.baseScale * 0.94, this.baseScale * 1.07);
      this.setJumpPoseByVelocity(this.velocityY);
      synthSfx.playJump();
      this.spawnDustBurst(this.sprite.x, this.floorY, 0x38e58c, 7);
    }

    // 3. Horizontal movement (Matrix Dash streak vs normal walking)
    let movedHorizontally = false;
    if (this.dashTimer > 0) {
      this.dashTimer = Math.max(0, this.dashTimer - dtSec);
      const progress = 1 - this.dashTimer / this.dashDuration;
      this.updateDashPose(progress);

      const dashSpeed = (progress < 0.8 ? 810 : 420) * this.speedMultiplier;
      const nextX = Phaser.Math.Clamp(
        this.sprite.x + this.dashDir * dashSpeed * dtSec,
        this.minX,
        this.maxX
      );
      movedHorizontally = Math.abs(nextX - this.sprite.x) > 0.01;
      this.sprite.x = nextX;
      this.shadow.x = nextX;

      if (this.afterimageTimer <= 0) {
        this.afterimageTimer = 0.026;
        this.afterimageStep += 1;
        this.spawnMatrixDashTrail(this.afterimageStep);
      }

      if (this.dashTimer <= 0) {
        this.sprite.setAngle(0);
        this.sprite.setScale(this.baseScale, this.baseScale);
      }
    } else if (direction !== 0) {
      const airControl = this.isGrounded ? 1.0 : 0.92;
      const nextX = Phaser.Math.Clamp(
        this.sprite.x + direction * this.speedPxPerSec * this.speedMultiplier * airControl * dtSec,
        this.minX,
        this.maxX
      );
      movedHorizontally = Math.abs(nextX - this.sprite.x) > 0.01;
      this.sprite.x = nextX;
      this.shadow.x = nextX;
      this.facing = direction < 0 ? 'left' : 'right';
      this.sprite.setFlipX(this.facing === 'left');
    }

    if (movedHorizontally && this.speedMultiplier > 1 && this.dashTimer <= 0 && this.overclockTrailTimer <= 0) {
      this.overclockTrailTimer = 0.09;
      this.spawnOverclockTrail();
    }

    // 4. Vertical Jump Gravity + 3-Phase Dynamic Jump Poses + Ground Shadow Scaling
    if (!this.isGrounded && this.dashTimer <= 0) {
      const gravity = 1540;
      this.velocityY += gravity * dtSec;
      this.sprite.y += this.velocityY * dtSec;

      if (this.sprite.y >= this.floorY) {
        this.sprite.y = this.floorY;
        this.velocityY = 0;
        this.isGrounded = true;
        this.squashTimer = 0.11;
        this.sprite.setScale(this.baseScale * 1.07, this.baseScale * 0.93);
        synthSfx.playLand();
        this.spawnDustBurst(this.sprite.x, this.floorY, 0x8ea4b5, 6);
      } else {
        this.setJumpPoseByVelocity(this.velocityY);
      }
    }

    // Smoothly return squash-and-stretch to natural base scale
    if (this.squashTimer > 0 && this.dashTimer <= 0) {
      this.squashTimer = Math.max(0, this.squashTimer - dtSec);
      const t = 1 - this.squashTimer / 0.12;
      const sx = Phaser.Math.Linear(this.sprite.scaleX, this.baseScale, Math.min(1, t * 0.45 + 0.25));
      const sy = Phaser.Math.Linear(this.sprite.scaleY, this.baseScale, Math.min(1, t * 0.45 + 0.25));
      this.sprite.setScale(sx, sy);
      if (this.squashTimer <= 0) {
        this.sprite.setScale(this.baseScale, this.baseScale);
      }
    }

    // Grounded shadow scales & fades realistically with jump height
    this.shadow.y = this.floorY + 2;
    const jumpHeight = Math.max(0, this.floorY - this.sprite.y);
    const heightRatio = Math.min(1, jumpHeight / 105);
    this.shadow.setScale(1 - heightRatio * 0.42, 1 - heightRatio * 0.35);
    this.shadow.setAlpha(0.56 * (1 - heightRatio * 0.48));
    this.updateOverclockLabel();

    // 5. Animation state resolution when grounded & not dashing
    if (this.dashTimer > 0 || !this.isGrounded) {
      return;
    }
    if (movedHorizontally) {
      this.setWalk();
    } else {
      this.setIdle();
    }
  }

  reset(): void {
    this.landImmediately();
    this.sprite.x = this.startX;
    this.sprite.y = this.floorY;
    this.shadow.x = this.startX;
    this.shadow.y = this.floorY + 2;
    this.facing = 'right';
    this.sprite.setFlipX(false);
    this.setIdle();
    this.updateOverclockLabel();
  }

  moveToX(targetX: number): void {
    this.landImmediately();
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
    this.updateOverclockLabel();
  }

  get x(): number {
    return this.sprite.x;
  }

  get y(): number {
    return this.sprite.y;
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

  get currentSpeedMultiplier(): number {
    return this.speedMultiplier;
  }

  destroy(): void {
    this.overclockLabel.destroy();
    this.shadow.destroy();
    this.sprite.destroy();
  }

  private updateOverclockLabel(): void {
    if (!this.overclockLabel.visible) return;
    this.overclockLabel.setPosition(this.sprite.x, this.sprite.y - 238);
  }

  private spawnOverclockTrail(): void {
    const direction = this.facing === 'right' ? 1 : -1;
    const trail = this.scene.add
      .sprite(this.sprite.x - direction * 16, this.sprite.y, this.character.textureKey, this.sprite.frame.name)
      .setOrigin(0.5, 0.97)
      .setScale(this.sprite.scaleX, this.sprite.scaleY)
      .setFlipX(this.sprite.flipX)
      .setTint(0x69ffc1)
      .setAlpha(0.42)
      .setDepth(39.4);
    this.scene.tweens.add({
      targets: trail,
      alpha: 0,
      x: trail.x - direction * 26,
      duration: 190,
      onComplete: () => trail.destroy(),
    });

    const streaks = [
      { y: -155, width: 44, distance: 45 },
      { y: -99, width: 32, distance: 33 },
      { y: -43, width: 38, distance: 49 },
    ] as const;
    for (const [index, streak] of streaks.entries()) {
      const line = this.scene.add
        .rectangle(
          this.sprite.x - direction * streak.distance,
          this.sprite.y + streak.y,
          streak.width,
          2,
          index === 1 ? 0x9dffe0 : 0x38e58c,
          0.8
        )
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(39.5);
      this.scene.tweens.add({
        targets: line,
        x: line.x - direction * 32,
        alpha: 0,
        duration: 180,
        onComplete: () => line.destroy(),
      });
    }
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

  private setJumpPoseByVelocity(vy: number): void {
    this.animState = 'jump';
    this.sprite.anims.stop();
    // Dedicated HD Jump frames: 10 = Rising Launch, 11 = Matrix Apex Hang, 12 = Landing Ready
    const frame = vy < -150 ? 10 : vy <= 150 ? 11 : 12;
    this.sprite.setFrame(frame);
  }

  private updateDashPose(progress: number): void {
    this.animState = 'dash';
    this.sprite.anims.stop();
    // Dedicated HD Dash frames: 13 = Explosive Launch, 14 = Full Matrix Streak, 15 = Recovery Brake
    const frame = progress < 0.22 ? 13 : progress < 0.8 ? 14 : 15;
    this.sprite.setFrame(frame);
    this.sprite.setAngle(0);
    this.sprite.setScale(this.baseScale, this.baseScale);
  }

  private landImmediately(): void {
    this.velocityY = 0;
    this.isGrounded = true;
    this.dashTimer = 0;
    this.squashTimer = 0;
    this.sprite.y = this.floorY;
    this.sprite.setAngle(0);
    this.sprite.setScale(this.baseScale, this.baseScale);
    this.shadow.setScale(1, 1);
    this.shadow.setAlpha(0.56);
  }

  private spawnDashIgnitionFx(x: number, y: number, dir: 1 | -1): void {
    // Sleek cybernetic phase-shift shock ring at dash origin
    const ring = this.scene.add
      .ellipse(x - dir * 12, y, 22, 74, 0x38e58c, 0.18)
      .setStrokeStyle(2.5, 0x7dffbe, 0.92)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(38);
    this.scene.tweens.add({
      targets: ring,
      scaleX: 2.2,
      scaleY: 1.45,
      alpha: 0,
      duration: 240,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });
    this.spawnDustBurst(x - dir * 16, this.sprite.y - 12, 0x38e58c, 9);
  }

  private spawnMatrixDashTrail(step: number): void {
    const frameIdx = Number(this.sprite.frame.name) || 14;
    const tint = step % 2 === 0 ? 0x38e58c : 0x6bffc2;

    // Luminous Matrix hologram afterimage silhouette (ADD blend pops cleanly against dark museum!)
    const ghost = this.scene.add
      .sprite(this.sprite.x, this.sprite.y, this.character.textureKey, frameIdx)
      .setOrigin(this.sprite.originX, this.sprite.originY)
      .setScale(this.sprite.scaleX, this.sprite.scaleY)
      .setFlipX(this.sprite.flipX)
      .setTint(tint)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.72)
      .setDepth(38);

    this.scene.tweens.add({
      targets: ghost,
      alpha: 0,
      x: this.sprite.x - this.dashDir * 14,
      duration: 310,
      ease: 'Cubic.easeOut',
      onComplete: () => ghost.destroy(),
    });

    // 2 crisp thin cyber-kinetic speed streaks trailing cleanly behind torso & boots
    for (let i = 0; i < 2; i += 1) {
      const yOffset = i === 0 ? -112 - Math.random() * 24 : -48 - Math.random() * 34;
      const streakLen = 42 + Math.random() * 34;
      const streak = this.scene.add
        .rectangle(
          this.sprite.x - this.dashDir * (22 + Math.random() * 14),
          this.sprite.y + yOffset,
          streakLen,
          2,
          i === 0 ? 0xa8ffe0 : 0x38e58c,
          0.82
        )
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(39);

      this.scene.tweens.add({
        targets: streak,
        alpha: 0,
        scaleX: 0.25,
        x: streak.x - this.dashDir * 28,
        duration: 230,
        ease: 'Quad.easeOut',
        onComplete: () => streak.destroy(),
      });
    }
  }

  private spawnDustBurst(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i += 1) {
      const vx = (Math.random() - 0.5) * 68;
      const vy = -(12 + Math.random() * 28);
      const puff = this.scene.add
        .rectangle(x + (Math.random() - 0.5) * 18, y - 2, 4, 4, color, 0.72)
        .setDepth(38);
      this.scene.tweens.add({
        targets: puff,
        x: puff.x + vx * 0.45,
        y: puff.y + vy * 0.45,
        alpha: 0,
        duration: 260,
        ease: 'Quad.easeOut',
        onComplete: () => puff.destroy(),
      });
    }
  }
}
