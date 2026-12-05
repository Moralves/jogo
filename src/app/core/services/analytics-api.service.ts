import { Injectable, signal } from '@angular/core';

export interface ApiPhaseSummary {
  readonly phaseCode: string;
  readonly phaseName: string;
  readonly uniquePlayers: number;
  readonly activityCount: number;
  readonly totalDurationMs: number;
  readonly averageDurationMs: number;
  readonly passedCount: number;
}

export interface ApiPhaseActivity {
  readonly id: string;
  readonly sessionId: string;
  readonly playerName: string;
  readonly phaseCode: string;
  readonly phaseName: string;
  readonly stage: string;
  readonly actionType: string;
  readonly durationMs: number;
  readonly passed: boolean;
  readonly pointsAwarded: number;
  readonly attempts: number;
  readonly recordedAt: string;
}

export interface ApiAnalyticsReport {
  readonly filterPhaseCode: string;
  readonly totalSessions: number;
  readonly totalActivities: number;
  readonly totalDurationMs: number;
  readonly averageDurationMs: number;
  readonly passedCount: number;
  readonly phaseSummaries: readonly ApiPhaseSummary[];
  readonly activities: readonly ApiPhaseActivity[];
}

export interface RecordPhaseActivityPayload {
  readonly phaseCode: string;
  readonly phaseName: string;
  readonly stage: string;
  readonly actionType: string;
  readonly durationMs: number;
  readonly passed: boolean;
  readonly pointsAwarded: number;
  readonly attempts: number;
}

function resolveApiBaseUrl(): string {
  if (typeof window !== 'undefined' && window.location?.hostname) {
    const protocol = window.location.protocol === 'https:' ? 'https:' : 'http:';
    return `${protocol}//${window.location.hostname}:8080/api`;
  }
  return 'http://localhost:8080/api';
}

const API_BASE_URL = resolveApiBaseUrl();

@Injectable({ providedIn: 'root' })
export class AnalyticsApiService {
  private readonly sessionIdSignal = signal<string | null>(null);
  private readonly apiOnlineSignal = signal<boolean | null>(null);
  private pendingSessionPromise: Promise<string | null> | null = null;

  readonly sessionId = this.sessionIdSignal.asReadonly();
  readonly apiOnline = this.apiOnlineSignal.asReadonly();

  async startSession(playerName: string): Promise<string | null> {
    const trimmed = playerName.trim();
    if (!trimmed) {
      return null;
    }

    this.pendingSessionPromise = (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/sessions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ playerName: trimmed }),
        });
        if (!res.ok) {
          this.apiOnlineSignal.set(false);
          return null;
        }
        const data = (await res.json()) as { id?: string };
        const id = data.id ?? null;
        this.sessionIdSignal.set(id);
        this.apiOnlineSignal.set(true);
        return id;
      } catch {
        this.apiOnlineSignal.set(false);
        return null;
      }
    })();

    return this.pendingSessionPromise;
  }

  async recordActivity(
    playerName: string,
    payload: RecordPhaseActivityPayload
  ): Promise<void> {
    let activeSessionId = this.sessionIdSignal();
    if (!activeSessionId && this.pendingSessionPromise) {
      activeSessionId = await this.pendingSessionPromise;
    }
    if (!activeSessionId) {
      activeSessionId = await this.startSession(playerName);
    }
    if (!activeSessionId) {
      return;
    }

    try {
      const res = await fetch(`${API_BASE_URL}/activities`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: activeSessionId,
          ...payload,
        }),
      });
      this.apiOnlineSignal.set(res.ok);
    } catch {
      this.apiOnlineSignal.set(false);
    }
  }

  async fetchReport(phaseCode?: string): Promise<ApiAnalyticsReport | null> {
    const query =
      phaseCode && phaseCode !== 'ALL'
        ? `?phaseCode=${encodeURIComponent(phaseCode)}`
        : '';
    try {
      const res = await fetch(`${API_BASE_URL}/reports${query}`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) {
        this.apiOnlineSignal.set(false);
        return null;
      }
      this.apiOnlineSignal.set(true);
      return (await res.json()) as ApiAnalyticsReport;
    } catch {
      this.apiOnlineSignal.set(false);
      return null;
    }
  }

  clearSession(): void {
    this.sessionIdSignal.set(null);
    this.pendingSessionPromise = null;
  }
}
