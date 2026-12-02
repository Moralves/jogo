import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'public/assets/characters');
const FEMALE_SHEET_PATH = path.join(OUT_DIR, 'visitor-female-sheet.png');

/**
 * Generates a cohesive HD pixel art female visitor spritesheet (10 frames of 64x96, total 640x96).
 * Built on the exact same 32x48 pixel-art grid and 2x nearest-neighbor pipeline as visitor-sheet.png
 * so scale, ground baseline (y=92), outline weight, and museum rim lighting match seamlessly.
 *
 * Frames 0-3: Idle (subtle breathing + blink + hair settle, feet grounded at y=45 -> y=92).
 * Frames 4-9: 6-frame walk cycle (smooth alternating stride, arm swing, and layered hair sway).
 */
async function buildFemaleVisitorSpritesheet() {
  const FRAME_W = 32;
  const FRAME_H = 48;
  const FRAME_COUNT = 10;
  const SHEET_W = FRAME_W * FRAME_COUNT;
  const buf = Buffer.alloc(SHEET_W * FRAME_H * 4, 0);

  const PAL = {
    outline: [11, 16, 22, 255],
    // Espresso-chestnut layered hair with subtle museum rim light
    hairDark: [44, 24, 22, 255],
    hairMid: [78, 45, 38, 255],
    hairLight: [124, 76, 62, 255],
    hairRim: [96, 158, 146, 255],
    // Warm neutral skin tones matching male visitor lighting
    skinLight: [238, 196, 166, 255],
    skinMid: [210, 164, 134, 255],
    skinDark: [164, 118, 94, 255],
    lip: [184, 112, 102, 255],
    eye: [16, 22, 30, 255],
    // Crisp off-white inner mock-neck top
    shirtLight: [212, 222, 228, 255],
    shirtMid: [158, 172, 182, 255],
    // Tailored dark slate technical jacket with subtle amber accent + phosphor badge
    jacketDark: [24, 34, 46, 255],
    jacketMid: [42, 58, 76, 255],
    jacketLight: [66, 90, 114, 255],
    jacketRim: [88, 152, 140, 255],
    amberTrim: [232, 168, 73, 255],
    badgeGreen: [56, 229, 140, 255],
    // Tailored dark trousers & urban sneakers
    pantsDark: [18, 24, 34, 255],
    pantsMid: [32, 42, 56, 255],
    pantsLight: [50, 64, 84, 255],
    shoeDark: [24, 28, 36, 255],
    shoeMid: [48, 56, 70, 255],
    soleLight: [206, 216, 224, 255],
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

  const drawLeg = (f, hipX, hipY, kneeX, kneeY, footX, footY, isBack) => {
    const pantCol = isBack ? PAL.pantsDark : PAL.pantsMid;
    const pantHi = isBack ? PAL.pantsMid : PAL.pantsLight;
    const shoeCol = isBack ? PAL.shoeDark : PAL.shoeMid;

    drawLine(f, hipX, hipY, kneeX, kneeY, 3, pantCol);
    drawLine(f, kneeX, kneeY, footX, footY - 2, 2, pantCol);
    // Crisp highlight along leading leg edge
    drawLine(f, hipX + 2, hipY, kneeX + 2, kneeY, 1, pantHi);
    drawLine(f, kneeX + 1, kneeY, footX + 1, footY - 2, 1, pantHi);

    // Sleek urban boot/sneaker (facing right, baseline sole at footY)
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

    // Subtle amber cuff accent on front sleeve
    if (!isBack) {
      setPx(f, handX, handY - 1, PAL.amberTrim);
    }
    // Hand
    rect(f, handX, handY, 2, 2, hand);
  };

  const drawFemaleFrame = (f, pose) => {
    const bobY = pose.bobY;
    const sway = pose.hairSway ?? 0;
    const hipX = 14;
    const hipY = 29 + bobY;
    const shX = 14;
    const shY = 17 + bobY;
    const torsoTop = 16 + bobY;
    const headTop = 7 + bobY;

    // 0. Back flowing shoulder-length hair layer (behind neck/upper back, matches portrait bob)
    rect(f, 10 + sway, headTop + 3, 4, 9, PAL.hairDark);
    rect(f, 9 + sway, headTop + 6, 2, 7, PAL.hairDark);
    rect(f, 10 + sway, headTop + 5, 2, 7, PAL.hairMid);
    setPx(f, 9 + sway, headTop + 7, PAL.hairRim); // Subtle museum rim light
    setPx(f, 9 + sway, headTop + 8, PAL.hairRim);
    // Clean tapered shoulder-length ends
    rect(f, 10 + sway, headTop + 12, 3, 2, PAL.hairDark);
    setPx(f, 11 + sway, headTop + 12, PAL.hairMid);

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

    // 2. Back leg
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

    // 4. Torso — Tailored slate technical jacket + crisp off-white mock-neck + amber lapel trim + phosphor badge
    const chestExpand = pose.breathe ? 1 : 0;
    // Upper torso
    rect(f, 12, torsoTop, 7 + chestExpand, 6, PAL.jacketMid);
    // Slightly tapered waist + tailored jacket hem
    rect(f, 13, torsoTop + 6, 5 + chestExpand, 3, PAL.jacketMid);
    rect(f, 12, torsoTop + 9, 7 + chestExpand, 4, PAL.jacketMid);
    // Back shadow & front highlight
    rect(f, 11, torsoTop + 1, 2, 11, PAL.jacketDark);
    rect(f, 18 + chestExpand, torsoTop + 1, 1, 5, PAL.jacketLight);
    rect(f, 18 + chestExpand, torsoTop + 9, 1, 3, PAL.jacketLight);
    // Inner off-white mock-neck top down front opening
    rect(f, 17 + chestExpand, torsoTop, 2, 9, PAL.shirtLight);
    rect(f, 16 + chestExpand, torsoTop + 1, 1, 8, PAL.shirtMid);
    // Structured jacket collar + subtle amber trim stripe
    rect(f, 13, torsoTop - 1, 5, 2, PAL.jacketLight);
    rect(f, 12, torsoTop - 1, 1, 2, PAL.jacketRim);
    setPx(f, 16 + chestExpand, torsoTop + 1, PAL.amberTrim);
    setPx(f, 16 + chestExpand, torsoTop + 2, PAL.amberTrim);
    setPx(f, 16 + chestExpand, torsoTop + 8, PAL.amberTrim);
    // Visitor phosphor-green pass clip on chest
    setPx(f, 17 + chestExpand, torsoTop + 4, PAL.badgeGreen);
    setPx(f, 17 + chestExpand, torsoTop + 5, PAL.badgeGreen);

    // 5. Neck & Head (refined profile facing right)
    rect(f, 14, headTop + 7, 3, 2, PAL.skinMid); // Neck
    rect(f, 13, headTop + 2, 6, 6, PAL.skinLight); // Face
    rect(f, 13, headTop + 6, 5, 2, PAL.skinMid); // Soft jaw shading
    setPx(f, 19, headTop + 4, PAL.skinLight); // Delicate nose profile
    setPx(f, 18, headTop + 6, PAL.lip); // Subtle warm lip accent

    // Expressive eye + subtle lash (blinks on idle frame 2)
    if (pose.blink) {
      setPx(f, 17, headTop + 4, PAL.skinDark);
      setPx(f, 18, headTop + 4, PAL.skinDark);
    } else {
      setPx(f, 17, headTop + 3, PAL.eye);
      setPx(f, 17, headTop + 4, PAL.eye);
      setPx(f, 18, headTop + 3, PAL.hairDark); // Subtle lash/brow
    }

    // Layered crown, sweeping side fringe, and side lock framing face
    rect(f, 11, headTop + 1, 8, 2, PAL.hairMid);
    rect(f, 12, headTop, 6, 1, PAL.hairLight);
    setPx(f, 11, headTop + 1, PAL.hairRim); // Crown rim highlight
    setPx(f, 19, headTop + 2, PAL.hairMid); // Soft side-swept fringe
    // Side hair framing ear & cheek down to shoulder
    rect(f, 11, headTop + 2, 3, 6, PAL.hairMid);
    rect(f, 10, headTop + 3, 2, 6, PAL.hairDark);
    setPx(f, 12, headTop + 3, PAL.hairLight); // Warm auburn shine
    setPx(f, 12, headTop + 4, PAL.hairLight);
    rect(f, 12, headTop + 8, 2, 3, PAL.hairMid); // Front shoulder lock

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

    // 7. Crisp 1px dark silhouette outline around character pixels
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

  drawFemaleFrame(0, { ...idleBase, bobY: 0, breathe: false, blink: false, hairSway: 0 });
  drawFemaleFrame(1, { ...idleBase, bobY: 0, breathe: true, blink: false, hairSway: 0 });
  drawFemaleFrame(2, { ...idleBase, bobY: 0, breathe: true, blink: true, hairSway: 0 });
  drawFemaleFrame(3, { ...idleBase, bobY: 0, breathe: false, blink: false, hairSway: 0 });

  // 6-Frame Walk Cycle (4..9) — smooth stride + subtle hair sway
  const walkPoses = [
    {
      bobY: 0,
      breathe: false,
      blink: false,
      hairSway: -1,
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
    {
      bobY: 1,
      breathe: false,
      blink: false,
      hairSway: -1,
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
    {
      bobY: -1,
      breathe: false,
      blink: false,
      hairSway: 0,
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
    {
      bobY: 0,
      breathe: false,
      blink: false,
      hairSway: -1,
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
    {
      bobY: 1,
      breathe: false,
      blink: false,
      hairSway: -1,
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
    {
      bobY: -1,
      breathe: false,
      blink: false,
      hairSway: 0,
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
      frontHandDy: 11,
      backElbowDx: 1,
      backElbowDy: 6,
      backHandDx: 2,
      backHandDy: 11,
    },
  ];

  walkPoses.forEach((pose, idx) => drawFemaleFrame(4 + idx, pose));

  await fs.mkdir(OUT_DIR, { recursive: true });
  await sharp(buf, { raw: { width: SHEET_W, height: FRAME_H, channels: 4 } })
    .resize(SHEET_W * 2, FRAME_H * 2, { kernel: sharp.kernel.nearest })
    .png({ compressionLevel: 9 })
    .toFile(FEMALE_SHEET_PATH);

  console.log(
    `Built female character spritesheet: visitor-female-sheet.png (${SHEET_W * 2}x${FRAME_H * 2})`
  );
}

async function processPortraitIfProvided(srcPath, outFileName) {
  if (!srcPath) return;
  const outPath = path.join(OUT_DIR, outFileName);
  await sharp(srcPath)
    .resize(256, 256, { fit: 'cover', position: 'attention' })
    .png({ compressionLevel: 9 })
    .toFile(outPath);
  console.log(`Processed character portrait: ${outFileName} (256x256)`);
}

async function main() {
  await buildFemaleVisitorSpritesheet();

  const maleSrc = process.env.MALE_PORTRAIT_SRC;
  const femaleSrc = process.env.FEMALE_PORTRAIT_SRC;
  await processPortraitIfProvided(maleSrc, 'portrait-male.png');
  await processPortraitIfProvided(femaleSrc, 'portrait-female.png');
}

main().catch((err) => {
  console.error('Character asset pipeline failed:', err);
  process.exit(1);
});
