import type { Appearance, Direction, SectId } from '../../../shared/types.js';
import { getSect } from '../../../shared/sects.js';

// ============================================================================
// AUTHENTIC FULL-RESOLUTION TRANSPARENT PNG SPRITE-SHEET & PAPER-DOLL ATLAS
// Loads directly from /assets/tvk/ (100% uncompressed original resolution!):
//   - walk      : /assets/tvk/chibi_world_atlas.png                 (576x570 : 16-col 4-dir walk cycles)
//   - master    : /assets/tvk/noble_paperdoll_atlas.png             (1024x2024: exact 128x184 8x11 Paper-Doll & 10 weapons!)
//   - chibi     : /assets/tvk/chibi_heroic_paperdoll_v39_atlas.png  (896x736 : exact 128x184 7x4 Chibi busts)
//   - skills    : /assets/tvk/class_skills_atlas.png                (288x480 : exact 48x48 6x10 Class Skill Icons!)
//   - slashVfx  : /assets/tvk/vfx_crescent_slashes_v2_atlas.png     (522x522 : 4-row elemental crescent slash waves!)
//   - dragon    : /assets/tvk/sunday_dragon_v62_atlas.png           (384x128 : 5-part modular transparent Dragon Boss!)
//   - tiles     : /assets/tvk/ground_tiles_atlas.png                (128x176 : 8x11 16x16 world biome ground tiles!)
//   - pets      : /assets/tvk/spirit_pets_true_v1_atlas.png         (384x192 : 6x3 64x64 animated spirit pets!)
// ============================================================================

export type SheetId =
  | 'walk'
  | 'master'
  | 'chibi'
  | 'modular'
  | 'skills'
  | 'skillHud'
  | 'itemsV4'
  | 'shopCons'
  | 'uiIcons'
  | 'artifacts'
  | 'slashVfx'
  | 'vfxSkills'
  | 'vfxSkillsB'
  | 'vfxProj'
  | 'vfxFireTornado'
  | 'vfxFrostWhirl'
  | 'vfxInkSeal'
  | 'vfxLightTree'
  | 'vfxTrapRune'
  | 'cultivationRituals'
  | 'breakthroughAnomalies'
  | 'dragon'
  | 'animatedBeasts'
  | 'worldBoss21h'
  | 'monstersBosses'
  | 'beastsV62'
  | 'raidBosses'
  | 'chinhdaoVfx'
  | 'cotuVfx'
  | 'thuyKinh3d'
  | 'bossPalmStamp'
  | 'bossPlaque'
  | 'titlePlaques'
  | 'wings'
  | 'backCosmetics'
  | 'fashionMounts'
  | 'mountsV2'
  | 'tiles'
  | 'pets'
  | 'villageProps'
  | 'imperialProps'
  | 'world16'
  | 'wave37World'
  | 'biomeSnow'
  | 'biomesV3'
  | 'quyKhu'
  | 'pnttWave1'
  | 'prop_vbc'
  | 'prop_altar'
  | 'prop_stall'
  | 'prop_pavilion'
  | 'prop_willow'
  | 'prop_ancient_tree'
  | 'prop_stele'
  | 'prop_arch'
  | 'prop_boat'
  | 'prop_pier'
  | 'prop_notice'
  | 'prop_signpost'
  | 'prop_beacon'
  | 'prop_carriage'
  | 'prop_kunpeng'
  | 'hd2dV32'
  | 'homesteadV73'
  | 'vertexQuyKhu'
  | 'wave38Continent'
  | 'continentVignettes'
  | 'diTuongVfx'
  | 'wave37Crescent'
  | 'hudKitV2'
  | 'equipChromeV31'
  | 'vfxSwordJade'
  | 'vfxCrimsonFlame'
  | 'vfxFrostWind'
  | 'vfxLightning9'
  | 'vfxMaDao'
  | 'miningFarmTools'
  | 'mobaNexusBlue'
  | 'mobaNexusRed'
  | 'mobaTowerBlue'
  | 'mobaTowerRed'
  | 'mobaMageBlue'
  | 'mobaMageRed'
  | 'mobaMinionBlue'
  | 'mobaMinionRed'
  | 'mobaBrush'
  | 'zoneDioramas'
  | 'pets96'
  | 'mountsWingsShowcase'
  | 'flyingMountsGyro'
  | 'backWings128'
  | 'paperdollWingsStrip'
  | 'propLotusLamp'
  | 'mobUpperFox'
  | 'mobUpperPhoenix'
  | 'mobUpperGuard'
  | 'mobUpperWraith'
  | 'bossCoralTurtle'
  | 'mobileHudChrome';

