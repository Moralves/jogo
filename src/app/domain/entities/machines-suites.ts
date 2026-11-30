import {
  MachineId,
  MinigameEvaluationResult,
} from '../models/machine.models';
import { calculateStageScore } from '../pure/scoring.pure';
import {
  BaseMinigame,
  BrazilAssociationOption,
  BrazilAssociationPair,
  BrazilTelegraphInput,
  MachineOneSuite,
  MinigameMetadata,
} from './minigame.base';

// ============================================================================
// BASE REUTILIZÁVEL PARA FASES BÔNUS BRASIL (DRY + POLIMORFISMO)
// ============================================================================

export interface BrazilBonusConfig {
  readonly metadata: MinigameMetadata;
  readonly pairs: readonly BrazilAssociationPair[];
  readonly options: readonly BrazilAssociationOption[];
  readonly failWhatHappened: string;
  readonly failHistoricalContext: string;
  readonly passWhatHappened: string;
  readonly passHistoricalContext: string;
}

export class BrazilHistoricalAssociationMinigame extends BaseMinigame<BrazilTelegraphInput> {
  readonly pairs: readonly BrazilAssociationPair[];
  readonly options: readonly BrazilAssociationOption[];
  private readonly failWhatHappened: string;
  private readonly failHistoricalContext: string;
  private readonly passWhatHappened: string;
  private readonly passHistoricalContext: string;

  constructor(config: BrazilBonusConfig) {
    super(config.metadata);
    this.pairs = config.pairs;
    this.options = config.options;
    this.failWhatHappened = config.failWhatHappened;
    this.failHistoricalContext = config.failHistoricalContext;
    this.passWhatHappened = config.passWhatHappened;
    this.passHistoricalContext = config.passHistoricalContext;
  }

  override evaluate(
    input: BrazilTelegraphInput,
    attempts: number,
    responseTimeMs: number
  ): MinigameEvaluationResult {
    const allMatched = this.pairs.every(
      (pair) => input.selections[pair.id] === pair.correctOptionId
    );
    const score = calculateStageScore(
      allMatched,
      attempts,
      responseTimeMs,
      this.metadata.basePoints
    );

    if (!allMatched) {
      return {
        passed: false,
        score: 0,
        feedback: this.buildFeedback({
          passed: false,
          verdictBadge: 'FALHA DE CONTENÇÃO — TENTAR NOVAMENTE',
          responseTimeMs,
          pointsAwarded: 0,
          whatHappened: this.failWhatHappened,
          historicalContext: this.failHistoricalContext,
        }),
      };
    }

    return {
      passed: true,
      score,
      feedback: this.buildFeedback({
        passed: true,
        verdictBadge: 'MARCO BRASIL DESBLOQUEADO',
        responseTimeMs,
        pointsAwarded: score,
        whatHappened: this.passWhatHappened,
        historicalContext: this.passHistoricalContext,
      }),
    };
  }
}

// ============================================================================
// MÁQUINA 2 (1950–1970) — CTSS, MULTICS & SERPRO (1964)
// ============================================================================

export interface MemorySegmentBlock {
  readonly id: string;
  readonly address: string;
  readonly label: string;
  readonly owner: string;
  readonly preview: string;
  readonly leaking: boolean;
}

export interface CtssRootCauseOption {
  readonly id: string;
  readonly label: string;
}

export interface CtssMemoryLeakInput {
  readonly selectedSegmentId: string;
  readonly selectedCauseId: string;
}

export class CtssMemoryLeakAttackMinigame extends BaseMinigame<CtssMemoryLeakInput> {
  readonly segments: readonly MemorySegmentBlock[] = [
    {
      id: 'seg-0000',
      address: '0x0000–0x01FF',
      label: 'NÚCLEO SUPERVISOR CTSS',
      owner: 'SYSTEM',
      preview: 'SCHEDULER · INTERRUPT VECTOR · CLOCK',
      leaking: false,
    },
    {
      id: 'seg-0200',
      address: '0x0200–0x03FF',
      label: 'ÁREA DE USUÁRIO (FORTRAN)',
      owner: 'USER_14',
      preview: 'MATRIX_CALC.F · STACK=0x03A0 · BOUND=OK',
      leaking: false,
    },
    {
      id: 'seg-0400',
      address: '0x0400–0x05FF',
      label: 'BUFFER COMPARTILHADO ED / MOTD',
      owner: 'TEMP_SWAP',
      preview: 'PTR+0x1F8 >> LEAK: UFD/PASSWD [ADMIN:M1T62]',
      leaking: true,
    },
    {
      id: 'seg-0600',
      address: '0x0600–0x07FF',
      label: 'FILA DE IMPRESSÃO (SPOOLER)',
      owner: 'IO_CTRL',
      preview: 'LINE_PRINTER_01 · JOB #408 · LOCKED',
      leaking: false,
    },
  ];

  readonly rootCauses: readonly CtssRootCauseOption[] = [
    {
      id: 'bounds-isolation',
      label: 'Falta de bounds checking e isolamento de memória/arquivos temporários',
    },
    {
      id: 'dns-spoofing',
      label: 'Envenenamento de cache DNS na camada de rede',
    },
    {
      id: 'printer-jam',
      label: 'Sobrecarga física no barramento da impressora de linha',
    },
  ];

  constructor() {
    super({
      machineId: 'machine-2',
      kind: 'attack',
      title: 'Vazamento de Memória no Mainframe (CTSS)',
      subtitle: 'Minijogo 1 · Anatomia do Ataque (Isolamento de Memória)',
      instructions:
        'Inspecione os 4 segmentos de memória do mainframe CTSS (MIT, 1962), selecione o bloco que expõe o arquivo de senhas e identifique a causa raiz da vulnerabilidade.',
      basePoints: 120,
      reference: {
        label: 'CTSS — Compatible Time-Sharing System & Password File Incident (1962)',
        institution: 'MIT Project MAC / Computer History Museum',
        reference: 'multicians.org/thvv/7094.html',
      },
    });
  }

