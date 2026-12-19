import React, { useState } from 'react';
import type {
  AuctionListing,
  FriendSummary,
  InventoryItem,
  MailEntry,
  PlayerSnapshot,
} from '../../../shared/types.js';
import {
  DAILY_REWARDS,
  ENCYCLOPEDIA_SECTIONS,
  MILESTONE_REWARDS,
  SOUL_SEALS,
  TIEN_KHU_FLOORS,
} from '../../../shared/systems.js';
import { RARITY_META } from '../../../shared/items.js';
import { formatRealmLabel } from '../../../shared/realms.js';
import { MAP_DEFS } from '../../../shared/maps.js';
import { getSect } from '../../../shared/sects.js';
import {
  getPixelIconUrl,
  getRealmOrbIconUrl,
  getTienKhuGuardianIconUrl,
} from '../engine/pixelArtAtlas.js';
import { subscribeAuthenticSheets } from '../engine/authenticSheetAtlas.js';
import type { ActiveModal } from './GameModals.js';

interface ExtraModalsProps {
  modal: ActiveModal;
  self: PlayerSnapshot;
  inventory: InventoryItem[];
  auctionListings: AuctionListing[];
  mails: MailEntry[];
  friends: FriendSummary[];
  onClose: () => void;
  onSoulUpgrade: (sealId: string) => void;
  onTienKhuChallenge: (floor: number) => void;
  onClaimDaily: (day: number) => void;
  onClaimMilestone: (milestoneId: string) => void;
  onClaimOffline: () => void;
  onAuctionRefresh: () => void;
  onAuctionPost: (uid: string, price: number) => void;
  onAuctionBuy: (listingId: string) => void;
  onMailRefresh: () => void;
  onMailClaim: (mailId: string) => void;
  onMailClaimAll: () => void;
  onFriendAction: (action: 'query' | 'add' | 'remove', targetId?: string) => void;
  onPartyJoin: () => void;
}

