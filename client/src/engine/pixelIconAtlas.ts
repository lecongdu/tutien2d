// ============================================================================
// AUTHENTIC THANH VÂN KÝ PNG & SPRITE-SHEET ICON ATLAS
// 100% of icons resolve directly from official /assets/tvk/*.png files and
// sprite-sheet atlases — zero AI-generated or procedural fallback icons.
// ============================================================================

import { getSheetImage } from './authenticSheetAtlas.js';

const TRANSPARENT_1X1_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

const iconCache = new Map<string, string>();

const SECT_SKILL_ROW: Record<string, number> = {
  kiem: 0,
  dao: 1,
  truong: 2,
  quyen: 3,
  cung: 4,
  phien: 5,
  but: 6,
  huyet: 7,
  hon: 8,
  doc: 9,
};

const DIRECT_TVK_ICONS: Record<string, string> = {
  hud_uudai: '/assets/tvk/ico_uu_dai.png',
  hud_tuhon: '/assets/tvk/ico_tu_hon.png',
  hud_bxh: '/assets/tvk/ico_bxh.png',
  hud_event: '/assets/tvk/ico_su_kien.png',
  hud_menu: '/assets/tvk/ico_menu.png',
  hud_tienkhu: '/assets/tvk/ico_tu_linh_ban.png',
  hud_audio: '/assets/tvk/set_audio.png',
  hud_shop: '/assets/tvk/ico_bc_fashion.png',
  hud_breakthrough: '/assets/tvk/ico_thien_phu_thach.png',
  hud_abode: '/assets/tvk/image (16).png',
  mail_seal: '/assets/tvk/mail_seal_icon.png',
  npc_finder: '/assets/tvk/npc_finder_icon.png',
  linh_thach: '/assets/tvk/linh_thach_icon.png',
  ico_checkin: '/assets/tvk/ico_bc_checkin.png',
  ico_fund: '/assets/tvk/ico_bc_fund.png',
  ico_hot: '/assets/tvk/ico_bc_hot.png',
  ico_uy_thac: '/assets/tvk/ico_uy_thac_lenh.png',
  ico_pk_peace: '/assets/tvk/ico_pk_peace.png',
  ico_spirit_sense: '/assets/tvk/ico_spirit_sense_idle.png',
  set_auto: '/assets/tvk/set_auto.png',
  set_display: '/assets/tvk/set_display.png',
  set_general: '/assets/tvk/set_general.png',
  set_graphics: '/assets/tvk/set_graphics.png',
  set_hotkeys: '/assets/tvk/set_hotkeys.png',
  set_lang: '/assets/tvk/set_lang.png',
  set_loot: '/assets/tvk/set_loot.png',
  plus_skill: '/assets/tvk/plus_skill.png',
  plus_potential: '/assets/tvk/plus_potential.png',
  tien_thach: '/assets/tvk/tien_thach_crystal.png',
  hoa_cau_phu: '/assets/tvk/hoa_cau_phu.png',
  kiem_0: '/assets/tvk/image.png',
  dao_0: '/assets/tvk/image (1).png',
  truong_0: '/assets/tvk/image (2).png',
  quyen_0: '/assets/tvk/image (3).png',
  cung_0: '/assets/tvk/image (4).png',
  phien_0: '/assets/tvk/image (5).png',
  but_0: '/assets/tvk/image (6).png',
  huyet_0: '/assets/tvk/image (7).png',
  hon_0: '/assets/tvk/image (8).png',
  doc_0: '/assets/tvk/image (9).png',
  sys_char: '/assets/tvk/image (10).png',
  sys_bust: '/assets/tvk/image (11).png',
  sys_wiki: '/assets/tvk/image (12).png',
  sys_story: '/assets/tvk/image (13).png',
  sys_skills: '/assets/tvk/image (14).png',
  sys_bagua: '/assets/tvk/image (15).png',
  sys_abode: '/assets/tvk/image (16).png',
  sys_party: '/assets/tvk/image (17).png',
  sys_auction: '/assets/tvk/image (18).png',
  sys_crown: '/assets/tvk/image (19).png',
  sys_settings: '/assets/tvk/image (20).png',
  sys_boss_gong: '/assets/tvk/image (21).png',
  sys_talisman_card: '/assets/tvk/image (22).png',
  sys_fire_pearl: '/assets/tvk/image (23).png',
  sys_robe: '/assets/tvk/image (24).png',
  sys_star_gem: '/assets/tvk/image (25).png',
  skin_tu_dien_kiem: '/assets/tvk/skin_tu_dien_kiem.png',
  ico_bc_donate: '/assets/tvk/ico_bc_donate.png',
  ico_linh_quy_stash: '/assets/tvk/ico_linh_quy_stash.png',
  ico_tinh_hoa_sat: '/assets/tvk/ico_tinh_hoa_sat.png',
  icon_zalo_px: '/assets/tvk/icon_zalo_px.png',
  icon_gop_y: '/assets/tvk/icon_gop_y.png',
  // Authentic 3-Tier 64x64 Equipment Progression Icons
  eq_head_t1: '/assets/tvk/eq_head_t1.png',
  eq_head_t2: '/assets/tvk/eq_head_t2.png',
  eq_head_t3: '/assets/tvk/eq_head_t3.png',
  eq_bracer_t1: '/assets/tvk/eq_bracer_t1.png',
  eq_bracer_t2: '/assets/tvk/eq_bracer_t2.png',
  eq_bracer_t3: '/assets/tvk/eq_bracer_t3.png',
  eq_boots_t1: '/assets/tvk/eq_boots_t1.png',
  eq_boots_t2: '/assets/tvk/eq_boots_t2.png',
  eq_boots_t3: '/assets/tvk/eq_boots_t3.png',
  eq_ring_t1: '/assets/tvk/eq_ring_t1.png',
  eq_ring_t2: '/assets/tvk/eq_ring_t2.png',
  eq_ring_t3: '/assets/tvk/eq_ring_t3.png',
  eq_neck_t1: '/assets/tvk/eq_neck_t1.png',
  eq_neck_t2: '/assets/tvk/eq_neck_t2.png',
  eq_neck_t3: '/assets/tvk/eq_neck_t3.png',
  eq_robe_t1: '/assets/tvk/eq_robe_t1.png',
  eq_robe_t2: '/assets/tvk/eq_robe_t2.png',
  eq_robe_t3: '/assets/tvk/eq_robe_t3.png',
  // Authentic 36x36 Pills, Cores, Herbs & Cultivation Manuals
  pill_tu_khi_core: '/assets/tvk/pill_tu_khi_core.png',
  pill_truc_co_core: '/assets/tvk/pill_truc_co_core.png',
  pill_ket_dan_core: '/assets/tvk/pill_ket_dan_core.png',
  pill_nguyen_anh_core: '/assets/tvk/pill_nguyen_anh_core.png',
  pill_tay_doc_gourd: '/assets/tvk/pill_tay_doc_gourd.png',
  item_ban_dao_peach: '/assets/tvk/item_ban_dao_peach.png',
  herb_patch_thanh_linh: '/assets/tvk/herb_patch_thanh_linh.png',
  herb_patch_tu_van: '/assets/tvk/herb_patch_tu_van.png',
  herb_patch_huyet_lien: '/assets/tvk/herb_patch_huyet_lien.png',
  herb_patch_kim_chi: '/assets/tvk/herb_patch_kim_chi.png',
  manual_card_kiem: '/assets/tvk/manual_card_kiem.png',
  manual_card_thuy: '/assets/tvk/manual_card_thuy.png',
  manual_card_hoa: '/assets/tvk/manual_card_hoa.png',
  manual_card_phu: '/assets/tvk/manual_card_phu.png',
  manual_card_ma: '/assets/tvk/manual_card_ma.png',
  // Brand Emblems & Hero Full-Body Portraits
  tvk_logo_emblem_256: '/assets/tvk/tvk_logo_emblem_256.png',
  tvk_crest_64: '/assets/tvk/tvk_crest_64.png',
  brand_crest_svg: '/assets/tvk/brand_crest.svg',
  hero_full_kiem_tu: '/assets/tvk/hero_full_kiem_tu.png',
  hero_full_ma_tu: '/assets/tvk/hero_full_ma_tu.png',
  hero_full_linh_y: '/assets/tvk/hero_full_linh_y.png',
  // 4 Bản Mệnh Pháp Bảo (Standalone 64x64 HD Relics)
  fabao_thien_loi_chau: '/assets/tvk/relic_thien_loi_chau_64.png',
  fabao_huyen_quang_kinh: '/assets/tvk/relic_huyen_quang_kinh_64.png',
  fabao_thai_hu_kiem_hoan: '/assets/tvk/relic_bat_bao_phap_luan.png',
  fabao_hon_nguyen_ho_lo: '/assets/tvk/relic_hon_nguyen_ho_lo_64.png',
  relic_thien_loi_chau_64: '/assets/tvk/relic_thien_loi_chau_64.png',
  relic_huyen_quang_kinh_64: '/assets/tvk/relic_huyen_quang_kinh_64.png',
  relic_bat_bao_phap_luan: '/assets/tvk/relic_bat_bao_phap_luan.png',
  relic_hon_nguyen_ho_lo_64: '/assets/tvk/relic_hon_nguyen_ho_lo_64.png',
  // 6 Linh Văn (3 Khiếu Skill Runes)
  rune_moc_linh_diep: '/assets/tvk/rune_moc_linh_diep.png',
  rune_thuy_linh_lo: '/assets/tvk/rune_thuy_linh_lo.png',
  rune_tu_van_chau: '/assets/tvk/rune_tu_van_chau.png',
  rune_di_hoa_tinh: '/assets/tvk/rune_di_hoa_tinh.png',
  rune_tinh_ha_ket_tinh: '/assets/tvk/rune_tinh_ha_ket_tinh.png',
  rune_hoa_tien_ky: '/assets/tvk/rune_hoa_tien_ky.png',
  // Secret Cultivation Books & Talismans
  book_kiem_dao_quyet: '/assets/tvk/book_kiem_dao_quyet.png',
  book_liet_hoa_quyet: '/assets/tvk/book_liet_hoa_quyet.png',
  book_han_bang_quyet: '/assets/tvk/book_han_bang_quyet.png',
  tal_thien_loi_phu: '/assets/tvk/tal_thien_loi_phu.png',
  tal_chu_sa_phu: '/assets/tvk/tal_chu_sa_phu.png',
  // Spirit Ores, Gems, Elixirs & Accessories
  mat_kim_linh_thach: '/assets/tvk/mat_kim_linh_thach.png',
  mat_hoa_tinh_khoang: '/assets/tvk/mat_hoa_tinh_khoang.png',
  mat_tho_linh_thach: '/assets/tvk/mat_tho_linh_thach.png',
  mat_moc_ngoc_khoang: '/assets/tvk/mat_moc_ngoc_khoang.png',
  mat_tu_tinh_khoang_64: '/assets/tvk/mat_tu_tinh_khoang_64.png',
  gem_that_thai_tien_ngoc: '/assets/tvk/gem_that_thai_tien_ngoc.png',
  acc_chu_sa_ngoc_boi: '/assets/tvk/acc_chu_sa_ngoc_boi.png',
  pill_thanh_van_dan: '/assets/tvk/pill_thanh_van_dan.png',
  pot_thanh_linh_dich: '/assets/tvk/pot_thanh_linh_dich.png',
  pot_tu_linh_binh: '/assets/tvk/pot_tu_linh_binh.png',
  item_ban_dao_68: '/assets/tvk/item_ban_dao_68.png',
  prop_lien_hoa_linh_dang: '/assets/tvk/prop_lien_hoa_linh_dang.png',
  // 13 Realm Core Orbs & 10 Kỳ Ngộ Treasure Orbs (36x36)
  orb_luc_binh_tien_lo: '/assets/tvk/orb_luc_binh_tien_lo.png',
  orb_han_bang_tinh: '/assets/tvk/orb_han_bang_tinh.png',
  orb_kim_loi_dan: '/assets/tvk/orb_kim_loi_dan.png',
  orb_thai_cuc_chau: '/assets/tvk/orb_thai_cuc_chau.png',
  orb_dan_linh_moc_canh: '/assets/tvk/orb_dan_linh_moc_canh.png',
  orb_di_hoa_chau: '/assets/tvk/orb_di_hoa_chau.png',
  orb_thuy_hon_chau: '/assets/tvk/orb_thuy_hon_chau.png',
  orb_bich_ngoc_tinh: '/assets/tvk/orb_bich_ngoc_tinh.png',
  orb_hu_khong_chau: '/assets/tvk/orb_hu_khong_chau.png',
  orb_do_kiep_loi_dan: '/assets/tvk/orb_do_kiep_loi_dan.png',
  orb_cuu_u_loi_chau: '/assets/tvk/orb_cuu_u_loi_chau.png',
  orb_thien_nghich_chau: '/assets/tvk/orb_thien_nghich_chau.png',
  orb_kim_lien_dao_qua: '/assets/tvk/orb_kim_lien_dao_qua.png',
  // 96x96 Spirit Pets & Nine-Tailed White Fox
  pet_bach_ho_nine_tail: '/assets/tvk/pet_bach_ho_nine_tail.png',
  pet96_thanh_loan: '/assets/tvk/pet96_thanh_loan.png',
  pet96_u_minh_ho: '/assets/tvk/pet96_u_minh_ho.png',
  pet96_bang_ky_lan: '/assets/tvk/pet96_bang_ky_lan.png',
  pet96_hoa_phuong: '/assets/tvk/pet96_hoa_phuong.png',
  // Costumes, Wings, Halos, Mini Back-Attachments & Divine Mounts
  fashion_gown_bich_ngoc: '/assets/tvk/fashion_gown_bich_ngoc.webp',
  fashion_robe_tu_kim_de: '/assets/tvk/fashion_robe_tu_kim_de.webp',
  fashion_armor_huyet_phuong: '/assets/tvk/fashion_armor_huyet_phuong.webp',
  wing_bang_tinh_duc: '/assets/tvk/wing_bang_tinh_duc.png',
  wing_thien_ma_duc: '/assets/tvk/wing_thien_ma_duc.png',
  wing_bich_ngoc_vu: '/assets/tvk/wing_bich_ngoc_vu.png',
  aura_cuu_kiem_phap_luan: '/assets/tvk/aura_cuu_kiem_phap_luan.png',
  wing_mini_angel: '/assets/tvk/wing_mini_angel.png',
  wing_mini_demon: '/assets/tvk/wing_mini_demon.png',
  wing_mini_phoenix: '/assets/tvk/wing_mini_phoenix.png',
  back_linh_tan_mini: '/assets/tvk/back_linh_tan_mini.png',
  mount_hoa_ky_lan: '/assets/tvk/mount_hoa_ky_lan.png',
  mount_loi_bach_ho: '/assets/tvk/mount_loi_bach_ho.webp',
  mount_bach_tien_hac: '/assets/tvk/mount_bach_tien_hac.png',
  mount_kim_lien_toa: '/assets/tvk/mount_kim_lien_toa.webp',
  mount_thai_at_phi_kiem: '/assets/tvk/mount_thai_at_phi_kiem.webp',
  // 8 Standalone Zone Diorama Badges
  zone_badge_tien_thanh: '/assets/tvk/zone_badge_tien_thanh.png',
  zone_badge_lien_hoa: '/assets/tvk/zone_badge_lien_hoa.png',
  zone_badge_phong_diep: '/assets/tvk/zone_badge_phong_diep.png',
  zone_badge_hac_vu: '/assets/tvk/zone_badge_hac_vu.png',
  zone_badge_co_tich: '/assets/tvk/zone_badge_co_tich.png',
  zone_badge_truc_lam: '/assets/tvk/zone_badge_truc_lam.png',
  zone_badge_thien_mon: '/assets/tvk/zone_badge_thien_mon.png',
  zone_badge_van_dao_bia: '/assets/tvk/zone_badge_van_dao_bia.png',
  // 18 Monster & Boss Bestiary Portraits
  mob_spirit_slime: '/assets/tvk/mob_spirit_slime.png',
  mob_wild_boar: '/assets/tvk/mob_wild_boar.png',
  mob_frost_wolf: '/assets/tvk/mob_frost_wolf.png',
  mob_yin_wraith: '/assets/tvk/mob_yin_wraith.png',
  mob_magma_demon: '/assets/tvk/mob_magma_demon.png',
  mob_ice_golem: '/assets/tvk/mob_ice_golem.png',
  mob_dire_wolf: '/assets/tvk/mob_dire_wolf.png',
  mob_evil_treant: '/assets/tvk/mob_evil_treant.png',
  mob_venom_snake: '/assets/tvk/mob_venom_snake.png',
  mob_giant_spider: '/assets/tvk/mob_giant_spider.png',
  mob_crimson_gargoyle: '/assets/tvk/mob_crimson_gargoyle.png',
  mob_crimson_cultist: '/assets/tvk/mob_crimson_cultist.png',
  mob_upper_fox_sovereign: '/assets/tvk/mob_upper_fox_sovereign.png',
  mob_upper_fire_phoenix: '/assets/tvk/mob_upper_fire_phoenix.png',
  mob_upper_celestial_guard: '/assets/tvk/mob_upper_celestial_guard.png',
  mob_upper_sword_wraith: '/assets/tvk/mob_upper_sword_wraith.png',
  boss_san_ho_linh_quy: '/assets/tvk/boss_san_ho_linh_quy.png',
  boss_thanh_long_head: '/assets/tvk/boss_thanh_long_head.png',
};

