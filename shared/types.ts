export type Direction = 'down' | 'up' | 'left' | 'right';
export type Faction = 'chinh' | 'ma';

export type SectId =
  | 'kiem'
  | 'dao'
  | 'truong'
  | 'quyen'
  | 'cung'
  | 'phien'
  | 'but'
  | 'huyet_liem'
  | 'hon_phien'
  | 'doc_cham';

export type ElementType =
  | 'kim_loi'
  | 'hoa'
  | 'thuy_bang'
  | 'tho'
  | 'moc'
  | 'phong'
  | 'mac'
  | 'huyet'
  | 'am_hon'
  | 'co_doc';

export type DebuffType =
  | 'te_liet'
  | 'thieu_dot'
  | 'han_bang'
  | 'vo_giap'
  | 'moc_doc'
  | 'phong_quyen'
  | 'mac_an'
  | 'xuat_huyet'
  | 'nhiep_hon'
  | 'co_trung';

export type SkillCastKind =
  | 'melee_arc'
  | 'aoe_rain'
  | 'dash_strike'
  | 'multi_proj'
  | 'self_buff'
  | 'line_beam'
  | 'ultimate'
  | 'pull_vortex'
  | 'root_trap'
  | 'chain_hook';

export interface SkillDef {
  id: string;
  slot: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  name: string;
  desc: string;
  shortTag: string;
  element: ElementType;
  multiplier: number; // 1.45 = 145% ATK
  cooldownMs: number;
  mpCost: number;
  hpCostPct?: number; // For Huyết Liêm (e.g. 0.08 = 8% maxHP)
  range: number;
  radius: number;
  castKind: SkillCastKind;
  hits?: number;
  debuff?: DebuffType;
  debuffStacks?: number;
  detonateDebuff?: DebuffType;
  detonateBonusPerStack?: number;
  delayedCutMs?: number; // Xuyên Vân Kiếm 600ms delayed seal cut
  healPct?: number;
  mpRestorePct?: number;
  atkBuffPct?: number;
  defBuffPct?: number;
  speedBuffPct?: number;
  buffDurationMs?: number;
  lifestealPct?: number;
  freezeMs?: number;
  rootMs?: number;
  pullTarget?: boolean;
  colorPrimary: string;
  colorSecondary: string;
}

export interface SectDef {
  id: SectId;
  name: string;
  sectTitle: string;
  weaponName: string;
  starterWeaponName: string;
  faction: Faction;
  element: ElementType;
  elementLabel: string;
  roleTag: string;
  rangeLabel: string;
  difficulty: 'Dễ' | 'Trung bình' | 'Cao';
  recommended?: boolean;
  unlockRealmIndex: number; // 0 for Chinh, 1 (Luyen Khi) or 2 (Truc Co) - we allow trying Ma Dao freely or from Truc Co with warning
  bonusHp: number;
  bonusMp: number;
  bonusAtk: number;
  bonusDef: number;
  bonusCrit: number; // 0.08 = 8%
  attackRange: number;
  passiveName: string;
  passiveDebuff: DebuffType;
  passiveDesc: string;
  accentColor: string;
  secondaryColor: string;
  pros: string[];
  skills: SkillDef[];
}

export interface Appearance {
  gender: 'nam' | 'nu';
  skinColor: string;
  hairStyle: number; // 0..5
  hairColor: string;
  robeStyle: number; // 0..4
  robeColor: string;
  trimColor: string;
  eyeColor: string;
  crownStyle: number; // 0..3
  weaponStance: 'hand' | 'fly';
  wingSkin?: 'frost' | 'demon' | 'jade' | 'sword_wheel' | 'phoenix' | 'fox_tail';
  mountSkin?: 'sword' | 'qilin' | 'tiger' | 'crane' | 'lotus' | 'azure_dragon';
  unlockedCosmetics?: string[];
}

export interface SpiritRootDef {
  id: string;
  name: string;
  tier: 'nguy' | 'chan' | 'thien' | 'di';
  tierLabel: string;
  tuViMult: number;
  critBonus: number;
  skillDmgBonus: number;
  color: string;
  desc: string;
}

export type MapId =
  | 'thanh_van_thanh'
  | 'vong_nguyet_ho'
  | 'lac_ha_thon'
  | 'kinh_cuc_lam'
  | 'tu_linh_bi_canh'
  | 'han_bang_nguyen'
  | 'liet_duong_sa_mac'
  | 'hac_vu_trach'
  | 'huyet_vu_quan'
  | 'van_hon_uyen'
  | 'dia_hoa_ma_uyen'
  | 'huyen_thien_thanh'
  | 'thien_mon'
  | 'phu_khong_tien_dao'
  | 'tien_khu_nguc';

