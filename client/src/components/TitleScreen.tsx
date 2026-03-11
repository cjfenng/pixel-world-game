// ============================================================
// 像素冒险世界 - 标题界面
// 设计风格：16位SNES像素RPG，深蓝黑背景，金色标题
// ============================================================

import { useState, useEffect } from 'react';

const TITLE_BG = 'https://d2xsxph8kpxj0f.cloudfront.net/310519663328498393/WxTSmA3XXsCsiQfJmaULtw/pixel-title-bg-NK6UXVLKvQnHb8hKo95taL.webp';

interface TitleScreenProps {
  onStart: (name: string) => void;
}

export default function TitleScreen({ onStart }: TitleScreenProps) {
  const [phase, setPhase] = useState<'title' | 'name'>('title');
  const [playerName, setPlayerName] = useState('');
  const [blink, setBlink] = useState(true);
  const [nameError, setNameError] = useState('');

  useEffect(() => {
    const t = setInterval(() => setBlink(b => !b), 600);
    return () => clearInterval(t);
  }, []);

  const handleStart = () => {
    if (phase === 'title') {
      setPhase('name');
      return;
    }
    if (!playerName.trim()) {
      setNameError('请输入你的名字！');
      return;
    }
    onStart(playerName.trim().slice(0, 8));
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleStart();
  };

  return (
    <div
      className="relative flex flex-col items-center justify-center min-h-screen overflow-hidden"
      style={{ background: '#0A0A1A', fontFamily: '"Press Start 2P", monospace' }}
    >
      {/* 背景图 */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `url(${TITLE_BG})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          imageRendering: 'pixelated',
          opacity: 0.35,
        }}
      />

      {/* 像素网格叠加 */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 31px, rgba(0,0,0,0.15) 31px, rgba(0,0,0,0.15) 32px), repeating-linear-gradient(90deg, transparent, transparent 31px, rgba(0,0,0,0.15) 31px, rgba(0,0,0,0.15) 32px)',
          pointerEvents: 'none',
        }}
      />

      {/* 内容区 */}
      <div className="relative z-10 flex flex-col items-center gap-6 px-4">
        {/* 游戏标题 */}
        <div className="flex flex-col items-center gap-2">
          <div
            style={{
              fontSize: 'clamp(10px, 3vw, 18px)',
              color: '#FFD700',
              textShadow: '3px 3px 0 #8B4513, -1px -1px 0 #8B4513, 1px -1px 0 #8B4513, -1px 1px 0 #8B4513',
              letterSpacing: '4px',
              textAlign: 'center',
            }}
          >
            ★ PIXEL WORLD ★
          </div>
          <div
            style={{
              fontSize: 'clamp(8px, 2vw, 12px)',
              color: '#7EC850',
              letterSpacing: '2px',
              textShadow: '2px 2px 0 #1B5E20',
            }}
          >
            像素冒险世界
          </div>
        </div>

        {/* 装饰分割线 */}
        <div style={{ color: '#4A235A', fontSize: '10px', letterSpacing: '2px' }}>
          ══════════════════
        </div>

        {/* 主面板 */}
        <div
          style={{
            background: 'rgba(10,10,26,0.92)',
            border: '3px solid #4A235A',
            boxShadow: '0 0 0 2px #7B2FBE, inset 0 0 20px rgba(74,35,90,0.3)',
            padding: '24px 32px',
            minWidth: '280px',
            maxWidth: '400px',
            width: '100%',
          }}
        >
          {phase === 'title' ? (
            <div className="flex flex-col items-center gap-6">
              {/* 像素角色预览 */}
              <div className="flex gap-4 justify-center">
                {['🧙', '🛒', '🌸', '⚔️', '🌾', '✨'].map((emoji, i) => (
                  <div
                    key={i}
                    style={{
                      fontSize: '20px',
                      animation: `float ${1 + i * 0.2}s ease-in-out infinite alternate`,
                    }}
                  >
                    {emoji}
                  </div>
                ))}
              </div>

              <div style={{ color: '#FFFDE7', fontSize: '9px', lineHeight: '2', textAlign: 'center' }}>
                <div>探索像素世界</div>
                <div style={{ color: '#7EC850', marginTop: '4px' }}>与NPC交谈 · 发现秘密</div>
              </div>

              {/* 开始按钮 */}
              <button
                onClick={handleStart}
                style={{
                  background: '#7B2FBE',
                  border: '3px solid #FFD700',
                  color: '#FFD700',
                  padding: '10px 24px',
                  fontSize: '10px',
                  fontFamily: '"Press Start 2P", monospace',
                  cursor: 'pointer',
                  letterSpacing: '2px',
                  boxShadow: '3px 3px 0 #4A235A',
                  transition: 'transform 0.1s, box-shadow 0.1s',
                }}
                onMouseEnter={e => {
                  (e.target as HTMLButtonElement).style.transform = 'translate(-1px, -1px)';
                  (e.target as HTMLButtonElement).style.boxShadow = '4px 4px 0 #4A235A';
                }}
                onMouseLeave={e => {
                  (e.target as HTMLButtonElement).style.transform = '';
                  (e.target as HTMLButtonElement).style.boxShadow = '3px 3px 0 #4A235A';
                }}
              >
                {blink ? '▶ 开始游戏' : '  开始游戏'}
              </button>

              <div style={{ color: '#555', fontSize: '7px' }}>
                WASD / 方向键 移动 · E 对话
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-5">
              <div style={{ color: '#FFD700', fontSize: '10px', letterSpacing: '1px' }}>
                输入你的名字
              </div>

              <div style={{ position: 'relative', width: '100%' }}>
                <input
                  type="text"
                  value={playerName}
                  onChange={e => {
                    setPlayerName(e.target.value.slice(0, 8));
                    setNameError('');
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder="冒险者..."
                  maxLength={8}
                  autoFocus
                  style={{
                    background: '#0A0A1A',
                    border: '2px solid #7B2FBE',
                    color: '#FFFDE7',
                    padding: '10px 12px',
                    fontSize: '11px',
                    fontFamily: '"Press Start 2P", monospace',
                    width: '100%',
                    outline: 'none',
                    letterSpacing: '2px',
                  }}
                />
                <div style={{ color: '#555', fontSize: '7px', marginTop: '4px', textAlign: 'right' }}>
                  {playerName.length}/8
                </div>
              </div>

              {nameError && (
                <div style={{ color: '#E53935', fontSize: '8px' }}>{nameError}</div>
              )}

              <div className="flex gap-3 w-full">
                <button
                  onClick={() => setPhase('title')}
                  style={{
                    flex: 1,
                    background: 'transparent',
                    border: '2px solid #555',
                    color: '#888',
                    padding: '8px',
                    fontSize: '8px',
                    fontFamily: '"Press Start 2P", monospace',
                    cursor: 'pointer',
                  }}
                >
                  ← 返回
                </button>
                <button
                  onClick={handleStart}
                  style={{
                    flex: 2,
                    background: '#7B2FBE',
                    border: '3px solid #FFD700',
                    color: '#FFD700',
                    padding: '8px',
                    fontSize: '9px',
                    fontFamily: '"Press Start 2P", monospace',
                    cursor: 'pointer',
                    boxShadow: '3px 3px 0 #4A235A',
                  }}
                >
                  出发！▶
                </button>
              </div>
            </div>
          )}
        </div>

        {/* 版权信息 */}
        <div style={{ color: '#333', fontSize: '7px', letterSpacing: '1px' }}>
          © 2026 PIXEL WORLD · MANUS
        </div>
      </div>

      <style>{`
        @keyframes float {
          from { transform: translateY(0); }
          to { transform: translateY(-6px); }
        }
      `}</style>
    </div>
  );
}
