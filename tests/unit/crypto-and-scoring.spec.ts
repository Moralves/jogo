import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  applyRotorDecryption,
  applyRotorEncryption,
  computeLetterFrequencies,
  validateOneTimePad,
  xorBinaryStrings,
} from '../../src/app/domain/pure/crypto.pure';
import {
  calculateStageScore,
  computeAuditReport,
  computeMachineStatus,
  createInitialMachineProgress,
  isMachineUnlocked,
} from '../../src/app/domain/pure/scoring.pure';
import { MACHINES_DATA } from '../../src/app/domain/data/machines.data';
import { MachineId, MachineProgress } from '../../src/app/domain/models/machine.models';

describe('PLP Pure Functions — Criptografia e Pontuação', () => {
  it('cifra e decifra mensagens com 3 rotores virtuais de forma determinística', () => {
    const plaintext = 'REDE SEGURA ENIGMA';
    const rotors: readonly [number, number, number] = [3, 5, 2];

    const cipher = applyRotorEncryption(plaintext, rotors);
    assert.notEqual(cipher, plaintext);

    const decoded = applyRotorDecryption(cipher, rotors);
    assert.equal(decoded, plaintext);

    const freqs = computeLetterFrequencies(plaintext, 3);
    assert.equal(freqs[0]?.letter, 'E');
    assert.equal(freqs[0]?.count, 4);
  });

  it('valida One-Time Pad rejeitando reutilização de chave e aceitando chave única aleatória', () => {
    const message = '101101001101';
    const shortKey = '1011';
    const validKey = '011010110010';

    const reusedResult = validateOneTimePad(message, shortKey, true);
    assert.equal(reusedResult.valid, false);
    assert.equal(reusedResult.reason, 'KEY_REUSED');

    const okResult = validateOneTimePad(message, validKey, false);
    assert.equal(okResult.valid, true);
    assert.equal(okResult.reason, 'OK');
    assert.equal(xorBinaryStrings(okResult.ciphertextBits, validKey), message);
  });

  it('calcula pontuação, status da máquina, desbloqueio sequencial e relatório de auditoria', () => {
    assert.equal(calculateStageScore(false, 1, 5000, 120), 0);
    assert.equal(calculateStageScore(true, 1, 15_000, 120), 145);
    assert.equal(calculateStageScore(true, 3, 50_000, 120), 90);

    const progressMap: Record<MachineId, MachineProgress> = {
      'machine-1': {
        ...createInitialMachineProgress('machine-1'),
        attackCompleted: true,
        defenseCompleted: true,
        brazilCompleted: true,
        totalPoints: 360,
        totalAttempts: 4,
        successfulAttempts: 3,
      },
      'machine-2': createInitialMachineProgress('machine-2'),
      'machine-3': createInitialMachineProgress('machine-3'),
      'machine-4': createInitialMachineProgress('machine-4'),
      'machine-5': createInitialMachineProgress('machine-5'),
    };

    assert.equal(computeMachineStatus(progressMap['machine-1']), 'STABILIZED');
    assert.equal(computeMachineStatus(progressMap['machine-2']), 'CRITICAL');
    assert.equal(isMachineUnlocked(2, false, MACHINES_DATA, progressMap), true);
    assert.equal(isMachineUnlocked(3, false, MACHINES_DATA, progressMap), false);
    assert.equal(isMachineUnlocked(3, true, MACHINES_DATA, progressMap), true);

    const report = computeAuditReport(
      { nickname: 'ANALISTA_SOC', registrationId: 'PI-2026', characterId: 'male' },
      MACHINES_DATA,
      progressMap
    );
    assert.equal(report.totalScore, 360);
    assert.equal(report.stabilizedCount, 1);
    assert.equal(report.brazilMilestonesUnlocked, 1);
    assert.equal(report.overallPrecisionPercent, 75);
  });
});
