import type { Appearance, Direction, SectId } from '../../../shared/types.js';
import { getSect } from '../../../shared/sects.js';

// ============================================================================
// AUTHENTIC 16-BIT SCANLINE PIXEL-ART CHARACTER, WEAPON & LOTUS PEDESTAL ENGINE
// - Native 48x54 art-pixel cells rendered ONLY at strict integer multiples:
//     * In-World & Pixel 360° & Avatar Busts : Exact 2x (1 art px = 2x2 screen px)
//     * Character Creator & Inventory Stage  : Exact 3x (1 art px = 3x3 screen px)
//     * Closeup Face Stage ("Cận mặt")       : Exact 6x (1 art px = 6x6 screen px)
// - Sculpted curved scanline silhouettes (ZERO rectangular Lego boxes!) with
//   unified 1px outer pixel contour (sel-out), soft 1px cast shadow under bangs,
//   expressive Male & Female jewel eyes, 6 distinct hairstyles, 5 robe styles,
//   4 crowns/ornaments, 10 crisp pixel weapons, and 40 frames (4 dirs x 10 poses)!
// ============================================================================

export const HERO_FRAME_W = 48;
export const HERO_FRAME_H = 54;
export const HERO_FOOT_Y = 48;

export type ExtraNpcOrnament = 'elder_beard' | 'demon_horns' | 'straw_hat';

export type WeaponPoseKind = 'upright' | 'diag_fwd' | 'thrust' | 'windup' | 'flat';

export interface HeroFrameHandAnchor {
  wx: number; // native art-pixel X offset from frame center (cx = 24)
  wy: number; // native art-pixel Y offset from foot (footY = 48)
  pose: WeaponPoseKind;
  flipX: boolean;
  behindBody: boolean;
}

const sheetCache = new Map<string, HTMLCanvasElement>();
const weaponSpriteCache = new Map<string, HTMLCanvasElement>();
let lotusPedestalCanvas: HTMLCanvasElement | null = null;

function clamp255(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

export function shadeHexColor(hex: string, amt: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const num = parseInt(clean, 16);
  const r = clamp255(((num >> 16) & 255) + amt);
  const g = clamp255(((num >> 8) & 255) + amt);
  const b = clamp255((num & 255) + amt);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

function isDarkDemonPalette(appearance: Appearance, sectId: SectId): boolean {
  const sect = getSect(sectId);
  if (sect.faction === 'ma') return true;
  const rc = appearance.robeColor.toLowerCase();
  return rc === '#241826' || rc === '#3d1522' || rc === '#2d1424' || rc === '#7f1d1d';
}

function p(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, col: string): void {
  if (w <= 0 || h <= 0) return;
  ctx.fillStyle = col;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/** Draws a centered horizontal scanline array (each entry = pixel width of that row) */
function scanSymmetric(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  widths: number[],
  baseCol: string,
  edgeDarkCol?: string,
  centerLightCol?: string
): void {
  for (let i = 0; i < widths.length; i++) {
    const w = widths[i];
    if (w <= 0) continue;
    const x0 = cx - Math.floor(w / 2);
    const y = topY + i;
    p(ctx, x0, y, w, 1, baseCol);
    if (edgeDarkCol && w >= 6) {
      p(ctx, x0, y, 2, 1, edgeDarkCol);
      p(ctx, x0 + w - 2, y, 2, 1, edgeDarkCol);
    }
    if (centerLightCol && w >= 8) {
      const lw = Math.max(2, Math.floor(w * 0.36));
      p(ctx, cx - Math.floor(lw / 2), y, lw, 1, centerLightCol);
    }
  }
}

/** Pixel Bresenham line for crisp 1px pixel-art blades, staffs & ribbons */
function pxLine(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  col: string,
  thick = 1
): void {
  let ix0 = Math.round(x0);
  let iy0 = Math.round(y0);
  const ix1 = Math.round(x1);
  const iy1 = Math.round(y1);
  const dx = Math.abs(ix1 - ix0);
  const dy = Math.abs(iy1 - iy0);
  const sx = ix0 < ix1 ? 1 : -1;
  const sy = iy0 < iy1 ? 1 : -1;
  let err = dx - dy;
  const off = Math.floor(thick / 2);
  ctx.fillStyle = col;
  for (let step = 0; step < 96; step++) {
    ctx.fillRect(ix0 - off, iy0 - off, thick, thick);
    if (ix0 === ix1 && iy0 === iy1) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      ix0 += sx;
    }
    if (e2 < dx) {
      err += dx;
      iy0 += sy;
    }
  }
}

/**
 * Post-processes a single cell with a unified, razor-sharp 1px dark outer pixel contour!
 * Zero ugly internal black boxes cutting across forehead, waist, or shoulders!
 */
function applyUnifiedPixelOutline(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  w: number,
  h: number,
  outlineRgb: [number, number, number] = [15, 20, 34]
): void {
  const img = ctx.getImageData(ox, oy, w, h);
  const src = new Uint8ClampedArray(img.data);
  const dst = img.data;
  const [or, og, ob] = outlineRgb;

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = (y * w + x) * 4;
      if (src[idx + 3] > 20) continue;
      // 4-connected neighbor check produces clean, classic 16-bit non-bloated 1px pixel contour!
      const up = src[((y - 1) * w + x) * 4 + 3] > 120;
      const dn = src[((y + 1) * w + x) * 4 + 3] > 120;
      const lf = src[(y * w + (x - 1)) * 4 + 3] > 120;
      const rt = src[(y * w + (x + 1)) * 4 + 3] > 120;
      if (up || dn || lf || rt) {
        dst[idx] = or;
        dst[idx + 1] = og;
        dst[idx + 2] = ob;
        dst[idx + 3] = 255;
      }
    }
  }
  ctx.putImageData(img, ox, oy);
}

export function dirToRow(dir: Direction): number {
  return dir === 'down' ? 0 : dir === 'left' ? 1 : dir === 'right' ? 2 : 3;
}

export function resolveHeroFrameCol(
  moving: boolean,
  atkP: number,
  meditating: boolean,
  timeMs: number
): number {
  if (meditating) return 9;
  if (atkP > 0.01) {
    if (atkP < 0.24) return 6; // Windup + Kiếm Chỉ Mudra
    if (atkP < 0.66) return 7; // Dynamic Lunge Cleave
    return 8; // Sweeping Follow-Through
  }
  if (moving) {
    return 2 + (Math.floor(timeMs / 95) % 4); // 4-frame crisp walk stride
  }
  return Math.floor(timeMs / 520) % 2; // 2-frame gentle breathing & ribbon sway
}

