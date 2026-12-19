import React, { useEffect, useState } from 'react';
import type { InventoryItem, PlayerSnapshot, SkillDef } from '../../../shared/types.js';
import {
  canUnlockSkillAtRealm,
  DEBUFF_META,
  getEffectiveSkillLevel,
  getSect,
  getSkillUnlockRequirement,
  isSkillUnlocked,
} from '../../../shared/sects.js';
import { FABAOS } from '../../../shared/systems.js';
import { getPixelIconUrl, getSkillIconKey } from '../engine/pixelArtAtlas.js';
import { subscribeAuthenticSheets } from '../engine/authenticSheetAtlas.js';

interface HotbarProps {
  self: PlayerSnapshot;
  inventory: InventoryItem[];
  cooldowns: Record<string, number>;
  autoBattle: boolean;
  onCastSkill: (slot: 0 | 1 | 2 | 3 | 4 | 5 | 6) => void;
  onDash: () => void;
  onSwapSet: () => void;
  onHotkey: (key: 'Z' | 'X' | 'Q' | 'E' | 'R' | 'F' | 'V' | 'N') => void;
  onToggleAuto: () => void;
  onOpenAutoSettings: () => void;
  onOpenInventory: () => void;
  onOpenSkills: () => void;
}

export const Hotbar: React.FC<HotbarProps> = ({
  self,
  inventory,
  cooldowns,
  autoBattle,
  onCastSkill,
  onDash,
  onSwapSet,
  onHotkey,
  onToggleAuto,
  onOpenAutoSettings,
  onOpenInventory,
  onOpenSkills,
}) => {
  const [hoveredSkill, setHoveredSkill] = useState<SkillDef | null>(null);
  const [now, setNow] = useState(Date.now());
  const [, setSheetTick] = useState(0);

  useEffect(() => subscribeAuthenticSheets(() => setSheetTick((v) => v + 1)), []);

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(t);
  }, []);

  const activeSectId = self.activeSet === 1 ? self.sectId : self.secondarySectId;
  const sect = getSect(activeSectId);

  const countTemplate = (tpl: string) =>
    inventory.filter((i) => i.templateId === tpl).reduce((acc, i) => acc + i.quantity, 0);

  const cdRemaining = (key: string): number => {
    const exp = cooldowns[key] ?? 0;
    return Math.max(0, (exp - now) / 1000);
  };

  return (
    <div className="hud-bottom-center">
      {/* Floating Circular Status Buff Pills perched above slots 1 & 2 (exact match to steps/52/media_0.png!) */}
      <div
        style={{
          position: 'absolute',
          top: -27,
          left: 96,
          display: 'flex',
          gap: 7,
          pointerEvents: 'auto',
        }}
      >
        <div
          title={now < self.buffAtkUntil ? 'Đang kích hoạt Buff +25% Công Kích!' : 'Hồi Huyết Hồ Lô sẵn sàng [Q]'}
          style={{
            position: 'relative',
            width: 22,
            height: 22,
            borderRadius: '50%',
            background: '#160d14',
            border: `1.5px solid ${now < self.buffAtkUntil ? '#facc15' : '#ef4444'}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <img src={getPixelIconUrl('buff_hp')} alt="HP" style={{ width: 14, height: 14, imageRendering: 'pixelated' }} />
          <span style={{ position: 'absolute', bottom: -3, right: -4, fontSize: 8.5, fontWeight: 900, background: '#0b0e17', color: '#fef08a', borderRadius: 4, padding: '0 3px', border: '1px solid #b88e4c' }}>
            {countTemplate('potion_hp')}
          </span>
        </div>
        <div
          title={now < self.buffDefUntil ? 'Đang kích hoạt Hộ Thuẫn +40% Phòng Thủ!' : 'Tụ Linh Ngọc Lộ sẵn sàng [E]'}
          style={{
            position: 'relative',
            width: 22,
            height: 22,
            borderRadius: '50%',
            background: '#0c1a16',
            border: `1.5px solid ${now < self.buffDefUntil ? '#38bdf8' : '#22c55e'}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <img src={getPixelIconUrl('buff_mp')} alt="MP" style={{ width: 14, height: 14, imageRendering: 'pixelated' }} />
          <span style={{ position: 'absolute', bottom: -3, right: -4, fontSize: 8.5, fontWeight: 900, background: '#0b0e17', color: '#86efac', borderRadius: 4, padding: '0 3px', border: '1px solid #22c55e' }}>
            {countTemplate('potion_mp')}
          </span>
        </div>
        {now < self.echoSkillUntil && (
          <div
            title="Huyền Quang Kính: Chiêu tiếp theo ×2 sát thương!"
            style={{
              padding: '2px 7px',
              borderRadius: 99,
              background: 'rgba(14, 116, 144, 0.92)',
              border: '1px solid #67e8f9',
              color: '#fef08a',
              fontSize: 10,
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
            }}
          >
            ×2 Chiêu
          </div>
        )}
      </div>

      {hoveredSkill && (
        <div className="xk-panel skill-tooltip">
          <div style={{ fontWeight: 800, fontSize: 14, color: '#fde68a' }}>
            {hoveredSkill.name}{' '}
            {!isSkillUnlocked(hoveredSkill, self.skillLevels) && (
              <span style={{ fontSize: 11, color: '#f87171' }}>[Chưa lĩnh ngộ]</span>
            )}
          </div>
          <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>
            {hoveredSkill.shortTag} · hệ {sect.elementLabel} ·{' '}
            {isSkillUnlocked(hoveredSkill, self.skillLevels)
              ? `cấp ${getEffectiveSkillLevel(hoveredSkill, self.skillLevels)}/10`
              : `Yêu cầu: ${getSkillUnlockRequirement(hoveredSkill.slot).label}`}
          </div>
          <div
            style={{
              margin: '7px 0',
              padding: '6px 0',
              borderTop: '1px solid rgba(184,142,76,0.28)',
              borderBottom: '1px solid rgba(184,142,76,0.28)',
              fontSize: 11.5,
              color: '#e2e8f0',
              lineHeight: 1.45,
            }}
          >
            <div>
              {hoveredSkill.hpCostPct
                ? `Hao Sinh lực: ${Math.round(hoveredSkill.hpCostPct * 100)}% HP`
                : `Linh lực: ${hoveredSkill.mpCost}`}{' '}
              · Hồi chiêu: <b>{(hoveredSkill.cooldownMs / 1000).toFixed(1)}s</b>
            </div>
            <div style={{ color: '#fbbf24', fontWeight: 700, marginTop: 3 }}>
              ≈{' '}
              {Math.round(
                self.atk *
                  hoveredSkill.multiplier *
                  (1 + (Math.max(1, getEffectiveSkillLevel(hoveredSkill, self.skillLevels)) - 1) * 0.1)
              )}{' '}
              sát thương ({Math.round(hoveredSkill.multiplier * 100)}% Công)
            </div>
            {hoveredSkill.debuff && (
              <div style={{ color: DEBUFF_META[hoveredSkill.debuff].color, fontWeight: 700, marginTop: 2 }}>
                +{hoveredSkill.debuffStacks ?? 1} tầng [{DEBUFF_META[hoveredSkill.debuff].label}]
              </div>
            )}
          </div>
          <div style={{ fontSize: 11.5, color: '#cbd5e1', fontStyle: 'italic', lineHeight: 1.4 }}>
            {hoveredSkill.desc}
          </div>
          <div style={{ fontSize: 10, color: '#38bdf8', marginTop: 5 }}>
            Mở Kỹ năng [K] để nâng cấp hoặc đổi 10 Môn Phái Chính–Ma
          </div>
        </div>
      )}

      {/* Left Dual Stack: Shift Dash (3 stamina pips) + F2 Weapon Swap */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        <button
          className="hotbar-slot"
          style={{ width: 44, height: 21, fontSize: 9.5 }}
          onClick={onDash}
          title="Shift: Ngự Phong Lướt (né đòn đỏ Boss + miễn thương ngắn)"
        >
          <span style={{ fontWeight: 800, color: '#38bdf8', lineHeight: 1 }}>Shift</span>
          <div className="dash-pips">
            {[0, 1, 2].map((i) => (
              <span key={i} className={`dash-pip ${i < self.dashCharges ? 'full' : ''}`} />
            ))}
          </div>
        </button>
        <button
          className="hotbar-slot"
          style={{ width: 44, height: 21, fontSize: 9, lineHeight: 1.05 }}
          onClick={onSwapSet}
          title="F2: Đổi nhanh Bộ Binh Khí 1 ↔ 2"
        >
          <span style={{ color: '#fde68a', fontWeight: 800 }}>Bộ {self.activeSet}</span>
          <span style={{ fontSize: 8, color: '#94a3b8' }}>{sect.weaponName} · F2</span>
        </button>
      </div>

      {/* Combat Slots: Spc + 1..6 (New players start with ONLY Spc + [1] unlocked; [2..6] unlock progressively!) */}
      {sect.skills.map((skill) => {
        const rem = cdRemaining(skill.id);
        const keyLabel = skill.slot === 0 ? 'Spc' : String(skill.slot);
        const iconUrl = getPixelIconUrl(getSkillIconKey(skill.castKind, skill.element, skill.id), skill.colorPrimary, skill.colorSecondary);
        const unlocked = isSkillUnlocked(skill, self.skillLevels);
        const canLearnNow =
          !unlocked &&
          self.skillPoints > 0 &&
          canUnlockSkillAtRealm(skill.slot, self.realmIndex, self.realmSubStage);
        const highlightStarter = self.tutorialStep === 2 && skill.slot === 1;
        return (
          <button
            key={skill.id}
            className="hotbar-slot"
            style={{
              borderColor: highlightStarter
                ? '#fde047'
                : canLearnNow
                  ? '#4ade80'
                  : !unlocked
                    ? 'rgba(100, 116, 139, 0.42)'
                    : skill.slot === 6
                      ? '#facc15'
                      : undefined,
              boxShadow: highlightStarter
                ? '0 0 14px rgba(250, 204, 21, 0.85), inset 0 0 8px rgba(250, 204, 21, 0.35)'
                : canLearnNow
                  ? '0 0 12px rgba(74, 222, 128, 0.7)'
                  : skill.slot === 6 && unlocked
                    ? 'inset 0 0 10px rgba(250, 204, 21, 0.28)'
                    : undefined,
            }}
            onClick={() => (unlocked ? onCastSkill(skill.slot) : onOpenSkills())}
            onMouseEnter={() => setHoveredSkill(skill)}
            onMouseLeave={() => setHoveredSkill(null)}
          >
            {highlightStarter && (
              <span
                style={{
                  position: 'absolute',
                  top: -19,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  background: '#ca8a04',
                  border: '1px solid #fef08a',
                  borderRadius: 3,
                  padding: '0 5px',
                  fontSize: 8.5,
                  fontWeight: 900,
                  color: '#fff',
                  whiteSpace: 'nowrap',
                  zIndex: 5,
                }}
              >
                ▼ Bấm [1]
              </span>
            )}
            {(canLearnNow || (skill.slot === 1 && self.skillPoints > 0 && self.tutorialStep !== 3)) && (
              <span
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenSkills();
                }}
                style={{
                  position: 'absolute',
                  top: -11,
                  right: -4,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 2,
                  background: '#14532d',
                  border: '1px solid #86efac',
                  borderRadius: 99,
                  fontSize: 9,
                  fontWeight: 800,
                  padding: '0 4px',
                  color: '#fff',
                  zIndex: 5,
                }}
                title={canLearnNow ? `Bấm để Lĩnh Ngộ [${skill.name}]!` : 'Có Điểm Kỹ Năng — bấm [K]'}
              >
                <img src="/assets/tvk/plus_skill.png" alt="+" style={{ width: 11, height: 11, imageRendering: 'pixelated' }} />
                {canLearnNow ? 'Mở' : self.skillPoints}
              </span>
            )}
            <img
              src={iconUrl}
              alt={skill.name}
              className="hotbar-pixel-icon"
              style={!unlocked ? { opacity: 0.34, filter: 'grayscale(0.75)' } : undefined}
            />
            {!unlocked && (
              <span
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 8.5,
                  fontWeight: 900,
                  color: '#cbd5e1',
                  textShadow: '0 1px 3px #000',
                  pointerEvents: 'none',
                }}
              >
                Khóa
              </span>
            )}
            <span className="hotbar-key">{keyLabel}</span>
            {unlocked && rem > 0 && <div className="hotbar-cd-mask">{rem >= 1 ? Math.ceil(rem) : rem.toFixed(1)}</div>}
          </button>
        );
      })}

      {/* Divider */}
      <div style={{ width: 2, height: 34, background: 'rgba(184,142,76,0.28)', margin: '0 2px', borderRadius: 1 }} />

      {/* Talismans, Gourd, Spirit Flask, Pháp Bảo [R], Phù Bảo [F], Blink Scroll [V], Mount [N] */}
      {(
        [
          { key: 'Z', icon: 'talisman_z', count: countTemplate('talisman_thunder'), tip: '[Z] Lôi Công Phù: Thiên lôi 240% Công diện rộng' },
          { key: 'X', icon: 'talisman_x', count: countTemplate('talisman_shield'), tip: '[X] Hộ Mệnh Linh Phù: +50% Thủ & hồi 22% HP' },
          { key: 'Q', icon: 'potion_q', count: countTemplate('potion_hp'), tip: '[Q] Hồi Huyết Hồ Lô: Hồi 42% Sinh Lực' },
          { key: 'E', icon: 'potion_e', count: countTemplate('potion_mp'), tip: '[E] Tụ Linh Ngọc Lộ: Hồi 48% Linh Lực' },
          {
            key: 'R',
            icon: `fabao_${self.activeFabaoId || 'thien_loi_chau'}`,
            count: null,
            tip: `[R] Bản Mệnh Pháp Bảo — ${(FABAOS.find((f) => f.id === self.activeFabaoId) ?? FABAOS[0]).name} (mở [O] để đổi)`,
          },
          { key: 'F', icon: 'phubao_f', count: self.phuBaoDurability, tip: `[F] Thiên Lôi Phù Bảo (Độ bền ${self.phuBaoDurability}/100): Nổ 380% Công!` },
          { key: 'V', icon: 'blink_v', count: countTemplate('talisman_blink'), tip: '[V] Tiểu Na Di Cổ Phù: Dịch chuyển 260px + 0.75s miễn thương' },
          { key: 'N', icon: 'mount_n', count: null, tip: '[N] Triệu hồi / Thu hồi Linh Thú Ngự Kiếm (+32% tốc độ)' },
        ] as const
      ).map((slot) => {
        const rem = cdRemaining(`hk_${slot.key}`);
        return (
          <button
            key={slot.key}
            className={`hotbar-slot ${slot.key === 'N' && self.mounted ? 'active-toggle' : ''}`}
            onClick={() => onHotkey(slot.key)}
            title={slot.tip}
          >
            <img src={getPixelIconUrl(slot.icon)} alt={slot.key} className="hotbar-pixel-icon" />
            <span className="hotbar-key">{slot.key}</span>
            {slot.count !== null && <span className="hotbar-count">{slot.count}</span>}
            {rem > 0 && <div className="hotbar-cd-mask">{Math.ceil(rem)}</div>}
          </button>
        );
      })}

      <div style={{ width: 1, height: 34, background: 'rgba(184,142,76,0.38)', margin: '0 2px' }} />

      {/* H: Auto Battle (with tiny "Cài đặt" button perched above, exact Thanh Vân Ký match!) & B: Pouch */}
      <div style={{ position: 'relative' }}>
        <button
          onClick={onOpenAutoSettings}
          style={{
            position: 'absolute',
            top: -19,
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '1px 6px',
            borderRadius: 3,
            background: '#101520',
            border: '1px solid #b88e4c',
            color: '#fde68a',
            fontSize: 9,
            fontWeight: 700,
            whiteSpace: 'nowrap',
            cursor: 'pointer',
          }}
        >
          Cài đặt
        </button>
        <button
          className={`hotbar-slot ${autoBattle ? 'active-toggle' : ''}`}
          onClick={onToggleAuto}
          title="[H] Chiến Đấu Liên Tục (Tự đánh, tự uống bình & tự né vòng đỏ Boss)"
        >
          <img src={getPixelIconUrl('auto_h')} alt="Auto" className="hotbar-pixel-icon" />
          <span className="hotbar-key">H</span>
          <span className="hotbar-count" style={{ color: autoBattle ? '#fde047' : '#94a3b8' }}>
            {autoBattle ? 'Bật' : 'Tắt'}
          </span>
        </button>
      </div>

      <button className="hotbar-slot" onClick={onOpenInventory} title="[B] Hành Trang & Trang Bị">
        <img src={getPixelIconUrl('bag_b')} alt="Hành Trang" className="hotbar-pixel-icon" />
        <span className="hotbar-key">B</span>
      </button>
    </div>
  );
};
