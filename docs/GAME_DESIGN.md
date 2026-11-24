# Game Design Document (GDD) — CYBER ERA

## 1. Conceito

**CYBER ERA** é uma experiência narrativa interativa 2D em perspectiva lateral que transforma a história da cibersegurança em uma caminhada museológica cinematográfica. O visitante explora galerias temáticas que evoluem visual e tecnologicamente dos mainframes dos anos 1960 até a defesa orientada por IA contemporânea.

## 2. Público-Alvo

- **Primário (Pitch):** Banca avaliadora, professores e colegas de Engenharia de Software assistindo a uma apresentação projetada de 5 minutos.
- **Secundário (Educacional):** Estudantes de tecnologia, ensino médio/superior e público geral interessado na história da computação e segurança digital no Brasil e no mundo.

## 3. Objetivo Educativo

Demonstrar como cada salto na conectividade computacional gerou novos riscos e exigiu respostas técnicas, institucionais e legais — conectando marcos internacionais (ARPANET, Morris Worm, WannaCry, Zero Trust) às contribuições brasileiras (RNP, CGI.br, CERT.br, Marco Civil, LGPD, PNCiber).

## 4. Experiência Desejada

- **Primeiros 5 segundos:** Impacto visual imediato na tela inicial atmosférica e início fluido da jornada.
- **Exploração:** Sensação tátil de caminhar por um museu tecnológico real, silencioso e iluminado por monitores CRT e focos de galeria.
- **Descoberta:** Ao se aproximar de uma peça histórica, um indicador discreto convida à interação (`[E]`). O painel histórico abre sem sufocar o cenário, com leitura instantânea em projetor.
- **Fechamento:** Ao visitar todas as exposições da era, o visitante recebe um resumo consolidado daquele período e pode reiniciar ou (em milestones futuras) avançar para a próxima era.

## 5. Mecânicas (Milestone 01)

| Mecânica | Comportamento |
| :--- | :--- |
| **Movimentação horizontal** | Caminhada suave para esquerda e direita com velocidade constante (`210 px/s`) e inversão natural do sprite. |
| **Animações** | Transição automática entre `idle` (respiração sutil) e `walk` (ciclo contínuo). |
| **Limites e Câmera** | Fronteiras físicas da galeria e câmera com acompanhamento suave (*lerp*). |
| **Detecção de proximidade** | Zona de gatilho ao redor de cada exposição destaca a placa/objeto e exibe o prompt `[E] Examinar`. |
| **Inspeção histórica** | Pressionar `E` (ou clicar no prompt) pausa a movimentação do personagem e abre o painel histórico em Angular. |
| **Progresso** | Cada exposição lida é marcada como visitada (`X / 3`) no HUD e ganha confirmação visual no cenário. |
| **Conclusão e Reinício** | Ao visitar as 3 exposições e fechar o último painel (ou acionar conclusão), exibe a tela de resumo da Era 01 com opção de reiniciar a jornada. |

> **Fora de escopo deliberado:** Sem pulo, combate, pontuação competitiva, vidas, inventário ou obstáculos.

## 6. Controles

| Tecla / Ação | Função |
| :--- | :--- |
| `A` ou `Seta Esquerda` | Caminhar para a esquerda |
| `D` ou `Seta Direita` | Caminhar para a direita |
| `E` | Interagir com exposição próxima |
| `ESC` | Fechar painel aberto ou retornar ao menu inicial |
| Botão Tela Cheia (HUD) | Alternar modo fullscreen do navegador |

## 7. Estrutura Narrativa das Cinco Eras

> *Divisão narrativa autoral do projeto CYBER ERA para o eixo Segurança da Computação.*

| Era | Título | Período | Foco Narrativo | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Era 01** | **O Nascimento da Segurança Digital** | 1960–1989 | ARPANET, primeiras ameaças, Morris Worm e criação da RNP no Brasil | **Implementada (M01)** |
| **Era 02** | O Despertar da Internet | 1990–1999 | Web, vírus/antivírus, internet comercial brasileira, CGI.br e CERT.br | Planejada (M03) |
| **Era 03** | A Profissionalização da Defesa | 2000–2009 | E-commerce, phishing, fraudes digitais, defesas corporativas no Brasil | Planejada (M03) |
| **Era 04** | A Era dos Grandes Ataques | 2010–2019 | Ransomware, ciberespionagem, Marco Civil da Internet e LGPD | Planejada (M03) |
| **Era 05** | A Inteligência da Defesa | 2020–Presente | IA, Zero Trust, nuvem, infraestruturas críticas e PNCiber | Planejada (M03) |

## 8. Exposições da Era 01

1. **1969 — ARPANET (`MUNDO`):** O nascimento das redes de comutação de pacotes e os primeiros desafios de segurança em sistemas compartilhados.
2. **1988 — Morris Worm (`MUNDO`):** O primeiro grande verme da internet, que paralisou cerca de 10% da rede e impulsionou a criação do CERT/CC.
3. **1989 — Criação da RNP (`BRASIL`):** O projeto do MCT e CNPq que estruturou a rede acadêmica brasileira e pavimentou a chegada da internet no país.

## 9. Modos de Experiência

- **Modo Exploração (Milestone 01):** Navegação livre pela galeria usando teclado, ideal para visitantes e demonstrações ao vivo.
- **Modo Apresentação / Pitch (Planejado — Milestone 05):** Roteiro cronometrado de 5 minutos com atalhos para pausar, avançar entre marcos, retroceder e reiniciar durante apresentações em palco.

## 10. Critérios de Sucesso

- Visitante entende como jogar sem explicação externa em menos de 10 segundos.
- Textos dos painéis legíveis a 5 metros em tela Full HD projetada (20–40 palavras, contraste AA/AAA).
- Fluxo completo (início → 3 exposições → conclusão → reinício) executável em menos de 90 segundos durante o pitch.