export function getHeroHandAnchor(dir: Direction, col: number): HeroFrameHandAnchor {
  if (col === 9) {
    return { wx: 0, wy: -9, pose: 'flat', flipX: false, behindBody: false };
  }
  if (dir === 'down') {
    if (col === 6) return { wx: 10, wy: -22, pose: 'windup', flipX: false, behindBody: false };
    if (col === 7) return { wx: 13, wy: -13, pose: 'thrust', flipX: false, behindBody: false };
    if (col === 8) return { wx: 10, wy: -11, pose: 'diag_fwd', flipX: false, behindBody: false };
    const swing = col === 2 ? -1 : col === 4 ? 1 : 0;
    return { wx: 10, wy: -14 + swing, pose: 'diag_fwd', flipX: false, behindBody: false };
  }
  if (dir === 'up') {
    if (col === 6) return { wx: 10, wy: -22, pose: 'windup', flipX: false, behindBody: true };
    if (col === 7) return { wx: 13, wy: -15, pose: 'thrust', flipX: false, behindBody: true };
    if (col === 8) return { wx: 10, wy: -12, pose: 'diag_fwd', flipX: false, behindBody: true };
    const swing = col === 2 ? 1 : col === 4 ? -1 : 0;
    return { wx: 10, wy: -15 + swing, pose: 'upright', flipX: false, behindBody: true };
  }
  const isLeft = dir === 'left';
  const s = isLeft ? -1 : 1;
  if (col === 6) return { wx: -6 * s, wy: -21, pose: 'windup', flipX: isLeft, behindBody: false };
  if (col === 7) return { wx: 13 * s, wy: -14, pose: 'thrust', flipX: isLeft, behindBody: false };
  if (col === 8) return { wx: 10 * s, wy: -11, pose: 'diag_fwd', flipX: isLeft, behindBody: false };
  const armX = col === 2 ? 3 : col === 4 ? -2 : 1;
  return {
    wx: (6 + armX) * s,
    wy: -14 + (col === 2 ? -1 : 0),
    pose: armX >= 2 ? 'diag_fwd' : 'upright',
    flipX: isLeft,
    behindBody: false,
  };
}

function drawCurvedSleeve(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  side: -1 | 1,
  robeBase: string,
  robeLight: string,
  robeDark: string,
  trimBase: string,
  trimLight: string,
  skinBase: string,
  raised = false
): void {
  // Graceful draping Daoist Tụ Áo wide sleeve (curved shoulder -> flaring cuff + 2x2 pixel hand)
  const rows = raised
    ? [
        [0, 4],
        [1 * side, 5],
        [2 * side, 5],
        [2 * side, 6],
        [2 * side, 6],
        [2 * side, 5],
      ]
    : [
        [0, 3],
        [1 * side, 4],
        [1 * side, 5],
        [2 * side, 5],
        [2 * side, 6],
        [2 * side, 6],
        [2 * side, 6],
        [2 * side, 5],
        [1 * side, 4],
      ];

  for (let r = 0; r < rows.length; r++) {
    const [off, w] = rows[r];
    const x0 = side < 0 ? sx + off - w + 1 : sx + off;
    const y = sy + r;
    const isCuff = r >= rows.length - 2;
    p(ctx, x0, y, w, 1, isCuff ? trimBase : robeBase);
    if (!isCuff && w >= 4) {
      p(ctx, side < 0 ? x0 : x0 + w - 1, y, 1, 1, robeDark);
      p(ctx, side < 0 ? x0 + w - 2 : x0 + 1, y, 2, 1, robeLight);
    } else if (isCuff && w >= 4) {
      p(ctx, x0 + 1, y, w - 2, 1, trimLight);
    }
  }
  const handX = side < 0 ? sx - 4 : sx + 3;
  const handY = sy + (raised ? 2 : rows.length - 3);
  p(ctx, handX, handY, 2, 2, skinBase);
}

