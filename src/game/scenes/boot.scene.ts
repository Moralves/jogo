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

    // Dedicated HD Pixel Art backdrops for the redesigned arenas
    this.load.image('arena-itamaraty-bg', 'assets/arenas/arena-itamaraty-bg.png');
    this.load.image('arena-arpanet-bg', 'assets/arenas/arena-arpanet-bg.png');
    this.load.image('arena-rnp-brasil-bg', 'assets/arenas/arena-rnp-brasil-bg.png');
    this.load.image('arena-internet2000-bg', 'assets/arenas/arena-internet2000-bg.png');
    this.load.image('arena-certbr-bg', 'assets/arenas/arena-certbr-bg.png');
    this.load.image('arena-soc-bg', 'assets/arenas/arena-soc-bg.png');
    this.load.image('arena-pix-spi-bg', 'assets/arenas/arena-pix-spi-bg.png');
  }

  create(): void {
    this.scene.start('GalleryScene', { eraId: DEFAULT_ERA_ID });
  }
}
