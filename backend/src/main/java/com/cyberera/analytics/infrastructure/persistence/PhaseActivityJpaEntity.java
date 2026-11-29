package com.cyberera.analytics.infrastructure.persistence;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "phase_activities")
public class PhaseActivityJpaEntity {

    @Id
    private UUID id;

    @Column(name = "session_id", nullable = false)
    private UUID sessionId;

    @Column(name = "player_name", nullable = false, length = 80)
    private String playerName;

    @Column(name = "phase_code", nullable = false, length = 40)
    private String phaseCode;

    @Column(name = "phase_name", nullable = false, length = 120)
    private String phaseName;

    @Column(name = "stage", nullable = false, length = 40)
    private String stage;

    @Column(name = "action_type", nullable = false, length = 50)
    private String actionType;

    @Column(name = "duration_ms", nullable = false)
    private long durationMs;

    @Column(name = "passed", nullable = false)
    private boolean passed;

    @Column(name = "points_awarded", nullable = false)
    private int pointsAwarded;

    @Column(name = "attempts", nullable = false)
    private int attempts;

    @Column(name = "recorded_at", nullable = false)
    private Instant recordedAt;

    protected PhaseActivityJpaEntity() {
    }

    public PhaseActivityJpaEntity(
            UUID id,
            UUID sessionId,
            String playerName,
            String phaseCode,
            String phaseName,
            String stage,
            String actionType,
            long durationMs,
            boolean passed,
            int pointsAwarded,
            int attempts,
            Instant recordedAt
    ) {
        this.id = id;
        this.sessionId = sessionId;
        this.playerName = playerName;
        this.phaseCode = phaseCode;
        this.phaseName = phaseName;
        this.stage = stage;
        this.actionType = actionType;
        this.durationMs = durationMs;
        this.passed = passed;
        this.pointsAwarded = pointsAwarded;
        this.attempts = attempts;
        this.recordedAt = recordedAt;
    }

    public UUID getId() {
        return id;
    }

    public UUID getSessionId() {
        return sessionId;
    }

    public String getPlayerName() {
        return playerName;
    }

    public String getPhaseCode() {
        return phaseCode;
    }

    public String getPhaseName() {
        return phaseName;
    }

    public String getStage() {
        return stage;
    }

    public String getActionType() {
        return actionType;
    }

    public long getDurationMs() {
        return durationMs;
    }

    public boolean isPassed() {
        return passed;
    }

    public int getPointsAwarded() {
        return pointsAwarded;
    }

    public int getAttempts() {
        return attempts;
    }

    public Instant getRecordedAt() {
        return recordedAt;
    }
}
