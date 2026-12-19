import type { MobSnapshot } from '../../../shared/types.js';
import {
  getSheetImage,
  getWalkRowSource,
  resolveWalkFrame,
  WALK_CELL_W,
  type SheetId,
} from './authenticSheetAtlas.js';

// ============================================================================
// STUDIO 16-BIT MONSTER & 14-SEGMENT KINEMATIC CELESTIAL DRAGON BOSS RENDERER
// Combines authentic high-craft 16-bit chroma-keyed pixel art sprites with
// 60FPS serpentine spine kinematics, articulated walk strides, attack slash
// arcs, pre-cached pixel palette variants, hit-flash, and elemental debuffs!
// ============================================================================

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

const OUTLINE = '#121622';

export interface MobAnimOpts {
  x?: number;
  y?: number;
  moving?: boolean;
  hitFlash?: boolean;
  attackProgress?: number; // 0..1 mob attack lunge!
  knockX?: number;
  knockY?: number;
  spawnScale?: number;
}

type AnimBeastKey = 'spider' | 'cloud_dragon' | 'ice_wolf' | 'crimson_scorpion' | 'venom_scorpion' | 'rune_tortoise';

interface BeastAnimSet {
  idle: [number, number, number, number][];
  walk: [number, number, number, number][];
  attack: [number, number, number, number][];
  hit: [number, number, number, number][];
}

// Exact verified tight rects (x, y, w, h) in /assets/tvk/animated_beasts_atlas.png (1024x682, all naturally face LEFT)
const ANIMATED_BEASTS: Record<AnimBeastKey, BeastAnimSet> = {
  spider: {
    idle: [[3, 3, 86, 81], [93, 3, 86, 81]],
    walk: [[183, 3, 86, 80], [273, 3, 86, 81], [363, 3, 86, 81], [453, 3, 86, 82]],
    attack: [[543, 3, 93, 71], [730, 3, 97, 73], [831, 3, 88, 79]],
    hit: [[294, 93, 95, 70], [393, 93, 89, 77]],
  },
  cloud_dragon: {
    idle: [[486, 93, 83, 84], [573, 93, 81, 84]],
    walk: [[658, 93, 79, 84], [741, 93, 83, 84], [828, 93, 86, 84], [918, 93, 82, 84]],
    attack: [[3, 181, 80, 89], [87, 181, 90, 79], [181, 181, 86, 82], [271, 181, 82, 84]],
    hit: [[89, 274, 90, 76], [183, 274, 84, 82]],
  },
  ice_wolf: {
    idle: [[271, 274, 66, 82], [341, 274, 68, 84]],
    walk: [[413, 274, 66, 82], [483, 274, 66, 80], [553, 274, 66, 82], [623, 274, 66, 83]],
    attack: [[693, 274, 72, 73], [769, 273, 62, 86], [835, 274, 75, 75], [914, 274, 66, 81]],
    hit: [[625, 363, 76, 72], [705, 363, 70, 79]],
  },
  crimson_scorpion: {
    idle: [[779, 363, 78, 63], [861, 363, 78, 64]],
    walk: [[943, 363, 78, 63], [3, 452, 78, 65], [85, 452, 78, 63], [167, 452, 77, 64]],
    attack: [[248, 452, 74, 64], [325, 452, 87, 67], [415, 452, 89, 62], [508, 452, 78, 64]],
    hit: [[275, 523, 73, 64], [352, 523, 76, 63]],
  },
  venom_scorpion: {
    idle: [[432, 523, 45, 38], [481, 523, 45, 39]],
    walk: [[530, 523, 45, 37], [579, 523, 45, 39], [628, 523, 45, 37], [677, 523, 45, 39]],
    attack: [[726, 523, 42, 37], [772, 523, 52, 43], [828, 523, 54, 36], [886, 523, 45, 38]],
    hit: [[385, 591, 42, 37], [431, 591, 44, 37]],
  },
  rune_tortoise: {
    idle: [[479, 591, 70, 42], [553, 591, 70, 42]],
    walk: [[627, 591, 70, 42], [701, 591, 70, 42], [775, 591, 70, 42], [849, 591, 70, 42]],
    attack: [[923, 591, 67, 42], [2, 637, 69, 42], [74, 637, 72, 42], [150, 637, 70, 42]],
    hit: [[819, 637, 66, 42], [889, 637, 68, 42]],
  },
};

function selectAnimatedBeast(mob: MobSnapshot): { key: AnimBeastKey; drawH: number; filter?: string } | null {
  const variantEven = (Math.floor(mob.homeX / 32) + Math.floor(mob.homeY / 32)) % 2 === 0;
  if (mob.spriteKind === 'wolf' || mob.spriteKind === 'wolf_alpha') {
    const isIce = mob.element === 'thuy_bang';
    return {
      key: 'ice_wolf',
      drawH: mob.spriteKind === 'wolf_alpha' ? 102 : 70,
      filter: isIce ? undefined : mob.spriteKind === 'wolf_alpha' ? 'hue-rotate(150deg) saturate(1.3)' : 'hue-rotate(135deg) saturate(1.1)',
    };
  }
  if (mob.spriteKind === 'snake') {
    if (mob.isBoss) return { key: 'spider', drawH: 108 };
    if (mob.element === 'co_doc') return variantEven ? { key: 'spider', drawH: 72 } : { key: 'venom_scorpion', drawH: 54 };
    if (variantEven) return { key: 'venom_scorpion', drawH: 52 };
  }
  if (mob.spriteKind === 'fire_demon' && mob.level < 7 && variantEven) {
    return { key: 'crimson_scorpion', drawH: mob.isBoss ? 104 : 68 };
  }
  if (mob.spriteKind === 'treant' && !variantEven) {
    return { key: 'rune_tortoise', drawH: 54 };
  }
  return null;
}

