import {
  FeedbackCardData,
  HistoricalReference,
  MachineId,
  MinigameEvaluationResult,
  MinigameKind,
} from '../models/machine.models';
import {
  applyRotorDecryption,
  applyRotorEncryption,
  validateOneTimePad,
} from '../pure/crypto.pure';
import { calculateStageScore } from '../pure/scoring.pure';

export interface MinigameMetadata {
  readonly machineId: MachineId;
  readonly kind: MinigameKind;
  readonly title: string;
  readonly subtitle: string;
  readonly instructions: string;
  readonly basePoints: number;
  readonly reference: HistoricalReference;
}

/**
 * Abstract OO base class (POO: Abstração, Herança, Encapsulamento, Polimorfismo).
 * Every attack, defense, and Brazil bonus challenge extends BaseMinigame.
 */
export abstract class BaseMinigame<TInput> {
  protected readonly metadata: MinigameMetadata;

  protected constructor(metadata: MinigameMetadata) {
    this.metadata = metadata;
  }

  getMetadata(): MinigameMetadata {
    return this.metadata;
  }

  abstract evaluate(
    input: TInput,
    attempts: number,
    responseTimeMs: number
  ): MinigameEvaluationResult;

  protected buildFeedback(params: {
    readonly passed: boolean;
    readonly verdictBadge: string;
    readonly responseTimeMs: number;
    readonly pointsAwarded: number;
    readonly whatHappened: string;
    readonly historicalContext: string;
  }): FeedbackCardData {
    return {
      kind: this.metadata.kind,
      passed: params.passed,
      verdictBadge: params.verdictBadge,
      responseTimeMs: params.responseTimeMs,
      pointsAwarded: params.pointsAwarded,
      whatHappened: params.whatHappened,
      historicalContext: params.historicalContext,
      studyReference: this.metadata.reference,
    };
  }
}

// ============================================================================
// MÁQUINA 1 — MINIJOGO 1: ATAQUE / QUEBRA DE CIFRA (INTERCEPTAÇÃO NO CANAL)
// ============================================================================

export interface EnigmaRotorInput {
  readonly rotors: readonly [number, number, number];
}

export class EnigmaCipherAttackMinigame extends BaseMinigame<EnigmaRotorInput> {
  readonly targetPlaintext = 'REDE SEGURA ENIGMA';
  readonly targetRotors: readonly [number, number, number] = [3, 5, 2];
  readonly ciphertext: string;

  constructor() {
    super({
      machineId: 'machine-1',
      kind: 'attack',
      title: 'Interceptação no Canal',
      subtitle: 'Minijogo 1 · Anatomia do Ataque (Quebra de Cifra)',
      instructions:
        'Alinhe os 3 rotores virtuais usando a tabela de frequência da língua portuguesa até revelar a mensagem-chave original.',
      basePoints: 120,
      reference: {
        label: 'Bletchley Park & The Breaking of Enigma (1932–1945)',
        institution: 'Computer History Museum / Bletchley Park Trust',
        reference: 'computerhistory.org/revolution/birth-of-the-computer/4/82',
      },
    });
    this.ciphertext = applyRotorEncryption(this.targetPlaintext, this.targetRotors);
  }

  previewDecryption(rotors: readonly [number, number, number]): string {
    return applyRotorDecryption(this.ciphertext, rotors);
  }

  override evaluate(
    input: EnigmaRotorInput,
    attempts: number,
    responseTimeMs: number
  ): MinigameEvaluationResult {
    const decoded = this.previewDecryption(input.rotors);
    const passed = decoded === this.targetPlaintext;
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
            'Chave incorreta: a frequência da letra "E" no texto decifrado ainda não corresponde ao padrão estatístico do idioma. Observe os padrões repetidos e ajuste os rotores.',
          historicalContext:
            'Cifras de substituição com espaço de chaves reduzido vazam padrões linguísticos previsíveis quando analisadas estatisticamente.',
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
          'Os 3 rotores foram alinhados com sucesso (3-5-2), revelando a mensagem interceptada "REDE SEGURA ENIGMA" por meio de análise estatística de frequência.',
        historicalContext:
          'O trabalho matemático de Marian Rejewski (Polônia) e Alan Turing (Bletchley Park) provou que cifras baseadas apenas no segredo do mecanismo, sem entropia suficiente, são quebráveis.',
      }),
    };
  }
}

// ============================================================================
// MÁQUINA 1 — MINIJOGO 2: DEFESA / PROTOCOLO ONE-TIME PAD
// ============================================================================

export type OtpStrategy = 'reuse-short-key' | 'random-one-time-key';

export interface OtpConfigInput {
  readonly strategy: OtpStrategy;
  readonly keyBits: string;
  readonly reusedKey: boolean;
}

export class OneTimePadDefenseMinigame extends BaseMinigame<OtpConfigInput> {
  readonly messageBits = '101101001101';
  readonly shortReusedKey = '1011';
  readonly recommendedRandomKey = '011010110010';

  constructor() {
    super({
      machineId: 'machine-1',
      kind: 'defense',
      title: 'Protocolo One-Time Pad',
      subtitle: 'Minijogo 2 · Engenharia de Defesa (Chave Única)',
      instructions:
        'Configure o envio seguro de uma ordem militar de 12 bits escolhendo entre reutilizar uma chave curta ou aplicar uma chave aleatória única do mesmo tamanho (XOR bit a bit).',
      basePoints: 120,
      reference: {
        label: 'Communication Theory of Secrecy Systems (1949)',
        institution: 'Claude E. Shannon · Bell System Technical Journal',
        reference: 'ieeexplore.ieee.org/document/6769090',
      },
    });
  }

