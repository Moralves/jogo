import { MACHINES_DATA } from '../../app/domain/data/machines.data';
import { EraDefinition, ExhibitDefinition } from './era.models';

const HUB_MACHINE_EXHIBITS: readonly ExhibitDefinition[] = MACHINES_DATA.map((machine) => ({
  id: machine.id,
  order: machine.order,
  year: `M${machine.order} · ${machine.shortPeriod}`,
  title: `${machine.code} — ${machine.title}`,
  subtitle: `${machine.period} · ${machine.visualScenario}`,
  origin: 'MUNDO',
  location: machine.period,
  shortDescription: machine.briefing,
  historicalImpact: machine.objective,
  source: {
    label: machine.brazilTitle,
    institution: 'Museu Interativo da Computação · Eixo Segurança',
    reference: 'PROJETO_INTEGRADOR_SPEC.md',
  },
  worldX: machine.worldX,
  interactRadius: 135,
  textureKey: machine.textureKey,
  accentColor: machine.accentColor,
  displayScale: 0.94,
}));

export const ERA_01_DATA: EraDefinition = {
  id: 'era-01',
  code: 'NÚCLEO SOC/CSIRT',
  title: 'Sala das 5 Máquinas — Núcleo Histórico',
  period: 'Antes de 1950 → Presente',
  summary:
    'Cinco terminais cronológicos do Museu da Computação estão em estado crítico devido a anomalias históricas. Estabilize cada era contendo o ataque, aplicando a defesa e desbloqueando a Conexão Brasil.',
  completionMessage:
    'Operação SOC concluída! Você auditou o Núcleo Histórico do Museu da Computação e consolidou o relatório técnico de resposta a incidentes.',
  worldWidth: 2560,
  worldHeight: 720,
  floorY: 604,
  playerStartX: 185,
  minWalkX: 110,
  maxWalkX: 2450,
  palette: {
    primaryHex: '#38E58C',
    secondaryHex: '#E8A849',
    primaryColor: 0x38e58c,
    secondaryColor: 0xe8a849,
    ambientOverlayColor: 0x0a1118,
  },
  assets: {
    bgFarKey: 'era01-bg-far',
    bgFarPath: 'assets/environments/era-01/bg-far.png',
    bgMidKey: 'era01-bg-mid',
    bgMidPath: 'assets/environments/era-01/bg-mid.png',
    playerKey: 'player-visitor',
    playerPath: 'assets/characters/visitor-sheet.png',
    exhibits: [
      { key: 'exhibit-arpanet', path: 'assets/objects/exhibit-arpanet.png' },
      { key: 'exhibit-morris', path: 'assets/objects/exhibit-morris.png' },
      { key: 'exhibit-rnp', path: 'assets/objects/exhibit-rnp.png' },
    ],
  },
  exhibits: HUB_MACHINE_EXHIBITS,
};
