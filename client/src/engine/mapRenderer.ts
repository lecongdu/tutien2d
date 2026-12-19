import type { Direction, MapId, MobSnapshot, PlayerSnapshot } from '../../../shared/types.js';
import { getMapTiles, MAP_COLS, MAP_DEFS, MAP_ROWS, TILE_SIZE, type MapProp, type TileKind } from '../../../shared/maps.js';
import { getPixelTile } from './pixelArtAtlas.js';
import { getSheetImage, subscribeAuthenticSheets } from './authenticSheetAtlas.js';

const staticMapCache = new Map<MapId, HTMLCanvasElement>();
const pixelMinimapCache = new Map<MapId, HTMLCanvasElement>();
let tilesSubscribed = false;

// Exact 16x16 pixel tile indices in /assets/tvk/ground_tiles_atlas.png (128x176, 8 cols x 11 rows)
const AUTHENTIC_TILE_INDICES: Record<TileKind, number[]> = {
  stone: [0, 1, 2, 3],
  stone_curb: [4, 5, 6, 7],
  grass: [8, 9, 10, 11],
  grass_flower: [8, 9, 10, 11],
  water: [12, 13, 14, 15],
  dirt: [18, 19, 20, 21],
  swamp_ground: [23, 24, 25, 26],
  snow_ground: [31, 32, 33, 34],
  ice_lake: [35, 36, 37, 38],
  crimson_ground: [39, 40, 41, 42],
  lava: [43, 44, 45, 46],
  celestial_marble: [47, 48, 49, 50],
  cloud_void: [51, 52, 53, 54],
  sand_ground: [55, 56, 57, 58],
  plaza: [63, 64, 65, 66],
  jade_tile: [16, 17, 73, 74],
  bridge: [75, 76, 77, 78],
};

// Crisp 16-bit paletted pixel colors per TileKind [primary, secondary dither, border/shadow]
export const PIXEL_TILE_PALETTE: Record<TileKind, [string, string, string]> = {
  grass: ['#3a7d44', '#2f6b39', '#1e4624'],
  grass_flower: ['#458b4e', '#f472b6', '#24522b'],
  stone: ['#949ba6', '#7d8590', '#4b5563'],
  stone_curb: ['#475569', '#d9a441', '#1e293b'],
  plaza: ['#c8ad7f', '#b59869', '#6b5335'],
  dirt: ['#8c6239', '#75502c', '#4a3119'],
  water: ['#1d6fa5', '#155682', '#0b2e4a'],
  bridge: ['#a46636', '#7c4a24', '#3e220e'],
  crimson_ground: ['#4a2533', '#361924', '#1f0d14'],
  lava: ['#ea580c', '#facc15', '#991b1b'],
  cloud_void: ['#1e3a6e', '#2b4f8c', '#102042'],
  jade_tile: ['#4b9e97', '#6cc2ba', '#235753'],
  snow_ground: ['#dbeafe', '#bfdbfe', '#64748b'],
  ice_lake: ['#38bdf8', '#7dd3fc', '#0369a1'],
  sand_ground: ['#d4a359', '#c28e42', '#7c531d'],
  swamp_ground: ['#2d3a3a', '#3f2e56', '#171f24'],
  celestial_marble: ['#e2e8f0', '#cbd5e1', '#94a3b8'],
};

function isLiquidOrVoid(t?: TileKind): boolean {
  return t === 'water' || t === 'lava' || t === 'cloud_void' || t === 'ice_lake';
}
function isLand(t?: TileKind): boolean {
  return Boolean(t && !isLiquidOrVoid(t));
}
function isNatural(t?: TileKind): boolean {
  return (
    t === 'grass' ||
    t === 'grass_flower' ||
    t === 'snow_ground' ||
    t === 'sand_ground' ||
    t === 'swamp_ground' ||
    t === 'crimson_ground'
  );
}
function isPaved(t?: TileKind): boolean {
  return t === 'stone' || t === 'plaza' || t === 'jade_tile' || t === 'celestial_marble';
}

function px2(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(x & ~1, y & ~1, Math.max(2, w & ~1), Math.max(2, h & ~1));
}

function resolveAtlasTileIndex(
  mapId: MapId,
  grid: TileKind[][],
  tx: number,
  ty: number,
  tile: TileKind,
  variant: number
): number {
  const up = grid[ty - 1]?.[tx];
  const dn = grid[ty + 1]?.[tx];
  const lf = grid[ty]?.[tx - 1];
  const rt = grid[ty]?.[tx + 1];

  // Vertical wooden plank bridge (tile 22) when spanning north-south over water/ice
  if (tile === 'bridge') {
    const waterSide = isLiquidOrVoid(lf) || isLiquidOrVoid(rt);
    const waterVert = isLiquidOrVoid(up) || isLiquidOrVoid(dn);
    if (waterSide && !waterVert) return 22;
    return AUTHENTIC_TILE_INDICES.bridge[variant % 4];
  }

  // Biome-authentic water palettes from ground_tiles_atlas.png
  if (tile === 'water') {
    if (mapId === 'hac_vu_trach' || mapId === 'van_hon_uyen') {
      return 27 + (variant % 4); // Murky teal swamp water
    }
    if (mapId === 'liet_duong_sa_mac') {
      return 67 + (variant % 4); // Turquoise desert oasis spring
    }
    if (mapId === 'vong_nguyet_ho' && (isLand(up) || isLand(dn) || isLand(lf) || isLand(rt))) {
      return 67 + (variant % 4); // Shallow turquoise lotus-lake shore
    }
    return 12 + (variant % 4);
  }

  // Imperial red-gold carpet runner leading to Main Sect Hall & Desert sandstone bricks
  if (tile === 'stone') {
    if (mapId === 'liet_duong_sa_mac') return 59 + (variant % 4);
    if (mapId === 'thanh_van_thanh' && tx >= 41 && tx <= 43 && ty >= 14 && ty <= 22) {
      return tx === 42 ? 79 + (variant % 2) : 73 + (variant % 2);
    }
    return AUTHENTIC_TILE_INDICES.stone[variant % 4];
  }

  if (tile === 'celestial_marble' && tx === 42 && (mapId === 'huyen_thien_thanh' || mapId === 'thien_mon') && ty >= 15 && ty <= 28) {
    return 79 + (variant % 2);
  }

  if (tile === 'jade_tile') {
    // Border trim gets gold/cyan inlay (73..74), interior gets grey-jade square slabs (16..17)
    const nearEdge = up !== 'jade_tile' || dn !== 'jade_tile' || lf !== 'jade_tile' || rt !== 'jade_tile';
    return nearEdge ? 73 + (variant % 2) : 16 + (variant % 2);
  }

  const list = AUTHENTIC_TILE_INDICES[tile] ?? AUTHENTIC_TILE_INDICES.grass;
  return list[variant % list.length];
}