function drawFrameCell(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  dir: Direction,
  col: number,
  appearance: Appearance,
  sectId: SectId,
  extraNpc?: ExtraNpcOrnament
): void {
  const sect = getSect(sectId);
  const isMa = isDarkDemonPalette(appearance, sectId) || extraNpc === 'demon_horns';
  const isFemale = appearance.gender === 'nu';

  // Rich 4-tone cel-pixel palettes
  const robeLight = shadeHexColor(appearance.robeColor, 28);
  const robeBase = appearance.robeColor;
  const robeMid = shadeHexColor(appearance.robeColor, -20);
  const robeDark = shadeHexColor(appearance.robeColor, -44);

  const trimLight = shadeHexColor(appearance.trimColor, 34);
  const trimBase = appearance.trimColor;
  const trimDark = shadeHexColor(appearance.trimColor, -32);

  const hairSpec = shadeHexColor(appearance.hairColor, 68);
  const hairHi = shadeHexColor(appearance.hairColor, 36);
  const hairBase = appearance.hairColor;
  const hairDark = shadeHexColor(appearance.hairColor, -28);

  const skinBase = appearance.skinColor;
  const skinShade = shadeHexColor(skinBase, -22);
  const skinDeep = shadeHexColor(skinBase, -42);

  const isWalk = col >= 2 && col <= 5;
  const isAtk = col >= 6 && col <= 8;
  const isMeditate = col === 9;

  const breathLift = col === 1 ? -1 : 0;
  const walkBounce = col === 3 || col === 5 ? -1 : 0;
  const lungeX =
    col === 6
      ? dir === 'left'
        ? 1
        : dir === 'right'
          ? -1
          : 0
      : col === 7
        ? dir === 'left'
          ? -3
          : dir === 'right'
            ? 3
            : 0
        : col === 8
          ? dir === 'left'
            ? -1
            : dir === 'right'
              ? 1
              : 0
          : 0;
  const lungeY = col === 7 ? (dir === 'down' ? 1 : dir === 'up' ? -1 : 0) : 0;

  const cx = ox + 24 + lungeX;
  const footY = oy + HERO_FOOT_Y + lungeY;
  const bodyBounce = breathLift + walkBounce;
  const stridePhase = col === 2 ? 1 : col === 4 ? -1 : 0;
  const sway = col === 1 ? 1 : col === 2 ? 1 : col === 4 ? -1 : col === 7 ? -2 : col === 8 ? 1 : 0;

  const isSide = dir === 'left' || dir === 'right';
  const sideSign: -1 | 1 = dir === 'left' ? -1 : 1;

  const torsoTop = footY - 22 + bodyBounce + (isMeditate ? 4 : 0);
  const headTopY = torsoTop - 14;
  const hStyle = appearance.hairStyle;

  // ==================== 1. FLOWING BACK HAIR & FAIRY PHI-THIÊN SILK RIBBON ====================
  if (dir !== 'up') {
    const hasLongCascade = isFemale || hStyle === 1 || hStyle === 2 || hStyle === 4;
    if (hasLongCascade) {
      const hShift = isSide ? -sideSign * (isWalk ? 2 : col === 7 ? 3 : 1) : sway;
      const widths = isSide ? [10, 11, 12, 12, 11, 10, 9, 8, 6, 4] : [14, 16, 17, 18, 18, 17, 16, 14, 12, 8];
      scanSymmetric(ctx, cx + hShift, headTopY + 9, widths, hairDark, undefined, hairBase);
    } else if (hStyle === 3 && isSide) {
      // Streaming martial high ponytail behind head in side view!
      const px0 = sideSign > 0 ? cx - 12 : cx + 6;
      pxLine(ctx, cx - sideSign * 4, headTopY + 1, px0, headTopY + 4 + Math.abs(stridePhase), hairBase, 3);
      pxLine(ctx, px0, headTopY + 4, px0 - sideSign * 2, headTopY + 9, hairDark, 2);
      p(ctx, cx - sideSign * 5, headTopY + 1, 2, 2, '#ef4444'); // red ponytail tie
    }

    // Floating Phi-Thiên Celestial Silk Ribbon for Fairy Gown (robeStyle === 4 or Female Fairy)
    if ((appearance.robeStyle === 4 || (isFemale && appearance.robeStyle === 0)) && !isSide) {
      // Arching silk halo ribbon behind shoulders + fluttering side streamers
      pxLine(ctx, cx - 11, torsoTop + 2, cx - 8, torsoTop - 3, trimLight, 2);
      pxLine(ctx, cx + 11, torsoTop + 2, cx + 8, torsoTop - 3, trimLight, 2);
      p(ctx, cx - 13 - Math.max(0, sway), torsoTop + 3, 2, 10, trimBase);
      p(ctx, cx + 11 + Math.max(0, -sway), torsoTop + 3, 2, 10, trimBase);
      p(ctx, cx - 13 - Math.max(0, sway), torsoTop + 4, 1, 7, trimLight);
      p(ctx, cx + 12 + Math.max(0, -sway), torsoTop + 4, 1, 7, trimLight);
    }
  }

  // ==================== 2. CURVED CLOUD-BOOTS & WALK/ATTACK STANCE ====================
  if (isMeditate) {
    scanSymmetric(ctx, cx, footY - 6, [18, 22, 22, 20, 16], robeMid, robeDark, robeBase);
    p(ctx, cx - 4, footY - 3, 3, 2, '#1e293b');
    p(ctx, cx + 1, footY - 3, 3, 2, '#1e293b');
  } else if (isSide) {
    const spread = col === 6 ? 3 : col === 7 ? 5 : col === 8 ? 3 : stridePhase * 4;
    const backX = cx - sideSign * Math.abs(spread) - 2;
    const frontX = cx + sideSign * Math.abs(spread) - 2;
    const bLift = isWalk && stridePhase !== 0 ? -1 : 0;
    p(ctx, backX, footY - 4 + bLift, 4, 3, '#1e293b');
    p(ctx, backX, footY - 1 + bLift, 4, 1, '#cbd5e1');
    p(ctx, frontX, footY - 4, 5, 3, '#334155');
    p(ctx, frontX, footY - 1, 5, 1, '#f8fafc');
    p(ctx, frontX + (sideSign > 0 ? 4 : 0), footY - 2, 1, 1, '#f8fafc');
  } else {
    const stance = isAtk ? 5 : 4;
    const lLift = stridePhase === -1 ? -2 : 0;
    const rLift = stridePhase === 1 ? -2 : 0;
    // Left boot
    p(ctx, cx - stance - 2, footY - 4 + lLift, 4, 3, '#273449');
    p(ctx, cx - stance - 2, footY - 1 + lLift, 4, 1, '#f1f5f9');
    // Right boot
    p(ctx, cx + stance - 2, footY - 4 + rLift, 4, 3, '#273449');
    p(ctx, cx + stance - 2, footY - 1 + rLift, 4, 1, '#f1f5f9');
  }

  // ==================== 3. SEAMLESS SCULPTED A-LINE XIANXIA HANFU ROBE & BILLOWING SLEEVES ====================
  if (isSide) {
    // Back arm swinging opposite to stride
    const bArmX = cx - sideSign * stridePhase * 3;
    p(ctx, bArmX - 2, torsoTop + 2, 4, 8, robeDark);
    p(ctx, bArmX - 2, torsoTop + 9, 4, 2, trimDark);

    // Sculpted side-profile Hanfu silhouette (sloped shoulder -> cinched waist -> flaring pleated hem!)
    const sideWidths = [8, 10, 11, 11, 10, 10, 10, 11, 12, 13, 14, 15, 16, 16, 17, 17, 16, 14];
    for (let r = 0; r < sideWidths.length; r++) {
      const w = sideWidths[r];
      const shift = r >= 9 && col === 7 ? -sideSign * 1 : 0;
      const x0 = cx - Math.floor(w / 2) + shift;
      const y = torsoTop + r;
      const isHem = r >= sideWidths.length - 2;
      p(ctx, x0, y, w, 1, isHem ? trimBase : robeBase);
      if (!isHem) {
        p(ctx, sideSign > 0 ? x0 : x0 + w - 3, y, 3, 1, robeDark);
        p(ctx, sideSign > 0 ? x0 + w - 3 : x0, y, 3, 1, robeLight);
        if (r >= 8 && r % 2 === 0) p(ctx, cx + shift, y, 1, 1, robeMid);
      }
    }
    // Side collar & golden waist sash + trailing silk ribbon
    p(ctx, cx + sideSign * 2, torsoTop + 1, 2, 5, trimBase);
    p(ctx, cx - 5, torsoTop + 6, 10, 2, '#b45309');
    p(ctx, cx - 4, torsoTop + 6, 8, 1, '#facc15');
    p(ctx, cx + sideSign * 2, torsoTop + 6, 2, 2, isMa ? '#ef4444' : '#2dd4bf');

    const trailW = isWalk ? 5 : col === 7 ? 7 : 3;
    const trailX = sideSign > 0 ? cx - 5 - trailW : cx + 5;
    p(ctx, trailX, torsoTop + 7, trailW, 2, trimBase);
    p(ctx, trailX + 1, torsoTop + 7, Math.max(1, trailW - 2), 1, trimLight);

    // Front billowing Daoist sleeve
    const fArmOff = col === 6 ? -sideSign * 4 : col === 7 ? sideSign * 4 : sideSign * stridePhase * 3;
    drawCurvedSleeve(
      ctx,
      cx + fArmOff,
      torsoTop + 2,
      sideSign,
      robeBase,
      robeLight,
      robeDark,
      trimBase,
      trimLight,
      skinBase,
      col === 6 || col === 7
    );
  } else {
    // FRONT (`down`) OR BACK (`up`) SEAMLESS TAPERED XIANXIA ROBE!
    const lArmY = torsoTop + 1 + (isWalk ? stridePhase : 0);
    const rArmY = torsoTop + 1 - (isWalk ? stridePhase : 0);

    // Left & Right Curved Draping Tụ Áo Sleeves
    if (!isMeditate) {
      drawCurvedSleeve(ctx, cx - 6, lArmY, -1, robeBase, robeLight, robeDark, trimBase, trimLight, skinBase, col === 6);
      drawCurvedSleeve(ctx, cx + 6, rArmY, 1, robeBase, robeLight, robeDark, trimBase, trimLight, skinBase, col === 6 || col === 7);
    } else {
      drawCurvedSleeve(ctx, cx - 6, torsoTop + 2, -1, robeBase, robeLight, robeDark, trimBase, trimLight, skinBase, true);
      drawCurvedSleeve(ctx, cx + 6, torsoTop + 2, 1, robeBase, robeLight, robeDark, trimBase, trimLight, skinBase, true);
    }

    // Seamless Tapered Shoulders -> Cinched Waist -> Flaring Pleated Hanfu Skirt!
    const torsoAndSkirt = isMeditate
      ? [10, 12, 13, 13, 12, 11, 12, 14, 16, 18]
      : isFemale
        ? [10, 12, 13, 13, 12, 10, 10, 12, 14, 15, 16, 17, 18, 19, 20, 20, 19, 16]
        : [11, 13, 14, 14, 13, 12, 12, 13, 14, 15, 16, 17, 18, 18, 19, 19, 18, 16];

    for (let r = 0; r < torsoAndSkirt.length; r++) {
      const w = torsoAndSkirt[r];
      const twist = r >= 8 ? stridePhase : 0;
      const x0 = cx - Math.floor(w / 2) + twist;
      const y = torsoTop + r;
      const isHem = !isMeditate && r >= torsoAndSkirt.length - 2;
      p(ctx, x0, y, w, 1, isHem ? trimBase : robeBase);
      if (!isHem) {
        p(ctx, x0, y, 2, 1, robeDark);
        p(ctx, x0 + w - 2, y, 2, 1, robeDark);
        if (r >= 8) {
          // Crisp vertical Hanfu skirt pleats
          p(ctx, cx - 4 + twist, y, 1, 1, robeMid);
          p(ctx, cx + 3 + twist, y, 1, 1, robeMid);
          p(ctx, cx - 2 + twist, y, 4, 1, robeLight);
        } else {
          p(ctx, cx - 3, y, 6, 1, robeLight);
        }
      } else if (r === torsoAndSkirt.length - 2) {
        p(ctx, x0 + 2, y, w - 4, 1, trimLight);
      }
    }

    // Optional Golden/Obsidian Shoulder Pauldrons for Armor / Martial / Ma styles (robeStyle 1, 2, 3)
    if (appearance.robeStyle === 1 || appearance.robeStyle === 2 || appearance.robeStyle === 3 || isMa) {
      const pCol = isMa ? '#991b1b' : trimDark;
      p(ctx, cx - 8, torsoTop, 3, 2, pCol);
      p(ctx, cx - 8, torsoTop, 2, 1, '#facc15');
      p(ctx, cx + 5, torsoTop, 3, 2, pCol);
      p(ctx, cx + 6, torsoTop, 2, 1, '#facc15');
    }

    if (dir === 'down') {
      // Bare neck V + Snow-white inner collar + Crisp Diagonal Giao Lĩnh Cross-Collar V-Lapels!
      p(ctx, cx - 2, torsoTop - 1, 4, 2, skinShade);
      p(ctx, cx - 1, torsoTop, 2, 2, '#ffffff');
      pxLine(ctx, cx - 4, torsoTop, cx, torsoTop + 5, trimBase, 2);
      pxLine(ctx, cx + 3, torsoTop, cx, torsoTop + 5, trimBase, 2);
      pxLine(ctx, cx - 3, torsoTop, cx, torsoTop + 4, trimLight, 1);

      // Central hanging embroidered brocade apron placket & jade pendant!
      if (!isMeditate) {
        p(ctx, cx - 2, torsoTop + 8, 4, 8, trimBase);
        p(ctx, cx - 1, torsoTop + 8, 2, 7, trimLight);
        p(ctx, cx - 1, torsoTop + 14, 2, 2, '#facc15');
      }

      // Two-finger Kiếm Chỉ Sword Mudra at chest during Attack Windup!
      if (col === 6) {
        p(ctx, cx - 4, torsoTop + 3, 3, 3, skinBase);
        p(ctx, cx - 3, torsoTop + 1, 1, 2, skinBase);
        p(ctx, cx - 3, torsoTop - 1, 2, 2, sect.accentColor);
      }
    } else {
      // Back collar & hanging twin sash ribbons
      p(ctx, cx - 4, torsoTop, 8, 2, trimBase);
      if (!isMeditate) {
        p(ctx, cx - 3 + sway, torsoTop + 8, 2, 7, trimLight);
        p(ctx, cx + 1 + sway, torsoTop + 8, 2, 7, trimBase);
      }
    }

    // Cinched Golden-Jade Waist Girdle
    const waistW = isFemale ? 10 : 12;
    p(ctx, cx - waistW / 2, torsoTop + 6, waistW, 2, '#92400e');
    p(ctx, cx - waistW / 2 + 1, torsoTop + 6, waistW - 2, 1, '#facc15');
    p(ctx, cx - 1, torsoTop + 6, 2, 2, isMa ? '#ef4444' : '#2dd4bf');
  }

  // ==================== 4. SCULPTED 16-BIT CHIBI-HERO HEAD & EXPRESSIVE PIXEL FACES ====================
  // Plump, adorable/heroic 16x13 curved scanline head (NO black box across forehead!)
  const headScan = isFemale
    ? [8, 12, 14, 16, 16, 16, 16, 16, 16, 15, 13, 10, 6]
    : [10, 13, 15, 16, 16, 16, 16, 16, 16, 16, 14, 11, 7];

  for (let ry = 0; ry < headScan.length; ry++) {
    const rw = headScan[ry];
    const rx = cx - Math.floor(rw / 2);
    const y = headTopY + ry;
    const colFill = ry >= headScan.length - 2 ? skinShade : skinBase;
    p(ctx, rx, y, rw, 1, colFill);
    if (ry >= 4 && ry <= 10) {
      p(ctx, rx, y, 1, 1, skinShade);
      p(ctx, rx + rw - 1, y, 1, 1, skinShade);
    }
  }

  if (dir === 'up') {
    // Full rounded back-of-head sculpted hair + glossy highlight arc + cascading back tresses!
    const backSkull = [10, 14, 16, 18, 18, 18, 18, 18, 18, 17, 16, 14, 12];
    scanSymmetric(ctx, cx, headTopY - 1, backSkull, hairBase, hairDark);
    // Glossy anime-pixel crown highlight arc
    p(ctx, cx - 5, headTopY + 2, 3, 1, hairHi);
    p(ctx, cx - 2, headTopY + 3, 4, 1, hairSpec);
    p(ctx, cx + 2, headTopY + 2, 3, 1, hairHi);

    const tailRows =
      hStyle === 2 || isFemale
        ? [14, 14, 13, 13, 12, 12, 10, 8, 6]
        : hStyle === 1 || hStyle === 3
          ? [10, 9, 8, 7, 6, 4]
          : [10, 8, 6];
    scanSymmetric(ctx, cx + sway, headTopY + 11, tailRows, hairBase, hairDark, hairHi);
  } else if (isSide) {
    // Expressive Side-Profile Jewel Eye, Brow, Blush & Sculpted Side Hair!
    const eyeX = sideSign > 0 ? cx + 3 : cx - 6;
    p(ctx, eyeX, headTopY + 5, 3, 1, hairDark);
    if (isMeditate) {
      p(ctx, eyeX, headTopY + 8, 3, 1, '#1e293b');
    } else {
      p(ctx, eyeX, headTopY + 6, 3, 3, '#0f172a');
      p(ctx, eyeX + (sideSign > 0 ? 1 : 0), headTopY + 7, 2, 2, appearance.eyeColor);
      p(ctx, eyeX + (sideSign > 0 ? 1 : 0), headTopY + 8, 2, 1, shadeHexColor(appearance.eyeColor, 55));
      p(ctx, eyeX + (sideSign > 0 ? 2 : 0), headTopY + 6, 1, 1, '#ffffff');
    }
    if (isFemale) {
      p(ctx, eyeX + (sideSign > 0 ? -1 : 2), headTopY + 9, 2, 1, '#f472b6');
    }

    // Natural rounded hair cap hugging skull (NO balloon forehead!)
    const capRows = [10, 14, 17, 18, 18];
    scanSymmetric(ctx, cx, headTopY - 2, capRows, hairBase, hairDark);
    p(ctx, cx - 4, headTopY, 8, 1, hairHi);

    // Back-of-skull hair + tapered cheek side-lock
    const backX = sideSign > 0 ? cx - 9 : cx + 2;
    for (let r = 0; r < 10; r++) {
      const w = r < 7 ? 7 : 10 - r + 2;
      p(ctx, sideSign > 0 ? backX : backX + (7 - w), headTopY + 2 + r, w, 1, r >= 7 ? hairDark : hairBase);
    }
    // Swept front bangs & temple lock
    p(ctx, cx + sideSign * 4, headTopY + 2, 3, 2, hairBase);
    p(ctx, cx + sideSign * 5, headTopY + 4, 2, 1, hairBase);
    p(ctx, cx - 1, headTopY + 3, 2, 7, hairBase);
    p(ctx, cx - 1, headTopY + 10, 1, 2, hairDark);
  } else {
    // FRONT VIEW (`down`) ADORABLE / HEROIC SYMMETRIC 16-BIT PIXEL FACE!
    // Soft 1px forehead cast shadow right below bangs so hair sits naturally on skin
    p(ctx, cx - 6, headTopY + 3, 12, 1, skinShade);

    const browCol = extraNpc === 'elder_beard' ? '#f8fafc' : hairDark;
    if (isFemale) {
      // Soft delicate arched female brows
      p(ctx, cx - 6, headTopY + 5, 3, 1, browCol);
      p(ctx, cx + 3, headTopY + 5, 3, 1, browCol);
    } else if (isAtk) {
      // Fierce angled sword-brows during attack!
      p(ctx, cx - 6, headTopY + 4, 2, 1, browCol);
      p(ctx, cx - 4, headTopY + 5, 2, 1, browCol);
      p(ctx, cx + 4, headTopY + 4, 2, 1, browCol);
      p(ctx, cx + 2, headTopY + 5, 2, 1, browCol);
    } else {
      // Heroic Kiếm Mi male sword-brows
      p(ctx, cx - 6, headTopY + 5, 4, 1, browCol);
      p(ctx, cx + 2, headTopY + 5, 4, 1, browCol);
    }

    if (isMeditate) {
      p(ctx, cx - 6, headTopY + 8, 3, 1, '#0f172a');
      p(ctx, cx + 3, headTopY + 8, 3, 1, '#0f172a');
    } else {
      // Sparkling 3x3 (Nam) or 3x4 (Nữ) Multi-Tone Anime-Pixel Jewel Eyes!
      const eyeH = isFemale ? 4 : 3;
      const eyeLight = shadeHexColor(appearance.eyeColor, 62);
      for (const side of [-1, 1]) {
        const ex = side < 0 ? cx - 6 : cx + 3;
        p(ctx, ex, headTopY + 6, 3, eyeH, '#0f172a'); // crisp dark upper lash & pupil frame
        if (isFemale) {
          // Cute 1px outer eyelash wing!
          p(ctx, side < 0 ? ex - 1 : ex + 3, headTopY + 6, 1, 1, '#0f172a');
        }
        p(ctx, ex, headTopY + 7, 3, eyeH - 1, appearance.eyeColor);
        p(ctx, ex + 1, headTopY + 6 + eyeH - 1, 2, 1, eyeLight); // glowing lower iris crescent
        p(ctx, ex, headTopY + 6, 1, 1, '#ffffff'); // pure white upper-left starlight catchlight!
      }
    }

    // Cheek blush, mouth & forehead Huadian mark
    if (isFemale) {
      p(ctx, cx - 7, headTopY + 10, 2, 1, '#f472b6');
      p(ctx, cx + 5, headTopY + 10, 2, 1, '#f472b6');
      p(ctx, cx - 1, headTopY + 11, 2, 1, '#fb7185'); // delicate rose lips
      if (isMa || appearance.crownStyle === 3 || appearance.crownStyle === 2) {
        p(ctx, cx - 1, headTopY + 4, 2, 1, isMa ? '#ef4444' : '#ec4899'); // Hoa Điền / Ma Ấn
      }
    } else {
      p(ctx, cx - 1, headTopY + 11, 2, 1, col === 7 ? '#0f172a' : skinDeep);
      if (isMa) {
        p(ctx, cx, headTopY + 4, 1, 2, '#ef4444'); // Crimson Ma Ấn flame mark on forehead
      }
    }

    // ==================== 5. SIX SCULPTED ORGANIC PIXEL HAIRSTYLES (0..5) ====================
    // Rounded natural upper hair dome (only 2px above headTopY -> ZERO Megamind balloon!)
    scanSymmetric(ctx, cx, headTopY - 2, [10, 14, 17, 18], hairBase, hairDark);
    // Glossy anime-pixel highlight arc
    p(ctx, cx - 5, headTopY - 1, 3, 1, hairHi);
    p(ctx, cx - 2, headTopY, 4, 1, hairSpec);
    p(ctx, cx + 2, headTopY - 1, 3, 1, hairHi);

    if (hStyle === 5) {
      // Style 5 (Song Búi — Lãnh Nguyệt Băng Cơ / Linh Nhi Thanh Tú): Neat Hime Bangs + Tapered Cheek Locks!
      p(ctx, cx - 6, headTopY + 2, 12, 2, hairBase);
      p(ctx, cx - 5, headTopY + 2, 3, 1, hairHi);
      p(ctx, cx + 2, headTopY + 2, 3, 1, hairHi);
      // Tapered hime side-locks framing cheeks (3px -> 2px -> 1px)
      for (const s of [-1, 1]) {
        const lx = s < 0 ? cx - 9 : cx + 7;
        p(ctx, lx, headTopY + 1, 2, 8, hairBase);
        p(ctx, s < 0 ? lx : lx + 1, headTopY + 9, 2, 2, hairBase);
        p(ctx, s < 0 ? lx + 1 : lx, headTopY + 11, 1, 2, hairDark);
      }
    } else if (hStyle === 4) {
      // Style 4 (Tiên Nữ — Đào Hoa Tiên Tử / Chu Sa Yêu Cơ): Graceful Swan-Parted Fairy Bangs + Long Tresses!
      p(ctx, cx - 7, headTopY + 2, 5, 1, hairBase);
      p(ctx, cx + 2, headTopY + 2, 5, 1, hairBase);
      p(ctx, cx - 7, headTopY + 3, 3, 1, hairBase);
      p(ctx, cx + 4, headTopY + 3, 3, 1, hairBase);
      for (const s of [-1, 1]) {
        const lx = s < 0 ? cx - 9 : cx + 7;
        p(ctx, lx, headTopY + 1, 2, 9, hairBase);
        p(ctx, lx, headTopY + 10, 2, 3, hairDark);
        p(ctx, s < 0 ? lx + 1 : lx, headTopY + 13, 1, 2, hairDark);
      }
    } else if (hStyle === 3) {
      // Style 3 (Hiệp Khách — Lãnh Tuấn Hiệp Khách): Dynamic Spiky Martial Bangs!
      p(ctx, cx - 7, headTopY + 2, 14, 1, hairBase);
      p(ctx, cx - 7, headTopY + 3, 2, 2, hairBase);
      p(ctx, cx - 3, headTopY + 3, 2, 2, hairBase);
      p(ctx, cx + 1, headTopY + 3, 2, 1, hairBase);
      p(ctx, cx + 5, headTopY + 3, 2, 2, hairBase);
      p(ctx, cx - 9, headTopY + 1, 2, 8, hairBase);
      p(ctx, cx + 7, headTopY + 1, 2, 8, hairBase);
    } else if (hStyle === 2) {
      // Style 2 (Xõa Dài — Bạch Phát Ma Quân): Flowing Center-Parted Long Mane!
      p(ctx, cx - 7, headTopY + 2, 6, 1, hairBase);
      p(ctx, cx + 1, headTopY + 2, 6, 1, hairBase);
      p(ctx, cx - 7, headTopY + 3, 4, 1, hairBase);
      p(ctx, cx + 3, headTopY + 3, 4, 1, hairBase);
      for (const s of [-1, 1]) {
        const lx = s < 0 ? cx - 9 : cx + 7;
        p(ctx, lx, headTopY + 1, 2, 11, hairBase);
        p(ctx, s < 0 ? lx + 1 : lx, headTopY + 12, 1, 3, hairHi);
      }
    } else {
      // Styles 0 & 1 (Búi Đạo / Nửa Đầu — Thanh Vân Kiếm Tiên / Thư Sinh Ngọc Diện): Parted Sword-Immortal Bangs!
      p(ctx, cx - 7, headTopY + 2, 6, 1, hairBase);
      p(ctx, cx + 1, headTopY + 2, 6, 1, hairBase);
      p(ctx, cx - 7, headTopY + 3, 3, 1, hairBase);
      p(ctx, cx - 1, headTopY + 3, 2, 1, hairBase);
      p(ctx, cx + 4, headTopY + 3, 3, 1, hairBase);
      for (const s of [-1, 1]) {
        const lx = s < 0 ? cx - 9 : cx + 7;
        p(ctx, lx, headTopY + 1, 2, 8, hairBase);
        p(ctx, s < 0 ? lx + 1 : lx, headTopY + 9, 1, 2, hairDark);
      }
    }
  }

  // ==================== 6. SCULPTED TOPKNOTS, TWIN BUNS, FLORAL PINS & CROWNS ====================
  if (extraNpc === 'straw_hat') {
    scanSymmetric(ctx, cx, headTopY - 6, [4, 8, 14, 20, 26], '#ca8a04', '#92400e', '#fde047');
  } else if (hStyle === 5) {
    // Plump Round Twin Fairy Buns (Song Hoàn髻) + Silk Ribbon Tassels!
    for (const s of [-1, 1]) {
      const bx = cx + s * 8;
      scanSymmetric(ctx, bx, headTopY - 4, [3, 5, 5, 3], hairBase, hairDark, hairHi);
      p(ctx, bx - 1, headTopY, 2, 2, trimBase);
    }
  } else if (hStyle === 4) {
    // Graceful Cloud-Loop Fairy Updo (Phi Tiên髻) + Blossom Gold Pin!
    scanSymmetric(ctx, cx, headTopY - 5, [6, 10, 8], hairBase, hairDark, hairHi);
    p(ctx, cx - 5, headTopY - 3, 2, 2, '#f472b6');
    p(ctx, cx - 4, headTopY - 3, 1, 1, '#fef08a');
    p(ctx, cx + 3, headTopY - 3, 3, 1, '#facc15');
  } else if (hStyle === 3) {
    // High Martial Ponytail Crown Tie with Red Silk Band!
    scanSymmetric(ctx, cx, headTopY - 6, [4, 6, 6, 4], hairBase, hairDark, hairHi);
    p(ctx, cx - 2, headTopY - 3, 4, 1, '#ef4444');
  } else if (hStyle !== 2) {
    // Classic Sculpted Daoist Topknot
    scanSymmetric(ctx, cx, headTopY - 5, [4, 6, 6], hairBase, hairDark, hairHi);
  }

  // Crowns & Headpieces (0 = None, 1 = Ngọc Quán / Tiara, 2 = Kim Phượng Quán, 3 = Ma Giác OR Tiên Hoa!)
  if (extraNpc !== 'straw_hat') {
    if (appearance.crownStyle === 1) {
      if (isFemale) {
        // Silver-Jade Lotus Fairy Diadem
        p(ctx, cx - 4, headTopY - 3, 8, 2, '#e2e8f0');
        p(ctx, cx - 1, headTopY - 4, 2, 2, '#2dd4bf');
      } else {
        // Golden-Jade Daoist Guan
        p(ctx, cx - 3, headTopY - 5, 6, 3, '#d97706');
        p(ctx, cx - 2, headTopY - 5, 4, 2, '#facc15');
        p(ctx, cx - 1, headTopY - 4, 2, 2, '#2dd4bf');
      }
    } else if (appearance.crownStyle === 2) {
      // Winged Golden Phoenix Sovereign Crown with Ruby Center!
      p(ctx, cx - 5, headTopY - 3, 10, 2, '#d97706');
      p(ctx, cx - 6, headTopY - 4, 2, 2, '#fde047');
      p(ctx, cx + 4, headTopY - 4, 2, 2, '#fde047');
      p(ctx, cx - 2, headTopY - 5, 4, 3, '#fde047');
      p(ctx, cx - 1, headTopY - 4, 2, 2, '#ef4444');
    } else if (appearance.crownStyle === 3 || extraNpc === 'demon_horns') {
      if (isMa) {
        // Curved Ruby-Gold Demon Horns (ONLY for Ma Đạo / Chu Sa Ma!)
        p(ctx, cx - 7, headTopY - 5, 2, 4, '#dc2626');
        p(ctx, cx - 8, headTopY - 7, 2, 2, '#fca5a5');
        p(ctx, cx + 5, headTopY - 5, 2, 4, '#dc2626');
        p(ctx, cx + 6, headTopY - 7, 2, 2, '#fca5a5');
      } else {
        // Delicate Blossom / Ice-Crystal Hairpins for Đào Hoa Tiên Tử & Lãnh Nguyệt Băng Cơ!
        p(ctx, cx - 6, headTopY - 3, 3, 2, trimLight);
        p(ctx, cx - 5, headTopY - 3, 1, 1, '#fef08a');
        p(ctx, cx + 3, headTopY - 3, 3, 2, trimLight);
        p(ctx, cx + 4, headTopY - 3, 1, 1, '#fef08a');
      }
    }
  }

  if (extraNpc === 'elder_beard' && dir !== 'up') {
    scanSymmetric(ctx, cx, headTopY + 10, [8, 8, 6, 6, 4, 2], '#f8fafc', '#cbd5e1', '#ffffff');
  }

  // ==================== 7. UNIFIED 1PX DARK OUTER SILHOUETTE PIXEL CONTOUR ====================
  applyUnifiedPixelOutline(ctx, ox, oy, HERO_FRAME_W, HERO_FRAME_H);
}

