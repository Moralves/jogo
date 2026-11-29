package com.cyberera.analytics.application.usecase;

import com.cyberera.analytics.domain.model.GameSession;
import com.cyberera.analytics.domain.model.PhaseActivity;
import com.cyberera.analytics.domain.port.GameSessionRepositoryPort;
import com.cyberera.analytics.domain.port.PhaseActivityRepositoryPort;

import java.util.UUID;

public class RecordPhaseActivityUseCase {

    private final GameSessionRepositoryPort sessionRepository;
    private final PhaseActivityRepositoryPort activityRepository;

    public RecordPhaseActivityUseCase(
            GameSessionRepositoryPort sessionRepository,
            PhaseActivityRepositoryPort activityRepository
    ) {
        this.sessionRepository = sessionRepository;
        this.activityRepository = activityRepository;
    }

    public record Command(
            UUID sessionId,
            String phaseCode,
            String phaseName,
            String stage,
            String actionType,
            long durationMs,
            boolean passed,
            int pointsAwarded,
            int attempts
    ) {
    }

    public PhaseActivity execute(Command command) {
        GameSession session = sessionRepository.findById(command.sessionId())
                .orElseThrow(() -> new IllegalArgumentException(
                        "Sessão não encontrada: " + command.sessionId()
                ));

        PhaseActivity activity = PhaseActivity.createNew(
                session.id(),
                session.playerName(),
                command.phaseCode(),
                command.phaseName(),
                command.stage(),
                command.actionType(),
                command.durationMs(),
                command.passed(),
                command.pointsAwarded(),
                command.attempts()
        );

        return activityRepository.save(activity);
    }
}
