import React, { useEffect, useRef, useState } from 'react';
import type { MobSnapshot, PlayerSnapshot, ServerAnnouncement } from '../../../shared/types.js';
import { formatRealmLabel } from '../../../shared/realms.js';
import { DEBUFF_META, getSect } from '../../../shared/sects.js';
import { MAP_DEFS, TILE_SIZE } from '../../../shared/maps.js';
import { BESTIARY_LIST, CONG_PHAPS } from '../../../shared/systems.js';
import { evalStoryChapterProgress, STORY_CHAPTERS } from '../../../shared/story.js';
import { drawPaperDollCharacter } from '../engine/pixelSprites.js';
import { subscribeAuthenticSheets } from '../engine/authenticSheetAtlas.js';
import { minimapUvToWorld, renderMinimap } from '../engine/mapRenderer.js';
import { getPixelIconUrl } from '../engine/pixelArtAtlas.js';

interface TopHudProps {
  self: PlayerSnapshot;
  players: PlayerSnapshot[];
  mobs: MobSnapshot[];
  targetMob: MobSnapshot | null;
  worldTimeMs: number;
  channelCounts: Record<number, number>;
  fps: number;
  weatherEnabled: boolean;
  bossSmoothMode: boolean;
  announcement: ServerAnnouncement | null;
  toast: { text: string; tone?: 'gold' | 'jade' | 'danger' } | null;
  onToggleWeather: () => void;
  onToggleBossSmooth: () => void;
  onTogglePk: () => void;
  onToggleStance: () => void;
  onToggleBatterySaver: () => void;
  onDivineSense: () => void;
  onFishCast: () => void;
  onBreakthrough: () => void;
  onOpenSkills: () => void;
  onOpenInventory: () => void;
  onOpenWorldMap: () => void;
  onOpenLeaderboard: () => void;
  onOpenNpcList: () => void;
  onOpenAbode: () => void;
  onOpenShop: () => void;
  onOpenFabao: () => void;
  onOpenPet: () => void;
  onOpenQuests: () => void;
  onOpenBestiary: () => void;
  onOpenParty: () => void;
  onOpenWorldBoss: () => void;
  onOpenDeals: () => void;
  onOpenTuHon: () => void;
  onOpenTienKhu: () => void;
  onOpenStory: () => void;
  onClaimStoryChapter: (chapter: number) => void;
  onNextDungeonFloor: (floor: number) => void;
  onLeaveDungeon: () => void;
  onOpenMenu: () => void;
  onGuideAction: () => void;
  onSwitchChannel: (ch: number) => void;
  autoWalkTarget?: { x: number; y: number } | null;
  onMinimapWalk?: (worldX: number, worldY: number) => void;
}

