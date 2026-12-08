# CYBER ERA — Analytics API (Backend)

API REST em **Spring Boot 3.4 (Java 21)** responsável por registrar sessões de jogadores, atividades por fase/era e gerar relatórios analíticos agregados com persistência local em banco **H2** para o projeto **CYBER ERA — Operação Sentinela**.

---

## 1. Visão Geral e Propósito

Enquanto o jogo em Angular + Phaser funciona 100% no navegador (inclusive offline), este backend adiciona uma camada opcional de **telemetria persistente e relatórios por fase**:

- **Registro de sessões (`POST /api/sessions`):** cria um identificador único (`UUID`) cada vez que um jogador inicia ou reinicia uma jornada.
- **Registro de atividades (`POST /api/activities`):** armazena entradas em fases, conclusão de briefings, tentativas de estágios/arenas e estabilização completa de cada máquina histórica (`machine-1` a `machine-5`), incluindo duração em milissegundos, pontuação e tentativas.
- **Relatórios analíticos (`GET /api/reports`):** consolida métricas globais (sessões, atividades, tempo total/médio, aprovações), resumos agrupados por fase (`phaseSummaries`) e histórico ordenado cronologicamente (mais recentes primeiro), com filtro opcional por `phaseCode`.
- **Verificação de saúde (`GET /api/health`):** permite ao launcher local (`iniciar-cyber-era.bat`) e ao monitoramento validar se a API está ativa.

---

## 2. Stack e Requisitos

| Item | Tecnologia / Versão |
| :--- | :--- |
| Linguagem | Java 21 (`maven.compiler.release=21`) |
| Framework | Spring Boot `3.4.3` (Web, Data JPA, Validation) |
| Banco de Dados | H2 (arquivo local em `backend/data/cyberera.mv.db`) |
| Build | Apache Maven Wrapper `3.9.9` (`./mvnw` / `mvnw.cmd`) |
| Porta Padrão | `8080` (`http://localhost:8080`) |

---

## 3. Arquitetura (Clean Architecture / Ports & Adapters)

O código está separado em três camadas concêntricas sob `src/main/java/com/cyberera/analytics/`:

```text
backend/
├── mvnw / mvnw.cmd                         # Maven Wrapper (dispensa Maven global)
├── pom.xml                                 # Dependências e configuração Java 21
└── src/
    ├── main/
    │   ├── java/com/cyberera/analytics/
    │   │   ├── CyberEraAnalyticsApplication.java       # Ponto de entrada Spring Boot
    │   │   ├── domain/
    │   │   │   ├── model/
    │   │   │   │   ├── GameSession.java                # Entidade imutável de sessão
    │   │   │   │   ├── PhaseActivity.java              # Entidade imutável de atividade
    │   │   │   │   └── AnalyticsReport.java            # Modelo de relatório e PhaseSummary
    │   │   │   └── port/
    │   │   │       ├── GameSessionRepositoryPort.java  # Porta de persistência de sessões
    │   │   │       └── PhaseActivityRepositoryPort.java# Porta de persistência de atividades
    │   │   ├── application/
    │   │   │   └── usecase/
    │   │   │       ├── StartSessionUseCase.java        # Caso de uso: criar sessão
    │   │   │       ├── RecordPhaseActivityUseCase.java # Caso de uso: validar sessão e gravar atividade
    │   │   │       └── GeneratePhaseReportUseCase.java # Caso de uso: agregar métricas e filtrar por fase
    │   │   └── infrastructure/
    │   │       ├── config/UseCaseConfig.java           # Injeção dos casos de uso e CORS
    │   │       ├── web/AnalyticsController.java        # Endpoints REST (/api/**) e tratamento de erros
    │   │       └── persistence/
    │   │           ├── GameSessionJpaEntity.java       # Tabela game_sessions
    │   │           ├── PhaseActivityJpaEntity.java     # Tabela phase_activities
    │   │           ├── SpringDataGameSessionRepository.java
    │   │           ├── SpringDataPhaseActivityRepository.java
    │   │           ├── JpaGameSessionRepositoryAdapter.java
    │   │           └── JpaPhaseActivityRepositoryAdapter.java
    │   └── resources/application.properties            # Porta 8080, H2 em arquivo e H2 Console
    └── test/
        └── java/com/cyberera/analytics/
            └── AnalyticsApiIntegrationTest.java        # Teste de integração completo (MockMvc + H2 em memória)
```

