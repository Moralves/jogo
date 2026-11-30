import Phaser from 'phaser';
import { BootScene } from '../scenes/boot.scene';
import { CyberArenaScene } from '../scenes/cyber-arena.scene';
import { GalleryScene } from '../scenes/gallery.scene';

export const LOGICAL_WIDTH = 1280;
export const LOGICAL_HEIGHT = 720;

export function createPhaserConfig(parent: HTMLElement): Phaser.Types.Core.GameConfig {
  return {
    type: Phaser.AUTO,
    parent,
    width: LOGICAL_WIDTH,
    height: LOGICAL_HEIGHT,
    backgroundColor: '#0A0E12',
    pixelArt: true,
    antialias: false,
    roundPixels: true,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: LOGICAL_WIDTH,
      height: LOGICAL_HEIGHT,
    },
    scene: [BootScene, GalleryScene, CyberArenaScene],
  };
}
