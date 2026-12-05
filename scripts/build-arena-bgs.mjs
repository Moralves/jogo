/**
 * Operação Sentinela — HD Arena Backdrops Pipeline (1280x720)
 *
 * Outputs 7 optimized 1280x720 HD Pixel Art backdrops into public/assets/arenas/:
 *  - arena-itamaraty-bg.png    (M1-F2: 1944 Itamaraty / FEB Radio Room)
 *  - arena-arpanet-bg.png      (M3-F1: 1971-1988 ARPANET PDP-10/VAX Tactical Lab)
 *  - arena-rnp-brasil-bg.png   (M3-F2: 1989 CNPq/RNP Topographic Radar Map of Brazil)
 *  - arena-internet2000-bg.png (M4-F1: 2000s High-Speed Corporate Network Core)
 *  - arena-certbr-bg.png       (M4-F2: 1997 CERT.br CSIRT & Banking Floor)
 *  - arena-soc-bg.png          (M5-F1: Modern Zero Trust SOC Vault Room)
 *  - arena-pix-spi-bg.png      (M5-F2: Banco Central SPI Cyber-Corridor 2.5D)
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..');
const SRC_DIR = path.join(PROJECT_ROOT, 'assets-src', 'arenas');
const OUT_DIR = path.join(PROJECT_ROOT, 'public', 'assets', 'arenas');
const W = 1280;
const H = 720;

const AI_BACKDROPS = [
  { src: 'arena-itamaraty-raw.jpg', out: 'arena-itamaraty-bg.png' },
  { src: 'arena-certbr-raw.jpg', out: 'arena-certbr-bg.png' },
  { src: 'arena-soc-raw.jpg', out: 'arena-soc-bg.png' },
  { src: 'arena-pix-spi-raw.jpg', out: 'arena-pix-spi-bg.png' },
];

/**
 * Pixel-art quantized SVG renderer: renders crisp vector composition at 320x180
 * and upscales 4x with NEAREST kernel for authentic 4px HD pixel-art clusters!
 */
async function renderPixelArtSvg(svg320x180, outPath) {
  const lowRes = await sharp(Buffer.from(svg320x180))
    .resize(320, 180, { kernel: sharp.kernel.nearest })
    .png()
    .toBuffer();

  await sharp(lowRes)
    .resize(W, H, { kernel: sharp.kernel.nearest })
    .png({ compressionLevel: 9 })
    .toFile(outPath);
}

