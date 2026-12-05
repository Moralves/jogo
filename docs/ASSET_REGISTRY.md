# Registro de Assets — CYBER ERA

Este inventário rastreia todos os ativos gráficos utilizados no projeto, sua origem, ferramenta de geração/processamento, dimensões finais, licença e status de aprovação.

> **Ferramentas Efetivamente Disponíveis no Ambiente (Milestone 01):**
> - **PixelLab MCP:** Indisponível neste ambiente.
> - **Playwright MCP:** Indisponível como servidor MCP; utilizado `@playwright/test` local com Chromium headless.
> - **Geração Nativa de Imagens (Gemini / Nano Banana via subagente `image-generator`):** Utilizada para gerar todas as camadas de cenário da Era 01 e as três estações expositivas históricas em Pixel Art HD.
> - **Sharp (`scripts/build-assets.mjs`):** Utilizado para costura panorâmica de `2560 × 720`, extração de transparência chroma-key + conversão de vidro translúcido, remoção de franjas magenta e geração do spritesheet `64 × 96` do personagem visitante.

---

## Inventário de Assets — Era 01 (Milestone 01)

| ID | Caminho | Finalidade | Origem / Ferramenta | Dimensões | Licença | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `era01-bg-far` | `public/assets/environments/era-01/bg-far.png` | Fundo arquitetônico distante (paralaxe `0.35`) da galeria Era 01 | Gemini/Nano Banana (`image-generator`) + otimização Sharp | `1920 × 720` | Autoral / Educacional | **Aprovado (M01)** |
| `era01-bg-mid` | `public/assets/environments/era-01/bg-mid.png` | Galeria panorâmica Era 01 (Ala 1970s + pilar divisório + Ala 1980s, piso industrial) | Gemini/Nano Banana (`image-generator`, 2 alas) + costura panorâmica Sharp | `2560 × 720` | Autoral / Educacional | **Aprovado (M01)** |
| `exhibit-arpanet` | `public/assets/objects/exhibit-arpanet.png` | Estação Expositiva 01 — Mainframe IMP ARPANET (1969) com vidro translúcido | Gemini/Nano Banana (`image-generator`) + chroma-key/vidro Sharp | `180 × 224` | Autoral / Educacional | **Aprovado (M01)** |
| `exhibit-morris` | `public/assets/objects/exhibit-morris.png` | Estação Expositiva 02 — Terminal CRT Unix Morris Worm (1988) + disquetes | Gemini/Nano Banana (`image-generator`) + chroma-key Sharp | `202 × 178` | Autoral / Educacional | **Aprovado (M01)** |
| `exhibit-rnp` | `public/assets/objects/exhibit-rnp.png` | Estação Expositiva 03 — Rack de Telecomunicações RNP Brasil (1989) | Gemini/Nano Banana (`image-generator`) + chroma-key Sharp | `133 × 224` | Autoral / Educacional | **Aprovado (M01)** |
| `player-visitor` | `public/assets/characters/visitor-sheet.png` | Spritesheet HD cinematográfico (`160×192`, 16 frames) do personagem **Roberto** fiel ao retrato `portrait-male.png` (`4 idle + 6 walk ereto + 3 pulo + 3 Matrix dash`) | Gemini/Nano Banana (`image-generator`) + recorte/chroma-key/alinhamento Sharp (`scripts/build-characters.mjs`) | `2560 × 192` (16 × `160×192`) | Autoral / Educacional | **Aprovado (HD Final)** |
| `player-visitor-female` | `public/assets/characters/visitor-female-sheet.png` | Spritesheet HD cinematográfico (`160×192`, 16 frames) da personagem **Carla** fiel ao retrato `portrait-female.png` (`4 idle + 6 walk + 3 pulo + 3 Matrix dash`) | Gemini/Nano Banana (`image-generator`) + recorte/chroma-key/alinhamento Sharp (`scripts/build-characters.mjs`) | `2560 × 192` (16 × `160×192`) | Autoral / Educacional | **Aprovado (HD Final)** |
| `portrait-male` | `public/assets/characters/portrait-male.png` | Retrato em Pixel Art HD do personagem **Roberto** para seleção inclusiva, HUD e relatório de auditoria | Gemini/Nano Banana (`image-generator`) + otimização Sharp (`scripts/build-characters.mjs`) | `256 × 256` | Autoral / Educacional | **Aprovado** |
| `portrait-female` | `public/assets/characters/portrait-female.png` | Retrato em Pixel Art HD da personagem **Carla** para seleção inclusiva, HUD e relatório de auditoria | Gemini/Nano Banana (`image-generator`) + otimização Sharp (`scripts/build-characters.mjs`) | `256 × 256` | Autoral / Educacional | **Aprovado** |
| `sentinel-logo-open` | `public/assets/logo/sentinel-logo-open.png` | Emblema oficial **Operação Sentinela (Olho Vigia)** em Pixel Art HD — olho aberto vigilante, alinhado pixel a pixel com os quadros da piscada | Referência autoral `assets-src/logo/logo_Operacao_Sentinela.png` + refinamento HD (`image-generator`) + chroma-key/alinhamento Sharp (`scripts/build-logo.mjs`) | `256 × 256` | Autoral / Educacional | **Aprovado (HD Final)** |
| `sentinel-logo-half` | `public/assets/logo/sentinel-logo-half.png` | Quadro intermediário da piscada real do **Olho Vigia** (pálpebras semi-fechadas) para `<app-sentinel-logo>` | Edição pixel-locked (`image-generator`) + chroma-key/alinhamento Sharp (`scripts/build-logo.mjs`) | `256 × 256` | Autoral / Educacional | **Aprovado (HD Final)** |
| `sentinel-logo-closed` | `public/assets/logo/sentinel-logo-closed.png` | Quadro fechado da piscada real do **Olho Vigia** (pálpebras fechadas com fenda verde fósforo) para `<app-sentinel-logo>` | Edição pixel-locked (`image-generator`) + chroma-key/alinhamento Sharp (`scripts/build-logo.mjs`) | `256 × 256` | Autoral / Educacional | **Aprovado (HD Final)** |
| `sentinel-logo-glow` | `public/assets/logo/sentinel-logo-glow.png` | Quadro de abertura brilhante do **Olho Vigia** (núcleo esmeralda ativo + reflexo dourado no anel) para `<app-sentinel-logo>` | Referência autoral `assets-src/logo/logo_Operacao_Sentinela_Brilhante.png` + edição pixel-locked (`image-generator`) + Sharp (`scripts/build-logo.mjs`) | `256 × 256` | Autoral / Educacional | **Aprovado (HD Final)** |
| `sentinel-favicon` | `public/assets/logo/favicon.png` | Ícone oficial da aba do navegador (favicon) derivado do **Olho Vigia** HD brilhante | Sharp (`scripts/build-logo.mjs`) | `64 × 64` | Autoral / Educacional | **Aprovado** |
| `arena-itamaraty-bg` | `public/assets/arenas/arena-itamaraty-bg.png` | Cenário Pixel Art HD da sala de rádio/telégrafo do Itamaraty & FEB (1944) — M1-F2 | Gemini/Nano Banana (`image-generator`) + Sharp (`scripts/build-arena-bgs.mjs`) | `1280 × 720` | Autoral / Educacional | **Aprovado (HD Final)** |
| `arena-arpanet-bg` | `public/assets/arenas/arena-arpanet-bg.png` | Cenário tático Pixel Art HD do laboratório ARPANET PDP-10/VAX (1971–1988) — M3-F1 | Pipeline quantizado 4px Sharp (`scripts/build-arena-bgs.mjs`) | `1280 × 720` | Autoral / Educacional | **Aprovado (HD Final)** |
| `arena-rnp-brasil-bg` | `public/assets/arenas/arena-rnp-brasil-bg.png` | Mapa topográfico retro-tático do Brasil (CNPq/RNP 1989) em Pixel Art HD — M3-F2 | Pipeline quantizado 4px Sharp (`scripts/build-arena-bgs.mjs`) | `1280 × 720` | Autoral / Educacional | **Aprovado (HD Final)** |
| `arena-internet2000-bg` | `public/assets/arenas/arena-internet2000-bg.png` | Núcleo de rede corporativa anos 2000 para `Aho-Corasick Overdrive` — M4-F1 | Pipeline quantizado 4px Sharp (`scripts/build-arena-bgs.mjs`) | `1280 × 720` | Autoral / Educacional | **Aprovado (HD Final)** |
| `arena-certbr-bg` | `public/assets/arenas/arena-certbr-bg.png` | Sala de Crise CSIRT CERT.br & Internet Banking (1997) em Pixel Art HD — M4-F2 | Gemini/Nano Banana (`image-generator`) + Sharp (`scripts/build-arena-bgs.mjs`) | `1280 × 720` | Autoral / Educacional | **Aprovado (HD Final)** |
| `arena-soc-bg` | `public/assets/arenas/arena-soc-bg.png` | Centro de Operações SOC moderno com núcleo hexagonal Zero Trust e 4 cofres — M5-F1 | Gemini/Nano Banana (`image-generator`) + Sharp (`scripts/build-arena-bgs.mjs`) | `1280 × 720` | Autoral / Educacional | **Aprovado (HD Final)** |
| `arena-pix-spi-bg` | `public/assets/arenas/arena-pix-spi-bg.png` | Corredor holográfico 2.5D do Banco Central SPI (PIX & LGPD) — M5-F2 | Gemini/Nano Banana (`image-generator`) + Sharp (`scripts/build-arena-bgs.mjs`) | `1280 × 720` | Autoral / Educacional | **Aprovado (HD Final)** |
| `musica-menu` | `public/assets/audio/musica_menu.mp3` | Trilha sonora ambiente do menu principal, lobby e painéis históricos (loop) | Fornecida pela equipe do projeto | MP3 (`4.9 MB`) | Autoral / Educacional | **Aprovado** |
| `musica-jogos` | `public/assets/audio/musica_jogos.mp3` | Trilha sonora de gameplay das 10 arenas 2D (loop) | Fornecida pela equipe do projeto | MP3 (`4.7 MB`) | Autoral / Educacional | **Aprovado** |

