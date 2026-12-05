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
| M2-06 | P1 | Seleção inclusiva de personagem (**Roberto** / **Carla**) com spritesheets HD nativos `64×96`, retratos Pixel Art HD, troca em tempo real por seleção/nome e avatar no HUD/Auditoria | `[x]` | Catálogo `CHARACTERS_DATA`, `visitor-sheet.png` e `visitor-female-sheet.png` em HD nativo, retratos `256×256`, sincronização `ui:set-character` em `GalleryScene` e `CyberArenaScene`, validado em unit + E2E |
| M2-07 | P1 | Curadoria de portfólio: 1 minijogo assinatura mundial + 1 minijogo estilizado exclusivo Brasil em Phaser 3 por era (10 arenas 2D, sem questionários) + Game Juice e sintetizador Web Audio offline | `[x]` | 5 arenas mundiais + 5 arenas Brasil (Itamaraty Morse, SERPRO 1964, RNP Chain-Dash, CERT.br Anti-Trojan, Escudo PIX & LGPD Bullet-Time) + `synth-sfx.system.ts`, validadas em unit + Playwright com screenshots |
| M2-08 | P1 | MEMORY.IO 2.0 (grade `24×13`, flood-fill puro, 3 bots com personalidades e IA tática) + Pausa Global (`P` / `ESC`) com confirmação de perda de progresso ao sair para a Sala das Máquinas | `[x]` | Regras de eliminação corrigidas e testadas em `memory-grid.spec.ts` + `memory-bot-ai.spec.ts`; modal `ArenaPauseModalComponent` validado em E2E |
| M2-09 | P1 | Refinamento HD v3 dos sprites Roberto/Carla + atmosfera cinematográfica nas 10 arenas + Laboratório do Viajante Temporal (Loja de Habilidades de Conhecimento entre eras) | `[x]` | Sprites HD v3, iluminação volumétrica/partículas/radar/pulsos ópticos nas arenas e 5 habilidades de conhecimento sincronizadas em Angular ↔ Phaser, validadas em `skills.spec.ts` + Playwright |
| M2-10 | P1 | Animações dedicadas de Pulo & Matrix Dash (`SHIFT`) no Hub e em 9 arenas + áudio Web Audio futurista + limpeza arquitetural (remoção de 10 modos legados, `exhibit-modal` obsoleto, alocações por frame e `noUnusedLocals/Parameters`) | `[x]` | 16 frames HD (`idle/walk/jump/dash`) para Roberto e Carla, `world-eras.modes.ts` consolidado, `tsconfig` com checagem estrita de código ocioso, 100% unit + build + E2E verdes |
| M2-11 | P1 | Identidade oficial **Operação Sentinela** em Pixel Art HD (`256×256` idle + glow pixel-locked + favicon `64×64`) com componente `<app-sentinel-logo>` animado (pisca/pulso GPU) integrado na Tela Inicial, HUD, Pausa, Relatório de Auditoria e Analytics | `[x]` | Pipeline `scripts/build-logo.mjs`, ativos registrados em `ASSET_REGISTRY.md`, zero erros HTTP/console e validação visual em Playwright |
| M2-12 | P0 | Redesign completo das 7 arenas (`Código Itamaraty 1944`, `ARPANET Outbreak`, `Construtor RNP 1989`, `Aho-Corasick Overdrive`, `Sala de Crise CERT.br`, `SOC Commander: Zero Trust`, `Corredor SPI PIX & LGPD`) + 7 cenários Pixel Art HD + Sistema de Feedback em 4 Camadas (Diagnóstico Causal, Passado→Presente, Selo APA, Laudo SOC e Matriz de 5 Pilares) | `[x]` | 7 backdrops HD (`scripts/build-arena-bgs.mjs`), 10 arenas validadas em Playwright com inspeção visual, 31/31 unitários e build de produção limpo |
| M2-13 | P2 | Avaliação heurística formal de Nielsen + refinamento final para apresentação | `[ ]` | Relatório IHC consolidado |
| M2-14 | P1 | Balancear MEMORY.IO para reduzir a agressividade dos bots | `[x]` | Perseguição limitada à proximidade, expansão e velocidade reduzidas, 60 segundos e 4 escudos; 32 testes unitários, Playwright no Chromium e build de produção validados |
| M2-15 | P1 | Tornar Overclock Neural e Sincronia NTP efetivos e perceptíveis na gameplay | `[x]` | Velocidade real verificada no lobby e na arena; +8s verificados no relógio da arena; pós-imagens e linhas direcionais do Overclock em movimento, NTP e indicadores visíveis; Playwright e build validados |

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
