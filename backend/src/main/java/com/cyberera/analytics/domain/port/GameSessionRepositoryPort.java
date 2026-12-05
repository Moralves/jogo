package com.cyberera.analytics.domain.port;

import com.cyberera.analytics.domain.model.GameSession;

import java.util.Optional;
import java.util.UUID;

public interface GameSessionRepositoryPort {
    GameSession save(GameSession session);

    Optional<GameSession> findById(UUID id);

    long countAll();
}
