import type { MapId, PlayerSnapshot } from './types.js';

// ============================================================================
// THANH VÂN KÝ — TIỂU THUYẾT CHÍNH TUYẾN 16 CHƯƠNG ("THANH VÂN VẤN ĐẠO LỤC")
// & 10 THIÊN CƠ KỲ NGỘ LỤC (CƠ DUYÊN BÍ TRUYỆN TIÊN HIỆP)
// Văn phong tiên hiệp cổ điển: Thi kệ khai chương · Tiểu thuyết ký sự · Vấn đạo trạch tâm!
// ============================================================================

export type SpeakerRole =
  | 'ly_moc'
  | 'to_mi_nuong'
  | 'ngu_ong'
  | 'thien_co'
  | 'a_nghien'
  | 'tong_mon'
  | 'thon_truong'
  | 'kiem_ton'
  | 'ma_quan'
  | 'huyen_thien';

export interface StoryDialogueLine {
  speaker: string;
  speakerRole: SpeakerRole;
  text: string;
}

export interface DaoHeartChoice {
  prompt: string;
  options: Array<{
    id: string;
    stance: 'Chính Đạo' | 'Bá Đạo' | 'Tiêu Dao';
    label: string;
    reflection: string;
  }>;
}

export interface StoryChapterDef {
  chapter: number;
  title: string;
  arcName: string;
  epigraph: string;
  novelProse: string[];
  summary: string;
  objectiveLabel: string;
  targetMapId: MapId;
  targetNpcId?: string;
  actionType: 'walk_npc' | 'walk_dummy' | 'teleport' | 'open_abode' | 'open_tienkhu' | 'breakthrough';
  actionLabel: string;
  dialogues: StoryDialogueLine[];
  daoChoice: DaoHeartChoice;
  rewardStone: number;
  rewardTuVi: number;
  rewardHonKhi: number;
  rewardOre: number;
  rewardSkillPoints: number;
  unlockTitle: string;
}

export interface KyNgoDef {
  id: number; // 101..110 stored seamlessly in claimedStoryChapters!
  code: string;
  title: string;
  locationName: string;
  targetMapId: MapId;
  epigraph: string;
  novelLore: string;
  clueLabel: string;
  rewardStone: number;
  rewardTuVi: number;
  rewardHonKhi: number;
  rewardSkillPoints: number;
  unlockTitle?: string;
}

export interface TitleDef {
  name: string;
  color: string;
  bonusAtk: number;
  bonusHp: number;
  desc: string;
}

export const TITLE_DEFS: TitleDef[] = [
  { name: 'Thanh Vân Tân Đệ Tử', color: '#fde68a', bonusAtk: 0, bonusHp: 0, desc: 'Danh hiệu sơ nhập Thanh Vân Hoàng Thành.' },
  { name: 'Thanh Vân Kiếm Tử', color: '#38bdf8', bonusAtk: 10, bonusHp: 60, desc: 'Chương 1: Sơ vấn đạo tâm trước cổng Thanh Vân.' },
  { name: 'Kinh Cức Trảm Yêu Sứ', color: '#4ade80', bonusAtk: 18, bonusHp: 110, desc: 'Chương 2: Lưỡi gươm đầu tiên nhuốm máu yêu lang.' },
  { name: 'Vọng Nguyệt Đan Tiên', color: '#2dd4bf', bonusAtk: 26, bonusHp: 170, desc: 'Chương 3: Lòng tĩnh như trăng đáy hồ, đan hỏa sơ thành.' },
  { name: 'Cổ Bi Ngộ Đạo Giả', color: '#67e8f9', bonusAtk: 34, bonusHp: 220, desc: 'Chương 4: Cảm ngộ tàn kiếm ba ngàn năm nơi Cổ Bi Vô Tự.' },
  { name: 'Trúc Cơ Chân Nhân', color: '#facc15', bonusAtk: 46, bonusHp: 310, desc: 'Chương 5: Vượt Tam Cửu Thiên Kiếp, thoát xác phàm thai.' },
  { name: 'Băng Hỏa Hành Giả', color: '#fb923c', bonusAtk: 60, bonusHp: 430, desc: 'Chương 6: Dạo bước qua bão tuyết cực hàn và cát lửa Liệt Dương.' },
  { name: 'Vạn Độc Bất Xâm', color: '#a3e635', bonusAtk: 74, bonusHp: 540, desc: 'Chương 7: Xuyên qua chướng khí Hắc Vụ Trạch mà đạo tâm bất hoại.' },
  { name: 'Cửu Chuyển Kim Đan Khách', color: '#fbbf24', bonusAtk: 92, bonusHp: 680, desc: 'Chương 8: Nhất hạt Kim Đan thôn nhập phúc, ngã mệnh bất do thiên!' },
  { name: 'Tiên Khư Phá Tháp Giả', color: '#c084fc', bonusAtk: 112, bonusHp: 840, desc: 'Chương 9: Đối kiếm cùng tàn hồn cổ đế nơi Tiên Khư Cổ Điện.' },
  { name: 'Bỉ Ngạn Trấn Hồn Nhân', color: '#e879f9', bonusAtk: 132, bonusHp: 1020, desc: 'Chương 10: Lắng nghe tiếng thở dài vạn cổ dưới Vạn Hồn Uyên.' },
  { name: 'Trấn Ma Chiến Tôn', color: '#f43f5e', bonusAtk: 158, bonusHp: 1260, desc: 'Chương 11: Máu nhuộm Huyết Vụ Quan, trấn áp Thái Cổ Hắc Long.' },
  { name: 'Nguyên Anh Lão Tổ', color: '#a855f7', bonusAtk: 188, bonusHp: 1550, desc: 'Chương 12: Phá đan thành Anh, nguyên thần du ngoạn chín tầng mây.' },
  { name: 'Địa Tâm Luyện Hồn Sư', color: '#f97316', bonusAtk: 220, bonusHp: 1880, desc: 'Chương 13: Mượn lửa địa tâm rèn luyện Tứ Linh Hồn Ấn.' },
  { name: 'Huyền Thiên Thượng Khách', color: '#7dd3fc', bonusAtk: 260, bonusHp: 2280, desc: 'Chương 14: Hội kiến Huyền Thiên Nữ Đế nơi cổ thành Thượng Giới.' },
  { name: 'Trảm Long Kiếm Tôn', color: '#38bdf8', bonusAtk: 310, bonusHp: 2800, desc: 'Chương 15: Nhất kiếm khai Thiên Môn, trảm Tử Tiêu Tinh Long!' },
  { name: 'Thiên Hạ Đệ Nhất', color: '#fde047', bonusAtk: 380, bonusHp: 3600, desc: 'Chương 16: Độc đoán vạn cổ, chứng đạo đỉnh phong Thanh Vân Giới!' },
  { name: 'Thiên Nghịch Đạo Tử', color: '#f87171', bonusAtk: 85, bonusHp: 620, desc: 'Kỳ Ngộ Bí Truyền: Thuận vi phàm, nghịch tắc tiên!' },
  { name: 'Cửu Thiên Phi Thăng', color: '#fef08a', bonusAtk: 195, bonusHp: 1600, desc: 'Kỳ Ngộ Bí Truyền: Một kiếm chém đứt xiềng xích Nam Thiên Môn!' },
];