function renderAnimatedBeastMob(
  ctx: CanvasRenderingContext2D,
  mob: MobSnapshot,
  timeMs: number,
  seed: number,
  isMoving: boolean,
  atkP: number,
  hitFlash: boolean
): boolean {
  const pick = selectAnimatedBeast(mob);
  const sheet = pick ? getSheetImage('animatedBeasts') : null;
  if (!pick || !sheet) return false;

  const set = ANIMATED_BEASTS[pick.key];
  let rect: [number, number, number, number];
  if (hitFlash) {
    rect = set.hit[0];
  } else if (atkP > 0.05 && atkP < 0.92) {
    const idx = Math.min(set.attack.length - 1, Math.floor(((atkP - 0.05) / 0.87) * set.attack.length));
    rect = set.attack[idx];
  } else if (isMoving) {
    const idx = Math.floor((timeMs + seed * 90) / 115) % set.walk.length;
    rect = set.walk[idx];
  } else {
    const idx = Math.floor((timeMs + seed * 120) / 380) % set.idle.length;
    rect = set.idle[idx];
  }

  // All 6 animated_beasts_atlas sprites naturally face LEFT; flip horizontally when mob faces right!
  const faceRight = mob.dir === 'right';
  const footY = mob.isBoss ? 22 : 16;
  const drawH = pick.drawH;
  const drawW = (rect[2] / Math.max(1, rect[3])) * drawH;

  ctx.save();
  ctx.translate(0, footY);
  if (faceRight) ctx.scale(-1, 1);
  ctx.imageSmoothingEnabled = false;
  if (hitFlash && pick.filter) ctx.filter = `${pick.filter} brightness(2.1)`;
  else if (hitFlash) ctx.filter = 'brightness(2.1)';
  else if (pick.filter) ctx.filter = pick.filter;
  ctx.drawImage(sheet, rect[0], rect[1], rect[2], rect[3], -drawW * 0.52, -drawH, drawW, drawH);
  ctx.restore();
  return true;
}

function renderWorldBoss21hDragon(
  ctx: CanvasRenderingContext2D,
  mob: MobSnapshot,
  timeMs: number,
  atkP: number,
  hitFlash: boolean
): boolean {
  const wbSheet = getSheetImage('worldBoss21h');
  if (!wbSheet) return false;
  // 12-frame Crimson-Gold Flame Emperor Dragon in exact 108x108 cells (9 cols row 0, 3 cols row 1)!
  const frameIdx =
    atkP > 0.1 && atkP < 0.9
      ? 9 + Math.min(2, Math.floor(((atkP - 0.1) / 0.8) * 3))
      : Math.floor(timeMs / 120) % 9;
  const col = frameIdx % 9;
  const row = Math.floor(frameIdx / 9);
  const faceRight = mob.dir === 'right';

  ctx.save();
  ctx.translate(0, 26);
  if (faceRight) ctx.scale(-1, 1);
  ctx.imageSmoothingEnabled = false;
  if (hitFlash) ctx.filter = 'brightness(2.2)';
  ctx.drawImage(wbSheet, col * 108, row * 108, 108, 108, -76, -142, 152, 152);
  ctx.restore();
  return true;
}

interface AuthenticMobRectSpec {
  sheet: SheetId;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  drawH: number;
  slashColor: string;
  naturalFacingLeft?: boolean;
}

