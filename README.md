# Operação Sentinela — Protegendo sistemas do passado ao presente

> Museu digital interativo 2D em Pixel Art HD que apresenta a evolução histórica da cibersegurança no Brasil e no mundo em cinco eras narrativas.

---

## 1. Propósito do Projeto

A **Operação Sentinela** (*Protegendo sistemas do passado ao presente*) é uma experiência narrativa interativa projetada para apresentações em **pitch de 5 minutos** e ensino da história da computação, destacando a relação entre avanços de conectividade e os marcos mundiais e brasileiros da segurança digital.

Esta primeira entrega (**Milestone 01 — Vertical Slice**) implementa a fundação completa da aplicação e a **Era 01 — O Nascimento da Segurança Digital (1960–1989)**.

---

## 2. Stack Tecnológica

| Camada | Tecnologia | Versão Alvo |
| :--- | :--- | :--- |
| Interface, HUD e Estado de Apresentação | Angular (Standalone + Signals) | `^19.2.0` |
| Motor 2D, Câmera, Animações e Cena | Phaser 3 | `3.90.0` |
| Linguagem | TypeScript (`strict: true`) | `~5.7.2` |
| Estilização | SCSS / CSS | — |
| Testes End-to-End | Playwright (`@playwright/test`) | Instalado via devDependencies |
| Processamento de Assets | Sharp (script de pipeline offline) | Instalado via devDependencies |
| Arquitetura de Execução | Frontend 100% estático (sem backend) | HTML5 |

---

## 3. Instalação

Pré-requisitos: **Node.js 20+** (testado em `v22.23.1`) e **npm 10+**.

```bash
npm install
```

Para instalar o navegador Chromium usado pelos testes Playwright (se ainda não estiver instalado):

```bash
npx playwright install chromium
```

---

## 4. Execução Local

### Modo rápido — 1 clique no Windows (recomendado)

Clique duas vezes em **`iniciar-cyber-era.bat`** na raiz do repositório.

Mesmo na primeira execução em um PC sem ambiente configurado (e sem precisar de permissão de Administrador), o launcher:
- Detecta ou baixa automaticamente **Node.js 20 LTS** e **JDK 21 LTS** portáteis em `%LOCALAPPDATA%\cyber-era-runtime\`.
- Instala/sincroniza `node_modules` automaticamente (`npm ci` / `npm install`).
- Sobe em paralelo o **Backend Spring Boot** (`http://localhost:8080`, via Maven Wrapper `backend/mvnw.cmd`) e o **Frontend Angular** (`http://localhost:4200`), sem duplicar portas já em uso.
- Aguarda os serviços responderem e abre `http://localhost:4200` automaticamente no navegador.

> Documentação completa dos endpoints e banco H2 em [backend/README.md](backend/README.md).

### Modo manual (terminal)

```bash
npm start
```

A aplicação ficará disponível em `http://localhost:4200/`.

---

## 5. Build de Produção

```bash
npm run build
```

Os arquivos estáticos otimizados são gerados em `dist/cyber-era/browser/`.

---

## 6. Testes Automatizados (Playwright E2E)

```bash
npm run test:e2e
```

A suíte valida inicialização, carregamento de assets, movimentação esquerda/direita, limites da galeria, animações, interação com as três exposições, fechamento com `ESC`, progresso, conclusão da Era 01, reinício sem canvas duplicado e ausência de erros de console ou falhas HTTP.

---

## 7. Controles

| Controle | Ação |
| :--- | :--- |
| `A` ou `←` | Movimentar personagem para a esquerda |
| `D` ou `→` | Movimentar personagem para a direita |
| `E` | Examinar exposição próxima |
| `ESC` | Fechar painel histórico ou retornar ao menu |
| Botão `Tela Cheia` | Alternar modo fullscreen (16:9 projetor) |

---

## 8. Estado Atual do Desenvolvimento

- **Milestone 01 (Vertical Slice):** **Concluída e validada** (ver `docs/BACKLOG.md` e `docs/ROADMAP.md`).
  - Era 01 (`1960–1989`) totalmente navegável no navegador com 3 exposições interativas: **ARPANET (1969)**, **Morris Worm (1988)** e **Criação da RNP (1989)**.
  - Build de produção (`npm run build`) e suíte Playwright E2E (`npm run test:e2e`) aprovados.
  - Eras 02 a 05 documentadas na pesquisa histórica e previstas para a Milestone 03.

---

## 9. Documentação do Projeto

- [AGENTS.md](AGENTS.md) — Regras arquiteturais e operacionais
- [docs/PROJECT_OVERVIEW.md](docs/PROJECT_OVERVIEW.md) — Visão geral executiva
- [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md) — Game Design Document (GDD)
- [docs/ART_DIRECTION.md](docs/ART_DIRECTION.md) — Art Bible e paleta visual
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — Arquitetura Angular + Phaser
- [docs/HISTORICAL_RESEARCH.md](docs/HISTORICAL_RESEARCH.md) — Pesquisa histórica verificada
- [docs/ROADMAP.md](docs/ROADMAP.md) — Roadmap em 6 milestones
- [docs/BACKLOG.md](docs/BACKLOG.md) — Backlog vivo com prioridades P0/P1/P2
- [docs/ASSET_REGISTRY.md](docs/ASSET_REGISTRY.md) — Inventário de assets e prompts
- [docs/PROJETO_INTEGRADOR_SPEC.md](docs/PROJETO_INTEGRADOR_SPEC.md) — Especificações oficiais do Projeto Integrador (SENAI FATESG)
