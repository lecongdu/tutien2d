import crypto from 'node:crypto';
import type WebSocket from 'ws';
import {
  addFriendRow,
  countUnreadMails,
  createPlayerMail,
  deleteAuctionListing,
  ensureWelcomeMails,
  getCharacterById,
  getRecentChatMessages,
  getUserByToken,
  insertAuctionListing,
  insertChatMessage,
  listAuctionListings,
  listFriendIds,
  listPlayerMails,
  listRecentDaoists,
  markMailClaimed,
  removeFriendRow,
  safeParse,
  updateCharacterPersistence,
} from './db.js';
import type {
  AbodeState,
  Appearance,
  BossTelegraph,
  ChatMessage,
  ClientMessage,
  CombatEvent,
  DebuffType,
  Direction,
  EquippedGear,
  GroundLoot,
  InventoryItem,
  MapId,
  MobSnapshot,
  PlayerSnapshot,
  SectId,
  ServerAnnouncement,
  ServerMessage,
} from '../../shared/types.js';
import {
  canUnlockSkillAtRealm,
  DEBUFF_META,
  getEffectiveSkillLevel,
  getSect,
  getSkillBySlot,
  getSkillUnlockRequirement,
  isSkillUnlocked,
  SECT_MAP,
  SECTS,
} from '../../shared/sects.js';
import { formatRealmLabel, getRealmDef, getSpiritRoot, getTuViRequired, REALMS } from '../../shared/realms.js';
import { makeUid, rollEquipmentDrop, calcItemPower } from '../../shared/items.js';
import { isWorldPosWalkable, MAP_DEFS, MAP_HEIGHT_PX, MAP_WIDTH_PX, TILE_SIZE, TU_LINH_TIERS } from '../../shared/maps.js';
import { evalKyNgoProgress, evalStoryChapterProgress, KY_NGO_CHRONICLES, STORY_CHAPTERS, TITLE_DEFS } from '../../shared/story.js';
import {
  BESTIARY_LIST,
  CONG_PHAPS,
  DAILY_REWARDS,
  FABAOS,
  GIFTCODES,
  HERBS,
  LINH_VANS,
  MILESTONE_REWARDS,
  PETS,
  PILL_RECIPES,
  QUESTS,
  rollFishingCatch,
  SHOP_OFFERS,
  SOUL_SEALS,
  TALISMAN_RECIPES,
  TIEN_KHU_FLOORS,
  type FabaoId,
  type PetId,
} from '../../shared/systems.js';

interface DelayedAction {
  executeAt: number;
  run: () => void;
}

interface PersistedSystems {
  skillRunes?: Record<string, string[]>;
  unlockedRunes?: string[];
  mainCongPhapId?: string;
  subCongPhapId?: string | null;
  unlockedCongPhaps?: string[];
  activeFabaoId?: FabaoId;
  unlockedFabaos?: string[];
  phuBaoDurability?: number;
  activePetId?: PetId;
  unlockedPets?: string[];
  petLevel?: number;
  abode?: AbodeState;
  claimedQuests?: string[];
  redeemedCodes?: string[];
  fishCaught?: number;
  pillsCrafted?: number;
  khiVan?: number;
  linhKhoang?: number;
  honKhi?: number;
  soulSeals?: Record<string, number>;
  tienKhuFloor?: number;
  dailyClaimedDays?: number[];
  claimedMilestones?: string[];
  skillMastery?: Record<string, number>;
  testChestClaimed?: boolean;
  lastOfflineClaimAt?: number;
  pendingOfflineMinutes?: number;
  combatPower?: number;
  storyChapter?: number;
  claimedStoryChapters?: number[];
  unlockedTitles?: string[];
  tuLinhTier?: number;
  bestiary?: Record<string, number>;
}

interface ActivePlayer {
  ws: WebSocket;
  userId: string;
  isGuest: boolean;
  snapshot: PlayerSnapshot;
  inventory: InventoryItem[];
  cooldowns: Record<string, number>;
  lastDashRegenAt: number;
  lastHpRegenAt: number;
  lastPetAttackAt: number;
  lastOrbitSwordAt: number;
  lastTargetMobId: string | null;
  lastOfflineClaimAt: number;
  lastSavedAt: number;
  dirty: boolean;
}

interface ActiveMob {
  snapshot: MobSnapshot;
  atk: number;
  def: number;
  tuViReward: number;
  linhThachReward: number;
  respawnMs: number;
  lastAttackAt: number;
  lastSpecialAt: number;
  frozenUntil: number;
  rootedUntil: number;
  lastDotTickAt: number;
  damageContrib: Map<string, number>;
}

interface ZoneInstance {
  key: string;
  mapId: MapId;
  channel: number;
  mobs: Map<string, ActiveMob>;
  loots: Map<string, GroundLoot>;
  telegraphs: Map<string, BossTelegraph & { damage: number; mobName: string }>;
  pendingEvents: CombatEvent[];
}

