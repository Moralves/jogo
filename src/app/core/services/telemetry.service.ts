import { Injectable, signal } from '@angular/core';
import { DEFAULT_CHARACTER_ID } from '../../domain/data/characters.data';
import { CharacterId } from '../../domain/models/character.models';
import {
  AnalystProfile,
  MachineId,
  MinigameKind,
} from '../../domain/models/machine.models';
import { SkillId } from '../../domain/models/skill.models';

export type TelemetryEventType =
  | 'session_started'
  | 'machine_opened'
  | 'stage_attempt'
  | 'machine_stabilized'
  | 'skill_unlocked'
  | 'soc_decision_validated'
  | 'audit_report_viewed'
  | 'session_restarted';

export interface TelemetryEvent {
  readonly id: string;
  readonly type: TelemetryEventType;
  readonly timestampIso: string;
  readonly analystNickname: string;
  readonly registrationId: string;
  readonly characterId?: CharacterId;
  readonly machineId?: MachineId;
  readonly stageKind?: MinigameKind;
  readonly skillId?: SkillId;
  readonly totalUnlocked?: number;
  readonly passed?: boolean;
  readonly responseTimeMs?: number;
  readonly pointsAwarded?: number;
  readonly freeMode?: boolean;
}

/**
 * Clean transport abstraction so Construção de Software II can plug in an HTTP Analytics API
 * while CYBER ERA remains 100% static/offline by default.
 */
export interface TelemetryTransport {
  readonly name: string;
  loadAll(): readonly TelemetryEvent[];
  append(event: TelemetryEvent): void;
  clear(): void;
}

const STORAGE_KEY = 'cyber_era_soc_telemetry_v1';

export class LocalStorageTelemetryTransport implements TelemetryTransport {
  readonly name = 'local-storage-static';

  loadAll(): readonly TelemetryEvent[] {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return [];
      }
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as TelemetryEvent[]) : [];
    } catch {
      return [];
    }
  }

  append(event: TelemetryEvent): void {
    try {
      const next = [...this.loadAll(), event].slice(-250);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Gracefully ignore storage quota or private-mode restrictions
    }
  }

  clear(): void {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Gracefully ignore storage restrictions
    }
  }
}

@Injectable({ providedIn: 'root' })
export class TelemetryService {
  private readonly transport: TelemetryTransport = new LocalStorageTelemetryTransport();
  private readonly eventsSignal = signal<readonly TelemetryEvent[]>(this.transport.loadAll());
  private analyst: AnalystProfile = {
    nickname: 'ANALISTA',
    registrationId: 'SOC-001',
    characterId: DEFAULT_CHARACTER_ID,
  };

  readonly events = this.eventsSignal.asReadonly();
  readonly transportName = this.transport.name;

  setAnalyst(profile: AnalystProfile): void {
    this.analyst = profile;
  }

  track(
    type: TelemetryEventType,
    details: {
      readonly machineId?: MachineId;
      readonly stageKind?: MinigameKind;
      readonly skillId?: SkillId;
      readonly totalUnlocked?: number;
      readonly passed?: boolean;
      readonly responseTimeMs?: number;
      readonly pointsAwarded?: number;
      readonly freeMode?: boolean;
    } = {}
  ): TelemetryEvent {
    const event: TelemetryEvent = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      type,
      timestampIso: new Date().toISOString(),
      analystNickname: this.analyst.nickname,
      registrationId: this.analyst.registrationId,
      characterId: this.analyst.characterId,
      ...details,
    };

    this.transport.append(event);
    this.eventsSignal.set([...this.eventsSignal(), event].slice(-250));
    return event;
  }

  exportAsJson(): string {
    return JSON.stringify(
      {
        schema: 'cyber-era-analytics-v1',
        transport: this.transport.name,
        exportedAt: new Date().toISOString(),
        eventCount: this.eventsSignal().length,
        events: this.eventsSignal(),
      },
      null,
      2
    );
  }

  clearHistory(): void {
    this.transport.clear();
    this.eventsSignal.set([]);
  }
}