export function getHeroPixelSheet(
  appearance: Appearance,
  sectId: SectId,
  extraNpc?: ExtraNpcOrnament
): HTMLCanvasElement {
  const sect = getSect(sectId);
  const key = [
    appearance.gender,
    appearance.skinColor,
    appearance.hairStyle,
    appearance.hairColor,
    appearance.robeStyle,
    appearance.robeColor,
    appearance.trimColor,
    appearance.eyeColor,
    appearance.crownStyle,
    sect.faction,
    extraNpc ?? '',
  ].join('|');

  const existing = sheetCache.get(key);
  if (existing) return existing;

  if (sheetCache.size > 72) {
    const first = sheetCache.keys().next().value;
    if (first) sheetCache.delete(first);
  }

  const canvas = document.createElement('canvas');
  canvas.width = HERO_FRAME_W * 10;
  canvas.height = HERO_FRAME_H * 4;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingEnabled = false;

  const dirs: Direction[] = ['down', 'left', 'right', 'up'];
  for (let r = 0; r < dirs.length; r++) {
    for (let c = 0; c < 10; c++) {
      drawFrameCell(ctx, c * HERO_FRAME_W, r * HERO_FRAME_H, dirs[r], c, appearance, sectId, extraNpc);
    }
  }

  sheetCache.set(key, canvas);
  return canvas;
}

