import React, { useCallback, useEffect, useRef, useState } from 'react';
import type {
  AuctionListing,
  CharacterSummary,
  ChatMessage,
  CombatEvent,
  FriendSummary,
  InventoryItem,
  MailEntry,
  MapId,
  MobSnapshot,
  PlayerSnapshot,
  SectId,
  ServerAnnouncement,
} from '../../shared/types.js';
import { isTileWalkable, MAP_COLS, MAP_DEFS, MAP_ROWS, TILE_SIZE, type NpcDef } from '../../shared/maps.js';
import { evalStoryChapterProgress, STORY_CHAPTERS } from '../../shared/story.js';
import { apiGetMe, gameSocket } from './net/client.js';
import { GameCanvas, type AutoTrainSettings, type WorldRenderRef } from './engine/GameCanvas.js';
import { AuthModal } from './components/AuthModal.js';
import { TopHud } from './components/TopHud.js';
import { Hotbar } from './components/Hotbar.js';
import { ChatPanel } from './components/ChatPanel.js';
import { DpsAndLoot, type DpsState } from './components/DpsAndLoot.js';
import { GameModals, type ActiveModal } from './components/GameModals.js';
import { SystemModals } from './components/SystemModals.js';
import { ExtraModals } from './components/ExtraModals.js';
import { StoryModal } from './components/StoryModal.js';
import { NewPlayerGuideOverlay } from './components/NewPlayerGuideOverlay.js';
import { BaguaTouchOverlay } from './components/BaguaTouchOverlay.js';
import { audioEngine } from './engine/AudioEngine.js';

const EMPTY_DPS: DpsState = { startedAt: 0, lastHitAt: 0, targetName: '', total: 0, bySkill: {} };