  override evaluate(
    input: CtssMemoryLeakInput,
    attempts: number,
    responseTimeMs: number
  ): MinigameEvaluationResult {
    const passed =
      input.selectedSegmentId === 'seg-0400' && input.selectedCauseId === 'bounds-isolation';
    const score = calculateStageScore(passed, attempts, responseTimeMs, this.metadata.basePoints);

    if (!passed) {
      return {
        passed: false,
        score: 0,
        feedback: this.buildFeedback({
          passed: false,
          verdictBadge: 'FALHA DE CONTENÇÃO — TENTAR NOVAMENTE',
          responseTimeMs,
          pointsAwarded: 0,
          whatHappened:
            'O vazamento ainda persiste: procure o segmento cujo ponteiro ultrapassa o limite (PTR+0x1F8) expondo UFD/PASSWD e associe à ausência de bounds checking e isolamento.',
          historicalContext:
            'No CTSS do MIT (1962), falhas no isolamento de arquivos temporários do editor ED misturaram a mensagem do dia (MOTD) com o arquivo de senhas dos usuários.',
        }),
      };
    }

    return {
      passed: true,
      score,
      feedback: this.buildFeedback({
        passed: true,
        verdictBadge: 'AMEAÇA CONTIDA',
        responseTimeMs,
        pointsAwarded: score,
        whatHappened:
          'Você localizou o vazamento no segmento 0x0400 (Buffer ED/MOTD) causado pela ausência de bounds checking e isolamento entre espaços de memória compartilhados.',
        historicalContext:
          'O incidente do CTSS (1962) marcou a história como um dos primeiros vazamentos de senhas em sistemas multiusuário, impulsionando pesquisas formais em proteção de memória.',
      }),
    };
  }
}

export type ProtectionRingLevel = 0 | 1 | 2 | 3;

export interface MulticsLayerItem {
  readonly id: string;
  readonly label: string;
  readonly description: string;
  readonly expectedRing: ProtectionRingLevel;
}

export interface MulticsRingsInput {
  readonly assignments: Readonly<Record<string, ProtectionRingLevel | null>>;
  readonly enforceLeastPrivilegeAcl: boolean;
}

export class MulticsProtectionRingsDefenseMinigame extends BaseMinigame<MulticsRingsInput> {
  readonly layers: readonly MulticsLayerItem[] = [
    {
      id: 'kernel',
      label: 'Núcleo Supervisor & Memória Física',
      description: 'Controle direto de hardware, escalonamento e paginação.',
      expectedRing: 0,
    },
    {
      id: 'filesystem',
      label: 'Sistema de Arquivos & Controle ACL',
      description: 'Verificação de permissões de leitura/escrita em segmentos.',
      expectedRing: 1,
    },
    {
      id: 'libraries',
      label: 'Compiladores & Bibliotecas Compartilhadas',
      description: 'Rotinas utilitárias reutilizadas por múltiplos programas.',
      expectedRing: 2,
    },
    {
      id: 'user-apps',
      label: 'Processos e Terminais de Usuário',
      description: 'Execução de comandos e sessões interativas comuns.',
      expectedRing: 3,
    },
  ];

  constructor() {
    super({
      machineId: 'machine-2',
      kind: 'defense',
      title: 'Matriz de Permissões Multics',
      subtitle: 'Minijogo 2 · Engenharia de Defesa (Protection Rings & ACL)',
      instructions:
        'Atribua cada camada do sistema Multics ao Anel de Proteção correto (Ring 0 = privilégio máximo até Ring 3 = usuário) e habilite a política de Menor Privilégio via ACL.',
      basePoints: 120,
      reference: {
        label: 'The Protection of Information in Computer Systems (1975)',
        institution: 'Jerome H. Saltzer & Michael D. Schroeder · MIT / IEEE',
        reference: 'web.mit.edu/Saltzer/www/publications/protection/',
      },
    });
  }

  override evaluate(
    input: MulticsRingsInput,
    attempts: number,
    responseTimeMs: number
  ): MinigameEvaluationResult {
    const ringsValid = this.layers.every(
      (layer) => input.assignments[layer.id] === layer.expectedRing
    );
    const passed = ringsValid && input.enforceLeastPrivilegeAcl;
    const score = calculateStageScore(passed, attempts, responseTimeMs, this.metadata.basePoints);

    if (!passed) {
      return {
        passed: false,
        score: 0,
        feedback: this.buildFeedback({
          passed: false,
          verdictBadge: 'FALHA DE CONTENÇÃO — TENTAR NOVAMENTE',
          responseTimeMs,
          pointsAwarded: 0,
          whatHappened:
            'A segregação de privilégios está incompleta: o Núcleo deve ficar no Ring 0, Arquivos/ACL no Ring 1, Bibliotecas no Ring 2, Usuário no Ring 3, com Menor Privilégio ativado.',
          historicalContext:
            'No Multics, os anéis concêntricos de proteção em hardware impediam que processos de usuário (Ring 3) alterassem diretamente estruturas críticas do núcleo (Ring 0).',
        }),
      };
    }

    return {
      passed: true,
      score,
      feedback: this.buildFeedback({
        passed: true,
        verdictBadge: 'DEFESA APLICADA',
        responseTimeMs,
        pointsAwarded: score,
        whatHappened:
          'Todos os 4 anéis concêntricos (Ring 0–3) e a política de Menor Privilégio (ACL) foram configurados corretamente, isolando processos de usuário do núcleo do mainframe.',
        historicalContext:
          'Introduzidos pelo projeto Multics (MIT, GE e Bell Labs), os Protection Rings e os princípios de Saltzer & Schroeder fundamentam até hoje a arquitetura de CPUs x86/ARM e sistemas operacionais modernos.',
      }),
    };
  }
}

export class MachineTwoSuite {
  readonly attack = new CtssMemoryLeakAttackMinigame();
  readonly defense = new MulticsProtectionRingsDefenseMinigame();
  readonly brazilBonus = new BrazilHistoricalAssociationMinigame({
    metadata: {
      machineId: 'machine-2',
      kind: 'brazil',
      title: 'Criação do SERPRO (1964) e Mainframes Públicos',
      subtitle: 'Fase Bônus · Conexão Brasil (1950–1970)',
      instructions:
        'Associe cada marco da computação pública brasileira nos anos 1960 à prática de segurança física e lógica adotada nos primeiros CPDs.',
      basePoints: 100,
      reference: {
        label: 'Lei nº 4.516/1964 — Criação do SERPRO e História dos CPDs Públicos',
        institution: 'SERPRO / Presidência da República',
        reference: 'planalto.gov.br/ccivil_03/leis/1950-1969/l4516.htm',
      },
    },
    pairs: [
      {
        id: 'serpro',
        prompt: 'Criação do SERPRO pela Lei nº 4.516 (1964)',
        correctOptionId: 'public-custody',
      },
      {
        id: 'tapes',
        prompt: 'Armazenamento de registros fiscais em fitas magnéticas nos CPDs',
        correctOptionId: 'physical-segregation',
      },
      {
        id: 'irpf',
        prompt: 'Processamento centralizado das declarações da Receita Federal',
        correctOptionId: 'logical-audit',
      },
    ],
    options: [
      {
        id: 'public-custody',
        label: 'Institucionalização da custódia estatal de processamento de dados no Brasil',
      },
      {
        id: 'physical-segregation',
        label: 'Cofres climatizados, fitotecas restritas e controle rigoroso de acesso físico',
      },
      {
        id: 'logical-audit',
        label: 'Segregação de operadores, trilhas de auditoria e sigilo fiscal em mainframe',
      },
    ],
    failWhatHappened:
      'Revise a correspondência entre o SERPRO (1964), a proteção física das fitotecas e o sigilo fiscal no processamento de dados públicos.',
    failHistoricalContext:
      'Nos anos 1960, a segurança em CPDs governamentais combinava acesso físico estrito às fitas magnéticas com segregação de funções operacionais.',
    passWhatHappened:
      'Você associou corretamente o papel institucional do SERPRO (1964), a custódia física em fitotecas e os controles de auditoria fiscal dos primeiros CPDs brasileiros.',
    passHistoricalContext:
      'Fundado em 1º de dezembro de 1964, o SERPRO consolidou a engenharia nacional de processamento de dados de grande porte e inaugurou padrões brasileiros de sigilo e governança de dados públicos.',
  });

