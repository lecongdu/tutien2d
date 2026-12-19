import type { Appearance, BossTelegraph, CombatEvent, Direction, GroundLoot, SectId } from '../../../shared/types.js';
import { RARITY_META } from '../../../shared/items.js';
import { getSheetImage, type SheetId } from './authenticSheetAtlas.js';
import { renderArticulatedCharacter } from './charPixelRenderer.js';

export interface ActiveVfx {
  event: CombatEvent;
  createdAt: number;
  durationMs: number;
}

export interface FloatingNumber {
  id: string;
  x: number;
  y: number;
  vx?: number;
  text: string;
  subText?: string;
  color: string;
  crit: boolean;
  isProc?: boolean;
  createdAt: number;
  durationMs: number;
}

export interface PixelParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  drag: number;
  additive: boolean;
  shape: 'square' | 'spark' | 'ring';
}

export interface GhostTrail {
  x: number;
  y: number;
  appearance: Appearance;
  sectId: SectId;
  dir: Direction;
  tint: string;
  createdAt: number;
  durationMs: number;
}

const MAX_PARTICLES = 360;

export class ParticlePool {
  public particles: PixelParticle[] = [];
  public ghosts: GhostTrail[] = [];

  public spawn(p: Omit<PixelParticle, 'life'>): void {
    if (this.particles.length >= MAX_PARTICLES) {
      this.particles.shift();
    }
    this.particles.push({ ...p, life: 0 });
  }

  public spawnHitSparks(x: number, y: number, c1: string, c2: string, crit: boolean): void {
    const count = crit ? 16 : 8;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const spd = (crit ? 110 : 75) + Math.random() * (crit ? 130 : 80);
      this.spawn({
        x: x + (Math.random() - 0.5) * 8,
        y: y - 12 + (Math.random() - 0.5) * 8,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 26,
        size: crit ? (i % 2 === 0 ? 4 : 3) : 2.5,
        color: i % 3 === 0 ? '#ffffff' : i % 2 === 0 ? c1 : c2,
        alpha: 1,
        maxLife: 0.26 + Math.random() * 0.22,
        gravity: 210,
        drag: 0.92,
        additive: true,
        shape: crit && i % 4 === 0 ? 'spark' : 'square',
      });
    }
    if (crit) {
      this.spawn({
        x,
        y: y - 10,
        vx: 0,
        vy: 0,
        size: 14,
        color: '#fef08a',
        alpha: 0.9,
        maxLife: 0.22,
        gravity: 0,
        drag: 1,
        additive: true,
        shape: 'ring',
      });
    }
  }

  public spawnSkillBurst(x: number, y: number, c1: string, c2: string, count = 14, radius = 48): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const r = Math.random() * radius * 0.55;
      const spd = 45 + Math.random() * 115;
      this.spawn({
        x: x + Math.cos(ang) * r,
        y: y + Math.sin(ang) * r * 0.6,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        size: 2.5 + Math.random() * 2.5,
        color: i % 3 === 0 ? '#ffffff' : i % 2 === 0 ? c1 : c2,
        alpha: 0.95,
        maxLife: 0.32 + Math.random() * 0.28,
        gravity: 65,
        drag: 0.94,
        additive: true,
        shape: i % 3 === 0 ? 'spark' : 'square',
      });
    }
  }

  public spawnStepTrail(x: number, y: number, mounted: boolean, accent: string): void {
    if (mounted) {
      this.spawn({
        x: x + (Math.random() - 0.5) * 10,
        y: y + 10 + (Math.random() - 0.5) * 4,
        vx: (Math.random() - 0.5) * 20,
        vy: -8 - Math.random() * 14,
        size: 3,
        color: Math.random() < 0.5 ? '#38bdf8' : accent,
        alpha: 0.78,
        maxLife: 0.36,
        gravity: -10,
        drag: 0.95,
        additive: true,
        shape: 'spark',
      });
    } else {
      this.spawn({
        x: x + (Math.random() - 0.5) * 8,
        y: y + 12,
        vx: (Math.random() - 0.5) * 18,
        vy: -12 - Math.random() * 12,
        size: 3,
        color: 'rgba(226, 232, 240, 0.55)',
        alpha: 0.55,
        maxLife: 0.3,
        gravity: -8,
        drag: 0.92,
        additive: false,
        shape: 'square',
      });
    }
  }

  public spawnDashGhosts(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    appearance: Appearance,
    sectId: SectId,
    dir: Direction,
    tint: string,
    now: number
  ): void {
    const steps = 5;
    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      this.ghosts.push({
        x: x1 + (x2 - x1) * t,
        y: y1 + (y2 - y1) * t,
        appearance,
        sectId,
        dir,
        tint,
        createdAt: now + i * 22,
        durationMs: 280,
      });
    }
    this.spawnSkillBurst(x1, y1, tint, '#ffffff', 10, 26);
    this.spawnSkillBurst(x2, y2, tint, '#fef08a', 12, 32);
  }

  public update(dt: number, now: number): void {
    const dragPow = Math.min(1, dt * 60);
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life += dt;
      if (pt.life >= pt.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      const d = Math.pow(pt.drag, dragPow);
      pt.vx *= d;
      pt.vy = pt.vy * d + pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
    }
    for (let i = this.ghosts.length - 1; i >= 0; i--) {
      if (now - this.ghosts[i].createdAt > this.ghosts[i].durationMs) {
        this.ghosts.splice(i, 1);
      }
    }
  }

  public renderGhosts(ctx: CanvasRenderingContext2D, camX: number, camY: number, now: number): void {
    if (this.ghosts.length === 0) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const g of this.ghosts) {
      const elapsed = now - g.createdAt;
      if (elapsed < 0 || elapsed > g.durationMs) continue;
      const p = elapsed / g.durationMs;
      const alpha = (1 - p) * 0.42;
      const sx = Math.round(g.x - camX);
      const sy = Math.round(g.y - camY);
      ctx.save();
      ctx.globalAlpha = alpha;
      renderArticulatedCharacter(ctx, sx, sy, g.appearance, g.sectId, g.dir, true, g.createdAt, {
        scale: 1,
        showFlyingSword: false,
      });
      ctx.restore();
    }
    ctx.restore();
  }

  public renderParticles(ctx: CanvasRenderingContext2D, camX: number, camY: number): void {
    if (this.particles.length === 0) return;
    for (const pt of this.particles) {
      const p = pt.life / pt.maxLife;
      const alpha = pt.alpha * (1 - p * p);
      if (alpha <= 0.02) continue;
      const sx = Math.round(pt.x - camX);
      const sy = Math.round(pt.y - camY);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (pt.additive) ctx.globalCompositeOperation = 'lighter';
      if (pt.shape === 'ring') {
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = Math.max(1, 3.5 * (1 - p));
        ctx.beginPath();
        ctx.arc(sx, sy, pt.size * (0.6 + p * 2.4), 0, Math.PI * 2);
        ctx.stroke();
      } else if (pt.shape === 'spark') {
        const s = Math.max(1.5, pt.size * (1 - p * 0.45));
        ctx.fillStyle = pt.color;
        ctx.fillRect(sx - s, sy - 0.8, s * 2, 1.6);
        ctx.fillRect(sx - 0.8, sy - s, 1.6, s * 2);
      } else {
        const s = Math.max(1.5, pt.size * (1 - p * 0.5));
        ctx.fillStyle = pt.color;
        ctx.fillRect(sx - s / 2, sy - s / 2, s, s);
      }
      ctx.restore();
    }
  }
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
}

function easeOutQuart(t: number): number {
  return 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 4);
}

function drawPixelLightningBolt(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  width = 2.5,
  seed = 0
) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  const steps = 7;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const jitter = Math.sin(i * 19.7 + x1 * 0.1 + seed) * 11;
    ctx.lineTo(x1 + (x2 - x1) * t + jitter, y1 + (y2 - y1) * t + jitter * 0.4);
  }
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawFallingPixelSword(ctx: CanvasRenderingContext2D, x: number, y: number, c1: string, c2: string, tilt = 0.22) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(tilt);
  ctx.fillStyle = `${c1}55`;
  ctx.fillRect(-4, -26, 8, 30);
  ctx.fillStyle = c2;
  ctx.fillRect(-5, -24, 10, 3); // gold crossguard
  ctx.fillStyle = c1;
  ctx.fillRect(-2, -21, 4, 25); // glowing blade
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-1, -20, 2, 23); // bright core
  ctx.restore();
}

