import type { ElementType, SkillCastKind } from '../../../shared/types.js';
import type { TileKind } from '../../../shared/maps.js';
import {
  getBestiaryMobIconUrl,
  getKyNgoOrbIconUrl,
  getLinhVanIconUrl,
  getRealmOrbIconUrl,
  getStudioPixelIconUrl,
  getTienKhuGuardianIconUrl,
  getZoneDioramaUrl,
} from './pixelIconAtlas.js';

export {
  getBestiaryMobIconUrl,
  getKyNgoOrbIconUrl,
  getLinhVanIconUrl,
  getRealmOrbIconUrl,
  getTienKhuGuardianIconUrl,
  getZoneDioramaUrl,
};

function makeCanvas(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  draw(ctx);
  return c;
}

function p(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

function pxDot(ctx: CanvasRenderingContext2D, x: number, y: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), 1, 1);
}

function rand(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s * 1664525 + 1013904223) | 0;
    return ((s >>> 0) % 10000) / 10000;
  };
}

// ==================== 32x32 GROUND TILES ====================
const tileSpriteCache = new Map<string, HTMLCanvasElement>();

export function getPixelTile(kind: TileKind, variant: number): HTMLCanvasElement {
  const v = ((variant % 4) + 4) % 4;
  const key = `${kind}_${v}`;
  const cached = tileSpriteCache.get(key);
  if (cached) return cached;

  const r = rand(kind.length * 911 + v * 3571);
  const c = makeCanvas(32, 32, (ctx) => {
    if (kind === 'grass' || kind === 'grass_flower') {
      p(ctx, 0, 0, 32, 32, '#43813d');
      for (let y = 0; y < 32; y += 2) {
        for (let x = 0; x < 32; x += 2) {
          const n = r();
          if (n < 0.24) p(ctx, x, y, 2, 2, '#3a7435');
          else if (n < 0.42) p(ctx, x, y, 2, 2, '#4d8f45');
          else if (n < 0.49) p(ctx, x, y, 2, 2, '#31652e');
          else if (n < 0.55) p(ctx, x, y, 2, 2, '#599f4e');
        }
      }
      for (let i = 0; i < 9; i++) {
        const bx = Math.floor(r() * 27) + 2;
        const by = Math.floor(r() * 27) + 3;
        p(ctx, bx, by, 3, 1, '#2b5929');
        pxDot(ctx, bx, by - 1, '#63ad56');
        pxDot(ctx, bx + 1, by - 2, '#74be66');
        pxDot(ctx, bx + 2, by - 1, '#539949');
      }
      if (kind === 'grass_flower') {
        const flowerCount = v % 2 === 0 ? 2 : 1;
        const petalColors = ['#ef4444', '#fef08a', '#ffffff', '#f472b6'];
        for (let fi = 0; fi < flowerCount; fi++) {
          const fx = 5 + Math.floor(r() * 22);
          const fy = 5 + Math.floor(r() * 22);
          const col = petalColors[(v + fi) % petalColors.length];
          p(ctx, fx, fy + 2, 1, 2, '#234a26');
          p(ctx, fx - 2, fy, 2, 1, col);
          p(ctx, fx + 1, fy, 2, 1, col);
          p(ctx, fx, fy - 2, 1, 2, col);
          p(ctx, fx, fy + 1, 1, 1, col);
          pxDot(ctx, fx, fy, (v + fi) % 2 === 0 ? '#fde047' : '#ffffff');
        }
      }
    } else if (kind === 'stone' || kind === 'plaza') {
      const isPlaza = kind === 'plaza';
      const base = isPlaza ? '#7c90a8' : '#b2a694';
      const light = isPlaza ? '#98adc6' : '#c9bda9';
      const dark = isPlaza ? '#62748a' : '#948877';
      const mortar = isPlaza ? '#475669' : '#73695c';
      p(ctx, 0, 0, 32, 32, base);

      if (isPlaza) {
        for (const [bx, by] of [[0, 0], [16, 0], [0, 16], [16, 16]]) {
          p(ctx, bx, by, 16, 1, light);
          p(ctx, bx, by, 1, 16, light);
          p(ctx, bx, by + 15, 16, 1, mortar);
          p(ctx, bx + 15, by, 1, 16, mortar);
          p(ctx, bx + 1, by + 14, 14, 1, dark);
          p(ctx, bx + 14, by + 1, 1, 14, dark);
          p(ctx, bx + 3, by + 3, 10, 1, dark);
          p(ctx, bx + 3, by + 12, 10, 1, light);
        }
      } else {
        const drawBrick = (bx: number, by: number, bw: number, bh: number) => {
          p(ctx, bx, by, bw, 1, light);
          p(ctx, bx, by, 1, bh, light);
          p(ctx, bx, by + bh - 1, bw, 1, mortar);
          p(ctx, bx + bw - 1, by, 1, bh, mortar);
          p(ctx, bx + 1, by + bh - 2, bw - 2, 1, dark);
          p(ctx, bx + bw - 2, by + 1, 1, bh - 2, dark);
        };
        for (let row = 0; row < 4; row++) {
          const by = row * 8;
          const off = ((row + v) % 2) * 8;
          drawBrick(off, by, 16, 8);
          drawBrick((off + 16) % 32, by, 16, 8);
          if (off > 0) drawBrick(0, by, off, 8);
        }
      }
      for (let i = 0; i < 24; i++) {
        pxDot(ctx, r() * 32, r() * 32, r() < 0.5 ? light : dark);
      }
    } else if (kind === 'stone_curb') {
      p(ctx, 0, 0, 32, 32, '#92969c');
      p(ctx, 0, 0, 32, 2, '#c1c7cf');
      p(ctx, 0, 2, 32, 1, '#a9afb7');
      p(ctx, 0, 30, 32, 2, '#4e545c');
      p(ctx, 0, 0, 2, 32, '#b2b8c0');
      p(ctx, 30, 0, 2, 32, '#5e646d');
      p(ctx, 4, 6, 24, 20, '#787e87');
      p(ctx, 6, 8, 20, 16, '#8f959e');
      p(ctx, 6, 8, 20, 2, '#5c626b');
      p(ctx, 6, 22, 20, 2, '#b4bac3');
      p(ctx, 12, 12, 8, 8, '#535962');
      p(ctx, 13, 13, 6, 6, '#9a7632');
      p(ctx, 14, 14, 4, 4, '#d9b566');
      pxDot(ctx, 14, 14, '#fef08a');
    } else if (kind === 'dirt') {
      p(ctx, 0, 0, 32, 32, '#a98962');
      for (let y = 0; y < 32; y += 2) {
        for (let x = 0; x < 32; x += 2) {
          const n = r();
          if (n < 0.26) p(ctx, x, y, 2, 2, '#967752');
          else if (n < 0.44) p(ctx, x, y, 2, 2, '#bc9b72');
          else if (n < 0.5) p(ctx, x, y, 2, 2, '#826544');
        }
      }
      for (let i = 0; i < 4; i++) {
        const pxPos = 4 + Math.floor(r() * 24);
        const pyPos = 4 + Math.floor(r() * 24);
        p(ctx, pxPos, pyPos, 3, 2, '#cfa97c');
        p(ctx, pxPos + 1, pyPos + 2, 2, 1, '#7a5f40');
      }
    } else if (kind === 'water') {
      p(ctx, 0, 0, 32, 32, '#2d6887');
      for (let y = 0; y < 32; y += 2) {
        for (let x = 0; x < 32; x += 2) {
          const n = r();
          if (n < 0.2) p(ctx, x, y, 2, 2, '#265b77');
          else if (n < 0.34) p(ctx, x, y, 2, 2, '#37799b');
        }
      }
      p(ctx, 4 + v * 4, 8 + v * 4, 10, 2, '#5198b8');
      p(ctx, 16 - v * 2, 22, 9, 2, '#4388a8');
    } else if (kind === 'bridge') {
      p(ctx, 0, 0, 32, 32, '#8f5932');
      for (let y = 0; y < 32; y += 8) {
        p(ctx, 0, y, 32, 2, '#b07446');
        p(ctx, 0, y + 6, 32, 2, '#583219');
        p(ctx, 3, y + 3, 2, 2, '#3d2210');
        p(ctx, 27, y + 3, 2, 2, '#3d2210');
      }
    } else if (kind === 'crimson_ground') {
      p(ctx, 0, 0, 32, 32, '#3c2128');
      for (let y = 0; y < 32; y += 2) {
        for (let x = 0; x < 32; x += 2) {
          const n = r();
          if (n < 0.24) p(ctx, x, y, 2, 2, '#2e181e');
          else if (n < 0.38) p(ctx, x, y, 2, 2, '#4e2a33');
          else if (n < 0.42) p(ctx, x, y, 2, 2, '#7f1d1d');
        }
      }
    } else if (kind === 'lava') {
      p(ctx, 0, 0, 32, 32, '#991b1b');
      p(ctx, 4, 6, 20, 8, '#dc2626');
      p(ctx, 8, 8, 12, 4, '#f97316');
      p(ctx, 10, 20, 16, 6, '#ea580c');
      p(ctx, 12, 9, 4, 2, '#fef08a');
    } else if (kind === 'cloud_void') {
      p(ctx, 0, 0, 32, 32, '#1f365c');
      p(ctx, 0, 12, 32, 20, '#274370');
      if (v % 2 === 0) {
        p(ctx, 4, 8, 24, 10, '#3b5c8f');
        p(ctx, 8, 6, 16, 6, '#6488bd');
      }
    } else if (kind === 'jade_tile') {
      p(ctx, 0, 0, 32, 32, '#568581');
      p(ctx, 0, 0, 32, 2, '#7eb5b0');
      p(ctx, 0, 0, 2, 32, '#7eb5b0');
      p(ctx, 0, 30, 32, 2, '#395c5a');
      p(ctx, 30, 0, 2, 32, '#395c5a');
      p(ctx, 6, 6, 20, 20, '#649894');
      p(ctx, 14, 14, 4, 4, '#a7f3d0');
    } else if (kind === 'snow_ground') {
      p(ctx, 0, 0, 32, 32, '#dcebf7');
      for (let y = 0; y < 32; y += 2) {
        for (let x = 0; x < 32; x += 2) {
          const n = r();
          if (n < 0.22) p(ctx, x, y, 2, 2, '#c5dbee');
          else if (n < 0.36) p(ctx, x, y, 2, 2, '#f1f8fe');
          else if (n < 0.41) p(ctx, x, y, 2, 2, '#a7c5e0');
        }
      }
      p(ctx, 8 + v * 4, 12, 3, 2, '#ffffff');
      p(ctx, 22 - v * 2, 24, 2, 2, '#93c5fd');
    } else if (kind === 'ice_lake') {
      p(ctx, 0, 0, 32, 32, '#3b82a6');
      p(ctx, 4, 4, 24, 24, '#4fa3cb');
      p(ctx, 6, 6, 16, 3, '#bae6fd');
      p(ctx, 20, 20, 5, 2, '#e0f2fe');
      p(ctx, 0, 30, 32, 2, '#256080');
    } else if (kind === 'sand_ground') {
      p(ctx, 0, 0, 32, 32, '#c89b56');
      for (let y = 0; y < 32; y += 2) {
        for (let x = 0; x < 32; x += 2) {
          const n = r();
          if (n < 0.24) p(ctx, x, y, 2, 2, '#b58744');
          else if (n < 0.4) p(ctx, x, y, 2, 2, '#d9ae67');
          else if (n < 0.46) p(ctx, x, y, 2, 2, '#9c7134');
        }
      }
      p(ctx, 4 + v * 4, 10, 12, 2, '#ebd094');
      p(ctx, 14 - v * 2, 24, 10, 2, '#9c7134');
    } else if (kind === 'swamp_ground') {
      p(ctx, 0, 0, 32, 32, '#272a3b');
      for (let y = 0; y < 32; y += 2) {
        for (let x = 0; x < 32; x += 2) {
          const n = r();
          if (n < 0.24) p(ctx, x, y, 2, 2, '#1d1f2e');
          else if (n < 0.36) p(ctx, x, y, 2, 2, '#362e4d');
          else if (n < 0.4) p(ctx, x, y, 2, 2, '#4c1d95');
        }
      }
      p(ctx, 10 + v * 2, 16, 3, 3, '#a855f7');
    } else if (kind === 'celestial_marble') {
      p(ctx, 0, 0, 32, 32, '#cbd5e1');
      p(ctx, 0, 0, 32, 2, '#f8fafc');
      p(ctx, 0, 0, 2, 32, '#f8fafc');
      p(ctx, 0, 30, 32, 2, '#94a3b8');
      p(ctx, 30, 0, 2, 32, '#94a3b8');
      p(ctx, 4, 4, 24, 24, '#e2e8f0');
      p(ctx, 14, 14, 4, 4, '#d9a441');
    }
  });

  tileSpriteCache.set(key, c);
  return c;
}

export function getPixelIconUrl(iconKey: string, c1 = '#38bdf8', c2 = '#fde047'): string {
  return getStudioPixelIconUrl(iconKey, c1, c2);
}

export function getSkillIconKey(castKind: SkillCastKind, _el?: ElementType, skillId?: string): string {
  return skillId ?? `skill_${castKind}`;
}