export function getStaticMapCanvas(mapId: MapId): HTMLCanvasElement {
  if (!tilesSubscribed && typeof window !== 'undefined') {
    tilesSubscribed = true;
    subscribeAuthenticSheets(() => {
      staticMapCache.clear();
      pixelMinimapCache.clear();
    });
  }
  const existing = staticMapCache.get(mapId);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = MAP_COLS * TILE_SIZE;
  canvas.height = MAP_ROWS * TILE_SIZE;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  const grid = getMapTiles(mapId);
  const tilesAtlas = getSheetImage('tiles');

  // Pass 1: Blit authentic 16x16 ground_tiles_atlas.png at crisp 2x integer pixel scale (32x32)
  for (let ty = 0; ty < MAP_ROWS; ty++) {
    for (let tx = 0; tx < MAP_COLS; tx++) {
      const tile = grid[ty][tx];
      const hash = (tx * 73 + ty * 137 + ((tx ^ ty) * 19)) >>> 0;
      const variant = hash & 3;
      const x = tx * TILE_SIZE;
      const y = ty * TILE_SIZE;

      if (tilesAtlas) {
        const idx = resolveAtlasTileIndex(mapId, grid, tx, ty, tile, variant);
        const sx = (idx % 8) * 16;
        const sy = Math.floor(idx / 8) * 16;
        ctx.drawImage(tilesAtlas, sx, sy, 16, 16, x, y, TILE_SIZE, TILE_SIZE);
      } else {
        const sprite = getPixelTile(tile, variant);
        ctx.drawImage(sprite, 0, 0, sprite.width, sprite.height, x, y, TILE_SIZE, TILE_SIZE);
      }

      // Crisp 2x2 pixel micro-details (wildflowers, pebbles, frost crystals, desert pebbles)
      if (tile === 'grass_flower' && (hash & 3) === 0) {
        const fc = ['#fef08a', '#f472b6', '#ffffff'][hash % 3];
        const fx = x + 6 + ((hash >> 2) % 9) * 2;
        const fy = y + 8 + ((hash >> 4) % 8) * 2;
        px2(ctx, fx, fy - 2, 2, 6, fc);
        px2(ctx, fx - 2, fy, 6, 2, fc);
        px2(ctx, fx, fy, 2, 2, '#f59e0b');
      } else if (tile === 'grass' && (hash % 11) === 0) {
        const gx = x + 8 + (variant * 4);
        const gy = y + 12 + ((hash >> 3) & 1) * 6;
        px2(ctx, gx, gy, 2, 4, '#24522b');
        px2(ctx, gx + 2, gy - 2, 2, 4, '#4ea858');
      } else if (tile === 'snow_ground' && (hash % 9) === 0) {
        px2(ctx, x + 10 + variant * 4, y + 10, 4, 2, '#ffffff');
        px2(ctx, x + 12 + variant * 4, y + 12, 2, 2, '#93c5fd');
      } else if (tile === 'sand_ground' && (hash % 7) === 0) {
        px2(ctx, x + 6 + variant * 4, y + 14, 8, 2, '#e7c582');
        px2(ctx, x + 8 + variant * 4, y + 16, 6, 2, '#9c6b28');
      } else if (tile === 'crimson_ground' && (hash % 8) === 0) {
        px2(ctx, x + 10 + variant * 2, y + 14, 4, 2, '#991b1b');
        px2(ctx, x + 12 + variant * 2, y + 16, 2, 2, '#ef4444');
      }
    }
  }

  // Pass 2: 16-bit Pixel Autotiling — Stepped cliffs, notched pixel corners, sky-island rock ledges & bridge railings
  for (let ty = 0; ty < MAP_ROWS; ty++) {
    for (let tx = 0; tx < MAP_COLS; tx++) {
      const tile = grid[ty][tx];
      const x = tx * TILE_SIZE;
      const y = ty * TILE_SIZE;
      const up = grid[ty - 1]?.[tx];
      const dn = grid[ty + 1]?.[tx];
      const lf = grid[ty]?.[tx - 1];
      const rt = grid[ty]?.[tx + 1];

      // 2A. Stepped 16-bit riverbank / glacial shelf / magma cliff walls
      if (tile === 'water' || tile === 'ice_lake' || tile === 'lava') {
        const topLip = tile === 'lava' ? '#450a0a' : tile === 'ice_lake' ? '#e0f2fe' : '#2d5734';
        const rockMid = tile === 'lava' ? '#7f1d1d' : tile === 'ice_lake' ? '#7dd3fc' : '#634935';
        const rockDark = tile === 'lava' ? '#dc2626' : tile === 'ice_lake' ? '#0284c7' : '#3e2c1e';
        const foam = tile === 'lava' ? '#fde047' : tile === 'ice_lake' ? '#ffffff' : '#7dd3fc';

        if (isLand(up) && up !== 'bridge') {
          px2(ctx, x, y, TILE_SIZE, 2, '#111827');
          px2(ctx, x, y + 2, TILE_SIZE, 2, topLip);
          px2(ctx, x, y + 4, TILE_SIZE, 4, rockMid);
          px2(ctx, x, y + 8, TILE_SIZE, 2, rockDark);
          for (let ox = ((tx & 1) * 4); ox < TILE_SIZE - 2; ox += 8) {
            px2(ctx, x + ox, y + 10, 4, 2, foam);
          }
        }
        if (isLand(dn) && dn !== 'bridge') {
          px2(ctx, x, y + TILE_SIZE - 4, TILE_SIZE, 2, rockDark);
          px2(ctx, x, y + TILE_SIZE - 2, TILE_SIZE, 2, '#111827');
          for (let ox = 2; ox < TILE_SIZE - 4; ox += 10) {
            px2(ctx, x + ox, y + TILE_SIZE - 6, 4, 2, foam);
          }
        }
        if (isLand(lf) && lf !== 'bridge') {
          px2(ctx, x, y, 2, TILE_SIZE, '#111827');
          px2(ctx, x + 2, y, 4, TILE_SIZE, rockMid);
          for (let oy = 4; oy < TILE_SIZE - 4; oy += 10) {
            px2(ctx, x + 6, y + oy, 2, 4, foam);
          }
        }
        if (isLand(rt) && rt !== 'bridge') {
          px2(ctx, x + TILE_SIZE - 2, y, 2, TILE_SIZE, '#111827');
          px2(ctx, x + TILE_SIZE - 6, y, 4, TILE_SIZE, rockMid);
          for (let oy = 6; oy < TILE_SIZE - 4; oy += 10) {
            px2(ctx, x + TILE_SIZE - 8, y + oy, 2, 4, foam);
          }
        }
      }

      // 2B. Floating Immortal Sky-Island Rock Under-Cliff wherever cloud_void sits below solid island tiles!
      if (tile === 'cloud_void') {
        if (isLand(up)) {
          px2(ctx, x, y, TILE_SIZE, 2, '#0f172a');
          px2(ctx, x, y + 2, TILE_SIZE, 4, '#64748b');
          px2(ctx, x + 2, y + 6, TILE_SIZE - 4, 4, '#475569');
          px2(ctx, x + 4, y + 10, TILE_SIZE - 8, 4, '#334155');
          // Hanging jagged pixel stalactite teeth
          px2(ctx, x + 6, y + 14, 6, 4, '#1e293b');
          px2(ctx, x + 18, y + 14, 8, 6, '#1e293b');
          px2(ctx, x + 20, y + 20, 4, 2, '#0f172a');
        }
        if (isLand(lf)) {
          px2(ctx, x, y, 2, TILE_SIZE, '#0f172a');
          px2(ctx, x + 2, y, 2, TILE_SIZE, '#475569');
        }
        if (isLand(rt)) {
          px2(ctx, x + TILE_SIZE - 2, y, 2, TILE_SIZE, '#0f172a');
          px2(ctx, x + TILE_SIZE - 4, y, 2, TILE_SIZE, '#475569');
        }
      }

      // 2C. Crisp 2px-stepped pixel border & corner autotiling where paved/dirt roads meet natural biome ground
      if (isPaved(tile) || tile === 'dirt') {
        const edgeColor =
          mapId === 'han_bang_nguyen'
            ? '#bfdbfe'
            : mapId === 'liet_duong_sa_mac'
              ? '#c28e42'
              : mapId === 'huyet_vu_quan' || mapId === 'dia_hoa_ma_uyen'
                ? '#4a2533'
                : mapId === 'hac_vu_trach' || mapId === 'van_hon_uyen'
                  ? '#2d3a3a'
                  : '#2d6334';
        const trimDark = isPaved(tile) ? '#334155' : '#4a3119';

        if (isNatural(up)) {
          px2(ctx, x, y, TILE_SIZE, 2, trimDark);
          for (let ox = 2; ox < TILE_SIZE - 2; ox += 6) px2(ctx, x + ox, y + 2, 4, 2, edgeColor);
        }
        if (isNatural(dn)) {
          px2(ctx, x, y + TILE_SIZE - 2, TILE_SIZE, 2, trimDark);
          for (let ox = 4; ox < TILE_SIZE - 2; ox += 6) px2(ctx, x + ox, y + TILE_SIZE - 4, 4, 2, edgeColor);
        }
        if (isNatural(lf)) {
          px2(ctx, x, y, 2, TILE_SIZE, trimDark);
          for (let oy = 2; oy < TILE_SIZE - 2; oy += 6) px2(ctx, x + 2, y + oy, 2, 4, edgeColor);
        }
        if (isNatural(rt)) {
          px2(ctx, x + TILE_SIZE - 2, y, 2, TILE_SIZE, trimDark);
          for (let oy = 4; oy < TILE_SIZE - 2; oy += 6) px2(ctx, x + TILE_SIZE - 4, y + oy, 2, 4, edgeColor);
        }
        // Notched 4x4 outer pixel corners
        if (isNatural(up) && isNatural(lf)) px2(ctx, x, y, 6, 6, edgeColor);
        if (isNatural(up) && isNatural(rt)) px2(ctx, x + TILE_SIZE - 6, y, 6, 6, edgeColor);
        if (isNatural(dn) && isNatural(lf)) px2(ctx, x, y + TILE_SIZE - 6, 6, 6, edgeColor);
        if (isNatural(dn) && isNatural(rt)) px2(ctx, x + TILE_SIZE - 6, y + TILE_SIZE - 6, 6, 6, edgeColor);
      }

      // 2D. Crisp Pixel Bridge Railings (both East-West and North-South bridges!)
      if (tile === 'bridge') {
        if (isLiquidOrVoid(up)) {
          px2(ctx, x, y, TILE_SIZE, 6, '#3b1d0a');
          px2(ctx, x, y + 2, TILE_SIZE, 2, '#b47440');
          px2(ctx, x + 12, y, 6, 6, '#78350f');
          px2(ctx, x + 14, y, 2, 4, '#fde047');
        }
        if (isLiquidOrVoid(dn)) {
          px2(ctx, x, y + TILE_SIZE - 6, TILE_SIZE, 6, '#3b1d0a');
          px2(ctx, x, y + TILE_SIZE - 4, TILE_SIZE, 2, '#b47440');
          px2(ctx, x + 12, y + TILE_SIZE - 6, 6, 6, '#78350f');
          px2(ctx, x + 14, y + TILE_SIZE - 4, 2, 4, '#fde047');
        }
        if (isLiquidOrVoid(lf)) {
          px2(ctx, x, y, 6, TILE_SIZE, '#3b1d0a');
          px2(ctx, x + 2, y, 2, TILE_SIZE, '#b47440');
          px2(ctx, x, y + 12, 6, 6, '#78350f');
          px2(ctx, x + 2, y + 14, 2, 2, '#fde047');
        }
        if (isLiquidOrVoid(rt)) {
          px2(ctx, x + TILE_SIZE - 6, y, 6, TILE_SIZE, '#3b1d0a');
          px2(ctx, x + TILE_SIZE - 4, y, 2, TILE_SIZE, '#b47440');
          px2(ctx, x + TILE_SIZE - 6, y + 12, 6, 6, '#78350f');
          px2(ctx, x + TILE_SIZE - 4, y + 14, 2, 2, '#fde047');
        }
      }

      // 2E. Crisp 2px pixel shadow ledge below stone_curb walls
      if (tile === 'stone_curb' && dn && dn !== 'stone_curb') {
        px2(ctx, x, y + TILE_SIZE, TILE_SIZE, 4, 'rgba(9, 13, 22, 0.34)');
      }
    }
  }

  staticMapCache.set(mapId, canvas);
  return canvas;
}