// Exact 64x64 cell coordinates (row, col) in /assets/tvk/skill_hud_atlas.png (384x320, 6x5 grid)
const SKILL_HUD_64_CELLS: Record<string, [number, number]> = {
  dash_shift: [0, 0],
  basic_spc: [0, 1],
  talisman_z: [2, 0],
  talisman_x: [2, 1],
  potion_q: [2, 2],
  potion_e: [2, 3],
  phubao_f: [2, 4],
  mount_n: [2, 5],
  hud_pet: [2, 5],
  auto_h: [3, 0],
  hud_boss: [3, 1],
  bag_b: [3, 3],
  blink_v: [3, 4],
  fabao_r: [3, 5],
  hud_fabao: [3, 5],
  hud_weather: [4, 0],
  hud_market: [4, 1],
  hud_skills: [4, 3],
};

// Exact 42x42 cell coordinates (row, col) in /assets/tvk/items_v4_atlas.png (336x252, 8x6 grid)
const ITEMS_V4_42_CELLS: Record<string, [number, number]> = {
  item_weapon: [3, 0],
  item_weapon_kiem: [3, 0],
  item_weapon_dao: [3, 1],
  item_weapon_truong: [3, 2],
  item_weapon_quyen: [3, 3],
  item_weapon_cung: [3, 4],
  item_weapon_phien: [3, 5],
  item_weapon_but: [3, 6],
  item_weapon_huyet_liem: [3, 7],
  item_weapon_hon_phien: [4, 0],
  item_weapon_doc_cham: [4, 1],
  item_crown: [4, 2],
  item_robe: [4, 3],
  item_bracer: [4, 4],
  item_boots: [4, 5],
  item_ring: [4, 6],
  item_pendant: [4, 7],
  item_ore: [5, 0],
  item_ore_amber: [5, 1],
  item_ore_amethyst: [5, 2],
};

