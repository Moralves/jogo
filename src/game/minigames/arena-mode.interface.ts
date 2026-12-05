import Phaser from 'phaser';
import { ArenaDiagnosticTag, MachineId } from '../../app/domain/models/machine.models';
import { ArenaSkillModifiers } from '../../app/domain/models/skill.models';

export type ArenaMinigameKind = 'attack' | 'defense' | 'brazil';

export interface ArenaFinishPayload {
  readonly passed: boolean;
  readonly scoreBonus: number;
  readonly summaryMetric: string;
  readonly diagnosticTag?: ArenaDiagnosticTag;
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
  readonly secondaryPressed: boolean;
  readonly dashPressed: boolean;
  readonly slotPressed: 1 | 2 | 3 | null;
  readonly pointerX: number;
  readonly pointerY: number;
  readonly pointerDown: boolean;
  readonly pointerActive: boolean;
}

export interface ArenaDashOptions {
  readonly durationSec?: number;
  readonly speed?: number;
  readonly cooldownSec?: number;
  readonly tint?: number;
  readonly horizontalOnly?: boolean;
}

export interface ArenaSfxApi {
  playHit(combo?: number): void;
  playLock(step?: number): void;
  playDash(): void;
  playError(): void;
  playPowerup(): void;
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
  readonly sfx: ArenaSfxApi;
  readonly modifiers: ArenaSkillModifiers;
  setPlayerMotion(vx: number, vy: number, dtSec: number, bounds?: Phaser.Geom.Rectangle): void;
  triggerMatrixDash(dirX: number, dirY: number, opts?: ArenaDashOptions): boolean;
  isDashing(): boolean;
  getDashCooldown(): number;
  getDashVelocity(): { readonly vx: number; readonly vy: number };
  updateHud(snapshot: ArenaHudSnapshot): void;
  spawnFloatingText(x: number, y: number, text: string, colorHex?: string): void;
  showConceptTicker(text: string, colorHex?: string): void;
  spawnPulseRing(x: number, y: number, radius: number, color: number): void;
  spawnBurst(x: number, y: number, color: number, count?: number): void;
  spawnAfterimage(tint?: number): void;
  hitStop(durationMs?: number): void;
  flashScreen(color?: number, alpha?: number, durationMs?: number): void;
  addCombo(): number;
  resetCombo(): void;
  getCombo(): number;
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
  readonly theme?: 'museum' | 'brazil';
  readonly supportsDash?: boolean;
  create(ctx: ArenaContext): void;
  update(ctx: ArenaContext, dtSec: number, timeRemainingSec: number): void;
  destroy(): void;
}