const SHEET_URLS: Record<SheetId, string> = {
  walk: '/assets/tvk/chibi_world_atlas.png',
  master: '/assets/tvk/noble_paperdoll_atlas.png',
  chibi: '/assets/tvk/chibi_heroic_paperdoll_v39_atlas.png',
  modular: '/assets/tvk/modular_paperdoll_atlas.png',
  skills: '/assets/tvk/class_skills_atlas.png',
  skillHud: '/assets/tvk/skill_hud_atlas.png',
  itemsV4: '/assets/tvk/items_v4_atlas.png',
  shopCons: '/assets/tvk/shop_consumables_16bit_atlas.png',
  uiIcons: '/assets/tvk/bhl_ui_icons_atlas.png',
  artifacts: '/assets/tvk/artifacts_hd_atlas.png',
  slashVfx: '/assets/tvk/vfx_crescent_slashes_v2_atlas.png',
  vfxSkills: '/assets/tvk/vfx_skills_atlas.png',
  vfxSkillsB: '/assets/tvk/vfx_skills_b_atlas.png',
  vfxProj: '/assets/tvk/vfx_projectiles_16bit_atlas.png',
  vfxFireTornado: '/assets/tvk/vfx_fire_tornado_sheet.png',
  vfxFrostWhirl: '/assets/tvk/vfx_frost_whirlpool_16bit.png',
  vfxInkSeal: '/assets/tvk/vfx_ink_taiji_seal_16bit.png',
  vfxLightTree: '/assets/tvk/vfx_lightning_tree_16bit.png',
  vfxTrapRune: '/assets/tvk/thunder_trap_rune.png',
  cultivationRituals: '/assets/tvk/cultivation_rituals_v1_atlas.png',
  breakthroughAnomalies: '/assets/tvk/breakthrough_anomalies_v1_atlas.png',
  dragon: '/assets/tvk/sunday_dragon_v62_atlas.png',
  animatedBeasts: '/assets/tvk/animated_beasts_atlas.png',
  worldBoss21h: '/assets/tvk/world_boss_21h_atlas.png',
  monstersBosses: '/assets/tvk/monsters_bosses_atlas.png',
  beastsV62: '/assets/tvk/beasts_expansion_v62_atlas.png',
  raidBosses: '/assets/tvk/raid_bosses_atlas.png',
  chinhdaoVfx: '/assets/tvk/chinhdao_vfx_atlas.png',
  cotuVfx: '/assets/tvk/cotu_vfx_atlas.png',
  thuyKinh3d: '/assets/tvk/thuy_kinh_3d2d_atlas.png',
  bossPalmStamp: '/assets/tvk/boss_palm_stamp_16bit.png',
  bossPlaque: '/assets/tvk/boss_overhead_plaque_16bit.png',
  titlePlaques: '/assets/tvk/title_plaques_atlas.png',
  wings: '/assets/tvk/wings_atlas.png',
  backCosmetics: '/assets/tvk/premium_back_cosmetics_v52_atlas.png',
  fashionMounts: '/assets/tvk/fashion_mounts_wings_atlas.png',
  mountsV2: '/assets/tvk/mounts_v2_atlas.png',
  tiles: '/assets/tvk/ground_tiles_atlas.png',
  pets: '/assets/tvk/spirit_pets_true_v1_atlas.png',
  villageProps: '/assets/tvk/bhl_village_life_props_atlas.png',
  imperialProps: '/assets/tvk/imperial_modular_atlas.png',
  world16: '/assets/tvk/bhl_world_16bit_atlas.png',
  wave37World: '/assets/tvk/wave37_world_atlas.png',
  biomeSnow: '/assets/tvk/biome_overhaul_atlas.png',
  biomesV3: '/assets/tvk/v3_biomes_atlas.png',
  quyKhu: '/assets/tvk/quy_khu_atlas.png',
  pnttWave1: '/assets/tvk/pntt_wave1_atlas.png',
  prop_vbc: '/assets/tvk/van_bao_cac_3f.png',
  prop_altar: '/assets/tvk/ancient_formation_altar.png',
  prop_stall: '/assets/tvk/peach_stall_front.png',
  prop_pavilion: '/assets/tvk/hoan_bao_phuong_pavilion.png',
  prop_willow: '/assets/tvk/lake_willow.png',
  prop_ancient_tree: '/assets/tvk/linh_thu_ancient_tree.png',
  prop_stele: '/assets/tvk/phong_dia_stele.png',
  prop_arch: '/assets/tvk/truc_ho_bamboo_gate.png',
  prop_boat: '/assets/tvk/fishing_boat.png',
  prop_pier: '/assets/tvk/fishing_pier.png',
  prop_notice: '/assets/tvk/notice_board_front.png',
  prop_signpost: '/assets/tvk/signpost_east.png',
  prop_beacon: '/assets/tvk/outpost_beacon.png',
  prop_carriage: '/assets/tvk/escort_spirit_carriage.png',
  prop_kunpeng: '/assets/tvk/kun_peng_leviathan.png',
  hd2dV32: '/assets/tvk/hd2d_v32_prototypes_atlas.png',
  homesteadV73: '/assets/tvk/homestead_sect_v73_atlas.png',
  vertexQuyKhu: '/assets/tvk/vertex_v73_quykhu_atlas.png',
  wave38Continent: '/assets/tvk/wave38_continent_atlas.png',
  continentVignettes: '/assets/tvk/continent_vignettes_atlas.png',
  diTuongVfx: '/assets/tvk/di_tuong_vfx_v52_atlas.png',
  wave37Crescent: '/assets/tvk/wave37_crescent_atlas.png',
  hudKitV2: '/assets/tvk/bhl_panel_hud_kit_v2_atlas.png',
  equipChromeV31: '/assets/tvk/bhl_equip_chrome_v31_atlas.png',
  vfxSwordJade: '/assets/tvk/sword_qi_jade_sheet.png',
  vfxCrimsonFlame: '/assets/tvk/crimson_flame_earth_sheet.png',
  vfxFrostWind: '/assets/tvk/frost_wind_ink_sheet.png',
  vfxLightning9: '/assets/tvk/lightning_nine_heavens_sheet.png',
  vfxMaDao: '/assets/tvk/ma_dao_blood_soul_gu_sheet.png',
  miningFarmTools: '/assets/tvk/mining_farm_tools_16bit.png',
  mobaNexusBlue: '/assets/tvk/moba_nexus_blue.png',
  mobaNexusRed: '/assets/tvk/moba_nexus_red.png',
  mobaTowerBlue: '/assets/tvk/moba_tower_blue.png',
  mobaTowerRed: '/assets/tvk/moba_tower_red.png',
  mobaMageBlue: '/assets/tvk/moba_mage_blue.png',
  mobaMageRed: '/assets/tvk/moba_mage_red.png',
  mobaMinionBlue: '/assets/tvk/moba_minion_blue.png',
  mobaMinionRed: '/assets/tvk/moba_minion_red.png',
  mobaBrush: '/assets/tvk/moba_brush_tile.png',
  zoneDioramas: '/assets/tvk/tvk_zone_dioramas_atlas.png',
  pets96: '/assets/tvk/tvk_spirit_pets_96_atlas.png',
  mountsWingsShowcase: '/assets/tvk/tvk_mounts_wings_showcase.png',
  flyingMountsGyro: '/assets/tvk/tvk_flying_mounts_gyro_atlas.png',
  backWings128: '/assets/tvk/tvk_back_wings_128_atlas.png',
  paperdollWingsStrip: '/assets/tvk/tvk_paperdoll_wings_strip.png',
  propLotusLamp: '/assets/tvk/prop_lien_hoa_linh_dang.png',
  mobUpperFox: '/assets/tvk/mob_upper_fox_sovereign.png',
  mobUpperPhoenix: '/assets/tvk/mob_upper_fire_phoenix.png',
  mobUpperGuard: '/assets/tvk/mob_upper_celestial_guard.png',
  mobUpperWraith: '/assets/tvk/mob_upper_sword_wraith.png',
  bossCoralTurtle: '/assets/tvk/boss_san_ho_linh_quy.png',
  mobileHudChrome: '/assets/tvk/mobile_hud_chrome_v1_atlas.png',
};