export const STORY_CHAPTERS: StoryChapterDef[] = [
  {
    chapter: 1,
    title: 'Chương 1 · Tán Tu Lạc Hà, Thanh Vân Vấn Kiếm',
    arcName: 'Quyển I · Phàm Trần Vấn Đạo',
    epigraph: '“Đại đạo vô hình sinh nhật nguyệt,\nPhàm thân nhất niệm hướng Thanh Vân.”',
    novelProse: [
      'Sương sớm Lạc Hà Thôn còn đọng trên từng cánh hoa đào phai thì tiếng chuông đồng từ đỉnh Thanh Vân Hoàng Thành đã ngân vang chín dặm. Người đời chỉ biết thần tiên cưỡi hạc vạn năm bất tử, mấy ai hay dưới chân núi kia là muôn vạn bộ xương khô của kẻ cầu đạo nửa đường đứt gánh.',
      'Ba ngàn năm trước, một trận Tiên – Ma huyết chiến đánh nứt Tổ Mạch Cửu Châu, Huyết Hải Ma Quân bị bảy đại tông môn dùng Cửu Nghi Trấn Thế Ấn phong bế dưới đáy Huyết Vụ Quan. Gần đây trăng đêm thường nhuốm sắc đỏ, khe nứt cổ xưa rỉ ra tiếng gào thét khiến linh thú khắp vùng phát cuồng.',
      'Ngươi khoác chiếc áo vải sờn vai bước qua Nam Môn. Trước bậc thềm bạch ngọc, Chấp Sự Lý Mộc chắp tay nhìn ngươi, ánh mắt thoáng hiện tia kinh ngạc khi cảm nhận luồng linh căn ẩn sâu trong huyết mạch của một thiếu niên phàm trần.',
    ],
    summary: 'Nhận Pháp Khí nhập môn từ Chấp Sự Lý Mộc và vận dụng chiêu thức bản mệnh đánh trúng Mộc Nhân · Thái Cực đủ 6 đòn để khai thông kinh mạch.',
    objectiveLabel: 'Khai thông kinh mạch trên Mộc Nhân (6 đòn)',
    targetMapId: 'thanh_van_thanh',
    targetNpcId: 'npc_ly_moc',
    actionType: 'walk_dummy',
    actionLabel: 'Tới Mộc Nhân',
    dialogues: [
      { speaker: 'Lạc Hà Lão Trưởng Thôn', speakerRole: 'thon_truong', text: 'Đứa nhỏ này, tuổi thọ phàm nhân chẳng quá trăm năm như sương đầu cỏ. Đã quyết tâm bước lên tiên đồ thì đừng ngoảnh đầu lại nhìn khói bếp Lạc Hà nữa!' },
      { speaker: 'Chấp Sự Lý Mộc', speakerRole: 'ly_moc', text: 'Kinh mạch tuy còn bế tắc nhưng linh đài cực kỳ thanh tịnh! Hãy cầm lấy pháp khí bản mệnh này, mượn Mộc Nhân Thái Cực trước sân để đánh thức luồng chân khí đầu tiên trong Đan Điền.' },
      { speaker: 'Thanh Vân Kiếm Tôn · Lăng Phong', speakerRole: 'kiem_ton', text: 'Nhớ kỹ: Tu chân giới không tin vào nước mắt, chỉ tin vào đạo tâm và lưỡi binh khí trong tay ngươi. Mới nhập môn chỉ nên tinh luyện một chiêu bản mệnh cho tới khi xuất thần nhập hóa!' },
    ],
    daoChoice: {
      prompt: 'Chấp Sự Lý Mộc hỏi: “Bước chân vào cửa tu tiên, cửu tử nhất sinh. Ngươi vì điều gì mà cầu đạo?”',
      options: [
        { id: 'c1_chinh', stance: 'Chính Đạo', label: 'Trảm yêu trừ ma, hộ vệ bách tính Lạc Hà bình yên', reflection: 'Lý Mộc khẽ gật đầu: “Thiện niệm làm gốc, kiếm ý ắt chính đại quang minh. Nhưng hãy nhớ, lòng từ bi cần có thực lực bảo hộ!”' },
        { id: 'c1_ba', stance: 'Bá Đạo', label: 'Nắm giữ vận mệnh trong tay, không cúi đầu trước thiên địa', reflection: 'Lăng Phong nhếch môi cười: “Ngã mệnh do ngã bất do thiên! Khí phách lắm, chỉ mong ngươi chịu nổi sức nặng của câu nói ấy!”' },
        { id: 'c1_tieudao', stance: 'Tiêu Dao', label: 'Cầu vạn năm trường sinh, tiêu dao tự tại giữa mây ngàn', reflection: 'Ngư Ông từ xa vọng tiếng cười: “Hảo một chữ Tiêu Dao! Kẻ biết thu liễm phong mang mới là người đi được đến cuối con đường.”' },
      ],
    },
    rewardStone: 160,
    rewardTuVi: 240,
    rewardHonKhi: 60,
    rewardOre: 6,
    rewardSkillPoints: 2,
    unlockTitle: 'Thanh Vân Kiếm Tử',
  },
  {
    chapter: 2,
    title: 'Chương 2 · Phong Hỏa Đông Môn, Kinh Cức Trảm Lang',
    arcName: 'Quyển I · Phàm Trần Vấn Đạo',
    epigraph: '“Đài phong hỏa cháy bừng sương núi,\nMáu yêu lang nhuộm đỏ lưỡi đao sầu.”',
    novelProse: [
      'Chưa kịp ráo mồ hôi trên sân tập võ thì hồi trống cảnh giới từ Đông Vọng Lâu đã dội vang dồn dập. Khói xanh từ Phong Hỏa Linh Đài ngoài bìa rừng Kinh Cức bốc thẳng lên nền trời chạng vạng — tín hiệu cầu cứu của thương đoàn Vạn Bảo Các.',
      'Trong rừng gai cổ thụ u tịch, từng đôi mắt đỏ ngầu như than hồng lấp ló sau màn sương. Đàn Linh Lâm Yêu Lang vốn chỉ dám lẩn khuất nơi khe núi sâu, nay bị tà khí rò rỉ từ phương Bắc kích động đến mức điên cuồng lao vào xé xác người sống.',
      'Lần đầu tiên bước ra khỏi vòng trận pháp hộ thành, mùi máu tanh phả thẳng vào mặt. Đây không còn là Mộc Nhân vô tri trên quảng trường nữa — một khắc chần chừ chính là thân tử đạo tiêu!',
    ],
    summary: 'Xuất phát qua Đông Môn tiến vào Kinh Cức Lâm, chém gục 5 yêu thú đang vây khốn thương lộ Lạc Hà – Thanh Vân.',
    objectiveLabel: 'Thanh trừng 5 yêu thú ngoài Kinh Cức Lâm',
    targetMapId: 'kinh_cuc_lam',
    actionType: 'teleport',
    actionLabel: 'Tới Kinh Cức Lâm',
    dialogues: [
      { speaker: 'Vạn Bảo Các Chủ · Tô Mị Nương', speakerRole: 'to_mi_nuong', text: 'Ba chuyến xe chở linh thảo của thiếp vừa tới bìa rừng Kinh Cức đã bị bầy Hồng Nhãn Hắc Lang chặn đánh. Đạo hữu ra tay cứu viện, Vạn Bảo Các nhất định hậu tạ!' },
      { speaker: 'Chấp Sự Lý Mộc', speakerRole: 'ly_moc', text: 'Sâu ở phương Bắc Kinh Cức Lâm có Thanh Tiêu Tinh Long đang say ngủ. Khi tu vi chưa vững, chớ nên kinh động vòng lôi điện của nó, hãy thanh lý đám yêu lang ngoại vi trước!' },
      { speaker: 'Phù Sư A Nghiên', speakerRole: 'a_nghien', text: 'Mang theo vài lá Hộ Mệnh Phù trong người đi. Tu sĩ chết yểu phần nhiều không phải vì yếu, mà vì khinh địch!' },
    ],
    daoChoice: {
      prompt: 'Giữa rừng sâu bắt gặp một con ấu lang bị thương nằm cạnh xác yêu lang mẹ, ngươi sẽ xử trí thế nào?',
      options: [
        { id: 'c2_chinh', stance: 'Chính Đạo', label: 'Trảm thảo trừ căn để tuyệt hậu họa cho dân làng', reflection: 'Một kiếm dứt khoát không vướng bụi trần. Đạo tâm kiên định, sát phạt quả đoán!' },
        { id: 'c2_tieudao', stance: 'Tiêu Dao', label: 'Thu lấy yêu đan lang mẹ, tha cho ấu thú một con đường sống', reflection: 'Thiên đạo còn chừa một đường sinh cơ. Đêm ấy tiếng hú từ rừng sâu dường như bớt đi vài phần oán độc.' },
      ],
    },
    rewardStone: 260,
    rewardTuVi: 420,
    rewardHonKhi: 95,
    rewardOre: 8,
    rewardSkillPoints: 2,
    unlockTitle: 'Kinh Cức Trảm Yêu Sứ',
  },
  {
    chapter: 3,
    title: 'Chương 3 · Vọng Nguyệt Ngư Ca, Đan Vân Thức Tỉnh',
    arcName: 'Quyển I · Phàm Trần Vấn Đạo',
    epigraph: '“Trúc biếc in trăng hồ Vọng Nguyệt,\nĐan lô rực lửa hóa linh vân.”',
    novelProse: [
      'Sau trận huyết chiến đầu đời nơi rừng Kinh Cức, sát khí tích tụ nơi mi tâm khiến linh lực trong kinh mạch đôi lúc xao động bất an. Cổ thư có chép: “Cương quá tất gãy, sát khí quá thịnh ắt sinh tâm ma.”',
      'Phía tây nam Hoàng Thành có Vọng Nguyệt Trúc Hồ bốn mùa trăng thanh gió mát, đèn hoa đăng trôi lững lờ bên bóng liễu rủ. Một lão ngư ông đầu đội nón trúc ngồi bất động trên bến gỗ suốt mấy mươi năm, lưỡi câu thẳng tắp chẳng móc mồi mà vẫn kéo lên Hồng Lân Kim Lý.',
      'Người tu tiên ngoài kiếm pháp còn phải hiểu Đan Đạo. Một cọng Thanh Linh Thảo hái ngoài sương sớm, qua ngọn lửa tam muội nơi Động Phủ cũng có thể hóa thành linh dịch tẩy rửa kinh mạch, trợ lực một bước lên mây.',
    ],
    summary: 'Tới Vọng Nguyệt Trúc Hồ tĩnh tâm câu cá 2 lần hoặc khai lò luyện thành công 1 viên Đan Dược tại Động Phủ [I].',
    objectiveLabel: 'Câu cá 2 lần hoặc luyện thành 1 viên Linh Đan',
    targetMapId: 'vong_nguyet_ho',
    actionType: 'teleport',
    actionLabel: 'Tới Vọng Nguyệt Hồ',
    dialogues: [
      { speaker: 'Ngư Ông · Trúc Hồ', speakerRole: 'ngu_ong', text: 'Ha ha, người trẻ tuổi sát khí nặng quá! Ngồi xuống đây với lão, nhìn mặt hồ phẳng lặng như gương kia đi — khi nào bóng trăng dưới nước không còn gợn sóng, chân khí tự khắc viên dung.' },
      { speaker: 'Phù Sư A Nghiên', speakerRole: 'a_nghien', text: 'Nghe đồn tổ sư khai phái năm xưa từng luyện ra Cửu Văn Đan Vân trong Động Phủ, hương đan bay xa mười dặm, chỉ một viên đã抵 bằng mười năm khổ tu!' },
    ],
    daoChoice: {
      prompt: 'Khi đan hỏa trong lò bỗng bùng cao dữ dội muốn nổ tung, ngươi chọn cách nào khống hỏa?',
      options: [
        { id: 'c3_tieudao', stance: 'Tiêu Dao', label: 'Lấy nhu chế cương, rót Thanh Linh Dịch ôn dưỡng thành đan', reflection: 'Lửa dịu lại hóa sắc xanh ngọc bích, hương thuốc thanh khiết lan tỏa khắp thạch thất!' },
        { id: 'c3_ba', stance: 'Bá Đạo', label: 'Ép toàn bộ linh lực vào đỉnh, cưỡng ép ngưng tụ Đan Vân!', reflection: 'Đỉnh đồng rung lên bần bật rồi phát ra tiếng rồng ngâm — đạo của ngươi ngay cả luyện đan cũng mang khí thế bá liệt!' },
      ],
    },
    rewardStone: 340,
    rewardTuVi: 580,
    rewardHonKhi: 125,
    rewardOre: 10,
    rewardSkillPoints: 2,
    unlockTitle: 'Vọng Nguyệt Đan Tiên',
  },
  {
    chapter: 4,
    title: 'Chương 4 · Kiếm Bi Vô Tự, Tụ Linh Tranh Phong',
    arcName: 'Quyển I · Phàm Trần Vấn Đạo',
    epigraph: '“Bia cổ không lời lưu kiếm ý,\nBa ngàn năm trước lệ anh hùng.”',
    novelProse: [
      'Khi linh khí Luyện Khí kỳ dần sung mãn, một chiêu thức khởi đầu đã không còn đủ để diễn hóa hết đạo vận trong lòng ngươi. Tông Môn Sứ Giả chỉ đường về phía Tây — nơi Tụ Linh Bí Cảnh quanh năm mưa linh khí tầm tã.',
      'Giữa trung tâm bí cảnh sừng sững bức tượng Thượng Cổ Đạo Tôn cùng tấm Kiếm Ý Cổ Bi trơn nhẵn không một chữ khắc. Tương truyền chỉ kẻ nào chém gục đủ yêu tà trong mưa linh vũ, dùng nhiệt huyết rửa sạch rêu phong mới nhìn thấy tàn ảnh kiếm quyết để lại từ thời Viễn Cổ.',
    ],
    summary: 'Luyện chiến tại Tụ Linh Bí Cảnh / các bãi săn để tiêu diệt tổng cộng 10 yêu thú và lĩnh ngộ ít nhất 2 chiêu thức môn phái trong bảng Kỹ Năng [K].',
    objectiveLabel: 'Trảm 10 yêu thú & Lĩnh ngộ từ 2 chiêu môn phái trở lên',
    targetMapId: 'tu_linh_bi_canh',
    actionType: 'teleport',
    actionLabel: 'Vào Tụ Linh Bí Cảnh',
    dialogues: [
      { speaker: 'Tông Môn Sứ Giả', speakerRole: 'tong_mon', text: 'Thập Đại Binh Khí của Thanh Vân Giới mỗi phái đều có tuyệt học trấn phái. Từ Luyện Khí Sơ Kỳ tới Đỉnh Phong, mỗi tiểu cảnh giới đều mở ra một tầng huyền cơ mới!' },
      { speaker: 'Thanh Vân Kiếm Tôn · Lăng Phong', speakerRole: 'kiem_ton', text: 'Nhìn kỹ vết chém trên tấm bia đá không chữ kia đi... Đó không phải vết nứt thời gian, mà là một kiếm năm xưa chém lui ba vạn ma quân!' },
    ],
    daoChoice: {
      prompt: 'Trước tấm Cổ Bi Vô Tự, trong thần thức ngươi hiện lên một đạo tàn ảnh truyền pháp. Ngươi lĩnh ngộ điều gì?',
      options: [
        { id: 'c4_chinh', stance: 'Chính Đạo', label: 'Kiếm ý như tùng bách đứng thẳng giữa phong ba', reflection: 'Chân khí trong kinh mạch trở nên vững chãi hậu trọng như núi Thái Sơn!' },
        { id: 'c4_ba', stance: 'Bá Đạo', label: 'Thập bộ sát nhất nhân, thiên lý bất lưu hành!', reflection: 'Phong mang sắc bén rạch toạc màn mưa linh vũ, sát lực tăng vọt!' },
      ],
    },
    rewardStone: 420,
    rewardTuVi: 760,
    rewardHonKhi: 150,
    rewardOre: 12,
    rewardSkillPoints: 2,
    unlockTitle: 'Cổ Bi Ngộ Đạo Giả',
  },
  {
    chapter: 5,
    title: 'Chương 5 · Tam Cửu Lôi Kiếp, Nhất Niệm Trúc Cơ',
    arcName: 'Quyển II · Nghịch Thiên Trúc Cơ',
    epigraph: '“Thuận tắc phàm trần tiêu cốt nhục,\nNghịch thiên nhi hành chứng trường sinh!”',
    novelProse: [
      'Luyện Khí mười tầng rốt cuộc vẫn chỉ là thân xác phàm thai hít thở linh khí thế gian. Muốn thật sự bước qua ngưỡng cửa Trường Sinh, phải nén vạn luồng khí thái thành dịch thái, đúc nên Đạo Cơ bất hoại!',
      'Thiên Đạo vốn kỵ kẻ nghịch thiên cải mệnh. Khoảnh khắc ngươi trùng kích bình cảnh Trúc Cơ, tầng mây tím đen nặng nề ép xuống tận mái ngói Hoàng Thành, sấm chớp Tam Cửu Thiên Kiếp rạch ngang bầu trời như ngân xà cuồng vũ.',
      'Thiên Cơ Lão Nhân chống gậy trúc nhìn lên vòm trời: “Vượt qua được thì cá chép hóa rồng, thọ nguyên hai trăm năm; không vượt qua được thì vạn sự thành tro!”',
    ],
    summary: 'Tích mãn Tu Vi Luyện Khí Viên Mãn và triệu hồi Thiên Lôi Độ Kiếp đột phá lên Đại Cảnh Giới Trúc Cơ (Cảnh giới 2+).',
    objectiveLabel: 'Đột phá thành công Đại Cảnh Giới Trúc Cơ',
    targetMapId: 'tu_linh_bi_canh',
    actionType: 'breakthrough',
    actionLabel: 'Đột Phá Trúc Cơ',
    dialogues: [
      { speaker: 'Thiên Cơ Lão Nhân', speakerRole: 'thien_co', text: 'Linh khí cuộn trào như đại giang đổ biển! Đạo hữu chớ sợ tiếng sấm trên chín tầng trời — Thiên Kiếp vừa là tử cục, vừa là tạo hóa rèn luyện thân thể!' },
      { speaker: 'Huyết Hải Tàn Hồn · Mặc Thiên Hành', speakerRole: 'ma_quan', text: 'Hừ, Thiên Đạo coi chúng sinh như sô cẩu! Nếu trời không dung ngươi, vậy hãy nuốt trọn đạo thiên lôi ấy vào bụng mà trúc thành Vô Thượng Đạo Cơ!' },
    ],
    daoChoice: {
      prompt: 'Đạo thiên lôi cuối cùng của Tam Cửu Thiên Kiếp giáng xuống đỉnh đầu, ngươi nghênh đón bằng cách nào?',
      options: [
        { id: 'c5_chinh', stance: 'Chính Đạo', label: 'Tâm như bàn thạch, dẫn lôi nhập thể tẩy tủy phạt mao', reflection: 'Kim quang rực sáng khắp tứ chi bách hài — Vô Cấu Đạo Cơ chính thức ngưng thành!' },
        { id: 'c5_ba', stance: 'Bá Đạo', label: 'Vung binh khí chém thẳng lên trời, lấy chiến dưỡng đạo!', reflection: 'Một tiếng nổ vang trời chấn động cả Thanh Vân Thành, lôi quang tan tác hóa thành cam lộ!' },
      ],
    },
    rewardStone: 560,
    rewardTuVi: 1100,
    rewardHonKhi: 210,
    rewardOre: 16,
    rewardSkillPoints: 3,
    unlockTitle: 'Trúc Cơ Chân Nhân',
  },
  {
    chapter: 6,
    title: 'Chương 6 · Băng Nguyên Tuyết Lệ, Sa Mạc Phần Thiên',
    arcName: 'Quyển II · Nghịch Thiên Trúc Cơ',
    epigraph: '“Cực tây vạn dặm băng phong kiếm,\nCực đông ngàn thu cát đốt trời.”',
    novelProse: [
      'Bước vào Trúc Cơ, danh xưng Chân Nhân đã vang khắp một phương, nhưng thế giới bên ngoài Thanh Vân Thành rộng lớn và tàn khốc hơn tưởng tượng gấp bội.',
      'Ở cực tây Hàn Băng Nguyên, gió tuyết gào thét quanh Huyền Băng Long Môn đóng băng cả linh thức; nơi cực đông Liệt Dương Sa Mạc, dưới ốc đảo xanh thẳm lại chôn vùi phế tích của một vương triều cổ tu từng cố rèn thần binh từ Xích Dương Tinh Thạch.',
      'Muốn sống sót trước đại kiếp sắp tới, phàm thiết không thể chém đứt vảy rồng. Ngươi buộc phải thu thập Linh Khoáng nơi tuyệt địa, mượn lửa Thần Binh Rèn Phường tôi luyện pháp khí phát xuất bảo quang!',
    ],
    summary: 'Chinh phạt Hàn Băng Nguyên hoặc Liệt Dương Sa Mạc, tiêu diệt 18 yêu thú và rèn cường hóa ít nhất 1 món trang bị lên +3 trở lên.',
    objectiveLabel: 'Trảm 18 yêu thú & Cường hóa 1 trang bị đạt +3',
    targetMapId: 'han_bang_nguyen',
    actionType: 'teleport',
    actionLabel: 'Tới Hàn Băng Nguyên',
    dialogues: [
      { speaker: 'Tông Môn Sứ Giả', speakerRole: 'tong_mon', text: 'Vạn Năm Huyền Băng ở cực tây và Xích Dương Tinh Thạch nơi sa mạc cực đông là hai loại kỳ khoáng đối lập âm dương, dùng rèn pháp khí thì sắc bén vô song!' },
      { speaker: 'Vạn Bảo Các Chủ · Tô Mị Nương', speakerRole: 'to_mi_nuong', text: 'Pháp khí rèn tới +3 sẽ sinh hàn mang, tới +6 tự phát linh vận, tới +9 có thể chém sắt như chém bùn! Đạo hữu cứ mạnh dạn khai khoáng rồi mở lò cường hóa!' },
    ],
    daoChoice: {
      prompt: 'Giữa Hàn Băng Cực Lãnh và Liệt Dương Chí Hỏa, đạo của ngươi nghiêng về cảnh giới nào?',
      options: [
        { id: 'c6_tieudao', stance: 'Tiêu Dao', label: 'Tâm tĩnh như vạn năm huyền băng, lạnh lùng thấu triệt', reflection: 'Hàn khí ngưng tụ trên mũi kiếm, mỗi chiêu xuất ra đều chuẩn xác không sai một hào!' },
        { id: 'c6_ba', stance: 'Bá Đạo', label: 'Cuồng nhiệt như liệt hỏa sa mạc, thiêu rụi mọi chướng ngại', reflection: 'Khí huyết sôi trào như lò thần hỏa, uy thế bức người!' },
      ],
    },
    rewardStone: 700,
    rewardTuVi: 1500,
    rewardHonKhi: 260,
    rewardOre: 20,
    rewardSkillPoints: 3,
    unlockTitle: 'Băng Hỏa Hành Giả',
  },
  {
    chapter: 7,
    title: 'Chương 7 · Hắc Vụ Vạn Độc, Cổ Trùng Phệ Tâm',
    arcName: 'Quyển II · Nghịch Thiên Trúc Cơ',
    epigraph: '“Chướng khí mười tầng che nhật nguyệt,\nLòng người hiểm độc gấp mười yêu.”',
    novelProse: [
      'Phía tây bắc Hoàng Thành có một vùng đầm lầy đen đặc quanh năm không thấy ánh mặt trời mang tên Hắc Vụ Trạch. Rễ cổ thụ quấn chặt những bia đá khắc bùa chú đã mục nát, mặt nước sủi bọt tím ngắt mùi tanh ngọt chết người.',
      'Tại đây, ngươi tìm thấy di vật của một vị trưởng lão Thanh Vân mất tích mười năm trước. Trên mảnh ngọc giản nứt đôi chỉ khắc vỏn vẹn tám chữ đẫm máu: “Phong ấn không tự vỡ... có kẻ nội phản!”',
      'Tiếng trườn sột soạt vang lên trong màn sương tím — Hắc Vụ Vạn Độc Xà Vương cùng vô số độc trùng đã vây kín lối về!',
    ],
    summary: 'Tiến vào Hắc Vụ Trạch điều tra tung tích ngọc giản cổ, nâng tổng số yêu tà đã trảm lên 28 để phá vòng vây độc thú.',
    objectiveLabel: 'Phá vây đầm lầy (Tổng yêu thú đã trảm đạt 28)',
    targetMapId: 'hac_vu_trach',
    actionType: 'teleport',
    actionLabel: 'Tới Hắc Vụ Trạch',
    dialogues: [
      { speaker: 'Phù Sư A Nghiên', speakerRole: 'a_nghien', text: 'Ngọc giản này mang ấn ký của Chấp Pháp Đường mười năm trước... Chẳng trách chướng khí Hắc Vụ Trạch ngày càng lan gần tới hộ thành hà!' },
      { speaker: 'Thiên Cơ Lão Nhân', speakerRole: 'thien_co', text: 'Ám tiễn khó phòng hơn minh thương. Trước khi chân tướng phơi bày, đạo hữu tuyệt đối chớ tiết lộ mảnh ngọc giản này cho người ngoài!' },
    ],
    daoChoice: {
      prompt: 'Phát hiện trong nội bộ Chính Đạo có kẻ âm thầm tháo gỡ phong ấn Ma Vực, ngươi nghĩ sao?',
      options: [
        { id: 'c7_chinh', stance: 'Chính Đạo', label: 'Thề tra ra kẻ phản đồ, giữ trọn thanh danh tông môn', reflection: 'Chính tà tại tâm chứ không tại danh xưng. Ánh mắt ngươi càng thêm sắc lạnh.' },
        { id: 'c7_tieudao', stance: 'Tiêu Dao', label: 'Âm thầm tích lũy thực lực trước, chờ rắn tự chui khỏi hang', reflection: 'Ẩn nhẫn như lão luyện tu chân giả — khi chưa đủ sức lật bàn cờ thì không vội rút kiếm!' },
      ],
    },
    rewardStone: 850,
    rewardTuVi: 2100,
    rewardHonKhi: 320,
    rewardOre: 24,
    rewardSkillPoints: 3,
    unlockTitle: 'Vạn Độc Bất Xâm',
  },
  {
    chapter: 8,
    title: 'Chương 8 · Cửu Chuyển Kim Đan, Ngã Mệnh Do Ngã',
    arcName: 'Quyển II · Nghịch Thiên Trúc Cơ',
    epigraph: '“Nhất hạt Kim Đan thôn nhập phúc,\nThủy tri ngã mệnh bất do thiên!”',
    novelProse: [
      'Đạo cơ trăm trượng dưới đan điền bắt đầu xoay tròn như tinh vân, ép vạn dặm linh khí chung quanh thành một viên hoàn tử rực rỡ ánh vàng ròng.',
      'Trong cổ tịch có phân Kim Đan làm tam đẳng cửu phẩm: Phàm Đan ảm đạm chỉ sống thêm ba trăm năm, Địa Đan sinh vân văn xưng bá một quận, còn Cửu Chuyển Vô Thượng Kim Đan vừa thành thì chuông vạn tông tự ngân, rồng phượng hư ảnh chầu quanh đỉnh đầu!',
      'Giây phút viên Kim Đan bất diệt lơ lửng nơi khí hải, ngươi bỗng nghe rõ nhịp đập của thiên địa sơn hà — từ hôm nay trở đi, biển rộng trời cao mặc sức tung hoành!',
    ],
    summary: 'Ngưng tụ Kim Đan (Đạt Đại Cảnh Giới Kim Đan · Cảnh giới 3+) hoặc bồi dưỡng bất kỳ Hồn Ấn Tứ Linh nào trong Tụ Hồn lên Tầng 2+.',
    objectiveLabel: 'Đột phá Kim Đan (hoặc nâng 1 Tứ Linh Hồn Ấn lên Tầng 2)',
    targetMapId: 'tu_linh_bi_canh',
    actionType: 'breakthrough',
    actionLabel: 'Kết Đan Độ Kiếp',
    dialogues: [
      { speaker: 'Thiên Cơ Lão Nhân', speakerRole: 'thien_co', text: 'Tử khí đông lai ba vạn dặm, đan thành cửu chuyển chấn càn khôn! Đã mấy trăm năm rồi Thanh Vân Thành mới lại xuất hiện một vị Kim Đan kỳ tài như đạo hữu!' },
      { speaker: 'Thanh Vân Kiếm Tôn · Lăng Phong', speakerRole: 'kiem_ton', text: 'Từ bước Kim Đan này, ngươi đã không còn là đệ tử cần ta che chở nữa, mà là đạo hữu ngang hàng cùng ta luận kiếm!' },
    ],
    daoChoice: {
      prompt: 'Kim Đan sơ thành, dị tượng trên đỉnh đầu ngươi hóa thành hình ảnh nào?',
      options: [
        { id: 'c8_chinh', stance: 'Chính Đạo', label: 'Thanh Liên Tịnh Thế — Hoa sen xanh nở giữa biển lôi đình', reflection: 'Dị tượng Thanh Liên trấn áp tà ma, linh lực tinh thuần không tì vết!' },
        { id: 'c8_ba', stance: 'Bá Đạo', label: 'Nhật Nguyệt Thôn Thiên — Kim ô và huyết nguyệt cùng xoay chuyển', reflection: 'Uy áp bá đạo khiến vạn thú trong bán kính mười dặm đều phủ phục run rẩy!' },
        { id: 'c8_tieudao', stance: 'Tiêu Dao', label: 'Tinh Hà Vô Cực — Bầu trời sao thâm thúy ẩn vào hư không', reflection: 'Đại tượng vô hình, thâm bất khả trắc!' },
      ],
    },
    rewardStone: 1100,
    rewardTuVi: 2900,
    rewardHonKhi: 420,
    rewardOre: 28,
    rewardSkillPoints: 3,
    unlockTitle: 'Cửu Chuyển Kim Đan Khách',
  },
  {
    chapter: 9,
    title: 'Chương 9 · Tiên Khư Cổ Tháp, Vấn Đạo Tiền Nhân',
    arcName: 'Quyển III · Cổ Điện & Vong Hồn',
    epigraph: '“Mười lăm tầng tháp treo mây trắng,\nMột bóng người xưa độc đoán thu.”',
    novelProse: [
      'Tòa Tiên Khư Cổ Tháp phía đông nam Hoàng Thành vốn là di tích rơi xuống từ Thượng Giới trước cả kỷ nguyên Thái Cổ. Mỗi tầng tháp là một tiểu thế giới phong ấn chấp niệm và chiến kỹ của những bậc thiên kiêu từng vang danh thiên hạ.',
      'Khi ngươi đẩy cánh cổng Hư Không bước vào Tầng 3, trên đài đá Quy Khư xoáy nước hiện ra bóng dáng một vị kiếm khôi giáp bạc. Không một lời thừa thãi — muốn lấy được Hồn Khí Thượng Cổ để đúc Tứ Linh Hồn Ấn, chỉ có thể bước qua mũi kiếm của tiền nhân!',
    ],
    summary: 'Tiến vào Phó Bản Tiên Khư Cổ Điện, tự tay đánh bại Thủ Tháp để vượt qua Tầng 3 trở lên.',
    objectiveLabel: 'Chinh phục Phó Bản Tiên Khư Tầng 3+',
    targetMapId: 'tien_khu_nguc',
    actionType: 'open_tienkhu',
    actionLabel: 'Vào Tiên Khư Cổ Điện',
    dialogues: [
      { speaker: 'Thiên Cơ Lão Nhân', speakerRole: 'thien_co', text: 'Mười lăm tầng Tiên Khư ứng với mười lăm bậc thang thông thiên. Tương truyền ở tầng thứ mười lăm có lưu lại một tia ý chí của Hỗn Độn Thiên Đế!' },
      { speaker: 'Thanh Vân Kiếm Tôn · Lăng Phong', speakerRole: 'kiem_ton', text: 'Năm xưa ta dừng bước ở tầng thứ chín suốt nửa giáp. Để xem hậu bối như ngươi hôm nay có thể phá kỷ lục của bản tọa chăng!' },
    ],
    daoChoice: {
      prompt: 'Sau khi tàn ảnh Thủ Tháp tan biến thành Hồn Khí, nó cúi đầu hỏi ngươi: “Hậu thế tu hành, mạnh vì pháp bảo hay mạnh vì tâm?”',
      options: [
        { id: 'c9_chinh', stance: 'Chính Đạo', label: 'Pháp bảo chỉ là ngoại vật, đạo tâm bất khuất mới là căn bản', reflection: 'Tàn ảnh mỉm cười thanh thản rồi hóa thành luồng hồn quang tinh khiết dung nhập vào mi tâm ngươi.' },
        { id: 'c9_ba', stance: 'Bá Đạo', label: 'Tâm mạnh mà tay không thần binh cũng chỉ là lời sáo rỗng, ta lấy cả hai!', reflection: 'Tiếng cười hào sảng vang vọng khắp cổ điện — thực tế và sắc bén đúng chất kiêu hùng!' },
      ],
    },
    rewardStone: 1350,
    rewardTuVi: 3600,
    rewardHonKhi: 520,
    rewardOre: 32,
    rewardSkillPoints: 3,
    unlockTitle: 'Tiên Khư Phá Tháp Giả',
  },
  {
    chapter: 10,
    title: 'Chương 10 · Vạn Hồn Khấp Huyết, Bỉ Ngạn Hoa Khai',
    arcName: 'Quyển III · Cổ Điện & Vong Hồn',
    epigraph: '“Thương tâm hoa nở bên bờ vực,\nChính – Ma ai định đúng hay sai?”',
    novelProse: [
      'Theo dấu vết từ mảnh ngọc giản trong đầm lầy, ngươi lần tới Vạn Hồn Uyên — vực thẳm nơi chôn xác hàng chục vạn tu sĩ hai phe Chính – Ma từ trận đại chiến ba thiên niên kỷ trước.',
      'Bên dưới Vạn Hồn Quỷ Tháp, từng đóa hoa Bỉ Ngạn đỏ như máu nở rộ trên đá lạnh. Một luồng tàn hồn tóc bạc khoác hắc bào rách nát hiện ra bên Trấn Hồn Cổ Bi — chính là một tia thần thức còn sót lại của Huyết Hải Ma Quân Mặc Thiên Hành!',
      'Thế nhưng lời hắn nói ra lại chấn động tâm thần: “Năm xưa bản tọa không phải kẻ phá vỡ Tổ Mạch... Bản tọa dẫn Ma Tông huyết tế chính là để vá lại lỗ hổng Thiên Uyên cho đám ngụy quân tử Thượng Giới kia!”',
    ],
    summary: 'Thám hiểm Vạn Hồn Uyên, siêu độ / tiêu diệt lũ âm hồn quỷ tốt (Tổng yêu ma đã trảm đạt 40 hoặc hạ Vạn Hồn Quỷ Đế).',
    objectiveLabel: 'Trảm đủ 40 yêu ma (hoặc đánh bại Vạn Hồn Quỷ Đế)',
    targetMapId: 'van_hon_uyen',
    actionType: 'teleport',
    actionLabel: 'Tới Vạn Hồn Uyên',
    dialogues: [
      { speaker: 'Huyết Hải Tàn Hồn · Mặc Thiên Hành', speakerRole: 'ma_quan', text: 'Ha ha ha! Lịch sử luôn do kẻ thắng viết nên! Đám tiên sứ Thượng Giới rút cạn linh khí Hạ Giới để nuôi Phù Không Tiên Đảo, kẻ nào dám phản kháng liền bị gắn mác Ma Đầu!' },
      { speaker: 'Phù Sư A Nghiên', speakerRole: 'a_nghien', text: 'Thảo nào những năm gần đây linh khí Hạ Giới ngày càng suy kiệt, người phi thăng qua Thiên Môn ngàn năm chẳng thấy một ai quay về...' },
      { speaker: 'Thiên Cơ Lão Nhân', speakerRole: 'thien_co', text: 'Thiên cơ bất khả lộ! Chân tướng dù tàn nhẫn đến đâu, trước mắt Long Uyên Hắc Long sắp phá quan rồi — nếu nó thoát ra, cả bách tính vô tội cũng hóa tro bụi!' },
    ],
    daoChoice: {
      prompt: 'Nghe bí sử ba ngàn năm giữa Chính và Ma dưới đáy Vạn Hồn Uyên, lòng ngươi dậy sóng thế nào?',
      options: [
        { id: 'c10_chinh', stance: 'Chính Đạo', label: 'Dù Thượng Giới vô tình, ta vẫn trước hết cứu lấy sinh linh Hạ Giới', reflection: 'Không vì hận thù mà đánh mất bản tâm — đó mới là đại trượng phu chân chính!' },
        { id: 'c10_ba', stance: 'Bá Đạo', label: 'Chính cũng được, Ma cũng xong — kẻ nào coi chúng sinh là con cờ, ta trảm kẻ đó!', reflection: 'Tàn hồn Mặc Thiên Hành gật gù tán thưởng: “Tốt! Khá lắm cho một câu trảm kẻ cầm cờ!”' },
      ],
    },
    rewardStone: 1650,
    rewardTuVi: 4500,
    rewardHonKhi: 650,
    rewardOre: 36,
    rewardSkillPoints: 4,
    unlockTitle: 'Bỉ Ngạn Trấn Hồn Nhân',
  },
  {
    chapter: 11,
    title: 'Chương 11 · Huyết Quan Trấn Long, Tiên Ma Đại Chiến',
    arcName: 'Quyển III · Cổ Điện & Vong Hồn',
    epigraph: '“Huyết vụ mịt mùng che chiến lũy,\nTrảm rồng một nhát định sơn hà!”',
    novelProse: [
      'Bầu trời Huyết Vụ Quan rách toạc như mảnh lụa tẩm máu! Ở phía Tây, Chính Đạo Linh Đàn tỏa hào quang ngọc bích; ở phía Đông, Ma Đạo Huyết Đàn rực cháy hỏa diễm đỏ thẫm — hai đại quân đoàn giao tranh kịch liệt trên đại lộ đá cổ.',
      'Đúng lúc lưỡng bại câu thương, từ khe dung nham phía Bắc Long Uyên Ma Môn vang lên tiếng gầm rung chuyển cửu châu! Thái Cổ Ma Long — Long Uyên Hắc Long vươn đôi cánh che khuất cả nhật nguyệt, hơi thở hắc viêm làm tan chảy cả tường thành huyền thiết.',
      'Giữa biển lửa sinh tử, mọi ân oán môn phái đều lu mờ trước mũi kiếm của ngươi!',
    ],
    summary: 'Xông pha chiến trường Huyết Vụ Quan, đạt tổng 55 yêu ma bị tiêu diệt hoặc tự tay trảm sát Boss Thế Giới Long Uyên Hắc Long.',
    objectiveLabel: 'Diệt 55 yêu ma (hoặc trảm Long Uyên Hắc Long)',
    targetMapId: 'huyet_vu_quan',
    actionType: 'teleport',
    actionLabel: 'Tới Huyết Vụ Quan',
    dialogues: [
      { speaker: 'Tông Môn Sứ Giả', speakerRole: 'tong_mon', text: 'Toàn thể đệ tử Thập Đại Tông Môn nghe lệnh! Tạm gác phân tranh Chính – Ma, kết trận vây khốn Long Uyên Hắc Long trước cổng Ma Quan!' },
      { speaker: 'Thanh Vân Kiếm Tôn · Lăng Phong', speakerRole: 'kiem_ton', text: 'Khi Hắc Long gầm thét tụ hắc viêm dưới chân, nhớ lập tức thi triển Ngự Phong Lướt hoặc Tiểu Na Di Cổ Phù thoát khỏi vòng hủy diệt!' },
    ],
    daoChoice: {
      prompt: 'Giữa chiến trường Tiên – Ma hỗn loạn, một đệ tử đối lập phe phái đang bị Hắc Long quật ngã trước mặt ngươi:',
      options: [
        { id: 'c11_chinh', stance: 'Chính Đạo', label: 'Hoành kiếm chắn ngang đòn long tức, cứu người cùng hợp lực trảm Long', reflection: 'Một kiếm cứu người giữa đại kiếp khiến cả hai phe Chính – Ma trên chiến trường đều kính phục!' },
        { id: 'c11_ba', stance: 'Bá Đạo', label: 'Nhân lúc Hắc Long sơ hở dồn toàn lực đâm thẳng vào nghịch lân!', reflection: 'Nhất kích tất sát nhắm thẳng yếu huyệt nghịch lân — máu rồng vẩy xuống như mưa lửa!' },
      ],
    },
    rewardStone: 2100,
    rewardTuVi: 5800,
    rewardHonKhi: 820,
    rewardOre: 42,
    rewardSkillPoints: 4,
    unlockTitle: 'Trấn Ma Chiến Tôn',
  },
  {
    chapter: 12,
    title: 'Chương 12 · Phá Đan Thành Anh, Nguyên Thần Bất Diệt',
    arcName: 'Quyển III · Cổ Điện & Vong Hồn',
    epigraph: '“Đan toái thần sinh siêu phàm tục,\nNguyên Anh xuất khiếu lướt tinh hà.”',
    novelProse: [
      'Trải qua huyết hỏa Huyết Vụ Quan, viên Kim Đan chín văn trong khí hải của ngươi rốt cuộc xuất hiện vết nứt đầu tiên. Đau đớn như xé rách linh hồn ập tới — bởi “Bất phá bất lập”, không đập vỡ vỏ đan thì Nguyên Anh vĩnh viễn chẳng thể chào đời!',
      'Dưới Ngũ Cửu Thiên Kiếp cuồng bạo, hương thơm thanh khiết từ thức hải tỏa ra, một tiểu nhân nhi giống hệt ngươi ngồi xếp bằng trên tòa sen ngọc từ từ mở mắt. Cảnh giới Nguyên Anh — thọ nguyên ngàn năm, thân xác dẫu nát vẫn có thể đoạt xá trùng sinh!',
    ],
    summary: 'Đột phá lên Đại Cảnh Giới Nguyên Anh (Cảnh giới 4+) hoặc đạt từ 1,400 Lực Chiến trở lên.',
    objectiveLabel: 'Đột phá Nguyên Anh (hoặc đạt 1,400 Lực Chiến)',
    targetMapId: 'tu_linh_bi_canh',
    actionType: 'breakthrough',
    actionLabel: 'Độ Kiếp Nguyên Anh',
    dialogues: [
      { speaker: 'Thiên Cơ Lão Nhân', speakerRole: 'thien_co', text: 'Phá Đan Thành Anh! Kể từ giây phút này, danh hiệu Lão Tổ của đạo hữu đủ để khai tông lập phái tại khắp dải Hạ Giới rồi!' },
      { speaker: 'Vạn Bảo Các Chủ · Tô Mị Nương', speakerRole: 'to_mi_nuong', text: 'Thiếp đã chuẩn bị sẵn lễ vật mừng Nguyên Anh đại điển tại Vạn Bảo Các. Cánh cổng dẫn lên Thượng Giới cũng bắt đầu mở lối vì người rồi đó!' },
    ],
    daoChoice: {
      prompt: 'Khoảnh khắc Nguyên Anh mở mắt trong thức hải, ấn quyết đầu tiên nó kết là gì?',
      options: [
        { id: 'c12_tieudao', stance: 'Tiêu Dao', label: 'Thái Hư Vô Tướng Ấn — Thần du thái hư, vạn pháp bất triêm', reflection: 'Nguyên Anh thông thấu như lưu ly, linh thức quét nhẹ đã thấu suốt mười dặm sơn hà!' },
        { id: 'c12_ba', stance: 'Bá Đạo', label: 'Tru Tiên Kiếm Ấn — Ôm kiếm mà sinh, sát phạt cửu thiên', reflection: 'Tiểu Nguyên Anh tay ôm thần binh thu nhỏ, phong mang khiến cả lôi vân cũng phải dạt ra!' },
      ],
    },
    rewardStone: 2600,
    rewardTuVi: 7600,
    rewardHonKhi: 1050,
    rewardOre: 48,
    rewardSkillPoints: 4,
    unlockTitle: 'Nguyên Anh Lão Tổ',
  },
  {
    chapter: 13,
    title: 'Chương 13 · Địa Hỏa Phần Cốt, Tứ Linh Quy Vị',
    arcName: 'Quyển IV · Phong Vân Thượng Giới',
    epigraph: '“Thanh Long – Bạch Hổ chầu tả hữu,\nChu Tước – Huyền Vũ trấn càn khôn.”',
    novelProse: [
      'Trước khi bước lên cổ đạo thông thiên tiến vào Thượng Giới, Thiên Cơ Lão Nhân cảnh báo rằng uy áp không gian trên tầng mây chín vạn dặm có thể nghiền nát cả Nguyên Anh sơ thành nếu thiếu Tứ Linh Hồn Ấn hộ mệnh.',
      'Ngươi một mình tiến vào Địa Hỏa Ma Uyên — lò lửa địa tâm nóng tới sáu mươi độ nơi Địa Tâm Viêm Ma Long gầm thét, vừa thu thập nguyên hỏa rèn trang bị vừa leo sâu hơn vào Tiên Khư Cổ Điện để thức tỉnh hồn phách Tứ Thánh Thú!',
    ],
    summary: 'Thám hiểm Địa Hỏa Ma Uyên & Tiên Khư, vượt Tiên Khư Tầng 5+ (hoặc cường hóa 1 trang bị đạt +5 trở lên).',
    objectiveLabel: 'Vượt Tiên Khư Tầng 5+ (hoặc rèn trang bị +5)',
    targetMapId: 'dia_hoa_ma_uyen',
    actionType: 'teleport',
    actionLabel: 'Tới Địa Hỏa Ma Uyên',
    dialogues: [
      { speaker: 'Phù Sư A Nghiên', speakerRole: 'a_nghien', text: 'Thanh Long chủ sinh cơ, Bạch Hổ chủ sát phạt, Chu Tước chủ niết bàn, Huyền Vũ chủ bất động. Bốn ấn cùng sáng thì thiên lôi Thượng Giới cũng khó lòng thương tổn đạo hữu!' },
      { speaker: 'Huyết Hải Tàn Hồn · Mặc Thiên Hành', speakerRole: 'ma_quan', text: 'Đừng quên mảnh hồn hỏa dưới đáy Địa Hỏa Ma Uyên... Cầm lấy nó, lên tới Huyền Thiên Thành hãy hỏi thẳng Dao Quang Nữ Đế về ước hẹn ba ngàn năm trước!' },
    ],
    daoChoice: {
      prompt: 'Trong bốn tôn Tứ Linh Thánh Thú trấn giữ tứ phương, thần hồn ngươi cộng hưởng mạnh nhất với linh thú nào?',
      options: [
        { id: 'c13_chinh', stance: 'Chính Đạo', label: 'Đông Phương Thanh Long — Mộc Lôi sinh sinh bất tức', reflection: 'Tiếng rồng ngâm vang dội từ khí hải, sinh cơ dồi dào cuồn cuộn!' },
        { id: 'c13_ba', stance: 'Bá Đạo', label: 'Tây Phương Bạch Hổ — Canh Kim sát phạt chí tôn', reflection: 'Sát khí hóa hình hổ trắng gầm vang, bách tà lui bước!' },
        { id: 'c13_tieudao', stance: 'Tiêu Dao', label: 'Nam Chu Tước · Bắc Huyền Vũ — Hỏa Thủy ký tế, vạn kiếp bất diệt', reflection: 'Âm dương giao hòa, niết bàn và hộ thể đạt tới cảnh giới viên mãn!' },
      ],
    },
    rewardStone: 3200,
    rewardTuVi: 10500,
    rewardHonKhi: 1350,
    rewardOre: 55,
    rewardSkillPoints: 5,
    unlockTitle: 'Địa Tâm Luyện Hồn Sư',
  },
  {
    chapter: 14,
    title: 'Chương 14 · Huyền Thiên Cổ Thành, Vấn Tâm Nữ Đế',
    arcName: 'Quyển IV · Phong Vân Thượng Giới',
    epigraph: '“Trên lưng Huyền Quy xây thánh điện,\nGiữa tầng tinh tú hỏi chân tiên.”',
    novelProse: [
      'Vượt qua tầng tầng罡 phong xé da cắt thịt, trước mắt ngươi bỗng bừng sáng cảnh tượng kỳ vĩ bậc nhất thế gian: bảy tòa tiên đảo khổng lồ lơ lửng giữa biển mây vô tận, Côn Bằng sải cánh che rợp mấy dặm trời!',
      'Giữa trung tâm là Huyền Thiên Thành xây trên mai thần quy hóa đá vạn trượng. Đứng trước Vấn Đạo Các, Huyền Thiên Thành Chủ tiết lộ chân tướng kinh thiên: Nam Thiên Môn đã bị Tử Tiêu Tinh Long và đám Tiên Vệ phản bội khóa chặt suốt ba thiên niên kỷ để độc chiếm Tiên Nguyên Thượng Giới!',
    ],
    summary: 'Đặt chân tới Huyền Thiên Thành trên Thượng Giới, đạt Cảnh Giới Hóa Thần (Cảnh giới 5+) hoặc đạt 2,200 Lực Chiến.',
    objectiveLabel: 'Đạt Hóa Thần Kỳ (hoặc 2,200 Lực Chiến)',
    targetMapId: 'huyen_thien_thanh',
    actionType: 'teleport',
    actionLabel: 'Tới Huyền Thiên Thành',
    dialogues: [
      { speaker: 'Huyền Thiên Nữ Đế · Dao Quang', speakerRole: 'huyen_thien', text: 'Ngươi mang theo cả khí tức của Thanh Vân Cổ Bi lẫn tàn hồn Mặc Thiên Hành... Tốt lắm, ba ngàn năm chờ đợi rốt cuộc Hạ Giới cũng sinh ra một người dám bước lên bậc đá này!' },
      { speaker: 'Huyền Thiên Nữ Đế · Dao Quang', speakerRole: 'huyen_thien', text: 'Tử Tiêu Tinh Long tự xưng thừa hành Thiên Ý phong tỏa Nam Thiên Môn, biến cả Hạ Giới thành lồng giam linh khí. Muốn cứu vạn linh dưới kia, chỉ có một con đường — đánh tan xiềng xích Thiên Môn!' },
    ],
    daoChoice: {
      prompt: 'Đứng trên lan can bạch ngọc Huyền Thiên Thành nhìn xuống Hạ Giới nhỏ bé dưới biển mây, Nữ Đế hỏi ngươi:',
      options: [
        { id: 'c14_chinh', stance: 'Chính Đạo', label: 'Ta từ Hạ Giới đi lên, ắt vì vạn sinh linh Hạ Giới mở lại Tiên Lộ!', reflection: 'Dao Quang khẽ mỉm cười: “Câu nói này rất giống vị kiếm tiên năm xưa từng đứng cạnh bản đế.”' },
        { id: 'c14_ba', stance: 'Bá Đạo', label: 'Kẻ nào khóa cổng trời, ta bẻ gãy sừng rồng kẻ đó làm bậc thang!', reflection: 'Khí phách ngút trời khiến chuông cổ trên Huyền Thiên Tiên Cung tự động ngân vang ba hồi!' },
      ],
    },
    rewardStone: 4000,
    rewardTuVi: 14500,
    rewardHonKhi: 1750,
    rewardOre: 65,
    rewardSkillPoints: 5,
    unlockTitle: 'Huyền Thiên Thượng Khách',
  },
  {
    chapter: 15,
    title: 'Chương 15 · Nhất Kiếm Khai Thiên Môn, Tử Tiêu Trảm Tinh Long',
    arcName: 'Quyển V · Độc Đoán Vạn Cổ',
    epigraph: '“Thiên Môn bất khai ngã tự khai,\nVạn trượng tinh hà kiếm hạ lai!”',
    novelProse: [
      'Cầu thang bạch ngọc Nam Thiên Môn vắt ngang biển mây vàng rực. Thiên Môn Kim Giáp Vệ xếp thành hàng dài lạnh lẽo, phía trên Phù Không Tiên Đảo là thân ảnh Tử Tiêu Tinh Long quấn quanh vạn đạo thần lôi tím thẫm.',
      '“Sâu kiến Hạ Giới, dám nghịch Thiên Quy?!” — Tiếng rồng gầm chấn nát mây ngàn. Ngươi không đáp bằng lời, chỉ chậm rãi rút thần binh, toàn bộ linh lực mười mấy năm khổ tu từ Lạc Hà Thôn đến Cửu Thiên hóa thành một đạo hào quang chói lòa chém thẳng vào cổng trời!',
    ],
    summary: 'Xông qua Thiên Môn & Phù Không Tiên Đảo, trảm sát Boss Thượng Giới (Tử Tiêu Tinh Long / Thiên Môn Kim Long Sứ) hoặc tiêu diệt tổng 80 yêu ma / vượt Tiên Khư Tầng 8.',
    objectiveLabel: 'Trảm Boss Thượng Giới (hoặc 80 yêu ma / Tiên Khư T8)',
    targetMapId: 'phu_khong_tien_dao',
    actionType: 'teleport',
    actionLabel: 'Quyết Chiến Tiên Đảo',
    dialogues: [
      { speaker: 'Huyền Thiên Nữ Đế · Dao Quang', speakerRole: 'huyen_thien', text: 'Xiềng xích Nam Thiên Môn đã rạn nứt! Đạo hữu, hãy chém đứt Tử Tiêu Lôi Trận trên Phù Không Tiên Đảo để linh khí Thượng – Hạ lưỡng giới tương thông trở lại!' },
      { speaker: 'Thanh Vân Kiếm Tôn · Lăng Phong', speakerRole: 'kiem_ton', text: 'Thập Đại Tông Môn Hạ Giới hôm nay ngẩng đầu nhìn lên bầu trời đều thấy ánh kiếm của ngươi! Tiến lên đi!' },
    ],
    daoChoice: {
      prompt: 'Trước một kích toàn lực của Tử Tiêu Tinh Long mang theo uy áp Cửu Tiêu Thần Lôi, ngươi xuất chiêu cuối cùng với tâm niệm gì?',
      options: [
        { id: 'c15_chinh', stance: 'Chính Đạo', label: 'Một kiếm này vì thương sinh mở lối, vạn thế thái bình!', reflection: 'Hào quang thuần khiết xuyên thủng lôi vân, xiềng xích phong tỏa ba ngàn năm đứt đoạn từng khúc!' },
        { id: 'c15_ba', stance: 'Bá Đạo', label: 'Một kiếm này hỏi tội chư thiên — Thiên Đạo bất công, ta thay Thiên Đạo!', reflection: 'Tử Tiêu Tinh Long gầm lên thê lương, tinh huyết hóa thành mưa linh khí đổ xuống khắp Cửu Châu!' },
      ],
    },
    rewardStone: 5200,
    rewardTuVi: 21000,
    rewardHonKhi: 2400,
    rewardOre: 80,
    rewardSkillPoints: 6,
    unlockTitle: 'Trảm Long Kiếm Tôn',
  },
  {
    chapter: 16,
    title: 'Chương 16 · Độc Đoán Vạn Cổ, Đại La Chứng Đạo',
    arcName: 'Quyển V · Độc Đoán Vạn Cổ',
    epigraph: '“Ngoảnh đầu vạn cổ như sương khói,\nĐộc lập tiên phong tự tại tâm.”',
    novelProse: [
      'Khi xiềng xích Nam Thiên Môn tan biến, thác linh khí từ Cửu Thiên đổ xuống tưới mát rừng đào Lạc Hà, làm nở rộ vạn đóa sen trắng trên Vọng Nguyệt Trúc Hồ. Ba ngàn năm ân oán Tiên – Ma rốt cuộc khép lại dưới bước chân một người.',
      'Nhiều năm về sau, trong các quán trà Thanh Vân Hoàng Thành, đám thiếu niên tán tu mới nhập môn vẫn say sưa kể về truyền thuyết vị đạo tôn năm xưa đi ra từ thôn nhỏ, lúc đầu trong tay chỉ có vỏn vẹn một chiêu kiếm pháp thô sơ, từng bước đạp qua Băng Nguyên, Huyết Quan, Tiên Khư để đăng lâm tuyệt đỉnh.',
      'Còn ngươi đứng trên mỏm đá cao nhất Phù Không Tiên Đảo, gió tiên phất tà áo, mỉm cười nhìn biển mây cuồn cuộn — con đường Vô Thượng Đại La mới chỉ vừa bắt đầu!',
    ],
    summary: 'Chứng ngộ đỉnh phong: Đạt Đại Cảnh Giới Luyện Hư+ (Cảnh giới 6+), hoặc vượt Tiên Khư Tầng 10+, hoặc đạt 3,500 Lực Chiến để lưu danh Thiên Hạ Đệ Nhất!',
    objectiveLabel: 'Đạt Luyện Hư+ / Tiên Khư Tầng 10+ / LC 3,500+',
    targetMapId: 'phu_khong_tien_dao',
    actionType: 'open_tienkhu',
    actionLabel: 'Chứng Đạo Đỉnh Phong',
    dialogues: [
      { speaker: 'Thiên Cơ Lão Nhân', speakerRole: 'thien_co', text: 'Thiên Bảng Cửu Châu hôm nay khắc tên đạo hữu ở vị trí tối cao! Vạn cổ tu chân, mấy ai đi được trọn vẹn con đường từ cát bụi đến đỉnh Cửu Tiêu!' },
      { speaker: 'Chấp Sự Lý Mộc', speakerRole: 'ly_moc', text: 'Nhớ ngày nào ngươi còn đứng trước Mộc Nhân tập từng đường kiếm đầu tiên... Nay cả Thanh Vân Hoàng Thành đều lấy danh hiệu của ngươi làm niềm kiêu hãnh!' },
      { speaker: 'Ngư Ông · Trúc Hồ', speakerRole: 'ngu_ong', text: 'Ha ha, khi nào mỏi chân trên chín tầng trời thì cứ về Vọng Nguyệt Trúc Hồ uống với lão một chén trà sen nhé!' },
    ],
    daoChoice: {
      prompt: 'Đứng trên tuyệt đỉnh Thanh Vân Giới, nếu để lại một câu đạo ngôn trên Thiên Bảng cho hậu nhân, ngươi sẽ khắc chữ gì?',
      options: [
        { id: 'c16_chinh', stance: 'Chính Đạo', label: '“Đạo tại nhân tâm, tâm quang minh tắc vạn pháp thông.”', reflection: 'Đạo ngôn khắc vào đá tiên vạn năm bất diệt, soi sáng con đường cho muôn đời hậu bối!' },
        { id: 'c16_ba', stance: 'Bá Đạo', label: '“Tiên lộ phần cuối ai làm đỉnh? Gặp ta đại đạo cũng hóa không!”', reflection: 'Bá khí chấn động cổ kim, danh chấn Cửu Thiên Thập Địa!' },
        { id: 'c16_tieudao', stance: 'Tiêu Dao', label: '“Túy ngọa vân đoan tiếu nhân thế, vạn kiếp phù du nhất chén trà.”', reflection: 'Tiêu sái thoát tục, chân tiên tự tại giữa đất trời!' },
      ],
    },
    rewardStone: 8000,
    rewardTuVi: 36000,
    rewardHonKhi: 4000,
    rewardOre: 120,
    rewardSkillPoints: 8,
    unlockTitle: 'Thiên Hạ Đệ Nhất',
  },
];

