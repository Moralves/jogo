# Especificações do Projeto Integrador 2026/2 — Guia de Referência

> **Origem:** Documento oficial do Projeto Integrador 2026/2 — Faculdade SENAI FATESG (Curso Superior de Bacharelado em Engenharia de Software, 6º Período).
> **Finalidade neste repositório:** Guia institucional de referência para alinhamento temático, cronológico e educacional do projeto **CYBER ERA — Interactive Cybersecurity Museum**.

---

## 1. Informações Gerais

| Campo | Informação |
| :--- | :--- |
| **Instituição** | Faculdade SENAI FATESG |
| **Curso / Período** | Bacharelado em Engenharia de Software — 6º Período (2026-2) |
| **Coordenação Pedagógica** | Fernanda Garcia |
| **Coordenação Técnica** | Fabricia Neres Borges |
| **Professor Líder** | Carmen Cecilia Centeno (`carmencecilia.senai@fieg.com.br`) |
| **Tema** | Museu Interativo da Computação — Uma Jornada pela Evolução Tecnológica no Mundo e no Brasil |
| **Período de Execução** | 23/11/2026 a 05/12/2026 |
| **Apresentação Final** | 07/12/2026 *(nota: o PDF menciona 07/12/2025 na tabela do cronograma e 07/12/2026 nas instruções)* |

### Competências Associadas
- **UC1:** Fundamentar, sistematizar, medir, disciplinar, qualificar e quantificar estruturas e processos da engenharia de software.
- **UC2:** Elicitar, analisar, especificar e validar requisitos; planejar, criar e manter design e arquitetura de software.
- **UC3:** Compreender e aplicar processos, técnicas e procedimentos de construção, evolução e avaliação de software.
- **UC4:** Gerenciar configuração; testar software; conhecer direitos e propriedades intelectuais; avaliar qualidade.
- **UC5:** Gerenciar processos, engenharia e qualidade de software.

---

## 2. Contexto e Abordagens do Museu Interativo

O Museu Interativo da Computação é concebido em **duas abordagens complementares**, abrangendo **quatro eixos temáticos** (Segurança da Computação, Hardware, Software e Inteligência Artificial):

1. **Abordagem 1 — Museu Web Responsivo:** ambiente digital expositivo com linhas do tempo, textos, imagens, vídeos e navegação interativa.
2. **Abordagem 2 — Museu Gamificado (foco deste projeto — Eixo: Segurança da Computação):** experiências educativas baseadas em jogos, exploração de ambientes, desafios e mecanismos lúdicos relacionados à história da computação, com destaque para contribuições brasileiras e internacionais.

### Cinco Períodos Históricos Macro do Projeto Integrador
1. **Primórdios da Computação (antes de 1950):** instrumentos de cálculo, máquinas mecânicas e fundamentos matemáticos.
2. **Fundação da Computação Moderna (1950–1970):** computadores eletrônicos, linguagens, sistemas operacionais iniciais.
3. **Expansão da Computação (1970–1990):** microprocessadores, computadores pessoais, redes de computadores.
4. **Internet e Conectividade (1990–2010):** expansão da internet, web, comunicação digital e segurança da informação.
5. **Era Digital e Inteligência Artificial (2010–presente):** nuvem, dispositivos móveis, ML, IA generativa e desafios contemporâneos de segurança.

> **Alinhamento Narrativo do CYBER ERA:** Para o eixo **Segurança da Computação**, o CYBER ERA organiza sua jornada narrativa em cinco eras focadas na evolução das redes e defesas digitais (`1960–1989`, `1990–1999`, `2000–2009`, `2010–2019`, `2020–Presente`), mapeando-se diretamente aos períodos modernos do Museu Interativo da Computação.

---

## 3. Requisitos Comuns de Qualidade e Integração

### Abordagem 2 — Museu Gamificado
1. Apresentar a evolução histórica da computação por meio de jogos ou atividades interativas.
2. Organizar desafios/explorações relacionados aos períodos históricos e ao eixo temático.
3. Utilizar mecanismos de interação (exploração de ambientes, exposições interativas, simulações).
4. Incluir acontecimentos e contribuições brasileiras.
5. Disponibilizar instruções claras e acompanhamento de progresso.
6. Fornecer orientações educativas que permitam compreender os conteúdos.
7. Apresentar interface adequada ao público-alvo e à proposta educacional.
8. Permitir demonstrar, ao final da experiência, os conhecimentos trabalhados.

### Critérios de Integração e Padronização
- **Coerência histórica:** sequência cronológica e informações fundamentadas em fontes verificáveis.
- **Contextualização brasileira:** equilíbrio entre marcos mundiais e brasileiros.
- **Identidade visual:** elementos gráficos e navegação coesos.
- **Usabilidade (Heurísticas de Nielsen):** navegação intuitiva, contraste elevado, feedback visual claro, textos legíveis.
- **Documentação:** registro de fontes, funcionalidades e decisões técnicas.

---

## 4. Disciplinas e Produtos de Entrega do PI (Referência Acadêmica)

> **Nota de Escopo para o CYBER ERA (Milestone 01):** Conforme diretriz técnica do produto **CYBER ERA**, esta aplicação é um **frontend estático** (Angular + Phaser + TypeScript) focado no pitch de 5 minutos, sem backend, banco de dados ou API. Os itens abaixo ficam registrados como referência do edital acadêmico para as demais disciplinas do curso:

1. **Construção de Software II:** App responsivo + API de telemetria de interações (escopo separado do jogo web estático).
2. **Teste de Software:** Implementação de testes automatizados (no CYBER ERA, cobertos com testes E2E Playwright e testes unitários/verificação de estado).
3. **Interação Humano-Computador (IHC):** Público-alvo, protótipo, aplicação das heurísticas de Nielsen, contraste, legibilidade e avaliação heurística.
4. **Análise e Projeto de Algoritmos:** Relatório técnico relacionando a evolução histórica do eixo à complexidade de algoritmos.
5. **Paradigmas de Linguagem de Programação:** POO (classes, herança, abstração, encapsulamento, modularização), programação funcional (imutabilidade, funções puras) e estados reativos (Angular Signals / Event Bus tipado).
6. **Empreendedorismo:** Business Model Canvas (BMC), Marca do Produto e Persona.

---

## 5. Cronograma de Referência

| Ação | Data |
| :--- | :--- |
| Início do Projeto | 23/11/2026 |
| Pontos de Controle (Status Report) | 26/11/2026 *(grafado 26/12 no edital)* e 03/12/2026 |
| Entrega dos Artefatos | 05/12/2026 (até 23h59) |
| Apresentação Final | 07/12/2026 |
| Lançamento das Notas | 10/12/2026 |
