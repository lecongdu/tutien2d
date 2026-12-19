import type { ElementType, ItemRarity } from './types.js';

// ==================== 4 BẢN MỆNH PHÁP BẢO ([O] / [R]) ====================
export type FabaoId = 'thien_loi_chau' | 'huyen_quang_kinh' | 'thai_hu_kiem_hoan' | 'hon_nguyen_ho_lo';

export interface FabaoDef {
  id: FabaoId;
  name: string;
  title: string;
  desc: string;
  passiveDesc: string;
  activeDesc: string;
  cooldownMs: number;
  unlockCost: number;
  colorPrimary: string;
  colorSecondary: string;
}

export const FABAOS: FabaoDef[] = [
  {
    id: 'thien_loi_chau',
    name: 'Thiên Lôi Châu',
    title: 'Bản Mệnh Lôi Pháp Bảo',
    desc: 'Luyện từ Cửu Thiên Lôi Hạch, chuyên quét sạch yêu thú diện rộng.',
    passiveDesc: '+8% Sát thương chiêu thức & +6% Chí Mạng.',
    activeDesc: '[R] Triệu hồi Cửu Thiên Thần Lôi giáng xuống 180px gây 310% Công (+2 Tê Liệt).',
    cooldownMs: 13000,
    unlockCost: 0,
    colorPrimary: '#c084fc',
    colorSecondary: '#fde047',
  },
  {
    id: 'huyen_quang_kinh',
    name: 'Huyền Quang Kính',
    title: 'Kính Nhân Đôi Tuyệt Kỹ',
    desc: 'Cổ kính thượng cổ chiếu rọi linh khí, nhân đôi uy lực chiêu thức kế tiếp!',
    passiveDesc: '+10% Hồi Linh Lực & 25% tỉ lệ phát nổ Huyền Quang khi dùng chiêu.',
    activeDesc: '[R] Kích hoạt Huyền Quang Chiếu (8s): Chiêu thức tiếp theo kích hoạt ×2 lần sát thương!',
    cooldownMs: 15000,
    unlockCost: 220,
    colorPrimary: '#38bdf8',
    colorSecondary: '#f8fafc',
  },
  {
    id: 'thai_hu_kiem_hoan',
    name: 'Thái Hư Kiếm Hoàn',
    title: 'Trảm Boss Xuyên Giáp',
    desc: 'Kiếm hoàn hóa từ Thái Hư Huyền Thiết, xuyên thấu giáp trụ của Boss Thượng Giới.',
    passiveDesc: '+12% Công kích & bỏ qua 15% Phòng Thủ mục tiêu.',
    activeDesc: '[R] Phóng Thái Hư Kiếm Hoàn xuyên mục tiêu gây 430% Công (+3 Vỡ Giáp).',
    cooldownMs: 12000,
    unlockCost: 280,
    colorPrimary: '#facc15',
    colorSecondary: '#38bdf8',
  },
  {
    id: 'hon_nguyen_ho_lo',
    name: 'Hỗn Nguyên Hồ Lô',
    title: 'Hộ Thân Hồi Nguyên',
    desc: 'Bảo lô chứa Hỗn Nguyên Tiên Lộ giúp vượt qua Lôi Kiếp và Boss Cuồng Nộ an toàn.',
    passiveDesc: '+15% Sinh Lực tối đa & +12% Phòng Thủ.',
    activeDesc: '[R] Hồi ngay 38% HP & 38% MP, đồng thời tạo hộ thuẫn +50% Thủ trong 8s.',
    cooldownMs: 14000,
    unlockCost: 240,
    colorPrimary: '#2dd4bf',
    colorSecondary: '#fde047',
  },
];

// ==================== 4 LINH THÚ ĐỒNG HÀNH (PET AUTO-COMBAT) ====================
export type PetId = 'cuu_vi_ho' | 'thanh_loan' | 'tieu_thanh_long' | 'han_bang_ky_lan';

export interface PetDef {
  id: PetId;
  name: string;
  title: string;
  element: ElementType;
  elementLabel: string;
  skillName: string;
  desc: string;
  bonusAtk: number;
  bonusHp: number;
  bonusCrit: number;
  unlockCost: number;
  colorPrimary: string;
  colorSecondary: string;
}

export const PETS: PetDef[] = [
  {
    id: 'cuu_vi_ho',
    name: 'Cửu Vĩ Linh Hồ',
    title: 'Hồ Tiên Yêu Diễm',
    element: 'hoa',
    elementLabel: 'Hồ Hỏa',
    skillName: 'Cửu Vĩ Hồ Hỏa',
    desc: 'Linh thú đồng hành tự phóng Hồ Hỏa mỗi 2.4s gây sát thương lửa & tăng Chí Mạng.',
    bonusAtk: 18,
    bonusHp: 120,
    bonusCrit: 0.05,
    unlockCost: 0,
    colorPrimary: '#f472b6',
    colorSecondary: '#fef08a',
  },
  {
    id: 'thanh_loan',
    name: 'Thanh Loan Tiên Điểu',
    title: 'Thần Điểu Cửu Thiên',
    element: 'phong',
    elementLabel: 'Thanh Phong',
    skillName: 'Thanh Loan Vũ Nhận',
    desc: 'Liên tục phóng phong nhận công kích yêu thú & hồi nhẹ Sinh Lực cho chủ nhân.',
    bonusAtk: 24,
    bonusHp: 180,
    bonusCrit: 0.04,
    unlockCost: 180,
    colorPrimary: '#2dd4bf',
    colorSecondary: '#a7f3d0',
  },
  {
    id: 'tieu_thanh_long',
    name: 'Tiểu Thanh Long',
    title: 'Ấu Long Tinh Hà',
    element: 'kim_loi',
    elementLabel: 'Lôi Long',
    skillName: 'Thanh Long Lôi Điện',
    desc: 'Ấu long giáng lôi điện gây [Tê Liệt] và gia tăng mạnh Công Kích bản thân.',
    bonusAtk: 34,
    bonusHp: 220,
    bonusCrit: 0.06,
    unlockCost: 320,
    colorPrimary: '#38bdf8',
    colorSecondary: '#facc15',
  },
  {
    id: 'han_bang_ky_lan',
    name: 'Hàn Băng Kỳ Lân Ấu',
    title: 'Thụy Thú Cực Bắc',
    element: 'thuy_bang',
    elementLabel: 'Hàn Băng',
    skillName: 'Kỳ Lân Băng Trảm',
    desc: 'Phóng hàn quang gây [Hàn Băng] làm chậm yêu thú và tăng mạnh Sinh Lực.',
    bonusAtk: 28,
    bonusHp: 320,
    bonusCrit: 0.05,
    unlockCost: 360,
    colorPrimary: '#67e8f9',
    colorSecondary: '#e0f2fe',
  },
];

// ==================== 3 KHIẾU & LINH VĂN (SKILL RUNES) ====================
export interface LinhVanDef {
  id: string;
  name: string;
  tier: 'linh' | 'dia' | 'thien' | 'tien';
  color: string;
  desc: string;
  cdReductionPct?: number;
  dmgBonusPct?: number;
  radiusBonusPct?: number;
  lifestealPct?: number;
  critBonus?: number;
  cost: number;
}

