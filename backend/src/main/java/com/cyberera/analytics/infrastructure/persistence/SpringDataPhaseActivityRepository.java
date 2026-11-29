package com.cyberera.analytics.infrastructure.persistence;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface SpringDataPhaseActivityRepository extends JpaRepository<PhaseActivityJpaEntity, UUID> {

    List<PhaseActivityJpaEntity> findAllByOrderByRecordedAtDesc();

    List<PhaseActivityJpaEntity> findByPhaseCodeOrderByRecordedAtDesc(String phaseCode);
}
