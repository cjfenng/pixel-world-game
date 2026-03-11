// ============================================================
// 像素冒险世界 - 主游戏组件
// 功能：角色移动、NPC对话（记住玩家名字）、存档/读档系统
// ============================================================

import { useEffect, useRef, useCallback, useState } from 'react';
import { Direction, PlayerState, NPC } from '@/lib/gameTypes';
import { TILE_SIZE, MAP_COLS, MAP_ROWS, NPCS, buildCollisionMap } from '@/lib/mapData';
import { renderMap, drawPlayer, drawNPC } from '@/lib/gameRenderer';
import { saveGame, loadGame, getSaveSlots, deleteSave, type SaveData } from '@/lib/saveSystem';

const VIEWPORT_COLS = 22;
const VIEWPORT_ROWS = 16;
const VIEWPORT_W = VIEWPORT_COLS * TILE_SIZE;
const VIEWPORT_H = VIEWPORT_ROWS * TILE_SIZE;
const PLAYER_SPEED = 2;
const NPC_INTERACT_DISTANCE = 1.5;

interface DialogueState {
  open: boolean;
  npc: NPC | null;
  pageIndex: number;
  displayText: string;
  isTyping: boolean;
  lines: string[];
}

interface SavePanelState {
  open: boolean;
  mode: 'save' | 'load';
  message: string;
}

