import type { DebuffType, SectDef, SectId, SkillDef } from './types.js';

export const DEBUFF_META: Record<DebuffType, { label: string; short: string; color: string; desc: string }> = {
  te_liet: { label: 'Tê Liệt', short: 'Lôi', color: '#38bdf8', desc: 'Mỗi tầng tăng +5% sát thương gánh chịu.' },
  thieu_dot: { label: 'Thiêu Đốt', short: 'Hỏa', color: '#f97316', desc: 'Gây sát thương hỏa theo thời gian; Bạo Viêm kích nổ.' },
  han_bang: { label: 'Hàn Băng', short: 'Băng', color: '#67e8f9', desc: 'Làm chậm; đủ 3 tầng đóng băng mục tiêu.' },
  vo_giap: { label: 'Vỡ Giáp', short: 'Thổ', color: '#facc15', desc: 'Giảm 10% Phòng Thủ mỗi tầng cho toàn đội.' },
  moc_doc: { label: 'Mộc Độc', short: 'Mộc', color: '#4ade80', desc: 'Tăng +5% sát thương cung và lan khi hạ gục.' },
  phong_quyen: { label: 'Phong Quyển', short: 'Phong', color: '#5eead4', desc: 'Kéo gom yêu thú và khuếch tán nguyên tố.' },
  mac_an: { label: 'Mặc Ấn', short: 'Mặc', color: '#a78bfa', desc: 'Trói chân mục tiêu; kích nổ sát thương lớn khi đánh nối.' },
  xuat_huyet: { label: 'Xuất Huyết', short: 'Huyết', color: '#ef4444', desc: 'Chảy máu liên tục; đòn đánh hút sinh lực.' },
  nhiep_hon: { label: 'Nhiếp Hồn', short: 'Hồn', color: '#c084fc', desc: 'Suy yếu công kích địch và dẫn bạo âm hồn.' },
  co_trung: { label: 'Cổ Trùng', short: 'Độc', color: '#a3e635', desc: 'Đủ 5 tầng phát nổ sát thương chuẩn cực mạnh lên Boss.' },
};

