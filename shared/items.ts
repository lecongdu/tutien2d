import type { EquipmentSlot, EquipmentStats, InventoryItem, ItemRarity, SectId } from './types.js';

export const RARITY_META: Record<ItemRarity, { label: string; color: string; bg: string; mult: number }> = {
  pham: { label: 'Phàm Phẩm', color: '#cbd5e1', bg: '#1e293b', mult: 1.0 },
  linh: { label: 'Linh Phẩm', color: '#4ade80', bg: '#132a1f', mult: 1.35 },
  dia: { label: 'Địa Phẩm', color: '#38bdf8', bg: '#102436', mult: 1.8 },
  thien: { label: 'Thiên Phẩm', color: '#c084fc', bg: '#261538', mult: 2.45 },
  tien: { label: 'Tiên Phẩm', color: '#fbbf24', bg: '#33240d', mult: 3.3 },
};

export function calcItemPower(stats?: EquipmentStats): number {
  if (!stats) return 0;
  return Math.round(
    (stats.hp ?? 0) * 0.6 +
      (stats.mp ?? 0) * 0.35 +
      (stats.atk ?? 0) * 6.5 +
      (stats.def ?? 0) * 5.2 +
      (stats.crit ?? 0) * 900
  );
}

let itemSeq = 1;
export function makeUid(prefix = 'it'): string {
  itemSeq += 1;
  return `${prefix}_${Date.now().toString(36)}_${itemSeq.toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function createStarterInventory(sectId: SectId): { items: InventoryItem[]; weapon: InventoryItem; robe: InventoryItem } {
  const starterWeaponNames: Record<SectId, string> = {
    kiem: 'Thanh Vân Mộc Kiếm',
    dao: 'Liệt Viêm Sài Đao',
    truong: 'Huyền Thủy Trúc Trượng',
    quyen: 'Kim Cang Bố Quyền Sáo',
    cung: 'Vạn Mộc Trúc Cung',
    phien: 'Thanh Trúc Linh Phiên',
    but: 'Dương Hào Linh Bút',
    huyet_liem: 'Huyết Sát Đoản Liêm',
    hon_phien: 'Cửu U Chiêu Hồn Phiên',
    doc_cham: 'Vạn Độc Bạc Châm',
  };

  const wStats: EquipmentStats = { atk: 14, hp: 50, crit: 0.03 };
  const weapon: InventoryItem = {
    uid: makeUid('wpn'),
    templateId: `starter_wpn_${sectId}`,
    name: starterWeaponNames[sectId],
    kind: 'equipment',
    slot: 'weapon',
    sectRestrict: sectId,
    rarity: 'linh',
    levelReq: 0,
    stats: wStats,
    powerScore: calcItemPower(wStats),
    quantity: 1,
    desc: 'Binh khí tân thủ khắc phù văn nhập môn, giúp dẫn động linh lực dễ dàng.',
    iconColor: '#38bdf8',
  };

  const rStats: EquipmentStats = { hp: 110, def: 8, mp: 30 };
  const robe: InventoryItem = {
    uid: makeUid('robe'),
    templateId: 'starter_robe',
    name: 'Thanh Vân Sơ Y',
    kind: 'equipment',
    slot: 'robe',
    rarity: 'pham',
    levelReq: 0,
    stats: rStats,
    powerScore: calcItemPower(rStats),
    quantity: 1,
    desc: 'Đạo bào vải thanh nhẹ dành cho đệ tử mới bước lên con đường tiên đồ.',
    iconColor: '#94a3b8',
  };

  const items: InventoryItem[] = [
    {
      uid: makeUid('pot_hp'),
      templateId: 'potion_hp',
      name: 'Hồi Huyết Hồ Lô',
      kind: 'consumable',
      rarity: 'linh',
      levelReq: 0,
      powerScore: 0,
      quantity: 8,
      desc: 'Phím [Q]: Hồi ngay 42% Sinh Lực tối đa.',
      iconColor: '#ef4444',
    },
    {
      uid: makeUid('pot_mp'),
      templateId: 'potion_mp',
      name: 'Tụ Linh Ngọc Lộ',
      kind: 'consumable',
      rarity: 'linh',
      levelReq: 0,
      powerScore: 0,
      quantity: 8,
      desc: 'Phím [E]: Hồi ngay 48% Linh Lực tối đa.',
      iconColor: '#3b82f6',
    },
    {
      uid: makeUid('tal_atk'),
      templateId: 'talisman_thunder',
      name: 'Lôi Công Phù',
      kind: 'talisman',
      rarity: 'dia',
      levelReq: 0,
      powerScore: 0,
      quantity: 5,
      desc: 'Phím [Z]: Triệu hồi thiên lôi đánh diện rộng 240% Công lên yêu thú.',
      iconColor: '#facc15',
    },
    {
      uid: makeUid('tal_def'),
      templateId: 'talisman_shield',
      name: 'Hộ Mệnh Linh Phù',
      kind: 'talisman',
      rarity: 'dia',
      levelReq: 0,
      powerScore: 0,
      quantity: 3,
      desc: 'Phím [X]: Tạo hộ thuẫn linh khí +50% Thủ trong 6 giây và hồi 22% HP.',
      iconColor: '#f97316',
    },
    {
      uid: makeUid('tal_blink'),
      templateId: 'talisman_blink',
      name: 'Tiểu Na Di Cổ Phù',
      kind: 'talisman',
      rarity: 'thien',
      levelReq: 0,
      powerScore: 0,
      quantity: 4,
      desc: 'Phím [V]: Dịch chuyển tức thời 240px theo hướng di chuyển + miễn thương 0.7s.',
      iconColor: '#38bdf8',
    },
  ];

  return { items, weapon, robe };
}

interface LootPoolEntry {
  slot: EquipmentSlot;
  prefixes: string[];
  baseName: string;
  baseStats: EquipmentStats;
  iconColor: string;
}

const LOOT_POOL: LootPoolEntry[] = [
  {
    slot: 'weapon',
    prefixes: ['Thanh Vân', 'Huyền Thiết', 'Tử Tiêu', 'Liệt Hỏa', 'Hàn Tinh', 'Huyết Sát'],
    baseName: 'Linh Binh',
    baseStats: { atk: 24, crit: 0.03, hp: 60 },
    iconColor: '#38bdf8',
  },
  {
    slot: 'robe',
    prefixes: ['Thanh Vân', 'Huyền Vũ', 'Tử Hà', 'Cửu U', 'Thiên Tàm'],
    baseName: 'Đạo Bào',
    baseStats: { hp: 220, def: 16, mp: 55 },
    iconColor: '#2dd4bf',
  },
  {
    slot: 'crown',
    prefixes: ['Ngọc Thanh', 'Tử Kim', 'Băng Phách', 'Ma Tôn'],
    baseName: 'Pháp Quán',
    baseStats: { mp: 110, atk: 12, def: 10, crit: 0.02 },
    iconColor: '#fbbf24',
  },
  {
    slot: 'pendant',
    prefixes: ['Thái Cực', 'Thanh Long', 'Huyết Ngọc', 'Tinh Hà'],
    baseName: 'Ngọc Bội',
    baseStats: { hp: 140, atk: 16, crit: 0.04 },
    iconColor: '#c084fc',
  },
  {
    slot: 'boots',
    prefixes: ['Ngự Phong', 'Đạp Vân', 'Ảnh Bộ', 'Lôi Hành'],
    baseName: 'Linh Hài',
    baseStats: { hp: 130, def: 12, mp: 45 },
    iconColor: '#4ade80',
  },
];

export function rollEquipmentDrop(mobLevel: number, isBoss: boolean): InventoryItem {
  const entry = LOOT_POOL[Math.floor(Math.random() * LOOT_POOL.length)];
  const rRoll = Math.random() + (isBoss ? 0.36 : 0);
  let rarity: ItemRarity = 'pham';
  if (rRoll > 1.05) rarity = 'tien';
  else if (rRoll > 0.85) rarity = 'thien';
  else if (rRoll > 0.58) rarity = 'dia';
  else if (rRoll > 0.28) rarity = 'linh';

  const tierScale = Math.pow(1.42, Math.max(0, mobLevel - 1));
  const rMult = RARITY_META[rarity].mult;
  const stats: EquipmentStats = {
    hp: entry.baseStats.hp ? Math.round(entry.baseStats.hp * tierScale * rMult) : undefined,
    mp: entry.baseStats.mp ? Math.round(entry.baseStats.mp * tierScale * rMult) : undefined,
    atk: entry.baseStats.atk ? Math.round(entry.baseStats.atk * tierScale * rMult) : undefined,
    def: entry.baseStats.def ? Math.round(entry.baseStats.def * tierScale * rMult) : undefined,
    crit: entry.baseStats.crit ? Number((entry.baseStats.crit * (0.85 + rMult * 0.35)).toFixed(3)) : undefined,
  };
  const prefix = entry.prefixes[Math.floor(Math.random() * entry.prefixes.length)];
  const name = `${prefix} ${entry.baseName}`;

  return {
    uid: makeUid('eq'),
    templateId: `drop_${entry.slot}_${rarity}_${mobLevel}`,
    name,
    kind: 'equipment',
    slot: entry.slot,
    rarity,
    levelReq: Math.max(0, mobLevel - 1),
    stats,
    powerScore: calcItemPower(stats),
    quantity: 1,
    desc: `Trang bị ${RARITY_META[rarity].label} rơi từ yêu thú bậc ${mobLevel}.`,
    iconColor: RARITY_META[rarity].color,
  };
}
