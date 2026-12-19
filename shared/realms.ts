import type { Appearance, SectId, SpiritRootDef } from './types.js';

export interface RealmDef {
  index: number;
  name: string;
  subStageCount: number;
  subStageNames: string[];
  tuViPerSubStage: number;
  baseHp: number;
  baseMp: number;
  baseAtk: number;
  baseDef: number;
  tribulationName: string;
  tribulationWaves: number;
  pillName: string;
  badgeColor: string;
  isUpperRealm?: boolean;
}

const FOUR_STAGES = ['Sơ kỳ', 'Trung kỳ', 'Hậu kỳ', 'Viên mãn'];
const TEN_STAGES = [
  'Tầng 1',
  'Tầng 2',
  'Tầng 3',
  'Tầng 4',
  'Tầng 5',
  'Tầng 6',
  'Tầng 7',
  'Tầng 8',
  'Tầng 9',
  'Viên mãn',
];

export const REALMS: RealmDef[] = [
  {
    index: 0,
    name: 'Phàm Nhân',
    subStageCount: 1,
    subStageNames: ['Cảm Khí'],
    tuViPerSubStage: 120,
    baseHp: 320,
    baseMp: 160,
    baseAtk: 28,
    baseDef: 12,
    tribulationName: 'Dẫn Khí Nhập Thể',
    tribulationWaves: 1,
    pillName: 'Tụ Khí Đan',
    badgeColor: '#9ca3af',
  },
  {
    index: 1,
    name: 'Luyện Khí',
    subStageCount: 10,
    subStageNames: TEN_STAGES,
    tuViPerSubStage: 320,
    baseHp: 460,
    baseMp: 220,
    baseAtk: 42,
    baseDef: 20,
    tribulationName: 'Tụ Khí Trúc Cơ',
    tribulationWaves: 2,
    pillName: 'Trúc Cơ Đan',
    badgeColor: '#38bdf8',
  },
  {
    index: 2,
    name: 'Trúc Cơ',
    subStageCount: 4,
    subStageNames: FOUR_STAGES,
    tuViPerSubStage: 950,
    baseHp: 780,
    baseMp: 320,
    baseAtk: 74,
    baseDef: 38,
    tribulationName: 'Tam Cửu Thiên Kiếp',
    tribulationWaves: 3,
    pillName: 'Kết Đan Dịch',
    badgeColor: '#2dd4bf',
  },
  {
    index: 3,
    name: 'Kim Đan',
    subStageCount: 4,
    subStageNames: FOUR_STAGES,
    tuViPerSubStage: 2400,
    baseHp: 1320,
    baseMp: 480,
    baseAtk: 126,
    baseDef: 68,
    tribulationName: 'Tứ Cửu Thiên Kiếp',
    tribulationWaves: 4,
    pillName: 'Nguyên Anh Quả',
    badgeColor: '#f59e0b',
  },
  {
    index: 4,
    name: 'Nguyên Anh',
    subStageCount: 4,
    subStageNames: FOUR_STAGES,
    tuViPerSubStage: 5800,
    baseHp: 2280,
    baseMp: 720,
    baseAtk: 215,
    baseDef: 118,
    tribulationName: 'Ngũ Cửu Thiên Kiếp',
    tribulationWaves: 5,
    pillName: 'Hóa Thần Đan',
    badgeColor: '#c084fc',
    isUpperRealm: true,
  },
  {
    index: 5,
    name: 'Hóa Thần',
    subStageCount: 4,
    subStageNames: FOUR_STAGES,
    tuViPerSubStage: 14000,
    baseHp: 3900,
    baseMp: 1100,
    baseAtk: 370,
    baseDef: 205,
    tribulationName: 'Lục Cửu Thiên Kiếp',
    tribulationWaves: 6,
    pillName: 'Luyện Hư Đan',
    badgeColor: '#f43f5e',
    isUpperRealm: true,
  },
  {
    index: 6,
    name: 'Luyện Hư',
    subStageCount: 4,
    subStageNames: FOUR_STAGES,
    tuViPerSubStage: 28000,
    baseHp: 6600,
    baseMp: 1650,
    baseAtk: 630,
    baseDef: 350,
    tribulationName: 'Thất Cửu Thiên Kiếp',
    tribulationWaves: 7,
    pillName: 'Hợp Thể Đan',
    badgeColor: '#818cf8',
    isUpperRealm: true,
  },
  {
    index: 7,
    name: 'Hợp Thể',
    subStageCount: 4,
    subStageNames: FOUR_STAGES,
    tuViPerSubStage: 52000,
    baseHp: 11200,
    baseMp: 2450,
    baseAtk: 1080,
    baseDef: 600,
    tribulationName: 'Bát Cửu Thiên Kiếp',
    tribulationWaves: 8,
    pillName: 'Đại Thừa Đan',
    badgeColor: '#fb7185',
    isUpperRealm: true,
  },
  {
    index: 8,
    name: 'Đại Thừa',
    subStageCount: 4,
    subStageNames: FOUR_STAGES,
    tuViPerSubStage: 90000,
    baseHp: 19500,
    baseMp: 3600,
    baseAtk: 1850,
    baseDef: 1020,
    tribulationName: 'Cửu Cửu Trùng Kiếp',
    tribulationWaves: 9,
    pillName: 'Độ Kiếp Đan',
    badgeColor: '#fbbf24',
    isUpperRealm: true,
  },
  {
    index: 9,
    name: 'Độ Kiếp',
    subStageCount: 4,
    subStageNames: FOUR_STAGES,
    tuViPerSubStage: 150000,
    baseHp: 32000,
    baseMp: 5200,
    baseAtk: 3100,
    baseDef: 1750,
    tribulationName: 'Phi Thăng Tiên Kiếp',
    tribulationWaves: 9,
    pillName: 'Phi Thăng Đan',
    badgeColor: '#fde047',
    isUpperRealm: true,
  },
  {
    index: 10,
    name: 'Phi Thăng',
    subStageCount: 4,
    subStageNames: FOUR_STAGES,
    tuViPerSubStage: 260000,
    baseHp: 48000,
    baseMp: 7200,
    baseAtk: 4650,
    baseDef: 2600,
    tribulationName: 'Cửu Tiêu Chân Lôi',
    tribulationWaves: 9,
    pillName: 'Chân Tiên Đan',
    badgeColor: '#67e8f9',
    isUpperRealm: true,
  },
  {
    index: 11,
    name: 'Chân Tiên',
    subStageCount: 4,
    subStageNames: FOUR_STAGES,
    tuViPerSubStage: 420000,
    baseHp: 70000,
    baseMp: 9600,
    baseAtk: 6800,
    baseDef: 3800,
    tribulationName: 'Thái Ất Kim Kiếp',
    tribulationWaves: 9,
    pillName: 'Kim Tiên Đan',
    badgeColor: '#a7f3d0',
    isUpperRealm: true,
  },
  {
    index: 12,
    name: 'Kim Tiên',
    subStageCount: 4,
    subStageNames: FOUR_STAGES,
    tuViPerSubStage: 680000,
    baseHp: 98000,
    baseMp: 12800,
    baseAtk: 9600,
    baseDef: 5400,
    tribulationName: 'Hỗn Nguyên Vô Cực Kiếp',
    tribulationWaves: 9,
    pillName: 'Hỗn Nguyên Đan',
    badgeColor: '#fcd34d',
    isUpperRealm: true,
  },
  {
    index: 13,
    name: 'Đại La Kim Tiên',
    subStageCount: 4,
    subStageNames: ['Sơ kỳ', 'Trung kỳ', 'Hậu kỳ', 'Đỉnh Phong · Tiên Giới'],
    tuViPerSubStage: 1100000,
    baseHp: 138000,
    baseMp: 16800,
    baseAtk: 13500,
    baseDef: 7600,
    tribulationName: 'Tiên Đế Vô Thượng',
    tribulationWaves: 9,
    pillName: 'Hỗn Nguyên Đan',
    badgeColor: '#fef08a',
    isUpperRealm: true,
  },
];