function buildRnpBrazilSvg() {
  // Accurate geographic silhouette of Brazil scaled cleanly into 320x180 tactical radar canvas
  // Center of Brazil around x=162, y=94 (leaves clean room for HUD top 26px and bottom 10px)
  const brazilOuter =
    '142,36 150,33 158,34 166,38 175,38 182,42 190,46 198,50 207,54 214,57 219,63 221,70 218,78 212,85 208,94 205,103 200,111 193,117 186,122 180,129 175,137 170,145 163,152 156,158 148,155 144,148 147,140 151,132 146,125 140,119 134,113 130,104 126,97 118,93 108,88 101,82 97,75 99,67 104,61 112,56 121,52 128,46 135,41';
  const brazilMid =
    '146,43 155,41 165,44 176,45 186,50 198,56 208,61 212,69 208,78 202,88 197,100 189,111 180,119 172,131 164,143 156,149 152,142 155,131 148,121 139,112 134,100 123,91 111,84 105,75 109,65 119,59 131,52';
  const brazilCore =
    '150,53 163,51 177,54 191,61 200,70 196,83 189,97 179,109 169,122 160,134 156,123 147,111 141,97 129,87 119,78 123,68 136,60';

  const gridLines = [];
  for (let x = 24; x < 300; x += 16) {
    gridLines.push(`<line x1="${x}" y1="24" x2="${x}" y2="170" stroke="#14332b" stroke-width="1"/>`);
  }
  for (let y = 26; y < 170; y += 16) {
    gridLines.push(`<line x1="20" y1="${y}" x2="300" y2="${y}" stroke="#14332b" stroke-width="1"/>`);
  }

  // Left & Right 1989 CNPq floppy & tape radar console rails
  const rackSlots = [];
  for (let y = 34; y < 154; y += 14) {
    rackSlots.push(
      `<rect x="6" y="${y}" width="18" height="10" fill="#101a22" stroke="#223544" stroke-width="1"/>`,
      `<rect x="9" y="${y + 4}" width="8" height="2" fill="#070c10"/>`,
      `<rect x="19" y="${y + 4}" width="2" height="2" fill="${y % 28 === 6 ? '#e8a849' : '#38e58c'}"/>`,
      `<rect x="296" y="${y}" width="18" height="10" fill="#101a22" stroke="#223544" stroke-width="1"/>`,
      `<rect x="299" y="${y + 4}" width="8" height="2" fill="#070c10"/>`,
      `<rect x="309" y="${y + 4}" width="2" height="2" fill="${y % 28 === 6 ? '#38e58c' : '#e8a849'}"/>`
    );
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" shape-rendering="crispEdges">
    <rect width="320" height="180" fill="#070e14"/>
    <rect x="28" y="24" width="264" height="146" fill="#09151d"/>
    ${gridLines.join('')}
    <!-- Radar bathymetry rings -->
    <circle cx="164" cy="96" r="70" fill="none" stroke="#122e2a" stroke-width="1"/>
    <circle cx="164" cy="96" r="46" fill="none" stroke="#163a33" stroke-width="1"/>
    <circle cx="164" cy="96" r="24" fill="none" stroke="#1a453c" stroke-width="1"/>
    <!-- Brazil Silhouette (Layered Topographic Pixel Relief) -->
    <polygon points="${brazilOuter}" fill="#0c1f1c" stroke="#38e58c" stroke-width="3" stroke-opacity="0.22"/>
    <polygon points="${brazilOuter}" fill="#112b24" stroke="#e8a849" stroke-width="1.5"/>
    <polygon points="${brazilMid}" fill="#16382f" stroke="#265b4c" stroke-width="1"/>
    <polygon points="${brazilCore}" fill="#1b4438" stroke="#2d6d5a" stroke-width="1"/>
    <!-- Subtle regional grid accents inside Brazil -->
    <line x1="120" y1="78" x2="210" y2="78" stroke="#225245" stroke-width="1"/>
    <line x1="142" y1="108" x2="196" y2="108" stroke="#225245" stroke-width="1"/>
    <line x1="164" y1="42" x2="164" y2="148" stroke="#225245" stroke-width="1"/>
    <!-- Console side bays (5.25 floppy drives & tape units) -->
    <rect x="0" y="24" width="28" height="146" fill="#0b1218"/>
    <rect x="292" y="24" width="28" height="146" fill="#0b1218"/>
    <line x1="28" y1="24" x2="28" y2="170" stroke="#e8a849" stroke-width="1" stroke-opacity="0.55"/>
    <line x1="292" y1="24" x2="292" y2="170" stroke="#e8a849" stroke-width="1" stroke-opacity="0.55"/>
    ${rackSlots.join('')}
  </svg>`;
}

function buildArpanetLabSvg() {
  const tiles = [];
  for (let y = 30; y < 164; y += 14) {
    for (let x = 28; x < 292; x += 16) {
      const dark = ((x + y) / 2) % 2 === 0;
      tiles.push(
        `<rect x="${x}" y="${y}" width="15" height="13" fill="${dark ? '#0d151d' : '#101a24'}"/>`
      );
    }
  }
  const topRacks = [];
  for (let x = 34; x < 280; x += 22) {
    topRacks.push(
      `<rect x="${x}" y="22" width="18" height="10" fill="#16222d" stroke="#2a3c4d" stroke-width="1"/>`,
      `<rect x="${x + 3}" y="25" width="4" height="4" fill="#0b1218"/>`,
      `<rect x="${x + 10}" y="25" width="4" height="4" fill="#0b1218"/>`,
      `<rect x="${x + 15}" y="25" width="2" height="2" fill="${x % 44 === 12 ? '#e8a849' : '#38e58c'}"/>`
    );
  }
  const sideRacks = [];
  for (let y = 40; y < 152; y += 18) {
    sideRacks.push(
      `<rect x="6" y="${y}" width="18" height="14" fill="#15202b" stroke="#2a3c4d" stroke-width="1"/>`,
      `<rect x="10" y="${y + 3}" width="6" height="6" fill="#0c141c" stroke="#38e58c" stroke-width="0.7" stroke-opacity="0.45"/>`,
      `<rect x="19" y="${y + 5}" width="2" height="2" fill="#e8a849"/>`,
      `<rect x="296" y="${y}" width="18" height="14" fill="#15202b" stroke="#2a3c4d" stroke-width="1"/>`,
      `<rect x="300" y="${y + 3}" width="6" height="6" fill="#0c141c" stroke="#e8a849" stroke-width="0.7" stroke-opacity="0.45"/>`,
      `<rect x="309" y="${y + 5}" width="2" height="2" fill="#38e58c"/>`
    );
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" shape-rendering="crispEdges">
    <rect width="320" height="180" fill="#080d12"/>
    ${tiles.join('')}
    <!-- Recessed underfloor cable trenches -->
    <rect x="28" y="32" width="264" height="134" fill="none" stroke="#38e58c" stroke-width="1" stroke-opacity="0.35"/>
    <rect x="34" y="38" width="252" height="122" fill="none" stroke="#1b3438" stroke-width="1"/>
    <line x1="160" y1="38" x2="160" y2="160" stroke="#162e32" stroke-width="2"/>
    <line x1="34" y1="99" x2="286" y2="99" stroke="#162e32" stroke-width="2"/>
    <circle cx="160" cy="99" r="34" fill="none" stroke="#1d4440" stroke-width="1.5"/>
    ${topRacks.join('')}
    ${sideRacks.join('')}
  </svg>`;
}

function buildInternet2000CoreSvg() {
  const tiles = [];
  for (let y = 28; y < 168; y += 16) {
    for (let x = 22; x < 298; x += 16) {
      tiles.push(
        `<rect x="${x}" y="${y}" width="15" height="15" fill="${(x + y) % 32 === 0 ? '#0c151f' : '#0a121a'}"/>`
      );
    }
  }
  const busTicks = [];
  for (let x = 32; x < 288; x += 18) {
    busTicks.push(
      `<rect x="${x}" y="27" width="8" height="2" fill="#38e58c" fill-opacity="0.65"/>`,
      `<rect x="${x}" y="167" width="8" height="2" fill="#e8a849" fill-opacity="0.65"/>`
    );
  }
  for (let y = 36; y < 160; y += 16) {
    busTicks.push(
      `<rect x="15" y="${y}" width="4" height="10" fill="#182736" stroke="#38e58c" stroke-width="0.6" stroke-opacity="0.5"/>`,
      `<rect x="301" y="${y}" width="4" height="10" fill="#182736" stroke="#e8a849" stroke-width="0.6" stroke-opacity="0.5"/>`
    );
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" shape-rendering="crispEdges">
    <rect width="320" height="180" fill="#070c12"/>
    ${tiles.join('')}
    <!-- Fiber-optic core perimeter rails -->
    <rect x="22" y="28" width="276" height="140" fill="none" stroke="#243a4d" stroke-width="2"/>
    <rect x="26" y="32" width="268" height="132" fill="none" stroke="#38e58c" stroke-width="1" stroke-opacity="0.4"/>
    <!-- Central Data Bus Cross -->
    <line x1="26" y1="98" x2="294" y2="98" stroke="#153238" stroke-width="4"/>
    <line x1="160" y1="32" x2="160" y2="164" stroke="#153238" stroke-width="4"/>
    <line x1="26" y1="98" x2="294" y2="98" stroke="#38e58c" stroke-width="1" stroke-opacity="0.28"/>
    <line x1="160" y1="32" x2="160" y2="164" stroke="#38e58c" stroke-width="1" stroke-opacity="0.28"/>
    <!-- Central Core Pad -->
    <polygon points="160,72 186,98 160,124 134,98" fill="#0d1e26" stroke="#38e58c" stroke-width="1.2" stroke-opacity="0.55"/>
    <polygon points="160,80 178,98 160,116 142,98" fill="#09151c" stroke="#e8a849" stroke-width="1" stroke-opacity="0.45"/>
    ${busTicks.join('')}
  </svg>`;
}

async function main() {
  await fs.mkdir(SRC_DIR, { recursive: true });
  await fs.mkdir(OUT_DIR, { recursive: true });

  // 1. Optimize the 4 AI-generated HD pixel-art backdrops to crisp 1280x720 PNGs
  for (const item of AI_BACKDROPS) {
    const srcPath = path.join(SRC_DIR, item.src);
    const outPath = path.join(OUT_DIR, item.out);
    await sharp(srcPath)
      .resize(W, H, { fit: 'cover', position: 'center', kernel: sharp.kernel.lanczos3 })
      .png({ compressionLevel: 9, palette: true, quality: 92 })
      .toFile(outPath);
    const stat = await fs.stat(outPath);
    console.log(`Built ${item.out} (${(stat.size / 1024).toFixed(1)} KB)`);
  }

  // 2. Render the 3 crisp 4px pixel-art quantized tactical maps/cores
  const proceduralSpecs = [
    { out: 'arena-rnp-brasil-bg.png', svg: buildRnpBrazilSvg() },
    { out: 'arena-arpanet-bg.png', svg: buildArpanetLabSvg() },
    { out: 'arena-internet2000-bg.png', svg: buildInternet2000CoreSvg() },
  ];

  for (const spec of proceduralSpecs) {
    const outPath = path.join(OUT_DIR, spec.out);
    await renderPixelArtSvg(spec.svg, outPath);
    const stat = await fs.stat(outPath);
    console.log(`Built ${spec.out} (${(stat.size / 1024).toFixed(1)} KB)`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