function getAuthenticMobRectSpec(mob: MobSnapshot): AuthenticMobRectSpec | null {
  const variantOdd = (Math.floor(mob.homeX / 32) + Math.floor(mob.homeY / 32)) % 2 === 1;
  switch (mob.spriteKind) {
    case 'dummy_taichi':
      // Wooden Dummy #1 from imperial_modular_atlas.png (119, 157, 29, 46)
      return { sheet: 'imperialProps', sx: 119, sy: 157, sw: 29, sh: 46, drawH: 70, slashColor: '#fde047' };
    case 'dummy_train':
      // Wooden Dummy #2 from imperial_modular_atlas.png (156, 157, 27, 46)
      return { sheet: 'imperialProps', sx: 156, sy: 157, sw: 27, sh: 46, drawH: 70, slashColor: '#fde047' };
    case 'wolf':
      if (mob.element === 'thuy_bang') {
        // Frost Wolf from monsters_bosses_atlas.png (299, 8, 44, 35)
        return { sheet: 'monstersBosses', sx: 299, sy: 8, sw: 44, sh: 35, drawH: 56, slashColor: '#67e8f9' };
      }
      // Dark Spirit Wolf from monsters_bosses_atlas.png (51, 8, 44, 35)
      return { sheet: 'monstersBosses', sx: 51, sy: 8, sw: 44, sh: 35, drawH: 56, slashColor: '#ef4444' };
    case 'wolf_alpha':
      // Silver-Armored Spirit-Fire Alpha Wolf Boss from beasts_expansion_v62_atlas.png (384, 256, 64, 64)
      return { sheet: 'beastsV62', sx: 384, sy: 256, sw: 64, sh: 64, drawH: 98, slashColor: '#facc15' };
    case 'treant':
      if (variantOdd) {
        // Peach-Blossom Spirit Treant from beasts_expansion_v62_atlas.png (320, 256, 64, 64)
        return { sheet: 'beastsV62', sx: 320, sy: 256, sw: 64, sh: 64, drawH: 78, slashColor: '#4ade80' };
      }
      // Ancient Deadwood Treant from monsters_bosses_atlas.png (103, 3, 42, 50)
      return { sheet: 'monstersBosses', sx: 103, sy: 3, sw: 42, sh: 50, drawH: 76, slashColor: '#4ade80' };
    case 'snake':
      if (mob.isBoss || mob.element === 'co_doc') {
        if (mob.isBoss && mob.level >= 7) {
          // Coral Spirit Tortoise Boss from boss_san_ho_linh_quy.png (340x329)
          return { sheet: 'bossCoralTurtle', sx: 0, sy: 0, sw: 340, sh: 329, drawH: 112, slashColor: '#2dd4bf' };
        }
        // Giant Shadow Venom Serpent from beasts_expansion_v62_atlas.png (0, 64, 64, 64)
        return { sheet: 'beastsV62', sx: 0, sy: 64, sw: 64, sh: 64, drawH: mob.isBoss ? 106 : 68, slashColor: '#a3e635' };
      }
      // Emerald Spirit Serpent from monsters_bosses_atlas.png (153, 3, 39, 42)
      return { sheet: 'monstersBosses', sx: 153, sy: 3, sw: 39, sh: 42, drawH: 62, slashColor: '#84cc16' };
    case 'fire_demon':
      if (mob.level >= 7 && !mob.isBoss) {
        // Upper Realm Fire Phoenix from mob_upper_fire_phoenix.png (56x54)
        return { sheet: 'mobUpperPhoenix', sx: 0, sy: 0, sw: 56, sh: 54, drawH: 78, slashColor: '#fb923c' };
      }
      if (mob.isBoss || variantOdd) {
        // Hulking Lava Golem / Fire Sovereign from beasts_expansion_v62_atlas.png (192, 128, 64, 64)
        return { sheet: 'beastsV62', sx: 192, sy: 128, sw: 64, sh: 64, drawH: mob.isBoss ? 108 : 80, slashColor: '#f97316' };
      }
      // Fiery Magma Demon from monsters_bosses_atlas.png (404, 3, 39, 48)
      return { sheet: 'monstersBosses', sx: 404, sy: 3, sw: 39, sh: 48, drawH: 76, slashColor: '#f97316' };
    case 'yin_soldier':
      if (mob.element === 'am_hon' && mob.level >= 5) {
        // Abyssal Coral-Trident Naga / Spectral Warrior from quy_khu_atlas.png (5, 172, 74, 71) or (251, 169, 54, 74)
        return variantOdd
          ? { sheet: 'quyKhu', sx: 5, sy: 172, sw: 74, sh: 71, drawH: 80, slashColor: '#c084fc' }
          : { sheet: 'quyKhu', sx: 251, sy: 169, sw: 54, sh: 74, drawH: 78, slashColor: '#67e8f9' };
      }
      if (variantOdd) {
        // Underworld Lantern Wraith from beasts_expansion_v62_atlas.png (64, 64, 64, 64)
        return { sheet: 'beastsV62', sx: 64, sy: 64, sw: 64, sh: 64, drawH: 76, slashColor: '#38bdf8' };
      }
      // Spectral Wraith Soldier from monsters_bosses_atlas.png (252, 3, 39, 46)
      return { sheet: 'monstersBosses', sx: 252, sy: 3, sw: 39, sh: 46, drawH: 74, slashColor: '#38bdf8' };
    case 'demon_cultist':
      if (mob.isBoss || mob.level >= 6) {
        // Dark-Robed Necromancer / Talisman Sovereign w/ 6 floating scrolls from wave37_world_atlas.png (393, 132, 109, 120)!
        return { sheet: 'wave37World', sx: 393, sy: 132, sw: 109, sh: 120, drawH: mob.isBoss ? 118 : 92, slashColor: '#f43f5e' };
      }
      if (mob.tag === 'Tiên Ma Chiến') {
        return { sheet: 'mobaMinionRed', sx: 8, sy: 2, sw: 31, sh: 44, drawH: 70, slashColor: '#ef4444', naturalFacingLeft: true };
      }
      return variantOdd
        ? { sheet: 'mobaMageRed', sx: 5, sy: 4, sw: 37, sh: 42, drawH: 72, slashColor: '#ef4444', naturalFacingLeft: true }
        : { sheet: 'vertexQuyKhu', sx: 85, sy: 137, sw: 73, sh: 71, drawH: 78, slashColor: '#ef4444' };
    case 'star_spirit':
      if (mob.element === 'thuy_bang') {
        // Crystal-Antlered Ice Golem from quy_khu_atlas.png (88, 169, 67, 74) or Blue Ice-Sword Spirit!
        return variantOdd
          ? { sheet: 'quyKhu', sx: 88, sy: 169, sw: 67, sh: 74, drawH: 82, slashColor: '#67e8f9' }
          : { sheet: 'monstersBosses', sx: 59, sy: 59, sw: 31, sh: 48, drawH: 74, slashColor: '#67e8f9' };
      }
      if (/hồ|cửu vĩ/i.test(mob.name)) {
        // Upper Realm Nine-Tailed Spirit Fox Sovereign from mob_upper_fox_sovereign.png (101x96)!
        return { sheet: 'mobUpperFox', sx: 0, sy: 0, sw: 101, sh: 96, drawH: 88, slashColor: '#67e8f9' };
      }
      // Upper Realm Cyan Sword Wraith from mob_upper_sword_wraith.png (46x50)
      return { sheet: 'mobUpperWraith', sx: 0, sy: 0, sw: 46, sh: 50, drawH: 78, slashColor: '#67e8f9' };
    case 'celestial_guard':
      if (mob.tag === 'Tiên Ma Chiến') {
        return variantOdd
          ? { sheet: 'mobaMageBlue', sx: 5, sy: 4, sw: 37, sh: 42, drawH: 70, slashColor: '#38bdf8' }
          : { sheet: 'mobaMinionBlue', sx: 8, sy: 2, sw: 31, sh: 44, drawH: 70, slashColor: '#38bdf8' };
      }
      if (mob.level >= 6) {
        // Upper Realm Golden Armored Celestial Paladin from mob_upper_celestial_guard.png (46x50)!
        return { sheet: 'mobUpperGuard', sx: 0, sy: 0, sw: 46, sh: 50, drawH: 84, slashColor: '#fde047' };
      }
      if (variantOdd) {
        // White Tiger Celestial General from beasts_expansion_v62_atlas.png (256, 256, 64, 64)
        return { sheet: 'beastsV62', sx: 256, sy: 256, sw: 64, sh: 64, drawH: 82, slashColor: '#fde047' };
      }
      // Golden Celestial Guardian from monsters_bosses_atlas.png (9, 59, 31, 48)
      return { sheet: 'monstersBosses', sx: 9, sy: 59, sw: 31, sh: 48, drawH: 78, slashColor: '#fde047' };
    case 'dragon_azure':
      if (mob.element === 'thuy_bang') {
        // Coiled Azure Celestial Sea Dragon w/ golden halo wheel from vertex_v73_quykhu_atlas.png (12, 5, 110, 115)!
        return { sheet: 'vertexQuyKhu', sx: 12, sy: 5, sw: 110, sh: 115, drawH: 142, slashColor: '#67e8f9' };
      }
      return null;
    case 'dragon_black':
      if (mob.element === 'co_doc') {
        // Abyssal Dragon King / Sea Sovereign Boss from quy_khu_atlas.png (14, 6, 139, 157)!
        return { sheet: 'quyKhu', sx: 14, sy: 6, sw: 139, sh: 157, drawH: 154, slashColor: '#a3e635' };
      }
      return null;
    case 'dragon_violet':
      if (mob.element === 'am_hon') {
        // Winged Crimson-Black Abyssal Dragon Boss from pntt_wave1_atlas.png (109, 154, 90, 88)!
        return { sheet: 'pnttWave1', sx: 109, sy: 154, sw: 90, sh: 88, drawH: 138, slashColor: '#c084fc' };
      }
      return null;
    default:
      return null;
  }
}