export const LINH_VANS: LinhVanDef[] = [
  { id: 'lv_toc_hoi', name: 'Tật Phong Văn', tier: 'linh', color: '#4ade80', desc: 'Giảm 16% thời gian hồi chiêu.', cdReductionPct: 0.16, cost: 80 },
  { id: 'lv_pha_giap', name: 'Phá Quân Văn', tier: 'dia', color: '#38bdf8', desc: 'Tăng +18% sát thương chiêu thức.', dmgBonusPct: 0.18, cost: 120 },
  { id: 'lv_quang_vuc', name: 'Khoáng Vực Văn', tier: 'dia', color: '#2dd4bf', desc: 'Tăng +35% bán kính diện rộng chiêu.', radiusBonusPct: 0.35, cost: 110 },
  { id: 'lv_huyet_linh', name: 'Huyết Linh Văn', tier: 'thien', color: '#f43f5e', desc: 'Hút 10% sát thương chiêu thành Sinh Lực.', lifestealPct: 0.1, cost: 160 },
  { id: 'lv_bao_kich', name: 'Thiên Sát Văn', tier: 'thien', color: '#c084fc', desc: 'Tăng +14% Chí Mạng & +12% sát thương.', critBonus: 0.14, dmgBonusPct: 0.12, cost: 180 },
  { id: 'lv_loi_cong_huong', name: 'Cửu Tiêu Lôi Văn (S)', tier: 'tien', color: '#ef4444', desc: 'Linh Văn Đỏ: +28% ST chiêu & giảm 12% hồi chiêu!', dmgBonusPct: 0.28, cdReductionPct: 0.12, cost: 300 },
];

// ==================== CÔNG PHÁP (CHỦ TU / PHỤ TU) ====================
export interface CongPhapDef {
  id: string;
  name: string;
  faction: 'chinh' | 'ma' | 'all';
  elementLabel: string;
  desc: string;
  atkPct: number;
  hpPct: number;
  tuViPct: number;
  cost: number;
  color: string;
}

export const CONG_PHAPS: CongPhapDef[] = [
  { id: 'thai_bach_kiem_kinh', name: 'Thái Bạch Kiếm Kinh', faction: 'chinh', elementLabel: 'Kim · Lôi', desc: 'Chính Đạo tâm pháp thượng thừa: +14% Công, +8% Tu Vi.', atkPct: 0.14, hpPct: 0.06, tuViPct: 0.08, cost: 0, color: '#38bdf8' },
  { id: 'liet_viem_phan_thien', name: 'Liệt Viêm Phần Thiên Quyết', faction: 'chinh', elementLabel: 'Hỏa', desc: 'Hỏa linh bạo phát: +18% Công kích toàn diện.', atkPct: 0.18, hpPct: 0.04, tuViPct: 0.05, cost: 150, color: '#f97316' },
  { id: 'huyen_thuy_truong_sinh', name: 'Huyền Thủy Trường Sinh Kinh', faction: 'chinh', elementLabel: 'Thủy · Mộc', desc: 'Dưỡng sinh tụ linh: +22% Sinh Lực, +15% tốc độ Tu Vi.', atkPct: 0.06, hpPct: 0.22, tuViPct: 0.15, cost: 160, color: '#2dd4bf' },
  { id: 'huyet_hai_ma_kinh', name: 'Huyết Hải Ma Kinh', faction: 'ma', elementLabel: 'Huyết · Ma', desc: 'Ma Đạo cấm thư: +22% Công, +10% Sinh Lực.', atkPct: 0.22, hpPct: 0.1, tuViPct: 0.08, cost: 200, color: '#ef4444' },
  { id: 'thanh_lien_kien_tien', name: 'Thanh Liên Tiên Kinh', faction: 'all', elementLabel: 'Hỗn Nguyên', desc: 'Tiên kinh Thượng Giới: +16% Công, +16% HP, +20% Tu Vi!', atkPct: 0.16, hpPct: 0.16, tuViPct: 0.2, cost: 340, color: '#fbbf24' },
];

// ==================== ĐỘNG PHỦ [I]: LINH ĐIỀN & ĐAN PHÒNG ====================
export interface HerbDef {
  id: string;
  name: string;
  seedCost: number;
  growSec: number;
  color: string;
  desc: string;
}

export const HERBS: HerbDef[] = [
  { id: 'thanh_linh_thao', name: 'Thanh Linh Thảo', seedCost: 15, growSec: 25, color: '#4ade80', desc: 'Linh thảo phổ biến dùng luyện Tụ Khí Đan & Hồi Huyết Đan.' },
  { id: 'tu_van_chi', name: 'Tử Vân Chi', seedCost: 35, growSec: 40, color: '#c084fc', desc: 'Linh chi trăm năm, dược liệu chính luyện Trúc Cơ Đan.' },
  { id: 'huyet_lien_hoa', name: 'Huyết Liên Hoa', seedCost: 65, growSec: 55, color: '#f43f5e', desc: 'Sen máu nghìn năm dùng luyện Kết Đan Dịch & Nguyên Anh Quả.' },
  { id: 'cuu_diep_kim_chi', name: 'Cửu Diệp Kim Chi', seedCost: 120, growSec: 70, color: '#facc15', desc: 'Tiên thảo vạn năm luyện Hóa Thần Đan & Cửu Văn Tiên Đan!' },
];

export interface PillRecipeDef {
  id: string;
  name: string;
  rarity: ItemRarity;
  herbId: string;
  herbQty: number;
  stoneCost: number;
  tuViGain: number;
  hpRestorePct?: number;
  cleansePoison?: boolean;
  poisonAdd: number;
  desc: string;
}

export const PILL_RECIPES: PillRecipeDef[] = [
  { id: 'pill_tu_khi', name: 'Tụ Khí Đan', rarity: 'linh', herbId: 'thanh_linh_thao', herbQty: 2, stoneCost: 20, tuViGain: 220, poisonAdd: 8, desc: 'Tăng ngay +220 Tu Vi (phẩm chất Cửu Văn ×1.6!).' },
  { id: 'pill_truc_co', name: 'Trúc Cơ Đan', rarity: 'dia', herbId: 'tu_van_chi', herbQty: 2, stoneCost: 45, tuViGain: 580, poisonAdd: 12, desc: 'Củng cố căn cơ Trúc Cơ, tăng ngay +580 Tu Vi.' },
  { id: 'pill_ket_dan', name: 'Kết Đan Dịch', rarity: 'thien', herbId: 'huyet_lien_hoa', herbQty: 2, stoneCost: 90, tuViGain: 1450, poisonAdd: 16, desc: 'Linh dịch ngưng tụ Kim Đan, tăng +1,450 Tu Vi!' },
  { id: 'pill_hoa_than', name: 'Nguyên Anh Tiên Đan', rarity: 'tien', herbId: 'cuu_diep_kim_chi', herbQty: 2, stoneCost: 160, tuViGain: 3800, poisonAdd: 20, desc: 'Tiên đan thượng phẩm bùng nổ +3,800 Tu Vi!' },
  { id: 'pill_thanh_doc', name: 'Thanh Tâm Tẩy Độc Đan', rarity: 'linh', herbId: 'thanh_linh_thao', herbQty: 1, stoneCost: 15, tuViGain: 40, cleansePoison: true, poisonAdd: 0, desc: 'Loại bỏ toàn bộ Đan Độc tích tụ trong kinh mạch.' },
];