export const TopHud: React.FC<TopHudProps> = ({
  self,
  players,
  mobs,
  targetMob,
  worldTimeMs,
  channelCounts,
  fps,
  weatherEnabled,
  bossSmoothMode,
  announcement,
  toast,
  onToggleWeather,
  onToggleBossSmooth,
  onTogglePk,
  onToggleStance,
  onToggleBatterySaver,
  onDivineSense,
  onFishCast,
  onBreakthrough,
  onOpenSkills,
  onOpenInventory,
  onOpenWorldMap,
  onOpenLeaderboard,
  onOpenNpcList,
  onOpenAbode,
  onOpenShop,
  onOpenFabao,
  onOpenPet,
  onOpenQuests,
  onOpenBestiary,
  onOpenParty,
  onOpenWorldBoss,
  onOpenDeals,
  onOpenTuHon,
  onOpenTienKhu,
  onOpenStory,
  onClaimStoryChapter,
  onNextDungeonFloor,
  onLeaveDungeon,
  onOpenMenu,
  onGuideAction,
  onSwitchChannel,
  autoWalkTarget,
  onMinimapWalk,
}) => {
  const portraitRef = useRef<HTMLCanvasElement | null>(null);
  const minimapRef = useRef<HTMLCanvasElement | null>(null);
  const [stripExpanded, setStripExpanded] = useState(true);
  const [minimapZoom, setMinimapZoom] = useState<1 | 2>(2);
  const [, setSheetTick] = useState(0);

  useEffect(() => subscribeAuthenticSheets(() => setSheetTick((v) => v + 1)), []);

  const activeSectId = self.activeSet === 1 ? self.sectId : self.secondarySectId;
  const activeSect = getSect(activeSectId);
  const mainCp = CONG_PHAPS.find((c) => c.id === self.mainCongPhapId) ?? CONG_PHAPS[0];
  const mapDef = MAP_DEFS[self.mapId];
  const tuViPct = Math.min(100, Math.floor((self.tuVi / Math.max(1, self.tuViMax)) * 100));
  const canBreakthrough = self.tuVi >= self.tuViMax;

  const appearanceKey = JSON.stringify(self.appearance);
  useEffect(() => {
    const paint = () => {
      const c = portraitRef.current;
      if (!c) return;
      const ctx = c.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#0d1526';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.imageSmoothingEnabled = false;
      drawPaperDollCharacter(ctx, 24, 24, self.appearance, activeSectId, 'down', false, 0, { scale: 1, chibiBust: true, realmIndex: self.realmIndex });
    };
    paint();
    return subscribeAuthenticSheets(() => {
      paint();
      setSheetTick((v) => v + 1);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appearanceKey, activeSectId]);

  useEffect(() => {
    if (!minimapRef.current) return;
    renderMinimap(minimapRef.current, self.mapId, self, players, mobs, autoWalkTarget, minimapZoom);
  }, [self, players, mobs, autoWalkTarget, minimapZoom]);

  const dayCycleMs = 12 * 60 * 1000;
  const totalMins = Math.floor(((worldTimeMs % dayCycleMs) / dayCycleMs) * 24 * 60);
  const hh = String(Math.floor(totalMins / 60)).padStart(2, '0');
  const mm = String(totalMins % 60).padStart(2, '0');
  const isNight = totalMins < 330 || totalMins >= 1140;

  const activeStoryDef =
    STORY_CHAPTERS.find((c) => !self.claimedStoryChapters.includes(c.chapter)) ?? null;
  const activeStoryProg = activeStoryDef ? evalStoryChapterProgress(self, activeStoryDef.chapter) : null;

  const smartStoryBtn =
    activeStoryDef && activeStoryProg
      ? activeStoryProg.done
        ? 'Nhận Thưởng!'
        : activeStoryProg.nextAction === 'open_skills'
          ? 'Mở Kỹ Năng [K]'
          : activeStoryProg.nextAction === 'open_inventory'
            ? 'Rèn Trang Bị [B]'
            : activeStoryProg.nextAction === 'open_tuhon'
              ? 'Mở Tụ Hồn'
              : activeStoryProg.nextAction === 'open_tienkhu'
                ? 'Vào Tiên Khư'
                : activeStoryProg.nextAction === 'open_abode'
                  ? 'Mở Động Phủ [I]'
                  : activeStoryProg.nextAction === 'breakthrough'
                    ? 'Độ Kiếp Ngay!'
                    : activeStoryDef.actionLabel
      : '';

  const guideInfo = activeStoryDef && activeStoryProg
    ? {
        chapter: activeStoryDef.chapter,
        step: `Chính Tuyến ${activeStoryDef.chapter}/${STORY_CHAPTERS.length}`,
        text: `${activeStoryDef.objectiveLabel} (${activeStoryProg.current}/${activeStoryProg.target})`,
        subHint: activeStoryProg.subHint,
        btn: smartStoryBtn,
        done: activeStoryProg.done,
      }
    : null;

  const targetDist = targetMob ? Math.round(Math.hypot(targetMob.x - self.x, targetMob.y - self.y)) : 0;

  return (
    <>
      {/* TOP-LEFT: Exact Thanh Vân Ký Unit Frame + Tông / Khí Vận + Guide Card + Tiên Lộ */}
      <div className="hud-top-left">
        <div className="player-status-wrap">
          <div className="portrait-ring" onClick={onOpenInventory} title="Nhân vật & Hành trang [C/B]">
            <canvas ref={portraitRef} width={48} height={48} style={{ borderRadius: '50%', imageRendering: 'pixelated' }} />
            <img src="/assets/tvk/avatar_ring_empty.png" alt="" className="portrait-ring-bezel" />
            <div className="tuvi-pct-badge">{tuViPct}%</div>
          </div>

          <div className="status-bars-shell">
            <div className="status-name-banner">
              <span style={{ fontWeight: 800, color: '#fef08a', fontSize: 12 }}>{self.name}</span>
              <span style={{ fontSize: 10.5, color: '#e2e8f0', fontWeight: 700 }}>
                {formatRealmLabel(self.realmIndex, self.realmSubStage)}
              </span>
            </div>

            <div className="bar-track">
              <div className="bar-fill hp" style={{ width: `${(self.hp / Math.max(1, self.maxHp)) * 100}%` }} />
              <div className="bar-label">{self.hp} / {self.maxHp}</div>
            </div>

            <div className="bar-track thin">
              <div className="bar-fill mp" style={{ width: `${(self.mp / Math.max(1, self.maxMp)) * 100}%` }} />
              <div className="bar-label">{self.mp} / {self.maxMp}</div>
            </div>

            <div
              className="bar-track tuvi-bar"
              onClick={canBreakthrough ? onBreakthrough : undefined}
              style={{ cursor: canBreakthrough ? 'pointer' : 'default' }}
              title="Tích đủ 100% Tu Vi để Đột Phá / Độ Kiếp"
            >
              <div className="bar-fill tuvi" style={{ width: `${tuViPct}%` }} />
              <div className="bar-label" style={{ fontSize: 9.2 }}>Tu Vi {self.tuVi} / {self.tuViMax}</div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 1, textShadow: '0 1px 3px #000' }}>
              <span className="hud-currency-plate" title="Linh Thạch hiện có">
                <img src="/assets/tvk/linh_thach_icon.png" alt="" style={{ width: 14, height: 14, imageRendering: 'pixelated' }} />
                {self.linhThach}
              </span>
              <span style={{ fontSize: 10.5, fontWeight: 800, color: '#fde047' }}>LC {self.combatPower}</span>
              <span style={{ fontSize: 10, fontWeight: 700, color: activeSect.accentColor }}>[{activeSect.name}]</span>
            </div>
          </div>
        </div>

        {/* Exact Compact Tông + Khí Vận Badges right below Portrait (matching media_1797406756500_819ae4bb.jpg!) */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 6 }}>
          <button
            className="square-badge-btn"
            style={{ color: mainCp.color }}
            onClick={onOpenSkills}
            title={`Công Pháp Chủ Tu: ${mainCp.name} (Bấm mở [K])`}
          >
            Tông
          </button>
          <button
            className="square-badge-btn"
            style={{ color: '#e9d5ff' }}
            onClick={onOpenInventory}
            title={`Khí Vận: ${self.khiVan}`}
          >
            KV {self.khiVan}
          </button>
          <button className="square-badge-btn" onClick={onToggleStance} title="Chuyển dáng Cầm Tay ↔ Ngự Khí Bay">
            {self.appearance.weaponStance === 'fly' ? 'Bay' : 'Cầm'}
          </button>
        </div>

        {canBreakthrough && (
          <button
            className="xk-btn xk-btn-gold"
            onClick={onBreakthrough}
            style={{ width: 248, padding: '6px 10px', fontSize: 12, fontWeight: 800, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
          >
            <img src={getPixelIconUrl('hud_breakthrough')} alt="" style={{ width: 15, height: 15, imageRendering: 'pixelated' }} />
            Tu Vi Viên Mãn — Độ Kiếp Đột Phá!
          </button>
        )}

        {/* Lightweight Translucent Tutorial / Guide Row (NO bulky opaque box, 1:1 media_1797406756500_819ae4bb.jpg!) */}
        {guideInfo && (
          <div style={{ width: 256, display: 'flex', flexDirection: 'column', gap: 5, textShadow: '0 1px 3px #000, 0 0 5px #000' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
              <span
                style={{
                  padding: '1px 7px',
                  borderRadius: 3,
                  background: 'rgba(180, 120, 35, 0.85)',
                  border: '1px solid #fde047',
                  fontSize: 10,
                  fontWeight: 800,
                  color: '#fef9c3',
                  cursor: 'pointer',
                }}
                onClick={onOpenStory}
              >
                {guideInfo.step}
              </span>
              <button
                style={{
                  padding: '2px 8px',
                  borderRadius: 4,
                  background: guideInfo.done ? 'rgba(21, 128, 61, 0.88)' : 'rgba(138, 102, 56, 0.78)',
                  border: '1px solid rgba(254, 240, 138, 0.65)',
                  color: '#fffbeb',
                  fontSize: 10.5,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
                onClick={() => (guideInfo.done ? onClaimStoryChapter(guideInfo.chapter) : onGuideAction())}
              >
                {guideInfo.btn}
              </button>
            </div>
            <div style={{ fontSize: 11, color: '#f8fafc', lineHeight: 1.35, fontWeight: 600 }}>
              {guideInfo.text}
            </div>
            {guideInfo.subHint && !guideInfo.done && (
              <div style={{ fontSize: 10.2, color: '#fde047', lineHeight: 1.3, fontWeight: 700 }}>
                → {guideInfo.subHint}
              </div>
            )}
          </div>
        )}

        {/* Exact Compact 3-Button Row: Theo dõi | Tổ đội | Tiên Lộ (J) */}
        <div style={{ display: 'flex', gap: 5 }}>
          <button className="square-badge-btn" style={{ height: 24, padding: '0 8px' }} onClick={onOpenBestiary} title="Đồ Giám Yêu Thú [U]">
            <img src={getPixelIconUrl('ui_tome')} alt="" style={{ width: 13, height: 13, imageRendering: 'pixelated' }} /> Theo dõi ({Object.keys(self.bestiary).length}/{BESTIARY_LIST.length})
          </button>
          <button className="square-badge-btn" style={{ height: 24, padding: '0 8px', color: self.partyId ? '#5eead4' : '#e2e8f0' }} onClick={onOpenParty}>
            Tổ đội{self.partyId ? ` (${self.partyMembers.length}/4)` : ''}
          </button>
          <button className="square-badge-btn" style={{ height: 24, padding: '0 8px', color: '#fde68a' }} onClick={onOpenQuests}>
            <img src={getPixelIconUrl('ui_quest')} alt="" style={{ width: 13, height: 13, imageRendering: 'pixelated' }} /> Tiên Lộ (J)
          </button>
        </div>

        {/* Inline Floating [Chính] Main Story Quest Line matching media_1797406756500_819ae4bb.jpg! */}
        {activeStoryDef && activeStoryProg && (
          <div
            style={{
              width: 256,
              padding: '4px 6px',
              borderRadius: 4,
              background: 'rgba(12, 16, 24, 0.45)',
              textShadow: '0 1px 3px #000, 0 0 4px #000',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
              <span style={{ fontSize: 11.5, fontWeight: 800, color: '#f8fafc', cursor: 'pointer' }} onClick={onOpenStory}>
                <span style={{ color: '#fde047' }}>[Chính]</span> {activeStoryDef.title}
              </span>
              <button
                style={{
                  padding: '2px 7px',
                  borderRadius: 3,
                  background: 'rgba(15, 22, 34, 0.85)',
                  border: '1px solid rgba(148,163,184,0.4)',
                  color: '#f8fafc',
                  fontSize: 10,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
                onClick={() => (activeStoryProg.done ? onClaimStoryChapter(activeStoryDef.chapter) : onGuideAction())}
              >
                {activeStoryProg.done ? 'Nhận' : 'Tự làm'}
              </button>
            </div>
            <div style={{ fontSize: 10.5, color: '#e2e8f0', marginTop: 2 }}>
              {activeStoryDef.objectiveLabel} ({activeStoryProg.current}/{activeStoryProg.target})
            </div>
          </div>
        )}

        {/* Live Compact Party Mini-Frame when teamed up! */}
        {self.partyId && self.partyMembers.length > 0 && (
          <div className="xk-panel" style={{ width: 224, padding: '6px 8px', display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div style={{ fontSize: 10.5, fontWeight: 800, color: '#2dd4bf' }}>Tổ Đội ({self.partyMembers.length}/4 · +15% Tu Vi)</div>
            {self.partyMembers.map((m) => (
              <div key={m.id} style={{ fontSize: 10.5 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#e2e8f0' }}>
                  <span>{m.isLeader ? '[Đội trưởng] ' : ''}{m.name}</span>
                  <span style={{ color: '#94a3b8' }}>{Math.round((m.hp / Math.max(1, m.maxHp)) * 100)}%</span>
                </div>
                <div style={{ height: 4, background: '#1e1218', borderRadius: 2, overflow: 'hidden', marginTop: 1 }}>
                  <div style={{ height: '100%', width: `${(m.hp / Math.max(1, m.maxHp)) * 100}%`, background: '#ef4444' }} />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Dedicated Fishing CTA when in Vọng Nguyệt Trúc Hồ */}
        {self.mapId === 'vong_nguyet_ho' && (
          <button className="xk-btn xk-btn-jade" style={{ width: 264, padding: '8px 12px', fontSize: 12.5, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }} onClick={onFishCast}>
            <img src={getPixelIconUrl('ui_fishing')} alt="" style={{ width: 16, height: 16, imageRendering: 'pixelated' }} />
            Buông Cần Câu Cá · Vọng Nguyệt Hồ ({self.fishCaught})
          </button>
        )}
      </div>

      {/* TOP-CENTER: Live Playable Dungeon Banner, Target Frame & Global Announcements */}
      <div className="hud-top-center">
        {self.dungeon && self.mapId === 'tien_khu_nguc' && (
          <div
            className="xk-panel"
            style={{
              padding: '7px 14px',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              borderColor: self.dungeon.cleared ? '#4ade80' : '#f59e0b',
              boxShadow: self.dungeon.cleared ? '0 0 22px rgba(74,222,128,0.4)' : '0 0 18px rgba(245,158,11,0.35)',
            }}
          >
            <div>
              <div style={{ fontWeight: 800, fontSize: 12.5, color: self.dungeon.cleared ? '#4ade80' : '#fde047' }}>
                {self.dungeon.cleared
                  ? `VƯỢT ẢI TIÊN KHƯ · TẦNG ${self.dungeon.floor} THÀNH CÔNG!`
                  : `TIÊN KHƯ CỔ ĐIỆN · TẦNG ${self.dungeon.floor} — ${self.dungeon.guardianName}`}
              </div>
              <div style={{ fontSize: 11, color: '#cbd5e1', marginTop: 1 }}>
                {self.dungeon.cleared
                  ? 'Nhặt bảo rương rơi trên sàn rồi tiến tầng tiếp theo!'
                  : `Yêu thú & Thủ Tháp còn lại: ${self.dungeon.remainingMobs}/${self.dungeon.totalMobs} (Bấm [H] tự đánh & né vòng đỏ)`}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              {self.dungeon.cleared && self.dungeon.floor < 15 && (
                <button
                  className="xk-btn xk-btn-gold"
                  style={{ padding: '5px 11px', fontSize: 11.5 }}
                  onClick={() => onNextDungeonFloor(self.dungeon!.floor + 1)}
                >
                  Tiến Tầng {self.dungeon.floor + 1} →
                </button>
              )}
              <button
                className="xk-btn xk-btn-danger"
                style={{ padding: '5px 10px', fontSize: 11 }}
                onClick={onLeaveDungeon}
              >
                Thoát Ngục
              </button>
            </div>
          </div>
        )}

        {targetMob && !targetMob.dead && (
          <div className="xk-panel target-frame">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontWeight: 800, color: targetMob.isBoss ? '#fde047' : '#f8fafc' }}>{targetMob.name}</span>
                <span
                  style={{
                    fontSize: 10, padding: '1px 5px', borderRadius: 3,
                    background: targetMob.isBoss ? 'rgba(245,158,11,0.28)' : 'rgba(239,68,68,0.24)',
                    color: targetMob.isBoss ? '#fcd34d' : '#fca5a5', fontWeight: 700,
                  }}
                >
                  {targetMob.tag}
                </span>
              </div>
              <span style={{ fontSize: 11, color: '#93c5fd', fontWeight: 600 }}>Cách {targetDist} px</span>
            </div>

            <div className="target-hp-wrap">
              <div className="bar-fill hp" style={{ width: `${(targetMob.hp / Math.max(1, targetMob.maxHp)) * 100}%` }} />
              {targetMob.isBoss && (
                <>
                  <div className="phase-tick" style={{ left: '70%' }} title="70% Pha 2" />
                  <div className="phase-tick" style={{ left: '30%' }} title="30% Cuồng Nộ" />
                </>
              )}
              <div className="bar-label">
                {targetMob.hp} / {targetMob.maxHp} ({Math.round((targetMob.hp / Math.max(1, targetMob.maxHp)) * 100)}%)
              </div>
            </div>

            {targetMob.debuffs.length > 0 && (
              <div style={{ display: 'flex', gap: 5, marginTop: 5 }}>
                {targetMob.debuffs.map((d) => {
                  const meta = DEBUFF_META[d.type];
                  const sec = Math.max(0, Math.ceil((d.expiresAt - Date.now()) / 1000));
                  return (
                    <span
                      key={d.type}
                      style={{
                        padding: '1px 6px', borderRadius: 3, background: 'rgba(13, 18, 29, 0.92)',
                        border: `1px solid ${meta.color}`, color: meta.color, fontSize: 10, fontWeight: 700,
                      }}
                    >
                      {meta.short} ×{d.stacks} · {sec}s
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {announcement && (
          <div className="announcement-banner">
            <span style={{ color: '#fb923c', marginRight: 8 }}>[{announcement.title}]</span>
            {announcement.text}
          </div>
        )}

        {toast && (
          <div
            className="toast-pill"
            style={{
              borderColor: toast.tone === 'danger' ? '#f87171' : toast.tone === 'jade' ? '#2dd4bf' : '#ecc97e',
              color: toast.tone === 'danger' ? '#fecaca' : toast.tone === 'jade' ? '#99f6e4' : '#fef08a',
            }}
          >
            {toast.text}
          </div>
        )}
      </div>

      {/* TOP-RIGHT: Exact 8 Floating Pixel Icons (steps/52/media_0.png: Thiên Thời | Ưu đãi | Cửa hàng | Tụ Hồn | Tiên Khư | BXH | Sự kiện | Menu >) */}
      <div className="hud-top-right">
        <div className="floating-feature-strip" style={{ alignItems: 'center' }}>
          {stripExpanded && (
            <>
              <button className="floating-icon-btn" onClick={onToggleWeather} style={{ opacity: weatherEnabled ? 1 : 0.55 }} title="Thời tiết">
                <img src={getPixelIconUrl('hud_weather')} alt="Thiên Thời" className="pixel-img" />
                <span>Thiên Thời</span>
              </button>
              <button className="floating-icon-btn" style={{ position: 'relative' }} onClick={onOpenDeals} title="Ưu đãi & Điểm Danh 7 Ngày">
                <img src={getPixelIconUrl('hud_uudai')} alt="Ưu đãi" className="pixel-img" />
                {self.dailyClaimedDays.length < 7 && (
                  <span style={{ position: 'absolute', top: 0, right: 6, width: 12, height: 12, borderRadius: '50%', background: '#dc2626', color: '#fff', fontSize: 8.5, fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>!</span>
                )}
                <span>Ưu đãi</span>
              </button>
              <button className="floating-icon-btn" onClick={onOpenShop} title="Cửa hàng Vạn Bảo Các [P]">
                <img src={getPixelIconUrl('hud_shop')} alt="Cửa hàng" className="pixel-img" />
                <span>Cửa hàng</span>
              </button>
              <button className="floating-icon-btn" onClick={onOpenTuHon} title={`Tụ Hồn · Tứ Linh Hồn Ấn (Hồn Khí: ${self.honKhi})`}>
                <img src={getPixelIconUrl('hud_tuhon')} alt="Tụ Hồn" className="pixel-img" />
                <span>Tụ Hồn</span>
              </button>
              <button className="floating-icon-btn" onClick={onOpenTienKhu} title={`Tiên Khư Thí Luyện (Tầng ${self.tienKhuFloor}/15)`}>
                <img src={getPixelIconUrl('hud_tienkhu')} alt="Tiên Khư" className="pixel-img" />
                <span>Tiên Khư</span>
              </button>
              <button className="floating-icon-btn" onClick={onOpenLeaderboard} title="Bảng Xếp Hạng [Y]">
                <img src={getPixelIconUrl('hud_bxh')} alt="BXH" className="pixel-img" />
                <span>BXH</span>
              </button>
              <button className="floating-icon-btn" style={{ position: 'relative' }} onClick={onOpenWorldBoss} title="Sự kiện Boss Thế Giới 21:00">
                <img src={getPixelIconUrl('hud_event')} alt="Sự kiện" className="pixel-img" />
                <span style={{ position: 'absolute', top: 0, right: 6, width: 12, height: 12, borderRadius: '50%', background: '#dc2626', color: '#fff', fontSize: 8.5, fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>!</span>
                <span>Sự kiện</span>
              </button>
            </>
          )}
          <button className="floating-icon-btn" style={{ position: 'relative' }} onClick={onOpenMenu} title="Danh Mục Hoàng Thành (Menu 4 cột)">
            <img src={getPixelIconUrl('hud_menu')} alt="Menu" className="pixel-img" />
            {self.unreadMails > 0 && (
              <span style={{ position: 'absolute', top: 0, right: 4, minWidth: 14, height: 14, borderRadius: 99, background: '#dc2626', color: '#fff', fontSize: 9, fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 3px' }}>
                {self.unreadMails}
              </span>
            )}
            <span>Menu</span>
          </button>
          <button
            className="xk-btn"
            style={{ padding: '4px 5px', fontSize: 10, height: 24, alignSelf: 'center' }}
            onClick={() => setStripExpanded((v) => !v)}
            title="Thu gọn / Mở rộng thanh chức năng"
          >
            {stripExpanded ? '›' : '‹'}
          </button>
        </div>

        <div className="minimap-column">
          <div className="zone-header-pill" onClick={onOpenWorldMap}>
            {mapDef.shortName} ({Math.round(self.x / TILE_SIZE)}, {Math.round(self.y / TILE_SIZE)})
          </div>

          <div className="minimap-compass-wrap">
            <div
              className="minimap-frame"
              style={{ cursor: 'crosshair' }}
              onClick={(e) => {
                if (!onMinimapWalk) {
                  onOpenWorldMap();
                  return;
                }
                const rect = e.currentTarget.getBoundingClientRect();
                const u = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
                const v = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
                const { worldX, worldY } = minimapUvToWorld(self, u, v, minimapZoom);
                onMinimapWalk(worldX, worldY);
              }}
              title="Nhấp lên Rada Pixel để tự tìm đường · Bấm [M] mở Đại Lục Đồ Pixel"
            >
              <canvas ref={minimapRef} width={114} height={114} className="minimap-canvas" />
            </div>
            <img src="/assets/tvk/minimap_compass_bezel.png" alt="" className="minimap-compass-bezel" />
            <button
              type="button"
              onClick={() => setMinimapZoom((z) => (z === 2 ? 1 : 2))}
              title="Chuyển độ phóng đại Rada Pixel (2x Cận cảnh / 1x Toàn khu)"
              style={{
                position: 'absolute',
                bottom: 2,
                left: 2,
                width: 24,
                height: 22,
                borderRadius: 4,
                background: '#0f1522',
                border: '1.5px solid #5eead4',
                color: '#99f6e4',
                fontSize: 9.5,
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                zIndex: 4,
                padding: 0,
              }}
            >
              {minimapZoom}x
            </button>
            <div className="minimap-m-btn" onClick={onOpenWorldMap}>M</div>
          </div>

          {/* Unified Sleek Dark Translucent Control Card matching media_1797406756500_819ae4bb.jpg! */}
          <div className="minimap-control-card">
            <div className="telemetry-box" style={{ lineHeight: 1.3 }}>
              <div>
                <span
                  style={{ color: '#4ade80', fontWeight: 700, cursor: 'pointer' }}
                  onClick={() => onSwitchChannel((self.channel % 3) + 1)}
                  title="Nhấn chuyển Khu 1–3"
                >
                  ● Khu {self.channel} ({channelCounts[self.channel] ?? players.length}/100)
                </span>
              </div>
              <div>{isNight ? 'Đêm' : 'Ngày'} {hh}:{mm} · {mapDef.tempC}°C</div>
              <div>
                <span style={{ color: mapDef.isSafe ? '#4ade80' : '#f87171', fontWeight: 700 }}>
                  {mapDef.isSafe ? 'Hòa bình' : 'Săn Yêu'}
                </span>{' '}
                · <span style={{ color: '#e2e8f0' }}>{fps} FPS</span>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4 }}>
              <button className="zone-action-btn" onClick={onOpenNpcList}>
                <img src="/assets/tvk/npc_finder_icon.png" alt="" style={{ width: 13, height: 13, imageRendering: 'pixelated' }} /> NPC
              </button>
              <button className="zone-action-btn" onClick={onToggleBatterySaver} title="Tiết kiệm pin OLED">
                <img src="/assets/tvk/set_display.png" alt="" style={{ width: 13, height: 13, imageRendering: 'pixelated' }} /> Pin
              </button>
              <button className="zone-action-btn" style={{ gridColumn: 'span 2', color: '#fde68a' }} onClick={onOpenWorldMap}>
                <img src={getPixelIconUrl('ui_map')} alt="" style={{ width: 13, height: 13, imageRendering: 'pixelated' }} /> Truyền Tống · M
              </button>
              <button className="zone-action-btn" style={{ color: '#4ade80' }} onClick={onTogglePk}>
                <img src="/assets/tvk/ico_pk_peace.png" alt="" style={{ width: 13, height: 13, imageRendering: 'pixelated' }} />{' '}
                {self.pkMode === 'peace' ? 'Hòa bình' : self.pkMode === 'faction' ? 'Chính Ma' : 'PK'}
              </button>
              <button className="zone-action-btn" onClick={onDivineSense} title="Thần Thức [:]">
                <img src="/assets/tvk/ico_spirit_sense_idle.png" alt="" style={{ width: 13, height: 13, imageRendering: 'pixelated' }} /> Thần Thức [:]
              </button>
            </div>
          </div>

          <button
            style={{
              padding: '3px 10px',
              borderRadius: 4,
              background: bossSmoothMode ? 'rgba(13, 62, 54, 0.85)' : 'rgba(11, 16, 25, 0.78)',
              border: '1px solid rgba(74, 222, 128, 0.45)',
              color: '#86efac',
              fontSize: 10.5,
              fontWeight: 700,
              cursor: 'pointer',
            }}
            onClick={onToggleBossSmooth}
          >
            ● {fps} FPS · Mượt Boss
          </button>
        </div>
      </div>
    </>
  );
};
