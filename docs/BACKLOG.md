# Backlog do Projeto — CYBER ERA

Legenda de prioridades: **P0** (Crítico / Vertical Slice), **P1** (Importante / Próximas etapas), **P2** (Refinamento / Evolução).
Status: `[x]` Concluído · `[-]` Em andamento · `[ ]` Pendente.

---

## Milestone 01 — Fundação e Vertical Slice *(Concluída)*

| ID | Pri | Tarefa | Status | Critério de Conclusão |
| :--- | :---: | :--- | :---: | :--- |
| M1-01 | P0 | Inspeção do ambiente, toolchain e MCPs reais disponíveis | `[x]` | Node `v22.23.1`, npm `10.9.8`, Git `2.55.0` e ferramentas reais verificadas |
| M1-02 | P0 | Pesquisa histórica verificada (Era 01 + base das Eras 02–05) | `[x]` | Fontes institucionais registradas em `docs/HISTORICAL_RESEARCH.md` |
| M1-03 | P0 | Documentação fundamental + especificação do PI em `docs/` | `[x]` | Todos os 11 documentos criados e consistentes |
| M1-04 | P0 | Setup Angular 19 + Phaser 3.90 + TypeScript strict + Playwright + Sharp | `[x]` | Projeto compila em strict mode, executa localmente e possui suíte E2E |
| M1-05 | P0 | Geração e processamento dos assets da Era 01 (cenário, personagem, exposições) | `[x]` | Assets processados com Sharp, sem texto embutido, registrados em `docs/ASSET_REGISTRY.md` |
| M1-06 | P0 | Arquitetura desacoplada Angular ↔ Phaser (`gameEventBus`, `GalleryScene`, `PlayerEntity`) | `[x]` | Game loop fora da `NgZone`, limpeza de listeners no `shutdown` e cena orientada a dados |
| M1-07 | P0 | Implementação das 3 exposições interativas da Era 01 (ARPANET, Morris Worm, RNP) | `[x]` | Proximidade `[E]`, pausa de movimento, painel histórico legível, `ESC` fecha |
| M1-08 | P0 | Interface minimalista (Start, HUD, Modal, Conclusão, Tela Cheia, Reinício) | `[x]` | Contraste elevado, 16:9 responsivo, fluxo completo intuitivo |
| M1-09 | P0 | Testes E2E Playwright + revisão visual com screenshots + correções | `[x]` | Suíte Playwright verde, 0 erros de console, 0 assets quebrados, build de produção OK |

---

## Milestone 02 — Sala das 5 Máquinas (SOC/CSIRT) & Máquina 01 *(Concluída)*

| ID | Pri | Tarefa | Status | Critério de Conclusão |
| :--- | :---: | :--- | :---: | :--- |
| M2-01 | P0 | Arquitetura OO/polimorfismo (`BaseMinigame`, `MachineOneSuite`) e funções puras PLP (`crypto.pure.ts`, `scoring.pure.ts`) | `[x]` | Strict TypeScript, 2 suítes unitárias (`npm run test:unit`) passando |
| M2-02 | P0 | Sala das 5 Máquinas em Phaser 3 com indicadores `CRÍTICO` / `PARCIAL` / `ESTABILIZADA`, desbloqueio sequencial e Modo Livre | `[x]` | 5 terminais cronológicos no Hub 2D sincronizados via `gameEventBus` |
| M2-03 | P0 | Máquina 01 jogável completa (Briefing → Ataque Enigma → Defesa One-Time Pad → Bônus Brasil Telégrafo/Itamaraty) + Modal de Feedback 4 blocos | `[x]` | Fluxo completo validado via Playwright E2E com feedback de erro e acerto |
| M2-04 | P0 | Telemetria local estática (`TelemetryService` + adapter pronto para API) e Relatório Final de Auditoria do Museu | `[x]` | Pontuação, precisão técnica por era, marcos Brasil e exportação JSON |
| M2-05 | P1 | Catálogo DEV com 3 opções de minijogos jogáveis em Phaser 2D por era (15 protótipos clássicos com personagem/cenário do museu + Estudo Histórico & Tutorial Educativo antes de jogar) + Modo Livre irrestrito | `[x]` | 15 protótipos jogáveis (5 eras × 3 opções) + 5 Bônus Brasil integrados via `CyberArenaScene` e `gameEventBus`, build de produção limpo sem avisos |
| M2-06 | P1 | Seleção inclusiva de personagem (**Roberto** / **Carla**) com spritesheet feminino estilizado, retratos Pixel Art HD, troca em tempo real por seleção/nome e avatar no HUD/Auditoria | `[x]` | Catálogo `CHARACTERS_DATA`, `visitor-female-sheet.png`, `portrait-male.png`, `portrait-female.png`, sincronização `ui:set-character` em `GalleryScene` e `CyberArenaScene`, validado em unit + E2E |
| M2-07 | P1 | Evoluir microanimações ambientais (LEDs/scanlines) + avaliação heurística formal de Nielsen | `[ ]` | Refinamento artístico e relatório IHC |

---

## Milestone 03 a 06 — Expansão e Pitch

| ID | Pri | Tarefa | Status | Critério de Conclusão |
| :--- | :---: | :--- | :---: | :--- |
| M3-01 | P1 | Implementar Era 02 — O Despertar da Internet (1990–1999: Web, CGI.br, CERT.br) | `[ ]` | Dados, assets e navegação integrados à `GalleryScene` |
| M3-02 | P1 | Implementar Era 03 — Profissionalização da Defesa (2000–2009) | `[ ]` | Dados, assets e navegação integrados à `GalleryScene` |
| M3-03 | P1 | Implementar Era 04 — Era dos Grandes Ataques (2010–2019: Marco Civil, LGPD) | `[ ]` | Dados, assets e navegação integrados à `GalleryScene` |
| M3-04 | P1 | Implementar Era 05 — Inteligência da Defesa (2020–Presente: Zero Trust, PNCiber) | `[ ]` | Dados, assets e navegação integrados à `GalleryScene` |
| M4-01 | P2 | Transições temporais entre eras e trilha/SFX sutis com mute | `[ ]` | Experiência audiovisual coesa e controlável |
| M5-01 | P1 | Modo Pitch guiado de 5 minutos (pausar, avançar, retroceder, reiniciar) | `[ ]` | Ensaio validado dentro de 5 minutos |
| M6-01 | P0 | Build final offline e validação completa para apresentação (07/12/2026) | `[ ]` | Zero falhas em ensaio real de projetor |
