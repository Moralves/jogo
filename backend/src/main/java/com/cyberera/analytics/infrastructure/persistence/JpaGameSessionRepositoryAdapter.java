package com.cyberera.analytics.infrastructure.persistence;

import com.cyberera.analytics.domain.model.GameSession;
import com.cyberera.analytics.domain.port.GameSessionRepositoryPort;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public class JpaGameSessionRepositoryAdapter implements GameSessionRepositoryPort {

    private final SpringDataGameSessionRepository jpaRepository;

    public JpaGameSessionRepositoryAdapter(SpringDataGameSessionRepository jpaRepository) {
        this.jpaRepository = jpaRepository;
    }

    @Override
    public GameSession save(GameSession session) {
        GameSessionJpaEntity entity = new GameSessionJpaEntity(
                session.id(),
                session.playerName(),
                session.startedAt()
        );
        GameSessionJpaEntity saved = jpaRepository.save(entity);
        return new GameSession(saved.getId(), saved.getPlayerName(), saved.getStartedAt());
    }

    @Override
    public Optional<GameSession> findById(UUID id) {
        return jpaRepository.findById(id)
                .map(e -> new GameSession(e.getId(), e.getPlayerName(), e.getStartedAt()));
    }

    @Override
    public long countAll() {
        return jpaRepository.count();
    }
}