// ==================== TIÊN LỘ [J] (QUESTS) ====================
export interface QuestDef {
  id: string;
  title: string;
  desc: string;
  metric: 'dummiesHit' | 'mobsKilled' | 'realmIndex' | 'fishCaught' | 'pillsCrafted';
  target: number;
  rewardStone: number;
  rewardTuVi: number;
  rewardSkillPoints?: number;
}

export const QUESTS: QuestDef[] = [
  { id: 'q_dummy', title: 'Sơ Nhập Tiên Đồ', desc: 'Luyện chiêu bản mệnh trên Mộc Nhân tại Thanh Vân Thành (6 đòn).', metric: 'dummiesHit', target: 6, rewardStone: 100, rewardTuVi: 180 },
  { id: 'q_hunt_5', title: 'Trảm Yêu Kinh Cức', desc: 'Tiêu diệt 5 yêu thú tại Kinh Cức Lâm hoặc Tụ Linh Bí Cảnh.', metric: 'mobsKilled', target: 5, rewardStone: 180, rewardTuVi: 360, rewardSkillPoints: 1 },
  { id: 'q_hunt_20', title: 'Hành Hiệp Trừ Ma', desc: 'Tiêu diệt 20 yêu thú khắp Hạ Giới & Thượng Giới.', metric: 'mobsKilled', target: 20, rewardStone: 420, rewardTuVi: 950, rewardSkillPoints: 2 },
  { id: 'q_hunt_60', title: 'Chính Ma Lịch Luyện', desc: 'Trảm đủ 60 yêu ma trên con đường tu hành Cửu Châu.', metric: 'mobsKilled', target: 60, rewardStone: 950, rewardTuVi: 2400, rewardSkillPoints: 3 },
  { id: 'q_fish_3', title: 'Ngư Đạo Vọng Nguyệt', desc: 'Tĩnh tâm buông cần câu cá 3 lần tại Vọng Nguyệt Trúc Hồ.', metric: 'fishCaught', target: 3, rewardStone: 200, rewardTuVi: 320 },
  { id: 'q_alchemy_2', title: 'Đan Sư Động Phủ', desc: 'Khai lò luyện thành công 2 viên Đan Dược trong Động Phủ [I].', metric: 'pillsCrafted', target: 2, rewardStone: 260, rewardTuVi: 450, rewardSkillPoints: 1 },
  { id: 'q_truc_co', title: 'Trúc Cơ Đại Đạo', desc: 'Vượt Tam Cửu Lôi Kiếp đột phá Đại Cảnh Giới Trúc Cơ trở lên.', metric: 'realmIndex', target: 2, rewardStone: 600, rewardTuVi: 1200, rewardSkillPoints: 3 },
  { id: 'q_nguyen_anh', title: 'Phá Đan Thành Anh', desc: 'Đột phá Đại Cảnh Giới Nguyên Anh Lão Tổ (Cảnh giới 4+).', metric: 'realmIndex', target: 4, rewardStone: 1600, rewardTuVi: 4200, rewardSkillPoints: 4 },
];

// ==================== GIFTCODES (THANH VÂN KÝ OFFICIAL CODES!) ====================
export interface GiftcodeDef {
  code: string;
  label: string;
  stone: number;
  tuVi: number;
  skillPoints: number;
  linhLo: number;
}

export const GIFTCODES: Record<string, GiftcodeDef> = {
  TANTHU: { code: 'TANTHU', label: 'Quà Tân Thủ Thanh Vân', stone: 300, tuVi: 350, skillPoints: 2, linhLo: 5 },
  BETA0812: { code: 'BETA0812', label: 'Quà Tri Ân Closed Beta', stone: 450, tuVi: 500, skillPoints: 2, linhLo: 8 },
  KHAIMOTHANHVAN: { code: 'KHAIMOTHANHVAN', label: 'Khai Mở Thanh Vân Giới', stone: 500, tuVi: 600, skillPoints: 3, linhLo: 10 },
  THAPDABINHKHI: { code: 'THAPDABINHKHI', label: 'Thập Đại Binh Khí', stone: 380, tuVi: 420, skillPoints: 3, linhLo: 6 },
};

// ==================== CỬA HÀNG VẠN BẢO CÁC [P] ====================
export interface ShopOffer {
  id: string;
  name: string;
  category: 'supply' | 'herb' | 'special' | 'fashion' | 'mount';
  cost: number;
  desc: string;
  color: string;
  iconKey: string;
  badgeKey?: string;
}