const MAX_CHANNELS = 3;
const TICK_MS = 50;
const DAY_CYCLE_MS = 12 * 60 * 1000;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function uid(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(5).toString('hex')}`;
}

function defaultAbode(): AbodeState {
  return {
    level: 1,
    linhLoCount: 4,
    danDoc: 0,
    herbs: { thanh_linh_thao: 3, tu_van_chi: 1 },
    plots: Array.from({ length: 6 }, (_, i) => ({
      plotIndex: i,
      herbId: i === 0 ? 'thanh_linh_thao' : null,
      plantedAt: i === 0 ? Date.now() - 20000 : 0,
      readyAt: i === 0 ? Date.now() + 5000 : 0,
    })),
  };
}

export class WorldServer {
  private players = new Map<string, ActivePlayer>();
  private socketToCharId = new Map<WebSocket, string>();
  private zones = new Map<string, ZoneInstance>();
  private parties = new Map<string, { id: string; leaderId: string; memberIds: string[] }>();
  private delayedActions: DelayedAction[] = [];
  private timer: NodeJS.Timeout | null = null;
  private startEpochOffset = Math.floor(DAY_CYCLE_MS * 0.56);
  private dungeonSeq = 100;

  public start(): void {
    if (this.timer) return;
    this.timer = setInterval(() => this.tick(), TICK_MS);
  }

  public stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    for (const p of this.players.values()) this.persistPlayer(p);
  }

  public getWorldTimeMs(): number {
    return (Date.now() + this.startEpochOffset) % DAY_CYCLE_MS;
  }

  public isNightTime(): boolean {
    const hour = (this.getWorldTimeMs() / DAY_CYCLE_MS) * 24;
    return hour < 5.5 || hour >= 19.0;
  }

  private getZone(mapId: MapId, channel: number): ZoneInstance {
    const ch =
      mapId === 'tien_khu_nguc'
        ? Math.max(100, Math.floor(channel))
        : mapId === 'tu_linh_bi_canh'
          ? clamp(Math.floor(channel), 1, 8)
          : clamp(Math.floor(channel), 1, MAX_CHANNELS);
    const key = `${mapId}:${ch}`;
    let zone = this.zones.get(key);
    if (!zone) {
      zone = {
        key,
        mapId,
        channel: ch,
        mobs: new Map(),
        loots: new Map(),
        telegraphs: new Map(),
        pendingEvents: [],
      };
      const def = MAP_DEFS[mapId];
      for (const sp of def.mobSpawns) {
        const x = sp.tx * TILE_SIZE + TILE_SIZE * 0.5;
        const y = sp.ty * TILE_SIZE + TILE_SIZE * 0.5;
        zone.mobs.set(sp.id, {
          snapshot: {
            id: sp.id,
            templateId: sp.templateId,
            name: sp.name,
            tag: sp.tag,
            isBoss: sp.isBoss,
            isDummy: sp.isDummy,
            level: sp.level,
            element: sp.element,
            x,
            y,
            homeX: x,
            homeY: y,
            dir: 'down',
            hp: sp.maxHp,
            maxHp: sp.maxHp,
            dead: false,
            respawnAt: 0,
            targetPlayerId: null,
            debuffs: [],
            phase: 1,
            spriteKind: sp.spriteKind,
          },
          atk: sp.atk,
          def: sp.def,
          tuViReward: sp.tuViReward,
          linhThachReward: sp.linhThachReward,
          respawnMs: sp.respawnMs,
          lastAttackAt: 0,
          lastSpecialAt: Date.now() + 2500,
          frozenUntil: 0,
          rootedUntil: 0,
          lastDotTickAt: Date.now(),
          damageContrib: new Map(),
        });
      }
      this.zones.set(key, zone);
    }
    return zone;
  }

  private getChannelCounts(mapId: MapId): Record<number, number> {
    const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0 };
    for (const p of this.players.values()) {
      if (p.snapshot.mapId === mapId) counts[p.snapshot.channel] = (counts[p.snapshot.channel] ?? 0) + 1;
    }
    return counts;
  }

  public handleConnection(ws: WebSocket): void {
    ws.on('message', (raw) => {
      let msg: ClientMessage;
      try {
        msg = JSON.parse(String(raw)) as ClientMessage;
      } catch {
        return;
      }
      this.handleClientMessage(ws, msg);
    });

    ws.on('close', () => {
      const charId = this.socketToCharId.get(ws);
      if (!charId) return;
      this.socketToCharId.delete(ws);
      const p = this.players.get(charId);
      if (p && p.ws === ws) {
        this.persistPlayer(p);
        this.players.delete(charId);
      }
    });
  }

  private send(ws: WebSocket, msg: ServerMessage): void {
    if (ws.readyState === 1) ws.send(JSON.stringify(msg));
  }

  private broadcastAll(msg: ServerMessage): void {
    const raw = JSON.stringify(msg);
    for (const p of this.players.values()) if (p.ws.readyState === 1) p.ws.send(raw);
  }

  private broadcastZone(mapId: MapId, channel: number, msg: ServerMessage): void {
    const raw = JSON.stringify(msg);
    for (const p of this.players.values()) {
      if (p.snapshot.mapId === mapId && p.snapshot.channel === channel && p.ws.readyState === 1) p.ws.send(raw);
    }
  }

  private handleClientMessage(ws: WebSocket, msg: ClientMessage): void {
    if (msg.type === 'ping') {
      this.send(ws, { type: 'pong', t: msg.t, serverTime: Date.now() });
      return;
    }
    if (msg.type === 'auth') {
      this.handleAuth(ws, msg.token, msg.characterId);
      return;
    }
    const charId = this.socketToCharId.get(ws);
    if (!charId) return;
    const player = this.players.get(charId);
    if (!player) return;

    switch (msg.type) {
      case 'move': this.handleMove(player, msg.x, msg.y, msg.dir, msg.moving); break;
      case 'dash': this.handleDash(player, msg.dx, msg.dy); break;
      case 'cast_skill': this.handleCastSkill(player, msg.slot, msg.targetId, msg.tx, msg.ty); break;
      case 'swap_weapon_set': this.handleSwapWeaponSet(player); break;
      case 'switch_sect': this.handleSwitchSect(player, msg.sectId, msg.targetSet); break;
      case 'upgrade_skill': this.handleUpgradeSkill(player, msg.skillId); break;
      case 'use_hotkey': this.handleHotkey(player, msg.key, msg.tx, msg.ty, msg.targetId); break;
      case 'teleport': this.handleTeleport(player, msg.mapId, msg.channel); break;
      case 'switch_channel': this.handleTeleport(player, player.snapshot.mapId, msg.channel, true); break;
      case 'pickup_loot': this.handlePickupLoot(player, msg.lootId); break;
      case 'equip_item': this.handleEquipItem(player, msg.uid); break;
      case 'sell_item': this.handleSellItem(player, msg.uid); break;
      case 'breakthrough': this.handleBreakthrough(player); break;
      case 'toggle_stance':
        player.snapshot.appearance.weaponStance = player.snapshot.appearance.weaponStance === 'hand' ? 'fly' : 'hand';
        player.dirty = true;
        this.send(player.ws, { type: 'toast', text: player.snapshot.appearance.weaponStance === 'fly' ? 'Chuyển tư thế Ngự Khí Bay (Phi Kiếm Hộ Thể)!' : 'Chuyển tư thế Cầm Tay!', tone: 'jade' });
        break;
      case 'toggle_pk':
        player.snapshot.pkMode = player.snapshot.pkMode === 'peace' ? 'faction' : player.snapshot.pkMode === 'faction' ? 'free' : 'peace';
        this.send(player.ws, { type: 'toast', text: `Chế độ PK: ${player.snapshot.pkMode === 'peace' ? 'Hòa bình' : player.snapshot.pkMode === 'faction' ? 'Chính – Ma' : 'Tự do'}`, tone: 'gold' });
        break;
      case 'chat': this.handleChat(player, msg.channel, msg.text, Boolean(msg.shareCoords)); break;
      case 'npc_action': this.handleNpcAction(player, msg.npcId, msg.action, msg.payload); break;
      case 'divine_sense': this.handleDivineSense(player); break;
      case 'fish_cast': this.handleFishing(player); break;
      case 'summon_world_boss': this.handleSummonWorldBoss(player); break;
      case 'abode_plant': this.handleAbodePlant(player, msg.plotIndex, msg.herbId); break;
      case 'abode_accelerate': this.handleAbodeAccelerate(player, msg.plotIndex); break;
      case 'abode_harvest': this.handleAbodeHarvest(player, msg.plotIndex); break;
      case 'abode_craft_pill': this.handleAbodeCraftPill(player, msg.recipeId); break;
      case 'fabao_select': this.handleFabaoSelect(player, msg.fabaoId); break;
      case 'pet_select': this.handlePetSelect(player, msg.petId); break;
      case 'pet_upgrade': this.handlePetUpgrade(player); break;
      case 'rune_unlock_and_socket': this.handleRuneSocket(player, msg.skillId, msg.slotIndex, msg.runeId); break;
      case 'cong_phap_equip': this.handleCongPhapEquip(player, msg.congPhapId, msg.role); break;
      case 'quest_claim': this.handleQuestClaim(player, msg.questId); break;
      case 'shop_buy': this.handleShopBuy(player, msg.offerId); break;
      case 'redeem_giftcode': this.handleRedeemGiftcode(player, msg.code); break;
      case 'enhance_slot': this.handleEnhanceSlot(player, msg.slot); break;
      case 'optimize_gear': this.handleOptimizeGear(player); break;
      case 'interact_prop': this.handleInteractProp(player, msg.propId); break;
      case 'party_action': this.handlePartyAction(player, msg.action, msg.targetId); break;
      case 'soul_upgrade': this.handleSoulUpgrade(player, msg.sealId); break;
      case 'tien_khu_challenge': this.handleTienKhuChallenge(player, msg.floor); break;
      case 'dungeon_leave': this.handleDungeonLeave(player); break;
      case 'story_claim': this.handleStoryClaim(player, msg.chapter); break;
      case 'equip_title': this.handleEquipTitle(player, msg.title); break;
      case 'tu_linh_enter': this.handleTuLinhEnter(player, msg.tier); break;
      case 'claim_daily': this.handleClaimDaily(player, msg.day); break;
      case 'claim_milestone': this.handleClaimMilestone(player, msg.milestoneId); break;
      case 'claim_offline': this.handleClaimOffline(player); break;
      case 'claim_test_chest': this.handleClaimTestChest(player); break;
      case 'craft_talisman': this.handleCraftTalisman(player, msg.recipeId); break;
      case 'sell_trash': this.handleSellTrash(player); break;
      case 'auction_query': this.handleAuctionQuery(player); break;
      case 'auction_post': this.handleAuctionPost(player, msg.uid, msg.price); break;
      case 'auction_buy': this.handleAuctionBuy(player, msg.listingId); break;
      case 'mail_query': this.handleMailQuery(player); break;
      case 'mail_claim': this.handleMailClaim(player, msg.mailId); break;
      case 'mail_claim_all': this.handleMailClaimAll(player); break;
      case 'friend_action': this.handleFriendAction(player, msg.action, msg.targetId); break;
    }
  }

  private handleAuth(ws: WebSocket, token: string, characterId: string): void {
    const user = getUserByToken(token);
    if (!user) {
      this.send(ws, { type: 'error', message: 'Phiên đăng nhập không hợp lệ.' });
      return;
    }
    const row = getCharacterById(characterId);
    if (!row || row.user_id !== user.id) {
      this.send(ws, { type: 'error', message: 'Không tìm thấy nhân vật.' });
      return;
    }

    const existing = this.players.get(row.id);
    if (existing) {
      this.persistPlayer(existing);
      this.socketToCharId.delete(existing.ws);
      try { existing.ws.close(); } catch { /* ignore */ }
    }

    const sect = getSect(row.sect_id);
    const appearance = safeParse<Appearance>(row.appearance_json, {
      gender: 'nam', skinColor: '#f5d2b8', hairStyle: 0, hairColor: '#1e2436',
      robeStyle: 0, robeColor: '#e4ecf2', trimColor: '#2ea89c', eyeColor: '#2563eb', crownStyle: 1, weaponStance: 'hand',
    });
    const equipped = safeParse<EquippedGear>(row.equipped_json, {});
    const inventory = safeParse<InventoryItem[]>(row.inventory_json, []);
    const skillLevels = safeParse<Record<string, number>>(row.skill_levels_json, {});
    const sec2 = SECT_MAP[row.secondary_sect_id] ?? SECT_MAP.dao;
    // Ensure starter skill [1] is always level >= 1; back-populate realm-eligible skills ONLY for legacy high-realm characters!
    if (!skillLevels[sect.skills[1].id]) skillLevels[sect.skills[1].id] = 1;
    if (!skillLevels[sec2.skills[1].id]) skillLevels[sec2.skills[1].id] = 1;
    if (Object.keys(skillLevels).length <= 2 && (row.realm_index >= 2 || row.tutorial_step >= 4)) {
      for (const sc of [sect, sec2]) {
        for (const sk of sc.skills) {
          if (sk.slot >= 2 && canUnlockSkillAtRealm(sk.slot, row.realm_index, row.realm_sub_stage)) {
            skillLevels[sk.id] = Math.max(1, skillLevels[sk.id] ?? 1);
          }
        }
      }
    }
    const sys = safeParse<PersistedSystems>(row.systems_json, {});
    const mapId: MapId = MAP_DEFS[row.map_id] && row.map_id !== 'tien_khu_nguc' ? row.map_id : 'thanh_van_thanh';
    const def = MAP_DEFS[mapId];
    let x = row.x;
    let y = row.y;
    if (!isWorldPosWalkable(mapId, x, y)) {
      x = def.spawnTx * TILE_SIZE + TILE_SIZE * 0.5;
      y = def.spawnTy * TILE_SIZE + TILE_SIZE * 0.5;
    }

    ensureWelcomeMails(row.id);
    const unreadMails = countUnreadMails(row.id);
    const friendIds = listFriendIds(row.id);
    const savedPendingMin = sys.pendingOfflineMinutes ?? (sys.lastOfflineClaimAt ? 0 : 15);
    const deltaOfflineMin = sys.lastOfflineClaimAt
      ? Math.max(0, Math.floor((Date.now() - (row.updated_at || sys.lastOfflineClaimAt)) / 60000))
      : 0;
    const offlineMinutes = Math.min(720, savedPendingMin + deltaOfflineMin);
    const realmFactor = 1 + row.realm_index * 0.65;
    const offlineEarnedTuVi = offlineMinutes > 0 ? Math.round(offlineMinutes * 16 * realmFactor) : 0;
    const offlineEarnedStone = offlineMinutes > 0 ? Math.round(offlineMinutes * 5 * realmFactor) : 0;
    const claimedStoryChapters = sys.claimedStoryChapters ?? [];
    const nextMainChapter =
      STORY_CHAPTERS.find((c) => !claimedStoryChapters.includes(c.chapter))?.chapter ?? STORY_CHAPTERS.length;

    const snapshot: PlayerSnapshot = {
      id: row.id,
      name: row.name,
      title: row.title,
      sectId: sect.id,
      secondarySectId: SECT_MAP[row.secondary_sect_id] ? row.secondary_sect_id : 'dao',
      activeSet: row.active_set === 2 ? 2 : 1,
      faction: sect.faction,
      realmIndex: row.realm_index,
      realmSubStage: row.realm_sub_stage,
      tuVi: row.tu_vi,
      tuViMax: getTuViRequired(row.realm_index, row.realm_sub_stage),
      linhThach: row.linh_thach,
      spiritRootId: row.spirit_root_id,
      mapId,
      channel: 1,
      x,
      y,
      dir: 'down',
      moving: false,
      hp: 400, maxHp: 400, mp: 200, maxMp: 200, atk: 40, def: 20, crit: 0.1, combatPower: 400,
      dashCharges: 3, maxDashCharges: 3,
      skillPoints: row.skill_points,
      skillLevels,
      skillRunes: sys.skillRunes ?? {},
      unlockedRunes: sys.unlockedRunes ?? ['lv_toc_hoi'],
      mainCongPhapId: sys.mainCongPhapId ?? 'thai_bach_kiem_kinh',
      subCongPhapId: sys.subCongPhapId ?? null,
      unlockedCongPhaps: sys.unlockedCongPhaps ?? ['thai_bach_kiem_kinh'],
      activeFabaoId: sys.activeFabaoId ?? 'thien_loi_chau',
      unlockedFabaos: sys.unlockedFabaos ?? ['thien_loi_chau'],
      echoSkillUntil: 0,
      phuBaoDurability: sys.phuBaoDurability ?? 65,
      activePetId: sys.activePetId ?? 'cuu_vi_ho',
      unlockedPets: sys.unlockedPets ?? ['cuu_vi_ho'],
      petLevel: sys.petLevel ?? 1,
      abode: sys.abode ?? defaultAbode(),
      claimedQuests: sys.claimedQuests ?? [],
      redeemedCodes: sys.redeemedCodes ?? [],
      fishCaught: sys.fishCaught ?? 0,
      pillsCrafted: sys.pillsCrafted ?? 0,
      khiVan: sys.khiVan ?? 88,
      linhKhoang: sys.linhKhoang ?? 8,
      honKhi: sys.honKhi ?? 90,
      soulSeals: sys.soulSeals ?? { thanh_long: 0, bach_ho: 0, chu_tuoc: 0, huyen_vu: 0 },
      tienKhuFloor: sys.tienKhuFloor ?? 0,
      dailyClaimedDays: sys.dailyClaimedDays ?? [],
      claimedMilestones: sys.claimedMilestones ?? [],
      skillMastery: sys.skillMastery ?? {},
      unreadMails,
      offlineMinutes,
      offlineEarnedTuVi,
      offlineEarnedStone,
      friendIds,
      testChestClaimed: Boolean(sys.testChestClaimed),
      storyChapter: nextMainChapter,
      claimedStoryChapters,
      unlockedTitles: sys.unlockedTitles ?? ['Thanh Vân Tân Đệ Tử'],
      tuLinhTier: sys.tuLinhTier ?? 1,
      bestiary: sys.bestiary ?? {},
      partyId: null,
      partyMembers: [],
      appearance,
      equipped,
      buffAtkUntil: 0, buffDefUntil: 0, buffSpeedUntil: 0, invulnUntil: Date.now() + 2000,
      mounted: false, pkMode: 'peace',
      tutorialStep: row.tutorial_step,
      dummiesHit: row.dummies_hit,
      mobsKilled: row.mobs_killed,
      isGuest: Boolean(user.is_guest),
    };

    const activePlayer: ActivePlayer = {
      ws, userId: user.id, isGuest: Boolean(user.is_guest), snapshot, inventory,
      cooldowns: {}, lastDashRegenAt: Date.now(), lastHpRegenAt: Date.now(),
      lastPetAttackAt: Date.now(), lastOrbitSwordAt: Date.now(), lastTargetMobId: null,
      lastOfflineClaimAt: sys.lastOfflineClaimAt ?? Date.now(),
      lastSavedAt: Date.now(), dirty: false,
    };

    this.recomputeStats(activePlayer, true);
    if (sys.combatPower !== activePlayer.snapshot.combatPower) {
      this.persistPlayer(activePlayer);
    }
    this.players.set(row.id, activePlayer);
    this.socketToCharId.set(ws, row.id);

    const zone = this.getZone(mapId, 1);
    this.sendWelcome(activePlayer, zone);
  }

  private sendWelcome(player: ActivePlayer, zone: ZoneInstance): void {
    const def = MAP_DEFS[zone.mapId];
    this.send(player.ws, {
      type: 'welcome',
      self: player.snapshot,
      inventory: player.inventory,
      cooldowns: player.cooldowns,
      players: this.getZonePlayers(zone.mapId, zone.channel),
      mobs: Array.from(zone.mobs.values()).map((m) => m.snapshot),
      loots: Array.from(zone.loots.values()),
      telegraphs: Array.from(zone.telegraphs.values()).map(({ damage: _d, mobName: _m, ...t }) => t),
      chatHistory: getRecentChatMessages(36),
      worldTimeMs: this.getWorldTimeMs(),
      weather: { kind: def.weatherKind, tempC: def.tempC, label: def.weatherLabel },
      channelCounts: this.getChannelCounts(zone.mapId),
    });
  }

  private getZonePlayers(mapId: MapId, channel: number): PlayerSnapshot[] {
    const list: PlayerSnapshot[] = [];
    for (const p of this.players.values()) {
      if (p.snapshot.mapId === mapId && p.snapshot.channel === channel) list.push(p.snapshot);
    }
    return list;
  }

  private getActiveSectId(s: PlayerSnapshot): SectId {
    return s.activeSet === 1 ? s.sectId : s.secondarySectId;
  }

  private recomputeStats(player: ActivePlayer, refillVitals = false): void {
    const s = player.snapshot;
    const realm = getRealmDef(s.realmIndex);
    const activeSect = getSect(this.getActiveSectId(s));
    const root = getSpiritRoot(s.spiritRootId);
    const subScale = 1 + s.realmSubStage * 0.14;

    let eqHp = 0, eqMp = 0, eqAtk = 0, eqDef = 0, eqCrit = 0;
    for (const item of Object.values(s.equipped)) {
      if (!item?.stats) continue;
      const enhMult = 1 + (item.enhanceLevel ?? 0) * 0.12;
      eqHp += Math.round((item.stats.hp ?? 0) * enhMult);
      eqMp += Math.round((item.stats.mp ?? 0) * enhMult);
      eqAtk += Math.round((item.stats.atk ?? 0) * enhMult);
      eqDef += Math.round((item.stats.def ?? 0) * enhMult);
      eqCrit += item.stats.crit ?? 0;
    }

    // Đồ Giám [U] Bestiary permanent unlocked bonuses
    let codexAtk = 0, codexHp = 0;
    for (const b of BESTIARY_LIST) {
      if ((s.bestiary[b.templateId] ?? 0) > 0) {
        codexAtk += b.bonusAtk;
        codexHp += b.bonusHp;
      }
    }

    // Tụ Hồn — Tứ Linh Hồn Ấn permanent stat bonuses
    let soulAtk = 0, soulHp = 0, soulDef = 0, soulCrit = 0;
    for (const seal of SOUL_SEALS) {
      const lv = s.soulSeals[seal.id] ?? 0;
      if (lv > 0) {
        soulAtk += seal.atkPerLv * lv;
        soulHp += seal.hpPerLv * lv;
        soulDef += seal.defPerLv * lv;
        soulCrit += seal.critPerLv * lv;
      }
    }

    // Unlocked Story Titles permanent bonuses!
    let titleAtk = 0, titleHp = 0;
    for (const tName of s.unlockedTitles) {
      const td = TITLE_DEFS.find((x) => x.name === tName);
      if (td) {
        titleAtk += td.bonusAtk;
        titleHp += td.bonusHp;
      }
    }

    // Pet companion passive stat bonuses
    const pet = PETS.find((p) => p.id === s.activePetId) ?? PETS[0];
    const petScale = 1 + (s.petLevel - 1) * 0.25;
    const petHp = Math.round(pet.bonusHp * petScale) + codexHp + soulHp + titleHp;
    const petAtk = Math.round(pet.bonusAtk * petScale) + codexAtk + soulAtk + titleAtk;
    const petCrit = pet.bonusCrit + soulCrit;

    // Công Pháp Chủ Tu + Phụ Tu (50%)
    const mainCp = CONG_PHAPS.find((c) => c.id === s.mainCongPhapId);
    const subCp = s.subCongPhapId ? CONG_PHAPS.find((c) => c.id === s.subCongPhapId) : null;
    const cpAtkPct = (mainCp?.atkPct ?? 0) + (subCp ? subCp.atkPct * 0.5 : 0);
    const cpHpPct = (mainCp?.hpPct ?? 0) + (subCp ? subCp.hpPct * 0.5 : 0);

    // Pháp Bảo passive bonuses
    const fbHpPct = s.activeFabaoId === 'hon_nguyen_ho_lo' ? 0.15 : 0;
    const fbDefPct = s.activeFabaoId === 'hon_nguyen_ho_lo' ? 0.12 : 0;
    const fbAtkPct = s.activeFabaoId === 'thai_hu_kiem_hoan' ? 0.12 : 0;
    const fbCrit = s.activeFabaoId === 'thien_loi_chau' ? 0.06 : 0;

    const now = Date.now();
    const atkMult = (now < s.buffAtkUntil ? 1.25 : 1.0) * (1 + cpAtkPct + fbAtkPct);
    const defMult = (now < s.buffDefUntil ? 1.4 : 1.0) * (1 + fbDefPct);

    s.faction = activeSect.faction;
    s.maxHp = Math.round((realm.baseHp * subScale + activeSect.bonusHp + eqHp + petHp) * (1 + cpHpPct + fbHpPct));
    s.maxMp = Math.round(realm.baseMp * subScale + activeSect.bonusMp + eqMp);
    s.atk = Math.round((realm.baseAtk * subScale + activeSect.bonusAtk + eqAtk + petAtk) * atkMult);
    s.def = Math.round((realm.baseDef * subScale + activeSect.bonusDef + eqDef + soulDef) * defMult);
    s.crit = Number(Math.min(0.85, 0.05 + activeSect.bonusCrit + root.critBonus + eqCrit + petCrit + fbCrit).toFixed(3));
    s.tuViMax = getTuViRequired(s.realmIndex, s.realmSubStage);
    s.combatPower = Math.round(s.maxHp * 0.6 + s.maxMp * 0.35 + s.atk * 6.5 + s.def * 5.2 + s.crit * 900);

    if (refillVitals) {
      s.hp = s.maxHp;
      s.mp = s.maxMp;
    } else {
      s.hp = clamp(s.hp, 1, s.maxHp);
      s.mp = clamp(s.mp, 0, s.maxMp);
    }
  }

  private handleMove(player: ActivePlayer, x: number, y: number, dir: Direction, moving: boolean): void {
    const s = player.snapshot;
    const clampedX = clamp(x, TILE_SIZE * 2, MAP_WIDTH_PX - TILE_SIZE * 2);
    const clampedY = clamp(y, TILE_SIZE * 2, MAP_HEIGHT_PX - TILE_SIZE * 2);
    if (Math.hypot(clampedX - s.x, clampedY - s.y) > 210) return;
    if (isWorldPosWalkable(s.mapId, clampedX, clampedY)) {
      s.x = clampedX;
      s.y = clampedY;
      // Seamless Walk-Across Map Border Gates!
      const tx = Math.floor(s.x / TILE_SIZE);
      const ty = Math.floor(s.y / TILE_SIZE);
      if (s.mapId === 'thanh_van_thanh' && tx >= 72 && ty >= 27 && ty <= 32) {
        this.handleTeleport(player, 'kinh_cuc_lam', 1, true);
        return;
      }
      if (s.mapId === 'thanh_van_thanh' && tx <= 12 && ty >= 27 && ty <= 32) {
        this.handleTeleport(player, 'vong_nguyet_ho', 1, true);
        return;
      }
      if (s.mapId === 'tu_linh_bi_canh' && ty <= 15 && tx >= 39 && tx <= 45) {
        this.handleTeleport(player, 'thanh_van_thanh', 1, true);
        return;
      }
    }
    s.dir = dir;
    s.moving = moving;
  }

  private handleDash(player: ActivePlayer, dx: number, dy: number): void {
    const s = player.snapshot;
    if (s.dashCharges <= 0) return;
    const len = Math.hypot(dx, dy);
    const nx = len > 0.01 ? dx / len : s.dir === 'left' ? -1 : s.dir === 'right' ? 1 : 0;
    const ny = len > 0.01 ? dy / len : s.dir === 'up' ? -1 : s.dir === 'down' ? 1 : 0;
    const startX = s.x, startY = s.y;
    const dashDist = 148;
    let bestX = s.x, bestY = s.y;
    for (let step = 1; step <= 8; step++) {
      const tx = s.x + nx * (dashDist * (step / 8));
      const ty = s.y + ny * (dashDist * (step / 8));
      if (isWorldPosWalkable(s.mapId, tx, ty)) { bestX = tx; bestY = ty; } else break;
    }
    s.x = bestX; s.y = bestY; s.dashCharges -= 1; s.invulnUntil = Date.now() + 380;
    player.lastDashRegenAt = Date.now();
    this.getZone(s.mapId, s.channel).pendingEvents.push({
      id: uid('ev'), type: 'dash', sourceId: s.id, x: startX, y: startY, tx: bestX, ty: bestY,
      colorPrimary: '#38bdf8', colorSecondary: '#fef08a', timestamp: Date.now(),
    });
  }

  private getSkillRuneModifiers(s: PlayerSnapshot, skillId: string) {
    const ids = s.skillRunes[skillId] ?? [];
    let cdRed = 0, dmgBonus = 0, radBonus = 0, lifesteal = 0, critBonus = 0;
    for (const rid of ids) {
      const lv = LINH_VANS.find((r) => r.id === rid);
      if (!lv) continue;
      cdRed += lv.cdReductionPct ?? 0;
      dmgBonus += lv.dmgBonusPct ?? 0;
      radBonus += lv.radiusBonusPct ?? 0;
      lifesteal += lv.lifestealPct ?? 0;
      critBonus += lv.critBonus ?? 0;
    }
    return { cdRed: Math.min(0.45, cdRed), dmgBonus, radBonus, lifesteal, critBonus };
  }

  private handleCastSkill(player: ActivePlayer, slot: 0 | 1 | 2 | 3 | 4 | 5 | 6, targetId: string | undefined, tx: number, ty: number): void {
    const s = player.snapshot;
    const now = Date.now();
    const activeSectId = this.getActiveSectId(s);
    const sect = getSect(activeSectId);
    const skill = getSkillBySlot(activeSectId, slot);
    if (!isSkillUnlocked(skill, s.skillLevels)) {
      const req = getSkillUnlockRequirement(slot);
      this.send(player.ws, {
        type: 'toast',
        text: `Chiêu [${skill.name}] chưa lĩnh ngộ! Mở Kỹ năng [K] (${req.label}) để học.`,
        tone: 'danger',
      });
      return;
    }
    const runeMod = this.getSkillRuneModifiers(s, skill.id);

    if (now < (player.cooldowns[skill.id] ?? 0)) return;

    if (skill.hpCostPct && skill.hpCostPct > 0) {
      const hpCost = Math.round(s.maxHp * skill.hpCostPct);
      if (s.hp <= hpCost + 10) {
        this.send(player.ws, { type: 'toast', text: 'Sinh lực quá thấp để thi triển Huyết Liêm!', tone: 'danger' });
        return;
      }
      s.hp = Math.max(1, s.hp - hpCost);
    } else if (skill.mpCost > 0) {
      if (s.mp < skill.mpCost) {
        this.send(player.ws, { type: 'toast', text: 'Linh lực không đủ! Nhấn [E] uống Ngọc Lộ.', tone: 'danger' });
        return;
      }
      s.mp -= skill.mpCost;
    }

    const effCd = Math.round(skill.cooldownMs * (1 - runeMod.cdRed));
    player.cooldowns[skill.id] = now + effCd;
    this.send(player.ws, { type: 'cooldowns_sync', cooldowns: player.cooldowns });

    const zone = this.getZone(s.mapId, s.channel);
    let aimX = tx, aimY = ty;
    const lockedMob = targetId ? zone.mobs.get(targetId) : undefined;
    if (lockedMob && !lockedMob.snapshot.dead) {
      aimX = lockedMob.snapshot.x;
      aimY = lockedMob.snapshot.y;
      player.lastTargetMobId = lockedMob.snapshot.id;
    }

    const adx = aimX - s.x, ady = aimY - s.y;
    if (Math.hypot(adx, ady) > 4) {
      if (Math.abs(adx) > Math.abs(ady)) s.dir = adx > 0 ? 'right' : 'left';
      else s.dir = ady > 0 ? 'down' : 'up';
    }

    if (skill.healPct) {
      const healAmt = Math.round(s.maxHp * skill.healPct);
      s.hp = Math.min(s.maxHp, s.hp + healAmt);
      zone.pendingEvents.push({ id: uid('ev'), type: 'heal', sourceId: s.id, targetId: s.id, x: s.x, y: s.y, amount: healAmt, colorPrimary: '#4ade80', timestamp: now });
    }
    if (skill.mpRestorePct && skill.castKind === 'self_buff') s.mp = Math.min(s.maxMp, s.mp + Math.round(s.maxMp * skill.mpRestorePct));
    if (skill.atkBuffPct && skill.buffDurationMs) { s.buffAtkUntil = Math.max(s.buffAtkUntil, now + skill.buffDurationMs); this.recomputeStats(player); }
    if (skill.defBuffPct && skill.buffDurationMs) { s.buffDefUntil = Math.max(s.buffDefUntil, now + skill.buffDurationMs); this.recomputeStats(player); }
    if (skill.speedBuffPct && skill.buffDurationMs) s.buffSpeedUntil = Math.max(s.buffSpeedUntil, now + skill.buffDurationMs);

    const originX = s.x, originY = s.y;
    if (skill.castKind === 'dash_strike') {
      const dist = Math.hypot(adx, ady) || 1;
      const nx = adx / dist, ny = ady / dist;
      const moveDist = Math.min(skill.range + 25, Math.max(110, dist + 28));
      let bestX = s.x, bestY = s.y;
      for (let i = 1; i <= 8; i++) {
        const px = s.x + nx * (moveDist * (i / 8)), py = s.y + ny * (moveDist * (i / 8));
        if (isWorldPosWalkable(s.mapId, px, py)) { bestX = px; bestY = py; } else break;
      }
      s.x = bestX; s.y = bestY; s.invulnUntil = Math.max(s.invulnUntil, now + 280);
    }

    const effRadius = Math.round(skill.radius * (1 + runeMod.radBonus));
    const dToAim = Math.hypot(aimX - originX, aimY - originY);
    let impactX = aimX, impactY = aimY;
    if (dToAim > skill.range + 25 && dToAim > 1) {
      impactX = originX + ((aimX - originX) / dToAim) * (skill.range + 25);
      impactY = originY + ((aimY - originY) / dToAim) * (skill.range + 25);
    }

    // Check Huyền Quang Kính x2 Echo!
    const isEchoed = slot > 0 && now < s.echoSkillUntil;
    if (isEchoed) s.echoSkillUntil = 0;

    zone.pendingEvents.push({
      id: uid('ev'), type: 'skill_vfx', sourceId: s.id, sourceName: s.name, skillId: skill.id, skillName: skill.name,
      sectId: activeSectId, castKind: skill.castKind, x: originX, y: originY,
      tx: skill.castKind === 'dash_strike' ? s.x : impactX, ty: skill.castKind === 'dash_strike' ? s.y : impactY,
      radius: effRadius, colorPrimary: skill.colorPrimary, colorSecondary: skill.colorSecondary, timestamp: now,
    });

    const affected: ActiveMob[] = [];
    for (const mob of zone.mobs.values()) {
      if (mob.snapshot.dead) continue;
      const mx = mob.snapshot.x, my = mob.snapshot.y;
      let hit = false;
      if (skill.castKind === 'self_buff') hit = Math.hypot(mx - s.x, my - s.y) <= effRadius;
      else if (skill.castKind === 'dash_strike' || skill.castKind === 'line_beam') {
        const endX = skill.castKind === 'dash_strike' ? s.x : originX + ((impactX - originX) / (Math.hypot(impactX - originX, impactY - originY) || 1)) * (skill.range + 30);
        const endY = skill.castKind === 'dash_strike' ? s.y : originY + ((impactY - originY) / (Math.hypot(impactX - originX, impactY - originY) || 1)) * (skill.range + 30);
        hit = pointToSegmentDist(mx, my, originX, originY, endX, endY) <= effRadius;
      } else if (skill.castKind === 'melee_arc') hit = Math.hypot(mx - s.x, my - s.y) <= skill.range + 34;
      else hit = Math.hypot(mx - impactX, my - impactY) <= effRadius + 24;
      if (hit) affected.push(mob);
    }
    if (affected.length === 0 && lockedMob && !lockedMob.snapshot.dead && Math.hypot(lockedMob.snapshot.x - originX, lockedMob.snapshot.y - originY) <= skill.range + 56) {
      affected.push(lockedMob);
    }

    const skillLv = getEffectiveSkillLevel(skill, s.skillLevels);
    if (slot > 0) {
      s.skillMastery[skill.id] = Math.min(300, (s.skillMastery[skill.id] ?? 0) + 1);
    }
    const masteryTier = Math.floor((s.skillMastery[skill.id] ?? 0) / 100);
    const lvBonus = 1 + (skillLv - 1) * 0.1 + masteryTier * 0.05 + runeMod.dmgBonus + (s.activeFabaoId === 'thien_loi_chau' ? 0.08 : 0);
    const rootBonus = 1 + getSpiritRoot(s.spiritRootId).skillDmgBonus;
    const lowHpBonus = activeSectId === 'huyet_liem' ? 1 + (1 - s.hp / s.maxHp) * 0.35 : 1;

    let hitAny = false;
    for (const mob of affected) {
      hitAny = true;
      player.lastTargetMobId = mob.snapshot.id;
      if (skill.pullTarget && !mob.snapshot.isDummy) {
        const destX = skill.castKind === 'chain_hook' ? s.x : impactX;
        const destY = skill.castKind === 'chain_hook' ? s.y : impactY;
        const pullX = mob.snapshot.x + (destX - mob.snapshot.x) * 0.62;
        const pullY = mob.snapshot.y + (destY - mob.snapshot.y) * 0.62;
        if (isWorldPosWalkable(s.mapId, pullX, pullY)) { mob.snapshot.x = pullX; mob.snapshot.y = pullY; }
      }

      let extraMult = 1.0;
      let procLabel: string | undefined;
      if (skill.debuff && skill.debuffStacks) {
        const newStacks = this.applyDebuff(mob, skill.debuff, skill.debuffStacks, now);
        if (skill.debuff === 'han_bang' && newStacks >= 3 && !mob.snapshot.isDummy) { mob.frozenUntil = Math.max(mob.frozenUntil, now + 2200); procLabel = 'Đóng Băng!'; }
        if (skill.debuff === 'co_trung' && newStacks >= 5) { this.removeDebuff(mob, 'co_trung'); extraMult += 0.9; procLabel = 'Kim Tàm Nổ Cổ!'; }

        // Real Ngũ Hành 5-Element Reactions (triggered via [F2] weapon swap, party combos, or dual elements!)
        const rx = this.checkElementalReaction(mob, skill.debuff, zone, now);
        if (rx) {
          extraMult += rx.bonusMult;
          procLabel = rx.label;
        }
      }
      if (skill.detonateDebuff) {
        const stacks = this.getDebuffStacks(mob, skill.detonateDebuff);
        if (stacks > 0) {
          extraMult += stacks * (skill.detonateBonusPerStack ?? 0.22);
          this.removeDebuff(mob, skill.detonateDebuff);
          procLabel = `Kích Nổ ${DEBUFF_META[skill.detonateDebuff].label} ×${stacks}`;
        }
      }
      if (skill.freezeMs && !mob.snapshot.isDummy) mob.frozenUntil = Math.max(mob.frozenUntil, now + skill.freezeMs);
      if (skill.rootMs && !mob.snapshot.isDummy) mob.rootedUntil = Math.max(mob.rootedUntil, now + skill.rootMs);

      const totalSkillMult = skill.multiplier * lvBonus * rootBonus * lowHpBonus * extraMult;
      const hitCount = Math.max(1, Math.min(5, skill.hits ?? 1));
      const perHitMult = totalSkillMult / hitCount;
      const firstHitResult = this.applyDamageToMob(player, mob, zone, perHitMult, skill.id, skill.name, procLabel, runeMod.critBonus);

      // Staggered Multi-Hit Strikes (115ms apart for Mưa Kiếm 3 đòn, Kiếm Khí Trảm 3 đòn, Băng Tinh Châm 5 đòn!)
      if (hitCount > 1) {
        const mobRef = mob;
        for (let hi = 1; hi < hitCount; hi++) {
          this.delayedActions.push({
            executeAt: now + hi * 115,
            run: () => {
              if (mobRef.snapshot.dead) return;
              this.applyDamageToMob(player, mobRef, zone, perHitMult, skill.id, skill.name, undefined, runeMod.critBonus);
            },
          });
        }
      }

      // Huyền Quang Kính ×2 Echo delayed second blast!
      if (isEchoed) {
        const mobRef = mob;
        this.delayedActions.push({
          executeAt: now + 260,
          run: () => {
            if (mobRef.snapshot.dead) return;
            this.applyDamageToMob(player, mobRef, zone, skill.multiplier * lvBonus * rootBonus, skill.id, `${skill.name} (×2 Kính)`, 'Huyền Quang ×2!');
          },
        });
      }

      const bleedBonus = this.getDebuffStacks(mob, 'xuat_huyet') > 0 && activeSectId === 'huyet_liem' ? 0.08 : 0;
      const ls = (skill.lifestealPct ?? 0) + bleedBonus + runeMod.lifesteal;
      if (ls > 0 && firstHitResult.damage > 0) s.hp = Math.min(s.maxHp, s.hp + Math.max(4, Math.round(firstHitResult.damage * ls)));

      // Signature Kiếm Ấn -> 0.6s Kiếm Ấn · Trảm detonation (exact match to steps/168/media_0.png!)
      if (skill.delayedCutMs) {
        const mobRef = mob;
        zone.pendingEvents.push({
          id: uid('seal'), type: 'proc', sourceId: s.id, targetId: mobRef.snapshot.id,
          x: mobRef.snapshot.x, y: mobRef.snapshot.y - 26, label: 'Kiếm Ấn', colorPrimary: '#67e8f9', timestamp: now,
        });
        this.delayedActions.push({
          executeAt: now + skill.delayedCutMs,
          run: () => {
            if (mobRef.snapshot.dead) return;
            zone.pendingEvents.push({
              id: uid('kcut'), type: 'skill_vfx', sourceId: s.id, targetId: mobRef.snapshot.id,
              sectId: activeSectId, castKind: 'melee_arc',
              x: mobRef.snapshot.x - 16, y: mobRef.snapshot.y,
              tx: mobRef.snapshot.x + 16, ty: mobRef.snapshot.y,
              radius: 56, colorPrimary: '#38bdf8', colorSecondary: '#fef08a', timestamp: Date.now(),
            });
            this.applyDamageToMob(player, mobRef, zone, skill.multiplier * 0.78 * lvBonus * rootBonus, skill.id, 'Kiếm Ấn · Trảm', 'Kiếm Ấn · Trảm', 0.25);
          },
        });
      }
    }

    if (hitAny && skill.mpRestorePct && skill.castKind !== 'self_buff') {
      const bonusMp = s.activeFabaoId === 'huyen_quang_kinh' ? 1.15 : 1;
      s.mp = Math.min(s.maxMp, s.mp + Math.round(s.maxMp * skill.mpRestorePct * bonusMp));
    }

    if (hitAny && affected.some((m) => m.snapshot.isDummy)) {
      s.dummiesHit += 1;
      if (s.tutorialStep === 2 && s.dummiesHit >= 3) {
        s.tutorialStep = 3;
        s.skillPoints += 1;
        s.linhThach += 60;
        this.send(player.ws, {
          type: 'toast',
          text: 'Hoàn thành Luyện Chiêu Mộc Nhân! +1 Điểm Kỹ Năng & +60 LT — Nhấn [K] để Lĩnh Ngộ Chiêu [2]!',
          tone: 'gold',
        });
      }
      player.dirty = true;
    }
    if (s.tutorialStep === 1 && hitAny && sect.id) {
      s.tutorialStep = 2;
      player.dirty = true;
    }
  }

  private applyDebuff(mob: ActiveMob, type: DebuffType, addStacks: number, now: number): number {
    const existing = mob.snapshot.debuffs.find((d) => d.type === type);
    if (existing) { existing.stacks = Math.min(5, existing.stacks + addStacks); existing.expiresAt = now + 7000; return existing.stacks; }
    const stacks = Math.min(5, addStacks);
    mob.snapshot.debuffs.push({ type, stacks, expiresAt: now + 7000 });
    return stacks;
  }

  private getDebuffStacks(mob: ActiveMob, type: DebuffType): number {
    return mob.snapshot.debuffs.find((d) => d.type === type)?.stacks ?? 0;
  }

  private removeDebuff(mob: ActiveMob, type: DebuffType): void {
    mob.snapshot.debuffs = mob.snapshot.debuffs.filter((d) => d.type !== type);
  }

  private checkElementalReaction(
    mob: ActiveMob,
    incoming: DebuffType,
    zone: ZoneInstance,
    now: number
  ): { bonusMult: number; label: string } | null {
    const has = (d: DebuffType) => this.getDebuffStacks(mob, d) > 0;
    if ((incoming === 'te_liet' && has('thieu_dot')) || (incoming === 'thieu_dot' && has('te_liet'))) {
      this.removeDebuff(mob, incoming === 'te_liet' ? 'thieu_dot' : 'te_liet');
      return { bonusMult: 0.35, label: 'Bạo Lôi Diệm!' };
    }
    if ((incoming === 'han_bang' && has('te_liet')) || (incoming === 'te_liet' && has('han_bang'))) {
      this.applyDebuff(mob, 'vo_giap', 2, now);
      return { bonusMult: 0.25, label: 'Siêu Dẫn Phá Giáp!' };
    }
    if ((incoming === 'thieu_dot' && (has('moc_doc') || has('co_trung'))) || ((incoming === 'moc_doc' || incoming === 'co_trung') && has('thieu_dot'))) {
      return { bonusMult: 0.38, label: 'Liệt Hỏa Phần Độc!' };
    }
    if ((incoming === 'thieu_dot' && has('han_bang')) || (incoming === 'han_bang' && has('thieu_dot'))) {
      this.removeDebuff(mob, 'han_bang');
      return { bonusMult: 0.32, label: 'Dung Băng Bạo Kích!' };
    }
    if (incoming === 'phong_quyen') {
      const other = mob.snapshot.debuffs.find((d) => d.type !== 'phong_quyen');
      if (other) {
        for (const near of zone.mobs.values()) {
          if (near.snapshot.dead || near.snapshot.id === mob.snapshot.id) continue;
          if (Math.hypot(near.snapshot.x - mob.snapshot.x, near.snapshot.y - mob.snapshot.y) <= 135) {
            this.applyDebuff(near, other.type, 1, now);
          }
        }
        return { bonusMult: 0.2, label: `Khuếch Tán ${DEBUFF_META[other.type].short}!` };
      }
    }
    return null;
  }

  private applyDamageToMob(
    player: ActivePlayer, mob: ActiveMob, zone: ZoneInstance, totalMult: number,
    skillId: string, skillName: string, procLabel?: string, extraCrit = 0
  ): { damage: number; crit: boolean } {
    const s = player.snapshot;
    const now = Date.now();
    const teStacks = this.getDebuffStacks(mob, 'te_liet');
    const docStacks = this.getDebuffStacks(mob, 'moc_doc');
    const voGiapStacks = this.getDebuffStacks(mob, 'vo_giap');
    const armorPen = s.activeFabaoId === 'thai_hu_kiem_hoan' ? 0.85 : 1.0;
    const effectiveDef = mob.def * armorPen * Math.max(0.4, 1 - voGiapStacks * 0.1);
    const dmgAmp = 1 + teStacks * 0.05 + docStacks * 0.05;

    const raw = Math.max(8, s.atk * totalMult - effectiveDef * 0.48) * dmgAmp;
    const variance = 0.92 + Math.random() * 0.16;
    const crit = Math.random() < Math.min(0.95, s.crit + extraCrit);
    const damage = Math.max(5, Math.round(raw * variance * (crit ? 1.72 : 1.0)));

    mob.snapshot.hp = Math.max(0, mob.snapshot.hp - damage);
    if (!mob.snapshot.isDummy) mob.snapshot.targetPlayerId = s.id;
    mob.damageContrib.set(s.id, (mob.damageContrib.get(s.id) ?? 0) + damage);

    zone.pendingEvents.push({
      id: uid('dmg'), type: 'damage', sourceId: s.id, targetId: mob.snapshot.id, skillId, skillName,
      x: mob.snapshot.x + (Math.random() - 0.5) * 20, y: mob.snapshot.y - 22, amount: damage, crit, label: procLabel, timestamp: now,
    });
    if (procLabel) {
      zone.pendingEvents.push({ id: uid('proc'), type: 'proc', sourceId: s.id, targetId: mob.snapshot.id, x: mob.snapshot.x, y: mob.snapshot.y - 44, label: procLabel, colorPrimary: '#38bdf8', timestamp: now });
    }
    if (mob.snapshot.isBoss && mob.snapshot.hp > 0) {
      const pct = mob.snapshot.hp / mob.snapshot.maxHp;
      if (pct <= 0.7 && mob.snapshot.phase === 1) {
        mob.snapshot.phase = 2;
        this.emitAnnouncement('thien_dao', 'THIÊN ĐẠO · PHA 2', `${mob.snapshot.name} nổi giận tiến vào Pha 2 — chú ý vòng đỏ dưới chân!`);
      } else if (pct <= 0.3 && mob.snapshot.phase === 2) {
        mob.snapshot.phase = 3;
        this.emitAnnouncement('thien_dao', 'THIÊN ĐẠO · CUỒNG NỘ', `${mob.snapshot.name} bước vào Cuồng Nộ (30% HP) — sẵn sàng [Shift] né đòn!`);
      }
    }
    if (mob.snapshot.hp <= 0) this.handleMobDeath(mob, player, zone);
    return { damage, crit };
  }

  private handleMobDeath(mob: ActiveMob, killer: ActivePlayer, zone: ZoneInstance): void {
    const now = Date.now();
    mob.snapshot.dead = true;
    mob.snapshot.respawnAt = zone.mapId === 'tien_khu_nguc' ? now + 3600000 : now + mob.respawnMs;
    mob.snapshot.targetPlayerId = null;
    mob.snapshot.debuffs = [];
    mob.snapshot.phase = 1;

    // Broadcast pixel shatter + homing Hồn Khí orb event!
    if (!mob.snapshot.isDummy) {
      zone.pendingEvents.push({
        id: uid('mdth'),
        type: 'mob_death',
        sourceId: killer.snapshot.id,
        targetId: mob.snapshot.id,
        x: mob.snapshot.x,
        y: mob.snapshot.y,
        tx: killer.snapshot.x,
        ty: killer.snapshot.y,
        colorPrimary: mob.snapshot.isBoss ? '#fde047' : '#c084fc',
        colorSecondary: mob.snapshot.isBoss ? '#f97316' : '#38bdf8',
        label: mob.snapshot.isBoss ? '+55 Hồn Khí' : '+9 Hồn Khí',
        timestamp: now,
      });
    }

    const nightMult = this.isNightTime() ? 1.15 : 1.0;
    const contributors = Array.from(mob.damageContrib.keys());
    if (!contributors.includes(killer.snapshot.id)) contributors.push(killer.snapshot.id);

    for (const pid of contributors) {
      const p = this.players.get(pid);
      if (!p || p.snapshot.mapId !== zone.mapId || p.snapshot.channel !== zone.channel) continue;
      const root = getSpiritRoot(p.snapshot.spiritRootId);
      const cp = CONG_PHAPS.find((c) => c.id === p.snapshot.mainCongPhapId);
      const partyBoost = p.snapshot.partyId && p.snapshot.partyMembers.length > 1 ? 1.15 : 1.0;
      const tuViBoost = (1 + (cp?.tuViPct ?? 0)) * partyBoost;
      const gainTuVi = Math.round(mob.tuViReward * root.tuViMult * tuViBoost * nightMult);
      const gainStone = Math.round(mob.linhThachReward * nightMult);
      p.snapshot.tuVi = Math.min(p.snapshot.tuViMax * 3, p.snapshot.tuVi + gainTuVi);
      p.snapshot.linhThach += gainStone;
      // Record Đồ Giám [U] Bestiary unlock & kills!
      const prevKills = p.snapshot.bestiary[mob.snapshot.templateId] ?? 0;
      p.snapshot.bestiary[mob.snapshot.templateId] = prevKills + 1;
      if (prevKills === 0) {
        this.recomputeStats(p);
        this.send(p.ws, { type: 'toast', text: `Mở khóa Đồ Giám [U]: [${mob.snapshot.name}] — nhận chỉ số vĩnh viễn!`, tone: 'jade' });
      }
      if (!mob.snapshot.isDummy) {
        p.snapshot.mobsKilled += 1;
        p.snapshot.honKhi += mob.snapshot.isBoss ? 55 : 9;
        if (mob.snapshot.isBoss) {
          p.snapshot.linhKhoang += 4;
          createPlayerMail({
            id: uid('mail'),
            charId: p.snapshot.id,
            sender: 'Thiên Đạo Săn Boss',
            title: `Chiến Công Trảm Boss [${mob.snapshot.name}]`,
            body: `Chúc mừng đạo hữu đã tham gia đánh bại [${mob.snapshot.name}] tại ${MAP_DEFS[zone.mapId].shortName}! Nhận thêm phần thưởng chiến công qua Hòm Thư.`,
            stone: 140,
            tuVi: 260,
            linhKhoang: 4,
            honKhi: 45,
          });
          p.snapshot.unreadMails = countUnreadMails(p.snapshot.id);
        }
        else if (Math.random() < 0.35) p.snapshot.linhKhoang += 1;
        // 25% chance to also drop herb directly into Động Phủ!
        if (Math.random() < (mob.snapshot.isBoss ? 1.0 : 0.28)) {
          const herb = HERBS[Math.min(HERBS.length - 1, Math.floor(mob.snapshot.level / 2))];
          p.snapshot.abode.herbs[herb.id] = (p.snapshot.abode.herbs[herb.id] ?? 0) + (mob.snapshot.isBoss ? 3 : 1);
        }
        if (p.snapshot.tutorialStep === 3 && p.snapshot.mobsKilled >= 5) {
          p.snapshot.tutorialStep = 4;
          p.snapshot.linhThach += 120;
          p.snapshot.skillPoints += 2;
          this.send(p.ws, { type: 'toast', text: 'Hoàn thành Bước 3/4: Săn 5 yêu thú! +120 Linh Thạch & +2 Điểm Kỹ Năng!', tone: 'gold' });
        }
      }
      p.dirty = true;
    }

    if (!mob.snapshot.isDummy) {
      if (Math.random() < (mob.snapshot.isBoss ? 1.0 : 0.36)) {
        const eq = rollEquipmentDrop(mob.snapshot.level, mob.snapshot.isBoss);
        const loot: GroundLoot = {
          id: uid('loot'), x: mob.snapshot.x + (Math.random() - 0.5) * 36, y: mob.snapshot.y + (Math.random() - 0.5) * 24,
          mapId: zone.mapId, channel: zone.channel, ownerId: killer.snapshot.id, item: eq, createdAt: now,
        };
        zone.loots.set(loot.id, loot);
      }
      if (mob.snapshot.isBoss && zone.mapId !== 'tien_khu_nguc') {
        this.emitAnnouncement('di_tuong', 'TRẢM YÊU TRỪ MA', `Đạo hữu ${killer.snapshot.name} cùng đồng đạo vừa hạ gục Boss [${mob.snapshot.name}] tại ${MAP_DEFS[zone.mapId].shortName}!`);
      }
    }

    // Live Playable Dungeon Progress & Floor Clear Celebration!
    if (zone.mapId === 'tien_khu_nguc') {
      const aliveCount = Array.from(zone.mobs.values()).filter((m) => !m.snapshot.dead).length;
      const ks = killer.snapshot;
      if (ks.dungeon) {
        ks.dungeon.remainingMobs = aliveCount;
        if (aliveCount === 0 && !ks.dungeon.cleared) {
          ks.dungeon.cleared = true;
          const floorNum = ks.dungeon.floor;
          const def = TIEN_KHU_FLOORS.find((f) => f.floor === floorNum);
          if (def) {
            const isFirstClear = floorNum > ks.tienKhuFloor;
            if (isFirstClear) ks.tienKhuFloor = floorNum;
            const mult = isFirstClear ? 1.0 : 0.55;
            const gainTuVi = Math.round(def.rewardTuVi * mult);
            const gainStone = Math.round(def.rewardStone * mult);
            const gainHon = Math.round(def.rewardHonKhi * mult);
            const gainOre = Math.max(1, Math.round(def.rewardOre * mult));
            ks.tuVi = Math.min(ks.tuViMax * 3, ks.tuVi + gainTuVi);
            ks.linhThach += gainStone;
            ks.honKhi += gainHon;
            ks.linhKhoang += gainOre;
            // Drop guaranteed rare treasure chest right on the arena floor!
            const eq = rollEquipmentDrop(Math.min(7, 1 + Math.floor(floorNum / 2)), true);
            const loot: GroundLoot = {
              id: uid('loot'), x: mob.snapshot.x, y: mob.snapshot.y,
              mapId: zone.mapId, channel: zone.channel, ownerId: ks.id, item: eq, createdAt: now,
            };
            zone.loots.set(loot.id, loot);
            zone.pendingEvents.push({
              id: uid('tkclr'), type: 'breakthrough', sourceId: ks.id, x: ks.x, y: ks.y,
              colorPrimary: '#f59e0b', colorSecondary: '#fef08a',
              label: `VƯỢT ẢI TIÊN KHƯ · TẦNG ${floorNum}!`, timestamp: now,
            });
            if (isFirstClear && floorNum % 3 === 0) {
              this.emitAnnouncement('thien_dao', 'TIÊN KHƯ THÍ LUYỆN', `Đạo hữu ${ks.name} oanh liệt phá ngục Tầng ${floorNum} Tiên Khư, trảm [${def.guardianName}]!`);
            }
            this.send(killer.ws, {
              type: 'toast',
              text: `Phá ngục Tầng ${floorNum} thành công: +${gainTuVi} Tu Vi · +${gainStone} LT · +${gainHon} Hồn Khí · +${gainOre} Khoáng!`,
              tone: 'gold',
            });
            killer.dirty = true;
            this.persistPlayer(killer);
          }
        }
      }
    }
    mob.damageContrib.clear();
  }

  private handleSwapWeaponSet(player: ActivePlayer): void {
    const s = player.snapshot;
    s.activeSet = s.activeSet === 1 ? 2 : 1;
    const sect = getSect(this.getActiveSectId(s));
    if (!s.skillLevels[sect.skills[1].id]) {
      s.skillLevels[sect.skills[1].id] = 1;
    }
    this.recomputeStats(player);
    player.dirty = true;
    this.send(player.ws, { type: 'toast', text: `Đổi sang Bộ ${s.activeSet}: ${sect.name} (${sect.sectTitle})`, tone: 'jade' });
  }

  private handleSwitchSect(player: ActivePlayer, sectId: SectId, targetSet?: 1 | 2): void {
    if (!SECT_MAP[sectId]) return;
    const s = player.snapshot;
    const setNum = targetSet ?? s.activeSet;
    const prevSectId = setNum === 1 ? s.sectId : s.secondarySectId;
    const prevSect = getSect(prevSectId);
    const nextSect = getSect(sectId);
    // Carry over unlocked slot milestones (slot 1 is always unlocked; unlocked slots 2..6 carry over at Lv.1+)
    s.skillLevels[nextSect.skills[1].id] = Math.max(1, s.skillLevels[nextSect.skills[1].id] ?? 1);
    for (let sl = 2; sl <= 6; sl++) {
      const prevSk = prevSect.skills[sl];
      const nextSk = nextSect.skills[sl];
      if (prevSk && nextSk && (s.skillLevels[prevSk.id] ?? 0) >= 1 && !(s.skillLevels[nextSk.id] >= 1)) {
        s.skillLevels[nextSk.id] = 1;
      }
    }
    if (setNum === 1) s.sectId = sectId; else s.secondarySectId = sectId;
    s.activeSet = setNum;
    if (s.tutorialStep === 1) s.tutorialStep = 2;
    this.recomputeStats(player, false);
    player.dirty = true;
    this.send(player.ws, { type: 'toast', text: `Đã chuyển Bộ ${setNum} sang ${nextSect.name} — Chiêu [1]: ${nextSect.skills[1].name}!`, tone: 'gold' });
  }

  private handleUpgradeSkill(player: ActivePlayer, skillId: string): void {
    const s = player.snapshot;
    let foundSkill = SECTS[0].skills[1];
    for (const sec of SECTS) {
      const hit = sec.skills.find((sk) => sk.id === skillId);
      if (hit) {
        foundSkill = hit;
        break;
      }
    }
    const cur = getEffectiveSkillLevel(foundSkill, s.skillLevels);
    if (cur === 0 && !canUnlockSkillAtRealm(foundSkill.slot, s.realmIndex, s.realmSubStage)) {
      const req = getSkillUnlockRequirement(foundSkill.slot);
      this.send(player.ws, { type: 'toast', text: `Cần đạt [${req.label}] để lĩnh ngộ [${foundSkill.name}]!`, tone: 'danger' });
      return;
    }
    if (s.skillPoints <= 0) {
      this.send(player.ws, { type: 'toast', text: 'Chưa đủ Điểm Kỹ Năng! Đánh Mộc Nhân hoặc Đột Phá Cảnh Giới để nhận thêm.', tone: 'danger' });
      return;
    }
    if (cur >= 10) return;
    s.skillLevels[skillId] = cur + 1;
    s.skillPoints -= 1;
    if (cur === 0) {
      if (s.tutorialStep === 3) {
        s.tutorialStep = 4;
        s.linhThach += 50;
      }
      player.dirty = true;
      this.send(player.ws, {
        type: 'toast',
        text: `Đã Lĩnh Ngộ chiêu mới [${foundSkill.name}] (Phím ${foundSkill.slot})! Hãy mở Bản Đồ [M] xuất thành lịch luyện!`,
        tone: 'gold',
      });
      return;
    }
    player.dirty = true;
    this.send(player.ws, { type: 'toast', text: `Nâng [${foundSkill.name}] lên Cấp ${cur + 1}/10 (+10% uy lực)!`, tone: 'jade' });
  }

  private handleHotkey(player: ActivePlayer, key: 'Z' | 'X' | 'Q' | 'E' | 'R' | 'F' | 'V' | 'N', tx?: number, ty?: number, targetId?: string): void {
    const s = player.snapshot;
    const now = Date.now();
    const zone = this.getZone(s.mapId, s.channel);

    if (key === 'N') {
      s.mounted = !s.mounted;
      this.send(player.ws, { type: 'toast', text: s.mounted ? 'Triệu hồi Linh Thú Ngự Kiếm (+32% tốc độ)!' : 'Thu hồi Tọa Kỵ.', tone: 'jade' });
      return;
    }

    const cdKey = `hk_${key}`;
    if (now < (player.cooldowns[cdKey] ?? 0)) return;

    const consume = (templateId: string): boolean => {
      const it = player.inventory.find((i) => i.templateId === templateId && i.quantity > 0);
      if (!it) return false;
      it.quantity -= 1;
      if (it.quantity <= 0) player.inventory = player.inventory.filter((i) => i.uid !== it.uid);
      this.send(player.ws, { type: 'inventory_sync', inventory: player.inventory, equipped: s.equipped });
      player.dirty = true;
      return true;
    };

    if (key === 'Q') {
      if (!consume('potion_hp')) { this.send(player.ws, { type: 'toast', text: 'Hết Hồi Huyết Hồ Lô! Mua tại Cửa hàng [P].', tone: 'danger' }); return; }
      const amt = Math.round(s.maxHp * 0.42);
      s.hp = Math.min(s.maxHp, s.hp + amt);
      player.cooldowns[cdKey] = now + 2200;
      zone.pendingEvents.push({ id: uid('ev'), type: 'heal', sourceId: s.id, targetId: s.id, x: s.x, y: s.y, amount: amt, colorPrimary: '#ef4444', timestamp: now });
    } else if (key === 'E') {
      if (!consume('potion_mp')) { this.send(player.ws, { type: 'toast', text: 'Hết Tụ Linh Ngọc Lộ! Mua tại Cửa hàng [P].', tone: 'danger' }); return; }
      const amt = Math.round(s.maxMp * 0.48);
      s.mp = Math.min(s.maxMp, s.mp + amt);
      player.cooldowns[cdKey] = now + 2200;
      zone.pendingEvents.push({ id: uid('ev'), type: 'heal', sourceId: s.id, targetId: s.id, x: s.x, y: s.y, amount: amt, colorPrimary: '#3b82f6', label: `+${amt} MP`, timestamp: now });
    } else if (key === 'Z') {
      if (!consume('talisman_thunder')) { this.send(player.ws, { type: 'toast', text: 'Hết Lôi Công Phù!', tone: 'danger' }); return; }
      player.cooldowns[cdKey] = now + 4000;
      const aimX = tx ?? s.x, aimY = ty ?? s.y;
      zone.pendingEvents.push({ id: uid('ev'), type: 'talisman', sourceId: s.id, x: aimX, y: aimY, radius: 130, colorPrimary: '#facc15', colorSecondary: '#38bdf8', label: 'Lôi Công Phù!', timestamp: now });
      for (const mob of zone.mobs.values()) if (!mob.snapshot.dead && Math.hypot(mob.snapshot.x - aimX, mob.snapshot.y - aimY) <= 135) this.applyDamageToMob(player, mob, zone, 2.4, 'talisman_z', 'Lôi Công Phù');
    } else if (key === 'X') {
      if (!consume('talisman_shield')) { this.send(player.ws, { type: 'toast', text: 'Hết Hộ Mệnh Linh Phù!', tone: 'danger' }); return; }
      player.cooldowns[cdKey] = now + 5000;
      s.buffDefUntil = Math.max(s.buffDefUntil, now + 6500);
      const heal = Math.round(s.maxHp * 0.22);
      s.hp = Math.min(s.maxHp, s.hp + heal);
      this.recomputeStats(player);
      zone.pendingEvents.push({ id: uid('ev'), type: 'heal', sourceId: s.id, x: s.x, y: s.y, amount: heal, colorPrimary: '#f97316', label: 'Hộ Mệnh Linh Phù', timestamp: now });
    } else if (key === 'R') {
      // 4 Bản Mệnh Pháp Bảo actives!
      const fb = FABAOS.find((f) => f.id === s.activeFabaoId) ?? FABAOS[0];
      player.cooldowns[cdKey] = now + fb.cooldownMs;
      if (fb.id === 'thien_loi_chau') {
        zone.pendingEvents.push({ id: uid('ev'), type: 'fabao', sourceId: s.id, x: s.x, y: s.y, radius: 185, colorPrimary: fb.colorPrimary, colorSecondary: fb.colorSecondary, label: 'Thiên Lôi Châu!', timestamp: now });
        for (const mob of zone.mobs.values()) {
          if (!mob.snapshot.dead && Math.hypot(mob.snapshot.x - s.x, mob.snapshot.y - s.y) <= 190) {
            this.applyDebuff(mob, 'te_liet', 2, now);
            this.applyDamageToMob(player, mob, zone, 3.1, 'fabao_r', 'Thiên Lôi Châu', 'Cửu Thiên Thần Lôi');
          }
        }
      } else if (fb.id === 'huyen_quang_kinh') {
        s.echoSkillUntil = now + 8000;
        zone.pendingEvents.push({ id: uid('ev'), type: 'fabao', sourceId: s.id, x: s.x, y: s.y, radius: 110, colorPrimary: '#38bdf8', colorSecondary: '#ffffff', label: 'Huyền Quang Kính (×2 Skill)!', timestamp: now });
        this.send(player.ws, { type: 'toast', text: 'Kích hoạt Huyền Quang Kính: Chiêu thức tiếp theo đánh ×2 sát thương!', tone: 'jade' });
      } else if (fb.id === 'thai_hu_kiem_hoan') {
        const mob = (targetId ? zone.mobs.get(targetId) : undefined) ?? Array.from(zone.mobs.values()).find((m) => !m.snapshot.dead && Math.hypot(m.snapshot.x - s.x, m.snapshot.y - s.y) < 340);
        const ix = mob ? mob.snapshot.x : (tx ?? s.x);
        const iy = mob ? mob.snapshot.y : (ty ?? s.y);
        zone.pendingEvents.push({ id: uid('ev'), type: 'fabao', sourceId: s.id, x: ix, y: iy, radius: 120, colorPrimary: '#facc15', colorSecondary: '#38bdf8', label: 'Thái Hư Kiếm Hoàn!', timestamp: now });
        if (mob) {
          this.applyDebuff(mob, 'vo_giap', 3, now);
          this.applyDamageToMob(player, mob, zone, 4.3, 'fabao_r', 'Thái Hư Kiếm Hoàn', 'Xuyên Giáp ×3!');
        }
      } else {
        s.buffDefUntil = Math.max(s.buffDefUntil, now + 8000);
        const hpH = Math.round(s.maxHp * 0.38);
        const mpH = Math.round(s.maxMp * 0.38);
        s.hp = Math.min(s.maxHp, s.hp + hpH);
        s.mp = Math.min(s.maxMp, s.mp + mpH);
        this.recomputeStats(player);
        zone.pendingEvents.push({ id: uid('ev'), type: 'heal', sourceId: s.id, x: s.x, y: s.y, amount: hpH, colorPrimary: '#2dd4bf', label: 'Hỗn Nguyên Hồ Lô!', timestamp: now });
      }
    } else if (key === 'F') {
      // [F] Phù Bảo sealed consumable nuke (uses 5 durability)
      if (s.phuBaoDurability < 5) {
        this.send(player.ws, { type: 'toast', text: 'Phù Bảo đã cạn độ bền! Mua nạp lại tại Cửa hàng [P].', tone: 'danger' });
        return;
      }
      s.phuBaoDurability = Math.max(0, s.phuBaoDurability - 5);
      player.cooldowns[cdKey] = now + 8500;
      const aimX = tx ?? s.x, aimY = ty ?? s.y;
      zone.pendingEvents.push({ id: uid('ev'), type: 'fabao', sourceId: s.id, x: aimX, y: aimY, radius: 165, colorPrimary: '#f97316', colorSecondary: '#fef08a', label: 'Thiên Lôi Phù Bảo!', timestamp: now });
      for (const mob of zone.mobs.values()) {
        if (!mob.snapshot.dead && Math.hypot(mob.snapshot.x - aimX, mob.snapshot.y - aimY) <= 175) {
          this.applyDamageToMob(player, mob, zone, 3.8, 'phubao_f', 'Thiên Lôi Phù Bảo', 'Phù Bảo Khai Ấn!');
        }
      }
      player.dirty = true;
    } else if (key === 'V') {
      if (!consume('talisman_blink')) { this.send(player.ws, { type: 'toast', text: 'Hết Tiểu Na Di Cổ Phù!', tone: 'danger' }); return; }
      player.cooldowns[cdKey] = now + 4500;
      const startX = s.x, startY = s.y;
      const dx = (tx ?? s.x) - s.x, dy = (ty ?? s.y) - s.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = len > 2 ? dx / len : s.dir === 'left' ? -1 : s.dir === 'right' ? 1 : 0;
      const ny = len > 2 ? dy / len : s.dir === 'up' ? -1 : s.dir === 'down' ? 1 : 0;
      let bx = s.x, by = s.y;
      for (let i = 1; i <= 10; i++) {
        const px = s.x + nx * (260 * (i / 10)), py = s.y + ny * (260 * (i / 10));
        if (isWorldPosWalkable(s.mapId, px, py)) { bx = px; by = py; }
      }
      s.x = bx; s.y = by; s.invulnUntil = Math.max(s.invulnUntil, now + 750);
      zone.pendingEvents.push({ id: uid('ev'), type: 'blink', sourceId: s.id, x: startX, y: startY, tx: bx, ty: by, colorPrimary: '#38bdf8', label: 'Tiểu Na Di!', timestamp: now });
    }
    this.send(player.ws, { type: 'cooldowns_sync', cooldowns: player.cooldowns });
  }

  // ==================== NEW THANH VÂN KÝ SYSTEMS HANDLERS ====================
  private handleDivineSense(player: ActivePlayer): void {
    const s = player.snapshot;
    const now = Date.now();
    if (now < (player.cooldowns['divine_sense'] ?? 0)) return;
    player.cooldowns['divine_sense'] = now + 6000;
    const zone = this.getZone(s.mapId, s.channel);
    zone.pendingEvents.push({ id: uid('ds'), type: 'divine_sense', sourceId: s.id, x: s.x, y: s.y, radius: 340, colorPrimary: '#fde047', colorSecondary: '#2dd4bf', label: 'Thần Thức Quét!', timestamp: now });
    const aliveBoss = Array.from(zone.mobs.values()).find((m) => m.snapshot.isBoss && !m.snapshot.dead);
    const others = this.getZonePlayers(s.mapId, s.channel).length - 1;
    const report = aliveBoss
      ? `Thần Thức phát hiện Boss [${aliveBoss.snapshot.name}] tại (${Math.round(aliveBoss.snapshot.x / TILE_SIZE)}, ${Math.round(aliveBoss.snapshot.y / TILE_SIZE)}) · ${others} đạo hữu cùng khu.`
      : `Thần Thức quét toàn khu ${s.channel}: ${Array.from(zone.mobs.values()).filter((m) => !m.snapshot.dead).length} yêu thú · ${others} đạo hữu quanh đây.`;
    this.send(player.ws, { type: 'toast', text: report, tone: 'jade' });
    this.send(player.ws, { type: 'cooldowns_sync', cooldowns: player.cooldowns });
  }

  private handleFishing(player: ActivePlayer): void {
    const s = player.snapshot;
    const now = Date.now();
    if (s.mapId !== 'vong_nguyet_ho' && s.mapId !== 'thanh_van_thanh') {
      this.send(player.ws, { type: 'toast', text: 'Hãy truyền tống tới Vọng Nguyệt Trúc Hồ [M] để buông cần câu cá!', tone: 'danger' });
      return;
    }
    if (now < (player.cooldowns['fish'] ?? 0)) return;
    player.cooldowns['fish'] = now + 3200;
    const caught = rollFishingCatch();
    s.tuVi = Math.min(s.tuViMax * 3, s.tuVi + caught.tuVi);
    s.linhThach += caught.linhThach;
    s.fishCaught += 1;
    s.khiVan = Math.min(1000, s.khiVan + 4);
    if (caught.herbId) s.abode.herbs[caught.herbId] = (s.abode.herbs[caught.herbId] ?? 0) + 1;
    player.dirty = true;
    const zone = this.getZone(s.mapId, s.channel);
    zone.pendingEvents.push({ id: uid('fsh'), type: 'fish_catch', sourceId: s.id, x: s.x, y: s.y - 26, colorPrimary: '#2dd4bf', label: `${caught.name}!`, timestamp: now });
    this.send(player.ws, { type: 'toast', text: `Câu được [${caught.name}]! +${caught.tuVi} Tu Vi · +${caught.linhThach} Linh Thạch${caught.herbId ? ' · +1 Linh Thảo' : ''}`, tone: 'gold' });
    this.send(player.ws, { type: 'cooldowns_sync', cooldowns: player.cooldowns });
  }

  private handleSummonWorldBoss(player: ActivePlayer): void {
    const zone = this.getZone('huyet_vu_quan', player.snapshot.channel);
    const boss = zone.mobs.get('boss_long_uyen');
    if (boss) {
      boss.snapshot.dead = false;
      boss.snapshot.hp = boss.snapshot.maxHp;
      boss.snapshot.phase = 1;
    }
    this.emitAnnouncement('thien_dao', 'BOSS THẾ GIỚI 21:00 XUẤT THẾ', `Long Uyên Hắc Long đã giáng lâm tại Huyết Vụ Quan (Khu ${player.snapshot.channel})! Các đạo hữu mau lập tức truyền tống trảm long!`);
    this.handleTeleport(player, 'huyet_vu_quan', player.snapshot.channel, true);
  }

  private handleAbodePlant(player: ActivePlayer, plotIndex: number, herbId: string): void {
    const s = player.snapshot;
    const herb = HERBS.find((h) => h.id === herbId);
    const plot = s.abode.plots[plotIndex];
    if (!herb || !plot || plot.herbId) return;
    if (s.linhThach < herb.seedCost) { this.send(player.ws, { type: 'toast', text: `Cần ${herb.seedCost} Linh Thạch mua giống ${herb.name}!`, tone: 'danger' }); return; }
    s.linhThach -= herb.seedCost;
    const now = Date.now();
    plot.herbId = herb.id;
    plot.plantedAt = now;
    plot.readyAt = now + herb.growSec * 1000;
    player.dirty = true;
    this.send(player.ws, { type: 'toast', text: `Đã gieo [${herb.name}] ở ô Linh Điền #${plotIndex + 1} (chín sau ${herb.growSec}s).`, tone: 'jade' });
  }

  private handleAbodeAccelerate(player: ActivePlayer, plotIndex: number): void {
    const s = player.snapshot;
    const plot = s.abode.plots[plotIndex];
    if (!plot || !plot.herbId) return;
    if (s.abode.linhLoCount <= 0) { this.send(player.ws, { type: 'toast', text: 'Hết Thanh Linh Dịch! Mua tại Cửa hàng [P] hoặc nhập Giftcode TANTHU.', tone: 'danger' }); return; }
    s.abode.linhLoCount -= 1;
    plot.readyAt = Date.now();
    player.dirty = true;
    this.send(player.ws, { type: 'toast', text: 'Tưới Thanh Linh Dịch từ Linh Lộ Trì — Linh Thảo chín trăm năm tức thì!', tone: 'gold' });
  }

  private handleAbodeHarvest(player: ActivePlayer, plotIndex: number): void {
    const s = player.snapshot;
    const plot = s.abode.plots[plotIndex];
    if (!plot || !plot.herbId) return;
    if (Date.now() < plot.readyAt) { this.send(player.ws, { type: 'toast', text: 'Linh Thảo chưa chín! Đợi thêm hoặc tưới Thanh Linh Dịch.', tone: 'danger' }); return; }
    const herb = HERBS.find((h) => h.id === plot.herbId);
    const yieldQty = Math.random() < 0.35 ? 3 : 2;
    s.abode.herbs[plot.herbId] = (s.abode.herbs[plot.herbId] ?? 0) + yieldQty;
    plot.herbId = null; plot.plantedAt = 0; plot.readyAt = 0;
    player.dirty = true;
    this.send(player.ws, { type: 'toast', text: `Thu hoạch +${yieldQty} [${herb?.name ?? 'Linh Thảo'}]!`, tone: 'jade' });
  }

  private handleAbodeCraftPill(player: ActivePlayer, recipeId: string): void {
    const s = player.snapshot;
    const recipe = PILL_RECIPES.find((r) => r.id === recipeId);
    if (!recipe) return;
    const haveHerb = s.abode.herbs[recipe.herbId] ?? 0;
    if (haveHerb < recipe.herbQty) { this.send(player.ws, { type: 'toast', text: 'Không đủ dược liệu! Trồng ở Linh Điền hoặc săn yêu thu thập.', tone: 'danger' }); return; }
    if (s.linhThach < recipe.stoneCost) { this.send(player.ws, { type: 'toast', text: `Cần ${recipe.stoneCost} Linh Thạch luyện đan!`, tone: 'danger' }); return; }
    if (!recipe.cleansePoison && s.abode.danDoc >= 90) { this.send(player.ws, { type: 'toast', text: 'Đan Độc quá cao (≥90%)! Luyện Thanh Tâm Tẩy Độc Đan trước.', tone: 'danger' }); return; }

    s.abode.herbs[recipe.herbId] = haveHerb - recipe.herbQty;
    s.linhThach -= recipe.stoneCost;
    s.pillsCrafted += 1;

    if (recipe.cleansePoison) {
      s.abode.danDoc = 0;
      s.tuVi = Math.min(s.tuViMax * 3, s.tuVi + recipe.tuViGain);
      this.send(player.ws, { type: 'toast', text: 'Luyện & dùng Thanh Tâm Tẩy Độc Đan: Tẩy sạch 100% Đan Độc!', tone: 'jade' });
    } else {
      const isCuuVan = Math.random() < 0.28;
      const mult = isCuuVan ? 1.6 : 1.0;
      const gain = Math.round(recipe.tuViGain * mult);
      s.tuVi = Math.min(s.tuViMax * 3, s.tuVi + gain);
      s.abode.danDoc = Math.min(100, s.abode.danDoc + recipe.poisonAdd);
      this.send(player.ws, {
        type: 'toast',
        text: isCuuVan
          ? `CỬU VĂN ĐAN VÂN! Luyện thành cực phẩm [${recipe.name}] → +${gain} Tu Vi!`
          : `Luyện thành [${recipe.name}] → hấp thụ +${gain} Tu Vi (+${recipe.poisonAdd}% Đan Độc).`,
        tone: 'gold',
      });
    }
    player.dirty = true;
    this.persistPlayer(player);
  }

  private handleFabaoSelect(player: ActivePlayer, fabaoId: FabaoId): void {
    const s = player.snapshot;
    const fb = FABAOS.find((f) => f.id === fabaoId);
    if (!fb) return;
    if (!s.unlockedFabaos.includes(fabaoId)) {
      if (s.linhThach < fb.unlockCost) { this.send(player.ws, { type: 'toast', text: `Cần ${fb.unlockCost} Linh Thạch luyện chế [${fb.name}]!`, tone: 'danger' }); return; }
      s.linhThach -= fb.unlockCost;
      s.unlockedFabaos.push(fabaoId);
    }
    s.activeFabaoId = fabaoId;
    this.recomputeStats(player);
    player.dirty = true;
    this.send(player.ws, { type: 'toast', text: `Đã trang bị Bản Mệnh Pháp Bảo [${fb.name}] (phím [R])!`, tone: 'gold' });
  }

  private handlePetSelect(player: ActivePlayer, petId: PetId): void {
    const s = player.snapshot;
    const pet = PETS.find((p) => p.id === petId);
    if (!pet) return;
    if (!s.unlockedPets.includes(petId)) {
      if (s.linhThach < pet.unlockCost) { this.send(player.ws, { type: 'toast', text: `Cần ${pet.unlockCost} Linh Thạch thu phục [${pet.name}]!`, tone: 'danger' }); return; }
      s.linhThach -= pet.unlockCost;
      s.unlockedPets.push(petId);
    }
    s.activePetId = petId;
    this.recomputeStats(player);
    player.dirty = true;
    this.send(player.ws, { type: 'toast', text: `Triệu hồi Linh Thú đồng hành [${pet.name}] xuất chiến!`, tone: 'jade' });
  }

  private handlePetUpgrade(player: ActivePlayer): void {
    const s = player.snapshot;
    const cost = 75 * s.petLevel;
    if (s.linhThach < cost) { this.send(player.ws, { type: 'toast', text: `Cần ${cost} Linh Thạch bồi dưỡng Linh Thú lên Cấp ${s.petLevel + 1}!`, tone: 'danger' }); return; }
    s.linhThach -= cost;
    s.petLevel += 1;
    this.recomputeStats(player);
    player.dirty = true;
    this.send(player.ws, { type: 'toast', text: `Linh Thú đột phá lên Cấp ${s.petLevel} (+25% chỉ số & sát thương đồng hành)!`, tone: 'gold' });
  }

  private handleRuneSocket(player: ActivePlayer, skillId: string, slotIndex: 0 | 1 | 2, runeId: string): void {
    const s = player.snapshot;
    const rune = LINH_VANS.find((r) => r.id === runeId);
    if (!rune) return;
    if (!s.unlockedRunes.includes(runeId)) {
      if (s.linhThach < rune.cost) { this.send(player.ws, { type: 'toast', text: `Cần ${rune.cost} Linh Thạch khắc [${rune.name}]!`, tone: 'danger' }); return; }
      s.linhThach -= rune.cost;
      s.unlockedRunes.push(runeId);
    }
    const arr = [...(s.skillRunes[skillId] ?? ['', '', ''])];
    arr[slotIndex] = runeId;
    s.skillRunes[skillId] = arr;
    player.dirty = true;
    this.send(player.ws, { type: 'toast', text: `Đã khảm [${rune.name}] vào Khiếu #${slotIndex + 1}!`, tone: 'jade' });
  }

  private handleCongPhapEquip(player: ActivePlayer, congPhapId: string, role: 'main' | 'sub'): void {
    const s = player.snapshot;
    const cp = CONG_PHAPS.find((c) => c.id === congPhapId);
    if (!cp) return;
    if (!s.unlockedCongPhaps.includes(congPhapId)) {
      if (s.linhThach < cp.cost) { this.send(player.ws, { type: 'toast', text: `Cần ${cp.cost} Linh Thạch lĩnh ngộ [${cp.name}]!`, tone: 'danger' }); return; }
      s.linhThach -= cp.cost;
      s.unlockedCongPhaps.push(congPhapId);
    }
    if (role === 'main') s.mainCongPhapId = congPhapId; else s.subCongPhapId = congPhapId;
    this.recomputeStats(player);
    player.dirty = true;
    this.send(player.ws, { type: 'toast', text: `Vận chuyển ${role === 'main' ? 'Chủ Tu' : 'Phụ Tu'}: [${cp.name}]!`, tone: 'gold' });
  }

  private handleQuestClaim(player: ActivePlayer, questId: string): void {
    const s = player.snapshot;
    if (s.claimedQuests.includes(questId)) return;
    const q = QUESTS.find((x) => x.id === questId);
    if (!q) return;
    const curVal =
      q.metric === 'dummiesHit' ? s.dummiesHit :
      q.metric === 'mobsKilled' ? s.mobsKilled :
      q.metric === 'realmIndex' ? s.realmIndex :
      q.metric === 'fishCaught' ? s.fishCaught : s.pillsCrafted;
    if (curVal < q.target) { this.send(player.ws, { type: 'toast', text: `Chưa hoàn thành mục tiêu (${curVal}/${q.target}).`, tone: 'danger' }); return; }
    s.claimedQuests.push(questId);
    s.linhThach += q.rewardStone;
    s.tuVi = Math.min(s.tuViMax * 3, s.tuVi + q.rewardTuVi);
    if (q.rewardSkillPoints) s.skillPoints += q.rewardSkillPoints;
    player.dirty = true;
    this.persistPlayer(player);
    this.send(player.ws, { type: 'toast', text: `Nhận thưởng Tiên Lộ [${q.title}]: +${q.rewardStone} LT · +${q.rewardTuVi} Tu Vi!`, tone: 'gold' });
  }

  private handleShopBuy(player: ActivePlayer, offerId: string): void {
    const s = player.snapshot;
    const offer = SHOP_OFFERS.find((o) => o.id === offerId);
    if (!offer) return;

    const unlockedCos = s.appearance.unlockedCosmetics ?? [];
    const isCosmeticOrMount = offer.category === 'fashion' || offer.category === 'mount';
    const alreadyOwned = isCosmeticOrMount && unlockedCos.includes(offerId);
    const effectiveCost = alreadyOwned ? 0 : offer.cost;

    if (s.linhThach < effectiveCost) {
      this.send(player.ws, { type: 'toast', text: `Cần ${effectiveCost} Linh Thạch!`, tone: 'danger' });
      return;
    }
    s.linhThach -= effectiveCost;
    if (isCosmeticOrMount && !alreadyOwned) {
      s.appearance = { ...s.appearance, unlockedCosmetics: [...unlockedCos, offerId] };
    }

    const addStack = (templateId: string, name: string, kind: InventoryItem['kind'], qty: number, desc: string, iconColor: string) => {
      const existing = player.inventory.find((i) => i.templateId === templateId);
      if (existing) existing.quantity += qty;
      else player.inventory.push({ uid: makeUid('sh'), templateId, name, kind, rarity: 'linh', levelReq: 0, powerScore: 0, quantity: qty, desc, iconColor });
    };

    if (offerId === 'buy_hp_pack') addStack('potion_hp', 'Hồi Huyết Hồ Lô', 'consumable', 10, 'Phím [Q]: Hồi ngay 42% Sinh Lực.', '#ef4444');
    else if (offerId === 'buy_mp_pack') addStack('potion_mp', 'Tụ Linh Ngọc Lộ', 'consumable', 10, 'Phím [E]: Hồi ngay 48% Linh Lực.', '#3b82f6');
    else if (offerId === 'buy_tal_pack') {
      addStack('talisman_thunder', 'Lôi Công Phù', 'talisman', 5, 'Phím [Z]: Thiên lôi 240% Công.', '#facc15');
      addStack('talisman_shield', 'Hộ Mệnh Linh Phù', 'talisman', 4, 'Phím [X]: +50% Thủ 6s & hồi 22% HP.', '#f97316');
      addStack('talisman_blink', 'Tiểu Na Di Cổ Phù', 'talisman', 4, 'Phím [V]: Dịch chuyển 260px + 0.75s miễn thương.', '#38bdf8');
    } else if (offerId === 'buy_phu_bao') {
      s.phuBaoDurability = Math.min(100, s.phuBaoDurability + 50);
    } else if (offerId === 'buy_linh_lo') {
      s.abode.linhLoCount += 5;
    } else if (offerId === 'buy_herb_bag') {
      s.abode.herbs.thanh_linh_thao = (s.abode.herbs.thanh_linh_thao ?? 0) + 2;
      s.abode.herbs.tu_van_chi = (s.abode.herbs.tu_van_chi ?? 0) + 2;
      s.abode.herbs.huyet_lien_hoa = (s.abode.herbs.huyet_lien_hoa ?? 0) + 2;
    } else if (offerId === 'buy_thanh_van_dan') {
      s.tuVi = Math.min(s.tuViMax * 3, s.tuVi + 420);
    } else if (offerId === 'buy_ban_dao') {
      s.tuVi = Math.min(s.tuViMax * 3, s.tuVi + 650);
      s.hp = s.maxHp;
      s.mp = s.maxMp;
    } else if (offerId === 'cos_gown_bich_ngoc') {
      s.appearance = { ...s.appearance, robeStyle: 2, robeColor: '#d1fae5', trimColor: '#14b8a6' };
    } else if (offerId === 'cos_robe_tu_kim_de') {
      s.appearance = { ...s.appearance, robeStyle: 4, robeColor: '#451a03', trimColor: '#facc15', crownStyle: 2 };
    } else if (offerId === 'cos_armor_huyet_phuong') {
      s.appearance = { ...s.appearance, robeStyle: 3, robeColor: '#2a0a18', trimColor: '#f43f5e', crownStyle: 3 };
    } else if (offerId === 'wing_frost') {
      s.appearance = { ...s.appearance, wingSkin: s.appearance.wingSkin === 'frost' ? undefined : 'frost' };
    } else if (offerId === 'wing_demon') {
      s.appearance = { ...s.appearance, wingSkin: s.appearance.wingSkin === 'demon' ? undefined : 'demon' };
    } else if (offerId === 'wing_jade') {
      s.appearance = { ...s.appearance, wingSkin: s.appearance.wingSkin === 'jade' ? undefined : 'jade' };
    } else if (offerId === 'wing_sword_wheel') {
      s.appearance = { ...s.appearance, wingSkin: s.appearance.wingSkin === 'sword_wheel' ? undefined : 'sword_wheel' };
    } else if (offerId === 'mnt_thai_at_kiem') {
      s.appearance = { ...s.appearance, mountSkin: 'sword' };
      s.mounted = true;
    } else if (offerId === 'mnt_hoa_ky_lan') {
      s.appearance = { ...s.appearance, mountSkin: 'qilin' };
      s.mounted = true;
    } else if (offerId === 'mnt_loi_bach_ho') {
      s.appearance = { ...s.appearance, mountSkin: 'tiger' };
      s.mounted = true;
    } else if (offerId === 'mnt_bach_tien_hac') {
      s.appearance = { ...s.appearance, mountSkin: 'crane' };
      s.mounted = true;
    } else if (offerId === 'mnt_kim_lien_toa') {
      s.appearance = { ...s.appearance, mountSkin: 'lotus' };
      s.mounted = true;
    }

    player.dirty = true;
    this.persistPlayer(player);
    this.send(player.ws, { type: 'inventory_sync', inventory: player.inventory, equipped: s.equipped });
    this.send(player.ws, {
      type: 'toast',
      text: isCosmeticOrMount
        ? `Đã trang bị [${offer.name}] từ Vạn Bảo Các!`
        : `Đã mua [${offer.name}] tại Vạn Bảo Các!`,
      tone: 'jade',
    });
  }

  private handleRedeemGiftcode(player: ActivePlayer, rawCode: string): void {
    const s = player.snapshot;
    const code = rawCode.trim().toUpperCase();
    const def = GIFTCODES[code];
    if (!def) { this.send(player.ws, { type: 'toast', text: `Giftcode "${code}" không hợp lệ! Thử: TANTHU, BETA0812, KHAIMOTHANHVAN`, tone: 'danger' }); return; }
    if (s.redeemedCodes.includes(code)) { this.send(player.ws, { type: 'toast', text: `Đạo hữu đã nhận Giftcode [${code}] rồi!`, tone: 'danger' }); return; }
    s.redeemedCodes.push(code);
    s.linhThach += def.stone;
    s.tuVi = Math.min(s.tuViMax * 3, s.tuVi + def.tuVi);
    s.skillPoints += def.skillPoints;
    s.abode.linhLoCount += def.linhLo;
    player.dirty = true;
    this.persistPlayer(player);
    this.send(player.ws, { type: 'toast', text: `Nhận [${def.label}]: +${def.stone} LT · +${def.tuVi} Tu Vi · +${def.skillPoints} ĐKN · +${def.linhLo} Thanh Linh Dịch!`, tone: 'gold' });
  }

  private handleEnhanceSlot(player: ActivePlayer, slot: keyof EquippedGear): void {
    const s = player.snapshot;
    const item = s.equipped[slot];
    if (!item) { this.send(player.ws, { type: 'toast', text: 'Ô trang bị này đang trống!', tone: 'danger' }); return; }
    const curLv = item.enhanceLevel ?? 0;
    if (curLv >= 12) { this.send(player.ws, { type: 'toast', text: `[${item.name}] đã đạt Cường Hóa đỉnh phong +12!`, tone: 'gold' }); return; }
    const stoneCost = 35 + curLv * 25;
    const oreCost = 2 + curLv;
    if (s.linhThach < stoneCost || s.linhKhoang < oreCost) {
      this.send(player.ws, { type: 'toast', text: `Cần ${stoneCost} Linh Thạch & ${oreCost} Linh Khoáng (đào [Khoáng] hoặc săn Boss)!`, tone: 'danger' });
      return;
    }
    s.linhThach -= stoneCost;
    s.linhKhoang -= oreCost;
    item.enhanceLevel = curLv + 1;
    item.powerScore = Math.round(calcItemPower(item.stats) * (1 + item.enhanceLevel * 0.12));
    this.recomputeStats(player);
    player.dirty = true;
    this.persistPlayer(player);
    this.send(player.ws, { type: 'inventory_sync', inventory: player.inventory, equipped: s.equipped });
    this.send(player.ws, { type: 'toast', text: `Rèn Cường Hóa thành công: [${item.name} +${item.enhanceLevel}] (+12% toàn chỉ số)!`, tone: 'gold' });
  }

  private handleOptimizeGear(player: ActivePlayer): void {
    const s = player.snapshot;
    const slots: Array<keyof EquippedGear> = ['weapon', 'robe', 'crown', 'pendant', 'boots'];
    let swapped = 0;
    for (const sl of slots) {
      let bestIdx = -1;
      let bestScore = s.equipped[sl]?.powerScore ?? -1;
      player.inventory.forEach((it, idx) => {
        if (it.kind === 'equipment' && it.slot === sl && it.powerScore > bestScore) {
          bestScore = it.powerScore;
          bestIdx = idx;
        }
      });
      if (bestIdx !== -1) {
        const picked = player.inventory.splice(bestIdx, 1)[0];
        const prev = s.equipped[sl];
        if (prev) player.inventory.push(prev);
        s.equipped[sl] = picked;
        swapped += 1;
      }
    }
    if (swapped === 0) {
      this.send(player.ws, { type: 'toast', text: 'Trang bị hiện tại đã tối ưu Lực Chiến cao nhất!', tone: 'jade' });
      return;
    }
    this.recomputeStats(player);
    player.dirty = true;
    this.persistPlayer(player);
    this.send(player.ws, { type: 'inventory_sync', inventory: player.inventory, equipped: s.equipped });
    this.send(player.ws, { type: 'toast', text: `Tối ưu đồ thành công (${swapped} món mạnh hơn) · Lực Chiến: ${s.combatPower}!`, tone: 'gold' });
  }

  private handleInteractProp(player: ActivePlayer, propId: string): void {
    const s = player.snapshot;
    const now = Date.now();
    const def = MAP_DEFS[s.mapId];
    const prop = def.props.find((p) => p.id === propId);
    if (!prop) return;
    const cdKey = `prop_${propId}`;
    if (now < (player.cooldowns[cdKey] ?? 0)) {
      const rem = Math.ceil(((player.cooldowns[cdKey] ?? 0) - now) / 1000);
      this.send(player.ws, { type: 'toast', text: `Đang tụ lại linh khí (${rem}s)...`, tone: 'danger' });
      return;
    }
    const zone = this.getZone(s.mapId, s.channel);
    if (prop.kind === 'crystal_ore') {
      player.cooldowns[cdKey] = now + 12000;
      const oreGain = 2 + Math.floor(Math.random() * 3);
      const stoneGain = 25 + Math.floor(Math.random() * 25);
      s.linhKhoang += oreGain;
      s.linhThach += stoneGain;
      player.dirty = true;
      zone.pendingEvents.push({ id: uid('mine'), type: 'fish_catch', sourceId: s.id, x: prop.tx * TILE_SIZE, y: prop.ty * TILE_SIZE - 24, colorPrimary: '#38bdf8', label: `+${oreGain} Linh Khoáng`, timestamp: now });
      this.send(player.ws, { type: 'toast', text: `Khai khoáng thành công: +${oreGain} Linh Khoáng (dùng Rèn +1..+12) & +${stoneGain} Linh Thạch!`, tone: 'jade' });
    } else if (prop.kind === 'sword_stele') {
      player.cooldowns[cdKey] = now + 20000;
      const tuViGain = Math.max(85, Math.round(s.tuViMax * 0.25));
      s.tuVi = Math.min(s.tuViMax * 3, s.tuVi + tuViGain);
      s.buffAtkUntil = Math.max(s.buffAtkUntil, now + 15000);
      this.recomputeStats(player);
      player.dirty = true;
      zone.pendingEvents.push({ id: uid('stele'), type: 'divine_sense', sourceId: s.id, x: s.x, y: s.y, radius: 140, colorPrimary: '#38bdf8', label: 'Cảm Ngộ Kiếm Ý!', timestamp: now });
      this.send(player.ws, { type: 'toast', text: `Cảm Ngộ Kiếm Ý Cổ Bi: +${tuViGain} Tu Vi & +25% Công kích trong 15s!`, tone: 'gold' });
    } else if (prop.kind === 'resonance_altar') {
      player.cooldowns[cdKey] = now + 25000;
      const tuViGain = Math.max(95, Math.round(s.tuViMax * 0.3));
      s.tuVi = Math.min(s.tuViMax * 3, s.tuVi + tuViGain);
      s.hp = s.maxHp;
      s.mp = s.maxMp;
      s.buffDefUntil = Math.max(s.buffDefUntil, now + 20000);
      this.recomputeStats(player);
      player.dirty = true;
      zone.pendingEvents.push({ id: uid('altar'), type: 'divine_sense', sourceId: s.id, x: s.x, y: s.y, radius: 165, colorPrimary: '#fde047', label: 'Tụ Linh Cảm Ứng!', timestamp: now });
      this.send(player.ws, { type: 'toast', text: `Tọa Thiền Cảm Ứng Linh Đàn: +${tuViGain} Tu Vi, hồi đầy HP/MP & Hộ Thuẫn 20s!`, tone: 'gold' });
    } else if (prop.kind === 'treasure_sampan') {
      player.cooldowns[cdKey] = now + 30000;
      const stoneGain = 35 + Math.floor(Math.random() * 35);
      const tuViGain = 50 + Math.floor(Math.random() * 40);
      s.linhThach += stoneGain;
      s.tuVi = Math.min(s.tuViMax * 3, s.tuVi + tuViGain);
      s.abode.linhLoCount += 1;
      player.dirty = true;
      zone.pendingEvents.push({ id: uid('sampan'), type: 'fish_catch', sourceId: s.id, x: prop.tx * TILE_SIZE, y: prop.ty * TILE_SIZE - 18, colorPrimary: '#fde047', label: `+${stoneGain} LT · +1 Linh Dịch`, timestamp: now });
      this.send(player.ws, { type: 'toast', text: `Khám phá Bảo Thuyền Linh Quyển: +${stoneGain} Linh Thạch, +${tuViGain} Tu Vi & +1 Thanh Linh Dịch!`, tone: 'gold' });
    }
    this.send(player.ws, { type: 'cooldowns_sync', cooldowns: player.cooldowns });
  }

  private handlePartyAction(player: ActivePlayer, action: 'create' | 'join' | 'leave', targetId?: string): void {
    const s = player.snapshot;
    if (action === 'leave' && s.partyId) {
      const party = this.parties.get(s.partyId);
      if (party) {
        party.memberIds = party.memberIds.filter((id) => id !== s.id);
        if (party.memberIds.length === 0) this.parties.delete(party.id);
        else if (party.leaderId === s.id) party.leaderId = party.memberIds[0];
      }
      s.partyId = null;
      s.partyMembers = [];
      this.syncAllParties();
      this.send(player.ws, { type: 'toast', text: 'Đã rời khỏi Tổ Đội.', tone: 'gold' });
      return;
    }
    if (action === 'create') {
      if (s.partyId) return;
      const pid = uid('pty');
      this.parties.set(pid, { id: pid, leaderId: s.id, memberIds: [s.id] });
      s.partyId = pid;
      this.syncAllParties();
      this.send(player.ws, { type: 'toast', text: 'Đã lập Tổ Đội (tối đa 4 người · +15% Tu Vi khi cùng săn yêu)!', tone: 'jade' });
      return;
    }
    if (action === 'join') {
      // Join specific party or first open party (<4 members)
      const targetParty = targetId
        ? this.parties.get(targetId)
        : Array.from(this.parties.values()).find((p) => p.memberIds.length < 4 && !p.memberIds.includes(s.id));
      if (!targetParty || targetParty.memberIds.length >= 4) {
        this.send(player.ws, { type: 'toast', text: 'Chưa có Tổ Đội trống nào — hãy bấm Lập Tổ Đội mới!', tone: 'danger' });
        return;
      }
      if (s.partyId) this.handlePartyAction(player, 'leave');
      targetParty.memberIds.push(s.id);
      s.partyId = targetParty.id;
      this.syncAllParties();
      this.send(player.ws, { type: 'toast', text: `Đã gia nhập Tổ Đội (${targetParty.memberIds.length}/4 đạo hữu · +15% Tu Vi)!`, tone: 'jade' });
    }
  }

  private syncAllParties(): void {
    for (const p of this.players.values()) {
      const pid = p.snapshot.partyId;
      if (!pid) { p.snapshot.partyMembers = []; continue; }
      const party = this.parties.get(pid);
      if (!party) { p.snapshot.partyId = null; p.snapshot.partyMembers = []; continue; }
      p.snapshot.partyMembers = party.memberIds
        .map((mid) => this.players.get(mid))
        .filter((m): m is ActivePlayer => Boolean(m))
        .map((m) => ({
          id: m.snapshot.id,
          name: m.snapshot.name,
          hp: m.snapshot.hp,
          maxHp: m.snapshot.maxHp,
          realmIndex: m.snapshot.realmIndex,
          sectId: this.getActiveSectId(m.snapshot),
          mapId: m.snapshot.mapId,
          isLeader: party.leaderId === m.snapshot.id,
        }));
    }
  }

  private handleTeleport(player: ActivePlayer, mapId: MapId, channel?: number, freeSwitch = false): void {
    const def = MAP_DEFS[mapId];
    if (!def) return;
    const s = player.snapshot;
    const targetChannel = clamp(channel ?? s.channel, 1, MAX_CHANNELS);
    if (!freeSwitch && mapId !== s.mapId && def.teleportCost > 0) {
      if (s.linhThach < def.teleportCost) { this.send(player.ws, { type: 'toast', text: `Cần ${def.teleportCost} Linh Thạch kích hoạt Truyền Tống Trận!`, tone: 'danger' }); return; }
      s.linhThach -= def.teleportCost;
    }
    if (s.mapId === 'tien_khu_nguc' && mapId !== 'tien_khu_nguc') {
      this.zones.delete(`tien_khu_nguc:${s.channel}`);
      s.dungeon = null;
    }
    s.mapId = mapId;
    s.channel = targetChannel;
    if (!freeSwitch || s.mapId === 'huyet_vu_quan') {
      s.x = def.spawnTx * TILE_SIZE + TILE_SIZE * 0.5;
      s.y = def.spawnTy * TILE_SIZE + TILE_SIZE * 0.5;
    }
    s.hp = Math.max(s.hp, Math.round(s.maxHp * 0.5));
    s.invulnUntil = Math.max(s.invulnUntil, Date.now() + 2500);
    player.lastTargetMobId = null;
    player.dirty = true;
    const zone = this.getZone(mapId, targetChannel);
    this.sendWelcome(player, zone);
    if (!def.isSafe && def.minRealmIndex > s.realmIndex + 1) {
      this.send(player.ws, {
        type: 'toast',
        text: `Cảnh báo: ${def.name} thuộc [${def.realmTierLabel}] — yêu ma hung hiểm, nhớ dùng [Shift] lướt né!`,
        tone: 'danger',
      });
    } else {
      this.send(player.ws, { type: 'toast', text: `Truyền tống tới ${def.name} · Khu ${targetChannel}`, tone: 'jade' });
    }
  }

  private handlePickupLoot(player: ActivePlayer, lootId: string): void {
    const s = player.snapshot;
    const zone = this.getZone(s.mapId, s.channel);
    const loot = zone.loots.get(lootId);
    if (!loot || Math.hypot(loot.x - s.x, loot.y - s.y) > 180) return;
    zone.loots.delete(lootId);
    if (loot.linhThach) s.linhThach += loot.linhThach;
    let quickEquip: InventoryItem | undefined;
    if (loot.item) {
      player.inventory.push(loot.item);
      if (loot.item.kind === 'equipment' && loot.item.slot) {
        const current = s.equipped[loot.item.slot];
        if (!current || loot.item.powerScore > current.powerScore) quickEquip = loot.item;
      }
      this.send(player.ws, { type: 'inventory_sync', inventory: player.inventory, equipped: s.equipped, quickEquip });
      this.send(player.ws, { type: 'toast', text: `Nhặt được [${loot.item.name}] (+${loot.item.powerScore} Lực Chiến)!`, tone: 'gold' });
    }
    player.dirty = true;
  }

  private handleEquipItem(player: ActivePlayer, itemUid: string): void {
    const idx = player.inventory.findIndex((i) => i.uid === itemUid);
    if (idx === -1) return;
    const item = player.inventory[idx];
    if (item.kind !== 'equipment' || !item.slot) return;
    const prev = player.snapshot.equipped[item.slot];
    player.inventory.splice(idx, 1);
    if (prev) player.inventory.push(prev);
    player.snapshot.equipped[item.slot] = item;
    this.recomputeStats(player);
    player.dirty = true;
    this.persistPlayer(player);
    this.send(player.ws, { type: 'inventory_sync', inventory: player.inventory, equipped: player.snapshot.equipped });
    this.send(player.ws, { type: 'toast', text: `Đã trang bị [${item.name}] · Lực Chiến: ${player.snapshot.combatPower}`, tone: 'jade' });
  }

  private handleSellItem(player: ActivePlayer, itemUid: string): void {
    const idx = player.inventory.findIndex((i) => i.uid === itemUid);
    if (idx === -1) return;
    const item = player.inventory[idx];
    if (item.kind !== 'equipment') return;
    const value = Math.max(15, Math.round(item.powerScore * 0.16));
    player.inventory.splice(idx, 1);
    player.snapshot.linhThach += value;
    player.dirty = true;
    this.send(player.ws, { type: 'inventory_sync', inventory: player.inventory, equipped: player.snapshot.equipped });
    this.send(player.ws, { type: 'toast', text: `Bán [${item.name}] thu về +${value} Linh Thạch.`, tone: 'gold' });
  }

  private handleBreakthrough(player: ActivePlayer): void {
    const s = player.snapshot;
    if (s.tuVi < s.tuViMax) { this.send(player.ws, { type: 'toast', text: `Tu Vi chưa viên mãn (${s.tuVi}/${s.tuViMax}).`, tone: 'danger' }); return; }
    const curRealm = getRealmDef(s.realmIndex);
    let isMajor = false;
    s.tuVi -= s.tuViMax;
    if (s.realmSubStage + 1 < curRealm.subStageCount) { s.realmSubStage += 1; s.skillPoints += 1; }
    else if (s.realmIndex + 1 < REALMS.length) { s.realmIndex += 1; s.realmSubStage = 0; s.skillPoints += 3; isMajor = true; }
    else { this.send(player.ws, { type: 'toast', text: 'Đạo hữu đã đạt Đại La Kim Tiên Đỉnh Phong!', tone: 'gold' }); return; }

    if (s.tutorialStep === 4) s.tutorialStep = 5;
    this.recomputeStats(player, true);
    player.dirty = true;
    this.persistPlayer(player);

    const newLabel = formatRealmLabel(s.realmIndex, s.realmSubStage);
    this.getZone(s.mapId, s.channel).pendingEvents.push({
      id: uid('bt'), type: 'breakthrough', sourceId: s.id, x: s.x, y: s.y,
      colorPrimary: '#fde047', colorSecondary: '#38bdf8',
      label: isMajor ? `ĐỘ KIẾP THÀNH CÔNG · ${getRealmDef(s.realmIndex).name}!` : `ĐỘT PHÁ · ${newLabel}!`,
      timestamp: Date.now(),
    });
    if (isMajor) {
      const nextRealm = getRealmDef(s.realmIndex);
      this.emitAnnouncement('di_tuong', 'THIÊN ĐỊA DỊ TƯỢNG · ĐẠI CẢNH GIỚI', `Cửu Thiên Lôi Kiếp hạ xuống! Đạo hữu ${s.name} độ kiếp thành công bước vào [${nextRealm.name}]!`);
      this.recordSystemChat(`Đạo hữu ${s.name} vượt qua ${curRealm.tribulationName}, đột phá Đại Cảnh Giới [${nextRealm.name}]!`);
    } else {
      this.send(player.ws, { type: 'toast', text: `Đột phá thành công lên ${newLabel}! +1 Điểm Kỹ Năng & hồi đầy Sinh/Linh lực.`, tone: 'gold' });
    }
  }

  private handleNpcAction(player: ActivePlayer, npcId: string, action: string, payload?: string): void {
    const s = player.snapshot;
    if (npcId === 'npc_a_nghien' && action === 'restock') {
      this.handleShopBuy(player, 'buy_tal_pack');
      return;
    }
    if (npcId === 'npc_ly_moc' && action === 'claim_starter_weapon' && payload) {
      const sectId = payload as SectId;
      if (!SECT_MAP[sectId]) return;
      this.handleSwitchSect(player, sectId, 1);
      if (s.tutorialStep === 1) {
        s.tutorialStep = 2;
        s.linhThach += 40;
        this.send(player.ws, { type: 'toast', text: `Nhận Binh Khí Tân Thủ [${SECT_MAP[sectId].starterWeaponName}] thành công! Thử chiêu lên Mộc Nhân ngay.`, tone: 'gold' });
      }
      player.dirty = true;
    }
  }

  private handleSoulUpgrade(player: ActivePlayer, sealId: string): void {
    const s = player.snapshot;
    const seal = SOUL_SEALS.find((x) => x.id === sealId);
    if (!seal) return;
    const curLv = s.soulSeals[seal.id] ?? 0;
    if (curLv >= 20) { this.send(player.ws, { type: 'toast', text: `[${seal.name}] đã đạt tầng tối đa 20/20!`, tone: 'gold' }); return; }
    const costHon = seal.baseCost + curLv * 22;
    const costStone = 20 + curLv * 15;
    if (s.honKhi < costHon || s.linhThach < costStone) {
      this.send(player.ws, { type: 'toast', text: `Cần ${costHon} Hồn Khí & ${costStone} Linh Thạch để luyện [${seal.name}]!`, tone: 'danger' });
      return;
    }
    s.honKhi -= costHon;
    s.linhThach -= costStone;
    s.soulSeals[seal.id] = curLv + 1;
    this.recomputeStats(player);
    player.dirty = true;
    this.persistPlayer(player);
    this.send(player.ws, { type: 'toast', text: `Tụ Hồn thành công: [${seal.name}] lên Tầng ${curLv + 1}/20 · Lực Chiến: ${s.combatPower}!`, tone: 'gold' });
  }

  private handleStoryClaim(player: ActivePlayer, chapter: number): void {
    const s = player.snapshot;
    if (chapter >= 101) {
      const kn = KY_NGO_CHRONICLES.find((k) => k.id === chapter);
      if (!kn) return;
      if (s.claimedStoryChapters.includes(kn.id)) {
        this.send(player.ws, { type: 'toast', text: `Đã lĩnh ngộ cơ duyên [${kn.title}] rồi!`, tone: 'danger' });
        return;
      }
      const prog = evalKyNgoProgress(s, kn.id);
      if (!prog.done) {
        this.send(player.ws, { type: 'toast', text: `Chưa đủ nhân quả kích hoạt [${kn.clueLabel}] (${prog.current}/${prog.target})!`, tone: 'danger' });
        return;
      }
      s.claimedStoryChapters.push(kn.id);
      s.linhThach += kn.rewardStone;
      s.tuVi = Math.min(s.tuViMax * 3, s.tuVi + kn.rewardTuVi);
      s.honKhi += kn.rewardHonKhi;
      s.skillPoints += kn.rewardSkillPoints;
      if (kn.unlockTitle) {
        if (!s.unlockedTitles.includes(kn.unlockTitle)) {
          s.unlockedTitles.push(kn.unlockTitle);
        }
        s.title = kn.unlockTitle;
        this.emitAnnouncement(
          'thien_dao',
          'THIÊN CƠ KỲ NGỘ · ĐẠI ĐẠO TRUYỀN THỪA',
          `Đạo hữu ${s.name} ngộ được cơ duyên bí truyền [${kn.title}], đắc danh hiệu [${kn.unlockTitle}]!`
        );
      }
      this.recomputeStats(player);
      player.dirty = true;
      this.persistPlayer(player);

      const zone = this.getZone(s.mapId, s.channel);
      zone.pendingEvents.push({
        id: uid('kn'),
        type: 'breakthrough',
        sourceId: s.id,
        x: s.x,
        y: s.y,
        colorPrimary: '#5eead4',
        colorSecondary: '#fde047',
        label: `KỲ NGỘ · ${kn.title.toUpperCase()}!`,
        timestamp: Date.now(),
      });
      this.send(player.ws, {
        type: 'toast',
        text: `Lĩnh ngộ [${kn.title}]: +${kn.rewardStone} LT · +${kn.rewardTuVi} Tu Vi · +${kn.rewardHonKhi} Hồn Khí · +${kn.rewardSkillPoints} ĐKN${kn.unlockTitle ? ` & mở Danh Hiệu [${kn.unlockTitle}]` : ''}!`,
        tone: 'gold',
      });
      return;
    }

    const def = STORY_CHAPTERS.find((c) => c.chapter === chapter);
    if (!def) return;
    if (s.claimedStoryChapters.includes(chapter)) {
      this.send(player.ws, { type: 'toast', text: `Đã nhận thưởng [${def.title}] rồi!`, tone: 'danger' });
      return;
    }
    const earliestUnclaimed = STORY_CHAPTERS.find((c) => !s.claimedStoryChapters.includes(c.chapter));
    if (earliestUnclaimed && earliestUnclaimed.chapter < chapter) {
      this.send(player.ws, {
        type: 'toast',
        text: `Hãy hoàn thành mạch truyện theo thứ tự: [${earliestUnclaimed.title}] trước!`,
        tone: 'danger',
      });
      return;
    }
    const prog = evalStoryChapterProgress(s, chapter);
    if (!prog.done) {
      this.send(player.ws, { type: 'toast', text: `Chưa hoàn thành mục tiêu [${def.objectiveLabel}] (${prog.current}/${prog.target})!`, tone: 'danger' });
      return;
    }
    s.claimedStoryChapters.push(chapter);
    const upcomingMain = STORY_CHAPTERS.find((c) => !s.claimedStoryChapters.includes(c.chapter));
    s.storyChapter = upcomingMain ? upcomingMain.chapter : STORY_CHAPTERS.length;
    s.linhThach += def.rewardStone;
    s.tuVi = Math.min(s.tuViMax * 3, s.tuVi + def.rewardTuVi);
    s.honKhi += def.rewardHonKhi;
    s.linhKhoang += def.rewardOre;
    s.skillPoints += def.rewardSkillPoints;
    if (!s.unlockedTitles.includes(def.unlockTitle)) {
      s.unlockedTitles.push(def.unlockTitle);
    }
    s.title = def.unlockTitle;
    this.recomputeStats(player);
    player.dirty = true;
    this.persistPlayer(player);

    const zone = this.getZone(s.mapId, s.channel);
    zone.pendingEvents.push({
      id: uid('st'), type: 'breakthrough', sourceId: s.id, x: s.x, y: s.y,
      colorPrimary: '#fde047', colorSecondary: '#2dd4bf',
      label: `HOÀN THÀNH ${def.title.toUpperCase()}!`, timestamp: Date.now(),
    });
    if (chapter === STORY_CHAPTERS.length) {
      this.emitAnnouncement(
        'thien_dao',
        'THIÊN HẠ ĐỆ NHẤT · CHỨNG ĐẠO VẠN CỔ',
        `Đạo hữu ${s.name} hoàn thành trọn vẹn ${STORY_CHAPTERS.length} Chương Tiểu Thuyết Thanh Vân Vấn Đạo Lục, đăng lâm danh hiệu tối thượng [Thiên Hạ Đệ Nhất]!`
      );
    }
    this.send(player.ws, {
      type: 'toast',
      text: `Hoàn thành [${def.title}]: +${def.rewardStone} LT · +${def.rewardTuVi} Tu Vi · +${def.rewardSkillPoints} ĐKN & mở Danh Hiệu [${def.unlockTitle}]!`,
      tone: 'gold',
    });
  }

  private handleEquipTitle(player: ActivePlayer, titleName: string): void {
    const s = player.snapshot;
    if (!s.unlockedTitles.includes(titleName)) {
      this.send(player.ws, { type: 'toast', text: `Chưa mở khóa Danh Hiệu [${titleName}]!`, tone: 'danger' });
      return;
    }
    s.title = titleName;
    player.dirty = true;
    this.persistPlayer(player);
    this.send(player.ws, { type: 'toast', text: `Đã hiển thị Danh Hiệu [${titleName}] trên đỉnh đầu!`, tone: 'gold' });
  }

  private handleTuLinhEnter(player: ActivePlayer, rawTier: number): void {
    const tier = clamp(Math.floor(rawTier), 1, 8);
    const tDef = TU_LINH_TIERS.find((t) => t.tier === tier) ?? TU_LINH_TIERS[0];
    const s = player.snapshot;
    s.tuLinhTier = tier;
    if (s.mapId === 'tien_khu_nguc') {
      this.zones.delete(`tien_khu_nguc:${s.channel}`);
      s.dungeon = null;
    }

    const zone = this.getZone('tu_linh_bi_canh', tier);
    // Scale mobs in this Tụ Linh Tier zone if not yet customized for tier > 1!
    if (tier > 1) {
      const marker = `tl_t${tier}_1`;
      if (!zone.mobs.has(marker)) {
        zone.mobs.clear();
        const coords: Array<[number, number]> = [
          [28, 25], [33, 28], [52, 25], [56, 28],
          [28, 41], [33, 43], [52, 41], [56, 43],
        ];
        coords.forEach(([tx, ty], i) => {
          const mx = tx * TILE_SIZE + TILE_SIZE * 0.5;
          const my = ty * TILE_SIZE + TILE_SIZE * 0.5;
          const id = `tl_t${tier}_${i + 1}`;
          zone.mobs.set(id, {
            snapshot: {
              id, templateId: tDef.spriteKind, name: tDef.mobName, tag: `Tầng ${tier}`,
              isBoss: false, isDummy: false, level: Math.min(7, tier), element: 'hoa',
              x: mx, y: my, homeX: mx, homeY: my, dir: 'down',
              hp: tDef.mobHp, maxHp: tDef.mobHp, dead: false, respawnAt: 0,
              targetPlayerId: null, debuffs: [], phase: 1, spriteKind: tDef.spriteKind,
            },
            atk: tDef.mobAtk, def: Math.round(tDef.mobAtk * 0.35),
            tuViReward: tDef.tuVi, linhThachReward: tDef.stone, respawnMs: 3600,
            lastAttackAt: 0, lastSpecialAt: Date.now() + 3000, frozenUntil: 0, rootedUntil: 0,
            lastDotTickAt: Date.now(), damageContrib: new Map(),
          });
        });
        // Tier Leader Boss at central altar (42, 25)
        const bx = 42 * TILE_SIZE + TILE_SIZE * 0.5;
        const by = 25 * TILE_SIZE + TILE_SIZE * 0.5;
        const bId = `tl_t${tier}_boss`;
        zone.mobs.set(bId, {
          snapshot: {
            id: bId, templateId: 'wolf_alpha', name: `Thủ Lĩnh Tụ Linh · Tầng ${tier}`, tag: `Boss T${tier}`,
            isBoss: true, isDummy: false, level: Math.min(7, tier), element: 'kim_loi',
            x: bx, y: by, homeX: bx, homeY: by, dir: 'down',
            hp: tDef.mobHp * 5, maxHp: tDef.mobHp * 5, dead: false, respawnAt: 0,
            targetPlayerId: null, debuffs: [], phase: 1,
            spriteKind: tier >= 6 ? 'dragon_violet' : tier >= 4 ? 'dragon_black' : 'wolf_alpha',
          },
          atk: Math.round(tDef.mobAtk * 1.6), def: Math.round(tDef.mobAtk * 0.5),
          tuViReward: tDef.tuVi * 6, linhThachReward: tDef.stone * 6, respawnMs: 22000,
          lastAttackAt: 0, lastSpecialAt: Date.now() + 3000, frozenUntil: 0, rootedUntil: 0,
          lastDotTickAt: Date.now(), damageContrib: new Map(),
        });
      }
    }

    const def = MAP_DEFS.tu_linh_bi_canh;
    s.mapId = 'tu_linh_bi_canh';
    s.channel = tier;
    s.x = def.spawnTx * TILE_SIZE + TILE_SIZE * 0.5;
    s.y = def.spawnTy * TILE_SIZE + TILE_SIZE * 0.5;
    s.hp = Math.max(s.hp, Math.round(s.maxHp * 0.6));
    s.invulnUntil = Math.max(s.invulnUntil, Date.now() + 2500);
    player.lastTargetMobId = null;
    player.dirty = true;
    this.sendWelcome(player, zone);
    this.send(player.ws, { type: 'toast', text: `Đã mở bãi quái Tụ Linh Bí Cảnh · ${tDef.label} (quái hồi nhanh 3.6s)!`, tone: 'jade' });
  }

  private handleDungeonLeave(player: ActivePlayer): void {
    const s = player.snapshot;
    if (s.mapId === 'tien_khu_nguc') {
      this.zones.delete(`tien_khu_nguc:${s.channel}`);
    }
    s.dungeon = null;
    this.handleTeleport(player, 'thanh_van_thanh', 1, true);
  }

  private handleTienKhuChallenge(player: ActivePlayer, floorNum: number): void {
    const s = player.snapshot;
    const def = TIEN_KHU_FLOORS.find((f) => f.floor === floorNum);
    if (!def) return;
    if (floorNum > s.tienKhuFloor + 1) {
      this.send(player.ws, { type: 'toast', text: `Hãy vượt Tầng ${s.tienKhuFloor + 1} trước khi khiêu chiến Tầng ${floorNum}!`, tone: 'danger' });
      return;
    }

    // Clean up any previous dungeon instance owned by this player
    if (s.mapId === 'tien_khu_nguc') {
      this.zones.delete(`tien_khu_nguc:${s.channel}`);
    }

    const instChannel = this.dungeonSeq++;
    const zone = this.getZone('tien_khu_nguc', instChannel);
    zone.mobs.clear();
    zone.loots.clear();
    zone.telegraphs.clear();

    // Scale dungeon minions & Boss Guardian dynamically to Floor 1..15!
    const hpScale = Math.round(520 * Math.pow(1.36, floorNum - 1));
    const atkScale = Math.round(24 * Math.pow(1.22, floorNum - 1));
    const defScale = Math.round(8 * Math.pow(1.18, floorNum - 1));

    const minionKinds: Array<MobSnapshot['spriteKind']> = ['wolf', 'treant', 'snake', 'demon_cultist', 'fire_demon', 'star_spirit'];
    const bossKinds: Array<MobSnapshot['spriteKind']> = ['wolf_alpha', 'fire_demon', 'dragon_azure', 'dragon_black', 'dragon_violet'];
    const mKind = minionKinds[(floorNum - 1) % minionKinds.length];
    const bKind = bossKinds[Math.min(bossKinds.length - 1, Math.floor((floorNum - 1) / 3))];

    const minionCoords: Array<[number, number]> = [[36, 30], [48, 30], [42, 34]];
    minionCoords.forEach(([tx, ty], idx) => {
      const mx = tx * TILE_SIZE + TILE_SIZE * 0.5;
      const my = ty * TILE_SIZE + TILE_SIZE * 0.5;
      const mid = `tk_f${floorNum}_m${idx + 1}`;
      zone.mobs.set(mid, {
        snapshot: {
          id: mid,
          templateId: mKind,
          name: `Hộ Tháp Yêu Binh · T${floorNum}`,
          tag: `Tầng ${floorNum}`,
          isBoss: false,
          isDummy: false,
          level: Math.min(7, 1 + Math.floor(floorNum / 2)),
          element: 'hoa',
          x: mx,
          y: my,
          homeX: mx,
          homeY: my,
          dir: 'down',
          hp: hpScale,
          maxHp: hpScale,
          dead: false,
          respawnAt: 0,
          targetPlayerId: s.id,
          debuffs: [],
          phase: 1,
          spriteKind: mKind,
        },
        atk: atkScale,
        def: defScale,
        tuViReward: Math.round(def.rewardTuVi * 0.12),
        linhThachReward: Math.round(def.rewardStone * 0.12),
        respawnMs: 9999999,
        lastAttackAt: 0,
        lastSpecialAt: Date.now() + 3000,
        frozenUntil: 0,
        rootedUntil: 0,
        lastDotTickAt: Date.now(),
        damageContrib: new Map(),
      });
    });

    // Spawn Floor Boss Guardian at the northern altar (42, 26)!
    const bx = 42 * TILE_SIZE + TILE_SIZE * 0.5;
    const by = 26 * TILE_SIZE + TILE_SIZE * 0.5;
    const bossHp = Math.round(hpScale * 3.1);
    const bossId = `tk_f${floorNum}_boss`;
    zone.mobs.set(bossId, {
      snapshot: {
        id: bossId,
        templateId: bKind === 'dragon_azure' ? 'boss_thanh_tieu' : bKind === 'dragon_black' ? 'boss_long_uyen' : bKind === 'dragon_violet' ? 'boss_tu_tieu' : 'wolf_alpha',
        name: def.guardianName,
        tag: `Thủ Tháp T${floorNum}`,
        isBoss: true,
        isDummy: false,
        level: Math.min(7, 1 + Math.floor(floorNum / 2)),
        element: floorNum % 2 === 0 ? 'hoa' : 'kim_loi',
        x: bx,
        y: by,
        homeX: bx,
        homeY: by,
        dir: 'down',
        hp: bossHp,
        maxHp: bossHp,
        dead: false,
        respawnAt: 0,
        targetPlayerId: s.id,
        debuffs: [],
        phase: 1,
        spriteKind: bKind,
      },
      atk: Math.round(atkScale * 1.45),
      def: Math.round(defScale * 1.3),
      tuViReward: Math.round(def.rewardTuVi * 0.35),
      linhThachReward: Math.round(def.rewardStone * 0.35),
      respawnMs: 9999999,
      lastAttackAt: 0,
      lastSpecialAt: Date.now() + 2600,
      frozenUntil: 0,
      rootedUntil: 0,
      lastDotTickAt: Date.now(),
      damageContrib: new Map(),
    });

    // Warp cultivator straight into the live Dungeon Arena!
    const arena = MAP_DEFS.tien_khu_nguc;
    s.mapId = 'tien_khu_nguc';
    s.channel = instChannel;
    s.x = arena.spawnTx * TILE_SIZE + TILE_SIZE * 0.5;
    s.y = arena.spawnTy * TILE_SIZE + TILE_SIZE * 0.5;
    s.dir = 'up';
    s.hp = s.maxHp;
    s.mp = s.maxMp;
    s.invulnUntil = Math.max(s.invulnUntil, Date.now() + 2500);
    s.dungeon = {
      floor: floorNum,
      guardianName: def.guardianName,
      remainingMobs: zone.mobs.size,
      totalMobs: zone.mobs.size,
      cleared: false,
      startedAt: Date.now(),
    };
    player.lastTargetMobId = bossId;
    this.sendWelcome(player, zone);
    this.send(player.ws, {
      type: 'toast',
      text: `Tiến vào Tiên Khư Cổ Điện · Tầng ${floorNum}: Tiêu diệt [${def.guardianName}] và hộ vệ!`,
      tone: 'gold',
    });
  }

  private handleClaimDaily(player: ActivePlayer, day: number): void {
    const s = player.snapshot;
    const def = DAILY_REWARDS.find((d) => d.day === day);
    if (!def) return;
    if (s.dailyClaimedDays.includes(day)) {
      this.send(player.ws, { type: 'toast', text: `Đã nhận quà Điểm Danh Ngày ${day}!`, tone: 'danger' });
      return;
    }
    s.dailyClaimedDays.push(day);
    s.linhThach += def.stone;
    s.tuVi = Math.min(s.tuViMax * 3, s.tuVi + def.tuVi);
    s.linhKhoang += def.linhKhoang;
    s.honKhi += def.honKhi;
    s.abode.linhLoCount += def.linhLo;
    player.dirty = true;
    this.persistPlayer(player);
    this.send(player.ws, {
      type: 'toast',
      text: `Nhận [${def.title}]: +${def.stone} LT · +${def.tuVi} Tu Vi · +${def.honKhi} Hồn Khí · +${def.linhKhoang} Khoáng!`,
      tone: 'gold',
    });
  }

  private handleClaimMilestone(player: ActivePlayer, milestoneId: string): void {
    const s = player.snapshot;
    if (s.claimedMilestones.includes(milestoneId)) return;
    const def = MILESTONE_REWARDS.find((m) => m.id === milestoneId);
    if (!def) return;
    const ok =
      (def.reqPower === undefined || s.combatPower >= def.reqPower) &&
      (def.reqRealm === undefined || s.realmIndex >= def.reqRealm) &&
      (def.reqFloor === undefined || s.tienKhuFloor >= def.reqFloor);
    if (!ok) {
      this.send(player.ws, { type: 'toast', text: `Chưa đạt điều kiện [${def.desc}]!`, tone: 'danger' });
      return;
    }
    s.claimedMilestones.push(milestoneId);
    s.linhThach += def.stone;
    s.tuVi = Math.min(s.tuViMax * 3, s.tuVi + def.tuVi);
    s.skillPoints += def.skillPoints;
    s.honKhi += def.honKhi;
    player.dirty = true;
    this.persistPlayer(player);
    this.send(player.ws, {
      type: 'toast',
      text: `Nhận mốc [${def.title}]: +${def.stone} LT · +${def.tuVi} Tu Vi · +${def.skillPoints} ĐKN · +${def.honKhi} Hồn Khí!`,
      tone: 'gold',
    });
  }

  private handleClaimOffline(player: ActivePlayer): void {
    const s = player.snapshot;
    if (s.offlineEarnedTuVi <= 0 && s.offlineEarnedStone <= 0) {
      // Allow claiming instant 10-min meditation pulse if cooldown ready
      const now = Date.now();
      if (now < (player.cooldowns.offline_meditate ?? 0)) {
        const rem = Math.ceil(((player.cooldowns.offline_meditate ?? 0) - now) / 1000);
        this.send(player.ws, { type: 'toast', text: `Đang tích tụ linh khí Ủy Thác (${rem}s nữa)...`, tone: 'danger' });
        return;
      }
      player.cooldowns.offline_meditate = now + 60000;
      const bonusTuVi = Math.round(140 * (1 + s.realmIndex * 0.5));
      const bonusStone = Math.round(45 * (1 + s.realmIndex * 0.4));
      s.tuVi = Math.min(s.tuViMax * 3, s.tuVi + bonusTuVi);
      s.linhThach += bonusStone;
      s.honKhi += 20;
      player.lastOfflineClaimAt = now;
      player.dirty = true;
      this.persistPlayer(player);
      this.send(player.ws, { type: 'toast', text: `Thu hoạch Ủy Thác Tụ Linh nhanh: +${bonusTuVi} Tu Vi · +${bonusStone} LT · +20 Hồn Khí!`, tone: 'jade' });
      return;
    }
    const tuVi = s.offlineEarnedTuVi;
    const stone = s.offlineEarnedStone;
    const mins = s.offlineMinutes;
    s.tuVi = Math.min(s.tuViMax * 3, s.tuVi + tuVi);
    s.linhThach += stone;
    s.honKhi += Math.max(15, Math.round(mins * 1.5));
    s.offlineMinutes = 0;
    s.offlineEarnedTuVi = 0;
    s.offlineEarnedStone = 0;
    player.lastOfflineClaimAt = Date.now();
    player.dirty = true;
    this.persistPlayer(player);
    this.send(player.ws, {
      type: 'toast',
      text: `Thu hoạch Ủy Thác Rời Mạng (${mins} phút): +${tuVi} Tu Vi · +${stone} Linh Thạch!`,
      tone: 'gold',
    });
  }

  private handleClaimTestChest(player: ActivePlayer): void {
    const s = player.snapshot;
    if (s.testChestClaimed) {
      this.send(player.ws, { type: 'toast', text: 'Đạo hữu đã mở Rương Test Tân Thủ rồi!', tone: 'danger' });
      return;
    }
    s.testChestClaimed = true;
    s.linhThach += 300;
    s.linhKhoang += 15;
    s.honKhi += 120;
    s.skillPoints += 2;
    const bonusEq = rollEquipmentDrop(Math.max(2, s.realmIndex + 1), true);
    player.inventory.push(bonusEq);
    player.dirty = true;
    this.persistPlayer(player);
    this.send(player.ws, { type: 'inventory_sync', inventory: player.inventory, equipped: s.equipped, quickEquip: bonusEq });
    this.send(player.ws, { type: 'toast', text: `Mở Rương Test: +300 LT · +15 Khoáng · +120 Hồn Khí · +2 ĐKN & [${bonusEq.name}]!`, tone: 'gold' });
  }

  private handleCraftTalisman(player: ActivePlayer, recipeId: string): void {
    const s = player.snapshot;
    const rec = TALISMAN_RECIPES.find((r) => r.id === recipeId);
    if (!rec) return;
    if (s.linhThach < rec.costStone) {
      this.send(player.ws, { type: 'toast', text: `Cần ${rec.costStone} Linh Thạch để vẽ [${rec.name}]!`, tone: 'danger' });
      return;
    }
    s.linhThach -= rec.costStone;
    const existing = player.inventory.find((i) => i.templateId === rec.templateId);
    if (existing) existing.quantity += rec.qty;
    else {
      player.inventory.push({
        uid: makeUid('tal'),
        templateId: rec.templateId,
        name: rec.name.replace(/ ×\d+$/, ''),
        kind: 'talisman',
        rarity: 'linh',
        levelReq: 0,
        powerScore: 0,
        quantity: rec.qty,
        desc: rec.desc,
        iconColor: rec.color,
      });
    }
    player.dirty = true;
    this.send(player.ws, { type: 'inventory_sync', inventory: player.inventory, equipped: s.equipped });
    this.send(player.ws, { type: 'toast', text: `Họa phù thành công: +${rec.qty} [${rec.name.replace(/ ×\d+$/, '')}] (phím [${rec.slotKey}])!`, tone: 'jade' });
  }

  private handleSellTrash(player: ActivePlayer): void {
    const s = player.snapshot;
    let soldCount = 0;
    let totalStone = 0;
    const kept: InventoryItem[] = [];
    for (const item of player.inventory) {
      if (item.kind === 'equipment' && (item.rarity === 'pham' || item.rarity === 'linh')) {
        soldCount += 1;
        totalStone += Math.max(15, Math.round(item.powerScore * 0.18));
      } else {
        kept.push(item);
      }
    }
    if (soldCount === 0) {
      this.send(player.ws, { type: 'toast', text: 'Không có trang bị Phàm/Linh thừa trong túi để bán nhanh!', tone: 'jade' });
      return;
    }
    player.inventory = kept;
    s.linhThach += totalStone;
    player.dirty = true;
    this.persistPlayer(player);
    this.send(player.ws, { type: 'inventory_sync', inventory: player.inventory, equipped: s.equipped });
    this.send(player.ws, { type: 'toast', text: `Đã bán nhanh ${soldCount} trang bị Phàm/Linh thu về +${totalStone} Linh Thạch!`, tone: 'gold' });
  }

  private handleAuctionQuery(player: ActivePlayer): void {
    this.send(player.ws, { type: 'auction_list', listings: listAuctionListings() });
  }

  private handleAuctionPost(player: ActivePlayer, itemUid: string, rawPrice: number): void {
    const s = player.snapshot;
    const price = clamp(Math.floor(rawPrice), 10, 99999);
    const idx = player.inventory.findIndex((i) => i.uid === itemUid);
    if (idx === -1) return;
    const item = player.inventory[idx];
    if (item.kind !== 'equipment') {
      this.send(player.ws, { type: 'toast', text: 'Chỉ có thể niêm yết Trang Bị lên Hoán Bảo Đài!', tone: 'danger' });
      return;
    }
    player.inventory.splice(idx, 1);
    insertAuctionListing(uid('auc'), s.id, s.name, price, item);
    player.dirty = true;
    this.persistPlayer(player);
    this.send(player.ws, { type: 'inventory_sync', inventory: player.inventory, equipped: s.equipped });
    this.send(player.ws, { type: 'auction_list', listings: listAuctionListings() });
    this.send(player.ws, { type: 'toast', text: `Đã niêm yết [${item.name}] giá ${price} Linh Thạch trên Hoán Bảo Đài!`, tone: 'jade' });
  }

  private handleAuctionBuy(player: ActivePlayer, listingId: string): void {
    const s = player.snapshot;
    const all = listAuctionListings();
    const target = all.find((x) => x.id === listingId);
    if (!target) {
      this.send(player.ws, { type: 'toast', text: 'Bảo vật này đã có đạo hữu khác mua mất!', tone: 'danger' });
      this.send(player.ws, { type: 'auction_list', listings: all });
      return;
    }
    const isOwn = target.sellerId === s.id;
    if (!isOwn && s.linhThach < target.price) {
      this.send(player.ws, { type: 'toast', text: `Cần ${target.price} Linh Thạch để mua [${target.item.name}]!`, tone: 'danger' });
      return;
    }
    if (!deleteAuctionListing(listingId)) return;

    if (!isOwn) {
      s.linhThach -= target.price;
      if (target.sellerId !== 'npc_auction') {
        const net = Math.max(1, Math.round(target.price * 0.95));
        createPlayerMail({
          id: uid('mail'),
          charId: target.sellerId,
          sender: 'Hoán Bảo Đài',
          title: `Bán thành công [${target.item.name}]`,
          body: `Đạo hữu ${s.name} vừa mua [${target.item.name}] với giá ${target.price} Linh Thạch. Sau 5% phí sàn, gửi đạo hữu ${net} Linh Thạch!`,
          stone: net,
        });
        const sellerOnline = this.players.get(target.sellerId);
        if (sellerOnline) {
          sellerOnline.snapshot.unreadMails = countUnreadMails(target.sellerId);
          this.send(sellerOnline.ws, { type: 'toast', text: `Hoán Bảo Đài: [${target.item.name}] đã bán! Mở Hòm Thư nhận +${net} LT!`, tone: 'gold' });
        }
      }
    }

    const boughtItem: InventoryItem = { ...target.item, uid: makeUid('ah') };
    player.inventory.push(boughtItem);
    player.dirty = true;
    this.persistPlayer(player);
    this.send(player.ws, { type: 'inventory_sync', inventory: player.inventory, equipped: s.equipped, quickEquip: boughtItem });
    this.send(player.ws, { type: 'auction_list', listings: listAuctionListings() });
    this.send(player.ws, {
      type: 'toast',
      text: isOwn ? `Đã thu hồi [${boughtItem.name}] về Hành Trang.` : `Mua thành công [${boughtItem.name}] từ Hoán Bảo Đài!`,
      tone: 'gold',
    });
  }

  private handleMailQuery(player: ActivePlayer): void {
    const mails = listPlayerMails(player.snapshot.id);
    player.snapshot.unreadMails = mails.filter((m) => !m.claimed).length;
    this.send(player.ws, { type: 'mail_list', mails });
  }

  private handleMailClaim(player: ActivePlayer, mailId: string): void {
    const s = player.snapshot;
    const mails = listPlayerMails(s.id);
    const mail = mails.find((m) => m.id === mailId);
    if (!mail || mail.claimed) return;
    if (!markMailClaimed(mailId, s.id)) return;
    s.linhThach += mail.stone;
    s.tuVi = Math.min(s.tuViMax * 3, s.tuVi + mail.tuVi);
    s.linhKhoang += mail.linhKhoang;
    s.honKhi += mail.honKhi;
    s.unreadMails = countUnreadMails(s.id);
    player.dirty = true;
    this.persistPlayer(player);
    this.send(player.ws, { type: 'mail_list', mails: listPlayerMails(s.id) });
    this.send(player.ws, {
      type: 'toast',
      text: `Nhận đính kèm [${mail.title}]: +${mail.stone} LT · +${mail.tuVi} Tu Vi · +${mail.linhKhoang} Khoáng · +${mail.honKhi} Hồn Khí!`,
      tone: 'gold',
    });
  }

  private handleMailClaimAll(player: ActivePlayer): void {
    const s = player.snapshot;
    const mails = listPlayerMails(s.id).filter((m) => !m.claimed);
    if (mails.length === 0) {
      this.send(player.ws, { type: 'toast', text: 'Không có thư chưa nhận quà!', tone: 'jade' });
      return;
    }
    let stone = 0, tuVi = 0, ore = 0, hon = 0;
    for (const m of mails) {
      if (markMailClaimed(m.id, s.id)) {
        stone += m.stone;
        tuVi += m.tuVi;
        ore += m.linhKhoang;
        hon += m.honKhi;
      }
    }
    s.linhThach += stone;
    s.tuVi = Math.min(s.tuViMax * 3, s.tuVi + tuVi);
    s.linhKhoang += ore;
    s.honKhi += hon;
    s.unreadMails = 0;
    player.dirty = true;
    this.persistPlayer(player);
    this.send(player.ws, { type: 'mail_list', mails: listPlayerMails(s.id) });
    this.send(player.ws, {
      type: 'toast',
      text: `Nhận tất cả (${mails.length} thư): +${stone} LT · +${tuVi} Tu Vi · +${ore} Khoáng · +${hon} Hồn Khí!`,
      tone: 'gold',
    });
  }

  private handleFriendAction(player: ActivePlayer, action: 'query' | 'add' | 'remove', targetId?: string): void {
    const s = player.snapshot;
    if (action === 'add' && targetId && targetId !== s.id) {
      addFriendRow(s.id, targetId);
      s.friendIds = listFriendIds(s.id);
      this.send(player.ws, { type: 'toast', text: 'Đã kết giao Hảo Hữu thành công!', tone: 'jade' });
    } else if (action === 'remove' && targetId) {
      removeFriendRow(s.id, targetId);
      s.friendIds = listFriendIds(s.id);
      this.send(player.ws, { type: 'toast', text: 'Đã xóa khỏi danh sách Hảo Hữu.', tone: 'gold' });
    }
    const friendSet = new Set(listFriendIds(s.id));
    s.friendIds = Array.from(friendSet);
    const rows = listRecentDaoists(30);
    const list = rows
      .filter((r) => r.id !== s.id)
      .map((r) => {
        const onlineP = this.players.get(r.id);
        const sect = getSect(onlineP ? this.getActiveSectId(onlineP.snapshot) : r.sect_id);
        const realm = getRealmDef(onlineP ? onlineP.snapshot.realmIndex : r.realm_index);
        const storedSys = onlineP ? null : safeParse<PersistedSystems>(r.systems_json, {});
        return {
          id: r.id,
          name: r.name,
          sectId: sect.id,
          faction: sect.faction,
          realmIndex: onlineP ? onlineP.snapshot.realmIndex : r.realm_index,
          realmSubStage: onlineP ? onlineP.snapshot.realmSubStage : r.realm_sub_stage,
          mapId: onlineP ? onlineP.snapshot.mapId : r.map_id,
          combatPower: onlineP
            ? onlineP.snapshot.combatPower
            : storedSys?.combatPower ?? Math.round(realm.baseHp * 0.6 + realm.baseAtk * 6.5 + realm.baseDef * 5.2),
          online: Boolean(onlineP),
          isFriend: friendSet.has(r.id),
        };
      })
      .sort((a, b) => Number(b.isFriend) - Number(a.isFriend) || Number(b.online) - Number(a.online) || b.combatPower - a.combatPower);
    this.send(player.ws, { type: 'friend_list', friends: list });
  }

  private handleChat(player: ActivePlayer, channel: 'khu' | 'doi' | 'the_gioi' | 'bang', rawText: string, shareCoords: boolean): void {
    const text = rawText.trim().slice(0, 200);
    if (!text && !shareCoords) return;
    const s = player.snapshot;
    const mapDef = MAP_DEFS[s.mapId];
    const msg: ChatMessage = {
      id: uid('chat'), channel, senderId: s.id, senderName: s.name, senderFaction: s.faction,
      senderRealm: formatRealmLabel(s.realmIndex, s.realmSubStage), senderSect: this.getActiveSectId(s),
      text: text || `Đang tọa trấn tại ${mapDef.shortName} (${Math.round(s.x / TILE_SIZE)}, ${Math.round(s.y / TILE_SIZE)})`,
      coords: shareCoords ? { mapId: s.mapId, mapName: mapDef.shortName, x: Math.round(s.x / TILE_SIZE), y: Math.round(s.y / TILE_SIZE) } : undefined,
      timestamp: Date.now(),
    };
    insertChatMessage(msg);
    if (channel === 'the_gioi' || channel === 'bang') this.broadcastAll({ type: 'chat_message', message: msg });
    else if (channel === 'doi' && s.partyId) {
      const party = this.parties.get(s.partyId);
      if (party) {
        for (const mid of party.memberIds) {
          const mp = this.players.get(mid);
          if (mp) this.send(mp.ws, { type: 'chat_message', message: msg });
        }
      }
    } else this.broadcastZone(s.mapId, s.channel, { type: 'chat_message', message: msg });
  }

  private recordSystemChat(text: string): void {
    const msg: ChatMessage = { id: uid('sys'), channel: 'thong_bao', senderName: 'Thiên Đạo', text, timestamp: Date.now() };
    insertChatMessage(msg);
    this.broadcastAll({ type: 'chat_message', message: msg });
  }

  private emitAnnouncement(kind: ServerAnnouncement['kind'], title: string, text: string): void {
    this.broadcastAll({ type: 'announcement', announcement: { id: uid('ann'), kind, title, text, timestamp: Date.now() } });
  }

  private tick(): void {
    const now = Date.now();
    if (this.delayedActions.length > 0) {
      const rem: DelayedAction[] = [];
      for (const act of this.delayedActions) if (now >= act.executeAt) act.run(); else rem.push(act);
      this.delayedActions = rem;
    }

    for (const p of this.players.values()) {
      const s = p.snapshot;
      if (s.dashCharges < s.maxDashCharges && now - p.lastDashRegenAt >= 2200) { s.dashCharges += 1; p.lastDashRegenAt = now; }
      if (now - p.lastHpRegenAt >= 1200) {
        const isSafe = MAP_DEFS[s.mapId].isSafe;
        if (s.hp < s.maxHp) s.hp = Math.min(s.maxHp, s.hp + Math.round(s.maxHp * (isSafe ? 0.06 : 0.015)));
        if (s.mp < s.maxMp) s.mp = Math.min(s.maxMp, s.mp + Math.round(s.maxMp * (isSafe ? 0.08 : 0.03)));
        p.lastHpRegenAt = now;
      }
      if ((s.buffAtkUntil > 0 && now >= s.buffAtkUntil) || (s.buffDefUntil > 0 && now >= s.buffDefUntil)) {
        if (now >= s.buffAtkUntil) s.buffAtkUntil = 0;
        if (now >= s.buffDefUntil) s.buffDefUntil = 0;
        this.recomputeStats(p);
      }

      // Active Phi Kiếm Hộ Thể Orbiting Sword Auto-Slash (matches 4th DPS row in steps/238/media_0.png!)
      const hasOrbitAttack = now < s.buffAtkUntil || s.appearance.weaponStance === 'fly';
      if (hasOrbitAttack && now - p.lastOrbitSwordAt >= 1550 && p.lastTargetMobId) {
        const zone = this.getZone(s.mapId, s.channel);
        const mob = zone.mobs.get(p.lastTargetMobId);
        if (mob && !mob.snapshot.dead && Math.hypot(mob.snapshot.x - s.x, mob.snapshot.y - s.y) <= 250) {
          p.lastOrbitSwordAt = now;
          const actSec = getSect(this.getActiveSectId(s));
          zone.pendingEvents.push({
            id: uid('fks'), type: 'pet_attack', sourceId: s.id, targetId: mob.snapshot.id,
            x: s.x + 18, y: s.y - 14, tx: mob.snapshot.x, ty: mob.snapshot.y,
            colorPrimary: actSec.accentColor, colorSecondary: '#fef08a', label: 'Phi Kiếm Hộ Thể', timestamp: now,
          });
          this.applyDamageToMob(p, mob, zone, now < s.buffAtkUntil ? 0.56 : 0.36, 'phi_kiem_ho_the', 'Phi Kiếm Hộ Thể');
        }
      }

      // Companion Spirit Pet Auto-Attack every 2.4s!
      if (now - p.lastPetAttackAt >= 2400 && p.lastTargetMobId) {
        const zone = this.getZone(s.mapId, s.channel);
        const mob = zone.mobs.get(p.lastTargetMobId);
        if (mob && !mob.snapshot.dead && Math.hypot(mob.snapshot.x - s.x, mob.snapshot.y - s.y) <= 280) {
          p.lastPetAttackAt = now;
          const pet = PETS.find((pt) => pt.id === s.activePetId) ?? PETS[0];
          const petMult = 0.65 + (s.petLevel - 1) * 0.14;
          zone.pendingEvents.push({
            id: uid('pet'), type: 'pet_attack', sourceId: s.id, targetId: mob.snapshot.id,
            x: s.x - 24, y: s.y - 12, tx: mob.snapshot.x, ty: mob.snapshot.y,
            colorPrimary: pet.colorPrimary, colorSecondary: pet.colorSecondary, label: pet.skillName, timestamp: now,
          });
          this.applyDamageToMob(p, mob, zone, petMult, `pet_${pet.id}`, `${pet.name} · ${pet.skillName}`);
          if (pet.id === 'thanh_loan') s.hp = Math.min(s.maxHp, s.hp + Math.round(s.maxHp * 0.04));
        }
      }

      if (p.dirty && now - p.lastSavedAt >= 10000) this.persistPlayer(p);
    }
    this.syncAllParties();

    const activeZones = new Set<string>();
    for (const p of this.players.values()) activeZones.add(`${p.snapshot.mapId}:${p.snapshot.channel}`);

    for (const key of activeZones) {
      const [mapId, chStr] = key.split(':') as [MapId, string];
      const channel = Number(chStr);
      const zone = this.getZone(mapId, channel);
      const zonePlayers = this.getZoneActivePlayers(mapId, channel);
      if (zonePlayers.length === 0) continue;

      this.updateZone(zone, zonePlayers, now);
      const playerSnaps = zonePlayers.map((p) => p.snapshot);
      const mobSnaps = Array.from(zone.mobs.values()).map((m) => m.snapshot);
      const loots = Array.from(zone.loots.values());
      const telegraphs = Array.from(zone.telegraphs.values()).map(({ damage: _d, mobName: _m, ...t }) => t);
      const events = zone.pendingEvents.splice(0, zone.pendingEvents.length);
      const worldTimeMs = this.getWorldTimeMs();
      const channelCounts = this.getChannelCounts(mapId);

      for (const p of zonePlayers) {
        this.send(p.ws, { type: 'world_state', self: p.snapshot, players: playerSnaps, mobs: mobSnaps, loots, telegraphs, events, worldTimeMs, channelCounts });
      }
    }
  }

  private getZoneActivePlayers(mapId: MapId, channel: number): ActivePlayer[] {
    const out: ActivePlayer[] = [];
    for (const p of this.players.values()) if (p.snapshot.mapId === mapId && p.snapshot.channel === channel) out.push(p);
    return out;
  }

  private updateZone(zone: ZoneInstance, zonePlayers: ActivePlayer[], now: number): void {
    for (const [lid, loot] of zone.loots.entries()) if (now - loot.createdAt > 60000) zone.loots.delete(lid);

    for (const [tid, tel] of zone.telegraphs.entries()) {
      if (now >= tel.detonateAt) {
        zone.telegraphs.delete(tid);
        zone.pendingEvents.push({ id: uid('tel'), type: 'telegraph_hit', sourceId: tel.mobId, x: tel.x, y: tel.y, radius: tel.radius, colorPrimary: '#ef4444', colorSecondary: '#fbbf24', label: tel.label, timestamp: now });
        for (const p of zonePlayers) {
          const s = p.snapshot;
          if (now < s.invulnUntil) continue;
          const d = Math.hypot(s.x - tel.x, s.y - tel.y);
          let hit = false;
          if (tel.kind === 'circle') hit = d <= tel.radius;
          else if (tel.kind === 'ring') hit = d <= tel.radius && d >= (tel.innerRadius ?? 68);
          else if (tel.kind === 'line' && tel.angle !== undefined) {
            const ex = tel.x + Math.cos(tel.angle) * (tel.length ?? 260);
            const ey = tel.y + Math.sin(tel.angle) * (tel.length ?? 260);
            hit = pointToSegmentDist(s.x, s.y, tel.x, tel.y, ex, ey) <= (tel.width ?? 44);
          }
          if (hit) this.damagePlayer(p, tel.damage, tel.mobName, zone, now);
        }
      }
    }

    for (const mob of zone.mobs.values()) {
      const ms = mob.snapshot;
      if (ms.dead) {
        if (now >= ms.respawnAt) {
          ms.dead = false; ms.hp = ms.maxHp; ms.x = ms.homeX; ms.y = ms.homeY; ms.debuffs = []; ms.targetPlayerId = null; ms.phase = 1;
        }
        continue;
      }
      ms.debuffs = ms.debuffs.filter((d) => now < d.expiresAt);
      if (now - mob.lastDotTickAt >= 1000) {
        mob.lastDotTickAt = now;
        const burn = this.getDebuffStacks(mob, 'thieu_dot');
        const bleed = this.getDebuffStacks(mob, 'xuat_huyet');
        const poison = this.getDebuffStacks(mob, 'moc_doc') + this.getDebuffStacks(mob, 'co_trung');
        const dotStacks = burn + bleed + poison;
        if (dotStacks > 0) {
          const dotDmg = Math.max(8, Math.round(ms.maxHp * 0.014 * dotStacks + dotStacks * 14));
          ms.hp = Math.max(1, ms.hp - dotDmg);
          const dotColor = burn >= bleed && burn >= poison ? '#f97316' : bleed >= poison ? '#ef4444' : '#4ade80';
          zone.pendingEvents.push({
            id: uid('dot'), type: 'damage', sourceId: 'dot', targetId: ms.id,
            x: ms.x + (Math.random() - 0.5) * 14, y: ms.y - 22, amount: dotDmg, crit: false, colorPrimary: dotColor, timestamp: now,
          });
        }
      }
      if (ms.isDummy) { if (ms.hp < ms.maxHp && ms.debuffs.length === 0) ms.hp = Math.min(ms.maxHp, ms.hp + 15); continue; }
      if (now < mob.frozenUntil) continue;

      let target: ActivePlayer | undefined = ms.targetPlayerId ? this.players.get(ms.targetPlayerId) : undefined;
      if (!target || target.snapshot.mapId !== zone.mapId || target.snapshot.channel !== zone.channel || Math.hypot(target.snapshot.x - ms.homeX, target.snapshot.y - ms.homeY) > 420) {
        target = undefined; ms.targetPlayerId = null;
      }
      if (!target) {
        let bestDist = zone.mapId === 'tien_khu_nguc' ? 680 : ms.isBoss ? 270 : 200;
        for (const p of zonePlayers) { const d = Math.hypot(p.snapshot.x - ms.x, p.snapshot.y - ms.y); if (d < bestDist) { bestDist = d; target = p; } }
        if (target) ms.targetPlayerId = target.snapshot.id;
      }
      if (!target) {
        const dh = Math.hypot(ms.homeX - ms.x, ms.homeY - ms.y);
        if (dh > 6) { ms.x += ((ms.homeX - ms.x) / dh) * 3.0; ms.y += ((ms.homeY - ms.y) / dh) * 3.0; }
        else if (ms.hp < ms.maxHp) ms.hp = Math.min(ms.maxHp, ms.hp + Math.round(ms.maxHp * 0.02));
        continue;
      }

      const dx = target.snapshot.x - ms.x, dy = target.snapshot.y - ms.y, dist = Math.hypot(dx, dy) || 1;
      ms.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';

      const attackDist = ms.isBoss ? 82 : 56;
      if (dist > attackDist && now >= mob.rootedUntil) {
        const speed = ms.isBoss ? 3.5 : 3.1;
        const nx = ms.x + (dx / dist) * speed, ny = ms.y + (dy / dist) * speed;
        if (isWorldPosWalkable(zone.mapId, nx, ny)) { ms.x = nx; ms.y = ny; }
      } else if (dist <= attackDist + 16 && now - mob.lastAttackAt >= (ms.isBoss ? 1400 : 1600)) {
        mob.lastAttackAt = now;
        zone.pendingEvents.push({
          id: uid('matk'),
          type: 'mob_attack',
          sourceId: ms.id,
          targetId: target.snapshot.id,
          x: ms.x,
          y: ms.y,
          tx: target.snapshot.x,
          ty: target.snapshot.y,
          colorPrimary: ms.isBoss ? '#f59e0b' : '#ef4444',
          colorSecondary: '#fef08a',
          timestamp: now,
        });
        const atkMult = Math.max(0.6, 1 - this.getDebuffStacks(mob, 'nhiep_hon') * 0.08);
        this.damagePlayer(target, Math.round(mob.atk * atkMult), ms.name, zone, now);
      }

      const specialCd = ms.phase === 3 ? 4200 : ms.phase === 2 ? 5400 : 6800;
      if (ms.isBoss && now - mob.lastSpecialAt >= specialCd) {
        mob.lastSpecialAt = now;
        const roll = Math.random();
        const tid = uid('t');
        if (roll < 0.4) {
          zone.telegraphs.set(tid, { id: tid, mobId: ms.id, kind: 'circle', x: target.snapshot.x, y: target.snapshot.y, radius: 105, createdAt: now, detonateAt: now + 1550, label: 'Thiên Địa Liệt Trảm', damage: Math.round(mob.atk * 2.15), mobName: ms.name });
        } else if (roll < 0.72) {
          zone.telegraphs.set(tid, { id: tid, mobId: ms.id, kind: 'ring', x: ms.x, y: ms.y, radius: 195, innerRadius: 76, createdAt: now, detonateAt: now + 1750, label: 'Long Uy Vòng Tròn (Đứng sát Boss!)', damage: Math.round(mob.atk * 2.3), mobName: ms.name });
        } else {
          zone.telegraphs.set(tid, { id: tid, mobId: ms.id, kind: 'line', x: ms.x, y: ms.y, angle: Math.atan2(dy, dx), radius: 44, length: 290, width: 48, createdAt: now, detonateAt: now + 1450, label: 'Long Tức Xuyên Phá', damage: Math.round(mob.atk * 2.2), mobName: ms.name });
        }
      }
    }
  }

  private damagePlayer(player: ActivePlayer, rawAtk: number, sourceName: string, zone: ZoneInstance, now: number): void {
    const s = player.snapshot;
    if (now < s.invulnUntil) return;
    const factionMit = zone.mapId === 'huyet_vu_quan' && s.faction === 'ma' ? 0.75 : 1.0;
    const dmg = Math.max(4, Math.round((rawAtk - s.def * 0.45) * factionMit));
    s.hp = Math.max(0, s.hp - dmg);
    zone.pendingEvents.push({ id: uid('pdmg'), type: 'damage', sourceId: 'mob', targetId: s.id, x: s.x, y: s.y - 26, amount: dmg, crit: false, colorPrimary: '#f43f5e', timestamp: now });
    if (s.hp <= 0) {
      if (s.mapId === 'tien_khu_nguc') {
        this.zones.delete(`tien_khu_nguc:${s.channel}`);
        s.dungeon = null;
        s.channel = 1;
      }
      const home = MAP_DEFS.thanh_van_thanh;
      s.mapId = 'thanh_van_thanh';
      s.x = home.spawnTx * TILE_SIZE + TILE_SIZE * 0.5;
      s.y = home.spawnTy * TILE_SIZE + TILE_SIZE * 0.5;
      s.hp = s.maxHp; s.mp = s.maxMp; s.invulnUntil = now + 2000;
      this.sendWelcome(player, this.getZone('thanh_van_thanh', s.channel));
      this.send(player.ws, { type: 'toast', text: `Đạo hữu bị [${sourceName}] đánh trọng thương — đã hồi phục tại Thanh Vân Hoàng Thành!`, tone: 'danger' });
    }
  }

  private persistPlayer(player: ActivePlayer): void {
    const s = player.snapshot;
    const sys: PersistedSystems = {
      skillRunes: s.skillRunes,
      unlockedRunes: s.unlockedRunes,
      mainCongPhapId: s.mainCongPhapId,
      subCongPhapId: s.subCongPhapId,
      unlockedCongPhaps: s.unlockedCongPhaps,
      activeFabaoId: s.activeFabaoId,
      unlockedFabaos: s.unlockedFabaos,
      phuBaoDurability: s.phuBaoDurability,
      activePetId: s.activePetId,
      unlockedPets: s.unlockedPets,
      petLevel: s.petLevel,
      abode: s.abode,
      claimedQuests: s.claimedQuests,
      redeemedCodes: s.redeemedCodes,
      fishCaught: s.fishCaught,
      pillsCrafted: s.pillsCrafted,
      khiVan: s.khiVan,
      linhKhoang: s.linhKhoang,
      honKhi: s.honKhi,
      soulSeals: s.soulSeals,
      tienKhuFloor: s.tienKhuFloor,
      dailyClaimedDays: s.dailyClaimedDays,
      claimedMilestones: s.claimedMilestones,
      skillMastery: s.skillMastery,
      testChestClaimed: s.testChestClaimed,
      lastOfflineClaimAt: player.lastOfflineClaimAt,
      pendingOfflineMinutes: s.offlineMinutes,
      combatPower: s.combatPower,
      storyChapter: s.storyChapter,
      claimedStoryChapters: s.claimedStoryChapters,
      unlockedTitles: s.unlockedTitles,
      tuLinhTier: s.tuLinhTier,
      bestiary: s.bestiary,
    };
    updateCharacterPersistence({
      id: s.id, title: s.title, sectId: s.sectId, secondarySectId: s.secondarySectId, activeSet: s.activeSet,
      realmIndex: s.realmIndex, realmSubStage: s.realmSubStage, tuVi: s.tuVi, linhThach: s.linhThach,
      mapId: s.mapId, x: s.x, y: s.y, skillPoints: s.skillPoints, skillLevels: s.skillLevels,
      appearance: s.appearance, equipped: s.equipped, inventory: player.inventory,
      tutorialStep: s.tutorialStep, dummiesHit: s.dummiesHit, mobsKilled: s.mobsKilled,
      systemsJson: JSON.stringify(sys),
    });
    player.dirty = false;
    player.lastSavedAt = Date.now();
  }
}

function pointToSegmentDist(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1, dy = y2 - y1, lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-4) return Math.hypot(px - x1, py - y1);
  const t = clamp(((px - x1) * dx + (py - y1) * dy) / lenSq, 0, 1);
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}