export function renderMapGround(
  ctx: CanvasRenderingContext2D,
  mapId: MapId,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  timeMs: number
): void {
  ctx.imageSmoothingEnabled = false;
  const staticCanvas = getStaticMapCanvas(mapId);
  const sx = Math.max(0, Math.floor(camX));
  const sy = Math.max(0, Math.floor(camY));
  const sw = Math.min(staticCanvas.width - sx, Math.ceil(viewW) + 2);
  const sh = Math.min(staticCanvas.height - sy, Math.ceil(viewH) + 2);
  if (sw > 0 && sh > 0) {
    ctx.drawImage(staticCanvas, sx, sy, sw, sh, sx - camX, sy - camY, sw, sh);
  }

  // Animated 2px-quantized pixel water ripples, ice glints, lava bubbles & stepped sea-of-clouds
  const grid = getMapTiles(mapId);
  const minTx = Math.max(0, Math.floor(camX / TILE_SIZE));
  const maxTx = Math.min(MAP_COLS - 1, Math.ceil((camX + viewW) / TILE_SIZE));
  const minTy = Math.max(0, Math.floor(camY / TILE_SIZE));
  const maxTy = Math.min(MAP_ROWS - 1, Math.ceil((camY + viewH) / TILE_SIZE));
  const animStep = Math.floor(timeMs / 220);

  for (let ty = minTy; ty <= maxTy; ty++) {
    for (let tx = minTx; tx <= maxTx; tx++) {
      const tile = grid[ty][tx];
      const baseX = (tx * TILE_SIZE - camX) | 0;
      const baseY = (ty * TILE_SIZE - camY) | 0;

      if (tile === 'water') {
        const phase = (animStep + tx * 3 + ty * 5) % 6;
        if (phase < 2) {
          ctx.fillStyle = mapId === 'hac_vu_trach' || mapId === 'van_hon_uyen' ? 'rgba(134, 239, 172, 0.32)' : 'rgba(186, 234, 252, 0.44)';
          const shift = phase * 4;
          ctx.fillRect(baseX + 6 + shift, baseY + 14, 12, 2);
          ctx.fillRect(baseX + 10 + shift, baseY + 16, 6, 2);
        }
      } else if (tile === 'ice_lake') {
        if (((animStep + tx * 7 + ty * 11) % 14) === 0) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(baseX + 14, baseY + 12, 2, 6);
          ctx.fillRect(baseX + 12, baseY + 14, 6, 2);
        }
      } else if (tile === 'lava') {
        const phase = (animStep + tx * 5 + ty * 3) % 5;
        if (phase < 2) {
          ctx.fillStyle = phase === 0 ? '#fde047' : '#fb923c';
          ctx.fillRect(baseX + 8 + phase * 4, baseY + 12, 10, 4);
          ctx.fillRect(baseX + 10 + phase * 4, baseY + 10, 6, 2);
        }
      } else if (tile === 'cloud_void') {
        if ((tx * 7 + ty * 11) % 7 === 0) {
          const drift = ((Math.floor(timeMs / 90) + tx * 12) % 32) * 2 - 32;
          ctx.fillStyle = 'rgba(224, 242, 254, 0.28)';
          ctx.fillRect(baseX + drift, baseY + 12, 36, 10);
          ctx.fillRect(baseX + drift + 6, baseY + 8, 24, 4);
          ctx.fillRect(baseX + drift + 12, baseY + 6, 12, 2);
        }
      }
    }
  }

  // Soaring Côn Bằng Leviathan & 12-frame Azure Dragon in sky/lake zones (nearest-neighbor pixel blit)
  if (mapId === 'phu_khong_tien_dao' || mapId === 'thien_mon' || mapId === 'huyen_thien_thanh' || mapId === 'vong_nguyet_ho') {
    const kunPeng = getSheetImage('prop_kunpeng');
    if (kunPeng && (mapId === 'phu_khong_tien_dao' || mapId === 'thien_mon')) {
      const worldW = MAP_COLS * TILE_SIZE;
      const kpX = Math.round(((timeMs * 0.032) % (worldW + 360)) - 180 - camX);
      const kpY = Math.round(11 * TILE_SIZE + Math.sin(timeMs * 0.0014) * 26 - camY);
      if (kpX > -220 && kpX < viewW + 220 && kpY > -200 && kpY < viewH + 200) {
        ctx.save();
        ctx.globalAlpha = 0.76;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(kunPeng, 0, 0, 173, 150, kpX, kpY, 173, 150);
        ctx.restore();
      }
    }
    const thuyKinh = getSheetImage('thuyKinh3d');
    if (thuyKinh) {
      const dragonFrames: ReadonlyArray<[number, number, number, number]> = [
        [3, 3, 98, 101], [105, 3, 102, 100], [211, 3, 102, 100], [317, 3, 100, 99],
        [421, 3, 98, 97], [523, 3, 96, 96], [623, 3, 92, 95], [719, 3, 89, 97],
        [812, 3, 87, 99], [903, 3, 86, 99], [3, 108, 88, 100], [95, 108, 92, 101],
      ];
      const worldW = MAP_COLS * TILE_SIZE;
      const drX = Math.round(worldW - ((timeMs * 0.042) % (worldW + 320)) + 160 - camX);
      const drY = Math.round((mapId === 'vong_nguyet_ho' ? 14 : 20) * TILE_SIZE + Math.cos(timeMs * 0.0018) * 24 - camY);
      if (drX > -160 && drX < viewW + 160 && drY > -160 && drY < viewH + 160) {
        const df = dragonFrames[Math.floor(timeMs / 95) % dragonFrames.length];
        ctx.save();
        ctx.globalAlpha = mapId === 'vong_nguyet_ho' ? 0.58 : 0.82;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(thuyKinh, df[0], df[1], df[2], df[3], drX, drY, 116, 116);
        ctx.restore();
      }
    }
  }
}