// ============================================================================
// 10 THIÊN CƠ KỲ NGỘ LỤC — CƠ DUYÊN BÍ TRUYỆN LẤY CẢM HỨNG TỪ ĐẠI TIỂU THUYẾT
// ============================================================================
export const KY_NGO_CHRONICLES: KyNgoDef[] = [
  {
    id: 101,
    code: 'dao_nguyen_luc_binh',
    title: 'Kỳ Ngộ I · Lục Bình Dưới Gốc Đào Cổ',
    locationName: 'Lạc Hà Thôn · Rừng Đào',
    targetMapId: 'lac_ha_thon',
    epigraph: '“Bình xanh nhỏ giọt sương tinh tú, một đêm thúc chín thảo ngàn năm.”',
    novelLore:
      'Dưới rễ cây đào già trăm tuổi ở Lạc Hà Thôn, ngươi vô tình vấp phải một chiếc bình ngọc xanh chỉ bằng ngón tay cái. Mỗi đêm trăng sáng, cổ bình tự ngưng tụ một giọt Thanh Linh Dịch có thể khiến linh thảo khô héo bừng nở tức thì — y hệt cơ duyên nghịch thiên của bậc tán tu Hàn Lập thuở thiếu thời!',
    clueLabel: 'Tích lũy hoặc sở hữu Linh Thảo / luyện ít nhất 1 Đan Dược hoặc có từ 3 Thanh Linh Dịch',
    rewardStone: 220,
    rewardTuVi: 380,
    rewardHonKhi: 80,
    rewardSkillPoints: 1,
  },
  {
    id: 102,
    code: 'vong_nguyet_doan_kiem',
    title: 'Kỳ Ngộ II · Đoạn Kiếm Đáy Hồ Vọng Nguyệt',
    locationName: 'Vọng Nguyệt Trúc Hồ',
    targetMapId: 'vong_nguyet_ho',
    epigraph: '“Lưỡi câu vớt ánh trăng tan vỡ, bùn sâu ẩn giấu kiếm tiên xưa.”',
    novelLore:
      'Giữa đêm sương giăng mặt hồ Vọng Nguyệt, dây câu của ngươi bỗng nặng trĩu như kéo cả ngọn núi. Vớt lên không phải kim ngư mà là nửa thanh cổ kiếm rỉ sét quấn đầy rong sen, bên trong vẫn lưu lại một tia Thái Bạch Kiếm Khí chưa tắt suốt ngàn năm.',
    clueLabel: 'Buông cần câu cá tại Vọng Nguyệt Hồ thành công ít nhất 3 lần',
    rewardStone: 280,
    rewardTuVi: 520,
    rewardHonKhi: 110,
    rewardSkillPoints: 1,
  },
  {
    id: 103,
    code: 'cuu_van_dan_linh',
    title: 'Kỳ Ngộ III · Đan Thành Sinh Linh Trí',
    locationName: 'Tiên Sơn Động Phủ · Đan Phòng',
    targetMapId: 'thanh_van_thanh',
    epigraph: '“Khai lò sấm dậy hương mười dặm, tiên đan mọc cánh định trốn đi!”',
    novelLore:
      'Lúc mở nắp đỉnh đồng trong Động Phủ, một luồng khói tím hóa thành hình hạc nhỏ định vọt qua cửa sổ trốn mất! Ngươi nhanh tay chụp lấy mới hay đan dược khi chạm tới cực hạn sẽ tự sinh linh tính, nuốt vào một viên kinh mạch thông suốt như thần trợ.',
    clueLabel: 'Luyện chế thành công ít nhất 3 viên Đan Dược tại Động Phủ [I]',
    rewardStone: 360,
    rewardTuVi: 780,
    rewardHonKhi: 140,
    rewardSkillPoints: 1,
  },
  {
    id: 104,
    code: 'kinh_cuc_thien_thu',
    title: 'Kỳ Ngộ IV · Tàn Quyển Thiên Thư Trong Bụng Rồng',
    locationName: 'Kinh Cức Lâm · Bắc Lâm',
    targetMapId: 'kinh_cuc_lam',
    epigraph: '“Thiên địa bất nhân sô cẩu mệnh, một trang cổ tự ngộ chân nguyên.”',
    novelLore:
      'Sau khi đánh lui Thanh Tiêu Tinh Long ở cực bắc rừng Kinh Cức, trong hốc đá phủ rêu lộ ra một mảnh lụa vàng không cháy không rách. Chữ viết trên lụa nhìn thẳng thì mờ ảo, nhắm mắt dùng thần thức cảm nhận lại hóa thành vô số phù văn xoay chuyển.',
    clueLabel: 'Đánh bại Boss Thanh Tiêu Tinh Long (hoặc trảm đủ 15 yêu thú)',
    rewardStone: 420,
    rewardTuVi: 960,
    rewardHonKhi: 180,
    rewardSkillPoints: 1,
  },
  {
    id: 105,
    code: 'han_bang_cuu_vi',
    title: 'Kỳ Ngộ V · Tuyết Hồ Hộ Liên Hoa',
    locationName: 'Hàn Băng Nguyên · Huyền Băng Môn',
    targetMapId: 'han_bang_nguyen',
    epigraph: '“Bão tuyết ngàn năm chôn kiếm cốt, hồ tiên chín đuôi tặng băng liên.”',
    novelLore:
      'Giữa trận bão tuyết mù trời nơi Hàn Băng Nguyên, ngươi chia nửa bình linh lộ cứu một con bạch hồ bị thương bên vách băng. Bạch hồ hóa ra là linh thú tu luyện ngàn năm, trước khi biến mất vào sương tuyết đã nhả lại cho ngươi một cánh Băng Tâm Tuyết Liên tinh khiết.',
    clueLabel: 'Thu thập trên 12 Linh Khoáng hoặc nâng cấp Linh Thú đồng hành',
    rewardStone: 520,
    rewardTuVi: 1350,
    rewardHonKhi: 230,
    rewardSkillPoints: 1,
  },
  {
    id: 106,
    code: 'liet_duong_di_hoa',
    title: 'Kỳ Ngộ VI · Tàn Diễm Dưới Cát Vàng',
    locationName: 'Liệt Dương Sa Mạc · Cổ Môn',
    targetMapId: 'liet_duong_sa_mac',
    epigraph: '“Ba mươi năm hà đông hà tây, chớ khinh thiếu niên nghèo!”',
    novelLore:
      'Dưới nền đá nứt của Cổ Môn Liệt Dương, một đóa thanh liên hỏa diễm vẫn âm ỉ cháy giữa lòng cát suốt vạn năm. Một lão nhân tàn hồn từ chiếc nhẫn cổ bên bộ hài cốt cảm khái truyền lại cho ngươi bí quyết mượn Dị Hỏa rèn khí đến cực hạn!',
    clueLabel: 'Cường hóa bất kỳ trang bị nào lên +4 trở lên',
    rewardStone: 640,
    rewardTuVi: 1800,
    rewardHonKhi: 290,
    rewardSkillPoints: 2,
  },
  {
    id: 107,
    code: 'thien_nghich_chau',
    title: 'Kỳ Ngộ VII · Hạt Châu Nghịch Thiên Dưới Đáy Vực',
    locationName: 'Vạn Hồn Uyên · Trấn Hồn Bi',
    targetMapId: 'van_hon_uyen',
    epigraph: '“Thuận vi phàm, nghịch tắc tiên — chỉ tại tâm trung nhất niệm gian!”',
    novelLore:
      'Bên dưới làn sương tím Vạn Hồn Uyên, ngươi nhặt được một hạt châu đá xám khắc hoa văn mây xoáy ngược chiều kim đồng hồ. Giây phút nhỏ máu nhận chủ, không gian trong hạt châu mở ra mười trượng linh tuyền, tiếng đạo âm cổ xưa chấn động thức hải — phong tặng danh hiệu [Thiên Nghịch Đạo Tử]!',
    clueLabel: 'Bồi dưỡng tổng các tầng Tứ Linh Hồn Ấn (Tụ Hồn) đạt từ 3 tầng trở lên',
    rewardStone: 880,
    rewardTuVi: 2600,
    rewardHonKhi: 420,
    rewardSkillPoints: 2,
    unlockTitle: 'Thiên Nghịch Đạo Tử',
  },
  {
    id: 108,
    code: 'huyet_quan_doan_tinh',
    title: 'Kỳ Ngộ VIII · Lục Y Chuông Nhỏ Bên Đoạn Nhai',
    locationName: 'Huyết Vụ Quan · Đoạn Tình Nhai',
    targetMapId: 'huyet_vu_quan',
    epigraph: '“Cửu U Âm Linh chư thiên thần ma, dĩ ngã huyết khu phụng vi hy sinh...”',
    novelLore:
      'Trên vách đá cháy sém cạnh Huyết Vụ Ma Quan vẫn treo một chiếc chuông nhỏ hợp hoan bằng vàng đã vỡ một góc, mỗi khi gió thổi lại ngân lên khúc nhạc u sầu. Đó là kỷ vật của một nữ tử áo xanh năm xưa từng lấy thân mình chắn dưới tru tiên kiếm trận vì người nàng thương.',
    clueLabel: 'Trảm đủ 35 yêu ma hoặc tham gia đánh bại Boss tại Huyết Vụ Quan',
    rewardStone: 1100,
    rewardTuVi: 3400,
    rewardHonKhi: 520,
    rewardSkillPoints: 2,
  },
  {
    id: 109,
    code: 'tien_khu_hoang_de',
    title: 'Kỳ Ngộ IX · Dấu Chân Hoang Thiên Đế',
    locationName: 'Tiên Khư Cổ Điện · Đấu Trường',
    targetMapId: 'tien_khu_nguc',
    epigraph: '“Ai dám xưng vô địch, kẻ nào dám nói bất bại từ thời Thái Cổ?”',
    novelLore:
      'Trên phiến đá xanh nứt vỡ ở tầng giữa Tiên Khư Cổ Điện còn in đậm một dấu chân hướng thẳng về phía vực sâu vạn cổ. Chỉ cần đặt bàn chân lên vết tích ấy, một luồng chiến ý kinh thiên động địa truyền thẳng vào huyết quản khiến Lực Chiến bùng nổ!',
    clueLabel: 'Chinh phục Phó Bản Tiên Khư từ Tầng 4 trở lên',
    rewardStone: 1450,
    rewardTuVi: 4800,
    rewardHonKhi: 680,
    rewardSkillPoints: 2,
  },
  {
    id: 110,
    code: 'kiem_khai_thien_mon',
    title: 'Kỳ Ngộ X · Lão Kiếm Thần Áo Dê Trước Cổng Trời',
    locationName: 'Thiên Môn · Cổng Phi Thăng',
    targetMapId: 'thien_mon',
    epigraph: '“Trời không sinh ta Lý Thuần Cương, kiếm đạo vạn cổ như đêm dài — Kiếm Lai!”',
    novelLore:
      'Trước thềm mây Nam Thiên Môn, ngươi bắt gặp một lão già mặc áo da dê cũ nát ngồi gác chân uống rượu hồ lô. Lão chỉ cười khà một tiếng, tiện tay vẫy một cành trúc khô mà vạn thanh phi kiếm khắp Cửu Châu đồng loạt bay lên không trung cúi chào — truyền cho ngươi danh hiệu [Cửu Thiên Phi Thăng]!',
    clueLabel: 'Đạt Đại Cảnh Giới Nguyên Anh (Cảnh giới 4+) hoặc đạt từ 1,800 Lực Chiến trở lên',
    rewardStone: 2400,
    rewardTuVi: 8500,
    rewardHonKhi: 1100,
    rewardSkillPoints: 3,
    unlockTitle: 'Cửu Thiên Phi Thăng',
  },
];