// ============================================================================
// HAND-PIXELATED 16-BIT SECT WEAPONS (32x32 NATIVE ART PIXELS, ZERO ROTATION BLUR!)
// Drawn cleanly on the integer pixel grid with unified 1px dark outer contour!
// ============================================================================
export function getPixelWeaponCanvas(sectId: SectId, pose: WeaponPoseKind): HTMLCanvasElement {
  const key = `${sectId}_${pose}`;
  const hit = weaponSpriteCache.get(key);
  if (hit) return hit;

  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 32;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingEnabled = false;

  // Grip pivot sits at (16, 20) inside the 32x32 art-pixel canvas
  const gx = 16;
  const gy = 20;
  const [dx, dy]: [number, number] =
    pose === 'upright'
      ? [0, -1]
      : pose === 'windup'
        ? [-0.7, -0.7]
        : pose === 'thrust'
          ? [0.95, 0.25]
          : pose === 'flat'
            ? [1, 0]
            : [0.68, -0.72]; // diag_fwd

  const tx = Math.round(gx + dx * 15);
  const ty = Math.round(gy + dy * 15);
  const hx = Math.round(gx - dx * 4);
  const hy = Math.round(gy - dy * 4);
  const pxPerp = -dy;
  const pyPerp = dx;

  switch (sectId) {
    case 'kiem': {
      // Jade-Azure Immortal Sword with gold crossguard & pure white blade spine
      pxLine(ctx, gx, gy, tx, ty, '#0284c7', 2);
      pxLine(ctx, gx, gy, tx, ty, '#7dd3fc', 1);
      p(ctx, tx, ty, 1, 1, '#ffffff');
      pxLine(ctx, gx - pxPerp * 3, gy - pyPerp * 3, gx + pxPerp * 3, gy + pyPerp * 3, '#facc15', 2);
      pxLine(ctx, gx, gy, hx, hy, '#78350f', 1);
      p(ctx, hx, hy, 2, 2, '#fde047');
      break;
    }
    case 'dao': {
      // Heavy Blazing Flame Broad-Saber
      pxLine(ctx, gx, gy, tx, ty, '#dc2626', 3);
      pxLine(ctx, gx + pxPerp, gy + pyPerp, tx, ty, '#fb923c', 2);
      pxLine(ctx, gx + pxPerp, gy + pyPerp, tx, ty, '#fef08a', 1);
      pxLine(ctx, gx - pxPerp * 3, gy - pyPerp * 3, gx + pxPerp * 3, gy + pyPerp * 3, '#f59e0b', 2);
      pxLine(ctx, gx, gy, hx, hy, '#7c2d12', 2);
      p(ctx, hx, hy, 2, 2, '#ef4444');
      break;
    }
    case 'truong': {
      // Frost-Lotus Spirit Staff with glowing crystal orb head
      pxLine(ctx, hx, hy, tx, ty, '#1d4ed8', 2);
      p(ctx, tx - 2, ty - 2, 5, 5, '#38bdf8');
      p(ctx, tx - 1, ty - 1, 3, 3, '#e0f2fe');
      p(ctx, tx, ty, 1, 1, '#ffffff');
      break;
    }
    case 'quyen': {
      // Golden Dragon Gauntlet Fist
      p(ctx, gx - 2, gy - 3, 6, 6, '#d97706');
      p(ctx, gx - 1, gy - 2, 4, 4, '#facc15');
      p(ctx, gx, gy - 2, 2, 2, '#fef08a');
      break;
    }
    case 'cung': {
      // Curved Emerald Spirit Bow
      const bx1 = Math.round(gx + pxPerp * 7 + dx * 2);
      const by1 = Math.round(gy + pyPerp * 7 + dy * 2);
      const bx2 = Math.round(gx - pxPerp * 7 + dx * 2);
      const by2 = Math.round(gy - pyPerp * 7 + dy * 2);
      const midX = Math.round(gx + dx * 6);
      const midY = Math.round(gy + dy * 6);
      pxLine(ctx, bx1, by1, bx2, by2, '#dcfce7', 1);
      pxLine(ctx, bx1, by1, midX, midY, '#16a34a', 2);
      pxLine(ctx, bx2, by2, midX, midY, '#22c55e', 2);
      p(ctx, midX, midY, 2, 2, '#fde047');
      break;
    }
    case 'phien': {
      // Unfurled Jade-Blossom Folding War Fan
      for (const spread of [-4, -2, 0, 2, 4]) {
        const fx = Math.round(gx + dx * 8 + pxPerp * spread);
        const fy = Math.round(gy + dy * 8 + pyPerp * spread);
        pxLine(ctx, gx, gy, fx, fy, spread % 4 === 0 ? '#f472b6' : '#2dd4bf', 2);
      }
      p(ctx, gx - 1, gy - 1, 3, 3, '#facc15');
      break;
    }
    case 'but': {
      // Immortal Calligraphy Judge Brush with violet ink tip
      pxLine(ctx, hx, hy, tx - dx * 3, ty - dy * 3, '#4c1d95', 2);
      p(ctx, tx - 2, ty - 2, 4, 4, '#f8fafc');
      p(ctx, tx - 1, ty - 1, 3, 3, '#a855f7');
      break;
    }
    case 'huyet_liem': {
      // Curved Crimson Blood Scythe
      pxLine(ctx, hx, hy, tx, ty, '#450a0a', 2);
      const bladeEndX = Math.round(tx + pxPerp * 8 - dx * 3);
      const bladeEndY = Math.round(ty + pyPerp * 8 - dy * 3);
      pxLine(ctx, tx, ty, bladeEndX, bladeEndY, '#ef4444', 3);
      pxLine(ctx, tx, ty, bladeEndX, bladeEndY, '#fecaca', 1);
      break;
    }
    case 'hon_phien': {
      // Underworld Soul Banner with glowing cyan spirit flame
      pxLine(ctx, hx, hy, tx, ty, '#6b21a8', 2);
      const fx = Math.round(tx + pxPerp * 4 - dx * 3);
      const fy = Math.round(ty + pyPerp * 4 - dy * 3);
      p(ctx, Math.min(tx, fx) - 1, Math.min(ty, fy) - 1, 6, 7, '#7e22ce');
      p(ctx, Math.min(tx, fx), Math.min(ty, fy) + 1, 3, 3, '#22d3ee');
      break;
    }
    case 'doc_cham': {
      // Triple Venom-Jade Needles
      for (const sp of [-3, 0, 3]) {
        pxLine(ctx, gx, gy, Math.round(tx + pxPerp * sp), Math.round(ty + pyPerp * sp), '#a3e635', 1);
      }
      p(ctx, gx - 1, gy - 1, 3, 3, '#c084fc');
      break;
    }
  }

  applyUnifiedPixelOutline(ctx, 0, 0, 32, 32);
  weaponSpriteCache.set(key, c);
  return c;
}