function drawSteppedPixelHalo(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  rgb: string,
  peakAlpha: number
): void {
  const x = cx & ~1;
  const y = cy & ~1;
  const r1 = (radius * 0.34) & ~1;
  const r2 = (radius * 0.64) & ~1;
  const r3 = radius & ~1;

  // Outer stepped octagonal pixel glow
  ctx.fillStyle = `rgba(${rgb}, ${(peakAlpha * 0.22).toFixed(3)})`;
  ctx.fillRect(x - r3, y - (r3 >> 1), r3 * 2, r3);
  ctx.fillRect(x - (r3 >> 1), y - r3, r3, r3 * 2);
  ctx.fillRect(x - Math.floor(r3 * 0.75), y - Math.floor(r3 * 0.75), Math.floor(r3 * 1.5), Math.floor(r3 * 1.5));

  // Mid pixel tier
  ctx.fillStyle = `rgba(${rgb}, ${(peakAlpha * 0.42).toFixed(3)})`;
  ctx.fillRect(x - r2, y - Math.floor(r2 * 0.6), r2 * 2, Math.floor(r2 * 1.2));
  ctx.fillRect(x - Math.floor(r2 * 0.6), y - r2, Math.floor(r2 * 1.2), r2 * 2);

  // Inner bright pixel core
  ctx.fillStyle = `rgba(${rgb}, ${(peakAlpha * 0.75).toFixed(3)})`;
  ctx.fillRect(x - r1, y - r1, r1 * 2, r1 * 2);
}

