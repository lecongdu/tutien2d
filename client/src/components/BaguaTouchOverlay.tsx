import React, { useEffect, useRef, useState } from 'react';
import type { PlayerSnapshot } from '../../../shared/types.js';
import { getSect, isSkillUnlocked } from '../../../shared/sects.js';
import { getSheetImage, subscribeAuthenticSheets } from '../engine/authenticSheetAtlas.js';
import { getPixelIconUrl, getSkillIconKey } from '../engine/pixelArtAtlas.js';

interface BaguaTouchOverlayProps {
  self: PlayerSnapshot;
  onCastSkill: (slot: 0 | 1 | 2 | 3 | 4 | 5 | 6) => void;
  onDash: () => void;
  onHealHotkey: () => void;
  onOpenSkills: () => void;
}

export const BaguaTouchOverlay: React.FC<BaguaTouchOverlayProps> = ({
  self,
  onCastSkill,
  onDash,
  onHealHotkey,
  onOpenSkills,
}) => {
  const [enabled, setEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth < 860 || 'ontouchstart' in window;
  });
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [, setSheetTick] = useState(0);
  useEffect(() => {
    void getSheetImage('mobileHudChrome');
    return subscribeAuthenticSheets(() => setSheetTick((v) => v + 1));
  }, []);
  const activeKeysRef = useRef<Set<string>>(new Set());
  const draggingRef = useRef(false);
  const baseRef = useRef<HTMLDivElement | null>(null);

  const syncSyntheticKeys = (dx: number, dy: number) => {
    const next = new Set<string>();
    const dead = 10;
    if (dx < -dead) next.add('a');
    if (dx > dead) next.add('d');
    if (dy < -dead) next.add('w');
    if (dy > dead) next.add('s');

    for (const oldKey of activeKeysRef.current) {
      if (!next.has(oldKey)) {
        window.dispatchEvent(new KeyboardEvent('keyup', { key: oldKey }));
      }
    }
    for (const newKey of next) {
      if (!activeKeysRef.current.has(newKey)) {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: newKey }));
      }
    }
    activeKeysRef.current = next;
  };

  useEffect(() => {
    return () => {
      for (const k of activeKeysRef.current) {
        window.dispatchEvent(new KeyboardEvent('keyup', { key: k }));
      }
      activeKeysRef.current.clear();
    };
  }, []);

  const handlePointerMove = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const maxR = 36;
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnobOffset({ x: dx, y: dy });
    syncSyntheticKeys(dx, dy);
  };

  const releaseStick = () => {
    draggingRef.current = false;
    setKnobOffset({ x: 0, y: 0 });
    syncSyntheticKeys(0, 0);
  };

  const activeSectId = self.activeSet === 1 ? self.sectId : self.secondarySectId;
  const sect = getSect(activeSectId);
  const sk0 = sect.skills[0];
  const sk1 = sect.skills[1];
  const sk2 = sect.skills[2];
  const sk2Unlocked = sk2 ? isSkillUnlocked(sk2, self.skillLevels) : false;
  const lowHp = self.hp > 0 && self.hp / Math.max(1, self.maxHp) <= 0.28;

  return (
    <>
      {/* Low-HP Soul Lantern Alert Pill (downed_crest_emblem.png + mcc_pill_jade_9slice.png) */}
      {lowHp && (
        <div
          style={{
            position: 'fixed',
            bottom: 84,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 36,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '5px 14px 5px 8px',
            background: "url('/assets/tvk/mcc_pill_jade_9slice.png') center / 100% 100% no-repeat",
            cursor: 'pointer',
            pointerEvents: 'auto',
            filter: 'drop-shadow(0 4px 12px rgba(220,38,38,0.65))',
          }}
          onClick={onHealHotkey}
          title="Bấm hoặc nhấn phím [Q] để uống Hồi Huyết Hồ Lô ngay!"
        >
          <img
            src="/assets/tvk/downed_crest_emblem.png"
            alt="Trọng Thương"
            style={{ width: 32, height: 32, imageRendering: 'pixelated' }}
          />
          <div style={{ lineHeight: 1.2 }}>
            <div style={{ fontSize: 11, fontWeight: 900, color: '#fca5a5' }}>Sinh Lực Nguy Cấp ({self.hp}/{self.maxHp})</div>
            <div style={{ fontSize: 10, fontWeight: 700, color: '#fef08a' }}>Nhấn [Q] hoặc bấm đây để Hồi Huyết!</div>
          </div>
        </div>
      )}

      {/* Compact Bagua Touch Mode Toggle Button (bottom-right above DPS box) */}
      <button
        type="button"
        onClick={() => {
          if (enabled) releaseStick();
          setEnabled((v) => !v);
        }}
        title={enabled ? 'Ẩn Tay Cầm Bát Quái' : 'Hiện Tay Cầm Bát Quái (Điều khiển cảm ứng / chuột)'}
        style={{
          position: 'fixed',
          right: 12,
          bottom: 142,
          zIndex: 34,
          width: 34,
          height: 34,
          padding: 0,
          border: 'none',
          background: 'transparent',
          cursor: 'pointer',
          opacity: enabled ? 1 : 0.72,
          pointerEvents: 'auto',
        }}
      >
        <img
          src="/assets/tvk/mcc_seal_grid_btn.png"
          alt="Tay Cầm Bát Quái"
          style={{ width: '100%', height: '100%', imageRendering: 'pixelated' }}
        />
      </button>

      {enabled && (
        <>
          {/* Left Analog Bagua Joystick (mjs_bagua_base.png + mjs_jade_knob.png) */}
          <div
            ref={baseRef}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              draggingRef.current = true;
              handlePointerMove(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (draggingRef.current) handlePointerMove(e.clientX, e.clientY);
            }}
            onPointerUp={releaseStick}
            onPointerCancel={releaseStick}
            style={{
              position: 'fixed',
              left: 22,
              bottom: 108,
              width: 112,
              height: 112,
              zIndex: 34,
              touchAction: 'none',
              userSelect: 'none',
              pointerEvents: 'auto',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <img
              src="/assets/tvk/mjs_bagua_base.png"
              alt=""
              draggable={false}
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', imageRendering: 'pixelated' }}
            />
            <img
              src="/assets/tvk/mjs_jade_knob.png"
              alt=""
              draggable={false}
              style={{
                width: 48,
                height: 48,
                imageRendering: 'pixelated',
                transform: `translate(${Math.round(knobOffset.x)}px, ${Math.round(knobOffset.y)}px)`,
                pointerEvents: 'none',
              }}
            />
          </div>

          {/* Right Twin-Dragon Basic Attack & Skill Bronze Rings */}
          <div
            style={{
              position: 'fixed',
              right: 18,
              bottom: 182,
              width: 156,
              height: 146,
              zIndex: 34,
              pointerEvents: 'none',
            }}
          >
            {/* Gold Twin-Dragon Basic Attack [Space] */}
            <button
              type="button"
              onClick={() => onCastSkill(0)}
              title={`${sk0.name} [Space]`}
              style={{
                position: 'absolute',
                right: 4,
                bottom: 4,
                width: 78,
                height: 78,
                padding: 0,
                border: 'none',
                background: "url('/assets/tvk/mcc_ring_attack_gold.png') center / 100% 100% no-repeat",
                cursor: 'pointer',
                pointerEvents: 'auto',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <img
                src={getPixelIconUrl(getSkillIconKey(sk0.castKind, sk0.element, sk0.id), sk0.colorPrimary, sk0.colorSecondary)}
                alt={sk0.name}
                style={{ width: 34, height: 34, imageRendering: 'pixelated' }}
              />
            </button>

            {/* Skill [1] Bronze Ring */}
            {sk1 && (
              <button
                type="button"
                onClick={() => onCastSkill(1)}
                title={`${sk1.name} [Phím 1]`}
                style={{
                  position: 'absolute',
                  left: 6,
                  bottom: 14,
                  width: 56,
                  height: 56,
                  padding: 0,
                  border: 'none',
                  background: "url('/assets/tvk/mcc_ring_skill_bronze.png') center / 100% 100% no-repeat",
                  cursor: 'pointer',
                  pointerEvents: 'auto',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <img
                  src={getPixelIconUrl(getSkillIconKey(sk1.castKind, sk1.element, sk1.id), sk1.colorPrimary, sk1.colorSecondary)}
                  alt={sk1.name}
                  style={{ width: 28, height: 28, imageRendering: 'pixelated' }}
                />
              </button>
            )}

            {/* Skill [2] Bronze Ring (shows padlock if not yet unlocked) */}
            {sk2 && (
              <button
                type="button"
                onClick={() => (sk2Unlocked ? onCastSkill(2) : onOpenSkills())}
                title={sk2Unlocked ? `${sk2.name} [Phím 2]` : `${sk2.name} — Chưa mở khóa (Bấm mở [K])`}
                style={{
                  position: 'absolute',
                  left: 24,
                  top: 6,
                  width: 54,
                  height: 54,
                  padding: 0,
                  border: 'none',
                  background: "url('/assets/tvk/mcc_ring_skill_bronze.png') center / 100% 100% no-repeat",
                  cursor: 'pointer',
                  pointerEvents: 'auto',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: sk2Unlocked ? 1 : 0.65,
                }}
              >
                <img
                  src={getPixelIconUrl(getSkillIconKey(sk2.castKind, sk2.element, sk2.id), sk2.colorPrimary, sk2.colorSecondary)}
                  alt={sk2.name}
                  style={{ width: 26, height: 26, imageRendering: 'pixelated', filter: sk2Unlocked ? 'none' : 'grayscale(1)' }}
                />
                {!sk2Unlocked && (
                  <span style={{ position: 'absolute', fontSize: 8.5, fontWeight: 900, color: '#e2e8f0', textShadow: '0 1px 3px #000' }}>Khóa</span>
                )}
              </button>
            )}

            {/* Dash [Shift] Bronze Ring */}
            <button
              type="button"
              onClick={onDash}
              title="Ngự Phong Lướt [Shift]"
              style={{
                position: 'absolute',
                right: 10,
                top: 0,
                width: 52,
                height: 52,
                padding: 0,
                border: 'none',
                background: "url('/assets/tvk/mcc_ring_skill_bronze.png') center / 100% 100% no-repeat",
                cursor: 'pointer',
                pointerEvents: 'auto',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <img
                src={getPixelIconUrl('dash_shift')}
                alt="Shift"
                style={{ width: 26, height: 26, imageRendering: 'pixelated' }}
              />
            </button>
          </div>
        </>
      )}
    </>
  );
};
