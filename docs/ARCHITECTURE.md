# Arquitetura Técnica — CYBER ERA

## 1. Visão Arquitetural

O **CYBER ERA** utiliza uma arquitetura **frontend estática desacoplada**, baseada no padrão oficial `phaserjs/template-angular`, dividindo claramente a responsabilidade entre renderização interativa 2D (**Phaser 3**) e camada de apresentação/interface (**Angular 19**).

```
┌──────────────────────────────────────────────────────────────┐
│                     Angular 19 (UI Layer)                    │
│  StartScreen · EraHud · ExhibitModal · EraCompleteOverlay    │
│                 MuseumStateService (Signals)                 │
└──────────────────────────┬───────────────────────────────────┘
                           │  Typed Event Bus (gameEventBus)
                           │  - Comandos UI → Game (start, lock, reset)
                           │  - Eventos Game → UI (ready, proximity, interact)
┌──────────────────────────▼───────────────────────────────────┐
│                  Phaser 3.90 (2D Engine)                     │
│  BootScene → GalleryScene (orientada por EraDefinition)      │
│  PlayerEntity · ExhibitProximitySystem · AtmosphereSystem    │
└──────────────────────────────────────────────────────────────┘
```

---

## 2. Organização de Pastas

```text
src/
  app/
    core/
      services/
        museum-state.service.ts     # Estado reativo da sessão (Angular Signals)
    features/
      museum/
        components/
          phaser-stage/             # Hospeda e gerencia ciclo de vida do Phaser.Game
          start-screen/             # Tela inicial cinematográfica
          museum-hud/               # Barra superior (Era, período, progresso, fullscreen) + controles
          exhibit-modal/            # Painel histórico não-invasivo com fonte verificável
          era-complete-overlay/     # Resumo da Era 01 e reinício limpo
        museum-shell.component.*    # Orquestrador da tela do museu
    shared/
      components/                   # Componentes utilitários reutilizáveis (quando necessário)
  game/
    config/
      phaser-config.ts              # Configuração Phaser (1280×720, FIT, pixelArt: true)
    data/
      era.models.ts                 # Contratos TypeScript (readonly) de Eras e Exposições
      era-01.data.ts                # Dados históricos e posicionamento da Era 01
      eras.registry.ts              # Registro central de eras (expansível para 02..05)
    entities/
      player.entity.ts              # Visitante (movimento horizontal, idle/walk, flipX, limites)
    events/
      game-event-bus.ts             # Barramento tipado com remoção segura de listeners
    scenes/
      boot.scene.ts                 # Pré-carregamento dos assets da era ativa
      gallery.scene.ts              # Cena de galeria reutilizável orientada por EraDefinition
    systems/
      atmosphere.system.ts          # Luzes volumétricas programáticas e partículas sutis
      exhibit-interaction.system.ts # Zonas de proximidade, destaque visual e prompt [E]
public/
  assets/
    characters/                     # Spritesheets do visitante (64×96/frame)
    environments/
      era-01/                       # Camadas panorâmicas da Era 01 (bg, midground, floor)
    objects/                        # Estações expositivas da Era 01
docs/                               # Documentação técnica, histórica e artística
tests/
  e2e/                              # Testes Playwright end-to-end
scripts/                            # Pipeline offline Sharp para processamento de sprites/assets
```

---

## 3. Separação de Responsabilidades

### Angular
- Gerencia fluxo de telas (`start` → `exploring` → `inspecting` → `completed`).
- Mantém estado imutável e reativo via **Angular Signals** (`MuseumStateService`).
- Renderiza tipografia nítida em HTML/CSS para projeção Full HD (nunca embutida em bitmaps).
- Executa `Phaser.Game` **fora da NgZone** (`NgZone.runOutsideAngular`) para que o game loop a 60 FPS nunca dispare change detection do Angular; apenas eventos discretos do `gameEventBus` entram novamente na zona/sinais.