export function getRealmDef(realmIndex: number): RealmDef {
  return REALMS[Math.max(0, Math.min(REALMS.length - 1, realmIndex))];
}

export function formatRealmLabel(realmIndex: number, subStage: number): string {
  const r = getRealmDef(realmIndex);
  const s = r.subStageNames[Math.max(0, Math.min(r.subStageNames.length - 1, subStage))];
  return `${r.name} · ${s}`;
}

export function getTuViRequired(realmIndex: number, subStage: number): number {
  const r = getRealmDef(realmIndex);
  return Math.round(r.tuViPerSubStage * (1 + subStage * 0.25));
}

export const SPIRIT_ROOTS: SpiritRootDef[] = [
  {
    id: 'ngu_hanh_nguy',
    name: 'Ngũ Hành Ngụy Linh Căn',
    tier: 'nguy',
    tierLabel: 'Ngũ Hành',
    tuViMult: 0.9,
    critBonus: 0.02,
    skillDmgBonus: 0.03,
    color: '#94a3b8',
    desc: 'Đủ 5 hành Kim-Mộc-Thủy-Hỏa-Thổ; hấp thụ đan dược tốt và tiềm ẩn con đường Hỗn Nguyên.',
  },
  {
    id: 'chan_linh_can',
    name: 'Chân Linh Căn (Song Hệ)',
    tier: 'chan',
    tierLabel: 'Chân',
    tuViMult: 1.08,
    critBonus: 0.03,
    skillDmgBonus: 0.06,
    color: '#38bdf8',
    desc: 'Song hệ tương sinh, cân bằng tốc độ tu luyện và uy lực công pháp (+6% ST chiêu).',
  },
  {
    id: 'thien_linh_can',
    name: 'Thiên Linh Căn (Thuần Nhất)',
    tier: 'thien',
    tierLabel: 'Thiên',
    tuViMult: 1.35,
    critBonus: 0.04,
    skillDmgBonus: 0.08,
    color: '#fbbf24',
    desc: 'Thiên địa sủng ái, hấp nạp linh khí siêu tốc (×1.35 Tu Vi) giúp đột phá nhanh.',
  },
  {
    id: 'di_linh_can_loi',
    name: 'Dị Linh Căn · Thiên Lôi',
    tier: 'di',
    tierLabel: 'Dị · Lôi',
    tuViMult: 1.25,
    critBonus: 0.07,
    skillDmgBonus: 0.12,
    color: '#c084fc',
    desc: 'Lôi biến dị căn hiếm gặp, tăng mạnh Chí Mạng (+7%) và sát thương chiêu thức (+12%).',
  },
  {
    id: 'di_linh_can_bang',
    name: 'Dị Linh Căn · Huyền Băng',
    tier: 'di',
    tierLabel: 'Dị · Băng',
    tuViMult: 1.25,
    critBonus: 0.06,
    skillDmgBonus: 0.12,
    color: '#2dd4bf',
    desc: 'Hàn khí nội liễm, tăng sát thương chiêu thức (+12%) và khống chế chuẩn xác.',
  },
];

