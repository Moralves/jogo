import Phaser from 'phaser';
import { MachineHubSyncState, MachineStatus } from '../../app/domain/models/machine.models';
import { EraDefinition, ExhibitDefinition } from '../data/era.models';

interface ExhibitNode {
  readonly definition: ExhibitDefinition;
  readonly sprite: Phaser.GameObjects.Image;
  readonly glowRing: Phaser.GameObjects.Ellipse;
  readonly statusDot: Phaser.GameObjects.Arc;
  readonly plaqueBg: Phaser.GameObjects.Rectangle;
  readonly plaqueContainer: Phaser.GameObjects.Container;
  readonly stagePips: readonly Phaser.GameObjects.Rectangle[];
  readonly promptBg: Phaser.GameObjects.Rectangle;
  readonly keyCap: Phaser.GameObjects.Rectangle;
  readonly keyText: Phaser.GameObjects.Text;
  readonly actionText: Phaser.GameObjects.Text;
  readonly promptContainer: Phaser.GameObjects.Container;
  readonly promptBaseY: number;
}

const STATUS_COLORS: Record<MachineStatus, number> = {
  CRITICAL: 0xe05a4f,
  PARTIAL: 0xe8a849,
  STABILIZED: 0x38e58c,
};

const LOCKED_COLOR = 0x5c6b78;

export class ExhibitInteractionSystem {
  private readonly nodes: ExhibitNode[] = [];
  private readonly visitedIds = new Set<string>();
  private readonly machineStatuses = new Map<string, MachineHubSyncState>();
  private activeExhibit: ExhibitDefinition | null = null;
  private elapsed = 0;

  constructor(
    scene: Phaser.Scene,
    era: EraDefinition,
    onPointerInteract: (exhibitId: string) => void
  ) {
    for (const def of era.exhibits) {
      const glowRing = scene.add
        .ellipse(def.worldX, era.floorY + 4, 172, 26, STATUS_COLORS.CRITICAL, 0.18)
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

      const plaqueBg = scene.add
        .rectangle(0, 0, 148, 42, 0x0e141b, 0.94)
        .setStrokeStyle(1.5, STATUS_COLORS.CRITICAL, 0.78);

      const statusDot = scene.add.circle(-58, -7, 4.5, STATUS_COLORS.CRITICAL, 0.95);

      const yearText = scene.add
        .text(8, -7, def.year, {
          fontFamily: '"Cascadia Code", Consolas, monospace',
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#EDF2F4',
        })
        .setOrigin(0.5);

      // 3 mini progress pips: Attack -> Defense -> Brazil Bonus
      const stagePips: Phaser.GameObjects.Rectangle[] = [
        scene.add.rectangle(-28, 10, 22, 4, 0x283542, 1),
        scene.add.rectangle(0, 10, 22, 4, 0x283542, 1),
        scene.add.rectangle(28, 10, 22, 4, 0x283542, 1),
      ];

      const plaqueContainer = scene.add
        .container(def.worldX, era.floorY + 38, [plaqueBg, statusDot, yearText, ...stagePips])
        .setDepth(32);

      const spriteDisplayHeight = sprite.displayHeight || 210;
      const promptBaseY = era.floorY - spriteDisplayHeight - 28;
      const promptBg = scene.add
        .rectangle(0, 0, 166, 34, 0x0b1117, 0.95)
        .setStrokeStyle(1.5, 0x38e58c, 0.95);

      const keyCap = scene.add.rectangle(-58, 0, 24, 22, 0x38e58c, 1);

      const keyText = scene.add
        .text(-58, 0, 'E', {
          fontFamily: '"Cascadia Code", Consolas, monospace',
          fontSize: '14px',
          fontStyle: 'bold',
          color: '#0A0E12',
        })
        .setOrigin(0.5);

      const actionText = scene.add
        .text(14, 0, 'ACESSAR', {
          fontFamily: '"Segoe UI", system-ui, sans-serif',
          fontSize: '12px',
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
        plaqueBg,
        plaqueContainer,
        stagePips,
        promptBg,
        keyCap,
        keyText,
        actionText,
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
      const sync = this.machineStatuses.get(node.definition.id);
      const isLocked = sync?.locked ?? false;
      const status: MachineStatus =
        sync?.status ?? (this.visitedIds.has(node.definition.id) ? 'STABILIZED' : 'CRITICAL');
      const completedStages = sync?.completedStages ?? 0;
      const nodeColor = isLocked ? LOCKED_COLOR : STATUS_COLORS[status];

      const isFocused = !inputLocked && closest?.definition.id === node.definition.id;

      node.sprite.setAlpha(isLocked ? 0.58 : 1);
      node.plaqueBg.setStrokeStyle(1.5, nodeColor, isLocked ? 0.45 : 0.85);
      node.statusDot.setFillStyle(nodeColor, isLocked ? 0.6 : 0.95);
      node.glowRing.setFillStyle(nodeColor);

      node.stagePips.forEach((pip, idx) => {
        const filled = idx < completedStages;
        pip.setFillStyle(filled ? 0x38e58c : 0x283542, filled ? 1 : 0.85);
      });

      node.promptContainer.setVisible(isFocused);
      if (isFocused) {
        const promptAccent = isLocked ? 0xe8a849 : 0x38e58c;
        node.promptBg.setStrokeStyle(1.5, promptAccent, 0.95);
        node.keyCap.setFillStyle(promptAccent, 1);
        node.keyText.setText(isLocked ? '!' : 'E');
        node.actionText.setText(isLocked ? 'BLOQUEADA' : 'ACESSAR');

        node.promptContainer.setAlpha(0.88 + pulse * 0.12);
        node.promptContainer.y = node.promptBaseY - pulse * 5;
        node.glowRing.setAlpha((isLocked ? 0.14 : 0.28) + pulse * 0.18);
        node.glowRing.setScale(1.06 + pulse * 0.05, 1.05);
      } else {
        const idleAlpha = isLocked ? 0.08 : status === 'CRITICAL' ? 0.16 + pulse * 0.08 : 0.14;
        node.glowRing.setAlpha(idleAlpha);
        node.glowRing.setScale(1, 1);
      }
    }

    const nextActive = closest?.definition ?? null;
    const changed = nextActive?.id !== this.activeExhibit?.id;
    this.activeExhibit = nextActive;
    return changed ? nextActive : (undefined as unknown as ExhibitDefinition | null);
  }

  evaluateProximity(
    playerX: number,
    deltaMs: number,
    inputLocked: boolean
  ): {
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

  setMachineStatuses(statuses: readonly MachineHubSyncState[]): void {
    this.machineStatuses.clear();
    for (const item of statuses) {
      this.machineStatuses.set(item.machineId, item);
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
    this.machineStatuses.clear();
    this.activeExhibit = null;
  }
}
