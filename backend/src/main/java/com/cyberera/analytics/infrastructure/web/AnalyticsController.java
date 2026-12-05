package com.cyberera.analytics.infrastructure.web;

import com.cyberera.analytics.application.usecase.GeneratePhaseReportUseCase;
import com.cyberera.analytics.application.usecase.RecordPhaseActivityUseCase;
import com.cyberera.analytics.application.usecase.StartSessionUseCase;
import com.cyberera.analytics.domain.model.AnalyticsReport;
import com.cyberera.analytics.domain.model.GameSession;
import com.cyberera.analytics.domain.model.PhaseActivity;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api")
public class AnalyticsController {

    private final StartSessionUseCase startSessionUseCase;
    private final RecordPhaseActivityUseCase recordPhaseActivityUseCase;
    private final GeneratePhaseReportUseCase generatePhaseReportUseCase;

    public AnalyticsController(
            StartSessionUseCase startSessionUseCase,
            RecordPhaseActivityUseCase recordPhaseActivityUseCase,
            GeneratePhaseReportUseCase generatePhaseReportUseCase
    ) {
        this.startSessionUseCase = startSessionUseCase;
        this.recordPhaseActivityUseCase = recordPhaseActivityUseCase;
        this.generatePhaseReportUseCase = generatePhaseReportUseCase;
    }

    public record StartSessionRequest(
            @NotBlank(message = "Informe o nome do jogador.")
            String playerName
    ) {
    }

    public record RecordActivityRequest(
            @NotNull UUID sessionId,
            @NotBlank String phaseCode,
            String phaseName,
            String stage,
            String actionType,
            @Min(0) long durationMs,
            boolean passed,
            @Min(0) int pointsAwarded,
            @Min(0) int attempts
    ) {
    }

    @GetMapping("/health")
    public Map<String, String> health() {
        return Map.of("status", "UP", "service", "cyber-era-analytics-api");
    }

    @PostMapping("/sessions")
    public ResponseEntity<GameSession> startSession(@Valid @RequestBody StartSessionRequest request) {
        GameSession created = startSessionUseCase.execute(request.playerName());
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PostMapping("/activities")
    public ResponseEntity<PhaseActivity> recordActivity(@Valid @RequestBody RecordActivityRequest request) {
        PhaseActivity saved = recordPhaseActivityUseCase.execute(
                new RecordPhaseActivityUseCase.Command(
                        request.sessionId(),
                        request.phaseCode(),
                        request.phaseName(),
                        request.stage(),
                        request.actionType(),
                        request.durationMs(),
                        request.passed(),
                        request.pointsAwarded(),
                        request.attempts()
                )
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @GetMapping("/reports")
    public AnalyticsReport getReport(@RequestParam(name = "phaseCode", required = false) String phaseCode) {
        return generatePhaseReportUseCase.execute(phaseCode);
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> handleIllegalArgument(IllegalArgumentException ex) {
        return ResponseEntity.badRequest().body(Map.of("error", ex.getMessage()));
    }
}
