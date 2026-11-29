package com.cyberera.analytics.infrastructure.config;

import com.cyberera.analytics.application.usecase.GeneratePhaseReportUseCase;
import com.cyberera.analytics.application.usecase.RecordPhaseActivityUseCase;
import com.cyberera.analytics.application.usecase.StartSessionUseCase;
import com.cyberera.analytics.domain.port.GameSessionRepositoryPort;
import com.cyberera.analytics.domain.port.PhaseActivityRepositoryPort;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class UseCaseConfig {

    @Bean
    public StartSessionUseCase startSessionUseCase(GameSessionRepositoryPort sessionRepository) {
        return new StartSessionUseCase(sessionRepository);
    }

    @Bean
    public RecordPhaseActivityUseCase recordPhaseActivityUseCase(
            GameSessionRepositoryPort sessionRepository,
            PhaseActivityRepositoryPort activityRepository
    ) {
        return new RecordPhaseActivityUseCase(sessionRepository, activityRepository);
    }

    @Bean
    public GeneratePhaseReportUseCase generatePhaseReportUseCase(
            GameSessionRepositoryPort sessionRepository,
            PhaseActivityRepositoryPort activityRepository
    ) {
        return new GeneratePhaseReportUseCase(sessionRepository, activityRepository);
    }

    @Bean
    public WebMvcConfigurer corsConfigurer() {
        return new WebMvcConfigurer() {
            @Override
            public void addCorsMappings(CorsRegistry registry) {
                registry.addMapping("/api/**")
                        .allowedOrigins("http://localhost:4200", "http://127.0.0.1:4200")
                        .allowedMethods("GET", "POST", "OPTIONS")
                        .allowedHeaders("*");
            }
        };
    }
}
