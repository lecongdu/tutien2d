import crypto from 'node:crypto';
import { Router } from 'express';
import {
  createSession,
  createUser,
  getCharacterByName,
  getLeaderboard,
  getUserByToken,
  getUserByUsername,
  insertCharacter,
  listCharactersByUser,
} from './db.js';
import type { Appearance, SectId } from '../../shared/types.js';
import { APPEARANCE_PRESETS, rollRandomSpiritRoot } from '../../shared/realms.js';
import { createStarterInventory } from '../../shared/items.js';
import { MAP_DEFS, TILE_SIZE } from '../../shared/maps.js';
import { SECT_MAP } from '../../shared/sects.js';

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, keyHex] = stored.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function makeId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(8).toString('hex')}`;
}

function createInitialCharacterRecord(params: {
  userId: string;
  name: string;
  sectId: SectId;
  appearance: Appearance;
  spiritRootId: string;
}) {
  const secondarySectId: SectId = params.sectId === 'kiem' ? 'dao' : 'kiem';
  const primarySect = SECT_MAP[params.sectId] ?? SECT_MAP.kiem;
  const secondarySect = SECT_MAP[secondarySectId] ?? SECT_MAP.dao;
  // Brand-new character starts with ONLY 1 active sect skill ([1] Chiêu Bản Mệnh Khởi Đầu)!
  const starterSkills: Record<string, number> = {
    [primarySect.skills[1].id]: 1,
    [secondarySect.skills[1].id]: 1,
  };
  const starter = createStarterInventory(params.sectId);
  const spawnMap = MAP_DEFS.thanh_van_thanh;
  const jitterX = (Math.random() - 0.5) * 36;
  const jitterY = (Math.random() - 0.5) * 24;
  const id = makeId('char');
  insertCharacter({
    id,
    user_id: params.userId,
    name: params.name,
    title: 'Thanh Vân Tân Đệ Tử',
    sect_id: params.sectId,
    secondary_sect_id: secondarySectId,
    active_set: 1,
    realm_index: 1, // Start at Luyện Khí Tầng 1 so players can immediately enjoy skills & combat
    realm_sub_stage: 0,
    tu_vi: 0,
    linh_thach: 160,
    spirit_root_id: params.spiritRootId,
    map_id: 'thanh_van_thanh',
    x: spawnMap.spawnTx * TILE_SIZE + TILE_SIZE * 0.5 + jitterX,
    y: spawnMap.spawnTy * TILE_SIZE + TILE_SIZE * 0.5 + jitterY,
    skill_points: 0,
    skill_levels_json: JSON.stringify(starterSkills),
    appearance_json: JSON.stringify(params.appearance),
    equipped_json: JSON.stringify({ weapon: starter.weapon, robe: starter.robe }),
    inventory_json: JSON.stringify(starter.items),
    tutorial_step: 1,
    dummies_hit: 0,
    mobs_killed: 0,
    updated_at: Date.now(),
  });
  return id;
}

export function createAuthRouter(): Router {
  const router = Router();

  router.post('/auth/register', (req, res) => {
    try {
      const username = String(req.body?.username ?? '').trim();
      const password = String(req.body?.password ?? '');
      if (username.length < 3 || username.length > 40 || !/^[a-zA-Z0-9_.@-]+$/.test(username)) {
        res.status(400).json({ error: 'Tài khoản cần 3–40 ký tự (chữ không dấu, số, _, ., @).' });
        return;
      }
      if (password.length < 4) {
        res.status(400).json({ error: 'Mật khẩu tối thiểu 4 ký tự.' });
        return;
      }
      if (getUserByUsername(username)) {
        res.status(409).json({ error: 'Tài khoản đã tồn tại, vui lòng chọn tên khác hoặc bấm Vào game.' });
        return;
      }
      const userId = makeId('usr');
      createUser(userId, username, hashPassword(password), false);
      const token = crypto.randomBytes(24).toString('hex');
      createSession(token, userId);
      res.json({
        token,
        user: { id: userId, username, isGuest: false },
        characters: listCharactersByUser(userId),
      });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message || 'Lỗi máy chủ khi đăng ký.' });
    }
  });

  router.post('/auth/login', (req, res) => {
    try {
      const username = String(req.body?.username ?? '').trim();
      const password = String(req.body?.password ?? '');
      if (!username || !password) {
        res.status(400).json({ error: 'Vui lòng nhập đầy đủ tài khoản và mật khẩu.' });
        return;
      }
      const user = getUserByUsername(username);
      if (!user || !verifyPassword(password, user.password_hash)) {
        res.status(401).json({ error: 'Sai tài khoản hoặc mật khẩu.' });
        return;
      }
      const token = crypto.randomBytes(24).toString('hex');
      createSession(token, user.id);
      res.json({
        token,
        user: { id: user.id, username: user.username, isGuest: Boolean(user.is_guest) },
        characters: listCharactersByUser(user.id),
      });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message || 'Lỗi máy chủ khi đăng nhập.' });
    }
  });

  router.post('/auth/guest', (_req, res) => {
    const suffix = Math.floor(10 + Math.random() * 899);
    const username = `guest_${Date.now().toString(36)}_${suffix}`;
    const userId = makeId('gst');
    createUser(userId, username, hashPassword(crypto.randomBytes(12).toString('hex')), true);
    const token = crypto.randomBytes(24).toString('hex');
    createSession(token, userId);

    let charName = `Khách Đạo Hữu ${suffix}`;
    while (getCharacterByName(charName)) {
      charName = `Khách Đạo Hữu ${Math.floor(100 + Math.random() * 8999)}`;
    }
    const preset = APPEARANCE_PRESETS[0];
    const root = rollRandomSpiritRoot();
    const charId = createInitialCharacterRecord({
      userId,
      name: charName,
      sectId: 'kiem',
      appearance: preset.appearance,
      spiritRootId: root.id,
    });

    res.json({
      token,
      user: { id: userId, username, isGuest: true },
      characterId: charId,
      characters: listCharactersByUser(userId),
    });
  });

  router.get('/auth/me', (req, res) => {
    const token = String(req.headers.authorization ?? '').replace(/^Bearer\s+/i, '').trim();
    if (!token) {
      res.status(401).json({ error: 'Chưa đăng nhập.' });
      return;
    }
    const user = getUserByToken(token);
    if (!user) {
      res.status(401).json({ error: 'Phiên đăng nhập đã hết hạn.' });
      return;
    }
    res.json({
      user: { id: user.id, username: user.username, isGuest: Boolean(user.is_guest) },
      characters: listCharactersByUser(user.id),
    });
  });

  router.post('/characters', (req, res) => {
    const token = String(req.headers.authorization ?? '').replace(/^Bearer\s+/i, '').trim();
    const user = token ? getUserByToken(token) : undefined;
    if (!user) {
      res.status(401).json({ error: 'Vui lòng đăng nhập trước khi tạo nhân vật.' });
      return;
    }
    const name = String(req.body?.name ?? '').trim();
    if (name.length < 2 || name.length > 20) {
      res.status(400).json({ error: 'Đạo hiệu cần từ 2 đến 20 ký tự.' });
      return;
    }
    if (getCharacterByName(name)) {
      res.status(409).json({ error: 'Đạo hiệu này đã có đạo hữu sử dụng.' });
      return;
    }
    const sectRaw = String(req.body?.sectId ?? 'kiem') as SectId;
    const sectId: SectId = SECT_MAP[sectRaw] ? sectRaw : 'kiem';
    const appearance: Appearance = req.body?.appearance ?? APPEARANCE_PRESETS[0].appearance;
    const spiritRootId = String(req.body?.spiritRootId ?? rollRandomSpiritRoot().id);

    const charId = createInitialCharacterRecord({
      userId: user.id,
      name,
      sectId,
      appearance,
      spiritRootId,
    });

    res.json({
      characterId: charId,
      characters: listCharactersByUser(user.id),
    });
  });

  router.get('/leaderboard', (_req, res) => {
    res.json({ entries: getLeaderboard(20) });
  });

  return router;
}
