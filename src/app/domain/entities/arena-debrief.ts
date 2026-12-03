import {
  HistoricalReference,
  MachineId,
  MinigameEvaluationResult,
} from '../models/machine.models';
import { calculateStageScore } from '../pure/scoring.pure';
import { MachineSuiteRegistry } from './machines-suites';

export type ArenaPrototypeId =
  | 'm1-rotors'
  | 'br1-itamaraty-morse'
  | 'm2-memory-io'
  | 'br2-serpro-conveyor'
  | 'm3-reaper-maze'
  | 'br3-rnp-backbone'
  | 'm4-packet-defender'
  | 'br4-certbr-banker'
  | 'm5-ransomware-io'
  | 'br5-pix-lgpd-med';

export type ArenaRegion = 'world' | 'brazil';

export interface ArenaPrototypeDefinition {
  readonly id: ArenaPrototypeId;
  readonly machineId: MachineId;
  readonly region: ArenaRegion;
  readonly slotKind: 'attack' | 'defense' | 'brazil';
  readonly recommended: boolean;
  readonly optionLabel: string;
  readonly genreTag: string;
  readonly title: string;
  readonly shortPitch: string;
  readonly historicalMoment: string;
  readonly whyItFitsEra: string;
  readonly howToWin: string;
  readonly howToFail: string;
  readonly controls: string;
  readonly historicalContextPass: string;
  readonly historicalContextFail: string;
  readonly reference: HistoricalReference;
}

const REGISTRY = new MachineSuiteRegistry();

/**
 * Curated portfolio catalog: 2 Phaser 2D arenas per era
 * (1 Global Historical Mission + 1 Brazilian Mission = 10 playable arenas).
 */
