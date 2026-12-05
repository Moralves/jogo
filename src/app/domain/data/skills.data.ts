import { ChronoSkillDefinition, SkillId } from '../models/skill.models';

export const FREE_MODE_KNOWLEDGE_GRANT = 300;

export const CHRONO_SKILLS_DATA: readonly ChronoSkillDefinition[] = [
  {
    id: 'chrono-overclock',
    code: 'HAB-01',
    title: 'Overclock Neural',
    eraOrigin: 'Era 02 · 1960s',
    costPoints: 100,
    effectBadge: '+16% VEL',
    shortEffect: 'Movimento mais rápido no Lobby e nas Arenas.',
    historicalInspiration: 'Ref: Time-sharing CTSS',
    accentHex: '#38E58C',
    contribution: {
      speedBonusRatio: 0.16,
    },
  },
  {
    id: 'chrono-dilation',
    code: 'HAB-02',
    title: 'Sincronia NTP',
    eraOrigin: 'Era 03 · 1970–90',
    costPoints: 120,
    effectBadge: '+8s TEMPO',
    shortEffect: '+8s extras no relógio de todas as arenas.',
    historicalInspiration: 'Ref: Protocolo NTP (RFC 958)',
    accentHex: '#4FC3F7',
    contribution: {
      extraTimeSec: 8,
    },
  },
  {
    id: 'quantum-firewall',
    code: 'HAB-03',
    title: 'Ressonância DPI',
    eraOrigin: 'Era 04 · 1990–2010',
    costPoints: 140,
    effectBadge: '+28% ALCANCE',
    shortEffect: 'Amplia pulsos EDR, Bounds-Check e cortes MED.',
    historicalInspiration: 'Ref: Inspeção DPI · CERT.br',
    accentHex: '#E8A849',
    contribution: {
      pulseRadiusBonusRatio: 0.28,
    },
  },
  {
    id: 'zero-trust-aegis',
    code: 'HAB-04',
    title: 'Escudo Zero Trust',
    eraOrigin: 'Era 05 · 2010+',
    costPoints: 160,
    effectBadge: '+1 ESCUDO',
    shortEffect: '+1 escudo extra ao iniciar arenas de defesa.',
    historicalInspiration: 'Ref: NIST SP 800-207',
    accentHex: '#2DE085',
    contribution: {
      extraShieldCharges: 1,
    },
  },
  {
    id: 'mastery-cipher',
    code: 'HAB-05',
    title: 'Cifra de Maestria',
    eraOrigin: 'Era 01 · < 1950',
    costPoints: 180,
    effectBadge: 'x2 · +25% PTS',
    shortEffect: 'Inicia em Combo x2 com +25% pontos.',
    historicalInspiration: 'Ref: Criptoanálise · Bletchley',
    accentHex: '#F2B84B',
    contribution: {
      startingCombo: 2,
      scoreBonusRatio: 0.25,
    },
  },
];

export function getChronoSkillById(id: SkillId): ChronoSkillDefinition {
  const found = CHRONO_SKILLS_DATA.find((skill) => skill.id === id);
  if (!found) {
    throw new Error(`Unknown chrono skill id: ${id}`);
  }
  return found;
}