### Regras de Negócio nos Casos de Uso
- **`StartSessionUseCase`**: normaliza (`trim`) e valida o `playerName` (não pode ser vazio), gerando um `UUID` e o timestamp UTC (`startedAt`).
- **`RecordPhaseActivityUseCase`**: exige uma sessão existente (`sessionId`); caso não exista, lança `IllegalArgumentException` (retornado como HTTP `400`). Normaliza valores padrão caso opcionais venham em branco (`phaseName -> phaseCode`, `stage -> "general"`, `actionType -> "interaction"`) e garante `durationMs >= 0`, `pointsAwarded >= 0` e `attempts >= 0`.
- **`GeneratePhaseReportUseCase`**: trata filtro vazio ou `"ALL"` (case-insensitive) como consulta global. Calcula `totalSessions`, `totalActivities`, `totalDurationMs`, `averageDurationMs`, `passedCount` e agrupa `phaseSummaries` ordenados por `phaseCode`, mantendo `activities` em ordem decrescente de `recordedAt`.

---

## 4. Referência da API REST

**URL Base:** `http://localhost:8080/api`  
**CORS permitido:** origens `http://localhost:4200` e `http://127.0.0.1:4200`, métodos `GET`, `POST`, `OPTIONS`.

### 4.1. Health Check
- **Endpoint:** `GET /api/health`
- **Função:** verificar se o serviço está operacional.
- **Resposta `200 OK`:**
```json
{
  "status": "UP",
  "service": "cyber-era-analytics-api"
}
```

### 4.2. Iniciar Sessão de Jogador
- **Endpoint:** `POST /api/sessions`
- **Função:** cria uma nova sessão de jogo vinculada ao nome do jogador.
- **Corpo da requisição (`application/json`):**
```json
{
  "playerName": "Ana Silva"
}
```
  - `playerName` (`string`, obrigatório, `@NotBlank`).
- **Resposta `201 Created`:**
```json
{
  "id": "b6d9f9f6-3e6b-4d4d-9c52-8c7b7df9b1a2",
  "playerName": "Ana Silva",
  "startedAt": "2026-12-08T17:30:00.123Z"
}
```
- **Erros:** `400 Bad Request` quando `playerName` está vazio ou ausente.

### 4.3. Registrar Atividade de Fase
- **Endpoint:** `POST /api/activities`
- **Função:** grava uma interação ou conclusão de estágio associada a uma sessão ativa.
- **Corpo da requisição (`application/json`):**
```json
{
  "sessionId": "b6d9f9f6-3e6b-4d4d-9c52-8c7b7df9b1a2",
  "phaseCode": "machine-1",
  "phaseName": "MÁQUINA 01 — Primórdios da Computação",
  "stage": "attack",
  "actionType": "stage_attempt",
  "durationMs": 14500,
  "passed": true,
  "pointsAwarded": 145,
  "attempts": 1
}
```
- **Campos e validações:**
  | Campo | Tipo | Obrigatório | Regra / Padrão |
  | :--- | :--- | :---: | :--- |
  | `sessionId` | `UUID` | Sim | Deve corresponder a uma sessão existente em `game_sessions` |
  | `phaseCode` | `string` | Sim | `@NotBlank` (ex.: `machine-1` a `machine-5`) |
  | `phaseName` | `string` | Não | Padrão: mesmo valor de `phaseCode` |
  | `stage` | `string` | Não | Ex.: `briefing`, `attack`, `defense`, `brazil`, `phase_complete` (padrão: `"general"`) |
  | `actionType` | `string` | Não | Ex.: `phase_entered`, `briefing_completed`, `stage_attempt`, `phase_stabilized` (padrão: `"interaction"`) |
  | `durationMs` | `long` | Sim | `@Min(0)` — tempo gasto em milissegundos |
  | `passed` | `boolean` | Sim | Indica se o jogador concluiu/acertou a etapa |
  | `pointsAwarded` | `int` | Sim | `@Min(0)` — pontuação concedida |
  | `attempts` | `int` | Sim | `@Min(0)` — número acumulado de tentativas |
- **Resposta `201 Created`:** objeto `PhaseActivity` persistido contendo `id` (`UUID`), `playerName` (resolvido automaticamente da sessão) e `recordedAt` (timestamp UTC).
- **Erros:** `400 Bad Request` com `{"error": "Sessão não encontrada: <uuid>"}` se `sessionId` for inválido ou se alguma validação Bean Validation falhar.