export const SECTS: SectDef[] = [
  // ==================== 7 CHÍNH ĐẠO ====================
  {
    id: 'kiem',
    name: 'Kiếm Tu',
    sectTitle: 'Thanh Vân Kiếm Tông',
    weaponName: 'Kiếm',
    starterWeaponName: 'Mộc Kiếm',
    faction: 'chinh',
    element: 'kim_loi',
    elementLabel: 'Kim · Lôi',
    roleTag: 'Cận chiến toàn diện',
    rangeLabel: 'Cận chiến',
    difficulty: 'Dễ',
    recommended: true,
    unlockRealmIndex: 0,
    bonusHp: 45,
    bonusMp: 30,
    bonusAtk: 14,
    bonusDef: 10,
    bonusCrit: 0.08,
    attackRange: 72,
    passiveName: 'Kiếm Ý Lôi Minh',
    passiveDebuff: 'te_liet',
    passiveDesc: 'Mỗi tầng [Tê Liệt] khiến địch nhận thêm +5% sát thương; đòn thường hồi 4% Linh Lực.',
    accentColor: '#38bdf8',
    secondaryColor: '#fde047',
    pros: [
      'Sinh lực và Thủ cao, dễ làm quen cho tân thủ.',
      'Ra chiêu nhanh, có lướt xuyên và Mưa Kiếm quét quái sớm mượt mà.',
      'Vạn Kiếm Thiên Trận kích nổ toàn bộ tầng [Tê Liệt].',
    ],
    skills: [
      {
        id: 'kiem_0', slot: 0, name: 'Kiếm Chém', shortTag: 'Đòn thường',
        desc: 'Đòn chém linh kiếm liên hoàn, hồi 4% Linh Lực mỗi nhát trúng.',
        element: 'kim_loi', multiplier: 1.0, cooldownMs: 420, mpCost: 0, range: 76, radius: 52,
        castKind: 'melee_arc', mpRestorePct: 0.04, colorPrimary: '#38bdf8', colorSecondary: '#e0f2fe',
      },
      {
        id: 'kiem_1', slot: 1, name: 'Mưa Kiếm', shortTag: 'Vùng · AoE',
        desc: 'Triệu hồi 3 đợt mưa kiếm vàng công kích vùng mục tiêu (+1 tầng Tê Liệt).',
        element: 'kim_loi', multiplier: 1.5, cooldownMs: 2600, mpCost: 14, range: 170, radius: 88,
        castKind: 'aoe_rain', hits: 3, debuff: 'te_liet', debuffStacks: 1, colorPrimary: '#facc15', colorSecondary: '#38bdf8',
      },
      {
        id: 'kiem_2', slot: 2, name: 'Xuyên Vân Kiếm', shortTag: 'Đột kích',
        desc: 'Lướt xuyên 135px cắt mọi yêu thú trên đường; Kiếm Ấn cắt thêm một nhát sau 0.6s (+2 Tê).',
        element: 'kim_loi', multiplier: 1.75, cooldownMs: 3400, mpCost: 18, range: 155, radius: 58,
        castKind: 'dash_strike', delayedCutMs: 600, debuff: 'te_liet', debuffStacks: 2, colorPrimary: '#38bdf8', colorSecondary: '#fef08a',
      },
      {
        id: 'kiem_3', slot: 3, name: 'Kiếm Khí Trảm', shortTag: 'Tầm xa',
        desc: 'Phóng 3 luồng kiếm khí bán nguyệt tầm xa xuyên thủng yêu thú.',
        element: 'kim_loi', multiplier: 1.5, cooldownMs: 2400, mpCost: 15, range: 220, radius: 46,
        castKind: 'multi_proj', hits: 3, debuff: 'te_liet', debuffStacks: 1, colorPrimary: '#67e8f9', colorSecondary: '#38bdf8',
      },
      {
        id: 'kiem_4', slot: 4, name: 'Lục Kiếm Hộ Thân', shortTag: 'Hồi phục · Buff',
        desc: 'Lục thanh phi kiếm hộ thể: tăng 25% Công trong 7s và hồi ngay 18% Sinh Lực.',
        element: 'kim_loi', multiplier: 1.2, cooldownMs: 6500, mpCost: 22, range: 95, radius: 95,
        castKind: 'self_buff', healPct: 0.18, atkBuffPct: 0.25, buffDurationMs: 7000, colorPrimary: '#fde047', colorSecondary: '#38bdf8',
      },
      {
        id: 'kiem_5', slot: 5, name: 'Thái Cực Lôi Quang', shortTag: 'Xuyên tuyến',
        desc: 'Phóng chùm kiếm quang lôi đình khổng lồ xuyên thẳng toàn tuyến.',
        element: 'kim_loi', multiplier: 2.45, cooldownMs: 5000, mpCost: 26, range: 250, radius: 56,
        castKind: 'line_beam', debuff: 'te_liet', debuffStacks: 2, colorPrimary: '#60a5fa', colorSecondary: '#fef08a',
      },
      {
        id: 'kiem_6', slot: 6, name: 'Vạn Kiếm Thiên Trận', shortTag: 'Tuyệt kỹ',
        desc: 'Triệu hồi vạn kiếm lôi trận bao phủ khu vực, kích nổ toàn bộ tầng [Tê Liệt].',
        element: 'kim_loi', multiplier: 3.1, cooldownMs: 9000, mpCost: 34, range: 200, radius: 135,
        castKind: 'ultimate', detonateDebuff: 'te_liet', detonateBonusPerStack: 0.22, colorPrimary: '#38bdf8', colorSecondary: '#facc15',
      },
    ],
  },
  {
    id: 'dao',
    name: 'Đao Khách',
    sectTitle: 'Liệt Viêm Bá Đao Môn',
    weaponName: 'Đao',
    starterWeaponName: 'Sài Đao',
    faction: 'chinh',
    element: 'hoa',
    elementLabel: 'Hỏa',
    roleTag: 'Bạo phát quét quái',
    rangeLabel: 'Cận chiến',
    difficulty: 'Dễ',
    recommended: true,
    unlockRealmIndex: 0,
    bonusHp: 35,
    bonusMp: 20,
    bonusAtk: 18,
    bonusDef: 8,
    bonusCrit: 0.12,
    attackRange: 76,
    passiveName: 'Liệt Diễm Bá Ý',
    passiveDebuff: 'thieu_dot',
    passiveDesc: 'Tích tầng [Thiêu Đốt] đốt máu liên tục; Bạo Viêm Trảm kích nổ tăng +25% ST mỗi tầng.',
    accentColor: '#f97316',
    secondaryColor: '#fde047',
    pros: [
      'Sát thương bạo phát cực mạnh với tỉ lệ Chí Mạng cao.',
      'Hoành Tảo 360° quét bãi quái Tụ Linh Bí Cảnh cực nhanh.',
      'Cuồng Nộ Hỏa Thân vừa hồi máu vừa tăng sát thương.',
    ],
    skills: [
      {
        id: 'dao_0', slot: 0, name: 'Bá Đao Trảm', shortTag: 'Đòn thường',
        desc: 'Vung đại đao lửa chém rộng trước mặt, hồi 3% Linh Lực.',
        element: 'hoa', multiplier: 1.06, cooldownMs: 460, mpCost: 0, range: 78, radius: 58,
        castKind: 'melee_arc', mpRestorePct: 0.03, colorPrimary: '#f97316', colorSecondary: '#fef08a',
      },
      {
        id: 'dao_1', slot: 1, name: 'Hoành Tảo Thiên Quân', shortTag: 'Quét 360°',
        desc: 'Xoay đao rực lửa quét tròn 360° quanh thân (+2 tầng Thiêu Đốt).',
        element: 'hoa', multiplier: 1.5, cooldownMs: 2200, mpCost: 12, range: 95, radius: 98,
        castKind: 'melee_arc', debuff: 'thieu_dot', debuffStacks: 2, colorPrimary: '#fb923c', colorSecondary: '#ef4444',
      },
      {
        id: 'dao_2', slot: 2, name: 'Bạo Viêm Trảm', shortTag: 'Kích nổ',
        desc: 'Cột lửa bùng nổ kích hoạt toàn bộ tầng [Thiêu Đốt] (+25% mỗi tầng).',
        element: 'hoa', multiplier: 1.9, cooldownMs: 3500, mpCost: 18, range: 135, radius: 85,
        castKind: 'aoe_rain', detonateDebuff: 'thieu_dot', detonateBonusPerStack: 0.25, colorPrimary: '#ef4444', colorSecondary: '#facc15',
      },
      {
        id: 'dao_3', slot: 3, name: 'Liệt Hỏa Đột Kích', shortTag: 'Lướt lửa',
        desc: 'Lướt rực lửa lao tới chém phá đội hình yêu thú (+1 Thiêu Đốt).',
        element: 'hoa', multiplier: 1.55, cooldownMs: 3200, mpCost: 14, range: 155, radius: 60,
        castKind: 'dash_strike', debuff: 'thieu_dot', debuffStacks: 1, colorPrimary: '#f97316', colorSecondary: '#fde047',
      },
      {
        id: 'dao_4', slot: 4, name: 'Cuồng Nộ Hỏa Thân', shortTag: 'Cuồng nộ',
        desc: 'Bộc phát hỏa khí: hồi 20% Sinh Lực và tăng 30% Công trong 7s.',
        element: 'hoa', multiplier: 1.1, cooldownMs: 7000, mpCost: 20, range: 90, radius: 90,
        castKind: 'self_buff', healPct: 0.2, atkBuffPct: 0.3, buffDurationMs: 7000, colorPrimary: '#ef4444', colorSecondary: '#f97316',
      },
      {
        id: 'dao_5', slot: 5, name: 'Lưu Tinh Giáng Thế', shortTag: 'Thiên thạch',
        desc: 'Giáng thiên thạch hỏa diễm đập nát khu vực mục tiêu (+2 Thiêu Đốt).',
        element: 'hoa', multiplier: 2.55, cooldownMs: 5200, mpCost: 26, range: 195, radius: 105,
        castKind: 'aoe_rain', debuff: 'thieu_dot', debuffStacks: 2, colorPrimary: '#f97316', colorSecondary: '#fef08a',
      },
      {
        id: 'dao_6', slot: 6, name: 'Hỏa Ngục Phần Địa', shortTag: 'Tuyệt kỹ',
        desc: 'Biến chiến trường thành biển lửa địa ngục, thiêu rụi mọi kẻ thù.',
        element: 'hoa', multiplier: 3.3, cooldownMs: 9500, mpCost: 35, range: 200, radius: 145,
        castKind: 'ultimate', detonateDebuff: 'thieu_dot', detonateBonusPerStack: 0.25, colorPrimary: '#dc2626', colorSecondary: '#facc15',
      },
    ],
  },
  {
    id: 'truong',
    name: 'Pháp Trượng',
    sectTitle: 'Huyền Thủy Cung',
    weaponName: 'Pháp Trượng',
    starterWeaponName: 'Trúc Trượng',
    faction: 'chinh',
    element: 'thuy_bang',
    elementLabel: 'Thủy · Băng',
    roleTag: 'Pháp sư khống chế',
    rangeLabel: 'Tầm xa',
    difficulty: 'Trung bình',
    unlockRealmIndex: 0,
    bonusHp: 20,
    bonusMp: 80,
    bonusAtk: 16,
    bonusDef: 6,
    bonusCrit: 0.09,
    attackRange: 175,
    passiveName: 'Huyền Băng Ngưng Kết',
    passiveDebuff: 'han_bang',
    passiveDesc: 'Tích 3 tầng [Hàn Băng] lập tức đóng băng cứng mục tiêu; Linh Lực dồi dào.',
    accentColor: '#67e8f9',
    secondaryColor: '#3b82f6',
    pros: [
      'Khống chế đóng băng và xoáy nước gom quái cực kỳ an toàn.',
      'Linh Tuyền Hồi Lưu hồi tới 30% Sinh Lực tức thì.',
      'Thương Hải Nhất Chỉ tầm cực xa xuyên tuyến.',
    ],
    skills: [
      {
        id: 'truong_0', slot: 0, name: 'Hàn Thủy Cầu', shortTag: 'Đòn thường',
        desc: 'Phóng linh cầu hàn thủy tầm xa, hồi 5% Linh Lực.',
        element: 'thuy_bang', multiplier: 0.98, cooldownMs: 440, mpCost: 0, range: 185, radius: 34,
        castKind: 'multi_proj', hits: 1, mpRestorePct: 0.05, colorPrimary: '#67e8f9', colorSecondary: '#3b82f6',
      },
      {
        id: 'truong_1', slot: 1, name: 'Băng Tinh Châm', shortTag: '5 mũi băng',
        desc: 'Phóng 5 mũi băng tinh truy kích mục tiêu (+1 Hàn Băng).',
        element: 'thuy_bang', multiplier: 1.45, cooldownMs: 2000, mpCost: 14, range: 215, radius: 42,
        castKind: 'multi_proj', hits: 5, debuff: 'han_bang', debuffStacks: 1, colorPrimary: '#67e8f9', colorSecondary: '#e0f2fe',
      },
      {
        id: 'truong_2', slot: 2, name: 'Băng Phong Vạn Lý', shortTag: 'Đóng băng',
        desc: 'Khai triển băng tinh đóng băng yêu thú trong vùng 2.4 giây (+2 Hàn Băng).',
        element: 'thuy_bang', multiplier: 1.65, cooldownMs: 4200, mpCost: 20, range: 185, radius: 100,
        castKind: 'aoe_rain', freezeMs: 2400, debuff: 'han_bang', debuffStacks: 2, colorPrimary: '#38bdf8', colorSecondary: '#ffffff',
      },
      {
        id: 'truong_3', slot: 3, name: 'Lưu Thủy Xoáy', shortTag: 'Gom quái',
        desc: 'Tạo xoáy nước lớn hút toàn bộ yêu thú về tâm xoáy (+1 Hàn Băng).',
        element: 'thuy_bang', multiplier: 1.6, cooldownMs: 3600, mpCost: 18, range: 190, radius: 115,
        castKind: 'pull_vortex', pullTarget: true, debuff: 'han_bang', debuffStacks: 1, colorPrimary: '#3b82f6', colorSecondary: '#67e8f9',
      },
      {
        id: 'truong_4', slot: 4, name: 'Linh Tuyền Hồi Lưu', shortTag: 'Đại hồi phục',
        desc: 'Suối tiên gột rửa hồi ngay 30% Sinh Lực và tăng Thủ trong 6s.',
        element: 'thuy_bang', multiplier: 1.0, cooldownMs: 6500, mpCost: 24, range: 95, radius: 95,
        castKind: 'self_buff', healPct: 0.3, defBuffPct: 0.25, buffDurationMs: 6000, colorPrimary: '#2dd4bf', colorSecondary: '#67e8f9',
      },
      {
        id: 'truong_5', slot: 5, name: 'Thương Hải Nhất Chỉ', shortTag: 'Pháo băng',
        desc: 'Chùm hàn quang xuyên suốt bản đồ, gây sát thương băng cực lớn.',
        element: 'thuy_bang', multiplier: 2.65, cooldownMs: 5000, mpCost: 28, range: 280, radius: 56,
        castKind: 'line_beam', debuff: 'han_bang', debuffStacks: 2, colorPrimary: '#2563eb', colorSecondary: '#a5f3fc',
      },
      {
        id: 'truong_6', slot: 6, name: 'Cực Bắc Huyền Quang', shortTag: 'Tuyệt kỹ',
        desc: 'Gọi bão tuyết Cực Bắc đóng băng và phá hủy mọi mục tiêu trong vùng.',
        element: 'thuy_bang', multiplier: 3.15, cooldownMs: 9000, mpCost: 38, range: 210, radius: 145,
        castKind: 'ultimate', freezeMs: 2200, detonateDebuff: 'han_bang', detonateBonusPerStack: 0.2, colorPrimary: '#67e8f9', colorSecondary: '#1d4ed8',
      },
    ],
  },
  {
    id: 'quyen',
    name: 'Quyền Tông',
    sectTitle: 'Kim Cang Thạch Môn',
    weaponName: 'Quyền Sáo',
    starterWeaponName: 'Bố Quyền Sáo',
    faction: 'chinh',
    element: 'tho',
    elementLabel: 'Thổ',
    roleTag: 'Đấu sĩ phá giáp',
    rangeLabel: 'Cận chiến',
    difficulty: 'Trung bình',
    unlockRealmIndex: 0,
    bonusHp: 55,
    bonusMp: 20,
    bonusAtk: 15,
    bonusDef: 16,
    bonusCrit: 0.12,
    attackRange: 66,
    passiveName: 'Kim Cang Phá Giáp',
    passiveDebuff: 'vo_giap',
    passiveDesc: 'Mỗi tầng [Vỡ Giáp] giảm 10% Phòng Thủ địch, khuếch đại sát thương cả tổ đội.',
    accentColor: '#eab308',
    secondaryColor: '#f59e0b',
    pros: [
      'Chống chịu trâu nhất trong Thập Đại Binh Khí.',
      'Phá giáp [Vỡ Giáp] cực giá trị khi săn Boss cùng đồng đạo.',
      'Kim Chung Hộ Thể tăng mạnh Phòng Thủ và hồi 25% HP.',
    ],
    skills: [
      {
        id: 'quyen_0', slot: 0, name: 'Kim Cang Quyền', shortTag: 'Đòn thường',
        desc: 'Liên hoàn quyền kình vững chắc, hồi 4% Linh Lực.',
        element: 'tho', multiplier: 1.04, cooldownMs: 410, mpCost: 0, range: 68, radius: 48,
        castKind: 'melee_arc', mpRestorePct: 0.04, colorPrimary: '#eab308', colorSecondary: '#fef08a',
      },
      {
        id: 'quyen_1', slot: 1, name: 'Loạn Thạch Kích', shortTag: 'Phá giáp',
        desc: 'Song quyền đập tan phòng ngự mục tiêu (+2 tầng Vỡ Giáp).',
        element: 'tho', multiplier: 1.5, cooldownMs: 2200, mpCost: 12, range: 78, radius: 66,
        castKind: 'melee_arc', hits: 2, debuff: 'vo_giap', debuffStacks: 2, colorPrimary: '#f59e0b', colorSecondary: '#fef08a',
      },
      {
        id: 'quyen_2', slot: 2, name: 'Địa Chấn Bát Phương', shortTag: 'Chấn động',
        desc: 'Đấm mạnh xuống mặt đất làm chấn động hất tung yêu thú xung quanh.',
        element: 'tho', multiplier: 1.8, cooldownMs: 3400, mpCost: 18, range: 105, radius: 112,
        castKind: 'aoe_rain', rootMs: 1400, debuff: 'vo_giap', debuffStacks: 2, colorPrimary: '#d97706', colorSecondary: '#fde047',
      },
      {
        id: 'quyen_3', slot: 3, name: 'Băng Sơn Đột', shortTag: 'Húc vai',
        desc: 'Xung phong tốc độ cao đâm sầm vào đội hình địch (+1 Vỡ Giáp).',
        element: 'tho', multiplier: 1.6, cooldownMs: 3000, mpCost: 14, range: 150, radius: 62,
        castKind: 'dash_strike', debuff: 'vo_giap', debuffStacks: 1, colorPrimary: '#eab308', colorSecondary: '#ffffff',
      },
      {
        id: 'quyen_4', slot: 4, name: 'Kim Chung Hộ Thể', shortTag: 'Chuông vàng',
        desc: 'Hóa chuông vàng hộ thân: hồi 25% Sinh Lực và +40% Phòng Thủ trong 7s.',
        element: 'tho', multiplier: 1.0, cooldownMs: 6500, mpCost: 20, range: 95, radius: 95,
        castKind: 'self_buff', healPct: 0.25, defBuffPct: 0.4, buffDurationMs: 7000, colorPrimary: '#facc15', colorSecondary: '#fbbf24',
      },
      {
        id: 'quyen_5', slot: 5, name: 'Cách Sơn Thấu Kình', shortTag: 'Sóng kình',
        desc: 'Tung nội kình xuyên sơn chấn vỡ mọi mục tiêu trên đường thẳng.',
        element: 'tho', multiplier: 2.5, cooldownMs: 4800, mpCost: 24, range: 230, radius: 58,
        castKind: 'line_beam', debuff: 'vo_giap', debuffStacks: 2, colorPrimary: '#f59e0b', colorSecondary: '#fef3c7',
      },
      {
        id: 'quyen_6', slot: 6, name: 'Bạt Sơn Cái Thế', shortTag: 'Tuyệt kỹ',
        desc: 'Triệu hồi uy thế sơn nhạc nghiền nát đại địa, kích nổ [Vỡ Giáp].',
        element: 'tho', multiplier: 3.25, cooldownMs: 9000, mpCost: 34, range: 175, radius: 145,
        castKind: 'ultimate', detonateDebuff: 'vo_giap', detonateBonusPerStack: 0.22, colorPrimary: '#eab308', colorSecondary: '#ef4444',
      },
    ],
  },
  {
    id: 'cung',
    name: 'Linh Cung',
    sectTitle: 'Vạn Mộc Tiễn Các',
    weaponName: 'Cung',
    starterWeaponName: 'Trúc Cung',
    faction: 'chinh',
    element: 'moc',
    elementLabel: 'Mộc',
    roleTag: 'Xạ thủ thả diều',
    rangeLabel: 'Tầm xa',
    difficulty: 'Dễ',
    recommended: true,
    unlockRealmIndex: 0,
    bonusHp: 15,
    bonusMp: 30,
    bonusAtk: 17,
    bonusDef: 5,
    bonusCrit: 0.15,
    attackRange: 205,
    passiveName: 'Mộc Độc Xuyên Tâm',
    passiveDebuff: 'moc_doc',
    passiveDesc: 'Tích [Mộc Độc] tăng +5% sát thương cung mỗi tầng; tiêu diệt mục tiêu lan độc xung quanh.',
    accentColor: '#4ade80',
    secondaryColor: '#a3e635',
    pros: [
      'Tầm bắn xa nhất (205px) kết hợp tỉ lệ Chí Mạng khởi đầu 15%.',
      'Hoa Vũ Tán Tiễn bắn quạt rộng quét quái siêu nhanh.',
      'Đằng Mạn Triền Nhiễu trói chân giữ khoảng cách an toàn.',
    ],
    skills: [
      {
        id: 'cung_0', slot: 0, name: 'Thanh Mộc Tiễn', shortTag: 'Đòn thường',
        desc: 'Bắn linh tiễn tầm xa tốc độ cao, hồi 4% Linh Lực.',
        element: 'moc', multiplier: 1.0, cooldownMs: 390, mpCost: 0, range: 215, radius: 32,
        castKind: 'multi_proj', hits: 1, mpRestorePct: 0.04, colorPrimary: '#4ade80', colorSecondary: '#dcfce7',
      },
      {
        id: 'cung_1', slot: 1, name: 'Phong Diệp Tiễn', shortTag: 'Xuyên 3 địch',
        desc: 'Mũi tên lá phong tốc độ cực nhanh xuyên 3 yêu thú (+2 Mộc Độc).',
        element: 'moc', multiplier: 1.4, cooldownMs: 1600, mpCost: 10, range: 240, radius: 38,
        castKind: 'line_beam', debuff: 'moc_doc', debuffStacks: 2, colorPrimary: '#4ade80', colorSecondary: '#bef264',
      },
      {
        id: 'cung_2', slot: 2, name: 'Hoa Vũ Tán Tiễn', shortTag: 'Bắn quạt',
        desc: 'Bắn quạt rộng 7 mũi tên linh mộc bao phủ toàn bộ phía trước (+1 Độc).',
        element: 'moc', multiplier: 1.65, cooldownMs: 2800, mpCost: 16, range: 220, radius: 72,
        castKind: 'multi_proj', hits: 7, debuff: 'moc_doc', debuffStacks: 1, colorPrimary: '#22c55e', colorSecondary: '#f472b6',
      },
      {
        id: 'cung_3', slot: 3, name: 'Đằng Mạn Triền Nhiễu', shortTag: 'Trói chân',
        desc: 'Bẫy dây leo ngọc bích trói chân yêu thú trong 2.0 giây (+2 Mộc Độc).',
        element: 'moc', multiplier: 1.5, cooldownMs: 4000, mpCost: 18, range: 205, radius: 95,
        castKind: 'root_trap', rootMs: 2000, debuff: 'moc_doc', debuffStacks: 2, colorPrimary: '#16a34a', colorSecondary: '#86efac',
      },
      {
        id: 'cung_4', slot: 4, name: 'Thanh Phong Linh Ưng', shortTag: 'Tăng tốc · Hồi',
        desc: 'Triệu linh ưng hộ giá: +25% Công, +25% tốc chạy trong 6s và hồi 16% HP.',
        element: 'moc', multiplier: 1.2, cooldownMs: 6000, mpCost: 20, range: 90, radius: 90,
        castKind: 'self_buff', healPct: 0.16, atkBuffPct: 0.25, speedBuffPct: 0.25, buffDurationMs: 6000, colorPrimary: '#4ade80', colorSecondary: '#fef08a',
      },
      {
        id: 'cung_5', slot: 5, name: 'Xuyên Vân Thần Tiễn', shortTag: 'Thần tiễn',
        desc: 'Kéo cung tụ lực bắn ra mũi thần tiễn khổng lồ xuyên thấu bầu trời.',
        element: 'moc', multiplier: 2.6, cooldownMs: 4500, mpCost: 24, range: 290, radius: 48,
        castKind: 'line_beam', debuff: 'moc_doc', debuffStacks: 2, colorPrimary: '#a3e635', colorSecondary: '#ffffff',
      },
      {
        id: 'cung_6', slot: 6, name: 'Vạn Tiễn Diệt Vong', shortTag: 'Tuyệt kỹ',
        desc: 'Mưa vạn tiễn cùng thần tiễn trung tâm kích nổ toàn bộ tầng [Mộc Độc].',
        element: 'moc', multiplier: 3.15, cooldownMs: 8800, mpCost: 34, range: 230, radius: 145,
        castKind: 'ultimate', detonateDebuff: 'moc_doc', detonateBonusPerStack: 0.22, colorPrimary: '#22c55e', colorSecondary: '#fef08a',
      },
    ],
  },
  {
    id: 'phien',
    name: 'Linh Phiến',
    sectTitle: 'Tiêu Dao Phong Cốc',
    weaponName: 'Quạt',
    starterWeaponName: 'Thanh Trúc Phiên',
    faction: 'chinh',
    element: 'phong',
    elementLabel: 'Phong',
    roleTag: 'Cơ động · Hồi Linh lực',
    rangeLabel: 'Tầm trung',
    difficulty: 'Trung bình',
    unlockRealmIndex: 0,
    bonusHp: 25,
    bonusMp: 50,
    bonusAtk: 15,
    bonusDef: 8,
    bonusCrit: 0.11,
    attackRange: 155,
    passiveName: 'Tiêu Dao Phong Quyển',
    passiveDebuff: 'phong_quyen',
    passiveDesc: 'Tạo [Phong Quyển] gom yêu thú và khuếch tán trạng thái nguyên tố.',
    accentColor: '#2dd4bf',
    secondaryColor: '#f472b6',
    pros: [
      'Cực kỳ cơ động với Phiêu Hoa Bộ và Phong Hoa Chúc Phúc.',
      'Phong Nhãn Tụ Hồn hút quái gọn vào một điểm.',
      'Hồi phục mạnh 28% HP kèm tăng tốc độ di chuyển.',
    ],
    skills: [
      {
        id: 'phien_0', slot: 0, name: 'Thanh Phong Phiến', shortTag: 'Đòn thường',
        desc: 'Phẩy quạt tung cánh hoa phong nhận tầm trung, hồi 5% Linh Lực.',
        element: 'phong', multiplier: 0.99, cooldownMs: 420, mpCost: 0, range: 165, radius: 42,
        castKind: 'multi_proj', hits: 1, mpRestorePct: 0.05, colorPrimary: '#2dd4bf', colorSecondary: '#f9a8d4',
      },
      {
        id: 'phien_1', slot: 1, name: 'Lạc Hoa Phong Nhận', shortTag: '3 phong nhận',
        desc: 'Phóng 3 lưỡi phong nhận hoa đào cắt ngang chiến trường (+1 Phong Quyển).',
        element: 'phong', multiplier: 1.45, cooldownMs: 2000, mpCost: 12, range: 195, radius: 44,
        castKind: 'multi_proj', hits: 3, debuff: 'phong_quyen', debuffStacks: 1, colorPrimary: '#5eead4', colorSecondary: '#f472b6',
      },
      {
        id: 'phien_2', slot: 2, name: 'Phong Nhãn Tụ Hồn', shortTag: 'Mắt bão hút',
        desc: 'Tạo mắt bão kéo gom toàn bộ yêu thú vào tâm điểm (+2 Phong Quyển).',
        element: 'phong', multiplier: 1.65, cooldownMs: 3800, mpCost: 18, range: 185, radius: 120,
        castKind: 'pull_vortex', pullTarget: true, debuff: 'phong_quyen', debuffStacks: 2, colorPrimary: '#2dd4bf', colorSecondary: '#ccfbf1',
      },
      {
        id: 'phien_3', slot: 3, name: 'Phiêu Hoa Bộ', shortTag: 'Lướt hoa',
        desc: 'Thân pháp phiêu dật lướt xuyên qua kẻ thù để lại vệt hoa đào gây sát thương.',
        element: 'phong', multiplier: 1.35, cooldownMs: 2800, mpCost: 12, range: 160, radius: 56,
        castKind: 'dash_strike', debuff: 'phong_quyen', debuffStacks: 1, colorPrimary: '#f472b6', colorSecondary: '#2dd4bf',
      },
      {
        id: 'phien_4', slot: 4, name: 'Phong Hoa Chúc Phúc', shortTag: 'Hồi · Tăng tốc',
        desc: 'Gió xuân vây quanh hồi 28% Sinh Lực và tăng 30% tốc chạy trong 6s.',
        element: 'phong', multiplier: 1.0, cooldownMs: 6000, mpCost: 22, range: 95, radius: 95,
        castKind: 'self_buff', healPct: 0.28, speedBuffPct: 0.3, buffDurationMs: 6000, colorPrimary: '#5eead4', colorSecondary: '#fbcfe8',
      },
      {
        id: 'phien_5', slot: 5, name: 'Cửu Thiên Cuồng Phong', shortTag: 'Lốc xoáy',
        desc: 'Triệu hồi đại cuồng phong quét sạch mọi yêu thú trên đường thẳng.',
        element: 'phong', multiplier: 2.35, cooldownMs: 4800, mpCost: 24, range: 245, radius: 64,
        castKind: 'line_beam', debuff: 'phong_quyen', debuffStacks: 2, colorPrimary: '#14b8a6', colorSecondary: '#fef08a',
      },
      {
        id: 'phien_6', slot: 6, name: 'Khổng Tước Khai Bình', shortTag: 'Tuyệt kỹ',
        desc: 'Mở quạt khổng tước bùng nổ vạn tia linh quang tuyệt mỹ khắp chiến trường.',
        element: 'phong', multiplier: 3.2, cooldownMs: 9000, mpCost: 34, range: 205, radius: 145,
        castKind: 'ultimate', detonateDebuff: 'phong_quyen', detonateBonusPerStack: 0.2, colorPrimary: '#2dd4bf', colorSecondary: '#f472b6',
      },
    ],
  },
  {
    id: 'but',
    name: 'Thư Họa Bút',
    sectTitle: 'Vạn Quyển Mặc Gia',
    weaponName: 'Bút',
    starterWeaponName: 'Dương Hào Bút',
    faction: 'chinh',
    element: 'mac',
    elementLabel: 'Mặc · Ngũ Hành',
    roleTag: 'Khắc ấn · Nổ ngũ hành',
    rangeLabel: 'Tầm trung',
    difficulty: 'Cao',
    unlockRealmIndex: 0,
    bonusHp: 20,
    bonusMp: 55,
    bonusAtk: 16,
    bonusDef: 7,
    bonusCrit: 0.12,
    attackRange: 165,
    passiveName: 'Mặc Ấn Liên Nét',
    passiveDebuff: 'mac_an',
    passiveDesc: 'Khắc [Mặc Ấn] trói chân mục tiêu; ra chiêu nối hoặc đổi vũ khí [F2] kích nổ mực ấn.',
    accentColor: '#a78bfa',
    secondaryColor: '#f8fafc',
    pros: [
      'Tuyệt kỹ Thiên Lý Giang Sơn uy lực cao nhất khối Chính Đạo (335%).',
      'Không Cốc U Lan hồi đồng thời 24% Sinh Lực lẫn Linh Lực.',
      'Phối hợp cực mạnh khi đổi vũ khí [F2].',
    ],
    skills: [
      {
        id: 'but_0', slot: 0, name: 'Điểm Mặc Phất', shortTag: 'Đòn thường',
        desc: 'Vẩy nét mực sắc như đao khí, hồi 5% Linh Lực.',
        element: 'mac', multiplier: 1.0, cooldownMs: 420, mpCost: 0, range: 170, radius: 38,
        castKind: 'multi_proj', hits: 1, mpRestorePct: 0.05, colorPrimary: '#a78bfa', colorSecondary: '#f8fafc',
      },
      {
        id: 'but_1', slot: 1, name: 'Nhập Mộc Tam Phân', shortTag: 'Nét bút xuyên',
        desc: 'Vẽ nét bút sắc bén xuyên thấu mục tiêu, khắc 1 tầng [Mặc Ấn].',
        element: 'mac', multiplier: 1.5, cooldownMs: 1900, mpCost: 12, range: 200, radius: 42,
        castKind: 'line_beam', debuff: 'mac_an', debuffStacks: 1, colorPrimary: '#c4b5fd', colorSecondary: '#1e1b4b',
      },
      {
        id: 'but_2', slot: 2, name: 'Băng Lãng Lôi Bôn', shortTag: 'Song hệ',
        desc: 'Thư pháp song hệ Băng–Lôi làm tê liệt và khống chế vùng mục tiêu (+2 Mặc Ấn).',
        element: 'mac', multiplier: 1.8, cooldownMs: 3400, mpCost: 18, range: 185, radius: 95,
        castKind: 'aoe_rain', rootMs: 1500, debuff: 'mac_an', debuffStacks: 2, colorPrimary: '#818cf8', colorSecondary: '#67e8f9',
      },
      {
        id: 'but_3', slot: 3, name: 'Bút Tẩu Long Xà', shortTag: 'Mặc long',
        desc: 'Phóng rồng mực cuộn trào xuyên tuyến và kích nổ [Mặc Ấn].',
        element: 'mac', multiplier: 1.95, cooldownMs: 3200, mpCost: 18, range: 230, radius: 52,
        castKind: 'line_beam', detonateDebuff: 'mac_an', detonateBonusPerStack: 0.2, colorPrimary: '#a855f7', colorSecondary: '#e2e8f0',
      },
      {
        id: 'but_4', slot: 4, name: 'Không Cốc U Lan', shortTag: 'Hồi HP + MP',
        desc: 'Họa lan hương thanh u hồi ngay 24% Sinh Lực và 24% Linh Lực.',
        element: 'mac', multiplier: 1.0, cooldownMs: 6200, mpCost: 20, range: 95, radius: 95,
        castKind: 'self_buff', healPct: 0.24, mpRestorePct: 0.24, buffDurationMs: 5000, colorPrimary: '#c084fc', colorSecondary: '#5eead4',
      },
      {
        id: 'but_5', slot: 5, name: 'Hàn Mai Ngạo Tuyết', shortTag: 'Họa trận',
        desc: 'Tranh mai đỏ trong tuyết bung nở phát nổ diện rộng (+2 Mặc Ấn).',
        element: 'mac', multiplier: 2.4, cooldownMs: 4800, mpCost: 24, range: 195, radius: 112,
        castKind: 'aoe_rain', debuff: 'mac_an', debuffStacks: 2, colorPrimary: '#f43f5e', colorSecondary: '#f1f5f9',
      },
      {
        id: 'but_6', slot: 6, name: 'Thiên Lý Giang Sơn', shortTag: 'Tuyệt kỹ',
        desc: 'Trải cuộn tranh sơn thủy khổng lồ trấn áp và nghiền nát cả khu vực.',
        element: 'mac', multiplier: 3.35, cooldownMs: 9200, mpCost: 36, range: 215, radius: 150,
        castKind: 'ultimate', detonateDebuff: 'mac_an', detonateBonusPerStack: 0.25, colorPrimary: '#8b5cf6', colorSecondary: '#fbbf24',
      },
    ],
  },

  // ==================== 3 MA ĐẠO ====================
  {
    id: 'huyet_liem',
    name: 'Huyết Liêm',
    sectTitle: 'Huyết Sát Ma Tông',
    weaponName: 'Huyết Liêm',
    starterWeaponName: 'Huyết Sát Liêm',
    faction: 'ma',
    element: 'huyet',
    elementLabel: 'Huyết · Ma',
    roleTag: 'Ma đạo hút máu',
    rangeLabel: 'Cận chiến',
    difficulty: 'Cao',
    unlockRealmIndex: 0,
    bonusHp: 55,
    bonusMp: 0,
    bonusAtk: 19,
    bonusDef: 5,
    bonusCrit: 0.13,
    attackRange: 80,
    passiveName: 'Nghịch Huyết Phệ Hồn',
    passiveDebuff: 'xuat_huyet',
    passiveDesc: 'Dùng % Sinh Lực thay Linh Lực; HP càng thấp sát thương càng cao; đánh mục tiêu [Xuất Huyết] hút máu.',
    accentColor: '#ef4444',
    secondaryColor: '#991b1b',
    pros: [
      'Tuyệt kỹ Huyết Ma Pháp Thân sát thương cao nhất game (345%).',
      'Không lo cạn Linh Lực, càng đánh càng hồi máu qua Xuất Huyết.',
      'Kháng Ma Khí +25% vượt trội khi chinh chiến Ma Vực.',
    ],
    skills: [
      {
        id: 'huyet_0', slot: 0, name: 'Huyết Liêm Cắt', shortTag: 'Đòn thường',
        desc: 'Quét lưỡi hái huyết sát, hút 6% sát thương thành Sinh Lực.',
        element: 'huyet', multiplier: 1.08, cooldownMs: 430, mpCost: 0, range: 82, radius: 56,
        castKind: 'melee_arc', lifestealPct: 0.06, colorPrimary: '#ef4444', colorSecondary: '#fda4af',
      },
      {
        id: 'huyet_1', slot: 1, name: 'Huyết Hà Trảm', shortTag: 'Quét · Hút máu',
        desc: 'Chém huyết hà rộng lớn gây [Xuất Huyết] và hút 18% sát thương thành HP.',
        element: 'huyet', multiplier: 1.65, cooldownMs: 2000, mpCost: 0, hpCostPct: 0.06, range: 96, radius: 95,
        castKind: 'melee_arc', debuff: 'xuat_huyet', debuffStacks: 2, lifestealPct: 0.18, colorPrimary: '#dc2626', colorSecondary: '#fca5a5',
      },
      {
        id: 'huyet_2', slot: 2, name: 'Huyết Ảnh Độn', shortTag: 'Huyết độn',
        desc: 'Hóa huyết ảnh lướt xuyên kẻ địch gây [Xuất Huyết] và hút máu.',
        element: 'huyet', multiplier: 1.6, cooldownMs: 3000, mpCost: 0, hpCostPct: 0.07, range: 165, radius: 60,
        castKind: 'dash_strike', debuff: 'xuat_huyet', debuffStacks: 2, lifestealPct: 0.16, colorPrimary: '#ef4444', colorSecondary: '#450a0a',
      },
      {
        id: 'huyet_3', slot: 3, name: 'Huyết Câu Đoạt Phách', shortTag: 'Xích kéo',
        desc: 'Phóng xích máu móc kéo yêu thú về sát người (+2 Xuất Huyết).',
        element: 'huyet', multiplier: 1.75, cooldownMs: 3800, mpCost: 0, hpCostPct: 0.08, range: 195, radius: 95,
        castKind: 'chain_hook', pullTarget: true, debuff: 'xuat_huyet', debuffStacks: 2, lifestealPct: 0.15, colorPrimary: '#b91c1c', colorSecondary: '#f87171',
      },
      {
        id: 'huyet_4', slot: 4, name: 'Nghịch Huyết Hoàn Thân', shortTag: 'Hồi 35% HP',
        desc: 'Nghịch chuyển huyết mạch hồi ngay 35% Sinh Lực tối đa và +25% Công.',
        element: 'huyet', multiplier: 1.1, cooldownMs: 7000, mpCost: 0, hpCostPct: 0, range: 95, radius: 95,
        castKind: 'self_buff', healPct: 0.35, atkBuffPct: 0.25, buffDurationMs: 6000, colorPrimary: '#f43f5e', colorSecondary: '#fecdd3',
      },
      {
        id: 'huyet_5', slot: 5, name: 'Vạn Huyết Triều Tông', shortTag: 'Cột máu nổ',
        desc: 'Cột máu khổng lồ bùng nổ kích hoạt mọi tầng [Xuất Huyết] và hút máu mạnh.',
        element: 'huyet', multiplier: 2.65, cooldownMs: 5000, mpCost: 0, hpCostPct: 0.1, range: 190, radius: 112,
        castKind: 'aoe_rain', detonateDebuff: 'xuat_huyet', detonateBonusPerStack: 0.25, lifestealPct: 0.24, colorPrimary: '#991b1b', colorSecondary: '#ef4444',
      },
      {
        id: 'huyet_6', slot: 6, name: 'Huyết Ma Pháp Thân', shortTag: 'Ma đạo tuyệt kỹ',
        desc: 'Triệu hồi Huyết Ma Pháp Thân trảm quyết toàn bộ chiến trường.',
        element: 'huyet', multiplier: 3.45, cooldownMs: 9500, mpCost: 0, hpCostPct: 0.12, range: 200, radius: 152,
        castKind: 'ultimate', detonateDebuff: 'xuat_huyet', detonateBonusPerStack: 0.26, lifestealPct: 0.28, colorPrimary: '#dc2626', colorSecondary: '#fbbf24',
      },
    ],
  },
  {
    id: 'hon_phien',
    name: 'Hồn Phiên',
    sectTitle: 'Cửu U Hồn Tông',
    weaponName: 'Hồn Phiên',
    starterWeaponName: 'Chiêu Hồn Phiên',
    faction: 'ma',
    element: 'am_hon',
    elementLabel: 'Âm · Hồn',
    roleTag: 'Triệu hồn · Suy yếu',
    rangeLabel: 'Tầm xa',
    difficulty: 'Trung bình',
    unlockRealmIndex: 0,
    bonusHp: 30,
    bonusMp: 55,
    bonusAtk: 15,
    bonusDef: 6,
    bonusCrit: 0.1,
    attackRange: 170,
    passiveName: 'Cửu U Nhiếp Hồn',
    passiveDebuff: 'nhiep_hon',
    passiveDesc: 'Triệu hồi âm hồn tấn công, gieo [Nhiếp Hồn] làm suy yếu địch và dẫn bạo linh hồn.',
    accentColor: '#c084fc',
    secondaryColor: '#22d3ee',
    pros: [
      'Chấn Hồn Phiên Trận vừa hút quái vừa làm choáng.',
      'Vạn Hồn Hỗn Chiến phủ diện rộng cực lớn trên chiến trường.',
      'Hồn Thuẫn Hộ Chủ hồi 25% cả HP lẫn MP.',
    ],
    skills: [
      {
        id: 'hon_0', slot: 0, name: 'Âm Hồn Tiễn', shortTag: 'Đòn thường',
        desc: 'Phóng u hồn tấn công tầm xa, hồi 5% Linh Lực.',
        element: 'am_hon', multiplier: 1.0, cooldownMs: 430, mpCost: 0, range: 178, radius: 36,
        castKind: 'multi_proj', hits: 1, mpRestorePct: 0.05, colorPrimary: '#c084fc', colorSecondary: '#67e8f9',
      },
      {
        id: 'hon_1', slot: 1, name: 'Hồn Thương Đột Kích', shortTag: '4 hồn thương',
        desc: 'Triệu hồi 4 ngọn hồn thương xuyên kích mục tiêu (+1 Nhiếp Hồn).',
        element: 'am_hon', multiplier: 1.55, cooldownMs: 2200, mpCost: 14, range: 210, radius: 46,
        castKind: 'multi_proj', hits: 4, debuff: 'nhiep_hon', debuffStacks: 1, colorPrimary: '#a855f7', colorSecondary: '#22d3ee',
      },
      {
        id: 'hon_2', slot: 2, name: 'Chấn Hồn Phiên Trận', shortTag: 'Cắm cờ hút',
        desc: 'Cắm Cửu U Hồn Phiên hút và làm choáng yêu thú xung quanh (+2 Nhiếp Hồn).',
        element: 'am_hon', multiplier: 1.75, cooldownMs: 3800, mpCost: 18, range: 185, radius: 118,
        castKind: 'pull_vortex', pullTarget: true, rootMs: 1600, debuff: 'nhiep_hon', debuffStacks: 2, colorPrimary: '#7e22ce', colorSecondary: '#38bdf8',
      },
      {
        id: 'hon_3', slot: 3, name: 'Thiết Kỵ Phá Trận', shortTag: 'Âm binh xung phong',
        desc: 'Triệu hồi thiết kỵ u minh xung phong nghiền nát cả một tuyến.',
        element: 'am_hon', multiplier: 1.9, cooldownMs: 3600, mpCost: 20, range: 245, radius: 60,
        castKind: 'line_beam', debuff: 'nhiep_hon', debuffStacks: 2, colorPrimary: '#9333ea', colorSecondary: '#cbd5e1',
      },
      {
        id: 'hon_4', slot: 4, name: 'Hồn Thuẫn Hộ Chủ', shortTag: 'Hồn thuẫn',
        desc: 'Hồn thuẫn u minh bao bọc hồi 25% Sinh Lực & Linh Lực và +30% Thủ.',
        element: 'am_hon', multiplier: 1.0, cooldownMs: 6500, mpCost: 20, range: 95, radius: 95,
        castKind: 'self_buff', healPct: 0.25, mpRestorePct: 0.25, defBuffPct: 0.3, buffDurationMs: 6500, colorPrimary: '#c084fc', colorSecondary: '#2dd4bf',
      },
      {
        id: 'hon_5', slot: 5, name: 'Cửu U Minh Lôi', shortTag: 'Minh lôi',
        desc: 'Giáng tử lôi Cửu U đánh sập vùng mục tiêu (+2 Nhiếp Hồn).',
        element: 'am_hon', multiplier: 2.5, cooldownMs: 5000, mpCost: 26, range: 200, radius: 112,
        castKind: 'aoe_rain', debuff: 'nhiep_hon', debuffStacks: 2, colorPrimary: '#a855f7', colorSecondary: '#38bdf8',
      },
      {
        id: 'hon_6', slot: 6, name: 'Vạn Hồn Hỗn Chiến', shortTag: 'Ma đạo tuyệt kỹ',
        desc: 'Mở Quỷ Môn Quan thả vạn hồn cuồng bạo dẫn bạo toàn bộ [Nhiếp Hồn].',
        element: 'am_hon', multiplier: 3.3, cooldownMs: 9200, mpCost: 36, range: 215, radius: 152,
        castKind: 'ultimate', detonateDebuff: 'nhiep_hon', detonateBonusPerStack: 0.24, colorPrimary: '#7e22ce', colorSecondary: '#22d3ee',
      },
    ],
  },
  {
    id: 'doc_cham',
    name: 'Vạn Độc Châm',
    sectTitle: 'Vạn Độc Cốc',
    weaponName: 'Cổ Châm',
    starterWeaponName: 'Vạn Độc Châm',
    faction: 'ma',
    element: 'co_doc',
    elementLabel: 'Cổ · Độc',
    roleTag: 'Sát thủ cổ độc',
    rangeLabel: 'Tầm xa',
    difficulty: 'Cao',
    unlockRealmIndex: 0,
    bonusHp: 5,
    bonusMp: 35,
    bonusAtk: 19,
    bonusDef: 4,
    bonusCrit: 0.18,
    attackRange: 185,
    passiveName: 'Kim Tàm Cổ Độc',
    passiveDebuff: 'co_trung',
    passiveDesc: 'Đòn thường phóng 3 kim châm; tích đủ 5 tầng [Cổ Trùng] bộc phát sát thương chuẩn diệt Boss.',
    accentColor: '#a3e635',
    secondaryColor: '#a855f7',
    pros: [
      'Tỉ lệ Chí Mạng cao nhất game (18% bẩm sinh).',
      'Xuyên Tâm Kim Tàm & nổ 5 tầng Cổ Trùng bào máu Boss siêu tốc.',
      'Đòn thường bắn liên hoàn 3 độc châm tích tầng cực nhanh.',
    ],
    skills: [
      {
        id: 'doc_0', slot: 0, name: 'Tam Liên Độc Châm', shortTag: '3 kim châm',
        desc: 'Phóng nhanh 3 độc châm liên hoàn (+1 Cổ Trùng), hồi 4% Linh Lực.',
        element: 'co_doc', multiplier: 1.04, cooldownMs: 400, mpCost: 0, range: 195, radius: 34,
        castKind: 'multi_proj', hits: 3, debuff: 'co_trung', debuffStacks: 1, mpRestorePct: 0.04, colorPrimary: '#a3e635', colorSecondary: '#c084fc',
      },
      {
        id: 'doc_1', slot: 1, name: 'Thực Cốt Yên', shortTag: 'Khói độc',
        desc: 'Phủ mây độc ăn mòn xương tủy trong vùng mục tiêu (+2 Cổ Trùng).',
        element: 'co_doc', multiplier: 1.5, cooldownMs: 2000, mpCost: 12, range: 190, radius: 96,
        castKind: 'aoe_rain', debuff: 'co_trung', debuffStacks: 2, colorPrimary: '#84cc16', colorSecondary: '#9333ea',
      },
      {
        id: 'doc_2', slot: 2, name: 'Mãn Thiên Hoa Vũ', shortTag: 'Bão châm',
        desc: 'Rải châm độc hình quạt rộng phía trước gieo [Cổ Trùng] hàng loạt.',
        element: 'co_doc', multiplier: 1.75, cooldownMs: 2800, mpCost: 16, range: 215, radius: 74,
        castKind: 'multi_proj', hits: 7, debuff: 'co_trung', debuffStacks: 2, colorPrimary: '#a3e635', colorSecondary: '#facc15',
      },
      {
        id: 'doc_3', slot: 3, name: 'Ảnh Châm Bộ', shortTag: 'Ẩn ảnh đâm',
        desc: 'Lướt ảnh chớp nhoáng đâm chí mạng kẻ địch (+2 Cổ Trùng).',
        element: 'co_doc', multiplier: 1.5, cooldownMs: 2600, mpCost: 12, range: 165, radius: 56,
        castKind: 'dash_strike', debuff: 'co_trung', debuffStacks: 2, colorPrimary: '#65a30d', colorSecondary: '#c084fc',
      },
      {
        id: 'doc_4', slot: 4, name: 'Bách Độc Hộ Tâm', shortTag: 'Hóa độc thành dược',
        desc: 'Chuyển hóa kịch độc thành linh dược: hồi 24% Sinh Lực và +25% tốc chạy.',
        element: 'co_doc', multiplier: 1.0, cooldownMs: 6000, mpCost: 18, range: 95, radius: 95,
        castKind: 'self_buff', healPct: 0.24, speedBuffPct: 0.25, buffDurationMs: 6000, colorPrimary: '#84cc16', colorSecondary: '#4ade80',
      },
      {
        id: 'doc_5', slot: 5, name: 'Xuyên Tâm Kim Tàm', shortTag: 'Kích nổ cổ',
        desc: 'Phóng Kim Tàm Cổ Vương xuyên tâm kích nổ ngay toàn bộ tầng [Cổ Trùng].',
        element: 'co_doc', multiplier: 2.65, cooldownMs: 4600, mpCost: 24, range: 245, radius: 52,
        castKind: 'line_beam', detonateDebuff: 'co_trung', detonateBonusPerStack: 0.3, colorPrimary: '#facc15', colorSecondary: '#84cc16',
      },
      {
        id: 'doc_6', slot: 6, name: 'Vạn Cổ Phệ Địa', shortTag: 'Ma đạo tuyệt kỹ',
        desc: 'Triệu hồi Ngô Công Cổ Vương càn quét và nuốt chửng chiến trường.',
        element: 'co_doc', multiplier: 3.4, cooldownMs: 8800, mpCost: 34, range: 215, radius: 150,
        castKind: 'ultimate', detonateDebuff: 'co_trung', detonateBonusPerStack: 0.28, colorPrimary: '#65a30d', colorSecondary: '#a855f7',
      },
    ],
  },
];