  getAllChallenges(): readonly BaseMinigame<never>[] {
    return [
      this.attack as BaseMinigame<never>,
      this.defense as BaseMinigame<never>,
      this.brazilBonus as BaseMinigame<never>,
    ];
  }
}

// ============================================================================
// MÁQUINA 3 (1970–1990) — ARPANET / MORRIS WORM, VÍRUS BRAIN & RNP
// ============================================================================

export interface ArpanetNodeItem {
  readonly id: string;
  readonly name: string;
  readonly serviceLog: string;
  readonly infected: boolean;
}

export interface MorrisWormInput {
  readonly quarantinedNodeIds: readonly string[];
  readonly disableFingerdAndSendmailDebug: boolean;
}

export class MorrisWormOutbreakAttackMinigame extends BaseMinigame<MorrisWormInput> {
  readonly nodes: readonly ArpanetNodeItem[] = [
    { id: 'ucla', name: 'UCLA-IMP1', serviceLog: 'NCP/TCP · tráfego normal (12% CPU)', infected: false },
    { id: 'sri', name: 'SRI-NIC', serviceLog: 'DNS/WHOIS · tráfego nominal', infected: false },
    { id: 'cornell', name: 'CORNELL-CS', serviceLog: 'ALERTA: sendmail DEBUG + fork storm (98% CPU)', infected: true },
    { id: 'mit', name: 'MIT-AI', serviceLog: 'ALERTA: fingerd buffer overflow ativo (96% CPU)', infected: true },
    { id: 'berkeley', name: 'UCB-VAX', serviceLog: 'ALERTA: rsh/rexec replicação em massa (99% CPU)', infected: true },
    { id: 'cmu', name: 'CMU-CERT', serviceLog: 'Estação de coordenação limpa (18% CPU)', infected: false },
    { id: 'harvard', name: 'HARVARD-NET', serviceLog: 'Backbone acadêmico estável (21% CPU)', infected: false },
    { id: 'rand', name: 'RAND-HOST', serviceLog: 'Gateway verificado sem anomalias', infected: false },
  ];

  constructor() {
    super({
      machineId: 'machine-3',
      kind: 'attack',
      title: 'Surtos na Rede (Creeper & Morris Worm)',
      subtitle: 'Minijogo 1 · Anatomia do Ataque (Contenção de Worm na ARPANET)',
      instructions:
        'Coloque em quarentena exclusivamente os 3 nós da ARPANET infectados pelo Morris Worm (1988) sem derrubar os 5 nós saudáveis e desative os vetores explorados (fingerd / sendmail DEBUG).',
      basePoints: 120,
      reference: {
        label: 'The Morris Worm (1988) & Creation of CERT/CC',
        institution: 'FBI History / SEI Carnegie Mellon University',
        reference: 'sei.cmu.edu/about/divisions/cert/',
      },
    });
  }

  override evaluate(
    input: MorrisWormInput,
    attempts: number,
    responseTimeMs: number
  ): MinigameEvaluationResult {
    const selected = new Set(input.quarantinedNodeIds);
    const infectedIds = this.nodes.filter((n) => n.infected).map((n) => n.id);
    const exactMatch =
      selected.size === infectedIds.length && infectedIds.every((id) => selected.has(id));
    const passed = exactMatch && input.disableFingerdAndSendmailDebug;
    const score = calculateStageScore(passed, attempts, responseTimeMs, this.metadata.basePoints);

    if (!passed) {
      return {
        passed: false,
        score: 0,
        feedback: this.buildFeedback({
          passed: false,
          verdictBadge: 'FALHA DE CONTENÇÃO — TENTAR NOVAMENTE',
          responseTimeMs,
          pointsAwarded: 0,
          whatHappened:
            'A contenção falhou: isole apenas os 3 hosts com sinais de replicação anômala (CORNELL-CS, MIT-AI e UCB-VAX) e desative os serviços vulneráveis fingerd e sendmail DEBUG.',
          historicalContext:
            'Em 2 de novembro de 1988, o Morris Worm explorou falhas em sendmail, fingerd e rsh, paralisando cerca de 6.000 hosts (~10% da internet da época).',
        }),
      };
    }

    return {
      passed: true,
      score,
      feedback: this.buildFeedback({
        passed: true,
        verdictBadge: 'AMEAÇA CONTIDA',
        responseTimeMs,
        pointsAwarded: score,
        whatHappened:
          'Os 3 nós comprometidos da ARPANET foram isolados com precisão cirúrgica e os vetores fingerd/sendmail DEBUG foram neutralizados, preservando o backbone acadêmico.',
        historicalContext:
          'Após o precursor experimental Creeper (1971), o surto do Morris Worm (1988) motivou a DARPA a criar o CERT/CC na Carnegie Mellon University — o primeiro centro mundial de resposta a incidentes.',
      }),
    };
  }
}

export interface BootSectorHexRow {
  readonly offset: string;
  readonly hexBytes: string;
  readonly ascii: string;
  readonly malicious: boolean;
}

export interface BrainHexScannerInput {
  readonly flaggedOffsets: readonly string[];
  readonly restoreCleanBootSector: boolean;
}

