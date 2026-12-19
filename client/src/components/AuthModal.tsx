import React, { useEffect, useRef, useState } from 'react';
import type { Appearance, CharacterSummary, Direction, SectId, SpiritRootDef } from '../../../shared/types.js';
import {
  APPEARANCE_PRESETS,
  formatRealmLabel,
  generateRandomDaoistName,
  rollRandomSpiritRoot,
} from '../../../shared/realms.js';
import { MAP_DEFS } from '../../../shared/maps.js';
import { getSect, SECTS } from '../../../shared/sects.js';
import { ENCYCLOPEDIA_SECTIONS, GIFTCODES } from '../../../shared/systems.js';
import {
  dirToRow,
  getHeroHandAnchor,
  getHeroPixelSheet,
  getPixelLotusPedestalCanvas,
  getPixelSlashWaveSheet,
  getPixelWeaponCanvas,
  HERO_FOOT_Y,
  HERO_FRAME_H,
  HERO_FRAME_W,
  resolveHeroFrameCol,
} from '../engine/heroPixelSheet.js';
import { apiCreateCharacter, apiGuestLogin, apiLogin, apiRegister } from '../net/client.js';
import { audioEngine } from '../engine/AudioEngine.js';
import { getPixelIconUrl, getSkillIconKey } from '../engine/pixelArtAtlas.js';

interface AuthModalProps {
  initialToken: string;
  initialUser: { id: string; username: string; isGuest: boolean } | null;
  initialCharacters: CharacterSummary[];
  onAuthSync?: (token: string, user: { id: string; username: string; isGuest: boolean }, chars: CharacterSummary[]) => void;
  onClearAccount?: () => void;
  onEnterWorld: (token: string, user: { id: string; username: string; isGuest: boolean }, charId: string, chars: CharacterSummary[]) => void;
}

function drawCreatorPixelHero(
  ctx: CanvasRenderingContext2D,
  footX: number,
  footY: number,
  appearance: Appearance,
  sectId: SectId,
  dir: Direction,
  moving: boolean,
  atkP: number,
  timeMs: number,
  zoom: number,
  showFlyingSword: boolean
): void {
  const sheet = getHeroPixelSheet(appearance, sectId);
  const sect = getSect(sectId);
  const row = dirToRow(dir);
  const col = resolveHeroFrameCol(moving, atkP, false, timeMs);
  const hand = getHeroHandAnchor(dir, col);
  const weaponZoom = Math.max(2, zoom - (zoom >= 3 ? 1 : 0));

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  const orbitAng = timeMs * (atkP > 0 ? 0.011 : 0.0034);
  const drawOrbit = (frontPass: boolean) => {
    if (!showFlyingSword) return;
    const isFront = Math.sin(orbitAng) >= 0;
    if (isFront !== frontPass) return;
    const ox = Math.round(footX + Math.cos(orbitAng) * 19 * zoom);
    const oy = Math.round(footY - 21 * zoom + Math.sin(orbitAng) * 4.5 * zoom);
    const wCanvas = getPixelWeaponCanvas(sectId, 'upright');
    ctx.drawImage(wCanvas, ox - 16 * weaponZoom, oy - 20 * weaponZoom, 32 * weaponZoom, 32 * weaponZoom);
  };

  const drawHeld = () => {
    if (appearance.weaponStance !== 'hand') return;
    const wx = Math.round(footX + hand.wx * zoom);
    const wy = Math.round(footY + hand.wy * zoom);
    const wCanvas = getPixelWeaponCanvas(sectId, hand.pose);
    if (hand.flipX) {
      ctx.save();
      ctx.translate(wx, wy);
      ctx.scale(-1, 1);
      ctx.drawImage(wCanvas, -16 * zoom, -20 * zoom, 32 * zoom, 32 * zoom);
      ctx.restore();
    } else {
      ctx.drawImage(wCanvas, wx - 16 * zoom, wy - 20 * zoom, 32 * zoom, 32 * zoom);
    }
  };

  drawOrbit(false);
  if (hand.behindBody) drawHeld();

  ctx.drawImage(
    sheet,
    col * HERO_FRAME_W,
    row * HERO_FRAME_H,
    HERO_FRAME_W,
    HERO_FRAME_H,
    Math.round(footX - 24 * zoom),
    Math.round(footY - HERO_FOOT_Y * zoom),
    HERO_FRAME_W * zoom,
    HERO_FRAME_H * zoom
  );

  if (!hand.behindBody) drawHeld();

  if (atkP > 0.1 && atkP < 0.86) {
    const slashSheet = getPixelSlashWaveSheet(sect.accentColor, sect.secondaryColor);
    const sFrame = atkP < 0.34 ? 0 : atkP < 0.64 ? 1 : 2;
    const size = 34 * zoom;
    ctx.save();
    ctx.translate(Math.round(footX), Math.round(footY - 18 * zoom));
    if (dir === 'left') ctx.scale(-1, 1);
    else if (dir === 'up') ctx.rotate(-Math.PI / 2);
    else if (dir === 'down') ctx.rotate(Math.PI / 2);
    ctx.drawImage(slashSheet, sFrame * 44, 0, 44, 44, -Math.round(size * 0.25), -Math.round(size * 0.5), size, size);
    ctx.restore();
  }

  drawOrbit(true);
  ctx.restore();
}

const HAIR_SWATCHES = ['#1e2436', '#e2e8f0', '#2d232e', '#312e4a', '#7c2d12', '#134e4a', '#cbdcf7', '#581c87'];
const ROBE_SWATCHES = [
  { robe: '#e4ecf2', trim: '#2ea89c', label: 'Bạch Ngọc' },
  { robe: '#241826', trim: '#dc2626', label: 'Huyền Ma' },
  { robe: '#d9ece5', trim: '#b68d4c', label: 'Thanh Vân' },
  { robe: '#1f2d42', trim: '#60a5fa', label: 'Thiên Lam' },
  { robe: '#f3d7e3', trim: '#ec4899', label: 'Đào Hoa' },
  { robe: '#3d1522', trim: '#f43f5e', label: 'Chu Sa' },
];
const SKIN_SWATCHES = ['#fae0cf', '#f5d2b8', '#ecc5a7', '#f7e9e6'];