export interface StoryProgressEval {
  current: number;
  target: number;
  done: boolean;
  subHint?: string;
  nextAction?: 'open_skills' | 'open_inventory' | 'open_tuhon' | 'open_tienkhu' | 'open_abode' | 'breakthrough';
}

export function evalStoryChapterProgress(s: PlayerSnapshot, chapter: number): StoryProgressEval {
  const maxEnh = Object.values(s.equipped).reduce((m, it) => Math.max(m, it?.enhanceLevel ?? 0), 0);
  const unlockedSkillsCount = Object.values(s.skillLevels).filter((lv) => lv > 0).length;
  const maxSoulLv = Object.values(s.soulSeals).reduce((m, v) => Math.max(m, v ?? 0), 0);

  switch (chapter) {
    case 1:
      return {
        current: Math.min(6, s.dummiesHit),
        target: 6,
        done: s.dummiesHit >= 6,
        subHint: s.tutorialStep <= 1 ? 'Gặp Chấp Sự Lý Mộc nhận Binh Khí trước rồi ra đánh Mộc Nhân' : undefined,
      };
    case 2:
      return { current: Math.min(5, s.mobsKilled), target: 5, done: s.mobsKilled >= 5 };
    case 3: {
      const done = s.fishCaught >= 2 || s.pillsCrafted >= 1;
      const totalHerbs = Object.values(s.abode.herbs).reduce((a, b) => a + (b ?? 0), 0);
      return {
        current: done ? 2 : Math.min(1, s.fishCaught),
        target: 2,
        done,
        subHint: !done
          ? `Đã câu ${s.fishCaught}/2 cá · Đã luyện ${s.pillsCrafted}/1 Linh Đan`
          : undefined,
        nextAction: !done && totalHerbs >= 2 ? 'open_abode' : undefined,
      };
    }
    case 4: {
      // Remember s.skillLevels includes both sets' slot 1 (2 keys at start), so >=3 keys means unlocked slot 2+!
      const learnedExtra = unlockedSkillsCount >= 3;
      const done = s.mobsKilled >= 10 && learnedExtra;
      const needSkillOnly = s.mobsKilled >= 10 && !learnedExtra;
      return {
        current: done ? 10 : Math.min(9, s.mobsKilled),
        target: 10,
        done,
        subHint: needSkillOnly
          ? 'Đã trảm đủ 10/10 yêu thú — bấm [K] Lĩnh Ngộ Chiêu thứ 2 để hoàn thành!'
          : !learnedExtra
            ? `Yêu thú ${Math.min(10, s.mobsKilled)}/10 · Cần mở thêm Chiêu [2] trong [K]`
            : undefined,
        nextAction: needSkillOnly ? (s.skillPoints > 0 ? 'open_skills' : s.tuVi >= s.tuViMax ? 'breakthrough' : undefined) : undefined,
      };
    }
    case 5:
      return {
        current: Math.min(2, s.realmIndex),
        target: 2,
        done: s.realmIndex >= 2,
        subHint: s.realmIndex < 2 && s.tuVi >= s.tuViMax ? 'Tu Vi đã đầy 100% — bấm Độ Kiếp đột phá ngay!' : undefined,
        nextAction: s.realmIndex < 2 && s.tuVi >= s.tuViMax ? 'breakthrough' : undefined,
      };
    case 6: {
      const done = s.mobsKilled >= 18 && maxEnh >= 3;
      const needEnhOnly = s.mobsKilled >= 18 && maxEnh < 3;
      return {
        current: done ? 18 : Math.min(17, s.mobsKilled),
        target: 18,
        done,
        subHint: needEnhOnly
          ? `Đã trảm đủ 18/18 yêu thú — mở Hành Trang [B] rèn trang bị lên +3 (hiện +${maxEnh})!`
          : maxEnh < 3
            ? `Yêu thú ${Math.min(18, s.mobsKilled)}/18 · Cường hóa trang bị +${maxEnh}/+3`
            : undefined,
        nextAction: needEnhOnly ? 'open_inventory' : undefined,
      };
    }
    case 7:
      return { current: Math.min(28, s.mobsKilled), target: 28, done: s.mobsKilled >= 28 };
    case 8: {
      const done = s.realmIndex >= 3 || maxSoulLv >= 2;
      return {
        current: done ? 3 : Math.min(2, Math.max(s.realmIndex, maxSoulLv + 1)),
        target: 3,
        done,
        subHint: !done ? `Cảnh giới ${s.realmIndex}/3 (Kim Đan) hoặc Tụ Hồn Tầng ${maxSoulLv}/2` : undefined,
        nextAction: !done && s.tuVi >= s.tuViMax ? 'breakthrough' : !done && s.honKhi >= 35 ? 'open_tuhon' : undefined,
      };
    }
    case 9:
      return { current: Math.min(3, s.tienKhuFloor), target: 3, done: s.tienKhuFloor >= 3, nextAction: s.tienKhuFloor < 3 ? 'open_tienkhu' : undefined };
    case 10: {
      const done = s.mobsKilled >= 40 || (s.bestiary.boss_van_hon ?? 0) >= 1;
      return { current: done ? 40 : Math.min(39, s.mobsKilled), target: 40, done };
    }
    case 11: {
      const bossMa = (s.bestiary.boss_long_uyen ?? 0) + (s.bestiary.boss_dia_hoa ?? 0);
      const done = s.mobsKilled >= 55 || bossMa >= 1;
      return { current: done ? 55 : Math.min(54, s.mobsKilled), target: 55, done };
    }
    case 12: {
      const done = s.realmIndex >= 4 || s.combatPower >= 1400;
      return {
        current: done ? 4 : Math.min(3, s.realmIndex),
        target: 4,
        done,
        subHint: !done ? `Cảnh giới ${s.realmIndex}/4 (Nguyên Anh) hoặc Lực Chiến ${s.combatPower}/1,400` : undefined,
        nextAction: !done && s.tuVi >= s.tuViMax ? 'breakthrough' : undefined,
      };
    }
    case 13: {
      const done = s.tienKhuFloor >= 5 || maxEnh >= 5;
      return {
        current: done ? 5 : Math.min(4, Math.max(s.tienKhuFloor, maxEnh)),
        target: 5,
        done,
        subHint: !done ? `Tiên Khư Tầng ${s.tienKhuFloor}/5 hoặc Rèn trang bị +${maxEnh}/+5` : undefined,
        nextAction: !done ? (maxEnh >= 4 && s.linhKhoang >= 6 ? 'open_inventory' : 'open_tienkhu') : undefined,
      };
    }
    case 14: {
      const done = s.realmIndex >= 5 || s.combatPower >= 2200;
      return {
        current: done ? 5 : Math.min(4, s.realmIndex),
        target: 5,
        done,
        subHint: !done ? `Cảnh giới ${s.realmIndex}/5 (Hóa Thần) hoặc Lực Chiến ${s.combatPower}/2,200` : undefined,
        nextAction: !done && s.tuVi >= s.tuViMax ? 'breakthrough' : undefined,
      };
    }
    case 15: {
      const upperBoss = (s.bestiary.boss_tu_tieu ?? 0) + (s.bestiary.boss_thien_mon ?? 0);
      const done = upperBoss >= 1 || s.mobsKilled >= 80 || s.tienKhuFloor >= 8;
      return {
        current: done ? 80 : Math.min(79, s.mobsKilled),
        target: 80,
        done,
        subHint: !done ? `Yêu thú ${s.mobsKilled}/80 · Tiên Khư Tầng ${s.tienKhuFloor}/8 · Trảm Boss Thượng Giới ${upperBoss}/1` : undefined,
      };
    }
    case 16: {
      const done = s.realmIndex >= 6 || s.tienKhuFloor >= 10 || s.combatPower >= 3500;
      return {
        current: done ? 1 : 0,
        target: 1,
        done,
        subHint: !done ? `Cảnh giới ${s.realmIndex}/6 · Tiên Khư Tầng ${s.tienKhuFloor}/10 · Lực Chiến ${s.combatPower}/3,500` : undefined,
      };
    }
    default:
      return { current: 1, target: 1, done: true };
  }
}