function render14SegmentDragonBoss(
  ctx: CanvasRenderingContext2D,
  mob: MobSnapshot,
  timeMs: number,
  seed: number,
  isMoving: boolean,
  atkP: number,
  hitFlash: boolean
): boolean {
  const isBlack = mob.spriteKind === 'dragon_black';
  const isViolet = mob.spriteKind === 'dragon_violet';
  const hueDeg = isBlack ? 165 : isViolet ? 88 : 0;
  const satMult = isBlack ? 1.38 : isViolet ? 1.28 : 1.0;
  const lightMult = isBlack ? 0.86 : isViolet ? 0.96 : 1.0;

  const tvkDragon = getSheetImage('dragon');
  if (!tvkDragon) return false;

  const flipX = mob.dir === 'left' ? -1 : 1;
  const tWave = timeMs * (isMoving ? 0.0074 : 0.0046) + seed;
  const lunge = atkP > 0 ? Math.sin(atkP * Math.PI) : 0;
  const auraMain = isBlack ? '#ef4444' : isViolet ? '#c084fc' : '#38bdf8';

  const SEG_COUNT = 14;
  const nodes: Array<{ x: number; y: number; size: number }> = [];
  for (let i = 0; i < SEG_COUNT; i++) {
    const u = i / (SEG_COUNT - 1);
    const coilPhase = u * Math.PI * 2.32;
    const waveRipple = Math.sin(tWave - i * 0.48) * (6.5 + u * 8.5);
    const lungePull = lunge * (1 - u * 0.82) * 14 * flipX;
    const sx = flipX * (12 - u * 54 + Math.sin(coilPhase) * 27) + waveRipple + lungePull;
    const sy = -45 + u * 52 + Math.cos(coilPhase * 0.86) * 11 + Math.cos(tWave - i * 0.42) * 4.2;
    const size = i < 4 ? 42 + Math.sin((i / 3) * Math.PI) * 4 : Math.max(20, Math.round(42 - (i - 3) * 2.2));
    nodes.push({ x: sx, y: sy, size });
  }
  const headX = flipX * (16 + lunge * 16) + Math.sin(tWave + 0.35) * 4;
  const headY = -57 + Math.cos(tWave * 0.9) * 4.5 - lunge * 4;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  const baseFilter =
    isBlack ? 'hue-rotate(155deg) saturate(1.38) brightness(0.88)' : isViolet ? 'hue-rotate(85deg) saturate(1.25)' : '';
  ctx.filter = hitFlash ? `${baseFilter} brightness(2.3)`.trim() : baseFilter || 'none';

  // Render all 14 pure-RGBA dragon segments from tail (13) up to neck (0)
  for (let i = SEG_COUNT - 1; i >= 0; i--) {
    const cur = nodes[i];
    const prev = i === 0 ? { x: headX, y: headY } : nodes[i - 1];
    const tangent = Math.atan2(prev.y - cur.y, prev.x - cur.x);

    const part =
      i === SEG_COUNT - 1
        ? { x: 322, y: 2, w: 51, h: 52 }
        : i === 2 || i === 8
          ? { x: 194, y: 9, w: 60, h: 53 }
          : i >= 9
            ? { x: 258, y: 19, w: 60, h: 43 }
            : { x: 132, y: 7, w: 56, h: 50 };

    ctx.save();
    ctx.translate(Math.round(cur.x), Math.round(cur.y));
    const tilt = Math.max(-0.48, Math.min(0.48, Math.sin(tangent) * 0.4));
    ctx.rotate(tilt);
    if (flipX < 0) ctx.scale(-1, 1);
    const dh = i === 2 || i === 8 ? cur.size * 1.18 : i === SEG_COUNT - 1 ? 34 : cur.size;
    const dw = (part.w / part.h) * dh;
    ctx.drawImage(tvkDragon, part.x, part.y, part.w, part.h, -dw / 2, -dh / 2, dw, dh);
    ctx.restore();
  }

  // Authentic Roaring Eastern Dragon Head (8, 2, 111, 123) at apex!
  ctx.save();
  ctx.translate(Math.round(headX), Math.round(headY));
  ctx.rotate(flipX * (lunge * 0.2 + Math.sin(tWave) * 0.06));
  if (flipX < 0) ctx.scale(-1, 1);
  const headH = 88 + lunge * 5;
  const headW = (111 / 123) * headH;
  ctx.drawImage(tvkDragon, 8, 2, 111, 123, -headW / 2, -headH / 2, headW, headH);
  ctx.restore();

  if (atkP > 0.12 && atkP < 0.86) {
    ctx.filter = 'none';
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = Math.sin(((atkP - 0.12) / 0.74) * Math.PI) * 0.88;
    ctx.strokeStyle = auraMain;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(headX + flipX * 14, headY + 6, 26 + atkP * 14, flipX > 0 ? -0.7 : Math.PI - 0.85, flipX > 0 ? 0.85 : Math.PI + 0.7);
    ctx.stroke();
  }
  ctx.restore();
  return true;
}