export class BrainBootSectorDefenseMinigame extends BaseMinigame<BrainHexScannerInput> {
  readonly rows: readonly BootSectorHexRow[] = [
    {
      offset: '0x0000',
      hexBytes: 'FA E9 4A 01 90 42 52 41',
      ascii: '..J..BRA [HOOK JMP]',
      malicious: true,
    },
    {
      offset: '0x0010',
      hexBytes: '00 02 02 01 00 02 70 00',
      ascii: '......p. [BPB FAT12]',
      malicious: false,
    },
    {
      offset: '0x0080',
      hexBytes: 'B8 00 00 8E D8 8E C0 BC',
      ascii: '........ [BIOS INIT]',
      malicious: false,
    },
    {
      offset: '0x0140',
      hexBytes: '28 63 29 20 42 72 61 69',
      ascii: '(c) Brain [BAD_SECT]',
      malicious: true,
    },
    {
      offset: '0x01A0',
      hexBytes: '4E 6F 6E 2D 53 79 73 74',
      ascii: 'Non-Syst [DOS MSG]',
      malicious: false,
    },
    {
      offset: '0x01F0',
      hexBytes: '00 00 00 00 00 00 55 AA',
      ascii: '......U. [BOOT SIG]',
      malicious: false,
    },
  ];

  constructor() {
    super({
      machineId: 'machine-3',
      kind: 'defense',
      title: 'Caça ao Vírus Brain (Reaper & Hex Scanner)',
      subtitle: 'Minijogo 2 · Engenharia de Defesa (Inspeção do Setor 0 / 512 Bytes)',
      instructions:
        'Inspecione o dump hexadecimal do Setor de Boot (512 bytes) do disquete 5¼", marque exatamente os 2 offsets adulterados pelo Vírus Brain (1986) e execute a restauração limpa do Setor 0.',
      basePoints: 120,
      reference: {
        label: 'Brain Boot Sector Virus (1986) & Creeper/Reaper (1971–1972)',
        institution: 'Computer History Museum / F-Secure Threat Library',
        reference: 'computerhistory.org/timeline/1986/',
      },
    });
  }

  override evaluate(
    input: BrainHexScannerInput,
    attempts: number,
    responseTimeMs: number
  ): MinigameEvaluationResult {
    const flagged = new Set(input.flaggedOffsets);
    const maliciousOffsets = this.rows.filter((r) => r.malicious).map((r) => r.offset);
    const exactMatch =
      flagged.size === maliciousOffsets.length &&
      maliciousOffsets.every((off) => flagged.has(off));
    const passed = exactMatch && input.restoreCleanBootSector;
    const score = calculateStageScore(passed, attempts, responseTimeMs, this.metadata.basePoints);

    if (!passed) {
      return {
        passed: false,
        score: 0,
        feedback: this.buildFeedback({
          passed: false,
          verdictBadge: 'FALHA DE CONTENÇÃO — TENTAR NOVAMENTE',
          responseTimeMs,
          pointsAwarded: 0,
          whatHappened:
            'O Setor 0 ainda está infectado: localize os 2 offsets adulterados (0x0000 com desvio JMP e 0x0140 com assinatura "(c) Brain") e marque a restauração limpa do Boot Sector.',
          historicalContext:
            'O Vírus Brain (1986) substituía o setor de boot (Setor 0) de disquetes IBM PC, redirecionando a inicialização e ocultando seu código em setores marcados como defeituosos.',
        }),
      };
    }

    return {
      passed: true,
      score,
      feedback: this.buildFeedback({
        passed: true,
        verdictBadge: 'DEFESA APLICADA',
        responseTimeMs,
        pointsAwarded: score,
        whatHappened:
          'As assinaturas maliciosas em 0x0000 e 0x0140 foram identificadas e o Setor 0 original de 512 bytes foi restaurado com integridade, preservando a assinatura padrão 55 AA.',
        historicalContext:
          'Inspirada pelo programa Reaper (1972) criado para remover o Creeper, a detecção por assinaturas hexadecimais no setor de boot deu origem à indústria moderna de antivírus.',
      }),
    };
  }
}

export class MachineThreeSuite {
  readonly attack = new MorrisWormOutbreakAttackMinigame();
  readonly defense = new BrainBootSectorDefenseMinigame();
  readonly brazilBonus = new BrazilHistoricalAssociationMinigame({
    metadata: {
      machineId: 'machine-3',
      kind: 'brazil',
      title: 'Reserva de Mercado, Vírus de Disquete e RNP (1984–1989)',
      subtitle: 'Fase Bônus · Conexão Brasil (1970–1990)',
      instructions:
        'Conecte os marcos brasileiros da microinformática e das redes acadêmicas dos anos 1980 às suas implicações em segurança da informação.',
      basePoints: 100,
      reference: {
        label: 'Nossa História — RNP (1989) & Política Nacional de Informática (Lei nº 7.232/1984)',
        institution: 'RNP / MCTI / Planalto',
        reference: 'rnp.br/sobre/nossa-historia',
      },
    },
    pairs: [
      {
        id: 'pni',
        prompt: 'Política Nacional de Informática / Reserva de Mercado (Lei nº 7.232/1984)',
        correctOptionId: 'local-ecosystems',
      },
      {
        id: 'floppy',
        prompt: 'Infecção por vírus de disquete (Stoned / Ping-Pong) em laboratórios universitários',
        correctOptionId: 'floppy-hygiene',
      },
      {
        id: 'rnp',
        prompt: 'Criação da Rede Nacional de Pesquisa — RNP (MCT/CNPq, 1989)',
        correctOptionId: 'academic-backbone',
      },
    ],
    options: [
      {
        id: 'local-ecosystems',
        label: 'Formação de engenharia nacional em micros compatíveis e primeiros utilitários locais',
      },
      {
        id: 'floppy-hygiene',
        label: 'Uso de trava contra gravação, triagem de mídias e vacinas de setor de boot',
      },
      {
        id: 'academic-backbone',
        label: 'Estruturação da espinha dorsal acadêmica que preparou a chegada da internet no Brasil',
      },
    ],
    failWhatHappened:
      'Verifique a associação entre a Lei de Informática (1984), os surtos de disquete nos laboratórios e a criação da RNP (1989).',
    failHistoricalContext:
      'Antes da internet comercial no Brasil, disquetes compartilhados eram o principal vetor de contágio, enquanto a RNP (1989) lançava a infraestrutura acadêmica nacional.',
    passWhatHappened:
      'Você conectou corretamente a Reserva de Mercado (1984), as práticas contra vírus de disquete em universidades e o marco histórico da criação da RNP (1989).',
    passHistoricalContext:
      'Em setembro de 1989, o MCT e o CNPq lançaram a RNP, formando a base técnica e operacional que conectaria o Brasil à internet global em 1992.',
  });

