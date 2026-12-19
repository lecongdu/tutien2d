import React, { useEffect, useRef } from 'react';
import type {
  BossTelegraph,
  CombatEvent,
  Direction,
  GroundLoot,
  MapId,
  MobSnapshot,
  PlayerSnapshot,
} from '../../../shared/types.js';
import { isWorldPosWalkable, MAP_DEFS, MAP_HEIGHT_PX, MAP_WIDTH_PX, TILE_SIZE, type NpcDef } from '../../../shared/maps.js';
import { getSect, isSkillUnlocked } from '../../../shared/sects.js';
import { formatRealmLabel } from '../../../shared/realms.js';
import { drawCompanionPet, drawMobSprite, drawNpcSprite, drawPaperDollCharacter, drawPropPixel } from './pixelSprites.js';
import { getSheetImage } from './authenticSheetAtlas.js';
import { renderLightingAndWeather, renderMapGround } from './mapRenderer.js';
import {
  ParticlePool,
  renderCombatVfx,
  renderFloatingNumbers,
  renderGroundLoots,
  renderTelegraphs,
  type ActiveVfx,
  type FloatingNumber,
} from './vfxRenderer.js';
import { gameSocket } from '../net/client.js';
import { audioEngine } from './AudioEngine.js';

export interface AutoTrainSettings {
  hpPct: number;
  mpPct: number;
  dodgeBoss: boolean;
  useTalisman: boolean;
  autoPickup: boolean;
}

export interface WorldRenderRef {
  self: PlayerSnapshot | null;
  players: PlayerSnapshot[];
  mobs: MobSnapshot[];
  loots: GroundLoot[];
  telegraphs: BossTelegraph[];
  worldTimeMs: number;
  cooldowns: Record<string, number>;
  autoBattle: boolean;
  autoSettings: AutoTrainSettings;
  weatherEnabled: boolean;
  bossSmoothMode: boolean;
  targetMobId: string | null;
  autoWalkTarget: {
    x: number;
    y: number;
    npcId?: string;
    propId?: string;
    hotkeyOnArrive?: string;
    fishOnArrive?: boolean;
  } | null;
}

interface GameCanvasProps {
  worldRef: React.MutableRefObject<WorldRenderRef>;
  pendingEventsRef: React.MutableRefObject<CombatEvent[]>;
  isPlaying: boolean;
  chatOpen: boolean;
  modalOpen: boolean;
  onSelectMob: (mobId: string | null) => void;
  onClickNpc: (npc: NpcDef) => void;
  onOpenWorldMap: () => void;
  onFpsChange: (fps: number) => void;
  onTriggerHotkey: (key: string) => void;
}

interface InterpPos {
  x: number;
  y: number;
  attackUntil: number;
}

interface MobInterpState {
  x: number;
  y: number;
  moving: boolean;
  hitFlashUntil: number;
  attackUntil: number;
  knockX: number;
  knockY: number;
  spawnedAt: number;
  wasDead: boolean;
}