export function renderLightingAndWeather(
  ctx: CanvasRenderingContext2D,
  mapId: MapId,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  worldTimeMs: number,
  timeMs: number,
  weatherEnabled: boolean
): void {
  const def = MAP_DEFS[mapId];
  const dayCycleMs = 12 * 60 * 1000;
  const hour = ((worldTimeMs % dayCycleMs) / dayCycleMs) * 24;
  let nightFactor = 0;
  if (hour < 5) nightFactor = 0.85;
  else if (hour < 7) nightFactor = 0.85 * (1 - (hour - 5) / 2);
  else if (hour > 20) nightFactor = 0.85;
  else if (hour > 17.5) nightFactor = 0.85 * ((hour - 17.5) / 2.5);

  if (nightFactor > 0.05) {
    ctx.fillStyle = `rgba(11, 18, 42, ${(0.22 * nightFactor).toFixed(3)})`;
    ctx.fillRect(0, 0, viewW, viewH);
  } else if (def.ambientDay !== 'rgba(255,250,235,0)') {
    ctx.fillStyle = def.ambientDay;
    ctx.fillRect(0, 0, viewW, viewH);
  }

  // Stepped 16-bit Pixel Lantern & Pillar Glow Halos (zero blurry smooth gradients!)
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const glowBoost = 0.34 + nightFactor * 0.56;
  const flicker = Math.floor(timeMs / 180) % 2 === 0 ? 4 : 0;
  for (const prop of def.props) {
    const px = Math.round(prop.tx * TILE_SIZE + TILE_SIZE * 0.5 - camX);
    const py = Math.round(prop.ty * TILE_SIZE + TILE_SIZE * 0.5 - camY);
    if (px < -140 || py < -140 || px > viewW + 140 || py > viewH + 140) continue;

    if (prop.kind === 'red_lantern') {
      drawSteppedPixelHalo(ctx, px + 10, py - 48, 52 + flicker, '255, 148, 48', 0.36 * glowBoost);
    } else if (prop.kind === 'stone_lantern') {
      drawSteppedPixelHalo(ctx, px, py - 34, 44 + flicker, '254, 215, 102', 0.32 * glowBoost);
    } else if (prop.kind === 'dragon_pillar' || prop.kind === 'lotus_lantern' || prop.kind === 'crystal_ore') {
      const gy = prop.kind === 'dragon_pillar' ? py - 78 : py - 12;
      drawSteppedPixelHalo(ctx, px, gy, 42, '56, 226, 255', 0.28 * glowBoost);
    } else if (prop.kind === 'blood_pillar') {
      drawSteppedPixelHalo(ctx, px, py - 72, 48 + flicker, '239, 68, 68', 0.32);
    }
  }
  ctx.restore();

  if (!weatherEnabled) return;

  // Crisp 16-bit Pixel Rain Streaks + Ground Pixel Puddle Splashes
  if (def.weatherKind === 'rain') {
    ctx.save();
    const rainColor = mapId === 'huyet_vu_quan' ? 'rgba(252, 165, 165, 0.45)' : 'rgba(196, 238, 255, 0.5)';
    ctx.fillStyle = rainColor;
    for (let i = 0; i < 68; i++) {
      const rx = (((i * 197 + timeMs * 0.28) % (viewW + 120)) - 60) & ~1;
      const ry = (((i * 131 + timeMs * 0.62) % (viewH + 100)) - 50) & ~1;
      // Stepped pixel diagonal rain streak (3 stair-stepped 2px segments)
      ctx.fillRect(rx, ry, 2, 6);
      ctx.fillRect(rx - 2, ry + 6, 2, 6);
      ctx.fillRect(rx - 4, ry + 12, 2, 6);
    }
    // Animated 2-frame pixel raindrop splashes on ground
    const splashTick = Math.floor(timeMs / 110);
    for (let s = 0; s < 18; s++) {
      const phase = (splashTick + s * 3) % 6;
      if (phase > 1) continue;
      const sx = ((s * 241 + Math.floor((splashTick + s * 3) / 6) * 97) % viewW) & ~1;
      const sy = ((s * 167 + Math.floor((splashTick + s * 3) / 6) * 61) % viewH) & ~1;
      if (phase === 0) {
        ctx.fillRect(sx, sy, 4, 2);
      } else {
        ctx.fillRect(sx - 4, sy, 2, 2);
        ctx.fillRect(sx + 4, sy, 2, 2);
        ctx.fillRect(sx - 2, sy - 2, 6, 2);
      }
    }
    ctx.restore();
  }

  // Sparkling 4-point pixel spirit motes + biome pixel particles
  ctx.save();
  for (let i = 0; i < 36; i++) {
    const mx = Math.round((i * 173 + timeMs * 0.022 * ((i % 3) + 1)) % viewW) & ~1;
    const my = Math.round(((i * 119 - timeMs * 0.016 * ((i % 2) + 1)) % viewH + viewH) % viewH) & ~1;
    const alpha = 0.28 + Math.abs(Math.sin(timeMs * 0.0032 + i)) * 0.68;
    ctx.fillStyle =
      mapId === 'huyet_vu_quan'
        ? `rgba(248, 113, 113, ${alpha})`
        : mapId === 'phu_khong_tien_dao'
          ? `rgba(216, 180, 254, ${alpha})`
          : nightFactor > 0.4 && i % 2 === 0
            ? `rgba(253, 224, 71, ${alpha})`
            : `rgba(220, 252, 231, ${alpha})`;
    ctx.fillRect(mx, my, 2, 2);
    if (i % 3 === 0) {
      ctx.fillRect(mx - 2, my, 6, 2);
      ctx.fillRect(mx, my - 2, 2, 6);
    }
  }

  if (mapId === 'thanh_van_thanh' || mapId === 'vong_nguyet_ho' || mapId === 'lac_ha_thon') {
    for (let i = 0; i < 18; i++) {
      const px = Math.round(((i * 211 + timeMs * 0.032 + Math.sin(timeMs * 0.002 + i) * 26) % (viewW + 40)) - 20) & ~1;
      const py = Math.round(((i * 137 + timeMs * 0.024) % (viewH + 40)) - 20) & ~1;
      const flutter = Math.sin(timeMs * 0.006 + i * 1.7);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(249, 168, 212, 0.82)' : 'rgba(252, 231, 243, 0.78)';
      ctx.fillRect(px, py, flutter > 0 ? 4 : 2, flutter > 0 ? 2 : 4);
      ctx.fillStyle = 'rgba(244, 114, 182, 0.75)';
      ctx.fillRect(px + 2, py, 2, 2);
    }
  } else if (mapId === 'han_bang_nguyen') {
    for (let i = 0; i < 42; i++) {
      const sx = Math.round(((i * 163 + timeMs * 0.024 + Math.sin(timeMs * 0.002 + i) * 22) % (viewW + 40)) - 20) & ~1;
      const sy = Math.round(((i * 97 + timeMs * 0.048 * (1 + (i % 2) * 0.4)) % (viewH + 40)) - 20) & ~1;
      ctx.fillStyle = 'rgba(240, 249, 255, 0.88)';
      ctx.fillRect(sx, sy, i % 3 === 0 ? 4 : 2, i % 3 === 0 ? 4 : 2);
    }
  } else if (mapId === 'liet_duong_sa_mac') {
    for (let i = 0; i < 24; i++) {
      const sx = Math.round(((i * 181 + timeMs * 0.09) % (viewW + 60)) - 30) & ~1;
      const sy = Math.round(((i * 109 + Math.sin(timeMs * 0.003 + i) * 14) % viewH + viewH) % viewH) & ~1;
      ctx.fillStyle = 'rgba(253, 224, 71, 0.36)';
      ctx.fillRect(sx, sy, 12, 2);
    }
  } else if (mapId === 'hac_vu_trach' || mapId === 'van_hon_uyen') {
    for (let i = 0; i < 22; i++) {
      const sx = Math.round((i * 193 + Math.sin(timeMs * 0.002 + i) * 30) % viewW) & ~1;
      const sy = Math.round(((i * 127 - timeMs * 0.022) % viewH + viewH) % viewH) & ~1;
      ctx.fillStyle = 'rgba(192, 132, 252, 0.45)';
      ctx.fillRect(sx, sy, 4, 4);
    }
  } else if (mapId === 'dia_hoa_ma_uyen') {
    for (let i = 0; i < 28; i++) {
      const sx = Math.round((i * 151 + Math.sin(timeMs * 0.004 + i) * 18) % viewW) & ~1;
      const sy = Math.round(((i * 113 - timeMs * 0.045) % viewH + viewH) % viewH) & ~1;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(249, 115, 22, 0.88)' : 'rgba(253, 224, 71, 0.84)';
      ctx.fillRect(sx, sy, 2, 2);
    }
  }
  ctx.restore();
}

