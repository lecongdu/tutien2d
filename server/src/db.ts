import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import type {
  Appearance,
  CharacterSummary,
  ChatChannel,
  ChatMessage,
  EquippedGear,
  Faction,
  InventoryItem,
  MapId,
  SectId,
} from '../../shared/types.js';
import { getSect } from '../../shared/sects.js';
import { calcItemPower } from '../../shared/items.js';
import { getRealmDef } from '../../shared/realms.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(__dirname, '../../data');
fs.mkdirSync(dataDir, { recursive: true });

const dbPath = path.join(dataDir, 'thanhvanky.db');
export const db = new DatabaseSync(dbPath);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA synchronous = NORMAL;

  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    is_guest INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS characters (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    name TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL DEFAULT 'Thanh Vân Tân Đệ Tử',
    sect_id TEXT NOT NULL DEFAULT 'kiem',
    secondary_sect_id TEXT NOT NULL DEFAULT 'dao',
    active_set INTEGER NOT NULL DEFAULT 1,
    realm_index INTEGER NOT NULL DEFAULT 1,
    realm_sub_stage INTEGER NOT NULL DEFAULT 0,
    tu_vi INTEGER NOT NULL DEFAULT 0,
    linh_thach INTEGER NOT NULL DEFAULT 120,
    spirit_root_id TEXT NOT NULL DEFAULT 'chan_linh_can',
    map_id TEXT NOT NULL DEFAULT 'thanh_van_thanh',
    x REAL NOT NULL DEFAULT 1020,
    y REAL NOT NULL DEFAULT 756,
    skill_points INTEGER NOT NULL DEFAULT 3,
    skill_levels_json TEXT NOT NULL DEFAULT '{}',
    appearance_json TEXT NOT NULL,
    equipped_json TEXT NOT NULL DEFAULT '{}',
    inventory_json TEXT NOT NULL DEFAULT '[]',
    tutorial_step INTEGER NOT NULL DEFAULT 1,
    dummies_hit INTEGER NOT NULL DEFAULT 0,
    mobs_killed INTEGER NOT NULL DEFAULT 0,
    systems_json TEXT NOT NULL DEFAULT '{}',
    updated_at INTEGER NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS chat_messages (
    id TEXT PRIMARY KEY,
    channel TEXT NOT NULL,
    sender_name TEXT NOT NULL,
    sender_faction TEXT,
    sender_realm TEXT,
    sender_sect TEXT,
    text TEXT NOT NULL,
    coords_json TEXT,
    timestamp INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS auction_listings (
    id TEXT PRIMARY KEY,
    seller_id TEXT NOT NULL,
    seller_name TEXT NOT NULL,
    price INTEGER NOT NULL,
    item_json TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS player_mails (
    id TEXT PRIMARY KEY,
    char_id TEXT NOT NULL,
    sender TEXT NOT NULL,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    stone INTEGER NOT NULL DEFAULT 0,
    tu_vi INTEGER NOT NULL DEFAULT 0,
    linh_khoang INTEGER NOT NULL DEFAULT 0,
    hon_khi INTEGER NOT NULL DEFAULT 0,
    claimed INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS player_friends (
    char_id TEXT NOT NULL,
    friend_id TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    PRIMARY KEY (char_id, friend_id)
  );
`);

try {
  db.exec(`ALTER TABLE characters ADD COLUMN systems_json TEXT NOT NULL DEFAULT '{}'`);
} catch {
  // Column already exists
}

// Seed initial Chat KTG welcome messages if table is empty
const countRow = db.prepare('SELECT COUNT(*) as c FROM chat_messages').get() as { c: number };
if (countRow.c === 0) {
  const now = Date.now();
  const insert = db.prepare(`
    INSERT INTO chat_messages (id, channel, sender_name, sender_faction, sender_realm, sender_sect, text, coords_json, timestamp)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insert.run(
    'seed_1',
    'thong_bao',
    'Thiên Đạo Sứ Giả',
    'chinh',
    'Đại La Kim Tiên',
    'kiem',
    'Chào mừng đạo hữu đến với Thanh Vân Ký Online! Nhấn [T] mở Chat KTG, gặp Chấp Sự Lý Mộc nhận Binh Khí Tân Thủ, nhấn [K] đổi 10 Môn Phái Chính–Ma và [M] mở Bản Đồ truyền tống.',
    null,
    now - 120000
  );
  insert.run(
    'seed_2',
    'the_gioi',
    'Lệ Phi Vũ',
    'chinh',
    'Nguyên Anh · Trung kỳ',
    'kiem',
    'Mẹo tân thủ: Thử combo [1] Mưa Kiếm + [2] Xuyên Vân Kiếm trên Mộc Nhân rồi vào Tụ Linh Bí Cảnh bấm [H] treo máy luyện cảnh giới cực nhanh nha ae!',
    null,
    now - 60000
  );
}

export interface UserRow {
  id: string;
  username: string;
  password_hash: string;
  is_guest: number;
  created_at: number;
}

export interface CharacterRow {
  id: string;
  user_id: string;
  name: string;
  title: string;
  sect_id: SectId;
  secondary_sect_id: SectId;
  active_set: 1 | 2;
  realm_index: number;
  realm_sub_stage: number;
  tu_vi: number;
  linh_thach: number;
  spirit_root_id: string;
  map_id: MapId;
  x: number;
  y: number;
  skill_points: number;
  skill_levels_json: string;
  appearance_json: string;
  equipped_json: string;
  inventory_json: string;
  tutorial_step: number;
  dummies_hit: number;
  mobs_killed: number;
  systems_json?: string;
  updated_at: number;
}

export function createUser(id: string, username: string, passwordHash: string, isGuest = false): UserRow {
  const now = Date.now();
  db.prepare('INSERT INTO users (id, username, password_hash, is_guest, created_at) VALUES (?, ?, ?, ?, ?)').run(
    id,
    username,
    passwordHash,
    isGuest ? 1 : 0,
    now
  );
  return { id, username, password_hash: passwordHash, is_guest: isGuest ? 1 : 0, created_at: now };
}

export function getUserByUsername(username: string): UserRow | undefined {
  return db.prepare('SELECT * FROM users WHERE LOWER(username) = LOWER(?)').get(username) as UserRow | undefined;
}

export function getUserById(id: string): UserRow | undefined {
  return db.prepare('SELECT * FROM users WHERE id = ?').get(id) as UserRow | undefined;
}

export function createSession(token: string, userId: string): void {
  db.prepare('INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)').run(token, userId, Date.now());
}

export function getUserByToken(token: string): UserRow | undefined {
  const row = db
    .prepare(
      `SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?`
    )
    .get(token) as UserRow | undefined;
  return row;
}

export function insertCharacter(row: CharacterRow): void {
  db.prepare(`
    INSERT INTO characters (
      id, user_id, name, title, sect_id, secondary_sect_id, active_set,
      realm_index, realm_sub_stage, tu_vi, linh_thach, spirit_root_id,
      map_id, x, y, skill_points, skill_levels_json, appearance_json,
      equipped_json, inventory_json, tutorial_step, dummies_hit, mobs_killed, systems_json, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    row.id,
    row.user_id,
    row.name,
    row.title,
    row.sect_id,
    row.secondary_sect_id,
    row.active_set,
    row.realm_index,
    row.realm_sub_stage,
    row.tu_vi,
    row.linh_thach,
    row.spirit_root_id,
    row.map_id,
    row.x,
    row.y,
    row.skill_points,
    row.skill_levels_json,
    row.appearance_json,
    row.equipped_json,
    row.inventory_json,
    row.tutorial_step,
    row.dummies_hit,
    row.mobs_killed,
    row.systems_json ?? '{}',
    row.updated_at
  );
}

export function getCharacterById(id: string): CharacterRow | undefined {
  return db.prepare('SELECT * FROM characters WHERE id = ?').get(id) as CharacterRow | undefined;
}

export function getCharacterByName(name: string): CharacterRow | undefined {
  return db.prepare('SELECT * FROM characters WHERE name = ?').get(name) as CharacterRow | undefined;
}

interface StoredSysSummary {
  combatPower?: number;
  tienKhuFloor?: number;
  petLevel?: number;
  soulSeals?: Record<string, number>;
  unlockedTitles?: string[];
}

function resolveRowCombatSummary(r: CharacterRow): { combatPower: number; tienKhuFloor: number; petLevel: number } {
  const sys = safeParse<StoredSysSummary>(r.systems_json, {});
  const tienKhuFloor = sys.tienKhuFloor ?? 0;
  const petLevel = sys.petLevel ?? 1;
  if (typeof sys.combatPower === 'number' && sys.combatPower > 0) {
    return { combatPower: Math.round(sys.combatPower), tienKhuFloor, petLevel };
  }
  const equipped = safeParse<EquippedGear>(r.equipped_json, {});
  const realm = getRealmDef(r.realm_index);
  const gearPower = Object.values(equipped).reduce((acc, it) => {
    if (!it) return acc;
    const enhMult = 1 + (it.enhanceLevel ?? 0) * 0.12;
    return acc + Math.round(calcItemPower(it.stats) * enhMult);
  }, 0);
  const sealLevels = Object.values(sys.soulSeals ?? {}).reduce((a, b) => a + (Number(b) || 0), 0);
  const titleBonus = Math.max(0, ((sys.unlockedTitles?.length ?? 1) - 1) * 45);
  const petBonus = Math.max(0, (petLevel - 1) * 55);
  const basePower = Math.round(realm.baseHp * 0.6 + realm.baseAtk * 6.5 + realm.baseDef * 5.2 + r.realm_sub_stage * 85);
  return {
    combatPower: basePower + gearPower + sealLevels * 52 + titleBonus + petBonus,
    tienKhuFloor,
    petLevel,
  };
}

export function listCharactersByUser(userId: string): CharacterSummary[] {
  const rows = db.prepare('SELECT * FROM characters WHERE user_id = ? ORDER BY updated_at DESC').all(userId) as unknown as CharacterRow[];
  return rows.map((r) => {
    const sect = getSect(r.sect_id);
    const { combatPower } = resolveRowCombatSummary(r);
    return {
      id: r.id,
      name: r.name,
      sectId: r.sect_id,
      faction: sect.faction,
      realmIndex: r.realm_index,
      realmSubStage: r.realm_sub_stage,
      mapId: r.map_id,
      combatPower,
      appearance: safeParse<Appearance>(r.appearance_json, {
        gender: 'nam',
        skinColor: '#f5d2b8',
        hairStyle: 0,
        hairColor: '#1e2436',
        robeStyle: 0,
        robeColor: '#e4ecf2',
        trimColor: '#2ea89c',
        eyeColor: '#2563eb',
        crownStyle: 1,
        weaponStance: 'hand',
      }),
    };
  });
}

export function updateCharacterPersistence(params: {
  id: string;
  title: string;
  sectId: SectId;
  secondarySectId: SectId;
  activeSet: 1 | 2;
  realmIndex: number;
  realmSubStage: number;
  tuVi: number;
  linhThach: number;
  mapId: MapId;
  x: number;
  y: number;
  skillPoints: number;
  skillLevels: Record<string, number>;
  appearance: Appearance;
  equipped: EquippedGear;
  inventory: InventoryItem[];
  tutorialStep: number;
  dummiesHit: number;
  mobsKilled: number;
  systemsJson: string;
}): void {
  db.prepare(`
    UPDATE characters SET
      title = ?,
      sect_id = ?,
      secondary_sect_id = ?,
      active_set = ?,
      realm_index = ?,
      realm_sub_stage = ?,
      tu_vi = ?,
      linh_thach = ?,
      map_id = ?,
      x = ?,
      y = ?,
      skill_points = ?,
      skill_levels_json = ?,
      appearance_json = ?,
      equipped_json = ?,
      inventory_json = ?,
      tutorial_step = ?,
      dummies_hit = ?,
      mobs_killed = ?,
      systems_json = ?,
      updated_at = ?
    WHERE id = ?
  `).run(
    params.title,
    params.sectId,
    params.secondarySectId,
    params.activeSet,
    params.realmIndex,
    params.realmSubStage,
    params.tuVi,
    params.linhThach,
    params.mapId,
    params.x,
    params.y,
    params.skillPoints,
    JSON.stringify(params.skillLevels),
    JSON.stringify(params.appearance),
    JSON.stringify(params.equipped),
    JSON.stringify(params.inventory),
    params.tutorialStep,
    params.dummiesHit,
    params.mobsKilled,
    params.systemsJson,
    Date.now(),
    params.id
  );
}

export function insertChatMessage(msg: ChatMessage): void {
  db.prepare(`
    INSERT INTO chat_messages (id, channel, sender_name, sender_faction, sender_realm, sender_sect, text, coords_json, timestamp)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    msg.id,
    msg.channel,
    msg.senderName,
    msg.senderFaction ?? null,
    msg.senderRealm ?? null,
    msg.senderSect ?? null,
    msg.text,
    msg.coords ? JSON.stringify(msg.coords) : null,
    msg.timestamp
  );
}

export function getRecentChatMessages(limit = 40): ChatMessage[] {
  const rows = db
    .prepare('SELECT * FROM chat_messages ORDER BY timestamp DESC LIMIT ?')
    .all(limit) as unknown as Array<{
    id: string;
    channel: ChatChannel;
    sender_name: string;
    sender_faction: Faction | null;
    sender_realm: string | null;
    sender_sect: SectId | null;
    text: string;
    coords_json: string | null;
    timestamp: number;
  }>;

  return rows.reverse().map((r) => ({
    id: r.id,
    channel: r.channel,
    senderName: r.sender_name,
    senderFaction: r.sender_faction ?? undefined,
    senderRealm: r.sender_realm ?? undefined,
    senderSect: r.sender_sect ?? undefined,
    text: r.text,
    coords: r.coords_json ? safeParse(r.coords_json, undefined) : undefined,
    timestamp: r.timestamp,
  }));
}

export function getLeaderboard(limit = 30): Array<{
  id: string;
  name: string;
  sectId: SectId;
  faction: Faction;
  realmIndex: number;
  realmSubStage: number;
  mobsKilled: number;
  linhThach: number;
  tienKhuFloor: number;
  petLevel: number;
  combatPower: number;
}> {
  const rows = db.prepare('SELECT * FROM characters ORDER BY realm_index DESC, realm_sub_stage DESC, tu_vi DESC LIMIT ?').all(Math.max(limit, 50)) as unknown as CharacterRow[];
  return rows
    .map((r) => {
      const sect = getSect(r.sect_id);
      const { combatPower, tienKhuFloor, petLevel } = resolveRowCombatSummary(r);
      return {
        id: r.id,
        name: r.name,
        sectId: r.sect_id,
        faction: sect.faction,
        realmIndex: r.realm_index,
        realmSubStage: r.realm_sub_stage,
        mobsKilled: r.mobs_killed,
        linhThach: r.linh_thach,
        tienKhuFloor,
        petLevel,
        combatPower,
      };
    })
    .sort((a, b) => b.combatPower - a.combatPower)
    .slice(0, limit);
}

export function safeParse<T>(json: string | null | undefined, fallback: T): T {
  if (!json) return fallback;
  try {
    return JSON.parse(json) as T;
  } catch {
    return fallback;
  }
}

// ==================== HOÁN BẢO ĐÀI (AUCTION HOUSE) ====================
function seedInitialAuctionListings(): void {
  const row = db.prepare('SELECT COUNT(*) as c FROM auction_listings').get() as { c: number };
  if (row.c > 0) return;
  const now = Date.now();
  const seeds: Array<{ id: string; sellerName: string; price: number; item: InventoryItem }> = [
    {
      id: 'auc_seed_1',
      sellerName: 'Vạn Bảo Các · Đấu Giá',
      price: 260,
      item: {
        uid: 'auc_item_1',
        templateId: 'eq_weapon_thien',
        name: 'Thanh Sương Lôi Kiếm (Thiên)',
        kind: 'equipment',
        slot: 'weapon',
        rarity: 'thien',
        levelReq: 1,
        enhanceLevel: 3,
        stats: { atk: 44, crit: 0.08, hp: 90 },
        powerScore: 460,
        quantity: 1,
        desc: 'Bảo kiếm dẫn thiên lôi, đã cường hóa +3 sẵn từ Vạn Bảo Các.',
        iconColor: '#c084fc',
      },
    },
    {
      id: 'auc_seed_2',
      sellerName: 'Đạo Tôn Thượng Giới',
      price: 420,
      item: {
        uid: 'auc_item_2',
        templateId: 'eq_robe_tien',
        name: 'Cửu Thiên Lưu Vân Tiên Bào',
        kind: 'equipment',
        slot: 'robe',
        rarity: 'tien',
        levelReq: 2,
        enhanceLevel: 4,
        stats: { hp: 380, def: 32, mp: 140 },
        powerScore: 680,
        quantity: 1,
        desc: 'Tiên bào dệt từ tinh vân Cửu Thiên, hộ thể vững như bàn thạch.',
        iconColor: '#f59e0b',
      },
    },
    {
      id: 'auc_seed_3',
      sellerName: 'Lệ Phi Vũ',
      price: 185,
      item: {
        uid: 'auc_item_3',
        templateId: 'eq_pendant_dia',
        name: 'Bích Hải Định Hồn Ngọc Bội',
        kind: 'equipment',
        slot: 'pendant',
        rarity: 'dia',
        levelReq: 1,
        enhanceLevel: 2,
        stats: { atk: 24, mp: 110, crit: 0.06 },
        powerScore: 310,
        quantity: 1,
        desc: 'Ngọc bội ôn dưỡng thần thức, tăng mạnh bạo kích chiêu thức.',
        iconColor: '#38bdf8',
      },
    },
    {
      id: 'auc_seed_4',
      sellerName: 'Hàn Lập · Phàm Nhân',
      price: 210,
      item: {
        uid: 'auc_item_4',
        templateId: 'eq_boots_thien',
        name: 'Ngự Phong Lăng Ba Tiên Hài',
        kind: 'equipment',
        slot: 'boots',
        rarity: 'thien',
        levelReq: 1,
        enhanceLevel: 2,
        stats: { hp: 210, def: 20, crit: 0.05 },
        powerScore: 365,
        quantity: 1,
        desc: 'Tiên hài bước trên mặt nước không gợn sóng, tăng độ né tránh.',
        iconColor: '#c084fc',
      },
    },
  ];
  const stmt = db.prepare(
    'INSERT INTO auction_listings (id, seller_id, seller_name, price, item_json, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  );
  for (const s of seeds) {
    stmt.run(s.id, 'npc_auction', s.sellerName, s.price, JSON.stringify(s.item), now);
  }
}
seedInitialAuctionListings();

export function listAuctionListings(): Array<{
  id: string;
  sellerId: string;
  sellerName: string;
  price: number;
  item: InventoryItem;
  createdAt: number;
}> {
  const rows = db
    .prepare('SELECT * FROM auction_listings ORDER BY created_at DESC LIMIT 60')
    .all() as unknown as Array<{
    id: string;
    seller_id: string;
    seller_name: string;
    price: number;
    item_json: string;
    created_at: number;
  }>;
  return rows.map((r) => ({
    id: r.id,
    sellerId: r.seller_id,
    sellerName: r.seller_name,
    price: r.price,
    item: safeParse<InventoryItem>(r.item_json, {
      uid: r.id,
      templateId: 'unknown',
      name: 'Vật phẩm',
      kind: 'material',
      rarity: 'pham',
      levelReq: 1,
      powerScore: 0,
      quantity: 1,
      desc: '',
      iconColor: '#94a3b8',
    }),
    createdAt: r.created_at,
  }));
}

export function insertAuctionListing(
  id: string,
  sellerId: string,
  sellerName: string,
  price: number,
  item: InventoryItem
): void {
  db.prepare(
    'INSERT INTO auction_listings (id, seller_id, seller_name, price, item_json, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(id, sellerId, sellerName, price, JSON.stringify(item), Date.now());
}

export function deleteAuctionListing(id: string): boolean {
  const res = db.prepare('DELETE FROM auction_listings WHERE id = ?').run(id);
  return Number(res.changes ?? 0) > 0;
}

// ==================== HÒM THƯ (MAILBOX) ====================
export function createPlayerMail(params: {
  id: string;
  charId: string;
  sender: string;
  title: string;
  body: string;
  stone?: number;
  tuVi?: number;
  linhKhoang?: number;
  honKhi?: number;
}): void {
  db.prepare(`
    INSERT INTO player_mails (id, char_id, sender, title, body, stone, tu_vi, linh_khoang, hon_khi, claimed, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
  `).run(
    params.id,
    params.charId,
    params.sender,
    params.title,
    params.body,
    params.stone ?? 0,
    params.tuVi ?? 0,
    params.linhKhoang ?? 0,
    params.honKhi ?? 0,
    Date.now()
  );
}

export function ensureWelcomeMails(charId: string): void {
  const c = db.prepare('SELECT COUNT(*) as n FROM player_mails WHERE char_id = ?').get(charId) as { n: number };
  if (c.n > 0) return;
  createPlayerMail({
    id: `mail_welcome_${charId}`,
    charId,
    sender: 'Thanh Vân Chưởng Môn',
    title: 'Thư Nhập Môn · Thanh Vân Vấn Đạo Lục',
    body: '“Đại đạo vô hình sinh nhật nguyệt, phàm thân nhất niệm hướng Thanh Vân.” Tuổi thọ phàm nhân tựa sương đầu cỏ, nay đạo hữu đã bước qua Nam Môn, hãy mở [L] đọc Thanh Vân Vấn Đạo Lục (16 Chương & 10 Thiên Cơ Kỳ Ngộ), nhận lấy chút Linh Thạch, Linh Khoáng và Hồn Khí làm lộ phí cầu đạo!',
    stone: 180,
    tuVi: 150,
    linhKhoang: 10,
    honKhi: 60,
  });
  createPlayerMail({
    id: `mail_beta_${charId}`,
    charId,
    sender: 'Thiên Cơ Lão Nhân',
    title: 'Thiên Cơ Cẩm Nang · Mười Chốn Cơ Duyên',
    body: 'Lão phu bấm quẻ thấy Cửu Châu sắp nổi phong vân, dưới gốc đào cổ Lạc Hà, đáy hồ Vọng Nguyệt, cát vàng Liệt Dương và thềm mây Nam Thiên Môn đều ẩn giấu Kỳ Ngộ ngàn năm! Nhớ nhập thêm Giftcode TANTHU, BETA0812, KHAIMOTHANHVAN để trợ lực độ kiếp nhé.',
    stone: 220,
    tuVi: 240,
    linhKhoang: 8,
    honKhi: 80,
  });
}

export function listPlayerMails(charId: string): Array<{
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
}> {
  const rows = db
    .prepare('SELECT * FROM player_mails WHERE char_id = ? ORDER BY created_at DESC LIMIT 40')
    .all(charId) as unknown as Array<{
    id: string;
    char_id: string;
    sender: string;
    title: string;
    body: string;
    stone: number;
    tu_vi: number;
    linh_khoang: number;
    hon_khi: number;
    claimed: number;
    created_at: number;
  }>;
  return rows.map((r) => ({
    id: r.id,
    charId: r.char_id,
    sender: r.sender,
    title: r.title,
    body: r.body,
    stone: r.stone,
    tuVi: r.tu_vi,
    linhKhoang: r.linh_khoang,
    honKhi: r.hon_khi,
    claimed: r.claimed === 1,
    createdAt: r.created_at,
  }));
}

export function markMailClaimed(mailId: string, charId: string): boolean {
  const res = db
    .prepare('UPDATE player_mails SET claimed = 1 WHERE id = ? AND char_id = ? AND claimed = 0')
    .run(mailId, charId);
  return Number(res.changes ?? 0) > 0;
}

export function countUnreadMails(charId: string): number {
  const row = db
    .prepare('SELECT COUNT(*) as n FROM player_mails WHERE char_id = ? AND claimed = 0')
    .get(charId) as { n: number };
  return row.n;
}

// ==================== HẢO HỮU (FRIENDS) ====================
export function listFriendIds(charId: string): string[] {
  const rows = db
    .prepare('SELECT friend_id FROM player_friends WHERE char_id = ?')
    .all(charId) as unknown as Array<{ friend_id: string }>;
  return rows.map((r) => r.friend_id);
}

export function addFriendRow(charId: string, friendId: string): void {
  db.prepare('INSERT OR IGNORE INTO player_friends (char_id, friend_id, created_at) VALUES (?, ?, ?)').run(
    charId,
    friendId,
    Date.now()
  );
}

export function removeFriendRow(charId: string, friendId: string): void {
  db.prepare('DELETE FROM player_friends WHERE char_id = ? AND friend_id = ?').run(charId, friendId);
}

export function listRecentDaoists(limit = 30): CharacterRow[] {
  return db
    .prepare('SELECT * FROM characters ORDER BY updated_at DESC LIMIT ?')
    .all(limit) as unknown as CharacterRow[];
}
