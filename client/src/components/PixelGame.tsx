// ============================================================
// 像素冒险世界 - 主游戏组件
// 设计风格：16位SNES像素RPG，温暖友好的视觉语言
// 功能：角色移动、地图渲染、NPC对话系统
// ============================================================

import { useEffect, useRef, useCallback, useState } from 'react';
import { Direction, PlayerState, NPC } from '@/lib/gameTypes';
import { TILE_SIZE, MAP_COLS, MAP_ROWS, NPCS, buildCollisionMap } from '@/lib/mapData';
import { renderMap, drawPlayer, drawNPC } from '@/lib/gameRenderer';

const VIEWPORT_COLS = 22;
const VIEWPORT_ROWS = 16;
const VIEWPORT_W = VIEWPORT_COLS * TILE_SIZE;
const VIEWPORT_H = VIEWPORT_ROWS * TILE_SIZE;
const PLAYER_SPEED = 2;
const NPC_INTERACT_DISTANCE = 1.5; // tiles

interface DialogueState {
  open: boolean;
  npc: NPC | null;
  pageIndex: number;
  displayText: string;
  isTyping: boolean;
}

export default function PixelGame({ playerName }: { playerName: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animFrameRef = useRef(0);
  const keysRef = useRef<Set<string>>(new Set());
  const playerRef = useRef<PlayerState>({
    x: 19 * TILE_SIZE + 4,
    y: 10 * TILE_SIZE + 4,
    tileX: 19,
    tileY: 10,
    direction: 'down',
    isMoving: false,
    animFrame: 0,
    name: playerName,
  });
  const cameraRef = useRef({ x: 0, y: 0 });
  const collisionMapRef = useRef(buildCollisionMap());
  const npcsRef = useRef<NPC[]>(NPCS.map(n => ({ ...n, currentDialogueIndex: 0 })));
  const rafRef = useRef<number>(0);
  const frameCountRef = useRef(0);
  const dialogueTypeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [dialogue, setDialogue] = useState<DialogueState>({
    open: false,
    npc: null,
    pageIndex: 0,
    displayText: '',
    isTyping: false,
  });
  const dialogueRef = useRef(dialogue);
  dialogueRef.current = dialogue;

  const [miniMapVisible, setMiniMapVisible] = useState(true);

  // 打字机效果
  const typeText = useCallback((text: string, onDone?: () => void) => {
    if (dialogueTypeTimerRef.current) clearTimeout(dialogueTypeTimerRef.current);
    let i = 0;
    setDialogue(d => ({ ...d, displayText: '', isTyping: true }));
    const type = () => {
      i++;
      setDialogue(d => ({ ...d, displayText: text.slice(0, i) }));
      if (i < text.length) {
        dialogueTypeTimerRef.current = setTimeout(type, 30);
      } else {
        setDialogue(d => ({ ...d, isTyping: false }));
        onDone?.();
      }
    };
    dialogueTypeTimerRef.current = setTimeout(type, 30);
  }, []);

  // 开始与NPC对话
  const startDialogue = useCallback((npc: NPC) => {
    const freshNpc = npcsRef.current.find(n => n.id === npc.id)!;
    freshNpc.currentDialogueIndex = 0;
    const line = freshNpc.dialogues[0];
    setDialogue({
      open: true,
      npc: freshNpc,
      pageIndex: 0,
      displayText: '',
      isTyping: true,
    });
    typeText(line.text);
  }, [typeText]);

  // 推进对话
  const advanceDialogue = useCallback(() => {
    const d = dialogueRef.current;
    if (!d.open || !d.npc) return;

    // 如果正在打字，直接显示全文
    if (d.isTyping) {
      if (dialogueTypeTimerRef.current) clearTimeout(dialogueTypeTimerRef.current);
      const npc = npcsRef.current.find(n => n.id === d.npc!.id)!;
      const text = npc.dialogues[d.pageIndex].text;
      setDialogue(prev => ({ ...prev, displayText: text, isTyping: false }));
      return;
    }

    const npc = npcsRef.current.find(n => n.id === d.npc!.id)!;
    const nextIndex = d.pageIndex + 1;

    if (nextIndex >= npc.dialogues.length) {
      // 对话结束
      setDialogue({ open: false, npc: null, pageIndex: 0, displayText: '', isTyping: false });
    } else {
      const line = npc.dialogues[nextIndex];
      setDialogue(prev => ({ ...prev, pageIndex: nextIndex, displayText: '', isTyping: true }));
      typeText(line.text);
    }
  }, [typeText]);

  // 碰撞检测
  const isWalkable = useCallback((col: number, row: number): boolean => {
    if (col < 0 || col >= MAP_COLS || row < 0 || row >= MAP_ROWS) return false;
    if (collisionMapRef.current[row][col]) return false;
    // NPC碰撞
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

    // 移动逻辑
    if (!isDialogueOpen) {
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

        // 碰撞检测 - X轴
        const newX = player.x + dx;
        const checkColX = Math.floor((newX + (dx > 0 ? TILE_SIZE - 4 : 4)) / TILE_SIZE);
        const checkRowTop = Math.floor((player.y + 16) / TILE_SIZE);
        const checkRowBot = Math.floor((player.y + TILE_SIZE - 4) / TILE_SIZE);
        if (isWalkable(checkColX, checkRowTop) && isWalkable(checkColX, checkRowBot)) {
          player.x = newX;
        }

        // 碰撞检测 - Y轴
        const newY = player.y + dy;
        const checkRowY = Math.floor((newY + (dy > 0 ? TILE_SIZE - 4 : 16)) / TILE_SIZE);
        const checkColLeft = Math.floor((player.x + 4) / TILE_SIZE);
        const checkColRight = Math.floor((player.x + TILE_SIZE - 4) / TILE_SIZE);
        if (isWalkable(checkColLeft, checkRowY) && isWalkable(checkColRight, checkRowY)) {
          player.y = newY;
        }

        // 更新tile位置
        player.tileX = Math.floor((player.x + TILE_SIZE / 2) / TILE_SIZE);
        player.tileY = Math.floor((player.y + TILE_SIZE / 2) / TILE_SIZE);
      } else {
        player.isMoving = false;
      }
    }

    // 相机跟随
    const targetCamX = player.x - VIEWPORT_W / 2 + TILE_SIZE / 2;
    const targetCamY = player.y - VIEWPORT_H / 2 + TILE_SIZE / 2;
    const maxCamX = MAP_COLS * TILE_SIZE - VIEWPORT_W;
    const maxCamY = MAP_ROWS * TILE_SIZE - VIEWPORT_H;
    cameraRef.current.x = Math.max(0, Math.min(maxCamX, targetCamX));
    cameraRef.current.y = Math.max(0, Math.min(maxCamY, targetCamY));

    // 清空画布
    ctx.clearRect(0, 0, VIEWPORT_W, VIEWPORT_H);

    // 渲染地图
    renderMap(ctx, cameraRef.current.x, cameraRef.current.y, VIEWPORT_W, VIEWPORT_H, frameCountRef.current);

    // 渲染NPC
    npcsRef.current.forEach(npc => {
      const npcPx = npc.x * TILE_SIZE - cameraRef.current.x;
      const npcPy = npc.y * TILE_SIZE - cameraRef.current.y;
      if (npcPx > -TILE_SIZE && npcPx < VIEWPORT_W + TILE_SIZE && npcPy > -TILE_SIZE && npcPy < VIEWPORT_H + TILE_SIZE) {
        const dist = Math.sqrt(Math.pow(npc.x - player.tileX, 2) + Math.pow(npc.y - player.tileY, 2));
        const isNear = dist <= NPC_INTERACT_DISTANCE;
        drawNPC(ctx, npc, npcPx, npcPy, frameCountRef.current, isNear);
      }
    });

    // 渲染玩家
    const playerPx = player.x - cameraRef.current.x;
    const playerPy = player.y - cameraRef.current.y;
    drawPlayer(ctx, playerPx, playerPy, player.direction, player.animFrame, player.isMoving);

    // 玩家名字
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(playerPx + 2, playerPy - 14, TILE_SIZE - 4, 12);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '8px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(playerName.slice(0, 6), playerPx + TILE_SIZE / 2, playerPy - 4);

    rafRef.current = requestAnimationFrame(gameLoop);
  }, [isWalkable, playerName]);

  // 键盘事件
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      keysRef.current.add(e.key);
      if (e.key === 'e' || e.key === 'E' || e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        if (dialogueRef.current.open) {
          advanceDialogue();
          return;
        }
        // 检查附近NPC
        const player = playerRef.current;
        for (const npc of npcsRef.current) {
          const dist = Math.sqrt(Math.pow(npc.x - player.tileX, 2) + Math.pow(npc.y - player.tileY, 2));
          if (dist <= NPC_INTERACT_DISTANCE) {
            startDialogue(npc);
            break;
          }
        }
      }
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key);
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [advanceDialogue, startDialogue]);

  // 启动游戏循环
  useEffect(() => {
    rafRef.current = requestAnimationFrame(gameLoop);
    return () => {
      cancelAnimationFrame(rafRef.current);
      if (dialogueTypeTimerRef.current) clearTimeout(dialogueTypeTimerRef.current);
    };
  }, [gameLoop]);

  // 移动端虚拟按键
  const handleMobileBtn = useCallback((key: string, pressed: boolean) => {
    if (pressed) {
      keysRef.current.add(key);
    } else {
      keysRef.current.delete(key);
    }
  }, []);

  const handleMobileInteract = useCallback(() => {
    if (dialogueRef.current.open) {
      advanceDialogue();
      return;
    }
    const player = playerRef.current;
    for (const npc of npcsRef.current) {
      const dist = Math.sqrt(Math.pow(npc.x - player.tileX, 2) + Math.pow(npc.y - player.tileY, 2));
      if (dist <= NPC_INTERACT_DISTANCE) {
        startDialogue(npc);
        break;
      }
    }
  }, [advanceDialogue, startDialogue]);

  return (
    <div className="relative flex flex-col items-center" style={{ fontFamily: '"Press Start 2P", monospace' }}>
      {/* 游戏画布容器 */}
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
          style={{
            display: 'block',
            imageRendering: 'pixelated',
            maxWidth: '100%',
            height: 'auto',
          }}
        />

        {/* 对话框 */}
        {dialogue.open && dialogue.npc && (
          <div
            className="absolute bottom-0 left-0 right-0"
            style={{
              background: 'linear-gradient(180deg, #1A1A2E 0%, #16213E 100%)',
              border: '3px solid #4A235A',
              borderTop: '3px solid #7B2FBE',
              padding: '12px 16px',
              minHeight: '100px',
            }}
          >
            {/* NPC名字标签 */}
            <div
              style={{
                position: 'absolute',
                top: '-16px',
                left: '16px',
                background: '#7B2FBE',
                border: '2px solid #4A235A',
                padding: '2px 10px',
                fontSize: '9px',
                color: '#FFFDE7',
                letterSpacing: '1px',
              }}
            >
              {dialogue.npc.emoji} {dialogue.npc.name}
            </div>

            {/* 对话文字 */}
            <div
              style={{
                color: '#FFFDE7',
                fontSize: '10px',
                lineHeight: '1.8',
                minHeight: '54px',
                letterSpacing: '0.5px',
              }}
            >
              {dialogue.displayText}
              {dialogue.isTyping && (
                <span style={{ animation: 'blink 0.5s step-end infinite', marginLeft: '2px' }}>▌</span>
              )}
            </div>

            {/* 继续提示 */}
            {!dialogue.isTyping && (
              <div
                style={{
                  position: 'absolute',
                  bottom: '8px',
                  right: '16px',
                  color: '#FFD700',
                  fontSize: '8px',
                  animation: 'bounce 0.8s ease-in-out infinite alternate',
                }}
              >
                {dialogue.pageIndex < dialogue.npc.dialogues.length - 1 ? '▼ 继续' : '▼ 结束'}
              </div>
            )}

            {/* 对话进度 */}
            <div
              style={{
                position: 'absolute',
                bottom: '8px',
                left: '16px',
                color: '#888',
                fontSize: '7px',
              }}
            >
              {dialogue.pageIndex + 1}/{dialogue.npc.dialogues.length}
            </div>
          </div>
        )}

        {/* 小地图 */}
        {miniMapVisible && (
          <div
            style={{
              position: 'absolute',
              top: '8px',
              right: '8px',
              background: 'rgba(26,26,46,0.85)',
              border: '2px solid #4A235A',
              padding: '4px',
            }}
          >
            <MiniMap
              playerTileX={playerRef.current.tileX}
              playerTileY={playerRef.current.tileY}
              npcs={npcsRef.current}
            />
          </div>
        )}

        {/* 操作提示 */}
        <div
          style={{
            position: 'absolute',
            top: '8px',
            left: '8px',
            background: 'rgba(26,26,46,0.8)',
            border: '2px solid #4A235A',
            padding: '6px 8px',
            fontSize: '7px',
            color: '#FFFDE7',
            lineHeight: '1.8',
          }}
        >
          <div>WASD / ↑↓←→ 移动</div>
          <div>E / 空格 对话</div>
        </div>
      </div>

      {/* 移动端虚拟按键 */}
      <div className="mt-4 flex flex-col items-center gap-2 md:hidden">
        <div className="flex gap-2">
          <MobileBtn label="↑" onPress={() => handleMobileBtn('ArrowUp', true)} onRelease={() => handleMobileBtn('ArrowUp', false)} />
        </div>
        <div className="flex gap-2">
          <MobileBtn label="←" onPress={() => handleMobileBtn('ArrowLeft', true)} onRelease={() => handleMobileBtn('ArrowLeft', false)} />
          <MobileBtn label="↓" onPress={() => handleMobileBtn('ArrowDown', true)} onRelease={() => handleMobileBtn('ArrowDown', false)} />
          <MobileBtn label="→" onPress={() => handleMobileBtn('ArrowRight', true)} onRelease={() => handleMobileBtn('ArrowRight', false)} />
        </div>
        <button
          onTouchStart={handleMobileInteract}
          onClick={handleMobileInteract}
          style={{
            background: '#7B2FBE',
            border: '3px solid #4A235A',
            color: '#FFFDE7',
            padding: '10px 24px',
            fontSize: '9px',
            fontFamily: '"Press Start 2P", monospace',
            cursor: 'pointer',
            marginTop: '4px',
          }}
        >
          E 对话
        </button>
      </div>

      <style>{`
        @keyframes blink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0; }
        }
        @keyframes bounce {
          from { transform: translateY(0); }
          to { transform: translateY(-3px); }
        }
      `}</style>
    </div>
  );
}