export function getSpiritRoot(id: string): SpiritRootDef {
  return SPIRIT_ROOTS.find((s) => s.id === id) ?? SPIRIT_ROOTS[1];
}

export function rollRandomSpiritRoot(): SpiritRootDef {
  const r = Math.random();
  if (r < 0.25) return SPIRIT_ROOTS[0];
  if (r < 0.65) return SPIRIT_ROOTS[1];
  if (r < 0.85) return SPIRIT_ROOTS[2];
  return r < 0.93 ? SPIRIT_ROOTS[3] : SPIRIT_ROOTS[4];
}

export interface AppearancePreset {
  id: string;
  name: string;
  subtitle: string;
  defaultSectId: SectId;
  appearance: Appearance;
}

export const APPEARANCE_PRESETS: AppearancePreset[] = [
  {
    id: 'thanh_van_kiem_tien',
    name: 'Thanh Vân Kiếm Tiên',
    subtitle: 'Nam · Kiếm Tu · Chiêu: Mưa Kiếm',
    defaultSectId: 'kiem',
    appearance: {
      gender: 'nam',
      skinColor: '#f5d2b8',
      hairStyle: 0,
      hairColor: '#1e2436',
      robeStyle: 0,
      robeColor: '#e4ecf2',
      trimColor: '#2ea89c',
      eyeColor: '#2563eb',
      crownStyle: 1,
      weaponStance: 'hand',
    },
  },
  {
    id: 'bach_phat_ma_quan',
    name: 'Bạch Phát Ma Quân',
    subtitle: 'Nam · Cửu U Hồn Phiên · Chiêu: Hồn Thương',
    defaultSectId: 'hon_phien',
    appearance: {
      gender: 'nam',
      skinColor: '#f2ded8',
      hairStyle: 2,
      hairColor: '#e2e8f0',
      robeStyle: 2,
      robeColor: '#241826',
      trimColor: '#dc2626',
      eyeColor: '#ef4444',
      crownStyle: 2,
      weaponStance: 'fly',
    },
  },
  {
    id: 'thu_sinh_ngoc_dien',
    name: 'Thư Sinh Ngọc Diện',
    subtitle: 'Nam · Thiên Cơ Bút · Chiêu: Họa Mặc Phá',
    defaultSectId: 'but',
    appearance: {
      gender: 'nam',
      skinColor: '#f6d8c0',
      hairStyle: 1,
      hairColor: '#2d232e',
      robeStyle: 1,
      robeColor: '#d9ece5',
      trimColor: '#b68d4c',
      eyeColor: '#0f766e',
      crownStyle: 0,
      weaponStance: 'hand',
    },
  },
  {
    id: 'lanh_tuan_hiep_khach',
    name: 'Lãnh Tuấn Hiệp Khách',
    subtitle: 'Nam · Bá Đao Môn · Chiêu: Hoành Tảo 360°',
    defaultSectId: 'dao',
    appearance: {
      gender: 'nam',
      skinColor: '#ecc5a7',
      hairStyle: 3,
      hairColor: '#312e4a',
      robeStyle: 3,
      robeColor: '#1f2d42',
      trimColor: '#60a5fa',
      eyeColor: '#38bdf8',
      crownStyle: 1,
      weaponStance: 'fly',
    },
  },
  {
    id: 'dao_hoa_tien_tu',
    name: 'Đào Hoa Tiên Tử',
    subtitle: 'Nữ · Đào Hoa Phiến · Chiêu: Phong Vũ Phiến',
    defaultSectId: 'phien',
    appearance: {
      gender: 'nu',
      skinColor: '#fae0cf',
      hairStyle: 4,
      hairColor: '#261e2c',
      robeStyle: 4,
      robeColor: '#f3d7e3',
      trimColor: '#ec4899',
      eyeColor: '#db2777',
      crownStyle: 3,
      weaponStance: 'fly',
    },
  },
  {
    id: 'lanh_nguyet_bang_co',
    name: 'Lãnh Nguyệt Băng Cơ',
    subtitle: 'Nữ · Huyền Thủy Trượng · Chiêu: Băng Tinh Châm',
    defaultSectId: 'truong',
    appearance: {
      gender: 'nu',
      skinColor: '#f7e9e6',
      hairStyle: 5,
      hairColor: '#cbdcf7',
      robeStyle: 0,
      robeColor: '#dceeff',
      trimColor: '#38bdf8',
      eyeColor: '#0284c7',
      crownStyle: 3,
      weaponStance: 'fly',
    },
  },
  {
    id: 'chu_sa_yeu_co',
    name: 'Chu Sa Yêu Cơ',
    subtitle: 'Nữ · Huyết Ma Liêm · Chiêu: Huyết Hà Trảm',
    defaultSectId: 'huyet_liem',
    appearance: {
      gender: 'nu',
      skinColor: '#f5d7cb',
      hairStyle: 4,
      hairColor: '#1f1621',
      robeStyle: 2,
      robeColor: '#3d1522',
      trimColor: '#f43f5e',
      eyeColor: '#f43f5e',
      crownStyle: 2,
      weaponStance: 'hand',
    },
  },
  {
    id: 'linh_nhi_thanh_tu',
    name: 'Linh Nhi Thanh Tú',
    subtitle: 'Nữ · Vạn Mộc Cung · Chiêu: Truy Phong Tiễn',
    defaultSectId: 'cung',
    appearance: {
      gender: 'nu',
      skinColor: '#f8dbc7',
      hairStyle: 5,
      hairColor: '#2b211f',
      robeStyle: 1,
      robeColor: '#ccf2e2',
      trimColor: '#10b981',
      eyeColor: '#059669',
      crownStyle: 0,
      weaponStance: 'hand',
    },
  },
];

export const DAOIST_SURNAMES = [
  'Lâm', 'Hàn', 'Diệp', 'Lục', 'Tần', 'Tô', 'Vân', 'Mộ', 'Bạch', 'Thẩm', 'Cố', 'Tiêu', 'Lý', 'Trần', 'Huyền',
];
export const DAOIST_GIVEN_NAMES = [
  'Thanh Vân', 'Phi Vũ', 'Mặc Trần', 'Lãnh Nguyệt', 'Tử Tiêu', 'Linh Nhi', 'Vô Kỵ', 'Thiên Hành',
  'Ngọc Hiên', 'Băng Tâm', 'Kiếm Ca', 'Huyền Cơ', 'Đào Hoa', 'Trường Sinh', 'Nghịch Thiên', 'Nhược Thủy',
];

export function generateRandomDaoistName(): string {
  const s = DAOIST_SURNAMES[Math.floor(Math.random() * DAOIST_SURNAMES.length)];
  const g = DAOIST_GIVEN_NAMES[Math.floor(Math.random() * DAOIST_GIVEN_NAMES.length)];
  return `${s} ${g}`;
}