export const GameCanvas: React.FC<GameCanvasProps> = React.memo(({
  worldRef,
  pendingEventsRef,
  isPlaying,
  chatOpen,
  modalOpen,
  onSelectMob,
  onClickNpc,
  onOpenWorldMap,
  onFpsChange,
  onTriggerHotkey,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const localPosRef = useRef<{ x: number; y: number; dir: Direction; moving: boolean; mapId: MapId | null }>({
    x: 42 * TILE_SIZE,
    y: 33 * TILE_SIZE,
    dir: 'down',
    moving: false,
    mapId: null,
  });

  // Store latest props in a ref so the 60FPS requestAnimationFrame loop mounts ONCE and never resets camera/canvas!
  const propsRef = useRef({
    isPlaying,
    chatOpen,
    modalOpen,
    onSelectMob,
    onClickNpc,
    onOpenWorldMap,
    onFpsChange,
    onTriggerHotkey,
  });
  propsRef.current = {
    isPlaying,
    chatOpen,
    modalOpen,
    onSelectMob,
    onClickNpc,
    onOpenWorldMap,
    onFpsChange,
    onTriggerHotkey,
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const keys = new Set<string>();
    const remoteInterp = new Map<string, InterpPos>();
    const mobInterp = new Map<string, MobInterpState>();
    const petInterp = new Map<string, { x: number; y: number }>();
    const particles = new ParticlePool();
    const vfxs: ActiveVfx[] = [];
    const floatNums: FloatingNumber[] = [];
    let cameraX = 42 * TILE_SIZE - window.innerWidth / 2;
    let cameraY = 31 * TILE_SIZE - window.innerHeight / 2;
    let curVelX = 0;
    let curVelY = 0;
    let shakeUntil = 0;
    let lastMoveSentAt = 0;
    let lastStepTrailAt = 0;
    let lastAutoCastAt = 0;
    let lastHoldAttackAt = 0;
    let spaceHeld = false;
    let pendingCast: { slot: 0 | 1 | 2 | 3 | 4 | 5 | 6; mobId: string } | null = null;
    let lastLootCheckAt = 0;
    let frameCount = 0;
    let fpsTimer = performance.now();
    let lastFrameTime = performance.now();
    let rafId = 0;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      ctx.imageSmoothingEnabled = false;
    };
    resize();
    window.addEventListener('resize', resize);

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      const pr = propsRef.current;
      if (!pr.isPlaying) return;

      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        if (!pr.chatOpen && !pr.modalOpen) {
          keys.add(k);
          worldRef.current.autoWalkTarget = null;
          pendingCast = null;
        }
        return;
      }

      if (pr.chatOpen) return;

      if (e.key === 'Tab') {
        e.preventDefault();
        const lp = localPosRef.current;
        const alive = worldRef.current.mobs
          .filter((m) => !m.dead && Math.hypot(m.x - lp.x, m.y - lp.y) <= 520)
          .sort((a, b) => Math.hypot(a.x - lp.x, a.y - lp.y) - Math.hypot(b.x - lp.x, b.y - lp.y));
        if (alive.length > 0) {
          const curIdx = alive.findIndex((m) => m.id === worldRef.current.targetMobId);
          const next = alive[(curIdx + 1) % alive.length];
          worldRef.current.targetMobId = next.id;
          pr.onSelectMob(next.id);
        }
        return;
      }

      if (e.key === 'Shift') {
        e.preventDefault();
        let dx = 0;
        let dy = 0;
        if (keys.has('a') || keys.has('arrowleft')) dx -= 1;
        if (keys.has('d') || keys.has('arrowright')) dx += 1;
        if (keys.has('w') || keys.has('arrowup')) dy -= 1;
        if (keys.has('s') || keys.has('arrowdown')) dy += 1;
        gameSocket.send({ type: 'dash', dx, dy });
        audioEngine.playSfx('dash');
        return;
      }

      if (e.key === ' ') {
        e.preventDefault();
        spaceHeld = true;
        castSkillSlot(0);
        return;
      }

      if (['1', '2', '3', '4', '5', '6'].includes(e.key)) {
        e.preventDefault();
        castSkillSlot(Number(e.key) as 1 | 2 | 3 | 4 | 5 | 6);
        return;
      }

      if (e.key === 'F2') {
        e.preventDefault();
        gameSocket.send({ type: 'swap_weapon_set' });
        return;
      }

      if (e.key === 'Enter') {
        const s = worldRef.current.self;
        if (s) {
          const def = MAP_DEFS[s.mapId];
          const portal = def.props.find((p) => p.kind === 'bagua_portal');
          if (portal) {
            const px = portal.tx * TILE_SIZE + TILE_SIZE * 0.5;
            const py = portal.ty * TILE_SIZE + TILE_SIZE * 0.5;
            if (Math.hypot(localPosRef.current.x - px, localPosRef.current.y - py) < 105) {
              pr.onOpenWorldMap();
              return;
            }
          }
        }
      }

      // Forward ALL Thanh Vân Ký UI / consumable hotkeys (including [G] Hoán Bảo Đài & [L] Cốt Truyện!)
      if (['z', 'x', 'q', 'e', 'r', 'f', 'v', 'n', 'h', 'b', 'c', 'k', 'm', 't', 'y', 'i', 'o', 'j', 'p', 'u', 'g', 'l', ':', ';', 'escape'].includes(k)) {
        e.preventDefault();
        pr.onTriggerHotkey(k);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === ' ') spaceHeld = false;
      keys.delete(e.key.toLowerCase());
    };

    const onBlur = () => {
      spaceHeld = false;
      pendingCast = null;
      keys.clear();
    };

    const findNearestMob = (fromX: number, fromY: number, maxRange = 420): MobSnapshot | null => {
      let best: MobSnapshot | null = null;
      let bestD = maxRange;
      for (const m of worldRef.current.mobs) {
        if (m.dead) continue;
        const d = Math.hypot(m.x - fromX, m.y - fromY);
        if (d < bestD) {
          bestD = d;
          best = m;
        }
      }
      return best;
    };

    const castSkillSlot = (slot: 0 | 1 | 2 | 3 | 4 | 5 | 6, fromPursuit = false) => {
      const s = worldRef.current.self;
      if (!s) return;
      const lp = localPosRef.current;
      let mob = worldRef.current.mobs.find((m) => m.id === worldRef.current.targetMobId && !m.dead) ?? null;
      if (!mob) {
        mob = findNearestMob(lp.x, lp.y, 380);
        if (mob) {
          worldRef.current.targetMobId = mob.id;
          propsRef.current.onSelectMob(mob.id);
        }
      }
      const actSec = getSect(s.activeSet === 1 ? s.sectId : s.secondarySectId);
      const skDef = actSec.skills.find((sk) => sk.slot === slot) ?? actSec.skills[0];
      if (!isSkillUnlocked(skDef, s.skillLevels)) {
        // Forward directly to server so player receives the unlock hint toast without auto-walking
        gameSocket.send({ type: 'cast_skill', slot, tx: lp.x, ty: lp.y });
        return;
      }
      if (!fromPursuit && mob && skDef.castKind !== 'self_buff') {
        const dMob = Math.hypot(mob.x - lp.x, mob.y - lp.y);
        if (dMob > skDef.range + 28 && dMob <= 440) {
          pendingCast = { slot, mobId: mob.id };
          worldRef.current.autoWalkTarget = { x: mob.x, y: mob.y };
          return;
        }
      }
      pendingCast = null;
      const dirOffX = lp.dir === 'left' ? -100 : lp.dir === 'right' ? 100 : 0;
      const dirOffY = lp.dir === 'up' ? -100 : lp.dir === 'down' ? 100 : 0;
      const tx = mob ? mob.x : lp.x + dirOffX;
      const ty = mob ? mob.y : lp.y + dirOffY;

      gameSocket.send({
        type: 'cast_skill',
        slot,
        targetId: mob?.id,
        tx,
        ty,
      });

      const entry = remoteInterp.get(s.id) ?? { x: lp.x, y: lp.y, attackUntil: 0 };
      entry.attackUntil = performance.now() + 335;
      remoteInterp.set(s.id, entry);
      audioEngine.playSfx(slot === 0 ? 'slash' : 'skill');
    };

    const onMouseDown = (e: MouseEvent) => {
      const pr = propsRef.current;
      if (!pr.isPlaying || pr.modalOpen) return;
      const rect = canvas.getBoundingClientRect();
      const worldX = e.clientX - rect.left + cameraX;
      const worldY = e.clientY - rect.top + cameraY;
      const w = worldRef.current;
      const s = w.self;
      if (!s) return;

      // 1. Check click on NPC
      for (const npc of MAP_DEFS[s.mapId].npcs) {
        const nx = npc.tx * TILE_SIZE + TILE_SIZE * 0.5;
        const ny = npc.ty * TILE_SIZE + TILE_SIZE * 0.5;
        if (Math.hypot(worldX - nx, worldY - ny) <= 36) {
          if (Math.hypot(localPosRef.current.x - nx, localPosRef.current.y - ny) <= 145) {
            pr.onClickNpc(npc);
          } else {
            w.autoWalkTarget = { x: nx, y: ny + 32, npcId: npc.id };
          }
          return;
        }
      }

      // 2. Check click on Bagua Portal, Interactive World Resources, or City Landmark Buildings!
      for (const prop of MAP_DEFS[s.mapId].props) {
        const px = prop.tx * TILE_SIZE + TILE_SIZE * 0.5;
        const py = prop.ty * TILE_SIZE + TILE_SIZE * 0.5;
        if (prop.kind === 'bagua_portal' && Math.hypot(worldX - px, worldY - py) <= 72) {
          pr.onOpenWorldMap();
          return;
        }
        if (
          (prop.kind === 'crystal_ore' ||
            prop.kind === 'sword_stele' ||
            prop.kind === 'resonance_altar' ||
            prop.kind === 'treasure_sampan') &&
          Math.hypot(worldX - px, worldY - py) <= 48
        ) {
          if (Math.hypot(localPosRef.current.x - px, localPosRef.current.y - py) <= 155) {
            gameSocket.send({ type: 'interact_prop', propId: prop.id });
            audioEngine.playSfx('pickup');
          } else {
            w.autoWalkTarget = { x: px, y: py + 34, propId: prop.id };
          }
          return;
        }
        if (prop.kind === 'pier' && Math.hypot(worldX - px, worldY - py) <= 46) {
          if (Math.hypot(localPosRef.current.x - px, localPosRef.current.y - py) <= 145) {
            gameSocket.send({ type: 'fish_cast' });
          } else {
            w.autoWalkTarget = { x: px, y: py - 8, fishOnArrive: true };
          }
          return;
        }
        const buildingHotkey =
          prop.kind === 'cave_abode' || prop.kind === 'alchemy_pavilion' || prop.kind === 'spirit_farm'
            ? 'i'
            : prop.kind === 'pagoda' || prop.kind === 'merchant_house' || prop.kind === 'desert_oasis_shop'
              ? 'p'
              : prop.kind === 'blacksmith_forge'
                ? 'b'
                : prop.kind === 'sect_main_hall' || prop.kind === 'sect_side_hall'
                  ? 'k'
                  : prop.kind === 'notice_board'
                    ? 'j'
                    : prop.kind === 'rift_pagoda' || prop.kind === 'quykhu_arena_altar'
                      ? 'tienkhu'
                      : null;
        if (buildingHotkey && Math.hypot(worldX - px, worldY - (py - 18)) <= 56) {
          if (Math.hypot(localPosRef.current.x - px, localPosRef.current.y - (py + 42)) <= 165) {
            pr.onTriggerHotkey(buildingHotkey);
          } else {
            w.autoWalkTarget = { x: px, y: py + 54, hotkeyOnArrive: buildingHotkey };
          }
          return;
        }
      }

      // 3. Check click on Ground Loot
      for (const loot of w.loots) {
        if (Math.hypot(worldX - loot.x, worldY - loot.y) <= 32) {
          if (Math.hypot(localPosRef.current.x - loot.x, localPosRef.current.y - loot.y) <= 160) {
            gameSocket.send({ type: 'pickup_loot', lootId: loot.id });
            audioEngine.playSfx('pickup');
          } else {
            w.autoWalkTarget = { x: loot.x, y: loot.y };
          }
          return;
        }
      }

      // 4. Check click on Mob / Dummy
      for (const mob of w.mobs) {
        if (mob.dead) continue;
        const hitR = mob.isBoss ? 52 : 32;
        if (Math.hypot(worldX - mob.x, worldY - mob.y) <= hitR) {
          w.targetMobId = mob.id;
          pr.onSelectMob(mob.id);
          // If already close, basic attack! Otherwise walk into range
          const activeSect = getSect(s.activeSet === 1 ? s.sectId : s.secondarySectId);
          if (Math.hypot(mob.x - localPosRef.current.x, mob.y - localPosRef.current.y) <= activeSect.attackRange + 36) {
            castSkillSlot(0);
          } else {
            w.autoWalkTarget = { x: mob.x, y: mob.y };
          }
          return;
        }
      }

      // 5. Click-to-move on ground!
      if (isWorldPosWalkable(s.mapId, worldX, worldY)) {
        w.autoWalkTarget = { x: worldX, y: worldY };
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    canvas.addEventListener('mousedown', onMouseDown);

    const loop = (nowPerf: number) => {
      const dt = Math.min(0.05, (nowPerf - lastFrameTime) / 1000);
      lastFrameTime = nowPerf;
      const now = Date.now();
      const w = worldRef.current;
      const s = w.self;

      // Consume incoming combat events -> VFX + floating numbers
      if (pendingEventsRef.current.length > 0) {
        const batch = pendingEventsRef.current.splice(0, pendingEventsRef.current.length);
        for (const ev of batch) {
          if (w.bossSmoothMode && s && ev.sourceId !== s.id && ev.type === 'skill_vfx') {
            continue; // Mượt Boss mode skips other players' skill VFX
          }
          if (ev.type === 'skill_vfx' || ev.type === 'dash' || ev.type === 'blink' || ev.type === 'talisman' || ev.type === 'fabao' || ev.type === 'telegraph_hit' || ev.type === 'breakthrough' || ev.type === 'divine_sense' || ev.type === 'pet_attack' || ev.type === 'fish_catch' || ev.type === 'mob_attack' || ev.type === 'mob_death') {
            const dur = ev.type === 'breakthrough' ? 1150 : ev.type === 'divine_sense' ? 950 : ev.type === 'mob_death' ? 680 : ev.type === 'mob_attack' ? 320 : ev.castKind === 'ultimate' ? 920 : 520;
            vfxs.push({ event: ev, createdAt: now, durationMs: dur });
            if (ev.type === 'mob_attack') {
              const mi = mobInterp.get(ev.sourceId);
              if (mi) mi.attackUntil = nowPerf + 310;
            } else if (ev.type === 'mob_death') {
              particles.spawnSkillBurst(ev.x, ev.y - 10, ev.colorPrimary ?? '#c084fc', ev.colorSecondary ?? '#fef08a', 24, 46);
            }
            // Trigger actor lunge + lush 60FPS particles & real dash ghost trails!
            if (ev.type === 'skill_vfx') {
              const actor = w.players.find((pl) => pl.id === ev.sourceId);
              const entry = remoteInterp.get(ev.sourceId) ?? { x: ev.x, y: ev.y, attackUntil: 0 };
              entry.attackUntil = nowPerf + 335;
              remoteInterp.set(ev.sourceId, entry);
              particles.spawnSkillBurst(ev.tx ?? ev.x, ev.ty ?? ev.y, ev.colorPrimary ?? '#38bdf8', ev.colorSecondary ?? '#fef08a', ev.castKind === 'ultimate' ? 28 : 14, ev.radius ?? 55);
              if (ev.castKind === 'dash_strike' && actor) {
                particles.spawnDashGhosts(ev.x, ev.y, ev.tx ?? ev.x, ev.ty ?? ev.y, actor.appearance, actor.activeSet === 1 ? actor.sectId : actor.secondarySectId, actor.dir, ev.colorPrimary ?? '#38bdf8', now);
              }
            } else if (ev.type === 'dash' || ev.type === 'blink') {
              const actor = w.players.find((pl) => pl.id === ev.sourceId);
              if (actor) {
                particles.spawnDashGhosts(ev.x, ev.y, ev.tx ?? ev.x, ev.ty ?? ev.y, actor.appearance, actor.activeSet === 1 ? actor.sectId : actor.secondarySectId, actor.dir, ev.colorPrimary ?? '#38bdf8', now);
              }
            } else if (ev.type === 'breakthrough' || ev.type === 'talisman' || ev.type === 'fabao') {
              particles.spawnSkillBurst(ev.x, ev.y, ev.colorPrimary ?? '#fde047', ev.colorSecondary ?? '#38bdf8', ev.type === 'breakthrough' ? 36 : 20, ev.radius ?? 90);
            }
            if (ev.type === 'fish_catch' && ev.label) {
              floatNums.push({ id: ev.id, x: ev.x, y: ev.y, text: ev.label, color: '#2dd4bf', crit: false, isProc: true, createdAt: now, durationMs: 1300 });
            }
            if (ev.castKind === 'ultimate' || ev.type === 'breakthrough') {
              shakeUntil = now + 200;
              if (ev.type === 'breakthrough') audioEngine.playSfx('breakthrough');
            }
          } else if (ev.type === 'damage' && ev.amount) {
            floatNums.push({
              id: ev.id,
              x: ev.x + (Math.random() - 0.5) * 18,
              y: ev.y,
              vx: (Math.random() - 0.5) * 26,
              text: String(ev.amount),
              color: ev.colorPrimary ?? (ev.crit ? '#fb923c' : '#e0f2fe'),
              crit: Boolean(ev.crit),
              createdAt: now,
              durationMs: ev.crit ? 980 : 780,
            });
            // Crisp impact sparks + 110ms mob hit-flash & micro knockback recoil!
            particles.spawnHitSparks(ev.x, ev.y, ev.colorPrimary ?? '#38bdf8', ev.crit ? '#fef08a' : '#f8fafc', Boolean(ev.crit));
            if (ev.targetId) {
              const mi = mobInterp.get(ev.targetId);
              if (mi) {
                mi.hitFlashUntil = nowPerf + 115;
                const srcP = w.players.find((pl) => pl.id === ev.sourceId);
                const ang = srcP ? Math.atan2(mi.y - srcP.y, mi.x - srcP.x) : Math.random() * Math.PI * 2;
                const kick = ev.crit ? 9 : 5;
                mi.knockX = Math.cos(ang) * kick;
                mi.knockY = Math.sin(ang) * kick * 0.7;
              }
            }
            if (ev.crit && s && ev.sourceId === s.id) audioEngine.playSfx('crit');
          } else if (ev.type === 'heal' && ev.amount) {
            floatNums.push({
              id: ev.id,
              x: ev.x,
              y: ev.y - 26,
              text: ev.label ?? `+${ev.amount}`,
              color: ev.colorPrimary ?? '#4ade80',
              crit: false,
              createdAt: now,
              durationMs: 850,
            });
          } else if (ev.type === 'proc' && ev.label) {
            floatNums.push({
              id: ev.id,
              x: ev.x,
              y: ev.y,
              text: ev.label,
              color: ev.colorPrimary ?? '#38bdf8',
              crit: false,
              isProc: true,
              createdAt: now,
              durationMs: 1050,
            });
          }
        }
      }

      // Prune expired VFX & floating numbers, and advance 60FPS particle physics!
      particles.update(dt, now);
      for (let i = vfxs.length - 1; i >= 0; i--) {
        if (now - vfxs[i].createdAt > vfxs[i].durationMs) vfxs.splice(i, 1);
      }
      for (let i = floatNums.length - 1; i >= 0; i--) {
        if (now - floatNums[i].createdAt > floatNums[i].durationMs) floatNums.splice(i, 1);
      }

      // Local player movement & Auto-Battle AI
      const pr = propsRef.current;
      const mapId: MapId = s?.mapId ?? 'thanh_van_thanh';
      if (pr.isPlaying && s) {
        const lp = localPosRef.current;
        const mapChanged = lp.mapId !== s.mapId;
        if (mapChanged || Math.hypot(lp.x - s.x, lp.y - s.y) > 175) {
          // Teleport / dash / blink snap
          lp.x = s.x;
          lp.y = s.y;
          lp.mapId = s.mapId;
          if (mapChanged) {
            cameraX = Math.max(0, Math.min(MAP_WIDTH_PX - canvas.width, lp.x - canvas.width / 2));
            cameraY = Math.max(0, Math.min(MAP_HEIGHT_PX - canvas.height, lp.y - canvas.height / 2));
          }
        }

        let vx = 0;
        let vy = 0;
        if (!pr.chatOpen && !pr.modalOpen) {
          if (keys.has('a') || keys.has('arrowleft')) vx -= 1;
          if (keys.has('d') || keys.has('arrowright')) vx += 1;
          if (keys.has('w') || keys.has('arrowup')) vy -= 1;
          if (keys.has('s') || keys.has('arrowdown')) vy += 1;
        }

        // Hold-Space smooth continuous basic combo!
        if (spaceHeld && !pr.chatOpen && !pr.modalOpen && now - lastHoldAttackAt >= 360) {
          lastHoldAttackAt = now;
          castSkillSlot(0);
        }

        // Smart skill-range auto-pursuit (steps smoothly into range and fires immediately!)
        if (pendingCast && vx === 0 && vy === 0) {
          const pmob = w.mobs.find((m) => m.id === pendingCast!.mobId && !m.dead);
          if (!pmob) {
            pendingCast = null;
          } else {
            const actSec = getSect(s.activeSet === 1 ? s.sectId : s.secondarySectId);
            const skDef = actSec.skills.find((sk) => sk.slot === pendingCast!.slot) ?? actSec.skills[0];
            const distP = Math.hypot(pmob.x - lp.x, pmob.y - lp.y);
            if (distP <= skDef.range + 22) {
              const slotToFire = pendingCast.slot;
              pendingCast = null;
              w.autoWalkTarget = null;
              castSkillSlot(slotToFire, true);
            } else {
              w.autoWalkTarget = { x: pmob.x, y: pmob.y };
            }
          }
        }

        // Auto-walk target (NPC / Interactive Prop / Building / Click-to-move)
        if (vx === 0 && vy === 0 && w.autoWalkTarget) {
          const dx = w.autoWalkTarget.x - lp.x;
          const dy = w.autoWalkTarget.y - lp.y;
          const d = Math.hypot(dx, dy);
          if (d < 20) {
            const arrived = w.autoWalkTarget;
            w.autoWalkTarget = null;
            if (arrived.npcId) {
              const npc = MAP_DEFS[mapId].npcs.find((n) => n.id === arrived.npcId);
              if (npc) pr.onClickNpc(npc);
            } else if (arrived.propId) {
              gameSocket.send({ type: 'interact_prop', propId: arrived.propId });
              audioEngine.playSfx('pickup');
            } else if (arrived.hotkeyOnArrive) {
              pr.onTriggerHotkey(arrived.hotkeyOnArrive);
            } else if (arrived.fishOnArrive) {
              gameSocket.send({ type: 'fish_cast' });
            }
          } else {
            vx = dx / d;
            vy = dy / d;
          }
        }

        // Auto-Battle [H] AI (respects player's Cài đặt Train [H] preferences!)
        if (w.autoBattle && vx === 0 && vy === 0) {
          // 1. Auto-dodge inside red Boss circle/ring telegraph
          let dodged = false;
          if (w.autoSettings.dodgeBoss) {
            for (const tel of w.telegraphs) {
              const d = Math.hypot(lp.x - tel.x, lp.y - tel.y);
              if (tel.kind === 'circle' && d < tel.radius + 14) {
                const ang = Math.atan2(lp.y - tel.y, lp.x - tel.x);
                vx = Math.cos(ang);
                vy = Math.sin(ang);
                dodged = true;
                break;
              }
              if (tel.kind === 'ring' && d > (tel.innerRadius ?? 68) - 8 && d < tel.radius + 10) {
                const ang = Math.atan2(tel.y - lp.y, tel.x - lp.x);
                vx = Math.cos(ang);
                vy = Math.sin(ang);
                dodged = true;
                break;
              }
            }
          }

          // 2. Auto HP/MP potion using player's configured % thresholds
          if (s.hp / s.maxHp < w.autoSettings.hpPct / 100 && now > (w.cooldowns['hk_Q'] ?? 0)) {
            gameSocket.send({ type: 'use_hotkey', key: 'Q' });
          } else if (s.mp / s.maxMp < w.autoSettings.mpPct / 100 && now > (w.cooldowns['hk_E'] ?? 0)) {
            gameSocket.send({ type: 'use_hotkey', key: 'E' });
          }

          // 3. Target & attack nearest mob
          if (!dodged) {
            let mob = w.mobs.find((m) => m.id === w.targetMobId && !m.dead) ?? null;
            if (!mob) {
              mob = findNearestMob(lp.x, lp.y, 900);
              if (mob) {
                w.targetMobId = mob.id;
                pr.onSelectMob(mob.id);
              }
            }
            if (mob) {
              const activeSect = getSect(s.activeSet === 1 ? s.sectId : s.secondarySectId);
              const desiredRange = Math.max(58, activeSect.attackRange - 8);
              const dx = mob.x - lp.x;
              const dy = mob.y - lp.y;
              const dist = Math.hypot(dx, dy);
              if (dist > desiredRange) {
                vx = dx / dist;
                vy = dy / dist;
              } else if (now - lastAutoCastAt >= 260) {
                lastAutoCastAt = now;
                if (w.autoSettings.useTalisman && mob.isBoss && now > (w.cooldowns['hk_Z'] ?? 0)) {
                  gameSocket.send({ type: 'use_hotkey', key: 'Z', tx: mob.x, ty: mob.y, targetId: mob.id });
                } else {
                  const activeSkills = activeSect.skills;
                  const priority: Array<0 | 1 | 2 | 3 | 4 | 5 | 6> =
                    s.hp / s.maxHp < 0.65 ? [4, 6, 5, 2, 1, 3, 0] : [6, 5, 2, 1, 3, 0];
                  for (const slot of priority) {
                    const sk = activeSkills.find((x) => x.slot === slot);
                    if (!sk) continue;
                    if (!isSkillUnlocked(sk, s.skillLevels)) continue;
                    const cdUntil = w.cooldowns[sk.id] ?? 0;
                    if (now < cdUntil) continue;
                    if (sk.mpCost > s.mp) continue;
                    castSkillSlot(slot);
                    break;
                  }
                }
              }
            }
          }
        }

        const speed = 220 * (s.mounted ? 1.32 : 1.0) * (now < s.buffSpeedUntil ? 1.25 : 1.0);
        const mag = Math.hypot(vx, vy);
        const desiredVx = mag > 0.01 ? (vx / mag) * speed : 0;
        const desiredVy = mag > 0.01 ? (vy / mag) * speed : 0;
        // Ultra-snappy 55ms momentum curve for silky 8-way starts, turns & stops!
        const velLerp = 1 - Math.exp(-24 * dt);
        curVelX += (desiredVx - curVelX) * velLerp;
        curVelY += (desiredVy - curVelY) * velLerp;
        const curSpd = Math.hypot(curVelX, curVelY);
        if (curSpd > 6) {
          const nx = curVelX * dt;
          const ny = curVelY * dt;
          if (isWorldPosWalkable(mapId, lp.x + nx, lp.y)) lp.x += nx;
          if (isWorldPosWalkable(mapId, lp.x, lp.y + ny)) lp.y += ny;
          if (mag > 0.01) {
            if (Math.abs(vx) > Math.abs(vy)) lp.dir = vx > 0 ? 'right' : 'left';
            else lp.dir = vy > 0 ? 'down' : 'up';
          }
          lp.moving = mag > 0.01 || curSpd > 40;
          // Emit silky walking dust puffs or glowing Ngự Kiếm spirit sparkles!
          if (lp.moving && nowPerf - lastStepTrailAt >= (s.mounted ? 65 : 155)) {
            lastStepTrailAt = nowPerf;
            const actSec = getSect(s.activeSet === 1 ? s.sectId : s.secondarySectId);
            particles.spawnStepTrail(lp.x, lp.y, s.mounted, actSec.accentColor);
          }
        } else {
          curVelX = 0;
          curVelY = 0;
          lp.moving = false;
        }

        // Send movement packets at ~20Hz
        if (now - lastMoveSentAt >= 50) {
          lastMoveSentAt = now;
          gameSocket.send({
            type: 'move',
            x: lp.x,
            y: lp.y,
            dir: lp.dir,
            moving: lp.moving,
          });
        }

        // Auto-pickup nearby ground loots
        if (w.autoSettings.autoPickup && now - lastLootCheckAt >= 320) {
          lastLootCheckAt = now;
          for (const l of w.loots) {
            if (Math.hypot(l.x - lp.x, l.y - lp.y) <= 58) {
              gameSocket.send({ type: 'pickup_loot', lootId: l.id });
              audioEngine.playSfx('pickup');
            }
          }
        }

        // Frame-rate-independent exponential smooth camera follow (butter smooth at 60/120/144Hz!)
        const targetCamX = Math.max(0, Math.min(MAP_WIDTH_PX - canvas.width, lp.x - canvas.width / 2));
        const targetCamY = Math.max(0, Math.min(MAP_HEIGHT_PX - canvas.height, lp.y - canvas.height / 2));
        const camAlpha = 1 - Math.exp(-10.5 * dt);
        cameraX += (targetCamX - cameraX) * camAlpha;
        cameraY += (targetCamY - cameraY) * camAlpha;
      } else {
        // Scenic live panning camera over Thanh Vân Hoàng Thành when on Login/Creator modal!
        const cx = 42 * TILE_SIZE + Math.sin(nowPerf * 0.00025) * 260;
        const cy = 31 * TILE_SIZE + Math.cos(nowPerf * 0.0002) * 140;
        cameraX = Math.max(0, Math.min(MAP_WIDTH_PX - canvas.width, cx - canvas.width / 2));
        cameraY = Math.max(0, Math.min(MAP_HEIGHT_PX - canvas.height, cy - canvas.height / 2));
      }

      // Gentle camera shake only briefly on Ultimates / Breakthrough
      const shakeX = now < shakeUntil ? (Math.random() - 0.5) * 4 : 0;
      const shakeY = now < shakeUntil ? (Math.random() - 0.5) * 4 : 0;
      const drawCamX = Math.round(cameraX + shakeX);
      const drawCamY = Math.round(cameraY + shakeY);

      // ====== RENDER FRAME ======
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // 1. Tilemap ground + animated rivers/lava/clouds
      renderMapGround(ctx, mapId, drawCamX, drawCamY, canvas.width, canvas.height, nowPerf);

      // 2. Ground-layer props (Bagua portal, piers, lotus lanterns)
      const mapDef = MAP_DEFS[mapId];
      for (const prop of mapDef.props) {
        if (prop.kind === 'bagua_portal' || prop.kind === 'quykhu_arena_altar' || prop.kind === 'pier' || prop.kind === 'lotus_lantern' || prop.kind === 'boat') {
          const px = prop.tx * TILE_SIZE + TILE_SIZE * 0.5 - drawCamX;
          const py = prop.ty * TILE_SIZE + TILE_SIZE * 0.5 - drawCamY;
          if (px > -120 && py > -120 && px < canvas.width + 120 && py < canvas.height + 120) {
            drawPropPixel(ctx, prop, px, py, nowPerf);
          }
        }
      }

      // 3. Boss red AoE telegraphs on ground
      renderTelegraphs(ctx, w.telegraphs, drawCamX, drawCamY, now);

      // 4. Crisp 16-bit Pixel Auto-walk destination reticle (4 stepped pixel corner brackets + pulsing diamond)
      if (pr.isPlaying && w.autoWalkTarget) {
        const ax = Math.round(w.autoWalkTarget.x - drawCamX) & ~1;
        const ay = Math.round(w.autoWalkTarget.y - drawCamY) & ~1;
        const expand = (Math.floor(nowPerf / 180) % 3) * 2;
        const rx = 10 + expand;
        const ry = 6 + (expand >> 1);
        ctx.fillStyle = '#082f49';
        ctx.fillRect(ax - 3, ay - 3, 6, 6);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(ax - 2, ay - 2, 4, 4);
        // 4 pixel corner brackets
        ctx.fillRect(ax - rx, ay - ry, 6, 2);
        ctx.fillRect(ax - rx, ay - ry, 2, 4);
        ctx.fillRect(ax + rx - 6, ay - ry, 6, 2);
        ctx.fillRect(ax + rx - 2, ay - ry, 2, 4);
        ctx.fillRect(ax - rx, ay + ry - 2, 6, 2);
        ctx.fillRect(ax - rx, ay + ry - 4, 2, 4);
        ctx.fillRect(ax + rx - 6, ay + ry - 2, 6, 2);
        ctx.fillRect(ax + rx - 2, ay + ry - 4, 2, 4);
      }

      // 4.5. 60FPS Golden Ground Spirit Guide Trail for New Players (Tutorial Steps 1..4 in Thanh Vân Hoàng Thành)
      if (pr.isPlaying && s && s.tutorialStep <= 4 && s.mapId === 'thanh_van_thanh') {
        let guideX: number | null = null;
        let guideY: number | null = null;
        let guideLabel = '';
        if (s.tutorialStep === 1) {
          const lyMoc = mapDef.npcs.find((n) => n.id === 'npc_ly_moc');
          if (lyMoc) {
            guideX = lyMoc.tx * TILE_SIZE + TILE_SIZE * 0.5;
            guideY = lyMoc.ty * TILE_SIZE + TILE_SIZE * 0.5 + 14;
            guideLabel = 'Gặp Chấp Sự Lý Mộc';
          }
        } else if (s.tutorialStep === 2) {
          const dummy = w.mobs.find((m) => m.isDummy && !m.dead);
          if (dummy) {
            guideX = dummy.x;
            guideY = dummy.y + 12;
            guideLabel = `Đánh Mộc Nhân [Phím 1] (${Math.min(3, s.dummiesHit)}/3)`;
          }
        } else if (s.tutorialStep === 4) {
          const portal = mapDef.props.find((p) => p.kind === 'bagua_portal');
          if (portal) {
            guideX = portal.tx * TILE_SIZE + TILE_SIZE * 0.5;
            guideY = portal.ty * TILE_SIZE + TILE_SIZE * 0.5;
            guideLabel = 'Truyền Tống Lịch Luyện [M]';
          }
        }

        if (guideX !== null && guideY !== null) {
          const lp = localPosRef.current;
          const dx = guideX - lp.x;
          const dy = guideY - lp.y;
          const dist = Math.hypot(dx, dy);
          const gx = Math.round(guideX - drawCamX) & ~1;
          const gy = Math.round(guideY - drawCamY) & ~1;
          const expand = (Math.floor(nowPerf / 200) % 3) * 2;

          ctx.save();
          // Pulsing golden 16-bit pixel destination brackets
          ctx.fillStyle = 'rgba(253, 224, 71, 0.9)';
          const bx = 18 + expand;
          const by = 8 + (expand >> 1);
          ctx.fillRect(gx - bx, gy - by, 8, 2);
          ctx.fillRect(gx - bx, gy - by, 2, 6);
          ctx.fillRect(gx + bx - 8, gy - by, 8, 2);
          ctx.fillRect(gx + bx - 2, gy - by, 2, 6);
          ctx.fillRect(gx - bx, gy + by - 2, 8, 2);
          ctx.fillRect(gx - bx, gy + by - 6, 2, 6);
          ctx.fillRect(gx + bx - 8, gy + by - 2, 8, 2);
          ctx.fillRect(gx + bx - 2, gy + by - 6, 2, 6);
          ctx.fillRect(gx - 2, gy - 2, 4, 4);

          // Streaming golden pixel spirit dots from player's feet to objective
          if (dist > 38) {
            const stepPx = 24;
            const flow = (Math.floor(nowPerf / 60) * 3) % stepPx;
            const count = Math.min(16, Math.floor((dist - 24) / stepPx));
            for (let i = 0; i <= count; i++) {
              const dAlong = 22 + flow + i * stepPx;
              if (dAlong >= dist - 18) continue;
              const cx = (Math.round(lp.x + (dx / dist) * dAlong - drawCamX)) & ~1;
              const cy = (Math.round(lp.y + 10 + (dy / dist) * dAlong - drawCamY)) & ~1;
              const fade = Math.min(1, dAlong / 50) * Math.min(1, (dist - dAlong) / 45);
              ctx.globalAlpha = 0.88 * fade;
              ctx.fillStyle = '#78350f';
              ctx.fillRect(cx - 3, cy - 3, 6, 6);
              ctx.fillStyle = '#fde047';
              ctx.fillRect(cx - 2, cy - 2, 4, 4);
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(cx, cy, 2, 2);
            }
            ctx.globalAlpha = 1;
          }

          if (guideLabel) {
            ctx.font = '800 10.5px "Be Vietnam Pro", sans-serif';
            ctx.textAlign = 'center';
            ctx.strokeStyle = 'rgba(0,0,0,0.92)';
            ctx.lineWidth = 3.2;
            ctx.strokeText(guideLabel, gx, gy + 24);
            ctx.fillStyle = '#fef08a';
            ctx.fillText(guideLabel, gx, gy + 24);
          }
          ctx.restore();
        }
      }

      // 5. Ground Loot Drops
      renderGroundLoots(ctx, w.loots, drawCamX, drawCamY, nowPerf);

      // 5.5 Dash & Blink Spirit Ghost Afterimages!
      particles.renderGhosts(ctx, drawCamX, drawCamY, now);

      // 6. Y-Sorted Renderables: Standing Props, NPCs, Mobs, Players!
      type Drawable = { y: number; draw: () => void };
      const drawables: Drawable[] = [];

      for (const prop of mapDef.props) {
        if (prop.kind === 'bagua_portal' || prop.kind === 'quykhu_arena_altar' || prop.kind === 'pier' || prop.kind === 'lotus_lantern' || prop.kind === 'boat') continue;
        const px = prop.tx * TILE_SIZE + TILE_SIZE * 0.5;
        const py = prop.ty * TILE_SIZE + TILE_SIZE * 0.5;
        if (px - drawCamX < -140 || py - drawCamY < -140 || px - drawCamX > canvas.width + 140 || py - drawCamY > canvas.height + 140) {
          continue;
        }
        drawables.push({
          y: py + (prop.kind === 'pagoda' ? 28 : 8),
          draw: () => drawPropPixel(ctx, prop, px - drawCamX, py - drawCamY, nowPerf, mapId),
        });
      }

      for (const npc of mapDef.npcs) {
        const nx = npc.tx * TILE_SIZE + TILE_SIZE * 0.5;
        const ny = npc.ty * TILE_SIZE + TILE_SIZE * 0.5;
        drawables.push({
          y: ny,
          draw: () => {
            const sx = nx - drawCamX;
            const sy = ny - drawCamY;
            drawNpcSprite(ctx, npc, sx, sy, nowPerf);
            // Floating Quest Marker (? / !) above key NPCs
            if (s && npc.id === 'npc_ly_moc' && s.tutorialStep <= 2) {
              const qBob = Math.sin(nowPerf * 0.007) * 3;
              const sym = s.tutorialStep === 1 ? '?' : '!';
              ctx.save();
              ctx.font = '900 18px "Be Vietnam Pro", sans-serif';
              ctx.textAlign = 'center';
              ctx.strokeStyle = '#000000';
              ctx.lineWidth = 4;
              ctx.strokeText(sym, sx, sy - 82 + qBob);
              ctx.fillStyle = s.tutorialStep === 1 ? '#f43f5e' : '#facc15';
              ctx.fillText(sym, sx, sy - 82 + qBob);
              ctx.restore();
            }
          },
        });
      }

      const smoothAlpha = 1 - Math.exp(-16 * dt);
      const knockDecay = Math.exp(-18 * dt);
      for (const mob of w.mobs) {
        let mi = mobInterp.get(mob.id);
        if (!mi) {
          mi = { x: mob.x, y: mob.y, moving: false, hitFlashUntil: 0, attackUntil: 0, knockX: 0, knockY: 0, spawnedAt: nowPerf, wasDead: mob.dead };
          mobInterp.set(mob.id, mi);
        }
        if (mob.dead) {
          mi.wasDead = true;
          continue;
        }
        if (mi.wasDead || Math.hypot(mob.x - mi.x, mob.y - mi.y) > 220) {
          mi.x = mob.x;
          mi.y = mob.y;
          mi.moving = false;
          mi.knockX = 0;
          mi.knockY = 0;
          mi.spawnedAt = nowPerf;
          mi.wasDead = false;
        } else {
          const stepDist = Math.hypot(mob.x - mi.x, mob.y - mi.y);
          mi.moving = stepDist > 0.9;
          mi.x += (mob.x - mi.x) * smoothAlpha;
          mi.y += (mob.y - mi.y) * smoothAlpha;
          mi.knockX *= knockDecay;
          mi.knockY *= knockDecay;
        }
        const spawnEl = Math.min(1, (nowPerf - mi.spawnedAt) / 260);
        const spawnScale = spawnEl < 1 ? 0.4 + spawnEl * 0.6 : 1;
        const mobAtkProg = nowPerf < mi.attackUntil ? 1 - (mi.attackUntil - nowPerf) / 310 : 0;
        const mSnapshot = mi;
        drawables.push({
          y: mSnapshot.y,
          draw: () => {
            ctx.save();
            ctx.translate(-drawCamX, -drawCamY);
            drawMobSprite(ctx, mob, nowPerf, w.targetMobId === mob.id, {
              x: mSnapshot.x,
              y: mSnapshot.y,
              moving: mSnapshot.moving,
              hitFlash: nowPerf < mSnapshot.hitFlashUntil,
              attackProgress: mobAtkProg,
              knockX: mSnapshot.knockX,
              knockY: mSnapshot.knockY,
              spawnScale,
            });
            ctx.restore();
          },
        });
      }

      // Players (self uses client predicted localPosRef; remote players & pets smoothly interpolate at 60FPS!)
      const petAlpha = 1 - Math.exp(-9 * dt);
      for (const p of w.players) {
        const isSelf = Boolean(s && p.id === s.id);
        let rx = p.x;
        let ry = p.y;
        let rdir = p.dir;
        let rmoving = p.moving;

        if (isSelf) {
          rx = localPosRef.current.x;
          ry = localPosRef.current.y;
          rdir = localPosRef.current.dir;
          rmoving = localPosRef.current.moving;
        } else {
          const cur = remoteInterp.get(p.id) ?? { x: p.x, y: p.y, attackUntil: 0 };
          cur.x += (p.x - cur.x) * smoothAlpha;
          cur.y += (p.y - cur.y) * smoothAlpha;
          remoteInterp.set(p.id, cur);
          rx = cur.x;
          ry = cur.y;
        }

        // Spring-follow Companion Spirit Pet
        const desiredPetX = rx + (rdir === 'left' ? 34 : -34);
        const desiredPetY = ry + 4;
        let petPos = petInterp.get(p.id);
        if (!petPos || Math.hypot(desiredPetX - petPos.x, desiredPetY - petPos.y) > 260) {
          petPos = { x: desiredPetX, y: desiredPetY };
          petInterp.set(p.id, petPos);
        } else {
          petPos.x += (desiredPetX - petPos.x) * petAlpha;
          petPos.y += (desiredPetY - petPos.y) * petAlpha;
        }

        const atkEntry = remoteInterp.get(p.id);
        const attackProgress =
          atkEntry && nowPerf < atkEntry.attackUntil ? 1 - (atkEntry.attackUntil - nowPerf) / 335 : 0;

        const pPetX = petPos.x;
        const pPetY = petPos.y;
        const isNearSanctuaryNode =
          mapDef.isSafe &&
          !rmoving &&
          attackProgress <= 0 &&
          !p.mounted &&
          mapDef.props.some(
            (prp) =>
              (prp.kind === 'bagua_portal' || prp.kind === 'resonance_altar') &&
              Math.hypot(rx - (prp.tx * TILE_SIZE + 16), ry - (prp.ty * TILE_SIZE + 16)) < 145
          );
        drawables.push({
          y: ry,
          draw: () => {
            const activeSectId = p.activeSet === 1 ? p.sectId : p.secondarySectId;
            const sx = rx - drawCamX;
            const sy = ry - drawCamY;
            drawCompanionPet(ctx, p.activePetId, sx, sy, rdir, nowPerf, { x: pPetX - drawCamX, y: pPetY - drawCamY });
            drawPaperDollCharacter(ctx, sx, sy, p.appearance, activeSectId, rdir, rmoving, nowPerf, {
              mounted: p.mounted,
              petId: p.activePetId,
              attackProgress,
              buffAtk: now < p.buffAtkUntil,
              buffDef: now < p.buffDefUntil,
              invuln: now < p.invulnUntil,
              realmIndex: p.realmIndex,
              weaponEnhance: p.equipped.weapon?.enhanceLevel ?? 0,
              weaponRarity: p.equipped.weapon?.rarity,
              showFlyingSword: p.appearance.weaponStance === 'fly',
              meditating: isNearSanctuaryNode,
              isSelf,
            });
            drawPlayerOverhead(ctx, p, sx, sy);
          },
        });
      }

      drawables.sort((a, b) => a.y - b.y);
      for (const d of drawables) d.draw();

      // 7. Combat VFX + 60FPS Impact Sparks & Elemental Particles (additive glow)
      renderCombatVfx(ctx, vfxs, drawCamX, drawCamY, now);
      particles.renderParticles(ctx, drawCamX, drawCamY);

      // 8. Day/Night Lighting, Radial Lantern Halos & Weather
      renderLightingAndWeather(
        ctx,
        mapId,
        drawCamX,
        drawCamY,
        canvas.width,
        canvas.height,
        w.worldTimeMs,
        nowPerf,
        w.weatherEnabled
      );

      // 9. Floating Damage & Proc Callouts (always bright above darkness tint!)
      renderFloatingNumbers(ctx, floatNums, drawCamX, drawCamY, now);

      // In-world path signboards (matching Thanh Vân Ký screenshots 52, 168, 238!)
      const signs: Array<{ tx: number; ty: number; title: string; sub?: string; color: string }> =
        mapId === 'thanh_van_thanh'
          ? [
              { tx: 22, ty: 35, title: '« Vọng Nguyệt Liên Hồ', sub: 'Hồ Sen Câu Cá & Ngư Đạo', color: '#fef08a' },
              { tx: 58, ty: 28, title: 'Đông Môn → Kinh Cức Lâm »', sub: 'Bãi Quái Luyện Khí · Boss Thanh Tiêu', color: '#fde68a' },
            ]
          : mapId === 'tu_linh_bi_canh'
            ? [
                { tx: 42, ty: 16, title: '▲ Về Thanh Vân Thành ▲', sub: 'An Toàn · Chủ Thành', color: '#fef08a' },
              ]
            : [];
      if (signs.length > 0) {
        const signpostImg = getSheetImage('prop_signpost');
        const noticeImg = getSheetImage('prop_notice');
        ctx.save();
        ctx.textAlign = 'center';
        for (let idx = 0; idx < signs.length; idx++) {
          const sg = signs[idx];
          const sx = sg.tx * TILE_SIZE - drawCamX;
          const sy = sg.ty * TILE_SIZE - drawCamY;
          if (sx < -220 || sy < -80 || sx > canvas.width + 220 || sy > canvas.height + 80) continue;
          ctx.imageSmoothingEnabled = false;
          if (idx === 0 && noticeImg && mapId === 'thanh_van_thanh') {
            ctx.drawImage(noticeImg, 0, 0, 52, 44, sx - 26, sy + 20, 52, 44);
          } else if (signpostImg) {
            ctx.drawImage(signpostImg, 0, 0, 35, 78, sx - 16, sy + 18, 32, 66);
          }
          ctx.font = '800 12.5px "Be Vietnam Pro", sans-serif';
          ctx.strokeStyle = 'rgba(0,0,0,0.94)';
          ctx.lineWidth = 3.8;
          ctx.strokeText(sg.title, sx, sy);
          ctx.fillStyle = sg.color;
          ctx.fillText(sg.title, sx, sy);
          if (sg.sub) {
            ctx.font = '700 10.5px "Be Vietnam Pro", sans-serif';
            ctx.strokeText(sg.sub, sx, sy + 14);
            ctx.fillStyle = '#cbd5e1';
            ctx.fillText(sg.sub, sx, sy + 14);
          }
        }
        ctx.restore();
      }

      // Portal & Interactive World Landmark proximity prompts!
      if (pr.isPlaying && s) {
        const portal = mapDef.props.find((p) => p.kind === 'bagua_portal');
        if (portal) {
          const px = portal.tx * TILE_SIZE + TILE_SIZE * 0.5;
          const py = portal.ty * TILE_SIZE + TILE_SIZE * 0.5;
          if (Math.hypot(localPosRef.current.x - px, localPosRef.current.y - py) < 105) {
            ctx.save();
            ctx.font = 'bold 12px "Be Vietnam Pro", sans-serif';
            ctx.textAlign = 'center';
            ctx.strokeStyle = 'rgba(0,0,0,0.92)';
            ctx.lineWidth = 3.5;
            ctx.strokeText('[Enter / Click] Truyền tống', px - drawCamX, py - drawCamY - 70);
            ctx.fillStyle = '#fef08a';
            ctx.fillText('[Enter / Click] Truyền tống', px - drawCamX, py - drawCamY - 70);
            ctx.restore();
          }
        }
        for (const prop of mapDef.props) {
          const promptText =
            prop.kind === 'crystal_ore'
              ? '[Click] Khai Khoáng'
              : prop.kind === 'sword_stele'
                ? '[Click] Cảm Ngộ Kiếm Ý'
                : prop.kind === 'resonance_altar'
                  ? '[Click] Tọa Thiền Tụ Linh'
                  : prop.kind === 'treasure_sampan'
                    ? '[Click] Khám Phá Bảo Thuyền'
                    : prop.kind === 'pier'
                      ? '[Click] Buông Cần Câu Cá'
                      : prop.kind === 'rift_pagoda'
                        ? '[Click] Vào Tiên Khư 15 Tầng'
                        : prop.kind === 'cave_abode'
                          ? '[Click] Vào Động Phủ [I]'
                          : null;
          if (!promptText) continue;
          const px = prop.tx * TILE_SIZE + TILE_SIZE * 0.5;
          const py = prop.ty * TILE_SIZE + TILE_SIZE * 0.5;
          if (Math.hypot(localPosRef.current.x - px, localPosRef.current.y - py) < 118) {
            ctx.save();
            ctx.font = '800 11px "Be Vietnam Pro", sans-serif';
            ctx.textAlign = 'center';
            ctx.strokeStyle = 'rgba(0,0,0,0.94)';
            ctx.lineWidth = 3.2;
            ctx.strokeText(promptText, px - drawCamX, py - drawCamY + 26);
            ctx.fillStyle = '#5eead4';
            ctx.fillText(promptText, px - drawCamX, py - drawCamY + 26);
            ctx.restore();
            break;
          }
        }
      }

      // FPS tracker
      frameCount += 1;
      if (nowPerf - fpsTimer >= 1000) {
        pr.onFpsChange(Math.min(60, Math.round((frameCount * 1000) / (nowPerf - fpsTimer))));
        frameCount = 0;
        fpsTimer = nowPerf;
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      canvas.removeEventListener('mousedown', onMouseDown);
    };
  }, [pendingEventsRef, worldRef]);

  return <canvas ref={canvasRef} className="game-canvas" />;
});

