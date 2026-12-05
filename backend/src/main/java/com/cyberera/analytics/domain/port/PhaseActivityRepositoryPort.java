package com.cyberera.analytics.domain.port;

import com.cyberera.analytics.domain.model.PhaseActivity;

import java.util.List;

public interface PhaseActivityRepositoryPort {
    PhaseActivity save(PhaseActivity activity);

    List<PhaseActivity> findAllOrderByRecordedAtDesc();

    List<PhaseActivity> findByPhaseCodeOrderByRecordedAtDesc(String phaseCode);
}
