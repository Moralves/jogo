import { EraDefinition } from './era.models';

export const ERA_01_DATA: EraDefinition = {
  id: 'era-01',
  code: 'ERA 01',
  title: 'O Nascimento da Segurança Digital',
  period: '1960–1989',
  summary:
    'Das primeiras redes acadêmicas de comutação de pacotes aos primeiros incidentes globais e à criação da infraestrutura brasileira de pesquisa.',
  completionMessage:
    'Você concluiu a primeira galeria do CYBER ERA. Entre 1969 e 1989, a humanidade conectou os primeiros computadores, enfrentou o alerta do Morris Worm e viu o Brasil lançar as bases de sua rede acadêmica com a RNP.',
  worldWidth: 2560,
  worldHeight: 720,
  floorY: 604,
  playerStartX: 230,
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
  exhibits: [
    {
      id: 'arpanet-1969',
      order: 1,
      year: '1969',
      title: 'ARPANET — O Nascimento das Redes',
      subtitle: 'Exposição 01 · Comutação de Pacotes',
      origin: 'MUNDO',
      location: 'Estados Unidos (UCLA / SRI / DARPA)',
      shortDescription:
        'Em 1969, a ARPANET interligou os primeiros computadores por comutação de pacotes nos EUA. A conquista deu origem à internet, mas revelou que redes abertas e compartilhadas também criavam novas vulnerabilidades digitais.',
      historicalImpact:
        'Projetada para colaboração científica e resiliência física, a rede nasceu sem autenticação forte, estabelecendo o desafio fundador da cibersegurança.',
      source: {
        label: 'ARPANET and the Origins of the Internet · RFC 1 (1969)',
        institution: 'DARPA / IETF RFC Editor',
        reference: 'darpa.mil/about-us/timeline/arpanet',
      },
      worldX: 690,
      interactRadius: 145,
      textureKey: 'exhibit-arpanet',
      accentColor: 0x38e58c,
      displayScale: 1,
    },
    {
      id: 'morris-worm-1988',
      order: 2,
      year: '1988',
      title: 'Morris Worm — Uma Ameaça Global',
      subtitle: 'Exposição 02 · Primeiro Grande Incidente',
      origin: 'MUNDO',
      location: 'Estados Unidos (MIT / Cornell / CMU)',
      shortDescription:
        'Em 1988, o Morris Worm explorou falhas em sistemas Unix e paralisou cerca de 10% da internet da época. O incidente expôs a fragilidade das redes e motivou a criação do primeiro CERT mundial.',
      historicalImpact:
        'Levou a DARPA e a Carnegie Mellon University a fundarem o CERT/CC em 1988, inaugurando a resposta coordenada a incidentes cibernéticos.',
      source: {
        label: 'The Morris Worm & CERT/CC History (1988)',
        institution: 'FBI History / SEI Carnegie Mellon University',
        reference: 'sei.cmu.edu/about/divisions/cert/',
      },
      worldX: 1410,
      interactRadius: 145,
      textureKey: 'exhibit-morris',
      accentColor: 0xe8a849,
      displayScale: 1,
    },
    {
      id: 'rnp-1989',
      order: 3,
      year: '1989',
      title: 'Criação da RNP — O Brasil se Conecta',
      subtitle: 'Exposição 03 · Infraestrutura Acadêmica Nacional',
      origin: 'BRASIL',
      location: 'Brasil (MCT / CNPq)',
      shortDescription:
        'Criada em 1989 pelo MCT e pelo CNPq, a Rede Nacional de Pesquisa (RNP) estruturou a infraestrutura acadêmica de redes no Brasil, pavimentando a chegada da internet e a formação técnica nacional em conectividade.',
      historicalImpact:
        'Liderada por pioneiros como Tadao Takahashi, viabilizou a primeira espinha dorsal da internet brasileira em 1992 e formou a base técnica do país.',
      source: {
        label: 'Nossa História — Rede Nacional de Ensino e Pesquisa (1989)',
        institution: 'RNP / Ministério da Ciência, Tecnologia e Inovação (MCTI)',
        reference: 'rnp.br/sobre/nossa-historia',
      },
      worldX: 2110,
      interactRadius: 145,
      textureKey: 'exhibit-rnp',
      accentColor: 0x38e58c,
      displayScale: 1,
    },
  ],
};
