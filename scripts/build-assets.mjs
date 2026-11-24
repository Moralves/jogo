import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const ARTIFACT_DIR =
  'C:/Users/Aluno/.gemini/antigravity/brain/1ba53a4a-e277-4b3e-8ab4-2bbf85762921';

const SOURCES = {
  bgFar: path.join(ARTIFACT_DIR, 'era01_bg_far_1795561670810.jpg'),
  wingLeft: path.join(ARTIFACT_DIR, 'era01_wing_left_1795561674790.jpg'),
  wingRight: path.join(ARTIFACT_DIR, 'era01_wing_right_v3_1795561719765.jpg'),
  arpanet: path.join(ARTIFACT_DIR, 'exhibit_arpanet_raw_1795561679631.jpg'),
  morris: path.join(ARTIFACT_DIR, 'exhibit_morris_raw_v2_1795561725813.jpg'),
  rnp: path.join(ARTIFACT_DIR, 'exhibit_rnp_raw_v2_1795561746084.jpg'),
};

const OUT = {
  bgFar: path.join(ROOT, 'public/assets/environments/era-01/bg-far.png'),
  bgMid: path.join(ROOT, 'public/assets/environments/era-01/bg-mid.png'),
  arpanet: path.join(ROOT, 'public/assets/objects/exhibit-arpanet.png'),
  morris: path.join(ROOT, 'public/assets/objects/exhibit-morris.png'),
  rnp: path.join(ROOT, 'public/assets/objects/exhibit-rnp.png'),
  visitor: path.join(ROOT, 'public/assets/characters/visitor-sheet.png'),
};

async function ensureDirs() {
  for (const outPath of Object.values(OUT)) {
    await fs.mkdir(path.dirname(outPath), { recursive: true });
  }
}

async function buildEnvironments() {
  // 1. Far parallax background (1920 x 720)
  await sharp(SOURCES.bgFar)
    .resize(1920, 720, { fit: 'cover', position: 'center' })
    .png({ compressionLevel: 9 })
    .toFile(OUT.bgFar);

  // 2. Stitch left & right wings (1280x720 + 1280x720 = 2560x720) with architectural divider pillar
  const leftBuf = await sharp(SOURCES.wingLeft)
    .resize(1280, 720, { fit: 'cover', position: 'center' })
    .ensureAlpha()
    .raw()
    .toBuffer();

  const rightBuf = await sharp(SOURCES.wingRight)
    .resize(1280, 720, { fit: 'cover', position: 'center' })
    .ensureAlpha()
    .raw()
    .toBuffer();

  const W = 2560;
  const H = 720;
  const stitched = Buffer.alloc(W * H * 4);

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < 1280; x++) {
      const srcIdx = (y * 1280 + x) * 4;
      const dstLeft = (y * W + x) * 4;
      const dstRight = (y * W + (x + 1280)) * 4;

      stitched[dstLeft] = leftBuf[srcIdx];
      stitched[dstLeft + 1] = leftBuf[srcIdx + 1];
      stitched[dstLeft + 2] = leftBuf[srcIdx + 2];
      stitched[dstLeft + 3] = 255;

      stitched[dstRight] = rightBuf[srcIdx];
      stitched[dstRight + 1] = rightBuf[srcIdx + 1];
      stitched[dstRight + 2] = rightBuf[srcIdx + 2];
      stitched[dstRight + 3] = 255;
    }
  }

  // Smooth horizontal cross-blend on the floor around seam x=1280 (y >= 554)
  const blendHalf = 48;
  for (let y = 554; y < H; y++) {
    const leftEdgeIdx = (y * 1280 + (1280 - blendHalf)) * 4;
    const rightEdgeIdx = (y * 1280 + blendHalf) * 4;
    for (let dx = -blendHalf; dx < blendHalf; dx++) {
      const t = (dx + blendHalf) / (blendHalf * 2);
      const x = 1280 + dx;
      const dst = (y * W + x) * 4;
      for (let c = 0; c < 3; c++) {
        const lVal = leftBuf[leftEdgeIdx + c];
        const rVal = rightBuf[rightEdgeIdx + c];
        const orig = stitched[dst + c];
        const blended = Math.round(lVal * (1 - t) + rVal * t);
        stitched[dst + c] = Math.round(orig * 0.35 + blended * 0.65);
      }
    }
  }

  // Paint a crisp architectural slate museum column across the wall seam x=1242..1318 (y=0..576)
  for (let y = 0; y < 576; y++) {
    for (let x = 1242; x <= 1318; x++) {
      const dst = (y * W + x) * 4;
      const distFromEdge = Math.min(x - 1242, 1318 - x);
      let r = 22;
      let g = 30;
      let b = 39;
      if (distFromEdge <= 2) {
        r = 10;
        g = 14;
        b = 18;
      } else if (x >= 1248 && x <= 1255) {
        r = 35;
        g = 46;
        b = 58;
      } else if (x >= 1306 && x <= 1312) {
        r = 15;
        g = 21;
        b = 28;
      }
      // Subtle plinth base near floor
      if (y >= 554) {
        r = Math.max(8, r - 6);
        g = Math.max(10, g - 6);
        b = Math.max(14, b - 6);
      }
      stitched[dst] = r;
      stitched[dst + 1] = g;
      stitched[dst + 2] = b;
      stitched[dst + 3] = 255;
    }
  }

  // Keep subtle recessed transparency only in the deepest ceiling gaps (y < 120) so far parallax shows gently
  for (let y = 0; y < 120; y++) {
    for (let x = 0; x < W; x++) {
      if (x >= 1242 && x <= 1318) continue;
      const dst = (y * W + x) * 4;
      const lum = (stitched[dst] + stitched[dst + 1] + stitched[dst + 2]) / 3;
      if (lum < 16) {
        stitched[dst + 3] = 175;
      }
    }
  }

  await sharp(stitched, { raw: { width: W, height: H, channels: 4 } })
    .png({ compressionLevel: 9 })
    .toFile(OUT.bgMid);

  console.log('Built environments: bg-far.png (1920x720), bg-mid.png (2560x720)');
}

