import type { Appearance, Direction, ItemRarity, SectId } from '../../../shared/types.js';
import type { NpcDef } from '../../../shared/maps.js';
import { getSect } from '../../../shared/sects.js';
import {
  AUTHENTIC_WEAPONS,
  getChibiPaperDollCanvas,
  getSheetImage,
  getWalkRowSource,
  MODULAR_WALK_OVERLAYS,
  resolveWalkFrame,
  selectPlayerWalkArchetype,
  WALK_CELL_W,
  WALK_SHEET_SPECIALS,
  type WalkArchetype,
} from './authenticSheetAtlas.js';
import { getPixelSlashWaveSheet, getPixelWeaponCanvas, type ExtraNpcOrnament } from './heroPixelSheet.js';

// ============================================================================
// AUTHENTIC SPRITE-SHEET & LAYERED PAPER-DOLL CHARACTER, NPC & WEAPON RENDERER
// - In-World & 360° Walk: Uses genuine 16-frame 4-directional pixel sprites
//   from chibi_world_atlas.png + dynamic HSL robe/hair customization!
// - Tall Showcase ([B]/[C] Inventory): Uses genuine multi-layer Paper-Doll
//   from noble_paperdoll_atlas.png (2-frame breathing)!
// - Bust Portraits (TopHud, Story): Uses genuine 128x184 Chibi Paper-Doll!
// - Weapons, Ngự Kiếm Mounts & Slash Waves: Genuine PNG pixel weapons & mounts!
// ============================================================================

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function drawArticulatedWeapon(
  ctx: CanvasRenderingContext2D,
  sectId: SectId,
  x: number,
  y: number,
  angle: number,
  scale = 1,
  glowIntensity = 0,
  enhanceLevel = 0,
  rarity?: ItemRarity,
  timeMs = 0
): void {
  const sect = getSect(sectId);
  const master = getSheetImage('master');
  const spec = AUTHENTIC_WEAPONS[sectId];

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  // Snap small idle angles to 0° upright so pixel outlines never tear into jagged diagonal noise!
  const cleanAngle = Math.abs(angle) < 0.22 ? 0 : angle;
  ctx.rotate(cleanAngle + (cleanAngle === 0 ? 0 : (spec?.naturalAngleOffset ?? 0)));
  ctx.scale(scale, scale);

  const enhGlowColor =
    enhanceLevel >= 9 || rarity === 'tien'
      ? '#facc15'
      : enhanceLevel >= 6 || rarity === 'thien'
        ? '#c084fc'
        : enhanceLevel >= 3 || rarity === 'dia'
          ? '#38bdf8'
          : sect.accentColor;

  const effectiveGlow = Math.max(
    glowIntensity,
    enhanceLevel >= 3 ? 0.95 + enhanceLevel * 0.08 : rarity === 'thien' || rarity === 'tien' ? 1.15 : 0
  );
  if (effectiveGlow > 0.05) {
    ctx.shadowColor = enhGlowColor;
    ctx.shadowBlur = 8 * effectiveGlow;
  }

  if (master && spec) {
    // Blit genuine 2x HD transparent PNG pixel-art weapon from noble_paperdoll_atlas.png (1024x2024)!
    ctx.imageSmoothingEnabled = false;
    const wScale = sectId === 'quyen' ? 0.3 : sectId === 'phien' || sectId === 'doc_cham' ? 0.27 : 0.24;
    const dw = spec.w * wScale;
    const dh = spec.h * wScale;
    const pxOff = spec.pivotX * wScale;
    const pyOff = spec.pivotY * wScale;
    ctx.drawImage(master, spec.x, spec.y, spec.w, spec.h, -pxOff, -pyOff, dw, dh);
  } else {
    px(ctx, -2, -14, 4, 16, '#0d111d');
    px(ctx, -1, -13, 2, 14, sect.accentColor);
    px(ctx, -4, 1, 8, 2, '#facc15');
  }

  // Rising luminous enhancement sparks along +3..+12 or Thiên/Tiên weapons!
  if (enhanceLevel >= 3 || rarity === 'thien' || rarity === 'tien') {
    ctx.shadowBlur = 0;
    const sparkCount = enhanceLevel >= 9 ? 4 : enhanceLevel >= 6 ? 3 : 2;
    for (let i = 0; i < sparkCount; i++) {
      const spT = (timeMs * 0.0022 + i * 0.37) % 1;
      const sy = 2 - spT * 18;
      const sx = Math.sin(timeMs * 0.008 + i * 2.1) * 3.2;
      ctx.fillStyle = i % 2 === 0 ? '#ffffff' : enhGlowColor;
      ctx.fillRect(Math.round(sx), Math.round(sy), 1.5, 1.5);
    }
  }
  ctx.restore();
}

export interface CharacterRenderOpts {
  scale?: number;
  mounted?: boolean;
  petId?: string;
  attackProgress?: number; // 0..1 smooth 60FPS combat swing & lunge
  buffAtk?: boolean;
  buffDef?: boolean;
  invuln?: boolean;
  realmIndex?: number;
  weaponEnhance?: number;
  weaponRarity?: ItemRarity;
  extraNpc?: ExtraNpcOrnament;
  showFlyingSword?: boolean;
  isDashing?: boolean;
  meditating?: boolean;
  showcase?: boolean;
  chibiBust?: boolean;
  isSelf?: boolean;
  walkArchetypeOverride?: WalkArchetype;
  rawArchetypeColors?: boolean;
}

type WorldMountKind = 'sword' | 'qilin' | 'tiger' | 'fox' | 'crane' | 'lotus';

