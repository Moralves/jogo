package com.cyberera.analytics.domain.model;

import java.time.Instant;
import java.util.UUID;

public record GameSession(
        UUID id,
        String playerName,
        Instant startedAt
) {
    public static GameSession createNew(String playerName) {
        String normalized = playerName == null ? "" : playerName.trim();
        if (normalized.isEmpty()) {
            throw new IllegalArgumentException("O nome do jogador é obrigatório.");
        }
        return new GameSession(UUID.randomUUID(), normalized, Instant.now());
    }
}