// Exact 68x68 rects in /assets/tvk/artifacts_hd_atlas.png (380x68)
const ARTIFACTS_HD_68_X: Record<string, number> = {
  fabao_thien_loi_chau: 0,
  fabao_huyen_quang_kinh: 68,
  fabao_thai_hu_kiem_hoan: 136,
  fabao_hon_nguyen_ho_lo: 204,
};

// Exact 64x64 cell coordinates (row, col) in /assets/tvk/spirit_pets_true_v1_atlas.png (384x192, 6x3)
const SPIRIT_PET_64_CELLS: Record<string, [number, number]> = {
  pet_tieu_thanh_long: [0, 0],
  pet_han_bang_ky_lan: [1, 0],
  pet_cuu_vi_ho: [1, 3],
  pet_thanh_loan: [2, 0],
};

// Exact 68x68 cell coordinates (row, col) in /assets/tvk/shop_consumables_16bit_atlas.png (344x140, 2px margin)
const SHOP_CONS_68_CELLS: Record<string, [number, number]> = {
  shop_hp: [0, 0],
  buff_hp: [0, 0],
  shop_pill: [0, 1],
  shop_hp_high: [0, 2],
  shop_mp: [0, 3],
  buff_mp: [0, 3],
  shop_wine: [0, 4],
  shop_mp_high: [1, 0],
  shop_pearl: [1, 1],
  shop_tele: [1, 2],
  shop_rod: [1, 3],
  shop_bait: [1, 4],
};

