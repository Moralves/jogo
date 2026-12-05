package com.cyberera.analytics.domain.model;

import java.time.Instant;
import java.util.UUID;

public record PhaseActivity(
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
    public static PhaseActivity createNew(
            UUID sessionId,
            String playerName,
            String phaseCode,
            String phaseName,
            String stage,
            String actionType,
            long durationMs,
            boolean passed,
            int pointsAwarded,
            int attempts
    ) {
        if (sessionId == null) {
            throw new IllegalArgumentException("sessionId é obrigatório.");
        }
        if (phaseCode == null || phaseCode.isBlank()) {
            throw new IllegalArgumentException("phaseCode é obrigatório.");
        }
        return new PhaseActivity(
                UUID.randomUUID(),
                sessionId,
                playerName,
                phaseCode.trim(),
                phaseName == null || phaseName.isBlank() ? phaseCode.trim() : phaseName.trim(),
                stage == null || stage.isBlank() ? "general" : stage.trim(),
                actionType == null || actionType.isBlank() ? "interaction" : actionType.trim(),
                Math.max(0L, durationMs),
                passed,
                Math.max(0, pointsAwarded),
                Math.max(0, attempts),
                Instant.now()
        );
    }
}
