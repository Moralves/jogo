import { ChronoSkillDefinition, SkillId } from '../models/skill.models';

export const FREE_MODE_KNOWLEDGE_GRANT = 300;

export const CHRONO_SKILLS_DATA: readonly ChronoSkillDefinition[] = [
  {
    id: 'chrono-overclock',
    code: 'HAB-01',
    title: 'Overclock Neural',
    eraOrigin: 'Era 02 · Mainframes (1960s)',
    costPoints: 100,
    effectBadge: '+16% VELOCIDADE',
    shortEffect:
      'Acelera Roberto e Carla em +16% tanto na Sala das 5 Máquinas quanto em todas as 10 Arenas 2D.',
    historicalInspiration:
      'Inspirado no escalonamento eficiente de ciclos de CPU nos mainframes time-sharing CTSS.',
    accentHex: '#38E58C',
    contribution: {
      speedBonusRatio: 0.16,
    },
  },
  {
    id: 'chrono-dilation',
    code: 'HAB-02',
    title: 'Sincronia Temporal NTP',
    eraOrigin: 'Era 03 · ARPANET & RNP (1970–1990)',
    costPoints: 120,
    effectBadge: '+8s DE MISSÃO',
    shortEffect:
      'Adiciona +8 segundos extras ao relógio operacional de todas as arenas cronológicas.',
    historicalInspiration:
      'Baseado no Network Time Protocol (RFC 958), essencial para sincronizar logs e respostas SOC.',
    accentHex: '#4FC3F7',
    contribution: {
      extraTimeSec: 8,
    },
  },
  {
    id: 'quantum-firewall',
    code: 'HAB-03',
    title: 'Ressonância de Pulso',
    eraOrigin: 'Era 04 · Internet & CERT.br (1990–2010)',
    costPoints: 140,
    effectBadge: '+28% ALCANCE',
    shortEffect:
      'Expande em +28% o alcance dos pulsos EDR, Bounds-Check, Dash RNP e bloqueios cautelares MED.',
    historicalInspiration:
      'Reflete a evolução da inspeção profunda de pacotes (DPI) e resposta coordenada a incidentes.',
    accentHex: '#E8A849',
    contribution: {
      pulseRadiusBonusRatio: 0.28,
    },
  },
  {
    id: 'zero-trust-aegis',
    code: 'HAB-04',
    title: 'Escudo Aegis Zero Trust',
    eraOrigin: 'Era 05 · Zero Trust & LGPD (2010+)',
    costPoints: 160,
    effectBadge: '+1 ESCUDO EXTRA',
    shortEffect:
      'Concede +1 carga adicional de escudo/integridade ao iniciar arenas de defesa e contenção.',
    historicalInspiration:
      'Aplica a arquitetura NIST SP 800-207: contenção por camadas para impedir comprometimento único.',
    accentHex: '#2DE085',
    contribution: {
      extraShieldCharges: 1,
    },
  },
  {
    id: 'mastery-cipher',
    code: 'HAB-05',
    title: 'Cifra de Maestria',
    eraOrigin: 'Era 01 · Bletchley & Itamaraty (< 1950)',
    costPoints: 180,
    effectBadge: 'COMBO x2 · +25% PTS',
    shortEffect:
      'Inicia cada arena com COMBO x2 ativo e multiplica em +25% os Pontos de Conhecimento conquistados.',
    historicalInspiration:
      'Baseado na criptoanálise estrutural que multiplica o ganho de inteligência a cada padrão dominado.',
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