// Exact 48x48 cell coordinates (row, col) in /assets/tvk/bhl_ui_icons_atlas.png (288x192, 6x4)
const UI_ICONS_48_CELLS: Record<string, [number, number]> = {
  ui_chat: [0, 0],
  ui_pvp: [0, 1],
  ui_pouch: [0, 2],
  ui_eye: [0, 3],
  ui_map: [0, 4],
  ui_bell: [0, 5],
  ui_hotkey: [1, 0],
  ui_quest: [1, 1],
  ui_lotus: [1, 2],
  ui_shield: [1, 3],
  ui_fishing: [1, 4],
  ui_raid: [1, 5],
  ui_decree: [2, 0],
  ui_sword: [2, 1],
  ui_sun: [2, 2],
  ui_soul_gem: [2, 3],
  ui_bag: [2, 4],
  ui_ore: [2, 5],
  ui_herb: [3, 0],
  ui_armor: [3, 1],
  ui_tome: [3, 2],
  ui_forge: [3, 3],
  ui_fashion: [3, 4],
  ui_portal: [3, 5],
};

// Exact 24x24 col index in /assets/tvk/mining_farm_tools_16bit.png (168x24, 7x1)
const MINING_FARM_24_COLS: Record<string, number> = {
  tool_pickaxe_iron: 0,
  tool_pickaxe_steel: 1,
  tool_pickaxe_jade: 2,
  tool_pickaxe_amethyst: 3,
  tool_hoe: 4,
  tool_watering: 5,
  tool_sickle: 6,
};

