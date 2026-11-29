package com.cyberera.analytics.domain.model;

import java.util.List;

public record AnalyticsReport(
        String filterPhaseCode,
        long totalSessions,
        long totalActivities,
        long totalDurationMs,
        long averageDurationMs,
        long passedCount,
        List<PhaseSummary> phaseSummaries,
        List<PhaseActivity> activities
) {
    public record PhaseSummary(
            String phaseCode,
            String phaseName,
            long uniquePlayers,
            long activityCount,
            long totalDurationMs,
            long averageDurationMs,
            long passedCount
    ) {
    }
}