// ============================================================================
// CRISP 16-BIT PIXEL MINIMAP & ZONE BASE RENDERER (ZERO BLUR, 100% INTEGER PIXELS)
// ============================================================================
const BUILDING_PROP_KINDS = new Set<MapProp['kind']>([
  'pagoda',
  'sect_main_hall',
  'sect_side_hall',
  'cave_abode',
  'blacksmith_forge',
  'alchemy_pavilion',
  'merchant_house',
  'watchtower',
  'village_cottage',
  'rift_pagoda',
  'desert_oasis_shop',
  'desert_ruin_arch',
  'fortress_gate',
  'immortal_arch',
  'market_stall',
  'tea_lounge',
  'wine_counter',
  'moba_nexus_blue',
  'moba_nexus_red',
  'moba_tower_blue',
  'moba_tower_red',
]);

const TREE_PROP_KINDS = new Set<MapProp['kind']>([
  'pine_tree',
  'peach_tree',
  'willow_tree',
  'bamboo',
  'moba_brush',
]);

export function getPixelZoneBaseCanvas(mapId: MapId, scalePerTile = 2): HTMLCanvasElement {
  if (scalePerTile === 2) {
    const hit = pixelMinimapCache.get(mapId);
    if (hit) return hit;
  }

  const s = Math.max(1, Math.floor(scalePerTile));
  const c = document.createElement('canvas');
  c.width = MAP_COLS * s;
  c.height = MAP_ROWS * s;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const grid = getMapTiles(mapId);
  for (let ty = 0; ty < MAP_ROWS; ty++) {
    for (let tx = 0; tx < MAP_COLS; tx++) {
      const tile = grid[ty][tx];
      let [c1, c2, border] = PIXEL_TILE_PALETTE[tile] ?? PIXEL_TILE_PALETTE.grass;
      if (tile === 'water' && (mapId === 'hac_vu_trach' || mapId === 'van_hon_uyen')) {
        c1 = '#174e4f';
        c2 = '#113c3d';
      }
      ctx.fillStyle = ((tx + ty) & 1) === 0 ? c1 : tile === 'grass_flower' && ((tx * 7 + ty * 13) & 3) !== 0 ? '#3a7d44' : c2;
      ctx.fillRect(tx * s, ty * s, s, s);

      // 1px dark pixel shoreline / cliff outline for unmistakable retro RPG map readability
      if (isLiquidOrVoid(tile)) {
        const up = grid[ty - 1]?.[tx];
        const lf = grid[ty]?.[tx - 1];
        const dn = grid[ty + 1]?.[tx];
        const rt = grid[ty]?.[tx + 1];
        ctx.fillStyle = border;
        if (isLand(up)) ctx.fillRect(tx * s, ty * s, s, 1);
        if (isLand(dn)) ctx.fillRect(tx * s, ty * s + s - 1, s, 1);
        if (isLand(lf)) ctx.fillRect(tx * s, ty * s, 1, s);
        if (isLand(rt)) ctx.fillRect(tx * s + s - 1, ty * s, 1, s);
      }
    }
  }

  // Stamp pixel trees & architectural roof footprints onto the pixel zone map!
  const def = MAP_DEFS[mapId];
  for (const prop of def.props) {
    const px = prop.tx * s;
    const py = prop.ty * s;
    if (TREE_PROP_KINDS.has(prop.kind)) {
      const treeCol =
        prop.kind === 'peach_tree'
          ? '#f472b6'
          : mapId === 'han_bang_nguyen'
            ? '#93c5fd'
            : '#166534';
      ctx.fillStyle = '#052e16';
      ctx.fillRect(px - s, py - s, s * 2, s * 2);
      ctx.fillStyle = treeCol;
      ctx.fillRect(px - s + 1, py - s, Math.max(1, s * 2 - 2), Math.max(1, s * 2 - 1));
    } else if (BUILDING_PROP_KINDS.has(prop.kind)) {
      const bw = Math.max(2, (prop.wTiles ?? 3)) * s;
      const bh = Math.max(2, (prop.hTiles ?? 2)) * s;
      const bx = Math.round(px - bw / 2);
      const by = Math.round(py - bh / 2);
      const roofMain =
        prop.kind === 'moba_nexus_blue' || prop.kind === 'moba_tower_blue'
          ? '#38bdf8'
          : prop.kind === 'moba_nexus_red' || prop.kind === 'moba_tower_red'
            ? '#ef4444'
            : prop.kind === 'sect_main_hall' || prop.kind === 'pagoda'
              ? '#d97706'
              : prop.kind === 'rift_pagoda'
                ? '#7e22ce'
                : '#92400e';
      const roofRidge =
        prop.kind === 'sect_main_hall' || prop.kind === 'pagoda' ? '#fde047' : '#eab308';
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      ctx.fillStyle = roofMain;
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = roofRidge;
      ctx.fillRect(bx + 1, by + Math.floor(bh / 2) - 1, Math.max(1, bw - 2), Math.max(1, Math.floor(s * 0.7)));
    } else if (prop.kind === 'pier' || prop.kind === 'boat' || prop.kind === 'treasure_sampan') {
      ctx.fillStyle = '#b45309';
      ctx.fillRect(px - s, py - 1, s * 2, Math.max(2, s));
    }
  }

  if (scalePerTile === 2) {
    pixelMinimapCache.set(mapId, c);
  }
  return c;
}

