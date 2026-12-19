import React, { useEffect, useRef, useState } from 'react';
import type { Appearance, MapId, PlayerSnapshot, SectId } from '../../../shared/types.js';
import {
  evalKyNgoProgress,
  evalStoryChapterProgress,
  KY_NGO_CHRONICLES,
  STORY_CHAPTERS,
  TITLE_DEFS,
  type StoryDialogueLine,
} from '../../../shared/story.js';
import { renderArticulatedCharacter } from '../engine/charPixelRenderer.js';
import { getKyNgoOrbIconUrl } from '../engine/pixelArtAtlas.js';

interface StoryModalProps {
  open: boolean;
  self: PlayerSnapshot;
  onClose: () => void;
  onClaimChapter: (chapter: number) => void;
  onEquipTitle: (title: string) => void;
  onNavigateChapter: (chapter: number, targetMapId: MapId, actionType: string) => void;
}

const CHAPTER_SCENE_BANNERS: Record<number, { banner: string; emblem: string }> = {
  1: { banner: '/assets/tvk/intro_story_1.webp', emblem: '/assets/tvk/emblem_01.webp' },
  2: { banner: '/assets/tvk/pavilion_peach_dusk.webp', emblem: '/assets/tvk/emblem_02.webp' },
  3: { banner: '/assets/tvk/intro_scene_2.webp', emblem: '/assets/tvk/emblem_03.webp' },
  4: { banner: '/assets/tvk/jade_moon_portal_bg.webp', emblem: '/assets/tvk/emblem_04.webp' },
  5: { banner: '/assets/tvk/hero_sanctuary_bg.webp', emblem: '/assets/tvk/emblem_05.webp' },
  6: { banner: '/assets/tvk/landing_xianxia_jade_bg.webp', emblem: '/assets/tvk/emblem_06.webp' },
  7: { banner: '/assets/tvk/intro_scene_3.webp', emblem: '/assets/tvk/emblem_07.webp' },
  8: { banner: '/assets/tvk/footer_xianxia_moon_bg.jpg', emblem: '/assets/tvk/emblem_08.webp' },
  9: { banner: '/assets/tvk/backdrop.webp', emblem: '/assets/tvk/emblem_09.webp' },
  10: { banner: '/assets/tvk/intro_scene_1.jpg', emblem: '/assets/tvk/emblem_10.webp' },
  11: { banner: '/assets/tvk/event_dragon_banner.webp', emblem: '/assets/tvk/emblem_11.webp' },
  12: { banner: '/assets/tvk/jade_moon_portal_bg.webp', emblem: '/assets/tvk/emblem_12.webp' },
  13: { banner: '/assets/tvk/intro_scene_3.webp', emblem: '/assets/tvk/emblem_11.webp' },
  14: { banner: '/assets/tvk/continent_world_map_wide.webp', emblem: '/assets/tvk/emblem_12.webp' },
  15: { banner: '/assets/tvk/scene_09.webp', emblem: '/assets/tvk/emblem_13.webp' },
  16: { banner: '/assets/tvk/hero_sanctuary_bg.webp', emblem: '/assets/tvk/emblem_13.webp' },
};

const SPEAKER_VISUALS: Record<
  StoryDialogueLine['speakerRole'],
  { app: Appearance; sect: SectId; extra?: 'elder_beard' | 'demon_horns' | 'straw_hat'; tag: string }
