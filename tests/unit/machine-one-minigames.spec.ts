import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { MachineOneSuite } from '../../src/app/domain/entities/minigame.base';

describe('POO & Polimorfismo — Suíte da Máquina 1 (Antes de 1950)', () => {
  const suite = new MachineOneSuite();

  it('Minijogo 1 (Ataque Enigma): retorna feedback educativo no erro e contém a ameaça no acerto', () => {
    const wrong = suite.attack.evaluate({ rotors: [0, 0, 0] }, 1, 12_000);
    assert.equal(wrong.passed, false);
    assert.equal(wrong.score, 0);
    assert.match(wrong.feedback.verdictBadge, /FALHA DE CONTENÇÃO/);
    assert.match(wrong.feedback.whatHappened, /frequência da letra "E"/);

    const right = suite.attack.evaluate({ rotors: [3, 5, 2] }, 2, 18_000);
    assert.equal(right.passed, true);
    assert.ok(right.score >= 100);
    assert.equal(right.feedback.verdictBadge, 'AMEAÇA CONTIDA');
    assert.match(right.feedback.historicalContext, /Alan Turing/);
    assert.ok(right.feedback.studyReference.reference.length > 5);
  });

  it('Minijogo 2 (Defesa One-Time Pad): bloqueia reutilização de chave e aprova chave aleatória única', () => {
    const wrong = suite.defense.evaluate(
      {
        strategy: 'reuse-short-key',
        keyBits: suite.defense.shortReusedKey,
        reusedKey: true,
      },
      1,
      9_000
    );
    assert.equal(wrong.passed, false);
    assert.match(wrong.feedback.whatHappened, /ataque de dois tempos/);

    const right = suite.defense.evaluate(
      {
        strategy: 'random-one-time-key',
        keyBits: suite.defense.recommendedRandomKey,
        reusedKey: false,
      },
      1,
      14_000
    );
    assert.equal(right.passed, true);
    assert.equal(right.feedback.verdictBadge, 'DEFESA APLICADA');
    assert.match(right.feedback.historicalContext, /Claude Shannon/);
  });

  it('Fase Bônus Brasil: valida associações históricas do Itamaraty, FEB e Telégrafos', () => {
    const wrong = suite.brazilBonus.evaluate(
      {
        selections: {
          itamaraty: 'radio-cipher',
          feb: 'codebooks',
          telegrafo: 'national-infra',
        },
      },
      1,
      10_000
    );
    assert.equal(wrong.passed, false);

    const right = suite.brazilBonus.evaluate(
      {
        selections: {
          itamaraty: 'codebooks',
          feb: 'radio-cipher',
          telegrafo: 'national-infra',
        },
      },
      1,
      11_000
    );
    assert.equal(right.passed, true);
    assert.equal(right.feedback.verdictBadge, 'MARCO BRASIL DESBLOQUEADO');
    assert.match(right.feedback.historicalContext, /cabo submarino/);
    assert.equal(suite.getAllChallenges().length, 3);
  });
});