  override evaluate(
    input: OtpConfigInput,
    attempts: number,
    responseTimeMs: number
  ): MinigameEvaluationResult {
    const validation = validateOneTimePad(this.messageBits, input.keyBits, input.reusedKey);
    const passed = validation.valid && input.strategy === 'random-one-time-key';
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
            'Reutilizar chaves ou usar uma chave menor que a mensagem permite que um interceptador faça XOR entre duas mensagens cifradas e elimine a chave (ataque de dois tempos).',
          historicalContext:
            'Na Segunda Guerra Mundial e na Guerra Fria (Projeto Venona), a reutilização de cadernos de chaves únicas comprometeu comunicações diplomáticas inteiras.',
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
          'A ordem militar foi cifrada via XOR bit a bit com uma chave verdadeiramente aleatória de 12 bits e uso único, impedindo inferência estatística pelo interceptador.',
        historicalContext:
          'Em 1949, Claude Shannon demonstrou matematicamente o teorema do sigilo perfeito: uma chave aleatória, não reutilizável e do mesmo tamanho da mensagem torna a cifra inquebrável.',
      }),
    };
  }
}

// ============================================================================
// MÁQUINA 1 — BÔNUS BRASIL: CIFRAS DIPLOMÁTICAS E O TELÉGRAFO NACIONAL
// ============================================================================

export interface BrazilAssociationPair {
  readonly id: string;
  readonly prompt: string;
  readonly correctOptionId: string;
}

export interface BrazilAssociationOption {
  readonly id: string;
  readonly label: string;
}

export interface BrazilTelegraphInput {
  readonly selections: Readonly<Record<string, string>>;
}

export class BrazilTelegraphBonusMinigame extends BaseMinigame<BrazilTelegraphInput> {
  readonly pairs: readonly BrazilAssociationPair[] = [
    {
      id: 'itamaraty',
      prompt: 'Despachos estratégicos do Itamaraty via cabo submarino (Século XIX–XX)',
      correctOptionId: 'codebooks',
    },
    {
      id: 'feb',
      prompt: 'Comunicações táticas da Força Expedicionária Brasileira (FEB) na 2ª Guerra',
      correctOptionId: 'radio-cipher',
    },
    {
      id: 'telegrafo',
      prompt: 'Expansão da Repartição Geral dos Telégrafos no Império e República',
      correctOptionId: 'national-infra',
    },
  ];

  readonly options: readonly BrazilAssociationOption[] = [
    {
      id: 'codebooks',
      label: 'Livros de códigos diplomáticos cifrados contra interceptação internacional',
    },
    {
      id: 'radio-cipher',
      label: 'Cifragem de mensagens de rádio em campanha integrada aos Aliados',
    },
    {
      id: 'national-infra',
      label: 'Formação técnica pioneira em telecomunicações e sigilo telegráfico no Brasil',
    },
  ];

  constructor() {
    super({
      machineId: 'machine-1',
      kind: 'brazil',
      title: 'Cifras Diplomáticas e o Telégrafo Nacional',
      subtitle: 'Fase Bônus · Conexão Brasil (Antes de 1950)',
      instructions:
        'Associe cada marco histórico das telecomunicações brasileiras à prática de proteção de informações utilizada no período.',
      basePoints: 100,
      reference: {
        label: 'História das Telecomunicações e Criptografia Diplomática no Brasil',
        institution: 'Arquivo Histórico do Itamaraty / Museu das Comunicações',
        reference: 'gov.br/mre/pt-br/assuntos/arquivo-historico',
      },
    });
  }

  override evaluate(
    input: BrazilTelegraphInput,
    attempts: number,
    responseTimeMs: number
  ): MinigameEvaluationResult {
    const allMatched = this.pairs.every(
      (pair) => input.selections[pair.id] === pair.correctOptionId
    );
    const score = calculateStageScore(allMatched, attempts, responseTimeMs, this.metadata.basePoints);

    if (!allMatched) {
      return {
        passed: false,
        score: 0,
        feedback: this.buildFeedback({
          passed: false,
          verdictBadge: 'FALHA DE CONTENÇÃO — TENTAR NOVAMENTE',
          responseTimeMs,
          pointsAwarded: 0,
          whatHappened:
            'Alguma associação entre o canal histórico brasileiro e o mecanismo de proteção ainda não corresponde. Revise o papel do Itamaraty, da FEB e dos Telégrafos.',
          historicalContext:
            'Desde o cabo submarino telegráfico de 1874, o sigilo diplomático exigiu livros de códigos específicos para proteger despachos oficiais.',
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
        whatHappened:
          'Você conectou corretamente o uso de livros de códigos do Itamaraty, a cifragem de rádio da FEB e a base técnica formada pela rede telegráfica nacional.',
        historicalContext:
          'Durante o século XIX e a Segunda Guerra Mundial, proteger despachos via cabo submarino e rádio impulsionou a formação técnica em telecomunicações e segurança estratégica no Brasil.',
      }),
    };
  }
}

/**
 * Aggregate OO class composing the 3 polymorphic challenges of Machine 1.
 */
export class MachineOneSuite {
  readonly attack = new EnigmaCipherAttackMinigame();
  readonly defense = new OneTimePadDefenseMinigame();
  readonly brazilBonus = new BrazilTelegraphBonusMinigame();

  getAllChallenges(): readonly BaseMinigame<never>[] {
    return [
      this.attack as BaseMinigame<never>,
      this.defense as BaseMinigame<never>,
      this.brazilBonus as BaseMinigame<never>,
    ];
  }
}