> = {
  ly_moc: {
    app: { gender: 'nam', skinColor: '#f5d4bc', hairStyle: 0, hairColor: '#1e2436', robeStyle: 0, robeColor: '#d8e8f8', trimColor: '#2563eb', eyeColor: '#1d4ed8', crownStyle: 1, weaponStance: 'hand' },
    sect: 'kiem',
    tag: 'Thanh Vân Chấp Sự',
  },
  to_mi_nuong: {
    app: { gender: 'nu', skinColor: '#f7e9e6', hairStyle: 4, hairColor: '#1e1b2e', robeStyle: 3, robeColor: '#881337', trimColor: '#fde047', eyeColor: '#a855f7', crownStyle: 2, weaponStance: 'hand' },
    sect: 'phien',
    tag: 'Vạn Bảo Các Chủ',
  },
  ngu_ong: {
    app: { gender: 'nam', skinColor: '#e6be9e', hairStyle: 0, hairColor: '#cbd5e1', robeStyle: 0, robeColor: '#4d7c58', trimColor: '#d97706', eyeColor: '#1e293b', crownStyle: 0, weaponStance: 'hand' },
    sect: 'cung',
    extra: 'straw_hat',
    tag: 'Ẩn Sĩ Vọng Nguyệt',
  },
  thien_co: {
    app: { gender: 'nam', skinColor: '#f2cfb5', hairStyle: 2, hairColor: '#f1f5f9', robeStyle: 1, robeColor: '#6d28d9', trimColor: '#e2e8f0', eyeColor: '#475569', crownStyle: 1, weaponStance: 'hand' },
    sect: 'phien',
    extra: 'elder_beard',
    tag: 'Thiên Cơ Lão Nhân',
  },
  a_nghien: {
    app: { gender: 'nu', skinColor: '#f7e9e6', hairStyle: 4, hairColor: '#f8fafc', robeStyle: 3, robeColor: '#2d1424', trimColor: '#f43f5e', eyeColor: '#ef4444', crownStyle: 0, weaponStance: 'hand' },
    sect: 'but',
    extra: 'demon_horns',
    tag: 'Phù Sư Hoàng Thành',
  },
  tong_mon: {
    app: { gender: 'nam', skinColor: '#f5d4bc', hairStyle: 0, hairColor: '#1e293b', robeStyle: 1, robeColor: '#1e3a8a', trimColor: '#fbbf24', eyeColor: '#38bdf8', crownStyle: 1, weaponStance: 'hand' },
    sect: 'truong',
    tag: 'Chính Ma Dẫn Lộ',
  },
  thon_truong: {
    app: { gender: 'nam', skinColor: '#e6be9e', hairStyle: 2, hairColor: '#e2e8f0', robeStyle: 0, robeColor: '#5c4b37', trimColor: '#eab308', eyeColor: '#334155', crownStyle: 0, weaponStance: 'hand' },
    sect: 'truong',
    extra: 'elder_beard',
    tag: 'Trưởng Lão Lạc Hà',
  },
  kiem_ton: {
    app: { gender: 'nam', skinColor: '#f5d4bc', hairStyle: 1, hairColor: '#0f172a', robeStyle: 2, robeColor: '#dbeafe', trimColor: '#0ea5e9', eyeColor: '#0284c7', crownStyle: 1, weaponStance: 'fly' },
    sect: 'kiem',
    tag: 'Thanh Vân Kiếm Tôn',
  },
  ma_quan: {
    app: { gender: 'nam', skinColor: '#f1e4e8', hairStyle: 3, hairColor: '#f8fafc', robeStyle: 2, robeColor: '#1e1b4b', trimColor: '#ef4444', eyeColor: '#dc2626', crownStyle: 0, weaponStance: 'hand' },
    sect: 'huyet_liem',
    extra: 'demon_horns',
    tag: 'Huyết Hải Cổ Ma Ảnh',
  },
  huyen_thien: {
    app: { gender: 'nu', skinColor: '#fdf2f8', hairStyle: 5, hairColor: '#f8fafc', robeStyle: 3, robeColor: '#e0f2fe', trimColor: '#facc15', eyeColor: '#38bdf8', crownStyle: 2, weaponStance: 'fly' },
    sect: 'kiem',
    tag: 'Huyền Thiên Nữ Đế',
  },
};

const STANCE_COLORS: Record<'Chính Đạo' | 'Bá Đạo' | 'Tiêu Dao', { border: string; bg: string; text: string }> = {
  'Chính Đạo': { border: '#38bdf8', bg: 'rgba(14, 116, 144, 0.25)', text: '#7dd3fc' },
  'Bá Đạo': { border: '#f43f5e', bg: 'rgba(159, 18, 57, 0.26)', text: '#fda4af' },
  'Tiêu Dao': { border: '#2dd4bf', bg: 'rgba(15, 118, 110, 0.25)', text: '#5eead4' },
};

const SpeakerPortrait: React.FC<{ role: StoryDialogueLine['speakerRole'] }> = ({ role }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const vis = SPEAKER_VISUALS[role] ?? SPEAKER_VISUALS.ly_moc;
    let raf = 0;
    const draw = (t: number) => {
      ctx.clearRect(0, 0, c.width, c.height);
      const g = ctx.createRadialGradient(28, 28, 4, 28, 28, 32);
      g.addColorStop(0, '#1e3a5f');
      g.addColorStop(1, '#0b1120');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.imageSmoothingEnabled = false;
      renderArticulatedCharacter(ctx, 28, 28, vis.app, vis.sect, 'down', false, t, {
        scale: 56 / 48,
        extraNpc: vis.extra,
        chibiBust: true,
      });
      raf = window.requestAnimationFrame(draw);
    };
    raf = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(raf);
  }, [role]);
  return (
    <canvas
      ref={ref}
      width={56}
      height={56}
      style={{ borderRadius: 6, border: '1.5px solid #d19c42', flexShrink: 0, imageRendering: 'pixelated' }}
    />
  );
};