  getAllChallenges(): readonly BaseMinigame<never>[] {
    return [
      this.attack as BaseMinigame<never>,
      this.defense as BaseMinigame<never>,
      this.brazilBonus as BaseMinigame<never>,
    ];
  }
}

// ============================================================================
// MÁQUINA 4 (1990–2010) — ILOVEYOU / CODE RED, FIREWALL & CERT.BR (1997)
// ============================================================================

export type TriageDecision = 'quarantine' | 'allow';

export interface TrafficTriageItem {
  readonly id: string;
  readonly channel: 'E-MAIL' | 'HTTP';
  readonly subjectOrUri: string;
  readonly detail: string;
  readonly expectedDecision: TriageDecision;
}

export interface EmailStormTriageInput {
  readonly decisions: Readonly<Record<string, TriageDecision | null>>;
}

export class EmailStormTriageAttackMinigame extends BaseMinigame<EmailStormTriageInput> {
  readonly items: readonly TrafficTriageItem[] = [
    {
      id: 'ev-iloveyou',
      channel: 'E-MAIL',
      subjectOrUri: 'ILOVEYOU — Anexo: LOVE-LETTER-FOR-YOU.TXT.vbs',
      detail: 'Extensão dupla ocultando script VBScript autoexecutável.',
      expectedDecision: 'quarantine',
    },
    {
      id: 'ev-codered',
      channel: 'HTTP',
      subjectOrUri: 'GET /default.ida?NNNNNNNN...%u9090 HTTP/1.0',
      detail: 'Payload anômalo de buffer overflow mirando Microsoft IIS.',
      expectedDecision: 'quarantine',
    },
    {
      id: 'ev-memo',
      channel: 'E-MAIL',
      subjectOrUri: 'Ata-Reuniao-Diretoria-2001.pdf (assinado)',
      detail: 'Remetente interno verificado, sem macros ou scripts.',
      expectedDecision: 'allow',
    },
    {
      id: 'ev-portal',
      channel: 'HTTP',
      subjectOrUri: 'GET /portal/institucional/index.html HTTP/1.1',
      detail: 'Requisição padrão ao portal público da organização.',
      expectedDecision: 'allow',
    },
    {
      id: 'ev-melissa',
      channel: 'E-MAIL',
      subjectOrUri: 'Important Message — Anexo: list.doc (Macro AutoOpen)',
      detail: 'Documento Word contendo macro que dispara envio para 50 contatos.',
      expectedDecision: 'quarantine',
    },
  ];

  constructor() {
    super({
      machineId: 'machine-4',
      kind: 'attack',
      title: 'Tempestade de E-mails e Portas Abertas',
      subtitle: 'Minijogo 1 · Anatomia do Ataque (Triagem ILOVEYOU & Code Red)',
      instructions:
        'Classifique os 5 eventos de rede e e-mail recebidos: envie ameaças (extensão dupla .TXT.vbs, macro worm e buffer overflow HTTP) para QUARENTENA e libere o tráfego legítimo.',
      basePoints: 120,
      reference: {
        label: 'CERT/CC Advisories CA-2000-04 (ILOVEYOU) & CA-2001-19 (Code Red)',
        institution: 'CERT/CC · Carnegie Mellon University',
        reference: 'sei.cmu.edu/about/divisions/cert/',
      },
    });
  }

  override evaluate(
    input: EmailStormTriageInput,
    attempts: number,
    responseTimeMs: number
  ): MinigameEvaluationResult {
    const passed = this.items.every(
      (item) => input.decisions[item.id] === item.expectedDecision
    );
    const score = calculateStageScore(passed, attempts, responseTimeMs, this.metadata.basePoints);

    if (!passed) {
      return {
        passed: false,
        score: 0,
        feedback: this.buildFeedback({
          passed: false,
          verdictBadge: 'FALHA DE CONTENÇÃO — TENTAR NOVAMENTE',
          responseTimeMs,
          pointsAwarded: 0,
          whatHappened:
            'A triagem contém falso positivo ou ameaça liberada: coloque em QUARENTENA o anexo .TXT.vbs (ILOVEYOU), a requisição /default.ida (Code Red) e list.doc (macro), liberando apenas o PDF assinado e /index.html.',
          historicalContext:
            'Entre 1999 e 2001, Melissa, ILOVEYOU e Code Red provaram como engenharia social em massa e serviços HTTP expostos podiam infectar milhões de máquinas em poucas horas.',
        }),
      };
    }

    return {
      passed: true,
      score,
      feedback: this.buildFeedback({
        passed: true,
        verdictBadge: 'AMEAÇA CONTIDA',
        responseTimeMs,
        pointsAwarded: score,
        whatHappened:
          'Todos os vetores maliciosos (ILOVEYOU .TXT.vbs, Code Red HTTP buffer overflow e Melissa macro) foram colocados em quarentena sem interromper o tráfego corporativo legítimo.',
        historicalContext:
          'O worm ILOVEYOU (maio de 2000) atingiu dezenas de milhões de computadores em horas, consolidando filtros de anexos executáveis e treinamento anti-engenharia social.',
      }),
    };
  }
}

export type FirewallRuleAction = 'ALLOW' | 'DENY';

export interface FirewallRuleSpec {
  readonly id: string;
  readonly portProtocol: string;
  readonly service: string;
  readonly direction: string;
  readonly expectedAction: FirewallRuleAction;
}

export interface PerimeterFirewallInput {
  readonly rules: Readonly<Record<string, FirewallRuleAction>>;
  readonly enableBehavioralHeuristics: boolean;
}

export class PerimeterFirewallDefenseMinigame extends BaseMinigame<PerimeterFirewallInput> {
  readonly rules: readonly FirewallRuleSpec[] = [
    {
      id: 'tcp-135',
      portProtocol: 'TCP 135',
      service: 'RPC / DCOM (vetor Blaster)',
      direction: 'EXTERNO → LAN',
      expectedAction: 'DENY',
    },
    {
      id: 'tcp-445',
      portProtocol: 'TCP 445',
      service: 'SMB / Compartilhamento Windows',
      direction: 'EXTERNO → LAN',
      expectedAction: 'DENY',
    },
    {
      id: 'tcp-443',
      portProtocol: 'TCP 443',
      service: 'HTTPS Corporativo (TLS)',
      direction: 'LAN ↔ WEB',
      expectedAction: 'ALLOW',
    },
    {
      id: 'udp-53',
      portProtocol: 'UDP 53',
      service: 'DNS Interno Autorizado',
      direction: 'LAN → RESOLVER',
      expectedAction: 'ALLOW',
    },
  ];

