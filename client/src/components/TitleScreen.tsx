// ============================================================
// 像素冒险世界 - 标题界面
// 设计风格：16位SNES像素RPG，深蓝黑背景，金色标题
// 功能：新游戏命名、继续游戏（读档）
// ============================================================

import { useState, useEffect } from 'react';
import { hasAnySave, getSaveSlots, type SaveData } from '@/lib/saveSystem';

const TITLE_BG = 'https://d2xsxph8kpxj0f.cloudfront.net/310519663328498393/WxTSmA3XXsCsiQfJmaULtw/pixel-title-bg-NK6UXVLKvQnHb8hKo95taL.webp';

interface TitleScreenProps {
  onStart: (name: string, save?: SaveData | null) => void;
}

export default function TitleScreen({ onStart }: TitleScreenProps) {
  const [phase, setPhase] = useState<'title' | 'name' | 'load'>('title');
  const [playerName, setPlayerName] = useState('');
  const [blink, setBlink] = useState(true);
  const [nameError, setNameError] = useState('');
  const [hasSave, setHasSave] = useState(false);
  const [saveSlots, setSaveSlots] = useState<(SaveData | null)[]>([]);

  useEffect(() => {
    const t = setInterval(() => setBlink(b => !b), 600);
    setHasSave(hasAnySave());
    setSaveSlots(getSaveSlots());
    return () => clearInterval(t);
  }, []);

  const handleNewGame = () => {
    if (!playerName.trim()) { setNameError('请输入你的名字！'); return; }
    onStart(playerName.trim().slice(0, 8), null);
  };

  const handleLoadSave = (save: SaveData) => {
    onStart(save.playerName, save);
  };

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    return h > 0 ? `${h}小时${m}分` : `${m}分钟`;
  };

  const btnStyle = (primary: boolean): React.CSSProperties => ({
    background: primary ? '#7B2FBE' : 'transparent',
    border: primary ? '3px solid #FFD700' : '2px solid #555',
    color: primary ? '#FFD700' : '#888',
    padding: primary ? '10px 24px' : '8px 16px',
    fontSize: primary ? '10px' : '8px',
    fontFamily: '"Press Start 2P", monospace',
    cursor: 'pointer',
    letterSpacing: '1px',
    boxShadow: primary ? '3px 3px 0 #4A235A' : 'none',
    transition: 'transform 0.1s, box-shadow 0.1s',
  });

  return (
    <div
      className="relative flex flex-col items-center justify-center min-h-screen overflow-hidden"
      style={{ background: '#0A0A1A', fontFamily: '"Press Start 2P", monospace' }}
    >
      {/* 背景图 */}
      <div className="absolute inset-0" style={{
        backgroundImage: `url(${TITLE_BG})`, backgroundSize: 'cover',
        backgroundPosition: 'center', imageRendering: 'pixelated', opacity: 0.35,
      }} />

      {/* 像素网格叠加 */}
      <div className="absolute inset-0" style={{
        backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 31px, rgba(0,0,0,0.15) 31px, rgba(0,0,0,0.15) 32px), repeating-linear-gradient(90deg, transparent, transparent 31px, rgba(0,0,0,0.15) 31px, rgba(0,0,0,0.15) 32px)',
        pointerEvents: 'none',
      }} />

      {/* 内容区 */}
      <div className="relative z-10 flex flex-col items-center gap-6 px-4">
        {/* 游戏标题 */}
        <div className="flex flex-col items-center gap-2">
          <div style={{
            fontSize: 'clamp(10px, 3vw, 18px)', color: '#FFD700',
            textShadow: '3px 3px 0 #8B4513, -1px -1px 0 #8B4513, 1px -1px 0 #8B4513, -1px 1px 0 #8B4513',
            letterSpacing: '4px', textAlign: 'center',
          }}>★ PIXEL WORLD ★</div>
          <div style={{ fontSize: 'clamp(8px, 2vw, 12px)', color: '#7EC850', letterSpacing: '2px', textShadow: '2px 2px 0 #1B5E20' }}>
            像素冒险世界
          </div>
        </div>

        <div style={{ color: '#4A235A', fontSize: '10px', letterSpacing: '2px' }}>══════════════════</div>

        {/* 主面板 */}
        <div style={{
          background: 'rgba(10,10,26,0.92)', border: '3px solid #4A235A',
          boxShadow: '0 0 0 2px #7B2FBE, inset 0 0 20px rgba(74,35,90,0.3)',
          padding: '24px 32px', minWidth: '280px', maxWidth: '420px', width: '100%',
        }}>
          {/* ===== 标题主界面 ===== */}
          {phase === 'title' && (
            <div className="flex flex-col items-center gap-5">
              <div className="flex gap-4 justify-center">
                {['🧙', '🛒', '🌸', '⚔️', '🌾', '✨'].map((emoji, i) => (
                  <div key={i} style={{ fontSize: '20px', animation: `float ${1 + i * 0.2}s ease-in-out infinite alternate` }}>
                    {emoji}
                  </div>
                ))}
              </div>
              <div style={{ color: '#FFFDE7', fontSize: '9px', lineHeight: '2', textAlign: 'center' }}>
                <div>探索像素世界</div>
                <div style={{ color: '#7EC850', marginTop: '4px' }}>与NPC交谈 · 发现秘密</div>
                <div style={{ color: '#FFD700', marginTop: '4px', fontSize: '7px' }}>NPC 会记住你的名字！</div>
              </div>
              <button onClick={() => setPhase('name')} style={btnStyle(true)}>
                {blink ? '▶ 新游戏' : '  新游戏'}
              </button>
              {hasSave && (
                <button onClick={() => setPhase('load')} style={{
                  ...btnStyle(false),
                  border: '2px solid #7B2FBE', color: '#FFFDE7', padding: '8px 20px',
                }}>
                  📂 继续游戏
                </button>
              )}
              <div style={{ color: '#555', fontSize: '7px', textAlign: 'center', lineHeight: '2' }}>
                <div>WASD / 方向键 移动 · E 对话</div>
                <div>F5 存档 · F6 读档</div>
              </div>
            </div>
          )}

          {/* ===== 新游戏命名 ===== */}
          {phase === 'name' && (
            <div className="flex flex-col items-center gap-5">
              <div style={{ color: '#FFD700', fontSize: '10px', letterSpacing: '1px' }}>输入你的名字</div>
              <div style={{ position: 'relative', width: '100%' }}>
                <input
                  type="text" value={playerName}
                  onChange={e => { setPlayerName(e.target.value.slice(0, 8)); setNameError(''); }}
                  onKeyDown={e => e.key === 'Enter' && handleNewGame()}
                  placeholder="冒险者..." maxLength={8} autoFocus
                  style={{
                    background: '#0A0A1A', border: '2px solid #7B2FBE', color: '#FFFDE7',
                    padding: '10px 12px', fontSize: '11px', fontFamily: '"Press Start 2P", monospace',
                    width: '100%', outline: 'none', letterSpacing: '2px',
                  }}
                />
                <div style={{ color: '#555', fontSize: '7px', marginTop: '4px', textAlign: 'right' }}>
                  {playerName.length}/8
                </div>
              </div>
              {nameError && <div style={{ color: '#E53935', fontSize: '8px' }}>{nameError}</div>}
              <div className="flex gap-3 w-full">
                <button onClick={() => setPhase('title')} style={{ ...btnStyle(false), flex: 1 }}>← 返回</button>
                <button onClick={handleNewGame} style={{ ...btnStyle(true), flex: 2 }}>出发！▶</button>
              </div>
            </div>
          )}

          {/* ===== 读档界面 ===== */}
          {phase === 'load' && (
            <div className="flex flex-col gap-3">
              <div style={{ color: '#FFD700', fontSize: '10px', letterSpacing: '1px', textAlign: 'center', marginBottom: '4px' }}>
                📂 选择存档
              </div>
              {saveSlots.map((slot, i) => (
                <div
                  key={i}
                  onClick={() => slot && handleLoadSave(slot)}
                  style={{
                    background: slot ? 'rgba(123,47,190,0.2)' : 'rgba(255,255,255,0.03)',
                    border: `2px solid ${slot ? '#7B2FBE' : '#333'}`,
                    padding: '12px', cursor: slot ? 'pointer' : 'default',
                    transition: 'all 0.15s',
                  }}
                  onMouseEnter={e => slot && ((e.currentTarget as HTMLDivElement).style.background = 'rgba(123,47,190,0.35)')}
                  onMouseLeave={e => slot && ((e.currentTarget as HTMLDivElement).style.background = 'rgba(123,47,190,0.2)')}
                >
                  <div style={{ color: '#FFFDE7', fontSize: '8px', marginBottom: slot ? '6px' : '0' }}>
                    档位 {i + 1}
                  </div>
                  {slot ? (
                    <div style={{ color: '#AAA', fontSize: '7px', lineHeight: '2' }}>
                      <div style={{ color: '#FFD700' }}>勇者：{slot.playerName}</div>
                      <div>游玩：{formatTime(slot.playTime)}</div>
                      <div>已认识 {Object.values(slot.npcMetStatus || {}).filter(Boolean).length} 位村民</div>
                      <div style={{ color: '#555' }}>{slot.savedAt}</div>
                    </div>
                  ) : (
                    <div style={{ color: '#444', fontSize: '7px' }}>— 空档位 —</div>
                  )}
                </div>
              ))}
              <button onClick={() => setPhase('title')} style={{ ...btnStyle(false), marginTop: '4px' }}>← 返回</button>
            </div>
          )}
        </div>

        <div style={{ color: '#333', fontSize: '7px', letterSpacing: '1px' }}>© 2026 PIXEL WORLD · MANUS</div>
      </div>

      <style>{`
        @keyframes float { from { transform: translateY(0); } to { transform: translateY(-6px); } }
      `}</style>
    </div>
  );
}