// ============================================================================
// HAND-PIXELATED 16-BIT GOLDEN-JADE LOTUS PEDESTAL (48x18 ART PIXELS -> 3x STAGE!)
// ============================================================================
export function getPixelLotusPedestalCanvas(): HTMLCanvasElement {
  if (lotusPedestalCanvas) return lotusPedestalCanvas;
  const W = 48;
  const H = 18;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingEnabled = false;
  const cx = 24;

  // Lower emerald-jade outer lotus petals
  scanSymmetric(ctx, cx, 9, [42, 44, 42, 38, 32, 22], '#0f766e', '#115e59', '#2dd4bf');
  // Sculpted individual petal tips along wide rim
  for (const pxOff of [-18, -11, -4, 3, 10, 17]) {
    p(ctx, cx + pxOff, 7, 4, 3, '#14b8a6');
    p(ctx, cx + pxOff + 1, 7, 2, 2, '#99f6e4');
  }
  // Upper golden seed-pod throne cushion (where character boots stand cleanly at y = 5!)
  scanSymmetric(ctx, cx, 3, [24, 30, 32, 30, 26], '#d97706', '#92400e', '#fde047');
  p(ctx, cx - 12, 4, 24, 1, '#fef08a');

  applyUnifiedPixelOutline(ctx, 0, 0, W, H);
  lotusPedestalCanvas = c;
  return c;
}