export const ARENA_PROTOTYPES: readonly ArenaPrototypeDefinition[] = [
  // ======================== MÁQUINA 01 (< 1950) ========================
  {
    id: 'm1-rotors',
    machineId: 'machine-1',
    region: 'world',
    slotKind: 'attack',
    recommended: true,
    optionLabel: 'ETAPA 1 · MUNDO',
    genreTag: 'Rhythm Dial',
    title: 'Enigma Lockpick — 3 Rotores',
    shortPitch: 'Calibre os 3 rotores na frequência "E" antes da interceptação.',
    historicalMoment:
      'Na 2ª Guerra, Marian Rejewski e Alan Turing (Bletchley Park) quebraram a cifra mecânica Enigma explorando padrões estatísticos de frequência.',
    whyItFitsEra: 'Dials rotativos simulam a criptoanálise de engrenagens sob pressão.',
    howToWin: 'Acerte o arco verde ("E") 2 vezes em cada rotor com ESPAÇO. PERFECT recua o sinal inimigo.',
    howToFail: 'Sinal vermelho chegar a 100% ou tempo acabar.',
    controls: 'A/D Mover · SHIFT Dash · ESPAÇO Travar',
    historicalContextPass:
      'Bletchley Park provou que cifras sem entropia suficiente caem diante da criptoanálise estatística.',
    historicalContextFail:
      'Cifras com chaves previsíveis vazam padrões linguísticos como a alta frequência da letra "E".',
    reference: REGISTRY.machine1.attack.getMetadata().reference,
  },
  {
    id: 'br1-itamaraty-morse',
    machineId: 'machine-1',
    region: 'brazil',
    slotKind: 'brazil',
    recommended: true,
    optionLabel: 'ETAPA 2 · BRASIL',
    genreTag: 'Stealth Dash',
    title: 'Despacho do Itamaraty — FEB',
    shortPitch: 'Entregue 3 despachos cifrados do Rio à FEB usando Dash em Morse.',
    historicalMoment:
      'Do cabo submarino de 1874 à FEB na 2ª Guerra, o Itamaraty usou livros de códigos e rádio cifrado para proteger despachos brasileiros.',
    whyItFitsEra: 'Cruzar cabos submarinos sob escuta traduz o risco de canais físicos compartilhados.',
    howToWin: 'Alcance a estação verde no topo 3 vezes. Use ESPAÇO (Dash Morse) para atravessar feixes vermelhos.',
    howToFail: 'Ser interceptado 3 vezes ou esgotar o tempo.',
    controls: 'WASD Mover · ESPAÇO Dash Morse',
    historicalContextPass:
      'Os códigos do Itamaraty e da FEB consolidaram a segurança de comunicações estratégicas no Brasil.',
    historicalContextFail:
      'Cabos telegráficos sem cifragem confiável expõem mensagens diplomáticas a grampos.',
    reference: REGISTRY.machine1.brazilBonus.getMetadata().reference,
  },

  // ======================== MÁQUINA 02 (1950–1970) ========================
  {
    id: 'm2-memory-io',
    machineId: 'machine-2',
    region: 'world',
    slotKind: 'attack',
    recommended: true,
    optionLabel: 'ETAPA 1 · MUNDO',
    genreTag: 'Paper.io · RAM',
    title: 'MEMORY.IO — Memória CTSS',
    shortPitch: 'Feche laços para isolar 50% da RAM e corte trilhas invasoras.',
    historicalMoment:
      'Em 1962, no mainframe multiusuário CTSS (MIT), uma falha de isolamento expôs o arquivo PASSWD — o primeiro grande vazamento de senhas da computação.',
    whyItFitsEra: 'Fechar fronteiras na grade traduz o bounds-checking entre processos na RAM.',
    howToWin: 'Saia da área verde, feche laços até 50% da RAM e corte trilhas inimigas voltando à base antes do bot.',
    howToFail: 'Perder os 3 escudos ou terminar atrás dos bots.',
    controls: 'WASD Mover · ESPAÇO Bounds-Check · SHIFT Dash',
    historicalContextPass:
      'O incidente do CTSS (1962) e os Protection Rings do Multics fundaram o isolamento moderno de memória.',
    historicalContextFail:
      'Sem bounds-checking, um processo invade blocos vizinhos e expõe credenciais na RAM.',
    reference: REGISTRY.machine2.attack.getMetadata().reference,
  },
  {
    id: 'br2-serpro-conveyor',
    machineId: 'machine-2',
    region: 'brazil',
    slotKind: 'brazil',
    recommended: true,
    optionLabel: 'ETAPA 2 · BRASIL',
    genreTag: 'Arkanoid Cyber',
    title: 'CPD SERPRO (1964) — Cartões',
    shortPitch: 'Purgue 15 cartões perfurados adulterados com Smash Perfurante.',
    historicalMoment:
      'Criado em 1964, o SERPRO inaugurou grandes CPDs de mainframes e fitas magnéticas no Brasil, exigindo rigorosa auditoria de lotes fiscais.',
    whyItFitsEra: 'Rebater pulsos de auditoria na matriz de 80 colunas recria a depuração de lotes batch.',
    howToWin: 'Mova o defletor (A/D) para purgar os 15 cartões. Aperte ESPAÇO no contato para SMASH perfurante.',
    howToFail: 'Perder todas as fitas de backup ou estourar o tempo.',
    controls: 'A/D Defletor · ESPAÇO Smash · SHIFT Dash',
    historicalContextPass:
      'O SERPRO (1964) inaugurou a governança e auditoria tecnológica de dados públicos no Brasil.',
    historicalContextFail:
      'Sem auditoria em lotes de cartões perfurados, registros adulterados comprometem bases fiscais.',
    reference: REGISTRY.machine2.brazilBonus.getMetadata().reference,
  },

  // ======================== MÁQUINA 03 (1970–1990) ========================
  {
    id: 'm3-reaper-maze',
    machineId: 'machine-3',
    region: 'world',
    slotKind: 'defense',
    recommended: true,
    optionLabel: 'ETAPA 1 · MUNDO',
    genreTag: 'Arcade Labirinto',
    title: 'Creeper & Reaper (1971)',
    shortPitch: 'Colete pacotes na ARPANET e use o Orbe Reaper para caçar o Creeper.',
    historicalMoment:
      'Em 1971, o worm Creeper saltava pela ARPANET. Em resposta, Ray Tomlinson criou o Reaper (1972) — o primeiro antivírus da história.',
    whyItFitsEra: 'A perseguição no labirinto retrata o primeiro duelo worm vs. antivírus.',
    howToWin: 'Colete os 12 pacotes âmbar OU pegue um Orbe REAPER verde para purgar os 2 bots Creeper.',
    howToFail: 'Encostar em bots vermelhos 3 vezes ou estourar o tempo.',
    controls: 'WASD Mover · SHIFT Dash',
    historicalContextPass:
      'Creeper (1971) e Reaper (1972) inauguraram o ciclo histórico entre malwares em rede e antivírus.',
    historicalContextFail:
      'Sem um agente ativo de remoção, programas autorreplicantes se espalham pelos nós conectados.',
    reference: REGISTRY.machine3.defense.getMetadata().reference,
  },
  {
    id: 'br3-rnp-backbone',
    machineId: 'machine-3',
    region: 'brazil',
    slotKind: 'brazil',
    recommended: true,
    optionLabel: 'ETAPA 2 · BRASIL',
    genreTag: 'Chain-Dash · RNP',
    title: 'Backbone RNP (1989) — Disquetes',
    shortPitch: 'Limpe vírus de disquete nos polos universitários da RNP em cadeia.',
    historicalMoment:
      'Nos anos 1980, disquetes 5¼" espalharam vírus (Stoned, Brain) em universidades brasileiras enquanto o CNPq lançava a RNP (1989), berço da internet nacional.',
    whyItFitsEra: 'Conectar polos pioneiros da RNP une quarentena de mídias e nascimento da rede acadêmica.',
    howToWin: 'Vá aos polos vermelhos e aperte ESPAÇO para purgar 8 surtos. Limpezas em <2,6s ativam CHAIN RNP.',
    howToFail: 'Deixar 5 dos 6 polos infectados ao mesmo tempo ou esgotar o tempo.',
    controls: 'WASD Mapa RNP · ESPAÇO Desmagnetizar · SHIFT Dash',
    historicalContextPass:
      'A RNP (1989) conectou universidades brasileiras à internet global e impulsionou a segurança acadêmica.',
    historicalContextFail:
      'Compartilhar disquetes sem varredura propaga vírus de boot rapidamente entre laboratórios.',
    reference: REGISTRY.machine3.brazilBonus.getMetadata().reference,
  },

  // ======================== MÁQUINA 04 (1990–2010) ========================
  {
    id: 'm4-packet-defender',
    machineId: 'machine-4',
    region: 'world',
    slotKind: 'attack',
    recommended: true,
    optionLabel: 'ETAPA 1 · MUNDO',
    genreTag: 'Firewall Heurístico',
    title: 'Packet Defender — ILOVEYOU',
    shortPitch: 'Bloqueie worms em 3 faixas e desmascare Trojans no Scanner Heurístico.',
    historicalMoment:
      'Nos anos 2000, o worm ILOVEYOU (.TXT.vbs) e o Code Red (overflow HTTP) infectaram milhões de sistemas em horas via e-mail e Web.',
    whyItFitsEra: 'Anexos disfarçados revelam a assinatura no scanner central, testando falsos positivos.',
    howToWin: 'Mude de faixa (W/S) e aperte ESPAÇO para bloquear 9 ameaças vermelhas, deixando pacotes verdes passarem.',
    howToFail: 'Perder os 4 pontos de integridade (deixar ameaça entrar ou bloquear tráfego verde).',
    controls: 'W/S Faixa · ESPAÇO Quarentena',
    historicalContextPass:
      'ILOVEYOU e Code Red provaram que firewalls e heurística precisam conter engenharia social sem travar a rede.',
    historicalContextFail:
      'Tanto falsos negativos (.TXT.vbs) quanto falsos positivos (bloquear HTTPS) comprometem a operação.',
    reference: REGISTRY.machine4.attack.getMetadata().reference,
  },
  {
    id: 'br4-certbr-banker',
    machineId: 'machine-4',
    region: 'brazil',
    slotKind: 'brazil',
    recommended: true,
    optionLabel: 'ETAPA 2 · BRASIL',
    genreTag: 'CSIRT · Banking',
    title: 'Operação CERT.br (1997)',
    shortPitch: 'Derrube 9 Trojans Bancários nos terminais sem bloquear HTTPS legítimo.',
    historicalMoment:
      'Criado em 1997 (NIC.br/CGI.br), o CERT.br liderou a resposta a incidentes no país enquanto bancos brasileiros inovavam com teclado virtual e token OTP.',
    whyItFitsEra: 'Patrulhar terminais contra telas falsas recria o combate nacional aos Trojans Bancários.',
    howToWin: 'Corra aos terminais vermelhos e aperte ESPAÇO para derrubar 9 ataques. Preserve os terminais verdes.',
    howToFail: 'Permitir 4 roubos de senha, gerar falsos positivos ou estourar o tempo.',
    controls: 'WASD Patrulhar · ESPAÇO Bloquear · SHIFT Dash',
    historicalContextPass:
      'O CERT.br (1997) e as defesas do Internet Banking tornaram o Brasil referência em antifraude digital.',
    historicalContextFail:
      'Trojans Bancários usam telas falsas e keyloggers para capturar credenciais de usuários domésticos.',
    reference: REGISTRY.machine4.brazilBonus.getMetadata().reference,
  },

  // ======================== MÁQUINA 05 (2010–PRESENTE) ========================
  {
    id: 'm5-ransomware-io',
    machineId: 'machine-5',
    region: 'world',
    slotKind: 'attack',
    recommended: true,
    optionLabel: 'ETAPA 1 · MUNDO',
    genreTag: 'SOC Survival',
    title: 'RANSOMWARE.IO — Zero Trust',
    shortPitch: 'Proteja os 4 cofres com Pulso EDR e libere o Escudo Zero Trust.',
    historicalMoment:
      'Em 2017, o WannaCry explorou o EternalBlue (SMBv1) em 150 países. Hoje, soma-se ao phishing por IA e exige SOC com EDR e arquitetura Zero Trust.',
    whyItFitsEra: 'Defender cofres contra múltiplas frentes traduz a contenção automatizada de um SOC moderno.',
    howToWin: 'Neutralize 12 bots WannaCry e Deepfake IA com ESPAÇO (Pulso EDR). 4 abates ativam Escudo Orbital.',
    howToFail: 'Deixar criptografarem os cofres 4 vezes ou estourar o tempo.',
    controls: 'WASD Mover · ESPAÇO Pulso EDR · SHIFT Dash',
    historicalContextPass:
      'WannaCry (2017) e golpes com IA consolidaram EDR ativo e arquitetura Zero Trust (NIST SP 800-207).',
    historicalContextFail:
      'Sem EDR rápido e segmentação Zero Trust, o ransomware se propaga lateralmente em segundos.',
    reference: REGISTRY.machine5.attack.getMetadata().reference,
  },
  {
    id: 'br5-pix-lgpd-med',
    machineId: 'machine-5',
    region: 'brazil',
    slotKind: 'brazil',
    recommended: true,
    optionLabel: 'ETAPA 2 · BRASIL',
    genreTag: 'Bullet-Time · PIX',
    title: 'Escudo PIX & LGPD — Corte MED',
    shortPitch: 'Corte 10 fraudes PIX e vazamentos LGPD em Bullet-Time preservando PIX reais.',
    historicalMoment:
      'A LGPD (Lei 13.709/2018) e o PIX do Banco Central (2020) unem liquidação instantânea, ICP-Brasil, DICT e o Mecanismo Especial de Devolução (MED).',
    whyItFitsEra: 'O corte em Bullet-Time representa o bloqueio cautelar em milissegundos (MED) sem travar o PIX.',
    howToWin: 'Intercepte 10 feixes vermelhos com ESPAÇO (Corte MED em câmera lenta). Deixe feixes verdes passarem.',
    howToFail: 'Perder os 4 pontos de conformidade ou estourar o tempo.',
    controls: 'WASD Mover · ESPAÇO Corte MED · SHIFT Dash',
    historicalContextPass:
      'PIX (DICT/MED) e LGPD/ANPD colocam o Brasil na vanguarda de pagamentos instantâneos e privacidade.',
    historicalContextFail:
      'Sem antifraude em tempo real e MED, transferências fraudulentas liquidam antes da contenção.',
    reference: REGISTRY.machine5.brazilBonus.getMetadata().reference,
  },
];