export const App: React.FC = () => {
  // Auth / session state
  const [token, setToken] = useState<string>(() => localStorage.getItem('tvk_token') ?? '');
  const [user, setUser] = useState<{ id: string; username: string; isGuest: boolean } | null>(null);
  const [characters, setCharacters] = useState<CharacterSummary[]>([]);
  const [activeCharId, setActiveCharId] = useState<string | null>(null);

  // Live world state synced to React HUD (Canvas reads from worldRef directly at 60 FPS!)
  const [self, setSelf] = useState<PlayerSnapshot | null>(null);
  const [players, setPlayers] = useState<PlayerSnapshot[]>([]);
  const [mobs, setMobs] = useState<MobSnapshot[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [cooldowns, setCooldowns] = useState<Record<string, number>>({});
  const [worldTimeMs, setWorldTimeMs] = useState<number>(0);
  const [channelCounts, setChannelCounts] = useState<Record<number, number>>({ 1: 1, 2: 0, 3: 0 });
  const [targetMobId, setTargetMobId] = useState<string | null>(null);

  // UI controls & panels
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatOpen, setChatOpen] = useState(false);
  const [unreadChat, setUnreadChat] = useState(2);
  const [modal, setModal] = useState<ActiveModal>(null);
  const [autoBattle, setAutoBattle] = useState(false);
  const [autoSettings, setAutoSettings] = useState<AutoTrainSettings>({
    hpPct: 50,
    mpPct: 25,
    dodgeBoss: true,
    useTalisman: false,
    autoPickup: true,
  });
  const [weatherEnabled, setWeatherEnabled] = useState(true);
  const [bossSmoothMode, setBossSmoothMode] = useState(false);
  const [batterySaver, setBatterySaver] = useState(false);
  const [bgmOn, setBgmOn] = useState(false);
  const [fps, setFps] = useState(60);
  const [announcement, setAnnouncement] = useState<ServerAnnouncement | null>(null);
  const [toast, setToast] = useState<{ text: string; tone?: 'gold' | 'jade' | 'danger' } | null>(null);
  const [quickEquip, setQuickEquip] = useState<InventoryItem | null>(null);
  const [dps, setDps] = useState<DpsState>(EMPTY_DPS);
  const [auctionListings, setAuctionListings] = useState<AuctionListing[]>([]);
  const [mails, setMails] = useState<MailEntry[]>([]);
  const [friends, setFriends] = useState<FriendSummary[]>([]);

  const worldRef = useRef<WorldRenderRef>({
    self: null,
    players: [],
    mobs: [],
    loots: [],
    telegraphs: [],
    worldTimeMs: 0,
    cooldowns: {},
    autoBattle: false,
    autoSettings: { hpPct: 50, mpPct: 25, dodgeBoss: true, useTalisman: false, autoPickup: true },
    weatherEnabled: true,
    bossSmoothMode: false,
    targetMobId: null,
    autoWalkTarget: null,
  });
  const pendingEventsRef = useRef<CombatEvent[]>([]);
  const toastTimerRef = useRef<number | null>(null);
  const annTimerRef = useRef<number | null>(null);
  const chatOpenRef = useRef(chatOpen);
  chatOpenRef.current = chatOpen;

  const showToast = useCallback((text: string, tone: 'gold' | 'jade' | 'danger' = 'gold') => {
    setToast({ text, tone });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 4200);
  }, []);

  // Sync boolean toggles into canvas ref
  useEffect(() => {
    worldRef.current.autoBattle = autoBattle;
  }, [autoBattle]);
  useEffect(() => {
    worldRef.current.autoSettings = autoSettings;
  }, [autoSettings]);
  useEffect(() => {
    worldRef.current.weatherEnabled = weatherEnabled;
  }, [weatherEnabled]);
  useEffect(() => {
    worldRef.current.bossSmoothMode = bossSmoothMode;
  }, [bossSmoothMode]);
  useEffect(() => {
    worldRef.current.targetMobId = targetMobId;
  }, [targetMobId]);

  // Restore saved token on page load
  useEffect(() => {
    if (!token) return;
    apiGetMe(token)
      .then((res) => {
        setUser(res.user);
        setCharacters(res.characters);
      })
      .catch(() => {
        localStorage.removeItem('tvk_token');
        setToken('');
      });
  }, [token]);

  // Subscribe to WebSocket ServerMessages
  useEffect(() => {
    return gameSocket.onMessage((msg) => {
      switch (msg.type) {
        case 'welcome': {
          worldRef.current.self = msg.self;
          worldRef.current.players = msg.players;
          worldRef.current.mobs = msg.mobs;
          worldRef.current.loots = msg.loots;
          worldRef.current.telegraphs = msg.telegraphs;
          worldRef.current.worldTimeMs = msg.worldTimeMs;
          worldRef.current.cooldowns = msg.cooldowns;
          worldRef.current.autoWalkTarget = null;
          setSelf(msg.self);
          setPlayers(msg.players);
          setMobs(msg.mobs);
          setInventory(msg.inventory);
          setCooldowns(msg.cooldowns);
          setWorldTimeMs(msg.worldTimeMs);
          setChannelCounts(msg.channelCounts);
          setChatMessages(msg.chatHistory);
          setTargetMobId(null);
          break;
        }
        case 'world_state': {
          worldRef.current.self = msg.self;
          worldRef.current.players = msg.players;
          worldRef.current.mobs = msg.mobs;
          worldRef.current.loots = msg.loots;
          worldRef.current.telegraphs = msg.telegraphs;
          worldRef.current.worldTimeMs = msg.worldTimeMs;
          if (msg.events.length > 0) {
            pendingEventsRef.current.push(...msg.events);
            // Update live DPS meter for self damage events!
            const selfId = msg.self.id;
            const myHits = msg.events.filter((e) => e.type === 'damage' && e.sourceId === selfId && e.amount);
            if (myHits.length > 0) {
              setDps((prev) => {
                const now = Date.now();
                const fresh = now - prev.lastHitAt > 12000 || prev.total === 0;
                const next: DpsState = fresh
                  ? { startedAt: now, lastHitAt: now, targetName: '', total: 0, bySkill: {} }
                  : { ...prev, bySkill: { ...prev.bySkill }, lastHitAt: now };

                for (const h of myHits) {
                  const skName = h.skillName || 'Đòn thường';
                  const mobName = msg.mobs.find((m) => m.id === h.targetId)?.name;
                  if (mobName) next.targetName = mobName;
                  const amt = h.amount ?? 0;
                  next.total += amt;
                  const cur = next.bySkill[skName] ?? { skillName: skName, total: 0, hits: 0, crits: 0, maxHit: 0 };
                  next.bySkill[skName] = {
                    skillName: skName,
                    total: cur.total + amt,
                    hits: cur.hits + 1,
                    crits: cur.crits + (h.crit ? 1 : 0),
                    maxHit: Math.max(cur.maxHit, amt),
                  };
                }
                return next;
              });
            }
          }
          setSelf(msg.self);
          setPlayers(msg.players);
          setMobs(msg.mobs);
          setWorldTimeMs(msg.worldTimeMs);
          setChannelCounts(msg.channelCounts);
          break;
        }
        case 'inventory_sync': {
          setInventory(msg.inventory);
          if (msg.quickEquip) setQuickEquip(msg.quickEquip);
          break;
        }
        case 'cooldowns_sync': {
          worldRef.current.cooldowns = msg.cooldowns;
          setCooldowns({ ...msg.cooldowns });
          break;
        }
        case 'auction_list': {
          setAuctionListings(msg.listings);
          break;
        }
        case 'mail_list': {
          setMails(msg.mails);
          break;
        }
        case 'friend_list': {
          setFriends(msg.friends);
          break;
        }
        case 'chat_message': {
          setChatMessages((prev) => [...prev.slice(-79), msg.message]);
          if (!chatOpenRef.current) setUnreadChat((u) => u + 1);
          break;
        }
        case 'announcement': {
          setAnnouncement(msg.announcement);
          if (annTimerRef.current) window.clearTimeout(annTimerRef.current);
          annTimerRef.current = window.setTimeout(() => setAnnouncement(null), 6500);
          break;
        }
        case 'toast': {
          showToast(msg.text, msg.tone ?? 'gold');
          break;
        }
        case 'error': {
          showToast(msg.message, 'danger');
          break;
        }
      }
    });
  }, [showToast]);

  const handleAuthSync = useCallback(
    (
      newToken: string,
      newUser: { id: string; username: string; isGuest: boolean },
      chars: CharacterSummary[]
    ) => {
      localStorage.setItem('tvk_token', newToken);
      setToken(newToken);
      setUser(newUser);
      setCharacters(chars);
    },
    []
  );

  const handleClearAccount = useCallback(() => {
    gameSocket.disconnect();
    localStorage.removeItem('tvk_token');
    setToken('');
    setUser(null);
    setCharacters([]);
    setActiveCharId(null);
    setSelf(null);
  }, []);

  const handleEnterWorld = useCallback(
    (
      newToken: string,
      newUser: { id: string; username: string; isGuest: boolean },
      charId: string,
      chars: CharacterSummary[]
    ) => {
      setToken(newToken);
      setUser(newUser);
      setCharacters(chars);
      setActiveCharId(charId);
      gameSocket.connect(newToken, charId);
    },
    []
  );

  const handleLogout = useCallback(() => {
    gameSocket.disconnect();
    setActiveCharId(null);
    setSelf(null);
    setAutoBattle(false);
    setModal(null);
    worldRef.current.self = null;
    worldRef.current.players = [];
    worldRef.current.mobs = [];
  }, []);

  const castSkillFromUi = useCallback((slot: 0 | 1 | 2 | 3 | 4 | 5 | 6) => {
    const w = worldRef.current;
    const s = w.self;
    if (!s) return;
    const mob = w.mobs.find((m) => m.id === w.targetMobId && !m.dead) ?? w.mobs.find((m) => !m.dead);
    const tx = mob ? mob.x : s.x + 80;
    const ty = mob ? mob.y : s.y;
    if (mob && mob.id !== w.targetMobId) {
      w.targetMobId = mob.id;
      setTargetMobId(mob.id);
    }
    gameSocket.send({ type: 'cast_skill', slot, targetId: mob?.id, tx, ty });
  }, []);

  const triggerHotkey = useCallback(
    (key: string) => {
      const k = key.toLowerCase();
      if (k === 'escape') {
        if (modal) setModal(null);
        else if (chatOpen) setChatOpen(false);
        return;
      }
      if (k === 't') {
        setChatOpen((o) => {
          if (!o) setUnreadChat(0);
          return !o;
        });
        return;
      }
      if (k === 'k') {
        setModal((m) => (m?.kind === 'skills' ? null : { kind: 'skills' }));
        return;
      }
      if (k === 'm') {
        setModal((m) => (m?.kind === 'world_map' ? null : { kind: 'world_map' }));
        return;
      }
      if (k === 'b' || k === 'c') {
        setModal((m) => (m?.kind === 'inventory' ? null : { kind: 'inventory' }));
        return;
      }
      if (k === 'y') {
        setModal((m) => (m?.kind === 'leaderboard' ? null : { kind: 'leaderboard' }));
        return;
      }
      if (k === 'i') {
        setModal((m) => (m?.kind === 'abode' ? null : { kind: 'abode' }));
        return;
      }
      if (k === 'o') {
        setModal((m) => (m?.kind === 'fabao' ? null : { kind: 'fabao' }));
        return;
      }
      if (k === 'j') {
        setModal((m) => (m?.kind === 'quests' ? null : { kind: 'quests' }));
        return;
      }
      if (k === 'p') {
        setModal((m) => (m?.kind === 'shop' ? null : { kind: 'shop' }));
        return;
      }
      if (k === 'u') {
        setModal((m) => (m?.kind === 'bestiary' ? null : { kind: 'bestiary' }));
        return;
      }
      if (k === 'g') {
        setModal((m) => (m?.kind === 'auction' ? null : { kind: 'auction' }));
        return;
      }
      if (k === 'l') {
        setModal((m) => (m?.kind === 'story' ? null : { kind: 'story' }));
        return;
      }
      if (k === 'tienkhu') {
        setModal((m) => (m?.kind === 'tienkhu' ? null : { kind: 'tienkhu' }));
        return;
      }
      if (k === ':' || k === ';') {
        gameSocket.send({ type: 'divine_sense' });
        return;
      }
      if (k === 'h') {
        setAutoBattle((prev) => {
          const next = !prev;
          showToast(
            next
              ? 'Đã BẬT Chiến Đấu Liên Tục [H] (Tự đánh, tự uống bình & tự né vòng đỏ Boss)!'
              : 'Đã TẮT Chiến Đấu Liên Tục [H].',
            next ? 'jade' : 'gold'
          );
          return next;
        });
        return;
      }
      if (['z', 'x', 'q', 'e', 'r', 'f', 'v', 'n'].includes(k)) {
        const w = worldRef.current;
        const s = w.self;
        const mob = w.mobs.find((m) => m.id === w.targetMobId && !m.dead);
        gameSocket.send({
          type: 'use_hotkey',
          key: k.toUpperCase() as 'Z' | 'X' | 'Q' | 'E' | 'R' | 'F' | 'V' | 'N',
          tx: mob?.x ?? (s ? s.x + (s.dir === 'left' ? -120 : s.dir === 'right' ? 120 : 0) : 0),
          ty: mob?.y ?? (s ? s.y + (s.dir === 'up' ? -120 : s.dir === 'down' ? 120 : 0) : 0),
          targetId: mob?.id,
        });
      }
    },
    [chatOpen, modal, showToast]
  );

  const handleNavigateStory = useCallback((chapter: number, targetMapId: MapId, actionType: string) => {
    const s = worldRef.current.self;
    if (!s) return;
    if (actionType === 'open_skills') {
      setModal({ kind: 'skills' });
      return;
    }
    if (actionType === 'open_inventory') {
      setModal({ kind: 'inventory' });
      return;
    }
    if (actionType === 'open_tuhon') {
      setModal({ kind: 'tuhon' });
      return;
    }
    if (actionType === 'open_tienkhu') {
      setModal({ kind: 'tienkhu' });
      return;
    }
    if (actionType === 'open_abode') {
      setModal({ kind: 'abode' });
      return;
    }
    if (actionType === 'walk_dummy') {
      if (s.mapId !== 'thanh_van_thanh') {
        gameSocket.send({ type: 'teleport', mapId: 'thanh_van_thanh' });
        return;
      }
      const dummy = worldRef.current.mobs.find((m) => m.isDummy);
      if (dummy) {
        setTargetMobId(dummy.id);
        worldRef.current.targetMobId = dummy.id;
        worldRef.current.autoWalkTarget = { x: dummy.x, y: dummy.y + 42 };
      }
      return;
    }
    if (actionType === 'breakthrough') {
      if (s.tuVi >= s.tuViMax) {
        gameSocket.send({ type: 'breakthrough' });
      } else if (s.mapId === 'tu_linh_bi_canh') {
        setAutoBattle(true);
        showToast('Đã bật Chiến Đấu Liên Tục [H] để tích đủ 100% Tu Vi đột phá!', 'jade');
      } else {
        gameSocket.send({ type: 'tu_linh_enter', tier: Math.min(8, Math.max(1, s.realmIndex)) });
        setAutoBattle(true);
      }
      return;
    }
    if (chapter === 3 && s.mapId === 'vong_nguyet_ho') {
      gameSocket.send({ type: 'fish_cast' });
      return;
    }
    if (targetMapId === 'tu_linh_bi_canh') {
      if (s.mapId === 'tu_linh_bi_canh') {
        setAutoBattle(true);
        showToast('Đang tại Tụ Linh Bí Cảnh — đã bật Tự Đánh [H]!', 'jade');
      } else {
        gameSocket.send({ type: 'tu_linh_enter', tier: Math.min(8, Math.max(1, s.realmIndex)) });
        setAutoBattle(true);
      }
      return;
    }
    if (s.mapId === targetMapId) {
      const targetEnemy =
        worldRef.current.mobs.find((m) => !m.dead && !m.isDummy && m.isBoss) ??
        worldRef.current.mobs.find((m) => !m.dead && !m.isDummy);
      if (targetEnemy) {
        setTargetMobId(targetEnemy.id);
        worldRef.current.targetMobId = targetEnemy.id;
        worldRef.current.autoWalkTarget = { x: targetEnemy.x, y: targetEnemy.y + 38 };
        setAutoBattle(true);
        showToast(`Đang tiến tới [${targetEnemy.name}] và bật Tự Đánh [H]!`, 'jade');
        return;
      }
      const localNpc = MAP_DEFS[targetMapId]?.npcs[0];
      if (localNpc) {
        worldRef.current.autoWalkTarget = {
          x: localNpc.tx * TILE_SIZE + TILE_SIZE * 0.5,
          y: (localNpc.ty + 1.2) * TILE_SIZE,
          npcId: localNpc.id,
        };
        return;
      }
    }
    gameSocket.send({ type: 'teleport', mapId: targetMapId });
  }, [showToast]);

  const handleGuideAction = useCallback(() => {
    const s = worldRef.current.self;
    if (!s) return;
    const ch = STORY_CHAPTERS.find((c) => !s.claimedStoryChapters.includes(c.chapter));
    if (ch) {
      if (ch.chapter === 1 && s.tutorialStep <= 1 && s.mapId === 'thanh_van_thanh') {
        const npc = MAP_DEFS.thanh_van_thanh.npcs.find((n) => n.id === 'npc_ly_moc');
        if (npc) {
          worldRef.current.autoWalkTarget = { x: npc.tx * TILE_SIZE + TILE_SIZE * 0.5, y: (npc.ty + 1.2) * TILE_SIZE, npcId: npc.id };
          return;
        }
      }
      const prog = evalStoryChapterProgress(s, ch.chapter);
      handleNavigateStory(ch.chapter, ch.targetMapId, prog.nextAction ?? ch.actionType);
    }
  }, [handleNavigateStory]);

  const handleClickNpc = useCallback((npc: NpcDef) => setModal({ kind: 'npc_dialog', npc }), []);
  const handleOpenWorldMap = useCallback(() => setModal({ kind: 'world_map' }), []);

  // Auto-fetch live server data when opening Hoán Bảo Đài, Hòm Thư, or Hảo Hữu
  useEffect(() => {
    if (!modal) return;
    if (modal.kind === 'auction') gameSocket.send({ type: 'auction_query' });
    else if (modal.kind === 'mail') gameSocket.send({ type: 'mail_query' });
    else if (modal.kind === 'friends') gameSocket.send({ type: 'friend_action', action: 'query' });
  }, [modal]);

  const targetMob = mobs.find((m) => m.id === targetMobId) ?? null;
  const isPlaying = Boolean(activeCharId && self);

  return (
    <div className="game-shell">
      {/* 60FPS Pixel World Canvas (always rendered live, even behind Login modal!) */}
      <GameCanvas
        worldRef={worldRef}
        pendingEventsRef={pendingEventsRef}
        isPlaying={isPlaying}
        chatOpen={chatOpen}
        modalOpen={modal !== null}
        onSelectMob={setTargetMobId}
        onClickNpc={handleClickNpc}
        onOpenWorldMap={handleOpenWorldMap}
        onFpsChange={setFps}
        onTriggerHotkey={triggerHotkey}
      />

      {/* Login / Character Select / Character Creator Overlay */}
      {!isPlaying && (
        <AuthModal
          initialToken={token}
          initialUser={user}
          initialCharacters={characters}
          onAuthSync={handleAuthSync}
          onClearAccount={handleClearAccount}
          onEnterWorld={handleEnterWorld}
        />
      )}

      {/* Full Live Game HUD */}
      {isPlaying && self && (
        <>
          <TopHud
            self={self}
            players={players}
            mobs={mobs}
            targetMob={targetMob}
            worldTimeMs={worldTimeMs}
            channelCounts={channelCounts}
            fps={fps}
            weatherEnabled={weatherEnabled}
            bossSmoothMode={bossSmoothMode}
            announcement={announcement}
            toast={toast}
            onToggleWeather={() => setWeatherEnabled((v) => !v)}
            onToggleBossSmooth={() => setBossSmoothMode((v) => !v)}
            onTogglePk={() => gameSocket.send({ type: 'toggle_pk' })}
            onToggleStance={() => gameSocket.send({ type: 'toggle_stance' })}
            onToggleBatterySaver={() => setBatterySaver((v) => !v)}
            onDivineSense={() => gameSocket.send({ type: 'divine_sense' })}
            onFishCast={() => gameSocket.send({ type: 'fish_cast' })}
            onBreakthrough={() => gameSocket.send({ type: 'breakthrough' })}
            onOpenSkills={() => setModal({ kind: 'skills' })}
            onOpenInventory={() => setModal({ kind: 'inventory' })}
            onOpenWorldMap={() => setModal({ kind: 'world_map' })}
            onOpenLeaderboard={() => setModal({ kind: 'leaderboard' })}
            onOpenNpcList={() => setModal({ kind: 'npc_list' })}
            onOpenAbode={() => setModal({ kind: 'abode' })}
            onOpenShop={() => setModal({ kind: 'shop' })}
            onOpenFabao={() => setModal({ kind: 'fabao' })}
            onOpenPet={() => setModal({ kind: 'pet' })}
            onOpenQuests={() => setModal({ kind: 'quests' })}
            onOpenBestiary={() => setModal({ kind: 'bestiary' })}
            onOpenParty={() => setModal({ kind: 'party' })}
            onOpenWorldBoss={() => setModal({ kind: 'world_boss' })}
            onOpenDeals={() => setModal({ kind: 'deals' })}
            onOpenTuHon={() => setModal({ kind: 'tuhon' })}
            onOpenTienKhu={() => setModal({ kind: 'tienkhu' })}
            onOpenStory={() => setModal({ kind: 'story' })}
            onClaimStoryChapter={(chapter) => gameSocket.send({ type: 'story_claim', chapter })}
            onNextDungeonFloor={(floor) => gameSocket.send({ type: 'tien_khu_challenge', floor })}
            onLeaveDungeon={() => gameSocket.send({ type: 'dungeon_leave' })}
            onOpenMenu={() => setModal({ kind: 'system_menu' })}
            onGuideAction={handleGuideAction}
            onSwitchChannel={(ch) => gameSocket.send({ type: 'switch_channel', channel: ch })}
            autoWalkTarget={worldRef.current.autoWalkTarget}
            onMinimapWalk={(rawX, rawY) => {
              let bestTx = Math.max(2, Math.min(MAP_COLS - 3, Math.floor(rawX / TILE_SIZE)));
              let bestTy = Math.max(2, Math.min(MAP_ROWS - 3, Math.floor(rawY / TILE_SIZE)));
              if (!isTileWalkable(self.mapId, bestTx, bestTy)) {
                let found = false;
                for (let rad = 1; rad <= 6 && !found; rad++) {
                  for (let dy = -rad; dy <= rad && !found; dy++) {
                    for (let dx = -rad; dx <= rad && !found; dx++) {
                      const cx = bestTx + dx;
                      const cy = bestTy + dy;
                      if (isTileWalkable(self.mapId, cx, cy)) {
                        bestTx = cx;
                        bestTy = cy;
                        found = true;
                      }
                    }
                  }
                }
              }
              worldRef.current.autoWalkTarget = {
                x: bestTx * TILE_SIZE + TILE_SIZE * 0.5,
                y: bestTy * TILE_SIZE + TILE_SIZE * 0.5,
              };
              showToast(`Tự tìm đường tới tọa độ (${bestTx}, ${bestTy})`, 'jade');
            }}
          />

          <ChatPanel
            messages={chatMessages}
            open={chatOpen}
            unread={unreadChat}
            currentChannelNum={self.channel}
            onToggleOpen={() =>
              setChatOpen((o) => {
                if (!o) setUnreadChat(0);
                return !o;
              })
            }
            onOpenWiki={() => setModal({ kind: 'wiki' })}
            onOpenStory={() => setModal({ kind: 'story' })}
            onSend={(channel, text, shareCoords) =>
              gameSocket.send({ type: 'chat', channel, text, shareCoords })
            }
          />

          <Hotbar
            self={self}
            inventory={inventory}
            cooldowns={cooldowns}
            autoBattle={autoBattle}
            onCastSkill={castSkillFromUi}
            onDash={() => gameSocket.send({ type: 'dash', dx: 0, dy: 0 })}
            onSwapSet={() => gameSocket.send({ type: 'swap_weapon_set' })}
            onHotkey={(key) => triggerHotkey(key)}
            onToggleAuto={() => triggerHotkey('h')}
            onOpenAutoSettings={() => setModal({ kind: 'auto_settings' })}
            onOpenInventory={() => setModal({ kind: 'inventory' })}
            onOpenSkills={() => setModal({ kind: 'skills' })}
          />

          <DpsAndLoot
            dps={dps}
            quickEquip={quickEquip}
            activeSectId={self.activeSet === 1 ? self.sectId : self.secondarySectId}
            onResetDps={() => setDps(EMPTY_DPS)}
            onQuickEquip={(uid) => {
              gameSocket.send({ type: 'equip_item', uid });
              setQuickEquip(null);
            }}
            onDismissQuickEquip={() => setQuickEquip(null)}
          />

          <NewPlayerGuideOverlay
            self={self}
            autoBattle={autoBattle}
            onWalkToLyMoc={() => {
              if (self.mapId !== 'thanh_van_thanh') {
                gameSocket.send({ type: 'teleport', mapId: 'thanh_van_thanh' });
                return;
              }
              const npc = MAP_DEFS.thanh_van_thanh.npcs.find((n) => n.id === 'npc_ly_moc');
              if (npc) {
                const nx = npc.tx * TILE_SIZE + TILE_SIZE * 0.5;
                const ny = npc.ty * TILE_SIZE + TILE_SIZE * 0.5;
                if (Math.hypot(self.x - nx, self.y - ny) <= 140) {
                  setModal({ kind: 'starter_weapon' });
                } else {
                  worldRef.current.autoWalkTarget = { x: nx, y: ny + 32, npcId: npc.id };
                }
              }
            }}
            onPracticeDummy={() => {
              if (self.mapId !== 'thanh_van_thanh') {
                gameSocket.send({ type: 'teleport', mapId: 'thanh_van_thanh' });
                return;
              }
              const dummy = worldRef.current.mobs.find((m) => m.isDummy && !m.dead);
              if (dummy) {
                setTargetMobId(dummy.id);
                worldRef.current.targetMobId = dummy.id;
                if (Math.hypot(self.x - dummy.x, self.y - dummy.y) <= 135) {
                  castSkillFromUi(1);
                } else {
                  worldRef.current.autoWalkTarget = { x: dummy.x, y: dummy.y + 42 };
                }
              }
            }}
            onOpenSkills={() => setModal({ kind: 'skills' })}
            onOpenWorldMap={() => setModal({ kind: 'world_map' })}
            onToggleAuto={() => triggerHotkey('h')}
            onBreakthrough={() => gameSocket.send({ type: 'breakthrough' })}
          />

          <BaguaTouchOverlay
            self={self}
            onCastSkill={castSkillFromUi}
            onDash={() => gameSocket.send({ type: 'dash', dx: 0, dy: 0 })}
            onHealHotkey={() => triggerHotkey('Q')}
            onOpenSkills={() => setModal({ kind: 'skills' })}
          />

          <GameModals
            modal={modal}
            self={self}
            players={players}
            mobs={mobs}
            autoWalkTarget={worldRef.current.autoWalkTarget}
            inventory={inventory}
            channelCounts={channelCounts}
            weatherEnabled={weatherEnabled}
            onClose={() => setModal(null)}
            onMapWalk={(rawX, rawY) => {
              let bestTx = Math.max(2, Math.min(MAP_COLS - 3, Math.floor(rawX / TILE_SIZE)));
              let bestTy = Math.max(2, Math.min(MAP_ROWS - 3, Math.floor(rawY / TILE_SIZE)));
              if (!isTileWalkable(self.mapId, bestTx, bestTy)) {
                let found = false;
                for (let rad = 1; rad <= 6 && !found; rad++) {
                  for (let dy = -rad; dy <= rad && !found; dy++) {
                    for (let dx = -rad; dx <= rad && !found; dx++) {
                      const cx = bestTx + dx;
                      const cy = bestTy + dy;
                      if (isTileWalkable(self.mapId, cx, cy)) {
                        bestTx = cx;
                        bestTy = cy;
                        found = true;
                      }
                    }
                  }
                }
              }
              worldRef.current.autoWalkTarget = {
                x: bestTx * TILE_SIZE + TILE_SIZE * 0.5,
                y: bestTy * TILE_SIZE + TILE_SIZE * 0.5,
              };
              showToast(`Tự tìm đường tới tọa độ (${bestTx}, ${bestTy})`, 'jade');
            }}
            onSwitchSect={(sectId: SectId, targetSet: 1 | 2) =>
              gameSocket.send({ type: 'switch_sect', sectId, targetSet })
            }
            onUpgradeSkill={(skillId) => gameSocket.send({ type: 'upgrade_skill', skillId })}
            onSocketRune={(skillId, slotIndex, runeId) =>
              gameSocket.send({ type: 'rune_unlock_and_socket', skillId, slotIndex, runeId })
            }
            onEquipCongPhap={(congPhapId, role) =>
              gameSocket.send({ type: 'cong_phap_equip', congPhapId, role })
            }
            onClaimStarterWeapon={(sectId) =>
              gameSocket.send({ type: 'npc_action', npcId: 'npc_ly_moc', action: 'claim_starter_weapon', payload: sectId })
            }
            onFishCast={() => gameSocket.send({ type: 'fish_cast' })}
            onTeleport={(mapId: MapId, channel?: number) =>
              gameSocket.send({ type: 'teleport', mapId, channel })
            }
            onEnterTuLinh={(tier) => gameSocket.send({ type: 'tu_linh_enter', tier })}
            onSwitchChannel={(channel) => gameSocket.send({ type: 'switch_channel', channel })}
            onToggleWeather={() => setWeatherEnabled((v) => !v)}
            onEquipItem={(uid) => gameSocket.send({ type: 'equip_item', uid })}
            onSellItem={(uid) => gameSocket.send({ type: 'sell_item', uid })}
            onSellTrash={() => gameSocket.send({ type: 'sell_trash' })}
            onClaimTestChest={() => gameSocket.send({ type: 'claim_test_chest' })}
            onCraftTalisman={(recipeId) => gameSocket.send({ type: 'craft_talisman', recipeId })}
            onEnhanceSlot={(slot) => gameSocket.send({ type: 'enhance_slot', slot })}
            onOptimizeGear={() => gameSocket.send({ type: 'optimize_gear' })}
            onBreakthrough={() => gameSocket.send({ type: 'breakthrough' })}
            onToggleStance={() => gameSocket.send({ type: 'toggle_stance' })}
            onAutoWalkNpc={(npc: NpcDef) => {
              worldRef.current.autoWalkTarget = {
                x: npc.tx * TILE_SIZE + TILE_SIZE * 0.5,
                y: (npc.ty + 1.2) * TILE_SIZE,
                npcId: npc.id,
              };
            }}
            onRestockShop={() =>
              gameSocket.send({ type: 'npc_action', npcId: 'npc_a_nghien', action: 'restock' })
            }
            onClaimStoryChapter={(chapter) => gameSocket.send({ type: 'story_claim', chapter })}
            onNavigateStory={handleNavigateStory}
            onOpenModal={setModal}
          />

          <SystemModals
            modal={modal}
            self={self}
            autoBattle={autoBattle}
            autoSettings={autoSettings}
            bgmOn={bgmOn}
            onClose={() => setModal(null)}
            onOpenModal={setModal}
            onPlantHerb={(plotIndex, herbId) => gameSocket.send({ type: 'abode_plant', plotIndex, herbId })}
            onAccelerateHerb={(plotIndex) => gameSocket.send({ type: 'abode_accelerate', plotIndex })}
            onHarvestHerb={(plotIndex) => gameSocket.send({ type: 'abode_harvest', plotIndex })}
            onCraftPill={(recipeId) => gameSocket.send({ type: 'abode_craft_pill', recipeId })}
            onSelectFabao={(fabaoId) => gameSocket.send({ type: 'fabao_select', fabaoId })}
            onSelectPet={(petId) => gameSocket.send({ type: 'pet_select', petId })}
            onUpgradePet={() => gameSocket.send({ type: 'pet_upgrade' })}
            onClaimQuest={(questId) => gameSocket.send({ type: 'quest_claim', questId })}
            onBuyOffer={(offerId) => gameSocket.send({ type: 'shop_buy', offerId })}
            onRedeemCode={(code) => gameSocket.send({ type: 'redeem_giftcode', code })}
            onSummonWorldBoss={() => gameSocket.send({ type: 'summon_world_boss' })}
            onFishCast={() => gameSocket.send({ type: 'fish_cast' })}
            onOptimizeGear={() => gameSocket.send({ type: 'optimize_gear' })}
            onPartyAction={(action) => gameSocket.send({ type: 'party_action', action })}
            onChangeAutoSettings={setAutoSettings}
            onToggleAuto={() => triggerHotkey('h')}
            onToggleBgm={() => setBgmOn(audioEngine.toggleBgm())}
            onToggleBatterySaver={() => setBatterySaver((v) => !v)}
            onLogout={handleLogout}
          />

          <ExtraModals
            modal={modal}
            self={self}
            inventory={inventory}
            auctionListings={auctionListings}
            mails={mails}
            friends={friends}
            onClose={() => setModal(null)}
            onSoulUpgrade={(sealId) => gameSocket.send({ type: 'soul_upgrade', sealId })}
            onTienKhuChallenge={(floor) => gameSocket.send({ type: 'tien_khu_challenge', floor })}
            onClaimDaily={(day) => gameSocket.send({ type: 'claim_daily', day })}
            onClaimMilestone={(milestoneId) => gameSocket.send({ type: 'claim_milestone', milestoneId })}
            onClaimOffline={() => gameSocket.send({ type: 'claim_offline' })}
            onAuctionRefresh={() => gameSocket.send({ type: 'auction_query' })}
            onAuctionPost={(uid, price) => gameSocket.send({ type: 'auction_post', uid, price })}
            onAuctionBuy={(listingId) => gameSocket.send({ type: 'auction_buy', listingId })}
            onMailRefresh={() => gameSocket.send({ type: 'mail_query' })}
            onMailClaim={(mailId) => gameSocket.send({ type: 'mail_claim', mailId })}
            onMailClaimAll={() => gameSocket.send({ type: 'mail_claim_all' })}
            onFriendAction={(action, targetId) => gameSocket.send({ type: 'friend_action', action, targetId })}
            onPartyJoin={() => gameSocket.send({ type: 'party_action', action: 'join' })}
          />

          <StoryModal
            open={modal?.kind === 'story'}
            self={self}
            onClose={() => setModal(null)}
            onClaimChapter={(chapter) => gameSocket.send({ type: 'story_claim', chapter })}
            onEquipTitle={(title) => gameSocket.send({ type: 'equip_title', title })}
            onNavigateChapter={handleNavigateStory}
          />

          {/* Black OLED Battery-Saver AFK Screen (Pin) matching Thanh Vân Ký! */}
          {batterySaver && (
            <div
              onClick={() => setBatterySaver(false)}
              style={{
                position: 'fixed', inset: 0, zIndex: 95, background: '#030508',
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                gap: 10, cursor: 'pointer', color: '#94a3b8',
              }}
            >
              <div style={{ fontSize: 18, fontWeight: 800, color: '#fde68a' }}>Chế Độ Tiết Kiệm Pin (Treo Máy Tu Luyện)</div>
              <div style={{ fontSize: 13 }}>
                {self.name} · Tu Vi: <b style={{ color: '#facc15' }}>{self.tuVi}/{self.tuViMax}</b> · Linh Thạch:{' '}
                <b style={{ color: '#2dd4bf' }}>{self.linhThach}</b> · Auto Train: <b>{autoBattle ? 'ĐANG BẬT' : 'TẮT'}</b>
              </div>
              <div style={{ fontSize: 12, color: '#64748b', marginTop: 8 }}>Chạm bất kỳ đâu để thoát màn hình chờ</div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
