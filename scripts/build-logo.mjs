/**
 * Operação Sentinela — HD Pixel Art Blinking Eye Logo Pipeline
 *
 * Extracts 4 pixel-locked transparent PNG frames from the 1024x1024 HD source art:
 *  - public/assets/logo/sentinel-logo-open.png   (256x256, vigilant open eye)
 *  - public/assets/logo/sentinel-logo-half.png   (256x256, mid-blink squint)
 *  - public/assets/logo/sentinel-logo-closed.png (256x256, closed blink emerald slit)
 *  - public/assets/logo/sentinel-logo-glow.png   (256x256, bright vigilant flare)
 *  - public/assets/logo/favicon.png              (64x64, crisp browser tab icon)
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..');
const SRC_DIR = path.join(PROJECT_ROOT, 'assets-src', 'logo');
const OUT_DIR = path.join(PROJECT_ROOT, 'public', 'assets', 'logo');

const TARGET_SIZE = 256;
const PADDING = 8;
const INNER_SIZE = TARGET_SIZE - PADDING * 2;
const FAVICON_SIZE = 64;

const FRAME_SPECS = [
  { key: 'open', src: 'eye-open-raw.jpg', out: 'sentinel-logo-open.png' },
  { key: 'half', src: 'eye-half-raw.jpg', out: 'sentinel-logo-half.png' },
  { key: 'closed', src: 'eye-closed-raw.jpg', out: 'sentinel-logo-closed.png' },
  { key: 'glow', src: 'eye-glow-raw.jpg', out: 'sentinel-logo-glow.png' },
];

function isMagentaBg(r, g, b) {
  const magentaScore = Math.min(r, b) - g;
  return (
    (magentaScore > 46 && r > 120 && b > 120) ||
    (r > 175 && b > 175 && g < 135) ||
    (magentaScore > 30 && r > 145 && b > 145 && g < 120)
  );
}

function chromaKeyAndDespill(rgba, w, h) {
  for (let i = 0; i < w * h; i += 1) {
    const idx = i * 4;
    rgba[idx + 3] = isMagentaBg(rgba[idx], rgba[idx + 1], rgba[idx + 2]) ? 0 : 255;
  }

  for (let pass = 0; pass < 2; pass += 1) {
    const alphaCopy = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i += 1) {
      alphaCopy[i] = rgba[i * 4 + 3];
    }

    for (let y = 1; y < h - 1; y += 1) {
      for (let x = 1; x < w - 1; x += 1) {
        const p = y * w + x;
        if (alphaCopy[p] === 0) continue;

        let transparentNeighbors = 0;
        for (let dy = -1; dy <= 1; dy += 1) {
          for (let dx = -1; dx <= 1; dx += 1) {
            if (dx === 0 && dy === 0) continue;
            if (alphaCopy[(y + dy) * w + (x + dx)] === 0) {
              transparentNeighbors += 1;
            }
          }
        }
        if (transparentNeighbors === 0) continue;

        const idx = p * 4;
        const r = rgba[idx];
        const g = rgba[idx + 1];
        const b = rgba[idx + 2];
        const magentaExcess = Math.min(r, b) - g;

        if (transparentNeighbors >= 6 || magentaExcess > 20 || (b > r + 18 && b > g + 30)) {
          rgba[idx + 3] = 0;
          continue;
        }
        if (magentaExcess > 4) {
          rgba[idx] = Math.min(r, Math.max(0, g + 8));
          rgba[idx + 2] = Math.min(b, Math.max(0, g + 8));
        }
      }
    }
  }

  const finalAlpha = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i += 1) {
    finalAlpha[i] = rgba[i * 4 + 3];
  }
  for (let y = 1; y < h - 1; y += 1) {
    for (let x = 1; x < w - 1; x += 1) {
      const p = y * w + x;
      if (finalAlpha[p] === 0) continue;
      let opaqueNeighbors = 0;
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          if (dx === 0 && dy === 0) continue;
          if (finalAlpha[(y + dy) * w + (x + dx)] > 0) {
            opaqueNeighbors += 1;
          }
        }
      }
      if (opaqueNeighbors <= 1) {
        rgba[p * 4 + 3] = 0;
      }
    }
  }
}

function measureOpaqueBounds(rgba, w, h) {
  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      if (rgba[(y * w + x) * 4 + 3] > 128) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  return { minX, minY, maxX, maxY, width: maxX - minX + 1, height: maxY - minY + 1 };
}

async function loadAndKey(filePath) {
  const { data, info } = await sharp(filePath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const rgba = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  chromaKeyAndDespill(rgba, info.width, info.height);
  const bounds = measureOpaqueBounds(rgba, info.width, info.height);
  return { rgba, width: info.width, height: info.height, bounds };
}

async function renderFrame(frame, cropBox, outPath) {
  const cropped = await sharp(Buffer.from(frame.rgba), {
    raw: { width: frame.width, height: frame.height, channels: 4 },
  })
    .extract({
      left: cropBox.left,
      top: cropBox.top,
      width: cropBox.size,
      height: cropBox.size,
    })
    .resize(INNER_SIZE, INNER_SIZE, {
      kernel: sharp.kernel.lanczos3,
      fit: 'contain',
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toBuffer();

  const { data: resizedData, info } = await sharp(cropped)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const outRgba = new Uint8Array(resizedData.buffer, resizedData.byteOffset, resizedData.byteLength);
  for (let i = 0; i < info.width * info.height; i += 1) {
    const idx = i * 4;
    const r = outRgba[idx];
    const g = outRgba[idx + 1];
    const b = outRgba[idx + 2];
    const a = outRgba[idx + 3];
    if (a < 80) {
      outRgba[idx + 3] = 0;
    } else if (a < 230 && Math.min(r, b) - g > 8) {
      outRgba[idx] = Math.min(r, g + 6);
      outRgba[idx + 2] = Math.min(b, g + 6);
    }
  }

  const crispInner = await sharp(Buffer.from(outRgba), {
    raw: { width: info.width, height: info.height, channels: 4 },
  })
    .png()
    .toBuffer();

  await sharp({
    create: {
      width: TARGET_SIZE,
      height: TARGET_SIZE,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: crispInner, left: PADDING, top: PADDING }])
    .png({ compressionLevel: 9, adaptiveFiltering: true })
    .toFile(outPath);
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });

  const loaded = [];
  for (const spec of FRAME_SPECS) {
    const frame = await loadAndKey(path.join(SRC_DIR, spec.src));
    console.log(`${spec.key} bounds:`, frame.bounds);
    loaded.push({ spec, frame });
  }

  // Compute shared union square bounding box across all 4 frames for 100% pixel-locked blink
  const unionMinX = Math.min(...loaded.map((item) => item.frame.bounds.minX));
  const unionMinY = Math.min(...loaded.map((item) => item.frame.bounds.minY));
  const unionMaxX = Math.max(...loaded.map((item) => item.frame.bounds.maxX));
  const unionMaxY = Math.max(...loaded.map((item) => item.frame.bounds.maxY));

  const unionW = unionMaxX - unionMinX + 1;
  const unionH = unionMaxY - unionMinY + 1;
  const maxDim = loaded[0].frame.width;
  const side = Math.min(maxDim, Math.max(unionW, unionH));
  const centerX = Math.round((unionMinX + unionMaxX) / 2);
  const centerY = Math.round((unionMinY + unionMaxY) / 2);

  const cropBox = {
    left: Math.max(0, Math.min(maxDim - side, Math.round(centerX - side / 2))),
    top: Math.max(0, Math.min(maxDim - side, Math.round(centerY - side / 2))),
    size: side,
  };

  console.log('Shared pixel-locked cropBox:', cropBox);

  for (const { spec, frame } of loaded) {
    const outPath = path.join(OUT_DIR, spec.out);
    await renderFrame(frame, cropBox, outPath);
    const stat = await fs.stat(outPath);
    console.log(`Built ${spec.out} (${(stat.size / 1024).toFixed(1)} KB)`);
  }

  const faviconOut = path.join(OUT_DIR, 'favicon.png');
  await sharp(path.join(OUT_DIR, 'sentinel-logo-glow.png'))
    .resize(FAVICON_SIZE, FAVICON_SIZE, { kernel: sharp.kernel.lanczos3 })
    .png({ compressionLevel: 9 })
    .toFile(faviconOut);
  const favStat = await fs.stat(faviconOut);
  console.log(`Built favicon.png (${(favStat.size / 1024).toFixed(1)} KB)`);

  // Remove obsolete idle file from previous turret-like iteration
  try {
    await fs.unlink(path.join(OUT_DIR, 'sentinel-logo-idle.png'));
  } catch {
    // Already removed
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
