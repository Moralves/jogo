package com.cyberera.analytics.application.usecase;

import com.cyberera.analytics.domain.model.AnalyticsReport;
import com.cyberera.analytics.domain.model.PhaseActivity;
import com.cyberera.analytics.domain.port.GameSessionRepositoryPort;
import com.cyberera.analytics.domain.port.PhaseActivityRepositoryPort;

import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

public class GeneratePhaseReportUseCase {

    private final GameSessionRepositoryPort sessionRepository;
    private final PhaseActivityRepositoryPort activityRepository;

    public GeneratePhaseReportUseCase(
            GameSessionRepositoryPort sessionRepository,
            PhaseActivityRepositoryPort activityRepository
    ) {
        this.sessionRepository = sessionRepository;
        this.activityRepository = activityRepository;
    }

    public AnalyticsReport execute(String phaseCodeFilter) {
        String normalizedFilter = normalizeFilter(phaseCodeFilter);

        List<PhaseActivity> activities = normalizedFilter == null
                ? activityRepository.findAllOrderByRecordedAtDesc()
                : activityRepository.findByPhaseCodeOrderByRecordedAtDesc(normalizedFilter);

        long totalActivities = activities.size();
        long totalDurationMs = activities.stream().mapToLong(PhaseActivity::durationMs).sum();
        long averageDurationMs = totalActivities == 0 ? 0L : Math.round((double) totalDurationMs / totalActivities);
        long passedCount = activities.stream().filter(PhaseActivity::passed).count();

        long totalSessions = normalizedFilter == null
                ? sessionRepository.countAll()
                : activities.stream().map(PhaseActivity::sessionId).distinct().count();

        Map<String, List<PhaseActivity>> grouped = activities.stream()
                .collect(Collectors.groupingBy(PhaseActivity::phaseCode));

        List<AnalyticsReport.PhaseSummary> summaries = grouped.entrySet().stream()
                .map(entry -> {
                    List<PhaseActivity> items = entry.getValue();
                    long phaseTotalMs = items.stream().mapToLong(PhaseActivity::durationMs).sum();
                    long phaseAvgMs = items.isEmpty() ? 0L : Math.round((double) phaseTotalMs / items.size());
                    long phasePassed = items.stream().filter(PhaseActivity::passed).count();
                    long uniquePlayers = items.stream().map(PhaseActivity::sessionId).distinct().count();
                    String phaseName = items.get(0).phaseName();

                    return new AnalyticsReport.PhaseSummary(
                            entry.getKey(),
                            phaseName,
                            uniquePlayers,
                            items.size(),
                            phaseTotalMs,
                            phaseAvgMs,
                            phasePassed
                    );
                })
                .sorted(Comparator.comparing(AnalyticsReport.PhaseSummary::phaseCode))
                .toList();

        return new AnalyticsReport(
                normalizedFilter == null ? "ALL" : normalizedFilter,
                totalSessions,
                totalActivities,
                totalDurationMs,
                averageDurationMs,
                passedCount,
                summaries,
                activities
        );
    }

    private String normalizeFilter(String phaseCodeFilter) {
        if (phaseCodeFilter == null || phaseCodeFilter.isBlank() || "ALL".equalsIgnoreCase(phaseCodeFilter.trim())) {
            return null;
        }
        return phaseCodeFilter.trim();
    }
}