export interface DungeonState {
  floor: number;
  guardianName: string;
  remainingMobs: number;
  totalMobs: number;
  cleared: boolean;
  startedAt: number;
}

export type EquipmentSlot = 'weapon' | 'robe' | 'crown' | 'pendant' | 'boots';
export type ItemRarity = 'pham' | 'linh' | 'dia' | 'thien' | 'tien';

export interface EquipmentStats {
  hp?: number;
  mp?: number;
  atk?: number;
  def?: number;
  crit?: number;
}

export interface InventoryItem {
  uid: string;
  templateId: string;
  name: string;
  kind: 'equipment' | 'consumable' | 'talisman' | 'material';
  slot?: EquipmentSlot;
  sectRestrict?: SectId;
  rarity: ItemRarity;
  levelReq: number;
  enhanceLevel?: number; // +0..+12 Cường Hóa
  stats?: EquipmentStats;
  powerScore: number;
  quantity: number;
  desc: string;
  iconColor: string;
}

export interface EquippedGear {
  weapon?: InventoryItem;
  robe?: InventoryItem;
  crown?: InventoryItem;
  pendant?: InventoryItem;
  boots?: InventoryItem;
}

export interface DebuffState {
  type: DebuffType;
  stacks: number;
  expiresAt: number;
}

export interface HerbPlotState {
  plotIndex: number;
  herbId: string | null;
  plantedAt: number;
  readyAt: number;
}

export interface AbodeState {
  level: number;
  linhLoCount: number; // Thanh Linh Dịch for instant herb ripening
  danDoc: number; // Pill poison 0..100
  herbs: Record<string, number>; // herbId -> harvested qty
  plots: HerbPlotState[];
}

export interface PartyMemberSummary {
  id: string;
  name: string;
  hp: number;
  maxHp: number;
  realmIndex: number;
  sectId: SectId;
  mapId: MapId;
  isLeader: boolean;
}

export interface AuctionListing {
  id: string;
  sellerId: string;
  sellerName: string;
  price: number;
  item: InventoryItem;
  createdAt: number;
}

export interface MailEntry {
  id: string;
  charId: string;
  sender: string;
  title: string;
  body: string;
  stone: number;
  tuVi: number;
  linhKhoang: number;
  honKhi: number;
  claimed: boolean;
  createdAt: number;
}

export interface FriendSummary {
  id: string;
  name: string;
  sectId: SectId;
  faction: Faction;
  realmIndex: number;
  realmSubStage: number;
  mapId: MapId;
  combatPower: number;
  online: boolean;
  isFriend: boolean;
}

export interface PlayerSnapshot {
  id: string;
  name: string;
  title: string;
  sectId: SectId;
  secondarySectId: SectId;
  activeSet: 1 | 2;
  faction: Faction;
  realmIndex: number; // 0 = Phàm Nhân, 1..13 = Đại Cảnh Giới
  realmSubStage: number; // 0..3 (or 0..9 for Luyện Khí)
  tuVi: number;
  tuViMax: number;
  linhThach: number;
  spiritRootId: string;
  mapId: MapId;
  channel: number;
  x: number;
  y: number;
  dir: Direction;
  moving: boolean;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  atk: number;
  def: number;
  crit: number;
  combatPower: number;
  dashCharges: number;
  maxDashCharges: number;
  skillPoints: number;
  skillLevels: Record<string, number>;
  skillRunes: Record<string, string[]>; // skillId -> up to 3 Linh Văn IDs
  unlockedRunes: string[];
  mainCongPhapId: string;
  subCongPhapId: string | null;
  unlockedCongPhaps: string[];
  activeFabaoId: 'thien_loi_chau' | 'huyen_quang_kinh' | 'thai_hu_kiem_hoan' | 'hon_nguyen_ho_lo';
  unlockedFabaos: string[];
  echoSkillUntil: number; // Huyền Quang Kính x2 next skill window!
  phuBaoDurability: number; // [F] Phù Bảo 0..100
  activePetId: 'cuu_vi_ho' | 'thanh_loan' | 'tieu_thanh_long' | 'han_bang_ky_lan';
  unlockedPets: string[];
  petLevel: number;
  abode: AbodeState;
  claimedQuests: string[];
  redeemedCodes: string[];
  fishCaught: number;
  pillsCrafted: number;
  khiVan: number; // Luck 0..1000
  linhKhoang: number; // Spirit Ore for Forging +1..+12
  honKhi: number; // Soul Essence for Tụ Hồn
  soulSeals: Record<string, number>; // sealId -> level (0..20)
  tienKhuFloor: number; // Highest cleared Tiên Khư floor (0..15)
  dailyClaimedDays: number[]; // Claimed days 1..7 in Ưu đãi
  claimedMilestones: string[]; // Claimed milestone reward IDs
  skillMastery: Record<string, number>; // skillId -> casts (0..300)
  unreadMails: number;
  offlineMinutes: number;
  offlineEarnedTuVi: number;
  offlineEarnedStone: number;
  friendIds: string[];
  testChestClaimed: boolean;
  storyChapter: number; // Current main story chapter 1..8
  claimedStoryChapters: number[];
  unlockedTitles: string[];
  tuLinhTier: number; // Active Tụ Linh Bí Cảnh tier 1..8
  dungeon?: DungeonState | null;
  bestiary: Record<string, number>; // mob templateId -> kills
  partyId: string | null;
  partyMembers: PartyMemberSummary[];
  appearance: Appearance;
  equipped: EquippedGear;
  buffAtkUntil: number;
  buffDefUntil: number;
  buffSpeedUntil: number;
  invulnUntil: number;
  mounted: boolean;
  pkMode: 'peace' | 'faction' | 'free';
  tutorialStep: number; // 1..5
  dummiesHit: number;
  mobsKilled: number;
  isGuest?: boolean;
}