const SECT_PROJ_CELL: Record<SectId, [number, number]> = {
  kiem: [0, 0],       // Cyan-gold crescent moon blade wave
  dao: [0, 1],        // Blazing orange-crimson fireball
  truong: [0, 2],     // Crystalline azure-white ice spearhead
  quyen: [0, 3],      // Golden qi-shrouded flying fist
  cung: [1, 0],       // Emerald wind/vine spirit arrow
  phien: [1, 1],      // Mint-jade wind crescent with peach petals
  but: [1, 2],        // Black-violet ink dragon/wolf head
  huyet_liem: [1, 3], // Crimson-black blood crescent slash
  hon_phien: [2, 0],  // Spectral cyan skull in violet soul fire
  doc_cham: [2, 1],   // Venom-coated neon-green throwing needle
};

// Exact 12-frame 3D-to-2D baked animation rects from /assets/tvk/thuy_kinh_3d2d_atlas.png (1024x285)
export const THUY_KINH_DRAGON_FRAMES: ReadonlyArray<[number, number, number, number]> = [
  [3, 3, 98, 101], [105, 3, 102, 100], [211, 3, 102, 100], [317, 3, 100, 99],
  [421, 3, 98, 97], [523, 3, 96, 96], [623, 3, 92, 95], [719, 3, 89, 97],
  [812, 3, 87, 99], [903, 3, 86, 99], [3, 108, 88, 100], [95, 108, 92, 101],
];

const THUY_KINH_SWORD_FRAMES: ReadonlyArray<[number, number, number, number]> = [
  [191, 108, 46, 85], [241, 108, 33, 84], [278, 108, 24, 81], [306, 108, 40, 80],
  [350, 108, 26, 81], [380, 108, 33, 84], [417, 108, 46, 85], [467, 108, 35, 86],
  [506, 108, 27, 89], [537, 108, 40, 87], [581, 108, 25, 89], [610, 108, 35, 86],
];

const THUY_KINH_SPEAR_FRAMES: ReadonlyArray<[number, number, number, number]> = [
  [649, 108, 34, 67], [687, 108, 28, 62], [719, 108, 26, 61], [749, 108, 28, 60],
  [781, 108, 29, 62], [814, 108, 29, 64], [847, 108, 34, 66], [885, 108, 29, 68],
  [918, 108, 29, 70], [951, 108, 28, 70], [983, 108, 26, 71], [3, 213, 28, 69],
];

const THUY_KINH_HALO_FRAMES: ReadonlyArray<[number, number, number, number]> = [
  [35, 213, 34, 32], [73, 213, 30, 34], [107, 213, 24, 30], [135, 213, 28, 26],
  [167, 213, 32, 22], [203, 213, 34, 18], [241, 213, 34, 24], [279, 213, 30, 32],
  [313, 213, 26, 34], [343, 213, 28, 28], [375, 213, 32, 26], [411, 213, 34, 26],
];

function drawSheetRowAnim(
  ctx: CanvasRenderingContext2D,
  sheetId: SheetId,
  startX: number,
  rowY: number,
  frameW: number,
  frameH: number,
  frameCount: number,
  progress: number,
  dx: number,
  dy: number,
  dw: number,
  dh: number
): boolean {
  const img = getSheetImage(sheetId);
  if (!img) return false;
  const f = Math.max(0, Math.min(frameCount - 1, Math.floor(progress * frameCount)));
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, startX + f * frameW, rowY, frameW, frameH, Math.round(dx), Math.round(dy), Math.round(dw), Math.round(dh));
  return true;
}

function drawAuthenticProjectileSprite(
  ctx: CanvasRenderingContext2D,
  sectId: SectId | undefined,
  angleRad: number,
  size = 38
): boolean {
  const projImg = getSheetImage('vfxProj');
  if (!projImg) return false;
  const [row, col] = SECT_PROJ_CELL[sectId ?? 'kiem'] ?? [0, 0];
  ctx.save();
  ctx.rotate(angleRad);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(projImg, col * 48, row * 48, 48, 48, -size / 2, -size / 2, size, size);
  ctx.restore();
  return true;
}

function drawFallingSectObject(
  ctx: CanvasRenderingContext2D,
  sectId: SectId | undefined,
  x: number,
  y: number,
  c1: string,
  c2: string,
  p: number,
  idx: number
) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const thuyKinh = getSheetImage('thuyKinh3d');
  if (thuyKinh && (!sectId || sectId === 'kiem' || sectId === 'truong' || sectId === 'cung')) {
    const seq = !sectId || sectId === 'kiem' ? THUY_KINH_SWORD_FRAMES : THUY_KINH_SPEAR_FRAMES;
    const f = seq[(Math.floor(p * 12) + idx * 3) % seq.length];
    ctx.save();
    ctx.translate(rx, ry - 18);
    ctx.imageSmoothingEnabled = false;
    const scale = 0.72;
    const dw = Math.round(f[2] * scale);
    const dh = Math.round(f[3] * scale);
    ctx.drawImage(thuyKinh, f[0], f[1], f[2], f[3], -Math.round(dw / 2), -Math.round(dh / 2), dw, dh);
    ctx.restore();
    return;
  }
  const projImg = getSheetImage('vfxProj');
  if (projImg) {
    ctx.save();
    ctx.translate(rx, ry - 12);
    ctx.imageSmoothingEnabled = false;
    if (!sectId || sectId === 'kiem') {
      // Exact vertical downward golden-jade flying sword (2, 2) = (96, 96, 48, 48)!
      ctx.rotate(0.08 * Math.sin(idx));
      ctx.drawImage(projImg, 96, 96, 48, 48, -20, -22, 40, 40);
    } else if (sectId === 'dao') {
      // Exact diagonal molten magma meteor boulder (2, 3) = (144, 96, 48, 48)!
      ctx.rotate(Math.PI * 0.22);
      ctx.drawImage(projImg, 144, 96, 48, 48, -21, -21, 42, 42);
    } else {
      const [row, col] = SECT_PROJ_CELL[sectId] ?? [0, 0];
      const isRising = sectId === 'quyen' || sectId === 'huyet_liem' || sectId === 'hon_phien';
      ctx.rotate(sectId === 'phien' ? p * 7 + idx : isRising ? -Math.PI / 2 : Math.PI / 2);
      ctx.drawImage(projImg, col * 48, row * 48, 48, 48, -19, -19, 38, 38);
    }
    ctx.restore();
    return;
  }

  ctx.save();
  ctx.translate(rx, ry);
  drawFallingPixelSword(ctx, 0, 0, c1, c2, 0.16);
  ctx.restore();
}

