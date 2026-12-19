import type { ElementType, MapId, MobSnapshot } from './types.js';

export const TILE_SIZE = 32;
export const MAP_COLS = 84;
export const MAP_ROWS = 60;
export const MAP_WIDTH_PX = MAP_COLS * TILE_SIZE;
export const MAP_HEIGHT_PX = MAP_ROWS * TILE_SIZE;

export type TileKind =
  | 'grass'
  | 'grass_flower'
  | 'stone'
  | 'stone_curb'
  | 'plaza'
  | 'dirt'
  | 'water'
  | 'bridge'
  | 'crimson_ground'
  | 'lava'
  | 'cloud_void'
  | 'jade_tile'
  | 'snow_ground'
  | 'ice_lake'
  | 'sand_ground'
  | 'swamp_ground'
  | 'celestial_marble';

export interface MapProp {
  id: string;
  kind:
    | 'bagua_portal'
    | 'pagoda'
    | 'market_stall'
    | 'dragon_pillar'
    | 'stone_lantern'
    | 'red_lantern'
    | 'willow_tree'
    | 'peach_tree'
    | 'pine_tree'
    | 'bamboo'
    | 'well'
    | 'cauldron'
    | 'pier'
    | 'boat'
    | 'lotus_lantern'
    | 'giant_statue'
    | 'sword_stele'
    | 'crystal_ore'
    | 'blood_pillar'
    | 'immortal_arch'
    | 'sect_main_hall'
    | 'sect_side_hall'
    | 'blacksmith_forge'
    | 'alchemy_pavilion'
    | 'merchant_house'
    | 'watchtower'
    | 'cave_abode'
    | 'spirit_waterfall'
    | 'waterwheel'
    | 'village_cottage'
    | 'spirit_farm'
    | 'resonance_altar'
    | 'desert_ruin_arch'
    | 'desert_oasis_shop'
    | 'fortress_gate'
    | 'notice_board'
    | 'signpost'
    | 'tea_table'
    | 'tea_lounge'
    | 'wine_counter'
    | 'wine_barrels'
    | 'rift_pagoda'
    | 'dragon_torii'
    | 'dragon_marble_pillar'
    | 'mossy_stele'
    | 'quykhu_arena_altar'
    | 'quykhu_sea_gate'
    | 'quykhu_rune_obelisk'
    | 'moba_nexus_blue'
    | 'moba_nexus_red'
    | 'moba_tower_blue'
    | 'moba_tower_red'
    | 'moba_brush'
    | 'outpost_beacon'
    | 'treasure_sampan';
  tx: number;
  ty: number;
  label?: string;
  subLabel?: string;
  solid?: boolean;
  wTiles?: number;
  hTiles?: number;
}

export interface NpcDef {
  id: string;
  name: string;
  title: string;
  role: 'weapon_master' | 'sect_envoy' | 'instructor' | 'oracle' | 'arena' | 'talisman_shop' | 'fisher' | 'merchant';
  tx: number;
  ty: number;
  robeColor: string;
  trimColor: string;
  hairColor: string;
  hasQuest?: boolean;
  dialogue: string;
}

export interface MobSpawnDef {
  id: string;
  templateId: string;
  name: string;
  tag: string;
  isBoss: boolean;
  isDummy: boolean;
  level: number;
  element: ElementType;
  tx: number;
  ty: number;
  maxHp: number;
  atk: number;
  def: number;
  tuViReward: number;
  linhThachReward: number;
  respawnMs: number;
  spriteKind: MobSnapshot['spriteKind'];
}

export interface MapDef {
  id: MapId;
  name: string;
  shortName: string;
  realmTierLabel: string;
  minRealmIndex: number;
  isSafe: boolean;
  isUpperRealm: boolean;
  teleportCost: number;
  weatherKind: 'clear' | 'rain' | 'spirit_motes';
  tempC: number;
  weatherLabel: string;
  spawnTx: number;
  spawnTy: number;
  worldMapPos: { xPct: number; yPct: number };
  description: string;
  ambientDay: string;
  ambientNight: string;
  props: MapProp[];
  npcs: NpcDef[];
  mobSpawns: MobSpawnDef[];
}