export const SHOP_OFFERS: ShopOffer[] = [
  // Ngăn 1: Đan Phù & Linh Bảo
  { id: 'buy_hp_pack', name: 'Hồi Huyết Hồ Lô ×10', category: 'supply', cost: 40, desc: 'Bổ sung 10 bình HP [Q] (hồi 42% Sinh Lực).', color: '#ef4444', iconKey: 'potion_q' },
  { id: 'buy_mp_pack', name: 'Tụ Linh Ngọc Lộ ×10', category: 'supply', cost: 40, desc: 'Bổ sung 10 bình linh dịch MP [E] (hồi 48% Linh Lực).', color: '#3b82f6', iconKey: 'pot_tu_linh_binh' },
  { id: 'buy_tal_pack', name: 'Bộ Linh Phù Chu Sa (Lôi×5 · Hộ×4 · Na Di×4)', category: 'supply', cost: 65, desc: 'Tiếp tế đủ Thiên Lôi Phù [Z], Chu Sa Hộ Phù [X], Na Di [V].', color: '#facc15', iconKey: 'tal_chu_sa_phu' },
  { id: 'buy_phu_bao', name: 'Thiên Lôi Phù Bảo (Độ bền +50)', category: 'special', cost: 90, desc: 'Nạp độ bền Phù Bảo [F] đánh nổ 380% Công!', color: '#f97316', iconKey: 'phubao_f' },
  { id: 'buy_linh_lo', name: 'Thanh Linh Dịch ×5', category: 'herb', cost: 55, desc: 'Nước Linh Lộ Trì thúc chín tức thì Linh Thảo trong Động Phủ!', color: '#2dd4bf', iconKey: 'pot_thanh_linh_dich' },
  { id: 'buy_herb_bag', name: 'Túi Hạt Giống Ngũ Hành (Mỗi loại ×2)', category: 'herb', cost: 95, desc: 'Nhận ngay 2 Thanh Linh Thảo, 2 Tử Vân Chi, 2 Huyết Liên Hoa.', color: '#4ade80', iconKey: 'herb_patch_kim_chi' },
  { id: 'buy_thanh_van_dan', name: 'Thanh Vân Tiên Đan', category: 'special', cost: 75, desc: 'Linh đan bí truyền Thanh Vân Tông: Tăng ngay +420 Tu Vi!', color: '#38bdf8', iconKey: 'pill_thanh_van_dan' },
  { id: 'buy_ban_dao', name: 'Bàn Đào Tiên Quả Ngàn Năm', category: 'special', cost: 110, desc: 'Thọ quả Thượng Giới: Tăng +650 Tu Vi & hồi đầy 100% HP/MP!', color: '#fb7185', iconKey: 'item_ban_dao_68', badgeKey: 'item_ban_dao_peach' },
  // Ngăn 2: Tiên Y & Vũ Dực
  { id: 'cos_gown_bich_ngoc', name: 'Bích Ngọc Lưu Tiên Y', category: 'fashion', cost: 120, desc: 'Khoác trường y Bích Ngọc thanh nhã lên nhân vật (mở khóa vĩnh viễn).', color: '#2dd4bf', iconKey: 'fashion_gown_bich_ngoc', badgeKey: 'back_linh_tan_mini' },
  { id: 'cos_robe_tu_kim_de', name: 'Tử Kim Cửu Long Đế Bào', category: 'fashion', cost: 160, desc: 'Khoác hoàng bào Tử Kim uy nghi bá đạo (mở khóa vĩnh viễn).', color: '#facc15', iconKey: 'fashion_robe_tu_kim_de', badgeKey: 'wing_mini_angel' },
  { id: 'cos_armor_huyet_phuong', name: 'Huyết Phượng Ma Đế Chiến Giáp', category: 'fashion', cost: 160, desc: 'Khoác chiến giáp Huyết Phượng rực lửa sát phạt (mở khóa vĩnh viễn).', color: '#f43f5e', iconKey: 'fashion_armor_huyet_phuong', badgeKey: 'wing_mini_phoenix' },
  { id: 'wing_frost', name: 'Băng Tinh Hàn Vũ Dực', category: 'fashion', cost: 180, desc: 'Hóa đôi cánh Băng Tinh kết tinh vĩnh cửu sau lưng nhân vật!', color: '#38bdf8', iconKey: 'wing_bang_tinh_duc', badgeKey: 'wing_mini_angel' },
  { id: 'wing_demon', name: 'Thiên Ma Ám Dực', category: 'fashion', cost: 180, desc: 'Hóa đôi cánh Cửu U Thiên Ma cuộn trào ma khí sau lưng!', color: '#c084fc', iconKey: 'wing_thien_ma_duc', badgeKey: 'wing_mini_demon' },
  { id: 'wing_jade', name: 'Bích Ngọc Tiên Vũ', category: 'fashion', cost: 180, desc: 'Hóa đôi cánh Bích Ngọc Lưu Quang nhẹ tựa mây trời!', color: '#4ade80', iconKey: 'wing_bich_ngoc_vu', badgeKey: 'back_linh_tan_mini' },
  { id: 'wing_sword_wheel', name: 'Cửu Kiếm Hộ Đạo Pháp Luân', category: 'fashion', cost: 240, desc: 'Triệu hồi Pháp Luân Bát Kiếm xoay chuyển sau lưng nhân vật!', color: '#fde047', iconKey: 'aura_cuu_kiem_phap_luan', badgeKey: 'wing_mini_phoenix' },
  // Ngăn 3: Thần Kỵ & Pháp Tọa
  { id: 'mnt_thai_at_kiem', name: 'Thái Ất Thanh Vân Phi Kiếm', category: 'mount', cost: 120, desc: 'Ngự Phi Kiếm lướt mây (+32% tốc độ di chuyển khi bật [N]).', color: '#38bdf8', iconKey: 'mount_thai_at_phi_kiem' },
  { id: 'mnt_hoa_ky_lan', name: 'Xích Viêm Hỏa Kỳ Lân', category: 'mount', cost: 200, desc: 'Thụy thú Hỏa Kỳ Lân đạp hỏa vân (+32% tốc độ di chuyển [N]).', color: '#fb923c', iconKey: 'mount_hoa_ky_lan' },
  { id: 'mnt_loi_bach_ho', name: 'Lôi Đình Chiến Giáp Bạch Hổ', category: 'mount', cost: 220, desc: 'Thần hổ Canh Kim khoác chiến giáp lôi đình (+32% tốc độ [N]).', color: '#fde047', iconKey: 'mount_loi_bach_ho' },
  { id: 'mnt_bach_tien_hac', name: 'Bạch Ngọc Cửu Tiêu Tiên Hạc', category: 'mount', cost: 200, desc: 'Tiên hạc Thượng Giới tung cánh vượt mây ngàn (+32% tốc độ [N]).', color: '#e2e8f0', iconKey: 'mount_bach_tien_hac' },
  { id: 'mnt_kim_lien_toa', name: 'Cửu Phẩm Công Đức Kim Liên Tọa', category: 'mount', cost: 260, desc: 'Pháp tọa Đài Sen Vàng Thượng Giới lơ lửng chân không [N]!', color: '#facc15', iconKey: 'mount_kim_lien_toa' },
];

// ==================== NGƯ ĐẠO CÂU CÁ (VỌNG NGUYỆT TRÚC HỒ) ====================
export interface FishCatch {
  name: string;
  rarity: ItemRarity;
  tuVi: number;
  linhThach: number;
  herbId?: string;
}

export function rollFishingCatch(): FishCatch {
  const r = Math.random();
  if (r < 0.42) return { name: 'Thanh Trúc Linh Ngư', rarity: 'pham', tuVi: 95, linhThach: 45 };
  if (r < 0.72) return { name: 'Hồng Lân Kim Lý', rarity: 'linh', tuVi: 185, linhThach: 90, herbId: 'thanh_linh_thao' };
  if (r < 0.9) return { name: 'Bích Hải Huyền Quy', rarity: 'dia', tuVi: 340, linhThach: 165, herbId: 'tu_van_chi' };
  return { name: 'Bảo Rương Đáy Hồ Vọng Nguyệt', rarity: 'thien', tuVi: 620, linhThach: 340, herbId: 'huyet_lien_hoa' };
}

// ==================== ĐỒ GIÁM [U] (BESTIARY CODEX) ====================
export interface BestiaryEntryDef {
  templateId: string;
  name: string;
  zoneName: string;
  isBoss: boolean;
  bonusAtk: number;
  bonusHp: number;
  lore: string;
}

