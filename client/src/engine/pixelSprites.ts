import type { Appearance, Direction, MapId, MobSnapshot, SectId } from '../../../shared/types.js';
import type { MapProp, NpcDef } from '../../../shared/maps.js';
import { getSect } from '../../../shared/sects.js';
import { getSheetImage, WALK_SHEET_SPECIALS, type SheetId } from './authenticSheetAtlas.js';
import { PETS } from '../../../shared/systems.js';
import { renderArticulatedCharacter, renderArticulatedNpc, type CharacterRenderOpts } from './charPixelRenderer.js';
import { renderArticulatedMob, type MobAnimOpts } from './mobPixelRenderer.js';

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

export function drawWeaponPixel(
  ctx: CanvasRenderingContext2D,
  sectId: SectId,
  x: number,
  y: number,
  scale = 1,
  angle = 0
): void {
  const sect = getSect(sectId);
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  switch (sectId) {
    case 'kiem':
      px(ctx, -1, 4, 2, 4, '#5c3317');
      px(ctx, -4, 3, 8, 2, '#d9a441');
      px(ctx, -3, 3, 6, 1, '#fef08a');
      px(ctx, -2, -12, 4, 15, '#0284c7');
      px(ctx, -1, -13, 2, 16, '#38bdf8');
      px(ctx, 0, -14, 1, 14, '#e0f2fe');
      break;
    case 'dao':
      px(ctx, -1, 4, 2, 4, '#451a03');
      px(ctx, -4, 3, 8, 2, '#f59e0b');
      px(ctx, -2, -11, 5, 14, '#991b1b');
      px(ctx, -1, -12, 4, 14, '#ef4444');
      px(ctx, 1, -13, 2, 13, '#fde047');
      break;
    case 'truong':
      px(ctx, -1, -9, 2, 19, '#1e40af');
      px(ctx, 0, -9, 1, 19, '#60a5fa');
      px(ctx, -4, -14, 8, 6, '#0284c7');
      px(ctx, -3, -13, 6, 4, '#67e8f9');
      px(ctx, -1, -12, 2, 2, '#ffffff');
      break;
    case 'quyen':
      px(ctx, -4, -4, 8, 8, '#78350f');
      px(ctx, -3, -3, 6, 6, '#eab308');
      px(ctx, -2, -2, 3, 3, '#fef08a');
      break;
    case 'cung':
      px(ctx, -2, -10, 1, 20, '#dcfce7');
      px(ctx, -2, -11, 4, 2, '#15803d');
      px(ctx, 1, -9, 2, 18, '#22c55e');
      px(ctx, 2, -7, 1, 14, '#86efac');
      px(ctx, -2, 9, 4, 2, '#15803d');
      break;
    case 'phien':
      px(ctx, -1, 3, 2, 4, '#92400e');
      px(ctx, -7, -6, 14, 9, '#0f766e');
      px(ctx, -6, -5, 12, 7, '#2dd4bf');
      px(ctx, -5, -4, 10, 3, '#f472b6');
      px(ctx, -2, -2, 4, 2, '#fef08a');
      break;
    case 'but':
      px(ctx, -1, -8, 2, 16, '#4c1d95');
      px(ctx, 0, -8, 1, 16, '#8b5cf6');
      px(ctx, -2, -11, 4, 4, '#e2e8f0');
      px(ctx, -1, -14, 2, 3, '#a78bfa');
      break;
    case 'huyet_liem':
      px(ctx, -1, -10, 2, 20, '#290c0c');
      px(ctx, -1, -12, 11, 3, '#991b1b');
      px(ctx, 0, -11, 9, 2, '#ef4444');
      px(ctx, 6, -9, 4, 5, '#dc2626');
      px(ctx, 1, -11, 7, 1, '#fecaca');
      break;
    case 'hon_phien':
      px(ctx, -1, -11, 2, 21, '#2e1065');
      px(ctx, 1, -10, 8, 11, '#581c87');
      px(ctx, 2, -9, 6, 9, '#9333ea');
      px(ctx, 3, -7, 4, 5, '#22d3ee');
      break;
    case 'doc_cham':
      px(ctx, -4, -8, 1, 13, '#84cc16');
      px(ctx, -1, -11, 2, 15, '#c084fc');
      px(ctx, 3, -8, 1, 13, '#a3e635');
      break;
    default:
      px(ctx, -1, -10, 2, 15, sect.accentColor);
  }
  ctx.restore();
}

