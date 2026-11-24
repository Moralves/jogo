import Phaser from 'phaser';
import { EraDefinition, ExhibitDefinition } from '../data/era.models';

interface ExhibitNode {
  readonly definition: ExhibitDefinition;
  readonly sprite: Phaser.GameObjects.Image;
  readonly glowRing: Phaser.GameObjects.Ellipse;
  readonly statusDot: Phaser.GameObjects.Arc;
  readonly plaqueContainer: Phaser.GameObjects.Container;
  readonly promptContainer: Phaser.GameObjects.Container;
  readonly promptBaseY: number;
}

export class ExhibitInteractionSystem {
  private readonly nodes: ExhibitNode[] = [];
  private readonly visitedIds = new Set<string>();
  private activeExhibit: ExhibitDefinition | null = null;
  private elapsed = 0;

  constructor(
    scene: Phaser.Scene,
    era: EraDefinition,
    onPointerInteract: (exhibitId: string) => void
  ) {
    for (const def of era.exhibits) {
      const glowRing = scene.add
        .ellipse(def.worldX, era.floorY + 4, 178, 26, def.accentColor, 0.16)
        .setDepth(22)
        .setBlendMode(Phaser.BlendModes.ADD);

      const sprite = scene.add
        .image(def.worldX, era.floorY + 2, def.textureKey)
        .setOrigin(0.5, 0.97)
        .setScale(def.displayScale)
        .setDepth(28)
        .setInteractive({ useHandCursor: true });

      sprite.on('pointerdown', () => {
        if (this.activeExhibit?.id === def.id) {
          onPointerInteract(def.id);
        }
      });

      // Museum brass/slate floor plaque badge (minimalist year indicator, high contrast)
      const plaqueBg = scene.add
        .rectangle(0, 0, 108, 30, 0x0e141b, 0.92)
        .setStrokeStyle(1.5, def.accentColor, 0.72);

      const statusDot = scene.add.circle(-38, 0, 4.5, def.accentColor, 0.9);

      const yearText = scene.add
        .text(6, 0, def.year, {
          fontFamily: '"Cascadia Code", Consolas, monospace',
          fontSize: '15px',
          fontStyle: 'bold',
          color: '#EDF2F4',
        })
        .setOrigin(0.5);

      const plaqueContainer = scene.add
        .container(def.worldX, era.floorY + 34, [plaqueBg, statusDot, yearText])
        .setDepth(32);

      // Floating proximity prompt: [E] EXAMINAR positioned cleanly above each exhibit sprite
      const spriteDisplayHeight = sprite.displayHeight || 224;
      const promptBaseY = era.floorY - spriteDisplayHeight - 28;
      const promptBg = scene.add
        .rectangle(0, 0, 152, 34, 0x0b1117, 0.94)
        .setStrokeStyle(1.5, 0x38e58c, 0.95);

      const keyCap = scene.add
        .rectangle(-49, 0, 24, 22, 0x38e58c, 1);

      const keyText = scene.add
        .text(-49, 0, 'E', {
          fontFamily: '"Cascadia Code", Consolas, monospace',
          fontSize: '14px',
          fontStyle: 'bold',
          color: '#0A0E12',
        })
        .setOrigin(0.5);

      const actionText = scene.add
        .text(14, 0, 'EXAMINAR', {
          fontFamily: '"Segoe UI", system-ui, sans-serif',
          fontSize: '13px',
          fontStyle: 'bold',
          color: '#EDF2F4',
          letterSpacing: 1,
        })
        .setOrigin(0.5);

      const promptContainer = scene.add
        .container(def.worldX, promptBaseY, [promptBg, keyCap, keyText, actionText])
        .setDepth(50)
        .setVisible(false)
        .setAlpha(0);

      this.nodes.push({
        definition: def,
        sprite,
        glowRing,
        statusDot,
        plaqueContainer,
        promptContainer,
        promptBaseY,
      });
    }
  }

  update(playerX: number, deltaMs: number, inputLocked: boolean): ExhibitDefinition | null {
    this.elapsed += deltaMs * 0.001;

    let closest: ExhibitNode | null = null;
    let closestDist = Number.POSITIVE_INFINITY;

    for (const node of this.nodes) {
      const dist = Math.abs(playerX - node.definition.worldX);
      if (dist <= node.definition.interactRadius && dist < closestDist) {
        closest = node;
        closestDist = dist;
      }
    }

    const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 3.8);

    for (const node of this.nodes) {
      const isFocused = !inputLocked && closest?.definition.id === node.definition.id;
      const isVisited = this.visitedIds.has(node.definition.id);

      node.promptContainer.setVisible(isFocused);
      if (isFocused) {
        node.promptContainer.setAlpha(0.88 + pulse * 0.12);
        node.promptContainer.y = node.promptBaseY - pulse * 5;
        node.glowRing.setAlpha(0.28 + pulse * 0.18);
        node.glowRing.setScale(1.06 + pulse * 0.05, 1.05);
      } else {
        node.glowRing.setAlpha(isVisited ? 0.12 : 0.16);
        node.glowRing.setScale(1, 1);
      }

      node.statusDot.setFillStyle(isVisited ? 0x38e58c : node.definition.accentColor, isVisited ? 1 : 0.8);
    }

    const nextActive = closest?.definition ?? null;
    const changed = nextActive?.id !== this.activeExhibit?.id;
    this.activeExhibit = nextActive;
    return changed ? nextActive : undefined as unknown as ExhibitDefinition | null;
  }

  evaluateProximity(playerX: number, deltaMs: number, inputLocked: boolean): {
    readonly changed: boolean;
    readonly active: ExhibitDefinition | null;
  } {
    const previousId = this.activeExhibit?.id ?? null;
    this.update(playerX, deltaMs, inputLocked);
    const currentId = this.activeExhibit?.id ?? null;
    return {
      changed: previousId !== currentId,
      active: this.activeExhibit,
    };
  }

  getActiveExhibit(): ExhibitDefinition | null {
    return this.activeExhibit;
  }

  setVisitedIds(ids: readonly string[]): void {
    this.visitedIds.clear();
    for (const id of ids) {
      this.visitedIds.add(id);
    }
  }

  destroy(): void {
    for (const node of this.nodes) {
      node.sprite.destroy();
      node.glowRing.destroy();
      node.plaqueContainer.destroy();
      node.promptContainer.destroy();
    }
    this.nodes.length = 0;
    this.visitedIds.clear();
    this.activeExhibit = null;
  }
}