export const BESTIARY_LIST: BestiaryEntryDef[] = [
  { templateId: 'dummy_taichi', name: 'Mộc Nhân · Thái Cực', zoneName: 'Thanh Vân Hoàng Thành', isBoss: false, bonusAtk: 4, bonusHp: 25, lore: 'Khôi lỗi thiết mộc do tổ sư khai phái chế tác, tâm khắc Thái Cực Lưỡng Nghi tự chuyển hóa kình lực của đệ tử nhập môn.' },
  { templateId: 'wolf', name: 'Linh Lâm Yêu Lang', zoneName: 'Lạc Hà / Kinh Cức / Tụ Linh', isBoss: false, bonusAtk: 6, bonusHp: 35, lore: 'Loài sói hoang hấp thụ tà khí rò rỉ từ phương Bắc, đôi mắt đỏ ngầu như than hồng, thường săn mồi theo bầy lúc chạng vạng.' },
  { templateId: 'treant', name: 'Thanh Mộc Thụ Yêu', zoneName: 'Kinh Cức Lâm / Hắc Vụ Trạch', isBoss: false, bonusAtk: 8, bonusHp: 45, lore: 'Cổ thụ ngàn năm uống máu chiến trường cổ mà thành tinh, vỏ cứng như huyền thiết, rễ ngầm quấn chặt kẻ lơ là.' },
  { templateId: 'snake', name: 'Bích Ngọc Độc Xà', zoneName: 'Kinh Cức / Hàn Băng / Hắc Vụ', isBoss: false, bonusAtk: 8, bonusHp: 40, lore: 'Độc xà vảy ngọc ẩn mình dưới tán lá mục, nọc độc chứa Cửu U Chướng Khí có thể ăn mòn cả hộ thể chân nguyên.' },
  { templateId: 'wolf_alpha', name: 'Yêu Lang Đầu Đàn', zoneName: 'Tụ Linh Bí Cảnh', isBoss: true, bonusAtk: 14, bonusHp: 85, lore: 'Lang Vương mở linh trí nhờ tắm mưa linh vũ suốt trăm năm dưới chân tượng Thượng Cổ Đạo Tôn.' },
  { templateId: 'boss_thanh_tieu', name: 'Thanh Tiêu Tinh Long', zoneName: 'Kinh Cức Lâm · Bắc Lâm', isBoss: true, bonusAtk: 22, bonusHp: 140, lore: 'Giao long huyết mạch Thanh Long thời cổ ngủ say ở cực bắc Kinh Cức Lâm, canh giữ tàn quyển Thiên Thư bằng lôi đình.' },
  { templateId: 'boss_han_bang', name: 'Hàn Băng Huyền Long', zoneName: 'Hàn Băng Nguyên · Long Môn', isBoss: true, bonusAtk: 26, bonusHp: 165, lore: 'Huyền Long ngự trị giữa bão tuyết cực tây, một hơi thở đóng băng ba dặm sông ngòi thành Vạn Năm Huyền Băng.' },
  { templateId: 'fire_demon', name: 'Dung Nham Hỏa Ma', zoneName: 'Liệt Dương / Huyết Vụ / Địa Hỏa', isBoss: false, bonusAtk: 15, bonusHp: 80, lore: 'Tinh linh hỏa diễm sinh ra từ mạch dung nham nóng chảy, mỗi bước chân đều để lại tàn tro thiêu đốt kinh mạch.' },
  { templateId: 'boss_liet_duong', name: 'Xích Viêm Hỏa Đế', zoneName: 'Liệt Dương Sa Mạc · Cổ Môn', isBoss: true, bonusAtk: 28, bonusHp: 180, lore: 'Tàn hồn vị cổ đế luyện hỏa tẩu hỏa nhập ma dưới cát vàng, nắm giữ tàn diễm thiêu rụi cả vương triều cổ đại.' },
  { templateId: 'boss_hac_vu', name: 'Hắc Vụ Vạn Độc Xà Vương', zoneName: 'Hắc Vụ Trạch · Đầm Lầy', isBoss: true, bonusAtk: 30, bonusHp: 195, lore: 'Chúa tể đầm lầy chướng khí nuốt chửng vô số độc trùng, trên đỉnh đầu đã mọc sừng giao long đen kịt.' },
  { templateId: 'demon_cultist', name: 'Huyết Sát Ma Tu', zoneName: 'Huyết Vụ Quan / Vạn Hồn Uyên', isBoss: false, bonusAtk: 12, bonusHp: 60, lore: 'Tu sĩ điên cuồng tu luyện cấm thuật Huyết Hải, sẵn sàng đốt cháy tinh huyết bản thân để đổi lấy một đòn tất sát.' },
  { templateId: 'yin_soldier', name: 'Cửu U Âm Binh', zoneName: 'Huyết Vụ / Hắc Vụ / Vạn Hồn', isBoss: false, bonusAtk: 12, bonusHp: 65, lore: 'Tàn hồn chiến sĩ trận vong từ đại chiến Tiên – Ma ba ngàn năm trước, giáp trụ rỉ máu vẫn không buông tay kiếm.' },
  { templateId: 'boss_van_hon', name: 'Vạn Hồn Quỷ Đế', zoneName: 'Vạn Hồn Uyên · Quỷ Tháp', isBoss: true, bonusAtk: 34, bonusHp: 215, lore: 'Chấp niệm của mười vạn vong hồn ngưng tụ dưới hoa Bỉ Ngạn, tiếng gào thét chấn động cả thức hải Nguyên Anh.' },
  { templateId: 'boss_long_uyen', name: 'Long Uyên Hắc Long', zoneName: 'Huyết Vụ Quan · Boss 21:00', isBoss: true, bonusAtk: 38, bonusHp: 240, lore: 'Thái Cổ Hắc Ma Long phá vỡ phong ấn Cửu Nghi dưới đáy Huyết Vụ Quan, mỗi lần vỗ cánh khiến nhật nguyệt thất sắc.' },
  { templateId: 'boss_dia_hoa', name: 'Địa Tâm Viêm Ma Long', zoneName: 'Địa Hỏa Ma Uyên · Địa Tâm', isBoss: true, bonusAtk: 40, bonusHp: 255, lore: 'Ác long tắm mình trong lò lửa địa tâm suốt ba kỷ nguyên, vảy rồng nung đỏ như thần thiết bất hoại.' },
  { templateId: 'star_spirit', name: 'Tinh Hà Kiếm Linh', zoneName: 'Hàn Băng / Phù Không Tiên Đảo', isBoss: false, bonusAtk: 20, bonusHp: 110, lore: 'Kiếm ý của chư tiên Thượng Giới kết hợp với tinh quang Cửu Thiên mà hóa thành kiếm linh vô tình.' },
  { templateId: 'celestial_guard', name: 'Thiên Cung Kim Giáp Vệ', zoneName: 'Thiên Môn / Phù Không Tiên Đảo', isBoss: false, bonusAtk: 24, bonusHp: 135, lore: 'Thần binh mặc kim giáp trấn giữ cầu thang bạch ngọc Nam Thiên Môn, lạnh lùng chấp hành Thiên Quy khóa giới.' },
  { templateId: 'boss_thien_mon', name: 'Thiên Môn Kim Long Sứ', zoneName: 'Thiên Môn · Cổng Phi Thăng', isBoss: true, bonusAtk: 46, bonusHp: 290, lore: 'Thần long kim giáp canh gác cổng trời Cửu Thiên, kẻ muốn phi thăng buộc phải vượt qua long uy vạn trượng của nó.' },
  { templateId: 'boss_tu_tieu', name: 'Tử Tiêu Tinh Long', zoneName: 'Phù Không Tiên Đảo · Thượng Giới', isBoss: true, bonusAtk: 52, bonusHp: 330, lore: 'Chúa tể Phù Không Tiên Đảo chưởng khống Tử Tiêu Thần Lôi, kẻ đứng sau xiềng xích phong tỏa linh khí Hạ Giới ba ngàn năm.' },
];

