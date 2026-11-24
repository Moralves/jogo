# Roadmap de Desenvolvimento — CYBER ERA

Este roadmap organiza a evolução incremental do **CYBER ERA** em seis milestones, priorizando qualidade visual, clareza narrativa e execução estável para o pitch de cinco minutos.

---

## Milestone 01 — Fundação e Vertical Slice *(Escopo Atual)*
- **Prioridade:** P0
- **Dependências:** Nenhuma
- **Entregáveis:**
  - Documentação fundamental completa (incluindo guia do Projeto Integrador).
  - Setup Angular 19 + Phaser 3.90 + TypeScript strict + Playwright + Git.
  - Arquitetura desacoplada orientada por dados (`EraDefinition` + `GalleryScene`).
  - Personagem principal original (`64×96`, `idle` e `walk`, esquerda/direita).
  - Cenário panorâmico da **Era 01 (1960–1989)** com paralaxe e iluminação atmosférica.
  - 3 exposições interativas: ARPANET (1969), Morris Worm (1988) e RNP (1989).
  - Fluxo completo: tela inicial → exploração → 3 painéis → conclusão → reinício.
  - Validação E2E no Playwright, screenshots e build de produção funcionando.
- **Critério de Conclusão:** Jogável localmente no navegador com zero erros de console, assets carregando corretamente e testes automatizados verdes.

---

## Milestone 02 — Validação e Refinamento Artístico
- **Prioridade:** P0 / P1
- **Dependências:** Milestone 01
- **Entregáveis:**
  - Polimento fino da iluminação volumétrica, reflexos no piso e detalhes ambientais da Era 01.
  - Refinamento de microanimações (LEDs piscando em mainframes, varredura sutil de CRT, transições suaves de câmera).
  - Revisão ergonômica da interface em projetor Full HD (avaliação heurística de Nielsen para IHC).
  - Substituição de qualquer asset marcado como provisório ou ajustável em `docs/ASSET_REGISTRY.md`.
- **Critério de Conclusão:** Aprovação visual definitiva da Era 01 sem pendências artísticas.

---

## Milestone 03 — Expansão Histórica (Eras 02 a 05)
- **Prioridade:** P1
- **Dependências:** Milestone 02
- **Entregáveis:**
  - Criação dos assets e arquivos de dados (`era-02.data.ts` a `era-05.data.ts`) reutilizando `GalleryScene`.
  - Era 02 (1990–1999): Web, vírus/antivírus, CGI.br (1995), CERT.br (1997).
  - Era 03 (2000–2009): ILOVEYOU (2000), phishing/e-commerce, ICP-Brasil e defesa corporativa.
  - Era 04 (2010–2019): Stuxnet (2010), Marco Civil (2014), WannaCry (2017), LGPD (2018).
  - Era 05 (2020–Presente): Zero Trust / NIST (2020), IA defensiva, PNCiber (2023).
  - Portal/transição conectando as cinco galerias e mapa resumido da linha do tempo.
- **Critério de Conclusão:** Todas as cinco eras navegáveis de ponta a ponta com fontes verificadas.

---

## Milestone 04 — Experiência Cinematográfica
- **Prioridade:** P1 / P2
- **Dependências:** Milestone 03
- **Entregáveis:**
  - Transições temporais entre eras (fade + linha do tempo animada).
  - Paisagem sonora opcional e sutil (zumbido de mainframe, cliques discretos de UI, ambiente por era) com botão mudo acessível.
  - Polimento de feedback visual ao completar marcos históricos.
- **Critério de Conclusão:** Atmosfera audiovisual coesa sem prejudicar a clareza da fala durante apresentações.

---

## Milestone 05 — Modo Pitch (Apresentação de 5 Minutos)
- **Prioridade:** P1
- **Dependências:** Milestone 03
- **Entregáveis:**
  - Modo Apresentação opcional com roteiro sequencial das 5 eras.
  - Controles discretos para apresentador: avançar marco, retroceder, pausar/retomar e reiniciar.
  - Indicador de ritmo/tempo discreto opcional para o apresentador.
- **Critério de Conclusão:** Ensaio completo do pitch executável em até 5 minutos sem falhas operacionais.

---

## Milestone 06 — Qualidade e Entrega Final
- **Prioridade:** P0
- **Dependências:** Milestones 04 e 05
- **Entregáveis:**
  - Suíte Playwright cobrindo todas as eras e o Modo Pitch.
  - Auditoria de performance (60 FPS, peso de assets otimizado com Sharp).
  - Revisão final da precisão histórica e fontes (ABNT/institucionais).
  - Build final estático validado para execução 100% offline no dia da apresentação (07/12/2026).
- **Critério de Conclusão:** Pacote final estável, testado e pronto para apresentação.