function renderAuthenticRectMob(
  ctx: CanvasRenderingContext2D,
  mob: MobSnapshot,
  spec: AuthenticMobRectSpec,
  sheetImg: HTMLImageElement,
  timeMs: number,
  seed: number,
  isMoving: boolean,
  atkP: number,
  hitFlash: boolean
): void {
  const flipX = mob.isDummy ? 1 : mob.dir === 'left' ? -1 : 1;
  const walkSin = isMoving ? Math.sin(timeMs * 0.016 + seed) : 0;
  const walkBounce = isMoving ? Math.abs(walkSin) * 2.8 : 0;
  const breath = Math.sin(timeMs * 0.0055 + seed);
  const isFloating = mob.spriteKind === 'star_spirit' || mob.spriteKind === 'celestial_guard' || mob.spriteKind === 'yin_soldier';
  const hoverY = isFloating ? Math.sin(timeMs * 0.0062 + seed) * 3.8 : 0;

  const stretchY = hitFlash
    ? 0.91
    : mob.isDummy
      ? 1
      : isMoving
        ? 1 + (Math.abs(walkSin) - 0.45) * 0.075
        : 1 + breath * 0.026;
  const squashX = 1 / Math.sqrt(stretchY);
  const footY = mob.isBoss ? 22 : 16;

  ctx.save();
  ctx.translate(0, footY - walkBounce + hoverY);

  if (mob.isDummy && hitFlash) {
    ctx.rotate(Math.sin(timeMs * 0.09) * 0.14 + 0.09);
  } else if (isMoving) {
    ctx.rotate(walkSin * 0.06);
  } else if (atkP > 0) {
    ctx.rotate(Math.sin(atkP * Math.PI) * 0.12 * flipX);
  }

  if (mob.spriteKind === 'snake') {
    const slitherShear = Math.sin(timeMs * 0.011 + seed) * (isMoving ? 0.13 : 0.07);
    ctx.transform(1, 0, slitherShear, 1, 0, 0);
  }

  ctx.scale(flipX * squashX, stretchY);
  ctx.imageSmoothingEnabled = false;
  if (hitFlash) ctx.filter = 'brightness(2.3)';
  const drawH = spec.drawH;
  const drawW = (spec.sw / Math.max(1, spec.sh)) * drawH;
  ctx.drawImage(sheetImg, spec.sx, spec.sy, spec.sw, spec.sh, -drawW / 2, -drawH, drawW, drawH);
  ctx.filter = 'none';

  if (!hitFlash && (mob.spriteKind === 'fire_demon' || mob.spriteKind === 'yin_soldier')) {
    const c1 = mob.spriteKind === 'yin_soldier' ? '#38bdf8' : '#f97316';
    const c2 = mob.spriteKind === 'yin_soldier' ? '#e879f9' : '#fef08a';
    for (let i = 0; i < 3; i++) {
      const p = (timeMs * 0.0032 + i * 0.33 + seed) % 1;
      const ex = (i - 1) * 14 + Math.sin(timeMs * 0.01 + i) * 3;
      const ey = -drawH * 0.62 - p * 22;
      px(ctx, ex, ey, 3, 3, i % 2 === 0 ? c1 : c2);
    }
  } else if (!hitFlash && isFloating) {
    for (let i = 0; i < 2; i++) {
      const ang = timeMs * 0.0045 + i * Math.PI + seed;
      px(ctx, Math.cos(ang) * 20, -drawH * 0.52 + Math.sin(ang) * 7, 2.5, 2.5, spec.slashColor);
    }
  }

  if (atkP > 0.14 && atkP < 0.86 && !mob.isDummy) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = Math.sin(((atkP - 0.14) / 0.72) * Math.PI) * 0.85;
    ctx.strokeStyle = spec.slashColor;
    ctx.lineWidth = mob.isBoss ? 5.5 : 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(8, -drawH * 0.48, drawW * 0.48, -1.1 + atkP * 0.85, 0.45 + atkP * 1.25);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(8, -drawH * 0.48, drawW * 0.5, -0.85 + atkP * 0.9, 0.45 + atkP * 1.25);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

export function renderArticulatedMob(
  ctx: CanvasRenderingContext2D,
  mob: MobSnapshot,
  timeMs: number,
  isTargeted: boolean,
  anim?: MobAnimOpts
): void {
  if (mob.dead) return;
  const x = Math.round((anim?.x ?? mob.x) + (anim?.knockX ?? 0));
  const y = Math.round((anim?.y ?? mob.y) + (anim?.knockY ?? 0));
  const seed = mob.homeX * 0.13 + mob.homeY * 0.07;
  const isMoving = Boolean(anim?.moving);
  const atkP = anim?.attackProgress ?? 0;
  const hitFlash = Boolean(anim?.hitFlash);
  const breath = Math.sin(timeMs * 0.0055 + seed);
  const spScale = anim?.spawnScale ?? 1;
  const isDragonBoss =
    mob.spriteKind === 'dragon_azure' || mob.spriteKind === 'dragon_black' || mob.spriteKind === 'dragon_violet';

  // Attack lunge offset toward facing direction
  const flipX = mob.dir === 'left' ? -1 : 1;
  const lungeX = atkP > 0 ? Math.sin(atkP * Math.PI) * (mob.isBoss ? 13 : 9) * flipX : 0;

  ctx.save();
  ctx.translate(x + lungeX, y);
  if (spScale < 0.999) ctx.scale(spScale, spScale);

  // Ground shadow (wider & serpentine for 14-segment Dragon Boss!)
  ctx.fillStyle = 'rgba(5, 8, 16, 0.46)';
  ctx.beginPath();
  ctx.ellipse(
    isDragonBoss ? -flipX * 10 : 0,
    mob.isBoss ? 24 : 15,
    isDragonBoss ? 52 : mob.isBoss ? 36 : 16,
    isDragonBoss ? 15 : mob.isBoss ? 11 : 6,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  // Boss glowing elemental ground formation array
  if (mob.isBoss) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const ringCol =
      mob.phase === 3
        ? '#ef4444'
        : mob.phase === 2
          ? '#f59e0b'
          : mob.spriteKind === 'dragon_violet'
            ? '#c084fc'
            : mob.spriteKind === 'dragon_black'
              ? '#f87171'
              : '#38bdf8';
    ctx.strokeStyle = ringCol;
    ctx.globalAlpha = 0.46 + Math.sin(timeMs * 0.008) * 0.2;
    ctx.lineWidth = 2.4;
    const rx = isDragonBoss ? 56 + breath * 3 : 40 + breath * 3;
    const ry = isDragonBoss ? 17 : 13;
    const cx = isDragonBoss ? -flipX * 8 : 0;
    ctx.beginPath();
    ctx.ellipse(cx, 23, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Orbiting elemental runes along boss ring
    for (let ri = 0; ri < 6; ri++) {
      const ra = timeMs * 0.0022 + (ri * Math.PI * 2) / 6;
      ctx.fillStyle = ringCol;
      ctx.fillRect(Math.round(cx + Math.cos(ra) * rx - 2), Math.round(23 + Math.sin(ra) * ry - 2), 4, 4);
    }
    ctx.restore();
  }

  let renderedStudio = false;
  if (isDragonBoss) {
    const customBossSpec = getAuthenticMobRectSpec(mob);
    const customBossImg = customBossSpec ? getSheetImage(customBossSpec.sheet) : null;
    if (customBossSpec && customBossImg) {
      renderAuthenticRectMob(ctx, mob, customBossSpec, customBossImg, timeMs, seed, isMoving, atkP, hitFlash);
      renderedStudio = true;
    }
    if (!renderedStudio && mob.spriteKind === 'dragon_black') {
      renderedStudio = renderWorldBoss21hDragon(ctx, mob, timeMs, atkP, hitFlash);
    }
    if (!renderedStudio) {
      renderedStudio = render14SegmentDragonBoss(ctx, mob, timeMs, seed, isMoving, atkP, hitFlash);
    }
  } else if (mob.spriteKind === 'demon_cultist' && !mob.isBoss && mob.level < 6 && Math.round(mob.homeX + mob.homeY) % 2 === 0) {
    const cultRow = getWalkRowSource(
      'cultist_wolf',
      mob.element === 'am_hon' ? '#581c87' : undefined
    );
    if (cultRow) {
      const { col, flipX: fX } = resolveWalkFrame(mob.dir, isMoving, atkP, timeMs + seed * 100);
      const mobH = 62;
      const mobW = (WALK_CELL_W / cultRow.sh) * mobH;
      ctx.save();
      ctx.translate(0, 16);
      if (fX) ctx.scale(-1, 1);
      if (hitFlash) ctx.filter = 'brightness(2.3)';
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(cultRow.source, col * WALK_CELL_W, cultRow.sy, WALK_CELL_W, cultRow.sh, -mobW / 2, -mobH, mobW, mobH);
      ctx.restore();
      renderedStudio = true;
    }
  } else if (mob.spriteKind !== 'demon_cultist') {
    renderedStudio = renderAnimatedBeastMob(ctx, mob, timeMs, seed, isMoving, atkP, hitFlash);
  }
  if (!renderedStudio && !isDragonBoss) {
    const spec = getAuthenticMobRectSpec(mob);
    const sheetImg = spec ? getSheetImage(spec.sheet) : null;
    if (spec && sheetImg) {
      renderAuthenticRectMob(ctx, mob, spec, sheetImg, timeMs, seed, isMoving, atkP, hitFlash);
      renderedStudio = true;
    }
  }

  // Instant procedural fallback only during initial <30ms image decode
  if (!renderedStudio) {
    ctx.save();
    const scale = mob.isBoss ? 2.25 : 1.84;
    ctx.translate(0, 14);
    ctx.scale(scale * flipX, scale);
    px(ctx, -6, -16, 12, 16, OUTLINE);
    px(ctx, -5, -15, 10, 14, mob.isBoss ? '#0284c7' : '#b91c1c');
    px(ctx, -3, -12, 2, 2, '#fde047');
    px(ctx, 1, -12, 2, 2, '#fde047');
    ctx.restore();
  }

  // Live Elemental Debuff Visual Overlays on Mobs (Ice Cage, Ink Seal, Burn, Bleed, Lightning, Poison!)
  if (mob.debuffs.length > 0) {
    ctx.save();
    for (const d of mob.debuffs) {
      if (d.type === 'han_bang') {
        ctx.fillStyle = d.stacks >= 3 ? 'rgba(103, 232, 249, 0.34)' : 'rgba(56, 189, 248, 0.16)';
        ctx.strokeStyle = '#a5f3fc';
        ctx.lineWidth = d.stacks >= 3 ? 2 : 1.2;
        const rIce = mob.isBoss ? 44 : 22;
        ctx.beginPath();
        ctx.moveTo(0, -rIce - 20);
        ctx.lineTo(rIce, -8);
        ctx.lineTo(rIce * 0.72, 16);
        ctx.lineTo(-rIce * 0.72, 16);
        ctx.lineTo(-rIce, -8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (d.type === 'mac_an') {
        ctx.strokeStyle = '#a78bfa';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 12, mob.isBoss ? 46 : 22, mob.isBoss ? 14 : 8, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (d.type === 'thieu_dot') {
        for (let fi = 0; fi < Math.min(4, d.stacks + 1); fi++) {
          const ft = (timeMs * 0.004 + fi * 0.28) % 1;
          const fx = Math.sin(timeMs * 0.008 + fi * 2.1) * 16;
          const fy = 8 - ft * 42;
          ctx.fillStyle = fi % 2 === 0 ? '#f97316' : '#fef08a';
          ctx.fillRect(Math.round(fx), Math.round(fy), 4, 4);
        }
      } else if (d.type === 'te_liet') {
        if (Math.floor(timeMs / 90 + d.stacks) % 2 === 0) {
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(-16, -28);
          ctx.lineTo(-4, -14);
          ctx.lineTo(7, -20);
          ctx.lineTo(16, -4);
          ctx.stroke();
        }
      } else if (d.type === 'xuat_huyet') {
        const bt = (timeMs * 0.003) % 1;
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-9, Math.round(-14 + bt * 22), 3, 5);
        ctx.fillRect(8, Math.round(-20 + ((bt + 0.5) % 1) * 24), 3, 5);
      } else if (d.type === 'co_trung' || d.type === 'moc_doc') {
        for (let pi = 0; pi < Math.min(4, d.stacks); pi++) {
          const pa = timeMs * 0.005 + (pi * Math.PI * 2) / Math.max(1, d.stacks);
          ctx.fillStyle = d.type === 'co_trung' ? '#a3e635' : '#4ade80';
          ctx.fillRect(Math.round(Math.cos(pa) * 18), Math.round(-14 + Math.sin(pa) * 9), 4, 4);
        }
      }
    }
    ctx.restore();
  }

  // Authentic Gold-Bracket & Red-Arrow Target Reticle from bhl_panel_hud_kit_v2_atlas.png (207, 74, 57, 68)!
  if (isTargeted) {
    const hudKit = getSheetImage('hudKitV2');
    const pulse = Math.round(Math.sin(timeMs * 0.01) * 2);
    if (hudKit && !mob.isBoss) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      const rw = 64 + pulse * 2;
      const rh = 76 + pulse * 2;
      ctx.drawImage(hudKit, 207, 74, 57, 68, Math.round(-rw / 2), Math.round(-56 - pulse), rw, rh);
      ctx.restore();
    } else {
      const rw = isDragonBoss ? 60 : mob.isBoss ? 48 : 28;
      const rhTop = isDragonBoss ? -96 : mob.isBoss ? -84 : -54;
      const rhBot = mob.isBoss ? 26 : 16;
      ctx.save();
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 2.4;
      const bLen = mob.isBoss ? 15 : 9;
      ctx.beginPath();
      ctx.moveTo(-rw - pulse, rhTop + bLen);
      ctx.lineTo(-rw - pulse, rhTop - pulse);
      ctx.lineTo(-rw + bLen, rhTop - pulse);
      ctx.moveTo(rw - bLen, rhTop - pulse);
      ctx.lineTo(rw + pulse, rhTop - pulse);
      ctx.lineTo(rw + pulse, rhTop + bLen);
      ctx.moveTo(-rw - pulse, rhBot - bLen);
      ctx.lineTo(-rw - pulse, rhBot + pulse);
      ctx.lineTo(-rw + bLen, rhBot + pulse);
      ctx.moveTo(rw - bLen, rhBot + pulse);
      ctx.lineTo(rw + pulse, rhBot + pulse);
      ctx.lineTo(rw + pulse, rhBot - bLen);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Overhead HP bar & Authentic Tiered Horned Boss Plaque (boss_overhead_plaque_16bit.png: 4x 58x28 plaques + 14x12 mini crown!)
  const topY = isDragonBoss ? -106 : mob.isBoss ? -94 : -58;
  const barW = isDragonBoss ? 108 : mob.isBoss ? 94 : 54;
  const hpRatio = Math.max(0, Math.min(1, mob.hp / mob.maxHp));
  const bossPlaque = mob.isBoss ? getSheetImage('bossPlaque') : null;
  if (bossPlaque) {
    const tierIdx = mob.phase === 3 || mob.spriteKind === 'dragon_black' ? 1 : mob.spriteKind === 'dragon_violet' ? 2 : isDragonBoss ? 0 : 3;
    const crownX = tierIdx === 1 ? 89 : 69;
    const crownY = tierIdx >= 2 ? 29 : 5;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const pw = barW * 1.42;
    const ph = 32;
    ctx.drawImage(bossPlaque, 3, tierIdx * 28, 58, 28, -pw / 2, topY - 27, pw, ph);
    ctx.drawImage(bossPlaque, crownX, crownY, 14, 12, -10, topY - 41, 20, 17);
    ctx.restore();
  }
  px(ctx, -barW / 2 - 1, topY - 1, barW + 2, 6, 'rgba(0,0,0,0.88)');
  px(ctx, -barW / 2, topY, barW, 4, '#2b1218');
  px(ctx, -barW / 2, topY, Math.round(barW * hpRatio), 4, mob.isBoss ? '#f59e0b' : '#dc2626');

  ctx.font = mob.isBoss ? '800 13px "Be Vietnam Pro", sans-serif' : '700 11px "Be Vietnam Pro", sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeStyle = 'rgba(0,0,0,0.94)';
  ctx.lineWidth = 3.5;
  ctx.strokeText(mob.name, 0, topY - 6);
  ctx.fillStyle = mob.isBoss ? '#fde047' : mob.isDummy ? '#f8fafc' : '#fca5a5';
  ctx.fillText(mob.name, 0, topY - 6);
  ctx.restore();
}
