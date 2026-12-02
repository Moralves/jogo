import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  CHARACTERS_DATA,
  DEFAULT_CHARACTER_ID,
  getCharacterDefinition,
  isValidCharacterId,
} from '../../src/app/domain/data/characters.data';
import { MACHINES_DATA } from '../../src/app/domain/data/machines.data';
import {
  computeAuditReport,
  createInitialMachineProgress,
} from '../../src/app/domain/pure/scoring.pure';
import { MachineId, MachineProgress } from '../../src/app/domain/models/machine.models';

describe('Character Registry & Inclusive Profile Selection', () => {
  it('expõe opções masculina e feminina com assets, retratos e animações distintos', () => {
    assert.equal(CHARACTERS_DATA.length, 2);

    const male = getCharacterDefinition('male');
    const female = getCharacterDefinition('female');

    assert.equal(male.id, 'male');
    assert.equal(male.displayName, 'Roberto');
    assert.equal(female.id, 'female');
    assert.equal(female.displayName, 'Carla');
    assert.notEqual(male.textureKey, female.textureKey);
    assert.notEqual(male.sheetPath, female.sheetPath);
    assert.notEqual(male.portraitPath, female.portraitPath);
    assert.notEqual(male.idleAnimKey, female.idleAnimKey);
    assert.notEqual(male.walkAnimKey, female.walkAnimKey);
  });

  it('valida IDs de personagem e aplica fallback seguro para o padrão', () => {
    assert.equal(isValidCharacterId('male'), true);
    assert.equal(isValidCharacterId('female'), true);
    assert.equal(isValidCharacterId('unknown'), false);
    assert.equal(isValidCharacterId(null), false);

    assert.equal(getCharacterDefinition(undefined).id, DEFAULT_CHARACTER_ID);
    assert.equal(getCharacterDefinition('invalid-id').id, DEFAULT_CHARACTER_ID);
  });

  it('preserva o personagem selecionado e o nome no relatório de auditoria', () => {
    const progressMap: Record<MachineId, MachineProgress> = {
      'machine-1': createInitialMachineProgress('machine-1'),
      'machine-2': createInitialMachineProgress('machine-2'),
      'machine-3': createInitialMachineProgress('machine-3'),
      'machine-4': createInitialMachineProgress('machine-4'),
      'machine-5': createInitialMachineProgress('machine-5'),
    };

    const report = computeAuditReport(
      { nickname: 'Ana Clara', registrationId: 'SOC', characterId: 'female' },
      MACHINES_DATA,
      progressMap
    );

    assert.equal(report.analyst.nickname, 'Ana Clara');
    assert.equal(report.analyst.characterId, 'female');
  });
});