export function renderTelegraphs(
  ctx: CanvasRenderingContext2D,
  telegraphs: BossTelegraph[],
  camX: number,
  camY: number,
  now: number
): void {
  for (const t of telegraphs) {
    const rawP = Math.max(0, Math.min(1, (now - t.createdAt) / Math.max(1, t.detonateAt - t.createdAt)));
    const progress = easeOutCubic(rawP);
    const sx = t.x - camX;
    const sy = t.y - camY;
    const pulse = 0.8 + Math.sin(now * 0.02) * 0.2;

    const palmStamp = getSheetImage('bossPalmStamp');
    ctx.save();
    if (t.kind === 'circle') {
      ctx.fillStyle = `rgba(220, 38, 38, ${0.18 + progress * 0.28})`;
      ctx.beginPath();
      ctx.arc(sx, sy, t.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(248, 113, 113, ${pulse})`;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = 'rgba(239, 68, 68, 0.36)';
      ctx.beginPath();
      ctx.arc(sx, sy, t.radius * rawP, 0, Math.PI * 2);
      ctx.fill();
      if (palmStamp) {
        const pSz = Math.min(92, t.radius * (0.72 + progress * 0.25));
        ctx.globalAlpha = 0.42 + progress * 0.45;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(palmStamp, 0, 0, 96, 96, sx - pSz / 2, sy - pSz / 2, pSz, pSz);
        ctx.globalAlpha = 1;
      }
    } else if (t.kind === 'ring') {
      const inner = t.innerRadius ?? 68;
      ctx.fillStyle = `rgba(220, 38, 38, ${0.22 + progress * 0.26})`;
      ctx.beginPath();
      ctx.arc(sx, sy, t.radius, 0, Math.PI * 2);
      ctx.arc(sx, sy, inner, 0, Math.PI * 2, true);
      ctx.fill();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(sx, sy, t.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(34, 197, 94, 0.24)';
      ctx.beginPath();
      ctx.arc(sx, sy, inner, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (t.kind === 'line' && t.angle !== undefined) {
      const len = t.length ?? 260;
      const w = t.width ?? 44;
      ctx.translate(sx, sy);
      ctx.rotate(t.angle);
      ctx.fillStyle = `rgba(220, 38, 38, ${0.22 + progress * 0.28})`;
      ctx.fillRect(0, -w / 2, len, w);
      ctx.fillStyle = 'rgba(248, 113, 113, 0.44)';
      ctx.fillRect(0, -w / 2, len * rawP, w);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.strokeRect(0, -w / 2, len, w);
    }
    ctx.restore();

    ctx.save();
    ctx.font = 'bold 11.5px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(0,0,0,0.92)';
    ctx.lineWidth = 3.5;
    ctx.strokeText(t.label, sx, sy - (t.kind === 'line' ? 28 : t.radius * 0.45));
    ctx.fillStyle = '#fca5a5';
    ctx.fillText(t.label, sx, sy - (t.kind === 'line' ? 28 : t.radius * 0.45));
    ctx.restore();
  }
}

const LOOT_WEAPON_CELL: Record<SectId, [number, number]> = {
  kiem: [3, 0],
  dao: [3, 1],
  truong: [3, 2],
  quyen: [3, 3],
  cung: [3, 4],
  phien: [3, 5],
  but: [3, 6],
  huyet_liem: [3, 7],
  hon_phien: [4, 0],
  doc_cham: [4, 1],
};

export function renderGroundLoots(
  ctx: CanvasRenderingContext2D,
  loots: GroundLoot[],
  camX: number,
  camY: number,
  timeMs: number
): void {
  const itemsV4 = getSheetImage('itemsV4');
  const skillHud = getSheetImage('skillHud');
  const worldBoss21h = getSheetImage('worldBoss21h');

  for (const l of loots) {
    const sx = Math.round(l.x - camX);
    const sy = Math.round(l.y - camY);
    const bob = Math.sin(timeMs * 0.0055 + l.x) * 3.5;
    const color = l.item ? RARITY_META[l.item.rarity].color : '#38bdf8';
    const shimmer = 0.72 + Math.sin(timeMs * 0.008 + l.y) * 0.28;

    ctx.save();
    // Rising luminous beam pillar for high-rarity loot
    const beamH = l.item && (l.item.rarity === 'thien' || l.item.rarity === 'tien') ? 76 : 50;
    const grad = ctx.createLinearGradient(sx, sy - beamH, sx, sy + 6);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(1, `${color}88`);
    ctx.globalAlpha = shimmer;
    ctx.fillStyle = grad;
    ctx.fillRect(sx - 6, sy - beamH, 12, beamH + 6);
    ctx.globalAlpha = 1;

    // Ground pulse halo
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.5 * shimmer;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(sx, sy + 8, 13 + shimmer * 3, 5.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.imageSmoothingEnabled = false;
    const isSupremeDrop = Boolean(l.item && (l.item.rarity === 'thien' || l.item.rarity === 'tien'));
    if (isSupremeDrop && worldBoss21h) {
      // Golden Boss Treasure Chest brimming with gems (914, 112, 40, 40) from world_boss_21h_atlas.png!
      ctx.drawImage(worldBoss21h, 914, 112, 40, 40, sx - 16, Math.round(sy - 20 + bob), 32, 32);
    } else if (itemsV4 && l.item) {
      let cell: [number, number] = [5, 0]; // Cyan Spirit Ore default
      if (l.item.kind === 'equipment') {
        if (l.item.slot === 'weapon') cell = LOOT_WEAPON_CELL[l.item.sectRestrict ?? 'kiem'] ?? [3, 0];
        else if (l.item.slot === 'crown') cell = [4, 2];
        else if (l.item.slot === 'robe') cell = [4, 3];
        else if (l.item.slot === 'boots') cell = [4, 5];
        else cell = [4, 7];
      } else if (l.item.templateId === 'potion_hp') cell = [2, 0];
      else if (l.item.templateId === 'potion_mp') cell = [2, 1];
      else if (l.item.templateId === 'talisman_thunder') cell = [2, 2];
      else if (l.item.templateId === 'talisman_shield' || l.item.templateId === 'talisman_blink') cell = [2, 3];

      ctx.drawImage(itemsV4, cell[1] * 42, cell[0] * 42, 42, 42, sx - 14, Math.round(sy - 17 + bob), 28, 28);
    } else if (skillHud) {
      // Authentic Crimson-Gold Qiankun Treasure Pouch R3C3 (192, 192, 64, 64)
      ctx.drawImage(skillHud, 192, 192, 64, 64, sx - 14, Math.round(sy - 17 + bob), 28, 28);
    } else {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(sx - 9, sy - 8 + bob, 18, 16);
      ctx.fillStyle = color;
      ctx.fillRect(sx - 7, sy - 6 + bob, 14, 12);
    }

    if (l.item) {
      ctx.font = '700 11px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(0,0,0,0.92)';
      ctx.lineWidth = 3.5;
      ctx.strokeText(l.item.name, sx, sy - 20 + bob);
      ctx.fillStyle = color;
      ctx.fillText(l.item.name, sx, sy - 20 + bob);
    }
    ctx.restore();
  }
}

export function renderCombatVfx(
  ctx: CanvasRenderingContext2D,
  vfxs: ActiveVfx[],
  camX: number,
  camY: number,
  now: number
): void {
  for (const v of vfxs) {
    const p = (now - v.createdAt) / v.durationMs;
    if (p < 0 || p > 1) continue;
    const ep = easeOutCubic(p);
    const e4 = easeOutQuart(p);
    const alpha = Math.max(0, 1 - p * p);
    const ev = v.event;
    const sx = ev.x - camX;
    const sy = ev.y - camY;
    const tx = (ev.tx ?? ev.x) - camX;
    const ty = (ev.ty ?? ev.y) - camY;
    const c1 = ev.colorPrimary ?? '#38bdf8';
    const c2 = ev.colorSecondary ?? '#fef08a';
    const rad = ev.radius ?? 76;
    const flickerSeed = Math.floor(now / 45);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    if (ev.type === 'divine_sense') {
      ctx.globalAlpha = alpha * 0.92;
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 4 * (1 - p * 0.5);
      ctx.beginPath();
      ctx.arc(sx, sy, 22 + ep * (ev.radius ?? 340), 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#2dd4bf';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(sx, sy, 10 + ep * ((ev.radius ?? 340) * 0.72), 0, Math.PI * 2);
      ctx.stroke();
    } else if (ev.type === 'pet_attack') {
      const headT = Math.min(1, ep * 1.35);
      const tailT = Math.max(0, headT - 0.38);
      const hx = sx + (tx - sx) * headT;
      const hy = sy + (ty - sy) * headT;
      const lx = sx + (tx - sx) * tailT;
      const ly = sy + (ty - sy) * tailT;
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = c1;
      ctx.lineWidth = 6 * alpha;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(hx, hy);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(hx, hy, 7 * alpha, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c2;
      ctx.beginPath();
      ctx.arc(hx, hy, 12 * alpha, 0, Math.PI * 2);
      ctx.fill();
    } else if (ev.type === 'fish_catch') {
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 3 * alpha;
      ctx.beginPath();
      ctx.ellipse(sx, sy + 28, 12 + ep * 48, 6 + ep * 20, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(sx, sy + 28, 6 + ep * 28, 3 + ep * 12, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (ev.type === 'mob_attack') {
      // Crisp crimson-gold monster claw/fang slash arc toward player!
      const ang = Math.atan2(ty - sy, tx - sx);
      ctx.translate(sx + Math.cos(ang) * 18, sy + Math.sin(ang) * 18);
      ctx.rotate(ang);
      ctx.globalAlpha = alpha;
      for (const offset of [-10, 0, 10]) {
        ctx.strokeStyle = offset === 0 ? c2 : c1;
        ctx.lineWidth = offset === 0 ? 4 * alpha : 3 * alpha;
        ctx.beginPath();
        ctx.arc(0, offset * 0.4, 24 + ep * 12, -0.75, 0.75);
        ctx.stroke();
      }
    } else if (ev.type === 'mob_death') {
      // Expanding spirit shatter halo + curving homing Hồn Khí soul orb flying into cultivator!
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = c1;
      ctx.lineWidth = 3.5 * alpha;
      ctx.beginPath();
      ctx.arc(sx, sy - 8, 12 + ep * 52, 0, Math.PI * 2);
      ctx.stroke();
      const ctrlX = (sx + tx) * 0.5 + (sy - ty) * 0.25;
      const ctrlY = (sy + ty) * 0.5 - 55;
      const tOrb = easeOutCubic(p);
      const inv = 1 - tOrb;
      const ox = inv * inv * sx + 2 * inv * tOrb * ctrlX + tOrb * tOrb * tx;
      const oy = inv * inv * (sy - 12) + 2 * inv * tOrb * ctrlY + tOrb * tOrb * (ty - 14);
      ctx.fillStyle = c1;
      ctx.beginPath();
      ctx.arc(ox, oy, 7 * (1 - p * 0.35), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ox, oy, 3.5 * (1 - p * 0.35), 0, Math.PI * 2);
      ctx.fill();
    } else if (ev.type === 'dash' || ev.type === 'blink') {
      ctx.strokeStyle = c1;
      ctx.globalAlpha = alpha * 0.85;
      ctx.lineWidth = 14 * (1 - p * 0.65);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4 * alpha;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(tx, ty);
      ctx.stroke();
    } else if (ev.type === 'breakthrough') {
      ctx.globalAlpha = alpha;
      const anomaliesImg = getSheetImage('breakthroughAnomalies');
      const vfxSkillsImg = getSheetImage('vfxSkills');
      const thuyKinhImg = getSheetImage('thuyKinh3d');
      if (anomaliesImg) {
        // Manifest 160x160 Heavenly Breakthrough Anomaly (Dị Tượng Đột Phá) rising behind cultivator!
        const anomIdx = Math.abs(Math.round(ev.x + ev.y)) % 6;
        const ar = Math.floor(anomIdx / 3);
        const ac = anomIdx % 3;
        const sz = 148 + ep * 36;
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.globalAlpha = Math.min(1, alpha * 1.15);
        ctx.drawImage(anomaliesImg, ac * 160, ar * 160, 160, 160, sx - sz / 2, sy - sz * 0.78 - ep * 18, sz, sz);
        ctx.restore();
      }
      // 10-frame Cửu Thiên Lôi Kiếp lightning bolt from lightning_nine_heavens_sheet.png Row 1 (0..185, 10x136)
      drawSheetRowAnim(ctx, 'vfxLightning9', 0, 0, 136, 185, 10, p, sx - 82, sy - 196, 164, 210);
      // 12-frame 3D Azure Eastern Dragon soaring overhead during breakthrough!
      if (thuyKinhImg) {
        const df = THUY_KINH_DRAGON_FRAMES[Math.floor(p * 24) % THUY_KINH_DRAGON_FRAMES.length];
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(thuyKinhImg, df[0], df[1], df[2], df[3], sx - 58, sy - 148 - ep * 24, 116, 116);
      }
      if (vfxSkillsImg) {
        const lf = Math.min(3, Math.floor(p * 4));
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(vfxSkillsImg, lf * 96, 192, 96, 96, sx - 68, sy - 98, 136, 136);
      }
      drawPixelLightningBolt(ctx, sx, sy - 440, sx, sy, '#ffffff', 8, flickerSeed);
      drawPixelLightningBolt(ctx, sx - 32, sy - 420, sx - 14, sy, '#fde047', 4, flickerSeed + 1);
      drawPixelLightningBolt(ctx, sx + 32, sy - 420, sx + 14, sy, '#38bdf8', 4, flickerSeed + 2);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 5 * alpha;
      ctx.beginPath();
      ctx.arc(sx, sy, 22 + ep * 220, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3 * alpha;
      ctx.beginPath();
      ctx.arc(sx, sy, 14 + e4 * 160, 0, Math.PI * 2);
      ctx.stroke();
    } else if (ev.type === 'talisman' || ev.type === 'fabao' || ev.type === 'telegraph_hit') {
      ctx.globalAlpha = alpha;
      const rNow = rad * (0.55 + ep * 0.6);
      const trapImg = getSheetImage('vfxTrapRune');
      const vfxSkillsImg = getSheetImage('vfxSkills');
      if (trapImg && ev.type !== 'telegraph_hit') {
        ctx.save();
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = alpha * 0.9;
        ctx.imageSmoothingEnabled = false;
        const tSz = Math.min(120, rNow * 1.35);
        ctx.drawImage(trapImg, 0, 0, 72, 72, sx - tSz / 2, sy - tSz * 0.46, tSz, tSz * 0.88);
        ctx.restore();
      }
      const g = ctx.createRadialGradient(sx, sy, 4, sx, sy, rNow);
      g.addColorStop(0, `${c2}dd`);
      g.addColorStop(0.5, `${c1}88`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy, rNow, 0, Math.PI * 2);
      ctx.fill();
      if (ev.type !== 'telegraph_hit') {
        if (!drawSheetRowAnim(ctx, 'vfxLightning9', 0, 185, 170, 175, 8, p, sx - 85, sy - 165, 170, 175) && vfxSkillsImg) {
          const lf = Math.min(3, Math.floor(p * 4));
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(vfxSkillsImg, lf * 96, 192, 96, 96, sx - 60, sy - 86, 120, 120);
        }
        drawPixelLightningBolt(ctx, sx - 16, sy - 230, sx, sy, '#fef08a', 4.5, flickerSeed);
        drawPixelLightningBolt(ctx, sx + 20, sy - 220, sx + 6, sy, c1, 3, flickerSeed + 2);
      }
      ctx.strokeStyle = c2;
      ctx.lineWidth = 3.5 * alpha;
      ctx.beginPath();
      ctx.arc(sx, sy, rad * ep, 0, Math.PI * 2);
      ctx.stroke();
    } else if (ev.type === 'skill_vfx') {
      const kind = ev.castKind ?? 'melee_arc';
      const angle = Math.atan2(ty - sy, tx - sx);
      const vfxSkillsImg = getSheetImage('vfxSkills');
      const vfxSkillsBImg = getSheetImage('vfxSkillsB');
      const frame4 = Math.min(3, Math.floor(p * 4));

      if (kind === 'melee_arc') {
        ctx.translate(sx, sy);
        ctx.rotate(angle);
        ctx.globalAlpha = alpha;
        const slashR = Math.min(88, rad + 14);
        const wave37Cres = getSheetImage('wave37Crescent');
        const diTuongImg = getSheetImage('diTuongVfx');
        ctx.imageSmoothingEnabled = false;
        // Primary 8-frame authentic elemental slash sheets per sect!
        let drewElemSheet = false;
        if (ev.sectId === 'kiem') {
          drewElemSheet = drawSheetRowAnim(ctx, 'vfxSwordJade', 0, 4, 120, 78, 8, p, -8, -slashR * 0.78, slashR * 1.65, slashR * 1.56);
        } else if (ev.sectId === 'dao') {
          drewElemSheet = drawSheetRowAnim(ctx, 'vfxCrimsonFlame', 0, 0, 128, 100, 8, p, -10, -slashR * 0.85, slashR * 1.68, slashR * 1.7);
        } else if (ev.sectId === 'quyen') {
          drewElemSheet = drawSheetRowAnim(ctx, 'vfxCrimsonFlame', 0, 636, 136, 100, 8, p, -12, -slashR * 0.82, slashR * 1.65, slashR * 1.64);
        } else if (ev.sectId === 'phien') {
          drewElemSheet = drawSheetRowAnim(ctx, 'vfxFrostWind', 0, 600, 136, 68, 8, p, -8, -slashR * 0.72, slashR * 1.65, slashR * 1.44);
        } else if (ev.sectId === 'cung' || ev.sectId === 'truong') {
          drewElemSheet = drawSheetRowAnim(ctx, 'vfxFrostWind', 0, 151, 128, 62, 8, p, -4, -slashR * 0.7, slashR * 1.6, slashR * 1.4);
        } else if (ev.sectId === 'but') {
          drewElemSheet = drawSheetRowAnim(ctx, 'vfxLightning9', 0, 736, 96, 84, 8, p, 4, -slashR * 0.75, slashR * 1.45, slashR * 1.5);
        } else if (ev.sectId === 'huyet_liem') {
          drewElemSheet =
            drawSheetRowAnim(ctx, 'vfxMaDao', 0, 20, 128, 60, 8, p, -8, -slashR * 0.74, slashR * 1.65, slashR * 1.48) ||
            drawSheetRowAnim(ctx, 'vfxMaDao', 0, 113, 112, 58, 8, p, 0, -slashR * 0.7, slashR * 1.5, slashR * 1.4);
        } else if (ev.sectId === 'hon_phien') {
          drewElemSheet = drawSheetRowAnim(ctx, 'vfxMaDao', 0, 288, 136, 53, 8, p, -6, -slashR * 0.68, slashR * 1.7, slashR * 1.36);
        } else if (ev.sectId === 'doc_cham') {
          drewElemSheet = drawSheetRowAnim(ctx, 'vfxMaDao', 0, 200, 120, 64, 8, p, -8, -slashR * 0.74, slashR * 1.62, slashR * 1.48);
        }
        if (!drewElemSheet) {
          if (ev.sectId === 'truong' && wave37Cres) {
            ctx.drawImage(wave37Cres, 0, 0, 128, 128, -14, -slashR * 0.9, slashR * 1.55, slashR * 1.8);
          } else if ((ev.sectId === 'phien' || ev.sectId === 'but') && wave37Cres) {
            ctx.drawImage(wave37Cres, 0, 128, 128, 128, -12, -slashR * 0.88, slashR * 1.5, slashR * 1.75);
          } else if (ev.sectId === 'kiem' && diTuongImg) {
            ctx.drawImage(diTuongImg, 0, 128, 128, 128, -10, -slashR * 0.85, slashR * 1.5, slashR * 1.7);
          } else if (ev.sectId === 'quyen' && diTuongImg) {
            ctx.drawImage(diTuongImg, 128, 128, 128, 128, -16, -slashR * 0.85, slashR * 1.55, slashR * 1.7);
          } else if (ev.sectId === 'huyet_liem' && vfxSkillsBImg) {
            ctx.drawImage(vfxSkillsBImg, frame4 * 64, 0, 64, 64, -12, -slashR * 0.85, slashR * 1.45, slashR * 1.7);
          } else if ((ev.sectId === 'doc_cham' || ev.sectId === 'cung' || ev.sectId === 'phien') && vfxSkillsBImg) {
            ctx.drawImage(vfxSkillsBImg, frame4 * 64, 64, 64, 64, -8, -slashR * 0.8, slashR * 1.4, slashR * 1.6);
          } else if (ev.sectId === 'quyen' && vfxSkillsBImg) {
            ctx.drawImage(vfxSkillsBImg, frame4 * 64, 192, 64, 64, 0, -slashR * 0.75, slashR * 1.35, slashR * 1.5);
          } else if (vfxSkillsImg) {
            const sRow = ev.sectId === 'dao' ? 1 : ev.sectId === 'truong' ? 3 : 0;
            ctx.drawImage(vfxSkillsImg, frame4 * 96, sRow * 96, 96, 96, -14, -slashR * 0.85, slashR * 1.5, slashR * 1.7);
          }
        }
        const sweepStart = -1.4 + ep * 0.55;
        const sweepEnd = -0.3 + e4 * 1.75;
        ctx.strokeStyle = c1;
        ctx.lineWidth = 18 * (1 - p * 0.55);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, slashR, sweepStart, sweepEnd);
        ctx.stroke();
        ctx.strokeStyle = c2;
        ctx.lineWidth = 8 * (1 - p * 0.45);
        ctx.beginPath();
        ctx.arc(0, 0, slashR + 2, sweepStart + 0.15, sweepEnd);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3.5 * alpha;
        ctx.beginPath();
        ctx.arc(0, 0, slashR + 5, sweepStart + 0.25, sweepEnd);
        ctx.stroke();
        if (p < 0.6) drawPixelLightningBolt(ctx, 24, -26, 62, 24, c2, 2.2, flickerSeed);
      } else if (kind === 'aoe_rain' || kind === 'ultimate') {
        const r = rad;
        ctx.globalAlpha = alpha * 0.96;

        // Authentic PNG Ground Seal / Elemental Maelstrom Centerpiece!
        const inkSeal = getSheetImage('vfxInkSeal');
        const frostWhirl = getSheetImage('vfxFrostWhirl');
        const fireTornado = getSheetImage('vfxFireTornado');
        const lightTree = getSheetImage('vfxLightTree');
        const diTuongImg = getSheetImage('diTuongVfx');
        const wave37Cres = getSheetImage('wave37Crescent');
        const hd2dImg = getSheetImage('hd2dV32');

        if (ev.sectId === 'but' && (wave37Cres || inkSeal)) {
          ctx.save();
          ctx.translate(tx, ty);
          ctx.rotate(p * 3.2);
          ctx.imageSmoothingEnabled = false;
          const sz = r * (1.35 + ep * 0.25);
          if (wave37Cres) {
            ctx.drawImage(wave37Cres, 128, 128, 128, 128, -sz / 2, -sz * 0.4, sz, sz * 0.8);
          } else if (inkSeal) {
            ctx.drawImage(inkSeal, 0, 0, 64, 64, -sz / 2, -sz * 0.36, sz, sz * 0.72);
          }
          ctx.restore();
        } else if ((ev.sectId === 'phien' || ev.sectId === 'cung') && diTuongImg) {
          ctx.save();
          ctx.translate(tx, ty);
          ctx.imageSmoothingEnabled = false;
          const sz = r * (1.2 + ep * 0.3);
          ctx.drawImage(diTuongImg, 128, 0, 128, 128, -sz / 2, -sz * 0.55, sz, sz);
          ctx.restore();
        } else if (ev.sectId === 'hon_phien' && diTuongImg) {
          ctx.save();
          ctx.translate(tx, ty - 18);
          ctx.imageSmoothingEnabled = false;
          const sz = r * (1.25 + ep * 0.25);
          ctx.drawImage(diTuongImg, 0, 0, 128, 128, -sz / 2, -sz * 0.65, sz, sz);
          ctx.restore();
        } else if (ev.sectId === 'kiem' && diTuongImg && kind !== 'ultimate') {
          ctx.save();
          ctx.translate(tx, ty - 12);
          ctx.imageSmoothingEnabled = false;
          const sz = r * (1.25 + ep * 0.25);
          ctx.drawImage(diTuongImg, 0, 128, 128, 128, -sz / 2, -sz * 0.6, sz, sz);
          ctx.restore();
        } else if (ev.sectId === 'quyen' && diTuongImg && kind !== 'ultimate') {
          ctx.save();
          ctx.translate(tx, ty - 10);
          ctx.imageSmoothingEnabled = false;
          const sz = r * (1.25 + ep * 0.3);
          ctx.drawImage(diTuongImg, 128, 128, 128, 128, -sz / 2, -sz * 0.55, sz, sz);
          ctx.restore();
        } else if (ev.sectId === 'dao' && hd2dImg && kind !== 'ultimate') {
          ctx.save();
          ctx.translate(tx, ty - 16);
          ctx.imageSmoothingEnabled = false;
          const sz = r * (1.2 + ep * 0.3);
          ctx.drawImage(hd2dImg, 792, 236, 136, 128, -sz / 2, -sz * 0.6, sz, sz);
          ctx.restore();
        } else if (ev.sectId === 'truong' && frostWhirl) {
          ctx.save();
          ctx.translate(tx, ty);
          ctx.rotate(-p * 4.2);
          ctx.imageSmoothingEnabled = false;
          const sz = r * (1.3 + ep * 0.25);
          ctx.drawImage(frostWhirl, 0, 0, 64, 64, -sz / 2, -sz * 0.36, sz, sz * 0.72);
          ctx.restore();
        }

        // Spinning ground rune array circle
        ctx.save();
        ctx.translate(tx, ty);
        ctx.rotate(p * 2.4);
        ctx.strokeStyle = c1;
        ctx.lineWidth = kind === 'ultimate' ? 3.5 : 2.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * (0.78 + ep * 0.22), r * 0.56 * (0.78 + ep * 0.22), 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = c2;
        ctx.setLineDash([10, 8]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.62, r * 0.44, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        const g = ctx.createRadialGradient(tx, ty, 6, tx, ty, r);
        g.addColorStop(0, `${c2}66`);
        g.addColorStop(0.6, `${c1}44`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(tx, ty, r, 0, Math.PI * 2);
        ctx.fill();

        // Multi-frame authentic Elemental Sheet animations at impact center!
        if (ev.sectId === 'kiem') {
          drawSheetRowAnim(ctx, 'vfxSwordJade', 0, 412, 136, 73, 8, p, tx - r * 0.9, ty - 42, r * 1.8, 86);
        } else if (ev.sectId === 'dao') {
          if (kind === 'ultimate') {
            drawSheetRowAnim(ctx, 'vfxCrimsonFlame', 144, 480, 144, 156, 9, p, tx - 92, ty - 134, 184, 188);
          } else {
            drawSheetRowAnim(ctx, 'vfxCrimsonFlame', 0, 349, 120, 131, 8, p, tx - 68, ty - 110, 136, 148);
          }
        } else if (ev.sectId === 'quyen') {
          drawSheetRowAnim(ctx, 'vfxCrimsonFlame', 0, 756, 128, 92, 8, p, tx - 82, ty - 74, 164, 114);
        } else if (ev.sectId === 'truong') {
          drawSheetRowAnim(ctx, 'vfxLightning9', 0, 0, 136, 185, 10, p, tx - 74, ty - 168, 148, 196);
        } else if (ev.sectId === 'cung') {
          drawSheetRowAnim(ctx, 'vfxFrostWind', 0, 705, 112, 143, 8, p, tx - 64, ty - 128, 128, 160);
        } else if (ev.sectId === 'phien') {
          drawSheetRowAnim(ctx, 'vfxFrostWind', 0, 464, 112, 128, 8, p, tx - 68, ty - 112, 136, 148);
        } else if (ev.sectId === 'but') {
          drawSheetRowAnim(ctx, 'vfxSwordJade', 0, 188, 128, 106, 8, p, tx - 76, ty - 68, 152, 126);
        } else if (ev.sectId === 'huyet_liem' || ev.sectId === 'hon_phien') {
          drawSheetRowAnim(ctx, 'vfxMaDao', 0, 496, 136, 115, 8, p, tx - 82, ty - 84, 164, 138);
        } else if (ev.sectId === 'doc_cham') {
          drawSheetRowAnim(ctx, 'vfxMaDao', 0, 640, 128, 78, 8, p, tx - 84, ty - 52, 168, 98);
        }

        // Center 4-frame animated elemental burst + 128x128 Chính Đạo / Ma Đạo Master VFX centerpiece!
        const chinhVfx = getSheetImage('chinhdaoVfx');
        const cotuVfx = getSheetImage('cotuVfx');
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        const burstSz = kind === 'ultimate' ? 142 : 102;
        if (kind === 'ultimate' && chinhVfx && (ev.sectId === 'quyen' || ev.sectId === 'truong' || ev.sectId === 'phien' || ev.sectId === 'but' || ev.sectId === 'cung' || ev.sectId === 'kiem' || ev.sectId === 'dao')) {
          const [cr, cc]: [number, number] =
            ev.sectId === 'dao'
              ? [0, 0] // Roaring Blazing Fire Dragon Head
              : ev.sectId === 'truong'
                ? [0, 2] // Glacial Ice Lotus Obelisk
                : ev.sectId === 'quyen'
                  ? [0, 3] // Colossal Descending Golden Titan Fist
                  : ev.sectId === 'phien'
                    ? [1, 0] // Jade Wind Tornado
                    : ev.sectId === 'but'
                      ? [1, 1] // Thái Cực Mặc Trận
                      : ev.sectId === 'kiem'
                        ? [1, 2] // Colossal Jade Flying Sword
                        : [1, 3]; // Diving Jade Spirit Falcon
          const dropY = ev.sectId === 'quyen' ? -(1 - ep) * 52 : 0;
          ctx.save();
          ctx.translate(tx, ty - 28 + dropY);
          if (ev.sectId === 'kiem') ctx.rotate(Math.PI / 2);
          ctx.drawImage(chinhVfx, cc * 128, cr * 128, 128, 128, -74, -74, 148, 148);
          ctx.restore();
        } else if (kind === 'ultimate' && cotuVfx && (ev.sectId === 'hon_phien' || ev.sectId === 'doc_cham' || ev.sectId === 'huyet_liem')) {
          // Ground Curse Seal + Towering Ma Đạo Manifestation!
          const sealCol = ev.sectId === 'doc_cham' ? 0 : 1;
          ctx.drawImage(cotuVfx, sealCol * 128, 128, 128, 128, tx - 76, ty - 48, 152, 108);
          const [mr, mc]: [number, number] =
            ev.sectId === 'hon_phien'
              ? [1, 3] // Towering Vạn Hồn Phiên Skull Banner
              : ev.sectId === 'doc_cham'
                ? [0, 2] // Bích Độc Thiềm Thừ Venom Toad
                : [0, 3]; // Coiled Crimson-Violet Centipede / Blood Demon
          ctx.drawImage(cotuVfx, mc * 128, mr * 128, 128, 128, tx - 68, ty - 96, 136, 136);
        } else if (ev.sectId === 'dao' && fireTornado) {
          const tf = Math.floor(now / 70) % 4;
          ctx.drawImage(fireTornado, tf * 48, 0, 48, 64, tx - 44, ty - 98, 88, 116);
        } else if (ev.sectId === 'cung' && kind === 'ultimate' && lightTree) {
          ctx.drawImage(lightTree, 0, 0, 48, 64, tx - 42, ty - 92, 84, 112);
        } else if ((ev.sectId === 'hon_phien' || ev.sectId === 'doc_cham' || ev.sectId === 'quyen' || ev.sectId === 'huyet_liem') && vfxSkillsBImg) {
          const bRow = ev.sectId === 'huyet_liem' ? 0 : ev.sectId === 'doc_cham' ? 1 : ev.sectId === 'hon_phien' ? 2 : 3;
          ctx.drawImage(vfxSkillsBImg, frame4 * 64, bRow * 64, 64, 64, tx - burstSz / 2, ty - burstSz * 0.58, burstSz, burstSz);
        } else if (vfxSkillsImg) {
          const sRow = ev.sectId === 'dao' ? 1 : ev.sectId === 'truong' ? 3 : kind === 'ultimate' ? 2 : 0;
          ctx.drawImage(vfxSkillsImg, frame4 * 96, sRow * 96, 96, 96, tx - burstSz / 2, ty - burstSz * 0.58, burstSz, burstSz);
        }
        ctx.restore();

        const count = kind === 'ultimate' ? 16 : 8;
        for (let i = 0; i < count; i++) {
          const stagger = (i % 4) * 0.08;
          const localP = Math.max(0, Math.min(1, (p - stagger) / 0.52));
          if (localP <= 0) continue;
          const a = (i / count) * Math.PI * 2 + 0.4;
          const dist = ((i * 41) % Math.max(24, r - 12));
          const px = tx + Math.cos(a) * dist;
          const py = ty + Math.sin(a) * dist * 0.72;
          const isRising = ev.sectId === 'quyen' || ev.sectId === 'huyet_liem' || ev.sectId === 'hon_phien';
          const fall = isRising ? -(1 - easeOutQuart(localP)) * 22 : (1 - easeOutQuart(localP)) * 165;
          drawFallingSectObject(ctx, ev.sectId, px, py - fall, c1, c2, localP, i);
          if (localP > 0.72) {
            const impactP = (localP - 0.72) / 0.28;
            ctx.strokeStyle = c2;
            ctx.lineWidth = 2 * (1 - impactP);
            ctx.beginPath();
            ctx.ellipse(px, py + 4, 6 + impactP * 22, 3 + impactP * 11, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          if (p > 0.3 && i % 3 === 0) {
            drawPixelLightningBolt(ctx, px - 10, py - 26, px + 10, py + 4, c2, 2, flickerSeed + i);
          }
        }
      } else if (kind === 'dash_strike') {
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = c1;
        ctx.lineWidth = 24 * (1 - p * 0.55);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 7 * alpha;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        drawPixelLightningBolt(ctx, sx, sy, tx, ty, c2, 2.8, flickerSeed);
        // Authentic 8-10 frame destination impact burst!
        ctx.save();
        ctx.translate(tx, ty);
        ctx.rotate(angle);
        if (ev.sectId === 'kiem') {
          drawSheetRowAnim(ctx, 'vfxSwordJade', 0, 96, 120, 92, 10, p, -58, -46, 116, 92);
        } else if (ev.sectId === 'quyen' || ev.sectId === 'dao') {
          drawSheetRowAnim(ctx, 'vfxLightning9', 0, 466, 136, 94, 8, p, -68, -48, 136, 96);
        } else if (ev.sectId === 'huyet_liem' || ev.sectId === 'hon_phien' || ev.sectId === 'doc_cham') {
          drawSheetRowAnim(ctx, 'vfxMaDao', 0, 113, 112, 58, 8, p, -56, -32, 112, 64);
        } else {
          drawSheetRowAnim(ctx, 'vfxFrostWind', 0, 0, 136, 101, 8, p, -62, -50, 124, 98);
        }
        ctx.restore();
        // Expanding X-cross sword seal burst at destination
        const crossSz = 16 + ep * 24;
        ctx.strokeStyle = c2;
        ctx.lineWidth = 4.5 * alpha;
        ctx.beginPath();
        ctx.moveTo(tx - crossSz, ty - crossSz); ctx.lineTo(tx + crossSz, ty + crossSz);
        ctx.moveTo(tx + crossSz, ty - crossSz); ctx.lineTo(tx - crossSz, ty + crossSz);
        ctx.stroke();
      } else if (kind === 'multi_proj') {
        ctx.globalAlpha = alpha;
        const spreads = [-0.36, -0.18, 0, 0.18, 0.36];
        for (const sp of spreads) {
          const a = angle + sp;
          const dist = 24 + ep * 225;
          const px = sx + Math.cos(a) * dist;
          const py = sy + Math.sin(a) * dist;
          const tailDist = Math.max(0, dist - 42);
          ctx.strokeStyle = `${c1}66`;
          ctx.lineWidth = 7 * alpha;
          ctx.beginPath();
          ctx.moveTo(sx + Math.cos(a) * tailDist, sy + Math.sin(a) * tailDist);
          ctx.lineTo(px, py);
          ctx.stroke();
          ctx.save();
          ctx.translate(px, py);
          if (!drawAuthenticProjectileSprite(ctx, ev.sectId, a, 38)) {
            ctx.rotate(a);
            ctx.strokeStyle = c1;
            ctx.lineWidth = 7;
            ctx.beginPath();
            ctx.arc(-6, 0, 15, -0.85, 0.85);
            ctx.stroke();
          }
          ctx.restore();
        }
      } else if (kind === 'line_beam') {
        ctx.globalAlpha = alpha;
        ctx.translate(sx, sy);
        ctx.rotate(angle);
        const beamLen = 290 * Math.min(1, p * 4.5);
        const beamW = Math.max(8, 42 * (1 - p * 0.6));
        ctx.fillStyle = c1;
        ctx.fillRect(0, -beamW / 2, beamLen, beamW);
        ctx.fillStyle = c2;
        ctx.fillRect(0, -beamW / 4, beamLen, beamW / 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, -3.5, beamLen, 7);
        drawPixelLightningBolt(ctx, 10, 0, beamLen, 0, c2, 2.5, flickerSeed);
        if (ev.sectId === 'kiem') {
          drawSheetRowAnim(ctx, 'vfxSwordJade', 0, 504, 144, 56, 8, p, 8, -36, Math.max(120, beamLen), 72);
        } else if (ev.sectId === 'hon_phien' || ev.sectId === 'huyet_liem') {
          drawSheetRowAnim(ctx, 'vfxMaDao', 0, 368, 128, 60, 8, p, 4, -36, Math.max(120, beamLen), 72);
        } else if (ev.sectId === 'truong' || ev.sectId === 'but') {
          drawSheetRowAnim(ctx, 'vfxLightning9', 0, 560, 136, 73, 8, p, 4, -38, Math.max(120, beamLen), 76);
        }
        const chinhVfx = getSheetImage('chinhdaoVfx');
        const cotuVfx = getSheetImage('cotuVfx');
        ctx.imageSmoothingEnabled = false;
        if (ev.sectId === 'kiem' && chinhVfx) {
          ctx.drawImage(chinhVfx, 256, 128, 128, 128, beamLen * 0.45 - 64, -64, 128, 128);
        } else if (ev.sectId === 'dao' && chinhVfx) {
          ctx.drawImage(chinhVfx, 128, 0, 128, 128, Math.max(0, beamLen - 160), -54, 108, 108);
          ctx.drawImage(chinhVfx, 0, 0, 128, 128, Math.max(24, beamLen - 84), -58, 116, 116);
        } else if (ev.sectId === 'cung' && chinhVfx) {
          ctx.drawImage(chinhVfx, 384, 128, 128, 128, Math.max(16, beamLen - 96), -56, 112, 112);
        } else if (ev.sectId === 'doc_cham' && cotuVfx) {
          ctx.drawImage(cotuVfx, 0, 0, 128, 128, Math.max(16, beamLen - 96), -56, 112, 112);
        } else {
          drawAuthenticProjectileSprite(ctx, ev.sectId, 0, 44);
        }
      } else if (kind === 'pull_vortex' || kind === 'root_trap') {
        ctx.globalAlpha = alpha;
        const trapRune = getSheetImage('vfxTrapRune');
        const frostWhirl = getSheetImage('vfxFrostWhirl');
        const inkSeal = getSheetImage('vfxInkSeal');
        const fireTornado = getSheetImage('vfxFireTornado');
        ctx.save();
        ctx.translate(tx, ty);
        ctx.imageSmoothingEnabled = false;
        if (ev.sectId === 'phien' || ev.sectId === 'cung') {
          drawSheetRowAnim(ctx, 'vfxFrostWind', 0, 328, 132, 118, 8, p, -72, -88, 144, 132);
        } else if (ev.sectId === 'but') {
          drawSheetRowAnim(ctx, 'vfxFrostWind', 0, 231, 112, 67, 8, p, -64, -44, 128, 82);
        }
        if (kind === 'root_trap' && trapRune) {
          const sz = rad * 1.6;
          ctx.drawImage(trapRune, 0, 0, 72, 72, -sz / 2, -sz * 0.44, sz, sz * 0.88);
        } else if (ev.sectId === 'dao' && fireTornado) {
          const tf = Math.floor(now / 70) % 4;
          ctx.drawImage(fireTornado, tf * 48, 0, 48, 64, -40, -86, 80, 106);
        } else if (ev.sectId === 'truong' && frostWhirl) {
          ctx.rotate(-ep * 6.5);
          const sz = rad * 1.5;
          ctx.drawImage(frostWhirl, 0, 0, 64, 64, -sz / 2, -sz / 2, sz, sz);
        } else if (ev.sectId === 'but' && inkSeal) {
          ctx.rotate(ep * 5.5);
          const sz = rad * 1.5;
          ctx.drawImage(inkSeal, 0, 0, 64, 64, -sz / 2, -sz / 2, sz, sz);
        } else if (vfxSkillsBImg) {
          const bRow = ev.sectId === 'doc_cham' || ev.sectId === 'cung' ? 1 : 2;
          const sz = rad * 1.45;
          ctx.drawImage(vfxSkillsBImg, frame4 * 64, bRow * 64, 64, 64, -sz / 2, -sz / 2, sz, sz);
        }
        ctx.restore();
        ctx.translate(tx, ty);
        ctx.rotate(ep * 8.5);
        for (let ring = 1; ring <= 4; ring++) {
          ctx.strokeStyle = ring % 2 === 0 ? c2 : c1;
          ctx.lineWidth = 3 * alpha;
          ctx.beginPath();
          ctx.arc(0, 0, rad * (1 - ep * 0.48) * (ring / 4), 0, Math.PI * 1.45);
          ctx.stroke();
        }
      } else if (kind === 'chain_hook') {
        ctx.globalAlpha = alpha;
        const reach = Math.min(1, ep * 1.8);
        const hx = sx + (tx - sx) * reach;
        const hy = sy + (ty - sy) * reach;
        ctx.strokeStyle = c1;
        ctx.lineWidth = 5;
        ctx.setLineDash([10, 5]);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(hx, hy);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = c2;
        ctx.beginPath();
        ctx.arc(hx, hy, 14 * alpha, 0, Math.PI * 2);
        ctx.fill();
      } else if (kind === 'self_buff') {
        ctx.globalAlpha = alpha;
        const hd2dBell = getSheetImage('hd2dV32');
        const thuyKinh = getSheetImage('thuyKinh3d');
        if (ev.sectId === 'quyen') {
          // Authentic Kim Chung Tráo Golden Bagua Protective Bell Dome from hd2d_v32_prototypes_atlas.png (870, 6, 136, 130)!
          if (hd2dBell) {
            ctx.save();
            ctx.imageSmoothingEnabled = false;
            const bSz = 88 + ep * 22;
            ctx.drawImage(hd2dBell, 870, 6, 136, 130, sx - bSz / 2, sy - bSz * 0.72, bSz, bSz * 0.96);
            ctx.restore();
          } else {
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 4 * alpha;
            ctx.beginPath();
            ctx.arc(sx, sy - 6, 36 + ep * 12, Math.PI, 0);
            ctx.lineTo(sx + 36 + ep * 12, sy + 16);
            ctx.lineTo(sx - 36 - ep * 12, sy + 16);
            ctx.closePath();
            ctx.stroke();
          }
        } else if (ev.sectId === 'dao' || ev.sectId === 'huyet_liem') {
          // Erupting 8-frame Crimson Flame Pillar + Ring from crimson_flame_earth_sheet.png!
          drawSheetRowAnim(ctx, 'vfxCrimsonFlame', 0, 256, 136, 88, 8, p, sx - 68, sy - 38, 136, 88);
          drawSheetRowAnim(ctx, 'vfxCrimsonFlame', 0, 100, 144, 156, 8, p, sx - 62, sy - 122, 124, 142);
        } else if (ev.sectId === 'truong' || ev.sectId === 'but') {
          // 8-frame Electric Plasma Barrier Dome + 12-frame 3D Tumbling Bagua Halo!
          drawSheetRowAnim(ctx, 'vfxLightning9', 0, 360, 136, 106, 8, p, sx - 68, sy - 64, 136, 106);
          if (thuyKinh) {
            const hf = THUY_KINH_HALO_FRAMES[Math.floor(p * 24) % THUY_KINH_HALO_FRAMES.length];
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(thuyKinh, hf[0], hf[1], hf[2], hf[3], sx - 32, sy - 56, 64, 56);
          }
        } else if (ev.sectId === 'kiem') {
          drawSheetRowAnim(ctx, 'vfxSwordJade', 0, 188, 128, 106, 8, p, sx - 66, sy - 60, 132, 110);
          drawSheetRowAnim(ctx, 'vfxSwordJade', 0, 320, 128, 92, 8, p, sx - 64, sy - 50, 128, 92);
        } else {
          drawSheetRowAnim(ctx, 'vfxFrostWind', 0, 0, 136, 101, 8, p, sx - 66, sy - 56, 132, 101);
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2 + ep * 7.2;
            const rOrb = 34 + ep * 24;
            drawFallingPixelSword(ctx, sx + Math.cos(a) * rOrb, sy + Math.sin(a) * rOrb * 0.65 + 10, c1, c2, a + 1.57);
          }
        }
        ctx.strokeStyle = c2;
        ctx.lineWidth = 3.5 * alpha;
        ctx.beginPath();
        ctx.arc(sx, sy, 26 + ep * 56, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    ctx.restore();
  }
}

export function renderFloatingNumbers(
  ctx: CanvasRenderingContext2D,
  nums: FloatingNumber[],
  camX: number,
  camY: number,
  now: number
): void {
  for (const n of nums) {
    const p = (now - n.createdAt) / n.durationMs;
    if (p < 0 || p > 1) continue;
    const ep = easeOutCubic(p);
    const alpha = p < 0.72 ? 1 : (1 - p) / 0.28;
    const rise = ep * (n.isProc ? 42 : 58);
    const driftX = (n.vx ?? 0) * ep;
    const sx = Math.round(n.x + driftX - camX);
    const sy = Math.round(n.y - camY - rise);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';

    if (n.isProc) {
      const pop = p < 0.16 ? 0.75 + (p / 0.16) * 0.4 : p < 0.28 ? 1.15 - ((p - 0.16) / 0.12) * 0.15 : 1;
      ctx.translate(sx, sy);
      ctx.scale(pop, pop);
      ctx.font = '800 14px "Be Vietnam Pro", sans-serif';
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 4.5;
      ctx.strokeText(n.text, 0, 0);
      ctx.fillStyle = n.color;
      ctx.fillText(n.text, 0, 0);
    } else if (n.crit) {
      // Elastic spring overshoot pop matching Thanh Vân Ký (steps/168/media_0.png!)
      const pop =
        p < 0.1
          ? 0.65 + (p / 0.1) * 0.85
          : p < 0.24
            ? 1.5 - ((p - 0.1) / 0.14) * 0.5
            : 1;
      ctx.translate(sx, sy);
      ctx.scale(pop, pop);
      ctx.font = '900 28px "Be Vietnam Pro", sans-serif';
      ctx.strokeStyle = '#2a0905';
      ctx.lineWidth = 6;
      ctx.strokeText(n.text, 0, 0);
      const grad = ctx.createLinearGradient(0, -22, 0, 2);
      grad.addColorStop(0, '#fef08a');
      grad.addColorStop(0.55, '#fb923c');
      grad.addColorStop(1, '#ef4444');
      ctx.fillStyle = grad;
      ctx.fillText(n.text, 0, 0);
      // Iconic bright horizontal-angled slash across crit number!
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-30, -6);
      ctx.lineTo(32, -12);
      ctx.stroke();
    } else {
      const pop = p < 0.12 ? 0.8 + (p / 0.12) * 0.32 : p < 0.24 ? 1.12 - ((p - 0.12) / 0.12) * 0.12 : 1;
      ctx.translate(sx, sy);
      ctx.scale(pop, pop);
      ctx.font = '800 17.5px "Be Vietnam Pro", sans-serif';
      ctx.strokeStyle = '#0b1020';
      ctx.lineWidth = 4.2;
      ctx.strokeText(n.text, 0, 0);
      ctx.fillStyle = n.color;
      ctx.fillText(n.text, 0, 0);
    }
    ctx.restore();
  }
}