// Exact sub-rects (x, y, w, h) in /assets/tvk/pntt_wave1_atlas.png (472x364)
const PNTT_WAVE1_RECTS: Record<string, [number, number, number, number]> = {
  pill_emerald: [64, 10, 33, 36],
  pill_gold_purple: [165, 10, 38, 36],
  pill_gold_green: [217, 10, 38, 36],
  pill_cyan: [272, 10, 33, 36],
  herb_emerald_gourd: [325, 5, 33, 45],
  herb_crimson: [373, 7, 39, 42],
  herb_azure: [425, 7, 39, 42],
  orb_immortal_peach: [318, 262, 44, 44],
  orb_taiji: [58, 314, 44, 44],
  orb_golden_lotus: [110, 314, 44, 43],
  orb_rainbow: [370, 320, 44, 30],
};

// Exact sub-rects (x, y, w, h) in /assets/tvk/raid_bosses_atlas.png (538x92)
const RAID_BOSS_RECTS: Record<string, [number, number, number, number]> = {
  raid_azure_dragon: [5, 3, 82, 84],
  raid_abyss_dragon: [97, 3, 85, 86],
  raid_venom_spider: [191, 4, 86, 81],
  raid_flame_spider: [283, 6, 90, 81],
  raid_spirit_cocoon: [384, 3, 53, 76],
  raid_frost_wolf: [457, 3, 66, 82],
};

// Exact 128x128 cell coordinates (row, col) in /assets/tvk/cultivation_rituals_v1_atlas.png (384x256, 3x2)
const CULTIVATION_RITUAL_128_CELLS: Record<string, [number, number]> = {
  ritual_meditate: [0, 0],
  ritual_water_core: [0, 1],
  ritual_earth_core: [0, 2],
  ritual_gold_core: [1, 0],
  ritual_fire_core: [1, 1],
  ritual_lotus_core: [1, 2],
};

// Exact 68x68 Seal Cards & Slot Frames in /assets/tvk/bhl_equip_chrome_v31_atlas.png (412x194)
const EQUIP_CHROME_V31_RECTS: Record<string, [number, number, number, number]> = {
  chrome_slot_bronze: [4, 50, 64, 64],
  chrome_slot_gold: [72, 50, 64, 64],
  chrome_seal_sword: [6, 120, 68, 68],
  chrome_seal_gourd: [82, 120, 68, 68],
  chrome_seal_phoenix: [158, 120, 68, 68],
  chrome_seal_cauldron: [234, 120, 68, 68],
  chrome_seal_dragon: [310, 120, 68, 68],
};

