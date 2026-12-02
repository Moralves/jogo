import Phaser from 'phaser';
import { CHARACTERS_DATA } from '../../app/domain/data/characters.data';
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

    for (const character of CHARACTERS_DATA) {
      this.load.spritesheet(character.textureKey, character.sheetPath, {
        frameWidth: 160,
        frameHeight: 192,
      });
    }

    for (const exhibitAsset of era.assets.exhibits) {
      this.load.image(exhibitAsset.key, exhibitAsset.path);
    }
  }

  create(): void {
    this.scene.start('GalleryScene', { eraId: DEFAULT_ERA_ID });
  }
}
