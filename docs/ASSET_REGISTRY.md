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
| `player-visitor` | `public/assets/characters/visitor-sheet.png` | Spritesheet do personagem **Roberto** (masculino, `4 idle + 6 walk`, transparente, pés alinhados em `y=92`, zero tremulação) | Pipeline pixel-art procedural via Sharp (`scripts/build-assets.mjs`, grade `32×48` escalada `2×` nearest) | `640 × 96` (10 × `64×96`) | Autoral / Educacional | **Aprovado** |
| `player-visitor-female` | `public/assets/characters/visitor-female-sheet.png` | Spritesheet da personagem **Carla** (feminino, `4 idle + 6 walk`, cabelo castanho em camadas com balanço ao caminhar, jaqueta técnica com detalhe âmbar, pés em `y=92`) | Pipeline pixel-art procedural via Sharp (`scripts/build-characters.mjs`, grade `32×48` escalada `2×` nearest) | `640 × 96` (10 × `64×96`) | Autoral / Educacional | **Aprovado** |
| `portrait-male` | `public/assets/characters/portrait-male.png` | Retrato em Pixel Art HD do personagem **Roberto** para seleção inclusiva, HUD e relatório de auditoria | Gemini/Nano Banana (`image-generator`) + otimização Sharp (`scripts/build-characters.mjs`) | `256 × 256` | Autoral / Educacional | **Aprovado** |
| `portrait-female` | `public/assets/characters/portrait-female.png` | Retrato em Pixel Art HD da personagem **Carla** para seleção inclusiva, HUD e relatório de auditoria | Gemini/Nano Banana (`image-generator`) + otimização Sharp (`scripts/build-characters.mjs`) | `256 × 256` | Autoral / Educacional | **Aprovado** |

> **Transparência sobre classificação artística:** Os cenários e as três exposições interativas atingiram padrão final de Pixel Art HD cinematográfica sem placeholders. O spritesheet do personagem (`visitor-sheet.png`) é totalmente funcional, nítido, sem tremulação e coeso na cena, mas foi produzido proceduralmente por código devido à indisponibilidade do PixelLab MCP e ao limite de cota do gerador de imagens após as 6 gerações de cenário/objetos — estando registrado em `docs/BACKLOG.md` (`M2-01`) para evolução estética dedicada na Milestone 02.

---

## Prompts Efetivamente Utilizados

1. **`era01-bg-far`:** *Wide 16:9 HD pixel art side-scrolling background of a contemporary cybersecurity museum gallery (1960–1989), dark obsidian-slate architectural concrete and steel trusses, tall dark glass partitions looking into distant shadowy 1970s mainframe rooms with faint phosphor-green (#38E58C) and warm amber (#E8A849) status LEDs, subtle volumetric spotlight cones, inspired by The Last Night and Backbone, NO text, NO people.*
2. **`era01-bg-mid` (Ala Esquerda 1969–1979):** *Strict flat 2D orthographic HD pixel art museum gallery wing, dark slate-and-steel recessed glass alcoves displaying vintage mainframe cabinets, reel-to-reel magnetic tape drives, patch bays, overhead steel cable trays, phosphor-green and warm amber spotlights, unobstructed polished dark concrete floor along bottom 18% with reflections, NO text, NO characters.*
3. **`era01-bg-mid` (Ala Direita 1980–1989):** *Matching 2D orthographic HD pixel art museum gallery wing, recessed glass alcoves with 1980s monochrome green-phosphor CRT terminals, floppy disk racks, telecom modems, alternating warm amber and phosphor-green spotlights, matching dark polished concrete walkway along bottom 18%, NO text, NO characters.*
4. **`exhibit-arpanet` / `exhibit-morris` / `exhibit-rnp`:** *Isolated HD pixel art 2D side-view museum exhibit stations on flat solid bright magenta (#FF00FF) background, crisp pixel edges, NO text, NO people: (1) 1969 ARPANET IMP mainframe with dual tape reels and glass display rail; (2) 1988 Unix monochrome green CRT workstation with floppy disk stack and amber warning LED; (3) 1989 Brazilian RNP telecommunications rack with patch cables and green/amber link LEDs.*