// Generic castKind skill keys mapped directly to authentic class_skills_atlas.png cells
const GENERIC_SKILL_CELLS: Record<string, [number, number]> = {
  skill_melee_arc: [0, 0],
  skill_slash: [0, 0],
  skill_aoe_rain: [0, 1],
  skill_rain: [0, 1],
  skill_dash_strike: [0, 2],
  skill_dash: [0, 2],
  skill_self_buff: [0, 3],
  skill_multi_proj: [4, 1],
  skill_line_beam: [0, 4],
  skill_pull_vortex: [8, 1],
  skill_root_trap: [4, 2],
  skill_chain_hook: [7, 2],
  skill_ultimate: [0, 5],
};

function sliceSheetRectToDataUrl(
  cacheKey: string,
  img: HTMLImageElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number
): string {
  const hit = iconCache.get(cacheKey);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = sw;
  c.height = sh;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
  const url = c.toDataURL();
  iconCache.set(cacheKey, url);
  return url;
}

export function getStudioPixelIconUrl(iconKey: string, _c1 = '#38bdf8', _c2 = '#fde047'): string {
  // 1. Direct standalone original PNG icons in /assets/tvk/
  const directUrl = DIRECT_TVK_ICONS[iconKey];
  if (directUrl) return directUrl;

  // 2. Authentic 68x68 Pháp Bảo icons from artifacts_hd_atlas.png
  const artifactX = ARTIFACTS_HD_68_X[iconKey];
  if (artifactX !== undefined) {
    const artifactsSheet = getSheetImage('artifacts');
    return artifactsSheet
      ? sliceSheetRectToDataUrl(`tvk_art_${iconKey}`, artifactsSheet, artifactX, 0, 68, 68)
      : TRANSPARENT_1X1_PNG;
  }

  // 3. Authentic 64x64 Spirit Pet icons from spirit_pets_true_v1_atlas.png
  const petCell = SPIRIT_PET_64_CELLS[iconKey];
  if (petCell) {
    const petsSheet = getSheetImage('pets');
    return petsSheet
      ? sliceSheetRectToDataUrl(`tvk_pet_${iconKey}`, petsSheet, petCell[1] * 64, petCell[0] * 64, 64, 64)
      : TRANSPARENT_1X1_PNG;
  }

  // 4. Authentic 64x64 Hotbar Utility & HUD icons from skill_hud_atlas.png
  const hudCell = SKILL_HUD_64_CELLS[iconKey];
  if (hudCell) {
    const skillHudSheet = getSheetImage('skillHud');
    return skillHudSheet
      ? sliceSheetRectToDataUrl(`tvk_hud_${iconKey}`, skillHudSheet, hudCell[1] * 64, hudCell[0] * 64, 64, 64)
      : TRANSPARENT_1X1_PNG;
  }

  // 5. Authentic 42x42 Equipment, Sect Weapon & Material icons from items_v4_atlas.png
  const itemCell = ITEMS_V4_42_CELLS[iconKey];
  if (itemCell) {
    const itemsV4Sheet = getSheetImage('itemsV4');
    return itemsV4Sheet
      ? sliceSheetRectToDataUrl(`tvk_itm_${iconKey}`, itemsV4Sheet, itemCell[1] * 42, itemCell[0] * 42, 42, 42)
      : TRANSPARENT_1X1_PNG;
  }

  // 6. Authentic 68x68 Shop Consumables from shop_consumables_16bit_atlas.png
  const shopCell = SHOP_CONS_68_CELLS[iconKey];
  if (shopCell) {
    const shopConsSheet = getSheetImage('shopCons');
    return shopConsSheet
      ? sliceSheetRectToDataUrl(`tvk_shp_${iconKey}`, shopConsSheet, 2 + shopCell[1] * 68, 2 + shopCell[0] * 68, 68, 68)
      : TRANSPARENT_1X1_PNG;
  }

  // 7. Authentic 48x48 UI Icons from bhl_ui_icons_atlas.png
  const uiCell = UI_ICONS_48_CELLS[iconKey];
  if (uiCell) {
    const uiIconsSheet = getSheetImage('uiIcons');
    return uiIconsSheet
      ? sliceSheetRectToDataUrl(`tvk_ui_${iconKey}`, uiIconsSheet, uiCell[1] * 48, uiCell[0] * 48, 48, 48)
      : TRANSPARENT_1X1_PNG;
  }

  // 8. Authentic 24x24 Mining & Spirit Farming tools from mining_farm_tools_16bit.png
  const toolCol = MINING_FARM_24_COLS[iconKey];
  if (toolCol !== undefined) {
    const toolsSheet = getSheetImage('miningFarmTools');
    return toolsSheet
      ? sliceSheetRectToDataUrl(`tvk_tool_${iconKey}`, toolsSheet, toolCol * 24, 0, 24, 24)
      : TRANSPARENT_1X1_PNG;
  }

  // 9. Authentic Herbs, Elixirs & Cultivation Orbs from pntt_wave1_atlas.png
  const pnttRect = PNTT_WAVE1_RECTS[iconKey];
  if (pnttRect) {
    const pnttSheet = getSheetImage('pnttWave1');
    return pnttSheet
      ? sliceSheetRectToDataUrl(`tvk_pntt_${iconKey}`, pnttSheet, pnttRect[0], pnttRect[1], pnttRect[2], pnttRect[3])
      : TRANSPARENT_1X1_PNG;
  }

  // 10. Authentic Raid Boss Bestiary Portraits from raid_bosses_atlas.png
  const raidRect = RAID_BOSS_RECTS[iconKey];
  if (raidRect) {
    const raidSheet = getSheetImage('raidBosses');
    return raidSheet
      ? sliceSheetRectToDataUrl(`tvk_raid_${iconKey}`, raidSheet, raidRect[0], raidRect[1], raidRect[2], raidRect[3])
      : TRANSPARENT_1X1_PNG;
  }

  // 11. Authentic 128x128 Cultivation Meridian & Core Orbs from cultivation_rituals_v1_atlas.png
  const ritualCell = CULTIVATION_RITUAL_128_CELLS[iconKey];
  if (ritualCell) {
    const ritualSheet = getSheetImage('cultivationRituals');
    return ritualSheet
      ? sliceSheetRectToDataUrl(`tvk_rit_${iconKey}`, ritualSheet, ritualCell[1] * 128, ritualCell[0] * 128, 128, 128)
      : TRANSPARENT_1X1_PNG;
  }

  // 12. Authentic 68x68 Seal Cards & Slot Frames from bhl_equip_chrome_v31_atlas.png
  const chromeRect = EQUIP_CHROME_V31_RECTS[iconKey];
  if (chromeRect) {
    const chromeSheet = getSheetImage('equipChromeV31');
    return chromeSheet
      ? sliceSheetRectToDataUrl(`tvk_chr_${iconKey}`, chromeSheet, chromeRect[0], chromeRect[1], chromeRect[2], chromeRect[3])
      : TRANSPARENT_1X1_PNG;
  }

  // 13. Authentic 70 Sect Skills (kiem_0..6 .. doc_0..6) from class_skills_atlas.png & noble_paperdoll_atlas.png
  const skillMatch = /^(kiem|dao|truong|quyen|cung|phien|but|huyet|hon|doc)_([0-6])$/.exec(iconKey);
  if (skillMatch) {
    const prefix = skillMatch[1];
    const slot = Number(skillMatch[2]);
    if (slot >= 1 && slot <= 6) {
      const skillsSheet = getSheetImage('skills');
      if (!skillsSheet) return TRANSPARENT_1X1_PNG;
      const row = SECT_SKILL_ROW[prefix] ?? 0;
      const col = slot - 1;
      return sliceSheetRectToDataUrl(`tvk_sk_${iconKey}`, skillsSheet, col * 48, row * 48, 48, 48);
    }
    return DIRECT_TVK_ICONS[`${prefix}_0`] ?? TRANSPARENT_1X1_PNG;
  }

  // 14. Generic castKind keys mapped to class_skills_atlas.png
  const genericCell = GENERIC_SKILL_CELLS[iconKey];
  if (genericCell) {
    const skillsSheet = getSheetImage('skills');
    return skillsSheet
      ? sliceSheetRectToDataUrl(`tvk_gen_${iconKey}`, skillsSheet, genericCell[1] * 48, genericCell[0] * 48, 48, 48)
      : TRANSPARENT_1X1_PNG;
  }

  return DIRECT_TVK_ICONS.sys_star_gem;
}