export const AuthModal: React.FC<AuthModalProps> = ({
  initialToken,
  initialUser,
  initialCharacters,
  onAuthSync,
  onClearAccount,
  onEnterWorld,
}) => {
  const [tab, setTab] = useState<'login' | 'select' | 'create'>(initialUser ? 'select' : 'login');
  const [token, setToken] = useState(initialToken);
  const [user, setUser] = useState(initialUser);
  const [characters, setCharacters] = useState<CharacterSummary[]>(initialCharacters);
  const [bgmOn, setBgmOn] = useState(audioEngine.isBgmOn());

  // Login / Register state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const autoRedirectedUserIdRef = useRef<string>('');

  // Character Creator state
  const [charName, setCharName] = useState(() => generateRandomDaoistName());
  const [sectId, setSectId] = useState<SectId>('kiem');
  const [appearance, setAppearance] = useState<Appearance>(APPEARANCE_PRESETS[0].appearance);
  const [spiritRoot, setSpiritRoot] = useState<SpiritRootDef>(() => rollRandomSpiritRoot());
  const [creatorSubTab, setCreatorSubTab] = useState<'preset' | 'face' | 'hair' | 'robe_sect'>('preset');
  const [cameraView, setCameraView] = useState<'full' | 'closeup'>('full');
  const [previewDirIdx, setPreviewDirIdx] = useState(0);
  const [previewAction, setPreviewAction] = useState<'idle' | 'walk' | 'attack'>('idle');
  const [topInfoPopup, setTopInfoPopup] = useState<null | 'guide' | 'wiki' | 'gift' | 'intro' | 'rank'>(null);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const miniPixelRef = useRef<HTMLCanvasElement | null>(null);
  const dirs: Direction[] = ['down', 'left', 'up', 'right'];

  useEffect(() => {
    if (initialToken && initialUser) {
      setToken(initialToken);
      setUser(initialUser);
      setCharacters(initialCharacters);
      if (autoRedirectedUserIdRef.current !== initialUser.id) {
        autoRedirectedUserIdRef.current = initialUser.id;
        if (!username && !password) {
          setTab(initialCharacters.length > 0 ? 'select' : 'create');
        }
      }
    } else if (!initialToken && !initialUser) {
      setToken('');
      setUser(null);
      setCharacters([]);
      autoRedirectedUserIdRef.current = '';
    }
    // Intentionally excludes `tab` so clicking Đăng nhập / Đăng ký never bounces back or wipes state!
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialToken, initialUser, initialCharacters]);

  // Animated 60FPS Moonlit Lotus Pedestal Character Preview (using generated 16-bit pixel lotus-stage.jpg!)
  useEffect(() => {
    if (tab !== 'create') return;
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bgImg = new Image();
    bgImg.src = '/assets/tvk/jade_moon_portal_bg.webp';

    let raf = 0;
    const render = (t: number) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (bgImg.complete && bgImg.naturalWidth > 0) {
        ctx.drawImage(bgImg, 0, 0, canvas.width, canvas.height);
        ctx.fillStyle = 'rgba(7, 12, 24, 0.34)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      } else {
        const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
        grad.addColorStop(0, '#162844');
        grad.addColorStop(1, '#0b1322');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      const cx = Math.round(canvas.width / 2);
      const lotusTopY = 195;

      // Subtle glowing pulse beneath the Golden-Jade Pixel Lotus Pedestal
      const pulse = 0.65 + Math.sin(t * 0.004) * 0.35;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const glowY = cameraView === 'closeup' ? 128 : lotusTopY + 6;
      const glowR = cameraView === 'closeup' ? 88 : 66;
      const glow = ctx.createRadialGradient(cx, glowY, 6, cx, glowY, glowR);
      glow.addColorStop(0, `rgba(253, 224, 71, ${(0.24 * pulse).toFixed(3)})`);
      glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(cx, glowY, glowR, cameraView === 'closeup' ? 76 : 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.imageSmoothingEnabled = false;
      const isWalking = previewAction === 'walk';
      const atkCycle = previewAction === 'attack' ? ((t % 850) / 850 < 0.48 ? ((t % 850) / 850) / 0.48 : 0) : 0;
      const activeDir = dirs[previewDirIdx];

      if (cameraView === 'closeup') {
        // Exact 6x integer pixel closeup (28x28 art pixels -> 168x168 crisp square blocks!)
        const sheet = getHeroPixelSheet(appearance, sectId);
        const breathCol = Math.floor(t / 520) % 2;
        const row = dirToRow(activeDir);
        const frameDx = Math.round(cx - 84);
        const frameDy = 42;
        ctx.fillStyle = 'rgba(10, 18, 34, 0.72)';
        ctx.fillRect(frameDx - 6, frameDy - 6, 180, 180);
        ctx.strokeStyle = 'rgba(236, 201, 126, 0.65)';
        ctx.lineWidth = 2;
        ctx.strokeRect(frameDx - 6, frameDy - 6, 180, 180);
        ctx.drawImage(
          sheet,
          breathCol * HERO_FRAME_W + 10,
          row * HERO_FRAME_H + 4,
          28,
          28,
          frameDx,
          frameDy,
          168,
          168
        );
      } else {
        // Exact 3x integer pixel Golden-Jade Lotus Pedestal (48x18 -> 144x54, cushion top at lotusTopY = 195)
        const lotusCanvas = getPixelLotusPedestalCanvas();
        ctx.drawImage(lotusCanvas, cx - 72, lotusTopY - 15, 144, 54);

        // Exact 3x integer pixel Hero standing squarely on top of the Golden Lotus Cushion (AuthModal ONLY!)
        drawCreatorPixelHero(
          ctx,
          cx,
          lotusTopY,
          appearance,
          sectId,
          activeDir,
          isWalking,
          atkCycle,
          t,
          3,
          appearance.weaponStance === 'fly'
        );
      }

      // Live Pixel 360° sprite preview at exact 2x integer pixel scale
      const mc = miniPixelRef.current;
      if (mc) {
        const mctx = mc.getContext('2d');
        if (mctx) {
          mctx.clearRect(0, 0, mc.width, mc.height);
          mctx.fillStyle = '#0d1424';
          mctx.fillRect(0, 0, mc.width, mc.height);
          mctx.fillStyle = 'rgba(45, 212, 191, 0.14)';
          mctx.fillRect(10, mc.height - 10, mc.width - 20, 4);
          mctx.imageSmoothingEnabled = false;
          drawCreatorPixelHero(
            mctx,
            Math.round(mc.width / 2),
            mc.height - 8,
            appearance,
            sectId,
            activeDir,
            previewAction !== 'idle' ? isWalking : true,
            atkCycle,
            t,
            2,
            false
          );
        }
      }

      raf = window.requestAnimationFrame(render);
    };
    raf = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(raf);
  }, [tab, appearance, sectId, previewDirIdx, previewAction, cameraView]);

  const submitAuth = async (mode: 'login' | 'register') => {
    setError('');
    setSuccessMsg('');
    setIsRegisterMode(mode === 'register');
    const cleanUser = username.trim();
    if (!cleanUser || !password) {
      setError('Vui lòng nhập đầy đủ tài khoản và mật khẩu.');
      return;
    }
    setLoading(true);
    try {
      const res = mode === 'register'
        ? await apiRegister(cleanUser, password)
        : await apiLogin(cleanUser, password);
      autoRedirectedUserIdRef.current = res.user.id;
      localStorage.setItem('tvk_token', res.token);
      setToken(res.token);
      setUser(res.user);
      setCharacters(res.characters);
      onAuthSync?.(res.token, res.user, res.characters);
      setPassword('');

      if (mode === 'login' && res.characters.length === 1) {
        onEnterWorld(res.token, res.user, res.characters[0].id, res.characters);
        return;
      }
      if (res.characters.length > 0) {
        setSuccessMsg(`Đăng nhập thành công (${res.user.username})! Chọn Đạo Hữu để nhập thế.`);
        setTab('select');
      } else {
        setSuccessMsg(
          mode === 'register'
            ? `Đăng ký thành công tài khoản ${res.user.username}! Hãy khởi tạo Đạo Hữu đầu tiên.`
            : `Đăng nhập thành công (${res.user.username})! Hãy khởi tạo Đạo Hữu đầu tiên.`
        );
        setTab('create');
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitAuth(isRegisterMode ? 'register' : 'login');
  };

  const handleSignOutAccount = () => {
    setError('');
    setSuccessMsg('');
    localStorage.removeItem('tvk_token');
    setToken('');
    setUser(null);
    setCharacters([]);
    autoRedirectedUserIdRef.current = '';
    onClearAccount?.();
    setTab('login');
  };

  const handleGuestQuickPlay = async () => {
    setError('');
    setSuccessMsg('');
    setLoading(true);
    try {
      const res = await apiGuestLogin();
      autoRedirectedUserIdRef.current = res.user.id;
      localStorage.setItem('tvk_token', res.token);
      onAuthSync?.(res.token, res.user, res.characters);
      if (res.characterId) {
        onEnterWorld(res.token, res.user, res.characterId, res.characters);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateChar = async () => {
    setError('');
    setSuccessMsg('');
    setLoading(true);
    try {
      let curToken = token;
      let curUser = user;
      if (!curToken || !curUser) {
        const guest = await apiGuestLogin();
        curToken = guest.token;
        curUser = guest.user;
        autoRedirectedUserIdRef.current = guest.user.id;
        localStorage.setItem('tvk_token', curToken);
        setToken(curToken);
        setUser(curUser);
        onAuthSync?.(curToken, curUser, guest.characters);
      }
      let res: { characterId: string; characters: CharacterSummary[] };
      try {
        res = await apiCreateCharacter(curToken, {
          name: charName.trim(),
          sectId,
          appearance,
          spiritRootId: spiritRoot.id,
        });
      } catch (createErr) {
        const msg = (createErr as Error).message || '';
        if (msg.includes('đăng nhập') || msg.includes('hết hạn')) {
          const guest = await apiGuestLogin();
          curToken = guest.token;
          curUser = guest.user;
          autoRedirectedUserIdRef.current = guest.user.id;
          localStorage.setItem('tvk_token', curToken);
          setToken(curToken);
          setUser(curUser);
          res = await apiCreateCharacter(curToken, {
            name: charName.trim(),
            sectId,
            appearance,
            spiritRootId: spiritRoot.id,
          });
        } else {
          throw createErr;
        }
      }
      onAuthSync?.(curToken, curUser, res.characters);
      onEnterWorld(curToken, curUser, res.characterId, res.characters);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="auth-topbar">
        <div className="brand-logo">
          <img
            src="/assets/tvk/tvk_crest_64.png"
            alt="Thanh Vân Ký"
            style={{ width: 28, height: 28, borderRadius: 6, objectFit: 'contain', imageRendering: 'pixelated' }}
          />
          <span className="brand-mark">Thanh Vân Ký</span>
          <span className="server-pill">
            <span className="server-dot" />
            Thanh Vân Hoàng Thành · S1 · Khu 1
            <span style={{ background: '#b91c1c', color: '#fff', padding: '0 5px', borderRadius: 3, fontSize: 9.5, fontWeight: 800 }}>18+</span>
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 11.5, fontWeight: 700, color: '#cbd5e1' }}>
          <button style={{ background: 'none', border: 'none', color: '#e2e8f0', cursor: 'pointer', fontWeight: 700, fontSize: 11.5 }} onClick={() => setTopInfoPopup('guide')}>HƯỚNG DẪN</button>
          <button style={{ background: 'none', border: 'none', color: '#e2e8f0', cursor: 'pointer', fontWeight: 700, fontSize: 11.5 }} onClick={() => setTopInfoPopup('wiki')}>BÁCH KHOA</button>
          <button style={{ background: 'none', border: 'none', color: '#e2e8f0', cursor: 'pointer', fontWeight: 700, fontSize: 11.5 }} onClick={() => setTopInfoPopup('intro')}>THÍ KIẾM ĐÀI</button>
          <button style={{ background: 'none', border: 'none', color: '#e2e8f0', cursor: 'pointer', fontWeight: 700, fontSize: 11.5 }} onClick={() => setTopInfoPopup('rank')}>XẾP HẠNG</button>
          <button style={{ background: 'none', border: 'none', color: '#fde047', cursor: 'pointer', fontWeight: 800, fontSize: 11.5 }} onClick={() => setTopInfoPopup('gift')}>GIFTCODE</button>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {user ? (
            <>
              <span style={{ fontSize: 11.5, color: '#fde68a', fontWeight: 700 }}>
                {user.isGuest ? `Khách (${user.username.slice(0, 10)})` : user.username}
              </span>
              <button
                className="xk-btn"
                style={{ padding: '4px 9px', fontSize: 11 }}
                onClick={handleSignOutAccount}
                title="Đăng xuất để đổi tài khoản khác"
              >
                Đổi TK
              </button>
            </>
          ) : (
            <>
              <button
                style={{ background: 'none', border: 'none', color: '#e2e8f0', cursor: 'pointer', fontWeight: 700, fontSize: 12 }}
                onClick={() => { setError(''); setSuccessMsg(''); setTab('login'); setIsRegisterMode(false); }}
              >
                Đăng nhập
              </button>
              <button
                className="xk-btn"
                style={{ padding: '4px 10px', fontSize: 11.5 }}
                onClick={() => { setError(''); setSuccessMsg(''); setTab('login'); setIsRegisterMode(true); }}
              >
                Đăng ký
              </button>
            </>
          )}
          <button
            className="xk-btn xk-btn-jade"
            style={{ padding: '5px 11px', fontSize: 11.5, display: 'inline-flex', alignItems: 'center', gap: 5 }}
            onClick={() => setBgmOn(audioEngine.toggleBgm())}
            title="Bật/Tắt Nhạc Cổ Cầm"
          >
            <img src="/assets/tvk/set_audio.png" alt="" style={{ width: 14, height: 14, imageRendering: 'pixelated', opacity: bgmOn ? 1 : 0.5 }} />
            Nhạc Cổ Cầm: {bgmOn ? 'BẬT' : 'TẮT'}
          </button>
        </div>
      </div>

      {topInfoPopup && (
        <div className="modal-overlay" style={{ zIndex: 100 }} onClick={() => setTopInfoPopup(null)}>
          <div className="xk-panel modal-box" style={{ width: 640 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">
                {topInfoPopup === 'guide'
                  ? 'Hướng Dẫn Tân Thủ Thanh Vân Ký'
                  : topInfoPopup === 'wiki'
                    ? 'Bách Khoa Toàn Thư Tu Tiên'
                    : topInfoPopup === 'intro'
                      ? 'Cốt Truyện & Thí Kiếm Đài Thanh Vân Ký'
                      : topInfoPopup === 'rank'
                        ? 'Thiên Bảng — Đại La Kim Tiên'
                        : 'Mã Giftcode Thanh Vân Ký'}
              </div>
              <button className="xk-btn xk-btn-close-hud3" onClick={() => setTopInfoPopup(null)} aria-label="Đóng">✕</button>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 12.5, color: '#e2e8f0' }}>
              {topInfoPopup === 'guide' && (
                <>
                  <div className="xk-panel" style={{ padding: '8px 10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <img src="/assets/tvk/elder_bust.webp" alt="Thiên Cơ Trưởng Lão" style={{ width: 46, height: 56, objectFit: 'cover', objectPosition: 'center top', borderRadius: 4, border: '1px solid #ecc97e' }} />
                      <img src="/assets/tvk/heroine_bust.webp" alt="Tiên Tử Dẫn Lộ" style={{ width: 46, height: 56, objectFit: 'cover', objectPosition: 'center top', borderRadius: 4, border: '1px solid #5eead4' }} />
                      <div style={{ fontSize: 11.5, color: '#cbd5e1', lineHeight: 1.4 }}>
                        <div style={{ fontWeight: 800, color: '#fde68a' }}>Lộ Trình Tu Chân: Phàm Thân → Sơ Y Nhập Đạo → Phi Thăng</div>
                        Tân thủ khởi đầu từ một chiêu Bản Mệnh duy nhất, mở dần 6 tuyệt kỹ theo cảnh giới!
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                      <img src="/assets/tvk/body_female_mortal.png" alt="Phàm Thân" title="Phàm Thân" style={{ width: 32, height: 48, objectFit: 'contain', imageRendering: 'pixelated' }} />
                      <img src="/assets/tvk/body_male_so_y.png" alt="Nam Sơ Y" title="Nam Sơ Y Tân Thủ" style={{ width: 32, height: 48, objectFit: 'contain', imageRendering: 'pixelated' }} />
                      <img src="/assets/tvk/body_female_so_y.png" alt="Nữ Sơ Y" title="Nữ Sơ Y Tân Thủ" style={{ width: 32, height: 48, objectFit: 'contain', imageRendering: 'pixelated' }} />
                    </div>
                  </div>
                  <div>• <b>Di chuyển:</b> WASD / Phím mũi tên hoặc nhấp chuột trên mặt đất. Nhấn <b>Shift</b> để Ngự Phong Lướt né vùng đỏ Boss!</div>
                  <div>• <b>Chiến đấu:</b> <b>Space</b> (Đánh thường), khởi đầu luyện tinh <b>1 chiêu Bản Mệnh [1]</b> rồi theo cảnh giới mở dần <b>[2–6]</b>, <b>F2</b> (Đổi nhanh Bộ Vũ Khí 1 ↔ 2), <b>H</b> (Treo máy Auto-Train).</div>
                  <div>• <b>Hệ thống:</b> <b>[K]</b> Thập Đại Binh Khí & Linh Văn, <b>[B]</b> Hành Trang & Rèn +12, <b>[M]</b> Bản Đồ 24 Vùng & 8 Tầng Tụ Linh, <b>[L]</b> Tiểu Thuyết 16 Chương & 10 Kỳ Ngộ Lục, <b>[G]</b> Hoán Bảo Đài.</div>
                </>
              )}
              {topInfoPopup === 'intro' && (
                <div style={{ lineHeight: 1.65 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                    <img src="/assets/tvk/tvk_logo_emblem_256.png" alt="Thanh Vân Kiếm Ấn" style={{ width: 48, height: 48, objectFit: 'contain', flexShrink: 0 }} />
                    <p style={{ margin: 0, fontStyle: 'italic', color: '#fef08a', fontFamily: 'var(--font-serif)', fontSize: 13.5 }}>
                      “Đại đạo vô hình sinh nhật nguyệt · Phàm thân nhất niệm hướng Thanh Vân!”
                    </p>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 10 }}>
                    {[
                      { src: '/assets/tvk/hero_full_kiem_tu.png', bg: '/assets/tvk/intro_scene_1.jpg', label: 'Chính Đạo Kiếm Tu' },
                      { src: '/assets/tvk/hero_full_ma_tu.png', bg: '/assets/tvk/intro_scene_2.webp', label: 'Huyết Liêm Ma Nữ' },
                      { src: '/assets/tvk/hero_full_linh_y.png', bg: '/assets/tvk/intro_scene_3.webp', label: 'Linh Đăng Tiên Tử' },
                    ].map((card) => (
                      <div
                        key={card.label}
                        style={{
                          position: 'relative',
                          height: 146,
                          borderRadius: 5,
                          overflow: 'hidden',
                          border: '1px solid rgba(236,201,126,0.55)',
                          background: `linear-gradient(180deg, rgba(8,12,24,0.2), rgba(8,12,24,0.88)), url('${card.bg}') center / cover no-repeat`,
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'flex-end',
                          paddingBottom: 4,
                        }}
                      >
                        <img src={card.src} alt={card.label} style={{ height: 122, objectFit: 'contain', filter: 'drop-shadow(0 2px 6px #000)' }} />
                        <span style={{ fontSize: 10.5, fontWeight: 800, color: '#fde68a', textShadow: '0 1px 3px #000' }}>{card.label}</span>
                      </div>
                    ))}
                  </div>
                  <p style={{ margin: '0 0 8px' }}>
                    <b>Thanh Vân Vấn Đạo Lục (5 Quyển · 16 Chương & 10 Thiên Cơ Kỳ Ngộ):</b> Ba nghìn năm sau Đại Chiến Tiên – Ma, Cửu Nghi Trấn Thế Ấn dưới đáy Huyết Vụ Quan rạn nứt còn Nam Thiên Môn bị khóa chặt trên tầng mây chín vạn dặm. Khởi đầu từ một thiếu niên tán tu Lạc Hà với <b>một chiêu bản mệnh duy nhất</b>, đạo hữu sẽ lịch luyện qua <b>Thập Đại Binh Khí Chính – Ma</b>, độ lôi kiếp Trúc Cơ – Kim Đan – Nguyên Anh, tầm bảo 10 cơ duyên bí truyền và nhất kiếm khai Thiên Môn!
                  </p>
                  <button className="xk-btn xk-btn-jade" onClick={() => { setTopInfoPopup(null); void handleGuestQuickPlay(); }}>
                    Nhập Thế Ngay!
                  </button>
                </div>
              )}
              {topInfoPopup === 'rank' && (
                <div style={{ lineHeight: 1.6 }}>
                  <div>• <b>#1 「Ma」 Nghịch Thiên Đế</b> — Đại La Kim Tiên · Đỉnh Phong · Tiên Giới (Thiên Hạ Đệ Nhất)</div>
                  <div>• Đăng nhập vào game và nhấn phím <b>[Y]</b> để xem Thiên Bảng realtime từ SQLite!</div>
                </div>
              )}
              {topInfoPopup === 'wiki' && (
                <>
                  <img
                    src="/assets/tvk/continent_map.webp"
                    alt="Toàn Cảnh Cửu Châu Thanh Vân Giới"
                    style={{ width: '100%', height: 118, objectFit: 'cover', borderRadius: 5, border: '1px solid rgba(236,201,126,0.5)' }}
                  />
                  {ENCYCLOPEDIA_SECTIONS.map((sec) => (
                    <div key={sec.id} className="xk-panel" style={{ padding: 10 }}>
                      <div style={{ fontWeight: 800, color: sec.accent }}>{sec.title}</div>
                      {sec.entries.map((en) => (
                        <div key={en.heading} style={{ fontSize: 11.5, marginTop: 4, color: '#cbd5e1' }}>
                          <b style={{ color: '#fde68a' }}>{en.heading}:</b> {en.body}
                        </div>
                      ))}
                    </div>
                  ))}
                </>
              )}
              {topInfoPopup === 'gift' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  {Object.values(GIFTCODES).map((gc) => (
                    <div key={gc.code} className="xk-panel" style={{ padding: 10 }}>
                      <div style={{ fontWeight: 800, color: '#fde047', fontSize: 14 }}>{gc.code}</div>
                      <div style={{ fontSize: 11.5, color: '#cbd5e1', marginTop: 2 }}>{gc.label}</div>
                      <div style={{ fontSize: 11, color: '#5eead4', marginTop: 4 }}>+{gc.stone} LT · +{gc.tuVi} Tu Vi · +{gc.skillPoints} ĐKN</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="auth-backdrop">
        {tab !== 'create' && (
          <>
            <img src="/assets/tvk/char_male_kiem_y.png" alt="" className="auth-hero-flank left" />
            <img
              src={tab === 'select' ? '/assets/tvk/char_female_ma_y.png' : '/assets/tvk/char_female_tien_y.png'}
              alt=""
              className="auth-hero-flank right"
            />
          </>
        )}
        <div className="auth-card-wrap" style={{ zIndex: 2 }}>
          {/* Authentic Calligraphy Logo Wordmark + Ornate Crown Crest from /assets/tvk/! */}
          <div style={{ marginBottom: -8, textAlign: 'center', zIndex: 2 }}>
            <img
              src="/assets/tvk/logo_wordmark_v2.webp"
              alt="Thanh Vân Ký"
              style={{
                height: 62,
                objectFit: 'contain',
                filter: 'drop-shadow(0 3px 10px rgba(0,0,0,0.92))',
              }}
            />
          </div>
          {/* Floating quick Audio mute square button beside card top-right (steps/10 & 21!) */}
          <button
            className="xk-panel xk-btn"
            onClick={() => setBgmOn(audioEngine.toggleBgm())}
            style={{
              position: 'absolute',
              top: 44,
              right: -46,
              width: 36,
              height: 36,
              padding: 0,
              zIndex: 5,
            }}
            title="Bật/Tắt Âm Thanh"
          >
            <img src="/assets/tvk/set_audio.png" alt="" style={{ width: 18, height: 18, imageRendering: 'pixelated', opacity: bgmOn ? 1 : 0.45 }} />
          </button>
          {/* Ornate Xianxia Gold-Filigree Dragon & Jade Crown Crest from original Thanh Vân Ký pack! */}
          <img
            src="/assets/tvk/ornate_crest_crown_v10.png"
            alt=""
            className="auth-crown-svg"
            style={{ width: 224, height: 38, objectFit: 'contain', pointerEvents: 'none' }}
          />
          <div className={`xk-panel auth-card ${tab === 'create' ? 'wide' : ''}`}>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 10 }}>
            <span style={{ fontSize: 10.5, color: '#94a3b8', border: '1px solid rgba(184,142,76,0.35)', padding: '2px 8px', borderRadius: 4, background: 'rgba(8,12,21,0.7)' }}>
              <b style={{ color: '#fde68a', textDecoration: 'underline' }}>VI</b> / EN / 中文 / 日本語
            </span>
          </div>

          <div className="auth-tabs">
            <button
              className={`auth-tab ${tab === 'login' ? 'active' : ''}`}
              onClick={() => { setError(''); setSuccessMsg(''); setTab('login'); }}
            >
              Đăng nhập
            </button>
            <button
              className={`auth-tab ${tab === 'select' ? 'active' : ''}`}
              onClick={() => { setError(''); setSuccessMsg(''); setTab('select'); }}
            >
              Chọn nhân vật ({characters.length})
            </button>
            <button
              className={`auth-tab ${tab === 'create' ? 'active' : ''}`}
              onClick={() => { setError(''); setSuccessMsg(''); setTab('create'); }}
            >
              Tạo nhân vật
            </button>
          </div>

          {error && (
            <div
              style={{
                padding: '8px 10px',
                marginBottom: 12,
                borderRadius: 4,
                background: 'rgba(153, 27, 27, 0.45)',
                border: '1px solid #f87171',
                color: '#fecaca',
                fontSize: 12,
              }}
            >
              {error}
            </div>
          )}

          {successMsg && !error && (
            <div
              style={{
                padding: '8px 10px',
                marginBottom: 12,
                borderRadius: 4,
                background: 'rgba(15, 118, 110, 0.38)',
                border: '1px solid #2dd4bf',
                color: '#ccfbf1',
                fontSize: 12,
              }}
            >
              {successMsg}
            </div>
          )}

          {tab === 'login' && (
            <div>
              {user && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    padding: '7px 10px',
                    marginBottom: 10,
                    borderRadius: 4,
                    background: 'rgba(15, 23, 42, 0.82)',
                    border: '1px solid rgba(236, 201, 126, 0.4)',
                    fontSize: 11.5,
                  }}
                >
                  <span style={{ color: '#fde68a' }}>
                    Đang mở: <b>{user.username}</b> ({characters.length} nhân vật)
                  </span>
                  <div style={{ display: 'flex', gap: 5 }}>
                    <button type="button" className="xk-btn xk-btn-gold" style={{ padding: '3px 8px', fontSize: 11 }} onClick={() => setTab(characters.length > 0 ? 'select' : 'create')}>
                      Tiếp tục
                    </button>
                    <button type="button" className="xk-btn" style={{ padding: '3px 8px', fontSize: 11 }} onClick={handleSignOutAccount}>
                      Đăng xuất
                    </button>
                  </div>
                </div>
              )}
              <form onSubmit={handleAuthSubmit}>
                <button type="submit" style={{ display: 'none' }} tabIndex={-1} aria-hidden="true" />
                <div className="xk-field">
                  <label htmlFor="auth-username">Tài khoản</label>
                  <input
                    id="auth-username"
                    name="username"
                    className="xk-input"
                    value={username}
                    onChange={(e) => { setUsername(e.target.value); if (error) setError(''); }}
                    placeholder="tên tài khoản hoặc email (3–40 ký tự)"
                    autoComplete="username"
                  />
                </div>
                <div className="xk-field">
                  <label htmlFor="auth-password">Mật khẩu</label>
                  <input
                    id="auth-password"
                    name="password"
                    className="xk-input"
                    type="password"
                    value={password}
                    onChange={(e) => { setPassword(e.target.value); if (error) setError(''); }}
                    placeholder="mật khẩu (tối thiểu 4 ký tự)"
                    autoComplete="current-password"
                  />
                </div>
                <div style={{ fontSize: 11, color: '#5eead4', marginTop: -4, marginBottom: 10 }}>
                  <span style={{ textDecoration: 'underline', cursor: 'pointer' }} onClick={() => setTopInfoPopup('guide')}>Quên mật khẩu?</span>
                  {' · '}
                  <span style={{ textDecoration: 'underline', cursor: 'pointer' }} onClick={() => setTopInfoPopup('guide')}>Gắn Email</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <button
                    type="button"
                    className="xk-btn xk-btn-crimson"
                    disabled={loading}
                    onClick={() => void submitAuth('login')}
                    style={{ padding: '10px 12px', fontSize: 13.5, fontWeight: 800 }}
                  >
                    {loading && !isRegisterMode ? 'Đang vào...' : 'Vào game'}
                  </button>
                  <button
                    type="button"
                    className={`xk-btn ${isRegisterMode ? 'xk-btn-gold' : ''}`}
                    disabled={loading}
                    onClick={() => void submitAuth('register')}
                    style={{ padding: '10px 12px', fontSize: 13 }}
                  >
                    {loading && isRegisterMode ? 'Đang tạo...' : 'Đăng ký'}
                  </button>
                </div>
              </form>

              <button
                type="button"
                disabled={loading}
                onClick={handleGuestQuickPlay}
                style={{
                  width: '100%',
                  marginTop: 12,
                  padding: '9px 12px',
                  borderRadius: 4,
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  color: '#111827',
                  fontWeight: 700,
                  fontSize: 13,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  cursor: 'pointer',
                }}
              >
                <span style={{ fontWeight: 900, fontSize: 15, color: '#2563eb' }}>G</span>
                Tiếp tục với Google (Vào nhanh)
              </button>

              <button
                className="xk-btn xk-btn-jade xk-cta-jade"
                disabled={loading}
                onClick={handleGuestQuickPlay}
                style={{ width: '100%', marginTop: 10, padding: '12px 14px', fontSize: 14.5, fontWeight: 800 }}
              >
                Chơi ngay
              </button>
              <div style={{ textAlign: 'center', fontSize: 11, color: '#94a3b8', marginTop: 5 }}>
                Vào thẳng với tư cách khách · Tự lưu tiến trình trên SQLite
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7, marginTop: 12 }}>
                <button
                  className="xk-btn"
                  style={{ fontSize: 11.5 }}
                  onClick={() => {
                    if (user) setTab('select');
                    else setError('Đăng nhập tài khoản để xem danh sách nhân vật đã lưu.');
                  }}
                >
                  Chọn Nhân Vật
                </button>
                <button className="xk-btn" style={{ fontSize: 11.5 }} onClick={() => setTab('create')}>
                  Tạo Nhân Vật
                </button>
                <button className="xk-btn" style={{ fontSize: 11.5 }} onClick={() => setTopInfoPopup('intro')}>
                  Xem Intro
                </button>
                <button className="xk-btn" style={{ fontSize: 11.5 }} onClick={() => setTopInfoPopup('wiki')}>
                  Bách Khoa
                </button>
              </div>
            </div>
          )}

          {tab === 'select' && (
            <div>
              {!user ? (
                <div style={{ textAlign: 'center', padding: '24px 12px', color: '#94a3b8', fontSize: 13 }}>
                  <div>Vui lòng đăng nhập hoặc nhấn <b>Chơi ngay</b> để tải nhân vật.</div>
                  <button className="xk-btn xk-btn-gold" style={{ marginTop: 12 }} onClick={() => setTab('login')}>
                    Đến màn hình Đăng nhập
                  </button>
                </div>
              ) : characters.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '24px 12px' }}>
                  <div style={{ color: '#cbd5e1', marginBottom: 12, fontSize: 13 }}>
                    Tài khoản <b style={{ color: '#fde68a' }}>{user.username}</b> chưa có nhân vật nào.
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'center', gap: 8 }}>
                    <button className="xk-btn xk-btn-gold" onClick={() => setTab('create')}>
                      + Tạo Nhân Vật Đầu Tiên
                    </button>
                    <button className="xk-btn" onClick={handleSignOutAccount}>
                      Đổi tài khoản
                    </button>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11.5, color: '#cbd5e1', marginBottom: 2 }}>
                    <span>Tài khoản: <b style={{ color: '#fde68a' }}>{user.username}</b></span>
                    <button className="xk-btn" style={{ padding: '3px 8px', fontSize: 10.5 }} onClick={handleSignOutAccount}>
                      Đăng xuất / Đổi TK
                    </button>
                  </div>
                  {characters.map((ch) => {
                    const chSect = getSect(ch.sectId);
                    const chMapName = MAP_DEFS[ch.mapId]?.shortName ?? 'Thanh Vân Thành';
                    return (
                      <div
                        key={ch.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 10,
                          padding: '10px 12px',
                          borderRadius: 5,
                          border: '1px solid rgba(182,141,76,0.48)',
                          background: 'rgba(15, 22, 36, 0.88)',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <PresetAvatarThumb appearance={ch.appearance} sectId={ch.sectId} />
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 14, flexWrap: 'wrap' }}>
                              <span className={ch.faction === 'ma' ? 'tag-ma' : 'tag-chinh'}>
                                {ch.faction === 'ma' ? 'Ma Đạo' : 'Chính Đạo'}
                              </span>
                              <span style={{ color: '#fde68a' }}>{ch.name}</span>
                              <span style={{ fontSize: 11, color: chSect.accentColor }}>[{chSect.name}]</span>
                            </div>
                            <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 3 }}>
                              {formatRealmLabel(ch.realmIndex, ch.realmSubStage)} · LC{' '}
                              <b style={{ color: '#38bdf8' }}>{ch.combatPower}</b> ·{' '}
                              <span style={{ color: '#cbd5e1' }}>{chMapName}</span>
                            </div>
                          </div>
                        </div>
                        <button
                          className="xk-btn xk-btn-gold"
                          onClick={() => onEnterWorld(token, user, ch.id, characters)}
                        >
                          Nhập Thế
                        </button>
                      </div>
                    );
                  })}
                  <button className="xk-btn" onClick={() => setTab('create')} style={{ marginTop: 6 }}>
                    + Tạo thêm Đạo Hữu mới
                  </button>
                </div>
              )}
            </div>
          )}

          {tab === 'create' && (
            <div className="creator-grid">
              {/* Left: Moonlit Lotus Pedestal Live Pixel Stage with Toàn thân / Cận mặt toggle (matching steps/21!) */}
              <div className="lotus-stage">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, width: '100%', marginBottom: 6 }}>
                  <button className={`xk-btn ${cameraView === 'full' ? 'xk-btn-gold' : ''}`} style={{ padding: '4px 6px', fontSize: 11 }} onClick={() => setCameraView('full')}>
                    Toàn thân
                  </button>
                  <button className={`xk-btn ${cameraView === 'closeup' ? 'xk-btn-gold' : ''}`} style={{ padding: '4px 6px', fontSize: 11 }} onClick={() => setCameraView('closeup')}>
                    Cận mặt
                  </button>
                </div>
                <canvas
                  ref={previewCanvasRef}
                  width={264}
                  height={252}
                  style={{ borderRadius: 5, border: '1px solid rgba(184,142,76,0.5)' }}
                />
                <div style={{ fontSize: 10.5, color: '#fde68a', fontWeight: 700, marginTop: 6 }}>
                  {appearance.gender === 'nam' ? 'Nam' : 'Nữ'} ·{' '}
                  <span style={{ color: getSect(sectId).accentColor }}>{getSect(sectId).sectTitle}</span> ·{' '}
                  <span style={{ color: getSect(sectId).faction === 'ma' ? '#fca5a5' : '#86efac' }}>
                    {getSect(sectId).faction === 'ma' ? 'Ma Đạo' : 'Chính Đạo'}
                  </span>
                </div>
                {/* Exact Mini Pixel 360° Box matching bottom-left of steps/21/media_0.png! */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    width: '100%',
                    marginTop: 6,
                    padding: '6px 8px',
                    borderRadius: 5,
                    background: 'rgba(9, 14, 24, 0.88)',
                    border: '1px solid rgba(184,142,76,0.4)',
                  }}
                >
                  <canvas
                    ref={miniPixelRef}
                    width={68}
                    height={92}
                    style={{ borderRadius: 4, border: '1px solid rgba(184,142,76,0.5)', imageRendering: 'pixelated', flexShrink: 0 }}
                  />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 10.5, fontWeight: 800, color: '#fde68a', marginBottom: 5 }}>
                      Pixel 360° · {['0°', '90°', '180°', '270°'][previewDirIdx]}
                    </div>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button className="xk-btn" style={{ padding: '3px 5px', fontSize: 10 }} onClick={() => setPreviewDirIdx((d) => (d + 3) % 4)}>
                        ‹ 90°
                      </button>
                      <button
                        className={`xk-btn ${previewAction === 'walk' ? 'xk-btn-jade' : ''}`}
                        style={{ padding: '3px 6px', fontSize: 10 }}
                        onClick={() => setPreviewAction((a) => (a === 'walk' ? 'idle' : 'walk'))}
                      >
                        {previewAction === 'walk' ? 'Bước đi' : 'Đứng'}
                      </button>
                      <button
                        className={`xk-btn ${previewAction === 'attack' ? 'xk-btn-gold' : ''}`}
                        style={{ padding: '3px 6px', fontSize: 10 }}
                        onClick={() => setPreviewAction((a) => (a === 'attack' ? 'walk' : 'attack'))}
                      >
                        Đánh
                      </button>
                      <button className="xk-btn" style={{ padding: '3px 5px', fontSize: 10 }} onClick={() => setPreviewDirIdx((d) => (d + 1) % 4)}>
                        90° ›
                      </button>
                    </div>
                  </div>
                </div>

                {/* Spirit Root Box */}
                <div
                  style={{
                    width: '100%',
                    marginTop: 10,
                    padding: 9,
                    borderRadius: 5,
                    background: 'rgba(10, 15, 25, 0.85)',
                    border: `1px solid ${spiritRoot.color}`,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 800, color: spiritRoot.color }}>
                      <img src="/assets/tvk/linh_can_root_node.png" alt="" style={{ width: 22, height: 22, imageRendering: 'pixelated' }} />
                      {spiritRoot.name}
                    </span>
                    <button
                      className="xk-btn"
                      style={{ padding: '2px 6px', fontSize: 10 }}
                      onClick={() => setSpiritRoot(rollRandomSpiritRoot())}
                    >
                      Tẩy Căn
                    </button>
                  </div>
                  <div style={{ fontSize: 10.5, color: '#cbd5e1', marginTop: 4, lineHeight: 1.35 }}>
                    Tu Vi ×{spiritRoot.tuViMult} · +{Math.round(spiritRoot.skillDmgBonus * 100)}% ST chiêu
                  </div>
                </div>
              </div>

              {/* Right: Appearance Presets, Styling & Sect */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', gap: 6 }}>
                  <input
                    className="xk-input"
                    value={charName}
                    onChange={(e) => setCharName(e.target.value)}
                    placeholder="Nhập Đạo Hiệu..."
                  />
                  <button
                    className="xk-btn"
                    onClick={() => setCharName(generateRandomDaoistName())}
                    title="Đặt tên ngẫu nhiên"
                  >
                    Ngẫu nhiên
                  </button>
                </div>

                {/* Exact 4 Creator Tabs matching steps/21/media_0.png! */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 5 }}>
                  <button className={`xk-btn ${creatorSubTab === 'preset' ? 'xk-btn-gold' : ''}`} style={{ padding: '6px 4px', fontSize: 11 }} onClick={() => setCreatorSubTab('preset')}>
                    Mẫu Đẹp
                  </button>
                  <button className={`xk-btn ${creatorSubTab === 'face' ? 'xk-btn-gold' : ''}`} style={{ padding: '6px 4px', fontSize: 11 }} onClick={() => setCreatorSubTab('face')}>
                    Dung Mạo
                  </button>
                  <button className={`xk-btn ${creatorSubTab === 'hair' ? 'xk-btn-gold' : ''}`} style={{ padding: '6px 4px', fontSize: 11 }} onClick={() => setCreatorSubTab('hair')}>
                    Tóc & Nhuộm
                  </button>
                  <button className={`xk-btn ${creatorSubTab === 'robe_sect' ? 'xk-btn-gold' : ''}`} style={{ padding: '6px 4px', fontSize: 11 }} onClick={() => setCreatorSubTab('robe_sect')}>
                    Y Phục & Đạo
                  </button>
                </div>

                {creatorSubTab === 'preset' && (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                      <button
                        className={`xk-btn ${appearance.gender === 'nam' ? 'xk-btn-gold' : ''}`}
                        onClick={() => {
                          if (appearance.gender !== 'nam') {
                            const firstMale = APPEARANCE_PRESETS.find((p) => p.appearance.gender === 'nam');
                            if (firstMale) {
                              setAppearance(firstMale.appearance);
                              setSectId(firstMale.defaultSectId);
                              return;
                            }
                          }
                          setAppearance((a) => ({ ...a, gender: 'nam' }));
                        }}
                      >
                        Nam
                      </button>
                      <button
                        className={`xk-btn ${appearance.gender === 'nu' ? 'xk-btn-gold' : ''}`}
                        onClick={() => {
                          if (appearance.gender !== 'nu') {
                            const firstFemale = APPEARANCE_PRESETS.find((p) => p.appearance.gender === 'nu');
                            if (firstFemale) {
                              setAppearance(firstFemale.appearance);
                              setSectId(firstFemale.defaultSectId);
                              return;
                            }
                          }
                          setAppearance((a) => ({ ...a, gender: 'nu' }));
                        }}
                      >
                        Nữ
                      </button>
                    </div>
                    <div className="preset-grid" style={{ maxHeight: 224, overflowY: 'auto' }}>
                      {APPEARANCE_PRESETS.map((p) => {
                        const isSelected =
                          p.appearance.gender === appearance.gender &&
                          p.appearance.hairStyle === appearance.hairStyle &&
                          p.appearance.hairColor === appearance.hairColor &&
                          p.appearance.robeColor === appearance.robeColor;
                        return (
                          <button
                            key={p.id}
                            className={`preset-card ${isSelected ? 'selected' : ''}`}
                            onClick={() => {
                              setAppearance(p.appearance);
                              setSectId(p.defaultSectId);
                            }}
                          >
                            <PresetAvatarThumb appearance={p.appearance} sectId={p.defaultSectId} />
                            <div>
                              <div style={{ fontWeight: 700, fontSize: 12, color: '#fde68a' }}>{p.name}</div>
                              <div style={{ fontSize: 10.5, color: '#94a3b8', marginTop: 2 }}>{p.subtitle}</div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}

                {creatorSubTab === 'face' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div>
                      <div style={{ fontSize: 11.5, color: '#fde68a', marginBottom: 5 }}>Sắc Da & Khí Chất</div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        {SKIN_SWATCHES.map((c) => (
                          <button
                            key={c}
                            onClick={() => setAppearance((a) => ({ ...a, skinColor: c }))}
                            style={{
                              width: 28, height: 28, borderRadius: 5, background: c,
                              border: appearance.skinColor === c ? '2px solid #fde047' : '1px solid #475569', cursor: 'pointer',
                            }}
                          />
                        ))}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: 11.5, color: '#fde68a', marginBottom: 5 }}>Màu Đồng Tử (Ánh Mắt)</div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        {['#2563eb', '#dc2626', '#0d9488', '#7c3aed', '#d97706', '#0f172a'].map((ec) => (
                          <button
                            key={ec}
                            onClick={() => setAppearance((a) => ({ ...a, eyeColor: ec }))}
                            style={{
                              width: 26, height: 26, borderRadius: '50%', background: ec,
                              border: appearance.eyeColor === ec ? '2px solid #fde047' : '1px solid #475569', cursor: 'pointer',
                            }}
                          />
                        ))}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: 11.5, color: '#fde68a', marginBottom: 5 }}>Mão Quan / Trâm Cài</div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        {['Không', 'Ngọc Quán', 'Kim Trâm', appearance.gender === 'nu' ? 'Hoa Trâm' : 'Ma Giác'].map((lbl, idx) => (
                          <button key={idx} className={`xk-btn ${appearance.crownStyle === idx ? 'xk-btn-gold' : ''}`} style={{ padding: '5px 9px', fontSize: 11 }} onClick={() => setAppearance((a) => ({ ...a, crownStyle: idx }))}>
                            {lbl}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {creatorSubTab === 'hair' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div>
                      <div style={{ fontSize: 11.5, color: '#fde68a', marginBottom: 5 }}>Kiểu Tóc Tiên Hiệp</div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {['Búi Đạo', 'Nửa Đầu', 'Xõa Dài', 'Hiệp Khách', 'Tiên Nữ', 'Song Búi'].map((lbl, idx) => (
                          <button key={lbl} className={`xk-btn ${appearance.hairStyle === idx ? 'xk-btn-gold' : ''}`} style={{ padding: '5px 9px', fontSize: 11 }} onClick={() => setAppearance((a) => ({ ...a, hairStyle: idx }))}>
                            {lbl}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: 11.5, color: '#fde68a', marginBottom: 5 }}>Nhuộm Sắc Tóc</div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        {HAIR_SWATCHES.map((c) => (
                          <button
                            key={c}
                            onClick={() => setAppearance((a) => ({ ...a, hairColor: c }))}
                            style={{
                              width: 28, height: 28, borderRadius: '50%', background: c,
                              border: appearance.hairColor === c ? '2px solid #fde047' : '1px solid #475569', cursor: 'pointer',
                            }}
                          />
                        ))}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: 11.5, color: '#fde68a', marginBottom: 5 }}>Tư Thế Binh Khí</div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className={`xk-btn ${appearance.weaponStance === 'hand' ? 'xk-btn-gold' : ''}`} onClick={() => setAppearance((a) => ({ ...a, weaponStance: 'hand' }))}>
                          Cầm Tay
                        </button>
                        <button className={`xk-btn ${appearance.weaponStance === 'fly' ? 'xk-btn-jade' : ''}`} onClick={() => setAppearance((a) => ({ ...a, weaponStance: 'fly' }))}>
                          Ngự Khí Bay
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {creatorSubTab === 'robe_sect' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                    <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                      {ROBE_SWATCHES.map((r) => (
                        <button
                          key={r.label}
                          className={`xk-btn ${appearance.robeColor === r.robe ? 'xk-btn-gold' : ''}`}
                          style={{ padding: '4px 8px', fontSize: 11 }}
                          onClick={() => setAppearance((a) => ({ ...a, robeColor: r.robe, trimColor: r.trim }))}
                        >
                          <span style={{ width: 9, height: 9, borderRadius: 2, background: r.robe, border: `2px solid ${r.trim}` }} />
                          {r.label}
                        </button>
                      ))}
                    </div>
                    <div className="preset-grid" style={{ maxHeight: 168, overflowY: 'auto' }}>
                      {SECTS.map((sec) => (
                        <button key={sec.id} className={`preset-card ${sectId === sec.id ? 'selected' : ''}`} onClick={() => setSectId(sec.id)}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                            <span style={{ fontWeight: 700, fontSize: 12, color: sec.accentColor }}>{sec.name}</span>
                            <span className={sec.faction === 'ma' ? 'tag-ma' : 'tag-chinh'}>{sec.faction === 'ma' ? 'Ma' : 'Chính'}</span>
                          </div>
                          <div style={{ fontSize: 10, color: '#cbd5e1', marginTop: 2 }}>{sec.sectTitle} · {sec.elementLabel}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {(() => {
                  const curSect = getSect(sectId);
                  const starterSk = curSect.skills[1];
                  const skIcon = getPixelIconUrl(
                    getSkillIconKey(starterSk.castKind, starterSk.element, starterSk.id),
                    starterSk.colorPrimary,
                    starterSk.colorSecondary
                  );
                  return (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 9,
                        padding: '7px 10px',
                        borderRadius: 5,
                        background: 'rgba(10, 17, 30, 0.9)',
                        border: `1px solid ${curSect.accentColor}88`,
                      }}
                    >
                      <img
                        src={skIcon}
                        alt={starterSk.name}
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: 4,
                          border: '1px solid #ecc97e',
                          imageRendering: 'pixelated',
                          flexShrink: 0,
                        }}
                      />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 11.5, fontWeight: 800, color: '#fde68a' }}>
                          [{curSect.name}] Chiêu Khởi Đầu [1]:{' '}
                          <span style={{ color: curSect.accentColor }}>{starterSk.name}</span>
                        </div>
                        <div style={{ fontSize: 10, color: '#cbd5e1', marginTop: 1, lineHeight: 1.35 }}>
                          {starterSk.desc} <span style={{ color: '#5eead4' }}>(Chiêu 2–6 lĩnh ngộ dần khi tu luyện)</span>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                <button
                  className="xk-btn xk-btn-gold xk-cta-gold"
                  disabled={loading || charName.trim().length < 2}
                  onClick={handleCreateChar}
                  style={{ marginTop: 'auto', padding: '12px 16px', fontSize: 14, fontWeight: 800 }}
                >
                  Khởi Tạo & Nhập Thanh Vân Giới
                </button>
              </div>
            </div>
          )}
        </div>
        </div>
      </div>

      {/* Bottom Legal Compliance Strip matching steps/10 & steps/21! */}
      <div
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          height: 28,
          background: 'rgba(8, 12, 20, 0.92)',
          borderTop: '1px solid rgba(184,142,76,0.35)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 14px',
          fontSize: 10.5,
          color: '#94a3b8',
          zIndex: 60,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ background: '#b91c1c', color: '#fff', padding: '0 4px', borderRadius: 2, fontWeight: 800, fontSize: 9.5 }}>18+</span>
          <span>Chơi quá 180 phút một ngày sẽ ảnh hưởng xấu đến sức khỏe · Thanh Vân Ký Online</span>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <span>Điều khoản</span>
          <span>Bảo mật</span>
          <span>Miễn trừ kỹ thuật</span>
        </div>
      </div>
    </>
  );
};

const PresetAvatarThumb: React.FC<{ appearance: Appearance; sectId?: SectId }> = ({ appearance, sectId }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
    const g = ctx.createRadialGradient(24, 24, 4, 24, 24, 28);
    g.addColorStop(0, '#1e3354');
    g.addColorStop(1, '#0d1628');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.imageSmoothingEnabled = false;
    // Exact 2x integer pixel portrait (24x24 art pixels -> 48x48 screen pixels, ZERO distortion!)
    const isMaPreset =
      appearance.robeColor === '#241826' ||
      appearance.robeColor === '#3d1522' ||
      appearance.robeColor === '#2d1424';
    const resolvedSect = sectId ?? (isMaPreset ? 'huyet_liem' : 'kiem');
    const sheet = getHeroPixelSheet(appearance, resolvedSect);
    ctx.drawImage(sheet, 12, 4, 24, 24, 0, 0, 48, 48);
  }, [appearance, sectId]);
  return (
    <canvas
      ref={ref}
      width={48}
      height={48}
      style={{
        borderRadius: 5,
        border: '1px solid rgba(236,201,126,0.55)',
        flexShrink: 0,
        imageRendering: 'pixelated',
      }}
    />
  );
};
