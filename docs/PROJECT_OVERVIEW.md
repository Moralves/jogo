# Visão Geral do Projeto — CYBER ERA

## 1. Resumo Executivo

**CYBER ERA — Interactive Cybersecurity Museum** é um museu digital interativo e gamificado em 2D que apresenta a evolução histórica da cibersegurança no Brasil e no mundo através de cinco eras cronológicas.

Projetado especificamente para causar impacto visual e transmitir conhecimento histórico durante um **pitch de 5 minutos** (em telas e projetores Full HD 16:9), o projeto combina a sofisticação estética de um jogo indie narrativo em Pixel Art HD com a clareza de uma exposição museológica contemporânea.

## 2. Contexto Acadêmico e Institucional

Este projeto compõe a **Abordagem 2 — Museu Gamificado** (Eixo Temático: **Segurança da Computação**) do Projeto Integrador 2026/2 da Faculdade SENAI FATESG (*Museu Interativo da Computação — Uma Jornada pela Evolução Tecnológica no Mundo e no Brasil*). Consulte `docs/PROJETO_INTEGRADOR_SPEC.md` para os requisitos institucionais completos.

## 3. Problema e Solução

- **Problema:** A história da cibersegurança costuma ser ensinada de forma fragmentada, excessivamente textual e desconectada da trajetória tecnológica brasileira.
- **Solução:** Uma galeria navegável 2D onde o visitante percorre cronologicamente ambientes historicamente ambientados, interage com marcos mundiais e brasileiros e visualiza explicações curtas, legíveis à distância e fundamentadas em fontes verificáveis.

## 4. Escopo da Milestone 01 (Vertical Slice)

A primeira etapa entrega uma **Vertical Slice completa e jogável** contendo:
- Documentação fundamental, arquitetura e direção artística.
- Aplicação web estática em **Angular + Phaser + TypeScript (strict)**.
- Personagem jogável original com animações `idle` e `walk` (esquerda/direita).
- **Era 01 — O Nascimento da Segurança Digital (1960–1989)** com galeria panorâmica, paralaxe e iluminação atmosférica.
- Três exposições históricas interativas: **1969 — ARPANET**, **1988 — Morris Worm** e **1989 — Criação da RNP**.
- Fluxo completo: tela inicial → exploração → leitura das 3 exposições → tela de conclusão → reinício limpo.
- Suíte de testes E2E com Playwright e build de produção validado.

## 5. Princípios Norteadores

1. Qualidade visual acima de complexidade mecânica.
2. Experiência intuitiva em segundos (zero curva de aprendizado).
3. Precisão histórica com destaque equilibrado para Brasil e Mundo.
4. Arquitetura enxuta, orientada a dados e pronta para receber as Eras 02 a 05 sem duplicação de código.
