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
 * Curated portfolio catalog: 2 deeply polished Phaser 2D arcade games per era
 * (1 Global Historical Mission + 1 Stylized Brazilian Mission = 10 playable arenas).
 */
export const ARENA_PROTOTYPES: readonly ArenaPrototypeDefinition[] = [
  // ======================== MÁQUINA 01 (< 1950) ========================
  {
    id: 'm1-rotors',
    machineId: 'machine-1',
    region: 'world',
    slotKind: 'attack',
    recommended: true,
    optionLabel: 'ETAPA 1 · MISSÃO MUNDIAL',
    genreTag: 'Rhythm Dial / Lockpick Arcade',
    title: 'Enigma Lockpick — Criptoanálise dos 3 Rotores',
    shortPitch:
      'Calibre 3 engrenagens eletromecânicas na frequência da letra "E" com acertos PERFECT antes da interceptação.',
    historicalMoment:
      'Antes dos computadores modernos, cifras mecânicas como a Enigma (1930–1945) protegiam ordens militares. Em Bletchley Park, matemáticos liderados por Marian Rejewski e Alan Turing descobriram que padrões estatísticos de frequência permitiam quebrar os rotores.',
    whyItFitsEra:
      'Dials rotativos mecânicos com inversão de sentido recriam a tensão real de sintonizar engrenagens eletromecânicas sob pressão de tempo até decifrar "REDE SEGURA ENIGMA".',
    howToWin:
      'Corra até cada um dos 3 rotores no piso da galeria e aperte ESPAÇO quando o ponteiro cruzar o arco verde ("E") 2 vezes por rotor. Acertos PERFECT (faixa âmbar) reduzem a interceptação!',
    howToFail:
      'Errar a frequência acelera o sinal inimigo; se a barra vermelha chegar a 100% ou o tempo acabar antes das 6 calibrações, a interceptação vence.',
    controls: 'A / D ou ← / → para correr entre rotores · ESPAÇO / E para travar engrenagem',
    historicalContextPass:
      'O trabalho matemático de Marian Rejewski e Alan Turing (Bletchley Park) provou que cifras baseadas apenas no segredo do mecanismo, sem entropia suficiente, são quebráveis.',
    historicalContextFail:
      'Cifras de substituição com espaço de chaves reduzido vazam padrões linguísticos (como a alta frequência da letra "E") quando analisadas estatisticamente.',
    reference: REGISTRY.machine1.attack.getMetadata().reference,
  },
  {
    id: 'br1-itamaraty-morse',
    machineId: 'machine-1',
    region: 'brazil',
    slotKind: 'brazil',
    recommended: true,
    optionLabel: 'ETAPA 2 · MISSÃO BRASIL',
    genreTag: 'Stealth Dash · Morse Phase-Shift',
    title: 'Despacho do Itamaraty — Cabo Submarino & FEB',
    shortPitch:
      'Cruze o Atlântico levando 3 despachos cifrados do Rio até a FEB usando Dash em Código Morse contra grampos!',
    historicalMoment:
      'Desde o cabo submarino telegráfico de 1874 até a atuação da Força Expedicionária Brasileira (FEB) na 2ª Guerra Mundial, o Itamaraty utilizava livros de códigos diplomáticos e cifragem em rádio para proteger comunicações estratégicas brasileiras.',
    whyItFitsEra:
      'A travessia tática pelo mapa telegráfico Brasil ↔ Europa com Dash em Código Morse traduz o desafio real de proteger canais físicos compartilhados contra escutas e interceptações.',
    howToWin:
      'Atravesse os 4 cabos submarinos até a estação verde no topo 3 vezes. Aperte ESPAÇO para ativar Dash Cifrado em Morse (0,58s de invulnerabilidade — atravessar feixes vermelhos gera combo!).',
    howToFail:
      'Ser interceptado 3 vezes pelos feixes de escuta vermelhos (sem cifra Morse ativa) ou esgotar o cronômetro.',
    controls: 'WASD ou Setas para navegar pelo cabo · ESPAÇO para Dash Cifrado em Morse',
    historicalContextPass:
      'A proteção de despachos diplomáticos do Itamaraty e as comunicações cifradas da FEB consolidaram as bases da segurança das comunicações estratégicas no Brasil.',
    historicalContextFail:
      'Canais telegráficos e cabos submarinos sem cifragem confiável expõem mensagens diplomáticas e militares a interceptações ao longo do trajeto.',
    reference: REGISTRY.machine1.brazilBonus.getMetadata().reference,
  },

  // ======================== MÁQUINA 02 (1950–1970) ========================
  {
    id: 'm2-memory-io',
    machineId: 'machine-2',
    region: 'world',
    slotKind: 'attack',
    recommended: true,
    optionLabel: 'ETAPA 1 · MISSÃO MUNDIAL',
    genreTag: 'Paper.io · Laços & Corte de Trilha',
    title: 'MEMORY.IO — Guerra de Memória RAM (CTSS)',
    shortPitch:
      'Feche laços para dominar 50% da RAM! Para eliminar um bot, cruze o traçado dele e volte à sua base antes dele!',
    historicalMoment:
      'Em 1962, no mainframe multiusuário CTSS do MIT, vários usuários dividiam a mesma memória pela primeira vez. Uma falha de isolamento no editor ED misturou a mensagem do dia com o arquivo de senhas (PASSWD), gerando o primeiro grande vazamento de senhas da computação.',
    whyItFitsEra:
      'Inspirado em Paper.io com corrida tática de retorno à base, você traça fronteiras de memória, marca traçados invasores e corre para fechar no seu território antes do bot!',
    howToWin:
      '1) Saia da área verde para desenhar sua trilha ciano e volte ao verde para FECHAR O LAÇO e capturar todo o miolo. 2) Para ELIMINAR um bot, passe pelo traçado aberto dele e entre de volta no seu território verde ANTES que ele chegue à base dele! 3) Alcance 50% da RAM (ou termine com maioria).',
    howToFail:
      'Se um bot cruzar sua trilha aberta e chegar à base dele antes de você voltar ao verde 3 vezes (perdendo seus 3 Escudos), ou se os bots terminarem o tempo com mais RAM.',
    controls: 'WASD / Setas: Traçar e Fechar Laços · ESPAÇO: Pulso Bounds-Check (ancora 3×3 e atordoa bots)',
    historicalContextPass:
      'O incidente do CTSS (1962) e os Protection Rings do Multics inauguraram o isolamento formal de processos e a verificação de limites (bounds checking) em sistemas operacionais.',
    historicalContextFail:
      'Sem bounds checking e isolamento entre processos, um programa defeituoso ou malicioso invade blocos vizinhos e expõe credenciais armazenadas na RAM.',
    reference: REGISTRY.machine2.attack.getMetadata().reference,
  },
  {
    id: 'br2-serpro-conveyor',
    machineId: 'machine-2',
    region: 'brazil',
    slotKind: 'brazil',
    recommended: true,
    optionLabel: 'ETAPA 2 · MISSÃO BRASIL',
    genreTag: 'Arkanoid Cibernético · Smash & Multi-Pulso',
    title: 'CPD SERPRO (1964) — Ricochet de Cartões Perfurados',
    shortPitch:
      'Rebata o Pulso de Auditoria nos 15 cartões perfurados adulterados do CPD em Brasília, ative Smash Perfurante e colete Multi-Pulso!',
    historicalMoment:
      'Fundado em 1º de dezembro de 1964, o SERPRO (Serviço Federal de Processamento de Dados) modernizou a administração pública brasileira com grandes CPDs de mainframes IBM e rolos de fitas magnéticas, exigindo rigorosa custódia física e auditoria de lotes em cartões perfurados.',
    whyItFitsEra:
      'Um Arkanoid cibernético ambientado no CPD de Brasília (1964) com rolos giratórios de fita magnética, matriz de cartões perfurados de 80 colunas e selos fiscais blindados traduz a limpeza de jobs corrompidos com mecânica única e viciante.',
    howToWin:
      'Mova o Defletor Magnético (A/D ou ←/→) para rebater o Pulso de Auditoria e purgar todos os 15 cartões adulterados (a fileira dourada exige 2 impactos). Aperte ESPAÇO no contato para SMASH PERFURANTE (atravessa 2 cartões!) e pegue cápsulas de MULTI-PULSO!',
    howToFail:
      'Deixar todos os pulsos caírem abaixo do defletor até esgotar as Fitas de Backup ou estourar o cronômetro antes de purgar os 15 cartões.',
    controls: 'A / D ou ← / → para mover Defletor Magnético · ESPAÇO para Smash Perfurante',
    historicalContextPass:
      'A criação do SERPRO (1964) inaugurou a governança, custódia de fitas magnéticas e auditoria tecnológica de dados públicos em larga escala no Brasil.',
    historicalContextFail:
      'Em sistemas batch de cartões perfurados e fitas magnéticas, a ausência de auditoria rigorosa permitia que lotes adulterados comprometessem bases fiscais inteiras.',
    reference: REGISTRY.machine2.brazilBonus.getMetadata().reference,
  },

  // ======================== MÁQUINA 03 (1970–1990) ========================
  {
    id: 'm3-reaper-maze',
    machineId: 'machine-3',
    region: 'world',
    slotKind: 'defense',
    recommended: true,
    optionLabel: 'ETAPA 1 · MISSÃO MUNDIAL',
    genreTag: 'Pac-Man Cibernético Arcade',
    title: 'Labirinto Creeper & Reaper (1971)',
    shortPitch:
      'Percorra o labirinto da ARPANET coletando dados, pegue o módulo Reaper (1º antivírus) e cace os bots Creeper!',
    historicalMoment:
      'Em 1971, o programa autorreplicante Creeper saltava entre nós da ARPANET exibindo "I\'m the creeper, catch me if you can!". Em resposta, Ray Tomlinson criou o Reaper (1972) — o primeiro antivírus da história.',
    whyItFitsEra:
      'A estética e mecânica de Pac-Man nasceram exatamente nessa era e traduzem com clareza imediata a perseguição entre o primeiro worm em rede (Creeper) e o primeiro programa caçador (Reaper).',
    howToWin:
      'Colete os 12 pacotes âmbar de integridade no labirinto OU pegue um Orbe REAPER verde pulsante para ativar o Modo Caçador (6,5s) e purgar os 2 bots Creeper!',
    howToFail:
      'Encostar em um bot Creeper vermelho fora do Modo Reaper 3 vezes, ou esgotar o tempo.',
    controls: 'WASD ou Setas pelo labirinto · Orbes REAPER verdes ativam Modo Caçador!',
    historicalContextPass:
      'Creeper (1971) e Reaper (1972) inauguraram o ciclo histórico entre softwares autorreplicantes em rede e agentes dedicados de detecção e remoção de ameaças.',
    historicalContextFail:
      'Sem um agente ativo de remoção como o Reaper, processos autorreplicantes consomem recursos e se espalham por nós interconectados.',
    reference: REGISTRY.machine3.defense.getMetadata().reference,
  },
  {
    id: 'br3-rnp-backbone',
    machineId: 'machine-3',
    region: 'brazil',
    slotKind: 'brazil',
    recommended: true,
    optionLabel: 'ETAPA 2 · MISSÃO BRASIL',
    genreTag: 'Chain-Dash · Mapa RNP Brasil',
    title: 'Backbone RNP (1989) — Quarentena de Disquetes',
    shortPitch:
      'Salte em Chain-Dash pelos polos universitários da RNP (USP, UFRJ, UnB, UFMG, UFPE, UFRGS) purgando vírus de disquete!',
    historicalMoment:
      'Durante a Reserva de Mercado dos anos 1980, disquetes 5¼" compartilhados em laboratórios universitários espalharam vírus como Stoned, Brain e Ping-Pong pelo Brasil — no mesmo momento em que o CNPq lançava a RNP (1989), embrião da internet brasileira.',
    whyItFitsEra:
      'Percorrer o mapa estilizado do Brasil conectando os polos pioneiros da RNP com Chain-Dash de desmagnetização une os dois grandes marcos nacionais da década: vírus de disquete e nascimento da rede acadêmica.',
    howToWin:
      'Mova-se até os polos universitários infectados (vermelhos) e aperte ESPAÇO para desmagnetizar 8 surtos. Encadear limpezas em menos de 2,6s recarrega o Dash na hora (CHAIN RNP)!',
    howToFail:
      'Deixar 5 dos 6 polos universitários infectados ao mesmo tempo ou esgotar o cronômetro.',
    controls: 'WASD ou Setas pelo mapa RNP · ESPAÇO para Dash Desmagnetizador em cadeia',
    historicalContextPass:
      'A RNP (1989) conectou as universidades brasileiras à internet global e estimulou a formação das primeiras comunidades acadêmicas de segurança no país.',
    historicalContextFail:
      'O compartilhamento de disquetes sem varredura e políticas de quarentena propagava vírus de boot rapidamente entre laboratórios universitários.',
    reference: REGISTRY.machine3.brazilBonus.getMetadata().reference,
  },

  // ======================== MÁQUINA 04 (1990–2010) ========================
  {
    id: 'm4-packet-defender',
    machineId: 'machine-4',
    region: 'world',
    slotKind: 'attack',
    recommended: true,
    optionLabel: 'ETAPA 1 · MISSÃO MUNDIAL',
    genreTag: 'Lane Shooter + Scanner Heurístico',
    title: 'Packet Defender — Firewall Heurístico',
    shortPitch:
      'Intercepte worms ILOVEYOU e Code Red em 3 faixas e desmascare Trojans disfarçados no Scanner Heurístico!',
    historicalMoment:
      'Na virada dos anos 2000, o e-mail em massa e a Web trouxeram o worm ILOVEYOU (LOVE-LETTER-FOR-YOU.TXT.vbs, 2000) e o Code Red (buffer overflow HTTP no IIS, 2001), atingindo milhões de máquinas em horas.',
    whyItFitsEra:
      'Trojans chegam disfarçados como anexos comuns ("ANEXO.PDF ?") e só revelam a assinatura maliciosa ao cruzar o Scanner Heurístico central — simulando na prática a engenharia social e o equilíbrio contra falsos positivos.',
    howToWin:
      'Troque entre as 3 faixas (W/S ou ↑/↓) e aperte ESPAÇO para colocar em Quarentena 9 ameaças vermelhas, deixando o tráfego verde legítimo (HTTPS/PDF) entrar na LAN.',
    howToFail:
      'Perder os 4 pontos de integridade da rede (deixando ameaça entrar ou bloqueando tráfego verde por engano) ou estourar o cronômetro.',
    controls: 'W / S ou ↑ / ↓ para trocar faixa · ESPAÇO para disparar Feixe de Quarentena',
    historicalContextPass:
      'ILOVEYOU e Code Red provaram que firewalls modernos e análise heurística precisam neutralizar engenharia social sem interromper o tráfego corporativo legítimo.',
    historicalContextFail:
      'Tanto deixar passar um script .TXT.vbs quanto bloquear tráfego legítimo (falso positivo) comprometem a operação de uma organização conectada.',
    reference: REGISTRY.machine4.attack.getMetadata().reference,
  },
  {
    id: 'br4-certbr-banker',
    machineId: 'machine-4',
    region: 'brazil',
    slotKind: 'brazil',
    recommended: true,
    optionLabel: 'ETAPA 2 · MISSÃO BRASIL',
    genreTag: 'Threat Triage · Operação CERT.br',
    title: 'Operação CERT.br (1997) — Escudo Anti-Trojan',
    shortPitch:
      'Patrulhe 4 terminais de Internet Banking brasileiro e derrube 9 pop-ups de Trojan Banker antes do roubo de senhas!',
    historicalMoment:
      'Em 1997 nasceu o CERT.br (mantido pelo NIC.br / CGI.br), tornando o Brasil referência mundial em resposta a incidentes. Nos anos 2000, a onda de Trojans Bancários levou bancos brasileiros a inovar com teclado virtual, token OTP e certificados digitais.',
    whyItFitsEra:
      'Patrulhar terminais de Internet Banking derrubando telas falsas e keyloggers sem bloquear sessões HTTPS legítimas reproduz o desafio real vivido pelo CSIRT nacional e pelos bancos brasileiros.',
    howToWin:
      'Corra até os terminais invadidos por Trojan Banker (vermelhos com barra de captura subindo) e aperte ESPAÇO para derrubar 9 ataques. Não acione bloqueio em terminais HTTPS verdes!',
    howToFail:
      'Deixar 4 capturas de senha completarem (ou gerar falsos positivos em terminais legítimos) ou estourar o tempo.',
    controls: 'WASD ou Setas entre os 4 terminais · ESPAÇO para derrubar Trojan Banker',
    historicalContextPass:
      'A atuação coordenada do CERT.br (desde 1997) e as inovações de segurança do sistema bancário brasileiro colocaram o país na vanguarda da defesa contra fraudes digitais.',
    historicalContextFail:
      'Trojans Bancários usam sobreposição de telas falsas e keyloggers para roubar credenciais mesmo em computadores domésticos comuns.',
    reference: REGISTRY.machine4.brazilBonus.getMetadata().reference,
  },

  // ======================== MÁQUINA 05 (2010–PRESENTE) ========================
  {
    id: 'm5-ransomware-io',
    machineId: 'machine-5',
    region: 'world',
    slotKind: 'attack',
    recommended: true,
    optionLabel: 'ETAPA 1 · MISSÃO MUNDIAL',
    genreTag: 'Vampire Survivors / SOC Dash',
    title: 'RANSOMWARE.IO — Defesa SOC & Zero Trust',
    shortPitch:
      'Proteja os cofres FIN, PIX, LGPD e CLOUD com Dash EDR e desbloqueie o Escudo Orbital Zero Trust!',
    historicalMoment:
      'Em 2017, o ransomware WannaCry explorou a falha EternalBlue (SMBv1) afetando mais de 150 países. Hoje, soma-se ao phishing gerado por IA e exige defesa moderna em SOC com EDR, arquitetura Zero Trust e proteção contínua em nuvem.',
    whyItFitsEra:
      'Ação estilo arena survival com Dash tático e upgrade de Escudo Orbital Zero Trust durante a partida traduz a resposta automatizada de um SOC contemporâneo sob múltiplas frentes de ataque.',
    howToWin:
      'Mova-se pela arena SOC e aperte ESPAÇO (Dash + Pulso EDR) para neutralizar 12 bots WannaCry e Deepfake IA. Com 4 eliminações você ativa o Escudo Orbital Zero Trust automático!',
    howToFail:
      'Os bots criptografarem os cofres 4 vezes (.WNCRY) ou o tempo acabar antes das 12 neutralizações.',
    controls: 'WASD ou Setas na arena SOC · ESPAÇO para Dash + Pulso EDR',
    historicalContextPass:
      'WannaCry (2017) e golpes assistidos por IA consolidaram SOCs modernos com EDR ativo e arquitetura Zero Trust (NIST SP 800-207).',
    historicalContextFail:
      'Sem isolamento rápido de endpoints via EDR e segmentação Zero Trust, o ransomware se propaga lateralmente e criptografa cofres críticos em segundos.',
    reference: REGISTRY.machine5.attack.getMetadata().reference,
  },
  {
    id: 'br5-pix-lgpd-med',
    machineId: 'machine-5',
    region: 'brazil',
    slotKind: 'brazil',
    recommended: true,
    optionLabel: 'ETAPA 2 · MISSÃO BRASIL',
    genreTag: 'Bullet-Time Slash · PIX & LGPD',
    title: 'Escudo PIX & LGPD — Corte MED em Bullet-Time',
    shortPitch:
      'Ative câmera lenta (Bullet-Time) para cortar 10 fraudes PIX/Deepfake e vazamentos LGPD preservando transferências legítimas!',
    historicalMoment:
      'A LGPD (Lei nº 13.709/2018) e o ecossistema PIX do Banco Central (2020) transformaram a economia digital brasileira com liquidação instantânea protegida por certificados ICP-Brasil, diretório DICT e Mecanismo Especial de Devolução (MED).',
    whyItFitsEra:
      'Inspirado no estilo ágil de Katana ZERO, o corte em Bullet-Time representa o bloqueio cautelar em milissegundos (MED) contra golpes de conta laranja e vazamento de dados pessoais sem travar o PIX legítimo.',
    howToWin:
      'Intercepte 10 feixes vermelhos (Golpe Deepfake, Conta Laranja, Vazamento CPF) usando ESPAÇO (Dash MED com Bullet-Time!). Cortar 2+ fraudes de uma vez ativa MULTI-BLOQUEIO ANPD. Deixe feixes ciano/verde passarem!',
    howToFail:
      'Perder os 4 pontos de conformidade (deixando golpes liquidarem no núcleo PIX ou bloqueando PIX legítimo) ou estourar o tempo.',
    controls: 'WASD ou Setas ao redor do Núcleo PIX · ESPAÇO para Corte MED em Bullet-Time',
    historicalContextPass:
      'O PIX com DICT/MED e a LGPD/ANPD posicionam o Brasil como referência global em infraestrutura financeira instantânea e proteção de dados pessoais.',
    historicalContextFail:
      'Sem detecção antifraude em tempo real e mecanismos cautelares como o MED, transferências instantâneas fraudulentas se liquidam antes da contenção.',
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