// ==================== PRE-BAKED 3-FRAME 16-BIT PIXEL SLASH CRESCENT WAVE ATLAS ====================
const slashWaveCache = new Map<string, HTMLCanvasElement>();

export function getPixelSlashWaveSheet(primaryCol: string, secondaryCol: string): HTMLCanvasElement {
  const key = `${primaryCol}_${secondaryCol}`;
  const hit = slashWaveCache.get(key);
  if (hit) return hit;

  const W = 44;
  const H = 44;
  const c = document.createElement('canvas');
  c.width = W * 3;
  c.height = H;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const darkRim = shadeHexColor(primaryCol, -85);

  for (let frame = 0; frame < 3; frame++) {
    const ox = frame * W;
    const cx = ox + 16;
    const cy = 22;
    const rOuter = frame === 0 ? 15 : frame === 1 ? 19 : 21;
    const aStart = frame === 0 ? -1.35 : frame === 1 ? -1.15 : -0.65;
    const aEnd = frame === 0 ? 0.35 : frame === 1 ? 1.25 : 1.48;
    const thick = frame === 0 ? 4 : frame === 1 ? 6 : 3;

    for (let dy = -21; dy <= 21; dy++) {
      for (let dx = -15; dx <= 26; dx++) {
        const dist = Math.hypot(dx, dy);
        const ang = Math.atan2(dy, dx);
        if (ang < aStart || ang > aEnd) continue;
        const tNorm = (ang - aStart) / Math.max(0.01, aEnd - aStart);
        const taper = Math.sin(tNorm * Math.PI);
        const localThick = thick * (0.3 + 0.7 * taper);
        if (dist >= rOuter - localThick && dist <= rOuter) {
          const edgeRatio = (dist - (rOuter - localThick)) / Math.max(0.5, localThick);
          ctx.fillStyle =
            edgeRatio > 0.76
              ? '#ffffff'
              : edgeRatio > 0.42
                ? secondaryCol
                : edgeRatio > 0.15
                  ? primaryCol
                  : darkRim;
          ctx.fillRect(cx + dx, cy + dy, 1, 1);
        }
      }
    }

    const sparkOffsets =
      frame === 1
        ? [
            [18, -11],
            [21, 3],
            [14, 15],
            [23, -3],
          ]
        : [
            [16, -13],
            [20, 9],
          ];
    for (let si = 0; si < sparkOffsets.length; si++) {
      const [sx, sy] = sparkOffsets[si];
      p(ctx, cx + sx, cy + sy, 2, 2, si % 2 === 0 ? '#ffffff' : secondaryCol);
    }
  }

  slashWaveCache.set(key, c);
  return c;
}