function drawPlayerOverhead(ctx: CanvasRenderingContext2D, p: PlayerSnapshot, sx: number, sy: number): void {
  const activeSect = getSect(p.activeSet === 1 ? p.sectId : p.secondarySectId);
  const realmCore = formatRealmLabel(p.realmIndex, p.realmSubStage).split(' · ')[0];
  const isSupremeTitle = p.title === 'Thiên Hạ Đệ Nhất' || p.title === 'Cửu Thiên Phi Thăng' || p.title === 'Trảm Long Kiếm Tôn';

  ctx.save();
  ctx.textAlign = 'center';

  // Ornate Pixel Title Plaque from /assets/tvk/title_plaques_atlas.png (positioned cleanly above 2x 72x84 Pixel Chibi!)
  ctx.font = '800 10.5px "Be Vietnam Pro", sans-serif';
  const titleLabel = p.title;
  const titleW = Math.max(96, ctx.measureText(titleLabel).width + 32);
  const py = sy - 98;
  const titleAtlas = getSheetImage('titlePlaques');
  if (titleAtlas) {
    // Pick exact verified tight rect from title_plaques_atlas.png based on title / faction / realm!
    const plaqueRect: [number, number, number, number] = isSupremeTitle
      ? [192, 5, 136, 36] // Imperial Twin-Dragon Plaque
      : p.faction === 'ma'
        ? [195, 47, 130, 36] // Abyssal Demon Eye Plaque
        : p.realmIndex >= 3
          ? [14, 89, 147, 36] // Celestial Cloud & Lotus Plaque
          : activeSect.id === 'kiem' || activeSect.id === 'dao' || activeSect.id === 'truong' || activeSect.id === 'quyen'
            ? [22, 47, 132, 36] // Sword-Sect Steel Scroll Plaque
            : p.realmIndex >= 1
              ? [24, 5, 128, 36] // Jade Scroll Title Plaque
              : [200, 89, 120, 36]; // Initiate Nature Scroll Plaque
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      titleAtlas,
      plaqueRect[0],
      plaqueRect[1],
      plaqueRect[2],
      plaqueRect[3],
      Math.round(sx - titleW / 2),
      py - 5,
      Math.round(titleW),
      26
    );
  } else if (isSupremeTitle) {
    const g = ctx.createLinearGradient(sx - titleW / 2, py, sx + titleW / 2, py + 16);
    g.addColorStop(0, '#5c1914');
    g.addColorStop(0.5, '#992c1b');
    g.addColorStop(1, '#5c1914');
    ctx.fillStyle = g;
    ctx.fillRect(sx - titleW / 2, py, titleW, 16);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(sx - titleW / 2, py, titleW, 16);
  } else {
    ctx.fillStyle = 'rgba(13, 19, 31, 0.88)';
    ctx.fillRect(sx - titleW / 2, py, titleW, 16);
    ctx.strokeStyle = '#c7984b';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(sx - titleW / 2, py, titleW, 16);
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.92)';
  ctx.lineWidth = 2.8;
  ctx.strokeText(titleLabel, sx, py + 11.5);
  ctx.fillStyle = '#fef08a';
  ctx.fillText(titleLabel, sx, py + 11.5);

  // Player Name (clean cyan/white for Chính, crimson tag for Ma)
  ctx.font = '800 12.5px "Be Vietnam Pro", sans-serif';
  ctx.strokeStyle = 'rgba(0,0,0,0.95)';
  ctx.lineWidth = 3.5;
  const displayName = p.faction === 'ma' ? `「Ma」 ${p.name}` : p.name;
  ctx.strokeText(displayName, sx, sy - 67);
  ctx.fillStyle = p.faction === 'ma' ? '#fca5a5' : '#7dd3fc';
  ctx.fillText(displayName, sx, sy - 67);

  // Compact Realm + Colored [Weapon] bracket
  ctx.font = '700 10px "Be Vietnam Pro", sans-serif';
  const wTag = `[${activeSect.weaponName}]`;
  const leftW = ctx.measureText(`${realmCore} `).width;
  const rightW = ctx.measureText(wTag).width;
  const startX = sx - (leftW + rightW) / 2;
  ctx.textAlign = 'left';
  ctx.strokeText(realmCore, startX, sy - 55);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText(realmCore, startX, sy - 55);
  ctx.strokeText(wTag, startX + leftW, sy - 55);
  ctx.fillStyle = p.faction === 'ma' ? '#f87171' : '#38bdf8';
  ctx.fillText(wTag, startX + leftW, sy - 55);
  ctx.textAlign = 'center';

  // Subtle HP bar if damaged
  if (p.hp < p.maxHp) {
    const bw = 44;
    ctx.fillStyle = 'rgba(0,0,0,0.85)';
    ctx.fillRect(sx - bw / 2 - 1, sy - 50, bw + 2, 5);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(sx - bw / 2, sy - 49, Math.round(bw * (p.hp / p.maxHp)), 3);
  }

  ctx.restore();
}