export const MAP_DEFS: Record<MapId, MapDef> = {
  thanh_van_thanh: {
    id: 'thanh_van_thanh',
    name: 'Thanh Vân Hoàng Thành',
    shortName: 'Thanh Vân Thành',
    realmTierLabel: 'Khu An Toàn · Chủ Thành',
    minRealmIndex: 0,
    isSafe: true,
    isUpperRealm: false,
    teleportCost: 0,
    weatherKind: 'spirit_motes',
    tempC: 20,
    weatherLabel: 'Quang đãng · Linh khí tụ',
    spawnTx: 42,
    spawnTy: 31,
    worldMapPos: { xPct: 54, yPct: 72 },
    description: 'Trung tâm tu tiên Hạ Giới với Truyền Tống Trận, Vạn Bảo Các, Mộc Nhân luyện chiêu và Chấp Sự Lý Mộc.',
    ambientDay: 'rgba(255,250,235,0)',
    ambientNight: 'rgba(11,19,42,0.22)',
    props: [
      { id: 'bagua_main', kind: 'bagua_portal', tx: 42, ty: 29, label: 'Truyền Tống Trận [M]' },
      // North Imperial Sect Complex & Waterfall Sanctuary (homestead_sect_v73_atlas.png!)
      { id: 'main_hall_tv', kind: 'sect_main_hall', tx: 42, ty: 12, label: 'Thanh Vân Đại Điện', solid: true, wTiles: 6, hTiles: 4 },
      { id: 'side_hall_w', kind: 'sect_side_hall', tx: 32, ty: 14, label: 'Tàng Kinh Các', solid: true, wTiles: 4, hTiles: 3 },
      { id: 'side_hall_e', kind: 'sect_side_hall', tx: 52, ty: 14, label: 'Chấp Pháp Đường', solid: true, wTiles: 4, hTiles: 3 },
      { id: 'cave_abode_tv', kind: 'cave_abode', tx: 25, ty: 14, label: 'Tiên Sơn Động Phủ [I]', solid: true, wTiles: 4, hTiles: 3 },
      { id: 'waterfall_tv', kind: 'spirit_waterfall', tx: 59, ty: 15, label: 'Linh Tuyền Thác', solid: true, wTiles: 3, hTiles: 3 },
      { id: 'res_altar_tv', kind: 'resonance_altar', tx: 42, ty: 20, label: 'Cảm Ứng Linh Đàn', solid: true, wTiles: 2, hTiles: 2 },
      // Artisan & Commerce Quarters (wave38_continent_atlas.png!)
      { id: 'forge_tv', kind: 'blacksmith_forge', tx: 28, ty: 18, label: 'Thần Binh Rèn Phường', solid: true, wTiles: 4, hTiles: 3 },
      { id: 'alchemy_tv', kind: 'alchemy_pavilion', tx: 55, ty: 22, label: 'Bách Thảo Đan Các', solid: true, wTiles: 4, hTiles: 3 },
      { id: 'farm_tv1', kind: 'spirit_farm', tx: 53, ty: 25 },
      { id: 'farm_tv2', kind: 'spirit_farm', tx: 57, ty: 25 },
      { id: 'merchant_tv', kind: 'merchant_house', tx: 55, ty: 45, label: 'Thương Hội Bách Hóa', solid: true, wTiles: 4, hTiles: 3 },
      { id: 'pagoda_vbc', kind: 'pagoda', tx: 29, ty: 39, label: 'Vạn Bảo Các', solid: true, wTiles: 5, hTiles: 4 },
      { id: 'stall_tra', kind: 'market_stall', tx: 29, ty: 23, label: 'Trà Quán Tiên Lộ', solid: true, wTiles: 3, hTiles: 2 },
      { id: 'tea_tbl_tv', kind: 'tea_table', tx: 32, ty: 23, solid: true, wTiles: 2, hTiles: 2 },
      { id: 'wine_bar_tv', kind: 'wine_barrels', tx: 26, ty: 24, solid: true, wTiles: 2, hTiles: 2 },
      { id: 'rift_tower_tv', kind: 'rift_pagoda', tx: 52, ty: 36, label: 'Tiên Khư Cổ Tháp', solid: true, wTiles: 3, hTiles: 3 },
      { id: 'stall_thao', kind: 'market_stall', tx: 27, ty: 29, label: 'Sạp Linh Thảo', solid: true, wTiles: 3, hTiles: 2 },
      { id: 'stall_phu', kind: 'market_stall', tx: 55, ty: 31, label: 'Phường Phù Lục · Tạp Hóa', solid: true, wTiles: 4, hTiles: 2 },
      { id: 'stall_qua', kind: 'market_stall', tx: 55, ty: 39, label: 'Sạp Linh Quả', solid: true, wTiles: 3, hTiles: 2 },
      // South Imperial Gate & War Drum Watchtowers + Canal Waterwheels
      { id: 'south_gate_tv', kind: 'immortal_arch', tx: 42, ty: 46, label: 'Thanh Vân Nam Môn' },
      { id: 'tower_sw', kind: 'watchtower', tx: 36, ty: 46, label: 'Tây Vọng Lâu', solid: true, wTiles: 3, hTiles: 3 },
      { id: 'tower_se', kind: 'watchtower', tx: 48, ty: 46, label: 'Đông Vọng Lâu', solid: true, wTiles: 3, hTiles: 3 },
      { id: 'wheel_w', kind: 'waterwheel', tx: 21, ty: 22 },
      { id: 'wheel_e', kind: 'waterwheel', tx: 62, ty: 24 },
      { id: 'notice_tv', kind: 'notice_board', tx: 36, ty: 25, label: 'Cáo Thị Tân Thủ' },
      { id: 'sign_tv', kind: 'signpost', tx: 45, ty: 33, label: 'Thí Kiếm →' },
      { id: 'stele_plaza', kind: 'sword_stele', tx: 49, ty: 32, label: 'Thanh Vân Cổ Bi' },
      { id: 'dragon_1', kind: 'dragon_pillar', tx: 34, ty: 36, solid: true },
      { id: 'dragon_2', kind: 'dragon_pillar', tx: 51, ty: 36, solid: true },
      { id: 'dragon_3', kind: 'dragon_pillar', tx: 34, ty: 22, solid: true },
      { id: 'dragon_4', kind: 'dragon_pillar', tx: 51, ty: 22, solid: true },
      { id: 'cauldron_1', kind: 'cauldron', tx: 25, ty: 37, solid: true },
      { id: 'well_1', kind: 'well', tx: 49, ty: 40, solid: true },
      { id: 'pier_east', kind: 'pier', tx: 60, ty: 31, label: 'Bến Câu Đông Hà' },
      { id: 'boat_east', kind: 'boat', tx: 63, ty: 33 },
      { id: 'sampan_tv', kind: 'treasure_sampan', tx: 62, ty: 29, label: 'Bảo Thuyền Linh Quyển' },
      { id: 'lotus_1', kind: 'lotus_lantern', tx: 64, ty: 29 },
      { id: 'lotus_2', kind: 'lotus_lantern', tx: 62, ty: 37 },
      { id: 'lotus_3', kind: 'lotus_lantern', tx: 20, ty: 34 },
      { id: 'lotus_4', kind: 'lotus_lantern', tx: 21, ty: 26 },
      // Red hanging lanterns framing the grand plaza (matching media_1797406756500_819ae4bb.jpg!)
      { id: 'rl_1', kind: 'red_lantern', tx: 39, ty: 25 },
      { id: 'rl_2', kind: 'red_lantern', tx: 49, ty: 25 },
      { id: 'rl_3', kind: 'red_lantern', tx: 39, ty: 33 },
      { id: 'rl_4', kind: 'red_lantern', tx: 46, ty: 33 },
      { id: 'rl_5', kind: 'red_lantern', tx: 31, ty: 31 },
      { id: 'rl_6', kind: 'red_lantern', tx: 50, ty: 31 },
      { id: 'rl_7', kind: 'red_lantern', tx: 39, ty: 41 },
      { id: 'rl_8', kind: 'red_lantern', tx: 46, ty: 41 },
      // 4 Stone lanterns flanking south plaza + 2 north + 2 side curbs
      { id: 'sl_1', kind: 'stone_lantern', tx: 36, ty: 37 },
      { id: 'sl_2', kind: 'stone_lantern', tx: 39, ty: 37 },
      { id: 'sl_3', kind: 'stone_lantern', tx: 45, ty: 37 },
      { id: 'sl_4', kind: 'stone_lantern', tx: 48, ty: 37 },
      { id: 'sl_5', kind: 'stone_lantern', tx: 33, ty: 33 },
      { id: 'sl_6', kind: 'stone_lantern', tx: 51, ty: 33 },
      // Trees & Bamboo framing the city edges
      { id: 'willow_1', kind: 'willow_tree', tx: 58, ty: 34, solid: true },
      { id: 'willow_2', kind: 'willow_tree', tx: 23, ty: 38, solid: true },
      { id: 'willow_3', kind: 'willow_tree', tx: 58, ty: 20, solid: true },
      { id: 'peach_1', kind: 'peach_tree', tx: 67, ty: 25, solid: true },
      { id: 'peach_2', kind: 'peach_tree', tx: 35, ty: 17, solid: true },
      { id: 'peach_3', kind: 'peach_tree', tx: 50, ty: 17, solid: true },
      { id: 'peach_4', kind: 'peach_tree', tx: 24, ty: 22, solid: true },
      { id: 'pine_1', kind: 'pine_tree', tx: 25, ty: 43, solid: true },
      { id: 'pine_2', kind: 'pine_tree', tx: 57, ty: 43, solid: true },
      { id: 'bamboo_1', kind: 'bamboo', tx: 58, ty: 41 },
      { id: 'bamboo_2', kind: 'bamboo', tx: 58, ty: 27 },
      { id: 'bamboo_3', kind: 'bamboo', tx: 26, ty: 33 },
    ],
    npcs: [
      {
        id: 'npc_ly_moc',
        name: 'Chấp Sự Lý Mộc',
        title: 'Chấp Sự Tân Thủ',
        role: 'weapon_master',
        tx: 40,
        ty: 25,
        robeColor: '#d8e8f8',
        trimColor: '#2563eb',
        hairColor: '#1e2436',
        hasQuest: true,
        dialogue: '“Phàm thân nhất niệm hướng Thanh Vân!” Linh đài của tiểu hữu rất thanh tịnh — hãy nhận Pháp Khí Bản Mệnh rồi ra Mộc Nhân Thái Cực khai thông kinh mạch đi!',
      },
      {
        id: 'npc_tong_mon',
        name: 'Tông Môn Sứ Giả',
        title: 'Chính Ma Dẫn Lộ',
        role: 'sect_envoy',
        tx: 33,
        ty: 25,
        robeColor: '#1e3a8a',
        trimColor: '#fbbf24',
        hairColor: '#1e293b',
        dialogue: 'Thập Đại Tông Môn tuy phân Chính – Ma, nhưng đại đạo ba ngàn đều quy về một chữ Cường! Chính Đạo thuận thiên vững như bàn thạch, Ma Đạo nghịch mệnh sát phạt đoạt thiên cơ!',
      },
      {
        id: 'npc_loi_chan',
        name: 'Giáo Đầu Lôi Minh',
        title: 'Luyện Chiêu Chỉ Điểm',
        role: 'instructor',
        tx: 47,
        ty: 31,
        robeColor: '#cbd5e1',
        trimColor: '#0284c7',
        hairColor: '#334155',
        dialogue: 'Mới nhập đạo chớ tham nhiều chiêu! Hãy tinh luyện chiêu khởi đầu [1] và kiếm phổ thông [Space], dùng [Shift] Ngự Phong Lướt thoát vòng sát chiêu đỏ của đại yêu, khi cảnh giới tăng sẽ mở [2–6] và [F2] Song Binh Khí!',
      },
      {
        id: 'npc_thien_co',
        name: 'Thiên Cơ Lão Nhân',
        title: 'Thiên Cơ Đột Phá',
        role: 'oracle',
        tx: 37,
        ty: 33,
        robeColor: '#6d28d9',
        trimColor: '#e2e8f0',
        hairColor: '#f1f5f9',
        dialogue: 'Lão phu đêm qua bấm quẻ thấy sao Tử Vi chiếu thẳng xuống Nam Môn... Khi bình Tu Vi viên mãn, đạo hữu hãy nghênh đón Thiên Lôi Độ Kiếp để thoát xác phàm thai, chứng quả Trường Sinh!',
      },
      {
        id: 'npc_vo_dai',
        name: 'Võ Đài Sứ',
        title: 'Thí Kiếm Võ Đài',
        role: 'arena',
        tx: 48,
        ty: 34,
        robeColor: '#7f1d1d',
        trimColor: '#f59e0b',
        hairColor: '#1f2937',
        dialogue: 'Kiếm không mài trên đá thì chẳng sắc, tu sĩ không trải qua huyết chiến thì đạo tâm dễ vỡ! Thử chiêu trên Mộc Nhân xong hãy mở Truyền Tống Trận [M] tiến vào Kinh Cức Lâm hoặc Tụ Linh Bí Cảnh!',
      },
      {
        id: 'npc_a_nghien',
        name: 'Phù Sư A Nghiên',
        title: 'Phường Phù Lục',
        role: 'talisman_shop',
        tx: 56,
        ty: 34,
        robeColor: '#2d1424',
        trimColor: '#f43f5e',
        hairColor: '#f8fafc',
        dialogue: 'Tu chân giới hiểm ác khôn lường, kẻ chết yểu phần nhiều vì khinh địch! Nhớ mang đủ Hồi Huyết Hồ Lô [Q], Ngọc Lộ [E], Lôi Công Phù [Z] và Tiểu Na Di Cổ Phù [V] trước khi xuất thành nhé!',
      },
      {
        id: 'npc_ngu_ong',
        name: 'Ngư Ông · Bến Câu',
        title: 'Hồ Sen Vọng Nguyệt',
        role: 'fisher',
        tx: 23,
        ty: 34,
        robeColor: '#4d7c58',
        trimColor: '#d97706',
        hairColor: '#d1d5db',
        dialogue: '“Túy ngọa vân đoan tiếu nhân thế, vạn kiếp phù du nhất chén trà.” Khi nào sát khí trong lòng quá thịnh, hãy ngồi xuống bờ hồ buông cần tĩnh tâm cùng lão!',
      },
      {
        id: 'npc_to_mi_nuong',
        name: 'Vạn Bảo Các Chủ · Tô Mị Nương',
        title: 'Vạn Bảo Các',
        role: 'merchant',
        tx: 29,
        ty: 42,
        robeColor: '#881337',
        trimColor: '#fde047',
        hairColor: '#1e1b2e',
        hasQuest: true,
        dialogue: 'Khắp Cửu Châu này không có kỳ trân dị bảo nào mà Vạn Bảo Các không thu mua! Đạo hữu cần đan dược, phù bảo, Thanh Linh Dịch hay muốn ký gửi thần binh trên Hoán Bảo Đài [G] cứ tìm thiếp.',
      },
      {
        id: 'npc_lang_phong',
        name: 'Lăng Phong',
        title: 'Thanh Vân Kiếm Tôn',
        role: 'instructor',
        tx: 38,
        ty: 31,
        robeColor: '#dbeafe',
        trimColor: '#0ea5e9',
        hairColor: '#0f172a',
        dialogue: 'Ba ngàn năm trước tổ sư một kiếm chấn退 vạn ma! Ngồi tọa thiền vận Chu Thiên nơi quảng trường sẽ tự ngưng tụ linh khí, rảnh rỗi nhớ mở Tiểu Thuyết Chính Tuyến [L] xem Thiên Cơ Kỳ Ngộ!',
      },
      {
        id: 'npc_van_sinh_thien',
        name: 'Vạn Sinh Thiên',
        title: 'Nguyên Anh · Sơ kỳ',
        role: 'oracle',
        tx: 45,
        ty: 25,
        robeColor: '#d1fae5',
        trimColor: '#10b981',
        hairColor: '#1e293b',
        dialogue: 'Mỗi chiêu thức đều ẩn chứa Tam Khiếu Linh Văn. Nếu khảm đúng [Phá Quân Văn] và [Cửu Tiêu Lôi Văn], dù là bậc Nguyên Anh vượt cấp trảm Hóa Thần cũng chẳng phải chuyện hoang đường!',
      },
    ],
    mobSpawns: [
      {
        id: 'dummy_taichi',
        templateId: 'dummy_taichi',
        name: 'Mộc Nhân · Thái Cực',
        tag: 'Mộc Nhân',
        isBoss: false,
        isDummy: true,
        level: 1,
        element: 'tho',
        tx: 37,
        ty: 28,
        maxHp: 2400,
        atk: 0,
        def: 6,
        tuViReward: 18,
        linhThachReward: 8,
        respawnMs: 2500,
        spriteKind: 'dummy_taichi',
      },
      {
        id: 'dummy_train',
        templateId: 'dummy_train',
        name: 'Mộc Nhân · Luyện Chiêu',
        tag: 'Mộc Nhân',
        isBoss: false,
        isDummy: true,
        level: 2,
        element: 'kim_loi',
        tx: 47,
        ty: 28,
        maxHp: 5000,
        atk: 0,
        def: 10,
        tuViReward: 25,
        linhThachReward: 12,
        respawnMs: 2500,
        spriteKind: 'dummy_train',
      },
    ],
  },

  vong_nguyet_ho: {
    id: 'vong_nguyet_ho',
    name: 'Vọng Nguyệt Trúc Hồ',
    shortName: 'Vọng Nguyệt Hồ',
    realmTierLabel: 'Khu An Toàn · Ngư Đạo Câu Cá',
    minRealmIndex: 0,
    isSafe: true,
    isUpperRealm: false,
    teleportCost: 0,
    weatherKind: 'spirit_motes',
    tempC: 17,
    weatherLabel: 'Trăng thanh gió mát · Hồ sen',
    spawnTx: 42,
    spawnTy: 31,
    worldMapPos: { xPct: 43, yPct: 81 },
    description: 'Hồ sen trúc xanh tĩnh lặng dưới trăng — nơi buông cần câu Linh Ngư, Huyền Quy và Bảo Rương Đáy Hồ.',
    ambientDay: 'rgba(180,240,255,0.03)',
    ambientNight: 'rgba(10,20,46,0.34)',
    props: [
      { id: 'vn_portal', kind: 'bagua_portal', tx: 42, ty: 29, label: 'Truyền Tống Trận [M]' },
      { id: 'vn_waterfall', kind: 'spirit_waterfall', tx: 42, ty: 20, label: 'Vọng Nguyệt Thác', solid: true, wTiles: 3, hTiles: 2 },
      { id: 'vn_sea_gate', kind: 'quykhu_sea_gate', tx: 52, ty: 21, label: 'Quy Khư Long Môn', solid: true, wTiles: 4, hTiles: 3 },
      { id: 'vn_tea', kind: 'alchemy_pavilion', tx: 33, ty: 23, label: 'Nguyệt Hồ Trà Các', solid: true, wTiles: 3, hTiles: 2 },
      { id: 'vn_tea_tbl', kind: 'tea_table', tx: 36, ty: 25, solid: true, wTiles: 2, hTiles: 2 },
      { id: 'vn_tea_lng', kind: 'tea_lounge', tx: 30, ty: 25, solid: true, wTiles: 2, hTiles: 2 },
      { id: 'vn_pier_s', kind: 'pier', tx: 42, ty: 38, label: 'Bến Câu Vọng Nguyệt' },
      { id: 'vn_pier_e', kind: 'pier', tx: 52, ty: 32 },
      { id: 'vn_boat1', kind: 'boat', tx: 48, ty: 41 },
      { id: 'vn_boat2', kind: 'boat', tx: 34, ty: 40 },
      { id: 'vn_sampan', kind: 'treasure_sampan', tx: 42, ty: 43, label: 'Bảo Thuyền Vọng Nguyệt' },
      { id: 'vn_lotus1', kind: 'lotus_lantern', tx: 38, ty: 42 },
      { id: 'vn_lotus2', kind: 'lotus_lantern', tx: 46, ty: 44 },
      { id: 'vn_lotus3', kind: 'lotus_lantern', tx: 55, ty: 37 },
      { id: 'vn_lotus4', kind: 'lotus_lantern', tx: 30, ty: 35 },
      { id: 'vn_w1', kind: 'willow_tree', tx: 35, ty: 26, solid: true },
      { id: 'vn_w2', kind: 'willow_tree', tx: 49, ty: 26, solid: true },
      { id: 'vn_p1', kind: 'peach_tree', tx: 31, ty: 31, solid: true },
      { id: 'vn_p2', kind: 'peach_tree', tx: 53, ty: 27, solid: true },
      { id: 'vn_b1', kind: 'bamboo', tx: 36, ty: 22 },
      { id: 'vn_b2', kind: 'bamboo', tx: 48, ty: 22 },
      { id: 'vn_sl1', kind: 'stone_lantern', tx: 39, ty: 34 },
      { id: 'vn_sl2', kind: 'stone_lantern', tx: 45, ty: 34 },
      { id: 'vn_rl1', kind: 'red_lantern', tx: 38, ty: 28 },
      { id: 'vn_rl2', kind: 'red_lantern', tx: 46, ty: 28 },
    ],
    npcs: [
      {
        id: 'npc_ngu_ong_ho',
        name: 'Ngư Ông · Trúc Hồ',
        title: 'Ngư Đạo Tông Sư',
        role: 'fisher',
        tx: 42,
        ty: 35,
        robeColor: '#4d7c58',
        trimColor: '#d97706',
        hairColor: '#e2e8f0',
        dialogue: '“Lưỡi câu vớt ánh trăng tan vỡ, bùn sâu ẩn giấu kiếm tiên xưa...” Mặt hồ Vọng Nguyệt không chỉ có Kim Lý, Huyền Quy mà còn chôn giấu nửa thanh cổ kiếm ngàn năm cho người hữu duyên!',
      },
    ],
    mobSpawns: [],
  },

  kinh_cuc_lam: {
    id: 'kinh_cuc_lam',
    name: 'Kinh Cức Lâm',
    shortName: 'Kinh Cức Lâm',
    realmTierLabel: 'Luyện Khí Bậc 1–3 · Mộc',
    minRealmIndex: 0,
    isSafe: false,
    isUpperRealm: false,
    teleportCost: 0,
    weatherKind: 'spirit_motes',
    tempC: 19,
    weatherLabel: 'Rừng linh mộc · Gió nhẹ',
    spawnTx: 42,
    spawnTy: 48,
    worldMapPos: { xPct: 80, yPct: 56 },
    description: 'Khu rừng yêu thú Hạ Giới thích hợp cho đệ tử Luyện Khí săn yêu và khiêu chiến Boss Thanh Tiêu Tinh Long.',
    ambientDay: 'rgba(20,60,25,0.03)',
    ambientNight: 'rgba(10,22,38,0.36)',
    props: [
      { id: 'kcl_portal', kind: 'bagua_portal', tx: 42, ty: 50, label: 'Về Thanh Vân Thành [M]' },
      { id: 'kcl_beacon', kind: 'outpost_beacon', tx: 49, ty: 47, label: 'Phong Hỏa Linh Đài', solid: true },
      { id: 'kcl_tower', kind: 'watchtower', tx: 35, ty: 47, label: 'Tiền Đồn Kinh Cức', solid: true, wTiles: 2, hTiles: 2 },
      { id: 'kcl_sign', kind: 'signpost', tx: 45, ty: 47, label: '↑ Sào Huyệt Tinh Long' },
      { id: 'kcl_altar', kind: 'resonance_altar', tx: 42, ty: 34, label: 'Linh Mộc Cổ Đàn', solid: true, wTiles: 2, hTiles: 2 },
      { id: 'kcl_ore1', kind: 'crystal_ore', tx: 25, ty: 24, label: '[Khoáng] Linh Mộc Tinh' },
      { id: 'kcl_ore2', kind: 'crystal_ore', tx: 58, ty: 26, label: '[Khoáng] Thanh Ngọc Thạch' },
      { id: 'kcl_stele', kind: 'sword_stele', tx: 42, ty: 19, label: 'Kiếm Ý Cổ Bi' },
      { id: 'kcl_p1', kind: 'pine_tree', tx: 20, ty: 18, solid: true },
      { id: 'kcl_p2', kind: 'pine_tree', tx: 63, ty: 18, solid: true },
      { id: 'kcl_p3', kind: 'peach_tree', tx: 30, ty: 44, solid: true },
      { id: 'kcl_p4', kind: 'willow_tree', tx: 54, ty: 45, solid: true },
      { id: 'kcl_p5', kind: 'pine_tree', tx: 18, ty: 36, solid: true },
      { id: 'kcl_p6', kind: 'pine_tree', tx: 65, ty: 36, solid: true },
      { id: 'kcl_b1', kind: 'bamboo', tx: 34, ty: 34 },
      { id: 'kcl_b2', kind: 'bamboo', tx: 50, ty: 34 },
      { id: 'kcl_l1', kind: 'red_lantern', tx: 38, ty: 48 },
      { id: 'kcl_l2', kind: 'red_lantern', tx: 46, ty: 48 },
    ],
    npcs: [
      {
        id: 'npc_doc_co',
        name: 'Độc Cô Phong',
        title: 'Tán Tu Trảm Yêu Khách',
        role: 'instructor',
        tx: 39,
        ty: 47,
        robeColor: '#334155',
        trimColor: '#38bdf8',
        hairColor: '#cbd5e1',
        dialogue: 'Bắc lâm sâu thẳm có Thanh Tiêu Tinh Long canh giữ một mảnh lụa vàng Thiên Thư từ thời Viễn Cổ! Khi chưa luyện vững thân pháp Ngự Phong Lướt [Shift], chớ dại dột bước vào vòng sấm sét của nó!',
      },
    ],
    mobSpawns: [
      { id: 'kcl_w1', templateId: 'wolf', name: 'Linh Lâm Yêu Lang', tag: 'Yêu thú', isBoss: false, isDummy: false, level: 1, element: 'moc', tx: 26, ty: 38, maxHp: 520, atk: 24, def: 8, tuViReward: 48, linhThachReward: 18, respawnMs: 6500, spriteKind: 'wolf' },
      { id: 'kcl_w2', templateId: 'wolf', name: 'Linh Lâm Yêu Lang', tag: 'Yêu thú', isBoss: false, isDummy: false, level: 1, element: 'moc', tx: 31, ty: 34, maxHp: 520, atk: 24, def: 8, tuViReward: 48, linhThachReward: 18, respawnMs: 6500, spriteKind: 'wolf' },
      { id: 'kcl_w3', templateId: 'wolf', name: 'Hồng Nhãn Hắc Lang', tag: 'Yêu thú', isBoss: false, isDummy: false, level: 2, element: 'moc', tx: 54, ty: 38, maxHp: 640, atk: 30, def: 10, tuViReward: 62, linhThachReward: 24, respawnMs: 6500, spriteKind: 'wolf' },
      { id: 'kcl_w4', templateId: 'wolf', name: 'Hồng Nhãn Hắc Lang', tag: 'Yêu thú', isBoss: false, isDummy: false, level: 2, element: 'moc', tx: 58, ty: 32, maxHp: 640, atk: 30, def: 10, tuViReward: 62, linhThachReward: 24, respawnMs: 6500, spriteKind: 'wolf' },
      { id: 'kcl_t1', templateId: 'treant', name: 'Thanh Mộc Thụ Yêu', tag: 'Tinh linh', isBoss: false, isDummy: false, level: 2, element: 'moc', tx: 27, ty: 26, maxHp: 780, atk: 32, def: 14, tuViReward: 78, linhThachReward: 28, respawnMs: 7500, spriteKind: 'treant' },
      { id: 'kcl_t2', templateId: 'treant', name: 'Thanh Mộc Thụ Yêu', tag: 'Tinh linh', isBoss: false, isDummy: false, level: 2, element: 'moc', tx: 55, ty: 24, maxHp: 780, atk: 32, def: 14, tuViReward: 78, linhThachReward: 28, respawnMs: 7500, spriteKind: 'treant' },
      { id: 'kcl_s1', templateId: 'snake', name: 'Bích Ngọc Độc Xà', tag: 'Độc thú', isBoss: false, isDummy: false, level: 2, element: 'co_doc', tx: 37, ty: 28, maxHp: 620, atk: 34, def: 10, tuViReward: 72, linhThachReward: 26, respawnMs: 6500, spriteKind: 'snake' },
      { id: 'kcl_s2', templateId: 'snake', name: 'Bích Ngọc Độc Xà', tag: 'Độc thú', isBoss: false, isDummy: false, level: 2, element: 'co_doc', tx: 47, ty: 28, maxHp: 620, atk: 34, def: 10, tuViReward: 72, linhThachReward: 26, respawnMs: 6500, spriteKind: 'snake' },
      {
        id: 'boss_thanh_tieu',
        templateId: 'boss_thanh_tieu',
        name: 'Thanh Tiêu Tinh Long',
        tag: 'Boss Khu Vực',
        isBoss: true,
        isDummy: false,
        level: 3,
        element: 'kim_loi',
        tx: 42,
        ty: 15,
        maxHp: 5800,
        atk: 64,
        def: 22,
        tuViReward: 540,
        linhThachReward: 260,
        respawnMs: 35000,
        spriteKind: 'dragon_azure',
      },
    ],
  },

  tu_linh_bi_canh: {
    id: 'tu_linh_bi_canh',
    name: 'Tụ Linh Bí Cảnh · Bãi Quái Treo Máy',
    shortName: 'Tụ Linh Bí Cảnh',
    realmTierLabel: 'Tầng 1–2 · Hồi nhanh 3.6s',
    minRealmIndex: 0,
    isSafe: false,
    isUpperRealm: false,
    teleportCost: 0,
    weatherKind: 'rain',
    tempC: 18,
    weatherLabel: 'Linh Vũ · Mưa linh khí',
    spawnTx: 42,
    spawnTy: 34,
    worldMapPos: { xPct: 20, yPct: 52 },
    description: 'Bí cảnh tụ linh quái đông hồi siêu nhanh 3.6 giây, có Yêu Lang Đầu Đàn trấn giữ giữa đài cổ.',
    ambientDay: 'rgba(180,220,255,0.04)',
    ambientNight: 'rgba(14,24,44,0.32)',
    props: [
      { id: 'tl_portal', kind: 'bagua_portal', tx: 42, ty: 34, label: 'Truyền Tống Trận [M]' },
      { id: 'tl_quykhu_altar', kind: 'quykhu_arena_altar', tx: 42, ty: 28, label: 'Tụ Linh Cổ Trận' },
      { id: 'tl_statue', kind: 'giant_statue', tx: 42, ty: 21, label: 'Thượng Cổ Đạo Tôn', solid: true, wTiles: 5, hTiles: 4 },
      { id: 'tl_d1', kind: 'dragon_pillar', tx: 37, ty: 31, solid: true },
      { id: 'tl_d2', kind: 'dragon_pillar', tx: 47, ty: 31, solid: true },
      { id: 'tl_d3', kind: 'dragon_pillar', tx: 37, ty: 38, solid: true },
      { id: 'tl_d4', kind: 'dragon_pillar', tx: 47, ty: 38, solid: true },
      { id: 'tl_ore1', kind: 'crystal_ore', tx: 27, ty: 22, label: '[Khoáng] Bí Cảnh Linh Khoáng' },
      { id: 'tl_stele', kind: 'sword_stele', tx: 57, ty: 21, label: 'Kiếm Ý Cổ Bi' },
      { id: 'tl_l1', kind: 'red_lantern', tx: 33, ty: 28 },
      { id: 'tl_l2', kind: 'red_lantern', tx: 51, ty: 28 },
      { id: 'tl_l3', kind: 'red_lantern', tx: 33, ty: 40 },
      { id: 'tl_l4', kind: 'red_lantern', tx: 51, ty: 40 },
    ],
    npcs: [],
    mobSpawns: [
      // Dense AFK pockets with 3.6s respawn!
      { id: 'tl_1', templateId: 'wolf', name: 'Linh Lâm Yêu Lang', tag: 'Bí Cảnh', isBoss: false, isDummy: false, level: 1, element: 'moc', tx: 30, ty: 26, maxHp: 460, atk: 20, def: 7, tuViReward: 55, linhThachReward: 22, respawnMs: 3600, spriteKind: 'wolf' },
      { id: 'tl_2', templateId: 'wolf', name: 'Linh Lâm Yêu Lang', tag: 'Bí Cảnh', isBoss: false, isDummy: false, level: 1, element: 'moc', tx: 33, ty: 29, maxHp: 460, atk: 20, def: 7, tuViReward: 55, linhThachReward: 22, respawnMs: 3600, spriteKind: 'wolf' },
      { id: 'tl_3', templateId: 'wolf', name: 'Linh Lâm Yêu Lang', tag: 'Bí Cảnh', isBoss: false, isDummy: false, level: 1, element: 'moc', tx: 28, ty: 32, maxHp: 460, atk: 20, def: 7, tuViReward: 55, linhThachReward: 22, respawnMs: 3600, spriteKind: 'wolf' },
      { id: 'tl_4', templateId: 'wolf', name: 'Linh Lâm Yêu Lang', tag: 'Bí Cảnh', isBoss: false, isDummy: false, level: 1, element: 'moc', tx: 52, ty: 26, maxHp: 460, atk: 20, def: 7, tuViReward: 55, linhThachReward: 22, respawnMs: 3600, spriteKind: 'wolf' },
      { id: 'tl_5', templateId: 'wolf', name: 'Linh Lâm Yêu Lang', tag: 'Bí Cảnh', isBoss: false, isDummy: false, level: 1, element: 'moc', tx: 55, ty: 29, maxHp: 460, atk: 20, def: 7, tuViReward: 55, linhThachReward: 22, respawnMs: 3600, spriteKind: 'wolf' },
      { id: 'tl_6', templateId: 'wolf', name: 'Linh Lâm Yêu Lang', tag: 'Bí Cảnh', isBoss: false, isDummy: false, level: 1, element: 'moc', tx: 52, ty: 33, maxHp: 460, atk: 20, def: 7, tuViReward: 55, linhThachReward: 22, respawnMs: 3600, spriteKind: 'wolf' },
      { id: 'tl_7', templateId: 'wolf', name: 'Linh Lâm Yêu Lang', tag: 'Bí Cảnh', isBoss: false, isDummy: false, level: 2, element: 'moc', tx: 30, ty: 42, maxHp: 560, atk: 24, def: 9, tuViReward: 68, linhThachReward: 26, respawnMs: 3600, spriteKind: 'wolf' },
      { id: 'tl_8', templateId: 'wolf', name: 'Linh Lâm Yêu Lang', tag: 'Bí Cảnh', isBoss: false, isDummy: false, level: 2, element: 'moc', tx: 54, ty: 42, maxHp: 560, atk: 24, def: 9, tuViReward: 68, linhThachReward: 26, respawnMs: 3600, spriteKind: 'wolf' },
      {
        id: 'tl_alpha',
        templateId: 'wolf_alpha',
        name: 'Yêu Lang Đầu Đàn',
        tag: 'Tinh Anh',
        isBoss: true,
        isDummy: false,
        level: 2,
        element: 'hoa',
        tx: 42,
        ty: 28,
        maxHp: 2800,
        atk: 42,
        def: 15,
        tuViReward: 290,
        linhThachReward: 130,
        respawnMs: 18000,
        spriteKind: 'wolf_alpha',
      },
    ],
  },

  huyet_vu_quan: {
    id: 'huyet_vu_quan',
    name: 'Huyết Vụ Quan · Ma Vực',
    shortName: 'Huyết Vụ Quan',
    realmTierLabel: 'Trúc Cơ – Kim Đan · Ma Khí',
    minRealmIndex: 0,
    isSafe: false,
    isUpperRealm: false,
    teleportCost: 20,
    weatherKind: 'rain',
    tempC: 34,
    weatherLabel: 'Huyết Vụ · Ma khí dày đặc',
    spawnTx: 42,
    spawnTy: 48,
    worldMapPos: { xPct: 33, yPct: 24 },
    description: 'Chiến địa Ma Vực rực lửa dung nham, nơi Long Uyên Hắc Long (Boss Thế Giới) trấn thủ. Ma Đạo nhận +25% kháng ma khí.',
    ambientDay: 'rgba(120,16,24,0.14)',
    ambientNight: 'rgba(60,8,18,0.42)',
    props: [
      { id: 'hvq_portal', kind: 'bagua_portal', tx: 42, ty: 49, label: 'Truyền Tống Trận [M]' },
      { id: 'hvq_gate', kind: 'fortress_gate', tx: 42, ty: 42, label: 'Huyết Vụ Ma Quan' },
      { id: 'hvq_torii', kind: 'dragon_torii', tx: 42, ty: 22, label: 'Long Uyên Ma Môn' },
      // Tiên Ma Chiến Trường — Chính Đạo (Tây) vs Ma Đạo (Đông) Linh Mạch & Hộ Tháp!
      { id: 'hvq_nexus_b', kind: 'moba_nexus_blue', tx: 22, ty: 33, label: 'Chính Đạo Linh Đàn', solid: true, wTiles: 3, hTiles: 3 },
      { id: 'hvq_tower_b', kind: 'moba_tower_blue', tx: 30, ty: 33, label: 'Hộ Tháp Chính Đạo', solid: true, wTiles: 2, hTiles: 3 },
      { id: 'hvq_nexus_r', kind: 'moba_nexus_red', tx: 62, ty: 33, label: 'Ma Đạo Huyết Đàn', solid: true, wTiles: 3, hTiles: 3 },
      { id: 'hvq_tower_r', kind: 'moba_tower_red', tx: 54, ty: 33, label: 'Hộ Tháp Ma Đạo', solid: true, wTiles: 2, hTiles: 3 },
      { id: 'hvq_brush1', kind: 'moba_brush', tx: 27, ty: 28 },
      { id: 'hvq_brush2', kind: 'moba_brush', tx: 57, ty: 28 },
      { id: 'hvq_beacon_w', kind: 'outpost_beacon', tx: 37, ty: 43, solid: true },
      { id: 'hvq_beacon_e', kind: 'outpost_beacon', tx: 47, ty: 43, solid: true },
      { id: 'hvq_tw1', kind: 'watchtower', tx: 34, ty: 43, solid: true, wTiles: 2, hTiles: 2 },
      { id: 'hvq_tw2', kind: 'watchtower', tx: 50, ty: 43, solid: true, wTiles: 2, hTiles: 2 },
      { id: 'hvq_bp1', kind: 'blood_pillar', tx: 35, ty: 24, solid: true },
      { id: 'hvq_bp2', kind: 'blood_pillar', tx: 49, ty: 24, solid: true },
      { id: 'hvq_bp3', kind: 'blood_pillar', tx: 35, ty: 38, solid: true },
      { id: 'hvq_bp4', kind: 'blood_pillar', tx: 49, ty: 38, solid: true },
      { id: 'hvq_caul', kind: 'cauldron', tx: 42, ty: 36, solid: true },
      { id: 'hvq_l1', kind: 'red_lantern', tx: 38, ty: 46 },
      { id: 'hvq_l2', kind: 'red_lantern', tx: 46, ty: 46 },
    ],
    npcs: [
      {
        id: 'npc_luc_y',
        name: 'Lục Y Chuông Linh',
        title: 'Đoạn Tình Nhai Tàn Ảnh',
        role: 'oracle',
        tx: 39,
        ty: 45,
        robeColor: '#14532d',
        trimColor: '#4ade80',
        hairColor: '#0f172a',
        dialogue: '“Cửu U Âm Linh, chư thiên thần ma, dĩ ngã huyết khu, phụng vi hy sinh...” Tiếng chuông Hợp Hoan bên Đoạn Tình Nhai vẫn ngân suốt ba ngàn năm, chờ một người dẹp yên huyết hỏa của Long Uyên Hắc Long!',
      },
    ],
    mobSpawns: [
      { id: 'hvq_m1', templateId: 'demon_cultist', name: 'Huyết Sát Ma Tu', tag: 'Ma Đạo', isBoss: false, isDummy: false, level: 3, element: 'huyet', tx: 28, ty: 38, maxHp: 1350, atk: 54, def: 22, tuViReward: 170, linhThachReward: 65, respawnMs: 7000, spriteKind: 'demon_cultist' },
      { id: 'hvq_m2', templateId: 'demon_cultist', name: 'Huyết Sát Ma Tu', tag: 'Ma Đạo', isBoss: false, isDummy: false, level: 3, element: 'huyet', tx: 56, ty: 38, maxHp: 1350, atk: 54, def: 22, tuViReward: 170, linhThachReward: 65, respawnMs: 7000, spriteKind: 'demon_cultist' },
      { id: 'hvq_tm_b1', templateId: 'celestial_guard', name: 'Tiên Môn Hộ Vệ', tag: 'Tiên Ma Chiến', isBoss: false, isDummy: false, level: 3, element: 'phong', tx: 33, ty: 33, maxHp: 1420, atk: 55, def: 24, tuViReward: 185, linhThachReward: 70, respawnMs: 6500, spriteKind: 'celestial_guard' },
      { id: 'hvq_tm_r1', templateId: 'demon_cultist', name: 'Huyết Đàn Chiến Binh', tag: 'Tiên Ma Chiến', isBoss: false, isDummy: false, level: 3, element: 'hoa', tx: 51, ty: 33, maxHp: 1420, atk: 56, def: 23, tuViReward: 185, linhThachReward: 70, respawnMs: 6500, spriteKind: 'demon_cultist' },
      { id: 'hvq_y1', templateId: 'yin_soldier', name: 'Cửu U Âm Binh', tag: 'U Hồn', isBoss: false, isDummy: false, level: 3, element: 'am_hon', tx: 30, ty: 28, maxHp: 1500, atk: 58, def: 25, tuViReward: 195, linhThachReward: 72, respawnMs: 7500, spriteKind: 'yin_soldier' },
      { id: 'hvq_y2', templateId: 'yin_soldier', name: 'Cửu U Âm Binh', tag: 'U Hồn', isBoss: false, isDummy: false, level: 3, element: 'am_hon', tx: 54, ty: 28, maxHp: 1500, atk: 58, def: 25, tuViReward: 195, linhThachReward: 72, respawnMs: 7500, spriteKind: 'yin_soldier' },
      { id: 'hvq_f1', templateId: 'fire_demon', name: 'Dung Nham Hỏa Ma', tag: 'Hỏa Ma', isBoss: false, isDummy: false, level: 4, element: 'hoa', tx: 42, ty: 30, maxHp: 1850, atk: 68, def: 28, tuViReward: 240, linhThachReward: 88, respawnMs: 8000, spriteKind: 'fire_demon' },
      {
        id: 'boss_long_uyen',
        templateId: 'boss_long_uyen',
        name: 'Long Uyên Hắc Long',
        tag: 'Boss Thế Giới',
        isBoss: true,
        isDummy: false,
        level: 5,
        element: 'huyet',
        tx: 42,
        ty: 17,
        maxHp: 14500,
        atk: 118,
        def: 46,
        tuViReward: 1600,
        linhThachReward: 780,
        respawnMs: 45000,
        spriteKind: 'dragon_black',
      },
    ],
  },

  phu_khong_tien_dao: {
    id: 'phu_khong_tien_dao',
    name: 'Thượng Giới · Phù Không Quần Đảo · Vạn Yêu Linh Sơn',
    shortName: 'Phù Không Tiên Đảo',
    realmTierLabel: 'Thượng Giới · Vạn Yêu Linh Sơn (Nguyên Anh+)',
    minRealmIndex: 0,
    isSafe: false,
    isUpperRealm: true,
    teleportCost: 20,
    weatherKind: 'spirit_motes',
    tempC: 15,
    weatherLabel: 'Biển Mây · Tinh Hà rực sáng',
    spawnTx: 42,
    spawnTy: 46,
    worldMapPos: { xPct: 72, yPct: 22 },
    description: 'Quần đảo phù không & Vạn Yêu Linh Sơn lơ lửng giữa biển mây Thượng Giới, nơi Cửu Vĩ Yêu Tôn, Hỏa Phượng, Tinh Hà Kiếm Linh, Thiên Cung Vệ Binh và Tử Tiêu Tinh Long ngự trị.',
    ambientDay: 'rgba(130,190,255,0.06)',
    ambientNight: 'rgba(20,16,54,0.34)',
    props: [
      { id: 'pk_portal', kind: 'bagua_portal', tx: 42, ty: 47, label: 'Truyền Tống Trận [M]' },
      { id: 'pk_arch', kind: 'immortal_arch', tx: 42, ty: 39, label: 'Nam Thiên Tiên Môn' },
      { id: 'pk_lamp1', kind: 'lotus_lantern', tx: 37, ty: 40, label: 'Liên Hoa Linh Đăng' },
      { id: 'pk_lamp2', kind: 'lotus_lantern', tx: 47, ty: 40, label: 'Liên Hoa Linh Đăng' },
      { id: 'pk_d1', kind: 'dragon_pillar', tx: 34, ty: 28, solid: true },
      { id: 'pk_d2', kind: 'dragon_pillar', tx: 50, ty: 28, solid: true },
      { id: 'pk_peach1', kind: 'peach_tree', tx: 29, ty: 40, label: 'Bàn Đào Tiên Thụ', solid: true },
      { id: 'pk_peach2', kind: 'peach_tree', tx: 55, ty: 40, label: 'Bàn Đào Tiên Thụ', solid: true },
      { id: 'pk_ore1', kind: 'crystal_ore', tx: 30, ty: 22, label: '[Tiên Khoáng] Tinh Hà Ngọc' },
      { id: 'pk_ore2', kind: 'crystal_ore', tx: 54, ty: 22, label: '[Tiên Khoáng] Tử Tiêu Tinh' },
    ],
    npcs: [
      {
        id: 'npc_tu_tieu_su',
        name: 'Thái Hư Du Tiên',
        title: 'Cửu Thiên Hành Giả',
        role: 'oracle',
        tx: 39,
        ty: 45,
        robeColor: '#e0f2fe',
        trimColor: '#38bdf8',
        hairColor: '#f8fafc',
        dialogue: 'Ba ngàn năm qua Tử Tiêu Tinh Long mượn danh Thiên Quy khóa chặt Tiên Nguyên trên Phù Không Quần Đảo & Vạn Yêu Linh Sơn này! Đạo hữu từ Hạ Giới nghịch thiên đi lên, liệu một kiếm trong tay có dám trảm long khai vận?',
      },
    ],
    mobSpawns: [
      { id: 'pk_1', templateId: 'star_spirit', name: 'Tinh Hà Kiếm Linh', tag: 'Thượng Giới', isBoss: false, isDummy: false, level: 5, element: 'kim_loi', tx: 31, ty: 34, maxHp: 3200, atk: 110, def: 48, tuViReward: 520, linhThachReward: 180, respawnMs: 7500, spriteKind: 'star_spirit' },
      { id: 'pk_2', templateId: 'star_spirit', name: 'Cửu Vĩ Yêu Hồ Vương', tag: 'Vạn Yêu Linh Sơn', isBoss: false, isDummy: false, level: 6, element: 'phong', tx: 53, ty: 33, maxHp: 3900, atk: 126, def: 54, tuViReward: 640, linhThachReward: 210, respawnMs: 7500, spriteKind: 'star_spirit' },
      { id: 'pk_3', templateId: 'celestial_guard', name: 'Thiên Cung Kim Giáp Vệ', tag: 'Tiên Binh', isBoss: false, isDummy: false, level: 6, element: 'kim_loi', tx: 34, ty: 24, maxHp: 4100, atk: 132, def: 58, tuViReward: 680, linhThachReward: 220, respawnMs: 8000, spriteKind: 'celestial_guard' },
      { id: 'pk_4', templateId: 'celestial_guard', name: 'Thiên Cung Kim Giáp Vệ', tag: 'Tiên Binh', isBoss: false, isDummy: false, level: 6, element: 'kim_loi', tx: 50, ty: 24, maxHp: 4100, atk: 132, def: 58, tuViReward: 680, linhThachReward: 220, respawnMs: 8000, spriteKind: 'celestial_guard' },
      { id: 'pk_5', templateId: 'fire_demon', name: 'Linh Sơn Hỏa Phượng', tag: 'Vạn Yêu Linh Sơn', isBoss: false, isDummy: false, level: 7, element: 'hoa', tx: 27, ty: 28, maxHp: 4500, atk: 142, def: 60, tuViReward: 740, linhThachReward: 245, respawnMs: 8000, spriteKind: 'fire_demon' },
      { id: 'pk_6', templateId: 'fire_demon', name: 'Linh Sơn Hỏa Phượng', tag: 'Vạn Yêu Linh Sơn', isBoss: false, isDummy: false, level: 7, element: 'hoa', tx: 57, ty: 28, maxHp: 4500, atk: 142, def: 60, tuViReward: 740, linhThachReward: 245, respawnMs: 8000, spriteKind: 'fire_demon' },
      {
        id: 'boss_tu_tieu',
        templateId: 'boss_tu_tieu',
        name: 'Tử Tiêu Tinh Long',
        tag: 'Boss Thượng Giới',
        isBoss: true,
        isDummy: false,
        level: 7,
        element: 'kim_loi',
        tx: 42,
        ty: 16,
        maxHp: 28000,
        atk: 195,
        def: 85,
        tuViReward: 3800,
        linhThachReward: 1600,
        respawnMs: 50000,
        spriteKind: 'dragon_violet',
      },
    ],
  },

  tien_khu_nguc: {
    id: 'tien_khu_nguc',
    name: 'Tiên Khư Cổ Điện · Phó Bản Đánh Ngục',
    shortName: 'Tiên Khư Cổ Điện',
    realmTierLabel: 'Phó Bản 15 Tầng · Boss Thủ Tháp',
    isSafe: false,
    isUpperRealm: true,
    minRealmIndex: 0,
    teleportCost: 0,
    tempC: 16,
    weatherKind: 'spirit_motes',
    weatherLabel: 'Cổ Điện Uy Áp',
    ambientDay: 'rgba(18, 12, 34, 0.16)',
    ambientNight: 'rgba(12, 10, 32, 0.36)',
    description: 'Thí luyện trường cổ đại giữa mây trời — đánh bại Hộ Tháp Yêu Binh & Boss Thủ Tháp để đoạt Hồn Khí, Linh Khoáng và bảo vật!',
    worldMapPos: { xPct: 50, yPct: 16 },
    spawnTx: 42,
    spawnTy: 40,
    props: [
      { id: 'tk_statue', kind: 'giant_statue', tx: 42, ty: 18, label: 'Thượng Cổ Tiên Khư Bia', solid: true, wTiles: 3, hTiles: 2 },
      { id: 'tk_rift', kind: 'rift_pagoda', tx: 33, ty: 19, label: 'Cổng Hư Không', solid: true, wTiles: 3, hTiles: 2 },
      { id: 'tk_torii', kind: 'dragon_torii', tx: 51, ty: 19, label: 'Trấn Yêu Môn' },
      { id: 'tk_arena', kind: 'quykhu_arena_altar', tx: 42, ty: 32, label: 'Đấu Trường Tiên Khư' },
      { id: 'tk_dmp1', kind: 'dragon_marble_pillar', tx: 36, ty: 28, solid: true },
      { id: 'tk_dmp2', kind: 'dragon_marble_pillar', tx: 48, ty: 28, solid: true },
      { id: 'tk_dp1', kind: 'dragon_pillar', tx: 33, ty: 24, solid: true },
      { id: 'tk_dp2', kind: 'dragon_pillar', tx: 51, ty: 24, solid: true },
      { id: 'tk_dp3', kind: 'dragon_pillar', tx: 31, ty: 32, solid: true },
      { id: 'tk_dp4', kind: 'dragon_pillar', tx: 53, ty: 32, solid: true },
      { id: 'tk_dp5', kind: 'dragon_pillar', tx: 33, ty: 40, solid: true },
      { id: 'tk_dp6', kind: 'dragon_pillar', tx: 51, ty: 40, solid: true },
      { id: 'tk_rl1', kind: 'red_lantern', tx: 36, ty: 25 },
      { id: 'tk_rl2', kind: 'red_lantern', tx: 48, ty: 25 },
      { id: 'tk_rl3', kind: 'red_lantern', tx: 36, ty: 39 },
      { id: 'tk_rl4', kind: 'red_lantern', tx: 48, ty: 39 },
      { id: 'tk_ore1', kind: 'crystal_ore', tx: 35, ty: 32, label: '[Khoáng] Tiên Khư Tinh Thạch' },
      { id: 'tk_stele', kind: 'sword_stele', tx: 49, ty: 32, label: 'Kiếm Ý Cổ Bi' },
    ],
    npcs: [],
    mobSpawns: [], // Dynamically spawned per Floor 1..15 when player enters dungeon!
  },

  lac_ha_thon: {
    id: 'lac_ha_thon',
    name: 'Lạc Hà Thôn · Thôn Rừng Đào Tân Thủ',
    shortName: 'Lạc Hà Thôn',
    realmTierLabel: 'An Toàn · Tân Thủ (Phàm → Luyện Khí)',
    isSafe: true,
    isUpperRealm: false,
    minRealmIndex: 0,
    teleportCost: 0,
    tempC: 23,
    weatherKind: 'spirit_motes',
    weatherLabel: 'Hoàng Hôn Lạc Hà',
    ambientDay: 'rgba(255, 224, 185, 0.08)',
    ambientNight: 'rgba(18, 22, 48, 0.34)',
    description: 'Ngôi thôn bình yên phía nam Thanh Vân Thành, nơi khởi nguồn của các tán tu với rừng đào cổ và linh khoáng sơ cấp.',
    worldMapPos: { xPct: 52, yPct: 79 },
    spawnTx: 42,
    spawnTy: 34,
    props: [
      { id: 'lh_portal', kind: 'bagua_portal', tx: 42, ty: 31, label: 'Truyền Tống Trận [M]' },
      { id: 'lh_cot1', kind: 'village_cottage', tx: 33, ty: 23, label: 'Nhà Tranh Thôn Trưởng', solid: true, wTiles: 3, hTiles: 2 },
      { id: 'lh_cot2', kind: 'village_cottage', tx: 51, ty: 23, label: 'Lạc Hà Nông Gia', solid: true, wTiles: 3, hTiles: 2 },
      { id: 'lh_wine', kind: 'wine_counter', tx: 28, ty: 29, label: 'Lạc Hà Tửu Quán', solid: true, wTiles: 3, hTiles: 2 },
      { id: 'lh_tea', kind: 'tea_table', tx: 32, ty: 30, solid: true, wTiles: 2, hTiles: 2 },
      { id: 'lh_farm1', kind: 'spirit_farm', tx: 48, ty: 35 },
      { id: 'lh_farm2', kind: 'spirit_farm', tx: 52, ty: 35 },
      { id: 'lh_wheel', kind: 'waterwheel', tx: 22, ty: 30 },
      { id: 'lh_stall1', kind: 'market_stall', tx: 36, ty: 29, label: 'Tiệm Thuốc Lạc Hà', solid: true, wTiles: 2, hTiles: 2 },
      { id: 'lh_well', kind: 'well', tx: 47, ty: 31, solid: true },
      { id: 'lh_ore', kind: 'crystal_ore', tx: 34, ty: 36, label: '[Khoáng] Thôn Mạch Linh Thạch' },
      { id: 'lh_p1', kind: 'peach_tree', tx: 32, ty: 26, solid: true },
      { id: 'lh_p2', kind: 'peach_tree', tx: 52, ty: 27, solid: true },
      { id: 'lh_p3', kind: 'peach_tree', tx: 35, ty: 40, solid: true },
      { id: 'lh_p4', kind: 'peach_tree', tx: 50, ty: 39, solid: true },
      { id: 'lh_rl1', kind: 'red_lantern', tx: 39, ty: 28 },
      { id: 'lh_rl2', kind: 'red_lantern', tx: 45, ty: 28 },
    ],
    npcs: [
      {
        id: 'npc_thon_truong',
        name: 'Lạc Hà Thôn Trưởng',
        title: 'Trưởng Lão Lạc Hà',
        role: 'oracle',
        tx: 42,
        ty: 27,
        robeColor: '#5c4b37',
        trimColor: '#eab308',
        hairColor: '#e2e8f0',
        dialogue: 'Tuổi thọ người phàm ở Lạc Hà Thôn chẳng quá trăm năm như sương sớm trên cành đào. Nghe đồn dưới gốc đào cổ trăm tuổi phía đông thôn từng có vị tán tu nhặt được chiếc Lục Bình nhỏ giọt sương tiên đó!',
      },
    ],
    mobSpawns: [
      { id: 'lh_m1', templateId: 'wolf', name: 'Hoang Dã Tiểu Lang', tag: 'Luyện Khí', isBoss: false, isDummy: false, level: 1, element: 'hoa', tx: 31, ty: 35, maxHp: 380, atk: 14, def: 4, tuViReward: 55, linhThachReward: 22, respawnMs: 4500, spriteKind: 'wolf' },
      { id: 'lh_m2', templateId: 'wolf', name: 'Hoang Dã Tiểu Lang', tag: 'Luyện Khí', isBoss: false, isDummy: false, level: 1, element: 'hoa', tx: 53, ty: 35, maxHp: 380, atk: 14, def: 4, tuViReward: 55, linhThachReward: 22, respawnMs: 4500, spriteKind: 'wolf' },
    ],
  },

  han_bang_nguyen: {
    id: 'han_bang_nguyen',
    name: 'Hàn Băng Nguyên · Tuyết Vực Cực Tây',
    shortName: 'Hàn Băng Nguyên',
    realmTierLabel: 'Trúc Cơ – Kim Đan · Băng Tộc',
    isSafe: false,
    isUpperRealm: false,
    minRealmIndex: 1,
    teleportCost: 20,
    tempC: -12,
    weatherKind: 'spirit_motes',
    weatherLabel: 'Bão Tuyết Cực Hàn',
    ambientDay: 'rgba(186, 230, 253, 0.08)',
    ambientNight: 'rgba(15, 32, 62, 0.36)',
    description: 'Bình nguyên băng tuyết ngàn năm cực tây, nơi xuất hiện Hàn Băng Tinh Khoáng và Boss Hàn Băng Huyền Long.',
    worldMapPos: { xPct: 37, yPct: 75 },
    spawnTx: 42,
    spawnTy: 44,
    props: [
      { id: 'hb_portal', kind: 'bagua_portal', tx: 42, ty: 44, label: 'Truyền Tống Trận [M]' },
      { id: 'hb_sea_gate', kind: 'quykhu_sea_gate', tx: 42, ty: 23, label: 'Huyền Băng Long Môn' },
      { id: 'hb_ob1', kind: 'quykhu_rune_obelisk', tx: 34, ty: 30, solid: true },
      { id: 'hb_ob2', kind: 'quykhu_rune_obelisk', tx: 50, ty: 30, solid: true },
      { id: 'hb_dp1', kind: 'dragon_pillar', tx: 36, ty: 20, solid: true },
      { id: 'hb_dp2', kind: 'dragon_pillar', tx: 48, ty: 20, solid: true },
      { id: 'hb_ore1', kind: 'crystal_ore', tx: 30, ty: 31, label: '[Khoáng] Vạn Năm Huyền Băng' },
      { id: 'hb_ore2', kind: 'crystal_ore', tx: 54, ty: 31, label: '[Khoáng] Vạn Năm Huyền Băng' },
      { id: 'hb_stele', kind: 'sword_stele', tx: 42, ty: 32, label: 'Hàn Băng Kiếm Bi' },
      { id: 'hb_pine1', kind: 'pine_tree', tx: 27, ty: 24, solid: true },
      { id: 'hb_pine2', kind: 'pine_tree', tx: 57, ty: 24, solid: true },
      { id: 'hb_pine3', kind: 'pine_tree', tx: 28, ty: 40, solid: true },
      { id: 'hb_pine4', kind: 'pine_tree', tx: 56, ty: 40, solid: true },
    ],
    npcs: [
      {
        id: 'npc_tuyet_lao',
        name: 'Hàn Tuyết Ẩn Sĩ',
        title: 'Tuyết Vực Cổ Tu',
        role: 'oracle',
        tx: 39,
        ty: 43,
        robeColor: '#e0f2fe',
        trimColor: '#67e8f9',
        hairColor: '#f8fafc',
        dialogue: 'Bão tuyết Hàn Băng Nguyên đóng băng cả thần thức, nhưng dưới Huyền Băng Long Môn lại sinh ra Vạn Năm Huyền Băng và truyền thuyết Bạch Hồ chín đuôi tặng Tuyết Liên cho kẻ có lòng nhân từ!',
      },
    ],
    mobSpawns: [
      { id: 'hb_1', templateId: 'wolf', name: 'Băng Nguyên Tuyết Lang', tag: 'Trúc Cơ', isBoss: false, isDummy: false, level: 3, element: 'thuy_bang', tx: 31, ty: 36, maxHp: 1250, atk: 46, def: 18, tuViReward: 185, linhThachReward: 68, respawnMs: 5500, spriteKind: 'wolf' },
      { id: 'hb_2', templateId: 'snake', name: 'Hàn Băng Bích Xà', tag: 'Trúc Cơ', isBoss: false, isDummy: false, level: 3, element: 'thuy_bang', tx: 53, ty: 36, maxHp: 1320, atk: 48, def: 18, tuViReward: 195, linhThachReward: 72, respawnMs: 5500, spriteKind: 'snake' },
      { id: 'hb_3', templateId: 'star_spirit', name: 'Tuyết Vực Băng Linh', tag: 'Kim Đan', isBoss: false, isDummy: false, level: 4, element: 'thuy_bang', tx: 33, ty: 26, maxHp: 1680, atk: 58, def: 24, tuViReward: 245, linhThachReward: 92, respawnMs: 6000, spriteKind: 'star_spirit' },
      { id: 'hb_4', templateId: 'star_spirit', name: 'Tuyết Vực Băng Linh', tag: 'Kim Đan', isBoss: false, isDummy: false, level: 4, element: 'thuy_bang', tx: 51, ty: 26, maxHp: 1680, atk: 58, def: 24, tuViReward: 245, linhThachReward: 92, respawnMs: 6000, spriteKind: 'star_spirit' },
      { id: 'boss_han_bang', templateId: 'boss_han_bang', name: 'Hàn Băng Huyền Long', tag: 'Boss Tuyết Vực', isBoss: true, isDummy: false, level: 4, element: 'thuy_bang', tx: 42, ty: 17, maxHp: 9800, atk: 96, def: 38, tuViReward: 1350, linhThachReward: 560, respawnMs: 36000, spriteKind: 'dragon_azure' },
    ],
  },

  liet_duong_sa_mac: {
    id: 'liet_duong_sa_mac',
    name: 'Liệt Dương Sa Mạc · Hỏa Sa Cực Đông',
    shortName: 'Liệt Dương Sa Mạc',
    realmTierLabel: 'Trúc Cơ – Kim Đan · Viêm Tộc',
    isSafe: false,
    isUpperRealm: false,
    minRealmIndex: 1,
    teleportCost: 20,
    tempC: 44,
    weatherKind: 'spirit_motes',
    weatherLabel: 'Bão Cát Liệt Dương',
    ambientDay: 'rgba(251, 146, 60, 0.1)',
    ambientNight: 'rgba(32, 18, 22, 0.34)',
    description: 'Sa mạc nắng cháy phía đông nam, cất giữ Hỏa Tinh Khoáng và Boss Xích Viêm Hỏa Đế.',
    worldMapPos: { xPct: 58, yPct: 75 },
    spawnTx: 42,
    spawnTy: 44,
    props: [
      { id: 'ld_portal', kind: 'bagua_portal', tx: 42, ty: 44, label: 'Truyền Tống Trận [M]' },
      { id: 'ld_arch', kind: 'desert_ruin_arch', tx: 42, ty: 25, label: 'Cổ Môn Liệt Dương' },
      { id: 'ld_oasis', kind: 'desert_oasis_shop', tx: 27, ty: 40, label: 'Ốc Đảo Thương Trạm', solid: true, wTiles: 3, hTiles: 2 },
      { id: 'ld_ore1', kind: 'crystal_ore', tx: 30, ty: 33, label: '[Khoáng] Xích Dương Tinh Thạch' },
      { id: 'ld_ore2', kind: 'crystal_ore', tx: 54, ty: 33, label: '[Khoáng] Xích Dương Tinh Thạch' },
      { id: 'ld_dp1', kind: 'dragon_pillar', tx: 37, ty: 21, solid: true },
      { id: 'ld_dp2', kind: 'dragon_pillar', tx: 47, ty: 21, solid: true },
      { id: 'ld_stele', kind: 'sword_stele', tx: 42, ty: 33, label: 'Liệt Hỏa Cổ Bi' },
    ],
    npcs: [
      {
        id: 'npc_viem_khach',
        name: 'Dược Trần Tàn Ảnh',
        title: 'Cổ Đan Tôn Giả',
        role: 'oracle',
        tx: 30,
        ty: 39,
        robeColor: '#7c2d12',
        trimColor: '#fb923c',
        hairColor: '#f8fafc',
        dialogue: '“Ba mươi năm hà đông, ba mươi năm hà tây, chớ khinh thiếu niên nghèo!” Dưới Cổ Môn Liệt Dương vẫn còn một đóa Dị Hỏa ngàn năm chưa tắt, dùng rèn thần binh lên +4 trở lên sẽ thức tỉnh kỳ ngộ!',
      },
    ],
    mobSpawns: [
      { id: 'ld_1', templateId: 'fire_demon', name: 'Sa Mạc Hỏa Linh', tag: 'Trúc Cơ', isBoss: false, isDummy: false, level: 3, element: 'hoa', tx: 32, ty: 36, maxHp: 1380, atk: 54, def: 18, tuViReward: 205, linhThachReward: 78, respawnMs: 5500, spriteKind: 'fire_demon' },
      { id: 'ld_2', templateId: 'fire_demon', name: 'Sa Mạc Hỏa Linh', tag: 'Trúc Cơ', isBoss: false, isDummy: false, level: 3, element: 'hoa', tx: 52, ty: 36, maxHp: 1380, atk: 54, def: 18, tuViReward: 205, linhThachReward: 78, respawnMs: 5500, spriteKind: 'fire_demon' },
      { id: 'ld_3', templateId: 'snake', name: 'Xích Sa Hỏa Xà', tag: 'Kim Đan', isBoss: false, isDummy: false, level: 4, element: 'hoa', tx: 34, ty: 26, maxHp: 1720, atk: 62, def: 22, tuViReward: 260, linhThachReward: 95, respawnMs: 6000, spriteKind: 'snake' },
      { id: 'ld_4', templateId: 'demon_cultist', name: 'Viêm Sa Ma Khôi', tag: 'Kim Đan', isBoss: false, isDummy: false, level: 4, element: 'hoa', tx: 50, ty: 26, maxHp: 1780, atk: 64, def: 24, tuViReward: 270, linhThachReward: 98, respawnMs: 6000, spriteKind: 'demon_cultist' },
      { id: 'boss_liet_duong', templateId: 'boss_liet_duong', name: 'Xích Viêm Hỏa Đế', tag: 'Boss Sa Mạc', isBoss: true, isDummy: false, level: 4, element: 'hoa', tx: 42, ty: 17, maxHp: 11200, atk: 108, def: 40, tuViReward: 1520, linhThachReward: 620, respawnMs: 38000, spriteKind: 'fire_demon' },
    ],
  },

  hac_vu_trach: {
    id: 'hac_vu_trach',
    name: 'Hắc Vụ Trạch · Đầm Lầy Ma Độc',
    shortName: 'Hắc Vụ Trạch',
    realmTierLabel: 'Kim Đan – Nguyên Anh · Độc Đạo',
    isSafe: false,
    isUpperRealm: false,
    minRealmIndex: 2,
    teleportCost: 25,
    tempC: 19,
    weatherKind: 'rain',
    weatherLabel: 'Chướng Khí Hắc Vụ',
    ambientDay: 'rgba(88, 28, 135, 0.14)',
    ambientNight: 'rgba(24, 10, 42, 0.42)',
    description: 'Đầm lầy chướng khí dày đặc bao quanh phía tây bắc Thanh Vân Thành, sào huyệt của Độc Xà và Cổ Thụ Yêu.',
    worldMapPos: { xPct: 46, yPct: 68 },
    spawnTx: 42,
    spawnTy: 44,
    props: [
      { id: 'hv_portal', kind: 'bagua_portal', tx: 42, ty: 44, label: 'Truyền Tống Trận [M]' },
      { id: 'hv_ore1', kind: 'crystal_ore', tx: 31, ty: 32, label: '[Khoáng] U Minh Linh Thạch' },
      { id: 'hv_w1', kind: 'willow_tree', tx: 29, ty: 25, solid: true },
      { id: 'hv_w2', kind: 'willow_tree', tx: 55, ty: 25, solid: true },
      { id: 'hv_b1', kind: 'bamboo', tx: 34, ty: 38 },
      { id: 'hv_b2', kind: 'bamboo', tx: 50, ty: 38 },
    ],
    npcs: [],
    mobSpawns: [
      { id: 'hvt_1', templateId: 'snake', name: 'Hắc Vụ Kịch Độc Xà', tag: 'Kim Đan', isBoss: false, isDummy: false, level: 4, element: 'co_doc', tx: 33, ty: 35, maxHp: 1950, atk: 68, def: 26, tuViReward: 290, linhThachReward: 105, respawnMs: 6000, spriteKind: 'snake' },
      { id: 'hvt_2', templateId: 'treant', name: 'Hắc Vụ Độc Thụ Yêu', tag: 'Kim Đan', isBoss: false, isDummy: false, level: 4, element: 'moc', tx: 51, ty: 35, maxHp: 2200, atk: 65, def: 32, tuViReward: 310, linhThachReward: 112, respawnMs: 6000, spriteKind: 'treant' },
      { id: 'hvt_3', templateId: 'yin_soldier', name: 'Chướng Khí Âm Binh', tag: 'Nguyên Anh', isBoss: false, isDummy: false, level: 5, element: 'am_hon', tx: 35, ty: 25, maxHp: 2550, atk: 78, def: 32, tuViReward: 360, linhThachReward: 128, respawnMs: 6500, spriteKind: 'yin_soldier' },
      { id: 'boss_hac_vu', templateId: 'boss_hac_vu', name: 'Hắc Vụ Vạn Độc Xà Vương', tag: 'Boss Đầm Lầy', isBoss: true, isDummy: false, level: 5, element: 'co_doc', tx: 42, ty: 17, maxHp: 14500, atk: 124, def: 46, tuViReward: 1850, linhThachReward: 740, respawnMs: 40000, spriteKind: 'dragon_black' },
    ],
  },

  van_hon_uyen: {
    id: 'van_hon_uyen',
    name: 'Vạn Hồn Uyên · Vực Vong Hồn Cổ Đại',
    shortName: 'Vạn Hồn Uyên',
    realmTierLabel: 'Nguyên Anh – Hóa Thần · Âm Hồn',
    isSafe: false,
    isUpperRealm: false,
    minRealmIndex: 2,
    teleportCost: 30,
    tempC: 9,
    weatherKind: 'spirit_motes',
    weatherLabel: 'Vạn Hồn Gào Thét',
    ambientDay: 'rgba(59, 7, 100, 0.2)',
    ambientNight: 'rgba(20, 4, 38, 0.45)',
    description: 'Vực sâu vạn hồn tại trung tâm chiến trường cổ, nơi rơi cực nhiều Hồn Khí cho hệ thống Tụ Hồn.',
    worldMapPos: { xPct: 50, yPct: 56 },
    spawnTx: 42,
    spawnTy: 44,
    props: [
      { id: 'vh_portal', kind: 'bagua_portal', tx: 42, ty: 44, label: 'Truyền Tống Trận [M]' },
      { id: 'vh_rift', kind: 'rift_pagoda', tx: 42, ty: 23, label: 'Vạn Hồn Quỷ Tháp', solid: true, wTiles: 3, hTiles: 2 },
      { id: 'vh_mstele1', kind: 'mossy_stele', tx: 33, ty: 30, solid: true },
      { id: 'vh_mstele2', kind: 'mossy_stele', tx: 51, ty: 30, solid: true },
      { id: 'vh_stele', kind: 'sword_stele', tx: 42, ty: 33, label: 'Trấn Hồn Cổ Bi' },
      { id: 'vh_ore', kind: 'crystal_ore', tx: 53, ty: 32, label: '[Khoáng] Cửu U Hồn Tinh' },
      { id: 'vh_dp1', kind: 'blood_pillar', tx: 36, ty: 20, solid: true },
      { id: 'vh_dp2', kind: 'blood_pillar', tx: 48, ty: 20, solid: true },
    ],
    npcs: [
      {
        id: 'npc_bi_ngan',
        name: 'Mặc Thiên Hành Tàn Hồn',
        title: 'Huyết Hải Cổ Ma Ảnh',
        role: 'oracle',
        tx: 39,
        ty: 43,
        robeColor: '#1e1b4b',
        trimColor: '#c084fc',
        hairColor: '#f8fafc',
        dialogue: '“Thuận vi phàm, nghịch tắc tiên!” Lịch sử luôn do kẻ thắng viết nên... Dưới đáy Vạn Hồn Uyên này có chôn hạt Thiên Nghịch Châu, kẻ nào tụ đủ Hồn Ấn Tứ Linh sẽ nghe được tiếng gào thét ba ngàn năm trước!',
      },
    ],
    mobSpawns: [
      { id: 'vh_1', templateId: 'yin_soldier', name: 'Vạn Hồn Quỷ Tốt', tag: 'Nguyên Anh', isBoss: false, isDummy: false, level: 5, element: 'am_hon', tx: 32, ty: 35, maxHp: 2800, atk: 88, def: 36, tuViReward: 420, linhThachReward: 145, respawnMs: 6500, spriteKind: 'yin_soldier' },
      { id: 'vh_2', templateId: 'yin_soldier', name: 'Vạn Hồn Quỷ Tốt', tag: 'Nguyên Anh', isBoss: false, isDummy: false, level: 5, element: 'am_hon', tx: 52, ty: 35, maxHp: 2800, atk: 88, def: 36, tuViReward: 420, linhThachReward: 145, respawnMs: 6500, spriteKind: 'yin_soldier' },
      { id: 'vh_3', templateId: 'demon_cultist', name: 'Cửu U Nhiếp Hồn Sứ', tag: 'Hóa Thần', isBoss: false, isDummy: false, level: 6, element: 'am_hon', tx: 34, ty: 25, maxHp: 3400, atk: 102, def: 42, tuViReward: 510, linhThachReward: 175, respawnMs: 7000, spriteKind: 'demon_cultist' },
      { id: 'boss_van_hon', templateId: 'boss_van_hon', name: 'Vạn Hồn Quỷ Đế', tag: 'Boss Vạn Hồn', isBoss: true, isDummy: false, level: 6, element: 'am_hon', tx: 42, ty: 17, maxHp: 19800, atk: 148, def: 58, tuViReward: 2500, linhThachReward: 980, respawnMs: 42000, spriteKind: 'dragon_violet' },
    ],
  },

  dia_hoa_ma_uyen: {
    id: 'dia_hoa_ma_uyen',
    name: 'Địa Hỏa Ma Uyên · Lò Lửa Địa Tâm',
    shortName: 'Địa Hỏa Ma Uyên',
    realmTierLabel: 'Hóa Thần – Luyện Hư · Địa Tâm',
    isSafe: false,
    isUpperRealm: false,
    minRealmIndex: 3,
    teleportCost: 35,
    tempC: 58,
    weatherKind: 'spirit_motes',
    weatherLabel: 'Tro Tàn Địa Tâm',
    ambientDay: 'rgba(153, 27, 27, 0.16)',
    ambientNight: 'rgba(42, 8, 12, 0.42)',
    description: 'Miệng núi lửa ma khí phía đông bắc, sào huyệt của Dung Nham Hỏa Ma và Địa Tâm Viêm Long.',
    worldMapPos: { xPct: 58, yPct: 56 },
    spawnTx: 42,
    spawnTy: 44,
    props: [
      { id: 'dh_portal', kind: 'bagua_portal', tx: 42, ty: 44, label: 'Truyền Tống Trận [M]' },
      { id: 'dh_bp1', kind: 'blood_pillar', tx: 35, ty: 22, solid: true },
      { id: 'dh_bp2', kind: 'blood_pillar', tx: 49, ty: 22, solid: true },
      { id: 'dh_ore', kind: 'crystal_ore', tx: 31, ty: 32, label: '[Khoáng] Địa Tâm Hỏa Tinh' },
    ],
    npcs: [],
    mobSpawns: [
      { id: 'dh_1', templateId: 'fire_demon', name: 'Địa Tâm Dung Nham Ma', tag: 'Hóa Thần', isBoss: false, isDummy: false, level: 6, element: 'hoa', tx: 32, ty: 35, maxHp: 3600, atk: 112, def: 48, tuViReward: 560, linhThachReward: 195, respawnMs: 7000, spriteKind: 'fire_demon' },
      { id: 'dh_2', templateId: 'fire_demon', name: 'Địa Tâm Dung Nham Ma', tag: 'Hóa Thần', isBoss: false, isDummy: false, level: 6, element: 'hoa', tx: 52, ty: 35, maxHp: 3600, atk: 112, def: 48, tuViReward: 560, linhThachReward: 195, respawnMs: 7000, spriteKind: 'fire_demon' },
      { id: 'boss_dia_hoa', templateId: 'boss_dia_hoa', name: 'Địa Tâm Viêm Ma Long', tag: 'Boss Địa Tâm', isBoss: true, isDummy: false, level: 6, element: 'hoa', tx: 42, ty: 17, maxHp: 23500, atk: 168, def: 68, tuViReward: 3100, linhThachReward: 1250, respawnMs: 45000, spriteKind: 'dragon_black' },
    ],
  },

  huyen_thien_thanh: {
    id: 'huyen_thien_thanh',
    name: 'Huyền Thiên Thành · Thánh Thành Bắc Vực',
    shortName: 'Huyền Thiên Thành',
    realmTierLabel: 'An Toàn · Cổ Thành Thượng Giới',
    isSafe: true,
    isUpperRealm: true,
    minRealmIndex: 0,
    teleportCost: 25,
    tempC: 18,
    weatherKind: 'spirit_motes',
    weatherLabel: 'Tiên Khí Huyền Thiên',
    ambientDay: 'rgba(224, 242, 254, 0.08)',
    ambientNight: 'rgba(15, 23, 52, 0.34)',
    description: 'Tòa cổ thành ngọc bích trên mây phía tây bắc, nơi hội tụ cường giả chuẩn bị vượt Thiên Môn phi thăng.',
    worldMapPos: { xPct: 42, yPct: 48 },
    spawnTx: 42,
    spawnTy: 35,
    props: [
      { id: 'ht_portal', kind: 'bagua_portal', tx: 42, ty: 31, label: 'Truyền Tống Trận [M]' },
      { id: 'ht_palace', kind: 'sect_main_hall', tx: 42, ty: 15, label: 'Huyền Thiên Tiên Cung', solid: true, wTiles: 5, hTiles: 3 },
      { id: 'ht_side_e', kind: 'sect_side_hall', tx: 52, ty: 22, label: 'Vấn Đạo Các', solid: true, wTiles: 4, hTiles: 3 },
      { id: 'ht_statue', kind: 'giant_statue', tx: 42, ty: 22, label: 'Huyền Thiên Đạo Tôn', solid: true, wTiles: 3, hTiles: 2 },
      { id: 'ht_pagoda', kind: 'pagoda', tx: 31, ty: 35, label: 'Huyền Thiên Tàng Kinh Các', solid: true, wTiles: 4, hTiles: 3 },
      { id: 'ht_dp1', kind: 'dragon_pillar', tx: 35, ty: 25, solid: true },
      { id: 'ht_dp2', kind: 'dragon_pillar', tx: 49, ty: 25, solid: true },
      { id: 'ht_stele', kind: 'sword_stele', tx: 52, ty: 32, label: 'Thượng Giới Kiếm Ý Bi' },
      { id: 'ht_ore', kind: 'crystal_ore', tx: 52, ty: 39, label: '[Khoáng] Huyền Thiên Tiên Tinh' },
    ],
    npcs: [
      {
        id: 'npc_huyen_thien',
        name: 'Huyền Thiên Nữ Đế · Dao Quang',
        title: 'Huyền Thiên Thành Chủ',
        role: 'sect_envoy',
        tx: 42,
        ty: 26,
        robeColor: '#e2e8f0',
        trimColor: '#facc15',
        hairColor: '#f8fafc',
        dialogue: 'Ba ngàn năm qua Nam Thiên Môn bị Tử Tiêu Tinh Long phong tỏa, biến Hạ Giới thành lồng giam linh khí. Đạo hữu đã bước lên lưng Huyền Quy này, hãy rèn thần binh, luyện Tứ Linh Hồn Ấn rồi nhất kiếm khai Thiên Môn!',
      },
    ],
    mobSpawns: [],
  },

  thien_mon: {
    id: 'thien_mon',
    name: 'Thiên Môn · Cổng Phi Thăng Cửu Thiên',
    shortName: 'Thiên Môn',
    realmTierLabel: 'Đại Thừa – Độ Kiếp · Cổng Tiên Giới',
    isSafe: false,
    isUpperRealm: true,
    minRealmIndex: 3,
    teleportCost: 40,
    tempC: 14,
    weatherKind: 'spirit_motes',
    weatherLabel: 'Thiên Quang Vạn Trượng',
    ambientDay: 'rgba(254, 240, 138, 0.08)',
    ambientNight: 'rgba(20, 24, 56, 0.34)',
    description: 'Cổng lớn ngăn cách Hạ Giới và Cửu Thiên Tiên Giới, do Thiên Cung Vệ Binh và Thiên Môn Kim Long trấn thủ.',
    worldMapPos: { xPct: 50, yPct: 44 },
    spawnTx: 42,
    spawnTy: 44,
    props: [
      { id: 'tm_portal', kind: 'bagua_portal', tx: 42, ty: 44, label: 'Truyền Tống Trận [M]' },
      { id: 'tm_statue', kind: 'giant_statue', tx: 42, ty: 14, label: 'Nam Thiên Môn Cổ Bia', solid: true, wTiles: 3, hTiles: 2 },
      { id: 'tm_dp1', kind: 'dragon_pillar', tx: 36, ty: 24, solid: true },
      { id: 'tm_dp2', kind: 'dragon_pillar', tx: 48, ty: 24, solid: true },
      { id: 'tm_dp3', kind: 'dragon_pillar', tx: 36, ty: 36, solid: true },
      { id: 'tm_dp4', kind: 'dragon_pillar', tx: 48, ty: 36, solid: true },
      { id: 'tm_stele', kind: 'sword_stele', tx: 33, ty: 30, label: 'Phi Thăng Đạo Bi' },
      { id: 'tm_ore', kind: 'crystal_ore', tx: 51, ty: 30, label: '[Khoáng] Tiên Thiên Kim Tinh' },
    ],
    npcs: [
      {
        id: 'npc_lao_kiem_than',
        name: 'Lão Kiếm Thần Áo Dê',
        title: 'Thủ Môn Kiếm Khách',
        role: 'instructor',
        tx: 39,
        ty: 42,
        robeColor: '#78716c',
        trimColor: '#fde047',
        hairColor: '#e5e7eb',
        dialogue: '“Trời không sinh lão phu, kiếm đạo vạn cổ như đêm dài — Kiếm Lai!” Ha ha, cổng trời không tự mở thì dùng kiếm trong tay ngươi mà chém mở ra!',
      },
    ],
    mobSpawns: [
      { id: 'tm_1', templateId: 'celestial_guard', name: 'Thiên Môn Kim Giáp Vệ', tag: 'Đại Thừa', isBoss: false, isDummy: false, level: 6, element: 'kim_loi', tx: 35, ty: 32, maxHp: 4600, atk: 145, def: 64, tuViReward: 780, linhThachReward: 260, respawnMs: 7500, spriteKind: 'celestial_guard' },
      { id: 'tm_2', templateId: 'celestial_guard', name: 'Thiên Môn Kim Giáp Vệ', tag: 'Đại Thừa', isBoss: false, isDummy: false, level: 6, element: 'kim_loi', tx: 49, ty: 32, maxHp: 4600, atk: 145, def: 64, tuViReward: 780, linhThachReward: 260, respawnMs: 7500, spriteKind: 'celestial_guard' },
      { id: 'boss_thien_mon', templateId: 'boss_thien_mon', name: 'Thiên Môn Kim Long Sứ', tag: 'Boss Thiên Môn', isBoss: true, isDummy: false, level: 7, element: 'kim_loi', tx: 42, ty: 21, maxHp: 32000, atk: 210, def: 92, tuViReward: 4600, linhThachReward: 1950, respawnMs: 50000, spriteKind: 'dragon_azure' },
    ],
  },
};