### Phaser
- Gerencia canvas `1280 × 720` (`Phaser.Scale.FIT`, `autoCenter: CENTER_BOTH`, `pixelArt: true`).
- Executa game loop de entrada (`A`/`D`/setas/`E`), movimento horizontal, animações `idle`/`walk`, câmera suave com *follow lerp* e paralaxe.
- Suspende imediatamente movimentação e animações para `idle` quando recebe comando `game:set-input-locked(true)` (ao abrir um painel ou tela de conclusão).
- Expõe hook somente-leitura opcional em `window.__CYBER_ERA_DEBUG__` (posição, estado de animação, proximidade, contagem de canvas) apenas para diagnóstico determinístico nos testes E2E sem alterar o gameplay.

---

## 4. Fluxo de Comunicação Tipada (`gameEventBus`)

| Evento | Direção | Payload | Efeito |
| :--- | :--- | :--- | :--- |
| `game:scene-ready` | Phaser → Angular | `{ eraId, totalExhibits }` | Sinaliza assets carregados e cena ativa |
| `game:proximity-changed` | Phaser → Angular | `{ exhibit: ExhibitDefinition \| null }` | Atualiza dica contextual no HUD |
| `game:exhibit-interact` | Phaser → Angular | `{ exhibitId: string }` | Abre painel histórico e marca como visitada |
| `ui:set-input-locked` | Angular → Phaser | `{ locked: boolean }` | Pausa ou libera movimentação do personagem |
| `ui:restart-era` | Angular → Phaser | `{ eraId: string }` | Reposiciona visitante, limpa estados visuais e reinicia exploração sem recriar `Phaser.Game` |
| `ui:trigger-interact` | Angular → Phaser | `void` | Permite interação via clique no prompt/botão |

Todos os listeners registrados em cenas Phaser são removidos no evento `Phaser.Scenes.Events.SHUTDOWN`, e a instância `Phaser.Game` é destruída com `game.destroy(true)` no `ngOnDestroy` do `PhaserStageComponent`.

---

## 5. Carregamento de Assets e Offline-First

- Todos os arquivos ficam servidos localmente em `public/assets/...` (copiados para o bundle estático do Angular).
- Zero requisições externas em runtime (sem CDNs, fontes remotas obrigatórias ou APIs externas).
- `BootScene` carrega as texturas declaradas em `EraDefinition.assets` e verifica falhas de carregamento via `this.load.on('loaderror', ...)`.

---

## 6. Estratégia de Expansão (Eras 02 a 05)

Para adicionar a **Era 02 (1990–1999)** ou qualquer era seguinte:
1. Adicionar os assets visuais em `public/assets/environments/era-02/` e `public/assets/objects/`.
2. Criar `src/game/data/era-02.data.ts` implementando `EraDefinition` (paleta, largura, camadas de paralaxe, posições e textos das exposições).
3. Registrar o objeto em `ERAS_REGISTRY` (`src/game/data/eras.registry.ts`).
4. Reutilizar integralmente `GalleryScene`, `PlayerEntity`, `ExhibitInteractionSystem`, `AtmosphereSystem` e os componentes Angular sem duplicar cenas.

---

## 7. Estratégia de Testes

- **Build estático + TypeScript strict:** `npm run build` garante integridade de tipos e bundle de produção.
- **Playwright E2E (`tests/e2e/cyber-era.spec.ts`):** Executa a aplicação real em navegador Chromium contra o servidor local, cobrindo:
  - Renderização sem erros de console ou assets quebrados (`HTTP >= 400`).
  - Tela inicial → clique em "Iniciar Jornada" → canvas único ativo.
  - Movimentação esquerda/direita, limites da galeria, transição `idle` ↔ `walk` e inversão de direção.
  - Interação com as 3 exposições (`1969 ARPANET`, `1988 Morris Worm`, `1989 RNP`), bloqueio de movimento com painel aberto, fechamento com `ESC` e atualização do progresso (`1/3`, `2/3`, `3/3`).
  - Tela de conclusão da Era 01, reinício limpo e ausência de canvas duplicado ou acúmulo de listeners.
  - Captura de screenshots para revisão visual crítica.