export default function PixelGame({
  playerName,
  initialSave,
}: {
  playerName: string;
  initialSave?: SaveData | null;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const keysRef = useRef<Set<string>>(new Set());

  const playerRef = useRef<PlayerState>({
    x: initialSave?.playerX ?? 19 * TILE_SIZE + 4,
    y: initialSave?.playerY ?? 10 * TILE_SIZE + 4,
    tileX: initialSave?.playerTileX ?? 19,
    tileY: initialSave?.playerTileY ?? 10,
    direction: (initialSave?.playerDirection ?? 'down') as Direction,
    isMoving: false,
    animFrame: 0,
    name: playerName,
  });

  const cameraRef = useRef({ x: 0, y: 0 });
  const collisionMapRef = useRef(buildCollisionMap());
  const npcsRef = useRef<NPC[]>(
    NPCS.map(n => ({
      ...n,
      currentDialogueIndex: 0,
      metPlayer: initialSave?.npcMetStatus?.[n.id] ?? false,
    }))
  );
  const rafRef = useRef<number>(0);
  const frameCountRef = useRef(0);
  const dialogueTypeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const playTimeRef = useRef<number>(initialSave?.playTime ?? 0);
  const playTimeTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [dialogue, setDialogue] = useState<DialogueState>({
    open: false, npc: null, pageIndex: 0, displayText: '', isTyping: false, lines: [],
  });
  const dialogueRef = useRef(dialogue);
  dialogueRef.current = dialogue;

  const [savePanel, setSavePanel] = useState<SavePanelState>({ open: false, mode: 'save', message: '' });
  const savePanelRef = useRef(savePanel);
  savePanelRef.current = savePanel;

  const [saveSlots, setSaveSlots] = useState<(SaveData | null)[]>(() => getSaveSlots());

  // 计时器
  useEffect(() => {
    playTimeTimerRef.current = setInterval(() => { playTimeRef.current += 1; }, 1000);
    return () => { if (playTimeTimerRef.current) clearInterval(playTimeTimerRef.current); };
  }, []);

  // 替换 {name} 占位符
  const replaceName = useCallback((text: string) => text.replace(/\{name\}/g, playerName), [playerName]);

  // 打字机效果
  const typeText = useCallback((text: string) => {
    if (dialogueTypeTimerRef.current) clearTimeout(dialogueTypeTimerRef.current);
    let i = 0;
    setDialogue(d => ({ ...d, displayText: '', isTyping: true }));
    const type = () => {
      i++;
      setDialogue(d => ({ ...d, displayText: text.slice(0, i) }));
      if (i < text.length) {
        dialogueTypeTimerRef.current = setTimeout(type, 28);
      } else {
        setDialogue(d => ({ ...d, isTyping: false }));
      }
    };
    dialogueTypeTimerRef.current = setTimeout(type, 28);
  }, []);

  // 开始对话
  const startDialogue = useCallback((npc: NPC) => {
    const freshNpc = npcsRef.current.find(n => n.id === npc.id)!;
    const rawLines = (freshNpc.metPlayer && freshNpc.dialogues2 && freshNpc.dialogues2.length > 0)
      ? freshNpc.dialogues2
      : freshNpc.dialogues;
    const lines = rawLines.map(l => replaceName(l.text));
    setDialogue({ open: true, npc: freshNpc, pageIndex: 0, displayText: '', isTyping: true, lines });
    typeText(lines[0]);
  }, [typeText, replaceName]);

  // 推进对话
  const advanceDialogue = useCallback(() => {
    const d = dialogueRef.current;
    if (!d.open || !d.npc) return;
    if (d.isTyping) {
      if (dialogueTypeTimerRef.current) clearTimeout(dialogueTypeTimerRef.current);
      setDialogue(prev => ({ ...prev, displayText: prev.lines[prev.pageIndex], isTyping: false }));
      return;
    }
    const nextIndex = d.pageIndex + 1;
    if (nextIndex >= d.lines.length) {
      const npc = npcsRef.current.find(n => n.id === d.npc!.id);
      if (npc) npc.metPlayer = true;
      setDialogue({ open: false, npc: null, pageIndex: 0, displayText: '', isTyping: false, lines: [] });
    } else {
      setDialogue(prev => ({ ...prev, pageIndex: nextIndex, displayText: '', isTyping: true }));
      typeText(d.lines[nextIndex]);
    }
  }, [typeText]);

  // 存档
  const handleSave = useCallback((slot: number) => {
    const player = playerRef.current;
    const npcMetStatus: Record<string, boolean> = {};
    npcsRef.current.forEach(n => { npcMetStatus[n.id] = n.metPlayer ?? false; });
    saveGame(slot, {
      playerName, playerX: player.x, playerY: player.y,
      playerTileX: player.tileX, playerTileY: player.tileY,
      playerDirection: player.direction, npcMetStatus, playTime: playTimeRef.current,
    });
    setSaveSlots(getSaveSlots());
    setSavePanel(p => ({ ...p, message: `✓ 已存入档位 ${slot + 1}` }));
    setTimeout(() => setSavePanel(p => ({ ...p, message: '' })), 2000);
  }, [playerName]);

  // 读档
  const handleLoad = useCallback((slot: number) => {
    const data = loadGame(slot);
    if (!data) return;
    const player = playerRef.current;
    player.x = data.playerX; player.y = data.playerY;
    player.tileX = data.playerTileX; player.tileY = data.playerTileY;
    player.direction = data.playerDirection as Direction;
    player.isMoving = false;
    playTimeRef.current = data.playTime;
    npcsRef.current.forEach(n => { n.metPlayer = data.npcMetStatus?.[n.id] ?? false; });
    setSavePanel({ open: false, mode: 'save', message: '' });
  }, []);

  // 碰撞检测
  const isWalkable = useCallback((col: number, row: number): boolean => {
    if (col < 0 || col >= MAP_COLS || row < 0 || row >= MAP_ROWS) return false;
    if (collisionMapRef.current[row][col]) return false;
    for (const npc of npcsRef.current) {
      if (npc.x === col && npc.y === row) return false;
    }
    return true;
  }, []);

  // 游戏主循环
  const gameLoop = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    frameCountRef.current++;
    const player = playerRef.current;
    const keys = keysRef.current;
    const isDialogueOpen = dialogueRef.current.open;
    const isSavePanelOpen = savePanelRef.current.open;

    if (!isDialogueOpen && !isSavePanelOpen) {
      let dx = 0, dy = 0;
      let newDir: Direction = player.direction;
      if (keys.has('ArrowLeft') || keys.has('a') || keys.has('A')) { dx = -PLAYER_SPEED; newDir = 'left'; }
      else if (keys.has('ArrowRight') || keys.has('d') || keys.has('D')) { dx = PLAYER_SPEED; newDir = 'right'; }
      else if (keys.has('ArrowUp') || keys.has('w') || keys.has('W')) { dy = -PLAYER_SPEED; newDir = 'up'; }
      else if (keys.has('ArrowDown') || keys.has('s') || keys.has('S')) { dy = PLAYER_SPEED; newDir = 'down'; }

      if (dx !== 0 || dy !== 0) {
        player.direction = newDir;
        player.isMoving = true;
        player.animFrame++;
        const newX = player.x + dx;
        const checkColX = Math.floor((newX + (dx > 0 ? TILE_SIZE - 4 : 4)) / TILE_SIZE);
        const checkRowTop = Math.floor((player.y + 16) / TILE_SIZE);
        const checkRowBot = Math.floor((player.y + TILE_SIZE - 4) / TILE_SIZE);
        if (isWalkable(checkColX, checkRowTop) && isWalkable(checkColX, checkRowBot)) player.x = newX;
        const newY = player.y + dy;
        const checkRowY = Math.floor((newY + (dy > 0 ? TILE_SIZE - 4 : 16)) / TILE_SIZE);
        const checkColLeft = Math.floor((player.x + 4) / TILE_SIZE);
        const checkColRight = Math.floor((player.x + TILE_SIZE - 4) / TILE_SIZE);
        if (isWalkable(checkColLeft, checkRowY) && isWalkable(checkColRight, checkRowY)) player.y = newY;
        player.tileX = Math.floor((player.x + TILE_SIZE / 2) / TILE_SIZE);
        player.tileY = Math.floor((player.y + TILE_SIZE / 2) / TILE_SIZE);
      } else {
        player.isMoving = false;
      }
    }

    const targetCamX = player.x - VIEWPORT_W / 2 + TILE_SIZE / 2;
    const targetCamY = player.y - VIEWPORT_H / 2 + TILE_SIZE / 2;
    cameraRef.current.x = Math.max(0, Math.min(MAP_COLS * TILE_SIZE - VIEWPORT_W, targetCamX));
    cameraRef.current.y = Math.max(0, Math.min(MAP_ROWS * TILE_SIZE - VIEWPORT_H, targetCamY));

    ctx.clearRect(0, 0, VIEWPORT_W, VIEWPORT_H);
    renderMap(ctx, cameraRef.current.x, cameraRef.current.y, VIEWPORT_W, VIEWPORT_H, frameCountRef.current);

    npcsRef.current.forEach(npc => {
      const npcPx = npc.x * TILE_SIZE - cameraRef.current.x;
      const npcPy = npc.y * TILE_SIZE - cameraRef.current.y;
      if (npcPx > -TILE_SIZE && npcPx < VIEWPORT_W + TILE_SIZE && npcPy > -TILE_SIZE && npcPy < VIEWPORT_H + TILE_SIZE) {
        const dist = Math.sqrt(Math.pow(npc.x - player.tileX, 2) + Math.pow(npc.y - player.tileY, 2));
        drawNPC(ctx, npc, npcPx, npcPy, frameCountRef.current, dist <= NPC_INTERACT_DISTANCE);
      }
    });

    const playerPx = player.x - cameraRef.current.x;
    const playerPy = player.y - cameraRef.current.y;
    drawPlayer(ctx, playerPx, playerPy, player.direction, player.animFrame, player.isMoving);

    // 玩家名字标签
    const nameLabel = playerName.slice(0, 6);
    const labelW = nameLabel.length * 6 + 8;
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(playerPx + TILE_SIZE / 2 - labelW / 2, playerPy - 15, labelW, 12);
    ctx.fillStyle = '#FFD700';
    ctx.font = '7px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(nameLabel, playerPx + TILE_SIZE / 2, playerPy - 5);

    rafRef.current = requestAnimationFrame(gameLoop);
  }, [isWalkable, playerName]);

  // 键盘事件
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      keysRef.current.add(e.key);
      if (e.key === 'Escape' && savePanelRef.current.open) {
        setSavePanel(p => ({ ...p, open: false }));
        return;
      }
      if ((e.key === 'F5' || e.key === 'F6') && !dialogueRef.current.open) {
        e.preventDefault();
        setSavePanel({ open: true, mode: e.key === 'F5' ? 'save' : 'load', message: '' });
        setSaveSlots(getSaveSlots());
        return;
      }
      if (e.key === 'e' || e.key === 'E' || e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        if (savePanelRef.current.open) return;
        if (dialogueRef.current.open) { advanceDialogue(); return; }
        const player = playerRef.current;
        for (const npc of npcsRef.current) {
          const dist = Math.sqrt(Math.pow(npc.x - player.tileX, 2) + Math.pow(npc.y - player.tileY, 2));
          if (dist <= NPC_INTERACT_DISTANCE) { startDialogue(npc); break; }
        }
      }
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    };
    const handleKeyUp = (e: KeyboardEvent) => keysRef.current.delete(e.key);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [advanceDialogue, startDialogue]);

  useEffect(() => {
    rafRef.current = requestAnimationFrame(gameLoop);
    return () => {
      cancelAnimationFrame(rafRef.current);
      if (dialogueTypeTimerRef.current) clearTimeout(dialogueTypeTimerRef.current);
    };
  }, [gameLoop]);

  const handleMobileBtn = useCallback((key: string, pressed: boolean) => {
    if (pressed) keysRef.current.add(key); else keysRef.current.delete(key);
  }, []);

  const handleMobileInteract = useCallback(() => {
    if (dialogueRef.current.open) { advanceDialogue(); return; }
    const player = playerRef.current;
    for (const npc of npcsRef.current) {
      const dist = Math.sqrt(Math.pow(npc.x - player.tileX, 2) + Math.pow(npc.y - player.tileY, 2));
      if (dist <= NPC_INTERACT_DISTANCE) { startDialogue(npc); break; }
    }
  }, [advanceDialogue, startDialogue]);

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h > 0 ? h + ':' : ''}${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="relative flex flex-col items-center" style={{ fontFamily: '"Press Start 2P", monospace' }}>
      <div
        className="relative"
        style={{
          border: '4px solid #1A1A2E',
          boxShadow: '0 0 0 4px #4A235A, 0 8px 32px rgba(0,0,0,0.6)',
          imageRendering: 'pixelated',
          maxWidth: '100vw',
          overflow: 'hidden',
        }}
      >
        <canvas
          ref={canvasRef}
          width={VIEWPORT_W}
          height={VIEWPORT_H}
          style={{ display: 'block', imageRendering: 'pixelated', maxWidth: '100%', height: 'auto' }}
        />

        {/* 对话框 */}
        {dialogue.open && dialogue.npc && (
          <div
            className="absolute bottom-0 left-0 right-0"
            style={{
              background: 'linear-gradient(180deg, #1A1A2E 0%, #16213E 100%)',
              border: '3px solid #4A235A', borderTop: '3px solid #7B2FBE',
              padding: '14px 18px 18px', minHeight: '108px',
            }}
          >
            <div style={{
              position: 'absolute', top: '-18px', left: '16px',
              background: '#7B2FBE', border: '2px solid #4A235A',
              padding: '3px 12px', fontSize: '9px', color: '#FFFDE7', letterSpacing: '1px',
            }}>
              {dialogue.npc.emoji} {dialogue.npc.name}
              {dialogue.npc.metPlayer && <span style={{ color: '#FFD700', marginLeft: '6px', fontSize: '7px' }}>★已认识</span>}
            </div>
            <div style={{ color: '#FFFDE7', fontSize: '10px', lineHeight: '1.9', minHeight: '58px', letterSpacing: '0.5px' }}>
              {dialogue.displayText}
              {dialogue.isTyping && <span style={{ animation: 'blink 0.5s step-end infinite', marginLeft: '2px' }}>▌</span>}
            </div>
            {!dialogue.isTyping && (
              <div style={{
                position: 'absolute', bottom: '8px', right: '16px',
                color: '#FFD700', fontSize: '8px', animation: 'bounce 0.8s ease-in-out infinite alternate',
              }}>
                {dialogue.pageIndex < dialogue.lines.length - 1 ? '▼ 继续' : '▼ 结束'}
              </div>
            )}
            <div style={{ position: 'absolute', bottom: '8px', left: '16px', color: '#666', fontSize: '7px' }}>
              {dialogue.pageIndex + 1}/{dialogue.lines.length}
            </div>
          </div>
        )}

        {/* 小地图 */}
        <div style={{
          position: 'absolute', top: '8px', right: '8px',
          background: 'rgba(26,26,46,0.85)', border: '2px solid #4A235A', padding: '4px',
        }}>
          <MiniMap playerTileX={playerRef.current.tileX} playerTileY={playerRef.current.tileY} npcs={npcsRef.current} />
        </div>

        {/* 操作提示 */}
        <div style={{
          position: 'absolute', top: '8px', left: '8px',
          background: 'rgba(26,26,46,0.82)', border: '2px solid #4A235A',
          padding: '6px 8px', fontSize: '7px', color: '#FFFDE7', lineHeight: '1.9',
        }}>
          <div>WASD / ↑↓←→ 移动</div>
          <div>E / 空格 对话</div>
          <div style={{ color: '#FFD700' }}>F5 存档 · F6 读档</div>
        </div>

        {/* 存档/读档面板 */}
        {savePanel.open && (
          <div style={{
            position: 'absolute', inset: 0, background: 'rgba(10,10,26,0.92)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <div style={{
              background: '#16213E', border: '3px solid #7B2FBE',
              boxShadow: '0 0 0 2px #4A235A', padding: '24px 28px',
              minWidth: '300px', maxWidth: '400px', width: '90%',
            }}>
              <div style={{ color: '#FFD700', fontSize: '11px', letterSpacing: '2px', marginBottom: '16px', textAlign: 'center' }}>
                {savePanel.mode === 'save' ? '💾 存档' : '📂 读档'}
              </div>
              {saveSlots.map((slot, i) => (
                <div key={i} style={{
                  background: slot ? 'rgba(123,47,190,0.2)' : 'rgba(255,255,255,0.04)',
                  border: `2px solid ${slot ? '#7B2FBE' : '#333'}`,
                  padding: '10px 12px', marginBottom: '8px',
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px',
                }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ color: '#FFFDE7', fontSize: '8px', marginBottom: '4px' }}>档位 {i + 1}</div>
                    {slot ? (
                      <div style={{ color: '#AAA', fontSize: '7px', lineHeight: '1.8' }}>
                        <div>勇者：{slot.playerName}</div>
                        <div>游玩：{formatTime(slot.playTime)} · {slot.savedAt}</div>
                        <div>已认识：{Object.values(slot.npcMetStatus || {}).filter(Boolean).length} 位NPC</div>
                      </div>
                    ) : (
                      <div style={{ color: '#555', fontSize: '7px' }}>— 空档位 —</div>
                    )}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    {savePanel.mode === 'save' ? (
                      <button onClick={() => handleSave(i)} style={{
                        background: '#7B2FBE', border: '2px solid #4A235A',
                        color: '#FFD700', padding: '5px 10px', fontSize: '7px',
                        fontFamily: '"Press Start 2P", monospace', cursor: 'pointer',
                      }}>存入</button>
                    ) : (
                      <button onClick={() => slot && handleLoad(i)} disabled={!slot} style={{
                        background: slot ? '#1565C0' : '#222', border: '2px solid #333',
                        color: slot ? '#FFFDE7' : '#555', padding: '5px 10px', fontSize: '7px',
                        fontFamily: '"Press Start 2P", monospace', cursor: slot ? 'pointer' : 'not-allowed',
                      }}>读取</button>
                    )}
                    {slot && (
                      <button onClick={() => { deleteSave(i); setSaveSlots(getSaveSlots()); }} style={{
                        background: 'transparent', border: '1px solid #555',
                        color: '#E53935', padding: '3px 6px', fontSize: '6px',
                        fontFamily: '"Press Start 2P", monospace', cursor: 'pointer',
                      }}>删除</button>
                    )}
                  </div>
                </div>
              ))}
              {savePanel.message && (
                <div style={{ color: '#7EC850', fontSize: '8px', textAlign: 'center', marginTop: '8px' }}>
                  {savePanel.message}
                </div>
              )}
              <div style={{ textAlign: 'center', marginTop: '12px' }}>
                <button onClick={() => setSavePanel(p => ({ ...p, open: false }))} style={{
                  background: 'transparent', border: '2px solid #555',
                  color: '#888', padding: '6px 20px', fontSize: '8px',
                  fontFamily: '"Press Start 2P", monospace', cursor: 'pointer',
                }}>关闭 (ESC)</button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 底部按钮 */}
      <div className="flex gap-3 mt-3">
        <button
          onClick={() => { setSavePanel({ open: true, mode: 'save', message: '' }); setSaveSlots(getSaveSlots()); }}
          style={{
            background: '#1A1A2E', border: '2px solid #7B2FBE', color: '#FFFDE7',
            padding: '7px 14px', fontSize: '8px', fontFamily: '"Press Start 2P", monospace', cursor: 'pointer',
          }}
        >💾 存档</button>
        <button
          onClick={() => { setSavePanel({ open: true, mode: 'load', message: '' }); setSaveSlots(getSaveSlots()); }}
          style={{
            background: '#1A1A2E', border: '2px solid #4A235A', color: '#FFFDE7',
            padding: '7px 14px', fontSize: '8px', fontFamily: '"Press Start 2P", monospace', cursor: 'pointer',
          }}
        >📂 读档</button>
      </div>

      {/* 移动端虚拟按键 */}
      <div className="mt-3 flex flex-col items-center gap-2 md:hidden">
        <MobileBtn label="↑" onPress={() => handleMobileBtn('ArrowUp', true)} onRelease={() => handleMobileBtn('ArrowUp', false)} />
        <div className="flex gap-2">
          <MobileBtn label="←" onPress={() => handleMobileBtn('ArrowLeft', true)} onRelease={() => handleMobileBtn('ArrowLeft', false)} />
          <MobileBtn label="↓" onPress={() => handleMobileBtn('ArrowDown', true)} onRelease={() => handleMobileBtn('ArrowDown', false)} />
          <MobileBtn label="→" onPress={() => handleMobileBtn('ArrowRight', true)} onRelease={() => handleMobileBtn('ArrowRight', false)} />
        </div>
        <button onTouchStart={handleMobileInteract} onClick={handleMobileInteract} style={{
          background: '#7B2FBE', border: '3px solid #4A235A', color: '#FFFDE7',
          padding: '10px 24px', fontSize: '9px', fontFamily: '"Press Start 2P", monospace', cursor: 'pointer', marginTop: '4px',
        }}>E 对话</button>
      </div>

      <style>{`
        @keyframes blink { 0%, 100% { opacity: 1; } 50% { opacity: 0; } }
        @keyframes bounce { from { transform: translateY(0); } to { transform: translateY(-3px); } }
      `}</style>
    </div>
  );
}