export const MAP_LIST: MapDef[] = Object.values(MAP_DEFS).filter((m) => m.id !== 'tien_khu_nguc');

// All 8 Tụ Linh Bí Cảnh Tiers (exact match to steps/62/media_0.png!)
export interface TuLinhTierDef {
  tier: number;
  label: string;
  minRealmIndex: number;
  mobHp: number;
  mobAtk: number;
  tuVi: number;
  stone: number;
  spriteKind: MobSnapshot['spriteKind'];
  mobName: string;
}

export const TU_LINH_TIERS: TuLinhTierDef[] = [
  { tier: 1, label: 'Tầng 1 · Luyện Khí', minRealmIndex: 0, mobHp: 560, mobAtk: 22, tuVi: 95, stone: 34, spriteKind: 'wolf', mobName: 'Linh Lâm Yêu Lang (T1)' },
  { tier: 2, label: 'Tầng 2 · Trúc Cơ', minRealmIndex: 1, mobHp: 1150, mobAtk: 42, tuVi: 185, stone: 66, spriteKind: 'treant', mobName: 'Thanh Mộc Thụ Yêu (T2)' },
  { tier: 3, label: 'Tầng 3 · Kim Đan', minRealmIndex: 2, mobHp: 2100, mobAtk: 68, tuVi: 340, stone: 118, spriteKind: 'snake', mobName: 'Bích Ngọc Độc Xà (T3)' },
  { tier: 4, label: 'Tầng 4 · Nguyên Anh', minRealmIndex: 2, mobHp: 3400, mobAtk: 96, tuVi: 560, stone: 185, spriteKind: 'demon_cultist', mobName: 'Huyết Sát Ma Tu (T4)' },
  { tier: 5, label: 'Tầng 5 · Hóa Thần – Luyện Hư', minRealmIndex: 3, mobHp: 5400, mobAtk: 132, tuVi: 880, stone: 280, spriteKind: 'fire_demon', mobName: 'Dung Nham Hỏa Ma (T5)' },
  { tier: 6, label: 'Tầng 6 · Hợp Thể – Đại Thừa', minRealmIndex: 3, mobHp: 8200, mobAtk: 175, tuVi: 1350, stone: 420, spriteKind: 'yin_soldier', mobName: 'Cửu U Âm Tướng (T6)' },
  { tier: 7, label: 'Tầng 7 · Độ Kiếp – Phi Thăng', minRealmIndex: 4, mobHp: 12500, mobAtk: 225, tuVi: 2100, stone: 620, spriteKind: 'star_spirit', mobName: 'Tinh Hà Kiếm Linh (T7)' },
  { tier: 8, label: 'Tầng 8 · Chân Tiên – Kim Tiên', minRealmIndex: 4, mobHp: 19500, mobAtk: 290, tuVi: 3400, stone: 960, spriteKind: 'celestial_guard', mobName: 'Cửu Thiên Tiên Vệ (T8)' },
];

