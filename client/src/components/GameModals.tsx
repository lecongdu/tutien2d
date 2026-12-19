import React, { useEffect, useRef, useState } from 'react';
import type { InventoryItem, MapId, MobSnapshot, PlayerSnapshot, SectId } from '../../../shared/types.js';
import {
  canUnlockSkillAtRealm,
  DEBUFF_META,
  getEffectiveSkillLevel,
  getSect,
  getSkillUnlockRequirement,
  isSkillUnlocked,
  SECTS,
} from '../../../shared/sects.js';
import { CONG_PHAPS, LINH_VANS, TALISMAN_RECIPES } from '../../../shared/systems.js';
import { MAP_COLS, MAP_DEFS, MAP_LIST, MAP_ROWS, TILE_SIZE, TU_LINH_TIERS, WORLD_MAP_PINS, type NpcDef } from '../../../shared/maps.js';
import { formatRealmLabel, getRealmDef, getSpiritRoot, REALMS } from '../../../shared/realms.js';
import { RARITY_META } from '../../../shared/items.js';
import { evalKyNgoProgress, evalStoryChapterProgress, KY_NGO_CHRONICLES, STORY_CHAPTERS } from '../../../shared/story.js';
import { drawPaperDollCharacter } from '../engine/pixelSprites.js';
import { getSheetImage, subscribeAuthenticSheets } from '../engine/authenticSheetAtlas.js';
import { drawArticulatedWeapon } from '../engine/charPixelRenderer.js';
import { renderCombatVfx } from '../engine/vfxRenderer.js';
import {
  getLinhVanIconUrl,
  getPixelIconUrl,
  getRealmOrbIconUrl,
  getSkillIconKey,
  getZoneDioramaUrl,
} from '../engine/pixelArtAtlas.js';
import {
  getPixelZoneThumbnailUrl,
  renderPixelContinentCanvas,
  renderTacticalPixelZoneMap,
} from '../engine/pixelWorldMapRenderer.js';
import { apiGetLeaderboard, type LeaderboardEntry } from '../net/client.js';

export type ActiveModal =
  | null
  | { kind: 'skills' }
  | { kind: 'starter_weapon' }
  | { kind: 'world_map' }
  | { kind: 'inventory' }
  | { kind: 'leaderboard' }
  | { kind: 'npc_list' }
  | { kind: 'npc_dialog'; npc: NpcDef }
  | { kind: 'system_menu' }
  | { kind: 'abode' }
  | { kind: 'fabao' }
  | { kind: 'pet' }
  | { kind: 'quests' }
  | { kind: 'shop' }
  | { kind: 'giftcode' }
  | { kind: 'world_boss' }
  | { kind: 'bestiary' }
  | { kind: 'party' }
  | { kind: 'auto_settings' }
  | { kind: 'auction' }
  | { kind: 'mail' }
  | { kind: 'friends' }
  | { kind: 'wiki' }
  | { kind: 'tuhon' }
  | { kind: 'tienkhu' }
  | { kind: 'deals' }
  | { kind: 'offline' }
  | { kind: 'story' };

interface GameModalsProps {
  modal: ActiveModal;
  self: PlayerSnapshot;
  players?: PlayerSnapshot[];
  mobs?: MobSnapshot[];
  autoWalkTarget?: { x: number; y: number } | null;
  inventory: InventoryItem[];
  channelCounts: Record<number, number>;
  weatherEnabled: boolean;
  onClose: () => void;
  onMapWalk?: (worldX: number, worldY: number) => void;
  onSwitchSect: (sectId: SectId, targetSet: 1 | 2) => void;
  onUpgradeSkill: (skillId: string) => void;
  onSocketRune: (skillId: string, slotIndex: 0 | 1 | 2, runeId: string) => void;
  onEquipCongPhap: (congPhapId: string, role: 'main' | 'sub') => void;
  onClaimStarterWeapon: (sectId: SectId) => void;
  onFishCast: () => void;
  onTeleport: (mapId: MapId, channel?: number) => void;
  onEnterTuLinh: (tier: number) => void;
  onSwitchChannel: (channel: number) => void;
  onToggleWeather: () => void;
  onEquipItem: (uid: string) => void;
  onSellItem: (uid: string) => void;
  onSellTrash: () => void;
  onClaimTestChest: () => void;
  onCraftTalisman: (recipeId: string) => void;
  onEnhanceSlot: (slot: 'weapon' | 'robe' | 'crown' | 'pendant' | 'boots') => void;
  onOptimizeGear: () => void;
  onBreakthrough: () => void;
  onToggleStance: () => void;
  onAutoWalkNpc: (npc: NpcDef) => void;
  onRestockShop: () => void;
  onClaimStoryChapter?: (chapter: number) => void;
  onNavigateStory?: (chapter: number, targetMapId: MapId, actionType: string) => void;
  onOpenModal: (m: ActiveModal) => void;
}

export const GameModals: React.FC<GameModalsProps> = ({
  modal,
  self,
  players = [],
  mobs = [],
  autoWalkTarget = null,
  inventory,
  channelCounts,
  weatherEnabled,
  onClose,
  onMapWalk,
  onSwitchSect,
  onUpgradeSkill,
  onSocketRune,
  onEquipCongPhap,
  onClaimStarterWeapon,
  onFishCast,
  onTeleport,
  onEnterTuLinh,
  onSwitchChannel,
  onToggleWeather,
  onEquipItem,
  onSellItem,
  onSellTrash,
  onClaimTestChest,
  onCraftTalisman,
  onEnhanceSlot,
  onOptimizeGear,
  onBreakthrough,
  onToggleStance,
  onAutoWalkNpc,
  onRestockShop,
  onClaimStoryChapter,
  onNavigateStory,
  onOpenModal,
}) => {
  if (!modal) return null;
  const handledHere = ['skills', 'starter_weapon', 'world_map', 'inventory', 'leaderboard', 'npc_list', 'npc_dialog'].includes(modal.kind);
  if (!handledHere) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="xk-panel modal-box" onClick={(e) => e.stopPropagation()}>
        {modal.kind === 'skills' && (
          <SkillsModalContent
            self={self}
            inventory={inventory}
            onClose={onClose}
            onSwitchSect={onSwitchSect}
            onUpgradeSkill={onUpgradeSkill}
            onSocketRune={onSocketRune}
            onEquipCongPhap={onEquipCongPhap}
            onCraftTalisman={onCraftTalisman}
          />
        )}
        {modal.kind === 'starter_weapon' && (
          <StarterWeaponContent
            self={self}
            onClose={onClose}
            onClaim={onClaimStarterWeapon}
            onToggleStance={onToggleStance}
          />
        )}
        {modal.kind === 'world_map' && (
          <WorldMapContent
            self={self}
            players={players}
            mobs={mobs}
            autoWalkTarget={autoWalkTarget}
            channelCounts={channelCounts}
            weatherEnabled={weatherEnabled}
            onClose={onClose}
            onTeleport={onTeleport}
            onEnterTuLinh={onEnterTuLinh}
            onSwitchChannel={onSwitchChannel}
            onToggleWeather={onToggleWeather}
            onAutoWalkNpc={onAutoWalkNpc}
            onMapWalk={onMapWalk}
            onOpenAutoSettings={() => onOpenModal({ kind: 'auto_settings' })}
            onOpenOffline={() => onOpenModal({ kind: 'offline' })}
          />
        )}
        {modal.kind === 'inventory' && (
          <InventoryContent
            self={self}
            inventory={inventory}
            onClose={onClose}
            onEquip={onEquipItem}
            onSell={onSellItem}
            onSellTrash={onSellTrash}
            onClaimTestChest={onClaimTestChest}
            onEnhanceSlot={onEnhanceSlot}
            onOptimizeGear={onOptimizeGear}
            onBreakthrough={onBreakthrough}
            onOpenAuction={() => onOpenModal({ kind: 'auction' })}
          />
        )}
        {modal.kind === 'leaderboard' && <LeaderboardContent onClose={onClose} />}
        {modal.kind === 'npc_list' && (
          <NpcListContent
            self={self}
            onClose={onClose}
            onWalk={(npc) => {
              onAutoWalkNpc(npc);
              onClose();
            }}
          />
        )}
        {modal.kind === 'npc_dialog' && (
          <NpcDialogContent
            self={self}
            npc={modal.npc}
            onClose={onClose}
            onOpenStarterWeapon={() => onOpenModal({ kind: 'starter_weapon' })}
            onOpenSkills={() => onOpenModal({ kind: 'skills' })}
            onOpenInventory={() => onOpenModal({ kind: 'inventory' })}
            onOpenWorldMap={() => onOpenModal({ kind: 'world_map' })}
            onOpenStory={() => onOpenModal({ kind: 'story' })}
            onOpenShop={() => onOpenModal({ kind: 'shop' })}
            onOpenAuction={() => onOpenModal({ kind: 'auction' })}
            onOpenTienKhu={() => onOpenModal({ kind: 'tienkhu' })}
            onRestockShop={onRestockShop}
            onFishCast={onFishCast}
            onClaimStoryChapter={onClaimStoryChapter}
            onNavigateStory={onNavigateStory}
          />
        )}
      </div>
    </div>
  );
};