function MobileBtn({ label, onPress, onRelease }: { label: string; onPress: () => void; onRelease: () => void }) {
  return (
    <button
      onTouchStart={(e) => { e.preventDefault(); onPress(); }}
      onTouchEnd={(e) => { e.preventDefault(); onRelease(); }}
      onMouseDown={onPress} onMouseUp={onRelease} onMouseLeave={onRelease}
      style={{
        width: '48px', height: '48px', background: '#1A1A2E', border: '3px solid #4A235A',
        color: '#FFFDE7', fontSize: '16px', cursor: 'pointer', userSelect: 'none',
        WebkitUserSelect: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}
    >{label}</button>
  );
}

function MiniMap({ playerTileX, playerTileY, npcs }: { playerTileX: number; playerTileY: number; npcs: NPC[] }) {
  const scale = 3;
  const w = MAP_COLS * scale, h = MAP_ROWS * scale;
  return (
    <svg width={w} height={h} style={{ display: 'block' }}>
      <rect width={w} height={h} fill="#3A5F3A" />
      <rect x={19 * scale} y={2 * scale} width={2 * scale} height={26 * scale} fill="#D4A96A" opacity="0.8" />
      <rect x={2 * scale} y={14 * scale} width={36 * scale} height={2 * scale} fill="#D4A96A" opacity="0.8" />
      <rect x={14 * scale} y={5 * scale} width={5 * scale} height={6 * scale} fill="#4FC3F7" opacity="0.9" />
      {npcs.map(npc => (
        <rect key={npc.id} x={npc.x * scale} y={npc.y * scale} width={scale} height={scale}
          fill={npc.metPlayer ? '#FFD700' : npc.color} />
      ))}
      <rect x={playerTileX * scale - 1} y={playerTileY * scale - 1} width={scale + 2} height={scale + 2} fill="#FFFFFF" />
    </svg>
  );
}