// All 24 iconic continent pins matching steps/62/media_0.png!
export interface WorldMapPin {
  id: string;
  name: string;
  xPct: number;
  yPct: number;
  upperXPct?: number;
  upperYPct?: number;
  realmNote: string;
  playableMapId?: MapId;
  primary?: boolean;
  upper?: boolean;
  safe?: boolean;
}

export const MAP_VIGNETTE_CELLS: Record<MapId, [number, number]> = {
  thanh_van_thanh: [0, 2],
  vong_nguyet_ho: [2, 2],
  lac_ha_thon: [2, 3],
  kinh_cuc_lam: [1, 5],
  tu_linh_bi_canh: [2, 0],
  han_bang_nguyen: [1, 0],
  liet_duong_sa_mac: [1, 2],
  hac_vu_trach: [0, 4],
  huyet_vu_quan: [0, 5],
  van_hon_uyen: [1, 1],
  dia_hoa_ma_uyen: [0, 3],
  huyen_thien_thanh: [0, 0],
  thien_mon: [0, 1],
  phu_khong_tien_dao: [1, 4],
  tien_khu_nguc: [1, 4],
};

export const WORLD_MAP_PINS: WorldMapPin[] = [
  // Primary 14 Playable Regions — aligned 1:1 onto continent_map.webp (Hạ Giới) & continent_world_map_wide.webp (Thượng Giới)!
  { id: 'p_tvt', name: 'Thanh Vân Hoàng Thành', xPct: 82, yPct: 64, realmNote: 'Chủ Thành An Toàn · Tân Thủ', playableMapId: 'thanh_van_thanh', primary: true, safe: true },
  { id: 'p_vnh', name: 'Vọng Nguyệt Trúc Hồ', xPct: 43, yPct: 77, realmNote: 'Hồ Sen Câu Cá & Ngư Đạo', playableMapId: 'vong_nguyet_ho', primary: true, safe: true },
  { id: 'p_lht', name: 'Lạc Hà Thôn', xPct: 26, yPct: 25, realmNote: 'Thôn Rừng Đào Tân Thủ', playableMapId: 'lac_ha_thon', primary: true, safe: true },
  { id: 'p_kcl', name: 'Kinh Cức Lâm', xPct: 68, yPct: 46, realmNote: 'Luyện Khí – Trúc Cơ · Boss Thanh Tiêu', playableMapId: 'kinh_cuc_lam', primary: true },
  { id: 'p_tlbc', name: 'Tụ Linh Bí Cảnh', xPct: 55, yPct: 63, realmNote: 'Bãi Quái 8 Tầng Hồi Nhanh 3.6s', playableMapId: 'tu_linh_bi_canh', primary: true },
  { id: 'p_hbn', name: 'Hàn Băng Nguyên', xPct: 20, yPct: 63, realmNote: 'Tuyết Vực Trúc Cơ – Kim Đan', playableMapId: 'han_bang_nguyen', primary: true },
  { id: 'p_ldsm', name: 'Liệt Dương Sa Mạc', xPct: 63, yPct: 79, realmNote: 'Hỏa Sa Trúc Cơ – Kim Đan', playableMapId: 'liet_duong_sa_mac', primary: true },
  { id: 'p_hvt', name: 'Hắc Vụ Trạch', xPct: 35, yPct: 52, realmNote: 'Đầm Lầy Kim Đan – Nguyên Anh', playableMapId: 'hac_vu_trach', primary: true },
  { id: 'p_hvq', name: 'Huyết Vụ Quan', xPct: 57, yPct: 35, realmNote: 'Ma Vực · Boss 21:00 Long Uyên', playableMapId: 'huyet_vu_quan', primary: true },
  { id: 'p_vhu', name: 'Vạn Hồn Uyên', xPct: 41, yPct: 35, realmNote: 'Vực Vong Hồn · Hồn Khí Dồi Dào', playableMapId: 'van_hon_uyen', primary: true },
  { id: 'p_dhmu', name: 'Địa Hỏa Ma Uyên', xPct: 48, yPct: 21, realmNote: 'Địa Tâm Hóa Thần – Luyện Hư', playableMapId: 'dia_hoa_ma_uyen', primary: true },
  { id: 'p_htt', name: 'Huyền Thiên Thành', xPct: 77, yPct: 30, upperXPct: 50, upperYPct: 44, realmNote: 'Thánh Thành Huyền Quy Thượng Giới', playableMapId: 'huyen_thien_thanh', primary: true, upper: true, safe: true },
  { id: 'p_tm', name: 'Thiên Môn', xPct: 84, yPct: 24, upperXPct: 68, upperYPct: 82, realmNote: 'Cổng Phi Thăng · Boss Kim Long', playableMapId: 'thien_mon', primary: true, upper: true },
  { id: 'p_pktd', name: 'Phù Không Quần Đảo', xPct: 88, yPct: 16, upperXPct: 76, upperYPct: 25, realmNote: 'Thượng Giới · Vạn Yêu Linh Sơn & Tử Tiêu Tinh Long', playableMapId: 'phu_khong_tien_dao', primary: true, upper: true },
  // 10 Iconic Lore Landmark Pins aligned onto continent_map.webp & continent_world_map_wide.webp
  { id: 'p_npt', name: 'Đông Hải Linh Cảng', xPct: 75, yPct: 78, realmNote: 'Bến Cảng Hoàng Thành · Dẫn tới Vọng Nguyệt Hồ', playableMapId: 'vong_nguyet_ho', safe: true },
  { id: 'p_vdd', name: 'Vấn Đạo Tiên Sơn', xPct: 18, yPct: 44, upperXPct: 22, upperYPct: 27, realmNote: 'Đài Ngộ Đạo · Dẫn tới Huyền Thiên Thành', playableMapId: 'huyen_thien_thanh', upper: true, safe: true },
  { id: 'p_hnc', name: 'Bạch Cốt Ma Vực', xPct: 54, yPct: 76, upperXPct: 21, upperYPct: 72, realmNote: 'Cấm Cốc · Dẫn tới Liệt Dương Sa Mạc', playableMapId: 'liet_duong_sa_mac', upper: true },
  { id: 'p_ctct', name: 'Băng Hà Cực Địa', xPct: 14, yPct: 81, realmNote: 'Băng Sơn Cổ · Dẫn tới Hàn Băng Nguyên', playableMapId: 'han_bang_nguyen' },
  { id: 'p_tmct', name: 'Tiên Ma Chiến Trường', xPct: 48, yPct: 44, realmNote: 'Đại Chiến Chính Ma · Dẫn tới Huyết Vụ Quan', playableMapId: 'huyet_vu_quan' },
  { id: 'p_tmcd', name: 'Thiên Ma Hỏa Đỉnh', xPct: 38, yPct: 18, realmNote: 'Ma Điện · Dẫn tới Địa Hỏa Ma Uyên', playableMapId: 'dia_hoa_ma_uyen' },
  { id: 'p_vklq', name: 'Tử Tinh Linh Phong', xPct: 30, yPct: 41, upperXPct: 45, upperYPct: 82, realmNote: 'Linh Quật · Dẫn tới Vạn Hồn Uyên', playableMapId: 'van_hon_uyen', upper: true },
  { id: 'p_vhct', name: 'Cổ Mộc Thâm Lâm', xPct: 67, yPct: 33, realmNote: 'Rừng Sâu · Dẫn tới Kinh Cức Lâm', playableMapId: 'kinh_cuc_lam' },
  { id: 'p_bhvd', name: 'Quy Khư Hải Nhãn', xPct: 91, yPct: 48, upperXPct: 84, upperYPct: 58, realmNote: 'Xoáy Nước Cổ · Dẫn tới Phù Không Tiên Đảo', playableMapId: 'phu_khong_tien_dao', upper: true },
  { id: 'p_vdcc', name: 'Võ Đài Cửu Châu', xPct: 72, yPct: 58, realmNote: 'Thí Luyện Đỉnh Phong · Dẫn tới Thiên Môn', playableMapId: 'thien_mon' },
];

