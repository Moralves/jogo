import Phaser from 'phaser';
import { DEFAULT_ERA_ID, getEraDefinition } from '../data/eras.registry';
import { gameEventBus } from '../events/game-event-bus';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload(): void {
    const era = getEraDefinition(DEFAULT_ERA_ID);

    this.load.on('loaderror', (file: Phaser.Loader.File) => {
      gameEventBus.emit('game:asset-error', {
        key: file.key,
        url: String(file.url),
      });
    });

    this.load.image(era.assets.bgFarKey, era.assets.bgFarPath);
    this.load.image(era.assets.bgMidKey, era.assets.bgMidPath);
    this.load.spritesheet(era.assets.playerKey, era.assets.playerPath, {
      frameWidth: 64,
      frameHeight: 96,
    });

    for (const exhibitAsset of era.assets.exhibits) {
      this.load.image(exhibitAsset.key, exhibitAsset.path);
    }
  }

  create(): void {
    this.scene.start('GalleryScene', { eraId: DEFAULT_ERA_ID });
  }
}
