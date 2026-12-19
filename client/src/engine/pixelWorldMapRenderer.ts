import type { MapId, MobSnapshot, PlayerSnapshot } from '../../../shared/types.js';
import { MAP_COLS, MAP_DEFS, MAP_ROWS, TILE_SIZE, WORLD_MAP_PINS } from '../../../shared/maps.js';
import { drawPixelPlayerArrow, getPixelZoneBaseCanvas } from './mapRenderer.js';

// ============================================================================
// 16-BIT PIXEL ART OVERWORLD (HẠ GIỚI & THƯỢNG GIỚI) + TACTICAL PIXEL ZONE MAP
// Native integer pixel resolution: 320x180 (overworld) & 336x240 (4px/tile zone)
// Zero anti-aliasing, zero smooth gradients — 100% paletted retro pixel art!
// ============================================================================

const OVERWORLD_W = 320;
const OVERWORLD_H = 180;

let cachedLowerStatic: HTMLCanvasElement | null = null;
let cachedUpperStatic: HTMLCanvasElement | null = null;
const zoneThumbCache = new Map<MapId, string>();

function hashPix(x: number, y: number, seed = 17): number {
  let n = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

function valueNoise(x: number, y: number, scale: number, seed: number): number {
  const gx = Math.floor(x / scale);
  const gy = Math.floor(y / scale);
  const fx = (x / scale) - gx;
  const fy = (y / scale) - gy;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const n00 = hashPix(gx, gy, seed);
  const n10 = hashPix(gx + 1, gy, seed);
  const n01 = hashPix(gx, gy + 1, seed);
  const n11 = hashPix(gx + 1, gy + 1, seed);
  const nx0 = n00 * (1 - u) + n10 * u;
  const nx1 = n01 * (1 - u) + n11 * u;
  return nx0 * (1 - v) + nx1 * v;
}

function fbm(x: number, y: number, seed: number): number {
  return (
    valueNoise(x, y, 26, seed) * 0.55 +
    valueNoise(x, y, 13, seed + 31) * 0.3 +
    valueNoise(x, y, 6, seed + 71) * 0.15
  );
}

function pRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(x | 0, y | 0, Math.max(1, w | 0), Math.max(1, h | 0));
}

