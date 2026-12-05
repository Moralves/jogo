package com.cyberera.analytics.infrastructure.persistence;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "game_sessions")
public class GameSessionJpaEntity {

    @Id
    private UUID id;

    @Column(name = "player_name", nullable = false, length = 80)
    private String playerName;

    @Column(name = "started_at", nullable = false)
    private Instant startedAt;

    protected GameSessionJpaEntity() {
    }

    public GameSessionJpaEntity(UUID id, String playerName, Instant startedAt) {
        this.id = id;
        this.playerName = playerName;
        this.startedAt = startedAt;
    }

    public UUID getId() {
        return id;
    }

    public String getPlayerName() {
        return playerName;
    }

    public Instant getStartedAt() {
        return startedAt;
    }
}