function isMagentaBg(r, g, b) {
  return r > 150 && b > 150 && g < 120 && r - g > 48 && b - g > 48;
}

async function processExhibitSprite(srcPath, outPath, targetHeight, hasTranslucentGlass = false) {
  const { data, info } = await sharp(srcPath).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const out = Buffer.from(data);

  // Flood-fill exterior magenta background from all border pixels
  const visited = new Uint8Array(width * height);
  const queue = [];

  const enqueueIfBg = (x, y) => {
    const idx = y * width + x;
    if (visited[idx]) return;
    const p = idx * 4;
    if (isMagentaBg(out[p], out[p + 1], out[p + 2])) {
      visited[idx] = 1;
      queue.push(idx);
    }
  };

  for (let x = 0; x < width; x++) {
    enqueueIfBg(x, 0);
    enqueueIfBg(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    enqueueIfBg(0, y);
    enqueueIfBg(width - 1, y);
  }

  let head = 0;
  while (head < queue.length) {
    const idx = queue[head++];
    out[idx * 4 + 3] = 0;
    const x = idx % width;
    const y = (idx - x) / width;

    if (x > 0) enqueueIfBg(x - 1, y);
    if (x < width - 1) enqueueIfBg(x + 1, y);
    if (y > 0) enqueueIfBg(x, y - 1);
    if (y < height - 1) enqueueIfBg(x, y + 1);
  }

  // Handle enclosed translucent glass areas (e.g., ARPANET display barrier) or enclosed magenta holes
  for (let i = 0; i < width * height; i++) {
    const p = i * 4;
    if (out[p + 3] === 0) continue;
    const r = out[p];
    const g = out[p + 1];
    const b = out[p + 2];

    if (isMagentaBg(r, g, b)) {
      if (hasTranslucentGlass) {
        // Convert interior magenta seen through glass barrier into subtle cool museum glass
        out[p] = 152;
        out[p + 1] = 212;
        out[p + 2] = 224;
        out[p + 3] = 88;
      } else {
        out[p + 3] = 0;
      }
    } else if (hasTranslucentGlass && r > 135 && b > 135 && r - g > 28 && b - g > 28) {
      out[p] = 165;
      out[p + 1] = 218;
      out[p + 2] = 228;
      out[p + 3] = 120;
    }
  }

  // 2-pass magenta fringe despill around transparent boundaries
  for (let pass = 0; pass < 2; pass++) {
    const copy = Buffer.from(out);
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = y * width + x;
        const p = idx * 4;
        if (copy[p + 3] === 0) continue;

        const hasTransparentNeighbor =
          copy[((y - 1) * width + x) * 4 + 3] === 0 ||
          copy[((y + 1) * width + x) * 4 + 3] === 0 ||
          copy[(y * width + (x - 1)) * 4 + 3] === 0 ||
          copy[(y * width + (x + 1)) * 4 + 3] === 0;

        if (hasTransparentNeighbor) {
          const r = copy[p];
          const g = copy[p + 1];
          const b = copy[p + 2];
          if (r > g + 22 && b > g + 22) {
            if (r > 120 && b > 120 && g < 130) {
              out[p + 3] = 0;
            } else {
              const avg = Math.round((g + Math.min(r, b)) / 2);
              out[p] = Math.min(r, avg + 8);
              out[p + 2] = Math.min(b, avg + 12);
            }
          }
        }
      }
    }
  }

  // Compute tight non-transparent bounding box
  let minX = width;
  let minY = height;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const a = out[(y * width + x) * 4 + 3];
      if (a > 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;

  // Quantize down cleanly for crisp HD pixel art look and pad bottom-centered
  const cropped = sharp(out, { raw: { width, height, channels: 4 } }).extract({
    left: minX,
    top: minY,
    width: cropW,
    height: cropH,
  });

  const resized = await cropped
    .resize({ height: targetHeight, kernel: sharp.kernel.lanczos3 })
    .png({ compressionLevel: 9 })
    .toFile(outPath);

  console.log(`Built exhibit: ${path.basename(outPath)} (${resized.width}x${resized.height})`);
}

