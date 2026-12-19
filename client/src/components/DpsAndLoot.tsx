import React, { useEffect, useState } from 'react';
import type { InventoryItem, SectId } from '../../../shared/types.js';
import { RARITY_META } from '../../../shared/items.js';
import { subscribeAuthenticSheets } from '../engine/authenticSheetAtlas.js';
import { getPixelIconUrl } from '../engine/pixelArtAtlas.js';

export interface DpsSkillStat {
  skillName: string;
  total: number;
  hits: number;
  crits: number;
  maxHit: number;
}

export interface DpsState {
  startedAt: number;
  lastHitAt: number;
  targetName: string;
  total: number;
  bySkill: Record<string, DpsSkillStat>;
}

interface DpsAndLootProps {
  dps: DpsState;
  quickEquip: InventoryItem | null;
  activeSectId?: SectId;
  onResetDps: () => void;
  onQuickEquip: (uid: string) => void;
  onDismissQuickEquip: () => void;
}

const SECT_ICON_PREFIX: Record<SectId, string> = {
  kiem: 'kiem',
  dao: 'dao',
  truong: 'truong',
  quyen: 'quyen',
  cung: 'cung',
  phien: 'phien',
  but: 'but',
  huyet_liem: 'huyet',
  hon_phien: 'hon',
  doc_cham: 'doc',
};

export const DpsAndLoot: React.FC<DpsAndLootProps> = ({
  dps,
  quickEquip,
  activeSectId = 'kiem',
  onResetDps,
  onQuickEquip,
  onDismissQuickEquip,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [, setSheetTick] = useState(0);
  useEffect(() => subscribeAuthenticSheets(() => setSheetTick((v) => v + 1)), []);

  const elapsedSec = Math.max(1, (dps.lastHitAt - dps.startedAt) / 1000);
  const dpsRate = dps.total > 0 ? Math.round(dps.total / elapsedSec) : 0;
  const rows = Object.values(dps.bySkill).sort((a, b) => b.total - a.total).slice(0, 4);

  const formatNum = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1)}K` : String(n));

  return (
    <div className="hud-bottom-right">
      {dps.total > 0 && (
        <div className="xk-panel dps-card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 7 }}>
              <span style={{ fontWeight: 800, fontSize: 13.5, color: '#fde047' }}>{formatNum(dps.total)}</span>
              <span style={{ fontSize: 11.5, color: '#94a3b8', fontWeight: 700 }}>{dpsRate}/s</span>
            </div>
            <div style={{ display: 'flex', gap: 4 }}>
              <button className="xk-btn xk-btn-slate" style={{ padding: '2px 7px', fontSize: 10 }} onClick={onResetDps}>
                Làm mới
              </button>
              <button className="xk-btn" style={{ padding: '2px 6px', fontSize: 10 }} onClick={() => setCollapsed((c) => !c)}>
                {collapsed ? '▲' : '▼'}
              </button>
            </div>
          </div>

          {!collapsed && (
            <>
              <div style={{ fontSize: 10.5, color: '#94a3b8', marginTop: 3 }}>
                {Math.round(elapsedSec)}s · {dps.targetName}
              </div>
              {rows.map((r, idx) => {
                const share = Math.round((r.total / Math.max(1, dps.total)) * 100);
                const critPct = Math.round((r.crits / Math.max(1, r.hits)) * 100);
                const pfx = SECT_ICON_PREFIX[activeSectId] ?? 'kiem';
                const rowIconKey = idx === 0 ? `${pfx}_1` : idx === 1 ? `${pfx}_2` : idx === 2 ? `${pfx}_5` : `${pfx}_6`;
                return (
                  <div key={r.skillName} className="dps-row" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    <img
                      src={getPixelIconUrl(rowIconKey, idx === 0 ? '#38bdf8' : '#f59e0b', '#fef08a')}
                      alt={r.skillName}
                      style={{ width: 22, height: 22, imageRendering: 'pixelated', border: '1px solid #b88e4c', borderRadius: 3, flexShrink: 0 }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ fontWeight: 700, color: '#e2e8f0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {r.skillName}
                        </span>
                        <span style={{ color: '#fde68a', fontWeight: 800, flexShrink: 0 }}>
                          {formatNum(r.total)} <span style={{ color: '#94a3b8', fontWeight: 600 }}>{share}%</span>
                        </span>
                      </div>
                      <div style={{ fontSize: 9.5, color: '#94a3b8' }}>
                        {r.hits} đòn · CM {critPct}% · max {r.maxHit} · {Math.round(r.total / elapsedSec)}/s
                      </div>
                      <div className="dps-bar-bg">
                        <div className="dps-bar-fill" style={{ width: `${share}%` }} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </div>
      )}

      {quickEquip && (
        <div
          className="quick-equip-toast"
          style={{
            background: 'rgba(11, 16, 25, 0.84)',
            border: '1px solid rgba(74, 222, 128, 0.45)',
            borderRadius: 6,
            boxShadow: '0 6px 20px rgba(0,0,0,0.65)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ position: 'relative', width: 38, height: 38, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <img src="/assets/tvk/hud3_slot_frame.png" alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', imageRendering: 'pixelated' }} />
              <img
                src={getPixelIconUrl(
                  quickEquip.slot === 'weapon'
                    ? `item_weapon_${quickEquip.sectRestrict ?? activeSectId}`
                    : (() => {
                        const tier = quickEquip.rarity === 'tien' ? 't3' : quickEquip.rarity === 'dia' || quickEquip.rarity === 'thien' ? 't2' : 't1';
                        if (quickEquip.slot === 'robe') return `eq_robe_${tier}`;
                        if (quickEquip.slot === 'crown') return `eq_head_${tier}`;
                        if (quickEquip.slot === 'pendant') return `eq_neck_${tier}`;
                        return `eq_boots_${tier}`;
                      })()
                )}
                alt={quickEquip.name}
                style={{ width: 26, height: 26, imageRendering: 'pixelated', position: 'relative', zIndex: 1 }}
              />
            </div>
            <div>
              <div style={{ fontSize: 11.5, fontWeight: 800, color: '#f8fafc' }}>
                Mạnh hơn: <span style={{ color: RARITY_META[quickEquip.rarity].color }}>{quickEquip.name}</span>
              </div>
              <div style={{ fontSize: 10, color: '#86efac' }}>
                +{quickEquip.powerScore} Lực Chiến (Mới)
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 4 }}>
            <button
              className="xk-btn xk-btn-jade"
              style={{ padding: '3px 9px', fontSize: 10.5 }}
              onClick={() => onQuickEquip(quickEquip.uid)}
            >
              Mặc Ngay
            </button>
            <button className="xk-btn" style={{ padding: '3px 7px', fontSize: 10.5 }} onClick={onDismissQuickEquip}>
              ✕
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