> **Padrão artístico alcançado:** Todos os cenários, exposições, retratos (`256×256`) e spritesheets de 16 frames (`160×192`, `idle`, `walk`, `jump` e `Matrix dash`) de **Roberto** e **Carla** atingiram padrão final de Pixel Art HD cinematográfica gerados via Gemini/Nano Banana e processados/alinhados via Sharp (`scripts/build-assets.mjs` e `scripts/build-characters.mjs`), sem texto embutido e sem placeholders.

> **Revisão MEMORY.IO (M2-14):** Ajuste de dificuldade sem adição ou substituição de assets. O inventário acima permanece válido.

> **Revisão de habilidades (M2-15):** Pós-imagens e linhas de velocidade do Overclock, anel temporal da Sincronia NTP e indicadores são renderizados em Phaser/HTML; nenhum asset externo foi adicionado.

---

## Prompts Efetivamente Utilizados

1. **`era01-bg-far`:** *Wide 16:9 HD pixel art side-scrolling background of a contemporary cybersecurity museum gallery (1960–1989), dark obsidian-slate architectural concrete and steel trusses, tall dark glass partitions looking into distant shadowy 1970s mainframe rooms with faint phosphor-green (#38E58C) and warm amber (#E8A849) status LEDs, subtle volumetric spotlight cones, inspired by The Last Night and Backbone, NO text, NO people.*
2. **`era01-bg-mid` (Ala Esquerda 1969–1979):** *Strict flat 2D orthographic HD pixel art museum gallery wing, dark slate-and-steel recessed glass alcoves displaying vintage mainframe cabinets, reel-to-reel magnetic tape drives, patch bays, overhead steel cable trays, phosphor-green and warm amber spotlights, unobstructed polished dark concrete floor along bottom 18% with reflections, NO text, NO characters.*
3. **`era01-bg-mid` (Ala Direita 1980–1989):** *Matching 2D orthographic HD pixel art museum gallery wing, recessed glass alcoves with 1980s monochrome green-phosphor CRT terminals, floppy disk racks, telecom modems, alternating warm amber and phosphor-green spotlights, matching dark polished concrete walkway along bottom 18%, NO text, NO characters.*
4. **`exhibit-arpanet` / `exhibit-morris` / `exhibit-rnp`:** *Isolated HD pixel art 2D side-view museum exhibit stations on flat solid bright magenta (#FF00FF) background, crisp pixel edges, NO text, NO people: (1) 1969 ARPANET IMP mainframe with dual tape reels and glass display rail; (2) 1988 Unix monochrome green CRT workstation with floppy disk stack and amber warning LED; (3) 1989 Brazilian RNP telecommunications rack with patch cables and green/amber link LEDs.*