export function drawPaperDollCharacter(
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
  renderArticulatedCharacter(ctx, x, y, appearance, sectId, dir, moving, timeMs, options);
}

export function drawNpcSprite(ctx: CanvasRenderingContext2D, npc: NpcDef, x: number, y: number, timeMs: number): void {
  renderArticulatedNpc(ctx, npc, x, y, timeMs);
}

export function drawMobSprite(
  ctx: CanvasRenderingContext2D,
  mob: MobSnapshot,
  timeMs: number,
  isTargeted: boolean,
  anim?: MobAnimOpts
): void {
  renderArticulatedMob(ctx, mob, timeMs, isTargeted, anim);
}

export function drawPropPixel(
  ctx: CanvasRenderingContext2D,
  prop: MapProp,
  x: number,
  y: number,
  timeMs: number,
  mapId?: MapId
): void {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const isSnowBiome = mapId === 'han_bang_nguyen';
  const isDesertBiome = mapId === 'liet_duong_sa_mac';

  // 0. Animated 4-Frame Obsidian Dragon-Seal Totem Pillar for blood_pillar from world_boss_21h_atlas.png
  if (prop.kind === 'blood_pillar') {
    const wbSheet = getSheetImage('worldBoss21h');
    if (wbSheet) {
      const f4 = Math.floor(timeMs / 180) % 4;
      const drawH = 116;
      const drawW = (46 / 63) * drawH;
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.beginPath();
      ctx.ellipse(rx, ry + 8, 22, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(239, 68, 68, 0.26)';
      ctx.beginPath();
      ctx.ellipse(rx, ry - 48, 28, 44, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(wbSheet, 324 + f4 * 46, 108, 46, 63, Math.round(rx - drawW / 2), Math.round(ry - drawH + 14), drawW, drawH);
      if (prop.label) {
        ctx.font = '700 11px "Be Vietnam Pro", sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = 'rgba(0,0,0,0.92)';
        ctx.lineWidth = 3.5;
        ctx.strokeText(prop.label, rx, ry - drawH + 8);
        ctx.fillStyle = '#fca5a5';
        ctx.fillText(prop.label, rx, ry - drawH + 8);
      }
      ctx.restore();
      return;
    }
  }

  // 0b. Snow & Desert Biome-Specific Authentic Props (biome_overhaul_atlas.png & v3_biomes_atlas.png)
  if (isSnowBiome && (prop.kind === 'pine_tree' || prop.kind === 'peach_tree' || prop.kind === 'willow_tree' || prop.kind === 'crystal_ore' || prop.kind === 'stone_lantern')) {
    const snowImg = getSheetImage('biomeSnow');
    if (snowImg) {
      const variant = (prop.tx + prop.ty) % 2;
      const sSpec =
        prop.kind === 'crystal_ore'
          ? { sx: 297, sy: 4, sw: 51, sh: 96, drawH: 112, yOff: 16 }
          : prop.kind === 'stone_lantern'
            ? { sx: 455, sy: 4, sw: 33, sh: 60, drawH: 78, yOff: 14 }
            : variant === 0
              ? { sx: 4, sy: 4, sw: 95, sh: 102, drawH: 146, yOff: 20 }
              : { sx: 251, sy: 4, sw: 42, sh: 60, drawH: 118, yOff: 18 };
      const drawW = (sSpec.sw / sSpec.sh) * sSpec.drawH;
      ctx.save();
      ctx.fillStyle = 'rgba(15,23,42,0.28)';
      ctx.beginPath();
      ctx.ellipse(rx, ry + sSpec.yOff - 7, drawW * 0.36, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(snowImg, sSpec.sx, sSpec.sy, sSpec.sw, sSpec.sh, Math.round(rx - drawW / 2), Math.round(ry - sSpec.drawH + sSpec.yOff), drawW, sSpec.drawH);
      ctx.restore();
      return;
    }
  }
  if (isDesertBiome && (prop.kind === 'pine_tree' || prop.kind === 'peach_tree' || prop.kind === 'willow_tree' || prop.kind === 'bamboo')) {
    const v3Img = getSheetImage('biomesV3');
    if (v3Img) {
      const isPalm = (prop.tx + prop.ty) % 2 === 0;
      const dSpec = isPalm
        ? { sx: 254, sy: 214, sw: 62, sh: 65, drawH: 124, yOff: 18 }
        : { sx: 169, sy: 214, sw: 29, sh: 42, drawH: 82, yOff: 14 };
      const drawW = (dSpec.sw / dSpec.sh) * dSpec.drawH;
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(rx, ry + dSpec.yOff - 6, drawW * 0.35, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(v3Img, dSpec.sx, dSpec.sy, dSpec.sw, dSpec.sh, Math.round(rx - drawW / 2), Math.round(ry - dSpec.drawH + dSpec.yOff), drawW, dSpec.drawH);
      ctx.restore();
      return;
    }
  }

  // 1. Special animated props: Authentic Ancient Formation Altar + Rotating Imperial Runic Array PNG
  if (prop.kind === 'bagua_portal') {
    ctx.save();
    ctx.translate(rx, ry);
    const rot = timeMs * 0.00045;
    const pulse = 0.85 + Math.sin(timeMs * 0.0038) * 0.15;

    const altarImg = getSheetImage('prop_altar');
    const hd2dImg = getSheetImage('hd2dV32');
    if (altarImg) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(altarImg, -84, -84, 168, 168);
    }
    if (hd2dImg) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.54 * pulse;
      ctx.rotate(-rot * 0.8);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(hd2dImg, 6, 6, 224, 224, -76, -64, 152, 128);
      ctx.restore();
    }

    const imperialImg = getSheetImage('imperialProps');
    if (imperialImg) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = (altarImg ? 0.58 : 0.94) * pulse;
      ctx.rotate(rot);
      const sz = altarImg ? 136 : 154;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(imperialImg, 2, 157, 112, 106, -sz / 2, -sz / 2, sz, sz);
      ctx.restore();
    }

    if (prop.label) {
      ctx.font = '800 12px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(0,0,0,0.92)';
      ctx.lineWidth = 3.5;
      ctx.strokeText(prop.label, 0, -56);
      ctx.fillStyle = '#e9d5ff';
      ctx.fillText(prop.label, 0, -56);
    }
    ctx.restore();
    return;
  }

  // 2. Blooming Lotus Lantern / Crystal Lotus Spirit Lamp (prop_lien_hoa_linh_dang.png 68x68 & bhl_world_16bit_atlas.png)
  if (prop.kind === 'lotus_lantern') {
    const bob = Math.sin(timeMs * 0.004 + x) * 2.5;
    const lotusLampImg = getSheetImage('propLotusLamp');
    const world16Img = getSheetImage('world16');
    ctx.save();
    ctx.translate(rx, ry + bob);
    ctx.fillStyle = 'rgba(56, 226, 255, 0.22)';
    for (let s = 0; s < 3; s++) {
      const sx = Math.sin(timeMs * 0.005 + s * 2) * 3;
      ctx.fillRect(-9 + sx, 8 + s * 4, 18 - s * 3, 2);
    }
    ctx.fillStyle = 'rgba(250, 204, 21, 0.24)';
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    if (lotusLampImg && (mapId === 'thien_mon' || mapId === 'phu_khong_tien_dao' || (prop.tx + prop.ty) % 3 === 0)) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(lotusLampImg, 0, 0, 68, 68, -22, -32, 44, 44);
    } else if (world16Img) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(world16Img, 147, 23, 26, 18, -19, -13, 38, 26);
    }
    ctx.restore();
    return;
  }

  // 3. Standalone full-image RGBA transparent PNG props from /assets/tvk/
  const useAltPine = prop.kind === 'pine_tree' && (prop.tx + prop.ty) % 2 === 1;
  const useVillageStall =
    prop.kind === 'market_stall' &&
    prop.id !== 'stall_phu' &&
    prop.id !== 'stall_qua' &&
    prop.id !== 'stall_thao' &&
    (prop.tx + prop.ty) % 2 === 1;

  const tvkFullPropMap: Partial<Record<MapProp['kind'], { id: SheetId; drawH: number; yOff: number }>> = {
    pagoda: { id: 'prop_vbc', drawH: 220, yOff: 34 },
    market_stall:
      prop.id === 'stall_phu'
        ? { id: 'prop_pavilion', drawH: 158, yOff: 26 }
        : { id: 'prop_stall', drawH: 108, yOff: 22 },
    willow_tree: { id: 'prop_willow', drawH: 132, yOff: 20 },
    pine_tree: { id: 'prop_ancient_tree', drawH: 150, yOff: 22 },
    sword_stele: { id: 'prop_stele', drawH: 112, yOff: 18 },
    immortal_arch: { id: 'prop_arch', drawH: 156, yOff: 22 },
    boat: { id: 'prop_boat', drawH: 64, yOff: 18 },
    pier: { id: 'prop_pier', drawH: 88, yOff: 28 },
    notice_board: { id: 'prop_notice', drawH: 76, yOff: 16 },
    signpost: { id: 'prop_signpost', drawH: 68, yOff: 14 },
  };

  if (!useAltPine && !useVillageStall) {
    const tvkSpec = tvkFullPropMap[prop.kind];
    const tvkImg = tvkSpec ? getSheetImage(tvkSpec.id) : null;
    if (tvkSpec && tvkImg) {
      const bob = prop.kind === 'boat' ? Math.sin(timeMs * 0.0028) * 2.5 : 0;
      const drawH = tvkSpec.drawH;
      const drawW = ((tvkImg.naturalWidth || tvkImg.width) / Math.max(1, tvkImg.naturalHeight || tvkImg.height)) * drawH;
      const drawX = Math.round(rx - drawW / 2);
      const drawY = Math.round(ry - drawH + tvkSpec.yOff + bob);
      ctx.save();
      if (prop.kind === 'boat') {
        ctx.save();
        ctx.globalAlpha = 0.24;
        ctx.translate(rx, ry + tvkSpec.yOff + bob);
        ctx.scale(1, -0.5);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(tvkImg, -drawW / 2, -drawH, drawW, drawH);
        ctx.restore();
      } else if (prop.kind !== 'pier') {
        ctx.fillStyle = 'rgba(0,0,0,0.34)';
        ctx.beginPath();
        ctx.ellipse(rx, ry + tvkSpec.yOff - 8, drawW * 0.38, Math.min(18, drawW * 0.13), 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.imageSmoothingEnabled = false;
      if (prop.kind === 'willow_tree' || prop.kind === 'pine_tree') {
        const sway = Math.sin(timeMs * 0.0018 + prop.tx * 0.7 + prop.ty * 0.4) * 0.025;
        const baseY = drawY + drawH;
        ctx.save();
        ctx.translate(rx, baseY);
        ctx.transform(1, 0, sway, 1, 0, 0);
        ctx.drawImage(tvkImg, -drawW / 2, -drawH, drawW, drawH);
        ctx.restore();
      } else {
        ctx.drawImage(tvkImg, drawX, drawY, drawW, drawH);
      }
      if (prop.label) {
        const labelY = prop.kind === 'pagoda' ? drawY + 56 : drawY - 6;
        ctx.font = prop.kind === 'pagoda' ? '800 13px "Be Vietnam Pro", sans-serif' : '700 11px "Be Vietnam Pro", sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = 'rgba(0,0,0,0.92)';
        ctx.lineWidth = 3.5;
        ctx.strokeText(prop.label, rx, labelY);
        ctx.fillStyle = prop.kind === 'sword_stele' ? '#67e8f9' : '#fde68a';
        ctx.fillText(prop.label, rx, labelY);
      }
      ctx.restore();
      return;
    }
  }

  // 4. Exact RGBA transparent PNG sub-rect props from authentic Thanh Vân Ký sprite sheets
  interface AtlasPropRect {
    sheet: SheetId;
    sx: number;
    sy: number;
    sw: number;
    sh: number;
    drawH: number;
    yOff: number;
    crimsonTint?: boolean;
  }
  const tvkAtlasPropMap: Partial<Record<MapProp['kind'], AtlasPropRect>> = {
    market_stall: { sheet: 'villageProps', sx: 4, sy: 126, sw: 90, sh: 86, drawH: 108, yOff: 22 },
    peach_tree: { sheet: 'imperialProps', sx: 231, sy: 276, sw: 79, sh: 80, drawH: 124, yOff: 18 },
    pine_tree: { sheet: 'world16', sx: 11, sy: 68, sw: 42, sh: 56, drawH: 118, yOff: 18 },
    bamboo: { sheet: 'imperialProps', sx: 83, sy: 403, sw: 36, sh: 39, drawH: 86, yOff: 14 },
    dragon_pillar: { sheet: 'imperialProps', sx: 405, sy: 283, sw: 32, sh: 63, drawH: 116, yOff: 18 },
    stone_lantern: { sheet: 'imperialProps', sx: 300, sy: 3, sw: 19, sh: 47, drawH: 74, yOff: 14 },
    red_lantern: { sheet: 'villageProps', sx: 156, sy: 126, sw: 39, sh: 78, drawH: 96, yOff: 16 },
    well: { sheet: 'villageProps', sx: 114, sy: 4, sw: 63, sh: 72, drawH: 84, yOff: 18 },
    cauldron: { sheet: 'homesteadV73', sx: 729, sy: 8, sw: 53, sh: 88, drawH: 96, yOff: 16 },
    crystal_ore:
      (prop.tx + prop.ty) % 2 === 0
        ? { sheet: 'wave38Continent', sx: 784, sy: 134, sw: 56, sh: 48, drawH: 68, yOff: 14 }
        : { sheet: 'wave37World', sx: 181, sy: 132, sw: 65, sh: 120, drawH: 86, yOff: 16 },
    blood_pillar: { sheet: 'wave37World', sx: 181, sy: 132, sw: 65, sh: 120, drawH: 118, yOff: 18, crimsonTint: true },
    giant_statue: { sheet: 'wave37World', sx: 264, sy: 132, sw: 111, sh: 120, drawH: 168, yOff: 24 },
    sect_main_hall: { sheet: 'homesteadV73', sx: 287, sy: 6, sw: 121, sh: 114, drawH: 214, yOff: 34 },
    sect_side_hall: { sheet: 'homesteadV73', sx: 13, sy: 6, sw: 110, sh: 98, drawH: 164, yOff: 26 },
    cave_abode: { sheet: 'homesteadV73', sx: 142, sy: 6, sw: 123, sh: 106, drawH: 174, yOff: 26 },
    spirit_waterfall: { sheet: 'homesteadV73', sx: 434, sy: 6, sw: 92, sh: 106, drawH: 168, yOff: 26 },
    resonance_altar: { sheet: 'homesteadV73', sx: 828, sy: 6, sw: 71, sh: 90, drawH: 128, yOff: 20 },
    waterwheel: { sheet: 'homesteadV73', sx: 15, sy: 130, sw: 66, sh: 78, drawH: 114, yOff: 20 },
    blacksmith_forge: { sheet: 'wave38Continent', sx: 6, sy: 6, sw: 156, sh: 118, drawH: 168, yOff: 28 },
    alchemy_pavilion: { sheet: 'wave38Continent', sx: 168, sy: 6, sw: 156, sh: 118, drawH: 168, yOff: 28 },
    merchant_house: { sheet: 'wave38Continent', sx: 330, sy: 6, sw: 144, sh: 112, drawH: 158, yOff: 26 },
    watchtower: { sheet: 'wave38Continent', sx: 480, sy: 6, sw: 88, sh: 122, drawH: 164, yOff: 24 },
    village_cottage: { sheet: 'wave38Continent', sx: 574, sy: 6, sw: 124, sh: 102, drawH: 148, yOff: 24 },
    spirit_farm: {
      sheet: 'wave38Continent',
      sx: 704 + ((Math.floor(timeMs / 2400) + prop.tx) % 4) * 62,
      sy: 6,
      sw: 56,
      sh: 46,
      drawH: 62,
      yOff: 18,
    },
    desert_ruin_arch: { sheet: 'wave38Continent', sx: 6, sy: 134, sw: 132, sh: 112, drawH: 166, yOff: 24 },
    desert_oasis_shop: { sheet: 'wave38Continent', sx: 306, sy: 134, sw: 132, sh: 98, drawH: 148, yOff: 24 },
    fortress_gate: { sheet: 'wave38Continent', sx: 660, sy: 134, sw: 118, sh: 76, drawH: 136, yOff: 22 },
    tea_table: { sheet: 'wave37World', sx: 260, sy: 17, sw: 120, sh: 94, drawH: 88, yOff: 18 },
    tea_lounge: { sheet: 'wave37World', sx: 388, sy: 16, sw: 120, sh: 95, drawH: 90, yOff: 18 },
    wine_counter: { sheet: 'wave37World', sx: 4, sy: 10, sw: 120, sh: 107, drawH: 116, yOff: 20 },
    wine_barrels: { sheet: 'wave37World', sx: 132, sy: 5, sw: 120, sh: 117, drawH: 92, yOff: 16 },
    rift_pagoda: { sheet: 'wave37World', sx: 9, sy: 132, sw: 109, sh: 120, drawH: 168, yOff: 24 },
    dragon_torii: { sheet: 'pnttWave1', sx: 369, sy: 67, sw: 95, sh: 75, drawH: 142, yOff: 22 },
    dragon_marble_pillar: { sheet: 'pnttWave1', sx: 9, sy: 148, sw: 34, sh: 75, drawH: 118, yOff: 18 },
    mossy_stele: { sheet: 'pnttWave1', sx: 55, sy: 149, sw: 38, sh: 58, drawH: 86, yOff: 16 },
    quykhu_arena_altar: { sheet: 'quyKhu', sx: 171, sy: 5, sw: 178, sh: 146, drawH: 174, yOff: 78 },
    quykhu_sea_gate: { sheet: 'quyKhu', sx: 357, sy: 8, sw: 130, sh: 107, drawH: 164, yOff: 24 },
    quykhu_rune_obelisk: { sheet: 'quyKhu', sx: 16, sy: 249, sw: 39, sh: 74, drawH: 108, yOff: 18 },
    moba_nexus_blue: { sheet: 'mobaNexusBlue', sx: 6, sy: 2, sw: 115, sh: 124, drawH: 152, yOff: 26 },
    moba_nexus_red: { sheet: 'mobaNexusRed', sx: 6, sy: 2, sw: 115, sh: 124, drawH: 152, yOff: 26 },
    moba_tower_blue: { sheet: 'mobaTowerBlue', sx: 13, sy: 2, sw: 70, sh: 140, drawH: 168, yOff: 24 },
    moba_tower_red: { sheet: 'mobaTowerRed', sx: 13, sy: 2, sw: 70, sh: 140, drawH: 168, yOff: 24 },
    moba_brush: { sheet: 'mobaBrush', sx: 1, sy: 1, sw: 62, sh: 62, drawH: 72, yOff: 16 },
    outpost_beacon: { sheet: 'prop_beacon', sx: 12, sy: 2, sw: 56, sh: 116, drawH: 132, yOff: 20 },
    treasure_sampan: { sheet: 'prop_carriage', sx: 0, sy: 0, sw: 112, sh: 84, drawH: 86, yOff: 24 },
  };

  const atlasSpec = tvkAtlasPropMap[prop.kind];
  const atlasImg = atlasSpec ? getSheetImage(atlasSpec.sheet) : null;
  if (atlasSpec && atlasImg) {
    const drawH = atlasSpec.drawH;
    const drawW = (atlasSpec.sw / Math.max(1, atlasSpec.sh)) * drawH;
    const drawX = Math.round(rx - drawW / 2);
    const drawY = Math.round(ry - drawH + atlasSpec.yOff);
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    ctx.ellipse(rx, ry + atlasSpec.yOff - 7, Math.max(10, drawW * 0.38), Math.min(16, Math.max(4, drawW * 0.14)), 0, 0, Math.PI * 2);
    ctx.fill();

    if (atlasSpec.crimsonTint) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(239, 68, 68, 0.28)';
      ctx.beginPath();
      ctx.ellipse(rx, ry - drawH * 0.35, 28, 46, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (prop.kind === 'red_lantern' || prop.kind === 'stone_lantern') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = prop.kind === 'red_lantern' ? 'rgba(251, 146, 60, 0.22)' : 'rgba(253, 224, 71, 0.18)';
      ctx.beginPath();
      ctx.arc(rx, drawY + drawH * 0.32, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.imageSmoothingEnabled = false;
    const swayKind =
      prop.kind === 'peach_tree' || prop.kind === 'pine_tree' || prop.kind === 'bamboo' || prop.kind === 'red_lantern';
    if (swayKind) {
      const swayAmt = prop.kind === 'bamboo' ? 0.035 : prop.kind === 'red_lantern' ? 0.025 : 0.022;
      const sway = Math.sin(timeMs * 0.0018 + prop.tx * 0.7 + prop.ty * 0.4) * swayAmt;
      const baseY = drawY + drawH;
      ctx.save();
      ctx.translate(rx, baseY);
      ctx.transform(1, 0, sway, 1, 0, 0);
      ctx.drawImage(atlasImg, atlasSpec.sx, atlasSpec.sy, atlasSpec.sw, atlasSpec.sh, -drawW / 2, -drawH, drawW, drawH);
      ctx.restore();
    } else {
      ctx.drawImage(atlasImg, atlasSpec.sx, atlasSpec.sy, atlasSpec.sw, atlasSpec.sh, drawX, drawY, drawW, drawH);
    }

    if (prop.kind === 'cauldron') {
      const rise = (timeMs * 0.025) % 24;
      ctx.fillStyle = `rgba(190, 242, 100, ${(0.65 * (1 - rise / 24)).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(rx + Math.sin(timeMs * 0.005) * 4, drawY + 4 - rise, 5.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.kind === 'crystal_ore' || prop.kind === 'spirit_farm') {
      const toolsImg = getSheetImage('miningFarmTools');
      if (toolsImg) {
        const bobTool = Math.sin(timeMs * 0.0045 + prop.tx) * 3.5;
        const toolCol =
          prop.kind === 'crystal_ore'
            ? (prop.tx + prop.ty) % 2 === 0
              ? 3
              : 2
            : (Math.floor(timeMs / 2400) + prop.tx) % 4 === 3
              ? 6
              : 5;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(toolsImg, toolCol * 24, 0, 24, 24, Math.round(rx - 12), Math.round(drawY - 26 + bobTool), 24, 24);
      }
    }

    if (prop.label) {
      const labelY = drawY - 6;
      ctx.font = '700 11px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(0,0,0,0.92)';
      ctx.lineWidth = 3.5;
      ctx.strokeText(prop.label, rx, labelY);
      ctx.fillStyle = prop.kind === 'crystal_ore' ? '#67e8f9' : prop.kind === 'blood_pillar' ? '#fca5a5' : '#fde68a';
      ctx.fillText(prop.label, rx, labelY);
    }
    ctx.restore();
  }
}

export function drawCompanionPet(
  ctx: CanvasRenderingContext2D,
  petId: string,
  ownerX: number,
  ownerY: number,
  ownerDir: Direction,
  timeMs: number,
  overridePos?: { x: number; y: number }
): void {
  const pet = PETS.find((p) => p.id === petId) ?? PETS[0];
  const offX = ownerDir === 'left' ? 34 : -34;
  const hover = Math.sin(timeMs * 0.0058) * 4.5;
  const pxPos = Math.round(overridePos ? overridePos.x : ownerX + offX);
  const pyPos = Math.round((overridePos ? overridePos.y : ownerY + 4) + hover);

  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(pxPos, (overridePos ? overridePos.y : ownerY) + 12, 12, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = pet.colorPrimary;
  ctx.globalAlpha = 0.35 + Math.sin(timeMs * 0.007) * 0.15;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(pxPos, pyPos - 10, 18, 9, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  const pets96Img = getSheetImage('pets96');
  const petsImg = getSheetImage('pets');
  const walkImg = getSheetImage('walk');
  if (pets96Img && (petId === 'thanh_loan' || petId === 'han_bang_ky_lan')) {
    // Authentic 96x96 2-frame Idle + Swoop/Leap action sprite from tvk_spirit_pets_96_atlas.png (384x192, 2x4 grid)!
    const actionFrame = Math.floor(timeMs / 420) % 4 === 3 ? 1 : 0;
    const [pRow, pBaseCol]: [number, number] = petId === 'thanh_loan' ? [0, 0] : [1, 0];
    ctx.save();
    ctx.translate(pxPos, pyPos + 4);
    if (ownerDir === 'left') ctx.scale(-1, 1);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(pets96Img, (pBaseCol + actionFrame) * 96, pRow * 96, 96, 96, -26, -46, 52, 52);
    ctx.restore();
  } else if (petsImg) {
    const pFrame = Math.floor(timeMs / 210) % 3;
    const [pRow, pBaseCol]: [number, number] =
      petId === 'tieu_thanh_long'
        ? [0, 0]
        : petId === 'han_bang_ky_lan'
          ? [1, 0]
          : petId === 'thanh_loan'
            ? [2, 0]
            : [1, 3];
    ctx.save();
    ctx.translate(pxPos, pyPos + 4);
    if (ownerDir === 'left') ctx.scale(-1, 1);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(petsImg, (pBaseCol + pFrame) * 64, pRow * 64, 64, 64, -24, -42, 48, 48);
    ctx.restore();
  } else if (walkImg) {
    ctx.save();
    ctx.translate(pxPos, pyPos + 4);
    if (ownerDir === 'left') ctx.scale(-1, 1);
    ctx.imageSmoothingEnabled = false;
    if (petId === 'huyen_vu_quy' || petId === 'han_bang_ky_lan') {
      const tf = Math.floor(timeMs / 280) % 2 === 0 ? WALK_SHEET_SPECIALS.turtle_0 : WALK_SHEET_SPECIALS.turtle_1;
      ctx.drawImage(walkImg, tf.x, tf.y, tf.w, tf.h, -23, -38, 46, 46);
    } else if (petId === 'tieu_thanh_long') {
      const dr = WALK_SHEET_SPECIALS.winged_dragon;
      ctx.drawImage(walkImg, dr.x, dr.y, dr.w, dr.h, -24, -42, 48, 48);
    } else {
      const foxRect = petId === 'thanh_loan' ? WALK_SHEET_SPECIALS.nine_tail_violet : WALK_SHEET_SPECIALS.nine_tail_white;
      ctx.drawImage(walkImg, foxRect.x, foxRect.y, foxRect.w, foxRect.h, -23, -40, 46, 46);
    }
    ctx.restore();
  }

  ctx.font = '700 9.5px "Be Vietnam Pro", sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeStyle = 'rgba(0,0,0,0.9)';
  ctx.lineWidth = 3;
  ctx.strokeText(pet.name, pxPos, pyPos - 36);
  ctx.fillStyle = pet.colorPrimary;
  ctx.fillText(pet.name, pxPos, pyPos - 36);
  ctx.restore();
}
