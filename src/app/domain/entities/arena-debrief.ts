import {
  HistoricalReference,
  MachineId,
  MinigameEvaluationResult,
} from '../models/machine.models';
import { calculateStageScore } from '../pure/scoring.pure';
import { MachineSuiteRegistry } from './machines-suites';

export type ArenaPrototypeId =
  | 'm1-rotors'
  | 'm1-otp'
  | 'm1-telegraph'
  | 'm2-memory-io'
  | 'm2-multics-rings'
  | 'm2-punchcard'
  | 'm3-worm-io'
  | 'm3-brain-hunt'
  | 'm3-reaper-maze'
  | 'm4-packet-defender'
  | 'm4-firewall-portals'
  | 'm4-port-invaders'
  | 'm5-ransomware-io'
  | 'm5-zerotrust-pulse'
  | 'm5-snake-trace';

export interface ArenaPrototypeDefinition {
  readonly id: ArenaPrototypeId;
  readonly machineId: MachineId;
  readonly slotKind: 'attack' | 'defense';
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

export const ARENA_PROTOTYPES: readonly ArenaPrototypeDefinition[] = [
  // ======================== MÁQUINA 01 (< 1950) ========================
  {
    id: 'm1-rotors',
    machineId: 'machine-1',
    slotKind: 'attack',
    recommended: true,
    optionLabel: 'Opção 1 · Principal',
    genreTag: 'Estilo Rhythm / Timing Arcade',
    title: 'Corrida dos Rotores (Enigma)',
    shortPitch: 'Alinhe 3 rotores eletromecânicos na frequência da letra "E" antes da interceptação.',
    historicalMoment:
      'Antes dos computadores modernos, cifras mecânicas como a Enigma (1930–1945) protegiam ordens militares. Em Bletchley Park, matemáticos liderados por Marian Rejewski e Alan Turing descobriram que padrões estatísticos de frequência permitiam quebrar os rotores.',
    whyItFitsEra:
      'A mecânica de ritmo e precisão recria a tensão de sintonizar engrenagens eletromecânicas sob pressão de tempo até revelar o texto claro "REDE SEGURA ENIGMA".',
    howToWin: 'Corra até cada um dos 3 rotores no piso da galeria e aperte ESPAÇO quando a agulha passar pela faixa verde ("E").',
    howToFail: 'Errar o tempo acelera a barra inimiga; se o sinal interceptador chegar a 100% ou o tempo acabar antes dos 3 rotores travarem, você perde.',
    controls: 'A / D ou ← / → para correr entre rotores · ESPAÇO / E para travar rotor',
    historicalContextPass:
      'O trabalho matemático de Marian Rejewski e Alan Turing (Bletchley Park) provou que cifras baseadas apenas no segredo do mecanismo, sem entropia suficiente, são quebráveis.',
    historicalContextFail:
      'Cifras de substituição com espaço de chaves reduzido vazam padrões linguísticos (como a alta frequência da letra "E") quando analisadas estatisticamente.',
    reference: REGISTRY.machine1.attack.getMetadata().reference,
  },
  {
    id: 'm1-otp',
    machineId: 'machine-1',
    slotKind: 'defense',
    recommended: false,
    optionLabel: 'Opção 2 · Alternativa',
    genreTag: 'Estilo Catcher / Dodge Arcade',
    title: 'Escudo One-Time Pad (Shannon)',
    shortPitch: 'Colete chaves aleatórias únicas (verdes) e destrua chaves reutilizadas (vermelhas).',
    historicalMoment:
      'Em 1949, Claude Shannon publicou a demonstração matemática do sigilo perfeito: o One-Time Pad (XOR bit a bit) só é inquebrável se a chave for verdadeiramente aleatória, do tamanho da mensagem e nunca reutilizada.',
    whyItFitsEra:
      'Um arcade ágil de captura e descarte ensina de forma intuitiva a diferença vital entre uma chave única segura (verde) e o perigo fatal da reutilização de chaves (vermelha).',
    howToWin: 'Mova seu personagem no piso do museu para coletar 8 chaves OTP verdes e use ESPAÇO para destruir chaves vermelhas próximas.',
    howToFail: 'Encostar em 3 chaves vermelhas reutilizadas (ou estourar o tempo) causa vazamento por ataque de dois tempos.',
    controls: 'A / D ou ← / → para mover · ESPAÇO para descartar chaves reutilizadas',
    historicalContextPass:
      'Claude Shannon (1949) provou o teorema do sigilo perfeito: chave aleatória, única e do tamanho da mensagem impede qualquer inferência estatística.',
    historicalContextFail:
      'A reutilização de cadernos de chaves únicas comprometeu comunicações diplomáticas inteiras na 2ª Guerra e na Guerra Fria (Projeto Venona).',
    reference: REGISTRY.machine1.defense.getMetadata().reference,
  },
  {
    id: 'm1-telegraph',
    machineId: 'machine-1',
    slotKind: 'attack',
    recommended: false,
    optionLabel: 'Opção 3 · Alternativa',
    genreTag: 'Estilo Frogger / Stealth Cross',
    title: 'Travessia do Cabo Submarino',
    shortPitch: 'Atravesse 4 faixas de grampos telegráficos entregando 3 despachos cifrados sem ser interceptado.',
    historicalMoment:
      'Desde o cabo submarino de 1874 e durante a 2ª Guerra (FEB e Itamaraty), mensagens telegráficas atravessavam linhas vulneráveis a escutas físicas e interceptação por rádio.',
    whyItFitsEra:
      'Inspirado no clássico Frogger, você conduz fisicamente o mensageiro diplomático pelas faixas de transmissão evitando varreduras de escuta e ativando camuflagem cifrada.',
    howToWin: 'Atravesse da base até a zona verde no topo 3 vezes para entregar os 3 despachos diplomáticos. ESPAÇO ativa camuflagem cifrada breve (1,5s).',
    howToFail: 'Ser atingido 3 vezes pelas varreduras de interceptação vermelhas (sem estar cifrado) ou deixar o tempo acabar.',
    controls: 'WASD ou Setas para atravessar · ESPAÇO para ativar Camuflagem Cifrada (1,5s)',
    historicalContextPass:
      'Livros de códigos diplomáticos do Itamaraty e cifragem de rádio da FEB protegiam despachos estratégicos mesmo quando o canal físico era monitorado.',
    historicalContextFail:
      'Canais telegráficos e de rádio são meios compartilhados: qualquer transmissão em texto claro pode ser interceptada ao longo do trajeto.',
    reference: REGISTRY.machine1.brazilBonus.getMetadata().reference,
  },

  // ======================== MÁQUINA 02 (1950–1970) ========================
  {
    id: 'm2-memory-io',
    machineId: 'machine-2',
    slotKind: 'attack',
    recommended: true,
    optionLabel: 'Opção 1 · Principal',
    genreTag: 'Estilo Paper.io / Territory .io',
    title: 'MEMORY.IO — Disputa de Memória RAM',
    shortPitch: 'Compita contra 2 bots pelo espaço da RAM compartilhada e proteja PASSWD.SYS!',
    historicalMoment:
      'Em 1962, no mainframe multiusuário CTSS do MIT, vários usuários dividiam a mesma memória pela primeira vez. Uma falha de isolamento no editor ED misturou a mensagem do dia com o arquivo de senhas (PASSWD), gerando o primeiro grande vazamento de senhas da computação.',
    whyItFitsEra:
      'Inspirado nos jogos .io de dominação de território (Paper.io), você literalmente disputa espaço na RAM contra processos bots invasores, sentindo na prática a importância do bounds checking.',
    howToWin: 'Caminhe pelos blocos para conquistar 58% da RAM (verde) ou termine o tempo com mais memória que os bots. Use ESPAÇO (Pulso Bounds-Check) para limpar 3×3 e repelir bots.',
    howToFail: 'Os bots dominarem 66% da RAM, tocarem o cofre central PASSWD.SYS 3 vezes ou terminarem com mais memória que você.',
    controls: 'WASD ou Setas para dominar blocos · ESPAÇO para Pulso Bounds-Check (3×3)',
    historicalContextPass:
      'O incidente do CTSS (1962) inaugurou o estudo formal de isolamento de processos e verificação de limites (bounds checking) em sistemas operacionais multiusuário.',
    historicalContextFail:
      'Sem bounds checking e isolamento entre processos, um programa defeituoso ou malicioso invade blocos vizinhos e expõe credenciais armazenadas na RAM.',
    reference: REGISTRY.machine2.attack.getMetadata().reference,
  },
  {
    id: 'm2-multics-rings',
    machineId: 'machine-2',
    slotKind: 'defense',
    recommended: false,
    optionLabel: 'Opção 2 · Alternativa',
    genreTag: 'Estilo Orbital Core Defense',
    title: 'Guardião dos Anéis Multics',
    shortPitch: 'Defenda o Núcleo Ring 0 contra processos de Ring 3 e colete 6 selos ACL verdes.',
    historicalMoment:
      'Entre 1965 e 1969, o projeto Multics (MIT, GE e Bell Labs) criou os Protection Rings concêntricos em hardware (Ring 0 = Núcleo até Ring 3 = Usuário) e as ACLs de menor privilégio.',
    whyItFitsEra:
      'Uma arena circular com os 4 anéis desenhados no chão transforma a arquitetura de privilégios do Multics em ação imediata de defesa do núcleo.',
    howToWin: 'Patrulhe ao redor do Ring 0, aperte ESPAÇO perto dos bots vermelhos (USER_R3) para bloqueá-los e encoste em 6 selos ACL verdes.',
    howToFail: 'Deixar 3 invasores atingirem o círculo central RING 0 ou estourar o cronômetro.',
    controls: 'WASD ou Setas para patrulhar · ESPAÇO para Pulso ACL',
    historicalContextPass:
      'Os Protection Rings e princípios de Saltzer & Schroeder (1975) continuam sendo a fundação de segurança de CPUs x86/ARM e sistemas operacionais modernos.',
    historicalContextFail:
      'Sem separação rigorosa entre Ring 3 (usuário) e Ring 0 (kernel), qualquer processo comum consegue escalar privilégios e assumir o mainframe.',
    reference: REGISTRY.machine2.defense.getMetadata().reference,
  },
  {
    id: 'm2-punchcard',
    machineId: 'machine-2',
    slotKind: 'defense',
    recommended: false,
    optionLabel: 'Opção 3 · Alternativa',
    genreTag: 'Estilo Breakout / Arkanoid',
    title: 'Auditoria de Cartões Perfurados',
    shortPitch: 'Rebata o pulso de auditoria com seu personagem para eliminar blocos de jobs corrompidos no mainframe.',
    historicalMoment:
      'Nos anos 1960 (incluindo o recém-criado SERPRO em 1964), o processamento em lote (batch) dependia de cartões perfurados e fitas magnéticas que exigiam validação rigorosa contra jobs adulterados.',
    whyItFitsEra:
      'Inspirado em Breakout/Arkanoid, cada fileira de blocos representa cartões perfurados em fila no mainframe; você rebate o feixe verificador para limpar os lotes corrompidos.',
    howToWin: 'Mova seu personagem horizontalmente para rebater o pulso luminoso e destruir todos os blocos corrompidos no topo (ESPAÇO dá impulso extra no saque).',
    howToFail: 'Deixar o pulso escapar 3 vezes abaixo da linha do terminal ou estourar o tempo.',
    controls: 'A / D ou ← / → para mover o defletor · ESPAÇO para lançar / acelerar pulso',
    historicalContextPass:
      'A verificação de integridade em lotes de cartões e fitas magnéticas nos primeiros CPDs consolidou práticas de auditoria e custódia de dados governamentais.',
    historicalContextFail:
      'Sem validação rigorosa de entrada em sistemas batch, cartões adulterados podiam corromper registros fiscais e financeiros inteiros.',
    reference: REGISTRY.machine2.brazilBonus.getMetadata().reference,
  },

  // ======================== MÁQUINA 03 (1970–1990) ========================
  {
    id: 'm3-worm-io',
    machineId: 'machine-3',
    slotKind: 'attack',
    recommended: true,
    optionLabel: 'Opção 1 · Principal',
    genreTag: 'Estilo Network Rush / Pandemic',
    title: 'WORM.IO — Surto na ARPANET (1988)',
    shortPitch: 'Corra pelos 8 nós da ARPANET aplicando patches antes que o Morris Worm derrube a rede.',
    historicalMoment:
      'Em 2 de novembro de 1988, o Morris Worm explorou falhas em sendmail, fingerd e rsh, infectando ~6.000 computadores (~10% de toda a internet) e levando a DARPA a fundar o primeiro CERT/CC mundial.',
    whyItFitsEra:
      'O mapa vivo dos 8 nós universitários (MIT, Cornell, UCLA, Berkeley, CMU) transmite a corrida real contra a replicação exponencial de um worm em rede.',
    howToWin: 'Corra até os servidores infectados/expostos e aperte ESPAÇO para aplicar patch e blindar 6 nós (ou erradicar todas as infecções ativas).',
    howToFail: 'O Morris Worm infectar 7 ou mais nós simultaneamente ou o tempo acabar antes da contenção.',
    controls: 'WASD ou Setas pela ARPANET · ESPAÇO / E para purgar e blindar nó',
    historicalContextPass:
      'O incidente do Morris Worm (1988) inaugurou a resposta coordenada a incidentes com a criação do CERT/CC na Carnegie Mellon University.',
    historicalContextFail:
      'Serviços de rede sem correção permitem que um único worm autorreplicante derrube backbones inteiros em minutos.',
    reference: REGISTRY.machine3.attack.getMetadata().reference,
  },
  {
    id: 'm3-reaper-maze',
    machineId: 'machine-3',
    slotKind: 'defense',
    recommended: false,
    optionLabel: 'Opção 2 · Alternativa',
    genreTag: 'Estilo Pac-Man Cibernético',
    title: 'Labirinto Creeper & Reaper (1971)',
    shortPitch: 'Colete pacotes de integridade no labirinto, pegue o módulo Reaper e cace os bots Creeper!',
    historicalMoment:
      'Em 1971, o programa experimental Creeper saltava entre nós da ARPANET exibindo "I\'m the creeper, catch me if you can!". Em resposta, Ray Tomlinson criou o Reaper (1972) — o primeiro antivírus da história.',
    whyItFitsEra:
      'A estética e mecânica de Pac-Man nasceram exatamente nessa era (anos 70/80) e traduzem perfeitamente a perseguição entre o vírus Creeper e o caçador Reaper.',
    howToWin: 'Colete todos os 12 nós de dados no labirinto (ou purgue os 2 Creepers após pegar um Power-Up REAPER verde e apertar ESPAÇO / encostar neles!).',
    howToFail: 'Encostar em um bot Creeper vermelho enquanto não estiver no modo REAPER 3 vezes, ou esgotar o tempo.',
    controls: 'WASD ou Setas pelo labirinto · Pegue orbes REAPER verdes para caçar os bots!',
    historicalContextPass:
      'Creeper (1971) e Reaper (1972) inauguraram o conceito de software autorreplicante em rede e de programas dedicados à detecção e remoção de ameaças.',
    historicalContextFail:
      'Sem um agente de remoção ativo como o Reaper, processos autorreplicantes continuam consumindo recursos entre servidores interconectados.',
    reference: REGISTRY.machine3.defense.getMetadata().reference,
  },
  {
    id: 'm3-brain-hunt',
    machineId: 'machine-3',
    slotKind: 'defense',
    recommended: false,
    optionLabel: 'Opção 3 · Alternativa',
    genreTag: 'Estilo Grid Purge / Hex Scanner',
    title: 'Caça ao Vírus Brain (Setor 0 / 512B)',
    shortPitch: 'Corra pelo grid hexadecimal do disquete 5¼" e purgue 8 blocos infectados "(c) Brain".',
    historicalMoment:
      'Em 1986, o Vírus Brain se tornou o primeiro vírus amplamente disseminado em PCs, infectando o Setor de Boot (512 bytes) de disquetes 5¼" com a assinatura "(c) Brain".',
    whyItFitsEra:
      'Você caminha diretamente sobre os offsets hexadecimais do Setor 0 limpando blocos corrompidos antes que o disquete fique inutilizável.',
    howToWin: 'Pise nos blocos vermelhos "(c) Brain" e aperte ESPAÇO para restaurar 8 setores limpos.',
    howToFail: 'Deixar 10 de 12 setores ficarem corrompidos ao mesmo tempo ou estourar o tempo.',
    controls: 'WASD ou Setas no grid Hex · ESPAÇO para limpar bloco infectado',
    historicalContextPass:
      'A detecção por assinaturas hexadecimais no setor de boot contra vírus de disquete (Brain, Stoned, Ping-Pong) deu origem aos antivírus comerciais.',
    historicalContextFail:
      'Vírus de setor de boot assumem o controle antes mesmo do sistema operacional carregar, propagando-se a cada disquete inserido.',
    reference: REGISTRY.machine3.defense.getMetadata().reference,
  },

  // ======================== MÁQUINA 04 (1990–2010) ========================
  {
    id: 'm4-packet-defender',
    machineId: 'machine-4',
    slotKind: 'attack',
    recommended: true,
    optionLabel: 'Opção 1 · Principal',
    genreTag: 'Estilo Lane Shooter Arcade',
    title: 'Packet Defender (ILOVEYOU & Code Red)',
    shortPitch: 'Dispare Quarentena nas ameaças em 3 faixas (.TXT.vbs / default.ida) e deixe tráfego verde passar!',
    historicalMoment:
      'Na virada dos anos 2000, o e-mail em massa e a Web trouxeram o worm ILOVEYOU (LOVE-LETTER-FOR-YOU.TXT.vbs, 2000) e o Code Red (buffer overflow HTTP no IIS, 2001), atingindo milhões de máquinas em horas.',
    whyItFitsEra:
      'Um shooter de 3 faixas exige discernimento rápido: bloquear ameaças sem gerar falsos positivos no tráfego corporativo legítimo (HTTPS/PDF/HTML).',
    howToWin: 'Troque entre as 3 faixas (W/S ou ↑/↓) e aperte ESPAÇO para colocar em Quarentena 9 pacotes vermelhos, deixando os pacotes verdes entrarem na LAN.',
    howToFail: 'Perder os 4 pontos de integridade (deixando ameaça passar ou bloqueando tráfego verde por engano) ou acabar o tempo.',
    controls: 'W / S ou ↑ / ↓ para trocar faixa · ESPAÇO para disparar Quarentena',
    historicalContextPass:
      'ILOVEYOU e Code Red provaram que segurança perimetral e filtragem inteligente de anexos precisavam equilibrar contenção rigorosa com continuidade do negócio.',
    historicalContextFail:
      'Tanto deixar passar um script .TXT.vbs quanto bloquear tráfego legítimo (falso positivo) comprometem a operação de uma organização conectada.',
    reference: REGISTRY.machine4.attack.getMetadata().reference,
  },
  {
    id: 'm4-port-invaders',
    machineId: 'machine-4',
    slotKind: 'attack',
    recommended: false,
    optionLabel: 'Opção 2 · Alternativa',
    genreTag: 'Estilo Space Invaders / Galaga',
    title: 'Port Invaders — Chuva de Exploits',
    shortPitch: 'Dispare filtros stateful para cima contra ondas descendentes de Blaster, Trojans e Spambots!',
    historicalMoment:
      'Com a popularização da banda larga nos anos 2000, computadores domésticos e corporativos ficaram expostos 24h a varreduras automáticas de exploits (Blaster, Sasser) e Trojans Bancários.',
    whyItFitsEra:
      'O clássico Space Invaders adaptado à defesa de perímetro: ondas organizadas de exploits descem em direção ao servidor enquanto você dispara regras de bloqueio.',
    howToWin: 'Mova-se na base da tela (A/D ou ←/→) e dispare com ESPAÇO para eliminar todos os 15 invasores antes que alcancem a linha da LAN.',
    howToFail: 'Os exploits tocarem a linha da LAN ou você ser atingido 3 vezes pelos pacotes maliciosos lançados de cima.',
    controls: 'A / D ou ← / → para mover · ESPAÇO para disparar Filtro Stateful',
    historicalContextPass:
      'A escalada de worms e Trojans Bancários nos anos 2000 consolidou firewalls pessoais/corporativos e fortaleceu a atuação do CERT.br.',
    historicalContextFail:
      'Hosts conectados à banda larga sem filtragem ativa eram infectados por worms de rede em poucos minutos após entrar online.',
    reference: REGISTRY.machine4.defense.getMetadata().reference,
  },
  {
    id: 'm4-firewall-portals',
    machineId: 'machine-4',
    slotKind: 'defense',
    recommended: false,
    optionLabel: 'Opção 3 · Alternativa',
    genreTag: 'Estilo Base Gate Defense',
    title: 'Portais do Firewall (135/445 & Heurística)',
    shortPitch: 'Feche (DENY) as portas 135 e 445, mantenha 443 e 53 abertas e ligue o Motor Heurístico!',
    historicalMoment:
      'Worms como Blaster (TCP 135 RPC/DCOM) e Sasser/Conficker (TCP 445 SMB) exploravam portas administrativas abertas na internet, exigindo políticas precisas de firewall stateful + heurística.',
    whyItFitsEra:
      'Você corre fisicamente entre os 4 portais de rede e o console central para ajustar a política perimetral em tempo real enquanto worms avançam.',
    howToWin: 'Deixe TCP 135 e TCP 445 em DENY, TCP 443 e UDP 53 em ALLOW, e ative o Motor Heurístico no centro (5/5 configurações corretas).',
    howToFail: 'Deixar 4 worms entrarem por portas abertas (135/445) ou estourar o cronômetro.',
    controls: 'WASD ou Setas entre portais · ESPAÇO para alternar DENY/ALLOW e ligar Heurística',
    historicalContextPass:
      'Combinar bloqueio de portas administrativas na borda com análise heurística comportamental marcou a profissionalização da defesa corporativa.',
    historicalContextFail:
      'Expor RPC (135) e SMB (445) diretamente à internet abre vetores clássicos para propagação automática de worms.',
    reference: REGISTRY.machine4.defense.getMetadata().reference,
  },

  // ======================== MÁQUINA 05 (2010–PRESENTE) ========================
  {
    id: 'm5-ransomware-io',
    machineId: 'machine-5',
    slotKind: 'attack',
    recommended: true,
    optionLabel: 'Opção 1 · Principal',
    genreTag: 'Estilo Vampire Survivors / Swarm',
    title: 'RANSOMWARE.IO — Defesa de Cofres SOC',
    shortPitch: 'Proteja os cofres FIN, PIX, LGPD e CLOUD contra hordas de WannaCry e bots Deepfake IA!',
    historicalMoment:
      'Em maio de 2017, o ransomware WannaCry explorou a falha EternalBlue (SMBv1) afetando hospitais e empresas em mais de 150 países. Hoje, soma-se ao phishing hiper-realista e deepfakes gerados por IA.',
    whyItFitsEra:
      'Ação estilo Arena Swarm coloca você no papel de analista SOC contendo ameaças simultâneas em tempo real com pulsos de isolamento EDR.',
    howToWin: 'Mova-se livremente pela arena SOC e aperte ESPAÇO perto dos bots WannaCry e Deepfake para neutralizar 10 ameaças.',
    howToFail: 'Os bots criptografarem os cofres 4 vezes (.WNCRY) ou o tempo acabar antes de conter 10 ameaças.',
    controls: 'WASD ou Setas na arena SOC · ESPAÇO para Pulso de Isolamento EDR',
    historicalContextPass:
      'WannaCry (2017) e golpes assistidos por IA consolidaram SOCs modernos com EDR ativo, segmentação de rede e resposta automatizada.',
    historicalContextFail:
      'Sem isolamento rápido de endpoints via EDR, o ransomware se propaga lateralmente e criptografa dados críticos em segundos.',
    reference: REGISTRY.machine5.attack.getMetadata().reference,
  },
  {
    id: 'm5-snake-trace',
    machineId: 'machine-5',
    slotKind: 'attack',
    recommended: false,
    optionLabel: 'Opção 2 · Alternativa',
    genreTag: 'Estilo Slither.io / Snake Moderno',
    title: 'CYBERTRACE.IO — Cadeia de Telemetria IA',
    shortPitch: 'Colete 10 pacotes IOC para crescer sua trilha Zero Trust e desvie dos Drones Botnet IA!',
    historicalMoment:
      'Na era da nuvem, PIX e IA generativa, defender uma organização exige correlacionar eventos de telemetria contínua (SIEM/SOAR) para rastrear botnets autônomas antes que exfiltrem dados.',
    whyItFitsEra:
      'Inspirado em Slither.io e Snake moderno, cada evidência coletada expande sua cadeia luminosa de rastreamento no SOC enquanto drones autônomos patrulham a nuvem.',
    howToWin: 'Colete 10 orbes verdes de Telemetria/IOC na arena. Aperte ESPAÇO para ativar Boost EDR temporário e escapar de cercos!',
    howToFail: 'Colidir 3 vezes com Drones Botnet IA vermelhos ou deixar o tempo acabar antes dos 10 IOCs.',
    controls: 'WASD ou Setas para guiar a cadeia · ESPAÇO para Boost EDR',
    historicalContextPass:
      'Correlação contínua de telemetria (SIEM/SOAR) aliada à governança da LGPD e do ecossistema PIX permite detectar ataques automatizados em tempo real.',
    historicalContextFail:
      'Alertas isolados sem correlação contínua deixam brechas cegas exploradas por botnets e ataques automatizados por IA.',
    reference: REGISTRY.machine5.brazilBonus.getMetadata().reference,
  },
  {
    id: 'm5-zerotrust-pulse',
    machineId: 'machine-5',
    slotKind: 'defense',
    recommended: false,
    optionLabel: 'Opção 3 · Alternativa',
    genreTag: 'Estilo Bullet-Dodge + Capture Zones',
    title: 'Zero Trust Pulse (EDR, MFA & WORM)',
    shortPitch: 'Carregue os 3 pilares Zero Trust (100%) enquanto desvia de rajadas de Phishing IA!',
    historicalMoment:
      'Formalizada pelo NIST SP 800-207 (2020), a arquitetura Zero Trust ("nunca confie, sempre verifique") combina EDR, MFA resistente a phishing (FIDO2) e backups imutáveis (WORM).',
    whyItFitsEra:
      'Capturar e sustentar zonas sob fogo cruzado de phishing automatizado traduz a necessidade de verificação contínua em cada camada de defesa.',
    howToWin: 'Aproxime-se de cada um dos 3 pilares (EDR, MFA FIDO2, Backup WORM) e segure ESPAÇO até carregar os 3 a 100%, desviando das esferas vermelhas.',
    howToFail: 'Ser atingido 4 vezes pelas rajadas de Phishing IA ou esgotar o cronômetro.',
    controls: 'WASD ou Setas para desviar · Segurar ESPAÇO perto do Pilar para carregar',
    historicalContextPass:
      'Zero Trust (NIST SP 800-207) com EDR, MFA resistente a phishing e snapshots imutáveis WORM é o padrão ouro contra ransomware e ataques de IA.',
    historicalContextFail:
      'Confiar em perímetro estático ou backups conectados à mesma rede permite que credenciais roubadas e ransomware comprometam a recuperação.',
    reference: REGISTRY.machine5.defense.getMetadata().reference,
  },
];

export function getPrototypesByMachine(machineId: MachineId): readonly ArenaPrototypeDefinition[] {
  return ARENA_PROTOTYPES.filter((item) => item.machineId === machineId);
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
        ? proto.slotKind === 'attack'
          ? 'AMEAÇA CONTIDA'
          : 'DEFESA APLICADA'
        : 'FALHA DE CONTENÇÃO — TESTE VALIDADO',
      responseTimeMs: params.responseTimeMs,
      pointsAwarded: totalScore,
      whatHappened: params.summaryMetric,
      historicalContext: params.passed ? proto.historicalContextPass : proto.historicalContextFail,
      studyReference: proto.reference,
    },
  };
}
