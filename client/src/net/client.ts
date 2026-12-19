import type { Appearance, CharacterSummary, ClientMessage, SectId, ServerMessage } from '../../../shared/types.js';

export interface AuthResponse {
  token: string;
  user: { id: string; username: string; isGuest: boolean };
  characterId?: string;
  characters: CharacterSummary[];
}

async function readApiJson<T>(res: Response, fallbackMsg: string): Promise<T> {
  let data: (T & { error?: string }) | null = null;
  try {
    data = (await res.json()) as T & { error?: string };
  } catch {
    throw new Error(res.ok ? fallbackMsg : `${fallbackMsg} (HTTP ${res.status})`);
  }
  if (!res.ok) {
    throw new Error(data?.error || fallbackMsg);
  }
  return data;
}

export async function apiRegister(username: string, password: string): Promise<AuthResponse> {
  let res: Response;
  try {
    res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
  } catch {
    throw new Error('Không thể kết nối máy chủ Thanh Vân Ký. Vui lòng thử lại.');
  }
  return readApiJson<AuthResponse>(res, 'Đăng ký thất bại.');
}

export async function apiLogin(username: string, password: string): Promise<AuthResponse> {
  let res: Response;
  try {
    res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
  } catch {
    throw new Error('Không thể kết nối máy chủ Thanh Vân Ký. Vui lòng thử lại.');
  }
  return readApiJson<AuthResponse>(res, 'Đăng nhập thất bại.');
}

export async function apiGuestLogin(): Promise<AuthResponse> {
  let res: Response;
  try {
    res = await fetch('/api/auth/guest', { method: 'POST' });
  } catch {
    throw new Error('Không thể kết nối máy chủ Thanh Vân Ký.');
  }
  return readApiJson<AuthResponse>(res, 'Không thể vào nhanh với tư cách khách.');
}

export async function apiGetMe(token: string): Promise<Omit<AuthResponse, 'token'>> {
  const res = await fetch('/api/auth/me', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return readApiJson<Omit<AuthResponse, 'token'>>(res, 'Phiên đã hết hạn.');
}

export async function apiCreateCharacter(
  token: string,
  payload: { name: string; sectId: SectId; appearance: Appearance; spiritRootId: string }
): Promise<{ characterId: string; characters: CharacterSummary[] }> {
  let res: Response;
  try {
    res = await fetch('/api/characters', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error('Không thể kết nối máy chủ khi tạo nhân vật.');
  }
  return readApiJson<{ characterId: string; characters: CharacterSummary[] }>(res, 'Không thể tạo nhân vật.');
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  sectId: SectId;
  faction: 'chinh' | 'ma';
  realmIndex: number;
  realmSubStage: number;
  mobsKilled: number;
  linhThach: number;
  tienKhuFloor?: number;
  petLevel?: number;
  combatPower: number;
}

export async function apiGetLeaderboard(): Promise<LeaderboardEntry[]> {
  const res = await fetch('/api/leaderboard');
  const data = await res.json();
  return data.entries ?? [];
}

export class GameSocket {
  private ws: WebSocket | null = null;
  private listeners = new Set<(msg: ServerMessage) => void>();
  private statusListeners = new Set<(connected: boolean) => void>();
  private token = '';
  private characterId = '';
  private shouldReconnect = false;
  private reconnectTimer: number | null = null;

  public connect(token: string, characterId: string): void {
    this.token = token;
    this.characterId = characterId;
    this.shouldReconnect = true;
    this.open();
  }

  public disconnect(): void {
    this.shouldReconnect = false;
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }
  }

  private open(): void {
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // ignore
      }
    }
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${window.location.host}/ws`;
    const ws = new WebSocket(url);
    this.ws = ws;

    ws.onopen = () => {
      this.emitStatus(true);
      this.send({ type: 'auth', token: this.token, characterId: this.characterId });
    };

    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(String(ev.data)) as ServerMessage;
        for (const fn of this.listeners) fn(msg);
      } catch {
        // ignore malformed packets
      }
    };

    ws.onclose = () => {
      this.emitStatus(false);
      if (this.shouldReconnect) {
        this.reconnectTimer = window.setTimeout(() => this.open(), 1800);
      }
    };

    ws.onerror = () => {
      // handled by close
    };
  }

  public send(msg: ClientMessage): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  public onMessage(fn: (msg: ServerMessage) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  public onStatus(fn: (connected: boolean) => void): () => void {
    this.statusListeners.add(fn);
    return () => this.statusListeners.delete(fn);
  }

  private emitStatus(connected: boolean): void {
    for (const fn of this.statusListeners) fn(connected);
  }
}

export const gameSocket = new GameSocket();
