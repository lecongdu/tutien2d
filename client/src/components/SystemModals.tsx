import React, { useEffect, useState } from 'react';
import type { PlayerSnapshot } from '../../../shared/types.js';
import {
  BESTIARY_LIST,
  FABAOS,
  GIFTCODES,
  HERBS,
  PETS,
  PILL_RECIPES,
  QUESTS,
  SHOP_OFFERS,
  type FabaoId,
  type PetId,
} from '../../../shared/systems.js';
import { RARITY_META } from '../../../shared/items.js';
import { formatRealmLabel } from '../../../shared/realms.js';
import { MAP_DEFS } from '../../../shared/maps.js';
import type { AutoTrainSettings } from '../engine/GameCanvas.js';
import { getSheetImage, subscribeAuthenticSheets } from '../engine/authenticSheetAtlas.js';
import { getBestiaryMobIconUrl, getPixelIconUrl } from '../engine/pixelArtAtlas.js';
import type { ActiveModal } from './GameModals.js';

interface SystemModalsProps {
  modal: ActiveModal;
  self: PlayerSnapshot;
  autoBattle: boolean;
  autoSettings: AutoTrainSettings;
  bgmOn: boolean;
  onClose: () => void;
  onOpenModal: (m: ActiveModal) => void;
  onPlantHerb: (plotIndex: number, herbId: string) => void;
  onAccelerateHerb: (plotIndex: number) => void;
  onHarvestHerb: (plotIndex: number) => void;
  onCraftPill: (recipeId: string) => void;
  onSelectFabao: (id: FabaoId) => void;
  onSelectPet: (id: PetId) => void;
  onUpgradePet: () => void;
  onClaimQuest: (questId: string) => void;
  onBuyOffer: (offerId: string) => void;
  onRedeemCode: (code: string) => void;
  onSummonWorldBoss: () => void;
  onFishCast: () => void;
  onOptimizeGear: () => void;
  onPartyAction: (action: 'create' | 'join' | 'leave') => void;
  onChangeAutoSettings: (next: AutoTrainSettings) => void;
  onToggleAuto: () => void;
  onToggleBgm: () => void;
  onToggleBatterySaver: () => void;
  onLogout: () => void;
}

