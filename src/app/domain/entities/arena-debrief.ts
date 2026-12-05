import {
  ArenaDiagnosticTag,
  HistoricalReference,
  MachineId,
  MinigameEvaluationResult,
  SocDecisionChallenge,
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
  readonly presentBridge: string;
  readonly apaInsight: string;
  readonly socDecision: SocDecisionChallenge;
  readonly reference: HistoricalReference;
}

const REGISTRY = new MachineSuiteRegistry();

const DIAGNOSTIC_LOOKUP: Readonly<
  Record<ArenaDiagnosticTag, { readonly title: string; readonly explanation: string }>
> = {
  CLEAN_CONTAINMENT: {
    title: 'CONTENÇÃO CIRÚRGICA',
    explanation: 'Resposta precisa preservando a Tríade CIA (Confidencialidade, Integridade e Disponibilidade).',
  },
  CHANNEL_EAVESDROPPED: {
    title: 'CANAL GRAMPEADO',
    explanation: 'Transmitir sob escuta ativa expõe o canal físico — troque de frequência antes de cifrar.',
  },
  MEMORY_EXPOSED: {
    title: 'VAZAMENTO DE MEMÓRIA',
    explanation: 'Sem isolamento e bounds-checking, processos vizinhos leem blocos sensíveis na RAM.',
  },
  EXPONENTIAL_SPREAD: {
    title: 'PROPAGAÇÃO EXPONENCIAL EM GRAFO',
    explanation: 'Limpar nós sem isolar enlaces centrais (hubs) permite que o worm dobre mais rápido que a defesa.',
  },
  UNPROTECTED_EXPANSION: {
    title: 'EXPANSÃO SEM QUARENTENA',
    explanation: 'Conectar polos sem filtro de mídias removíveis espalha vírus de boot por toda a rede.',
  },
  FALSE_POSITIVE_OVERBLOCK: {
    title: 'FALSO POSITIVO · DISPONIBILIDADE',
    explanation: 'Bloquear tráfego legítimo (HTTPS/PIX) interrompe o negócio e viola a Disponibilidade.',
  },
  FALSE_NEGATIVE_BREACH: {
    title: 'FALSO NEGATIVO · PERÍMETRO ROMPIDO',
    explanation: 'Ameaças disfarçadas atravessaram a defesa — valide extensões e sinais heurísticos antes.',
  },
  WRONG_COUNTERMEASURE: {
    title: 'CONTRAMEDIDA INADEQUADA',
    explanation: 'Cada vetor exige defesa específica: Teclado Virtual (Keylogger), TLS (Tela Falsa), OTP (Sessão).',
  },
  LATERAL_ENCRYPTION: {
    title: 'PROPAGAÇÃO LATERAL DE RANSOMWARE',
    explanation: 'Sem micro-segmentação Zero Trust e Backup WORM, o ransomware cifra múltiplos cofres rapidamente.',
  },
  MED_DELAY: {
    title: 'ATRASO NO BLOQUEIO CAUTELAR',
    explanation: 'Em liquidações instantâneas (<10s), o MED e o bloqueio LGPD precisam agir em tempo real.',
  },
  SCALE_TIMEOUT: {
    title: 'GARGALO DE ESCALA',
    explanation: 'A ameaça escalou mais rápido que a resposta manual — motivo pelo qual algoritmos eficientes são vitais.',
  },
};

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
    presentBridge: '1940 Enigma → Hoje: Criptografia ponta a ponta (AES-256 / Signal / WhatsApp) sem vazamento de frequência.',
    apaInsight: 'APA: Espaço de chaves combinatório vs. redução exponencial de busca por padrões estatísticos.',
    socDecision: {
      prompt: 'Por que a máquina Enigma foi quebrada mesmo com seu mecanismo mantido em segredo?',
      bonusPoints: 35,
      options: [
        {
          id: 'obscurity',
          label: 'Segurança por obscuridade falha quando há padrões repetidos e baixa entropia',
          correct: true,
          rationale: 'Correto! Princípio de Kerckhoffs: a segurança deve depender da chave aleatória, nunca do segredo do aparelho.',
        },
        {
          id: 'speed',
          label: 'Porque os operadores digitavam lento demais no telégrafo',
          correct: false,
          rationale: 'A velocidade de digitação não altera a força matemática da cifra — a vulnerabilidade era estatística.',
        },
        {
          id: 'metal',
          label: 'Porque rotores metálicos não funcionam em rádio',
          correct: false,
          rationale: 'O problema não era o metal, mas sim regras previsíveis (uma letra nunca cifrava em si mesma) e chaves repetidas.',
        },
      ],
    },
    reference: REGISTRY.machine1.attack.getMetadata().reference,
  },
  {
    id: 'br1-itamaraty-morse',
    machineId: 'machine-1',
    region: 'brazil',
    slotKind: 'brazil',
    recommended: true,
    optionLabel: 'ETAPA 2 · BRASIL',
    genreTag: 'Rádio & Cifra FEB',
    title: 'Código Itamaraty — Rádio da FEB (1944)',
    shortPitch: 'Alterne entre 3 bancadas de rádio, fuja da escuta inimiga e cifre despachos da FEB.',
    historicalMoment:
      'Em 1944, o Itamaraty e a Força Expedicionária Brasileira (FEB) protegiam comunicações estratégicas com livros de códigos diplomáticos e troca de frequências em rádio.',
    whyItFitsEra: 'Operar 3 bancadas de rádio sob varredura inimiga simula a proteção real de canais físicos.',
    howToWin: 'Vá a uma bancada livre do feixe vermelho e aperte ESPAÇO para cifrar 6 blocos do despacho diplomático.',
    howToFail: 'Transmitir sob escuta inimiga 3 vezes ou esgotar o cronômetro.',
    controls: 'A/D Bancadas · SHIFT Salto Rápido · ESPAÇO Cifrar Bloco',
    historicalContextPass:
      'Os livros de códigos do Itamaraty e as comunicações cifradas da FEB consolidaram a segurança estratégica brasileira.',
    historicalContextFail:
      'Transmitir em frequência grampeada sem troca de canal e chave expõe ordens diplomáticas e militares.',
    presentBridge: '1944 Rádio/Telégrafo FEB → Hoje: Túneis TLS 1.3 e Frequency Hopping em redes 5G/Wi-Fi.',
    apaInsight: 'APA: Cifra de fluxo XOR com chave única (One-Time Pad) executa em O(n) com sigilo perfeito.',
    socDecision: {
      prompt: 'O canal telegráfico do Atlântico está sob escuta inimiga. Qual prática protege o despacho?',
      bonusPoints: 35,
      options: [
        {
          id: 'hop-key',
          label: 'Trocar de frequência e cifrar com chave única do Livro de Códigos',
          correct: true,
          rationale: 'Correto! Cifrar com chave única impede leitura mesmo se o sinal físico for interceptado.',
        },
        {
          id: 'repeat',
          label: 'Reutilizar a mesma chave todos os dias para facilitar a equipe',
          correct: false,
          rationale: 'Reutilizar a mesma chave permite análise de frequência e quebra imediata do código.',
        },
        {
          id: 'plain',
          label: 'Enviar em texto aberto bem rápido para ninguém notar',
          correct: false,
          rationale: 'Velocidade não garante confidencialidade — qualquer escuta grava e lê o texto aberto.',
        },
      ],
    },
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
    howToFail: 'Perder os 4 escudos ou terminar atrás dos bots.',
    controls: 'WASD Mover · ESPAÇO Bounds-Check · SHIFT Dash',
    historicalContextPass:
      'O incidente do CTSS (1962) e os Protection Rings do Multics fundaram o isolamento moderno de memória.',
    historicalContextFail:
      'Sem bounds-checking, um processo invade blocos vizinhos e expõe credenciais na RAM.',
    presentBridge: '1962 CTSS/Multics → Hoje: Sandboxing de apps no celular, Docker/Containers e ASLR no kernel.',
    apaInsight: 'APA: Verificação de limites (bounds-check) em hardware opera em O(1) por acesso de memória.',
    socDecision: {
      prompt: 'No mainframe CTSS, o editor de texto acessou o bloco do arquivo PASSWD. Qual a solução estrutural?',
      bonusPoints: 35,
      options: [
        {
          id: 'rings',
          label: 'Isolamento de memória, Bounds Checking e Protection Rings (Multics)',
          correct: true,
          rationale: 'Correto! Separar privilégios (Ring 0 a Ring 3) impede processos comuns de ler memória do sistema.',
        },
        {
          id: 'reset-pw',
          label: 'Trocar todas as senhas manualmente toda semana',
          correct: false,
          rationale: 'Paliativo: sem isolamento de memória, o próximo bug voltará a expor as novas senhas.',
        },
        {
          id: 'single',
          label: 'Proibir mais de um usuário por computador para sempre',
          correct: false,
          rationale: 'Isso destruiria o ganho dos sistemas multiusuário e da nuvem moderna.',
        },
      ],
    },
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
    presentBridge: '1964 CPD SERPRO → Hoje: Infraestrutura Gov.br, Receita Federal digital e integridade por hash.',
    apaInsight: 'APA: Validação de integridade por checksum/hash verifica lotes inteiros em tempo linear O(n).',
    socDecision: {
      prompt: 'Como garantir que lotes de dados fiscais em um CPD público não foram adulterados antes do processamento?',
      bonusPoints: 35,
      options: [
        {
          id: 'audit',
          label: 'Custódia física, controle de acesso lógico e validação de integridade (checksum)',
          correct: true,
          rationale: 'Correto! Integridade exige controle de acesso combinado a verificação matemática de lotes.',
        },
        {
          id: 'speed-batch',
          label: 'Processar as fitas mais rápido sem etapa de conferência',
          correct: false,
          rationale: 'Acelerar sem validação propaga dados corrompidos em larga escala.',
        },
        {
          id: 'no-backup',
          label: 'Apagar as fitas de backup logo após a leitura',
          correct: false,
          rationale: 'Sem backup íntegro, qualquer adulteração ou falha física causa perda irreversível.',
        },
      ],
    },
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
    genreTag: 'Grafo Tático · ARPANET',
    title: 'ARPANET Outbreak — Grafo & Reaper',
    shortPitch: 'Isole enlaces críticos da ARPANET (E) e aplique a vacina Reaper (ESPAÇO) antes do colapso!',
    historicalMoment:
      'De Creeper & Reaper (1971) ao Morris Worm (1988), programas autorreplicantes mostraram como infecções se espalham exponencialmente por grafos de rede, levando à criação do primeiro CERT.',
    whyItFitsEra: 'Isolar cabos em um grafo de 7 universidades ensina na prática contenção de propagação exponencial.',
    howToWin: 'Limpe nós infectados com ESPAÇO (Vacina Reaper) e corte enlaces próximos com E para frear o worm por 38s (ou purgue 10 focos).',
    howToFail: 'Deixar 5 dos 7 nós da ARPANET infectados ao mesmo tempo.',
    controls: 'WASD Mover · ESPAÇO Vacina Reaper · E Cortar Enlace · SHIFT Dash',
    historicalContextPass:
      'Isolar enlaces críticos (hubs) + vacinar nós contém a propagação exponencial — base da resposta a incidentes do CERT/CC (1988).',
    historicalContextFail:
      'Em uma rede conectada em grafo, combater nós sem segmentar os enlaces centrais permite reinfecção exponencial.',
    presentBridge: '1988 Morris Worm & CERT/CC → Hoje: Segmentação VLAN, quarentena automática e CSIRTs globais.',
    apaInsight: 'APA: Em um grafo G(V,E), remover arestas de corte (bridges/hubs) quebra o crescimento exponencial do surto.',
    socDecision: {
      prompt: 'Um worm está dobrando o número de servidores infectados na ARPANET a cada minuto. Qual ação contém o surto primeiro?',
      bonusPoints: 40,
      options: [
        {
          id: 'isolate-hub',
          label: 'Isolar os enlaces dos nós centrais (segmentação) e aplicar o patch/antivírus',
          correct: true,
          rationale: 'Correto! Quebrar as arestas do grafo impede a reinfecção enquanto o patch é aplicado.',
        },
        {
          id: 'wait',
          label: 'Esperar o worm parar sozinho após preencher a memória',
          correct: false,
          rationale: 'Foi exatamente isso que derrubou ~10% da internet no Morris Worm em 1988.',
        },
        {
          id: 'rename',
          label: 'Apenas renomear os arquivos infectados sem desconectar a rede',
          correct: false,
          rationale: 'O processo ativo continua explorando conexões abertas para infectar os vizinhos.',
        },
      ],
    },
    reference: REGISTRY.machine3.defense.getMetadata().reference,
  },
  {
    id: 'br3-rnp-backbone',
    machineId: 'machine-3',
    region: 'brazil',
    slotKind: 'brazil',
    recommended: true,
    optionLabel: 'ETAPA 2 · BRASIL',
    genreTag: 'Construtor de Rede · Brasil',
    title: 'Construtor RNP (1989) — Internet Brasileira',
    shortPitch: 'Construa o backbone da RNP ligando as 6 universidades no mapa do Brasil e instale quarentenas!',
    historicalMoment:
      'Em 1989, o CNPq lançou a Rede Nacional de Pesquisa (RNP), conectando polos universitários brasileiros enquanto laboratórios enfrentavam surtos de vírus de disquete 5¼" (Brain, Stoned).',
    whyItFitsEra: 'Construir os enlaces no mapa topográfico do Brasil e instalar quarentenas une expansão e defesa.',
    howToWin: 'Pegue Módulos Dourados na UnB/polos ativos e leve até os 5 polos apagados (ESPAÇO) para iluminar 100% da RNP! Aperte E para instalar Quarentena contra disquetes.',
    howToFail: 'Deixar 4 polos infectados simultaneamente ou esgotar o cronômetro.',
    controls: 'WASD Mapa Brasil · ESPAÇO Conectar/Purgar · E Instalar Quarentena · SHIFT Dash',
    historicalContextPass:
      'A RNP (1989) ergueu o backbone acadêmico brasileiro e formou a cultura nacional de segurança de redes (CAIS/RNP).',
    historicalContextFail:
      'Expandir conexões entre universidades sem quarentena de mídias removíveis amplifica surtos de vírus de boot.',
    presentBridge: '1989 Backbone RNP → Hoje: Rede Ipê óptica nacional e o centro de resposta CAIS/RNP.',
    apaInsight: 'APA: Conectar V polos com custo mínimo forma uma Árvore Geradora (Spanning Tree) eficiente.',
    socDecision: {
      prompt: 'Ao interligar laboratórios universitários na RNP com uso intenso de disquetes, qual política evita epidemias?',
      bonusPoints: 40,
      options: [
        {
          id: 'quarantine',
          label: 'Estação de quarentena/varredura de mídias removíveis antes de entrar na rede',
          correct: true,
          rationale: 'Correto! Higienizar mídias na borda impede que vírus de boot contaminem o backbone.',
        },
        {
          id: 'no-net',
          label: 'Desistir de conectar as universidades brasileiras à internet',
          correct: false,
          rationale: 'Segurança viabiliza a conectividade com controles, em vez de impedir o progresso.',
        },
        {
          id: 'share-all',
          label: 'Compartilhar o mesmo disquete de boot entre todos os computadores',
          correct: false,
          rationale: 'Esse era justamente o principal vetor de contágio dos vírus Brain e Stoned!',
        },
      ],
    },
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
    genreTag: 'Arena Shooter · High-Score',
    title: 'Aho-Corasick Overdrive — ILOVEYOU & Code Red',
    shortPitch: 'Mova-se livremente, abata worms e consuma Orbes de Informação para ativar o Autômato Aho-Corasick!',
    historicalMoment:
      'Nos anos 2000, ILOVEYOU (.TXT.vbs), Code Red e Blaster exigiram firewalls e motores de inspeção multipadrão capazes de buscar milhares de assinaturas em tempo real.',
    whyItFitsEra: 'Destruir ameaças e absorver assinaturas evoluindo de busca O(n·m) para Aho-Corasick O(n+m+z) une ação e APA.',
    howToWin: 'Atire (ESPAÇO ou Mouse) em ameaças vermelhas, colete 14 Orbes de Informação para ativar Aho-Corasick e preserve pacotes verdes HTTPS!',
    howToFail: 'Perder os 4 pontos de integridade (deixar worms atingirem você/núcleo ou destruir tráfego HTTPS verde).',
    controls: 'WASD 360° · ESPAÇO/Mouse Atirar · SHIFT Dash',
    historicalContextPass:
      'A inspeção multipadrão (Aho-Corasick) e a análise heurística permitiram conter worms em massa sem derrubar o tráfego legítimo.',
    historicalContextFail:
      'Falsos positivos (bloquear HTTPS) quebram a Disponibilidade; falsos negativos (.TXT.vbs) comprometem toda a LAN.',
    presentBridge: '2000 ILOVEYOU & IDS → Hoje: WAFs na nuvem, filtros antiphishing e motores de assinatura em Gbps.',
    apaInsight: 'APA: Autômato Aho-Corasick encontra todas as assinaturas em O(n + m + z), vencendo a busca ingênua O(n · m)!',
    socDecision: {
      prompt: 'Um IDS precisa procurar 50.000 assinaturas de malware em tráfego de rede em tempo real. Qual algoritmo escala melhor?',
      bonusPoints: 45,
      options: [
        {
          id: 'aho',
          label: 'Autômato multipadrão Aho-Corasick — complexidade linear O(n + m + z)',
          correct: true,
          rationale: 'Correto! O autômato percorre o fluxo uma única vez reaproveitando prefixos comuns.',
        },
        {
          id: 'naive',
          label: 'Varrer o pacote do zero para cada uma das 50.000 assinaturas — O(n · m)',
          correct: false,
          rationale: 'A busca ingênua multiplica o custo por cada assinatura e gera gargalo severo na rede.',
        },
        {
          id: 'drop-all',
          label: 'Bloquear 100% dos pacotes HTTP e e-mails da empresa',
          correct: false,
          rationale: 'Bloquear tudo gera falso positivo total e paralisa a disponibilidade do negócio.',
        },
      ],
    },
    reference: REGISTRY.machine4.attack.getMetadata().reference,
  },
  {
    id: 'br4-certbr-banker',
    machineId: 'machine-4',
    region: 'brazil',
    slotKind: 'brazil',
    recommended: true,
    optionLabel: 'ETAPA 2 · BRASIL',
    genreTag: 'Defesa em Camadas · CSIRT',
    title: 'Sala de Crise CERT.br (1997) — Internet Banking',
    shortPitch: 'Equipe a defesa brasileira certa ([1] Teclado Virtual, [2] TLS, [3] Token OTP) para cada fraude!',
    historicalMoment:
      'Criado em 1997 (NIC.br/CGI.br), o CERT.br estruturou a resposta nacional a incidentes enquanto bancos brasileiros criaram Teclado Virtual, Certificado TLS e Token OTP contra Trojans Bancários.',
    whyItFitsEra: 'Escolher a contramedida brasileira exata para cada ataque ensina defesa em profundidade de forma dinâmica.',
    howToWin: 'Selecione [1] Teclado Virtual (Keylogger), [2] TLS (Tela Falsa) ou [3] Token OTP (Sessão) e aperte ESPAÇO nos 10 ataques!',
    howToFail: 'Deixar 4 fraudes concluírem ou aplicar a defesa errada repetidamente.',
    controls: 'WASD Patrulhar · 1/2/3 ou E Trocar Defesa · ESPAÇO Aplicar · SHIFT Dash',
    historicalContextPass:
      'A coordenação do CERT.br e as inovações do Internet Banking tornaram o Brasil referência mundial contra fraudes digitais.',
    historicalContextFail:
      'Cada vetor de Trojan Bancário exige uma camada específica — defesa genérica não detém keyloggers, telas falsas e hijacking.',
    presentBridge: '1997 CERT.br & Banking → Hoje: Autenticação multifator (MFA), biometria bancária e CSIRT Brasil.',
    apaInsight: 'APA: Criptografia híbrida no Internet Banking combina RSA (troca de chaves) + AES (tráfego rápido O(n)).',
    socDecision: {
      prompt: 'Um Trojan Bancário está capturando tudo o que o cliente digita no teclado físico. Qual inovação brasileira neutraliza esse vetor?',
      bonusPoints: 45,
      options: [
        {
          id: 'vkb',
          label: 'Teclado Virtual com embaralhamento + autenticação em 2 fatores (Token OTP)',
          correct: true,
          rationale: 'Correto! O teclado virtual embaralhado frustra keyloggers e o OTP impede uso isolado da senha.',
        },
        {
          id: 'caps',
          label: 'Pedir ao cliente para digitar a senha em letras maiúsculas',
          correct: false,
          rationale: 'Keyloggers registram maiúsculas e minúsculas igualmente sem dificuldade.',
        },
        {
          id: 'http',
          label: 'Desativar o HTTPS/TLS para o site carregar mais rápido',
          correct: false,
          rationale: 'Sem TLS, toda a transação trafega em texto claro exposta a interceptação na rede.',
        },
      ],
    },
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
    genreTag: 'SOC Tactical · Upgrades',
    title: 'SOC Commander: Zero Trust (WannaCry & IA)',
    shortPitch: 'Defenda os 4 cofres com Pulso EDR à distância e instale upgrades Zero Trust no meio da batalha!',
    historicalMoment:
      'Em 2017, o WannaCry (SMBv1/EternalBlue) paralisou 150 países. Hoje, ransomware e phishing por IA exigem SOC com EDR ativo, micro-segmentação Zero Trust e backups imutáveis (WORM).',
    whyItFitsEra: '3 ondas progressivas com upgrades táticos (Torreta EDR, Micro-Segmentação e Backup WORM) ensinam resiliência moderna.',
    howToWin: 'Dispare Pulso EDR (ESPAÇO) para neutralizar 14 ameaças em 3 ondas. A cada 4 abates, instale um upgrade com [1], [2] ou [3]!',
    howToFail: 'Perder todos os 4 cofres criptografados ao mesmo tempo.',
    controls: 'WASD Mover · ESPAÇO Tiro EDR · 1/2/3 Upgrade Zero Trust · SHIFT Dash',
    historicalContextPass:
      'EDR ativo, micro-segmentação Zero Trust (NIST SP 800-207) e Backup Imutável neutralizam extorsão de ransomware.',
    historicalContextFail:
      'Sem isolamento rápido nem backup imutável, o ransomware cifra todos os cofres críticos por propagação lateral.',
    presentBridge: '2017 WannaCry → Hoje: SOCs 24/7 com EDR comportamental, Zero Trust e backups WORM offline.',
    apaInsight: 'APA: Detecção comportamental analisa telemetria em tempo real sem depender apenas de assinaturas estáticas.',
    socDecision: {
      prompt: 'Um ransomware conseguiu criptografar um servidor crítico apesar do firewall. O que garante recuperação sem pagar resgate?',
      bonusPoints: 50,
      options: [
        {
          id: 'worm',
          label: 'Isolamento via EDR + Micro-Segmentação Zero Trust + Backup Imutável (WORM)',
          correct: true,
          rationale: 'Correto! Isolar impede propagação lateral e o snapshot imutável (WORM) restaura os dados íntegros.',
        },
        {
          id: 'pay',
          label: 'Pagar o resgate imediatamente sem corrigir a falha SMBv1',
          correct: false,
          rationale: 'Pagar não garante descriptografia, financia o crime e mantém a vulnerabilidade aberta.',
        },
        {
          id: 'reboot',
          label: 'Apenas reiniciar o servidor esperando os arquivos voltarem',
          correct: false,
          rationale: 'A criptografia em disco persiste após reinicialização — somente backup íntegro recupera os dados.',
        },
      ],
    },
    reference: REGISTRY.machine5.attack.getMetadata().reference,
  },
  {
    id: 'br5-pix-lgpd-med',
    machineId: 'machine-5',
    region: 'brazil',
    slotKind: 'brazil',
    recommended: true,
    optionLabel: 'ETAPA 2 · BRASIL',
    genreTag: 'Corredor SPI · Bullet-Time',
    title: 'Operação PIX & LGPD — Corredor SPI',
    shortPitch: 'Corra e salte na passarela do Banco Central! Acione Corte MED em Bullet-Time contra fraudes e vazamentos LGPD.',
    historicalMoment:
      'A LGPD (Lei nº 13.709/2018) e o PIX do Banco Central (2020) protegem bilhões de transações instantâneas com certificados ICP-Brasil, DICT, Mecanismo Especial de Devolução (MED) e fiscalização da ANPD.',
    whyItFitsEra: 'Interceptar fluxos de alta velocidade em perspectiva 2.5D traduz o bloqueio cautelar em milissegundos sem travar o PIX.',
    howToWin: 'Salte (W/↑) e intercepte 10 cápsulas vermelhas (Fraude PIX / Vazamento LGPD) com ESPAÇO (Corte MED). Aperte E para Modo Sentinela Bullet-Time! Deixe PIX verdes passarem.',
    howToFail: 'Perder os 4 pontos de conformidade (deixar fraudes liquidarem ou cortar PIX legítimos).',
    controls: 'A/D Correr · W/↑ Pular · ESPAÇO Corte MED · E Bullet-Time · SHIFT Dash',
    historicalContextPass:
      'PIX (ICP-Brasil/DICT/MED) e LGPD/ANPD posicionam o Brasil como referência global em segurança financeira instantânea e privacidade.',
    historicalContextFail:
      'Sem antifraude instantâneo, MED cautelar e governança LGPD, fraudes liquidam em segundos e dados pessoais vazam sem contenção.',
    presentBridge: '2018–Hoje LGPD & PIX → Hoje: Liquidação <10s segura no Banco Central com MED e proteção de dados pessoais.',
    apaInsight: 'APA: Autenticação por certificados ICP-Brasil + scoring antifraude em milissegundos garantem segurança sem latência.',
    socDecision: {
      prompt: 'Detectada fraude PIX via conta laranja + vazamento de base de CPFs no Brasil. Qual o protocolo correto?',
      bonusPoints: 50,
      options: [
        {
          id: 'med-anpd',
          label: 'Acionar bloqueio cautelar MED (PIX) + notificar incidente à ANPD e titulares (LGPD)',
          correct: true,
          rationale: 'Correto! O MED trava os recursos na conta recebedora e a LGPD (Art. 48) exige comunicação à ANPD.',
        },
        {
          id: 'hide',
          label: 'Ocultar o vazamento de CPFs para evitar sanções legais',
          correct: false,
          rationale: 'Ocultar incidente viola diretamente a LGPD (Lei nº 13.709/2018) e agrava penalidades e danos.',
        },
        {
          id: 'stop-pix',
          label: 'Desligar o sistema PIX de todos os clientes por uma semana',
          correct: false,
          rationale: 'Paralisar transações legítimas destrói a disponibilidade sem aplicar os mecanismos cautelares corretos.',
        },
      ],
    },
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
  readonly diagnosticTag?: ArenaDiagnosticTag;
}): MinigameEvaluationResult {
  const proto = getPrototypeById(params.prototypeId);
  const baseScore = calculateStageScore(params.passed, params.attempts, params.responseTimeMs, 120);
  const totalScore = params.passed ? baseScore + params.scoreBonus : 0;
  const resolvedTag: ArenaDiagnosticTag =
    params.diagnosticTag ?? (params.passed ? 'CLEAN_CONTAINMENT' : 'SCALE_TIMEOUT');
  const diag = DIAGNOSTIC_LOOKUP[resolvedTag];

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
      diagnosticTag: resolvedTag,
      diagnosticTitle: diag.title,
      diagnosticExplanation: diag.explanation,
      presentBridge: proto.presentBridge,
      apaInsight: proto.apaInsight,
      socDecision: params.passed ? proto.socDecision : undefined,
    },
  };
}
