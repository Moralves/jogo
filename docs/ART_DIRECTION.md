# Art Bible & Direção Artística — CYBER ERA

## 1. Identidade Visual

**CYBER ERA** adota uma estética **Pixel Art HD cinematográfica em perspectiva lateral (2.5D atmosférico)**, unindo a sobriedade arquitetônica de um museu de ciência e tecnologia contemporâneo à nostalgia tátil de hardware histórico real.

### Referências Estéticas (Apenas Linguagem Visual)
- **The Last Night:** profundidade de planos, contraste escuro-quente, feixes de luz volumétricos sutis e silhuetas marcantes.
- **Katana ZERO:** nitidez de pixel art em resolução média-alta, animações humanas expressivas e leitura imediata de cena.
- **Backbone / Tails Noir:** iluminação ambiental rica, reflexos sutis no piso e composição arquitetônica horizontal envolvente.

### O Que Evitar
- Aparência infantil ou caricata.
- Excesso de neon magenta/ciano saturado ("cyberpunk clichê").
- Interfaces poluídas com estética de dashboard corporativo genérico ou emojis.
- Textos informativos desenhados dentro das imagens de cenário.

---

## 2. Especificações Técnicas de Arte

| Parâmetro | Definição |
| :--- | :--- |
| **Resolução Lógica do Canvas** | `1280 × 720` (proporção `16:9`, escalonamento `Phaser.Scale.FIT` para Full HD) |
| **Largura da Galeria (Era 01)** | `2560 × 720` (2 telas horizontais com câmera suave e paralaxe) |
| **Linha de Piso (Walkable Baseline)** | `y = 602` (pés do personagem firmemente apoiados no piso da galeria) |
| **Escala do Personagem** | Sprite nativo `64 × 96 px` por frame, renderizado em escala `2.2x` (~`141 × 211 px` na tela, ~29% da altura da câmera) |
| **Renderização** | Pixel art nítido (`pixelArt: true`, filtragem `NEAREST` para sprites) |

---

## 3. Paleta de Cores — Era 01 (1960–1989)

A arquitetura estrutural do museu mantém tons escuros neutros (constantes entre todas as eras), enquanto a iluminação e os equipamentos refletem o período histórico — na Era 01, dominados pelo **verde fósforo CRT** e **âmbar quente** dos laboratórios de computação clássicos.

| Função | Cor | Hex | Uso |
| :--- | :--- | :--- | :--- |
| **Fundo Arquitetônico Profundo** | Obsidiana Fria | `#0A0E12` | Sombras profundas, borda da tela, fundo de UI |
| **Estrutura do Museu** | Ardósia Escura | `#141C24` | Paredes, painéis modais, vigas metálicas |
| **Metal / Concreto Industrial** | Grafite Técnico | `#26323E` | Estruturas de rack, piso industrial, molduras |
| **Luz Primária (Era 01)** | Verde Fósforo CRT | `#38E58C` | Terminais, indicadores ativos, destaque principal |
| **Luz Secundária (Era 01)** | Âmbar Tungstênio | `#E8A849` | Spots de galeria, LEDs de mainframe, selo Brasil/destaque |
| **Alerta / Incidente** | Vermelho Sinalizador | `#E05A4F` | Detalhes sutis na estação Morris Worm |
| **Texto Primário (UI)** | Branco Papel Técnico | `#EDF2F4` | Títulos e corpo de leitura (contraste > 12:1) |
| **Texto Secundário (UI)** | Cinza Mineral | `#9AAAB8` | Metadados, fontes históricas e legendas |

---

## 4. Arquitetura de Camadas e Profundidade

Para garantir profundidade cinematográfica com baixa complexidade técnica:
1. **Camada 0 — Far Background (`scrollFactor: 0.35`):** Parede profunda do museu, vidraças escuras, silhuetas de servidores distantes e luz atmosférica difusa.
2. **Camada 1 — Midground Gallery (`scrollFactor: 0.78`):** Pilares arquitetônicos, cabeamento estruturado suspenso, vitrines de fundo e painéis de vidro fosco.
3. **Camada 2 — Walkable Floor & Exhibits (`scrollFactor: 1.0`):** Piso industrial com reflexos sutis, pedestais/estações interativas das 3 exposições (ARPANET, Morris Worm, RNP) e placas luminosas discretas.
4. **Camada 3 — Personagem (`scrollFactor: 1.0`):** Visitante em primeiro plano interativo com sombra projetada no piso.
5. **Camada 4 — Foreground & Atmosphere (`scrollFactor: 1.15` + programático):** Partículas sutis de poeira sob feixes de luz de galeria, vinheta discreta e cones de luz volumétricos programáticos (Phaser Graphics/Blend ADD).

---

## 5. Design dos Personagens Principais ("Roberto" e "Carla")

