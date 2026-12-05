import { ArenaPrototypeId } from '../../app/domain/entities/arena-debrief';
import { CharacterId } from '../../app/domain/models/character.models';
import {
  ArenaDiagnosticTag,
  MachineHubSyncState,
  MachineId,
} from '../../app/domain/models/machine.models';
import { ArenaSkillModifiers, SkillId } from '../../app/domain/models/skill.models';
import { ExhibitDefinition } from '../data/era.models';

export interface GameEventMap {
  'game:scene-ready': { readonly eraId: string; readonly totalExhibits: number };
  'game:asset-error': { readonly key: string; readonly url: string };
  'game:proximity-changed': { readonly exhibit: ExhibitDefinition | null };
  'game:exhibit-interact': { readonly exhibitId: string };
  'game:arena-finished': {
    readonly machineId: MachineId;
    readonly prototypeId: ArenaPrototypeId;
    readonly kind: 'attack' | 'defense' | 'brazil';
    readonly passed: boolean;
    readonly scoreBonus: number;
    readonly responseTimeMs: number;
    readonly summaryMetric: string;
    readonly diagnosticTag?: ArenaDiagnosticTag;
  };
  'ui:set-input-locked': { readonly locked: boolean };
  'ui:set-character': { readonly characterId: CharacterId };
  'ui:restart-era': { readonly eraId: string };
  'ui:trigger-interact': undefined;
  'ui:mark-visited': { readonly visitedIds: readonly string[] };
  'ui:sync-machine-statuses': { readonly machines: readonly MachineHubSyncState[] };
  'ui:sync-skills': {
    readonly unlockedSkillIds: readonly SkillId[];
    readonly modifiers: ArenaSkillModifiers;
  };
  'ui:focus-machine': { readonly machineId: string };
  'ui:start-arena': {
    readonly prototypeId: ArenaPrototypeId;
    readonly characterId: CharacterId;
    readonly unlockedSkillIds: readonly SkillId[];
    readonly modifiers: ArenaSkillModifiers;
  };
  'ui:set-arena-paused': { readonly paused: boolean };
  'ui:restart-arena': undefined;
  'ui:abort-arena': undefined;
}

export type GameEventName = keyof GameEventMap;
export type GameEventHandler<K extends GameEventName> = (payload: GameEventMap[K]) => void;

class TypedGameEventBus {
  private readonly listeners = new Map<GameEventName, Set<GameEventHandler<never>>>();

  on<K extends GameEventName>(event: K, handler: GameEventHandler<K>): () => void {
    let bucket = this.listeners.get(event);
    if (!bucket) {
      bucket = new Set();
      this.listeners.set(event, bucket);
    }
    bucket.add(handler as GameEventHandler<never>);
    return () => this.off(event, handler);
  }

  off<K extends GameEventName>(event: K, handler: GameEventHandler<K>): void {
    const bucket = this.listeners.get(event);
    if (!bucket) {
      return;
    }
    bucket.delete(handler as GameEventHandler<never>);
    if (bucket.size === 0) {
      this.listeners.delete(event);
    }
  }

  emit<K extends GameEventName>(event: K, payload: GameEventMap[K]): void {
    const bucket = this.listeners.get(event);
    if (!bucket) {
      return;
    }
    for (const listener of Array.from(bucket)) {
      (listener as GameEventHandler<K>)(payload);
    }
  }

  listenerCount(event?: GameEventName): number {
    if (event) {
      return this.listeners.get(event)?.size ?? 0;
    }
    let total = 0;
    for (const bucket of this.listeners.values()) {
      total += bucket.size;
    }
    return total;
  }

  clear(): void {
    this.listeners.clear();
  }
}

export const gameEventBus = new TypedGameEventBus();