  constructor() {
    super({
      machineId: 'machine-4',
      kind: 'defense',
      title: 'Configurando a Perimetral (Firewall & Heurística)',
      subtitle: 'Minijogo 2 · Engenharia de Defesa (Regras de Firewall Stateful)',
      instructions:
        'Configure o firewall de perímetro bloqueando (DENY) as portas RPC/SMB expostas à internet (135 e 445), mantendo serviços essenciais (443 e 53) em ALLOW, e ative a análise heurística comportamental.',
      basePoints: 120,
      reference: {
        label: 'NIST SP 800-41 — Guidelines on Firewalls and Firewall Policy',
        institution: 'NIST / CERT.br',
        reference: 'csrc.nist.gov/publications/detail/sp/800-41/rev-1/final',
      },
    });
  }

  override evaluate(
    input: PerimeterFirewallInput,
    attempts: number,
    responseTimeMs: number
  ): MinigameEvaluationResult {
    const rulesValid = this.rules.every(
      (rule) => input.rules[rule.id] === rule.expectedAction
    );
    const passed = rulesValid && input.enableBehavioralHeuristics;
    const score = calculateStageScore(passed, attempts, responseTimeMs, this.metadata.basePoints);

    if (!passed) {
      return {
        passed: false,
        score: 0,
        feedback: this.buildFeedback({
          passed: false,
          verdictBadge: 'FALHA DE CONTENÇÃO — TENTAR NOVAMENTE',
          responseTimeMs,
          pointsAwarded: 0,
          whatHappened:
            'A defesa perimetral tem brechas ou bloqueios indevidos: bloqueie TCP 135 (RPC) e TCP 445 (SMB) externos, mantenha TCP 443 (HTTPS) e UDP 53 (DNS) liberados e habilite a detecção heurística.',
          historicalContext:
            'Nos anos 2000, worms como Blaster (TCP 135) e Sasser/Conficker (TCP 445) exploraram portas administrativas expostas na borda, tornando firewalls stateful e heurística indispensáveis.',
        }),
      };
    }

    return {
      passed: true,
      score,
      feedback: this.buildFeedback({
        passed: true,
        verdictBadge: 'DEFESA APLICADA',
        responseTimeMs,
        pointsAwarded: score,
        whatHappened:
          'As portas críticas RPC/SMB (135/445) foram bloqueadas no perímetro, HTTPS/DNS permaneceram operacionais e a análise heurística comportamental foi ativada contra variantes desconhecidas.',
        historicalContext:
          'A combinação de filtragem perimetral rigorosa com detecção comportamental marcou a profissionalização da defesa corporativa durante a expansão da banda larga.',
      }),
    };
  }
}

export class MachineFourSuite {
  readonly attack = new EmailStormTriageAttackMinigame();
  readonly defense = new PerimeterFirewallDefenseMinigame();
  readonly brazilBonus = new BrazilHistoricalAssociationMinigame({
    metadata: {
      machineId: 'machine-4',
      kind: 'brazil',
      title: 'Criação do CERT.br (1997), CGI.br e Trojans Bancários',
      subtitle: 'Fase Bônus · Conexão Brasil (1990–2010)',
      instructions:
        'Associe as instituições e marcos brasileiros da internet comercial ao seu papel na governança e proteção do ecossistema financeiro digital.',
      basePoints: 100,
      reference: {
        label: 'CGI.br (1995), CERT.br (1997) & ICP-Brasil (MP nº 2.200-2/2001)',
        institution: 'NIC.br / CERT.br / ITI',
        reference: 'cert.br/sobre/',
      },
    },
    pairs: [
      {
        id: 'cgibr',
        prompt: 'Criação do CGI.br (1995) — Comitê Gestor da Internet no Brasil',
        correctOptionId: 'multistakeholder',
      },
      {
        id: 'certbr',
        prompt: 'Criação do CERT.br / NIC.br (1997)',
        correctOptionId: 'national-csirt',
      },
      {
        id: 'icp-banking',
        prompt: 'ICP-Brasil (MP nº 2.200-2/2001) e defesa contra Trojans Bancários',
        correctOptionId: 'banking-defense',
      },
    ],
    options: [
      {
        id: 'multistakeholder',
        label: 'Governança multissetorial da internet brasileira, referência internacional',
      },
      {
        id: 'national-csirt',
        label: 'Centro nacional de resposta a incidentes, estatísticas e cartilhas de segurança',
      },
      {
        id: 'banking-defense',
        label: 'Certificação digital oficial, tokens OTP e módulos de proteção em Internet Banking',
      },
    ],
    failWhatHappened:
      'Revise as atribuições do CGI.br (1995), do CERT.br (1997) e da ICP-Brasil (2001) no combate às fraudes financeiras digitais.',
    failHistoricalContext:
      'O Brasil se destacou globalmente nos anos 1990–2000 pela governança multissetorial do CGI.br, pelo CSIRT nacional (CERT.br) e pela inovação em segurança bancária.',
    passWhatHappened:
      'Você associou corretamente o papel do CGI.br (1995), a atuação do CERT.br (1997) e o protagonismo brasileiro com ICP-Brasil e defesa de Internet Banking.',
    passHistoricalContext:
      'Mantido pelo NIC.br desde 1997, o CERT.br tornou-se referência latino-americana em tratamento de incidentes e educação em segurança digital.',
  });

  getAllChallenges(): readonly BaseMinigame<never>[] {
    return [
      this.attack as BaseMinigame<never>,
      this.defense as BaseMinigame<never>,
      this.brazilBonus as BaseMinigame<never>,
    ];
  }
}

// ============================================================================
// MÁQUINA 5 (2010–PRESENTE) — WANNACRY / IA, EDR / ZERO TRUST & LGPD / PIX
// ============================================================================

export interface SocTelemetryAlertItem {
  readonly id: string;
  readonly severityHint: string;
  readonly source: string;
  readonly message: string;
  readonly isMaliciousIoc: boolean;
}

export interface RansomwareDeepfakeInput {
  readonly flaggedAlertIds: readonly string[];
}

