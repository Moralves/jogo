package com.cyberera.analytics.infrastructure.persistence;

import com.cyberera.analytics.domain.model.PhaseActivity;
import com.cyberera.analytics.domain.port.PhaseActivityRepositoryPort;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public class JpaPhaseActivityRepositoryAdapter implements PhaseActivityRepositoryPort {

    private final SpringDataPhaseActivityRepository jpaRepository;

    public JpaPhaseActivityRepositoryAdapter(SpringDataPhaseActivityRepository jpaRepository) {
        this.jpaRepository = jpaRepository;
    }

    @Override
    public PhaseActivity save(PhaseActivity activity) {
        PhaseActivityJpaEntity entity = new PhaseActivityJpaEntity(
                activity.id(),
                activity.sessionId(),
                activity.playerName(),
                activity.phaseCode(),
                activity.phaseName(),
                activity.stage(),
                activity.actionType(),
                activity.durationMs(),
                activity.passed(),
                activity.pointsAwarded(),
                activity.attempts(),
                activity.recordedAt()
        );
        return toDomain(jpaRepository.save(entity));
    }

    @Override
    public List<PhaseActivity> findAllOrderByRecordedAtDesc() {
        return jpaRepository.findAllByOrderByRecordedAtDesc().stream()
                .map(this::toDomain)
                .toList();
    }

    @Override
    public List<PhaseActivity> findByPhaseCodeOrderByRecordedAtDesc(String phaseCode) {
        return jpaRepository.findByPhaseCodeOrderByRecordedAtDesc(phaseCode).stream()
                .map(this::toDomain)
                .toList();
    }

    private PhaseActivity toDomain(PhaseActivityJpaEntity entity) {
        return new PhaseActivity(
                entity.getId(),
                entity.getSessionId(),
                entity.getPlayerName(),
                entity.getPhaseCode(),
                entity.getPhaseName(),
                entity.getStage(),
                entity.getActionType(),
                entity.getDurationMs(),
                entity.isPassed(),
                entity.getPointsAwarded(),
                entity.getAttempts(),
                entity.getRecordedAt()
        );
    }
}
