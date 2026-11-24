import Phaser from 'phaser';
import { EraDefinition } from '../data/era.models';

export class AtmosphereSystem {
  private readonly disposables: Phaser.GameObjects.GameObject[] = [];
  private readonly dustMotes: { sprite: Phaser.GameObjects.Arc; speedY: number; phase: number; baseX: number }[] = [];
  private elapsed = 0;

  constructor(scene: Phaser.Scene, era: EraDefinition) {
    // Subtle volumetric gallery spotlights above each exhibit station
    for (const exhibit of era.exhibits) {
      const cone = scene.add.graphics().setDepth(45).setBlendMode(Phaser.BlendModes.ADD);
      cone.fillStyle(exhibit.accentColor, 0.07);
      cone.fillTriangle(
        exhibit.worldX - 36,
        36,
        exhibit.worldX + 36,
        36,
        exhibit.worldX + 165,
        era.floorY + 18
      );
      cone.fillTriangle(
        exhibit.worldX - 36,
        36,
        exhibit.worldX - 165,
        era.floorY + 18,
        exhibit.worldX + 165,
        era.floorY + 18
      );
      this.disposables.push(cone);

      // Soft floor pool glow under exhibit
      const floorPool = scene.add
        .ellipse(exhibit.worldX, era.floorY + 12, 230, 32, exhibit.accentColor, 0.14)
        .setDepth(21)
        .setBlendMode(Phaser.BlendModes.ADD);
      this.disposables.push(floorPool);
    }

    // Subtle floating museum dust motes in spotlight shafts
    const moteCount = 34;
    for (let i = 0; i < moteCount; i++) {
      const x = 140 + ((i * 73) % (era.worldWidth - 280));
      const y = 110 + ((i * 47) % (era.floorY - 150));
      const color = i % 3 === 0 ? era.palette.secondaryColor : era.palette.primaryColor;
      const mote = scene.add
        .circle(x, y, i % 4 === 0 ? 1.8 : 1.2, color, 0.28)
        .setDepth(48)
        .setBlendMode(Phaser.BlendModes.ADD);
      this.disposables.push(mote);
      this.dustMotes.push({
        sprite: mote,
        speedY: 4 + (i % 5) * 1.4,
        phase: i * 0.85,
        baseX: x,
      });
    }

    // Subtle foreground ceiling silhouette beams for parallax depth (scrollFactor 1.12)
    const fgGfx = scene.add.graphics().setDepth(52).setScrollFactor(1.12, 1);
    fgGfx.fillStyle(0x05080c, 0.72);
    for (let x = 220; x < era.worldWidth + 240; x += 680) {
      fgGfx.fillRect(x, 0, 22, 76);
      fgGfx.fillStyle(0x16202a, 0.5);
      fgGfx.fillRect(x + 2, 70, 18, 6);
      fgGfx.fillStyle(0x05080c, 0.72);
    }
    this.disposables.push(fgGfx);

    // Subtle bottom cinematic frame gradient
    const vignette = scene.add.graphics().setDepth(55).setScrollFactor(0);
    vignette.fillGradientStyle(0x06090d, 0x06090d, 0x06090d, 0x06090d, 0.55, 0.55, 0, 0);
    vignette.fillRect(0, 0, 1280, 92);
    vignette.fillGradientStyle(0x06090d, 0x06090d, 0x06090d, 0x06090d, 0, 0, 0.72, 0.72);
    vignette.fillRect(0, 626, 1280, 94);
    this.disposables.push(vignette);
  }

  update(deltaMs: number, floorY: number): void {
    this.elapsed += deltaMs * 0.001;
    for (const mote of this.dustMotes) {
      mote.sprite.y -= (mote.speedY * deltaMs) / 1000;
      mote.sprite.x = mote.baseX + Math.sin(this.elapsed * 0.9 + mote.phase) * 10;
      mote.sprite.alpha = 0.14 + (Math.sin(this.elapsed * 1.4 + mote.phase) * 0.5 + 0.5) * 0.22;
      if (mote.sprite.y < 84) {
        mote.sprite.y = floorY - 24;
      }
    }
  }

  destroy(): void {
    for (const obj of this.disposables) {
      obj.destroy();
    }
    this.disposables.length = 0;
    this.dustMotes.length = 0;
  }
}