export interface MobSnapshot {
  id: string;
  templateId: string;
  name: string;
  tag: string;
  isBoss: boolean;
  isDummy: boolean;
  level: number;
  element: ElementType;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  dir: Direction;
  hp: number;
  maxHp: number;
  dead: boolean;
  respawnAt: number;
  targetPlayerId: string | null;
  debuffs: DebuffState[];
  phase: 1 | 2 | 3;
  spriteKind:
    | 'dummy_taichi'
    | 'dummy_train'
    | 'wolf'
    | 'treant'
    | 'snake'
    | 'dragon_azure'
    | 'demon_cultist'
    | 'yin_soldier'
    | 'fire_demon'
    | 'dragon_black'
    | 'star_spirit'
    | 'celestial_guard'
    | 'dragon_violet'
    | 'wolf_alpha';
}

export interface BossTelegraph {
  id: string;
  mobId: string;
  kind: 'circle' | 'ring' | 'line';
  x: number;
  y: number;
  angle?: number;
  radius: number;
  innerRadius?: number;
  length?: number;
  width?: number;
  createdAt: number;
  detonateAt: number;
  label: string;
}

export interface GroundLoot {
  id: string;
  x: number;
  y: number;
  mapId: MapId;
  channel: number;
  ownerId: string;
  linhThach?: number;
  item?: InventoryItem;
  createdAt: number;
}

export interface CombatEvent {
  id: string;
  type:
    | 'skill_vfx'
    | 'damage'
    | 'heal'
    | 'dash'
    | 'proc'
    | 'breakthrough'
    | 'telegraph_hit'
    | 'blink'
    | 'talisman'
    | 'fabao'
    | 'pet_attack'
    | 'mob_attack'
    | 'mob_death'
    | 'divine_sense'
    | 'fish_catch';
  sourceId: string;
  sourceName?: string;
  targetId?: string;
  skillId?: string;
  skillName?: string;
  sectId?: SectId;
  castKind?: SkillCastKind;
  x: number;
  y: number;
  tx?: number;
  ty?: number;
  radius?: number;
  amount?: number;
  crit?: boolean;
  colorPrimary?: string;
  colorSecondary?: string;
  label?: string;
  timestamp: number;
}

export type ChatChannel = 'khu' | 'doi' | 'the_gioi' | 'rieng' | 'bang' | 'he_thong' | 'thong_bao';

export interface ChatMessage {
  id: string;
  channel: ChatChannel;
  senderId?: string;
  senderName: string;
  senderFaction?: Faction;
  senderRealm?: string;
  senderSect?: SectId;
  text: string;
  coords?: { mapId: MapId; mapName: string; x: number; y: number };
  timestamp: number;
}

export interface ServerAnnouncement {
  id: string;
  kind: 'thien_dao' | 'di_tuong' | 'thong_bao';
  title: string;
  text: string;
  timestamp: number;
}

export interface CharacterSummary {
  id: string;
  name: string;
  sectId: SectId;
  faction: Faction;
  realmIndex: number;
  realmSubStage: number;
  mapId: MapId;
  combatPower: number;
  appearance: Appearance;
}