export function getPrototypesByMachine(machineId: MachineId): readonly ArenaPrototypeDefinition[] {
  return ARENA_PROTOTYPES.filter((item) => item.machineId === machineId);
}

export function getWorldGameByMachine(machineId: MachineId): ArenaPrototypeDefinition {
  return (
    ARENA_PROTOTYPES.find((item) => item.machineId === machineId && item.region === 'world') ??
    ARENA_PROTOTYPES[0]
  );
}

export function getBrazilGameByMachine(machineId: MachineId): ArenaPrototypeDefinition {
  return (
    ARENA_PROTOTYPES.find((item) => item.machineId === machineId && item.region === 'brazil') ??
    ARENA_PROTOTYPES[1]
  );
}

export function getPrototypeById(prototypeId: ArenaPrototypeId): ArenaPrototypeDefinition {
  return ARENA_PROTOTYPES.find((item) => item.id === prototypeId) ?? ARENA_PROTOTYPES[0];
}

export function buildArenaEvaluationResult(params: {
  readonly prototypeId: ArenaPrototypeId;
  readonly passed: boolean;
  readonly scoreBonus: number;
  readonly responseTimeMs: number;
  readonly attempts: number;
  readonly summaryMetric: string;
}): MinigameEvaluationResult {
  const proto = getPrototypeById(params.prototypeId);
  const baseScore = calculateStageScore(params.passed, params.attempts, params.responseTimeMs, 120);
  const totalScore = params.passed ? baseScore + params.scoreBonus : 0;

  return {
    passed: params.passed,
    score: totalScore,
    feedback: {
      kind: proto.slotKind,
      passed: params.passed,
      verdictBadge: params.passed
        ? proto.slotKind === 'brazil'
          ? 'MARCO BRASIL DESBLOQUEADO'
          : proto.slotKind === 'attack'
            ? 'AMEAÇA CONTIDA'
            : 'DEFESA APLICADA'
        : 'FALHA DE CONTENÇÃO',
      responseTimeMs: params.responseTimeMs,
      pointsAwarded: totalScore,
      whatHappened: params.summaryMetric,
      historicalContext: params.passed ? proto.historicalContextPass : proto.historicalContextFail,
      studyReference: proto.reference,
    },
  };
}
