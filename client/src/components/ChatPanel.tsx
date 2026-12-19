import React, { useEffect, useRef, useState } from 'react';
import type { ChatChannel, ChatMessage } from '../../../shared/types.js';

interface ChatPanelProps {
  messages: ChatMessage[];
  open: boolean;
  unread: number;
  currentChannelNum: number;
  onToggleOpen: () => void;
  onOpenWiki: () => void;
  onOpenStory: () => void;
  onSend: (channel: 'khu' | 'doi' | 'the_gioi' | 'bang', text: string, shareCoords?: boolean) => void;
}

export const ChatPanel: React.FC<ChatPanelProps> = ({
  messages,
  open,
  unread,
  currentChannelNum,
  onToggleOpen,
  onOpenWiki,
  onOpenStory,
  onSend,
}) => {
  const [filterTab, setFilterTab] = useState<'all' | ChatChannel>('all');
  const [sendChannel, setSendChannel] = useState<'khu' | 'doi' | 'the_gioi' | 'bang'>('the_gioi');
  const [expanded, setExpanded] = useState(false);
  const [input, setInput] = useState('');
  const listRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const visibleMessages = messages.filter((m) => (filterTab === 'all' ? true : m.channel === filterTab));

  useEffect(() => {
    if (open && listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [open, visibleMessages.length]);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    onSend(sendChannel, input.trim(), false);
    setInput('');
  };

  if (!open) {
    return (
      <div className="hud-bottom-left" style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-start' }}>
        <button className="xk-panel xk-btn" onClick={onToggleOpen} style={{ padding: '6px 11px', gap: 7 }}>
          <span
            style={{
              width: 17,
              height: 17,
              borderRadius: 3,
              background: '#0b0f19',
              border: '1px solid #c7984b',
              color: '#fde68a',
              fontSize: 10.5,
              fontWeight: 900,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            T
          </span>
          <span style={{ color: '#f8fafc', fontWeight: 700, fontSize: 12 }}>Chat KTG</span>
          {unread > 0 && (
            <span
              style={{
                background: '#dc2626',
                color: '#fff',
                borderRadius: 99,
                padding: '1px 6px',
                fontSize: 10,
                fontWeight: 800,
              }}
            >
              {unread}
            </span>
          )}
        </button>
        <div style={{ display: 'flex', gap: 10, paddingLeft: 2 }}>
          <button
            className="floating-icon-btn"
            style={{ padding: 0 }}
            onClick={onOpenStory}
            title="Tiểu Thuyết Chính Tuyến 16 Chương & Kỳ Ngộ [L]"
          >
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 7,
                background: 'rgba(12, 18, 30, 0.9)',
                border: '1.5px solid #ecc97e',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <img src="/assets/tvk/image (13).png" alt="" style={{ width: 24, height: 24, imageRendering: 'pixelated' }} />
            </div>
            <span style={{ fontSize: 10 }}>Cốt Truyện</span>
          </button>
          <button
            className="floating-icon-btn"
            style={{ padding: 0 }}
            onClick={onOpenWiki}
            title="Bách Khoa Tu Tiên"
          >
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 7,
                background: 'rgba(12, 18, 30, 0.9)',
                border: '1.5px solid #93c5fd',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <img src="/assets/tvk/image (12).png" alt="" style={{ width: 24, height: 24, imageRendering: 'pixelated' }} />
            </div>
            <span style={{ fontSize: 10 }}>Bách Khoa</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="hud-bottom-left" style={{ bottom: 60 }}>
      {/* Perched top-right quick bar matching steps/127/media_0.png ("Vị trí | Phóng to | Thu") */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: -7, zIndex: 2, paddingRight: 4 }}>
        <div
          className="xk-panel"
          style={{
            display: 'flex',
            gap: 3,
            padding: '2px 5px',
            borderBottomLeftRadius: 0,
            borderBottomRightRadius: 0,
          }}
        >
          <button
            className="xk-btn"
            style={{ padding: '1px 6px', fontSize: 10, border: 'none', background: 'transparent' }}
            onClick={() => onSend(sendChannel, '', true)}
            title="Gửi tọa độ hiện tại lên chat"
          >
            Vị trí
          </button>
          <button
            className="xk-btn"
            style={{ padding: '1px 6px', fontSize: 10, border: 'none', background: 'transparent' }}
            onClick={() => setExpanded((v) => !v)}
          >
            {expanded ? 'Gọn' : 'Phóng to'}
          </button>
          <button
            className="xk-btn"
            style={{ padding: '1px 6px', fontSize: 10, border: 'none', background: 'transparent' }}
            onClick={onToggleOpen}
          >
            Thu
          </button>
        </div>
      </div>
      <div className="xk-panel chat-panel" style={expanded ? { width: 410, height: 340 } : undefined}>

        <div className="chat-tabs">
          {(
            [
              { id: 'all', label: 'Tất cả' },
              { id: 'khu', label: 'Khu' },
              { id: 'doi', label: 'Đội' },
              { id: 'the_gioi', label: 'Thế giới' },
              { id: 'bang', label: 'Bang' },
              { id: 'thong_bao', label: 'Thông báo' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              className={`chat-tab ${filterTab === t.id ? 'active' : ''}`}
              onClick={() => setFilterTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="chat-messages" ref={listRef}>
          {visibleMessages.map((m) => (
            <div
              key={m.id}
              className={`chat-msg-card ${m.channel === 'thong_bao' || m.channel === 'he_thong' ? 'sys' : ''}`}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 2 }}>
                <span
                  style={{
                    fontSize: 9.5,
                    fontWeight: 800,
                    padding: '0 4px',
                    borderRadius: 2,
                    background:
                      m.channel === 'the_gioi'
                        ? 'rgba(245,158,11,0.28)'
                        : m.channel === 'thong_bao'
                          ? 'rgba(220,38,38,0.4)'
                          : 'rgba(45,212,191,0.24)',
                    color: m.channel === 'the_gioi' ? '#fde047' : m.channel === 'thong_bao' ? '#fecaca' : '#5eead4',
                  }}
                >
                  {m.channel === 'the_gioi' ? 'TG' : m.channel === 'khu' ? 'Khu' : m.channel === 'doi' ? 'Đội' : m.channel === 'bang' ? 'Bang' : 'TB'}
                </span>
                <img
                  src={m.senderFaction === 'ma' ? '/assets/tvk/chat_avatar_frame_gold.png' : '/assets/tvk/chat_avatar_frame_jade.png'}
                  alt=""
                  style={{ width: 15, height: 15, imageRendering: 'pixelated', flexShrink: 0 }}
                />
                <span style={{ fontWeight: 700, color: m.senderFaction === 'ma' ? '#fca5a5' : '#93c5fd' }}>
                  {m.senderName}
                </span>
                {m.senderRealm && <span style={{ fontSize: 10, color: '#94a3b8' }}>({m.senderRealm})</span>}
              </div>
              <div style={{ color: '#e2e8f0', wordBreak: 'break-word' }}>{m.text}</div>
              {m.coords && (
                <div style={{ fontSize: 10.5, color: '#2dd4bf', marginTop: 2 }}>
                  [{m.coords.mapName} ({m.coords.x}, {m.coords.y})]
                </div>
              )}
            </div>
          ))}
        </div>

        <form className="chat-input-row" onSubmit={handleSubmit}>
          <button
            type="button"
            className="xk-btn"
            style={{ padding: '4px 7px', fontSize: 10.5, flexShrink: 0 }}
            onClick={() =>
              setSendChannel((c) =>
                c === 'the_gioi' ? 'khu' : c === 'khu' ? 'doi' : c === 'doi' ? 'bang' : 'the_gioi'
              )
            }
          >
            {sendChannel === 'the_gioi' ? 'Thế giới' : sendChannel === 'khu' ? `Khu ${currentChannelNum}` : sendChannel === 'doi' ? 'Đội' : 'Bang'}
          </button>
          <input
            ref={inputRef}
            id="chat-ktg-input"
            name="chatMessage"
            aria-label="Tin nhắn Chat KTG"
            className="xk-input"
            style={{ padding: '5px 8px', fontSize: 12 }}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onToggleOpen();
            }}
            placeholder="Nhập tin nhắn... [Enter gửi · Esc đóng]"
          />
          <button type="submit" className="xk-btn xk-btn-gold" style={{ padding: '4px 8px' }} title="Gửi tin nhắn">
            <img src="/assets/tvk/chat_send_arrow_gold.png" alt="Gửi" style={{ width: 16, height: 16, imageRendering: 'pixelated' }} />
          </button>
        </form>
      </div>
    </div>
  );
};