const REALM_ORB_KEYS: string[] = [
  'orb_luc_binh_tien_lo',
  'orb_han_bang_tinh',
  'orb_kim_loi_dan',
  'orb_thai_cuc_chau',
  'orb_dan_linh_moc_canh',
  'orb_di_hoa_chau',
  'orb_thuy_hon_chau',
  'orb_bich_ngoc_tinh',
  'orb_hu_khong_chau',
  'orb_do_kiep_loi_dan',
  'orb_cuu_u_loi_chau',
  'orb_thien_nghich_chau',
  'orb_kim_lien_dao_qua',
];

export function getRealmOrbIconUrl(realmIndex: number): string {
  const key = REALM_ORB_KEYS[Math.max(0, Math.min(REALM_ORB_KEYS.length - 1, realmIndex))];
  return DIRECT_TVK_ICONS[key];
}

const KY_NGO_ORB_KEYS: Record<number, string> = {
  101: 'orb_luc_binh_tien_lo',
  102: 'orb_kim_loi_dan',
  103: 'orb_dan_linh_moc_canh',
  104: 'orb_han_bang_tinh',
  105: 'orb_di_hoa_chau',
  106: 'orb_thai_cuc_chau',
  107: 'orb_thuy_hon_chau',
  108: 'orb_hu_khong_chau',
  109: 'orb_cuu_u_loi_chau',
  110: 'orb_thien_nghich_chau',
};

export function getKyNgoOrbIconUrl(kyNgoId: number): string {
  return DIRECT_TVK_ICONS[KY_NGO_ORB_KEYS[kyNgoId] ?? 'orb_kim_lien_dao_qua'];
}

const LINH_VAN_ICON_KEYS: Record<string, string> = {
  lv_toc_hoi: 'rune_moc_linh_diep',
  lv_pha_giap: 'rune_thuy_linh_lo',
  lv_quang_vuc: 'rune_tu_van_chau',
  lv_huyet_linh: 'rune_di_hoa_tinh',
  lv_bao_kich: 'rune_tinh_ha_ket_tinh',
  lv_loi_cong_huong: 'rune_hoa_tien_ky',
};