### 4.4. Consultar Relatório Analítico
- **Endpoint:** `GET /api/reports`
- **Query Param opcional:** `phaseCode` (ex.: `?phaseCode=machine-1`; omitir ou enviar `ALL` retorna todas as fases).
- **Função:** retorna métricas agregadas, resumo por fase e lista de atividades (mais recentes primeiro).
- **Resposta `200 OK`:**
```json
{
  "filterPhaseCode": "ALL",
  "totalSessions": 1,
  "totalActivities": 2,
  "totalDurationMs": 19500,
  "averageDurationMs": 9750,
  "passedCount": 2,
  "phaseSummaries": [
    {
      "phaseCode": "machine-1",
      "phaseName": "MÁQUINA 01 — Primórdios da Computação",
      "uniquePlayers": 1,
      "activityCount": 1,
      "totalDurationMs": 14500,
      "averageDurationMs": 14500,
      "passedCount": 1
    }
  ],
  "activities": [
    {
      "id": "...",
      "sessionId": "...",
      "playerName": "Ana Silva",
      "phaseCode": "machine-1",
      "phaseName": "MÁQUINA 01 — Primórdios da Computação",
      "stage": "attack",
      "actionType": "stage_attempt",
      "durationMs": 14500,
      "passed": true,
      "pointsAwarded": 145,
      "attempts": 1,
      "recordedAt": "2026-12-08T17:31:00.000Z"
    }
  ]
}
```

---

## 5. Persistência e Console H2

Os dados são gravados localmente em arquivo em `backend/data/cyberera.mv.db` (ignorado pelo Git) e sobrevivem entre reinicializações.

### Tabelas
- **`game_sessions`**: `id` (UUID PK), `player_name` (VARCHAR 80), `started_at` (TIMESTAMP).
- **`phase_activities`**: `id` (UUID PK), `session_id` (UUID), `player_name` (VARCHAR 80), `phase_code` (VARCHAR 40), `phase_name` (VARCHAR 120), `stage` (VARCHAR 40), `action_type` (VARCHAR 50), `duration_ms` (BIGINT), `passed` (BOOLEAN), `points_awarded` (INT), `attempts` (INT), `recorded_at` (TIMESTAMP).

### Acessando o Console H2
Com o backend rodando, abra `http://localhost:8080/h2-console` e conecte com:
- **JDBC URL:** `jdbc:h2:file:./data/cyberera;AUTO_SERVER=TRUE`
- **User Name:** `sa`
- **Password:** *(em branco)*

---

## 6. Integração com o Frontend Angular

O serviço `src/app/core/services/analytics-api.service.ts` consome automaticamente esta API em `http://<hostname>:8080/api`:
- Chama `POST /api/sessions` ao iniciar ou reiniciar a jornada no `MuseumStateService`.
- Chama `POST /api/activities` ao abrir uma máquina (`phase_entered`), sair do briefing para a arena (`briefing_completed`), finalizar tentativas (`stage_attempt`) e estabilizar uma era (`phase_stabilized`).
- Chama `GET /api/reports` no modal de relatório analítico (`AnalyticsReportModalComponent`).
- **Degradação graciosa:** se o backend estiver offline, o jogo continua funcionando normalmente sem bloquear a jogabilidade.

---

## 7. Como Executar e Testar

### Modo rápido (Projeto inteiro — Windows, zero configuração)
Na raiz do repositório, clique duas vezes em:
```text
iniciar-cyber-era.bat
```
Mesmo em um PC novo sem Node.js, JDK ou Maven instalados (e sem precisar de permissão de Administrador), o launcher baixa runtimes portáteis de **Node.js 20 LTS** e **JDK 21 LTS** em `%LOCALAPPDATA%\cyber-era-runtime\`, instala `node_modules`, sobe o backend (`:8080`) e o frontend (`:4200`), aguarda ambos responderem e abre `http://localhost:4200` automaticamente no navegador.

### Apenas o Backend (Terminal)
Dentro da pasta `backend/`:

- **Windows (PowerShell / CMD):**
```powershell
.\mvnw.cmd spring-boot:run
```
- **Linux / macOS:**
```bash
./mvnw spring-boot:run
```

### Rodar Testes de Integração
```powershell
.\mvnw.cmd test
```
O teste `AnalyticsApiIntegrationTest` valida criação de sessão, gravação de atividades em múltiplas fases e filtragem do relatório usando um banco H2 em memória (`jdbc:h2:mem:cyberera_test`).