function drawPixelBresenhamDots(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  dotSize: number,
  color: string
): void {
  let cx = Math.round(x0);
  let cy = Math.round(y0);
  const tx = Math.round(x1);
  const ty = Math.round(y1);
  const dx = Math.abs(tx - cx);
  const dy = Math.abs(ty - cy);
  const sx = cx < tx ? 1 : -1;
  const sy = cy < ty ? 1 : -1;
  let err = dx - dy;
  let step = 0;
  ctx.fillStyle = color;
  while (step < 400) {
    if (step % (dotSize * 2) === 0) {
      ctx.fillRect(cx - (dotSize >> 1), cy - (dotSize >> 1), dotSize, dotSize);
    }
    if (cx === tx && cy === ty) break;
    const e2 = err * 2;
    if (e2 > -dy) {
      err -= dy;
      cx += sx;
    }
    if (e2 < dx) {
      err += dx;
      cy += sy;
    }
    step++;
  }
}

export function drawPixelPlayerArrow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  dir: Direction
): void {
  const x = Math.round(cx);
  const y = Math.round(cy);
  ctx.fillStyle = '#090d16';
  ctx.fillRect(x - 3, y - 3, 7, 7);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x - 2, y - 2, 5, 5);
  ctx.fillStyle = '#fde047';
  if (dir === 'up') {
    ctx.fillRect(x - 1, y - 4, 3, 2);
    ctx.fillRect(x, y - 5, 1, 1);
  } else if (dir === 'down') {
    ctx.fillRect(x - 1, y + 3, 3, 2);
    ctx.fillRect(x, y + 5, 1, 1);
  } else if (dir === 'left') {
    ctx.fillRect(x - 4, y - 1, 2, 3);
    ctx.fillRect(x - 5, y, 1, 1);
  } else {
    ctx.fillRect(x + 3, y - 1, 2, 3);
    ctx.fillRect(x + 5, y, 1, 1);
  }
}

export function getMinimapViewport(
  self: PlayerSnapshot | null,
  zoom: 1 | 2
): { vx: number; vy: number; vw: number; vh: number } {
  const baseW = MAP_COLS * 2; // 168
  const baseH = MAP_ROWS * 2; // 120
  if (zoom === 1 || !self) {
    return { vx: 0, vy: 0, vw: baseW, vh: baseH };
  }
  // 2x crisp pixel radar viewport (84x60 slice of the 168x120 base -> every tile is ~2.7px!)
  const vw = 84;
  const vh = 60;
  const cx = (self.x / (MAP_COLS * TILE_SIZE)) * baseW;
  const cy = (self.y / (MAP_ROWS * TILE_SIZE)) * baseH;
  const vx = Math.max(0, Math.min(baseW - vw, Math.round(cx - vw / 2)));
  const vy = Math.max(0, Math.min(baseH - vh, Math.round(cy - vh / 2)));
  return { vx, vy, vw, vh };
}