export function getLinhVanIconUrl(runeId: string): string {
  return DIRECT_TVK_ICONS[LINH_VAN_ICON_KEYS[runeId] ?? 'rune_moc_linh_diep'];
}

const BESTIARY_MOB_ICON_KEYS: Record<string, string> = {
  dummy_taichi: 'mob_spirit_slime',
  wolf: 'mob_dire_wolf',
  treant: 'mob_evil_treant',
  snake: 'mob_venom_snake',
  wolf_alpha: 'mob_frost_wolf',
  boss_thanh_tieu: 'boss_thanh_long_head',
  boss_han_bang: 'mob_ice_golem',
  fire_demon: 'mob_magma_demon',
  boss_liet_duong: 'mob_upper_fire_phoenix',
  boss_hac_vu: 'mob_giant_spider',
  demon_cultist: 'mob_crimson_cultist',
  yin_soldier: 'mob_yin_wraith',
  boss_van_hon: 'mob_crimson_gargoyle',
  boss_long_uyen: 'mob_wild_boar',
  boss_dia_hoa: 'boss_san_ho_linh_quy',
  star_spirit: 'mob_upper_sword_wraith',
  celestial_guard: 'mob_upper_celestial_guard',
  boss_thien_mon: 'mob_upper_fox_sovereign',
  boss_tu_tieu: 'boss_thanh_long_head',
};

export function getBestiaryMobIconUrl(templateId: string): string {
  return DIRECT_TVK_ICONS[BESTIARY_MOB_ICON_KEYS[templateId] ?? 'mob_dire_wolf'];
}

const TIEN_KHU_FLOOR_ICON_KEYS: string[] = [
  'mob_spirit_slime',
  'mob_upper_fox_sovereign',
  'mob_upper_sword_wraith',
  'mob_yin_wraith',
  'mob_wild_boar',
  'mob_magma_demon',
  'mob_ice_golem',
  'mob_crimson_gargoyle',
  'mob_crimson_cultist',
  'boss_thanh_long_head',
  'mob_upper_celestial_guard',
  'mob_giant_spider',
  'mob_upper_fire_phoenix',
  'boss_san_ho_linh_quy',
  'boss_thanh_long_head',
];

export function getTienKhuGuardianIconUrl(floor: number): string {
  const key = TIEN_KHU_FLOOR_ICON_KEYS[Math.max(0, Math.min(TIEN_KHU_FLOOR_ICON_KEYS.length - 1, floor - 1))];
  return DIRECT_TVK_ICONS[key];
}

// Standalone 112x96 badges + exact [row, col] in tvk_zone_dioramas_atlas.png (672x288, 3x6 grid)
const ZONE_STANDALONE_BADGES: Record<string, string> = {
  thanh_van_thanh: DIRECT_TVK_ICONS.zone_badge_tien_thanh,
  vong_nguyet_ho: DIRECT_TVK_ICONS.zone_badge_lien_hoa,
  lac_ha_thon: DIRECT_TVK_ICONS.zone_badge_phong_diep,
  hac_vu_trach: DIRECT_TVK_ICONS.zone_badge_hac_vu,
  thien_mon: DIRECT_TVK_ICONS.zone_badge_thien_mon,
  phu_khong_tien_dao: DIRECT_TVK_ICONS.zone_badge_van_dao_bia,
  tu_linh_t1: DIRECT_TVK_ICONS.zone_badge_truc_lam,
  tu_linh_t5: DIRECT_TVK_ICONS.zone_badge_co_tich,
};

const ZONE_DIORAMA_ATLAS_CELLS: Record<string, [number, number]> = {
  tu_linh_bi_canh: [0, 0],
  dia_hoa_ma_uyen: [0, 3],
  huyet_vu_quan: [0, 5],
  tien_khu_nguc: [1, 0],
  van_hon_uyen: [1, 1],
  liet_duong_sa_mac: [1, 2],
  kinh_cuc_lam: [1, 5],
  han_bang_nguyen: [2, 0],
  huyen_thien_thanh: [0, 1],
  tu_linh_t2: [1, 3],
  tu_linh_t3: [1, 4],
  tu_linh_t4: [2, 1],
  tu_linh_t6: [2, 3],
  tu_linh_t7: [2, 4],
  tu_linh_t8: [2, 5],
};

export function getZoneDioramaUrl(zoneKey: string): string {
  const direct = ZONE_STANDALONE_BADGES[zoneKey];
  if (direct) return direct;
  const cell = ZONE_DIORAMA_ATLAS_CELLS[zoneKey];
  if (cell) {
    const dioSheet = getSheetImage('zoneDioramas');
    if (dioSheet) {
      return sliceSheetRectToDataUrl(`tvk_dio_${zoneKey}`, dioSheet, cell[1] * 112, cell[0] * 96, 112, 96);
    }
  }
  return DIRECT_TVK_ICONS.zone_badge_tien_thanh;
}