export function evalKyNgoProgress(s: PlayerSnapshot, kyNgoId: number): { current: number; target: number; done: boolean } {
  const maxEnh = Object.values(s.equipped).reduce((m, it) => Math.max(m, it?.enhanceLevel ?? 0), 0);
  const totalSoulLvs = Object.values(s.soulSeals).reduce((acc, v) => acc + (v ?? 0), 0);
  const totalHerbs = Object.values(s.abode.herbs).reduce((acc, v) => acc + (v ?? 0), 0);

  switch (kyNgoId) {
    case 101: {
      const done = s.pillsCrafted >= 1 || totalHerbs >= 2 || s.abode.linhLoCount >= 3;
      return { current: done ? 1 : 0, target: 1, done };
    }
    case 102:
      return { current: Math.min(3, s.fishCaught), target: 3, done: s.fishCaught >= 3 };
    case 103:
      return { current: Math.min(3, s.pillsCrafted), target: 3, done: s.pillsCrafted >= 3 };
    case 104: {
      const done = (s.bestiary.boss_thanh_tieu ?? 0) >= 1 || s.mobsKilled >= 15;
      return { current: done ? 15 : Math.min(14, s.mobsKilled), target: 15, done };
    }
    case 105: {
      const done = s.linhKhoang >= 12 || s.petLevel >= 2;
      return { current: done ? 12 : Math.min(11, s.linhKhoang), target: 12, done };
    }
    case 106:
      return { current: Math.min(4, maxEnh), target: 4, done: maxEnh >= 4 };
    case 107:
      return { current: Math.min(3, totalSoulLvs), target: 3, done: totalSoulLvs >= 3 };
    case 108: {
      const done = s.mobsKilled >= 35 || (s.bestiary.boss_long_uyen ?? 0) >= 1;
      return { current: done ? 35 : Math.min(34, s.mobsKilled), target: 35, done };
    }
    case 109:
      return { current: Math.min(4, s.tienKhuFloor), target: 4, done: s.tienKhuFloor >= 4 };
    case 110: {
      const done = s.realmIndex >= 4 || s.combatPower >= 1800;
      return { current: done ? 4 : Math.min(3, s.realmIndex), target: 4, done };
    }
    default:
      return { current: 0, target: 1, done: false };
  }
}