const tileCache = new Map<MapId, TileKind[][]>();

function hash2d(x: number, y: number, seed: number): number {
  let n = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

export function getMapTiles(mapId: MapId): TileKind[][] {
  const cached = tileCache.get(mapId);
  if (cached) return cached;

  const grid: TileKind[][] = [];
  for (let y = 0; y < MAP_ROWS; y++) {
    const row: TileKind[] = [];
    for (let x = 0; x < MAP_COLS; x++) {
      row.push(computeTile(mapId, x, y));
    }
    grid.push(row);
  }
  tileCache.set(mapId, grid);
  return grid;
}

function computeTile(mapId: MapId, x: number, y: number): TileKind {
  const r = hash2d(x, y, mapId.length * 13);

  if (mapId === 'thanh_van_thanh') {
    // East & West Canals brought tight so BOTH rivers + bridges + Vạn Bảo Các + Phường Phù Lục frame spawn cleanly (1:1 media_1797406756500_819ae4bb.jpg!)
    const eastRiverCenter = 63 + Math.round(Math.sin(y * 0.14) * 1.4);
    const westRiverCenter = 20 + Math.round(Math.cos(y * 0.14) * 1.4);
    const inEastRiver = x >= eastRiverCenter - 2 && x <= eastRiverCenter + 4;
    const inWestRiver = x >= westRiverCenter - 3 && x <= westRiverCenter + 2;

    if ((inEastRiver || inWestRiver) && y >= 28 && y <= 31) return 'bridge';
    if (inEastRiver || inWestRiver) return 'water';

    // Inner Slate-Blue Bagua Plaza (x 39..45, y 26..32)
    if (x >= 39 && x <= 45 && y >= 26 && y <= 32) {
      if (x === 39 || x === 45 || y === 26 || y === 32) return 'stone_curb';
      return 'plaza';
    }

    // Outer Grand Sandstone Courtyard (x 34..50, y 23..35)
    if (x >= 34 && x <= 50 && y >= 23 && y <= 35) {
      if (x === 34 || x === 50 || y === 23 || y === 35) {
        if ((x >= 40 && x <= 44) || (y >= 28 && y <= 31)) return 'stone';
        return 'stone_curb';
      }
      return 'stone';
    }

    // North-South & East-West grand stone avenues with subtle curb framing
    if (x >= 40 && x <= 44 && y >= 6 && y <= 54) return 'stone';
    if (y >= 28 && y <= 31 && x >= 10 && x <= 74) return 'stone';
    if (y === 35 && ((x >= 25 && x <= 33) || (x >= 51 && x <= 59))) return 'stone_curb';

    // North Crown Imperial Palace Courtyard (x 28..56, y 10..17)
    if (x >= 30 && x <= 54 && y >= 11 && y <= 17) {
      if (x === 30 || x === 54 || y === 11) return 'stone_curb';
      return 'jade_tile';
    }
    if ((x === 25 || x === 26 || x === 57 || x === 58) && y >= 16 && y <= 44) return 'stone';
    if ((y === 16 || y === 17 || y === 43 || y === 44) && x >= 25 && x <= 58) return 'stone';

    // Warm ochre dirt plazas under market stalls (Sạp Linh Thảo, Phường Phù Lục, Sạp Linh Quả!)
    if (x >= 25 && x <= 31 && y >= 21 && y <= 32) return 'dirt';
    if (x >= 53 && x <= 57 && y >= 30 && y <= 42) return 'dirt';

    return r < 0.16 ? 'grass_flower' : 'grass';
  }

  if (mapId === 'vong_nguyet_ho') {
    // Serene crescent lotus lake with wooden bridge to south fishing pier + curved walkways to Trà Các & Quy Khư Long Môn!
    if (x >= 40 && x <= 44 && y >= 35 && y <= 39) return 'bridge';
    if (x >= 39 && x <= 45 && y === 38) return 'bridge';
    if (y >= 37 || x <= 24 || x >= 60 || y <= 16) return 'water';
    // Curved lake coves on SW & SE corners (keeping vn_pier_e at 52,32 right at water's edge!)
    if (y >= 34 && (x <= 28 || x >= 56)) return 'water';
    if (x >= 54 && y >= 31 && y <= 34) return 'water';
    if (x >= 38 && x <= 46 && y >= 26 && y <= 35) {
      if (x === 38 || x === 46 || y === 26 || y === 35) {
        if ((x >= 41 && x <= 43) || (y >= 28 && y <= 30)) return 'stone';
        return 'stone_curb';
      }
      return 'plaza';
    }
    // Stone walkways connecting Waterfall (42,20), Nguyệt Hồ Trà Các (33,23), Quy Khư Long Môn (52,21), and East Pier (52,32)
    if (x >= 41 && x <= 43 && y >= 20 && y <= 37) return 'stone';
    if (y >= 23 && y <= 25 && x >= 31 && x <= 53) return 'stone';
    if (y >= 31 && y <= 32 && x >= 46 && x <= 53) return 'stone';
    return r < 0.22 ? 'grass_flower' : 'grass';
  }

  if (mapId === 'tu_linh_bi_canh') {
    // Border lake
    if (x <= 15 || x >= 68 || y <= 10 || y >= 50) return 'water';
    // Center Bagua stone platform
    if (x >= 37 && x <= 47 && y >= 29 && y <= 39) {
      if (x === 37 || x === 47 || y === 29 || y === 39) return 'stone_curb';
      return 'plaza';
    }
    // Cross paths
    if (x >= 40 && x <= 44 && y >= 15 && y <= 46) return 'stone';
    if (y >= 33 && y <= 36 && x >= 20 && x <= 64) return 'stone';
    // Outer ring path
    if ((x === 22 || x === 23 || x === 61 || x === 62) && y >= 18 && y <= 46) return 'stone';
    if ((y === 18 || y === 19 || y === 45 || y === 46) && x >= 22 && x <= 62) return 'stone';
    // 4 Dirt monster arenas
    if (x >= 26 && x <= 35 && y >= 24 && y <= 31) return 'dirt';
    if (x >= 49 && x <= 58 && y >= 24 && y <= 31) return 'dirt';
    if (x >= 26 && x <= 35 && y >= 39 && y <= 44) return 'dirt';
    if (x >= 49 && x <= 58 && y >= 39 && y <= 44) return 'dirt';

    return r < 0.14 ? 'grass_flower' : 'grass';
  }

  if (mapId === 'kinh_cuc_lam') {
    if (x <= 12 || x >= 71 || y <= 8 || y >= 53) return 'water';
    // Stone road from South portal up to Boss clearing + branch trails to Spirit Ore nodes
    if (x >= 40 && x <= 44 && y >= 16 && y <= 51) return 'stone';
    if (y >= 33 && y <= 35 && x >= 24 && x <= 60) return 'dirt';
    if (y >= 24 && y <= 26 && x >= 24 && x <= 60) return 'dirt';
    // Boss clearing at north (42, 15) & Ancient Altar ring (42, 34)
    const distBoss = Math.hypot(x - 42, y - 16);
    if (distBoss <= 6.5) return distBoss > 5.5 ? 'stone_curb' : 'plaza';
    if (Math.hypot(x - 42, y - 34) <= 4.2) return 'plaza';
    // Dirt hunting glades
    if (Math.hypot(x - 28, y - 35) <= 6 || Math.hypot(x - 56, y - 35) <= 6) return 'dirt';
    if (Math.hypot(x - 28, y - 25) <= 5 || Math.hypot(x - 56, y - 25) <= 5) return 'dirt';
    return r < 0.18 ? 'grass_flower' : 'grass';
  }

  if (mapId === 'huyet_vu_quan') {
    // Lava moat around fortress + molten fissures flanking north World Boss throne
    if (x <= 14 || x >= 69 || y <= 9 || y >= 52) return 'lava';
    if ((x >= 24 && x <= 28 && y >= 15 && y <= 19) || (x >= 56 && x <= 60 && y >= 15 && y <= 19)) return 'lava';
    // North-South Demon Fortress Road + East-West Tiên Ma Chiến Trường MOBA Lane!
    const distBoss = Math.hypot(x - 42, y - 18);
    if (distBoss <= 7.5) return distBoss > 6.5 ? 'stone_curb' : 'plaza';
    // West Chính Đạo Linh Đàn Azure Jade Sanctuary (tx: 22, ty: 33)
    const distBlueNexus = Math.hypot(x - 22, y - 33);
    if (distBlueNexus <= 5.2) return distBlueNexus > 4.3 ? 'stone_curb' : 'jade_tile';
    // East Ma Đạo Huyết Đàn Obsidian Altar (tx: 62, ty: 33)
    const distRedNexus = Math.hypot(x - 62, y - 33);
    if (distRedNexus <= 5.2) return distRedNexus > 4.3 ? 'stone_curb' : 'plaza';
    // Center Clash Arena & Cross-Lanes
    if (Math.hypot(x - 42, y - 33) <= 6.2) return 'plaza';
    if (x >= 40 && x <= 44 && y >= 15 && y <= 50) return 'stone';
    if (y >= 31 && y <= 35 && x >= 19 && x <= 65) return 'stone';
    return 'crimson_ground';
  }

  if (mapId === 'tien_khu_nguc') {
    const dx = Math.abs(x - 42);
    const dy = Math.abs(y - 31);
    const oct = dx + dy;
    if (dx > 14 || dy > 13 || oct > 22) return 'cloud_void';
    if (dx === 14 || dy === 13 || oct > 21) return 'stone_curb';
    if (Math.hypot(x - 42, y - 32) <= 5.5) return 'jade_tile';
    if (dx <= 2 || dy <= 1) return 'jade_tile';
    return 'plaza';
  }

  if (mapId === 'lac_ha_thon') {
    // Picturesque peach-blossom village encircled by clear streams & west canal waterwheel!
    if (x >= 18 && x <= 23 && y >= 31 && y <= 33) return 'bridge';
    if (x <= 21 || x >= 64 || y <= 14 || y >= 48) return 'water';
    if (x >= 38 && x <= 46 && y >= 26 && y <= 35) {
      if (x === 38 || x === 46 || y === 26 || y === 35) {
        if ((x >= 41 && x <= 43) || (y >= 31 && y <= 33)) return 'stone';
        return 'stone_curb';
      }
      return 'plaza';
    }
    // Village cobblestone roads to Thôn Trưởng (33,23), Nông Gia (51,23), Tửu Quán (28,29) & Spirit Farms (48..52, 35)
    if (x >= 41 && x <= 43 && y >= 18 && y <= 44) return 'stone';
    if (y >= 31 && y <= 33 && x >= 22 && x <= 58) return 'stone';
    if (y >= 24 && y <= 26 && x >= 31 && x <= 53) return 'dirt';
    if (x >= 46 && x <= 54 && y >= 34 && y <= 37) return 'dirt';
    if (x >= 26 && x <= 34 && y >= 28 && y <= 31) return 'dirt';
    return r < 0.28 ? 'grass_flower' : 'grass';
  }

  if (mapId === 'han_bang_nguyen') {
    if (x <= 14 || x >= 70 || y <= 10 || y >= 50) return 'ice_lake';
    // Twin frozen glacial pools with jade bridges!
    const inWestIce = x >= 22 && x <= 26 && y >= 28 && y <= 34;
    const inEastIce = x >= 58 && x <= 62 && y >= 28 && y <= 34;
    if ((inWestIce || inEastIce) && y >= 30 && y <= 32) return 'bridge';
    if (inWestIce || inEastIce) return 'ice_lake';
    if (Math.hypot(x - 42, y - 18) <= 6.8) return 'plaza';
    if (Math.hypot(x - 42, y - 24) <= 4.5) return 'jade_tile';
    if (x >= 40 && x <= 44 && y >= 16 && y <= 46) return 'jade_tile';
    if (y >= 30 && y <= 32 && x >= 20 && x <= 64) return 'jade_tile';
    return 'snow_ground';
  }

  if (mapId === 'liet_duong_sa_mac') {
    if (x <= 14 || x >= 70 || y <= 10 || y >= 50) return 'lava';
    // Sparkling Turquoise Desert Oasis Pond & Lush Palm Ring beside Ốc Đảo Thương Trạm (27, 40)!
    const distOasis = Math.hypot(x - 22, y - 40);
    if (distOasis <= 2.6) return 'water';
    if (distOasis <= 5.2) return r < 0.35 ? 'grass_flower' : 'grass';
    // Ancient Sunken Sandstone Ruin Plazas & Caravan Trail
    if (Math.hypot(x - 42, y - 18) <= 6.8) return 'plaza';
    if (Math.hypot(x - 42, y - 25) <= 4.8) return 'stone';
    if (x >= 40 && x <= 44 && y >= 16 && y <= 46) return 'stone';
    if (y >= 38 && y <= 40 && x >= 25 && x <= 44) return 'dirt';
    if (y >= 32 && y <= 34 && x >= 29 && x <= 55) return 'dirt';
    return 'sand_ground';
  }

  if (mapId === 'hac_vu_trach' || mapId === 'van_hon_uyen') {
    if (x <= 15 || x >= 69 || y <= 10 || y >= 50) return 'water';
    const distBoss = Math.hypot(x - 42, y - 18);
    if (distBoss <= 6.8) return distBoss > 5.8 ? 'stone_curb' : 'plaza';
    if (Math.hypot(x - 42, y - 33) <= 4.5) return 'plaza';
    if (x >= 40 && x <= 44 && y >= 16 && y <= 46) return 'stone';
    if (y >= 32 && y <= 34 && x >= 28 && x <= 56) return 'dirt';
    return 'swamp_ground';
  }

  if (mapId === 'dia_hoa_ma_uyen') {
    if (x <= 15 || x >= 69 || y <= 10 || y >= 50) return 'lava';
    const distBoss = Math.hypot(x - 42, y - 18);
    if (distBoss <= 7.0) return distBoss > 6.0 ? 'stone_curb' : 'plaza';
    if (x >= 40 && x <= 44 && y >= 16 && y <= 46) return 'stone';
    if (y >= 32 && y <= 34 && x >= 29 && x <= 55) return 'stone';
    return 'crimson_ground';
  }

  if (mapId === 'huyen_thien_thanh') {
    const dx = (x - 42) / 23;
    const dy = (y - 30) / 19;
    if (dx * dx + dy * dy > 1.0) return 'cloud_void';
    if (x >= 35 && x <= 49 && y >= 14 && y <= 20) return 'celestial_marble';
    if (x >= 38 && x <= 46 && y >= 14 && y <= 44) return 'celestial_marble';
    if (y >= 29 && y <= 33 && x >= 24 && x <= 60) return 'celestial_marble';
    if (Math.hypot(x - 42, y - 31) <= 5.5) return 'plaza';
    return 'jade_tile';
  }

  if (mapId === 'thien_mon') {
    // Grand Stairway to Heaven suspended over the Sea of Clouds!
    const inNorthArena = Math.hypot((x - 42) / 14, (y - 21) / 9) <= 1.0;
    const inSouthPlatform = Math.hypot((x - 42) / 11, (y - 43) / 6) <= 1.0;
    const inHeavenBridge = x >= 34 && x <= 50 && y >= 22 && y <= 43;
    if (!inNorthArena && !inSouthPlatform && !inHeavenBridge) return 'cloud_void';
    if (x >= 39 && x <= 45 && y >= 15 && y <= 46) return 'celestial_marble';
    if (Math.hypot(x - 42, y - 21) <= 6.2) return 'plaza';
    return 'jade_tile';
  }

  // phu_khong_tien_dao (Floating Immortal Island in sea of clouds)
  const dx = (x - 42) / 26;
  const dy = (y - 31) / 21;
  if (dx * dx + dy * dy > 1.0) return 'cloud_void';
  if (x >= 40 && x <= 44 && y >= 14 && y <= 48) return 'jade_tile';
  if (Math.hypot(x - 42, y - 17) <= 7.2) return 'plaza';
  if (Math.hypot(x - 42, y - 46) <= 4.5) return 'plaza';
  if (y >= 31 && y <= 34 && x >= 26 && x <= 58) return 'jade_tile';
  return r < 0.14 ? 'grass_flower' : 'grass';
}

export function isTileWalkable(mapId: MapId, tx: number, ty: number): boolean {
  if (tx < 2 || ty < 2 || tx >= MAP_COLS - 2 || ty >= MAP_ROWS - 2) return false;
  const grid = getMapTiles(mapId);
  const tile = grid[ty]?.[tx];
  if (!tile || tile === 'water' || tile === 'lava' || tile === 'cloud_void' || tile === 'ice_lake') return false;

  // Check solid props bounding boxes
  const def = MAP_DEFS[mapId];
  for (const prop of def.props) {
    if (!prop.solid) continue;
    const halfW = (prop.wTiles ?? 1) * 0.5;
    const halfH = (prop.hTiles ?? 1) * 0.5;
    if (tx >= prop.tx - halfW && tx <= prop.tx + halfW - 0.1 && ty >= prop.ty - halfH && ty <= prop.ty + halfH - 0.1) {
      return false;
    }
  }
  return true;
}

export function isWorldPosWalkable(mapId: MapId, x: number, y: number): boolean {
  const tx = Math.floor(x / TILE_SIZE);
  const ty = Math.floor(y / TILE_SIZE);
  return isTileWalkable(mapId, tx, ty);
}
