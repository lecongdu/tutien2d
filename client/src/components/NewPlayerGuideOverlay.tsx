import React, { useEffect, useState } from 'react';
import type { PlayerSnapshot } from '../../../shared/types.js';
import { getSect, isSkillUnlocked } from '../../../shared/sects.js';
import { subscribeAuthenticSheets } from '../engine/authenticSheetAtlas.js';
import { getPixelIconUrl, getSkillIconKey } from '../engine/pixelArtAtlas.js';

interface NewPlayerGuideOverlayProps {
  self: PlayerSnapshot;
  autoBattle: boolean;
  onWalkToLyMoc: () => void;
  onPracticeDummy: () => void;
  onOpenSkills: () => void;
  onOpenWorldMap: () => void;
  onToggleAuto: () => void;
  onBreakthrough: () => void;
}

export const NewPlayerGuideOverlay: React.FC<NewPlayerGuideOverlayProps> = ({
  self,
  autoBattle,
  onWalkToLyMoc,
  onPracticeDummy,
  onOpenSkills,
  onOpenWorldMap,
  onToggleAuto,
  onBreakthrough,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [, setSheetTick] = useState(0);
  useEffect(() => subscribeAuthenticSheets(() => setSheetTick((v) => v + 1)), []);

  // Only display interactive tutorial for new cultivators (Steps 1..4) unless they haven't unlocked skill [2] yet
  const activeSectId = self.activeSet === 1 ? self.sectId : self.secondarySectId;
  const sect = getSect(activeSectId);
  const starterSkill = sect.skills[1];
  const secondSkill = sect.skills[2];
  const unlockedSecond = secondSkill ? isSkillUnlocked(secondSkill, self.skillLevels) : true;

  if (self.tutorialStep >= 5 && unlockedSecond) {
    return null;
  }

  const starterIcon = getPixelIconUrl(
    getSkillIconKey(starterSkill.castKind, starterSkill.element, starterSkill.id),
    starterSkill.colorPrimary,
    starterSkill.colorSecondary
  );
  const secondIcon = secondSkill
    ? getPixelIconUrl(
        getSkillIconKey(secondSkill.castKind, secondSkill.element, secondSkill.id),
        secondSkill.colorPrimary,
        secondSkill.colorSecondary
      )
    : starterIcon;

  const canBreak = self.tuVi >= self.tuViMax;
  const effectiveStep =
    self.tutorialStep <= 1
      ? 1
      : self.tutorialStep === 2
        ? 2
        : !unlockedSecond || self.tutorialStep === 3
          ? 3
          : 4;

  let stepTitle = 'Bước 1/4 · Nhập Môn Vấn Đạo';
  let bodyText: React.ReactNode = null;
  let ctaLabel = 'Tự Chạy Gặp Lý Mộc';
  let onCta = onWalkToLyMoc;
  let badgeIcon = starterIcon;

  if (effectiveStep === 1) {
    stepTitle = 'Bước 1/4 · Gặp Chấp Sự Lý Mộc';
    bodyText = (
      <>
        Chào mừng tới <b style={{ color: '#fde68a' }}>Thanh Vân Hoàng Thành</b>! Dùng{' '}
        <b style={{ color: '#5eead4' }}>WASD</b> hoặc <b style={{ color: '#5eead4' }}>Click chuột xuống đất</b> đi theo
        mũi tên vàng gặp <b style={{ color: '#fde047' }}>Chấp Sự Lý Mộc</b> chọn/nhận Pháp Khí Tân Thủ.
      </>
    );
    ctaLabel = 'Tự Đi Gặp Chấp Sự Lý Mộc';
    onCta = onWalkToLyMoc;
  } else if (effectiveStep === 2) {
    const hits = Math.min(3, self.dummiesHit);
    stepTitle = `Bước 2/4 · Thử Chiêu Bản Mệnh (${hits}/3)`;
    bodyText = (
      <>
        Mới lập tài khoản đạo hữu sở hữu <b style={{ color: '#fde68a' }}>[Space] Đòn thường</b> và{' '}
        <b style={{ color: sect.accentColor }}>1 Chiêu Bản Mệnh [Phím 1]: {starterSkill.name}</b>. Hãy lại gần{' '}
        <b style={{ color: '#fde047' }}>Mộc Nhân</b> bấm <b>[Phím 1]</b> 3 lần!{' '}
        <span style={{ color: '#94a3b8' }}>(Nhấn [Shift] để Lướt né)</span>
      </>
    );
    ctaLabel = `Tới Đánh Mộc Nhân (${hits}/3)`;
    onCta = onPracticeDummy;
  } else if (effectiveStep === 3) {
    stepTitle = 'Bước 3/4 · Lĩnh Ngộ Chiêu Thứ 2 [K]';
    badgeIcon = secondIcon;
    bodyText = (
      <>
        Ngộ tính tuyệt hảo! Đạo hữu nhận được <b style={{ color: '#4ade80' }}>+1 Điểm Kỹ Năng</b>. Nhấn phím{' '}
        <b style={{ color: '#fde047' }}>[K]</b> chọn chiêu{' '}
        <b style={{ color: sect.accentColor }}>[2] {secondSkill?.name}</b> và bấm <b>Lĩnh Ngộ</b> để mở khóa chiêu mới!
      </>
    );
    ctaLabel = 'Mở Kỹ Năng [K] Học Chiêu [2]';
    onCta = onOpenSkills;
  } else {
    const kills = Math.min(5, self.mobsKilled);
    stepTitle = canBreak ? 'Bước 4/4 · Đột Phá Cảnh Giới!' : `Bước 4/4 · Xuất Thành Luyện Khí (${kills}/5)`;
    badgeIcon = secondIcon;
    bodyText = canBreak ? (
      <>
        Tu Vi đã viên mãn <b style={{ color: '#fde047' }}>100%</b>! Nhấn nút <b style={{ color: '#4ade80' }}>Đột Phá</b>{' '}
        để tăng tầng Cảnh Giới và nhận thêm <b style={{ color: '#4ade80' }}>Điểm Kỹ Năng</b> mở khóa các chiêu 3–6!
      </>
    ) : self.mapId === 'thanh_van_thanh' ? (
      <>
        Đã mở khóa 2 chiêu của <b style={{ color: sect.accentColor }}>{sect.name}</b>! Mở{' '}
        <b style={{ color: '#fde047' }}>Bản Đồ [M]</b> sang <b style={{ color: '#5eead4' }}>Kinh Cức Lâm</b> hoặc{' '}
        <b style={{ color: '#5eead4' }}>Tụ Linh Bí Cảnh</b> rồi bật <b>[H] Tự Đánh</b> tích Tu Vi!
      </>
    ) : (
      <>
        Đang ở khu lịch luyện! Bật <b style={{ color: '#fde047' }}>[H] Tự Đánh</b> (hoặc dùng <b>Space + Phím 1, 2</b>)
        hạ yêu thú ({kills}/5) tích đủ Tu Vi để <b>Đột Phá</b> mở các chiêu tiếp theo!
      </>
    );
    ctaLabel = canBreak
      ? 'Độ Kiếp / Đột Phá Ngay!'
      : self.mapId === 'thanh_van_thanh'
        ? 'Mở Bản Đồ Truyền Tống [M]'
        : autoBattle
          ? 'Đang Bật Tự Đánh [H]'
          : 'Bật Tự Động Luyện Quái [H]';
    onCta = canBreak ? onBreakthrough : self.mapId === 'thanh_van_thanh' ? onOpenWorldMap : onToggleAuto;
  }

  return (
    <div
      style={{
        position: 'fixed',
        left: 14,
        bottom: 92,
        width: collapsed ? 228 : 336,
        zIndex: 34,
        pointerEvents: 'auto',
        transition: 'width 0.16s ease',
      }}
    >
      <div
        className="xk-panel"
        style={{
          overflow: 'hidden',
          border: '1.5px solid #ecc97e',
          background: 'linear-gradient(180deg, rgba(13, 21, 36, 0.96), rgba(8, 13, 24, 0.97))',
          boxShadow: '0 8px 26px rgba(0, 0, 0, 0.78), 0 0 14px rgba(236, 201, 126, 0.22)',
        }}
      >
        {/* Header styled with authentic hud3_quest_header.png */}
        <div
          onClick={() => setCollapsed((c) => !c)}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '6px 10px',
            backgroundImage: 'url(/assets/tvk/hud3_quest_header.png)',
            backgroundSize: '100% 100%',
            borderBottom: collapsed ? 'none' : '1px solid rgba(236, 201, 126, 0.35)',
            cursor: 'pointer',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11.5, fontWeight: 800, color: '#fef08a', textShadow: '0 1px 3px #000' }}>
            <img src="/assets/tvk/npc_finder_icon.png" alt="" style={{ width: 14, height: 14, imageRendering: 'pixelated' }} />
            Tân Thủ Chỉ Dẫn · {stepTitle.split('·')[0].trim()}
          </span>
          <span style={{ color: '#fde68a', fontSize: 11, fontWeight: 800 }}>
            {collapsed ? '▲' : '▼'}
          </span>
        </div>

        {!collapsed && (
          <div style={{ padding: '9px 11px', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', gap: 9, alignItems: 'flex-start' }}>
              {/* Authentic Daoist Elder Guide Portrait + Gold Ring */}
              <div style={{ position: 'relative', width: 52, height: 52, flexShrink: 0 }}>
                <img
                  src="/assets/tvk/tvk_chibi_guide_bust.png"
                  alt="Chấp Sự Dẫn Lộ"
                  style={{
                    width: 48,
                    height: 48,
                    margin: 2,
                    borderRadius: '50%',
                    objectFit: 'cover',
                    objectPosition: 'center top',
                    imageRendering: 'pixelated',
                    background: '#0e1729',
                  }}
                />
                <img
                  src="/assets/tvk/chat_avatar_frame_gold.png"
                  alt=""
                  style={{ position: 'absolute', inset: 0, width: 52, height: 52, pointerEvents: 'none' }}
                />
                <img
                  src={badgeIcon}
                  alt=""
                  style={{
                    position: 'absolute',
                    right: -2,
                    bottom: -2,
                    width: 20,
                    height: 20,
                    borderRadius: 4,
                    border: '1px solid #fde047',
                    imageRendering: 'pixelated',
                  }}
                />
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#fde047', marginBottom: 3 }}>{stepTitle}</div>
                <div style={{ fontSize: 11.2, color: '#e2e8f0', lineHeight: 1.45 }}>{bodyText}</div>
              </div>
            </div>

            {/* 1-Click Action Button */}
            <button
              onClick={onCta}
              style={{
                width: '100%',
                padding: '7px 10px',
                border: 'none',
                borderRadius: 4,
                background: 'url(/assets/tvk/hud3_button_amber.png) center / 100% 100% no-repeat',
                color: '#fffbeb',
                fontWeight: 800,
                fontSize: 12,
                textShadow: '0 1px 3px rgba(0,0,0,0.92)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
              }}
            >
              {effectiveStep === 3 && (
                <img src="/assets/tvk/plus_skill.png" alt="" style={{ width: 14, height: 14, imageRendering: 'pixelated' }} />
              )}
              {ctaLabel}
            </button>

            {/* Compact Control Cheat-Sheet for Brand-New Players */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '3px 7px',
                paddingTop: 6,
                borderTop: '1px solid rgba(184, 142, 76, 0.24)',
                fontSize: 9.8,
                color: '#94a3b8',
              }}
            >
              <span><b style={{ color: '#fde68a' }}>WASD/Click:</b> Đi</span>
              <span><b style={{ color: '#fde68a' }}>Space:</b> Đánh</span>
              <span><b style={{ color: '#5eead4' }}>Phím 1:</b> Chiêu</span>
              <span><b style={{ color: '#38bdf8' }}>Shift:</b> Lướt</span>
              <span><b style={{ color: '#4ade80' }}>K:</b> Mở chiêu</span>
              <span><b style={{ color: '#fbbf24' }}>M:</b> Bản đồ</span>
              <span><b style={{ color: '#f472b6' }}>H:</b> Auto</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