export class RansomwareDeepfakeAttackMinigame extends BaseMinigame<RansomwareDeepfakeInput> {
  readonly alerts: readonly SocTelemetryAlertItem[] = [
    {
      id: 'ioc-wncry',
      severityHint: 'ENDPOINT / REDE',
      source: 'HOST-FIN-04',
      message: 'Renomeação massiva para .WNCRY + varredura SMBv1 (TCP 445 / EternalBlue).',
      isMaliciousIoc: true,
    },
    {
      id: 'ioc-vss',
      severityHint: 'POWERSHELL',
      source: 'HOST-FIN-04',
      message: 'Comando anômalo executado: vssadmin delete shadows /all /quiet.',
      isMaliciousIoc: true,
    },
    {
      id: 'benign-patch',
      severityHint: 'WSUS / ASSINADO',
      source: 'SRV-APP-02',
      message: 'Atualização cumulativa assinada instalada em janela de manutenção aprovada.',
      isMaliciousIoc: false,
    },
    {
      id: 'ioc-deepfake',
      severityHint: 'IDENTIDADE / IA',
      source: 'VOIP-TESOURARIA',
      message: 'Áudio sintético (Deepfake CFO) exigindo transferência urgente sem dupla aprovação.',
      isMaliciousIoc: true,
    },
    {
      id: 'benign-backup',
      severityHint: 'BACKUP WORM',
      source: 'VAULT-01',
      message: 'Snapshot noturno imutável validado com hash SHA-256.',
      isMaliciousIoc: false,
    },
  ];

  constructor() {
    super({
      machineId: 'machine-5',
      kind: 'attack',
      title: 'Criptografia em Massa e Deepfake (WannaCry & IA)',
      subtitle: 'Minijogo 1 · Anatomia do Ataque (Correlação de IOCs no SOC)',
      instructions:
        'Analise os 5 eventos do console de SOC e selecione exatamente os 3 Indicadores de Comprometimento (ransomware WannaCry/SMBv1, exclusão de shadow copies e deepfake de voz), sem marcar operações legítimas.',
      basePoints: 120,
      reference: {
        label: 'WannaCry Ransomware (MS17-010, 2017) & NIST AI Risk Management Framework',
        institution: 'CISA / NCSC / NIST',
        reference: 'cisa.gov/stopransomware',
      },
    });
  }

  override evaluate(
    input: RansomwareDeepfakeInput,
    attempts: number,
    responseTimeMs: number
  ): MinigameEvaluationResult {
    const selected = new Set(input.flaggedAlertIds);
    const expectedIds = this.alerts.filter((a) => a.isMaliciousIoc).map((a) => a.id);
    const passed =
      selected.size === expectedIds.length && expectedIds.every((id) => selected.has(id));
    const score = calculateStageScore(passed, attempts, responseTimeMs, this.metadata.basePoints);

    if (!passed) {
      return {
        passed: false,
        score: 0,
        feedback: this.buildFeedback({
          passed: false,
          verdictBadge: 'FALHA DE CONTENÇÃO — TENTAR NOVAMENTE',
          responseTimeMs,
          pointsAwarded: 0,
          whatHappened:
            'Correlação imprecisa: marque exatamente os 3 IOCs reais (criptografia .WNCRY/SMBv1, exclusão de shadow copies e deepfake de voz na tesouraria), preservando o patch assinado e o backup WORM.',
          historicalContext:
            'O WannaCry (2017) combinou criptografia rápida com propagação lateral via EternalBlue (SMBv1); hoje, golpes corporativos também exploram clones de voz gerados por IA.',
        }),
      };
    }

    return {
      passed: true,
      score,
      feedback: this.buildFeedback({
        passed: true,
        verdictBadge: 'AMEAÇA CONTIDA',
        responseTimeMs,
        pointsAwarded: score,
        whatHappened:
          'Todos os 3 IOCs críticos (SMBv1/.WNCRY, destruição de shadow copies e engenharia social por deepfake) foram correlacionados sem gerar falsos positivos em operações legítimas.',
        historicalContext:
          'Em maio de 2017, o WannaCry afetou hospitais e empresas em mais de 150 países; somado ao phishing com IA generativa, consolidou a necessidade de SOCs orientados a telemetria comportamental.',
      }),
    };
  }
}

export interface SocPlaybookPillar {
  readonly id: string;
  readonly label: string;
  readonly options: readonly { readonly id: string; readonly label: string }[];
  readonly correctOptionId: string;
}

export interface ModernSocDefenseInput {
  readonly choices: Readonly<Record<string, string>>;
}

export class ModernSocDefenseMinigame extends BaseMinigame<ModernSocDefenseInput> {
  readonly pillars: readonly SocPlaybookPillar[] = [
    {
      id: 'edr',
      label: '1. Contenção de Endpoint (EDR)',
      correctOptionId: 'edr-isolate',
      options: [
        { id: 'edr-isolate', label: 'Isolar host via EDR, encerrar processo malicioso e bloquear SMBv1' },
        { id: 'edr-reboot', label: 'Apenas reiniciar a máquina mantendo-a conectada à rede interna' },
        { id: 'edr-ransom', label: 'Negociar o pagamento do resgate para tentar obter a chave' },
      ],
    },
    {
      id: 'zerotrust',
      label: '2. Identidade & Zero Trust (NIST SP 800-207)',
      correctOptionId: 'zt-mfa',
      options: [
        { id: 'zt-vpn', label: 'Confiar automaticamente em qualquer sessão vinda da VPN corporativa' },
        { id: 'zt-mfa', label: 'Revogar tokens ativos, exigir MFA resistente a phishing e dupla validação fora de banda' },
        { id: 'zt-shared', label: 'Compartilhar uma conta administrativa única para agilizar o atendimento' },
      ],
    },
    {
      id: 'backup',
      label: '3. Recuperação Resiliente (Backup Imutável)',
      correctOptionId: 'bk-worm',
      options: [
        { id: 'bk-online', label: 'Restaurar arquivos de pasta de rede compartilhada antes de corrigir o SMBv1' },
        { id: 'bk-worm', label: 'Aplicar patch MS17-010 e restaurar dados a partir de snapshot imutável (WORM)' },
        { id: 'bk-ignore', label: 'Ignorar a restauração e reconstruir os dados manualmente por e-mail' },
      ],
    },
  ];

  constructor() {
    super({
      machineId: 'machine-5',
      kind: 'defense',
      title: 'Contenção Moderna de SOC (EDR, Zero Trust, Backup)',
      subtitle: 'Minijogo 2 · Engenharia de Defesa (Playbook de Resposta a Incidentes)',
      instructions:
        'Monte o playbook moderno de resposta a incidentes escolhendo a ação correta em cada um dos 3 pilares: Contenção EDR, Identidade Zero Trust e Recuperação Imutável (WORM).',
      basePoints: 120,
      reference: {
        label: 'NIST SP 800-207 — Zero Trust Architecture (2020) & CISA Ransomware Guide',
        institution: 'NIST / CISA',
        reference: 'csrc.nist.gov/publications/detail/sp/800-207/final',
      },
    });
  }

