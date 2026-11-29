package com.cyberera.analytics.infrastructure.persistence;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface SpringDataGameSessionRepository extends JpaRepository<GameSessionJpaEntity, UUID> {
}