// 移动端按钮
function MobileBtn({ label, onPress, onRelease }: { label: string; onPress: () => void; onRelease: () => void }) {
  return (
    <button
      onTouchStart={(e) => { e.preventDefault(); onPress(); }}
      onTouchEnd={(e) => { e.preventDefault(); onRelease(); }}
      onMouseDown={onPress}
      onMouseUp={onRelease}
      onMouseLeave={onRelease}
      style={{
        width: '48px',
        height: '48px',
        background: '#1A1A2E',
        border: '3px solid #4A235A',
        color: '#FFFDE7',
        fontSize: '16px',
        cursor: 'pointer',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {label}
    </button>
  );
}

// 小地图组件
function MiniMap({ playerTileX, playerTileY, npcs }: { playerTileX: number; playerTileY: number; npcs: NPC[] }) {
  const scale = 3;
  const w = MAP_COLS * scale;
  const h = MAP_ROWS * scale;

  return (
    <svg width={w} height={h} style={{ display: 'block' }}>
      {/* 背景 */}
      <rect width={w} height={h} fill="#3A5F3A" />
      {/* 道路 */}
      <rect x={19 * scale} y={2 * scale} width={2 * scale} height={26 * scale} fill="#D4A96A" opacity="0.8" />
      <rect x={2 * scale} y={14 * scale} width={36 * scale} height={2 * scale} fill="#D4A96A" opacity="0.8" />
      {/* 水域 */}
      <rect x={14 * scale} y={5 * scale} width={5 * scale} height={6 * scale} fill="#4FC3F7" opacity="0.9" />
      <rect x={32 * scale} y={20 * scale} width={3 * scale} height={3 * scale} fill="#4FC3F7" opacity="0.9" />
      {/* NPC点 */}
      {npcs.map(npc => (
        <rect
          key={npc.id}
          x={npc.x * scale}
          y={npc.y * scale}
          width={scale}
          height={scale}
          fill={npc.color}
        />
      ))}
      {/* 玩家点 */}
      <rect
        x={playerTileX * scale - 1}
        y={playerTileY * scale - 1}
        width={scale + 2}
        height={scale + 2}
        fill="#FFD700"
      />
    </svg>
  );
}