export const SystemModals: React.FC<SystemModalsProps> = ({
  modal,
  self,
  autoBattle,
  autoSettings,
  bgmOn,
  onClose,
  onOpenModal,
  onPlantHerb,
  onAccelerateHerb,
  onHarvestHerb,
  onCraftPill,
  onSelectFabao,
  onSelectPet,
  onUpgradePet,
  onClaimQuest,
  onBuyOffer,
  onRedeemCode,
  onSummonWorldBoss,
  onFishCast,
  onOptimizeGear,
  onPartyAction,
  onChangeAutoSettings,
  onToggleAuto,
  onToggleBgm,
  onToggleBatterySaver,
  onLogout,
}) => {
  const [, setSheetTick] = useState(0);
  useEffect(() => subscribeAuthenticSheets(() => setSheetTick((v) => v + 1)), []);

  if (!modal) return null;

  if (modal.kind === 'system_menu') {
    const rowBtn = (label: string, icon: React.ReactNode, hotkey: string | null, onClick: () => void) => (
      <button
        onClick={onClick}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 10px',
          borderRadius: 4,
          background: 'rgba(20, 29, 46, 0.72)',
          border: '1px solid rgba(184, 142, 76, 0.2)',
          color: '#f1f5f9',
          fontSize: 12.5,
          fontWeight: 700,
          cursor: 'pointer',
          transition: 'all 0.12s',
        }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>{icon} {label}</span>
        {hotkey && (
          <span
            style={{
              padding: '1px 6px',
              borderRadius: 3,
              background: '#0d1320',
              border: '1px solid rgba(184,142,76,0.45)',
              fontSize: 10,
              color: '#cbd5e1',
            }}
          >
            {hotkey}
          </span>
        )}
      </button>
    );

    const pxIco = (key: string) => (
      <img src={getPixelIconUrl(key)} alt="" style={{ width: 17, height: 17, imageRendering: 'pixelated', flexShrink: 0 }} />
    );

    return (
      <div className="modal-overlay" onClick={onClose}>
        <div className="xk-panel modal-box" style={{ width: 930 }} onClick={(e) => e.stopPropagation()}>
          {/* Exact Thanh Vân Ký Danh Mục Hoàng Thành Centered Riveted Gold Plaque + Cloud Corners */}
          <div style={{ display: 'flex', justifyContent: 'center', position: 'relative', borderBottom: '1px solid rgba(184,142,76,0.45)', padding: '10px 16px' }}>
            <img src="/assets/tvk/ui_cloud_corner.png" alt="" style={{ position: 'absolute', left: 10, top: 8, width: 28, height: 28, imageRendering: 'pixelated', opacity: 0.9 }} />
            <div
              style={{
                width: 268,
                height: 38,
                background: "url('/assets/tvk/plaque_title_riveted.png') center / 100% 100% no-repeat",
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: 'var(--font-serif)',
                fontSize: 15.5,
                fontWeight: 800,
                color: '#fef08a',
                textShadow: '0 1px 3px #000',
              }}
            >
              Danh Mục Hoàng Thành
            </div>
            <button
              className="xk-btn xk-btn-danger"
              style={{ position: 'absolute', right: 14, top: 11, padding: '4px 8px' }}
              onClick={onClose}
            >
              ✕
            </button>
          </div>

          <div className="modal-body" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              <div style={{ fontWeight: 800, fontSize: 12.5, color: '#fde68a', borderBottom: '1px solid rgba(184,142,76,0.35)', paddingBottom: 5 }}>Tu luyện & Chiến đấu</div>
              {rowBtn('Kỹ năng', pxIco('sys_skills'), 'K', () => onOpenModal({ kind: 'skills' }))}
              {rowBtn('Pháp bảo', pxIco('hud_fabao'), 'O', () => onOpenModal({ kind: 'fabao' }))}
              {rowBtn('Rèn trang bị', pxIco('ui_forge'), null, () => onOpenModal({ kind: 'inventory' }))}
              {rowBtn('Tối ưu đồ', pxIco('ui_armor'), null, () => { onOptimizeGear(); onClose(); })}
              {rowBtn('Độ Kiếp', pxIco('hud_breakthrough'), null, () => onOpenModal({ kind: 'inventory' }))}
              {rowBtn('Đồ giám', pxIco('ui_tome'), 'U', () => onOpenModal({ kind: 'bestiary' }))}
              {rowBtn('Cài đặt Train', pxIco('set_auto'), 'H', () => onOpenModal({ kind: 'auto_settings' }))}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              <div style={{ fontWeight: 800, fontSize: 12.5, color: '#fde68a', borderBottom: '1px solid rgba(184,142,76,0.35)', paddingBottom: 5 }}>Hành trình & Săn Boss</div>
              {rowBtn('Tiểu Thuyết 16 Chương', pxIco('sys_story'), 'L', () => onOpenModal({ kind: 'story' }))}
              {rowBtn('Nhiệm vụ · Truy nã', pxIco('ui_quest'), 'J', () => onOpenModal({ kind: 'quests' }))}
              {rowBtn('Cẩm nang NPC', pxIco('npc_finder'), null, () => onOpenModal({ kind: 'npc_list' }))}
              {rowBtn('Bản đồ', pxIco('ui_map'), 'M', () => onOpenModal({ kind: 'world_map' }))}
              {rowBtn('Boss 21:00', pxIco('sys_boss_gong'), null, () => onOpenModal({ kind: 'world_boss' }))}
              {rowBtn('Tiên Khư (15 Tầng)', pxIco('hud_tienkhu'), null, () => onOpenModal({ kind: 'tienkhu' }))}
              {rowBtn('Tổ đội (4 người)', pxIco('sys_party'), null, () => onOpenModal({ kind: 'party' }))}
              {rowBtn('Ngư Đạo Câu Cá', pxIco('ui_fishing'), null, () => { onFishCast(); onClose(); })}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              <div style={{ fontWeight: 800, fontSize: 12.5, color: '#fde68a', borderBottom: '1px solid rgba(184,142,76,0.35)', paddingBottom: 5 }}>Động phủ & Giao dịch</div>
              {rowBtn('Động phủ', pxIco('sys_abode'), 'I', () => onOpenModal({ kind: 'abode' }))}
              {rowBtn('Hoán Bảo Đài', pxIco('sys_auction'), 'G', () => onOpenModal({ kind: 'auction' }))}
              {rowBtn(self.unreadMails > 0 ? `Hòm thư (${self.unreadMails})` : 'Hòm thư', pxIco('mail_seal'), null, () => onOpenModal({ kind: 'mail' }))}
              {rowBtn('Hảo hữu', pxIco('sys_bust'), null, () => onOpenModal({ kind: 'friends' }))}
              {rowBtn('Cửa hàng Vạn Bảo', pxIco('hud_shop'), 'P', () => onOpenModal({ kind: 'shop' }))}
              {rowBtn('Tụ Hồn', pxIco('hud_tuhon'), null, () => onOpenModal({ kind: 'tuhon' }))}
              {rowBtn('Linh Thú đồng hành', pxIco('hud_pet'), null, () => onOpenModal({ kind: 'pet' }))}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              <div style={{ fontWeight: 800, fontSize: 12.5, color: '#fde68a', borderBottom: '1px solid rgba(184,142,76,0.35)', paddingBottom: 5 }}>Tiện ích & Cẩm nang</div>
              {rowBtn('Bách Khoa', pxIco('sys_wiki'), null, () => onOpenModal({ kind: 'wiki' }))}
              {rowBtn('Nhân Vật + Túi', pxIco('sys_char'), 'C+B', () => onOpenModal({ kind: 'inventory' }))}
              {rowBtn('Tiết kiệm pin', pxIco('set_display'), null, () => { onToggleBatterySaver(); onClose(); })}
              {rowBtn('Thiên Bảng BXH', pxIco('hud_bxh'), 'Y', () => onOpenModal({ kind: 'leaderboard' }))}
              {rowBtn(`Nhạc Cổ Cầm: ${bgmOn ? 'Bật' : 'Tắt'}`, pxIco('hud_audio'), null, onToggleBgm)}
              {rowBtn(`Tự Động Train: ${autoBattle ? 'Bật' : 'Tắt'}`, pxIco('auto_h'), null, () => { onToggleAuto(); onClose(); })}
              {rowBtn('Đổi Nhân Vật', pxIco('set_general'), null, onLogout)}
            </div>
          </div>

          {/* Exact Bottom Footer Strip matching steps/93/media_0.png */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '9px 16px',
              borderTop: '1px solid rgba(184,142,76,0.35)',
              background: 'rgba(9, 13, 22, 0.92)',
              fontSize: 11.5,
              color: '#94a3b8',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <img src="/assets/tvk/footer_chibi_mascot.png" alt="" style={{ width: 22, height: 22, borderRadius: '50%', objectFit: 'cover', objectPosition: 'center top', border: '1px solid rgba(236,201,126,0.6)' }} />
              <span><b style={{ color: '#fde68a', textDecoration: 'underline' }}>VI</b> / EN / 中文 / 日本語</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#cbd5e1' }}>
                <img src="/assets/tvk/icon_zalo_px.png" alt="" style={{ width: 16, height: 16, imageRendering: 'pixelated' }} />
                Cộng Đồng
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#cbd5e1' }}>
                <img src="/assets/tvk/icon_gop_y.png" alt="" style={{ width: 16, height: 16, imageRendering: 'pixelated' }} />
                Góp Ý
              </span>
            </span>
            <span>Esc: Đóng cửa sổ · [T]: Chat KTG · [F2]: Đổi Bộ Vũ Khí</span>
            <button className="xk-btn xk-btn-crimson" onClick={() => onOpenModal({ kind: 'giftcode' })}>
              <img src="/assets/tvk/ico_uu_dai.png" alt="" style={{ width: 15, height: 15, imageRendering: 'pixelated' }} /> Giftcode
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (modal.kind === 'abode') {
    return (
      <AbodeModalInner
        self={self}
        onClose={onClose}
        onPlant={onPlantHerb}
        onAccelerate={onAccelerateHerb}
        onHarvest={onHarvestHerb}
        onCraft={onCraftPill}
      />
    );
  }

  if (modal.kind === 'fabao') {
    return (
      <div className="modal-overlay" onClick={onClose}>
        <div className="xk-panel modal-box" style={{ width: 860 }} onClick={(e) => e.stopPropagation()}>
          <div className="modal-header">
            <div className="modal-title">4 Bản Mệnh Pháp Bảo [O] & Phù Bảo [F]</div>
            <button className="xk-btn xk-btn-danger" style={{ padding: '4px 8px' }} onClick={onClose}>✕</button>
          </div>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, color: '#cbd5e1' }}>
              <span>Phím <b style={{ color: '#fde047' }}>[R]</b> kích hoạt Bản Mệnh Pháp Bảo · Phím <b style={{ color: '#fb923c' }}>[F]</b> kích hoạt Thiên Lôi Phù Bảo (Độ bền: <b>{self.phuBaoDurability}/100</b>)</span>
              <span style={{ color: '#5eead4', fontWeight: 700 }}>◆ {self.linhThach} Linh Thạch</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {FABAOS.map((fb) => {
                const owned = self.unlockedFabaos.includes(fb.id);
                const active = self.activeFabaoId === fb.id;
                return (
                  <div
                    key={fb.id}
                    className="xk-panel"
                    style={{
                      padding: 13,
                      borderColor: active ? '#fde047' : owned ? fb.colorPrimary : 'rgba(184,142,76,0.32)',
                      display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 8,
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                        <div style={{ position: 'relative', width: 56, height: 56, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <img src="/assets/tvk/slot_frame_empty.png" alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', imageRendering: 'pixelated' }} />
                          <img src={getPixelIconUrl(`fabao_${fb.id}`)} alt={fb.name} style={{ width: 42, height: 42, imageRendering: 'pixelated', position: 'relative', zIndex: 1 }} />
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontWeight: 800, fontSize: 15, color: fb.colorPrimary }}>{fb.name}</span>
                            <span style={{ fontSize: 10.5, color: '#fde68a' }}>{fb.title}</span>
                          </div>
                          <p style={{ fontSize: 11.5, color: '#cbd5e1', margin: '4px 0 0' }}>{fb.desc}</p>
                        </div>
                      </div>
                      <div style={{ fontSize: 11.5, color: '#4ade80', marginTop: 7 }}>• Nội tại: {fb.passiveDesc}</div>
                      <div style={{ fontSize: 11.5, color: '#fde047', marginTop: 3 }}>• Chủ động: {fb.activeDesc}</div>
                    </div>
                    <button
                      className={`xk-btn ${active ? 'xk-btn-jade' : 'xk-btn-gold'}`}
                      onClick={() => onSelectFabao(fb.id)}
                    >
                      {active ? '✓ Đang Trang Bị [R]' : owned ? 'Trang Bị Pháp Bảo Này' : `Luyện Chế (${fb.unlockCost} Linh Thạch)`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (modal.kind === 'pet') {
    const upgradeCost = 75 * self.petLevel;
    return (
      <div className="modal-overlay" onClick={onClose}>
        <div className="xk-panel modal-box" style={{ width: 840 }} onClick={(e) => e.stopPropagation()}>
          <div className="modal-header">
            <div className="modal-title">Linh Thú Đồng Hành — Tự Chiến Đấu Cùng Đạo Hữu</div>
            <button className="xk-btn xk-btn-danger" style={{ padding: '4px 8px' }} onClick={onClose}>✕</button>
          </div>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontSize: 12.5, color: '#cbd5e1' }}>
                Cảnh giới Linh Thú: <b style={{ color: '#fde047' }}>Cấp {self.petLevel}</b> (Tự phóng chiêu mỗi 2.4 giây & cộng thẳng chỉ số cho chủ nhân!)
              </div>
              <button className="xk-btn xk-btn-gold" onClick={onUpgradePet}>
                Bồi Dưỡng Lên Cấp {self.petLevel + 1} ({upgradeCost} LT)
              </button>
            </div>
            <div className="xk-panel" style={{ padding: '8px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, background: 'linear-gradient(90deg, rgba(15,118,110,0.32), rgba(15,23,42,0.92))' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <img src="/assets/tvk/pet_bach_ho_nine_tail.png" alt="Cửu Vĩ Bạch Hồ" style={{ width: 64, height: 48, objectFit: 'contain', imageRendering: 'pixelated' }} />
                <div style={{ fontSize: 11.5, color: '#cbd5e1' }}>
                  <div style={{ fontWeight: 800, fontSize: 13, color: '#fde68a' }}>Tứ Đại Thần Thú Hộ Đạo · Tự Tung Tuyệt Kỹ Mỗi 2.4 Giây</div>
                  Bồi dưỡng cấp Linh Thú để tăng toàn bộ chỉ số hộ thể cho cả 4 Thần Thú trong túi!
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <img src="/assets/tvk/pet96_hoa_phuong.png" alt="Hỏa Phượng" title="Chu Tước Hỏa Phượng" style={{ width: 38, height: 38, objectFit: 'contain', imageRendering: 'pixelated' }} />
                <img src="/assets/tvk/pet96_u_minh_ho.png" alt="U Minh Hổ" title="U Minh Lôi Hổ" style={{ width: 38, height: 38, objectFit: 'contain', imageRendering: 'pixelated' }} />
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {PETS.map((pt) => {
                const owned = self.unlockedPets.includes(pt.id);
                const active = self.activePetId === pt.id;
                const scale = 1 + (self.petLevel - 1) * 0.25;
                const hdPetUrl =
                  pt.id === 'cuu_vi_ho'
                    ? '/assets/tvk/pet_bach_ho_nine_tail.png'
                    : pt.id === 'thanh_loan'
                      ? '/assets/tvk/pet96_thanh_loan.png'
                      : pt.id === 'han_bang_ky_lan'
                        ? '/assets/tvk/pet96_bang_ky_lan.png'
                        : '/assets/tvk/pet96_u_minh_ho.png';
                return (
                  <div
                    key={pt.id}
                    className="xk-panel"
                    style={{
                      padding: 13,
                      borderColor: active ? '#4ade80' : 'rgba(184,142,76,0.35)',
                      display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 8,
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                        <div style={{ position: 'relative', width: 64, height: 64, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <img src="/assets/tvk/slot_frame_empty.png" alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', imageRendering: 'pixelated' }} />
                          <img src={hdPetUrl} alt={pt.name} style={{ width: 52, height: 52, objectFit: 'contain', imageRendering: 'pixelated', position: 'relative', zIndex: 1 }} />
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span style={{ fontWeight: 800, fontSize: 15, color: pt.colorPrimary }}>{pt.name}</span>
                            <span style={{ fontSize: 11, color: '#fde68a' }}>{pt.elementLabel}</span>
                          </div>
                          <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 2 }}>{pt.title} · Bản mệnh kỹ: <b>{pt.skillName}</b></div>
                        </div>
                      </div>
                      <p style={{ fontSize: 12, color: '#e2e8f0', margin: '6px 0' }}>{pt.desc}</p>
                      <div style={{ fontSize: 11.5, color: '#86efac' }}>
                        +{Math.round(pt.bonusAtk * scale)} Công · +{Math.round(pt.bonusHp * scale)} HP · +{Math.round(pt.bonusCrit * 100)}% CM
                      </div>
                    </div>
                    <button
                      className={`xk-btn ${active ? 'xk-btn-jade' : 'xk-btn-gold'}`}
                      onClick={() => onSelectPet(pt.id)}
                    >
                      {active ? '✓ Đang Xuất Chiến Bên Cạnh' : owned ? 'Triệu Hồi Xuất Chiến' : `Thu Phục (${pt.unlockCost} LT)`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (modal.kind === 'quests') {
    return (
      <div className="modal-overlay" onClick={onClose}>
        <div className="xk-panel modal-box" style={{ width: 760 }} onClick={(e) => e.stopPropagation()}>
          <div className="modal-header">
            <div className="modal-title">Tiên Lộ [J] — Nhiệm Vụ Tu Tiên & Thưởng Cảnh Giới</div>
            <button className="xk-btn xk-btn-danger" style={{ padding: '4px 8px' }} onClick={onClose}>✕</button>
          </div>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {QUESTS.map((q) => {
              const cur =
                q.metric === 'dummiesHit' ? self.dummiesHit :
                q.metric === 'mobsKilled' ? self.mobsKilled :
                q.metric === 'realmIndex' ? self.realmIndex :
                q.metric === 'fishCaught' ? self.fishCaught : self.pillsCrafted;
              const done = cur >= q.target;
              const claimed = self.claimedQuests.includes(q.id);
              return (
                <div
                  key={q.id}
                  className="xk-panel"
                  style={{ padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}
                >
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 13.5, color: '#fde68a' }}>{q.title}</div>
                    <div style={{ fontSize: 12, color: '#cbd5e1', marginTop: 2 }}>{q.desc}</div>
                    <div style={{ fontSize: 11, color: '#5eead4', marginTop: 4 }}>
                      Tiến độ: <b>{Math.min(cur, q.target)} / {q.target}</b> · Thưởng: <b>+{q.rewardStone} LT</b> · <b>+{q.rewardTuVi} Tu Vi</b>
                      {q.rewardSkillPoints ? ` · +${q.rewardSkillPoints} ĐKN` : ''}
                    </div>
                  </div>
                  <button
                    className={`xk-btn ${claimed ? '' : done ? 'xk-btn-gold' : ''}`}
                    disabled={!done || claimed}
                    onClick={() => onClaimQuest(q.id)}
                  >
                    {claimed ? '✓ Đã Nhận' : done ? 'Nhận Thưởng' : 'Đang Thực Hiện'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (modal.kind === 'shop') {
    return <ShopModalInner self={self} onClose={onClose} onBuyOffer={onBuyOffer} />;
  }

  if (modal.kind === 'giftcode') {
    return <GiftcodeModalInner self={self} onClose={onClose} onRedeem={onRedeemCode} />;
  }

  if (modal.kind === 'world_boss') {
    return (
      <div className="modal-overlay" onClick={onClose}>
        <div className="xk-panel modal-box" style={{ width: 680 }} onClick={(e) => e.stopPropagation()}>
          <div className="modal-header">
            <div className="modal-title">Sự Kiện Boss Thế Giới 21:00 — Long Uyên Hắc Long</div>
            <button className="xk-btn xk-btn-danger" style={{ padding: '4px 8px' }} onClick={onClose}>✕</button>
          </div>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <img
              src="/assets/tvk/event_dragon_banner.webp"
              alt="Sự Kiện Boss Thế Giới 21:00"
              style={{ width: '100%', height: 168, objectFit: 'cover', borderRadius: 5, border: '1.5px solid #ecc97e' }}
            />
            <div style={{ fontSize: 13, color: '#e2e8f0', lineHeight: 1.6 }}>
              <b>Long Uyên Hắc Long</b> (Thái Cổ Ma Long) ngự trị tại <b>Huyết Vụ Quan · Ma Vực</b>. Khi xuống <b>70% HP (Pha 2)</b> và <b>30% HP (Cuồng Nộ)</b>, Hắc Long tung chiêu vòng đỏ diện rộng — hãy dùng <b>[Shift]</b> lướt né hoặc đứng vào tâm xanh an toàn!
            </div>
            <div className="xk-panel" style={{ padding: 10, fontSize: 12, color: '#fde68a' }}>
              • Phần thưởng Trảm Long: <b>+1,600 Tu Vi</b> · <b>+780 Linh Thạch</b> · <b>100% Rơi Trang Bị Phẩm Cao</b> · <b>+3 Linh Thảo hiếm</b> cho toàn bộ đạo hữu cùng gây sát thương!
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                className="xk-btn xk-btn-crimson"
                style={{ flex: 1, padding: '11px 14px', fontSize: 13.5 }}
                onClick={() => {
                  onSummonWorldBoss();
                  onClose();
                }}
              >
                Triệu Hồi & Truyền Tống Trảm Long Uyên Hắc Long Ngay!
              </button>
              <button className="xk-btn" onClick={onClose}>Đóng</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (modal.kind === 'bestiary') {
    const unlockedCount = BESTIARY_LIST.filter((b) => (self.bestiary[b.templateId] ?? 0) > 0).length;
    const totalAtk = BESTIARY_LIST.reduce((acc, b) => acc + ((self.bestiary[b.templateId] ?? 0) > 0 ? b.bonusAtk : 0), 0);
    const totalHp = BESTIARY_LIST.reduce((acc, b) => acc + ((self.bestiary[b.templateId] ?? 0) > 0 ? b.bonusHp : 0), 0);
    return (
      <div className="modal-overlay" onClick={onClose}>
        <div className="xk-panel modal-box" style={{ width: 880 }} onClick={(e) => e.stopPropagation()}>
          <div className="modal-header">
            <div className="modal-title">Đồ Giám Yêu Thú [U] — Đã Mở {unlockedCount}/{BESTIARY_LIST.length} (+{totalAtk} Công · +{totalHp} HP)</div>
            <button className="xk-btn xk-btn-danger" style={{ padding: '4px 8px' }} onClick={onClose}>✕</button>
          </div>
          <div className="modal-body" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 9 }}>
            {BESTIARY_LIST.map((b) => {
              const kills = self.bestiary[b.templateId] ?? 0;
              const unlocked = kills > 0;
              return (
                <div
                  key={b.templateId}
                  className="xk-panel"
                  style={{
                    padding: 10,
                    opacity: unlocked ? 1 : 0.58,
                    borderColor: unlocked ? (b.isBoss ? '#facc15' : '#4ade80') : 'rgba(148,163,184,0.25)',
                  }}
                >
                  <div style={{ display: 'flex', gap: 9, alignItems: 'center' }}>
                    <img
                      src={getBestiaryMobIconUrl(b.templateId)}
                      alt={b.name}
                      style={{
                        width: 44,
                        height: 44,
                        objectFit: 'contain',
                        imageRendering: 'pixelated',
                        filter: unlocked ? 'none' : 'grayscale(1) brightness(0.72)',
                        flexShrink: 0,
                      }}
                    />
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                        <span style={{ fontWeight: 800, fontSize: 12.5, color: b.isBoss ? '#fde047' : '#f1f5f9' }}>{b.name}</span>
                        <span style={{ fontSize: 10, color: unlocked ? '#4ade80' : '#94a3b8', fontWeight: 700 }}>
                          {unlocked ? `Trảm: ${kills}` : 'Chưa gặp'}
                        </span>
                      </div>
                      <div style={{ fontSize: 10.5, color: '#93c5fd', marginTop: 1 }}>{b.zoneName}</div>
                    </div>
                  </div>
                  <div style={{ fontSize: 11, color: '#cbd5e1', marginTop: 4, lineHeight: 1.35 }}>{b.lore}</div>
                  <div style={{ fontSize: 11, color: '#86efac', marginTop: 5, fontWeight: 700 }}>
                    Thưởng vĩnh viễn: +{b.bonusAtk} Công · +{b.bonusHp} HP
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (modal.kind === 'party') {
    return (
      <div className="modal-overlay" onClick={onClose}>
        <div className="xk-panel modal-box" style={{ width: 600 }} onClick={(e) => e.stopPropagation()}>
          <div className="modal-header">
            <div className="modal-title">Tổ Đội Tu Tiên (Tối đa 4 người · +15% Tu Vi khi cùng săn yêu)</div>
            <button className="xk-btn xk-btn-danger" style={{ padding: '4px 8px' }} onClick={onClose}>✕</button>
          </div>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {!self.partyId ? (
              <>
                <div style={{ fontSize: 13, color: '#cbd5e1' }}>
                  Lập Tổ Đội hoặc ghép nhanh vào đội đang có trên server để cùng săn Boss & nhận <b>+15% Tu Vi</b>!
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="xk-btn xk-btn-gold" style={{ flex: 1 }} onClick={() => onPartyAction('create')}>
                    + Lập Tổ Đội Mới
                  </button>
                  <button className="xk-btn xk-btn-jade" style={{ flex: 1 }} onClick={() => onPartyAction('join')}>
                    Ghép Nhanh Vào Đội Đang Có
                  </button>
                </div>
              </>
            ) : (
              <>
                <div style={{ fontSize: 12.5, color: '#4ade80', fontWeight: 700 }}>
                  Thành viên hiện tại ({self.partyMembers.length}/4):
                </div>
                {self.partyMembers.map((m, mIdx) => (
                  <div key={m.id} className="xk-panel" style={{ padding: '8px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                      <img
                        src={mIdx % 2 === 1 ? '/assets/tvk/heroine_avatar.png' : '/assets/tvk/male_avatar.png'}
                        alt=""
                        style={{ width: 32, height: 32, borderRadius: '50%', border: '1px solid #ecc97e' }}
                      />
                      <div>
                        <div style={{ fontWeight: 800, color: '#fde68a', fontSize: 13 }}>
                          {m.isLeader ? '[Đội trưởng] ' : ''}{m.name}
                        </div>
                        <div style={{ fontSize: 11, color: '#94a3b8' }}>
                          {formatRealmLabel(m.realmIndex, 0)} · {MAP_DEFS[m.mapId].shortName}
                        </div>
                      </div>
                    </div>
                    <div style={{ fontSize: 11.5, color: '#fca5a5', fontWeight: 700 }}>HP {m.hp}/{m.maxHp}</div>
                  </div>
                ))}
                <button className="xk-btn xk-btn-danger" onClick={() => onPartyAction('leave')}>Rời Tổ Đội</button>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (modal.kind === 'auto_settings') {
    return (
      <div className="modal-overlay" onClick={onClose}>
        <div className="xk-panel modal-box" style={{ width: 520 }} onClick={(e) => e.stopPropagation()}>
          <div className="modal-header">
            <div className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <img src="/assets/tvk/set_auto.png" alt="" style={{ width: 22, height: 22, imageRendering: 'pixelated' }} />
              Cài Đặt Chiến Đấu Liên Tục (Auto Train [H])
            </div>
            <button className="xk-btn xk-btn-danger" style={{ padding: '4px 8px' }} onClick={onClose}>✕</button>
          </div>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 12.5 }}>
            <div style={{ display: 'flex', gap: 6, paddingBottom: 8, borderBottom: '1px solid rgba(184,142,76,0.28)', flexWrap: 'wrap' }}>
              {[
                { src: '/assets/tvk/set_general.png', label: 'Chung' },
                { src: '/assets/tvk/set_auto.png', label: 'Tự Đánh' },
                { src: '/assets/tvk/set_loot.png', label: 'Nhặt Đồ' },
                { src: '/assets/tvk/set_hotkeys.png', label: 'Phù Lục' },
                { src: '/assets/tvk/set_display.png', label: 'Hiển Thị' },
                { src: '/assets/tvk/set_audio.png', label: 'Âm Thanh' },
                { src: '/assets/tvk/set_lang.png', label: 'Ngôn Ngữ' },
              ].map((it) => (
                <div key={it.label} className="xk-panel" style={{ flex: 1, padding: '6px 4px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, fontSize: 10.5, color: '#fde68a', fontWeight: 700 }}>
                  <img src={it.src} alt="" style={{ width: 24, height: 24, imageRendering: 'pixelated' }} />
                  <span>{it.label}</span>
                </div>
              ))}
            </div>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span>Tự uống Hồi Huyết Hồ Lô [Q] khi HP dưới:</span>
                <b style={{ color: '#f87171' }}>{autoSettings.hpPct}%</b>
              </div>
              <input
                type="range" min={20} max={85} value={autoSettings.hpPct}
                onChange={(e) => onChangeAutoSettings({ ...autoSettings, hpPct: Number(e.target.value) })}
                style={{ width: '100%' }}
              />
            </div>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span>Tự uống Tụ Linh Ngọc Lộ [E] khi MP dưới:</span>
                <b style={{ color: '#60a5fa' }}>{autoSettings.mpPct}%</b>
              </div>
              <input
                type="range" min={10} max={70} value={autoSettings.mpPct}
                onChange={(e) => onChangeAutoSettings({ ...autoSettings, mpPct: Number(e.target.value) })}
                style={{ width: '100%' }}
              />
            </div>
            {(
              [
                { key: 'dodgeBoss', label: 'Tự động né Vòng Đỏ / Vòng Xanh an toàn của Boss' },
                { key: 'useTalisman', label: 'Tự tung Lôi Công Phù [Z] khi săn Boss' },
                { key: 'autoPickup', label: 'Tự động nhặt trang bị & Linh Thạch rơi gần thân' },
              ] as const
            ).map((opt) => (
              <label key={opt.key} style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={autoSettings[opt.key]}
                  onChange={(e) => onChangeAutoSettings({ ...autoSettings, [opt.key]: e.target.checked })}
                />
                <span>{opt.label}</span>
              </label>
            ))}
            <button className="xk-btn xk-btn-gold" onClick={onClose}>Lưu & Đóng</button>
          </div>
        </div>
      </div>
    );
  }

  return null;
};

/* ==================== CỬA HÀNG VẠN BẢO CÁC [P]: ĐAN PHÙ · TIÊN Y & VŨ DỰC · THẦN KỴ ==================== */
const ShopModalInner: React.FC<{
  self: PlayerSnapshot;
  onClose: () => void;
  onBuyOffer: (offerId: string) => void;
}> = ({ self, onClose, onBuyOffer }) => {
  const [shopTab, setShopTab] = useState<'supply' | 'fashion' | 'mount'>('supply');
  const unlockedCos = self.appearance.unlockedCosmetics ?? [];

  const filteredOffers = SHOP_OFFERS.filter((o) => {
    if (shopTab === 'fashion') return o.category === 'fashion';
    if (shopTab === 'mount') return o.category === 'mount';
    return o.category === 'supply' || o.category === 'herb' || o.category === 'special';
  });

  const isEquippedCosmetic = (id: string): boolean => {
    if (id === 'wing_frost') return self.appearance.wingSkin === 'frost';
    if (id === 'wing_demon') return self.appearance.wingSkin === 'demon';
    if (id === 'wing_jade') return self.appearance.wingSkin === 'jade';
    if (id === 'wing_sword_wheel') return self.appearance.wingSkin === 'sword_wheel';
    if (id === 'mnt_thai_at_kiem') return Boolean(self.mounted && self.appearance.mountSkin === 'sword');
    if (id === 'mnt_hoa_ky_lan') return Boolean(self.mounted && self.appearance.mountSkin === 'qilin');
    if (id === 'mnt_loi_bach_ho') return Boolean(self.mounted && self.appearance.mountSkin === 'tiger');
    if (id === 'mnt_bach_tien_hac') return Boolean(self.mounted && self.appearance.mountSkin === 'crane');
    if (id === 'mnt_kim_lien_toa') return Boolean(self.mounted && self.appearance.mountSkin === 'lotus');
    return false;
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="xk-panel modal-box" style={{ width: 880 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <img src={getPixelIconUrl('hud_shop')} alt="" style={{ width: 20, height: 20, imageRendering: 'pixelated' }} />
            Cửa Hàng Vạn Bảo Các [P] — Đan Phù · Tiên Y · Thần Kỵ
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12.5, color: '#5eead4', fontWeight: 800 }}>
              <img src={getPixelIconUrl('gem_that_thai_tien_ngoc')} alt="" style={{ width: 16, height: 16, imageRendering: 'pixelated' }} />
              {self.linhThach} Linh Thạch
            </span>
            <button className="xk-btn xk-btn-danger" style={{ padding: '4px 8px' }} onClick={onClose}>✕</button>
          </div>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', gap: 6 }}>
              <button className={`xk-btn ${shopTab === 'supply' ? 'xk-btn-gold' : ''}`} onClick={() => setShopTab('supply')}>
                Đan Phù & Linh Bảo
              </button>
              <button className={`xk-btn ${shopTab === 'fashion' ? 'xk-btn-gold' : ''}`} onClick={() => setShopTab('fashion')}>
                Tiên Y & Vũ Dực (7)
              </button>
              <button className={`xk-btn ${shopTab === 'mount' ? 'xk-btn-gold' : ''}`} onClick={() => setShopTab('mount')}>
                Thần Kỵ & Pháp Tọa (5)
              </button>
            </div>
            <span style={{ fontSize: 11, color: '#94a3b8' }}>
              Tiên Y, Vũ Dực & Thần Kỵ sau khi thỉnh sẽ mở khóa vĩnh viễn (đổi lại miễn phí 0 LT)!
            </span>
          </div>

          <div className="xk-panel" style={{ padding: '8px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, background: 'linear-gradient(90deg, rgba(76,29,149,0.34), rgba(15,23,42,0.92))' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
              <img src="/assets/tvk/skin_tu_dien_kiem.png" alt="Tử Điện Kiếm" style={{ width: 46, height: 46, imageRendering: 'pixelated', flexShrink: 0 }} />
              <div style={{ fontSize: 11.5, color: '#e2e8f0' }}>
                <div style={{ fontWeight: 800, fontSize: 13, color: '#fde047' }}>
                  {shopTab === 'fashion'
                    ? 'Tiên Y Các — Ngoại Trang Cao Quý & Vũ Dực Hộ Đạo'
                    : shopTab === 'mount'
                      ? 'Thần Kỵ Điện — Linh Thú Cưỡi & Pháp Tọa Thượng Giới [N]'
                      : 'Vạn Bảo Các — Lô Bảo Vật Tử Điện, Bàn Đào & Linh Đan Mới Về!'}
                </div>
                Mua trực tiếp bằng <b>Linh Thạch</b> thu thập khi săn quái, làm cốt truyện hoặc bán đồ trên Hoán Bảo Đài [G].
              </div>
            </div>
            {getSheetImage('mountsWingsShowcase') && (
              <div style={{ display: 'flex', gap: 5, flexShrink: 0 }}>
                <img src="/assets/tvk/wing_mini_angel.png" alt="" title="Thiên Vũ Ấn" style={{ width: 24, height: 24, objectFit: 'contain', imageRendering: 'pixelated' }} />
                <img src="/assets/tvk/wing_mini_demon.png" alt="" title="Ma Dực Ấn" style={{ width: 24, height: 24, objectFit: 'contain', imageRendering: 'pixelated' }} />
                <img src="/assets/tvk/wing_mini_phoenix.png" alt="" title="Hỏa Phượng Ấn" style={{ width: 24, height: 24, objectFit: 'contain', imageRendering: 'pixelated' }} />
                <img src="/assets/tvk/back_linh_tan_mini.png" alt="" title="Linh Tán Ấn" style={{ width: 24, height: 24, objectFit: 'contain', imageRendering: 'pixelated' }} />
              </div>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, maxHeight: 380, overflowY: 'auto', paddingRight: 2 }}>
            {filteredOffers.map((o) => {
              const isCosOrMnt = o.category === 'fashion' || o.category === 'mount';
              const owned = isCosOrMnt && unlockedCos.includes(o.id);
              const active = isCosOrMnt && isEquippedCosmetic(o.id);
              const imgSize = isCosOrMnt ? 56 : 38;
              const boxSize = isCosOrMnt ? 68 : 50;
              return (
                <div
                  key={o.id}
                  className="xk-panel"
                  style={{
                    padding: 11,
                    borderColor: active ? '#4ade80' : owned ? '#fde047' : 'rgba(184,142,76,0.35)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ position: 'relative', width: boxSize, height: boxSize, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <img src="/assets/tvk/slot_frame_empty.png" alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', imageRendering: 'pixelated' }} />
                      <img
                        src={getPixelIconUrl(o.iconKey)}
                        alt={o.name}
                        style={{ width: imgSize, height: imgSize, objectFit: 'contain', imageRendering: 'pixelated', position: 'relative', zIndex: 1 }}
                      />
                      {o.badgeKey && (
                        <img
                          src={getPixelIconUrl(o.badgeKey)}
                          alt=""
                          style={{ position: 'absolute', right: -3, bottom: -3, width: 20, height: 20, objectFit: 'contain', imageRendering: 'pixelated', zIndex: 2 }}
                        />
                      )}
                    </div>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 13, color: o.color }}>{o.name}</div>
                      <div style={{ fontSize: 11, color: '#cbd5e1', marginTop: 3, lineHeight: 1.35 }}>{o.desc}</div>
                    </div>
                  </div>
                  <button
                    className={`xk-btn ${active ? 'xk-btn-jade' : 'xk-btn-gold'}`}
                    style={{ whiteSpace: 'nowrap' }}
                    onClick={() => onBuyOffer(o.id)}
                  >
                    {active
                      ? o.category === 'mount'
                        ? '✓ Đang Cưỡi'
                        : '✓ Đang Khoác'
                      : owned
                        ? o.category === 'mount'
                          ? 'Cưỡi [N]'
                          : 'Khoác Ngay'
                        : `${isCosOrMnt ? 'Thỉnh' : 'Mua'} (${o.cost} LT)`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ==================== ĐỘNG PHỦ [I]: LINH ĐIỀN + LINH LỘ TRÌ + ĐAN PHÒNG ==================== */
const AbodeModalInner: React.FC<{
  self: PlayerSnapshot;
  onClose: () => void;
  onPlant: (plotIndex: number, herbId: string) => void;
  onAccelerate: (plotIndex: number) => void;
  onHarvest: (plotIndex: number) => void;
  onCraft: (recipeId: string) => void;
}> = ({ self, onClose, onPlant, onAccelerate, onHarvest, onCraft }) => {
  const [subTab, setSubTab] = useState<'field' | 'alchemy'>('field');
  const [selectedHerb, setSelectedHerb] = useState<string>(HERBS[0].id);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(t);
  }, []);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="xk-panel modal-box" style={{ width: 880 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">Động Phủ [I] — Linh Điền · Linh Lộ Trì · Đan Phòng Luyện Đan</div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#2dd4bf', fontWeight: 700 }}>
              Thanh Linh Dịch: {self.abode.linhLoCount}
            </span>
            <span style={{ fontSize: 12, color: '#f87171', fontWeight: 700 }}>
              Đan Độc: {self.abode.danDoc}%
            </span>
            <button className="xk-btn xk-btn-danger" style={{ padding: '4px 8px' }} onClick={onClose}>✕</button>
          </div>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: 6 }}>
              <button className={`xk-btn ${subTab === 'field' ? 'xk-btn-gold' : ''}`} onClick={() => setSubTab('field')}>
                Linh Điền & Linh Lộ Trì (6 Ô)
              </button>
              <button className={`xk-btn ${subTab === 'alchemy' ? 'xk-btn-gold' : ''}`} onClick={() => setSubTab('alchemy')}>
                Đan Phòng Luyện Đan (Cửu Văn Đan Vân)
              </button>
            </div>
            <div style={{ display: 'flex', gap: 8, fontSize: 11.5 }}>
              {HERBS.map((h) => (
                <span key={h.id} style={{ color: h.color, fontWeight: 700 }}>
                  {h.name}: {self.abode.herbs[h.id] ?? 0}
                </span>
              ))}
            </div>
          </div>

          {subTab === 'field' ? (
            <>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                <span style={{ fontSize: 12, color: '#fde68a', fontWeight: 700 }}>Chọn hạt giống:</span>
                {HERBS.map((h) => (
                  <button
                    key={h.id}
                    className={`xk-btn ${selectedHerb === h.id ? 'xk-btn-jade' : ''}`}
                    onClick={() => setSelectedHerb(h.id)}
                  >
                    <span style={{ color: h.color }}>{h.name}</span> ({h.seedCost} LT · {h.growSec}s)
                  </button>
                ))}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                {self.abode.plots.map((pl) => {
                  const herb = pl.herbId ? HERBS.find((h) => h.id === pl.herbId) : null;
                  const remSec = pl.herbId ? Math.max(0, Math.ceil((pl.readyAt - now) / 1000)) : 0;
                  const ready = Boolean(pl.herbId && remSec === 0);
                  return (
                    <div
                      key={pl.plotIndex}
                      className="xk-panel"
                      style={{
                        padding: 12,
                        borderColor: ready ? '#4ade80' : 'rgba(184,142,76,0.35)',
                        display: 'flex', flexDirection: 'column', gap: 8,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                        <span style={{ fontWeight: 800, color: '#fde68a' }}>Ô Linh Điền #{pl.plotIndex + 1}</span>
                        <span style={{ color: ready ? '#4ade80' : '#94a3b8', fontWeight: 700 }}>
                          {!herb ? 'Đất trống' : ready ? 'Đã chín!' : `Còn ${remSec}s`}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: herb ? herb.color : '#64748b', fontWeight: 700, minHeight: 28 }}>
                        <img
                          src={getPixelIconUrl(
                            !herb
                              ? 'tool_hoe'
                              : herb.id === 'huyet_lien_hoa'
                                ? 'herb_patch_huyet_lien'
                                : herb.id === 'tu_van_chi'
                                  ? 'herb_patch_tu_van'
                                  : herb.id === 'cuu_diep_kim_chi'
                                    ? 'herb_patch_kim_chi'
                                    : 'herb_patch_thanh_linh'
                          )}
                          alt=""
                          style={{ width: 28, height: 28, imageRendering: 'pixelated' }}
                        />
                        <span>{herb ? herb.name : 'Chưa gieo linh thảo'}</span>
                      </div>
                      {!herb ? (
                        <button className="xk-btn xk-btn-jade" onClick={() => onPlant(pl.plotIndex, selectedHerb)}>
                          <img src={getPixelIconUrl('tool_hoe')} alt="" style={{ width: 15, height: 15, imageRendering: 'pixelated' }} /> Gieo Hạt
                        </button>
                      ) : ready ? (
                        <button className="xk-btn xk-btn-gold" onClick={() => onHarvest(pl.plotIndex)}>
                          <img src={getPixelIconUrl('tool_sickle')} alt="" style={{ width: 15, height: 15, imageRendering: 'pixelated' }} /> Thu Hoạch (+2~3 Thảo)
                        </button>
                      ) : (
                        <button className="xk-btn xk-btn-jade" onClick={() => onAccelerate(pl.plotIndex)}>
                          <img src={getPixelIconUrl('tool_watering')} alt="" style={{ width: 15, height: 15, imageRendering: 'pixelated' }} /> Tưới Thanh Linh Dịch
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {PILL_RECIPES.map((rec) => {
                const herb = HERBS.find((h) => h.id === rec.herbId)!;
                const have = self.abode.herbs[rec.herbId] ?? 0;
                const canCraft = have >= rec.herbQty && self.linhThach >= rec.stoneCost;
                const pillIconKey =
                  rec.id === 'pill_thanh_doc'
                    ? 'pill_tay_doc_gourd'
                    : rec.id === 'pill_hoa_than'
                      ? 'pill_nguyen_anh_core'
                      : rec.id === 'pill_ket_dan'
                        ? 'pill_ket_dan_core'
                        : rec.id === 'pill_truc_co'
                          ? 'pill_truc_co_core'
                          : 'pill_tu_khi_core';
                return (
                  <div
                    key={rec.id}
                    className="xk-panel"
                    style={{ padding: '10px 13px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                      <div style={{ position: 'relative', width: 44, height: 44, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <img src="/assets/tvk/slot_frame_empty.png" alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', imageRendering: 'pixelated' }} />
                        <img src={getPixelIconUrl(pillIconKey)} alt={rec.name} style={{ width: 32, height: 32, imageRendering: 'pixelated', position: 'relative', zIndex: 1 }} />
                      </div>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ fontWeight: 800, fontSize: 14, color: RARITY_META[rec.rarity].color }}>{rec.name}</span>
                          <span style={{ fontSize: 10.5, color: '#94a3b8' }}>({RARITY_META[rec.rarity].label})</span>
                        </div>
                        <div style={{ fontSize: 12, color: '#e2e8f0', marginTop: 2 }}>{rec.desc}</div>
                        <div style={{ fontSize: 11, color: '#cbd5e1', marginTop: 3 }}>
                          Nguyên liệu: <b style={{ color: have >= rec.herbQty ? '#4ade80' : '#f87171' }}>{herb.name} ({have}/{rec.herbQty})</b> · Phí: <b>{rec.stoneCost} LT</b>
                        </div>
                      </div>
                    </div>
                    <button className={`xk-btn ${canCraft ? 'xk-btn-gold' : ''}`} onClick={() => onCraft(rec.id)}>
                      Khai Lò Luyện Đan
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const GiftcodeModalInner: React.FC<{
  self: PlayerSnapshot;
  onClose: () => void;
  onRedeem: (code: string) => void;
}> = ({ self, onClose, onRedeem }) => {
  const [code, setCode] = useState('TANTHU');
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="xk-panel modal-box" style={{ width: 560 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">Giftcode Tân Thủ Thanh Vân Ký</div>
          <button className="xk-btn xk-btn-danger" style={{ padding: '4px 8px' }} onClick={onClose}>✕</button>
        </div>
        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              id="giftcode-input"
              name="giftcode"
              className="xk-input"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Nhập mã Giftcode..."
            />
            <button className="xk-btn xk-btn-gold" onClick={() => onRedeem(code)}>
              Đổi Quà
            </button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {Object.values(GIFTCODES).map((g) => {
              const used = self.redeemedCodes.includes(g.code);
              return (
                <button
                  key={g.code}
                  className="xk-panel"
                  style={{ padding: 9, textAlign: 'left', cursor: 'pointer', opacity: used ? 0.55 : 1 }}
                  onClick={() => {
                    setCode(g.code);
                    if (!used) onRedeem(g.code);
                  }}
                >
                  <div style={{ fontWeight: 800, fontSize: 13, color: '#fde047' }}>
                    {g.code} {used ? '(Đã nhận)' : ''}
                  </div>
                  <div style={{ fontSize: 11, color: '#cbd5e1', marginTop: 2 }}>
                    +{g.stone} LT · +{g.tuVi} Tu Vi · +{g.skillPoints} ĐKN · +{g.linhLo} Linh Dịch
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