export function minimapUvToWorld(
  self: PlayerSnapshot | null,
  u: number,
  v: number,
  zoom: 1 | 2
): { worldX: number; worldY: number } {
  const baseW = MAP_COLS * 2;
  const baseH = MAP_ROWS * 2;
  const vp = getMinimapViewport(self, zoom);
  const bx = vp.vx + u * vp.vw;
  const by = vp.vy + v * vp.vh;
  return {
    worldX: (bx / baseW) * MAP_COLS * TILE_SIZE,
    worldY: (by / baseH) * MAP_ROWS * TILE_SIZE,
  };
}

export function renderMinimap(
  canvas: HTMLCanvasElement,
  mapId: MapId,
  self: PlayerSnapshot | null,
  players: PlayerSnapshot[],
  mobs: MobSnapshot[],
  autoWalkTarget?: { x: number; y: number } | null,
  zoom: 1 | 2 = 2
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#09101d';
  ctx.fillRect(0, 0, w, h);

  const base = getPixelZoneBaseCanvas(mapId, 2); // 168x120 exact 2x2 pixel per tile!
  const vp = getMinimapViewport(self, zoom);
  ctx.drawImage(base, vp.vx, vp.vy, vp.vw, vp.vh, 0, 0, w, h);

  const worldToMiniX = (wx: number) => Math.round((((wx / (MAP_COLS * TILE_SIZE)) * base.width - vp.vx) / vp.vw) * w);
  const worldToMiniY = (wy: number) => Math.round((((wy / (MAP_ROWS * TILE_SIZE)) * base.height - vp.vy) / vp.vh) * h);
  const inView = (mx: number, my: number) => mx >= -4 && my >= -4 && mx <= w + 4 && my <= h + 4;
  const blink = Math.floor(Date.now() / 360) % 2 === 0;

  // Pixel Portals, Ores & Steles
  for (const prop of MAP_DEFS[mapId].props) {
    const px = worldToMiniX((prop.tx + 0.5) * TILE_SIZE);
    const py = worldToMiniY((prop.ty + 0.5) * TILE_SIZE);
    if (!inView(px, py)) continue;
    if (prop.kind === 'bagua_portal') {
      ctx.fillStyle = '#1e1b4b';
      ctx.fillRect(px - 3, py - 3, 7, 7);
      ctx.fillStyle = blink ? '#e879f9' : '#c084fc';
      ctx.fillRect(px - 2, py - 1, 5, 3);
      ctx.fillRect(px - 1, py - 2, 3, 5);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(px, py, 1, 1);
    } else if (prop.kind === 'crystal_ore') {
      ctx.fillStyle = '#082f49';
      ctx.fillRect(px - 2, py - 2, 5, 5);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(px - 1, py - 1, 3, 3);
    }
  }

  // Pixel NPC squares (gold with 1px dark pixel border)
  for (const npc of MAP_DEFS[mapId].npcs) {
    const nx = worldToMiniX((npc.tx + 0.5) * TILE_SIZE);
    const ny = worldToMiniY((npc.ty + 0.5) * TILE_SIZE);
    if (!inView(nx, ny)) continue;
    ctx.fillStyle = '#111827';
    ctx.fillRect(nx - 2, ny - 2, 5, 5);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(nx - 1, ny - 1, 3, 3);
  }

  // Pixel Mobs & Boss Crown Markers
  for (const m of mobs) {
    if (m.dead) continue;
    const mx = worldToMiniX(m.x);
    const my = worldToMiniY(m.y);
    if (!inView(mx, my)) continue;
    if (m.isBoss) {
      ctx.fillStyle = '#111827';
      ctx.fillRect(mx - 4, my - 4, 9, 9);
      ctx.fillStyle = blink ? '#fde047' : '#ef4444';
      ctx.fillRect(mx - 3, my - 2, 7, 5);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(mx - 3, my - 4, 1, 2);
      ctx.fillRect(mx, my - 4, 1, 2);
      ctx.fillRect(mx + 3, my - 4, 1, 2);
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(mx - 1, my - 1, 3, 3);
    } else {
      ctx.fillStyle = '#111827';
      ctx.fillRect(mx - 2, my - 2, 4, 4);
      ctx.fillStyle = m.isDummy ? '#e2e8f0' : '#ef4444';
      ctx.fillRect(mx - 1, my - 1, 2, 2);
    }
  }

  // Other cultivators
  for (const p of players) {
    if (self && p.id === self.id) continue;
    const px = worldToMiniX(p.x);
    const py = worldToMiniY(p.y);
    if (!inView(px, py)) continue;
    ctx.fillStyle = '#082f49';
    ctx.fillRect(px - 2, py - 2, 5, 5);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(px - 1, py - 1, 3, 3);
  }

  // Stepped Bresenham pixel path & pixel bracket destination reticle
  if (self && autoWalkTarget) {
    const sx0 = worldToMiniX(self.x);
    const sy0 = worldToMiniY(self.y);
    const ax = worldToMiniX(autoWalkTarget.x);
    const ay = worldToMiniY(autoWalkTarget.y);
    drawPixelBresenhamDots(ctx, sx0, sy0, ax, ay, 2, '#38bdf8');
    if (inView(ax, ay)) {
      ctx.fillStyle = '#fde047';
      ctx.fillRect(ax - 3, ay - 3, 2, 2);
      ctx.fillRect(ax + 2, ay - 3, 2, 2);
      ctx.fillRect(ax - 3, ay + 2, 2, 2);
      ctx.fillRect(ax + 2, ay + 2, 2, 2);
    }
  }

  // Crisp directional pixel player cursor
  if (self) {
    drawPixelPlayerArrow(ctx, worldToMiniX(self.x), worldToMiniY(self.y), self.dir);
  }
}
