# AGENTS.md — Diretrizes Permanentes do Projeto CYBER ERA

Este documento define as regras permanentes de engenharia, arquitetura, direção artística e fluxo de trabalho para qualquer agente ou desenvolvedor que contribua para o projeto **CYBER ERA — Interactive Cybersecurity Museum**.

---

## 1. Visão e Prioridades

O **CYBER ERA** é um museu digital interativo 2D em perspectiva lateral sobre a evolução histórica da cibersegurança no Brasil e no mundo, projetado para apresentações em **pitch de 5 minutos** e exploração educacional.

Toda decisão deve respeitar esta ordem estrita de prioridades:
1. **Qualidade visual** (Pixel Art HD cinematográfica, iluminação atmosférica, zero aparência amadora).
2. **Experiência do usuário** (clareza imediata, leitura à distância em projetores Full HD 16:9).
3. **Precisão histórica** (datas, nomes e fontes institucionais/acadêmicas verificáveis).
4. **Simplicidade de implementação** (KISS, YAGNI, DRY).
5. **Desempenho** (60 FPS estáveis, carregamento rápido, zero vazamento de memória).
6. **Facilidade de expansão** (novas eras adicionadas por dados/configuração, não duplicação de código).
7. **Custo mínimo** (aplicação 100% frontend estática, sem custos operacionais).

---

## 2. Regras Arquiteturais Obrigatórias

### Separação Angular vs. Phaser
- **Angular** controla exclusivamente: telas de menu, HUD, painéis informativos históricos, estado de progresso da sessão, tela de conclusão e controle de tela cheia.
- **Phaser** controla exclusivamente: canvas 2D, game loop, movimentação horizontal do personagem, animações, paralaxe, iluminação programática, câmera suave, detecção de proximidade e renderização dos objetos expositivos.
- **PROIBIDO** atualizar posição de entidades do jogo pelo ciclo de detecção de mudanças do Angular a cada frame.
- Toda comunicação entre Angular e Phaser deve passar pelo barramento tipado `src/game/events/game-event-bus.ts`.
- O ciclo de vida do Phaser deve ser limpo adequadamente (`ngOnDestroy`, remoção de listeners no `shutdown` da cena, ausência de canvas duplicados ao reiniciar).

### Código e TypeScript
- TypeScript em **strict mode** (`strict: true`, sem `any` implícito ou explícito desnecessário).
- Cena de galeria reutilizável (`GalleryScene`) orientada a dados (`EraDefinition`), evitando duplicar cenas por era.
- Dados históricos isolados em `src/game/data/` com tipagem estrita e estruturas imutáveis (`readonly`).
- Sem criação de diretórios, abstrações ou serviços vazios "para o futuro".

### Restrições de Escopo (Não Implementar)
- Sem backend, banco de dados, autenticação, multiplayer ou microserviços.
- Sem sistemas de combate, inventário, vidas, salto, obstáculos ou economia virtual.
- Sem chamadas a APIs de IA ou dependências externas em tempo de execução (a aplicação deve rodar 100% offline/estática após build).

---

## 3. Consistência Artística e Visual

- Consulte sempre `docs/ART_DIRECTION.md` e `docs/ASSET_REGISTRY.md` antes de criar ou alterar assets.
- Estilo obrigatório: **Pixel Art HD cinematográfica 2D lateral**, inspirada na atmosfera e iluminação de jogos narrativos indie (*The Last Night*, *Katana ZERO*, *Backbone*), sem copiar IPs.
- **Nunca** insira texto informativo dentro das imagens de cenário ou objetos; todo texto legível deve ser renderizado via HTML/Angular ou UI controlada.
- Resolução lógica base: **1280 × 720 (16:9)** com `pixelArt: true` / renderização nítida e escalonamento responsivo proporcional (`Phaser.Scale.FIT`).
- Evite: aparência infantil, excesso de neon saturado, emojis na interface, dashboards genéricos ou elementos anacrônicos.
- Todo asset adicionado ou substituído deve ser registrado em `docs/ASSET_REGISTRY.md`.

---

## 4. Precisão Histórica

- Nunca invente datas, nomes, siglas ou eventos.
- Toda exposição deve conter: ano, título, origem (`BRASIL` ou `MUNDO`), texto conciso (20–40 palavras para projeção) e fonte verificável (institucional, acadêmica ou governamental).
- Registre pesquisa e referências em `docs/HISTORICAL_RESEARCH.md`.

---

## 5. Qualidade, Validação e Fluxo de Trabalho

- **Nunca** declare uma entrega pronta apenas porque o build compilou.
- Valide sempre no navegador real (Playwright E2E + inspeção visual de screenshots):
  - Zero erros de console ou falhas HTTP de assets.
  - Movimentação esquerda/direita, limites da galeria, animações `idle` e `walk`, inversão de direção.
  - Interação com todas as exposições, pausa de movimento ao abrir painel, fechamento com `ESC` ou botão.
  - Atualização de progresso, conclusão da era, reinício limpo sem canvas duplicado ou listeners acumulados.
  - Build de produção (`npm run build`) funcional.
- Atualize `docs/BACKLOG.md` e `docs/ASSET_REGISTRY.md` ao concluir cada entrega.
- Não execute operações pagas, pushes remotos ou deploys públicos sem autorização explícita.
