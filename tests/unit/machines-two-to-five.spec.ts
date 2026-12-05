import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { MachineSuiteRegistry } from '../../src/app/domain/entities/machines-suites';
import { MACHINES_DATA } from '../../src/app/domain/data/machines.data';
import { computeMachineStatus, createInitialMachineProgress } from '../../src/app/domain/pure/scoring.pure';

describe('POO & Polimorfismo — Suítes das Máquinas 02 a 05 e Modo Livre', () => {
  const registry = new MachineSuiteRegistry();

  it('todas as 5 máquinas estão marcadas como implementadas e registradas', () => {
    assert.equal(MACHINES_DATA.length, 5);
    assert.equal(MACHINES_DATA.every((m) => m.implemented), true);
    for (const m of MACHINES_DATA) {
      assert.equal(registry.getSuite(m.id).getAllChallenges().length, 3);
    }
  });

  it('status da máquina passa a PARTIAL ao concluir qualquer estágio isolado no Modo Livre', () => {
    const brazilOnly = {
      ...createInitialMachineProgress('machine-5'),
      brazilCompleted: true,
    };
    assert.equal(computeMachineStatus(brazilOnly), 'PARTIAL');
  });

  it('Máquina 02 (1950–1970): CTSS Memory Leak, Multics Protection Rings e SERPRO', () => {
    const m2 = registry.machine2;

    assert.equal(m2.attack.evaluate({ selectedSegmentId: 'seg-0000', selectedCauseId: 'dns-spoofing' }, 1, 5000).passed, false);
    const m2AttackOk = m2.attack.evaluate({ selectedSegmentId: 'seg-0400', selectedCauseId: 'bounds-isolation' }, 1, 10_000);
    assert.equal(m2AttackOk.passed, true);
    assert.equal(m2AttackOk.feedback.verdictBadge, 'AMEAÇA CONTIDA');

    assert.equal(
      m2.defense.evaluate(
        { assignments: { kernel: 3, filesystem: 1, libraries: 2, 'user-apps': 0 }, enforceLeastPrivilegeAcl: true },
        1,
        8000
      ).passed,
      false
    );
    const m2DefOk = m2.defense.evaluate(
      { assignments: { kernel: 0, filesystem: 1, libraries: 2, 'user-apps': 3 }, enforceLeastPrivilegeAcl: true },
      1,
      12_000
    );
    assert.equal(m2DefOk.passed, true);
    assert.equal(m2DefOk.feedback.verdictBadge, 'DEFESA APLICADA');

    const m2BrOk = m2.brazilBonus.evaluate(
      { selections: { serpro: 'public-custody', tapes: 'physical-segregation', irpf: 'logical-audit' } },
      1,
      9000
    );
    assert.equal(m2BrOk.passed, true);
    assert.equal(m2BrOk.feedback.verdictBadge, 'MARCO BRASIL DESBLOQUEADO');
  });

  it('Máquina 03 (1970–1990): Morris Worm ARPANET, Vírus Brain Hex Scanner e RNP', () => {
    const m3 = registry.machine3;

    assert.equal(
      m3.attack.evaluate({ quarantinedNodeIds: ['cornell'], disableFingerdAndSendmailDebug: false }, 1, 6000).passed,
      false
    );
    const m3AttackOk = m3.attack.evaluate(
      { quarantinedNodeIds: ['cornell', 'mit', 'berkeley'], disableFingerdAndSendmailDebug: true },
      1,
      11_000
    );
    assert.equal(m3AttackOk.passed, true);

    assert.equal(
      m3.defense.evaluate({ flaggedOffsets: ['0x0000'], restoreCleanBootSector: false }, 1, 7000).passed,
      false
    );
    const m3DefOk = m3.defense.evaluate(
      { flaggedOffsets: ['0x0000', '0x0140'], restoreCleanBootSector: true },
      1,
      10_000
    );
    assert.equal(m3DefOk.passed, true);

    const m3BrOk = m3.brazilBonus.evaluate(
      { selections: { pni: 'local-ecosystems', floppy: 'floppy-hygiene', rnp: 'academic-backbone' } },
      1,
      8000
    );
    assert.equal(m3BrOk.passed, true);
  });

  it('Máquina 04 (1990–2010): ILOVEYOU/Code Red Triage, Firewall Perimetral e CERT.br', () => {
    const m4 = registry.machine4;

    assert.equal(
      m4.attack.evaluate({ decisions: { 'ev-iloveyou': 'allow' } }, 1, 6000).passed,
      false
    );
    const m4AttackOk = m4.attack.evaluate(
      {
        decisions: {
          'ev-iloveyou': 'quarantine',
          'ev-codered': 'quarantine',
          'ev-memo': 'allow',
          'ev-portal': 'allow',
          'ev-melissa': 'quarantine',
        },
      },
      1,
      12_000
    );
    assert.equal(m4AttackOk.passed, true);

    assert.equal(
      m4.defense.evaluate(
        { rules: { 'tcp-135': 'ALLOW', 'tcp-445': 'DENY', 'tcp-443': 'ALLOW', 'udp-53': 'ALLOW' }, enableBehavioralHeuristics: true },
        1,
        9000
      ).passed,
      false
    );
    const m4DefOk = m4.defense.evaluate(
      { rules: { 'tcp-135': 'DENY', 'tcp-445': 'DENY', 'tcp-443': 'ALLOW', 'udp-53': 'ALLOW' }, enableBehavioralHeuristics: true },
      1,
      10_000
    );
    assert.equal(m4DefOk.passed, true);

    const m4BrOk = m4.brazilBonus.evaluate(
      { selections: { cgibr: 'multistakeholder', certbr: 'national-csirt', 'icp-banking': 'banking-defense' } },
      1,
      9000
    );
    assert.equal(m4BrOk.passed, true);
  });

  it('Máquina 05 (2010–Presente): WannaCry/Deepfake IOCs, Playbook SOC e LGPD/PIX', () => {
    const m5 = registry.machine5;

    assert.equal(m5.attack.evaluate({ flaggedAlertIds: ['ioc-wncry', 'benign-patch'] }, 1, 7000).passed, false);
    const m5AttackOk = m5.attack.evaluate(
      { flaggedAlertIds: ['ioc-wncry', 'ioc-vss', 'ioc-deepfake'] },
      1,
      11_000
    );
    assert.equal(m5AttackOk.passed, true);

    assert.equal(
      m5.defense.evaluate({ choices: { edr: 'edr-reboot', zerotrust: 'zt-mfa', backup: 'bk-worm' } }, 1, 8000).passed,
      false
    );
    const m5DefOk = m5.defense.evaluate(
      { choices: { edr: 'edr-isolate', zerotrust: 'zt-mfa', backup: 'bk-worm' } },
      1,
      10_000
    );
    assert.equal(m5DefOk.passed, true);

    const m5BrOk = m5.brazilBonus.evaluate(
      { selections: { lgpd: 'anpd-notice', pix: 'pix-security', pnciber: 'national-resilience' } },
      1,
      8000
    );
    assert.equal(m5BrOk.passed, true);
  });
});