// ==================== TỤ HỒN — TỨ LINH HỒN ẤN ====================
export interface SoulSealDef {
  id: 'thanh_long' | 'bach_ho' | 'chu_tuoc' | 'huyen_vu';
  name: string;
  title: string;
  color: string;
  atkPerLv: number;
  hpPerLv: number;
  defPerLv: number;
  critPerLv: number;
  baseCost: number;
  desc: string;
}

export const SOUL_SEALS: SoulSealDef[] = [
  {
    id: 'thanh_long',
    name: 'Thanh Long Hồn Ấn',
    title: 'Đông Phương Mộc Lôi',
    color: '#2dd4bf',
    atkPerLv: 9,
    hpPerLv: 42,
    defPerLv: 3,
    critPerLv: 0.005,
    baseCost: 35,
    desc: 'Hấp thu hồn khí Đông Hải Thanh Long, gia tăng toàn diện Công & Sinh Lực.',
  },
  {
    id: 'bach_ho',
    name: 'Bạch Hổ Sát Hồn',
    title: 'Tây Phương Canh Kim',
    color: '#facc15',
    atkPerLv: 14,
    hpPerLv: 18,
    defPerLv: 2,
    critPerLv: 0.008,
    baseCost: 40,
    desc: 'Ngưng tụ sát ý Bạch Hổ, chuyên tăng Công Kích & tỷ lệ Chí Mạng bạo phát.',
  },
  {
    id: 'chu_tuoc',
    name: 'Chu Tước Viêm Hồn',
    title: 'Nam Phương Ly Hỏa',
    color: '#fb7185',
    atkPerLv: 11,
    hpPerLv: 36,
    defPerLv: 2,
    critPerLv: 0.007,
    baseCost: 38,
    desc: 'Lửa Niết Bàn bất diệt cường hóa sát thương chiêu thức & hồi nguyên khí.',
  },
  {
    id: 'huyen_vu',
    name: 'Huyền Vũ Trấn Hồn',
    title: 'Bắc Phương Huyền Thủy',
    color: '#60a5fa',
    atkPerLv: 4,
    hpPerLv: 95,
    defPerLv: 8,
    critPerLv: 0.002,
    baseCost: 35,
    desc: 'Thần quy Bắc Hải gia trì hộ thể, tăng cực mạnh Sinh Lực & Phòng Thủ.',
  },
];

// ==================== TIÊN KHƯ — THÍ LUYỆN LEO THÁP (15 TẦNG) ====================
export interface TienKhuFloorDef {
  floor: number;
  guardianName: string;
  realmLabel: string;
  reqPower: number;
  rewardTuVi: number;
  rewardStone: number;
  rewardHonKhi: number;
  rewardOre: number;
}

export const TIEN_KHU_FLOORS: TienKhuFloorDef[] = [
  { floor: 1, guardianName: 'Tiên Khư Hộ Pháp · Mộc Khôi', realmLabel: 'Luyện Khí Tầng 3', reqPower: 380, rewardTuVi: 240, rewardStone: 95, rewardHonKhi: 45, rewardOre: 3 },
  { floor: 2, guardianName: 'Bích Hỏa Yêu Hồ', realmLabel: 'Luyện Khí Tầng 6', reqPower: 520, rewardTuVi: 360, rewardStone: 130, rewardHonKhi: 60, rewardOre: 4 },
  { floor: 3, guardianName: 'Thanh Sương Kiếm Khôi', realmLabel: 'Luyện Khí Viên Mãn', reqPower: 720, rewardTuVi: 520, rewardStone: 180, rewardHonKhi: 85, rewardOre: 5 },
  { floor: 4, guardianName: 'Trúc Cơ Cổ Tu Tàn Hồn', realmLabel: 'Trúc Cơ Sơ Kỳ', reqPower: 980, rewardTuVi: 760, rewardStone: 240, rewardHonKhi: 110, rewardOre: 6 },
  { floor: 5, guardianName: 'Thiên Lôi Trấn Tháp Thú', realmLabel: 'Trúc Cơ Hậu Kỳ', reqPower: 1300, rewardTuVi: 1150, rewardStone: 340, rewardHonKhi: 150, rewardOre: 8 },
  { floor: 6, guardianName: 'Xích Diễm Ma Tướng', realmLabel: 'Kim Đan Sơ Kỳ', reqPower: 1750, rewardTuVi: 1650, rewardStone: 460, rewardHonKhi: 200, rewardOre: 10 },
  { floor: 7, guardianName: 'Hàn Băng Huyền Nữ Ảnh', realmLabel: 'Kim Đan Trung Kỳ', reqPower: 2250, rewardTuVi: 2300, rewardStone: 580, rewardHonKhi: 260, rewardOre: 12 },
  { floor: 8, guardianName: 'Cửu U Hồn Vương', realmLabel: 'Kim Đan Viên Mãn', reqPower: 2900, rewardTuVi: 3100, rewardStone: 720, rewardHonKhi: 330, rewardOre: 14 },
  { floor: 9, guardianName: 'Nguyên Anh Kiếm Tôn', realmLabel: 'Nguyên Anh Sơ Kỳ', reqPower: 3650, rewardTuVi: 4200, rewardStone: 920, rewardHonKhi: 420, rewardOre: 18 },
  { floor: 10, guardianName: 'Thái Cổ Thanh Long Thánh Ảnh', realmLabel: 'Nguyên Anh Đỉnh Phong', reqPower: 4600, rewardTuVi: 5800, rewardStone: 1250, rewardHonKhi: 560, rewardOre: 24 },
  { floor: 11, guardianName: 'Hóa Thần Tinh Quân', realmLabel: 'Hóa Thần Sơ Kỳ', reqPower: 5800, rewardTuVi: 7600, rewardStone: 1550, rewardHonKhi: 700, rewardOre: 28 },
  { floor: 12, guardianName: 'Huyết Hải Ma Tổ Phân Thân', realmLabel: 'Luyện Hư Kỳ', reqPower: 7200, rewardTuVi: 9800, rewardStone: 1950, rewardHonKhi: 880, rewardOre: 32 },
  { floor: 13, guardianName: 'Thái Hư Đạo Tôn', realmLabel: 'Hợp Thể Kỳ', reqPower: 9000, rewardTuVi: 13000, rewardStone: 2500, rewardHonKhi: 1100, rewardOre: 38 },
  { floor: 14, guardianName: 'Cửu Tiêu Kim Tiên Sứ', realmLabel: 'Đại Thừa Kỳ', reqPower: 11200, rewardTuVi: 17500, rewardStone: 3200, rewardHonKhi: 1400, rewardOre: 45 },
  { floor: 15, guardianName: 'Hỗn Độn Thiên Đế Ý Chí', realmLabel: 'Đại La Kim Tiên', reqPower: 14000, rewardTuVi: 25000, rewardStone: 5000, rewardHonKhi: 2000, rewardOre: 60 },
];

