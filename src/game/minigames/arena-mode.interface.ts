import Phaser from 'phaser';
import { MachineId } from '../../app/domain/models/machine.models';

export type ArenaMinigameKind = 'attack' | 'defense';

export interface ArenaFinishPayload {
  readonly passed: boolean;
  readonly scoreBonus: number;
  readonly summaryMetric: string;
}

export interface ArenaHudSnapshot {
  readonly progressPercent: number;
  readonly progressLabel: string;
  readonly timeRemainingSec: number;
  readonly statusText: string;
  readonly statusColorHex?: string;
}

export interface ArenaInputState {
  readonly left: boolean;
  readonly right: boolean;
  readonly up: boolean;
  readonly down: boolean;
  readonly actionPressed: boolean;
  readonly actionHeld: boolean;
}

export interface ArenaContext {
  readonly scene: Phaser.Scene;
  readonly width: number;
  readonly height: number;
  readonly machineId: MachineId;
  readonly kind: ArenaMinigameKind;
  readonly player: Phaser.GameObjects.Sprite;
  readonly playerShadow: Phaser.GameObjects.Ellipse;
  readonly input: ArenaInputState;
  setPlayerMotion(vx: number, vy: number, dtSec: number, bounds?: Phaser.Geom.Rectangle): void;
  updateHud(snapshot: ArenaHudSnapshot): void;
  spawnFloatingText(x: number, y: number, text: string, colorHex?: string): void;
  spawnPulseRing(x: number, y: number, radius: number, color: number): void;
  spawnBurst(x: number, y: number, color: number, count?: number): void;
  shakeCamera(intensity?: number, durationMs?: number): void;
  finish(payload: ArenaFinishPayload): void;
}

export interface ArenaMode {
  readonly title: string;
  readonly subtitle: string;
  readonly objectiveText: string;
  readonly controlsText: string;
  readonly accentColor: number;
  readonly durationSec: number;
  create(ctx: ArenaContext): void;
  update(ctx: ArenaContext, dtSec: number, timeRemainingSec: number): void;
  destroy(): void;
}