const sheetImages = new Map<SheetId, HTMLImageElement>();
const sheetLoading = new Set<SheetId>();
const sheetListeners = new Set<() => void>();

export function subscribeAuthenticSheets(cb: () => void): () => void {
  sheetListeners.add(cb);
  return () => {
    sheetListeners.delete(cb);
  };
}

export function getSheetImage(id: SheetId): HTMLImageElement | null {
  const hit = sheetImages.get(id);
  if (hit) return hit;
  if (!sheetLoading.has(id)) {
    sheetLoading.add(id);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      sheetImages.set(id, img);
      sheetListeners.forEach((fn) => fn());
    };
    img.src = SHEET_URLS[id];
  }
  return null;
}

export function preloadAuthenticSheets(): void {
  (Object.keys(SHEET_URLS) as SheetId[]).forEach((k) => {
    void getSheetImage(k);
  });
}

if (typeof window !== 'undefined') {
  preloadAuthenticSheets();
}

// ==================== COLOR & PIXEL TINTING HELPERS ====================
function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) * 0.5;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return [h / 6, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s === 0) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
    Math.round(hue2rgb(p, q, h) * 255),
    Math.round(hue2rgb(p, q, h - 1 / 3) * 255),
  ];
}

function parseHexHsl(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [0.58, 0.5, 0.5];
  const num = parseInt(clean, 16);
  return rgbToHsl((num >> 16) & 255, (num >> 8) & 255, num & 255);
}

// ==================== 1. CHIBI_WORLD_ATLAS.PNG (576x570) 16-COL 4-DIR WALK ATLAS ====================
export type WalkArchetype =
  | 'fairy_jade'      // Row 0 : Jade-Mint Long-Ribbon Fairy Female
  | 'swordsman_dark'  // Row 1 : High-Ponytail Dark-Teal Martial Swordsman
  | 'demoness_white'  // Row 2 : Red-Horned White-Hair Demoness (A Nghiên / Female Ma)
  | 'daoist_blue'     // Row 3 : Blue-White Young Daoist Steward (Lý Mộc / Male Chính)
  | 'elder_purple'    // Row 4 : White-Bearded Purple-Gold Elder (Thiên Cơ Lão Nhân)
  | 'envoy_crimson'   // Row 5 : Crimson-Gold Official / Envoy (Tông Môn Sứ Giả)
  | 'mistress_green'  // Row 6 : Emerald-White Female Pavilion Mistress (Tô Mị Nương)
  | 'martial_master'  // Row 7 : Muscular Martial Master (Giáo Đầu / Võ Đài Sứ)
  | 'cultist_wolf'    // Row 8 : Crimson-Hooded Sword Cultist / Linh Lâm Yêu Lang
  | 'novice_male'     // Row 10: Tan Novice Male Cultivator
  | 'general_armor'   // Row 11: Bronze-Gold Armored General
  | 'demon_male';     // Row 12: White-Hair Crimson-Obsidian Male Ma Đạo

const WALK_ROW_SPEC: Record<WalkArchetype, { y: number; h: number }> = {
  fairy_jade: { y: 0, h: 42 },
  swordsman_dark: { y: 42, h: 42 },
  demoness_white: { y: 84, h: 42 },
  daoist_blue: { y: 126, h: 42 },
  elder_purple: { y: 168, h: 42 },
  envoy_crimson: { y: 210, h: 42 },
  mistress_green: { y: 252, h: 42 },
  martial_master: { y: 294, h: 42 },
  cultist_wolf: { y: 336, h: 41 },
  novice_male: { y: 444, h: 42 },
  general_armor: { y: 486, h: 42 },
  demon_male: { y: 528, h: 42 },
};

export const WALK_CELL_W = 36;

export function selectPlayerWalkArchetype(appearance: Appearance, sectId: SectId): WalkArchetype {
  const sect = getSect(sectId);
  const isMa = sect.faction === 'ma' || (appearance.gender === 'nam' && appearance.crownStyle === 3);
  if (appearance.gender === 'nu') {
    if (isMa) return 'demoness_white';
    if (appearance.robeStyle >= 2) return 'mistress_green';
    return 'fairy_jade';
  }
  if (isMa) return 'demon_male';
  if (appearance.robeStyle === 1 || sectId === 'quyen') return 'general_armor';
  if (appearance.hairStyle === 1 || sectId === 'dao') return 'swordsman_dark';
  if (appearance.robeStyle >= 2 && appearance.robeColor === '#d6c7b2') return 'novice_male';
  return 'daoist_blue';
}

const tintedWalkRowCache = new Map<string, HTMLCanvasElement>();

