package com.cyberera.analytics;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:cyberera_test;DB_CLOSE_DELAY=-1"
})
class AnalyticsApiIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void shouldCreateSessionRecordPhaseActivitiesAndFilterReportByPhase() throws Exception {
        MvcResult sessionResult = mockMvc.perform(post("/api/sessions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"playerName": "Luiz Gustavo"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.playerName").value("Luiz Gustavo"))
                .andReturn();

        JsonNode sessionJson = objectMapper.readTree(sessionResult.getResponse().getContentAsString());
        String sessionId = sessionJson.get("id").asText();

        mockMvc.perform(post("/api/activities")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "sessionId": "%s",
                                  "phaseCode": "machine-1",
                                  "phaseName": "Máquina 01 — Primórdios da Computação",
                                  "stage": "attack",
                                  "actionType": "stage_attempt",
                                  "durationMs": 14500,
                                  "passed": true,
                                  "pointsAwarded": 145,
                                  "attempts": 1
                                }
                                """.formatted(sessionId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.phaseCode").value("machine-1"))
                .andExpect(jsonPath("$.durationMs").value(14500));

        mockMvc.perform(post("/api/activities")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "sessionId": "%s",
                                  "phaseCode": "machine-2",
                                  "phaseName": "Máquina 02 — Fundação da Computação Moderna",
                                  "stage": "briefing",
                                  "actionType": "stage_completed",
                                  "durationMs": 5000,
                                  "passed": true,
                                  "pointsAwarded": 0,
                                  "attempts": 1
                                }
                                """.formatted(sessionId)))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/reports").param("phaseCode", "machine-1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.filterPhaseCode").value("machine-1"))
                .andExpect(jsonPath("$.totalActivities").value(1))
                .andExpect(jsonPath("$.totalDurationMs").value(14500))
                .andExpect(jsonPath("$.activities[0].playerName").value("Luiz Gustavo"));

        mockMvc.perform(get("/api/reports"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.filterPhaseCode").value("ALL"))
                .andExpect(jsonPath("$.totalActivities").value(2))
                .andExpect(jsonPath("$.phaseSummaries.length()").value(2));
    }
}