export const ExtraModals: React.FC<ExtraModalsProps> = ({
  modal,
  self,
  inventory,
  auctionListings,
  mails,
  friends,
  onClose,
  onSoulUpgrade,
  onTienKhuChallenge,
  onClaimDaily,
  onClaimMilestone,
  onClaimOffline,
  onAuctionRefresh,
  onAuctionPost,
  onAuctionBuy,
  onMailRefresh,
  onMailClaim,
  onMailClaimAll,
  onFriendAction,
  onPartyJoin,
}) => {
  const [auctionTab, setAuctionTab] = useState<'market' | 'sell'>('market');
  const [auctionSearch, setAuctionSearch] = useState('');
  const [sellPrices, setSellPrices] = useState<Record<string, number>>({});
  const [dealsTab, setDealsTab] = useState<'daily' | 'milestone'>('daily');
  const [wikiSectionId, setWikiSectionId] = useState(ENCYCLOPEDIA_SECTIONS[0].id);
  const [wikiSearch, setWikiSearch] = useState('');
  const [, setSheetTick] = useState(0);
  React.useEffect(() => subscribeAuthenticSheets(() => setSheetTick((v) => v + 1)), []);

  if (!modal) return null;

  /* ==================== HOÁN BẢO ĐÀI [G] (AUCTION HOUSE) ==================== */
  if (modal.kind === 'auction') {
    const filteredMarket = auctionListings.filter((l) =>
      auctionSearch.trim() ? l.item.name.toLowerCase().includes(auctionSearch.trim().toLowerCase()) : true
    );
    const sellableEquip = inventory.filter((i) => i.kind === 'equipment');

    return (
      <div className="modal-overlay" onClick={onClose}>
        <div className="xk-panel modal-box" style={{ width: 900 }} onClick={(e) => e.stopPropagation()}>
          <div className="modal-header">
            <div className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <img src={getPixelIconUrl('sys_auction')} alt="" style={{ width: 18, height: 18, imageRendering: 'pixelated' }} />
              Hoán Bảo Đài [G] — Chợ Giao Dịch Đạo Hữu (Realtime SQLite)
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 12, color: '#5eead4', fontWeight: 800 }}>{self.linhThach} Linh Thạch</span>
              <button className="xk-btn xk-btn-danger" style={{ padding: '4px 8px' }} onClick={onClose}>✕</button>
            </div>
          </div>

          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <div style={{ display: 'flex', gap: 6 }}>
                <button className={`xk-btn ${auctionTab === 'market' ? 'xk-btn-gold' : ''}`} onClick={() => setAuctionTab('market')}>
                  Sàn Đấu Giá ({auctionListings.length})
                </button>
                <button className={`xk-btn ${auctionTab === 'sell' ? 'xk-btn-gold' : ''}`} onClick={() => setAuctionTab('sell')}>
                  Niêm Yết Trang Bị ({sellableEquip.length})
                </button>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                {auctionTab === 'market' && (
                  <input
                    className="xk-input"
                    style={{ width: 200, padding: '4px 9px', fontSize: 11.5 }}
                    value={auctionSearch}
                    onChange={(e) => setAuctionSearch(e.target.value)}
                    placeholder="Tìm bảo vật..."
                  />
                )}
                <button className="xk-btn" style={{ padding: '4px 10px', fontSize: 11.5 }} onClick={onAuctionRefresh}>
                  ↻ Làm mới
                </button>
              </div>
            </div>

            {auctionTab === 'market' ? (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, maxHeight: 420, overflowY: 'auto' }}>
                {filteredMarket.length === 0 ? (
                  <div style={{ color: '#94a3b8', fontSize: 12.5, padding: 14 }}>Hiện chưa có bảo vật phù hợp.</div>
                ) : (
                  filteredMarket.map((l) => {
                    const rMeta = RARITY_META[l.item.rarity];
                    const isMine = l.sellerId === self.id;
                    return (
                      <div key={l.id} className="xk-panel" style={{ padding: 11, borderColor: `${rMeta.color}88`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                        <div>
                          <div style={{ fontWeight: 800, fontSize: 13, color: rMeta.color }}>
                            {l.item.name} {l.item.enhanceLevel ? `+${l.item.enhanceLevel}` : ''}
                          </div>
                          <div style={{ fontSize: 10.5, color: '#94a3b8', marginTop: 2 }}>
                            {rMeta.label} · LC <b style={{ color: '#4ade80' }}>{l.item.powerScore}</b> · Người bán: <b style={{ color: '#e2e8f0' }}>{l.sellerName}</b>
                          </div>
                          {l.item.stats && (
                            <div style={{ fontSize: 10.5, color: '#86efac', marginTop: 3 }}>
                              {l.item.stats.atk ? `+${l.item.stats.atk} Công ` : ''}
                              {l.item.stats.hp ? `+${l.item.stats.hp} HP ` : ''}
                              {l.item.stats.def ? `+${l.item.stats.def} Thủ ` : ''}
                              {l.item.stats.mp ? `+${l.item.stats.mp} MP ` : ''}
                              {l.item.stats.crit ? `+${Math.round(l.item.stats.crit * 100)}% CM` : ''}
                            </div>
                          )}
                        </div>
                        <button
                          className={`xk-btn ${isMine ? '' : 'xk-btn-gold'}`}
                          style={{ whiteSpace: 'nowrap' }}
                          onClick={() => onAuctionBuy(l.id)}
                        >
                          {isMine ? 'Thu Hồi' : `Mua (${l.price} LT)`}
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7, maxHeight: 420, overflowY: 'auto' }}>
                <div style={{ fontSize: 11.5, color: '#94a3b8' }}>
                  Tiền bán trang bị (trừ 5% phí sàn) sẽ được Hoán Bảo Đài gửi tự động vào <b>Hòm Thư</b> của đạo hữu!
                </div>
                {sellableEquip.length === 0 ? (
                  <div style={{ color: '#94a3b8', fontSize: 12.5, padding: 12 }}>Không có trang bị nhàn rỗi trong Hành Trang để niêm yết.</div>
                ) : (
                  sellableEquip.map((it) => {
                    const suggested = Math.max(40, Math.round(it.powerScore * 0.55));
                    const curPrice = sellPrices[it.uid] ?? suggested;
                    return (
                      <div key={it.uid} className="xk-panel" style={{ padding: '9px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                        <div>
                          <div style={{ fontWeight: 800, fontSize: 13, color: RARITY_META[it.rarity].color }}>
                            {it.name} {it.enhanceLevel ? `+${it.enhanceLevel}` : ''}
                          </div>
                          <div style={{ fontSize: 11, color: '#94a3b8' }}>
                            {RARITY_META[it.rarity].label} · Lực Chiến {it.powerScore}
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <input
                            type="number"
                            min={10}
                            max={99999}
                            className="xk-input"
                            style={{ width: 92, padding: '4px 7px', fontSize: 12 }}
                            value={curPrice}
                            onChange={(e) => setSellPrices((p) => ({ ...p, [it.uid]: Number(e.target.value) || 10 }))}
                          />
                          <button className="xk-btn xk-btn-jade" onClick={() => onAuctionPost(it.uid, curPrice)}>
                            Niêm Yết
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  /* ==================== HÒM THƯ (MAILBOX) ==================== */
  if (modal.kind === 'mail') {
    const unclaimedCount = mails.filter((m) => !m.claimed).length;
    return (
      <div className="modal-overlay" onClick={onClose}>
        <div className="xk-panel modal-box" style={{ width: 820 }} onClick={(e) => e.stopPropagation()}>
          <div className="modal-header">
            <div className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <img src="/assets/tvk/mail_seal_icon.png" alt="" style={{ width: 18, height: 18, imageRendering: 'pixelated' }} />
              Hòm Thư Thanh Vân ({unclaimedCount} thư chưa nhận quà)
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button className="xk-btn xk-btn-gold" style={{ padding: '4px 10px', fontSize: 11.5 }} disabled={unclaimedCount === 0} onClick={onMailClaimAll}>
                Nhận Tất Cả ({unclaimedCount})
              </button>
              <button className="xk-btn" style={{ padding: '4px 9px', fontSize: 11.5 }} onClick={onMailRefresh}>Làm mới</button>
              <button className="xk-btn xk-btn-danger" style={{ padding: '4px 8px' }} onClick={onClose}>✕</button>
            </div>
          </div>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 460, overflowY: 'auto' }}>
            {mails.length === 0 ? (
              <div style={{ color: '#94a3b8', fontSize: 12.5, padding: 14 }}>Hòm thư đang trống.</div>
            ) : (
              mails.map((m) => (
                <div
                  key={m.id}
                  className="xk-panel"
                  style={{
                    padding: '10px 13px',
                    borderColor: m.claimed ? 'rgba(148,163,184,0.22)' : '#e6c278',
                    opacity: m.claimed ? 0.72 : 1,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                    <img src="/assets/tvk/mail_seal_icon.png" alt="" style={{ width: 38, height: 38, imageRendering: 'pixelated', opacity: m.claimed ? 0.55 : 1, flexShrink: 0 }} />
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 13.5, color: m.claimed ? '#94a3b8' : '#fde68a' }}>
                        {m.claimed ? '✓ ' : ''}{m.title}
                      </div>
                      <div style={{ fontSize: 10.5, color: '#38bdf8', marginTop: 1 }}>Người gửi: {m.sender}</div>
                      <div style={{ fontSize: 11.5, color: '#cbd5e1', marginTop: 4, lineHeight: 1.4 }}>{m.body}</div>
                      <div style={{ fontSize: 11, color: '#5eead4', marginTop: 5, fontWeight: 700 }}>
                        Đính kèm:
                        {m.stone > 0 ? ` +${m.stone} LT` : ''}
                        {m.tuVi > 0 ? ` · +${m.tuVi} Tu Vi` : ''}
                        {m.linhKhoang > 0 ? ` · +${m.linhKhoang} Khoáng` : ''}
                        {m.honKhi > 0 ? ` · +${m.honKhi} Hồn Khí` : ''}
                      </div>
                    </div>
                  </div>
                  <button
                    className={`xk-btn ${m.claimed ? '' : 'xk-btn-gold'}`}
                    disabled={m.claimed}
                    onClick={() => onMailClaim(m.id)}
                  >
                    {m.claimed ? 'Đã Nhận' : 'Nhận Quà'}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    );
  }

  /* ==================== HẢO HỮU (FRIENDS LIST) ==================== */
  if (modal.kind === 'friends') {
    const myFriends = friends.filter((f) => f.isFriend);
    return (
      <div className="modal-overlay" onClick={onClose}>
        <div className="xk-panel modal-box" style={{ width: 820 }} onClick={(e) => e.stopPropagation()}>
          <div className="modal-header">
            <div className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <img src={getPixelIconUrl('sys_party')} alt="" style={{ width: 18, height: 18, imageRendering: 'pixelated' }} />
              Hảo Hữu & Đạo Hữu Toàn Giới ({myFriends.length} hảo hữu)
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button className="xk-btn" style={{ padding: '4px 10px', fontSize: 11.5 }} onClick={() => onFriendAction('query')}>Làm mới</button>
              <button className="xk-btn xk-btn-danger" style={{ padding: '4px 8px' }} onClick={onClose}>✕</button>
            </div>
          </div>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 460, overflowY: 'auto' }}>
            {friends.length === 0 ? (
              <div style={{ color: '#94a3b8', fontSize: 12.5, padding: 14 }}>
                Chưa có đạo hữu khác trong cơ sở dữ liệu — thử mở thêm tab thứ 2 và tạo nhân vật để kết giao nhé!
              </div>
            ) : (
              friends.map((f, fIdx) => {
                const sec = getSect(f.sectId);
                const avatarSrc = f.sectId === 'phien' || f.sectId === 'cung' || f.sectId === 'doc_cham' || fIdx % 2 === 1
                  ? '/assets/tvk/heroine_avatar.png'
                  : '/assets/tvk/male_avatar.png';
                return (
                  <div
                    key={f.id}
                    className="xk-panel"
                    style={{
                      padding: '9px 12px',
                      borderColor: f.isFriend ? '#2dd4bf' : 'rgba(184,142,76,0.28)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ position: 'relative', width: 38, height: 38, flexShrink: 0 }}>
                        <img src={avatarSrc} alt={f.name} style={{ width: 34, height: 34, margin: 2, borderRadius: '50%', objectFit: 'cover' }} />
                        <img
                          src={f.faction === 'ma' ? '/assets/tvk/chat_avatar_frame_gold.png' : '/assets/tvk/chat_avatar_frame_jade.png'}
                          alt=""
                          style={{ position: 'absolute', inset: 0, width: 38, height: 38, pointerEvents: 'none', imageRendering: 'pixelated' }}
                        />
                      </div>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                          <span style={{ width: 8, height: 8, borderRadius: '50%', background: f.online ? '#4ade80' : '#64748b' }} />
                          <span style={{ fontWeight: 800, fontSize: 13, color: f.faction === 'ma' ? '#fca5a5' : '#fde68a' }}>{f.name}</span>
                          <span className={f.faction === 'ma' ? 'tag-ma' : 'tag-chinh'}>{sec.name}</span>
                          {f.isFriend && <span style={{ fontSize: 10, color: '#2dd4bf', fontWeight: 800 }}>[Hảo hữu]</span>}
                        </div>
                        <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>
                          {formatRealmLabel(f.realmIndex, f.realmSubStage)} · LC <b style={{ color: '#4ade80' }}>{f.combatPower}</b> · {MAP_DEFS[f.mapId]?.shortName ?? 'Thanh Vân Thành'} ({f.online ? 'Đang trực tuyến' : 'Ngoại tuyến'})
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      {f.online && (
                        <button className="xk-btn xk-btn-gold" style={{ padding: '4px 9px', fontSize: 11 }} onClick={onPartyJoin}>
                          Vào Tổ Đội
                        </button>
                      )}
                      <button
                        className={`xk-btn ${f.isFriend ? 'xk-btn-danger' : 'xk-btn-jade'}`}
                        style={{ padding: '4px 10px', fontSize: 11 }}
                        onClick={() => onFriendAction(f.isFriend ? 'remove' : 'add', f.id)}
                      >
                        {f.isFriend ? 'Xóa bạn' : '+ Kết giao'}
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    );
  }

  /* ==================== BÁCH KHOA TOÀN THƯ ==================== */
  if (modal.kind === 'wiki') {
    const activeSec = ENCYCLOPEDIA_SECTIONS.find((s) => s.id === wikiSectionId) ?? ENCYCLOPEDIA_SECTIONS[0];
    const query = wikiSearch.trim().toLowerCase();
    const visibleEntries = query
      ? ENCYCLOPEDIA_SECTIONS.flatMap((s) =>
          s.entries
            .filter((e) => e.heading.toLowerCase().includes(query) || e.body.toLowerCase().includes(query))
            .map((e) => ({ ...e, secTitle: s.title, accent: s.accent }))
        )
      : activeSec.entries.map((e) => ({ ...e, secTitle: activeSec.title, accent: activeSec.accent }));

    return (
      <div className="modal-overlay" onClick={onClose}>
        <div className="xk-panel modal-box" style={{ width: 880 }} onClick={(e) => e.stopPropagation()}>
          <div className="modal-header">
            <div className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <img src={getPixelIconUrl('sys_wiki')} alt="" style={{ width: 18, height: 18, imageRendering: 'pixelated' }} />
              Bách Khoa Toàn Thư Thanh Vân Ký
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                className="xk-input"
                style={{ width: 210, padding: '4px 9px', fontSize: 11.5 }}
                value={wikiSearch}
                onChange={(e) => setWikiSearch(e.target.value)}
                placeholder="Tra cứu cảnh giới, phái, pháp bảo..."
              />
              <button className="xk-btn xk-btn-danger" style={{ padding: '4px 8px' }} onClick={onClose}>✕</button>
            </div>
          </div>
          <div className="modal-body" style={{ display: 'grid', gridTemplateColumns: '230px 1fr', gap: 12 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {ENCYCLOPEDIA_SECTIONS.map((sec) => (
                <button
                  key={sec.id}
                  className={`xk-btn ${!query && wikiSectionId === sec.id ? 'xk-btn-gold' : ''}`}
                  style={{ flexDirection: 'column', alignItems: 'flex-start', padding: '9px 10px', gap: 2 }}
                  onClick={() => { setWikiSearch(''); setWikiSectionId(sec.id); }}
                >
                  <span style={{ fontWeight: 800, fontSize: 12, color: sec.accent }}>{sec.title}</span>
                  <span style={{ fontSize: 10, color: '#94a3b8' }}>{sec.subtitle}</span>
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 420, overflowY: 'auto' }}>
              <div className="xk-panel" style={{ padding: 9, display: 'flex', flexDirection: 'column', gap: 7 }}>
                <img
                  src="/assets/tvk/continent_map.webp"
                  alt="Bản Đồ Đại Lục Thanh Vân"
                  style={{ width: '100%', height: 96, objectFit: 'cover', borderRadius: 4, border: '1px solid rgba(236,201,126,0.45)' }}
                />
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4, flexWrap: 'wrap' }}>
                  {Array.from({ length: 13 }).map((_, rIdx) => (
                    <img
                      key={rIdx}
                      src={getRealmOrbIconUrl(rIdx)}
                      alt=""
                      title={`Cảnh Giới Bậc ${rIdx + 1}: ${formatRealmLabel(rIdx, 0)}`}
                      style={{
                        width: 26,
                        height: 26,
                        imageRendering: 'pixelated',
                        opacity: self.realmIndex >= rIdx ? 1 : 0.45,
                        border: self.realmIndex === rIdx ? '1.5px solid #fde047' : '1px solid rgba(148,163,184,0.2)',
                        borderRadius: 4,
                        padding: 1,
                      }}
                    />
                  ))}
                </div>
              </div>
              {visibleEntries.map((en) => (
                <div key={en.heading} className="xk-panel" style={{ padding: 12, borderColor: `${en.accent}66` }}>
                  <div style={{ fontWeight: 800, fontSize: 13.5, color: en.accent }}>{en.heading}</div>
                  <div style={{ fontSize: 12, color: '#e2e8f0', marginTop: 5, lineHeight: 1.55 }}>{en.body}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ==================== TỤ HỒN — TỨ LINH HỒN ẤN ==================== */
  if (modal.kind === 'tuhon') {
    return (
      <div className="modal-overlay" onClick={onClose}>
        <div className="xk-panel modal-box" style={{ width: 860 }} onClick={(e) => e.stopPropagation()}>
          <div className="modal-header">
            <div className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <img src={getPixelIconUrl('hud_tuhon')} alt="" style={{ width: 18, height: 18, imageRendering: 'pixelated' }} />
              Tụ Hồn · Tứ Linh Hồn Ấn (Chỉ Số Vĩnh Viễn)
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 12, color: '#c084fc', fontWeight: 800 }}>Hồn Khí: {self.honKhi}</span>
              <span style={{ fontSize: 12, color: '#5eead4', fontWeight: 800 }}>{self.linhThach} LT</span>
              <button className="xk-btn xk-btn-danger" style={{ padding: '4px 8px' }} onClick={onClose}>✕</button>
            </div>
          </div>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="xk-panel" style={{ padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 14, background: 'linear-gradient(90deg, rgba(88,28,135,0.35), rgba(15,23,42,0.92))' }}>
              <img
                src={self.honKhi >= 20 ? '/assets/tvk/stage_tuhon_chest_open.png' : '/assets/tvk/stage_tuhon_chest_closed.png'}
                alt="Tụ Hồn Bảo Rương"
                style={{ width: 76, height: 76, imageRendering: 'pixelated', flexShrink: 0 }}
              />
              <div style={{ fontSize: 12, color: '#cbd5e1', lineHeight: 1.5, flex: 1 }}>
                <div style={{ fontWeight: 800, fontSize: 14, color: '#fde68a', marginBottom: 3 }}>Linh Đàn Tụ Hồn Tứ Linh</div>
                Săn yêu thú, đánh Boss hoặc leo tháp <b>Tiên Khư</b> để thu thập <b>Hồn Khí</b> mở bảo rương & bồi dưỡng 4 Hồn Ấn Tứ Linh, cộng thẳng Công / HP / Thủ / Chí Mạng vĩnh viễn!
              </div>
              <img
                src="/assets/tvk/fox_splash.png"
                alt="Cửu Vĩ Hồ Linh"
                style={{ width: 96, height: 72, objectFit: 'contain', imageRendering: 'pixelated', flexShrink: 0 }}
              />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {SOUL_SEALS.map((seal) => {
                const lv = self.soulSeals[seal.id] ?? 0;
                const costHon = seal.baseCost + lv * 22;
                const costStone = 20 + lv * 15;
                const sealPortrait =
                  seal.id === 'thanh_long'
                    ? '/assets/tvk/boss_thanh_long_head.png'
                    : seal.id === 'bach_ho'
                      ? '/assets/tvk/pet96_u_minh_ho.png'
                      : seal.id === 'chu_tuoc'
                        ? '/assets/tvk/pet96_hoa_phuong.png'
                        : '/assets/tvk/boss_san_ho_linh_quy.png';
                return (
                  <div key={seal.id} className="xk-panel" style={{ padding: 13, borderColor: `${seal.color}88`, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 8 }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <img src={sealPortrait} alt={seal.name} style={{ width: 44, height: 44, objectFit: 'contain', imageRendering: 'pixelated', flexShrink: 0 }} />
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontWeight: 800, fontSize: 15, color: seal.color }}>{seal.name}</span>
                            <span style={{ fontSize: 11.5, color: '#fde047', fontWeight: 800 }}>Tầng {lv}/20</span>
                          </div>
                          <div style={{ fontSize: 10.5, color: '#94a3b8' }}>{seal.title}</div>
                        </div>
                      </div>
                      <p style={{ fontSize: 11.5, color: '#cbd5e1', margin: '6px 0' }}>{seal.desc}</p>
                      <div style={{ fontSize: 11.5, color: '#86efac' }}>
                        Hiện tại: <b>+{seal.atkPerLv * lv} Công · +{seal.hpPerLv * lv} HP · +{seal.defPerLv * lv} Thủ · +{Math.round(seal.critPerLv * lv * 1000) / 10}% CM</b>
                      </div>
                      <div style={{ fontSize: 10.5, color: '#38bdf8', marginTop: 2 }}>
                        Mỗi tầng tăng: +{seal.atkPerLv} Công, +{seal.hpPerLv} HP, +{seal.defPerLv} Thủ, +{(seal.critPerLv * 100).toFixed(1)}% CM
                      </div>
                    </div>
                    <button
                      className="xk-btn xk-btn-gold"
                      disabled={lv >= 20}
                      onClick={() => onSoulUpgrade(seal.id)}
                    >
                      {lv >= 20 ? 'Đạt Tối Đa 20/20' : `Tụ Hồn Tầng ${lv + 1} (${costHon} Hồn Khí · ${costStone} LT)`}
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

  /* ==================== TIÊN KHƯ — THÍ LUYỆN LEO THÁP (15 TẦNG) ==================== */
  if (modal.kind === 'tienkhu') {
    return (
      <div className="modal-overlay" onClick={onClose}>
        <div className="xk-panel modal-box" style={{ width: 880 }} onClick={(e) => e.stopPropagation()}>
          <div className="modal-header">
            <div className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <img src={getPixelIconUrl('hud_tienkhu')} alt="" style={{ width: 18, height: 18, imageRendering: 'pixelated' }} />
              Tiên Khư · Thí Luyện Leo Tháp 15 Tầng
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 12, color: '#fde047', fontWeight: 800 }}>Lực Chiến: {self.combatPower} · Đã vượt: Tầng {self.tienKhuFloor}/15</span>
              <button className="xk-btn xk-btn-danger" style={{ padding: '4px 8px' }} onClick={onClose}>✕</button>
            </div>
          </div>
          <div className="modal-body" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, maxHeight: 470, overflowY: 'auto' }}>
            {TIEN_KHU_FLOORS.map((fl) => {
              const cleared = fl.floor <= self.tienKhuFloor;
              const unlocked = fl.floor <= self.tienKhuFloor + 1;
              const strongEnough = self.combatPower >= fl.reqPower;
              return (
                <div
                  key={fl.floor}
                  className="xk-panel"
                  style={{
                    padding: '10px 12px',
                    borderColor: cleared ? '#4ade80' : unlocked ? '#f59e0b' : 'rgba(148,163,184,0.2)',
                    opacity: unlocked ? 1 : 0.55,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <img
                      src={getTienKhuGuardianIconUrl(fl.floor)}
                      alt={fl.guardianName}
                      style={{ width: 40, height: 40, objectFit: 'contain', imageRendering: 'pixelated', flexShrink: 0 }}
                    />
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 13, color: cleared ? '#4ade80' : '#fde68a' }}>
                        Tầng {fl.floor} · {fl.guardianName}
                      </div>
                    <div style={{ fontSize: 10.5, color: strongEnough ? '#86efac' : '#fca5a5', marginTop: 2 }}>
                      {fl.realmLabel} · Đề cử LC {fl.reqPower}
                    </div>
                      <div style={{ fontSize: 10.5, color: '#5eead4', marginTop: 3 }}>
                        +{fl.rewardTuVi} Tu Vi · +{fl.rewardStone} LT · +{fl.rewardHonKhi} Hồn · +{fl.rewardOre} Khoáng
                      </div>
                    </div>
                  </div>
                  <button
                    className={`xk-btn ${cleared ? 'xk-btn-jade' : unlocked ? 'xk-btn-gold' : ''}`}
                    disabled={!unlocked}
                    onClick={() => {
                      onTienKhuChallenge(fl.floor);
                      onClose();
                    }}
                  >
                    {cleared ? 'Đánh Lại' : unlocked ? 'Vào Ngục' : 'Khóa'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  /* ==================== ƯU ĐÃI — ĐIỂM DANH 7 NGÀY & MỐC ==================== */
  if (modal.kind === 'deals') {
    return (
      <div className="modal-overlay" onClick={onClose}>
        <div className="xk-panel modal-box" style={{ width: 860 }} onClick={(e) => e.stopPropagation()}>
          <div className="modal-header">
            <div className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <img src={getPixelIconUrl('hud_uudai')} alt="" style={{ width: 18, height: 18, imageRendering: 'pixelated' }} />
              Ưu Đãi Tân Thủ · Điểm Danh 7 Ngày & Phúc Lợi Mốc
            </div>
            <button className="xk-btn xk-btn-danger" style={{ padding: '4px 8px' }} onClick={onClose}>✕</button>
          </div>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
            {/* Authentic Thanh Vân Ký Open Beta & Bảo Các Cloud Plaque Banner */}
            <div
              style={{
                position: 'relative',
                height: 116,
                borderRadius: 6,
                overflow: 'hidden',
                border: '1.5px solid #ecc97e',
                background: "linear-gradient(90deg, rgba(9,14,25,0.82) 0%, rgba(9,14,25,0.25) 55%, rgba(9,14,25,0.82) 100%), url('/assets/tvk/open_beta_2012_banner.webp') center / cover no-repeat",
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 16px',
              }}
            >
              <img src="/assets/tvk/bc_cloud_corner.png" alt="" style={{ position: 'absolute', top: 0, left: 0, width: 44, height: 44, opacity: 0.85, pointerEvents: 'none', imageRendering: 'pixelated' }} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4, zIndex: 1 }}>
                <div
                  style={{
                    width: 196,
                    height: 44,
                    background: "url('/assets/tvk/bc_title_plaque.png') center / 100% 100% no-repeat",
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: 'var(--font-serif)',
                    fontWeight: 800,
                    fontSize: 13.5,
                    color: '#fef08a',
                    textShadow: '0 1px 3px #000',
                  }}
                >
                  Phúc Lợi Bảo Các
                </div>
                <div style={{ fontSize: 11.5, color: '#e2e8f0', textShadow: '0 1px 4px #000' }}>
                  Điểm danh đủ 7 ngày nhận <b>Bảo Rương Tụ Hồn</b>, Linh Thạch, Hồn Khí & Khoáng Tinh!
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, zIndex: 1 }}>
                <img src="/assets/tvk/ico_bc_donate.png" alt="" title="Cống Hiến Bảo Các" style={{ width: 38, height: 38, imageRendering: 'pixelated' }} />
                <img src="/assets/tvk/ico_linh_quy_stash.png" alt="" title="Kho Linh Quy" style={{ width: 38, height: 38, imageRendering: 'pixelated' }} />
                <img src="/assets/tvk/ico_tinh_hoa_sat.png" alt="" title="Tinh Hoa Sát Khí" style={{ width: 38, height: 38, imageRendering: 'pixelated' }} />
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <button className={`xk-btn ${dealsTab === 'daily' ? 'xk-btn-gold' : ''}`} onClick={() => setDealsTab('daily')}>
                <img src="/assets/tvk/ico_bc_checkin.png" alt="" style={{ width: 18, height: 18, imageRendering: 'pixelated' }} />
                Điểm Danh 7 Ngày ({self.dailyClaimedDays.length}/7)
              </button>
              <button className={`xk-btn ${dealsTab === 'milestone' ? 'xk-btn-gold' : ''}`} onClick={() => setDealsTab('milestone')}>
                <img src="/assets/tvk/ico_bc_fund.png" alt="" style={{ width: 18, height: 18, imageRendering: 'pixelated' }} />
                Mốc Chiến Lực & Cảnh Giới ({self.claimedMilestones.length}/{MILESTONE_REWARDS.length})
              </button>
            </div>

            {dealsTab === 'daily' ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 9 }}>
                {DAILY_REWARDS.map((d) => {
                  const claimed = self.dailyClaimedDays.includes(d.day);
                  return (
                    <div
                      key={d.day}
                      className="xk-panel"
                      style={{
                        padding: 11,
                        gridColumn: d.day === 7 ? 'span 2' : undefined,
                        borderColor: claimed ? '#4ade80' : d.highlight ? '#facc15' : 'rgba(184,142,76,0.4)',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: 7,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <img
                          src={d.day === 7 ? '/assets/tvk/stage_tuhon_chest_open.png' : d.highlight ? '/assets/tvk/ico_bc_hot.png' : '/assets/tvk/ico_bc_checkin.png'}
                          alt=""
                          style={{ width: d.day === 7 ? 54 : 34, height: d.day === 7 ? 54 : 34, imageRendering: 'pixelated', flexShrink: 0 }}
                        />
                        <div>
                          <div style={{ fontWeight: 800, fontSize: 13, color: d.highlight ? '#fde047' : '#fde68a' }}>{d.title}</div>
                          <div style={{ fontSize: 11, color: '#cbd5e1', marginTop: 4, lineHeight: 1.45 }}>
                            +{d.stone} Linh Thạch · +{d.tuVi} Tu Vi<br />
                            +{d.honKhi} Hồn Khí · +{d.linhKhoang} Khoáng
                          </div>
                        </div>
                      </div>
                      <button
                        className={`xk-btn ${claimed ? '' : 'xk-btn-gold'}`}
                        disabled={claimed}
                        onClick={() => onClaimDaily(d.day)}
                      >
                        {claimed ? '✓ Đã Nhận' : 'Nhận Ngay'}
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {MILESTONE_REWARDS.map((ms) => {
                  const claimed = self.claimedMilestones.includes(ms.id);
                  const ok =
                    (ms.reqPower === undefined || self.combatPower >= ms.reqPower) &&
                    (ms.reqRealm === undefined || self.realmIndex >= ms.reqRealm) &&
                    (ms.reqFloor === undefined || self.tienKhuFloor >= ms.reqFloor);
                  return (
                    <div key={ms.id} className="xk-panel" style={{ padding: '10px 13px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: 13.5, color: '#fde68a' }}>{ms.title} — <span style={{ color: '#94a3b8', fontWeight: 600 }}>{ms.desc}</span></div>
                        <div style={{ fontSize: 11.5, color: '#5eead4', marginTop: 3 }}>
                          Thưởng: +{ms.stone} LT · +{ms.tuVi} Tu Vi · +{ms.skillPoints} ĐKN · +{ms.honKhi} Hồn Khí
                        </div>
                      </div>
                      <button
                        className={`xk-btn ${claimed ? '' : ok ? 'xk-btn-gold' : ''}`}
                        disabled={claimed || !ok}
                        onClick={() => onClaimMilestone(ms.id)}
                      >
                        {claimed ? '✓ Đã Nhận' : ok ? 'Nhận Thưởng' : 'Chưa Đạt'}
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
  }

  /* ==================== ỦY THÁC RỜI MẠNG (OFFLINE CULTIVATION) ==================== */
  if (modal.kind === 'offline') {
    const hasOffline = self.offlineEarnedTuVi > 0 || self.offlineEarnedStone > 0;
    return (
      <div className="modal-overlay" onClick={onClose}>
        <div className="xk-panel modal-box" style={{ width: 540 }} onClick={(e) => e.stopPropagation()}>
          <div className="modal-header">
            <div className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <img src="/assets/tvk/ico_uy_thac_lenh.png" alt="" style={{ width: 18, height: 18, imageRendering: 'pixelated' }} />
              Ủy Thác Rời Mạng — Tụ Linh Tự Động
            </div>
            <button className="xk-btn xk-btn-danger" style={{ padding: '4px 8px' }} onClick={onClose}>✕</button>
          </div>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12, textAlign: 'center', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 18 }}>
              <img src={getPixelIconUrl('ritual_meditate')} alt="Chu Thiên Tọa Thiền" style={{ width: 84, height: 84, imageRendering: 'pixelated', filter: 'drop-shadow(0 0 10px rgba(56,189,248,0.45))' }} />
              <img src={getRealmOrbIconUrl(self.realmIndex)} alt="Đạo Quả Cảnh Giới" style={{ width: 48, height: 48, imageRendering: 'pixelated' }} />
              <img src="/assets/tvk/ico_uy_thac_lenh.png" alt="Ủy Thác Lệnh" style={{ width: 46, height: 46, imageRendering: 'pixelated' }} />
              <img src={getPixelIconUrl(self.realmIndex >= 2 ? 'ritual_fire_core' : 'ritual_gold_core')} alt="Kim Đan Nội Đan" style={{ width: 78, height: 78, imageRendering: 'pixelated', filter: 'drop-shadow(0 0 10px rgba(250,204,21,0.45))' }} />
            </div>
            <div style={{ fontSize: 12.5, color: '#cbd5e1', lineHeight: 1.55 }}>
              Khi đạo hữu thoát game, nguyên thần vẫn tự động tọa thiền tụ linh theo cảnh giới <b>{formatRealmLabel(self.realmIndex, self.realmSubStage)}</b> (tối đa tích lũy 12 giờ).
            </div>
            <div className="xk-panel" style={{ padding: 14, borderColor: '#f59e0b' }}>
              {hasOffline ? (
                <>
                  <div style={{ fontSize: 12, color: '#94a3b8' }}>Thời gian tích lũy: <b style={{ color: '#fde68a' }}>{self.offlineMinutes} phút</b></div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: '#fde047', marginTop: 6 }}>
                    +{self.offlineEarnedTuVi} Tu Vi · +{self.offlineEarnedStone} Linh Thạch
                  </div>
                </>
              ) : (
                <div style={{ fontSize: 13, color: '#86efac' }}>
                  Đã nhận hết phần thưởng ngoại tuyến — có thể bấm <b>Tụ Linh Nhanh</b> mỗi 60 giây!
                </div>
              )}
            </div>
            <button className="xk-btn xk-btn-gold" style={{ padding: '10px 16px', fontSize: 13.5 }} onClick={onClaimOffline}>
              {hasOffline ? 'Thu Hoạch Ủy Thác Rời Mạng' : 'Vận Công Tụ Linh Nhanh'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
};
