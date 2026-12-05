package com.cyberera.analytics.application.usecase;

import com.cyberera.analytics.domain.model.GameSession;
import com.cyberera.analytics.domain.port.GameSessionRepositoryPort;

public class StartSessionUseCase {

    private final GameSessionRepositoryPort sessionRepository;

    public StartSessionUseCase(GameSessionRepositoryPort sessionRepository) {
        this.sessionRepository = sessionRepository;
    }

    public GameSession execute(String playerName) {
        GameSession session = GameSession.createNew(playerName);
        return sessionRepository.save(session);
    }
}