export const StoryModal: React.FC<StoryModalProps> = ({
  open,
  self,
  onClose,
  onClaimChapter,
  onEquipTitle,
  onNavigateChapter,
}) => {
  const [tab, setTab] = useState<'story' | 'kyngo' | 'titles'>('story');
  const [selectedChapter, setSelectedChapter] = useState<number>(
    Math.min(STORY_CHAPTERS.length, Math.max(1, self.storyChapter))
  );
  const [selectedKyNgo, setSelectedKyNgo] = useState<number>(KY_NGO_CHRONICLES[0].id);
  const [daoChoices, setDaoChoices] = useState<Record<number, string>>({});

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(`tvk_dao_heart_${self.id}`);
      if (saved) setDaoChoices(JSON.parse(saved) as Record<number, string>);
    } catch {
      // ignore storage parse error
    }
  }, [self.id]);

  useEffect(() => {
    if (open) {
      const nextUnclaimed = STORY_CHAPTERS.find((c) => !self.claimedStoryChapters.includes(c.chapter));
      if (nextUnclaimed) setSelectedChapter(nextUnclaimed.chapter);
      const readyKyNgo = KY_NGO_CHRONICLES.find(
        (k) => !self.claimedStoryChapters.includes(k.id) && evalKyNgoProgress(self, k.id).done
      );
      if (readyKyNgo) setSelectedKyNgo(readyKyNgo.id);
    }
    // Only auto-jump when opening modal or right after claiming a chapter, NEVER on 20Hz world_state ticks!
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, self.claimedStoryChapters.length]);

  if (!open) return null;

  const chooseDaoOption = (chapterNum: number, optionId: string) => {
    const next = { ...daoChoices, [chapterNum]: optionId };
    setDaoChoices(next);
    try {
      window.localStorage.setItem(`tvk_dao_heart_${self.id}`, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const claimedMainCount = STORY_CHAPTERS.filter((c) => self.claimedStoryChapters.includes(c.chapter)).length;
  const claimedKyNgoCount = KY_NGO_CHRONICLES.filter((k) => self.claimedStoryChapters.includes(k.id)).length;
  const readyKyNgoCount = KY_NGO_CHRONICLES.filter(
    (k) => !self.claimedStoryChapters.includes(k.id) && evalKyNgoProgress(self, k.id).done
  ).length;

  // Compute player's dominant Dao-Heart inclination across answered Vấn Đạo questions
  const stanceCounts: Record<'Chính Đạo' | 'Bá Đạo' | 'Tiêu Dao', number> = {
    'Chính Đạo': 0,
    'Bá Đạo': 0,
    'Tiêu Dao': 0,
  };
  for (const c of STORY_CHAPTERS) {
    const pickedId = daoChoices[c.chapter];
    const opt = c.daoChoice.options.find((o) => o.id === pickedId);
    if (opt) stanceCounts[opt.stance] += 1;
  }
  const dominantDao =
    stanceCounts['Bá Đạo'] > stanceCounts['Chính Đạo'] && stanceCounts['Bá Đạo'] >= stanceCounts['Tiêu Dao']
      ? 'Bá Đạo Nghịch Thiên'
      : stanceCounts['Tiêu Dao'] > stanceCounts['Chính Đạo']
        ? 'Tiêu Dao Tự Tại'
        : stanceCounts['Chính Đạo'] > 0
          ? 'Chính Đạo Hạo Nhiên'
          : 'Sơ Vấn Đạo Tâm';

  const earliestUnclaimedMain = STORY_CHAPTERS.find((c) => !self.claimedStoryChapters.includes(c.chapter)) ?? null;
  const ch = STORY_CHAPTERS.find((c) => c.chapter === selectedChapter) ?? STORY_CHAPTERS[0];
  const prog = evalStoryChapterProgress(self, ch.chapter);
  const claimed = self.claimedStoryChapters.includes(ch.chapter);
  const lockedByPrevChapter = !claimed && Boolean(earliestUnclaimedMain && earliestUnclaimedMain.chapter < ch.chapter);
  const pickedOptionId = daoChoices[ch.chapter];
  const pickedOption = ch.daoChoice.options.find((o) => o.id === pickedOptionId) ?? null;

  const kn = KY_NGO_CHRONICLES.find((k) => k.id === selectedKyNgo) ?? KY_NGO_CHRONICLES[0];
  const knProg = evalKyNgoProgress(self, kn.id);
  const knClaimed = self.claimedStoryChapters.includes(kn.id);
  const knBanner = CHAPTER_SCENE_BANNERS[((kn.id - 101) % 16) + 1] ?? CHAPTER_SCENE_BANNERS[1];

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="xk-panel modal-box" style={{ width: 980 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <img src="/assets/tvk/image (13).png" alt="" style={{ width: 18, height: 18, imageRendering: 'pixelated' }} />
            <span>Thanh Vân Vấn Đạo Lục · Tiểu Thuyết 16 Chương & Kỳ Ngộ [L]</span>
            <span
              style={{
                fontSize: 10.5,
                padding: '2px 8px',
                borderRadius: 99,
                background: 'rgba(56, 189, 248, 0.14)',
                border: '1px solid rgba(125, 211, 252, 0.4)',
                color: '#7dd3fc',
                fontWeight: 700,
              }}
            >
              Đạo Tâm: {dominantDao}
            </span>
          </div>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <button
              className={`xk-btn ${tab === 'story' ? 'xk-btn-gold' : ''}`}
              style={{ padding: '4px 10px', fontSize: 11.5 }}
              onClick={() => setTab('story')}
            >
              Chính Tuyến ({claimedMainCount}/{STORY_CHAPTERS.length})
            </button>
            <button
              className={`xk-btn ${tab === 'kyngo' ? 'xk-btn-gold' : ''}`}
              style={{ padding: '4px 10px', fontSize: 11.5, position: 'relative' }}
              onClick={() => setTab('kyngo')}
            >
              Kỳ Ngộ Lục ({claimedKyNgoCount}/{KY_NGO_CHRONICLES.length})
              {readyKyNgoCount > 0 && (
                <span
                  style={{
                    marginLeft: 5,
                    padding: '0 5px',
                    borderRadius: 99,
                    background: '#16a34a',
                    color: '#fff',
                    fontSize: 9.5,
                    fontWeight: 800,
                  }}
                >
                  +{readyKyNgoCount}
                </span>
              )}
            </button>
            <button
              className={`xk-btn ${tab === 'titles' ? 'xk-btn-gold' : ''}`}
              style={{ padding: '4px 10px', fontSize: 11.5 }}
              onClick={() => setTab('titles')}
            >
              Danh Hiệu ({self.unlockedTitles.length}/{TITLE_DEFS.length})
            </button>
            <button className="xk-btn xk-btn-danger" style={{ padding: '4px 8px' }} onClick={onClose}>
              ✕
            </button>
          </div>
        </div>

        {tab === 'titles' ? (
          <div className="modal-body" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 9, maxHeight: 520, overflowY: 'auto' }}>
            {TITLE_DEFS.map((td) => {
              const unlocked = self.unlockedTitles.includes(td.name);
              const equipped = self.title === td.name;
              return (
                <div
                  key={td.name}
                  className="xk-panel"
                  style={{
                    padding: 12,
                    borderColor: equipped ? '#fde047' : unlocked ? `${td.color}88` : 'rgba(148,163,184,0.2)',
                    opacity: unlocked ? 1 : 0.6,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 14, color: td.color }}>{td.name}</div>
                    <div style={{ fontSize: 11, color: '#cbd5e1', marginTop: 3 }}>{td.desc}</div>
                    <div style={{ fontSize: 11, color: '#4ade80', marginTop: 4 }}>
                      {td.bonusAtk > 0 ? `Vĩnh viễn: +${td.bonusAtk} Công · +${td.bonusHp} HP` : 'Danh hiệu khởi đầu'}
                    </div>
                  </div>
                  <button
                    className={`xk-btn ${equipped ? 'xk-btn-jade' : unlocked ? 'xk-btn-gold' : ''}`}
                    disabled={!unlocked || equipped}
                    onClick={() => onEquipTitle(td.name)}
                  >
                    {equipped ? '✓ Đang Đeo' : unlocked ? 'Hiển Thị' : 'Chưa Mở'}
                  </button>
                </div>
              );
            })}
          </div>
        ) : tab === 'kyngo' ? (
          <div className="modal-body" style={{ display: 'grid', gridTemplateColumns: '285px 1fr', gap: 14 }}>
            {/* Left: 10 Thiên Cơ Kỳ Ngộ Lục */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5, maxHeight: 520, overflowY: 'auto', paddingRight: 3 }}>
              {KY_NGO_CHRONICLES.map((item) => {
                const isClaimed = self.claimedStoryChapters.includes(item.id);
                const p = evalKyNgoProgress(self, item.id);
                const canClaim = !isClaimed && p.done;
                return (
                  <button
                    key={item.id}
                    onClick={() => setSelectedKyNgo(item.id)}
                    style={{
                      padding: '8px 10px',
                      borderRadius: 5,
                      textAlign: 'left',
                      cursor: 'pointer',
                      border:
                        selectedKyNgo === item.id
                          ? '1.5px solid #fde047'
                          : canClaim
                            ? '1.5px solid #4ade80'
                            : '1px solid rgba(184,142,76,0.25)',
                      background: selectedKyNgo === item.id ? 'rgba(182,141,76,0.22)' : 'rgba(11,16,28,0.9)',
                      color: '#f1f5f9',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 9,
                    }}
                  >
                    <img
                      src={getKyNgoOrbIconUrl(item.id)}
                      alt=""
                      style={{ width: 30, height: 30, objectFit: 'contain', imageRendering: 'pixelated', flexShrink: 0 }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 9.5, color: '#93c5fd', fontWeight: 700 }}>
                        <span>{item.locationName}</span>
                        {item.unlockTitle && <span style={{ color: '#fde047' }}>[Danh hiệu]</span>}
                      </div>
                      <div style={{ fontWeight: 800, fontSize: 12, color: isClaimed ? '#4ade80' : canClaim ? '#fde047' : '#fde68a', marginTop: 2 }}>
                        {isClaimed ? '[Hoàn thành] ' : canClaim ? '[Mở] ' : ''}
                        {item.title}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Right: Kỳ Ngộ Novel Chronicle Reader */}
            <div className="xk-panel" style={{ padding: 14, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12, maxHeight: 520, overflowY: 'auto' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
                <div
                  style={{
                    position: 'relative',
                    minHeight: 108,
                    borderRadius: 6,
                    overflow: 'hidden',
                    border: '1.5px solid rgba(236, 201, 126, 0.55)',
                    background: `linear-gradient(90deg, rgba(8,12,24,0.9) 0%, rgba(8,12,24,0.45) 58%, rgba(8,12,24,0.8) 100%), url('${knBanner.banner}') center / cover no-repeat`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 16px',
                  }}
                >
                  <div style={{ maxWidth: '80%' }}>
                    <div style={{ fontSize: 11, color: '#5eead4', fontWeight: 800 }}>THIÊN CƠ KỲ NGỘ · {kn.locationName.toUpperCase()}</div>
                    <div style={{ fontSize: 18, fontWeight: 800, color: '#fde68a', fontFamily: 'var(--font-serif)', marginTop: 2 }}>
                      {kn.title}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <img src={getKyNgoOrbIconUrl(kn.id)} alt="" style={{ width: 44, height: 44, objectFit: 'contain', imageRendering: 'pixelated', filter: 'drop-shadow(0 0 8px rgba(250,204,21,0.55))' }} />
                    <img src={knBanner.emblem} alt="" style={{ width: 58, height: 58, objectFit: 'contain' }} />
                  </div>
                </div>

                {/* Classical Epigraph Poem */}
                <div
                  style={{
                    padding: '9px 14px',
                    borderRadius: 6,
                    background: 'linear-gradient(90deg, rgba(30,41,59,0.5), rgba(88,28,135,0.28), rgba(30,41,59,0.5))',
                    border: '1px solid rgba(250, 204, 21, 0.35)',
                    textAlign: 'center',
                    fontFamily: 'var(--font-serif)',
                    fontStyle: 'italic',
                    fontSize: 13.5,
                    color: '#fef08a',
                    lineHeight: 1.55,
                  }}
                >
                  {kn.epigraph}
                </div>

                {/* Novel Short Story Prose */}
                <div
                  style={{
                    padding: '13px 16px',
                    borderRadius: 6,
                    background: 'rgba(9, 13, 24, 0.92)',
                    border: '1px solid rgba(184,142,76,0.34)',
                    fontSize: 13,
                    color: '#f1f5f9',
                    lineHeight: 1.75,
                    textIndent: '1.5em',
                  }}
                >
                  {kn.novelLore}
                </div>

                {/* Clue Progress & Rewards */}
                <div className="xk-panel" style={{ padding: 11, borderColor: knProg.done ? '#4ade80' : 'rgba(184,142,76,0.35)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, fontSize: 12 }}>
                    <span style={{ fontWeight: 800, color: knProg.done ? '#4ade80' : '#fde68a' }}>
                      Nhân quả kích hoạt: {kn.clueLabel}
                    </span>
                    <span style={{ fontWeight: 800, color: knProg.done ? '#4ade80' : '#38bdf8', flexShrink: 0 }}>
                      {knProg.current} / {knProg.target} {knProg.done ? '✓' : ''}
                    </span>
                  </div>
                  <div style={{ fontSize: 11.5, color: '#5eead4', marginTop: 6 }}>
                    Cơ duyên thưởng: <b>+{kn.rewardStone} LT</b> · <b>+{kn.rewardTuVi} Tu Vi</b> · <b>+{kn.rewardHonKhi} Hồn Khí</b> · <b>+{kn.rewardSkillPoints} ĐKN</b>
                  </div>
                  {kn.unlockTitle && (
                    <div style={{ fontSize: 11.5, color: '#fde047', marginTop: 4 }}>
                      Truyền thừa Danh Hiệu Bí Truyền: <b>[{kn.unlockTitle}]</b>
                    </div>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  className="xk-btn xk-btn-jade"
                  style={{ flex: 1, padding: '9px 12px', fontSize: 12.5 }}
                  onClick={() => {
                    onNavigateChapter(
                      kn.id,
                      kn.targetMapId,
                      kn.id === 103 ? 'open_abode' : kn.targetMapId === 'tien_khu_nguc' ? 'open_tienkhu' : 'teleport'
                    );
                    onClose();
                  }}
                >
                  Tầm Tiên · Tới {kn.locationName}
                </button>
                <button
                  className={`xk-btn ${knClaimed ? '' : knProg.done ? 'xk-btn-gold' : ''}`}
                  style={{ flex: 1, padding: '9px 12px', fontSize: 12.5 }}
                  disabled={knClaimed || !knProg.done}
                  onClick={() => onClaimChapter(kn.id)}
                >
                  {knClaimed ? 'Đã Lĩnh Ngộ Cơ Duyên' : knProg.done ? 'Lĩnh Ngộ Cơ Duyên!' : 'Chưa Đủ Nhân Quả'}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="modal-body" style={{ display: 'grid', gridTemplateColumns: '285px 1fr', gap: 14 }}>
            {/* Left: 16-Chapter Novel Saga List grouped by 5 Volumes */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5, maxHeight: 520, overflowY: 'auto', paddingRight: 3 }}>
              {STORY_CHAPTERS.map((item, idx) => {
                const isClaimed = self.claimedStoryChapters.includes(item.chapter);
                const p = evalStoryChapterProgress(self, item.chapter);
                const isNextMain = earliestUnclaimedMain?.chapter === item.chapter;
                const canClaim = !isClaimed && isNextMain && p.done;
                const showArcHeader = idx === 0 || STORY_CHAPTERS[idx - 1].arcName !== item.arcName;
                return (
                  <React.Fragment key={item.chapter}>
                    {showArcHeader && (
                      <div
                        style={{
                          fontSize: 10.5,
                          fontWeight: 800,
                          color: '#7dd3fc',
                          padding: '6px 6px 2px',
                          letterSpacing: 0.3,
                          borderTop: idx > 0 ? '1px solid rgba(148,163,184,0.18)' : 'none',
                          marginTop: idx > 0 ? 4 : 0,
                        }}
                      >
                        {item.arcName}
                      </div>
                    )}
                    <button
                      onClick={() => setSelectedChapter(item.chapter)}
                      style={{
                        padding: '7px 10px',
                        borderRadius: 5,
                        textAlign: 'left',
                        cursor: 'pointer',
                        border:
                          selectedChapter === item.chapter
                            ? '1.5px solid #fde047'
                            : canClaim
                              ? '1.5px solid #4ade80'
                              : '1px solid rgba(184,142,76,0.25)',
                        background: selectedChapter === item.chapter ? 'rgba(182,141,76,0.22)' : 'rgba(11,16,28,0.88)',
                        color: '#f1f5f9',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 800, fontSize: 11.8, color: isClaimed ? '#4ade80' : canClaim ? '#fde047' : '#fde68a' }}>
                          {isClaimed ? '[Xong] ' : canClaim ? '[Nhận] ' : ''}
                          {item.title}
                        </span>
                      </div>
                    </button>
                  </React.Fragment>
                );
              })}
            </div>

            {/* Right: Xianxia Novel Scroll + Dialogues + Vấn Đạo Trạch Tâm + Rewards */}
            <div className="xk-panel" style={{ padding: 13, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 10, maxHeight: 520 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, overflowY: 'auto', paddingRight: 4 }}>
                {/* Illustrated Chapter Banner + Emblem Crest */}
                {(() => {
                  const art = CHAPTER_SCENE_BANNERS[ch.chapter] ?? CHAPTER_SCENE_BANNERS[1];
                  return (
                    <div
                      style={{
                        position: 'relative',
                        minHeight: 112,
                        borderRadius: 6,
                        overflow: 'hidden',
                        border: '1.5px solid rgba(236, 201, 126, 0.55)',
                        background: `linear-gradient(90deg, rgba(8,12,24,0.9) 0%, rgba(8,12,24,0.42) 56%, rgba(8,12,24,0.78) 100%), url('${art.banner}') center / cover no-repeat`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '10px 14px',
                        flexShrink: 0,
                      }}
                    >
                      <div style={{ maxWidth: '80%' }}>
                        <div style={{ fontSize: 11, color: '#38bdf8', fontWeight: 800, textShadow: '0 1px 4px #000' }}>{ch.arcName}</div>
                        <div style={{ fontSize: 17.5, fontWeight: 800, color: '#fde68a', fontFamily: 'var(--font-serif)', textShadow: '0 2px 6px #000' }}>
                          {ch.title}
                        </div>
                        <div style={{ fontSize: 11.2, color: '#e2e8f0', marginTop: 4, lineHeight: 1.4, textShadow: '0 1px 4px #000' }}>
                          {ch.summary}
                        </div>
                      </div>
                      <img
                        src={art.emblem}
                        alt=""
                        style={{ width: 68, height: 68, objectFit: 'contain', filter: 'drop-shadow(0 3px 10px rgba(0,0,0,0.85))' }}
                      />
                    </div>
                  );
                })()}

                {/* Classical Chapter Opening Couplet (Thi Kệ Khai Chương) */}
                <div
                  style={{
                    padding: '8px 14px',
                    borderRadius: 6,
                    background: 'linear-gradient(90deg, rgba(15,23,42,0.75), rgba(180,120,35,0.22), rgba(15,23,42,0.75))',
                    border: '1px solid rgba(250, 204, 21, 0.38)',
                    textAlign: 'center',
                    whiteSpace: 'pre-line',
                    fontFamily: 'var(--font-serif)',
                    fontStyle: 'italic',
                    fontSize: 13,
                    color: '#fef08a',
                    lineHeight: 1.55,
                  }}
                >
                  {ch.epigraph}
                </div>

                {/* Literary Novel Prose Scroll (Chính Văn Tiểu Thuyết) */}
                <div
                  style={{
                    padding: '11px 14px',
                    borderRadius: 6,
                    background: 'rgba(9, 13, 24, 0.92)',
                    border: '1px solid rgba(184, 142, 76, 0.34)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div style={{ fontSize: 11, fontWeight: 800, color: '#fbbf24' }}>
                    CHÍNH VĂN TIỂU THUYẾT · THANH VÂN KÝ SỰ
                  </div>
                  {ch.novelProse.map((para, pIdx) => (
                    <p
                      key={pIdx}
                      style={{
                        margin: 0,
                        fontSize: 12.6,
                        color: '#e2e8f0',
                        lineHeight: 1.7,
                        textIndent: '1.4em',
                      }}
                    >
                      {para}
                    </p>
                  ))}
                </div>

                {/* Cinematic Dialogue Cards with Animated Pixel Portraits */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                  {ch.dialogues.map((dl, idx) => {
                    const vis = SPEAKER_VISUALS[dl.speakerRole] ?? SPEAKER_VISUALS.ly_moc;
                    return (
                      <div
                        key={idx}
                        style={{
                          display: 'flex',
                          gap: 10,
                          padding: '8px 10px',
                          borderRadius: 6,
                          background: 'rgba(10, 15, 26, 0.9)',
                          border: '1px solid rgba(184,142,76,0.3)',
                        }}
                      >
                        <SpeakerPortrait role={dl.speakerRole} />
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                            <span style={{ fontWeight: 800, fontSize: 12.5, color: '#fde047' }}>{dl.speaker}</span>
                            <span style={{ fontSize: 10, color: '#5eead4' }}>· {vis.tag}</span>
                          </div>
                          <div style={{ fontSize: 12.2, color: '#f1f5f9', fontStyle: 'italic', marginTop: 3, lineHeight: 1.48 }}>
                            “{dl.text}”
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Interactive Vấn Đạo Trạch Tâm (Dao-Heart Choice) */}
                <div
                  style={{
                    padding: '10px 12px',
                    borderRadius: 6,
                    background: 'linear-gradient(180deg, rgba(17, 24, 39, 0.95), rgba(10, 15, 28, 0.95))',
                    border: '1px solid rgba(125, 211, 252, 0.35)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 7,
                  }}
                >
                  <div style={{ fontSize: 11.5, fontWeight: 800, color: '#7dd3fc' }}>
                    VẤN ĐẠO TRẠCH TÂM — {ch.daoChoice.prompt}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                    {ch.daoChoice.options.map((opt) => {
                      const active = pickedOptionId === opt.id;
                      const theme = STANCE_COLORS[opt.stance];
                      return (
                        <button
                          key={opt.id}
                          onClick={() => chooseDaoOption(ch.chapter, opt.id)}
                          style={{
                            padding: '6px 10px',
                            borderRadius: 5,
                            textAlign: 'left',
                            cursor: 'pointer',
                            border: active ? `1.5px solid ${theme.border}` : '1px solid rgba(148,163,184,0.25)',
                            background: active ? theme.bg : 'rgba(15, 23, 42, 0.72)',
                            color: '#f8fafc',
                            fontSize: 11.8,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                          }}
                        >
                          <span
                            style={{
                              fontSize: 10,
                              fontWeight: 800,
                              padding: '1px 6px',
                              borderRadius: 4,
                              border: `1px solid ${theme.border}`,
                              color: theme.text,
                              flexShrink: 0,
                            }}
                          >
                            {opt.stance}
                          </span>
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                  {pickedOption && (
                    <div
                      style={{
                        marginTop: 2,
                        padding: '7px 10px',
                        borderRadius: 5,
                        background: 'rgba(250, 204, 21, 0.1)',
                        borderLeft: '3px solid #fde047',
                        fontSize: 11.8,
                        color: '#fef08a',
                        fontStyle: 'italic',
                        lineHeight: 1.5,
                      }}
                    >
                      Đạo tâm cảm ứng: {pickedOption.reflection}
                    </div>
                  )}
                </div>

                {/* Objective Progress & Rewards */}
                <div className="xk-panel" style={{ padding: 10, borderColor: prog.done && !lockedByPrevChapter ? '#4ade80' : 'rgba(184,142,76,0.35)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                    <span style={{ fontWeight: 800, color: prog.done ? '#4ade80' : '#fde68a' }}>
                      Mục tiêu: {ch.objectiveLabel}
                    </span>
                    <span style={{ fontWeight: 800, color: prog.done ? '#4ade80' : '#38bdf8' }}>
                      {prog.current} / {prog.target} {prog.done ? '✓' : ''}
                    </span>
                  </div>
                  {prog.subHint && !claimed && (
                    <div style={{ fontSize: 11.2, color: '#fde047', marginTop: 4, fontWeight: 700 }}>
                      Chỉ dẫn: {prog.subHint}
                    </div>
                  )}
                  {lockedByPrevChapter && earliestUnclaimedMain && (
                    <div style={{ fontSize: 11.2, color: '#fca5a5', marginTop: 4 }}>
                      Cần hoàn thành trước: <b>{earliestUnclaimedMain.title}</b>
                    </div>
                  )}
                  <div style={{ fontSize: 11.5, color: '#5eead4', marginTop: 5 }}>
                    Phần thưởng: <b>+{ch.rewardStone} LT</b> · <b>+{ch.rewardTuVi} Tu Vi</b> · <b>+{ch.rewardHonKhi} Hồn Khí</b> · <b>+{ch.rewardOre} Khoáng</b> · <b>+{ch.rewardSkillPoints} ĐKN</b>
                  </div>
                  <div style={{ fontSize: 11.5, color: '#fde047', marginTop: 3 }}>
                    Mở khóa Danh Hiệu vĩnh viễn: <b>[{ch.unlockTitle}]</b>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8, paddingTop: 4, borderTop: '1px solid rgba(184,142,76,0.22)' }}>
                <button
                  className="xk-btn xk-btn-jade"
                  style={{ flex: 1, padding: '8px 12px', fontSize: 12.5 }}
                  onClick={() => {
                    onNavigateChapter(ch.chapter, ch.targetMapId, prog.nextAction ?? ch.actionType);
                    onClose();
                  }}
                >
                  {prog.nextAction === 'open_skills'
                    ? 'Mở Kỹ Năng [K] Lĩnh Ngộ Chiêu'
                    : prog.nextAction === 'open_inventory'
                      ? 'Mở Hành Trang [B] Rèn Trang Bị'
                      : prog.nextAction === 'open_tuhon'
                        ? 'Mở Tụ Hồn · Tứ Linh Ấn'
                        : prog.nextAction === 'open_tienkhu'
                          ? 'Mở Tiên Khư Cổ Điện'
                          : prog.nextAction === 'open_abode'
                            ? 'Mở Động Phủ Luyện Đan [I]'
                            : prog.nextAction === 'breakthrough'
                              ? 'Độ Kiếp Đột Phá Ngay!'
                              : ch.actionLabel}
                </button>
                <button
                  className={`xk-btn ${claimed || lockedByPrevChapter ? '' : prog.done ? 'xk-btn-gold' : ''}`}
                  style={{ flex: 1, padding: '8px 12px', fontSize: 12.5 }}
                  disabled={claimed || !prog.done || lockedByPrevChapter}
                  onClick={() => onClaimChapter(ch.chapter)}
                >
                  {claimed
                    ? 'Đã Hoàn Thành'
                    : lockedByPrevChapter
                      ? `Hoàn Thành Chương ${earliestUnclaimedMain?.chapter ?? 1} Trước`
                      : prog.done
                        ? 'Nhận Thưởng Chương!'
                        : 'Chưa Hoàn Thành'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