// Client -> Server WebSocket Messages
export type ClientMessage =
  | { type: 'auth'; token: string; characterId: string }
  | { type: 'move'; x: number; y: number; dir: Direction; moving: boolean }
  | { type: 'dash'; dx: number; dy: number }
  | { type: 'cast_skill'; slot: 0 | 1 | 2 | 3 | 4 | 5 | 6; targetId?: string; tx: number; ty: number }
  | { type: 'swap_weapon_set' }
  | { type: 'switch_sect'; sectId: SectId; targetSet?: 1 | 2 }
  | { type: 'upgrade_skill'; skillId: string }
  | { type: 'use_hotkey'; key: 'Z' | 'X' | 'Q' | 'E' | 'R' | 'F' | 'V' | 'N'; tx?: number; ty?: number; targetId?: string }
  | { type: 'divine_sense' }
  | { type: 'fish_cast' }
  | { type: 'summon_world_boss' }
  | { type: 'abode_plant'; plotIndex: number; herbId: string }
  | { type: 'abode_accelerate'; plotIndex: number }
  | { type: 'abode_harvest'; plotIndex: number }
  | { type: 'abode_craft_pill'; recipeId: string }
  | { type: 'fabao_select'; fabaoId: 'thien_loi_chau' | 'huyen_quang_kinh' | 'thai_hu_kiem_hoan' | 'hon_nguyen_ho_lo' }
  | { type: 'pet_select'; petId: 'cuu_vi_ho' | 'thanh_loan' | 'tieu_thanh_long' | 'han_bang_ky_lan' }
  | { type: 'pet_upgrade' }
  | { type: 'rune_unlock_and_socket'; skillId: string; slotIndex: 0 | 1 | 2; runeId: string }
  | { type: 'cong_phap_equip'; congPhapId: string; role: 'main' | 'sub' }
  | { type: 'quest_claim'; questId: string }
  | { type: 'shop_buy'; offerId: string }
  | { type: 'redeem_giftcode'; code: string }
  | { type: 'enhance_slot'; slot: EquipmentSlot }
  | { type: 'optimize_gear' }
  | { type: 'interact_prop'; propId: string }
  | { type: 'party_action'; action: 'create' | 'join' | 'leave'; targetId?: string }
  | { type: 'soul_upgrade'; sealId: string }
  | { type: 'tien_khu_challenge'; floor: number }
  | { type: 'dungeon_leave' }
  | { type: 'story_claim'; chapter: number }
  | { type: 'equip_title'; title: string }
  | { type: 'tu_linh_enter'; tier: number }
  | { type: 'claim_daily'; day: number }
  | { type: 'claim_milestone'; milestoneId: string }
  | { type: 'claim_offline' }
  | { type: 'claim_test_chest' }
  | { type: 'craft_talisman'; recipeId: string }
  | { type: 'sell_trash' }
  | { type: 'auction_query' }
  | { type: 'auction_post'; uid: string; price: number }
  | { type: 'auction_buy'; listingId: string }
  | { type: 'mail_query' }
  | { type: 'mail_claim'; mailId: string }
  | { type: 'mail_claim_all' }
  | { type: 'friend_action'; action: 'query' | 'add' | 'remove'; targetId?: string }
  | { type: 'teleport'; mapId: MapId; channel?: number }
  | { type: 'switch_channel'; channel: number }
  | { type: 'pickup_loot'; lootId: string }
  | { type: 'equip_item'; uid: string }
  | { type: 'sell_item'; uid: string }
  | { type: 'breakthrough' }
  | { type: 'toggle_stance' }
  | { type: 'toggle_pk' }
  | { type: 'chat'; channel: 'khu' | 'doi' | 'the_gioi' | 'bang'; text: string; shareCoords?: boolean }
  | { type: 'npc_action'; npcId: string; action: string; payload?: string }
  | { type: 'ping'; t: number };

// Server -> Client WebSocket Messages
export type ServerMessage =
  | {
      type: 'welcome';
      self: PlayerSnapshot;
      inventory: InventoryItem[];
      cooldowns: Record<string, number>;
      players: PlayerSnapshot[];
      mobs: MobSnapshot[];
      loots: GroundLoot[];
      telegraphs: BossTelegraph[];
      chatHistory: ChatMessage[];
      worldTimeMs: number;
      weather: { kind: 'clear' | 'rain' | 'spirit_motes'; tempC: number; label: string };
      channelCounts: Record<number, number>;
    }
  | {
      type: 'world_state';
      self: PlayerSnapshot;
      players: PlayerSnapshot[];
      mobs: MobSnapshot[];
      loots: GroundLoot[];
      telegraphs: BossTelegraph[];
      events: CombatEvent[];
      worldTimeMs: number;
      channelCounts: Record<number, number>;
    }
  | { type: 'inventory_sync'; inventory: InventoryItem[]; equipped: EquippedGear; quickEquip?: InventoryItem }
  | { type: 'cooldowns_sync'; cooldowns: Record<string, number> }
  | { type: 'auction_list'; listings: AuctionListing[] }
  | { type: 'mail_list'; mails: MailEntry[] }
  | { type: 'friend_list'; friends: FriendSummary[] }
  | { type: 'chat_message'; message: ChatMessage }
  | { type: 'announcement'; announcement: ServerAnnouncement }
  | { type: 'toast'; text: string; tone?: 'gold' | 'jade' | 'danger' }
  | { type: 'pong'; t: number; serverTime: number }
  | { type: 'error'; message: string };