/**
 * Generates a cohesive HD pixel art visitor spritesheet (10 frames of 64x96, total 640x96).
 * Crafted on a 32x48 pixel-art grid and scaled 2x nearest-neighbor for crisp texel alignment.
 * Frames 0-3: Idle (subtle breathing + blink, feet rock-solid at y=46 -> y=92).
 * Frames 4-9: 6-frame walk cycle (contact/down/passing x2, zero horizontal/vertical jitter).
 */
async function buildVisitorSpritesheet() {
  const FRAME_W = 32;
  const FRAME_H = 48;
  const FRAME_COUNT = 10;
  const SHEET_W = FRAME_W * FRAME_COUNT;
  const buf = Buffer.alloc(SHEET_W * FRAME_H * 4, 0);

  const PAL = {
    outline: [11, 16, 22, 255],
    hairDark: [20, 25, 34, 255],
    hairMid: [34, 43, 56, 255],
    hairLight: [64, 86, 106, 255],
    skinLight: [236, 194, 162, 255],
    skinMid: [209, 162, 130, 255],
    skinDark: [164, 118, 92, 255],
    eye: [16, 22, 30, 255],
    shirtLight: [164, 179, 190, 255],
    shirtMid: [118, 134, 146, 255],
    jacketDark: [22, 32, 42, 255],
    jacketMid: [36, 51, 66, 255],
    jacketLight: [56, 78, 98, 255],
    jacketRim: [88, 152, 140, 255], // Subtle museum phosphor-green rim light
    badgeGreen: [56, 229, 140, 255],
    pantsDark: [18, 23, 31, 255],
    pantsMid: [30, 38, 50, 255],
    pantsLight: [46, 58, 74, 255],
    shoeDark: [24, 28, 36, 255],
    shoeMid: [44, 52, 64, 255],
    soleLight: [204, 214, 222, 255],
  };

  const setPx = (frameIdx, x, y, rgba) => {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= FRAME_W || iy < 0 || iy >= FRAME_H) return;
    const dst = (iy * SHEET_W + (frameIdx * FRAME_W + ix)) * 4;
    buf[dst] = rgba[0];
    buf[dst + 1] = rgba[1];
    buf[dst + 2] = rgba[2];
    buf[dst + 3] = rgba[3];
  };

  const rect = (f, x, y, w, h, rgba) => {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        setPx(f, x + dx, y + dy, rgba);
      }
    }
  };

  const drawLine = (f, x0, y0, x1, y1, thickness, rgba) => {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1) * 2;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = x0 + (x1 - x0) * t;
      const y = y0 + (y1 - y0) * t;
      for (let oy = 0; oy < thickness; oy++) {
        for (let ox = 0; ox < thickness; ox++) {
          setPx(f, x + ox, y + oy, rgba);
        }
      }
    }
  };

  // Leg poses: hip at (15, 29), ground baseline y = 45 (sole at y=45..46)
  const drawLeg = (f, hipX, hipY, kneeX, kneeY, footX, footY, isBack) => {
    const pantCol = isBack ? PAL.pantsDark : PAL.pantsMid;
    const pantHi = isBack ? PAL.pantsMid : PAL.pantsLight;
    const shoeCol = isBack ? PAL.shoeDark : PAL.shoeMid;

    drawLine(f, hipX, hipY, kneeX, kneeY, 3, pantCol);
    drawLine(f, kneeX, kneeY, footX, footY - 2, 3, pantCol);
    // Highlight along leading edge of leg
    drawLine(f, hipX + 2, hipY, kneeX + 2, kneeY, 1, pantHi);
    drawLine(f, kneeX + 2, kneeY, footX + 2, footY - 2, 1, pantHi);

    // Sneaker (facing right)
    rect(f, footX - 1, footY - 2, 6, 2, shoeCol);
    rect(f, footX - 1, footY, 6, 1, PAL.soleLight);
  };

  const drawArm = (f, shX, shY, elbowX, elbowY, handX, handY, isBack) => {
    const sleeve = isBack ? PAL.jacketDark : PAL.jacketMid;
    const sleeveHi = isBack ? PAL.jacketMid : PAL.jacketLight;
    const hand = isBack ? PAL.skinDark : PAL.skinLight;

    drawLine(f, shX, shY, elbowX, elbowY, 2, sleeve);
    drawLine(f, elbowX, elbowY, handX, handY - 1, 2, sleeve);
    drawLine(f, shX + 1, shY, elbowX + 1, elbowY, 1, sleeveHi);

    // Hand
    rect(f, handX, handY, 2, 2, hand);
  };

  const drawVisitorFrame = (f, pose) => {
    const bobY = pose.bobY; // 0 or -1
    const hipX = 14;
    const hipY = 29 + bobY;
    const shX = 14;
    const shY = 17 + bobY;

    // 1. Back arm (behind torso)
    drawArm(
      f,
      shX + 1,
      shY + 1,
      shX + pose.backElbowDx,
      shY + pose.backElbowDy,
      shX + pose.backHandDx,
      shY + pose.backHandDy,
      true
    );

    // 2. Back leg (behind pelvis)
    drawLeg(
      f,
      hipX + 1,
      hipY,
      hipX + pose.backKneeDx,
      hipY + pose.backKneeDy,
      hipX + pose.backFootDx,
      pose.backFootY,
      true
    );

    // 3. Pelvis & Front leg
    rect(f, hipX - 1, hipY - 1, 7, 3, PAL.pantsDark);
    drawLeg(
      f,
      hipX + 1,
      hipY,
      hipX + pose.frontKneeDx,
      hipY + pose.frontKneeDy,
      hipX + pose.frontFootDx,
      pose.frontFootY,
      false
    );

    // 4. Torso — Minimalist tech jacket + inner shirt + subtle visitor badge
    const torsoTop = 16 + bobY;
    const chestExpand = pose.breathe ? 1 : 0;
    rect(f, 12, torsoTop, 7 + chestExpand, 13, PAL.jacketMid);
    rect(f, 11, torsoTop + 1, 2, 12, PAL.jacketDark); // Back shadow
    rect(f, 18 + chestExpand, torsoTop + 1, 1, 11, PAL.jacketLight); // Front edge
    // Inner off-white shirt visible down front opening
    rect(f, 17 + chestExpand, torsoTop + 1, 2, 10, PAL.shirtLight);
    rect(f, 16 + chestExpand, torsoTop + 2, 1, 9, PAL.shirtMid);
    // Jacket structured collar
    rect(f, 13, torsoTop - 1, 5, 2, PAL.jacketLight);
    rect(f, 12, torsoTop - 1, 1, 2, PAL.jacketRim); // Rim light on back collar
    // Jacket pocket & subtle museum phosphor-green visitor pass clip
    rect(f, 14, torsoTop + 8, 3, 2, PAL.jacketDark);
    setPx(f, 17 + chestExpand, torsoTop + 4, PAL.badgeGreen);
    setPx(f, 17 + chestExpand, torsoTop + 5, PAL.badgeGreen);

    // 5. Neck & Head (profile facing right — sleek layered modern hair)
    const headTop = 7 + bobY;
    rect(f, 14, headTop + 7, 3, 2, PAL.skinMid); // Neck
    // Face & Jaw
    rect(f, 13, headTop + 2, 6, 6, PAL.skinLight);
    rect(f, 13, headTop + 6, 5, 2, PAL.skinMid); // Jaw shading
    setPx(f, 19, headTop + 4, PAL.skinLight); // Subtle nose profile
    setPx(f, 18, headTop + 6, PAL.skinDark); // Subtle mouth line
    // Eye (blink on idle frame 2)
    if (pose.blink) {
      setPx(f, 17, headTop + 4, PAL.skinDark);
    } else {
      setPx(f, 17, headTop + 3, PAL.eye);
      setPx(f, 17, headTop + 4, PAL.eye);
    }
    // Modern textured layered haircut (non-helmet silhouette)
    rect(f, 12, headTop + 1, 7, 2, PAL.hairMid);
    rect(f, 13, headTop, 6, 1, PAL.hairLight);
    rect(f, 11, headTop + 2, 3, 4, PAL.hairDark);
    setPx(f, 12, headTop + 1, PAL.jacketRim); // Subtle cool museum rim light
    setPx(f, 19, headTop + 1, PAL.hairMid); // Soft fringe tuft
    setPx(f, 14, headTop + 4, PAL.skinMid); // Ear

    // 6. Front arm (over torso)
    drawArm(
      f,
      shX,
      shY + 1,
      shX + pose.frontElbowDx,
      shY + pose.frontElbowDy,
      shX + pose.frontHandDx,
      shY + pose.frontHandDy,
      false
    );

    // 7. Crisp 1px dark silhouette outline around character pixels for indie readability
    const snapshot = Buffer.alloc(FRAME_W * FRAME_H * 4);
    for (let y = 0; y < FRAME_H; y++) {
      for (let x = 0; x < FRAME_W; x++) {
        const src = (y * SHEET_W + (f * FRAME_W + x)) * 4;
        const dst = (y * FRAME_W + x) * 4;
        snapshot[dst] = buf[src];
        snapshot[dst + 1] = buf[src + 1];
        snapshot[dst + 2] = buf[src + 2];
        snapshot[dst + 3] = buf[src + 3];
      }
    }

    for (let y = 1; y < FRAME_H - 1; y++) {
      for (let x = 1; x < FRAME_W - 1; x++) {
        const idx = (y * FRAME_W + x) * 4;
        if (snapshot[idx + 3] !== 0) continue;
        const touchesOpaque =
          snapshot[((y - 1) * FRAME_W + x) * 4 + 3] > 0 ||
          snapshot[((y + 1) * FRAME_W + x) * 4 + 3] > 0 ||
          snapshot[(y * FRAME_W + (x - 1)) * 4 + 3] > 0 ||
          snapshot[(y * FRAME_W + (x + 1)) * 4 + 3] > 0;
        if (touchesOpaque) {
          setPx(f, x, y, PAL.outline);
        }
      }
    }
  };

  // Idle poses (0..3) — grounded feet at y=45
  const idleBase = {
    frontKneeDx: 2,
    frontKneeDy: 8,
    frontFootDx: 2,
    frontFootY: 45,
    backKneeDx: -1,
    backKneeDy: 8,
    backFootDx: -2,
    backFootY: 45,
    frontElbowDx: -1,
    frontElbowDy: 6,
    frontHandDx: 0,
    frontHandDy: 11,
    backElbowDx: 2,
    backElbowDy: 6,
    backHandDx: 3,
    backHandDy: 11,
  };

  drawVisitorFrame(0, { ...idleBase, bobY: 0, breathe: false, blink: false });
  drawVisitorFrame(1, { ...idleBase, bobY: 0, breathe: true, blink: false });
  drawVisitorFrame(2, { ...idleBase, bobY: 0, breathe: true, blink: true });
  drawVisitorFrame(3, { ...idleBase, bobY: 0, breathe: false, blink: false });

  // 6-Frame Walk Cycle (4..9) — smooth stride with alternating limbs & foot baseline y=45
  const walkPoses = [
    // 4: Contact A (front leg forward, back leg extended rear)
    {
      bobY: 0,
      breathe: false,
      blink: false,
      frontKneeDx: 4,
      frontKneeDy: 7,
      frontFootDx: 6,
      frontFootY: 45,
      backKneeDx: -2,
      backKneeDy: 7,
      backFootDx: -6,
      backFootY: 45,
      frontElbowDx: -3,
      frontElbowDy: 5,
      frontHandDx: -4,
      frontHandDy: 10,
      backElbowDx: 4,
      backElbowDy: 5,
      backHandDx: 6,
      backHandDy: 9,
    },
    // 5: Down / Recoil A
    {
      bobY: 1,
      breathe: false,
      blink: false,
      frontKneeDx: 3,
      frontKneeDy: 7,
      frontFootDx: 3,
      frontFootY: 45,
      backKneeDx: -3,
      backKneeDy: 7,
      backFootDx: -5,
      backFootY: 44,
      frontElbowDx: -2,
      frontElbowDy: 6,
      frontHandDx: -2,
      frontHandDy: 11,
      backElbowDx: 3,
      backElbowDy: 5,
      backHandDx: 4,
      backHandDy: 10,
    },
    // 6: Passing A (slight rise -1px, back leg swinging through)
    {
      bobY: -1,
      breathe: false,
      blink: false,
      frontKneeDx: 0,
      frontKneeDy: 8,
      frontFootDx: -1,
      frontFootY: 45,
      backKneeDx: 3,
      backKneeDy: 6,
      backFootDx: 1,
      backFootY: 43,
      frontElbowDx: 1,
      frontElbowDy: 6,
      frontHandDx: 2,
      frontHandDy: 11,
      backElbowDx: 0,
      backElbowDy: 6,
      backHandDx: -1,
      backHandDy: 11,
    },
    // 7: Contact B (mirrored roles — back leg forward, front leg rear)
    {
      bobY: 0,
      breathe: false,
      blink: false,
      frontKneeDx: -2,
      frontKneeDy: 7,
      frontFootDx: -6,
      frontFootY: 45,
      backKneeDx: 4,
      backKneeDy: 7,
      backFootDx: 6,
      backFootY: 45,
      frontElbowDx: 3,
      frontElbowDy: 5,
      frontHandDx: 6,
      frontHandDy: 9,
      backElbowDx: -2,
      backElbowDy: 5,
      backHandDx: -4,
      backHandDy: 10,
    },
    // 8: Down / Recoil B
    {
      bobY: 1,
      breathe: false,
      blink: false,
      frontKneeDx: -3,
      frontKneeDy: 7,
      frontFootDx: -5,
      frontFootY: 44,
      backKneeDx: 3,
      backKneeDy: 7,
      backFootDx: 3,
      backFootY: 45,
      frontElbowDx: 2,
      frontElbowDy: 5,
      frontHandDx: 4,
      frontHandDy: 10,
      backElbowDx: -1,
      backElbowDy: 6,
      backHandDx: -2,
      backHandDy: 11,
    },
    // 9: Passing B (slight rise -1px, front leg swinging through)
    {
      bobY: -1,
      breathe: false,
      blink: false,
      frontKneeDx: 3,
      frontKneeDy: 6,
      frontFootDx: 1,
      frontFootY: 43,
      backKneeDx: 0,
      backKneeDy: 8,
      backFootDx: -1,
      backFootY: 45,
      frontElbowDx: 0,
      frontElbowDy: 6,
      frontHandDx: -1,
      backHandDy: 11,
      frontHandDy: 11,
      backElbowDx: 1,
      backElbowDy: 6,
      backHandDx: 2,
    },
  ];

  walkPoses.forEach((pose, idx) => drawVisitorFrame(4 + idx, pose));

  // Upscale 2x using nearest-neighbor to exact 640x96 (10 frames of 64x96)
  await sharp(buf, { raw: { width: SHEET_W, height: FRAME_H, channels: 4 } })
    .resize(SHEET_W * 2, FRAME_H * 2, { kernel: sharp.kernel.nearest })
    .png({ compressionLevel: 9 })
    .toFile(OUT.visitor);

  console.log(`Built character spritesheet: visitor-sheet.png (${SHEET_W * 2}x${FRAME_H * 2})`);
}

async function main() {
  await ensureDirs();
  await buildEnvironments();
  await processExhibitSprite(SOURCES.arpanet, OUT.arpanet, 224, true);
  await processExhibitSprite(SOURCES.morris, OUT.morris, 178, false);
  await processExhibitSprite(SOURCES.rnp, OUT.rnp, 224, false);
  await buildVisitorSpritesheet();
  console.log('All CYBER ERA Milestone 01 assets processed successfully.');
}

main().catch((err) => {
  console.error('Asset pipeline failed:', err);
  process.exit(1);
});