  override evaluate(
    input: ModernSocDefenseInput,
    attempts: number,
    responseTimeMs: number
  ): MinigameEvaluationResult {
    const passed = this.pillars.every(
      (pillar) => input.choices[pillar.id] === pillar.correctOptionId
    );
    const score = calculateStageScore(passed, attempts, responseTimeMs, this.metadata.basePoints);

    if (!passed) {
      return {
        passed: false,
        score: 0,
        feedback: this.buildFeedback({
          passed: false,
          verdictBadge: 'FALHA DE CONTENÇÃO — TENTAR NOVAMENTE',
          responseTimeMs,
          pointsAwarded: 0,
          whatHappened:
            'Algum pilar do playbook ainda expõe a organização: isole via EDR + bloqueio SMBv1, aplique Zero Trust (revogação de tokens + MFA + validação fora de banda) e restaure via snapshot imutável WORM após patch.',
          historicalContext:
            'A arquitetura Zero Trust (NIST SP 800-207) abandona a confiança implícita por perímetro, exigindo verificação contínua de identidade, dispositivo e integridade dos backups.',
        }),
      };
    }

    return {
      passed: true,
      score,
      feedback: this.buildFeedback({
        passed: true,
        verdictBadge: 'DEFESA APLICADA',
        responseTimeMs,
        pointsAwarded: score,
        whatHappened:
          'Playbook SOC validado: isolamento via EDR, verificação contínua Zero Trust com MFA resistente a phishing e recuperação limpa via snapshot imutável WORM após correção de vulnerabilidade.',
        historicalContext:
          'Formalizado pelo NIST em 2020, o modelo Zero Trust aliado a EDR e backups imutáveis (regra 3-2-1-1-0) é o padrão contemporâneo para neutralizar ransomware e ataques assistidos por IA.',
      }),
    };
  }
}

export class MachineFiveSuite {
  readonly attack = new RansomwareDeepfakeAttackMinigame();
  readonly defense = new ModernSocDefenseMinigame();
  readonly brazilBonus = new BrazilHistoricalAssociationMinigame({
    metadata: {
      machineId: 'machine-5',
      kind: 'brazil',
      title: 'LGPD (Lei nº 13.709/2018), Ecossistema PIX e PNCiber',
      subtitle: 'Fase Bônus · Conexão Brasil (2010–Presente)',
      instructions:
        'Associe os pilares legais e tecnológicos contemporâneos da cibersegurança no Brasil ao seu mecanismo de proteção e resiliência.',
      basePoints: 100,
      reference: {
        label: 'LGPD (Lei nº 13.709/2018), PIX (BCB) & PNCiber (Decreto nº 11.856/2023)',
        institution: 'Planalto / ANPD / Banco Central do Brasil',
        reference: 'planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm',
      },
    },
    pairs: [
      {
        id: 'lgpd',
        prompt: 'LGPD — Lei nº 13.709/2018 (Art. 48) e atuação da ANPD',
        correctOptionId: 'anpd-notice',
      },
      {
        id: 'pix',
        prompt: 'Ecossistema PIX — Banco Central do Brasil (2020)',
        correctOptionId: 'pix-security',
      },
      {
        id: 'pnciber',
        prompt: 'Política Nacional de Cibersegurança — PNCiber (Decreto nº 11.856/2023)',
        correctOptionId: 'national-resilience',
      },
    ],
    options: [
      {
        id: 'anpd-notice',
        label: 'Comunicação obrigatória de incidentes relevantes à ANPD e aos titulares de dados',
      },
      {
        id: 'pix-security',
        label: 'Mensageria assinada com ICP-Brasil, DICT protegido e Bloqueio Cautelar / MED antifraude',
      },
      {
        id: 'national-resilience',
        label: 'Governança nacional (CNCiber) para proteção de infraestruturas críticas e resiliência digital',
      },
    ],
    failWhatHappened:
      'Revise a relação entre a LGPD/ANPD (Art. 48), os mecanismos de segurança do PIX (ICP-Brasil/MED) e a governança da PNCiber (2023).',
    failHistoricalContext:
      'Na era digital, o Brasil consolidou marcos jurídicos e operacionais de destaque: Marco Civil (2014), LGPD (2018), arquitetura segura do PIX (2020) e PNCiber (2023).',
    passWhatHappened:
      'Você conectou corretamente a notificação de incidentes na LGPD/ANPD, os controles criptográficos e antifraude do PIX e a governança estratégica da PNCiber.',
    passHistoricalContext:
      'Combinando regulação de dados pessoais (LGPD), infraestrutura financeira criptografada em tempo real (PIX) e governança nacional (PNCiber), o Brasil ocupa posição de destaque em resiliência cibernética.',
  });

  getAllChallenges(): readonly BaseMinigame<never>[] {
    return [
      this.attack as BaseMinigame<never>,
      this.defense as BaseMinigame<never>,
      this.brazilBonus as BaseMinigame<never>,
    ];
  }
}

// ============================================================================
// REGISTRO POLIMÓRFICO DAS 5 MÁQUINAS
// ============================================================================

export type AnyMachineSuite =
  | MachineOneSuite
  | MachineTwoSuite
  | MachineThreeSuite
  | MachineFourSuite
  | MachineFiveSuite;

export class MachineSuiteRegistry {
  readonly machine1 = new MachineOneSuite();
  readonly machine2 = new MachineTwoSuite();
  readonly machine3 = new MachineThreeSuite();
  readonly machine4 = new MachineFourSuite();
  readonly machine5 = new MachineFiveSuite();

  getSuite(machineId: MachineId): AnyMachineSuite {
    switch (machineId) {
      case 'machine-1':
        return this.machine1;
      case 'machine-2':
        return this.machine2;
      case 'machine-3':
        return this.machine3;
      case 'machine-4':
        return this.machine4;
      case 'machine-5':
        return this.machine5;
    }
  }

  getBrazilChallenge(machineId: MachineId): {
    readonly getMetadata: () => MinigameMetadata;
    readonly pairs: readonly BrazilAssociationPair[];
    readonly options: readonly BrazilAssociationOption[];
    readonly evaluate: (
      input: BrazilTelegraphInput,
      attempts: number,
      responseTimeMs: number
    ) => MinigameEvaluationResult;
  } {
    return this.getSuite(machineId).brazilBonus;
  }
}