export function getWalkRowSource(
  archetype: WalkArchetype,
  robeColor?: string,
  hairColor?: string
): { source: CanvasImageSource; sy: number; sh: number } | null {
  const sheet = getSheetImage('walk');
  if (!sheet) return null;
  const spec = WALK_ROW_SPEC[archetype];

  if (!robeColor && !hairColor) {
    return { source: sheet, sy: spec.y, sh: spec.h };
  }

  const key = `${archetype}_${robeColor ?? ''}_${hairColor ?? ''}`;
  const cached = tintedWalkRowCache.get(key);
  if (cached) return { source: cached, sy: 0, sh: spec.h };

  if (tintedWalkRowCache.size > 64) {
    const oldest = tintedWalkRowCache.keys().next().value;
    if (oldest) tintedWalkRowCache.delete(oldest);
  }

  const c = document.createElement('canvas');
  c.width = 576;
  c.height = spec.h;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sheet, 0, spec.y, 576, spec.h, 0, 0, 576, spec.h);

  const imgData = ctx.getImageData(0, 0, 576, spec.h);
  const d = imgData.data;
  const [tRobeH, tRobeS, tRobeL] = robeColor ? parseHexHsl(robeColor) : [0, 0, 0.5];
  const [tHairH, tHairS, tHairL] = hairColor ? parseHexHsl(hairColor) : [0, 0, 0.15];
  const hasCustomHair =
    Boolean(hairColor) &&
    !['#1c2030', '#1e2436', '#0f172a', '#1e293b', '#1e1b2e'].includes((hairColor ?? '').toLowerCase());

  for (let y = 0; y < spec.h; y++) {
    const yRatio = y / spec.h;
    for (let x = 0; x < 576; x++) {
      const o = (y * 576 + x) * 4;
      if (d[o + 3] < 20) continue;
      const r = d[o];
      const g = d[o + 1];
      const b = d[o + 2];
      const [ph, ps, pl] = rgbToHsl(r, g, b);
      if (pl < 0.11) continue;

      const isWarmSkin =
        r > g + 14 && g > b + 8 && r > 145 && ph >= 0.025 && ph <= 0.115 && ps < 0.68;
      if (isWarmSkin) continue;

      if (archetype === 'demoness_white' && yRatio < 0.25 && r > 150 && g < 70) continue;

      const isWhiteHairRow = archetype === 'demoness_white' || archetype === 'demon_male';
      if (yRatio < 0.48 && ((isWhiteHairRow && ps < 0.22 && pl > 0.5) || (hasCustomHair && pl < 0.36 && ps < 0.38))) {
        if (hairColor) {
          const baseRef = isWhiteHairRow ? 0.78 : 0.2;
          const nl = Math.max(0.12, Math.min(0.93, pl + (tHairL - baseRef) * 0.78));
          const [nr, ng, nb] = hslToRgb(tHairH, Math.min(0.75, tHairS * 0.9), nl);
          d[o] = nr;
          d[o + 1] = ng;
          d[o + 2] = nb;
        }
        continue;
      }

      if (robeColor && yRatio >= 0.43 && yRatio <= 0.91) {
        if (ph >= 0.1 && ph <= 0.16 && ps > 0.5 && pl > 0.4) continue;
        if (isWhiteHairRow && yRatio < 0.72 && ps < 0.16 && pl > 0.62) {
          if (hairColor && hasCustomHair) {
            const nl = Math.max(0.14, Math.min(0.92, pl + (tHairL - 0.78) * 0.75));
            const [nr, ng, nb] = hslToRgb(tHairH, Math.min(0.72, tHairS * 0.85), nl);
            d[o] = nr;
            d[o + 1] = ng;
            d[o + 2] = nb;
          }
          continue;
        }
        const baseRefL =
          archetype === 'demoness_white' || archetype === 'demon_male' || archetype === 'swordsman_dark' ? 0.28 : 0.56;
        const nl = Math.max(0.13, Math.min(0.92, pl + (tRobeL - baseRefL) * 0.55));
        const ns = Math.max(0.1, Math.min(0.86, tRobeS * 0.78 + ps * 0.22));
        const [nr, ng, nb] = hslToRgb(tRobeH, ns, nl);
        d[o] = nr;
        d[o + 1] = ng;
        d[o + 2] = nb;
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  tintedWalkRowCache.set(key, c);
  return { source: c, sy: 0, sh: spec.h };
}

export function resolveWalkFrame(
  dir: Direction,
  moving: boolean,
  atkP: number,
  timeMs: number
): { col: number; flipX: boolean } {
  const stepIdx4 = atkP > 0.18 && atkP < 0.75 ? 1 : moving ? Math.floor(timeMs / 105) % 4 : 0;
  const stepIdx8 = atkP > 0.18 && atkP < 0.75 ? 2 : moving ? Math.floor(timeMs / 82) % 8 : 0;

  if (dir === 'down') return { col: stepIdx4, flipX: false };
  if (dir === 'up') return { col: 4 + stepIdx4, flipX: false };
  if (dir === 'right') return { col: 8 + stepIdx8, flipX: false };
  return { col: 8 + stepIdx8, flipX: true };
}

export const WALK_SHEET_SPECIALS = {
  turtle_0: { x: 2, y: 382, w: 50, h: 60 },
  turtle_1: { x: 57, y: 382, w: 52, h: 60 },
  flying_sword_0: { x: 115, y: 382, w: 60, h: 60 },
  flying_sword_1: { x: 179, y: 382, w: 60, h: 60 },
  nine_tail_white: { x: 247, y: 382, w: 49, h: 60 },
  nine_tail_violet: { x: 305, y: 382, w: 50, h: 60 },
  winged_dragon: { x: 368, y: 382, w: 58, h: 60 },
} as const;

// In-world 36x42 Modular Overlays from modular_paperdoll_atlas.png (exact same 36x42 cell grid as chibi_world_atlas.png!)
export const MODULAR_WALK_OVERLAYS = {
  back_cloak: { x: 110, y: 876, w: 36, h: 42 },
  back_quiver: { x: 258, y: 876, w: 36, h: 42 },
  back_gourd: { x: 406, y: 876, w: 36, h: 42 },
  back_halo: { x: 554, y: 876, w: 36, h: 42 },
  hat_tiara: { x: 702, y: 876, w: 36, h: 42 },
  hat_guan: { x: 0, y: 1022, w: 36, h: 42 },
  hat_bamboo: { x: 148, y: 1022, w: 36, h: 42 },
  hat_phoenix: { x: 296, y: 1022, w: 36, h: 42 },
} as const;

// ==================== 2. EXACT 2X HD WEAPONS IN NOBLE_PAPERDOLL_ATLAS.PNG (1024x2024) ====================
export interface WeaponSheetRect {
  x: number;
  y: number;
  w: number;
  h: number;
  pivotX: number;
  pivotY: number;
  naturalAngleOffset: number;
}

export const AUTHENTIC_WEAPONS: Record<SectId, WeaponSheetRect> = {
  kiem: { x: 794, y: 1378, w: 21, h: 93, pivotX: 10, pivotY: 75, naturalAngleOffset: 0 },
  dao: { x: 915, y: 1377, w: 27, h: 84, pivotX: 13, pivotY: 68, naturalAngleOffset: 0 },
  truong: { x: 11, y: 1512, w: 39, h: 126, pivotX: 19, pivotY: 88, naturalAngleOffset: 0 },
  quyen: { x: 154, y: 1569, w: 33, h: 26, pivotX: 16, pivotY: 13, naturalAngleOffset: 0 },
  cung: { x: 270, y: 1539, w: 30, h: 86, pivotX: 12, pivotY: 43, naturalAngleOffset: 0 },
  phien: { x: 393, y: 1567, w: 43, h: 44, pivotX: 10, pivotY: 36, naturalAngleOffset: 0.35 },
  but: { x: 535, y: 1553, w: 19, h: 88, pivotX: 9, pivotY: 60, naturalAngleOffset: 0 },
  huyet_liem: { x: 640, y: 1548, w: 69, h: 102, pivotX: 18, pivotY: 75, naturalAngleOffset: 0 },
  hon_phien: { x: 777, y: 1517, w: 41, h: 122, pivotX: 20, pivotY: 90, naturalAngleOffset: 0 },
  doc_cham: { x: 906, y: 1568, w: 44, h: 52, pivotX: 22, pivotY: 42, naturalAngleOffset: 0 },
};

// ==================== 3. LAYERED 128x184 SHOWCASE PAPER-DOLL COMPOSITOR (1024x2024, 8x11 INTEGER GRID!) ====================
export const MASTER_CELL_W = 128;
export const MASTER_CELL_H = 184;

function masterCellRect(row: number, col: number): { sx: number; sy: number; sw: number; sh: number } {
  return { sx: col * MASTER_CELL_W, sy: row * MASTER_CELL_H, sw: MASTER_CELL_W, sh: MASTER_CELL_H };
}

const SHOWCASE_ROBES: Array<{ r: number; c0: number; c1: number; female: boolean; ma: boolean }> = [
  { r: 1, c0: 2, c1: 3, female: false, ma: false }, // 0: Blue-White & Gold Thanh Vân Sword Robe
  { r: 1, c0: 4, c1: 5, female: true, ma: false },  // 1: Jade-Coral Ribbon Fairy Gown
  { r: 1, c0: 6, c1: 7, female: false, ma: false }, // 2: Midnight-Purple Star Immortal Robe
  { r: 2, c0: 0, c1: 1, female: false, ma: true },  // 3: Crimson-Gold Demon Lord Robe
  { r: 2, c0: 2, c1: 3, female: false, ma: true },  // 4: Obsidian-Bronze Battle Armor
  { r: 2, c0: 4, c1: 5, female: false, ma: false }, // 5: Golden Imperial Dragon Robe
  { r: 2, c0: 6, c1: 7, female: false, ma: false }, // 6: Snow-White Jade Immortal Hanfu
  { r: 3, c0: 0, c1: 1, female: true, ma: false },  // 7: Sky-Blue Celestial Fairy Gown
  { r: 3, c0: 2, c1: 3, female: true, ma: false },  // 8: Sakura-Pink Celestial Fairy Gown
];

const SHOWCASE_HAIRS: Array<[number, number, number, number]> = [
  [4, 0, 4, 1], // 0: Classic Daoist Topknot with Pin
  [3, 4, 3, 5], // 1: High Red-Ribbon Swordsman Ponytail
  [3, 6, 3, 7], // 2: Long Parted Flowing Immortal Hair
  [5, 0, 5, 1], // 3: Wild Spiky Martial Mane
  [4, 6, 4, 7], // 4: Female Jade-Pin Elegant Updo
  [4, 4, 4, 5], // 5: Twin Fairy Buns with Tassels
  [4, 2, 4, 3], // 6: Jade-Crown Long Immortal Hair
  [5, 2, 5, 3], // 7: Crimson-Horned Demon Hair
  [5, 4, 5, 5], // 8: Golden-Headband Warrior Hair
  [5, 6, 5, 7], // 9: High Swept Noble Hair
  [6, 0, 6, 1], // 10: Sleek Bangs
  [6, 2, 6, 3], // 11: Twin Braids
];

const showcaseFrameCache = new Map<string, HTMLCanvasElement>();

function tintGrayscaleLayer128(
  ctx: CanvasRenderingContext2D,
  sheet: HTMLImageElement,
  rect: { sx: number; sy: number; sw: number; sh: number },
  targetHex: string,
  preserveRedHorns = false,
  offsetX = 0,
  offsetY = 0,
  clipTopAboveY = 0
): void {
  const tmp = document.createElement('canvas');
  tmp.width = MASTER_CELL_W;
  tmp.height = MASTER_CELL_H;
  const tctx = tmp.getContext('2d', { willReadFrequently: true })!;
  tctx.imageSmoothingEnabled = false;
  tctx.drawImage(sheet, rect.sx, rect.sy, rect.sw, rect.sh, 0, 0, MASTER_CELL_W, MASTER_CELL_H);

  const id = tctx.getImageData(0, 0, MASTER_CELL_W, MASTER_CELL_H);
  const d = id.data;
  const [th, ts, tl] = parseHexHsl(targetHex);

  for (let y = 0; y < MASTER_CELL_H; y++) {
    for (let x = 0; x < MASTER_CELL_W; x++) {
      const i = (y * MASTER_CELL_W + x) * 4;
      if (d[i + 3] < 16) continue;
      if (clipTopAboveY > 0 && y < clipTopAboveY) {
        d[i + 3] = 0;
        continue;
      }
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];
      const [, ps, pl] = rgbToHsl(r, g, b);
      if (pl < 0.1) continue;
      if ((preserveRedHorns || ps > 0.42) && ((r > g + 35 && r > b + 25) || (g > r + 25 && ps > 0.35))) {
        continue;
      }
      const nl = Math.max(0.08, Math.min(0.94, pl * (0.38 + tl * 0.95)));
      const ns = Math.min(0.85, ts * 0.9 + 0.06);
      const [nr, ng, nb] = hslToRgb(th, ns, nl);
      d[i] = nr;
      d[i + 1] = ng;
      d[i + 2] = nb;
    }
  }

  tctx.putImageData(id, 0, 0);
  ctx.drawImage(tmp, Math.round(offsetX), Math.round(offsetY));
}

function selectShowcaseRobeIndex(appearance: Appearance, sectId: SectId): number {
  const sect = getSect(sectId);
  const rc = appearance.robeColor.toLowerCase();
  if (appearance.gender === 'nu') {
    if (rc.includes('f472') || rc.includes('ec48') || rc.includes('fbc') || rc === '#881337' || rc === '#3d1522') return 8;
    if (rc.includes('38bd') || rc.includes('dbeafe') || rc.includes('0284') || rc === '#1d3b5c') return 7;
    return 1;
  }
  if (sect.faction === 'ma' || appearance.crownStyle === 3 || rc === '#241826' || rc === '#3d1522' || rc === '#7f1d1d') {
    return appearance.robeStyle === 1 ? 4 : 3;
  }
  if (appearance.robeStyle === 1) return 4;
  if (rc === '#f8fafc' || rc === '#e2e8f0' || rc === '#d8e8f8') return 6;
  if (rc.includes('eab3') || rc.includes('facc') || rc.includes('d977')) return 5;
  if (rc.includes('6d28') || rc.includes('4c1d') || rc.includes('312e')) return 2;
  return 0;
}

export function getShowcasePaperDollCanvas(
  appearance: Appearance,
  sectId: SectId,
  breathFrame: 0 | 1,
  realmIndex = 0
): HTMLCanvasElement | null {
  const master = getSheetImage('master');
  if (!master) return null;

  const sect = getSect(sectId);
  const robeIdx = selectShowcaseRobeIndex(appearance, sectId);
  const hairIdx =
    appearance.crownStyle === 3
      ? 7
      : appearance.gender === 'nu'
        ? appearance.hairStyle === 5
          ? 5
          : appearance.hairStyle === 4
            ? 4
            : appearance.hairStyle === 2
              ? 2
              : 11
        : Math.min(SHOWCASE_HAIRS.length - 1, appearance.hairStyle);

  const key = [
    appearance.gender,
    appearance.hairColor,
    appearance.robeColor,
    appearance.crownStyle,
    robeIdx,
    hairIdx,
    sectId,
    realmIndex >= 3 ? 'halo' : '',
    breathFrame,
  ].join('|');

  const hit = showcaseFrameCache.get(key);
  if (hit) return hit;

  if (showcaseFrameCache.size > 64) {
    const first = showcaseFrameCache.keys().next().value;
    if (first) showcaseFrameCache.delete(first);
  }

  const out = document.createElement('canvas');
  out.width = MASTER_CELL_W;
  out.height = MASTER_CELL_H;
  const ctx = out.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  // 1. Back Accessory
  if (realmIndex >= 3) {
    const rHalo = masterCellRect(7, 3);
    ctx.drawImage(master, rHalo.sx, rHalo.sy, rHalo.sw, rHalo.sh, 0, 0, MASTER_CELL_W, MASTER_CELL_H);
  } else if (appearance.gender === 'nu' && sect.faction === 'ma') {
    const rTails = masterCellRect(7, 5);
    ctx.drawImage(master, rTails.sx, rTails.sy, rTails.sw, rTails.sh, 0, 0, MASTER_CELL_W, MASTER_CELL_H);
  } else if (sectId === 'kiem' || sectId === 'dao') {
    const rQuiver = masterCellRect(7, 1);
    ctx.drawImage(master, rQuiver.sx, rQuiver.sy, rQuiver.sw, rQuiver.sh, 0, 0, MASTER_CELL_W, MASTER_CELL_H);
  } else if (sect.faction === 'ma') {
    const rCloak = masterCellRect(7, 0);
    ctx.drawImage(master, rCloak.sx, rCloak.sy, rCloak.sw, rCloak.sh, 0, 0, MASTER_CELL_W, MASTER_CELL_H);
  }

  // 2. Tinted Back Hair Layer
  const [br, bc, fr, fc] = SHOWCASE_HAIRS[hairIdx] ?? SHOWCASE_HAIRS[0];
  tintGrayscaleLayer128(ctx, master, masterCellRect(br, bc), appearance.hairColor, hairIdx === 7);

  // 3. Base Body
  const rBody = masterCellRect(0, appearance.gender === 'nu' ? 1 : 0);
  ctx.drawImage(master, rBody.sx, rBody.sy, rBody.sw, rBody.sh, 0, 0, MASTER_CELL_W, MASTER_CELL_H);

  // 4. Expressive Face
  const faceCell: [number, number] =
    appearance.gender === 'nu'
      ? sect.faction === 'ma'
        ? [1, 1]
        : [0, 4]
      : sect.faction === 'ma'
        ? [0, 5]
        : [0, 2];
  const rFace = masterCellRect(faceCell[0], faceCell[1]);
  ctx.drawImage(master, rFace.sx, rFace.sy, rFace.sw, rFace.sh, 0, 0, MASTER_CELL_W, MASTER_CELL_H);

  // 5. 2-Frame Breathing Showcase Robe
  const robeDef = SHOWCASE_ROBES[robeIdx];
  const rRobe = masterCellRect(robeDef.r, breathFrame === 0 ? robeDef.c0 : robeDef.c1);
  ctx.drawImage(master, rRobe.sx, rRobe.sy, rRobe.sw, rRobe.sh, 0, 0, MASTER_CELL_W, MASTER_CELL_H);

  // 6. Tinted Front Hair Layer
  tintGrayscaleLayer128(ctx, master, masterCellRect(fr, fc), appearance.hairColor, hairIdx === 7);

  // 7. Crown / Headpiece
  if (appearance.crownStyle === 1) {
    const rCrown = masterCellRect(6, appearance.gender === 'nu' ? 4 : 5);
    ctx.drawImage(master, rCrown.sx, rCrown.sy, rCrown.sw, rCrown.sh, 0, 0, MASTER_CELL_W, MASTER_CELL_H);
  } else if (appearance.crownStyle === 2) {
    const rCrown = masterCellRect(6, 7);
    ctx.drawImage(master, rCrown.sx, rCrown.sy, rCrown.sw, rCrown.sh, 0, 0, MASTER_CELL_W, MASTER_CELL_H);
  }

  showcaseFrameCache.set(key, out);
  return out;
}

// ==================== 4. HEROIC PIXEL CHIBI 128x184 PAPER-DOLL COMPOSITOR ====================
const chibiCache = new Map<string, HTMLCanvasElement>();

const DEFAULT_CHIBI_ROBE_HEX = new Set([
  '#e4ecf2',
  '#d9ece5',
  '#1f2d42',
  '#2563eb',
  '#1d4ed8',
  '#3b82f6',
  '#0ea5e9',
]);

function tintChibiBodyRobe128(
  ctx: CanvasRenderingContext2D,
  chibiSheet: HTMLImageElement,
  bodyRow: number,
  bodyCol: number,
  robeHex: string,
  shouldTintRobe: boolean
): void {
  const sx = bodyCol * 128;
  const sy = bodyRow * 184;
  if (!shouldTintRobe) {
    ctx.drawImage(chibiSheet, sx, sy, 128, 184, 0, 0, 128, 184);
    return;
  }

  const tmp = document.createElement('canvas');
  tmp.width = 128;
  tmp.height = 184;
  const tctx = tmp.getContext('2d', { willReadFrequently: true })!;
  tctx.imageSmoothingEnabled = false;
  tctx.drawImage(chibiSheet, sx, sy, 128, 184, 0, 0, 128, 184);

  const img = tctx.getImageData(0, 0, 128, 184);
  const d = img.data;
  const [tH, tS, tL] = parseHexHsl(robeHex);

  // Only tint robe cloth below the chibi chin (y = 84..164), keeping head/face/hands/gold-trim/outlines 100% untouched!
  for (let y = 84; y <= 164; y++) {
    for (let x = 24; x <= 104; x++) {
      const o = (y * 128 + x) * 4;
      if (d[o + 3] < 20) continue;
      const r = d[o];
      const g = d[o + 1];
      const b = d[o + 2];
      const [ph, ps, pl] = rgbToHsl(r, g, b);
      // Preserve dark pixel outlines & dark boots
      if (pl < 0.14) continue;
      // Preserve warm skin on chibi hands/neck
      const isWarmSkin = r > g + 14 && g > b + 10 && r > 145 && ph >= 0.025 && ph <= 0.115 && ps < 0.68;
      if (isWarmSkin) continue;
      // Preserve gold belt/trim & white inner shirt
      if (ph >= 0.09 && ph <= 0.16 && ps > 0.42 && pl > 0.36) continue;
      if (ps < 0.13 && pl > 0.72) continue;

      const nl = Math.max(0.14, Math.min(0.9, pl + (tL - 0.48) * 0.48));
      const ns = Math.max(0.14, Math.min(0.84, tS * 0.78 + ps * 0.22));
      const [nr, ng, nb] = hslToRgb(tH, ns, nl);
      d[o] = nr;
      d[o + 1] = ng;
      d[o + 2] = nb;
    }
  }

  tctx.putImageData(img, 0, 0);
  ctx.drawImage(tmp, 0, 0);
}

export function getChibiPaperDollCanvas(
  appearance: Appearance,
  sectId: SectId,
  breathFrame: 0 | 1,
  strawHat = false,
  realmIndex = 0
): HTMLCanvasElement | null {
  const chibi = getSheetImage('chibi');
  if (!chibi) return null;
  const master = getSheetImage('master');

  const sect = getSect(sectId);
  const isMa = sect.faction === 'ma' || (appearance.gender === 'nam' && appearance.crownStyle === 3);
  const rcLower = (appearance.robeColor || '').toLowerCase();
  const key = [
    'v2',
    appearance.gender,
    appearance.hairStyle,
    appearance.hairColor,
    appearance.robeStyle,
    rcLower,
    appearance.crownStyle,
    sectId,
    isMa ? 'ma' : 'ch',
    breathFrame,
    strawHat ? 'hat' : '',
    realmIndex >= 3 ? 'halo' : '',
  ].join('|');

  const hit = chibiCache.get(key);
  if (hit) return hit;

  if (chibiCache.size > 64) {
    const first = chibiCache.keys().next().value;
    if (first) chibiCache.delete(first);
  }

  const out = document.createElement('canvas');
  out.width = 128;
  out.height = 184;
  const ctx = out.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  // 1. Optional high-realm Golden Bagua Halo centered behind torso (NO adult quiver/gourd poking out of chibi ears!)
  if (master && !strawHat && realmIndex >= 3) {
    const rHalo = masterCellRect(7, 3);
    ctx.drawImage(master, rHalo.sx, rHalo.sy, rHalo.sw, rHalo.sh, 14, 34, 100, 132);
  }

  // 2. Authentic 128x184 Heroic Pixel Chibi Body + Expressive Chibi Face (2-frame breathing!)
  let bodyCell: [number, number] = [0, 6];
  let nativeColorMatches = false;
  if (isMa) {
    bodyCell = [1, breathFrame === 0 ? 3 : 4];
    nativeColorMatches = rcLower === '#241826' || rcLower === '#3d1522' || rcLower === '#7f1d1d';
  } else if (appearance.gender === 'nu') {
    bodyCell = [0, 3];
    nativeColorMatches = rcLower === '#d9ece5';
  } else if (appearance.robeStyle === 1 || sectId === 'quyen') {
    bodyCell = [0, breathFrame === 0 ? 4 : 5];
    nativeColorMatches = true;
  } else if (appearance.robeStyle >= 2) {
    bodyCell = [1, breathFrame === 0 ? 1 : 2];
    nativeColorMatches = rcLower === '#d9ece5' || rcLower === '#134e4a';
  } else {
    bodyCell = breathFrame === 0 ? [0, 6] : [1, 0];
    nativeColorMatches = DEFAULT_CHIBI_ROBE_HEX.has(rcLower);
  }

  // Measured exact skull offsets per bodyCell in chibi_heroic_paperdoll_v39_atlas.png:
  // - Female [0,3]: skull center cx=62.0, topY=41 -> dx=0, dy=+4
  // - Male/Demon f0 ([0,4],[0,6],[1,1],[1,3]): skull center cx=64.5, topY=37 -> dx=+2, dy=0
  // - Male/Demon f1 ([0,5],[1,0],[1,2],[1,4]): skull center cx=64.5, topY=41 -> dx=+2, dy=+4
  const isFemaleBody = bodyCell[0] === 0 && bodyCell[1] === 3;
  const headDropped4Px =
    isFemaleBody ||
    (bodyCell[0] === 0 && bodyCell[1] === 5) ||
    (bodyCell[0] === 1 && (bodyCell[1] === 0 || bodyCell[1] === 2 || bodyCell[1] === 4));
  const headOffsetX = isFemaleBody ? 0 : 2;
  const headOffsetY = headDropped4Px ? 4 : 0;

  const shouldTint = (Boolean(rcLower) && !nativeColorMatches && bodyCell[0] !== 1) || (isFemaleBody && !nativeColorMatches);
  const femBreathY = isFemaleBody && breathFrame === 1 ? 1 : 0;
  ctx.save();
  if (femBreathY) ctx.translate(0, femBreathY);
  tintChibiBodyRobe128(ctx, chibi, bodyCell[0], bodyCell[1], appearance.robeColor, shouldTint);

  // 3. All 12 Authentic Chibi Pixel Hairstyles ([2,2]..[3,6]) locked 1:1 to skull (headOffsetX, headOffsetY)!
  let hPick: [number, number];
  if (appearance.gender === 'nu') {
    if (isMa || appearance.crownStyle === 3) hPick = [3, 4];
    else if (appearance.hairStyle === 0) hPick = [3, 1];
    else if (appearance.hairStyle === 1 || appearance.hairStyle === 5) hPick = [3, 2];
    else if (appearance.hairStyle === 2) hPick = [2, 5];
    else if (appearance.hairStyle === 3) hPick = [3, 3];
    else hPick = [2, 6];
  } else {
    if (appearance.crownStyle === 3) hPick = [3, 0];
    else if (appearance.hairStyle === 0) hPick = [2, 3];
    else if (appearance.hairStyle === 1) hPick = [2, 4];
    else if (appearance.hairStyle === 2) hPick = [2, 5];
    else if (appearance.hairStyle === 3) hPick = [2, 2];
    else if (appearance.hairStyle === 4) hPick = [3, 5];
    else hPick = [2, 6];
  }

  // Open-forehead hairstyles sit +2px lower so the hairline frames the eyebrows cleanly with zero bald gap
  const openForehead =
    (hPick[0] === 2 && hPick[1] >= 3) ||
    (hPick[0] === 3 && (hPick[1] === 0 || hPick[1] === 5 || hPick[1] === 6));
  const hairSnugY = openForehead ? 2 : 0;

  const hasBuiltInTopBun =
    (hPick[0] === 2 && (hPick[1] === 3 || hPick[1] === 4 || hPick[1] === 6)) ||
    (hPick[0] === 3 && hPick[1] === 1);
  const wearingDaoistCrown =
    !strawHat &&
    (appearance.crownStyle === 1 || appearance.crownStyle === 2) &&
    !((appearance.robeStyle === 1 || sectId === 'quyen') && appearance.crownStyle === 2 && appearance.gender === 'nam');

  // If wearing Tử Kim Pháp Quán [2,1] over a topknot hairstyle, mask out the plain bun above y=33 so pins never collide!
  tintGrayscaleLayer128(
    ctx,
    chibi,
    { sx: hPick[1] * 128, sy: hPick[0] * 184, sw: 128, sh: 184 },
    appearance.hairColor,
    true,
    headOffsetX,
    headOffsetY + hairSnugY,
    wearingDaoistCrown && hasBuiltInTopBun ? 33 : 0
  );

  // 4. Crisp Chibi Headpieces locked to (headOffsetX, headOffsetY)!
  if (strawHat) {
    ctx.drawImage(chibi, 0, 2 * 184, 128, 184, headOffsetX, headOffsetY + 2, 128, 184);
  } else if ((appearance.robeStyle === 1 || sectId === 'quyen') && appearance.crownStyle === 2 && appearance.gender === 'nam') {
    ctx.drawImage(chibi, 6 * 128, 184, 128, 184, headOffsetX, headOffsetY + 1, 128, 184);
  } else if (wearingDaoistCrown) {
    const crownExtraY = hasBuiltInTopBun ? hairSnugY + 3 : 7;
    ctx.drawImage(chibi, 128, 2 * 184, 128, 184, headOffsetX, headOffsetY + crownExtraY, 128, 184);
  }
  ctx.restore();

  chibiCache.set(key, out);
  return out;
}