- **Conceito:** Adultos jovens contemporâneos (**Roberto** — Masculino e **Carla** — Feminino, selecionáveis na tela inicial com retratos em Pixel Art HD), visitantes neutros e atemporais capazes de atravessar todas as cinco eras sem conflito visual.
- **Visual (Roberto — `visitor-sheet.png` / `portrait-male.png`):** Cabelo escuro curto texturizado, jaqueta técnica casual escura (azul-petróleo / carvão com gola estruturada e crachá verde fósforo), camiseta clara por baixo, calça escura de corte reto e tênis discretos.
- **Visual (Carla — `visitor-female-sheet.png` / `portrait-female.png`):** Cabelo castanho-escuro em camadas na altura dos ombros com balanço sutil ao caminhar, jaqueta técnica ajustada cinza-ardósia com acabamento âmbar discreto e crachá verde fósforo, blusa clara gola alta, calça escura ajustada e tênis urbanos.
- **Animações (`64 × 96 px` por frame, fundo transparente, pés alinhados em `y = 92`):**
  - `idle`: 4 frames a `5 FPS` (respiração sutil do tronco/ombros e leve piscada).
  - `walk`: 6 frames a `9 FPS` (ciclo completo de passos esquerdo/direito, balanço natural dos braços e leve elevação vertical de 1–2 px no ápice da passada, sem tremulação).
- **Orientação:** Renderizados voltados para a direita e espelhados horizontalmente (`flipX`) ao caminhar para a esquerda.

---

## 6. Tipografia e Interface (HUD & Painéis)

- **Display / Títulos:** Fonte geométrica/técnica legível (`Space Grotesk` / fallback `Segoe UI`, `system-ui` — sem dependência obrigatória de rede; fontes locais/sistema com excelente legibilidade).
- **Monoespaçada / Metadados Históricos:** `JetBrains Mono` / `Cascadia Code` / `Consolas` para datas (`1969`, `1988`, `1989`), códigos de era (`ERA 01`), badges (`MUNDO`, `BRASIL`) e teclas (`[A]`, `[D]`, `[E]`, `[ESC]`).
- **Painéis Históricos:** Ocupam no máximo ~48% da largura da tela, ancorados com margem elegante para manter o cenário visível ao fundo com leve escurecimento (`backdrop-filter: blur(6px)`).

---

## 7. Prompts Reutilizáveis para Geração de Assets

### Prompt Base — Cenário Panorâmico da Era 01
> `Cinematic HD pixel art side-scrolling museum gallery interior inspired by 1970s and 1980s computing research labs, wide panoramic 2D side view, dark slate architectural walls, industrial concrete floor with subtle light reflections, vintage IBM-style mainframe cabinets with blinking amber LEDs, monochrome phosphor green CRT terminals on steel desks, hanging network cables, moody volumetric museum spotlights in phosphor green (#38E58C) and warm amber (#E8A849), deep atmospheric shadows, clean unobstructed horizontal walking corridor along the bottom third, inspired by The Last Night and Backbone indie pixel art lighting, crisp pixel clusters, NO text, NO letters, NO UI, NO characters.`

### Prompt Base — Estação Expositiva (Objeto Interativo)
> `Isolated HD pixel art museum exhibit pedestal in 2D side view on solid dark neutral background, [OBJECT DESCRIPTION: e.g. 1969 IMP ARPANET minicomputer rack with reel-to-reel magnetic tape and glowing phosphor green status lights / 1988 CRT workstation terminal with warm amber alert glow and floppy disks / 1989 Brazilian academic network RNP modem rack with glowing green and amber fiber-patch indicators], refined museum glass display base, crisp detailed pixel art, atmospheric rim lighting, NO text, NO labels.`

### Prompt Base — Personagem Visitante (Conceito/Referência)
> `HD pixel art 2D side-view character sprite of a contemporary young adult museum visitor walking in profile, dark charcoal minimalist technical jacket over muted off-white shirt, dark slim trousers, dark sneakers, clean recognizable silhouette, grounded proportions, atmospheric subtle rim light, inspired by Katana ZERO and The Last Night pixel art, no weapons, no sci-fi armor, transparent background.`

---

## 8. Efeitos das Habilidades

- **Overclock Neural:** indicar velocidade com pós-imagens do personagem e traços curtos alinhados ao deslocamento, visíveis apenas enquanto ele se move. O indicador textual permanece no HUD. Evitar contornos ovais estáticos ao redor do corpo.
- **Sincronia NTP:** manter o anel azul junto aos pés e o indicador `+8s` no HUD para distinguir tempo adicional de aceleração.
- **Referências de linguagem visual:** [rastro de dash orientado em Celeste](https://www.celestegame.com/changelog.html) e [movimento rápido em Katana ZERO](https://store.steampowered.com/app/460950/Katana_ZERO/). Efeitos desenhados programaticamente para o projeto, sem copiar imagens ou personagens.