// ==================== ƯU ĐÃI — ĐIỂM DANH 7 NGÀY & MỐC PHÚC LỢI ====================
export interface DailyRewardDef {
  day: number;
  title: string;
  stone: number;
  tuVi: number;
  linhKhoang: number;
  honKhi: number;
  linhLo: number;
  highlight?: boolean;
}

export const DAILY_REWARDS: DailyRewardDef[] = [
  { day: 1, title: 'Ngày 1 · Lễ Nhập Môn', stone: 180, tuVi: 220, linhKhoang: 6, honKhi: 50, linhLo: 2 },
  { day: 2, title: 'Ngày 2 · Linh Khoáng', stone: 240, tuVi: 340, linhKhoang: 12, honKhi: 80, linhLo: 3 },
  { day: 3, title: 'Ngày 3 · Tụ Hồn Lễ', stone: 320, tuVi: 480, linhKhoang: 14, honKhi: 140, linhLo: 4, highlight: true },
  { day: 4, title: 'Ngày 4 · Thanh Linh Lộ', stone: 380, tuVi: 620, linhKhoang: 16, honKhi: 160, linhLo: 6 },
  { day: 5, title: 'Ngày 5 · Cường Hóa Đại Lễ', stone: 460, tuVi: 820, linhKhoang: 24, honKhi: 210, linhLo: 6 },
  { day: 6, title: 'Ngày 6 · Lôi Kiếp Hộ Đạo', stone: 560, tuVi: 1100, linhKhoang: 28, honKhi: 280, linhLo: 8 },
  { day: 7, title: 'Ngày 7 · Đại Lễ Tiên Tôn', stone: 980, tuVi: 2200, linhKhoang: 45, honKhi: 500, linhLo: 12, highlight: true },
];

export interface MilestoneRewardDef {
  id: string;
  title: string;
  desc: string;
  reqPower?: number;
  reqRealm?: number;
  reqFloor?: number;
  stone: number;
  tuVi: number;
  skillPoints: number;
  honKhi: number;
}

export const MILESTONE_REWARDS: MilestoneRewardDef[] = [
  { id: 'ms_power_600', title: 'Sơ Thành Chiến Lực', desc: 'Đạt 600 Lực Chiến', reqPower: 600, stone: 200, tuVi: 300, skillPoints: 1, honKhi: 80 },
  { id: 'ms_power_1200', title: 'Tinh Anh Thanh Vân', desc: 'Đạt 1,200 Lực Chiến', reqPower: 1200, stone: 360, tuVi: 650, skillPoints: 2, honKhi: 150 },
  { id: 'ms_power_2500', title: 'Cường Giả Hạ Giới', desc: 'Đạt 2,500 Lực Chiến', reqPower: 2500, stone: 650, tuVi: 1400, skillPoints: 2, honKhi: 280 },
  { id: 'ms_power_4500', title: 'Bá Chủ Thượng Giới', desc: 'Đạt 4,500 Lực Chiến', reqPower: 4500, stone: 1300, tuVi: 3600, skillPoints: 4, honKhi: 600 },
  { id: 'ms_realm_2', title: 'Trúc Cơ Đắc Đạo', desc: 'Đột phá cảnh giới Trúc Cơ', reqRealm: 2, stone: 420, tuVi: 850, skillPoints: 2, honKhi: 180 },
  { id: 'ms_realm_3', title: 'Kim Đan Đại Đạo', desc: 'Ngưng tụ Kim Đan (Cảnh giới 3)', reqRealm: 3, stone: 880, tuVi: 2200, skillPoints: 3, honKhi: 360 },
  { id: 'ms_realm_4', title: 'Nguyên Anh Lão Tổ', desc: 'Phá đan thành Nguyên Anh (Cảnh giới 4)', reqRealm: 4, stone: 1500, tuVi: 4800, skillPoints: 4, honKhi: 650 },
  { id: 'ms_tower_3', title: 'Phá Tháp Tiên Khư', desc: 'Vượt Tầng 3 Tiên Khư Cổ Điện', reqFloor: 3, stone: 400, tuVi: 750, skillPoints: 1, honKhi: 200 },
  { id: 'ms_tower_8', title: 'Tiên Khư Chiến Thần', desc: 'Vượt Tầng 8 Tiên Khư Cổ Điện', reqFloor: 8, stone: 1200, tuVi: 3200, skillPoints: 3, honKhi: 550 },
];

// ==================== CHẾ TẠO LINH PHÙ ([K] -> TAB PHÙ) ====================
export interface TalismanRecipeDef {
  id: string;
  templateId: string;
  slotKey: 'Z' | 'X' | 'V';
  name: string;
  costStone: number;
  qty: number;
  color: string;
  desc: string;
}

export const TALISMAN_RECIPES: TalismanRecipeDef[] = [
  {
    id: 'craft_thunder',
    templateId: 'talisman_thunder',
    slotKey: 'Z',
    name: 'Lôi Công Phù ×5',
    costStone: 35,
    qty: 5,
    color: '#facc15',
    desc: 'Phím [Z]: Giáng thiên lôi 240% Công diện rộng quanh mục tiêu.',
  },
  {
    id: 'craft_shield',
    templateId: 'talisman_shield',
    slotKey: 'X',
    name: 'Hộ Mệnh Linh Phù ×5',
    costStone: 35,
    qty: 5,
    color: '#38bdf8',
    desc: 'Phím [X]: Tạo hộ thuẫn +50% Thủ trong 8s & hồi 22% Sinh Lực.',
  },
  {
    id: 'craft_blink',
    templateId: 'talisman_blink',
    slotKey: 'V',
    name: 'Tiểu Na Di Cổ Phù ×4',
    costStone: 45,
    qty: 4,
    color: '#c084fc',
    desc: 'Phím [V]: Tức thời na di 260px né kỹ năng đỏ Boss + 0.75s miễn thương!',
  },
];

// ==================== BÁCH KHOA TOÀN THƯ TU TIÊN ====================
export interface EncyclopediaSection {
  id: string;
  title: string;
  subtitle: string;
  accent: string;
  entries: Array<{ heading: string; body: string }>;
}