export const SECT_MAP: Record<SectId, SectDef> = Object.fromEntries(SECTS.map((s) => [s.id, s])) as Record<SectId, SectDef>;

export function getSect(id: SectId): SectDef {
  return SECT_MAP[id] ?? SECT_MAP.kiem;
}

export function getSkillBySlot(sectId: SectId, slot: number): SkillDef {
  const sect = getSect(sectId);
  return sect.skills.find((s) => s.slot === slot) ?? sect.skills[0];
}

export interface SkillUnlockReq {
  minRealmIndex: number;
  minSubStage: number;
  label: string;
}

export function getSkillUnlockRequirement(slot: number): SkillUnlockReq {
  switch (slot) {
    case 0:
    case 1:
      return { minRealmIndex: 0, minSubStage: 0, label: 'Chiêu Bản Mệnh Khởi Đầu' };
    case 2:
      return { minRealmIndex: 1, minSubStage: 0, label: 'Luyện Khí · Sơ kỳ (1 ĐKN)' };
    case 3:
      return { minRealmIndex: 1, minSubStage: 1, label: 'Luyện Khí · Trung kỳ (1 ĐKN)' };
    case 4:
      return { minRealmIndex: 1, minSubStage: 2, label: 'Luyện Khí · Hậu kỳ (1 ĐKN)' };
    case 5:
      return { minRealmIndex: 1, minSubStage: 3, label: 'Luyện Khí · Đỉnh Phong (1 ĐKN)' };
    default:
      return { minRealmIndex: 2, minSubStage: 0, label: 'Trúc Cơ · Sơ kỳ (1 ĐKN)' };
  }
}

export function canUnlockSkillAtRealm(slot: number, realmIndex: number, realmSubStage: number): boolean {
  const req = getSkillUnlockRequirement(slot);
  if (realmIndex > req.minRealmIndex) return true;
  if (realmIndex < req.minRealmIndex) return false;
  return realmSubStage >= req.minSubStage;
}

export function getEffectiveSkillLevel(skill: SkillDef, skillLevels: Record<string, number>): number {
  if (skill.slot <= 1) {
    return Math.max(1, skillLevels[skill.id] ?? 1);
  }
  return skillLevels[skill.id] ?? 0;
}

export function isSkillUnlocked(skill: SkillDef, skillLevels: Record<string, number>): boolean {
  return getEffectiveSkillLevel(skill, skillLevels) >= 1;
}
