/**
 * CYBER ERA — HD Character Spritesheet Processor (160x192 × 16 frames = 2560x192)
 *
 * Combines base 2x4 Idle+Walk sheets with 2-row Jump+Dash action sheets for Roberto & Carla:
 *  - Frames 0..3:  Smooth upright Idle breathing cycle (4 frames)
 *  - Frames 4..9:  Smooth upright 6-frame Walk cycle (6 frames)
 *  - Frames 10..12: Dedicated athletic Jump cycle (Launch -> Apex Hang -> Landing Ready)
 *  - Frames 13..15: Dedicated Matrix Cyber-Dash cycle (Burst -> Full Velocity Streak -> Recovery)
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..');
const SRC_DIR = path.join(PROJECT_ROOT, 'assets-src', 'characters');
const OUT_DIR = path.join(PROJECT_ROOT, 'public', 'assets', 'characters');

const FRAME_W = 160;
const FRAME_H = 192;
const TARGET_STANDING_H = 176;
const FOOT_BASELINE_Y = 186;

function isMagentaBg(r, g, b) {
  const magentaScore = Math.min(r, b) - g;
  return (
    (magentaScore > 52 && r > 125 && b > 125) ||
    (r > 185 && b > 185 && g < 130) ||
    (magentaScore > 36 && r > 150 && b > 150 && g < 115)
  );
}

function cleanAndDespillCell(rgba, w, h) {
  for (let i = 0; i < w * h; i += 1) {
    const idx = i * 4;
    const r = rgba[idx];
    const g = rgba[idx + 1];
    const b = rgba[idx + 2];
    rgba[idx + 3] = isMagentaBg(r, g, b) ? 0 : 255;
  }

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

      const idx = p * 4;
      const r = rgba[idx];
      const g = rgba[idx + 1];
      const b = rgba[idx + 2];
      const magentaExcess = Math.min(r, b) - g;

      if (transparentNeighbors >= 6 || (transparentNeighbors >= 1 && magentaExcess > 24)) {
        rgba[idx + 3] = 0;
        continue;
      }

      if (transparentNeighbors >= 1 && magentaExcess > 8) {
        const clamped = Math.max(0, g);
        rgba[idx] = Math.min(r, Math.round(clamped + 10));
        rgba[idx + 2] = Math.min(b, Math.round(clamped + 12));
      }
    }
  }

  for (let i = 0; i < w * h; i += 1) {
    alphaCopy[i] = rgba[i * 4 + 3];
  }
  for (let y = 1; y < h - 1; y += 1) {
    for (let x = 1; x < w - 1; x += 1) {
      const p = y * w + x;
      if (alphaCopy[p] === 0) continue;
      if (
        alphaCopy[p - 1] !== 0 &&
        alphaCopy[p + 1] !== 0 &&
        alphaCopy[p - w] !== 0 &&
        alphaCopy[p + w] !== 0
      ) {
        continue;
      }
      const idx = p * 4;
      const r = rgba[idx];
      const g = rgba[idx + 1];
      const b = rgba[idx + 2];
      if (r > g + 16 && b > g + 16) {
        rgba[idx] = Math.round((r + g) * 0.45);
        rgba[idx + 2] = Math.round((b + g) * 0.48);
      }
    }
  }
}

function measurePose(rgba, w, h) {
  let minX = w;
  let maxX = 0;
  let minY = h;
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

  const torsoCutoffY = minY + Math.round((maxY - minY) * 0.55);
  let sumX = 0;
  let count = 0;
  for (let y = minY; y <= torsoCutoffY; y += 1) {
    for (let x = minX; x <= maxX; x += 1) {
      if (rgba[(y * w + x) * 4 + 3] > 128) {
        sumX += x;
        count += 1;
      }
    }
  }

  const torsoCenterX = count > 0 ? sumX / count : (minX + maxX) / 2;
  return {
    minX,
    maxX,
    minY,
    maxY,
    width: Math.max(1, maxX - minX + 1),
    height: Math.max(1, maxY - minY + 1),
    torsoCenterX,
  };
}

async function extractCellPose(inputPath, left, top, width, height) {
  const { data, info } = await sharp(inputPath)
    .extract({ left, top, width, height })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const rgba = Buffer.from(data);
  cleanAndDespillCell(rgba, info.width, info.height);
  const metrics = measurePose(rgba, info.width, info.height);
  return { rgba, w: info.width, h: info.height, metrics };
}

async function renderPoseIntoFrame(pose, uniformScale, opts = {}) {
  const {
    offsetY = 0,
    clampMinWalkHeight = false,
    centerHorizontally = false,
    verticalAlign = 'bottom',
  } = opts;

  const m = pose.metrics;
  const croppedPng = await sharp(pose.rgba, {
    raw: { width: pose.w, height: pose.h, channels: 4 },
  })
    .extract({ left: m.minX, top: m.minY, width: m.width, height: m.height })
    .png()
    .toBuffer();

  let appliedScale = uniformScale;
  let scaledW = Math.max(1, Math.round(m.width * appliedScale));
  let scaledH = Math.max(1, Math.round(m.height * appliedScale));

  if (clampMinWalkHeight) {
    const minAllowedH = Math.round(TARGET_STANDING_H * 0.95);
    if (scaledH < minAllowedH) {
      const liftRatio = minAllowedH / scaledH;
      appliedScale *= liftRatio;
      scaledW = Math.max(1, Math.round(m.width * appliedScale));
      scaledH = minAllowedH;
    }
  }

  if (scaledW > FRAME_W - 6) {
    const clampRatio = (FRAME_W - 6) / scaledW;
    scaledW = FRAME_W - 6;
    scaledH = Math.max(1, Math.round(scaledH * clampRatio));
    appliedScale *= clampRatio;
  }

  if (scaledH > FRAME_H - 6) {
    const clampRatio = (FRAME_H - 6) / scaledH;
    scaledH = FRAME_H - 6;
    scaledW = Math.max(1, Math.round(scaledW * clampRatio));
    appliedScale *= clampRatio;
  }

  const resizedPng = await sharp(croppedPng)
    .resize(scaledW, scaledH, { kernel: sharp.kernel.lanczos3 })
    .png()
    .toBuffer();

  const relAnchorX = centerHorizontally
    ? scaledW / 2
    : (m.torsoCenterX - m.minX) * appliedScale;
  const pasteLeft = Math.max(
    2,
    Math.min(FRAME_W - scaledW - 2, Math.round(FRAME_W / 2 - relAnchorX))
  );

  let pasteTop = FOOT_BASELINE_Y - scaledH + offsetY;
  if (verticalAlign === 'mid-air') {
    pasteTop = Math.round((FRAME_H - scaledH) * 0.54) + offsetY;
  }
  pasteTop = Math.max(2, Math.min(FRAME_H - scaledH - 2, pasteTop));

  return sharp({
    create: {
      width: FRAME_W,
      height: FRAME_H,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: resizedPng, left: pasteLeft, top: pasteTop }])
    .png()
    .toBuffer();
}

async function processCharacterSheet(config) {
  const baseInput = path.join(SRC_DIR, config.baseRaw);
  const actionInput = path.join(SRC_DIR, config.actionRaw);
  const outputPath = path.join(OUT_DIR, config.outFile);

  const baseMeta = await sharp(baseInput).metadata();
  const baseCellW = Math.floor(baseMeta.width / 4);
  const baseCellH = Math.floor(baseMeta.height / 2);

  // Extract 8 base poses (2 idle + 6 walk)
  const basePoses = [];
  for (let row = 0; row < 2; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      basePoses.push(
        await extractCellPose(baseInput, col * baseCellW, row * baseCellH, baseCellW, baseCellH)
      );
    }
  }

  // Extract 6 curated Jump & Dash poses from action sheet
  const actMeta = await sharp(actionInput).metadata();
  const actRowH = Math.floor(actMeta.height / 2);
  const extractActRegion = (row, col, totalColsInRow) => {
    const colW = Math.floor(actMeta.width / totalColsInRow);
    return extractCellPose(actionInput, col * colW, row * actRowH, colW, actRowH);
  };

  const jumpLaunch = await extractActRegion(...config.jumpLaunchCell);
  const jumpApex = await extractActRegion(...config.jumpApexCell);
  const jumpDescent = await extractActRegion(...config.jumpDescentCell);
  const dashBurst = await extractActRegion(...config.dashBurstCell);
  const dashStreak = await extractActRegion(...config.dashStreakCell);
  const dashBrake = await extractActRegion(...config.dashBrakeCell);

  const standingRefH = basePoses[0].metrics.height;
  const uniformScale = TARGET_STANDING_H / standingRefH;

  // Match action sheet scale cleanly to standing character proportions
  const actionRefH = dashBrake.metrics.height;
  const actionScale =
    actionRefH > 120 ? (TARGET_STANDING_H / actionRefH) * 0.98 : uniformScale;

  const frameBuffers = [
    // 0..3: Idle
    await renderPoseIntoFrame(basePoses[0], uniformScale, { offsetY: 0 }),
    await renderPoseIntoFrame(basePoses[1], uniformScale, { offsetY: 0 }),
    await renderPoseIntoFrame(basePoses[1], uniformScale, { offsetY: -1 }),
    await renderPoseIntoFrame(basePoses[0], uniformScale, { offsetY: 0 }),
    // 4..9: 6-frame Upright Walk
    await renderPoseIntoFrame(basePoses[2], uniformScale, { clampMinWalkHeight: true }),
    await renderPoseIntoFrame(basePoses[3], uniformScale, { clampMinWalkHeight: true }),
    await renderPoseIntoFrame(basePoses[4], uniformScale, { clampMinWalkHeight: true }),
    await renderPoseIntoFrame(basePoses[5], uniformScale, { clampMinWalkHeight: true }),
    await renderPoseIntoFrame(basePoses[6], uniformScale, { clampMinWalkHeight: true }),
    await renderPoseIntoFrame(basePoses[7], uniformScale, { clampMinWalkHeight: true }),
    // 10..12: Athletic Jump (Launch, Apex Hang, Landing Ready)
    await renderPoseIntoFrame(jumpLaunch, actionScale, { verticalAlign: 'bottom', offsetY: -4 }),
    await renderPoseIntoFrame(jumpApex, actionScale, { verticalAlign: 'mid-air', offsetY: -2 }),
    await renderPoseIntoFrame(jumpDescent, actionScale, { verticalAlign: 'bottom', offsetY: -2 }),
    // 13..15: Matrix Cyber-Dash (Burst, Full Velocity Streak, Recovery)
    await renderPoseIntoFrame(dashBurst, actionScale, { centerHorizontally: true, offsetY: -2 }),
    await renderPoseIntoFrame(dashStreak, actionScale * 1.04, {
      centerHorizontally: true,
      verticalAlign: 'mid-air',
      offsetY: 8,
    }),
    await renderPoseIntoFrame(dashBrake, actionScale, { offsetY: 0 }),
  ];

  await sharp({
    create: {
      width: FRAME_W * frameBuffers.length,
      height: FRAME_H,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite(frameBuffers.map((input, idx) => ({ input, left: idx * FRAME_W, top: 0 })))
    .png({ compressionLevel: 9 })
    .toFile(outputPath);

  console.log(
    `[OK] ${config.label}: ${outputPath} (${FRAME_W * frameBuffers.length}x${FRAME_H}, 16 frames @ ${FRAME_W}x${FRAME_H})`
  );
}

async function main() {
  await processCharacterSheet({
    label: 'Roberto HD 16f',
    baseRaw: 'roberto-sheet-raw.jpg',
    actionRaw: 'roberto-action-raw.jpg',
    outFile: 'visitor-sheet.png',
    jumpLaunchCell: [0, 0, 4],
    jumpApexCell: [0, 1, 4],
    jumpDescentCell: [0, 3, 4],
    dashBurstCell: [1, 0, 3],
    dashStreakCell: [1, 1, 3],
    dashBrakeCell: [1, 2, 3],
  });

  await processCharacterSheet({
    label: 'Carla HD 16f',
    baseRaw: 'carla-sheet-raw.jpg',
    actionRaw: 'carla-action-raw.jpg',
    outFile: 'visitor-female-sheet.png',
    jumpLaunchCell: [0, 0, 4],
    jumpApexCell: [0, 1, 4],
    jumpDescentCell: [0, 2, 4],
    dashBurstCell: [1, 1, 4],
    dashStreakCell: [1, 2, 4],
    dashBrakeCell: [1, 3, 4],
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
