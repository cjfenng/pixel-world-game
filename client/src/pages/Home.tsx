// ============================================================
// 像素冒险世界 - 主页面
// 设计风格：16位SNES像素RPG，深蓝黑背景
// ============================================================

import { useState } from 'react';
import TitleScreen from '@/components/TitleScreen';
import PixelGame from '@/components/PixelGame';
import type { SaveData } from '@/lib/saveSystem';

export default function Home() {
  const [gameState, setGameState] = useState<'title' | 'playing'>('title');
  const [playerName, setPlayerName] = useState('');
  const [initialSave, setInitialSave] = useState<SaveData | null>(null);

  const handleStart = (name: string, save?: SaveData | null) => {
    setPlayerName(name);
    setInitialSave(save ?? null);
    setGameState('playing');
  };

  if (gameState === 'title') {
    return <TitleScreen onStart={handleStart} />;
  }

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center"
      style={{
        background: 'radial-gradient(ellipse at center, #1A1A2E 0%, #0A0A14 100%)',
        fontFamily: '"Press Start 2P", monospace',
        padding: '8px',
      }}
    >
      {/* 顶部标题栏 */}
      <div
        className="flex items-center justify-between w-full mb-3"
        style={{
          maxWidth: '720px', width: '100%',
          padding: '6px 12px', background: 'rgba(26,26,46,0.9)', border: '2px solid #4A235A',
        }}
      >
        <div style={{ color: '#FFD700', fontSize: '9px', letterSpacing: '2px' }}>★ PIXEL WORLD</div>
        <div style={{ color: '#7EC850', fontSize: '8px' }}>勇者：{playerName}</div>
        <button
          onClick={() => setGameState('title')}
          style={{
            background: 'transparent', border: '1px solid #555', color: '#888',
            padding: '3px 8px', fontSize: '7px', fontFamily: '"Press Start 2P", monospace', cursor: 'pointer',
          }}
        >退出</button>
      </div>

      {/* 游戏主体 */}
      <PixelGame playerName={playerName} initialSave={initialSave} />

      {/* 底部状态栏 */}
      <div
        className="flex items-center justify-center gap-6 w-full mt-3"
        style={{
          maxWidth: '720px', width: '100%',
          padding: '6px 12px', background: 'rgba(26,26,46,0.9)', border: '2px solid #4A235A',
          fontSize: '7px', color: '#888',
        }}
      >
        <span style={{ color: '#7EC850' }}>🌿 像素村</span>
        <span>·</span>
        <span>F5 存档 · F6 读档</span>
        <span>·</span>
        <span style={{ color: '#FFD700' }}>6位NPC等待你</span>
      </div>
    </div>
  );
}