function drawPixelLineDots(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  colorMain: string,
  colorShadow: string
): void {
  let cx = x0 | 0;
  let cy = y0 | 0;
  const tx = x1 | 0;
  const ty = y1 | 0;
  const dx = Math.abs(tx - cx);
  const dy = Math.abs(ty - cy);
  const sx = cx < tx ? 1 : -1;
  const sy = cy < ty ? 1 : -1;
  let err = dx - dy;
  let step = 0;
  while (step < 600) {
    if (step % 3 === 0) {
      pRect(ctx, cx, cy + 1, 2, 1, colorShadow);
      pRect(ctx, cx, cy, 2, 1, colorMain);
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

// Crisp 16-bit pixel mini-sprites stamped directly onto the 320x180 overworld
function drawPixelMountainPeak(
  ctx: CanvasRenderingContext2D,
  cx: number,
  by: number,
  h: number,
  kind: 'snow' | 'rock' | 'volcano' | 'obsidian'
): void {
  for (let row = 0; row < h; row++) {
    const halfW = row + 1;
    const y = by - h + row;
    // 1px dark outline
    pRect(ctx, cx - halfW - 1, y, 1, 1, '#0f172a');
    pRect(ctx, cx + halfW, y, 1, 1, '#0f172a');
    // Left lit slope & right shaded slope
    let leftCol = '#64748b';
    let rightCol = '#334155';
    if (kind === 'snow') {
      leftCol = row < h * 0.55 ? '#f8fafc' : '#94a3b8';
      rightCol = row < h * 0.5 ? '#bae6fd' : '#475569';
    } else if (kind === 'volcano') {
      leftCol = row < 3 ? '#f97316' : '#451a1a';
      rightCol = row < 3 ? '#dc2626' : '#290d0d';
    } else if (kind === 'obsidian') {
      leftCol = row < h * 0.4 ? '#a855f7' : '#3b1d5e';
      rightCol = '#1e1035';
    }
    pRect(ctx, cx - halfW, y, halfW, 1, leftCol);
    pRect(ctx, cx, y, halfW, 1, rightCol);
  }
  if (kind === 'volcano') {
    pRect(ctx, cx - 2, by - h, 4, 2, '#fde047');
    pRect(ctx, cx - 1, by - h + 2, 2, Math.max(2, h - 3), '#ef4444');
  }
}

function drawPixelPagodaCity(ctx: CanvasRenderingContext2D, cx: number, cy: number, grand = false): void {
  const x = cx | 0;
  const y = cy | 0;
  if (grand) {
    // Outer stone city walls & battlements
    pRect(ctx, x - 11, y - 5, 23, 12, '#1e293b');
    pRect(ctx, x - 10, y - 4, 21, 10, '#94a3b8');
    pRect(ctx, x - 9, y - 3, 19, 8, '#cbd5e1');
    // Golden 3-tier imperial palace roof
    pRect(ctx, x - 8, y - 4, 17, 3, '#b45309');
    pRect(ctx, x - 7, y - 5, 15, 2, '#f59e0b');
    pRect(ctx, x - 5, y - 8, 11, 3, '#d97706');
    pRect(ctx, x - 4, y - 9, 9, 2, '#fde047');
    pRect(ctx, x - 1, y - 11, 3, 2, '#fef08a');
    // Red palace pillars & gate
    pRect(ctx, x - 5, y - 1, 11, 5, '#991b1b');
    pRect(ctx, x - 2, y + 1, 5, 4, '#450a0a');
    // Corner watchtowers
    pRect(ctx, x - 11, y - 6, 3, 3, '#d97706');
    pRect(ctx, x + 9, y - 6, 3, 3, '#d97706');
  } else {
    pRect(ctx, x - 5, y - 2, 11, 6, '#1e293b');
    pRect(ctx, x - 4, y - 1, 9, 4, '#991b1b');
    pRect(ctx, x - 6, y - 4, 13, 2, '#d97706');
    pRect(ctx, x - 4, y - 6, 9, 2, '#fde047');
    pRect(ctx, x - 1, y - 8, 3, 2, '#fef08a');
  }
}

function drawPixelToriiGate(ctx: CanvasRenderingContext2D, cx: number, cy: number, color = '#fde047'): void {
  const x = cx | 0;
  const y = cy | 0;
  pRect(ctx, x - 6, y - 6, 13, 2, '#0f172a');
  pRect(ctx, x - 5, y - 5, 11, 2, color);
  pRect(ctx, x - 4, y - 3, 2, 7, color);
  pRect(ctx, x + 3, y - 3, 2, 7, color);
  pRect(ctx, x - 3, y - 2, 7, 1, '#f8fafc');
}

function drawPixelTreeCluster(ctx: CanvasRenderingContext2D, cx: number, cy: number, colorTop: string, colorDark: string): void {
  const x = cx | 0;
  const y = cy | 0;
  pRect(ctx, x - 1, y + 1, 2, 2, '#3e2723');
  pRect(ctx, x - 3, y - 2, 6, 3, colorDark);
  pRect(ctx, x - 2, y - 4, 4, 3, colorTop);
}

function drawPixelCloudBank(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, goldTint = false): void {
  const x = cx | 0;
  const y = cy | 0;
  pRect(ctx, x - (w >> 1), y + 2, w, 3, goldTint ? '#92400e' : '#64748b');
  pRect(ctx, x - (w >> 1) + 1, y, w - 2, 3, goldTint ? '#fde68a' : '#cbd5e1');
  pRect(ctx, x - (w >> 2), y - 2, w >> 1, 3, '#ffffff');
}

function drawPixelJunkBoat(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  const x = cx | 0;
  const y = cy | 0;
  pRect(ctx, x - 3, y, 7, 2, '#78350f');
  pRect(ctx, x - 2, y + 2, 5, 1, '#451a03');
  pRect(ctx, x, y - 4, 1, 4, '#451a03');
  pRect(ctx, x + 1, y - 4, 3, 3, '#fef3c7');
  pRect(ctx, x - 2, y - 3, 2, 2, '#fde68a');
}

function drawPixelCompassRose(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  pRect(ctx, cx - 9, cy - 9, 19, 19, 'rgba(9, 14, 24, 0.82)');
  pRect(ctx, cx - 8, cy - 8, 17, 1, '#c7984b');
  pRect(ctx, cx - 8, cy + 8, 17, 1, '#c7984b');
  pRect(ctx, cx - 8, cy - 8, 1, 17, '#c7984b');
  pRect(ctx, cx + 8, cy - 8, 1, 17, '#c7984b');
  // Cross needles
  pRect(ctx, cx, cy - 6, 1, 13, '#94a3b8');
  pRect(ctx, cx - 6, cy, 13, 1, '#94a3b8');
  // Red North tip & Gold center
  pRect(ctx, cx - 1, cy - 6, 3, 3, '#ef4444');
  pRect(ctx, cx, cy - 7, 1, 1, '#fde047');
  pRect(ctx, cx - 1, cy - 1, 3, 3, '#fde047');
}

function buildLowerContinentStatic(): HTMLCanvasElement {
  if (cachedLowerStatic) return cachedLowerStatic;
  const c = document.createElement('canvas');
  c.width = OVERWORLD_W;
  c.height = OVERWORLD_H;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  // 0 = deep ocean, 1 = mid sea, 2 = shallow shelf, 3+ = continent land
  const elev: number[][] = Array.from({ length: OVERWORLD_H }, () => new Array<number>(OVERWORLD_W).fill(0));

  for (let y = 0; y < OVERWORLD_H; y++) {
    for (let x = 0; x < OVERWORLD_W; x++) {
      const nx = x / OVERWORLD_W;
      const ny = y / OVERWORLD_H;
      const n = fbm(x, y, 101);

      // Main Hạ Giới continent body covering xPct 12..87%, yPct 14..87%
      const dx = (nx - 0.49) / 0.41;
      const dy = (ny - 0.53) / 0.40;
      let mask = 1.0 - Math.sqrt(dx * dx + dy * dy);
      // Carve SE harbor bay near Đông Hải Linh Cảng (75%, 78%) and NE sky-sea separation (72%..95%, 10%..36%)
      const baySE = Math.hypot((nx - 0.80) / 0.11, (ny - 0.84) / 0.10);
      if (baySE < 1) mask -= (1 - baySE) * 0.42;
      const seaNE = Math.hypot((nx - 0.84) / 0.18, (ny - 0.24) / 0.18);
      if (seaNE < 1) mask -= (1 - seaNE) * 0.55;
      // Add peninsula for Thanh Vân Hoàng Thành (82%, 64%)
      const penTV = Math.hypot((nx - 0.82) / 0.11, (ny - 0.64) / 0.11);
      if (penTV < 1) mask += (1 - penTV) * 0.36;
      // Add SW glacier peninsula for Băng Hà Cực Địa (14%, 81%)
      const penSW = Math.hypot((nx - 0.16) / 0.11, (ny - 0.79) / 0.11);
      if (penSW < 1) mask += (1 - penSW) * 0.34;

      const h = mask + (n - 0.5) * 0.32;
      if (h > 0.14) elev[y][x] = 3;
      else if (h > 0.07) elev[y][x] = 2;
      else if (h > -0.02) elev[y][x] = 1;
      else elev[y][x] = 0;
    }
  }

  // Carve winding pixel rivers & Vọng Nguyệt Trúc Hồ lake (43%, 77% -> 138, 139)
  for (let y = 12; y < OVERWORLD_H - 12; y++) {
    for (let x = 12; x < OVERWORLD_W - 12; x++) {
      // Crescent Lotus Lake at (138, 139)
      const dl = Math.hypot((x - 138) / 17, (y - 139) / 10);
      if (dl < 1.0 && dl > 0.28) elev[y][x] = 2;
      // Desert Oasis spring at (202, 144)
      if (Math.hypot(x - 196, y - 143) < 4.2) elev[y][x] = 2;
    }
  }
  // Winding river from NW mountains (72, 55) through center down to Vọng Nguyệt Hồ (138, 135) & SE coast
  for (let t = 0; t <= 160; t++) {
    const u = t / 160;
    const rx = Math.round(68 + u * 168 + Math.sin(u * 9) * 8);
    const ry = Math.round(50 + u * 92 + Math.cos(u * 7) * 6);
    for (let oy = -1; oy <= 1; oy++) {
      for (let ox = -1; ox <= 1; ox++) {
        if (elev[ry + oy]?.[rx + ox] === 3) elev[ry + oy][rx + ox] = 2;
      }
    }
  }

  // Pass 1: Paint paletted pixel ocean & multi-biome continent tiles
  for (let y = 0; y < OVERWORLD_H; y++) {
    for (let x = 0; x < OVERWORLD_W; x++) {
      const e = elev[y][x];
      const dither = (x + y) & 1;
      if (e === 0) {
        pRect(ctx, x, y, 1, 1, dither ? '#0b2545' : '#0d2b52');
        continue;
      }
      if (e === 1) {
        pRect(ctx, x, y, 1, 1, dither ? '#134074' : '#164b87');
        continue;
      }
      if (e === 2) {
        // Check if bordering land for 1px bright cyan coastal pixel foam!
        const nearLand =
          elev[y - 1]?.[x] === 3 ||
          elev[y + 1]?.[x] === 3 ||
          elev[y]?.[x - 1] === 3 ||
          elev[y]?.[x + 1] === 3;
        pRect(ctx, x, y, 1, 1, nearLand ? '#38bdf8' : dither ? '#1d6fa5' : '#227cb5');
        continue;
      }

      // Land pixel! Determine biome cleanly by region + noise perturbation
      const nx = x / OVERWORLD_W + (fbm(x, y, 211) - 0.5) * 0.08;
      const ny = y / OVERWORLD_H + (fbm(x, y, 307) - 0.5) * 0.08;

      let c1 = '#3a7d44';
      let c2 = '#2f6b39';

      if (nx < 0.30 && ny > 0.54) {
        // SW Hàn Băng Nguyên & Băng Hà Cực Địa (Snow & Glacier)
        c1 = '#e2e8f0';
        c2 = '#cbd5e1';
      } else if (ny < 0.34 && nx > 0.33 && nx < 0.63) {
        // North Địa Hỏa Ma Uyên & Thiên Ma Hỏa Đỉnh (Volcanic Obsidian Ash)
        c1 = '#3b1d2a';
        c2 = '#2a121d';
      } else if (nx > 0.50 && nx < 0.64 && ny >= 0.30 && ny < 0.46) {
        // Huyết Vụ Quan & Tiên Ma Chiến Trường (Crimson Wasteland)
        c1 = '#5c2129';
        c2 = '#47171f';
      } else if (nx >= 0.27 && nx < 0.47 && ny >= 0.32 && ny < 0.60) {
        // Hắc Vụ Trạch & Vạn Hồn Uyên (Dark Mire Swamp)
        c1 = '#25383c';
        c2 = '#1d2b36';
      } else if (nx >= 0.49 && nx < 0.72 && ny > 0.68) {
        // Liệt Dương Sa Mạc & Bạch Cốt Ma Vực (Golden Desert Dunes)
        c1 = '#d4a359';
        c2 = '#c28e42';
      } else if (nx >= 0.73 && ny >= 0.52 && ny <= 0.76) {
        // Thanh Vân Hoàng Thành Imperial Jade-Grass Plateau
        c1 = '#4d9458';
        c2 = '#3e7d48';
      } else if (nx >= 0.60 && ny < 0.56) {
        // Kinh Cức Lâm & Cổ Mộc Thâm Lâm (Deep Ancient Forest)
        c1 = '#276334';
        c2 = '#1e4f29';
      }

      // 1px dark pixel coastline outline on outer land perimeter
      const atCoast =
        elev[y - 1]?.[x] < 3 ||
        elev[y + 1]?.[x] < 3 ||
        elev[y]?.[x - 1] < 3 ||
        elev[y]?.[x + 1] < 3;
      if (atCoast) {
        // Southern cliff edge gets a 2px dark rock rim
        pRect(ctx, x, y, 1, 1, elev[y + 1]?.[x] < 3 ? '#1e293b' : '#2d4a32');
      } else {
        pRect(ctx, x, y, 1, 1, dither ? c1 : c2);
      }
    }
  }

  // Flowing pixel magma river from Địa Hỏa Ma Uyên (154, 38) to Huyết Vụ Quan (182, 63)
  for (let t = 0; t <= 42; t++) {
    const u = t / 42;
    const lx = Math.round(148 + u * 34 + Math.sin(u * 8) * 3);
    const ly = Math.round(36 + u * 26);
    pRect(ctx, lx, ly, 2, 2, t % 2 === 0 ? '#f97316' : '#fde047');
  }

  // NE Floating Sky-Realm Mini-Islands (Huyền Thiên Thành 246,54 | Thiên Môn 269,43 | Phù Không Tiên Đảo 282,29)
  const skyIsles: Array<[number, number, number, number]> = [
    [246, 54, 15, 7],
    [269, 43, 13, 6],
    [282, 29, 16, 7],
  ];
  for (const [ix, iy, rx, ry] of skyIsles) {
    for (let dy = -ry; dy <= ry + 4; dy++) {
      for (let dx = -rx; dx <= rx; dx++) {
        const d = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);
        if (dy <= ry && d <= 1.0) {
          pRect(ctx, ix + dx, iy + dy, 1, 1, ((dx + dy) & 1) === 0 ? '#5eead4' : '#34d399');
        } else if (dy > 0 && Math.abs(dx) <= rx * (1 - (dy - ry) * 0.22) && d <= 1.65) {
          pRect(ctx, ix + dx, iy + dy, 1, 1, dy > ry + 1 ? '#1e293b' : '#475569');
        }
      }
    }
    // Pixel waterfall cascading from floating island
    pRect(ctx, ix - 1, iy + ry, 2, 11, '#7dd3fc');
    pRect(ctx, ix, iy + ry, 1, 11, '#e0f2fe');
    drawPixelCloudBank(ctx, ix - rx + 2, iy + ry + 2, 12, true);
    drawPixelCloudBank(ctx, ix + rx - 2, iy + ry + 1, 12, false);
  }

  // Stepped 16-bit Pixel Pilgrimage Trails connecting the major regions
  const roadLinks: Array<[number, number, number, number]> = [
    [262, 115, 240, 140], // Thanh Vân Thành -> Đông Hải Linh Cảng
    [262, 115, 230, 104], // Thanh Vân Thành -> Võ Đài Cửu Châu
    [230, 104, 176, 113], // Võ Đài -> Tụ Linh Bí Cảnh
    [176, 113, 138, 139], // Tụ Linh Bí Cảnh -> Vọng Nguyệt Trúc Hồ
    [138, 139, 64, 113],  // Vọng Nguyệt Hồ -> Hàn Băng Nguyên
    [64, 113, 45, 146],   // Hàn Băng Nguyên -> Băng Hà Cực Địa
    [176, 113, 202, 142], // Tụ Linh Bí Cảnh -> Liệt Dương Sa Mạc
    [230, 104, 218, 83],  // Võ Đài -> Kinh Cức Lâm
    [218, 83, 182, 63],   // Kinh Cức Lâm -> Huyết Vụ Quan
    [182, 63, 154, 38],   // Huyết Vụ Quan -> Địa Hỏa Ma Uyên
    [176, 113, 112, 94],  // Tụ Linh -> Hắc Vụ Trạch
    [112, 94, 83, 45],    // Hắc Vụ Trạch -> Lạc Hà Thôn
    [83, 45, 58, 79],     // Lạc Hà Thôn -> Vấn Đạo Tiên Sơn
  ];
  for (const [x0, y0, x1, y1] of roadLinks) {
    drawPixelLineDots(ctx, x0, y0, x1, y1, '#fde68a', '#451a03');
  }

  // Stamp Pixel Mountain Ranges, Forests, Peach Groves & Iconic Landmarks!
  // SW Snow Peaks
  drawPixelMountainPeak(ctx, 50, 122, 11, 'snow');
  drawPixelMountainPeak(ctx, 62, 118, 13, 'snow');
  drawPixelMountainPeak(ctx, 75, 124, 9, 'snow');
  drawPixelMountainPeak(ctx, 40, 148, 10, 'snow');
  drawPixelMountainPeak(ctx, 54, 151, 9, 'snow');

  // West Vấn Đạo Tiên Sơn Peaks
  drawPixelMountainPeak(ctx, 54, 78, 11, 'rock');
  drawPixelMountainPeak(ctx, 64, 81, 9, 'rock');

  // North Volcanic Range (Địa Hỏa Ma Uyên & Thiên Ma Hỏa Đỉnh)
  drawPixelMountainPeak(ctx, 122, 34, 11, 'volcano');
  drawPixelMountainPeak(ctx, 142, 36, 9, 'obsidian');
  drawPixelMountainPeak(ctx, 154, 38, 13, 'volcano');
  drawPixelMountainPeak(ctx, 168, 41, 9, 'obsidian');

  // Tử Tinh Linh Phong & Vạn Hồn Uyên Crystal Peaks
  drawPixelMountainPeak(ctx, 96, 74, 10, 'obsidian');
  drawPixelMountainPeak(ctx, 131, 62, 9, 'obsidian');

  // Lạc Hà Thôn Peach-Blossom Grove (83, 45)
  const peachCoords: Array<[number, number]> = [[75, 42], [90, 41], [78, 50], [92, 49], [84, 38]];
  for (const [tx, ty] of peachCoords) drawPixelTreeCluster(ctx, tx, ty, '#f472b6', '#be185d');

  // Kinh Cức Lâm & Cổ Mộc Thâm Lâm Dense Pine Clusters
  const forestCoords: Array<[number, number]> = [
    [206, 56], [216, 54], [225, 60], [202, 68], [212, 72], [226, 74],
    [208, 84], [224, 86], [196, 82], [164, 98], [186, 96],
  ];
  for (const [tx, ty] of forestCoords) drawPixelTreeCluster(ctx, tx, ty, '#22c55e', '#14532d');

  // Desert Dragon-Rib Bone Ruins at Bạch Cốt Ma Vực (173, 137)
  for (let r = -6; r <= 6; r += 4) {
    pRect(ctx, 173 + r, 133, 2, 6, '#f8fafc');
    pRect(ctx, 173 + r + 1, 132, 2, 2, '#cbd5e1');
  }

  // Architectural Pixel Landmarks
  drawPixelPagodaCity(ctx, 262, 115, true);  // Thanh Vân Hoàng Thành
  drawPixelPagodaCity(ctx, 182, 63, false);  // Huyết Vụ Quan Fortress
  drawPixelPagodaCity(ctx, 83, 45, false);   // Lạc Hà Thôn
  drawPixelPagodaCity(ctx, 246, 52, false);  // Huyền Thiên Thành (NE Sky)
  drawPixelToriiGate(ctx, 269, 41, '#fde047'); // Thiên Môn
  drawPixelPagodaCity(ctx, 282, 27, false);  // Phù Không Tiên Đảo
  drawPixelToriiGate(ctx, 176, 113, '#5eead4'); // Tụ Linh Bí Cảnh Altar

  // Harbor Pier & Pixel Junk Boats off Đông Hải Linh Cảng (240, 140)
  pRect(ctx, 238, 138, 8, 3, '#92400e');
  drawPixelJunkBoat(ctx, 250, 146);
  drawPixelJunkBoat(ctx, 264, 139);
  drawPixelJunkBoat(ctx, 228, 152);

  // Corner Pixel Compass Rose & Double Pixel Map Border
  drawPixelCompassRose(ctx, 18, 160);
  cachedLowerStatic = c;
  return c;
}

function buildUpperSkyStatic(): HTMLCanvasElement {
  if (cachedUpperStatic) return cachedUpperStatic;
  const c = document.createElement('canvas');
  c.width = OVERWORLD_W;
  c.height = OVERWORLD_H;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  // Stepped 16-bit celestial starry sky bands
  for (let y = 0; y < OVERWORLD_H; y++) {
    const band =
      y < 36 ? '#080e24' :
      y < 76 ? '#0d1838' :
      y < 120 ? '#13244d' :
      y < 154 ? '#193164' : '#1f3e7a';
    pRect(ctx, 0, y, OVERWORLD_W, 1, band);
  }

  // Pixel stars & nebula dust
  for (let i = 0; i < 120; i++) {
    const sx = Math.floor(hashPix(i, 1, 99) * OVERWORLD_W);
    const sy = Math.floor(hashPix(i, 2, 99) * OVERWORLD_H);
    const bright = i % 5 === 0;
    pRect(ctx, sx, sy, 1, 1, bright ? '#fef08a' : '#93c5fd');
    if (bright) {
      pRect(ctx, sx - 1, sy, 3, 1, 'rgba(254, 240, 138, 0.55)');
      pRect(ctx, sx, sy - 1, 1, 3, 'rgba(254, 240, 138, 0.55)');
    }
  }

  // Helper to paint a floating pixel sky island
  const drawSkyIsland = (
    ix: number,
    iy: number,
    rx: number,
    ry: number,
    topC1: string,
    topC2: string,
    cliffCol: string,
    waterfall = true
  ) => {
    for (let dy = -ry; dy <= ry + 11; dy++) {
      for (let dx = -rx; dx <= rx; dx++) {
        const n = (fbm(ix + dx, iy + dy, 401) - 0.5) * 0.25;
        const d = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) + n;
        if (dy <= ry && d <= 1.0) {
          const edge = ((dx * dx) / ((rx - 1.5) * (rx - 1.5)) + (dy * dy) / ((ry - 1.5) * (ry - 1.5)) + n) > 1.0;
          pRect(ctx, ix + dx, iy + dy, 1, 1, edge ? '#1e293b' : ((dx + dy) & 1) === 0 ? topC1 : topC2);
        } else if (dy > 0) {
          const taper = 1 - (dy - ry) / 13;
          if (taper > 0 && Math.abs(dx) <= rx * taper * (0.85 + n)) {
            pRect(ctx, ix + dx, iy + dy, 1, 1, dy > ry + 5 ? '#0f172a' : cliffCol);
          }
        }
      }
    }
    if (waterfall) {
      pRect(ctx, ix - 2, iy + ry - 1, 4, 16, '#38bdf8');
      pRect(ctx, ix - 1, iy + ry - 1, 2, 16, '#e0f2fe');
    }
    drawPixelCloudBank(ctx, ix - rx + 2, iy + ry + 3, 16, false);
    drawPixelCloudBank(ctx, ix + rx - 2, iy + ry + 2, 16, true);
  };

  // Golden Rainbow Spirit Bridges connecting the 7 Upper-Realm Floating Islands
  const skyBridges: Array<[number, number, number, number]> = [
    [160, 79, 70, 49],   // Huyền Thiên Thành -> Vấn Đạo Tiên Sơn
    [160, 79, 243, 45],  // Huyền Thiên Thành -> Phù Không Tiên Đảo
    [160, 79, 218, 148], // Huyền Thiên Thành -> Thiên Môn
    [160, 79, 144, 148], // Huyền Thiên Thành -> Tử Tinh Linh Phong
    [160, 79, 67, 130],  // Huyền Thiên Thành -> Bạch Cốt Ma Vực
    [243, 45, 269, 104], // Phù Không Tiên Đảo -> Quy Khư Hải Nhãn
  ];
  for (const [x0, y0, x1, y1] of skyBridges) {
    drawPixelLineDots(ctx, x0, y0, x1, y1, '#67e8f9', '#1e3a8a');
  }

  // 1. Center Colossal Huyền Quy Turtle Island — Huyền Thiên Thành (50%, 44% -> 160, 79)
  // Giant Turtle Head (left) & Flippers in pixel art!
  pRect(ctx, 118, 76, 12, 8, '#0f766e');
  pRect(ctx, 116, 77, 4, 5, '#14b8a6');
  pRect(ctx, 118, 78, 2, 2, '#fde047'); // Glowing golden eye
  pRect(ctx, 132, 92, 10, 5, '#0f766e');
  pRect(ctx, 178, 92, 10, 5, '#0f766e');
  drawSkyIsland(160, 79, 34, 16, '#2dd4bf', '#0d9488', '#134e4a', true);
  drawPixelPagodaCity(ctx, 160, 76, true);

  // 2. NW Vấn Đạo Tiên Sơn (22%, 27% -> 70, 49)
  drawSkyIsland(70, 49, 22, 10, '#3a7d44', '#2f6b39', '#334155', true);
  drawPixelMountainPeak(ctx, 64, 48, 9, 'rock');
  drawPixelPagodaCity(ctx, 75, 48, false);

  // 3. NE Phù Không Tiên Đảo (76%, 25% -> 243, 45)
  drawSkyIsland(243, 45, 25, 11, '#d97706', '#4d9458', '#475569', true);
  drawPixelPagodaCity(ctx, 243, 43, false);
  drawPixelTreeCluster(ctx, 232, 45, '#fb923c', '#9a3412');
  drawPixelTreeCluster(ctx, 254, 46, '#f472b6', '#9d174d');

  // 4. SW Bạch Cốt Ma Vực (21%, 72% -> 67, 130)
  drawSkyIsland(67, 130, 22, 10, '#c28e42', '#9a6b28', '#451a03', false);
  for (let r = -6; r <= 6; r += 4) pRect(ctx, 67 + r, 126, 2, 6, '#f8fafc');
  pRect(ctx, 65, 129, 5, 3, '#ef4444');

  // 5. South Tử Tinh Linh Phong (45%, 82% -> 144, 148)
  drawSkyIsland(144, 148, 20, 9, '#3b1d5e', '#261042', '#1e1035', false);
  drawPixelMountainPeak(ctx, 140, 147, 10, 'obsidian');
  drawPixelMountainPeak(ctx, 150, 148, 8, 'obsidian');

  // 6. SE Thiên Môn (68%, 82% -> 218, 148)
  drawSkyIsland(218, 148, 23, 10, '#e2e8f0', '#cbd5e1', '#475569', true);
  drawPixelToriiGate(ctx, 218, 145, '#fde047');

  // 7. East Quy Khư Hải Nhãn (84%, 58% -> 269, 104)
  drawSkyIsland(269, 104, 21, 10, '#155e75', '#0e7490', '#1e293b', true);
  pRect(ctx, 263, 101, 12, 6, '#22d3ee');
  pRect(ctx, 266, 102, 6, 4, '#083344');

  drawPixelCompassRose(ctx, 18, 160);
  cachedUpperStatic = c;
  return c;
}

export function renderPixelContinentCanvas(
  canvas: HTMLCanvasElement,
  upperRealm: boolean,
  currentMapId: MapId,
  timeMs: number
): void {
  if (canvas.width !== OVERWORLD_W) canvas.width = OVERWORLD_W;
  if (canvas.height !== OVERWORLD_H) canvas.height = OVERWORLD_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;

  const base = upperRealm ? buildUpperSkyStatic() : buildLowerContinentStatic();
  ctx.drawImage(base, 0, 0);

  const tick = Math.floor(timeMs / 260);

  if (!upperRealm) {
    // Animated 16-bit pixel ocean wave glints
    ctx.fillStyle = '#7dd3fc';
    for (let i = 0; i < 28; i++) {
      const wx = (i * 53 + (tick % 4)) % (OVERWORLD_W - 12) + 6;
      const wy = (i * 37) % (OVERWORLD_H - 12) + 6;
      if ((wx < 36 || wx > 286 || wy > 154) && (i + tick) % 3 === 0) {
        ctx.fillRect(wx, wy, 4, 1);
      }
    }
    // Animated Quy Khư Hải Nhãn whirlpool (291, 86)
    const spin = tick % 4;
    pRect(ctx, 285, 82, 13, 9, '#083344');
    pRect(ctx, 287, 83, 9, 7, '#06b6d4');
    pRect(ctx, 289 + (spin % 2), 85, 4, 3, '#e0f2fe');
    // Pulsing volcano crater glow at Địa Hỏa Ma Uyên (154, 25)
    if (tick % 2 === 0) {
      pRect(ctx, 152, 24, 4, 2, '#ffffff');
      pRect(ctx, 120, 22, 4, 2, '#fde047');
    }
  } else {
    // Drifting 16-bit pixel clouds across Thượng Giới sky realm
    for (let cIdx = 0; cIdx < 5; cIdx++) {
      const cx = ((cIdx * 74 + Math.floor(timeMs / 120)) % (OVERWORLD_W + 40)) - 20;
      const cy = 22 + cIdx * 34;
      drawPixelCloudBank(ctx, cx, cy, 18, cIdx % 2 === 0);
    }
  }

  // Draw crisp pixel node beacons under every visible pin
  const pins = WORLD_MAP_PINS.filter((p) => (upperRealm ? Boolean(p.upper) : true));
  for (const pin of pins) {
    const px = Math.round(((upperRealm && pin.upperXPct !== undefined ? pin.upperXPct : pin.xPct) / 100) * OVERWORLD_W);
    const py = Math.round(((upperRealm && pin.upperYPct !== undefined ? pin.upperYPct : pin.yPct) / 100) * OVERWORLD_H);
    const isHere = Boolean(pin.primary && pin.playableMapId === currentMapId);
    if (isHere) {
      const expand = (tick % 2) + 1;
      pRect(ctx, px - 4 - expand, py - 4 - expand, 9 + expand * 2, 9 + expand * 2, 'rgba(253, 224, 71, 0.35)');
      pRect(ctx, px - 3, py - 3, 7, 7, '#78350f');
      pRect(ctx, px - 2, py - 2, 5, 5, '#fde047');
      pRect(ctx, px - 1, py - 1, 3, 3, '#ffffff');
    } else {
      pRect(ctx, px - 2, py - 2, 5, 5, '#090d16');
      pRect(ctx, px - 1, py - 1, 3, 3, pin.safe ? '#4ade80' : pin.primary ? '#fbbf24' : '#38bdf8');
    }
  }
}

// ============================================================================
// INTERACTIVE TACTICAL PIXEL ZONE MAP ([M] -> BẢN ĐỒ KHU VỰC: 336x240, 4px/tile)
// ============================================================================
export function renderTacticalPixelZoneMap(
  canvas: HTMLCanvasElement,
  mapId: MapId,
  self: PlayerSnapshot,
  players: PlayerSnapshot[],
  mobs: MobSnapshot[],
  autoWalkTarget: { x: number; y: number } | null | undefined,
  hoverTile: { tx: number; ty: number } | null,
  timeMs: number
): void {
  const s = 4; // 84*4 = 336, 60*4 = 240
  const W = MAP_COLS * s;
  const H = MAP_ROWS * s;
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;

  const base = getPixelZoneBaseCanvas(mapId, s);
  ctx.drawImage(base, 0, 0);

  // Subtle 16-bit tactical pixel grid overlay every 10 tiles
  ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
  for (let tx = 10; tx < MAP_COLS; tx += 10) ctx.fillRect(tx * s, 0, 1, H);
  for (let ty = 10; ty < MAP_ROWS; ty += 10) ctx.fillRect(0, ty * s, W, 1);

  const blink = Math.floor(timeMs / 320) % 2 === 0;
  const def = MAP_DEFS[mapId];

  // Portals, Ores, Steles & Altars
  for (const prop of def.props) {
    const px = prop.tx * s + 2;
    const py = prop.ty * s + 2;
    if (prop.kind === 'bagua_portal') {
      pRect(ctx, px - 5, py - 5, 11, 11, '#1e1b4b');
      pRect(ctx, px - 4, py - 2, 9, 5, blink ? '#e879f9' : '#a855f7');
      pRect(ctx, px - 2, py - 4, 5, 9, blink ? '#67e8f9' : '#c084fc');
      pRect(ctx, px - 1, py - 1, 3, 3, '#ffffff');
    } else if (prop.kind === 'crystal_ore') {
      pRect(ctx, px - 3, py - 3, 7, 7, '#082f49');
      pRect(ctx, px - 2, py - 2, 5, 5, '#38bdf8');
      pRect(ctx, px - 1, py - 1, 2, 2, '#e0f2fe');
    } else if (prop.kind === 'sword_stele' || prop.kind === 'resonance_altar') {
      pRect(ctx, px - 3, py - 3, 7, 7, '#1e293b');
      pRect(ctx, px - 2, py - 2, 5, 5, '#5eead4');
    }
  }

  // Live Mobs (or static spawn markers if away)
  const activeMobs = mobs.filter((m) => !m.dead);
  for (const m of activeMobs) {
    const mx = Math.round((m.x / TILE_SIZE) * s);
    const my = Math.round((m.y / TILE_SIZE) * s);
    if (m.isBoss) {
      pRect(ctx, mx - 5, my - 5, 11, 11, '#090d16');
      pRect(ctx, mx - 4, my - 3, 9, 7, blink ? '#fde047' : '#ef4444');
      pRect(ctx, mx - 4, my - 5, 2, 2, '#fde047');
      pRect(ctx, mx - 1, my - 5, 3, 2, '#fde047');
      pRect(ctx, mx + 3, my - 5, 2, 2, '#fde047');
      pRect(ctx, mx - 2, my - 1, 2, 2, '#111827');
      pRect(ctx, mx + 1, my - 1, 2, 2, '#111827');
    } else {
      pRect(ctx, mx - 2, my - 2, 5, 5, '#090d16');
      pRect(ctx, mx - 1, my - 1, 3, 3, m.isDummy ? '#e2e8f0' : '#ef4444');
    }
  }

  // NPCs (Crisp Golden Pixel Banners)
  for (const npc of def.npcs) {
    const nx = npc.tx * s + 2;
    const ny = npc.ty * s + 2;
    pRect(ctx, nx - 3, ny - 3, 7, 7, '#090d16');
    pRect(ctx, nx - 2, ny - 2, 5, 5, '#facc15');
    pRect(ctx, nx - 1, ny - 1, 2, 2, '#fef9c3');
  }

  // Other online players
  for (const p of players) {
    if (p.id === self.id) continue;
    const px = Math.round((p.x / TILE_SIZE) * s);
    const py = Math.round((p.y / TILE_SIZE) * s);
    pRect(ctx, px - 3, py - 3, 7, 7, '#082f49');
    pRect(ctx, px - 2, py - 2, 5, 5, '#38bdf8');
  }

  // Auto-walk path & pixel bracket destination
  if (autoWalkTarget) {
    const sx0 = Math.round((self.x / TILE_SIZE) * s);
    const sy0 = Math.round((self.y / TILE_SIZE) * s);
    const tx1 = Math.round((autoWalkTarget.x / TILE_SIZE) * s);
    const ty1 = Math.round((autoWalkTarget.y / TILE_SIZE) * s);
    drawPixelLineDots(ctx, sx0, sy0, tx1, ty1, '#38bdf8', '#082f49');
    pRect(ctx, tx1 - 4, ty1 - 4, 3, 2, '#fde047');
    pRect(ctx, tx1 + 2, ty1 - 4, 3, 2, '#fde047');
    pRect(ctx, tx1 - 4, ty1 + 3, 3, 2, '#fde047');
    pRect(ctx, tx1 + 2, ty1 + 3, 3, 2, '#fde047');
  }

  // Hover tile cursor highlight
  if (hoverTile) {
    const hx = hoverTile.tx * s;
    const hy = hoverTile.ty * s;
    pRect(ctx, hx - 1, hy - 1, s + 2, 1, '#fde047');
    pRect(ctx, hx - 1, hy + s, s + 2, 1, '#fde047');
    pRect(ctx, hx - 1, hy, 1, s, '#fde047');
    pRect(ctx, hx + s, hy, 1, s, '#fde047');
  }

  // Self directional pixel arrow
  drawPixelPlayerArrow(ctx, (self.x / TILE_SIZE) * s, (self.y / TILE_SIZE) * s, self.dir);
}

// Crisp 16-bit Pixel Thumbnail DataURL for the 15 Zone Cards (replaces AI-painted continent_vignettes_atlas.png!)
export function getPixelZoneThumbnailUrl(mapId: MapId): string {
  const hit = zoneThumbCache.get(mapId);
  if (hit) return hit;

  const base = getPixelZoneBaseCanvas(mapId, 1); // 84x60 crisp 1px-per-tile pixel preview
  const c = document.createElement('canvas');
  c.width = base.width;
  c.height = base.height;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(base, 0, 0);

  const def = MAP_DEFS[mapId];
  for (const prop of def.props) {
    if (prop.kind === 'bagua_portal') {
      pRect(ctx, prop.tx - 1, prop.ty - 1, 3, 3, '#e879f9');
    }
  }
  for (const mb of def.mobSpawns) {
    if (mb.isBoss) {
      pRect(ctx, mb.tx - 2, mb.ty - 2, 5, 5, '#090d16');
      pRect(ctx, mb.tx - 1, mb.ty - 1, 3, 3, '#fde047');
    }
  }

  const url = c.toDataURL();
  zoneThumbCache.set(mapId, url);
  return url;
}