function resolvePlayerMountKind(sectId: SectId, petId?: string, mountSkin?: Appearance['mountSkin']): WorldMountKind {
  if (mountSkin === 'sword') return 'sword';
  if (mountSkin === 'qilin') return 'qilin';
  if (mountSkin === 'tiger') return 'tiger';
  if (mountSkin === 'crane') return 'crane';
  if (mountSkin === 'lotus') return 'lotus';
  if (sectId === 'kiem') return 'sword';
  if (petId === 'tieu_thanh_long' || sectId === 'dao' || sectId === 'huyet_liem') return 'qilin';
  if (petId === 'han_bang_ky_lan' || sectId === 'truong' || sectId === 'quyen') return 'tiger';
  if (petId === 'thanh_loan' || sectId === 'phien' || sectId === 'cung' || sectId === 'but') return 'crane';
  return 'fox';
}

function drawAuthenticDirectionalMount(
  ctx: CanvasRenderingContext2D,
  mountKind: WorldMountKind,
  dir: Direction,
  moving: boolean,
  timeMs: number,
  mountLift: number,
  accentColor: string
): void {
  const mountsV2 = getSheetImage('mountsV2');
  const showcaseSheet = getSheetImage('mountsWingsShowcase');
  const gyroSheet = getSheetImage('flyingMountsGyro');
  const walkImg = getSheetImage('walk');
  const f4 = moving ? Math.floor(timeMs / 95) % 4 : Math.floor(timeMs / 240) % 4;

  ctx.save();
  ctx.translate(0, 9.5 + mountLift * 0.45);
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = `${accentColor}40`;
  ctx.beginPath();
  ctx.ellipse(0, 2, mountKind === 'sword' ? 19 : 21, 5.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  ctx.imageSmoothingEnabled = false;

  if (mountKind === 'lotus' && showcaseSheet) {
    if (gyroSheet) {
      const gyroCol = Math.floor(timeMs / 110) % 10;
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.drawImage(gyroSheet, gyroCol * 95, 190, 95, 95, -24, -22, 48, 34);
      ctx.restore();
    }
    ctx.drawImage(showcaseSheet, 384, 0, 128, 128, -24, -22, 48, 40);
    ctx.restore();
    return;
  }

  if (mountsV2) {
    if (mountKind === 'sword') {
      if (dir === 'down') {
        ctx.drawImage(mountsV2, 0, 1044, 40, 88, -11, -18, 22, 42);
      } else if (dir === 'up') {
        ctx.drawImage(mountsV2, 40, 1044, 40, 88, -11, -20, 22, 42);
      } else {
        if (dir === 'right') ctx.scale(-1, 1);
        const cells: [number, number, number, number][] = [
          [188, 452, 90, 76],
          [278, 452, 90, 76],
          [368, 452, 90, 76],
          [190, 463, 87, 25],
        ];
        const c = cells[f4 % 3];
        ctx.drawImage(mountsV2, c[0], c[1], c[2], c[3], -25, -23, 50, 42);
      }
      ctx.restore();
      return;
    }

    if (mountKind === 'qilin') {
      if (dir === 'down') {
        ctx.drawImage(mountsV2, 376, 664, 94, 76, -23, -24, 46, 38);
      } else if (dir === 'up') {
        ctx.drawImage(mountsV2, 0, 740, 94, 76, -23, -24, 46, 38);
      } else {
        if (dir === 'right') ctx.scale(-1, 1);
        const cx = f4 * 94;
        ctx.drawImage(mountsV2, cx, 664, 94, 76, -25, -25, 50, 40);
      }
      ctx.restore();
      return;
    }

    if (mountKind === 'tiger') {
      if (dir === 'down') {
        ctx.drawImage(mountsV2, 0, 816, 94, 76, -23, -23, 46, 37);
      } else if (dir === 'up') {
        ctx.drawImage(mountsV2, 94, 816, 94, 76, -23, -23, 46, 37);
      } else {
        if (dir === 'right') ctx.scale(-1, 1);
        const cx = 94 + f4 * 94;
        ctx.drawImage(mountsV2, cx, 740, 94, 76, -25, -23, 50, 38);
      }
      ctx.restore();
      return;
    }

    if (mountKind === 'crane') {
      if (dir === 'down') {
        ctx.drawImage(mountsV2, 200, 968, 100, 76, -27, -24, 54, 40);
      } else if (dir === 'up') {
        ctx.drawImage(mountsV2, 300, 968, 100, 76, -26, -25, 52, 40);
      } else {
        if (dir === 'right') ctx.scale(-1, 1);
        const cells: [number, number][] = [
          [282, 892],
          [382, 892],
          [0, 968],
          [100, 968],
        ];
        const [cx, cy] = cells[f4];
        ctx.drawImage(mountsV2, cx, cy, 100, 76, -27, -26, 54, 41);
      }
      ctx.restore();
      return;
    }

    // Nine-Tailed Spirit Fox (v2)
    if (dir === 'down') {
      ctx.drawImage(mountsV2, 94, 892, 94, 76, -24, -24, 48, 38);
    } else if (dir === 'up') {
      ctx.drawImage(mountsV2, 188, 892, 94, 76, -24, -24, 48, 38);
    } else {
      if (dir === 'right') ctx.scale(-1, 1);
      const cells: [number, number][] = [
        [188, 816],
        [282, 816],
        [376, 816],
        [0, 892],
      ];
      const [cx, cy] = cells[f4];
      ctx.drawImage(mountsV2, cx, cy, 94, 76, -25, -24, 50, 39);
    }
    ctx.restore();
    return;
  }

  if (dir === 'left') ctx.scale(-1, 1);
  if (walkImg) {
    const swordFrame =
      Math.floor(timeMs / 180) % 2 === 0 ? WALK_SHEET_SPECIALS.flying_sword_0 : WALK_SHEET_SPECIALS.flying_sword_1;
    ctx.drawImage(walkImg, swordFrame.x, swordFrame.y, swordFrame.w, swordFrame.h, -19, -15, 38, 30);
  } else {
    px(ctx, -16, -2, 32, 4, '#0284c7');
  }
  ctx.restore();
}

function drawImmortalWingsOrHalo(
  ctx: CanvasRenderingContext2D,
  sectId: SectId,
  realmIndex: number,
  timeMs: number,
  yCenter: number,
  scaleMult = 1,
  wingSkin?: Appearance['wingSkin']
): void {
  if (!wingSkin && realmIndex < 2) return;
  const sect = getSect(sectId);
  const showcase = getSheetImage('mountsWingsShowcase');
  const back128 = getSheetImage('backWings128');
  const strip52 = getSheetImage('paperdollWingsStrip');
  const fashion = getSheetImage('fashionMounts');
  const backCos = getSheetImage('backCosmetics');

  if (wingSkin && showcase) {
    const breathe = 1 + Math.sin(timeMs * 0.0055) * 0.05;
    ctx.save();
    ctx.translate(0, yCenter);
    ctx.scale(scaleMult * breathe, scaleMult);
    ctx.imageSmoothingEnabled = false;
    if (wingSkin === 'sword_wheel') {
      ctx.rotate(Math.sin(timeMs * 0.0025) * 0.12);
      ctx.drawImage(showcase, 384, 128, 128, 128, -25, -22, 50, 44);
    } else if (wingSkin === 'frost') {
      if (back128) ctx.drawImage(back128, 256, 0, 128, 128, -25, -20, 50, 40);
      else ctx.drawImage(showcase, 0, 128, 128, 128, -25, -20, 50, 40);
    } else if (wingSkin === 'demon') {
      ctx.drawImage(showcase, 128, 128, 128, 128, -25, -20, 50, 40);
    } else if (wingSkin === 'jade') {
      ctx.drawImage(showcase, 256, 128, 128, 128, -25, -20, 50, 40);
    } else if (wingSkin === 'phoenix' && back128) {
      ctx.drawImage(back128, 128, 0, 128, 128, -25, -20, 50, 40);
    } else if (wingSkin === 'fox_tail' && back128) {
      ctx.drawImage(back128, 0, 0, 128, 128, -25, -20, 50, 40);
    } else if (strip52) {
      ctx.drawImage(strip52, 0, 0, 54, 52, -22, -16, 44, 34);
    }
    ctx.restore();
    return;
  }

  if (!fashion && !backCos) return;

  const flap = Math.sin(timeMs * 0.0055) * 0.1;
  ctx.save();
  ctx.translate(0, yCenter);
  ctx.scale(scaleMult, scaleMult);
  ctx.imageSmoothingEnabled = false;

  if (sectId === 'kiem' && realmIndex >= 4 && fashion) {
    ctx.save();
    ctx.rotate(Math.sin(timeMs * 0.002) * 0.08);
    ctx.drawImage(fashion, 388, 142, 120, 100, -24, -20, 48, 40);
    ctx.restore();
    ctx.restore();
    return;
  }

  if (sect.faction === 'ma' && fashion) {
    ctx.save();
    ctx.translate(-2, 0);
    ctx.rotate(-flap);
    ctx.drawImage(fashion, 132, 155, 56, 74, -22, -13, 22, 27);
    ctx.restore();
    ctx.save();
    ctx.translate(2, 0);
    ctx.rotate(flap);
    ctx.drawImage(fashion, 196, 155, 56, 74, 0, -13, 22, 27);
    ctx.restore();
  } else if ((sectId === 'dao' || sectId === 'quyen') && backCos) {
    ctx.save();
    ctx.translate(-2, 0);
    ctx.rotate(-flap);
    ctx.drawImage(backCos, 131, 26, 55, 76, -22, -14, 22, 28);
    ctx.restore();
    ctx.save();
    ctx.translate(2, 0);
    ctx.rotate(flap);
    ctx.drawImage(backCos, 198, 26, 55, 76, 0, -14, 22, 28);
    ctx.restore();
  } else if ((sectId === 'cung' || sectId === 'phien' || sectId === 'but') && fashion) {
    const breathe = 1 + Math.sin(timeMs * 0.005) * 0.04;
    ctx.scale(breathe, 1);
    ctx.drawImage(fashion, 260, 147, 120, 90, -23, -16, 46, 33);
  } else if (fashion) {
    ctx.save();
    ctx.translate(-2, 0);
    ctx.rotate(-flap);
    ctx.drawImage(fashion, 4, 141, 55, 101, -21, -16, 21, 34);
    ctx.restore();
    ctx.save();
    ctx.translate(2, 0);
    ctx.rotate(flap);
    ctx.drawImage(fashion, 69, 141, 55, 101, 0, -16, 21, 34);
    ctx.restore();
  }

  ctx.restore();
}

export function renderArticulatedCharacter(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  appearance: Appearance,
  sectId: SectId,
  dir: Direction,
  moving: boolean,
  timeMs: number,
  options?: CharacterRenderOpts
): void {
  const baseScale = options?.scale ?? 1;
  // Exact 2x integer pixel scale in-world (36x42 -> 72x84 crisp 2x2 square pixels!) when baseScale === 1
  const scale = options?.showcase || options?.chibiBust ? baseScale : baseScale * 2;
  const sect = getSect(sectId);
  const atkP = options?.attackProgress ?? 0;

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(scale, scale);

  if (options?.invuln) {
    ctx.globalAlpha = 0.62 + Math.sin(timeMs * 0.045) * 0.28;
  }

  // Crisp stepped pixel ground contact shadow
  if (!options?.chibiBust) {
    ctx.fillStyle = 'rgba(6, 10, 20, 0.5)';
    const sw = options?.showcase ? 56 : options?.mounted ? 28 : 20;
    const sh = options?.showcase ? 12 : 6;
    const syOff = options?.showcase ? 0 : 12;
    ctx.fillRect(-sw / 2, syOff - sh / 2, sw, sh);
    ctx.fillRect(-sw / 2 + 3, syOff - sh / 2 - 1, sw - 6, sh + 2);
  }

  // Crisp 16-bit Jade-Gold Pixel Hero Ring under the player's own Chibi character so they stand out clearly!
  if (options?.isSelf && !options?.showcase && !options?.chibiBust) {
    const pulse = Math.floor(timeMs / 320) % 2 === 0;
    ctx.fillStyle = pulse ? 'rgba(94, 234, 212, 0.72)' : 'rgba(253, 224, 71, 0.68)';
    ctx.fillRect(-11, 8, 22, 1);
    ctx.fillRect(-11, 15, 22, 1);
    ctx.fillRect(-13, 9, 2, 6);
    ctx.fillRect(11, 9, 2, 6);
  }

  // Tọa Thiền Tụ Linh Meridian & Core Aura from cultivation_rituals_v1_atlas.png (384x256)!
  if (options?.meditating && !moving && !options?.chibiBust) {
    const ritualImg = getSheetImage('cultivationRituals');
    if (ritualImg) {
      const pulse = 0.42 + Math.sin(timeMs * 0.004) * 0.16;
      const coreCol = sect.faction === 'ma' || sectId === 'dao' ? 1 : (options?.realmIndex ?? 0) >= 2 ? 0 : 2;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = pulse;
      ctx.drawImage(ritualImg, 0, 0, 128, 128, -19, -31, 38, 38);
      ctx.globalAlpha = pulse * 0.72;
      ctx.drawImage(ritualImg, coreCol * 128, 128, 128, 128, -9, -39 + Math.sin(timeMs * 0.0035) * 1.8, 18, 18);
      ctx.restore();
    }
  }

  // High-Realm ambient spirit ring & orbiting pearls (Trúc Cơ+)
  const rIdx = options?.realmIndex ?? 0;
  if (rIdx >= 2 && !options?.extraNpc && !options?.chibiBust) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const auraCol = sect.faction === 'ma' ? '#f43f5e' : rIdx >= 4 ? '#facc15' : '#2dd4bf';
    ctx.strokeStyle = auraCol;
    ctx.globalAlpha = 0.36 + Math.sin(timeMs * 0.006) * 0.14;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(0, 10, 13.5, 4.8, 0, 0, Math.PI * 2);
    ctx.stroke();
    const orbCount = Math.min(4, rIdx);
    for (let oi = 0; oi < orbCount; oi++) {
      const oa = timeMs * 0.003 + (oi * Math.PI * 2) / orbCount;
      ctx.fillStyle = auraCol;
      ctx.globalAlpha = 0.82;
      ctx.fillRect(Math.cos(oa) * 14 - 1, -6 + Math.sin(oa) * 5.2, 2, 2);
    }
    ctx.restore();
  }

  // Active combat buff rings underfoot
  if (options?.buffDef) {
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.88)';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.ellipse(0, 10, 12.5, 4.8, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (options?.buffAtk) {
    ctx.strokeStyle = sect.accentColor;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.ellipse(0, 9.5, 13.5 + Math.sin(timeMs * 0.012), 5.2, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Authentic 4-Directional Animated Tọa Kỵ Mounts from mounts_v2_atlas.png & tvk_mounts_wings_showcase.png!
  const mountKind = resolvePlayerMountKind(sectId, options?.petId, appearance.mountSkin);
  const mountLift = options?.mounted ? (mountKind === 'sword' ? -6.5 : -9.5) + Math.sin(timeMs * 0.008) * 1.3 : 0;
  if (options?.mounted) {
    drawAuthenticDirectionalMount(ctx, mountKind, dir, moving, timeMs, mountLift, sect.accentColor);
  }

  // Orbiting Upright Phi Kiếm Hộ Thể (in-world only; showcase draws a dedicated side-hovering pixel weapon so it never clips behind the elbow!)
  const orbitSpd = atkP > 0 ? 0.012 : options?.buffAtk ? 0.0065 : 0.0032;
  const orbitAng = timeMs * orbitSpd;
  const showOrbit = Boolean(
    !options?.showcase &&
      (options?.showFlyingSword || appearance.weaponStance === 'fly' || options?.buffAtk) &&
      !options?.extraNpc &&
      !options?.chibiBust
  );
  const swordCount = options?.buffAtk ? 6 : 1;
  const orbitRadiusX = options?.buffAtk ? 21 : 19;
  const orbitCenterY = -11;
  const drawOrbitSwords = (frontPass: boolean) => {
    for (let si = 0; si < swordCount; si++) {
      const ang = orbitAng + (si * Math.PI * 2) / swordCount;
      const isFront = Math.sin(ang) >= 0;
      if (isFront !== frontPass) continue;
      const ox = Math.round(Math.cos(ang) * orbitRadiusX);
      const oy = Math.round(orbitCenterY + Math.sin(ang) * 4.5 + mountLift);
      const wCanvas = getPixelWeaponCanvas(sectId, 'upright');
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(wCanvas, ox - 16, oy - 18, 32, 32);
    }
  };
  if (showOrbit) drawOrbitSwords(false);

  // 3-phase combat lunge & weapon swing angle (0° upright at rest so pixel edges stay 100% razor-sharp!)
  let atkForward = 0;
  let atkTilt = 0;
  let weaponSwingAngle = 0;
  if (atkP > 0) {
    if (atkP < 0.22) {
      const k = atkP / 0.22;
      atkForward = -2.2 * k;
      atkTilt = -0.09 * k;
      weaponSwingAngle = -1.45 * k;
    } else if (atkP < 0.62) {
      const k = (atkP - 0.22) / 0.4;
      const ease = 1 - Math.pow(1 - k, 3);
      atkForward = -2.2 + 7.5 * ease;
      atkTilt = -0.09 + 0.24 * ease;
      weaponSwingAngle = -1.45 + 3.05 * ease;
    } else {
      const k = (atkP - 0.62) / 0.38;
      atkForward = 5.3 * (1 - k);
      atkTilt = 0.15 * (1 - k);
      weaponSwingAngle = 1.6 - 1.32 * k;
    }
  }

  const facingSign = dir === 'left' ? -1 : 1;
  const isSide = dir === 'left' || dir === 'right';
  const shiftX = dir === 'left' ? -atkForward : dir === 'right' ? atkForward : 0;
  const shiftY = (dir === 'up' ? -atkForward * 0.45 : dir === 'down' ? atkForward * 0.4 : 0) + mountLift;
  const breathFrame: 0 | 1 = Math.floor(timeMs / 540) % 2 === 0 ? 0 : 1;

  // ==================== MODE A: CLEAR CLOSE-UP PIXEL CHIBI FACE & SHOULDERS BUST (HUD / PORTRAIT) ====================
  if (options?.chibiBust) {
    const chibiCanvas = getChibiPaperDollCanvas(
      appearance,
      sectId,
      breathFrame,
      options?.extraNpc === 'straw_hat',
      rIdx
    );
    if (chibiCanvas) {
      ctx.imageSmoothingEnabled = false;
      // Crop tight around the chibi hair, face, eyes & collar (26, 16, 76, 76) -> super clear chibi portrait!
      ctx.drawImage(chibiCanvas, 26, 16, 76, 76, -24, -24, 48, 48);
      ctx.restore();
      return;
    }
  }

  // ==================== MODE B: EXACT 1:1 INTEGER PIXEL CHIBI SHOWCASE ([B/C] LOTUS PEDESTAL) ====================
  if (options?.showcase) {
    const hoverBob = Math.round(Math.sin(timeMs * 0.0045) * 3);
    const wPose = atkP > 0.22 && atkP < 0.72 ? 'diag_fwd' : atkP > 0 ? 'windup' : 'upright';
    const wCanvas = getPixelWeaponCanvas(sectId, wPose);

    if (dir === 'down') {
      const fastFrame: 0 | 1 = moving ? (Math.floor(timeMs / 170) % 2 === 0 ? 0 : 1) : breathFrame;
      const walkBounceY = moving ? (Math.floor(timeMs / 170) % 2 === 0 ? -3 : 0) : 0;
      const walkSwayX = moving ? (Math.floor(timeMs / 340) % 2 === 0 ? -1 : 1) : 0;
      const chibiCanvas = getChibiPaperDollCanvas(appearance, sectId, fastFrame, false, rIdx);
      if (chibiCanvas) {
        drawImmortalWingsOrHalo(ctx, sectId, rIdx, timeMs, -84 + shiftY, 2.3, appearance.wingSkin);

        // Crisp 2x (64x64) 16-bit Pixel Flying Weapon floating cleanly in open air beside the Chibi (NEVER clipped behind elbow!)
        if (appearance.weaponStance === 'fly' || options?.showFlyingSword) {
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(wCanvas, 60 - 32, -82 + hoverBob - 32, 64, 64);
        }

        ctx.save();
        ctx.translate(Math.round(shiftX * 2) + walkSwayX, Math.round(shiftY * 2) + walkBounceY);
        ctx.imageSmoothingEnabled = false;
        // Exact 1:1 (128x184) integer pixel blit — feet (source y=173) sit squarely on the Lotus Cushion (y=0)!
        ctx.drawImage(chibiCanvas, -64, -173, 128, 184);

        if (appearance.weaponStance === 'hand') {
          ctx.drawImage(wCanvas, 42 - 32, -56 - 32, 64, 64);
        }
        ctx.restore();

        if (atkP > 0.1 && atkP < 0.86) {
          ctx.save();
          ctx.scale(2.2, 2.2);
          drawAuthenticCrescentSlash(ctx, sectId, 'down', atkP, mountLift);
          ctx.restore();
        }
        ctx.restore();
        return;
      }
    } else {
      // Rotating 360° (‹ / › to left, up, right) -> Exact 3x integer Pixel Chibi (36x42 -> 108x126)!
      const archetype = selectPlayerWalkArchetype(appearance, sectId);
      const walkRow = getWalkRowSource(archetype, appearance.robeColor, appearance.hairColor);
      if (walkRow) {
        const { col, flipX } = resolveWalkFrame(dir, moving, atkP, timeMs);
        const z = 3;
        const dw = WALK_CELL_W * z;
        const dh = walkRow.sh * z;

        if (appearance.weaponStance === 'fly' || options?.showFlyingSword) {
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(wCanvas, 58 - 32, -78 + hoverBob - 32, 64, 64);
        }

        ctx.save();
        ctx.translate(Math.round(shiftX * 2), Math.round(shiftY * 2));
        ctx.scale(flipX ? -1 : 1, 1);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(walkRow.source, col * WALK_CELL_W, walkRow.sy, WALK_CELL_W, walkRow.sh, -dw / 2, -40 * z, dw, dh);
        ctx.restore();

        if (appearance.weaponStance === 'hand') {
          ctx.save();
          ctx.translate(facingSign * 34, -52);
          if (facingSign < 0) ctx.scale(-1, 1);
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(wCanvas, -32, -32, 64, 64);
          ctx.restore();
        }
        if (atkP > 0.1 && atkP < 0.86) {
          ctx.save();
          ctx.scale(2.2, 2.2);
          drawAuthenticCrescentSlash(ctx, sectId, dir, atkP, mountLift);
          ctx.restore();
        }
        ctx.restore();
        return;
      }
    }
  }

  // ==================== MODE C: AUTHENTIC 16-FRAME 4-DIRECTIONAL WALK SPRITE (IN-WORLD & 360°) ====================
  const archetype: WalkArchetype =
    options?.walkArchetypeOverride ??
    (options?.extraNpc === 'elder_beard'
      ? 'elder_purple'
      : options?.extraNpc === 'demon_horns'
        ? 'demoness_white'
        : options?.extraNpc === 'straw_hat'
          ? 'novice_male'
          : selectPlayerWalkArchetype(appearance, sectId));

  const useRaw = Boolean(options?.rawArchetypeColors || options?.extraNpc);
  const walkRow = getWalkRowSource(
    archetype,
    useRaw ? undefined : appearance.robeColor,
    useRaw ? undefined : appearance.hairColor
  );

  const drawHeldWeaponInWorld = () => {
    if (options?.extraNpc || appearance.weaponStance !== 'hand') return;
    const armBob = moving ? Math.round(Math.sin(timeMs * 0.015)) : 0;
    const wPose = atkP > 0.22 && atkP < 0.72 ? 'diag_fwd' : atkP > 0 ? 'windup' : 'upright';
    const wCanvas = getPixelWeaponCanvas(sectId, wPose);
    const wx = Math.round(facingSign * (isSide ? 9 + (atkP > 0 ? 3 : 0) : 11));
    const wy = Math.round(12 + shiftY - 16 + (atkP > 0 ? -1 : -armBob));
    ctx.save();
    ctx.translate(wx, wy);
    if (facingSign < 0) ctx.scale(-1, 1);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(wCanvas, -16, -16, 32, 32);
    ctx.restore();
  };

  if (dir === 'up') drawHeldWeaponInWorld();
  if (!options?.extraNpc && dir !== 'up') {
    drawImmortalWingsOrHalo(ctx, sectId, rIdx, timeMs, -11 + shiftY, 0.92, appearance.wingSkin);
  }

  if (walkRow) {
    const { col, flipX } = resolveWalkFrame(dir, moving, atkP, timeMs);
    // Exact 1:1 in local 2x space -> 36x42 * 2 = 72x84 razor-sharp integer 2x2 square pixels!
    const dw = WALK_CELL_W; // 36 (* 2 = 72 screen px)
    const dh = walkRow.sh;  // 42 (* 2 = 84 screen px)
    const modularSheet = getSheetImage('modular');

    const backOverlay = !options?.extraNpc
      ? rIdx >= 3
        ? MODULAR_WALK_OVERLAYS.back_halo
        : sectId === 'kiem' || sectId === 'dao' || sectId === 'cung'
          ? MODULAR_WALK_OVERLAYS.back_quiver
          : sectId === 'phien' || sectId === 'doc_cham' || sectId === 'but'
            ? MODULAR_WALK_OVERLAYS.back_gourd
            : sect.faction === 'ma'
              ? MODULAR_WALK_OVERLAYS.back_cloak
              : null
      : null;

    const hatOverlay =
      options?.extraNpc === 'straw_hat'
        ? MODULAR_WALK_OVERLAYS.hat_bamboo
        : !options?.extraNpc && appearance.crownStyle === 1
          ? appearance.gender === 'nu'
            ? MODULAR_WALK_OVERLAYS.hat_tiara
            : MODULAR_WALK_OVERLAYS.hat_guan
          : !options?.extraNpc && appearance.crownStyle === 2
            ? MODULAR_WALK_OVERLAYS.hat_phoenix
            : null;

    ctx.save();
    ctx.translate(Math.round(shiftX), Math.round(12 + shiftY));
    ctx.scale(flipX ? -1 : 1, 1); // Zero fractional breathScaleY distortion — eyes & pixel outlines stay 100% crisp!
    ctx.imageSmoothingEnabled = false;

    const drawBackInFront = dir === 'up' && backOverlay !== MODULAR_WALK_OVERLAYS.back_halo;
    if (modularSheet && backOverlay && !drawBackInFront) {
      ctx.drawImage(
        modularSheet,
        backOverlay.x,
        backOverlay.y,
        backOverlay.w,
        backOverlay.h,
        -dw / 2,
        -40,
        dw,
        42
      );
    }

    ctx.drawImage(
      walkRow.source,
      col * WALK_CELL_W,
      walkRow.sy,
      WALK_CELL_W,
      walkRow.sh,
      -dw / 2,
      -40,
      dw,
      dh
    );

    if (modularSheet && backOverlay && drawBackInFront) {
      ctx.drawImage(
        modularSheet,
        backOverlay.x,
        backOverlay.y,
        backOverlay.w,
        backOverlay.h,
        -dw / 2,
        -40,
        dw,
        42
      );
    }

    if (modularSheet && hatOverlay) {
      ctx.drawImage(
        modularSheet,
        hatOverlay.x,
        hatOverlay.y,
        hatOverlay.w,
        hatOverlay.h,
        -dw / 2,
        -40,
        dw,
        42
      );
    } else if (options?.extraNpc === 'straw_hat') {
      const chibi = getSheetImage('chibi');
      if (chibi) {
        ctx.drawImage(chibi, 0, 2 * 184, 128, 184, -15, -42, 30, 38);
      }
    }
    ctx.restore();
  } else {
    px(ctx, -6, -18, 12, 28, appearance.robeColor);
  }

  if (!options?.extraNpc && dir === 'up') {
    drawImmortalWingsOrHalo(ctx, sectId, rIdx, timeMs, -11 + shiftY, 0.92, appearance.wingSkin);
  }
  if (dir !== 'up') drawHeldWeaponInWorld();

  // Authentic 3-frame transparent PNG crescent slash wave from vfx_crescent_slashes_v2_atlas.png!
  if (atkP > 0.1 && atkP < 0.86 && !options?.extraNpc) {
    drawAuthenticCrescentSlash(ctx, sectId, dir, atkP, mountLift);
  }

  if (showOrbit) drawOrbitSwords(true);

  ctx.restore();
}

function drawAuthenticCrescentSlash(
  ctx: CanvasRenderingContext2D,
  sectId: SectId,
  dir: Direction,
  atkP: number,
  mountLift: number
): void {
  const sect = getSect(sectId);
  const slashImg = getSheetImage('slashVfx');
  const sFrame = atkP < 0.34 ? 0 : atkP < 0.64 ? 1 : 2;
  ctx.save();
  ctx.translate(0, -6 + mountLift);
  if (dir === 'left') ctx.scale(-1, 1);
  else if (dir === 'up') ctx.rotate(-Math.PI / 2);
  else if (dir === 'down') ctx.rotate(Math.PI / 2);
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = atkP > 0.74 ? (0.86 - atkP) / 0.12 : 0.96;

  if (slashImg) {
    const row =
      sectId === 'dao' || sectId === 'quyen'
        ? 0
        : sectId === 'cung' || sectId === 'phien' || sectId === 'doc_cham'
          ? 1
          : sectId === 'huyet_liem' || sectId === 'hon_phien'
            ? 3
            : 2;
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(slashImg, sFrame * 130, row * 130, 130, 130, -10, -21, 42, 42);
  } else {
    const slashSheet = getPixelSlashWaveSheet(sect.accentColor, sect.secondaryColor);
    ctx.drawImage(slashSheet, sFrame * 44, 0, 44, 44, -10, -18, 36, 36);
  }
  ctx.restore();
}

function resolveNpcWalkArchetype(npc: NpcDef): WalkArchetype {
  switch (npc.id) {
    case 'npc_ly_moc':
      return 'daoist_blue';
    case 'npc_thien_co':
      return 'elder_purple';
    case 'npc_tong_mon':
      return 'envoy_crimson';
    case 'npc_to_mi_nuong':
      return 'mistress_green';
    case 'npc_vo_dai':
      return 'general_armor';
    case 'npc_loi_chan':
      return 'martial_master';
    case 'npc_a_nghien':
      return 'demoness_white';
    case 'npc_ngu_ong':
      return 'novice_male';
    case 'npc_lang_phong':
      return 'daoist_blue';
    case 'npc_van_sinh_thien':
      return 'fairy_jade';
    default:
      if (npc.role === 'merchant') return 'mistress_green';
      if (npc.role === 'oracle') return 'elder_purple';
      if (npc.role === 'talisman_shop') return 'demoness_white';
      if (npc.role === 'sect_envoy') return 'envoy_crimson';
      if (npc.role === 'arena') return 'general_armor';
      if (npc.role === 'instructor') return 'martial_master';
      return 'daoist_blue';
  }
}

export function renderArticulatedNpc(
  ctx: CanvasRenderingContext2D,
  npc: NpcDef,
  x: number,
  y: number,
  timeMs: number
): void {
  const isLangPhong = npc.id === 'npc_lang_phong';
  const isVanSinhThien = npc.id === 'npc_van_sinh_thien';
  const isMeditating = isLangPhong || isVanSinhThien;
  const rx = Math.round(x);
  const ry = Math.round(y);

  // Swirling Lotus Meditation Sacred Formation Circle beneath Lăng Phong & Vạn Sinh Thiên!
  if (isMeditating) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const ringCol = isVanSinhThien ? '#facc15' : '#38bdf8';
    const ringCol2 = isVanSinhThien ? '#2dd4bf' : '#bae6fd';
    const rot = timeMs * 0.0018;
    ctx.strokeStyle = ringCol;
    ctx.globalAlpha = 0.58 + Math.sin(timeMs * 0.005) * 0.2;
    ctx.lineWidth = isVanSinhThien ? 2.6 : 2.1;
    ctx.beginPath();
    ctx.ellipse(rx, ry + 13, isVanSinhThien ? 32 : 27, isVanSinhThien ? 13 : 10.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (isVanSinhThien) {
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(rx, ry - 12, 28, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let i = 0; i < 6; i++) {
      const a = rot + (i * Math.PI * 2) / 6;
      ctx.fillStyle = i % 2 === 0 ? ringCol : ringCol2;
      ctx.fillRect(Math.round(rx + Math.cos(a) * 27 - 1.5), Math.round(ry + 12 + Math.sin(a) * 10 - 1.5), 3, 3);
    }
    ctx.restore();
  }

  const floatY = isMeditating ? Math.sin(timeMs * 0.0038 + npc.tx) * 2.5 : 0;
  const artifactsSheet = getSheetImage('artifacts');
  const anomaliesSheet = getSheetImage('breakthroughAnomalies');

  if (isMeditating && artifactsSheet) {
    // Authentic Golden-Jade Floating Lotus Pedestal (289, 0, 68, 68) from artifacts_hd_atlas.png!
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(artifactsSheet, 289, 0, 68, 68, rx - 28, ry - 12 + floatY * 0.7, 56, 44);
    ctx.restore();
  }

  if (isVanSinhThien && anomaliesSheet) {
    // Authentic Nguyên Anh Pháp Tướng (320, 0, 160, 160) golden meditating sovereign with twin jade swords!
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(anomaliesSheet, 320, 0, 160, 160, rx - 42, ry - 66 + floatY, 84, 84);
    ctx.restore();
  } else {
    const archetype = resolveNpcWalkArchetype(npc);
    renderArticulatedCharacter(
      ctx,
      rx,
      ry + floatY - (isMeditating ? 5 : 0),
      {
        gender: archetype === 'demoness_white' || archetype === 'mistress_green' || archetype === 'fairy_jade' ? 'nu' : 'nam',
        skinColor: '#f5d4bc',
        hairStyle: 0,
        hairColor: npc.hairColor,
        robeStyle: 0,
        robeColor: npc.robeColor,
        trimColor: npc.trimColor,
        eyeColor: '#1e293b',
        crownStyle: isMeditating ? 2 : 1,
        weaponStance: 'fly',
      },
      isLangPhong ? 'kiem' : 'truong',
      'down',
      false,
      timeMs + npc.tx * 130,
      {
        scale: 1,
        walkArchetypeOverride: archetype,
        rawArchetypeColors: true,
        realmIndex: isMeditating ? 3 : 0,
        extraNpc: npc.id === 'npc_ngu_ong' ? 'straw_hat' : undefined,
        showFlyingSword: false,
      }
    );
  }

  if (isLangPhong) {
    const hover = Math.sin(timeMs * 0.005) * 2;
    drawArticulatedWeapon(ctx, 'kiem', rx, ry + 2 + hover + floatY, Math.PI * 0.5, 1.35, 1.35, 9, 'thien', timeMs);
  }

  // Bamboo fishing rod & bobber for Ngư Ông!
  if (npc.id === 'npc_ngu_ong') {
    const bobberY = Math.sin(timeMs * 0.005) * 2;
    ctx.save();
    ctx.strokeStyle = '#a16207';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(rx - 12, ry - 4);
    ctx.lineTo(rx - 30, ry - 20);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.65)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(rx - 30, ry - 20);
    ctx.lineTo(rx - 30, ry + 12 + bobberY);
    ctx.stroke();
    px(ctx, rx - 32, ry + 11 + bobberY, 4, 3, '#ef4444');
    px(ctx, rx - 31, ry + 10 + bobberY, 2, 2, '#ffffff');
    ctx.restore();
  }

  // Crisp Xianxia Nameplates & Meditating Immortal Title Banners (positioned cleanly above 2x 72x84 Pixel Chibi!)
  ctx.save();
  ctx.textAlign = 'center';
  if (isMeditating) {
    if (isLangPhong) {
      const tw = 100;
      const py = ry - 92;
      ctx.fillStyle = 'rgba(13, 30, 56, 0.92)';
      ctx.fillRect(rx - tw / 2, py, tw, 15);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(rx - tw / 2, py, tw, 15);
      ctx.font = '800 9.5px "Be Vietnam Pro", sans-serif';
      ctx.fillStyle = '#bae6fd';
      ctx.fillText('Thanh Vân Kiếm Tôn', rx, py + 11);
    }
    ctx.font = '800 12px "Be Vietnam Pro", sans-serif';
    ctx.strokeStyle = 'rgba(0,0,0,0.95)';
    ctx.lineWidth = 3.5;
    ctx.strokeText(npc.name, rx, ry - 66);
    ctx.fillStyle = '#4ade80';
    ctx.fillText(npc.name, rx, ry - 66);

    ctx.font = '700 9.5px "Be Vietnam Pro", sans-serif';
    const sub = isLangPhong ? 'Kim Đan - Sơ kỳ  [Thiên] [Kiếm]' : 'Nguyên Anh - Sơ kỳ  [Thiên] [Bút]';
    ctx.strokeText(sub, rx, ry - 54);
    ctx.fillStyle = '#fde68a';
    ctx.fillText(sub, rx, ry - 54);
  } else {
    ctx.font = '800 11.5px "Be Vietnam Pro", sans-serif';
    ctx.strokeStyle = 'rgba(0,0,0,0.95)';
    ctx.lineWidth = 3.5;
    ctx.strokeText(npc.name, rx, ry - 62);
    ctx.fillStyle = '#fef08a';
    ctx.fillText(npc.name, rx, ry - 62);
  }
  ctx.restore();
}