export const ENCYCLOPEDIA_SECTIONS: EncyclopediaSection[] = [
  {
    id: 'realms',
    title: '13 Đại Cảnh Giới & Độ Kiếp',
    subtitle: 'Từ Phàm Nhân đến Đại La Kim Tiên',
    accent: '#fde047',
    entries: [
      { heading: 'Hạ Giới (Phàm Nhân → Nguyên Anh)', body: 'Luyện Khí (10 tầng) → Trúc Cơ → Kim Đan → Nguyên Anh. Tích đủ 100% Tu Vi rồi bấm nút Độ Kiếp để đột phá và mở thêm Điểm Kỹ Năng.' },
      { heading: 'Trung & Thượng Giới (Hóa Thần → Đại La Kim Tiên)', body: 'Hóa Thần → Luyện Hư → Hợp Thể → Đại Thừa → Độ Kiếp → Địa Tiên → Thiên Tiên → Kim Tiên → Đại La Kim Tiên. Đạt Trúc Cơ trở lên có thể chinh phục Huyết Vụ Quan & Phù Không Tiên Đảo.' },
      { heading: 'Tiên Thiên Linh Căn & Khí Vận', body: 'Thiên Linh Căn / Dị Linh Căn tăng tốc độ tu luyện lên tới +55% Tu Vi và +10% Bạo Kích. Khí Vận tăng tỉ lệ rớt trang bị Thiên/Tiên phẩm và bảo rương câu cá.' },
    ],
  },
  {
    id: 'sects',
    title: 'Thập Đại Binh Khí (7 Chính · 3 Ma)',
    subtitle: 'Đổi tự do trong [K] & chuyển nóng bằng [F2]',
    accent: '#38bdf8',
    entries: [
      { heading: '7 Phái Chính Đạo (Thuận Thiên)', body: 'Kiếm Tu (Kim·Lôi / Tê Liệt), Đao Tu (Hỏa / Thiêu Đốt), Trượng Tu (Băng / Đóng Băng), Quyền Tu (Thổ / Vỡ Giáp), Cung Tu (Mộc / Mộc Độc), Phiến Tu (Phong / Hồi MP), Bút Tu (Mặc / Nổ Ấn).' },
      { heading: '3 Phái Ma Đạo (Nghịch Thiên)', body: 'Huyết Liêm (hiến tế HP bạo phát + Hút máu), Hồn Phiên (gom quái + Nhiếp Hồn), Độc Châm (Cổ Trùng nổ độc diện rộng).' },
      { heading: 'Song Bộ Vũ Khí [F2] & Thuần Thục', body: 'Trang bị cùng lúc 2 môn phái ở Bộ 1 và Bộ 2 rồi nhấn [F2] xoay chiêu tức thì. Mỗi lần tung chiêu tăng điểm Thuần Thục giúp tăng thêm sát thương.' },
    ],
  },
  {
    id: 'systems',
    title: 'Pháp Bảo · Linh Văn · Tụ Hồn · Động Phủ',
    subtitle: 'Các nguồn tăng Lực Chiến đột phá',
    accent: '#c084fc',
    entries: [
      { heading: '4 Bản Mệnh Pháp Bảo [O] & Phù Bảo [F]', body: 'Thiên Lôi Châu (AoE lôi), Huyền Quang Kính (x2 chiêu kế tiếp!), Thái Hư Kiếm Hoàn (xuyên giáp Boss), Hỗn Nguyên Hồ Lô (hồi 38% HP/MP + hộ thuẫn).' },
      { heading: '3 Khiếu Linh Văn & Công Pháp', body: 'Mỗi chiêu 1–6 có 3 Khiếu khảm Linh Văn (giảm hồi chiêu, +ST, hút máu, mở rộng phạm vi). Công Pháp chia Chủ Tu (100%) và Phụ Tu (50%).' },
      { heading: 'Tụ Hồn & Tiên Khư (15 Tầng)', body: 'Săn quái & leo tháp Tiên Khư nhận Hồn Khí để bồi dưỡng 4 Hồn Ấn Tứ Linh (Thanh Long, Bạch Hổ, Chu Tước, Huyền Vũ) tăng vĩnh viễn Công/HP/Thủ/CM.' },
      { heading: 'Động Phủ [I] & Cửu Văn Đan Vân', body: 'Trồng 4 loại Linh Thảo, tưới Thanh Linh Dịch thúc chín tức thì, luyện đan có tỉ lệ xuất hiện Cửu Văn Đan Vân ×1.6 Tu Vi.' },
    ],
  },
  {
    id: 'world',
    title: '15 Bản Đồ Cửu Châu · Hoán Bảo Đài · Boss 21:00',
    subtitle: '24 địa danh Hạ Giới & Thượng Giới',
    accent: '#2dd4bf',
    entries: [
      { heading: '11 Vùng Đất Hạ Giới & Phó Bản Tiên Khư', body: 'Thanh Vân Hoàng Thành, Lạc Hà Thôn, Vọng Nguyệt Trúc Hồ (câu cá), Kinh Cức Lâm, Tụ Linh Bí Cảnh (8 tầng hồi nhanh 3.6s), Hàn Băng Nguyên, Liệt Dương Sa Mạc, Hắc Vụ Trạch, Vạn Hồn Uyên, Huyết Vụ Quan (Tiên Ma Chiến Trường) và Địa Hỏa Ma Uyên.' },
      { heading: '3 Cõi Thượng Giới & Phó Bản 15 Tầng', body: 'Huyền Thiên Thành (cổ thành trên lưng Huyền Quy), Thiên Môn (cổng phi thăng Cửu Thiên), Phù Không Tiên Đảo và Tiên Khư Cổ Điện 15 tầng.' },
      { heading: 'Khai Khoáng, Cổ Bi & Hoán Bảo Đài [G]', body: 'Nhấp trực tiếp vào [Khoáng], Kiếm Ý Cổ Bi, Cảm Ứng Linh Đàn hoặc Bảo Thuyền trên bản đồ để tự động chạy tới thu thập cơ duyên; giao dịch tự do qua Hoán Bảo Đài [G] và săn Boss Thế Giới 21:00.' },
    ],
  },
  {
    id: 'story',
    title: 'Tiểu Thuyết 16 Chương & 10 Thiên Cơ Kỳ Ngộ [L]',
    subtitle: 'Thanh Vân Vấn Đạo Lục · Vấn Đạo Trạch Tâm',
    accent: '#f472b6',
    entries: [
      { heading: '5 Quyển · 16 Chương Tiểu Thuyết Chính Tuyến', body: 'Từ thiếu niên tán tu Lạc Hà chỉ có 1 chiêu nhập môn, trải qua Tam Cửu Lôi Kiếp Trúc Cơ, Cửu Chuyển Kim Đan, Vạn Hồn Bỉ Ngạn, Tiên Ma Đại Chiến đến Nhất Kiếm Khai Thiên Môn chứng đạo Thiên Hạ Đệ Nhất.' },
      { heading: 'Vấn Đạo Trạch Tâm (Chính · Bá · Tiêu Dao)', body: 'Mỗi chương đều có thi kệ khai chương, chính văn tiểu thuyết và lựa chọn đạo tâm phản ánh con đường tu hành riêng của mỗi đạo hữu.' },
      { heading: '10 Thiên Cơ Kỳ Ngộ Lục & 19 Danh Hiệu', body: 'Khám phá Lục Bình gốc đào, Đoạn Kiếm đáy hồ, Đan Linh mọc cánh, Thiên Thư bụng rồng, Dị Hỏa sa mạc, Thiên Nghịch Châu và Lão Kiếm Thần áo dê để mở danh hiệu tăng vĩnh viễn Công & HP!' },
    ],
  },
];