/* ==================== [K] THẬP ĐẠI BINH KHÍ & CÔNG PHÁP (1:1 LAYOUT MATCHING steps/103!) ==================== */
const SkillsModalContent: React.FC<{
  self: PlayerSnapshot;
  inventory: InventoryItem[];
  onClose: () => void;
  onSwitchSect: (sectId: SectId, targetSet: 1 | 2) => void;
  onUpgradeSkill: (skillId: string) => void;
  onSocketRune: (skillId: string, slotIndex: 0 | 1 | 2, runeId: string) => void;
  onEquipCongPhap: (congPhapId: string, role: 'main' | 'sub') => void;
  onCraftTalisman: (recipeId: string) => void;
}> = ({ self, inventory, onClose, onSwitchSect, onUpgradeSkill, onSocketRune, onEquipCongPhap, onCraftTalisman }) => {
  const activeSectId = self.activeSet === 1 ? self.sectId : self.secondarySectId;
  const [mainTab, setMainTab] = useState<'skills' | 'congphap' | 'phu'>('skills');
  const [showSectPicker, setShowSectPicker] = useState(false);
  const [showKhieuPanel, setShowKhieuPanel] = useState(false);
  const [selectedSectId, setSelectedSectId] = useState<SectId>(activeSectId);
  const [selectedSlot, setSelectedSlot] = useState<number>(1);
  const [selectedKhieu, setSelectedKhieu] = useState<0 | 1 | 2>(0);
  const [targetSet, setTargetSet] = useState<1 | 2>(self.activeSet);

  const sect = getSect(selectedSectId);
  const skill = sect.skills.find((s) => s.slot === selectedSlot) ?? sect.skills[1];
  const isCurrentActive = activeSectId === selectedSectId;
  const currentRunes = self.skillRunes[skill.id] ?? ['', '', ''];
  const masteryCount = self.skillMastery[skill.id] ?? 0;
  const masteryTier = Math.floor(masteryCount / 100) + 1;
  const countTpl = (tpl: string) => inventory.filter((i) => i.templateId === tpl).reduce((a, b) => a + b.quantity, 0);
  const [, setSheetTick] = useState(0);
  useEffect(() => subscribeAuthenticSheets(() => setSheetTick((v) => v + 1)), []);

  return (
    <>
      <div className="modal-header">
        <div className="modal-title">Thập Đại Binh Khí & Công Pháp</div>
        <button className="xk-btn xk-btn-danger" style={{ padding: '4px 8px' }} onClick={onClose}>✕</button>
      </div>

      {/* Exact Secondary Sub-Header matching steps/103/media_0.png! */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 16px',
          borderBottom: '1px solid rgba(184,142,76,0.32)',
          background: 'rgba(10, 15, 26, 0.92)',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', gap: 6 }}>
          <button className={`xk-btn ${mainTab === 'skills' ? 'xk-btn-gold' : ''}`} style={{ padding: '5px 12px', fontSize: 12 }} onClick={() => setMainTab('skills')}>
            Chiêu binh khí
          </button>
          <button className={`xk-btn ${mainTab === 'congphap' ? 'xk-btn-gold' : ''}`} style={{ padding: '5px 12px', fontSize: 12 }} onClick={() => setMainTab('congphap')}>
            Công pháp
          </button>
          <button className={`xk-btn ${mainTab === 'phu' ? 'xk-btn-gold' : ''}`} style={{ padding: '5px 12px', fontSize: 12 }} onClick={() => setMainTab('phu')}>
            Phù lục
          </button>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12 }}>
          <span>
            <b style={{ color: sect.accentColor }}>{sect.name}</b> · hệ {sect.elementLabel} · Điểm kỹ năng:{' '}
            <b style={{ color: '#4ade80' }}>{self.skillPoints}</b>
          </span>
          <button className="xk-btn xk-btn-gold" style={{ padding: '4px 11px', fontSize: 11.5 }} onClick={() => { setMainTab('skills'); setShowSectPicker((v) => !v); }}>
            Đổi Đạo (10 Phái)
          </button>
        </div>
      </div>

      {mainTab === 'congphap' ? (
        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontSize: 12.5, color: '#cbd5e1' }}>
            Trang bị <b style={{ color: '#fde047' }}>Chủ Tu</b> (100% chỉ số) và <b style={{ color: '#38bdf8' }}>Phụ Tu</b> (50% chỉ số) — đang có <b style={{ color: '#5eead4' }}>{self.linhThach} Linh Thạch</b>.
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            {CONG_PHAPS.map((cp, cpIdx) => {
              const owned = self.unlockedCongPhaps.includes(cp.id);
              const isMain = self.mainCongPhapId === cp.id;
              const isSub = self.subCongPhapId === cp.id;
              const bookIconKeys = ['book_kiem_dao_quyet', 'book_liet_hoa_quyet', 'book_han_bang_quyet', 'manual_card_ma', 'manual_card_kiem'];
              const badgeIconKeys = ['manual_card_kiem', 'manual_card_hoa', 'manual_card_thuy', 'manual_card_ma', 'manual_card_phu'];
              const emblemUrl = getPixelIconUrl(bookIconKeys[cpIdx % bookIconKeys.length]);
              const badgeUrl = getPixelIconUrl(badgeIconKeys[cpIdx % badgeIconKeys.length]);
              return (
                <div key={cp.id} className="xk-panel" style={{ padding: 12, borderColor: isMain ? '#fde047' : isSub ? '#38bdf8' : 'rgba(184,142,76,0.35)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ position: 'relative', width: 44, height: 44, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <img src="/assets/tvk/slot_frame_empty.png" alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', imageRendering: 'pixelated' }} />
                      <img src={emblemUrl} alt="" style={{ width: 32, height: 32, objectFit: 'contain', imageRendering: 'pixelated', position: 'relative', zIndex: 1 }} />
                      <img src={badgeUrl} alt="" style={{ position: 'absolute', right: -3, bottom: -3, width: 18, height: 18, objectFit: 'contain', imageRendering: 'pixelated', zIndex: 2 }} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 800, fontSize: 14, color: cp.color }}>{cp.name}</span>
                        <span style={{ fontSize: 10.5, color: '#fde68a' }}>{cp.elementLabel}</span>
                      </div>
                      <div style={{ fontSize: 12, color: '#cbd5e1', marginTop: 4 }}>{cp.desc}</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                    <button className={`xk-btn ${isMain ? 'xk-btn-jade' : 'xk-btn-gold'}`} style={{ flex: 1 }} onClick={() => onEquipCongPhap(cp.id, 'main')}>
                      {isMain ? '✓ Đang Chủ Tu' : owned ? 'Đặt Chủ Tu' : `Lĩnh Ngộ Chủ Tu (${cp.cost} LT)`}
                    </button>
                    <button className={`xk-btn ${isSub ? 'xk-btn-jade' : ''}`} onClick={() => onEquipCongPhap(cp.id, 'sub')}>
                      {isSub ? '✓ Phụ Tu' : 'Đặt Phụ Tu'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : mainTab === 'phu' ? (
        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, color: '#cbd5e1' }}>
            <span>Họa Linh Phù trực tiếp bổ sung cho phím <b style={{ color: '#fde047' }}>[Z]</b>, <b style={{ color: '#38bdf8' }}>[X]</b>, <b style={{ color: '#c084fc' }}>[V]</b>.</span>
            <span style={{ color: '#5eead4', fontWeight: 800 }}>◆ {self.linhThach} Linh Thạch</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
            {TALISMAN_RECIPES.map((rec) => {
              const curQty = countTpl(rec.templateId);
              const iconKey = rec.slotKey === 'Z' ? 'tal_thien_loi_phu' : rec.slotKey === 'X' ? 'tal_chu_sa_phu' : 'blink_v';
              return (
                <div key={rec.id} className="xk-panel" style={{ padding: 13, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 8, borderColor: `${rec.color}88` }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <img src={getPixelIconUrl(iconKey)} alt={rec.name} style={{ width: 32, height: 32, imageRendering: 'pixelated', border: '1px solid #b88e4c', borderRadius: 4 }} />
                      <div>
                        <div style={{ fontWeight: 800, fontSize: 13.5, color: rec.color }}>{rec.name}</div>
                        <div style={{ fontSize: 11, color: '#94a3b8' }}>Phím [{rec.slotKey}] · Trong túi: <b style={{ color: '#fff' }}>{curQty}</b></div>
                      </div>
                    </div>
                    <p style={{ fontSize: 11.5, color: '#cbd5e1', margin: '8px 0 0', lineHeight: 1.45 }}>{rec.desc}</p>
                  </div>
                  <button className="xk-btn xk-btn-gold" onClick={() => onCraftTalisman(rec.id)}>
                    Họa Phù ({rec.costStone} LT)
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {/* Expandable 10-Sect Chính-Ma Switcher when Đổi Đạo clicked */}
          {showSectPicker && (
            <div className="xk-panel" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ fontSize: 11.5, color: '#cbd5e1' }}>
                  <span className="tag-chinh" style={{ marginRight: 6 }}>7 Chính Đạo</span>
                  <span className="tag-ma" style={{ marginRight: 6 }}>3 Ma Đạo</span>
                  Chọn môn phái rồi trang bị vào Bộ 1 hoặc Bộ 2 (F2):
                </div>
                <div style={{ display: 'flex', gap: 5 }}>
                  <button className={`xk-btn ${targetSet === 1 ? 'xk-btn-gold' : ''}`} style={{ padding: '2px 8px', fontSize: 10.5 }} onClick={() => setTargetSet(1)}>
                    Bộ 1: {getSect(self.sectId).name}
                  </button>
                  <button className={`xk-btn ${targetSet === 2 ? 'xk-btn-gold' : ''}`} style={{ padding: '2px 8px', fontSize: 10.5 }} onClick={() => setTargetSet(2)}>
                    Bộ 2: {getSect(self.secondarySectId).name}
                  </button>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 5 }}>
                {SECTS.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => {
                      setSelectedSectId(s.id);
                      setSelectedSlot(1);
                    }}
                    style={{
                      padding: '6px 7px',
                      borderRadius: 4,
                      border: selectedSectId === s.id ? `1.5px solid ${s.accentColor}` : '1px solid rgba(182,141,76,0.3)',
                      background: selectedSectId === s.id ? 'rgba(142,95,39,0.28)' : 'rgba(15,22,36,0.85)',
                      cursor: 'pointer',
                      textAlign: 'left',
                      color: '#f1f5f9',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 800, fontSize: 11.5, color: s.accentColor }}>{s.name}</span>
                      <span className={s.faction === 'ma' ? 'tag-ma' : 'tag-chinh'}>{s.faction === 'ma' ? 'Ma' : 'Chính'}</span>
                    </div>
                    <div style={{ fontSize: 9.5, color: '#94a3b8', marginTop: 1 }}>{s.elementLabel}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Exact 2-Column Skills Layout matching steps/103/media_0.png! */}
          <div style={{ display: 'grid', gridTemplateColumns: '305px 1fr', gap: 14 }}>
            {/* Left: 7 Skills with crisp pixel icons + 3 tiny rune squares! */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              {sect.skills.map((sk) => {
                const lv = getEffectiveSkillLevel(sk, self.skillLevels);
                const unlocked = isSkillUnlocked(sk, self.skillLevels);
                const req = getSkillUnlockRequirement(sk.slot);
                const canLearn = !unlocked && self.skillPoints > 0 && canUnlockSkillAtRealm(sk.slot, self.realmIndex, self.realmSubStage);
                const rk = self.skillRunes[sk.id] ?? ['', '', ''];
                const iconUrl = getPixelIconUrl(getSkillIconKey(sk.castKind, sk.element, sk.id), sk.colorPrimary, sk.colorSecondary);
                return (
                  <button
                    key={sk.id}
                    onClick={() => setSelectedSlot(sk.slot)}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '6px 9px',
                      borderRadius: 5,
                      border: selectedSlot === sk.slot
                        ? '1.5px solid #e6c278'
                        : canLearn
                          ? '1.5px solid #4ade80'
                          : '1px solid rgba(182,141,76,0.24)',
                      background: selectedSlot === sk.slot ? 'rgba(182,141,76,0.18)' : 'rgba(12,18,30,0.88)',
                      cursor: 'pointer',
                      color: '#f1f5f9',
                      textAlign: 'left',
                      gap: 8,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ position: 'relative', width: 32, height: 32, flexShrink: 0 }}>
                        <img
                          src={iconUrl}
                          alt={sk.name}
                          style={{
                            width: 32,
                            height: 32,
                            imageRendering: 'pixelated',
                            border: '1px solid rgba(184,142,76,0.55)',
                            borderRadius: 4,
                            opacity: unlocked ? 1 : 0.38,
                            filter: unlocked ? 'none' : 'grayscale(0.75)',
                          }}
                        />
                        {!unlocked && (
                          <span style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 8.5, fontWeight: 900, color: '#e2e8f0', textShadow: '0 1px 3px #000' }}>
                            Khóa
                          </span>
                        )}
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 12.5, color: unlocked ? sk.colorPrimary : '#94a3b8' }}>
                          {sk.name} {canLearn && <span style={{ fontSize: 9.5, color: '#4ade80', fontWeight: 800 }}>[Có thể học]</span>}
                        </div>
                        <div style={{ fontSize: 10, color: unlocked ? '#94a3b8' : '#fbbf24' }}>
                          {unlocked
                            ? `Cấp ${lv}/10 · ${sk.hpCostPct ? `${Math.round(sk.hpCostPct * 100)}% HP` : `${sk.mpCost} MP`} · ${(sk.cooldownMs / 1000).toFixed(1)}s`
                            : `Chưa mở · ${req.label}`}
                        </div>
                        {sk.slot > 0 && (
                          <div style={{ display: 'flex', gap: 3, marginTop: 2 }}>
                            {[0, 1, 2].map((idx) => {
                              const lvObj = LINH_VANS.find((r) => r.id === rk[idx]);
                              return (
                                <span
                                  key={idx}
                                  style={{
                                    width: 8,
                                    height: 8,
                                    borderRadius: 1,
                                    background: lvObj ? lvObj.color : 'transparent',
                                    border: `1px solid ${lvObj ? lvObj.color : '#64748b'}`,
                                  }}
                                />
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                    <span style={{ fontSize: 11, fontWeight: 800, color: '#fde68a', whiteSpace: 'nowrap' }}>
                      {sk.slot === 0 ? 'Space' : `Phím ${sk.slot}`}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Right: Skill Detail + Inline Khiếu Socket + Bottom Thanh chiêu thức & linh phù (1–6 · Z/X)! */}
            <div className="xk-panel" style={{ padding: 13, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 10 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(184,142,76,0.28)', paddingBottom: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <img
                      src={getPixelIconUrl(getSkillIconKey(skill.castKind, skill.element, skill.id), skill.colorPrimary, skill.colorSecondary)}
                      alt={skill.name}
                      style={{ width: 42, height: 42, imageRendering: 'pixelated', border: '1.5px solid #e6c278', borderRadius: 5 }}
                    />
                    <div>
                      <div style={{ fontSize: 16, fontWeight: 800, color: '#fde68a' }}>
                        {skill.name}{' '}
                        {!isSkillUnlocked(skill, self.skillLevels) && (
                          <span style={{ fontSize: 11.5, color: '#fbbf24' }}>
                            (Yêu cầu: {getSkillUnlockRequirement(skill.slot).label})
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 11.5, color: '#4ade80', marginTop: 2 }}>
                        {isSkillUnlocked(skill, self.skillLevels)
                          ? `Cấp ${getEffectiveSkillLevel(skill, self.skillLevels)}/10`
                          : 'Chưa lĩnh ngộ'}{' '}
                        · Uy lực{' '}
                        <b>
                          {Math.round(
                            skill.multiplier *
                              (1 + (Math.max(1, getEffectiveSkillLevel(skill, self.skillLevels)) - 1) * 0.1) *
                              100
                          )}
                          % Công
                        </b>
                        {' '}(~
                        {Math.round(
                          self.atk *
                            skill.multiplier *
                            (1 + (Math.max(1, getEffectiveSkillLevel(skill, self.skillLevels)) - 1) * 0.1)
                        )}{' '}
                        ST)
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 5 }}>
                    <button
                      className="xk-btn xk-btn-gold"
                      disabled={
                        self.skillPoints <= 0 ||
                        getEffectiveSkillLevel(skill, self.skillLevels) >= 10 ||
                        (!isSkillUnlocked(skill, self.skillLevels) &&
                          !canUnlockSkillAtRealm(skill.slot, self.realmIndex, self.realmSubStage))
                      }
                      onClick={() => onUpgradeSkill(skill.id)}
                    >
                      <img src="/assets/tvk/plus_skill.png" alt="" style={{ width: 15, height: 15, imageRendering: 'pixelated' }} />
                      {isSkillUnlocked(skill, self.skillLevels) ? 'Tăng Cấp' : 'Lĩnh Ngộ (1 ĐKN)'}
                    </button>
                    {skill.slot > 0 && (
                      <button className={`xk-btn ${showKhieuPanel ? 'xk-btn-jade' : ''}`} onClick={() => setShowKhieuPanel((v) => !v)}>
                        Khiếu
                      </button>
                    )}
                    <button className="xk-btn xk-btn-jade" onClick={() => onSwitchSect(sect.id, targetSet)}>
                      {isCurrentActive && targetSet === self.activeSet ? 'Đang Dùng' : `Dùng Bộ ${targetSet}`}
                    </button>
                  </div>
                </div>

                {!showKhieuPanel ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ fontSize: 12.5, color: '#e2e8f0', lineHeight: 1.5 }}>{skill.desc}</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11.5, color: '#fde68a' }}>
                      <span><b>Nội tại {sect.name}:</b> <span style={{ color: '#cbd5e1' }}>{sect.passiveDesc}</span></span>
                      <span style={{ color: '#38bdf8', fontWeight: 800, whiteSpace: 'nowrap', marginLeft: 10 }}>
                        Thuần thục T{masteryTier} ({masteryCount % 100}/100)
                      </span>
                    </div>
                    {skill.debuff && (
                      <div style={{ fontSize: 11.5, color: DEBUFF_META[skill.debuff].color }}>
                        Ấn nguyên tố: <b>[{DEBUFF_META[skill.debuff].label}]</b> — {DEBUFF_META[skill.debuff].desc}
                      </div>
                    )}
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5 }}>
                      <span style={{ color: '#fde68a', fontWeight: 800 }}>Khảm 3 Khiếu Linh Văn cho [{skill.name}]</span>
                      <span style={{ color: '#5eead4', fontWeight: 700 }}>◆ {self.linhThach} LT</span>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
                      {([0, 1, 2] as const).map((kIdx) => {
                        const lv = LINH_VANS.find((r) => r.id === currentRunes[kIdx]);
                        return (
                          <button
                            key={kIdx}
                            className={`xk-panel ${selectedKhieu === kIdx ? 'xk-btn-gold' : ''}`}
                            style={{ padding: 7, cursor: 'pointer', textAlign: 'left', borderColor: selectedKhieu === kIdx ? '#fde047' : undefined }}
                            onClick={() => setSelectedKhieu(kIdx)}
                          >
                            <div style={{ fontSize: 10, color: '#fde68a', fontWeight: 800 }}>Khiếu #{kIdx + 1}</div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11.5, fontWeight: 800, color: lv ? lv.color : '#64748b', marginTop: 2 }}>
                              {lv && <img src={getLinhVanIconUrl(lv.id)} alt="" style={{ width: 18, height: 18, imageRendering: 'pixelated', flexShrink: 0 }} />}
                              <span>{lv ? lv.name : 'Trống'}</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, maxHeight: 132, overflowY: 'auto' }}>
                      {LINH_VANS.map((lv) => {
                        const owned = self.unlockedRunes.includes(lv.id);
                        return (
                          <div key={lv.id} className="xk-panel" style={{ padding: '6px 8px', borderColor: `${lv.color}88`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                              <img src={getLinhVanIconUrl(lv.id)} alt={lv.name} style={{ width: 24, height: 24, imageRendering: 'pixelated', flexShrink: 0 }} />
                              <div>
                                <div style={{ fontWeight: 800, fontSize: 11.5, color: lv.color }}>{lv.name}</div>
                                <div style={{ fontSize: 10, color: '#cbd5e1' }}>{lv.desc}</div>
                              </div>
                            </div>
                            <button className="xk-btn xk-btn-jade" style={{ padding: '3px 7px', fontSize: 10.5 }} onClick={() => onSocketRune(skill.id, selectedKhieu, lv.id)}>
                              {owned ? `Khảm #${selectedKhieu + 1}` : `${lv.cost} LT`}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Exact Bottom Hotbar Preview Strip matching steps/103/media_0.png! */}
              <div style={{ borderTop: '1px solid rgba(184,142,76,0.32)', paddingTop: 10 }}>
                <div style={{ fontSize: 11.5, fontWeight: 800, color: '#fde68a', marginBottom: 7 }}>
                  Thanh chiêu thức & linh phù (1–6 · Z/X)
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  {sect.skills.slice(1).map((sk) => (
                    <button
                      key={sk.id}
                      onClick={() => setSelectedSlot(sk.slot)}
                      style={{
                        position: 'relative',
                        width: 44,
                        height: 44,
                        borderRadius: 5,
                        border: selectedSlot === sk.slot ? '2px solid #fde047' : '1.5px solid #b88e4c',
                        background: '#0a0f1c',
                        padding: 3,
                        cursor: 'pointer',
                      }}
                      title={sk.name}
                    >
                      <img src={getPixelIconUrl(getSkillIconKey(sk.castKind, sk.element, sk.id), sk.colorPrimary, sk.colorSecondary)} alt={sk.name} style={{ width: '100%', height: '100%', imageRendering: 'pixelated' }} />
                      <span style={{ position: 'absolute', bottom: 1, right: 3, fontSize: 10, fontWeight: 900, color: '#fff', textShadow: '0 1px 2px #000' }}>{sk.slot}</span>
                    </button>
                  ))}
                  <button
                    onClick={() => setMainTab('phu')}
                    style={{ position: 'relative', width: 44, height: 44, borderRadius: 5, border: '1.5px solid #facc15', background: '#0a0f1c', padding: 3, cursor: 'pointer' }}
                    title="Lôi Công Phù [Z]"
                  >
                    <img src={getPixelIconUrl('talisman_z')} alt="Z" style={{ width: '100%', height: '100%', imageRendering: 'pixelated' }} />
                    <span style={{ position: 'absolute', bottom: 1, right: 3, fontSize: 10, fontWeight: 900, color: '#fde047' }}>Z·{countTpl('talisman_thunder')}</span>
                  </button>
                  <button
                    onClick={() => setMainTab('phu')}
                    style={{ position: 'relative', width: 44, height: 44, borderRadius: 5, border: '1.5px solid #38bdf8', background: '#0a0f1c', padding: 3, cursor: 'pointer' }}
                    title="Hộ Mệnh Linh Phù [X]"
                  >
                    <img src={getPixelIconUrl('talisman_x')} alt="X" style={{ width: '100%', height: '100%', imageRendering: 'pixelated' }} />
                    <span style={{ position: 'absolute', bottom: 1, right: 3, fontSize: 10, fontWeight: 900, color: '#38bdf8' }}>X·{countTpl('talisman_shield')}</span>
                  </button>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 9 }}>
                  <span style={{ fontSize: 10.5, color: '#94a3b8' }}>
                    Nhấp chiêu 1–6 xem thông số · bấm [Khiếu] khảm Linh Văn · Z/X mở ngăn Phù.
                  </span>
                  <div style={{ display: 'flex', gap: 5 }}>
                    <button className={`xk-btn ${targetSet === 1 ? 'xk-btn-gold' : ''}`} style={{ padding: '3px 10px', fontSize: 11 }} onClick={() => { setTargetSet(1); setSelectedSectId(self.sectId); }}>
                      Bộ 1
                    </button>
                    <button className={`xk-btn ${targetSet === 2 ? 'xk-btn-gold' : ''}`} style={{ padding: '3px 10px', fontSize: 11 }} onClick={() => { setTargetSet(2); setSelectedSectId(self.secondarySectId); }}>
                      Bộ 2
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

const WeaponMiniThumb: React.FC<{ sectId: SectId }> = ({ sectId }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.imageSmoothingEnabled = false;
    drawArticulatedWeapon(ctx, sectId, 20, 26, 0.55, 1.55, 1.1, 6);
  }, [sectId]);
  return <canvas ref={ref} width={40} height={40} style={{ imageRendering: 'pixelated', display: 'block', margin: '0 auto 4px' }} />;
};

/* ==================== CHẤP SỰ LÝ MỘC — BINH KHÍ TÂN THỦ (1:1 steps/145 LIVE 60FPS PREVIEW!) ==================== */
const StarterWeaponContent: React.FC<{
  self: PlayerSnapshot;
  onClose: () => void;
  onClaim: (sectId: SectId) => void;
  onToggleStance: () => void;
}> = ({ self, onClose, onClaim, onToggleStance }) => {
  const starterSects = SECTS.filter((s) => s.faction === 'chinh');
  const [picked, setPicked] = useState<SectId>(self.sectId === 'huyet_liem' || self.sectId === 'hon_phien' || self.sectId === 'doc_cham' ? 'kiem' : self.sectId);
  const [stance, setStance] = useState<'hand' | 'fly'>(self.appearance.weaponStance);
  const [demoSlot, setDemoSlot] = useState<number>(1);
  const [autoPlay, setAutoPlay] = useState<boolean>(true);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sect = getSect(picked);

  useEffect(() => {
    if (!autoPlay) return;
    const iv = window.setInterval(() => {
      setDemoSlot((prev) => (prev + 1) % 5);
    }, 1850);
    return () => window.clearInterval(iv);
  }, [autoPlay]);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    const sk = sect.skills.find((s) => s.slot === demoSlot) ?? sect.skills[1];
    let raf = 0;
    const render = (t: number) => {
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#09111f';
      ctx.fillRect(0, 0, c.width, c.height);

      // Ornate Arena Floor Ellipse matching steps/145/media_0.png
      ctx.fillStyle = '#122038';
      ctx.beginPath();
      ctx.ellipse(c.width / 2, 134, 132, 34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c7984b';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      const cycleMs = 1750;
      const cycle = (t % cycleMs) / cycleMs;
      const atkProg = cycle < 0.36 ? cycle / 0.36 : 0;
      const dashX = sk.castKind === 'dash_strike' && cycle < 0.42 ? Math.sin((cycle / 0.42) * Math.PI) * 140 : 0;

      // Animated Exact-2x Integer Pixel Chibi on left with full 6-sword orbit when demoing slot 4!
      drawPaperDollCharacter(
        ctx,
        118 + dashX,
        126,
        { ...self.appearance, weaponStance: stance },
        picked,
        'right',
        false,
        t,
        { scale: 1, attackProgress: atkProg, buffAtk: demoSlot === 4, showFlyingSword: stance === 'fly', weaponEnhance: 6 }
      );

      // Authentic 16-bit PNG Wooden Training Dummy on right with hit recoil!
      const dummyHit = cycle > 0.14 && cycle < 0.46;
      const imperialSheet = getSheetImage('imperialProps');
      ctx.save();
      ctx.translate(256 + (dummyHit ? Math.sin(t * 0.08) * 3 : 0), 140);
      if (dummyHit) ctx.rotate(0.12);
      if (imperialSheet) {
        ctx.imageSmoothingEnabled = false;
        if (dummyHit) ctx.filter = 'brightness(2.2)';
        const dh = 70;
        const dw = (29 / 46) * dh;
        ctx.drawImage(imperialSheet, 119, 157, 29, 46, -dw / 2, -dh, dw, dh);
        ctx.filter = 'none';
      } else {
        ctx.fillStyle = '#b47440';
        ctx.fillRect(-6, -34, 12, 32);
      }
      ctx.restore();

      // Render REAL Per-Sect Combat VFX Engine right inside the 60FPS preview!
      if (cycle < 0.56) {
        const fakeNow = cycle * 1000;
        renderCombatVfx(
          ctx,
          [
            {
              event: {
                id: 'demo_vfx',
                type: 'skill_vfx',
                sourceId: 'demo',
                sectId: picked,
                castKind: sk.castKind,
                x: 124,
                y: 118,
                tx: 256,
                ty: 116,
                radius: Math.min(72, sk.radius),
                colorPrimary: sk.colorPrimary,
                colorSecondary: sk.colorSecondary,
                timestamp: 0,
              },
              createdAt: 0,
              durationMs: 560,
            },
          ],
          0,
          0,
          fakeNow
        );
      }

      raf = window.requestAnimationFrame(render);
    };
    raf = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(raf);
  }, [picked, stance, demoSlot, self.appearance, sect]);

  const activeSk = sect.skills.find((s) => s.slot === demoSlot) ?? sect.skills[1];

  return (
    <>
      <div className="modal-header" style={{ justifyContent: 'space-between' }}>
        <div style={{ width: 28 }} />
        <div
          style={{
            padding: '4px 24px',
            borderRadius: 4,
            background: 'linear-gradient(180deg, #27344f, #11192a)',
            border: '1.5px solid #ecc97e',
            fontWeight: 800,
            fontSize: 14,
            color: '#fef08a',
          }}
        >
          Binh khí tân thủ
        </div>
        <button className="xk-btn xk-btn-danger" style={{ padding: '4px 8px' }} onClick={onClose}>
          ✕
        </button>
      </div>
      <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
        <div style={{ fontSize: 11.5, color: '#cbd5e1', textAlign: 'center' }}>
          Chấp sự Lý Mộc: Đừng vội chọn — hãy bấm xem từng binh khí để nắm rõ <b>Điểm mạnh · Điểm yếu · Lối đánh</b> rồi hãy quyết định, hoặc ghé <b>Thí Kiếm Võ Đài</b> tập thử trước!
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6 }}>
          {starterSects.map((s) => {
            const isSel = picked === s.id;
            return (
              <button
                key={s.id}
                onClick={() => setPicked(s.id)}
                style={{
                  position: 'relative',
                  padding: '8px 5px 6px',
                  borderRadius: 5,
                  border: isSel ? '1.5px solid #ecc97e' : '1px solid rgba(182,141,76,0.28)',
                  background: isSel ? 'rgba(182,141,76,0.22)' : 'rgba(11,17,28,0.92)',
                  cursor: 'pointer',
                  color: '#f1f5f9',
                  textAlign: 'center',
                }}
              >
                {s.recommended && (
                  <span style={{ position: 'absolute', top: 3, right: 3, fontSize: 8.5, fontWeight: 800, background: '#14532d', color: '#86efac', padding: '1px 4px', borderRadius: 2 }}>
                    Tân thủ
                  </span>
                )}
                <WeaponMiniThumb sectId={s.id} />
                <div style={{ fontWeight: 800, fontSize: 11.5, color: '#fde68a' }}>{s.starterWeaponName}</div>
                <div style={{ fontSize: 9.5, color: '#94a3b8', marginTop: 2 }}>{s.roleTag}</div>
                <div style={{ display: 'flex', justifyContent: 'center', gap: 3, marginTop: 4, fontSize: 9 }}>
                  <span style={{ padding: '0 4px', borderRadius: 2, background: '#1e293b', color: '#cbd5e1' }}>{s.rangeLabel}</span>
                  <span style={{ padding: '0 4px', borderRadius: 2, background: '#14532d', color: '#86efac' }}>{s.difficulty}</span>
                </div>
                <div style={{ fontSize: 9.5, color: isSel ? '#fde047' : '#64748b', marginTop: 5, borderTop: '1px solid rgba(148,163,184,0.16)', paddingTop: 3 }}>
                  {isSel ? 'Đang xem' : 'Xem chi tiết'}
                </div>
              </button>
            );
          })}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 410px', gap: 12 }}>
          <div className="xk-panel" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ padding: 4, borderRadius: 5, background: '#0a0f1c', border: `1px solid ${sect.accentColor}` }}>
                <WeaponMiniThumb sectId={sect.id} />
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 16.5, fontWeight: 800, color: '#fde68a' }}>{sect.starterWeaponName}</span>
                  <span className="tag-chinh">{sect.name}</span>
                  {sect.recommended && (
                    <span style={{ fontSize: 10, padding: '1px 6px', borderRadius: 3, background: '#14532d', color: '#86efac', fontWeight: 700 }}>
                      Khuyên dùng tân thủ
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>
                  {sect.sectTitle} · hệ {sect.elementLabel} · {sect.roleTag} · Độ khó: {sect.difficulty}
                </div>
              </div>
            </div>

            <div style={{ fontSize: 10.5, fontWeight: 800, color: '#fde68a', letterSpacing: 0.4 }}>CHỈ SỐ GỐC KHỞI ĐẦU</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 16px', fontSize: 11.5, background: 'rgba(8,12,21,0.75)', padding: '7px 10px', borderRadius: 4 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#94a3b8' }}>Sinh lực</span><b>{120 + sect.bonusHp}</b></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#94a3b8' }}>Linh lực</span><b>{60 + sect.bonusMp}</b></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#94a3b8' }}>Công</span><b style={{ color: '#fb923c' }}>{12 + sect.bonusAtk}</b></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#94a3b8' }}>Thủ</span><b style={{ color: '#38bdf8' }}>{6 + sect.bonusDef}</b></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#94a3b8' }}>Tầm đánh</span><b>{sect.attackRange} px</b></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#94a3b8' }}>Chí mạng</span><b style={{ color: '#fde047' }}>{Math.round(sect.bonusCrit * 100)}%</b></div>
            </div>

            <div style={{ fontSize: 10.5, fontWeight: 800, color: '#fde68a', letterSpacing: 0.4 }}>CHIÊU THỨC CỐT LÕI CỦA {sect.name.toUpperCase()}</div>
            <div style={{ fontSize: 11.5, color: '#e2e8f0', lineHeight: 1.5, display: 'flex', flexDirection: 'column', gap: 3 }}>
              <div><b style={{ color: '#93c5fd' }}>Nội tại · {sect.passiveName}:</b> {sect.passiveDesc}</div>
              {sect.skills.slice(1, 5).map((sk) => (
                <div key={sk.id}>
                  <b style={{ color: '#fde68a' }}>[{sk.slot}] {sk.name}:</b> {sk.desc}
                </div>
              ))}
            </div>

            <button
              className="xk-btn xk-btn-gold"
              style={{ marginTop: 'auto', width: '100%', padding: '10px 14px', fontSize: 13.5 }}
              onClick={() => {
                onClaim(sect.id);
                onClose();
              }}
            >
              Nhận {sect.starterWeaponName} & Gia Nhập {sect.sectTitle}
            </button>
          </div>

          <div className="xk-panel" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 12, fontWeight: 800, color: '#fde68a' }}>Trình Diễn Hoạt Họa 60FPS · {sect.name}</span>
              <div style={{ display: 'flex', gap: 4 }}>
                <button
                  className={`xk-btn ${stance === 'hand' ? 'xk-btn-gold' : ''}`}
                  style={{ padding: '2px 7px', fontSize: 10.5 }}
                  onClick={() => {
                    setStance('hand');
                    if (self.appearance.weaponStance !== 'hand') onToggleStance();
                  }}
                >
                  Cầm Tay
                </button>
                <button
                  className={`xk-btn ${stance === 'fly' ? 'xk-btn-jade' : ''}`}
                  style={{ padding: '2px 7px', fontSize: 10.5 }}
                  onClick={() => {
                    setStance('fly');
                    if (self.appearance.weaponStance !== 'fly') onToggleStance();
                  }}
                >
                  Ngự Khí Bay
                </button>
              </div>
            </div>

            <div style={{ position: 'relative' }}>
              <canvas
                ref={canvasRef}
                width={388}
                height={180}
                style={{ width: '100%', borderRadius: 4, border: '1px solid rgba(182,141,76,0.4)', display: 'block', imageRendering: 'pixelated' }}
              />
              <span
                style={{
                  position: 'absolute',
                  bottom: 6,
                  left: 8,
                  fontSize: 10,
                  fontWeight: 700,
                  padding: '2px 7px',
                  borderRadius: 3,
                  background: 'rgba(9,14,24,0.88)',
                  border: '1px solid rgba(94,234,212,0.5)',
                  color: '#5eead4',
                }}
              >
                {sect.name} · {stance === 'fly' ? 'Ngự Khí Bay' : 'Cầm Tay'} · [{activeSk.slot === 0 ? 'Space' : activeSk.slot}] {activeSk.name} · PLAY
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 4 }}>
              <button className={`xk-btn ${demoSlot === 0 ? 'xk-btn-gold' : ''}`} style={{ padding: '4px 3px', fontSize: 10 }} onClick={() => { setAutoPlay(false); setDemoSlot(0); }}>
                Đánh thường
              </button>
              {sect.skills.slice(1, 4).map((sk) => (
                <button
                  key={sk.id}
                  className={`xk-btn ${demoSlot === sk.slot ? 'xk-btn-gold' : ''}`}
                  style={{ padding: '4px 3px', fontSize: 10 }}
                  onClick={() => { setAutoPlay(false); setDemoSlot(sk.slot); }}
                >
                  [{sk.slot}] {sk.name.split(' ').slice(0, 2).join(' ')}
                </button>
              ))}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5 }}>
              <button className={`xk-btn ${demoSlot === 4 ? 'xk-btn-gold' : ''}`} style={{ padding: '4px 6px', fontSize: 10.5 }} onClick={() => { setAutoPlay(false); setDemoSlot(4); }}>
                [4] {sect.skills[4].name}
              </button>
              <button className={`xk-btn ${autoPlay ? 'xk-btn-jade' : ''}`} style={{ padding: '4px 6px', fontSize: 10.5 }} onClick={() => setAutoPlay((v) => !v)}>
                Tự múa: {autoPlay ? 'BẬT' : 'TẮT'}
              </button>
            </div>

            <div style={{ padding: '7px 9px', borderRadius: 4, background: 'rgba(13, 38, 28, 0.72)', border: '1px solid rgba(74, 222, 128, 0.4)', fontSize: 11, color: '#bbf7d0' }}>
              <div style={{ fontWeight: 800, color: '#4ade80', marginBottom: 3 }}>✓ Điểm mạnh (Ưu điểm)</div>
              {sect.pros.map((pr) => (
                <div key={pr} style={{ lineHeight: 1.4 }}>• {pr}</div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

/* ==================== [M] BẢN ĐỒ PIXEL 16-BIT: ĐẠI LỤC ĐỒ · TIÊN GIỚI ĐỒ · BẢN ĐỒ KHU VỰC TƯƠNG TÁC ==================== */
const WorldMapContent: React.FC<{
  self: PlayerSnapshot;
  players: PlayerSnapshot[];
  mobs: MobSnapshot[];
  autoWalkTarget: { x: number; y: number } | null;
  channelCounts: Record<number, number>;
  weatherEnabled: boolean;
  onClose: () => void;
  onTeleport: (mapId: MapId, channel?: number) => void;
  onEnterTuLinh: (tier: number) => void;
  onSwitchChannel: (channel: number) => void;
  onToggleWeather: () => void;
  onAutoWalkNpc: (npc: NpcDef) => void;
  onMapWalk?: (worldX: number, worldY: number) => void;
  onOpenAutoSettings: () => void;
  onOpenOffline: () => void;
}> = ({
  self,
  players,
  mobs,
  autoWalkTarget,
  channelCounts,
  weatherEnabled,
  onClose,
  onTeleport,
  onEnterTuLinh,
  onSwitchChannel,
  onToggleWeather,
  onAutoWalkNpc,
  onMapWalk,
  onOpenAutoSettings,
  onOpenOffline,
}) => {
  const [mapZoom, setMapZoom] = useState(1);
  const [viewMode, setViewMode] = useState<'world' | 'local' | 'drops'>('world');
  const [realmFilter, setRealmFilter] = useState<'all' | 'lower' | 'upper'>('all');
  const [tuLinhCollapsed, setTuLinhCollapsed] = useState(false);
  const [hoverTile, setHoverTile] = useState<{ tx: number; ty: number } | null>(null);
  const continentCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const localCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [, setSheetTick] = useState(0);
  useEffect(() => subscribeAuthenticSheets(() => setSheetTick((v) => v + 1)), []);
  const curMapDef = MAP_DEFS[self.mapId];

  const visiblePins = WORLD_MAP_PINS.filter((p) =>
    realmFilter === 'all' ? true : realmFilter === 'upper' ? Boolean(p.upper) : !p.upper
  );

  // Animate 16-bit Pixel Overworld / Sky-Realm Canvas (waves, volcano pulse, drifting clouds & player beacon)
  useEffect(() => {
    if (viewMode !== 'world') return;
    const draw = () => {
      if (continentCanvasRef.current) {
        renderPixelContinentCanvas(continentCanvasRef.current, realmFilter === 'upper', self.mapId, performance.now());
      }
    };
    draw();
    const timer = window.setInterval(draw, 220);
    return () => window.clearInterval(timer);
  }, [viewMode, realmFilter, self.mapId]);

  // Animate 16-bit Tactical Pixel Zone Map Canvas (4px/tile = 336x240)
  useEffect(() => {
    if (viewMode !== 'local') return;
    const draw = () => {
      if (localCanvasRef.current) {
        renderTacticalPixelZoneMap(
          localCanvasRef.current,
          self.mapId,
          self,
          players,
          mobs,
          autoWalkTarget,
          hoverTile,
          performance.now()
        );
      }
    };
    draw();
    const timer = window.setInterval(draw, 180);
    return () => window.clearInterval(timer);
  }, [viewMode, self, players, mobs, autoWalkTarget, hoverTile]);

  const hoverLandmark = hoverTile
    ? curMapDef.npcs.find((n) => Math.abs(n.tx - hoverTile.tx) <= 1 && Math.abs(n.ty - hoverTile.ty) <= 1)?.name ??
      curMapDef.props.find((p) => p.label && Math.abs(p.tx - hoverTile.tx) <= 2 && Math.abs(p.ty - hoverTile.ty) <= 2)?.label ??
      mobs.find((m) => !m.dead && Math.abs(Math.round(m.x / TILE_SIZE) - hoverTile.tx) <= 1 && Math.abs(Math.round(m.y / TILE_SIZE) - hoverTile.ty) <= 1)?.name ??
      null
    : null;

  return (
    <>
      <div className="modal-header" style={{ flexWrap: 'wrap', gap: 8, padding: '8px 14px' }}>
        <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
          <button className={`xk-btn ${viewMode === 'local' ? 'xk-btn-gold' : ''}`} style={{ padding: '4px 10px', fontSize: 11.5 }} onClick={() => setViewMode('local')}>
            Bản đồ Pixel
          </button>
          <button className={`xk-btn ${viewMode === 'world' ? 'xk-btn-gold' : ''}`} style={{ padding: '4px 10px', fontSize: 11.5 }} onClick={() => setViewMode('world')}>
            Thế giới Pixel
          </button>
          <div style={{ display: 'flex', gap: 3, marginLeft: 3 }}>
            {[1, 2, 3].map((ch) => (
              <button
                key={ch}
                className={`xk-btn ${self.channel === ch ? 'xk-btn-jade' : ''}`}
                style={{ padding: '3px 8px', fontSize: 10.5 }}
                onClick={() => onSwitchChannel(ch)}
              >
                Khu {ch} <span style={{ color: '#4ade80' }}>({channelCounts[ch] ?? 0}/100)</span>
              </button>
            ))}
          </div>
        </div>

        <div
          style={{
            padding: '4px 14px',
            borderRadius: 4,
            background: 'linear-gradient(180deg, #1d283d, #0f1624)',
            border: '1px solid #c7984b',
            fontWeight: 800,
            fontSize: 12.5,
            color: '#fde68a',
          }}
        >
          ◆ Bản Đồ · {viewMode === 'local' ? curMapDef.shortName : realmFilter === 'upper' ? 'Thượng Giới' : 'Hạ Giới'} ◆
        </div>

        <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
          <button
            className={`xk-btn ${realmFilter === 'upper' ? 'xk-btn-jade' : 'xk-btn-gold'}`}
            style={{ padding: '4px 10px', fontSize: 11.5 }}
            onClick={() => { setViewMode('world'); setRealmFilter((f) => (f === 'upper' ? 'all' : 'upper')); }}
          >
            {realmFilter === 'upper' ? 'Hạ Giới' : 'Thượng Giới'}
          </button>
          <button className="xk-btn xk-btn-danger" style={{ padding: '4px 8px' }} onClick={onClose}>
            ✕
          </button>
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '6px 14px',
          borderBottom: '1px solid rgba(184,142,76,0.3)',
          background: 'rgba(10, 14, 24, 0.92)',
          fontSize: 11.5,
          gap: 8,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ color: '#cbd5e1' }}>
          Trận <b style={{ color: '#fde68a' }}>{curMapDef.name}</b> ({Math.round(self.x / TILE_SIZE)}, {Math.round(self.y / TILE_SIZE)}) · Truyền tống <b style={{ color: '#fde047' }}>20 linh thạch</b> · Trong túi <b style={{ color: '#5eead4' }}>{self.linhThach} linh thạch</b>
        </div>
        <div style={{ display: 'flex', gap: 5 }}>
          <button className={`xk-btn ${viewMode === 'drops' ? 'xk-btn-gold' : ''}`} style={{ padding: '3px 9px', fontSize: 11 }} onClick={() => setViewMode((m) => (m === 'drops' ? 'world' : 'drops'))}>
            Quái & Tài nguyên (15 Vùng)
          </button>
          <button className="xk-btn" style={{ padding: '3px 9px', fontSize: 11 }} onClick={onToggleWeather}>
            Thiên tượng · {curMapDef.tempC}°C
          </button>
          <button className={`xk-btn ${weatherEnabled ? 'xk-btn-gold' : ''}`} style={{ padding: '3px 9px', fontSize: 11 }} onClick={onToggleWeather}>
            Thời tiết: {weatherEnabled ? 'Bật' : 'Tắt'}
          </button>
        </div>
      </div>

      <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 9, padding: 12 }}>
        <div
          className="xk-panel"
          style={{
            padding: '8px 11px',
            display: 'flex',
            flexDirection: 'column',
            gap: 7,
            borderColor: 'rgba(45, 212, 191, 0.55)',
            background: 'rgba(9, 24, 29, 0.9)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11.5, gap: 8, flexWrap: 'wrap' }}>
            <span style={{ color: '#5eead4', fontWeight: 700 }}>
              Tạo Bãi Quái Treo Máy (Tụ Linh Bí Cảnh) · Quái đông, hồi nhanh 3.6s, chọn đúng cảnh giới:
            </span>
            <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
              <button className="xk-btn" style={{ padding: '3px 9px', fontSize: 11 }} onClick={onOpenAutoSettings}>
                Cài đặt Train
              </button>
              <button className="xk-btn xk-btn-gold" style={{ padding: '4px 12px', fontSize: 11.5 }} onClick={onOpenOffline}>
                Ủy Thác Rời Mạng{self.offlineEarnedTuVi > 0 ? ' (!)' : ''}
              </button>
              <button className="xk-btn xk-btn-jade" style={{ padding: '3px 8px', fontSize: 10.5 }} onClick={() => setTuLinhCollapsed((c) => !c)}>
                {tuLinhCollapsed ? 'Mở rộng' : 'Thu gọn'}
              </button>
            </div>
          </div>
          {!tuLinhCollapsed && (
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
              {TU_LINH_TIERS.map((t) => {
                const isHere = self.mapId === 'tu_linh_bi_canh' && self.tuLinhTier === t.tier;
                return (
                  <button
                    key={t.tier}
                    className={`xk-btn ${isHere ? 'xk-btn-gold' : ''}`}
                    style={{
                      padding: '3px 8px',
                      fontSize: 10.5,
                      borderColor: isHere ? '#fde047' : 'rgba(94, 234, 212, 0.45)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                    }}
                    onClick={() => {
                      onEnterTuLinh(t.tier);
                      onClose();
                    }}
                  >
                    <img
                      src={getZoneDioramaUrl(`tu_linh_t${t.tier}`)}
                      alt=""
                      style={{ width: 22, height: 18, borderRadius: 2, objectFit: 'cover', imageRendering: 'pixelated' }}
                    />
                    {t.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {viewMode === 'local' ? (
          <div style={{ display: 'grid', gridTemplateColumns: '1.35fr 1fr', gap: 10, alignItems: 'stretch' }}>
            {/* Interactive 16-Bit Pixel Tactical Zone Map (336x240 native 4px/tile) */}
            <div className="xk-panel" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 7 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12 }}>
                <span style={{ fontWeight: 800, color: '#fde68a' }}>
                  Bản Đồ Khu Vực Pixel · {curMapDef.name}
                </span>
                <span style={{ fontSize: 11, color: '#5eead4', fontWeight: 700 }}>
                  {hoverTile
                    ? `Ô (${hoverTile.tx}, ${hoverTile.ty})${hoverLandmark ? ` · ${hoverLandmark}` : ''}`
                    : 'Nhấp lên ô pixel bất kỳ để tự chạy tới'}
                </span>
              </div>

              <div
                style={{
                  position: 'relative',
                  width: '100%',
                  aspectRatio: `${MAP_COLS} / ${MAP_ROWS}`,
                  border: '2px solid #c7984b',
                  borderRadius: 4,
                  overflow: 'hidden',
                  background: '#09101d',
                  cursor: 'crosshair',
                }}
                onMouseMove={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const u = Math.max(0, Math.min(0.999, (e.clientX - rect.left) / Math.max(1, rect.width)));
                  const v = Math.max(0, Math.min(0.999, (e.clientY - rect.top) / Math.max(1, rect.height)));
                  setHoverTile({ tx: Math.floor(u * MAP_COLS), ty: Math.floor(v * MAP_ROWS) });
                }}
                onMouseLeave={() => setHoverTile(null)}
                onClick={(e) => {
                  if (!onMapWalk) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  const u = Math.max(0, Math.min(0.999, (e.clientX - rect.left) / Math.max(1, rect.width)));
                  const v = Math.max(0, Math.min(0.999, (e.clientY - rect.top) / Math.max(1, rect.height)));
                  onMapWalk(u * MAP_COLS * TILE_SIZE, v * MAP_ROWS * TILE_SIZE);
                  onClose();
                }}
              >
                <canvas
                  ref={localCanvasRef}
                  width={MAP_COLS * 4}
                  height={MAP_ROWS * 4}
                  style={{
                    width: '100%',
                    height: '100%',
                    display: 'block',
                    imageRendering: 'pixelated',
                  }}
                />
              </div>

              {/* Crisp Pixel Map Legend */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, fontSize: 10.5, color: '#cbd5e1', justifyContent: 'center' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <i style={{ width: 8, height: 8, background: '#ffffff', border: '1px solid #fde047', display: 'inline-block' }} /> Bạn
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <i style={{ width: 8, height: 8, background: '#facc15', border: '1px solid #111827', display: 'inline-block' }} /> NPC
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <i style={{ width: 8, height: 8, background: '#ef4444', border: '1px solid #fde047', display: 'inline-block' }} /> Boss
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <i style={{ width: 7, height: 7, background: '#ef4444', display: 'inline-block' }} /> Yêu thú
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <i style={{ width: 8, height: 8, background: '#c084fc', display: 'inline-block' }} /> Truyền Tống Trận
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <i style={{ width: 8, height: 8, background: '#38bdf8', display: 'inline-block' }} /> Linh Khoáng
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 375, overflowY: 'auto' }}>
              <div className="xk-panel" style={{ padding: 10 }}>
                <div style={{ fontWeight: 800, color: '#fde68a', fontSize: 12.5, marginBottom: 6 }}>
                  NPC & Điểm Tương Tác ({curMapDef.npcs.length})
                </div>
                {curMapDef.npcs.length === 0 ? (
                  <div style={{ fontSize: 11.5, color: '#94a3b8' }}>Khu vực hoang dã không có NPC. Nhấn Thế Giới Pixel để về Thanh Vân Thành!</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                    {curMapDef.npcs.map((n) => (
                      <div key={n.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11.5, padding: '4px 7px', background: 'rgba(10,15,26,0.85)', borderRadius: 4 }}>
                        <span><b style={{ color: '#fde68a' }}>{n.name}</b> <span style={{ color: '#94a3b8' }}>({n.tx}, {n.ty})</span></span>
                        <button className="xk-btn xk-btn-jade" style={{ padding: '2px 7px', fontSize: 10 }} onClick={() => { onAutoWalkNpc(n); onClose(); }}>
                          Chạy Tới
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="xk-panel" style={{ padding: 10 }}>
                <div style={{ fontWeight: 800, color: '#fca5a5', fontSize: 12.5, marginBottom: 6 }}>
                  Yêu Thú, Boss & Linh Khoáng
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {curMapDef.mobSpawns.map((mb) => (
                    <div
                      key={mb.id}
                      onClick={() => {
                        if (onMapWalk) {
                          onMapWalk((mb.tx + 0.5) * TILE_SIZE, (mb.ty + 0.5) * TILE_SIZE);
                          onClose();
                        }
                      }}
                      style={{ fontSize: 11, color: mb.isBoss ? '#fde047' : '#e2e8f0', padding: '4px 7px', background: 'rgba(10,15,26,0.8)', borderRadius: 4, cursor: onMapWalk ? 'pointer' : 'default' }}
                    >
                      {mb.isBoss ? '[Boss] ' : ''}<b>{mb.name}</b> · HP {mb.maxHp} · +{mb.tuViReward} TV · ({mb.tx}, {mb.ty})
                    </div>
                  ))}
                  {curMapDef.props.filter((p) => p.kind === 'crystal_ore' || p.kind === 'sword_stele').map((pr) => (
                    <div
                      key={pr.id}
                      onClick={() => {
                        if (onMapWalk) {
                          onMapWalk((pr.tx + 0.5) * TILE_SIZE, (pr.ty + 0.5) * TILE_SIZE);
                          onClose();
                        }
                      }}
                      style={{ fontSize: 11, color: '#67e8f9', padding: '4px 7px', background: 'rgba(10,15,26,0.8)', borderRadius: 4, cursor: onMapWalk ? 'pointer' : 'default' }}
                    >
                      <b>{pr.label}</b> · ({pr.tx}, {pr.ty})
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : viewMode === 'drops' ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, maxHeight: 420, overflowY: 'auto' }}>
            {MAP_LIST.map((m) => (
              <div key={m.id} className="xk-panel" style={{ padding: 10, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 6 }}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                  <div style={{ position: 'relative', width: 76, height: 64, flexShrink: 0 }}>
                    <img
                      src={getZoneDioramaUrl(m.id)}
                      alt={m.shortName}
                      style={{
                        width: 76,
                        height: 64,
                        borderRadius: 4,
                        border: '1.5px solid rgba(236, 201, 126, 0.65)',
                        objectFit: 'cover',
                        imageRendering: 'pixelated',
                        background: '#09101d',
                      }}
                    />
                    <img
                      src={getPixelZoneThumbnailUrl(m.id)}
                      alt=""
                      title="Bản đồ khu vực Pixel"
                      style={{
                        position: 'absolute',
                        right: -3,
                        bottom: -3,
                        width: 28,
                        height: 20,
                        borderRadius: 2,
                        border: '1px solid #fde047',
                        imageRendering: 'pixelated',
                      }}
                    />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 800, fontSize: 12.5, color: '#fde68a' }}>{m.shortName}</span>
                      <span style={{ fontSize: 10, color: m.isSafe ? '#4ade80' : '#fca5a5' }}>{m.isSafe ? 'An toàn' : 'Chiến đấu'}</span>
                    </div>
                    <div style={{ fontSize: 10, color: '#5eead4', marginTop: 2 }}>{m.realmTierLabel}</div>
                  </div>
                </div>
                <div style={{ fontSize: 10.5, color: '#cbd5e1' }}>{m.description}</div>
                {m.mobSpawns.length > 0 && (
                  <div style={{ fontSize: 10, color: '#fbbf24' }}>
                    Boss/Quái: {Array.from(new Set(m.mobSpawns.map((x) => x.name))).slice(0, 3).join(', ')}
                  </div>
                )}
                <button className={`xk-btn ${self.mapId === m.id ? '' : 'xk-btn-gold'}`} onClick={() => { onTeleport(m.id); onClose(); }}>
                  {self.mapId === m.id ? 'Đang Tại Đây' : `Truyền Tống${m.teleportCost ? ` (${m.teleportCost} LT)` : ' (Miễn phí)'}`}
                </button>
              </div>
            ))}
          </div>
        ) : (
          <>
            {/* Interactive 16-bit Pixel Art Continent Overworld & Upper-Realm Sky Map (320x180 native paletted pixel canvas!) */}
            <div
              onWheel={(e) => {
                e.preventDefault();
                setMapZoom((z) => {
                  const next = e.deltaY < 0 ? z + 0.2 : z - 0.2;
                  return Math.max(1, Math.min(1.8, Number(next.toFixed(1))));
                });
              }}
              style={{
                position: 'relative',
                height: tuLinhCollapsed ? 445 : 388,
                borderRadius: 4,
                border: '2px solid #c7984b',
                backgroundColor: realmFilter === 'upper' ? '#080e24' : '#0b2545',
                boxShadow: 'inset 0 0 24px rgba(0,0,0,0.45)',
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <div
                style={{
                  position: 'relative',
                  width: '100%',
                  height: '100%',
                  maxWidth: 880,
                  transform: `scale(${mapZoom})`,
                  transformOrigin: 'center center',
                  transition: 'transform 0.16s steps(4)',
                }}
              >
                <canvas
                  ref={continentCanvasRef}
                  width={320}
                  height={180}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    display: 'block',
                    imageRendering: 'pixelated',
                  }}
                />
                {visiblePins.map((pin) => {
                  const isHere = Boolean(pin.primary && pin.playableMapId === self.mapId);
                  const px = realmFilter === 'upper' && pin.upperXPct !== undefined ? pin.upperXPct : pin.xPct;
                  const py = realmFilter === 'upper' && pin.upperYPct !== undefined ? pin.upperYPct : pin.yPct;
                  return (
                    <button
                      key={pin.id}
                      onClick={() => {
                        if (pin.playableMapId) {
                          if (pin.playableMapId === self.mapId) {
                            setViewMode('local');
                          } else {
                            onTeleport(pin.playableMapId);
                            onClose();
                          }
                        }
                      }}
                      title={`${pin.name} — ${pin.realmNote}`}
                      style={{
                        position: 'absolute',
                        left: `${px}%`,
                        top: `${py}%`,
                        transform: 'translate(-50%, -115%)',
                        padding: isHere ? '2px 6px' : '1.5px 5px',
                        borderRadius: 2,
                        border: isHere
                          ? '2px solid #fde047'
                          : pin.primary
                            ? '1px solid rgba(236, 201, 126, 0.9)'
                            : '1px solid rgba(148, 163, 184, 0.6)',
                        background: isHere ? 'rgba(120, 53, 15, 0.96)' : 'rgba(9, 13, 22, 0.9)',
                        color: isHere ? '#fef08a' : pin.primary ? '#f8fafc' : '#cbd5e1',
                        cursor: 'pointer',
                        boxShadow: isHere ? '2px 2px 0 #000, 0 0 10px rgba(250,204,21,0.75)' : '2px 2px 0 rgba(0,0,0,0.9)',
                        whiteSpace: 'nowrap',
                        fontSize: isHere ? 10 : 9,
                        fontWeight: 800,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 3,
                        zIndex: isHere ? 6 : pin.primary ? 3 : 2,
                      }}
                    >
                      {isHere && <span style={{ color: '#fb923c', fontSize: 10 }}>◆</span>}
                      {pin.name}
                      {isHere && <span style={{ color: '#fde047', fontSize: 8.5, marginLeft: 2 }}>(Mở Bản Đồ Khu)</span>}
                    </button>
                  );
                })}
              </div>
              <div style={{ position: 'absolute', top: 10, right: 10, display: 'flex', gap: 4, zIndex: 8 }}>
                <button className="xk-btn" style={{ padding: '2px 7px', fontSize: 11 }} onClick={() => setMapZoom((z) => Math.max(1, Number((z - 0.2).toFixed(1))))}>-</button>
                <span className="xk-panel" style={{ padding: '2px 8px', fontSize: 11, color: '#fde68a', fontWeight: 700 }}>{mapZoom.toFixed(1)}x</span>
                <button className="xk-btn" style={{ padding: '2px 7px', fontSize: 11 }} onClick={() => setMapZoom((z) => Math.min(1.8, Number((z + 0.2).toFixed(1))))}>+</button>
                <button className="xk-btn" style={{ padding: '2px 7px', fontSize: 11 }} onClick={() => setMapZoom(1)}>1x</button>
              </div>
            </div>
            <div style={{ fontSize: 11, color: '#94a3b8', textAlign: 'center' }}>
              Đại Lục Đồ Pixel 16-bit (320×180) · Bấm vùng khác để truyền tống · Bấm vùng đang đứng hoặc "Bản đồ Pixel" để xem bản đồ khu vực chi tiết
            </div>
          </>
        )}
      </div>
    </>
  );
};

/* ==================== [B/C] HÀNH TRANG PAPER-DOLL 360° · RÈN CƯỜNG HÓA +1..+12 · ĐỘ KIẾP (1:1 steps/177!) ==================== */
const inferSectFromWeaponName = (name: string): SectId | null => {
  const n = name.toLowerCase();
  if (n.includes('đao')) return 'dao';
  if (n.includes('trượng')) return 'truong';
  if (n.includes('quyền') || n.includes('trảo') || n.includes('hộ uyển')) return 'quyen';
  if (n.includes('cung')) return 'cung';
  if (n.includes('phiến') && !n.includes('hồn')) return 'phien';
  if (n.includes('bút')) return 'but';
  if (n.includes('liêm')) return 'huyet_liem';
  if (n.includes('hồn phiên')) return 'hon_phien';
  if (n.includes('châm')) return 'doc_cham';
  if (n.includes('kiếm')) return 'kiem';
  return null;
};

const getItemPixelIcon = (it: InventoryItem, fallbackSectId: SectId = 'kiem'): string => {
  const c1 = RARITY_META[it.rarity].color;
  if (it.kind === 'equipment') {
    if (it.slot === 'weapon') {
      const wSect = it.sectRestrict ?? inferSectFromWeaponName(it.name) ?? fallbackSectId;
      return getPixelIconUrl(`item_weapon_${wSect}`, c1, '#fef08a');
    }
    const enh = it.enhanceLevel ?? 0;
    const tier =
      it.rarity === 'tien' || enh >= 8
        ? 't3'
        : it.rarity === 'dia' || it.rarity === 'thien' || enh >= 4
          ? 't2'
          : 't1';
    if (it.slot === 'robe') return getPixelIconUrl(`eq_robe_${tier}`, c1, '#2dd4bf');
    if (it.slot === 'crown') return getPixelIconUrl(`eq_head_${tier}`, c1, '#fde047');
    if (it.slot === 'pendant') return getPixelIconUrl(`eq_neck_${tier}`, c1, '#38bdf8');
    return getPixelIconUrl(`eq_boots_${tier}`, c1, '#fde047');
  }
  if (it.templateId === 'potion_hp') return getPixelIconUrl('potion_q');
  if (it.templateId === 'potion_mp') return getPixelIconUrl('potion_e');
  if (it.templateId === 'talisman_thunder') return getPixelIconUrl('talisman_z');
  if (it.templateId === 'talisman_shield') return getPixelIconUrl('talisman_x');
  if (it.templateId === 'talisman_blink') return getPixelIconUrl('blink_v');
  return getPixelIconUrl('item_ore', c1);
};

const InventoryContent: React.FC<{
  self: PlayerSnapshot;
  inventory: InventoryItem[];
  onClose: () => void;
  onEquip: (uid: string) => void;
  onSell: (uid: string) => void;
  onSellTrash: () => void;
  onClaimTestChest: () => void;
  onEnhanceSlot: (slot: 'weapon' | 'robe' | 'crown' | 'pendant' | 'boots') => void;
  onOptimizeGear: () => void;
  onBreakthrough: () => void;
  onOpenAuction: () => void;
}> = ({ self, inventory, onClose, onEquip, onSell, onSellTrash, onClaimTestChest, onEnhanceSlot, onOptimizeGear, onBreakthrough, onOpenAuction }) => {
  const [dirIdx, setDirIdx] = useState(0);
  const [poseMode, setPoseMode] = useState<'idle' | 'walk' | 'attack'>('idle');
  const [search, setSearch] = useState('');
  const [bagFilter, setBagFilter] = useState<'all' | 'equipment' | 'consumable'>('all');
  const [sortByPower, setSortByPower] = useState(false);
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [, setSheetTick] = useState(0);
  const paperCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => subscribeAuthenticSheets(() => setSheetTick((v) => v + 1)), []);

  const root = getSpiritRoot(self.spiritRootId);
  const curRealm = getRealmDef(self.realmIndex);
  const nextRealm = REALMS[Math.min(REALMS.length - 1, self.realmIndex + 1)];
  const canBreak = self.tuVi >= self.tuViMax;
  const activeSectId = self.activeSet === 1 ? self.sectId : self.secondarySectId;

  useEffect(() => {
    const c = paperCanvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const bg = new Image();
    bg.src = '/assets/tvk/jade_moon_portal_bg.jpg';
    const dirs = ['down', 'left', 'up', 'right'] as const;
    let raf = 0;
    const draw = (t: number) => {
      ctx.clearRect(0, 0, c.width, c.height);
      if (bg.complete && bg.naturalWidth > 0) ctx.drawImage(bg, 0, 0, c.width, c.height);
      else {
        ctx.fillStyle = '#0e1729';
        ctx.fillRect(0, 0, c.width, c.height);
      }
      ctx.imageSmoothingEnabled = false;
      const artifactsImg = getSheetImage('artifacts');
      if (artifactsImg) {
        // Exact non-empty Lotus Pedestal rect (289, 1, 68, 46): top flat cushion at y=155, base at y=184 cleanly above controls!
        ctx.drawImage(artifactsImg, 289, 1, 68, 46, Math.round(c.width / 2 - 54), 138, 108, 46);
      }
      const isWalk = poseMode === 'walk';
      const atkCycle = poseMode === 'attack' ? ((t % 850) / 850 < 0.48 ? ((t % 850) / 850) / 0.48 : 0) : 0;
      drawPaperDollCharacter(ctx, Math.round(c.width / 2), 160, self.appearance, activeSectId, dirs[dirIdx], isWalk, t, {
        scale: 1,
        attackProgress: atkCycle,
        realmIndex: self.realmIndex,
        weaponEnhance: self.equipped.weapon?.enhanceLevel ?? 0,
        weaponRarity: self.equipped.weapon?.rarity,
        showFlyingSword: self.appearance.weaponStance === 'fly',
        showcase: true,
      });
      raf = window.requestAnimationFrame(draw);
    };
    raf = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(raf);
  }, [self.appearance, activeSectId, dirIdx, poseMode, self.realmIndex, self.equipped.weapon?.enhanceLevel, self.equipped.weapon?.rarity]);

  const filteredItems = [...inventory]
    .filter((it) => {
      if (bagFilter === 'equipment' && it.kind !== 'equipment') return false;
      if (bagFilter === 'consumable' && it.kind === 'equipment') return false;
      return search.trim() ? it.name.toLowerCase().includes(search.trim().toLowerCase()) : true;
    })
    .sort((a, b) => (sortByPower ? b.powerScore - a.powerScore : 0));
  const selectedItem = inventory.find((i) => i.uid === selectedUid) ?? filteredItems[0] ?? null;

  const renderEquipCard = (slot: 'weapon' | 'robe' | 'crown' | 'pendant' | 'boots', label: string) => {
    const eq = self.equipped[slot];
    const enh = eq?.enhanceLevel ?? 0;
    const stoneCost = 35 + enh * 25;
    const oreCost = 2 + enh;
    return (
      <div
        key={slot}
        className="xk-panel"
        style={{
          padding: '6px 8px',
          borderColor: eq ? RARITY_META[eq.rarity].color : 'rgba(148,163,184,0.28)',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <div
          style={{
            width: 38,
            height: 38,
            borderRadius: 4,
            background: '#080c15',
            border: `1.5px solid ${eq ? RARITY_META[eq.rarity].color : 'rgba(148,163,184,0.28)'}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            position: 'relative',
          }}
        >
          {eq ? (
            <img src={getItemPixelIcon(eq)} alt={eq.name} style={{ width: 30, height: 30, imageRendering: 'pixelated' }} />
          ) : (
            <span style={{ fontSize: 9, color: '#475569' }}>{label}</span>
          )}
          {eq && <span style={{ position: 'absolute', top: 0, left: 2, fontSize: 8.5, fontWeight: 900, color: '#fde047' }}>B1</span>}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 10 }}>
            <span style={{ color: '#94a3b8', fontWeight: 700 }}>{label}</span>
            {eq && enh > 0 && <span style={{ color: '#fde047', fontWeight: 800 }}>+{enh}</span>}
          </div>
          <div style={{ fontWeight: 800, fontSize: 11.5, color: eq ? RARITY_META[eq.rarity].color : '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {eq ? eq.name : 'Trống'}
          </div>
          {eq && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 }}>
              <span style={{ fontSize: 9.5, color: '#4ade80' }}>LC {eq.powerScore}</span>
              <button
                className="xk-btn xk-btn-gold"
                style={{ padding: '1px 6px', fontSize: 9.5 }}
                onClick={() => onEnhanceSlot(slot)}
                title={`Cường hóa lên +${enh + 1} (Cần ${stoneCost} LT & ${oreCost} Linh Khoáng)`}
              >
                Rèn +{enh + 1}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Exact Top Bar matching steps/177/media_0.png: Rương Test | Centered Gold Plaque Hành trang | Quick Buttons + X */}
      <div className="modal-header" style={{ justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <button
            className={`xk-btn ${self.testChestClaimed ? '' : 'xk-btn-gold'}`}
            style={{ padding: '4px 9px', fontSize: 11 }}
            disabled={self.testChestClaimed}
            onClick={onClaimTestChest}
            title="Nhận rương tiếp tế tân thủ (+300 LT, +15 Khoáng, +120 Hồn Khí, +1 trang bị hiếm)"
          >
            {self.testChestClaimed ? 'Đã mở Rương Test' : 'Rương Test'}
          </button>
          <button className="xk-btn xk-btn-jade" style={{ padding: '4px 9px', fontSize: 11 }} onClick={onOptimizeGear}>
            Tối Ưu Đồ
          </button>
        </div>
        <div
          style={{
            width: 212,
            height: 34,
            background: "url('/assets/tvk/plaque_title_riveted.png') center / 100% 100% no-repeat",
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: 'var(--font-serif)',
            fontSize: 15,
            fontWeight: 800,
            color: '#fef08a',
            textShadow: '0 1px 3px #000',
          }}
        >
          Hành trang
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, color: '#38bdf8', fontWeight: 800 }}>
            <img src={getPixelIconUrl('mat_tu_tinh_khoang_64')} alt="" style={{ width: 16, height: 16, imageRendering: 'pixelated' }} />
            Khoáng: {self.linhKhoang}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, color: '#5eead4', fontWeight: 800 }}>
            <img src={getPixelIconUrl('mat_kim_linh_thach')} alt="" style={{ width: 16, height: 16, imageRendering: 'pixelated' }} />
            LT: {self.linhThach}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, color: '#c084fc', fontWeight: 800 }}>
            <img src={getPixelIconUrl('gem_that_thai_tien_ngoc')} alt="" style={{ width: 16, height: 16, imageRendering: 'pixelated' }} />
            Hồn: {self.honKhi}
          </span>
          <button className="xk-btn xk-btn-danger" style={{ padding: '4px 8px' }} onClick={onClose}>
            ✕
          </button>
        </div>
      </div>

      <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {/* Symmetrical 5-Column Paper-Doll Showcase matching steps/177/media_0.png! */}
        <div style={{ display: 'grid', gridTemplateColumns: '44px 1fr 224px 1fr 48px', gap: 8, alignItems: 'stretch' }}>
          {/* Far-Left Authentic Seal Cards from bhl_equip_chrome_v31_atlas.png! */}
          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 4 }}>
            {[
              { iconKey: 'chrome_seal_sword', tip: 'Kiếm Khí & Phi Kiếm Hộ Thể' },
              { iconKey: 'chrome_seal_gourd', tip: 'Linh Đan & Bảo Hồ Lô' },
              { iconKey: 'chrome_seal_phoenix', tip: 'Thần Thú & Vũ Dực Cảnh Giới' },
              { iconKey: 'chrome_seal_cauldron', tip: 'Luyện Khí & Cường Hóa (+1..+12)' },
              { iconKey: 'chrome_seal_dragon', tip: 'Long Hồn & Huyết Mạch Chí Tôn' },
            ].map((cs) => (
              <div
                key={cs.tip}
                title={cs.tip}
                style={{
                  height: 38,
                  borderRadius: 4,
                  background: '#0b101d',
                  border: '1px solid rgba(184,142,76,0.38)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <img src={getPixelIconUrl(cs.iconKey)} alt={cs.tip} style={{ width: 32, height: 32, imageRendering: 'pixelated' }} />
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {renderEquipCard('weapon', 'Binh Khí')}
            {renderEquipCard('pendant', 'Ngọc Bội')}
            <div className="xk-panel" style={{ padding: 7, fontSize: 10.5, color: '#e2e8f0', flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 800, color: '#fde68a', marginBottom: 4 }}>
                <img
                  src={getRealmOrbIconUrl(self.realmIndex)}
                  alt=""
                  title={`Đạo Quả Cảnh Giới: ${formatRealmLabel(self.realmIndex, self.realmSubStage)}`}
                  style={{ width: 26, height: 26, imageRendering: 'pixelated', flexShrink: 0 }}
                />
                <span>
                  {formatRealmLabel(self.realmIndex, self.realmSubStage)} · <span style={{ color: root.color }}>{root.tierLabel}</span>
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
                <div>HP: <b>{self.maxHp}</b></div>
                <div>MP: <b>{self.maxMp}</b></div>
                <div>Công: <b style={{ color: '#fb923c' }}>{self.atk}</b></div>
                <div>Thủ: <b style={{ color: '#38bdf8' }}>{self.def}</b></div>
                <div>CM: <b style={{ color: '#fde047' }}>{Math.round(self.crit * 100)}%</b></div>
                <div>LC: <b style={{ color: '#4ade80' }}>{self.combatPower}</b></div>
              </div>
              <div style={{ display: 'flex', gap: 4, marginTop: 5, paddingTop: 4, borderTop: '1px solid rgba(148,163,184,0.18)', justifyContent: 'space-between' }}>
                {[
                  { key: 'mat_kim_linh_thach', tip: 'Kim Linh Thạch' },
                  { key: 'mat_moc_ngoc_khoang', tip: 'Mộc Ngọc Khoáng' },
                  { key: 'mat_hoa_tinh_khoang', tip: 'Hỏa Tinh Khoáng' },
                  { key: 'mat_tho_linh_thach', tip: 'Thổ Linh Thạch' },
                  { key: 'acc_chu_sa_ngoc_boi', tip: 'Chu Sa Ngọc Bội' },
                  { key: self.realmIndex >= 4 ? 'eq_bracer_t3' : self.realmIndex >= 2 ? 'eq_bracer_t2' : 'eq_bracer_t1', tip: 'Hộ Uyển Cảnh Giới' },
                  { key: self.realmIndex >= 4 ? 'eq_ring_t3' : self.realmIndex >= 2 ? 'eq_ring_t2' : 'eq_ring_t1', tip: 'Trữ Vật Linh Giới' },
                ].map((el) => (
                  <img key={el.tip} src={getPixelIconUrl(el.key)} alt="" title={el.tip} style={{ width: 17, height: 17, imageRendering: 'pixelated' }} />
                ))}
              </div>
            </div>
          </div>

          {/* Center Moonlit Lotus Pedestal with Overlaid < 360° > Bar (1:1 steps/177!) */}
          <div
            className="xk-panel"
            style={{ padding: 7, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}
          >
            <div style={{ position: 'relative', width: 208, height: 212 }}>
              <canvas
                ref={paperCanvasRef}
                width={208}
                height={212}
                style={{ borderRadius: 4, border: '1.5px solid rgba(184,142,76,0.65)', display: 'block', imageRendering: 'pixelated' }}
              />
              <div
                style={{
                  position: 'absolute',
                  bottom: 6,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  background: 'rgba(9, 13, 22, 0.88)',
                  border: '1px solid #c7984b',
                  borderRadius: 4,
                  padding: '2px 6px',
                }}
              >
                <button style={{ background: 'none', border: 'none', color: '#fde68a', cursor: 'pointer', fontWeight: 900, fontSize: 13 }} onClick={() => setDirIdx((d) => (d + 3) % 4)}>‹</button>
                <button
                  style={{ background: 'none', border: 'none', color: poseMode === 'walk' ? '#4ade80' : '#cbd5e1', cursor: 'pointer', fontWeight: 800, fontSize: 10 }}
                  onClick={() => setPoseMode((m) => (m === 'walk' ? 'idle' : 'walk'))}
                  title="Xem chuyển động bước chạy"
                >
                  Bước
                </button>
                <button
                  style={{ background: 'none', border: 'none', color: poseMode === 'attack' ? '#fde047' : '#cbd5e1', cursor: 'pointer', fontWeight: 800, fontSize: 10 }}
                  onClick={() => setPoseMode((m) => (m === 'attack' ? 'idle' : 'attack'))}
                  title="Xem chuyển động ra đòn chém"
                >
                  Đánh
                </button>
                <button style={{ background: 'none', border: 'none', color: '#fde68a', cursor: 'pointer', fontWeight: 900, fontSize: 13 }} onClick={() => setDirIdx((d) => (d + 1) % 4)}>›</button>
              </div>
            </div>
            <button
              className={`xk-btn ${canBreak ? 'xk-btn-gold' : ''}`}
              disabled={!canBreak}
              onClick={onBreakthrough}
              style={{ width: '100%', padding: '5px 8px', fontSize: 11 }}
              title={`Kiếp nạn: ${curRealm.tribulationName} → ${nextRealm.name}`}
            >
              {canBreak ? `Độ Kiếp → ${nextRealm.name}!` : `Tu Vi ${self.tuVi}/${self.tuViMax}`}
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {renderEquipCard('crown', 'Pháp Quán')}
            {renderEquipCard('robe', 'Pháp Y')}
            {renderEquipCard('boots', 'Linh Hài')}
          </div>

          {/* Far-Right Relic & Talisman Quick Slots (matching steps/177!) */}
          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 4 }}>
            {[
              { icon: getPixelIconUrl(`fabao_${self.activeFabaoId}`), label: 'R', count: null, tip: 'Bản Mệnh Pháp Bảo [R]' },
              { icon: getPixelIconUrl('phubao_f'), label: 'F', count: self.phuBaoDurability, tip: 'Thiên Lôi Phù Bảo [F]' },
              { icon: getPixelIconUrl('tal_thien_loi_phu'), label: 'Z', count: inventory.filter((i) => i.templateId === 'talisman_thunder').reduce((a, b) => a + b.quantity, 0), tip: 'Lôi Công Phù [Z]' },
              { icon: getPixelIconUrl('tal_chu_sa_phu'), label: 'X', count: inventory.filter((i) => i.templateId === 'talisman_shield').reduce((a, b) => a + b.quantity, 0), tip: 'Hộ Mệnh Phù [X]' },
              { icon: getPixelIconUrl('blink_v'), label: 'V', count: inventory.filter((i) => i.templateId === 'talisman_blink').reduce((a, b) => a + b.quantity, 0), tip: 'Tiểu Na Di Phù [V]' },
            ].map((sl) => (
              <div
                key={sl.label}
                title={sl.tip}
                style={{
                  position: 'relative',
                  height: 38,
                  borderRadius: 4,
                  background: '#0b101d',
                  border: '1px solid rgba(184,142,76,0.45)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <img src={sl.icon} alt={sl.label} style={{ width: 26, height: 26, imageRendering: 'pixelated' }} />
                <span style={{ position: 'absolute', top: 0, left: 2, fontSize: 8.5, fontWeight: 900, color: '#fde68a' }}>{sl.label}</span>
                {sl.count !== null && (
                  <span style={{ position: 'absolute', bottom: 0, right: 2, fontSize: 8.5, fontWeight: 900, color: '#fff', textShadow: '0 1px 2px #000' }}>{sl.count}</span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Classic 10-Column MMO Bag Grid matching steps/177/media_0.png! */}
        <div className="xk-panel" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', gap: 5 }}>
              <button className={`xk-btn ${bagFilter === 'all' ? 'xk-btn-gold' : ''}`} style={{ padding: '3px 9px', fontSize: 11 }} onClick={() => setBagFilter('all')}>
                Túi đồ ({inventory.length}/300)
              </button>
              <button className={`xk-btn ${bagFilter === 'equipment' ? 'xk-btn-gold' : ''}`} style={{ padding: '3px 9px', fontSize: 11 }} onClick={() => setBagFilter('equipment')}>
                Trang bị
              </button>
              <button className={`xk-btn ${bagFilter === 'consumable' ? 'xk-btn-gold' : ''}`} style={{ padding: '3px 9px', fontSize: 11 }} onClick={() => setBagFilter('consumable')}>
                Phù & Đan
              </button>
            </div>
            <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
              <input
                id="bag-search"
                name="bagSearch"
                className="xk-input"
                style={{ width: 175, padding: '4px 8px', fontSize: 11 }}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm..."
              />
              <button className={`xk-btn ${sortByPower ? 'xk-btn-gold' : ''}`} style={{ padding: '4px 8px', fontSize: 11 }} onClick={() => setSortByPower((v) => !v)}>
                Sắp xếp
              </button>
              <button className="xk-btn xk-btn-danger" style={{ padding: '4px 8px', fontSize: 11 }} onClick={onSellTrash} title="Bán nhanh toàn bộ trang bị Phàm/Linh thừa">
                Bán đồ trắng
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 255px', gap: 10 }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(10, 1fr)',
                gap: 4,
                maxHeight: 162,
                overflowY: 'auto',
                padding: 2,
              }}
            >
              {Array.from({ length: Math.max(30, filteredItems.length) }).map((_, idx) => {
                const it = filteredItems[idx];
                if (!it) {
                  return (
                    <div
                      key={`empty_${idx}`}
                      style={{
                        height: 46,
                        borderRadius: 4,
                        background: 'rgba(8,12,21,0.75)',
                        border: '1px solid rgba(148,163,184,0.14)',
                      }}
                    />
                  );
                }
                const rMeta = RARITY_META[it.rarity];
                const isSel = selectedItem?.uid === it.uid;
                return (
                  <button
                    key={it.uid}
                    onClick={() => setSelectedUid(it.uid)}
                    onDoubleClick={() => { if (it.kind === 'equipment') onEquip(it.uid); }}
                    style={{
                      position: 'relative',
                      height: 46,
                      borderRadius: 4,
                      background: `radial-gradient(circle, ${rMeta.bg}, #0a0f1c)`,
                      border: isSel ? '2px solid #fde047' : `1.5px solid ${rMeta.color}88`,
                      cursor: 'pointer',
                      padding: 3,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      overflow: 'hidden',
                    }}
                    title={it.name}
                  >
                    <img src={getItemPixelIcon(it)} alt={it.name} style={{ width: 32, height: 32, imageRendering: 'pixelated' }} />
                    {it.quantity > 1 && (
                      <span style={{ position: 'absolute', bottom: 1, right: 3, fontSize: 9.5, fontWeight: 900, color: '#fff', textShadow: '0 1px 2px #000' }}>
                        {it.quantity}
                      </span>
                    )}
                    {it.kind === 'equipment' && (
                      <span style={{ position: 'absolute', top: 1, left: 2, fontSize: 8, fontWeight: 900, background: 'rgba(20,83,45,0.9)', color: '#86efac', padding: '0 2px', borderRadius: 2 }}>
                        {it.enhanceLevel ? `+${it.enhanceLevel}` : 'B1'}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Selected Item Details & Quick Actions */}
            <div className="xk-panel" style={{ padding: 10, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 6 }}>
              {selectedItem ? (
                <>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <img src={getItemPixelIcon(selectedItem)} alt={selectedItem.name} style={{ width: 34, height: 34, imageRendering: 'pixelated', border: `1px solid ${RARITY_META[selectedItem.rarity].color}`, borderRadius: 4 }} />
                      <div>
                        <div style={{ fontWeight: 800, fontSize: 12.5, color: RARITY_META[selectedItem.rarity].color }}>
                          {selectedItem.name} {selectedItem.enhanceLevel ? `+${selectedItem.enhanceLevel}` : ''}
                        </div>
                        <div style={{ fontSize: 10, color: '#94a3b8' }}>
                          {RARITY_META[selectedItem.rarity].label}
                          {selectedItem.powerScore > 0 ? ` · LC ${selectedItem.powerScore}` : ''}
                        </div>
                      </div>
                    </div>
                    {selectedItem.stats && (
                      <div style={{ fontSize: 11, color: '#86efac', marginTop: 5 }}>
                        {selectedItem.stats.atk ? `+${selectedItem.stats.atk} Công ` : ''}
                        {selectedItem.stats.hp ? `+${selectedItem.stats.hp} HP ` : ''}
                        {selectedItem.stats.def ? `+${selectedItem.stats.def} Thủ ` : ''}
                        {selectedItem.stats.mp ? `+${selectedItem.stats.mp} MP ` : ''}
                        {selectedItem.stats.crit ? `+${Math.round(selectedItem.stats.crit * 100)}% CM` : ''}
                      </div>
                    )}
                    <div style={{ fontSize: 10.5, color: '#cbd5e1', marginTop: 4, lineHeight: 1.35 }}>{selectedItem.desc}</div>
                  </div>
                  {selectedItem.kind === 'equipment' && (
                    <div style={{ display: 'flex', gap: 5 }}>
                      <button className="xk-btn xk-btn-jade" style={{ flex: 1, padding: '5px 6px', fontSize: 11 }} onClick={() => onEquip(selectedItem.uid)}>
                        Trang Bị
                      </button>
                      <button className="xk-btn xk-btn-gold" style={{ padding: '5px 7px', fontSize: 11 }} onClick={onOpenAuction} title="Đem lên Hoán Bảo Đài [G] bán cho đạo hữu khác">
                        Đấu Giá
                      </button>
                      <button className="xk-btn" style={{ padding: '5px 7px', fontSize: 11 }} onClick={() => onSell(selectedItem.uid)}>
                        Bán
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <div style={{ fontSize: 12, color: '#64748b' }}>Chọn vật phẩm để xem chi tiết.</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

/* ==================== [Y] BẢNG XẾP HẠNG (THIÊN BẢNG) ==================== */
const RANK_TABS = [
  { id: 'power', label: 'Chiến Lực', icon: '/assets/tvk/rk_chien_luc.png' },
  { id: 'realm', label: 'Thiên Bảng', icon: '/assets/tvk/rk_thien_bang.png' },
  { id: 'kills', label: 'Đồ Long', icon: '/assets/tvk/rk_do_long.png' },
  { id: 'deity', label: 'Phong Thần', icon: '/assets/tvk/rk_phong_than.png' },
  { id: 'arena', label: 'Võ Đài', icon: '/assets/tvk/rk_vo_dai.png' },
  { id: 'wealth', label: 'Phú Giáp', icon: '/assets/tvk/rk_giau_co.png' },
  { id: 'pets', label: 'Linh Thú', icon: '/assets/tvk/rk_linh_thu.png' },
  { id: 'guild', label: 'Tông Môn', icon: '/assets/tvk/rk_bang_hoi.png' },
] as const;

const LeaderboardContent: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [rankTab, setRankTab] = useState<(typeof RANK_TABS)[number]['id']>('power');
  useEffect(() => {
    void apiGetLeaderboard().then(setEntries);
  }, []);

  const sectTotalPower = entries.reduce<Record<string, number>>((acc, item) => {
    acc[item.sectId] = (acc[item.sectId] ?? 0) + item.combatPower;
    return acc;
  }, {});

  const sorted = [...entries].sort((a, b) => {
    const realmA = a.realmIndex * 100 + a.realmSubStage;
    const realmB = b.realmIndex * 100 + b.realmSubStage;
    if (rankTab === 'realm') return realmB - realmA || b.combatPower - a.combatPower;
    if (rankTab === 'kills') return b.mobsKilled - a.mobsKilled || b.combatPower - a.combatPower;
    if (rankTab === 'deity') return ((b.tienKhuFloor ?? 0) - (a.tienKhuFloor ?? 0)) || realmB - realmA || b.combatPower - a.combatPower;
    if (rankTab === 'arena') return (b.combatPower + b.mobsKilled * 6) - (a.combatPower + a.mobsKilled * 6);
    if (rankTab === 'wealth') return b.linhThach - a.linhThach || b.combatPower - a.combatPower;
    if (rankTab === 'pets') return ((b.petLevel ?? 1) - (a.petLevel ?? 1)) || b.combatPower - a.combatPower;
    if (rankTab === 'guild') return (sectTotalPower[b.sectId] - sectTotalPower[a.sectId]) || b.combatPower - a.combatPower;
    return b.combatPower - a.combatPower;
  });

  const metricColHeader =
    rankTab === 'wealth'
      ? 'Linh Thạch'
      : rankTab === 'deity'
        ? 'Tiên Khư'
        : rankTab === 'pets'
          ? 'Cấp Linh Thú'
          : rankTab === 'arena'
            ? 'Điểm Võ Đài'
            : rankTab === 'guild'
              ? 'Uy Danh Phái'
              : 'Yêu Đã Trảm';

  const formatMetricCol = (e: LeaderboardEntry): string => {
    if (rankTab === 'wealth') return `${e.linhThach} LT`;
    if (rankTab === 'deity') return `Tầng ${e.tienKhuFloor ?? 0}/15`;
    if (rankTab === 'pets') return `Cấp ${e.petLevel ?? 1}`;
    if (rankTab === 'arena') return `${Math.round(e.combatPower + e.mobsKilled * 6)} điểm`;
    if (rankTab === 'guild') return `${sectTotalPower[e.sectId] ?? e.combatPower} LC Phái`;
    return String(e.mobsKilled);
  };

  return (
    <>
      <div className="modal-header">
        <div className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <img src="/assets/tvk/tournament_trophy_crest.png" alt="" style={{ width: 24, height: 24, imageRendering: 'pixelated' }} />
          Thiên Bảng — Bảng Xếp Hạng Tu Tiên [Y] (Realtime SQLite)
        </div>
        <button className="xk-btn xk-btn-danger" style={{ padding: '4px 8px' }} onClick={onClose}>
          ✕
        </button>
      </div>
      <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
          {RANK_TABS.map((rt) => (
            <button
              key={rt.id}
              className={`xk-btn ${rankTab === rt.id ? 'xk-btn-gold' : ''}`}
              style={{ padding: '6px 8px', gap: 7 }}
              onClick={() => setRankTab(rt.id)}
            >
              <img src={rt.icon} alt="" style={{ width: 22, height: 22, imageRendering: 'pixelated' }} />
              <span>{rt.label}</span>
            </button>
          ))}
        </div>

        {sorted.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, alignItems: 'end', padding: '6px 12px 2px' }}>
            {[1, 0, 2].map((rankIdx) => {
              const p = sorted[rankIdx];
              if (!p) return <div key={rankIdx} />;
              const bgX = rankIdx === 0 ? '0%' : rankIdx === 1 ? '50%' : '100%';
              const accent = rankIdx === 0 ? '#fde047' : rankIdx === 1 ? '#e2e8f0' : '#fb923c';
              return (
                <div key={p.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
                  <div style={{ fontSize: 12.5, fontWeight: 800, color: accent }}>{rankIdx === 0 ? '[Hạng 1] ' : ''}{p.name}</div>
                  <div style={{ fontSize: 10.5, color: '#93c5fd', marginBottom: 2 }}>
                    {getSect(p.sectId).name} · LC <b style={{ color: '#4ade80' }}>{p.combatPower}</b>
                  </div>
                  <div
                    style={{
                      width: 112,
                      height: 72,
                      backgroundImage: "url('/assets/tvk/bhl_rank_pedestals_atlas.png')",
                      backgroundSize: '300% 100%',
                      backgroundPosition: `${bgX} 0%`,
                      backgroundRepeat: 'no-repeat',
                      imageRendering: 'pixelated',
                    }}
                  />
                </div>
              );
            })}
          </div>
        )}

        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(182,141,76,0.4)', color: '#fde68a', textAlign: 'left' }}>
              <th style={{ padding: '8px 6px' }}>Hạng</th>
              <th>Đạo Hiệu</th>
              <th>Môn Phái</th>
              <th>Cảnh Giới</th>
              <th>{metricColHeader}</th>
              <th style={{ textAlign: 'right' }}>Lực Chiến</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((e, idx) => (
              <tr key={e.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <td style={{ padding: '8px 6px', fontWeight: 800, color: idx < 3 ? '#fde047' : '#94a3b8' }}>
                  #{idx + 1}
                </td>
                <td style={{ fontWeight: 700, color: idx === 0 ? '#fef08a' : '#f1f5f9' }}>{e.name}</td>
                <td>
                  <span className={e.faction === 'ma' ? 'tag-ma' : 'tag-chinh'} style={{ marginRight: 5 }}>
                    {e.faction === 'ma' ? 'Ma' : 'Chính'}
                  </span>
                  {getSect(e.sectId).name}
                </td>
                <td style={{ color: '#93c5fd' }}>{formatRealmLabel(e.realmIndex, e.realmSubStage)}</td>
                <td style={{ color: '#fde68a', fontWeight: 600 }}>{formatMetricCol(e)}</td>
                <td style={{ textAlign: 'right', fontWeight: 800, color: '#4ade80' }}>
                  {e.combatPower}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
};

/* ==================== NPC DIRECTORY & DIALOGUE ==================== */
const NpcListContent: React.FC<{ self: PlayerSnapshot; onClose: () => void; onWalk: (npc: NpcDef) => void }> = ({
  self,
  onClose,
  onWalk,
}) => {
  const npcs = MAP_DEFS[self.mapId].npcs;
  return (
    <>
      <div className="modal-header">
        <div className="modal-title">Cẩm Nang NPC — {MAP_DEFS[self.mapId].shortName}</div>
        <button className="xk-btn xk-btn-danger" style={{ padding: '4px 8px' }} onClick={onClose}>
          ✕
        </button>
      </div>
      <div className="modal-body" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        {npcs.length === 0 ? (
          <div style={{ color: '#94a3b8', fontSize: 13 }}>
            Bản đồ săn yêu này không có NPC. Quay về Thanh Vân Hoàng Thành [M] để gặp các trưởng lão!
          </div>
        ) : (
          npcs.map((n) => {
            const isFem = /tiên tử|mị nương|nghê|a nghiên|thánh nữ|nữ/i.test(n.name);
            const isEld = n.role === 'oracle' || /lão|trưởng thôn/i.test(n.name);
            const bustSrc = isFem ? '/assets/tvk/heroine_bust.webp' : isEld ? '/assets/tvk/elder_bust.webp' : '/assets/tvk/male_avatar.png';
            return (
              <div
                key={n.id}
                className="xk-panel"
                style={{ padding: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                  <div style={{ position: 'relative', width: 42, height: 42, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <img src={bustSrc} alt={n.name} style={{ width: 34, height: 34, borderRadius: '50%', objectFit: 'cover', objectPosition: 'center top' }} />
                    <img src="/assets/tvk/hud3_medallion.png" alt="" style={{ position: 'absolute', inset: 0, width: 42, height: 42, pointerEvents: 'none', imageRendering: 'pixelated' }} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 800, color: '#fde68a', fontSize: 13 }}>{n.name}</div>
                    <div style={{ fontSize: 11, color: '#94a3b8' }}>
                      {n.title} ({n.tx}, {n.ty})
                    </div>
                  </div>
                </div>
                <button className="xk-btn xk-btn-gold" onClick={() => onWalk(n)}>
                  Tự Tìm Đường
                </button>
              </div>
            );
          })
        )}
      </div>
    </>
  );
};

const NpcDialogContent: React.FC<{
  self: PlayerSnapshot;
  npc: NpcDef;
  onClose: () => void;
  onOpenStarterWeapon: () => void;
  onOpenSkills: () => void;
  onOpenInventory: () => void;
  onOpenWorldMap: () => void;
  onOpenStory: () => void;
  onOpenShop: () => void;
  onOpenAuction: () => void;
  onOpenTienKhu: () => void;
  onRestockShop: () => void;
  onFishCast: () => void;
  onClaimStoryChapter?: (chapter: number) => void;
  onNavigateStory?: (chapter: number, targetMapId: MapId, actionType: string) => void;
}> = ({
  self,
  npc,
  onClose,
  onOpenStarterWeapon,
  onOpenSkills,
  onOpenInventory,
  onOpenWorldMap,
  onOpenStory,
  onOpenShop,
  onOpenAuction,
  onOpenTienKhu,
  onRestockShop,
  onFishCast,
  onClaimStoryChapter,
  onNavigateStory,
}) => {
  const portraitCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const isFemaleNpc =
    npc.id === 'npc_a_nghien' ||
    npc.id === 'npc_to_mi_nuong' ||
    npc.id === 'npc_van_sinh_thien' ||
    /tiên tử|mị nương|nghê|a nghiên|thánh nữ|nữ/i.test(npc.name);
  const npcExtra =
    npc.role === 'oracle' || /lão|trưởng thôn/i.test(npc.name)
      ? ('elder_beard' as const)
      : npc.role === 'fisher'
        ? ('straw_hat' as const)
        : npc.id === 'npc_a_nghien'
          ? ('demon_horns' as const)
          : undefined;
  const npcSect: SectId =
    npc.id === 'npc_a_nghien'
      ? 'doc_cham'
      : npc.role === 'merchant'
        ? 'phien'
        : npc.role === 'oracle'
          ? 'but'
          : npc.role === 'arena'
            ? 'dao'
            : 'kiem';

  useEffect(() => {
    const c = portraitCanvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const app = {
      gender: isFemaleNpc ? ('nu' as const) : ('nam' as const),
      skinColor: '#f5d2b8',
      hairStyle: isFemaleNpc ? 4 : 0,
      hairColor: npc.hairColor || '#1e2436',
      robeStyle: npc.role === 'arena' || npc.role === 'instructor' ? 1 : 0,
      robeColor: npc.robeColor || '#e4ecf2',
      trimColor: npc.trimColor || '#2563eb',
      eyeColor: npc.id === 'npc_a_nghien' ? '#dc2626' : '#2563eb',
      crownStyle: npc.id === 'npc_a_nghien' ? 3 : 1,
      weaponStance: 'fly' as const,
    };
    let raf = 0;
    const paint = (t: number) => {
      ctx.clearRect(0, 0, c.width, c.height);
      const g = ctx.createRadialGradient(48, 48, 8, 48, 48, 52);
      g.addColorStop(0, '#1e3a5f');
      g.addColorStop(1, '#0b1120');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.imageSmoothingEnabled = false;
      // Exact 2x integer pixel Chibi Portrait (48x48 -> 96x96)!
      drawPaperDollCharacter(ctx, 48, 48, app, npcSect, 'down', false, t, {
        scale: 2,
        chibiBust: true,
        extraNpc: npcExtra,
      });
      raf = window.requestAnimationFrame(paint);
    };
    raf = window.requestAnimationFrame(paint);
    return () => window.cancelAnimationFrame(raf);
  }, [isFemaleNpc, npc.hairColor, npc.id, npc.robeColor, npc.role, npc.trimColor, npcExtra, npcSect]);

  // Match NPC to active Thanh Vân Ký Main Story chapter & local Kỳ Ngộ chronicle!
  const npcSpeakerRole =
    npc.id === 'npc_ly_moc' || npc.role === 'weapon_master'
      ? 'ly_moc'
      : npc.id === 'npc_a_nghien' || npc.role === 'talisman_shop'
        ? 'a_nghien'
        : npc.role === 'fisher'
          ? 'ngu_ong'
          : npc.id === 'npc_thon_truong'
            ? 'thon_truong'
            : npc.role === 'oracle'
              ? 'thien_co'
              : npc.role === 'merchant'
                ? 'to_mi_nuong'
                : npc.role === 'sect_envoy'
                  ? 'su_gia'
                  : isFemaleNpc
                    ? 'dao_quang'
                    : 'lang_phong';

  const activeStory = STORY_CHAPTERS.find((c) => !self.claimedStoryChapters.includes(c.chapter)) ?? null;
  const activeStoryProg = activeStory ? evalStoryChapterProgress(self, activeStory.chapter) : null;
  const matchingDialogue =
    activeStory?.dialogues.find((d) => d.speakerRole === npcSpeakerRole) ??
    (activeStory && activeStory.targetMapId === self.mapId ? activeStory.dialogues[0] : null);

  const localKyNgo =
    KY_NGO_CHRONICLES.find((k) => !self.claimedStoryChapters.includes(k.id) && k.targetMapId === self.mapId) ?? null;
  const localKyNgoProg = localKyNgo ? evalKyNgoProgress(self, localKyNgo.id) : null;

  return (
    <>
      <div className="modal-header">
        <div className="modal-title">
          {npc.name} <span style={{ fontSize: 12, color: '#94a3b8' }}>· {npc.title}</span>
        </div>
        <button className="xk-btn xk-btn-danger" style={{ padding: '4px 8px' }} onClick={onClose}>
          ✕
        </button>
      </div>
      <div className="modal-body" style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
        <div style={{ position: 'relative', width: 124, height: 132, flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-start' }}>
          <div style={{ position: 'relative', width: 98, height: 98, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <canvas
              ref={portraitCanvasRef}
              width={86}
              height={86}
              style={{
                borderRadius: '50%',
                boxShadow: '0 4px 14px rgba(0,0,0,0.8)',
                imageRendering: 'pixelated',
              }}
            />
            <img
              src="/assets/tvk/hud3_medallion.png"
              alt=""
              style={{ position: 'absolute', inset: 0, width: 98, height: 98, pointerEvents: 'none', imageRendering: 'pixelated' }}
            />
          </div>
          <div
            style={{
              position: 'absolute',
              bottom: 0,
              width: 124,
              height: 30,
              background: "url('/assets/tvk/dlg_nameplate_red.png') center / 100% 100% no-repeat",
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 10.5,
              fontWeight: 800,
              color: '#fef08a',
              textShadow: '0 1px 3px #000',
            }}
          >
            {npc.name}
          </div>
        </div>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 11 }}>
          <p style={{ fontSize: 13.2, color: '#e2e8f0', lineHeight: 1.6, margin: 0 }}>{npc.dialogue}</p>

          {/* Live Thanh Vân Ký Main Story Chapter Dialogue & Direct Task / Claim CTA */}
          {activeStory && activeStoryProg && matchingDialogue && (
            <div
              className="xk-panel"
              style={{
                padding: '9px 12px',
                borderColor: activeStoryProg.done ? '#4ade80' : '#facc15',
                background: 'rgba(13, 22, 38, 0.92)',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11.5 }}>
                <span style={{ fontWeight: 800, color: '#fde047' }}>
                  [Chính Tuyến {activeStory.chapter}/{STORY_CHAPTERS.length}] {activeStory.title}
                </span>
                <span style={{ fontWeight: 800, color: activeStoryProg.done ? '#4ade80' : '#38bdf8' }}>
                  {activeStoryProg.current}/{activeStoryProg.target} {activeStoryProg.done ? '✓' : ''}
                </span>
              </div>
              <div style={{ fontSize: 12, color: '#fef9c3', fontStyle: 'italic', lineHeight: 1.45 }}>
                “{matchingDialogue.text}”
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 11, color: '#cbd5e1' }}>
                  Mục tiêu: <b>{activeStory.objectiveLabel}</b>
                </span>
                <div style={{ display: 'flex', gap: 6 }}>
                  {activeStoryProg.done && onClaimStoryChapter ? (
                    <button
                      className="xk-btn xk-btn-gold"
                      style={{ padding: '4px 10px', fontSize: 11.5 }}
                      onClick={() => onClaimStoryChapter(activeStory.chapter)}
                    >
                      Nhận Thưởng Chương (+{activeStory.rewardStone} LT · [{activeStory.unlockTitle}])
                    </button>
                  ) : onNavigateStory ? (
                    <button
                      className="xk-btn xk-btn-jade"
                      style={{ padding: '4px 10px', fontSize: 11.5 }}
                      onClick={() => {
                        onNavigateStory(activeStory.chapter, activeStory.targetMapId, activeStoryProg.nextAction ?? activeStory.actionType);
                        onClose();
                      }}
                    >
                      Thực Hiện Ngay
                    </button>
                  ) : null}
                  <button className="xk-btn" style={{ padding: '4px 9px', fontSize: 11 }} onClick={onOpenStory}>
                    Đọc Tiểu Thuyết [L]
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Local Thiên Cơ Kỳ Ngộ Secret Clue / Instant Claim */}
          {localKyNgo && localKyNgoProg && (
            <div
              className="xk-panel"
              style={{
                padding: '8px 11px',
                borderColor: localKyNgoProg.done ? '#4ade80' : 'rgba(94, 234, 212, 0.45)',
                background: 'rgba(9, 24, 30, 0.88)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <div style={{ fontSize: 11.2, color: '#ccfbf1' }}>
                <b style={{ color: '#5eead4' }}>[{localKyNgo.title}]</b>: {localKyNgo.clueLabel} ({localKyNgoProg.current}/{localKyNgoProg.target})
              </div>
              {localKyNgoProg.done && onClaimStoryChapter && (
                <button
                  className="xk-btn xk-btn-gold"
                  style={{ padding: '4px 9px', fontSize: 11, whiteSpace: 'nowrap' }}
                  onClick={() => onClaimStoryChapter(localKyNgo.id)}
                >
                  Lĩnh Ngộ Kỳ Ngộ!
                </button>
              )}
            </div>
          )}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {(npc.role === 'oracle' || npc.role === 'weapon_master' || npc.role === 'sect_envoy') && (
            <button className="xk-btn xk-btn-gold" onClick={onOpenStory}>
              Xem Cốt Truyện Chính Tuyến [L]
            </button>
          )}
          {npc.role === 'weapon_master' && (
            <button className="xk-btn xk-btn-gold" onClick={onOpenStarterWeapon}>
              Chọn Binh Khí Tân Thủ (60FPS Preview)
            </button>
          )}
          {(npc.role === 'sect_envoy' || npc.role === 'instructor' || npc.role === 'weapon_master') && (
            <button className="xk-btn xk-btn-jade" onClick={onOpenSkills}>
              Mở Thập Đại Binh Khí (Chính – Ma)
            </button>
          )}
          {npc.role === 'oracle' && (
            <button className="xk-btn xk-btn-gold" onClick={onOpenInventory}>
              Mở Giao Diện Đột Phá / Độ Kiếp
            </button>
          )}
          {npc.role === 'arena' && (
            <>
              <button className="xk-btn xk-btn-gold" onClick={onOpenTienKhu}>
                Vào Tiên Khư Cổ Điện (15 Tầng)
              </button>
              <button className="xk-btn xk-btn-jade" onClick={onOpenWorldMap}>
                Mở Bản Đồ Truyền Tống (24 Vùng)
              </button>
            </>
          )}
          {npc.role === 'merchant' && (
            <>
              <button className="xk-btn xk-btn-gold" onClick={onOpenShop}>
                Mở Vạn Bảo Các [P]
              </button>
              <button className="xk-btn xk-btn-jade" onClick={onOpenAuction}>
                Mở Hoán Bảo Đài Đấu Giá [G]
              </button>
            </>
          )}
          {npc.role === 'talisman_shop' && (
            <button
              className="xk-btn xk-btn-gold"
              onClick={() => {
                onRestockShop();
                onClose();
              }}
            >
              Mua Bộ Phù Lục (65 Linh Thạch)
            </button>
          )}
          {npc.role === 'fisher' && (
            <button
              className="xk-btn xk-btn-jade"
              onClick={() => {
                onFishCast();
                onClose();
              }}
            >
              Buông Cần Câu Cá Ngay!
            </button>
          )}
            <button className="xk-btn" onClick={onClose}>
              Cáo từ
            </button>
          </div>
        </div>
      </div>
    </>
  );
};
