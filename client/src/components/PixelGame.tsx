// ============================================================
// 像素冒险世界 - 主游戏组件（Generative Agents 版本）
// 参考 Stanford Generative Agents 架构实现
// ============================================================
import { useEffect, useRef, useCallback, useState } from 'react';
import { Direction, PlayerState, NPC } from '@/lib/gameTypes';
import { TILE_SIZE, MAP_COLS, MAP_ROWS, NPCS, buildCollisionMap } from '@/lib/mapData';
import { renderMap, drawPlayer, drawNPC } from '@/lib/gameRenderer';
import { saveGame, loadGame, getSaveSlots, deleteSave, type SaveData } from '@/lib/saveSystem';
import { trpc } from '@/lib/trpc';
import MiniGamePanel from './MiniGamePanel';
import { NPC_GAME_MAP, GAME_NAMES } from '@/lib/miniGames';

const VIEWPORT_COLS = 22;
const VIEWPORT_ROWS = 16;
const VIEWPORT_W = VIEWPORT_COLS * TILE_SIZE;
const VIEWPORT_H = VIEWPORT_ROWS * TILE_SIZE;
const PLAYER_SPEED = 2;
const NPC_INTERACT_DISTANCE = 1.5;
const GAME_MINUTES_PER_REAL_SECOND = 1;
const NPC_MOVE_SPEED = 0.04; // NPC 每帧移动进度（0-1）
const NPC_SPEECH_BUBBLE_DURATION = 180; // 气泡显示帧数（约3秒）

// NPC 本地 ID → 后端 ID 映射
const NPC_ID_MAP: Record<string, string> = {
  'elder': 'village_chief',
  'merchant': 'merchant',
  'girl': 'sakura',
  'guard': 'guard',
  'farmer': 'farmer',
  'wizard': 'wizard',
};

interface AiDialogueState {
  open: boolean;
  npc: NPC | null;
  npcId: string;
  messages: Array<{ role: 'player' | 'npc'; text: string; emotion?: string }>;
  inputText: string;
  isLoading: boolean;
  npcThought: string;
  npcEmotion: string;
  npcAction: string;
}

interface SavePanelState {
  open: boolean;
  mode: 'save' | 'load';
  message: string;
}

function minutesToTimeStr(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60) % 24;
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function getGameDate(dayCount: number): string {
  return `第${dayCount}天`;
}

// ============================================================
// A* 寻路算法
// ============================================================
interface PathNode {
  col: number;
  row: number;
  g: number; // 起点到当前节点的代价
  h: number; // 启发式（曼哈顿距离）
  f: number; // g + h
  parent: PathNode | null;
}

function heuristic(a: { col: number; row: number }, b: { col: number; row: number }): number {
  return Math.abs(a.col - b.col) + Math.abs(a.row - b.row);
}

function findPath(
  startCol: number,
  startRow: number,
  endCol: number,
  endRow: number,
  collisionMap: boolean[][]
): Array<{ tileX: number; tileY: number }> {
  if (startCol === endCol && startRow === endRow) return [];
  
  const openSet: PathNode[] = [];
  const closedSet = new Set<string>();
  
  const startNode: PathNode = {
    col: startCol, row: startRow,
    g: 0, h: heuristic({ col: startCol, row: startRow }, { col: endCol, row: endRow }),
    f: 0, parent: null,
  };
  startNode.f = startNode.g + startNode.h;
  openSet.push(startNode);
  
  const maxIterations = 200; // 防止无限循环
  let iterations = 0;
  
  while (openSet.length > 0 && iterations < maxIterations) {
    iterations++;
    // 找 f 值最小的节点
    let lowestIdx = 0;
    for (let i = 1; i < openSet.length; i++) {
      if (openSet[i].f < openSet[lowestIdx].f) lowestIdx = i;
    }
    const current = openSet[lowestIdx];
    
    if (current.col === endCol && current.row === endRow) {
      // 重建路径
      const path: Array<{ tileX: number; tileY: number }> = [];
      let node: PathNode | null = current;
      while (node) {
        path.unshift({ tileX: node.col, tileY: node.row });
        node = node.parent;
      }
      return path.slice(1); // 去掉起点
    }
    
    openSet.splice(lowestIdx, 1);
    closedSet.add(`${current.col},${current.row}`);
    
    // 四方向邻居
    const neighbors = [
      { col: current.col - 1, row: current.row },
      { col: current.col + 1, row: current.row },
      { col: current.col, row: current.row - 1 },
      { col: current.col, row: current.row + 1 },
    ];
    
    for (const nb of neighbors) {
      if (nb.col < 0 || nb.col >= MAP_COLS || nb.row < 0 || nb.row >= MAP_ROWS) continue;
      if (closedSet.has(`${nb.col},${nb.row}`)) continue;
      // 目标格子即使有障碍也允许（NPC 站在目标旁边）
      if (nb.col !== endCol || nb.row !== endRow) {
        if (collisionMap[nb.row]?.[nb.col]) continue;
      }
      
      const g = current.g + 1;
      const h = heuristic(nb, { col: endCol, row: endRow });
      const f = g + h;
      
      const existing = openSet.find(n => n.col === nb.col && n.row === nb.row);
      if (existing) {
        if (g < existing.g) {
          existing.g = g;
          existing.f = f;
          existing.parent = current;
        }
      } else {
        openSet.push({ col: nb.col, row: nb.row, g, h, f, parent: current });
      }
    }
  }
  
  return []; // 找不到路径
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
      // 初始化像素坐标（从格子坐标计算）
      x: n.tileX,
      y: n.tileY,
      // 移动相关
      isMovingToTarget: false,
      moveProgress: 0,
      movePath: [],
      targetTileX: n.tileX,
      targetTileY: n.tileY,
      // 气泡
      speechBubble: undefined,
      speechBubbleTimer: 0,
    }))
  );
  const rafRef = useRef<number>(0);
  const frameCountRef = useRef(0);
  const playTimeRef = useRef<number>(initialSave?.playTime ?? 0);
  const playTimeTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [gameMinutes, setGameMinutes] = useState(360);
  const [gameDay, setGameDay] = useState(1);
  const gameMinutesRef = useRef(360);
  const gameDayRef = useRef(1);
  
  const [aiDialogue, setAiDialogue] = useState<AiDialogueState>({
    open: false, npc: null, npcId: '', messages: [],
    inputText: '', isLoading: false, npcThought: '', npcEmotion: '', npcAction: '',
  });
  const aiDialogueRef = useRef(aiDialogue);
  aiDialogueRef.current = aiDialogue;
  
  const [npcStates, setNpcStates] = useState<Record<string, {
    currentAction: string; currentEmotion: string; currentThought: string | null;
    tileX?: number; tileY?: number; speechBubble?: string;
  }>>({});
  const npcStatesRef = useRef(npcStates);
  npcStatesRef.current = npcStates;
  
  const [savePanel, setSavePanel] = useState<SavePanelState>({ open: false, mode: 'save', message: '' });
  const savePanelRef = useRef(savePanel);
  savePanelRef.current = savePanel;
  const [saveSlots, setSaveSlots] = useState<(SaveData | null)[]>(() => getSaveSlots());

  // 迷你游戏状态
  const [miniGameOpen, setMiniGameOpen] = useState(false);
  const miniGameOpenRef = useRef(false);
  miniGameOpenRef.current = miniGameOpen;
  
  // tRPC mutations
  const initNpcMutation = trpc.npc.init.useMutation();
  const chatMutation = trpc.npc.chat.useMutation();
  const runAllAgentCyclesMutation = trpc.npc.runAllAgentCycles.useMutation();
  const perceiveMutation = trpc.npc.perceive.useMutation();
  const npcStatesQuery = trpc.npc.getAllStates.useQuery(undefined, { refetchInterval: 30000 });
  
  // 初始化 NPC
  useEffect(() => {
    initNpcMutation.mutate(undefined, {
      onSuccess: () => {
        console.log('[AI] NPC profiles initialized');
        npcStatesQuery.refetch();
      },
      onError: (err) => console.error('[AI] Failed to init NPCs:', err),
    });
  }, []);
  
  // 同步 NPC 状态（包括位置）
  useEffect(() => {
    if (npcStatesQuery.data) {
      const stateMap: typeof npcStates = {};
      for (const state of npcStatesQuery.data) {
        stateMap[state.npcId] = {
          currentAction: state.currentAction,
          currentEmotion: state.currentEmotion,
          currentThought: state.currentThought ?? null,
          tileX: state.tileX ?? undefined,
          tileY: state.tileY ?? undefined,
        };
      }
      setNpcStates(stateMap);
      
      // 更新 NPC 移动目标
      npcsRef.current.forEach(npc => {
        const backendId = NPC_ID_MAP[npc.id] ?? npc.id;
        const state = stateMap[backendId];
        if (state?.tileX !== undefined && state?.tileY !== undefined) {
          const targetX = state.tileX;
          const targetY = state.tileY;
          if (targetX !== npc.tileX || targetY !== npc.tileY) {
            // 计算路径
            const path = findPath(npc.tileX, npc.tileY, targetX, targetY, collisionMapRef.current);
            if (path.length > 0) {
              npc.movePath = path;
              npc.targetTileX = targetX;
              npc.targetTileY = targetY;
              npc.isMovingToTarget = true;
            }
          }
          // 更新气泡
          if (state.currentAction) {
            const emotionEmoji: Record<string, string> = {
              "愉快": "😊", "高兴": "😄", "兴奋": "🎉", "满足": "😌",
              "担忧": "😟", "焦虑": "😰", "悲伤": "😢",
              "平静": "😶", "专注": "🤔", "思考": "💭",
              "好奇": "🤔", "惊讶": "😮", "疲惫": "😴",
              "积极": "💪", "热情": "🔥",
            };
            const emoji = emotionEmoji[state.currentEmotion] ?? "💬";
            const shortAction = state.currentAction.length > 8 ? state.currentAction.substring(0, 8) + "..." : state.currentAction;
            npc.speechBubble = `${emoji} ${shortAction}`;
            npc.speechBubbleTimer = NPC_SPEECH_BUBBLE_DURATION;
          }
        }
      });
    }
  }, [npcStatesQuery.data]);
  
  // 游戏时钟
  useEffect(() => {
    const timer = setInterval(() => {
      setGameMinutes(prev => {
        const next = prev + GAME_MINUTES_PER_REAL_SECOND;
        if (next >= 24 * 60) {
          setGameDay(d => { gameDayRef.current = d + 1; return d + 1; });
          gameMinutesRef.current = next % (24 * 60);
          return next % (24 * 60);
        }
        gameMinutesRef.current = next;
        return next;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);
  
  // 每游戏小时触发完整 Generative Agents 循环
  useEffect(() => {
    if (gameMinutes % 60 === 0) {
      const gameTime = minutesToTimeStr(gameMinutes);
      const gameDate = getGameDate(gameDay);
      
      // 准备当前所有 NPC 状态（用于感知附近 NPC）
      const allNpcStates = npcsRef.current.map(npc => {
        const backendId = NPC_ID_MAP[npc.id] ?? npc.id;
        const state = npcStatesRef.current[backendId];
        return {
          npcId: backendId,
          tileX: npc.tileX,
          tileY: npc.tileY,
          currentAction: state?.currentAction ?? "休息",
          currentLocation: "村子",
        };
      });
      
      // 触发完整 Agent 循环（感知→计划→行动→反思）
      runAllAgentCyclesMutation.mutate(
        { gameTime, gameDate, allNpcStates },
        {
          onSuccess: (results) => {
            console.log(`[AgentCycle] ${gameTime} - Updated ${results.length} NPCs`);
            // 更新 NPC 状态和移动目标
            const stateMap = { ...npcStatesRef.current };
            results.forEach(result => {
              stateMap[result.npcId] = {
                currentAction: result.action,
                currentEmotion: result.emotion,
                currentThought: result.thought,
                tileX: result.tileX,
                tileY: result.tileY,
                speechBubble: result.speechBubble,
              };
              
              // 更新对应 NPC 的移动目标
              const npc = npcsRef.current.find(n => (NPC_ID_MAP[n.id] ?? n.id) === result.npcId);
              if (npc && (result.tileX !== npc.tileX || result.tileY !== npc.tileY)) {
                const path = findPath(npc.tileX, npc.tileY, result.tileX, result.tileY, collisionMapRef.current);
                if (path.length > 0) {
                  npc.movePath = path;
                  npc.targetTileX = result.tileX;
                  npc.targetTileY = result.tileY;
                  npc.isMovingToTarget = true;
                }
              }
              if (npc && result.speechBubble) {
                npc.speechBubble = result.speechBubble;
                npc.speechBubbleTimer = NPC_SPEECH_BUBBLE_DURATION;
              }
            });
            setNpcStates(stateMap);
          },
          onError: (err) => console.error('[AgentCycle] Failed:', err),
        }
      );
    }
  }, [gameMinutes]);
  
  // 游玩时间计时
  useEffect(() => {
    playTimeTimerRef.current = setInterval(() => { playTimeRef.current += 1; }, 1000);
    return () => { if (playTimeTimerRef.current) clearInterval(playTimeTimerRef.current); };
  }, []);
  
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
  
  const isWalkable = useCallback((col: number, row: number): boolean => {
    if (col < 0 || col >= MAP_COLS || row < 0 || row >= MAP_ROWS) return false;
    if (collisionMapRef.current[row]?.[col]) return false;
    return true;
  }, []);
  
  const startAiDialogue = useCallback((npc: NPC) => {
    const backendId = NPC_ID_MAP[npc.id] ?? npc.id;
    const state = npcStatesRef.current[backendId];
    npc.metPlayer = true;
    
    // 触发感知：NPC 感知到玩家靠近
    const player = playerRef.current;
    perceiveMutation.mutate({
      npcId: backendId,
      nearbyPlayer: { name: playerName, tileX: player.tileX, tileY: player.tileY },
      gameTime: minutesToTimeStr(gameMinutesRef.current),
    });
    
    setAiDialogue({
      open: true, npc, npcId: backendId, messages: [],
      inputText: '', isLoading: false,
      npcThought: state?.currentThought ?? '...',
      npcEmotion: state?.currentEmotion ?? '平静',
      npcAction: state?.currentAction ?? '休息',
    });
  }, [playerName, perceiveMutation]);
  
  const sendAiMessage = useCallback(() => {
    const d = aiDialogueRef.current;
    if (!d.open || !d.npc || d.isLoading || !d.inputText.trim()) return;
    const message = d.inputText.trim();
    const gameTime = minutesToTimeStr(gameMinutesRef.current);
    setAiDialogue(prev => ({
      ...prev,
      messages: [...prev.messages, { role: 'player', text: message }],
      inputText: '', isLoading: true,
    }));
    chatMutation.mutate({ npcId: d.npcId, playerName, message, gameTime }, {
      onSuccess: (result) => {
        setAiDialogue(prev => ({
          ...prev,
          messages: [...prev.messages, { role: 'npc', text: result.response, emotion: result.emotion }],
          isLoading: false, npcThought: result.thought, npcEmotion: result.emotion,
        }));
        // 更新 NPC 头顶气泡
        const npc = npcsRef.current.find(n => (NPC_ID_MAP[n.id] ?? n.id) === d.npcId);
        if (npc) {
          npc.speechBubble = `💬 ${result.response.substring(0, 10)}...`;
          npc.speechBubbleTimer = NPC_SPEECH_BUBBLE_DURATION * 2;
        }
        setTimeout(() => {
          const el = document.getElementById('chat-messages');
          if (el) el.scrollTop = el.scrollHeight;
        }, 50);
      },
      onError: () => {
        setAiDialogue(prev => ({
          ...prev,
          messages: [...prev.messages, { role: 'npc', text: '（思绪有些混乱，稍后再聊？）', emotion: '困惑' }],
          isLoading: false,
        }));
      }
    });
  }, [playerName, chatMutation]);
  
  const closeAiDialogue = useCallback(() => {
    setAiDialogue(prev => ({ ...prev, open: false }));
  }, []);
  
  // 主游戏循环
  const gameLoop = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    frameCountRef.current++;
    const player = playerRef.current;
    const keys = keysRef.current;
    const isDialogueOpen = aiDialogueRef.current.open;
    const isSavePanelOpen = savePanelRef.current.open;
    
    // 玩家移动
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
    
    // NPC 自主移动（沿路径移动）
    npcsRef.current.forEach(npc => {
      if (npc.isMovingToTarget && npc.movePath && npc.movePath.length > 0) {
        const nextStep = npc.movePath[0];
        // 计算当前像素坐标
        const currentPixelX = npc.tileX * TILE_SIZE;
        const currentPixelY = npc.tileY * TILE_SIZE;
        const targetPixelX = nextStep.tileX * TILE_SIZE;
        const targetPixelY = nextStep.tileY * TILE_SIZE;
        
        // 更新移动进度
        npc.moveProgress = (npc.moveProgress ?? 0) + NPC_MOVE_SPEED;
        
        if (npc.moveProgress >= 1) {
          // 到达下一个格子
          npc.tileX = nextStep.tileX;
          npc.tileY = nextStep.tileY;
          npc.x = npc.tileX;
          npc.y = npc.tileY;
          npc.moveProgress = 0;
          npc.movePath = npc.movePath.slice(1);
          
          // 更新方向
          const dx = nextStep.tileX - npc.tileX;
          const dy = nextStep.tileY - npc.tileY;
          if (Math.abs(dx) > Math.abs(dy)) {
            npc.direction = dx > 0 ? 'right' : 'left';
          } else if (dy !== 0) {
            npc.direction = dy > 0 ? 'down' : 'up';
          }
          
          if (npc.movePath.length === 0) {
            npc.isMovingToTarget = false;
          }
        } else {
          // 插值计算像素坐标（用于渲染）
          npc.x = npc.tileX + (nextStep.tileX - npc.tileX) * npc.moveProgress;
          npc.y = npc.tileY + (nextStep.tileY - npc.tileY) * npc.moveProgress;
        }
      }
      
      // 倒计时气泡
      if (npc.speechBubbleTimer && npc.speechBubbleTimer > 0) {
        npc.speechBubbleTimer--;
        if (npc.speechBubbleTimer <= 0) {
          npc.speechBubble = undefined;
        }
      }
    });
    
    // 相机跟随
    const targetCamX = player.x - VIEWPORT_W / 2 + TILE_SIZE / 2;
    const targetCamY = player.y - VIEWPORT_H / 2 + TILE_SIZE / 2;
    cameraRef.current.x = Math.max(0, Math.min(MAP_COLS * TILE_SIZE - VIEWPORT_W, targetCamX));
    cameraRef.current.y = Math.max(0, Math.min(MAP_ROWS * TILE_SIZE - VIEWPORT_H, targetCamY));
    
    // 渲染地图
    ctx.clearRect(0, 0, VIEWPORT_W, VIEWPORT_H);
    renderMap(ctx, cameraRef.current.x, cameraRef.current.y, VIEWPORT_W, VIEWPORT_H, frameCountRef.current);
    
    // 渲染 NPC（使用插值坐标）
    npcsRef.current.forEach(npc => {
      const npcPixelX = (npc.x ?? npc.tileX) * TILE_SIZE;
      const npcPixelY = (npc.y ?? npc.tileY) * TILE_SIZE;
      const npcPx = npcPixelX - cameraRef.current.x;
      const npcPy = npcPixelY - cameraRef.current.y;
      if (npcPx > -TILE_SIZE && npcPx < VIEWPORT_W + TILE_SIZE && npcPy > -TILE_SIZE && npcPy < VIEWPORT_H + TILE_SIZE) {
        const dist = Math.sqrt(Math.pow((npc.x ?? npc.tileX) - player.tileX, 2) + Math.pow((npc.y ?? npc.tileY) - player.tileY, 2));
        drawNPC(ctx, npc, npcPx, npcPy, frameCountRef.current, dist <= NPC_INTERACT_DISTANCE);
        
        // 绘制头顶气泡（行动描述）
        if (npc.speechBubble && npc.speechBubbleTimer && npc.speechBubbleTimer > 0) {
          const alpha = Math.min(1, npc.speechBubbleTimer / 30); // 淡出效果
          const bubbleText = npc.speechBubble;
          const bubbleW = Math.min(bubbleText.length * 6 + 12, 120);
          const bubbleX = npcPx + TILE_SIZE / 2 - bubbleW / 2;
          const bubbleY = npcPy - 36;
          
          ctx.globalAlpha = alpha;
          ctx.fillStyle = 'rgba(255,255,255,0.92)';
          ctx.fillRect(bubbleX, bubbleY, bubbleW, 16);
          ctx.fillStyle = 'rgba(255,255,255,0.92)';
          ctx.fillRect(bubbleX + bubbleW / 2 - 4, bubbleY + 14, 8, 4);
          ctx.strokeStyle = '#888';
          ctx.lineWidth = 1;
          ctx.strokeRect(bubbleX, bubbleY, bubbleW, 16);
          ctx.fillStyle = '#333';
          ctx.font = '7px "Press Start 2P", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(bubbleText.substring(0, 16), npcPx + TILE_SIZE / 2, bubbleY + 11);
          ctx.globalAlpha = 1;
        }
        
        // 靠近时显示 E 提示
        if (dist <= NPC_INTERACT_DISTANCE + 2) {
          ctx.fillStyle = 'rgba(0,0,0,0.6)';
          ctx.fillRect(npcPx, npcPy - 22, TILE_SIZE, 14);
          ctx.fillStyle = '#FFD700';
          ctx.font = '6px "Press Start 2P", monospace';
          ctx.textAlign = 'center';
          ctx.fillText('E 对话', npcPx + TILE_SIZE / 2, npcPy - 11);
        }
        
        // NPC 名字标签
        const backendId = NPC_ID_MAP[npc.id] ?? npc.id;
        const state = npcStatesRef.current[backendId];
        if (state && dist <= 4) {
          const nameLabel = npc.name.slice(0, 4);
          const labelW = nameLabel.length * 6 + 8;
          ctx.fillStyle = 'rgba(0,0,0,0.5)';
          ctx.fillRect(npcPx + TILE_SIZE / 2 - labelW / 2, npcPy - 14, labelW, 11);
          ctx.fillStyle = npc.color;
          ctx.font = '6px "Press Start 2P", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(nameLabel, npcPx + TILE_SIZE / 2, npcPy - 5);
        }
      }
    });
    
    // 渲染玩家
    const playerPx = player.x - cameraRef.current.x;
    const playerPy = player.y - cameraRef.current.y;
    drawPlayer(ctx, playerPx, playerPy, player.direction, player.animFrame, player.isMoving);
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
      if (e.key === 'Escape') {
        if (savePanelRef.current.open) { setSavePanel(p => ({ ...p, open: false })); return; }
        if (aiDialogueRef.current.open) { closeAiDialogue(); return; }
      }
      if ((e.key === 'F5' || e.key === 'F6') && !aiDialogueRef.current.open) {
        e.preventDefault();
        if (e.key === 'F5') { setSavePanel({ open: true, mode: 'save', message: '' }); setSaveSlots(getSaveSlots()); }
        else { setSavePanel({ open: true, mode: 'load', message: '' }); setSaveSlots(getSaveSlots()); }
        return;
      }
      if ((e.key === 'e' || e.key === 'E' || e.key === ' ') && !aiDialogueRef.current.open && !savePanelRef.current.open) {
        e.preventDefault();
        const player = playerRef.current;
        for (const npc of npcsRef.current) {
          const dist = Math.sqrt(Math.pow((npc.x ?? npc.tileX) - player.tileX, 2) + Math.pow((npc.y ?? npc.tileY) - player.tileY, 2));
          if (dist <= NPC_INTERACT_DISTANCE) { startAiDialogue(npc); break; }
        }
      }
      if (e.key === 'Enter' && aiDialogueRef.current.open) {
        e.preventDefault();
        sendAiMessage();
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => { keysRef.current.delete(e.key); };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [startAiDialogue, sendAiMessage, closeAiDialogue]);
  
  // 启动游戏循环
  useEffect(() => {
    rafRef.current = requestAnimationFrame(gameLoop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [gameLoop]);
  
  const gameTimeStr = minutesToTimeStr(gameMinutes);
  
  // 移动端按钮处理
  const handleMobileBtn = useCallback((key: string, pressed: boolean) => {
    if (pressed) keysRef.current.add(key); else keysRef.current.delete(key);
  }, []);
  const handleMobileInteract = useCallback(() => {
    if (aiDialogueRef.current.open) { closeAiDialogue(); return; }
    const player = playerRef.current;
    for (const npc of npcsRef.current) {
      const dist = Math.sqrt(Math.pow((npc.x ?? npc.tileX) - player.tileX, 2) + Math.pow((npc.y ?? npc.tileY) - player.tileY, 2));
      if (dist <= NPC_INTERACT_DISTANCE) { startAiDialogue(npc); break; }
    }
  }, [startAiDialogue, closeAiDialogue]);
  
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
          style={{ display: 'block', imageRendering: 'pixelated' }}
        />
        
        {/* 游戏时间 HUD */}
        <div style={{
          position: 'absolute', top: '8px', left: '8px',
          background: 'rgba(10,10,26,0.85)', border: '2px solid #4A235A',
          padding: '4px 10px', fontSize: '8px', color: '#FFD700',
          display: 'flex', gap: '10px', alignItems: 'center',
        }}>
          <span>⏰ {gameTimeStr}</span>
          <span style={{ color: '#9C7EC8' }}>第{gameDay}天</span>
          {runAllAgentCyclesMutation.isPending && (
            <span style={{ color: '#7EC850', fontSize: '6px' }}>🤖 AI思考中...</span>
          )}
        </div>
        
        {/* 小地图 */}
        <div style={{ position: 'absolute', top: '8px', right: '8px' }}>
          <MiniMap
            playerTileX={playerRef.current.tileX}
            playerTileY={playerRef.current.tileY}
            npcs={npcsRef.current}
          />
        </div>
        
        {/* AI 对话界面 */}
        {aiDialogue.open && aiDialogue.npc && (
          <div style={{
            position: 'absolute', inset: 0,
            background: 'rgba(10,10,26,0.95)',
            display: 'flex', flexDirection: 'column',
          }}>
            {/* 对话头部 */}
            <div style={{
              background: 'linear-gradient(90deg, #1A1A2E 0%, #2A1A4E 100%)',
              borderBottom: '2px solid #7B2FBE',
              padding: '10px 16px',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ fontSize: '20px' }}>{aiDialogue.npc.emoji}</span>
                <div>
                  <div style={{ color: '#FFD700', fontSize: '10px', letterSpacing: '1px' }}>{aiDialogue.npc.name}</div>
                  <div style={{ color: '#9C7EC8', fontSize: '7px', marginTop: '2px' }}>
                    {aiDialogue.npcEmotion} · {aiDialogue.npcAction}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {/* 玩游戏按钮 */}
                {aiDialogue.npcId && NPC_GAME_MAP[aiDialogue.npcId] && (
                  <button
                    onClick={() => setMiniGameOpen(true)}
                    style={{
                      background: 'rgba(255,215,0,0.15)', border: '1px solid #FFD700',
                      color: '#FFD700', padding: '3px 8px', fontSize: '7px',
                      fontFamily: '"Press Start 2P", monospace', cursor: 'pointer',
                    }}
                  >
                    🎮 {GAME_NAMES[NPC_GAME_MAP[aiDialogue.npcId]]}
                  </button>
                )}
                <div style={{ color: '#4A8C4A', fontSize: '7px', background: 'rgba(74,140,74,0.15)', padding: '3px 8px', border: '1px solid #4A8C4A' }}>
                  🤖 Generative Agent
                </div>
                <button onClick={closeAiDialogue} style={{
                  background: 'transparent', border: '1px solid #555', color: '#888',
                  padding: '3px 8px', fontSize: '8px', fontFamily: '"Press Start 2P", monospace', cursor: 'pointer',
                }}>✕</button>
              </div>
            </div>
            
            {/* NPC 内心想法 */}
            {aiDialogue.npcThought && (
              <div style={{
                background: 'rgba(123,47,190,0.1)', borderBottom: '1px solid #4A235A',
                padding: '6px 16px', fontSize: '7px', color: '#9C7EC8', fontStyle: 'italic',
              }}>
                💭 {aiDialogue.npc.name}的想法：{aiDialogue.npcThought}
              </div>
            )}
            
            {/* 对话消息 */}
            <div id="chat-messages" style={{
              flex: 1, overflowY: 'auto', padding: '12px 16px',
              display: 'flex', flexDirection: 'column', gap: '10px',
            }}>
              {aiDialogue.messages.length === 0 && (
                <div style={{ color: '#555', fontSize: '8px', textAlign: 'center', marginTop: '20px' }}>
                  <div style={{ marginBottom: '8px', fontSize: '24px' }}>{aiDialogue.npc.emoji}</div>
                  <div>和 {aiDialogue.npc.name} 打个招呼吧！</div>
                  <div style={{ color: '#444', marginTop: '6px', fontSize: '7px' }}>TA 有自己的记忆、计划和想法...</div>
                  {aiDialogue.npcAction && (
                    <div style={{ color: '#5A5A7A', marginTop: '4px', fontSize: '7px' }}>
                      当前：{aiDialogue.npcAction}
                    </div>
                  )}
                  {aiDialogue.npcId && NPC_GAME_MAP[aiDialogue.npcId] && (
                    <button
                      onClick={() => setMiniGameOpen(true)}
                      style={{
                        background: 'rgba(255,215,0,0.15)', border: '1px solid #FFD700',
                        color: '#FFD700', padding: '4px 10px', fontSize: '7px', marginTop: '8px',
                        fontFamily: '"Press Start 2P", monospace', cursor: 'pointer',
                      }}
                    >
                      🎮 玩{GAME_NAMES[NPC_GAME_MAP[aiDialogue.npcId]]}
                    </button>
                  )}
                </div>
              )}
              {aiDialogue.messages.map((msg, i) => (
                <div key={i} style={{
                  display: 'flex',
                  flexDirection: msg.role === 'player' ? 'row-reverse' : 'row',
                  gap: '8px', alignItems: 'flex-start',
                }}>
                  <div style={{ fontSize: '16px', flexShrink: 0, marginTop: '2px' }}>
                    {msg.role === 'player' ? '🧑' : aiDialogue.npc!.emoji}
                  </div>
                  <div style={{
                    maxWidth: '75%',
                    background: msg.role === 'player' ? 'rgba(123,47,190,0.3)' : 'rgba(26,26,46,0.9)',
                    border: msg.role === 'player' ? '1px solid #7B2FBE' : '1px solid #4A235A',
                    padding: '8px 12px',
                    fontSize: '9px', color: '#FFFDE7', lineHeight: '1.7',
                  }}>
                    {msg.text}
                    {msg.emotion && msg.role === 'npc' && (
                      <div style={{ color: '#9C7EC8', fontSize: '7px', marginTop: '4px' }}>[{msg.emotion}]</div>
                    )}
                  </div>
                </div>
              ))}
              {aiDialogue.isLoading && (
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <span style={{ fontSize: '16px' }}>{aiDialogue.npc.emoji}</span>
                  <div style={{
                    background: 'rgba(26,26,46,0.9)', border: '1px solid #4A235A',
                    padding: '8px 12px', fontSize: '9px', color: '#9C7EC8',
                  }}>
                    <span style={{ animation: 'blink 0.5s step-end infinite' }}>思考中...</span>
                  </div>
                </div>
              )}
            </div>
            
            {/* 输入框 */}
            <div style={{
              borderTop: '2px solid #4A235A', padding: '10px 12px',
              background: '#0A0A1A', display: 'flex', gap: '8px',
            }}>
              <input
                type="text"
                value={aiDialogue.inputText}
                onChange={e => setAiDialogue(prev => ({ ...prev, inputText: e.target.value }))}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); sendAiMessage(); } }}
                placeholder={`和 ${aiDialogue.npc.name} 说话...`}
                disabled={aiDialogue.isLoading}
                autoFocus
                style={{
                  flex: 1, background: 'rgba(26,26,46,0.8)', border: '1px solid #4A235A',
                  color: '#FFFDE7', padding: '8px 12px', fontSize: '9px',
                  fontFamily: '"Press Start 2P", monospace', outline: 'none',
                }}
              />
              <button
                onClick={sendAiMessage}
                disabled={aiDialogue.isLoading || !aiDialogue.inputText.trim()}
                style={{
                  background: '#7B2FBE', border: '1px solid #4A235A',
                  color: '#FFFDE7', padding: '8px 14px', fontSize: '8px',
                  fontFamily: '"Press Start 2P", monospace', cursor: 'pointer',
                  opacity: aiDialogue.isLoading || !aiDialogue.inputText.trim() ? 0.5 : 1,
                }}
              >发送</button>
            </div>

            {/* 迷你游戏面板 */}
            {miniGameOpen && aiDialogue.npc && (
              <MiniGamePanel
                npcId={aiDialogue.npcId}
                npcName={aiDialogue.npc.name}
                npcEmoji={aiDialogue.npc.emoji ?? '🧑'}
                onClose={() => setMiniGameOpen(false)}
                onResult={(won, message) => {
                  // 把游戏结果添加到对话消息中
                  const resultEmoji = won ? '🎉' : '😅';
                  setAiDialogue(prev => ({
                    ...prev,
                    messages: [...prev.messages, {
                      role: 'npc',
                      text: `${resultEmoji} [游戏结束] ${message}`,
                      emotion: won ? '高兴' : '鼓励',
                    }],
                  }));
                  setMiniGameOpen(false);
                }}
              />
            )}
          </div>
        )}
        
        {/* 存档面板 */}
        {savePanel.open && (
          <div style={{
            position: 'absolute', inset: 0,
            background: 'rgba(10,10,26,0.95)',
            display: 'flex', flexDirection: 'column',
            padding: '20px',
          }}>
            <div style={{ color: '#FFD700', fontSize: '10px', marginBottom: '16px', textAlign: 'center' }}>
              {savePanel.mode === 'save' ? '💾 存档' : '📂 读档'}
            </div>
            {saveSlots.map((slot, i) => (
              <div key={i} style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                background: 'rgba(26,26,46,0.8)', border: '1px solid #4A235A',
                padding: '10px 14px', marginBottom: '8px',
              }}>
                <div style={{ fontSize: '8px', color: '#FFFDE7' }}>
                  <div style={{ color: '#9C7EC8', marginBottom: '4px' }}>档位 {i + 1}</div>
                  {slot ? (
                    <div>
                      <div>{slot.playerName}</div>
                      <div style={{ color: '#555', fontSize: '7px', marginTop: '2px' }}>
                        {Math.floor(slot.playTime / 60)}分钟
                      </div>
                    </div>
                  ) : (
                    <div style={{ color: '#555' }}>空档位</div>
                  )}
                </div>
                <div style={{ display: 'flex', gap: '6px' }}>
                  {savePanel.mode === 'save' ? (
                    <button onClick={() => handleSave(i)} style={{
                      background: '#7B2FBE', border: '1px solid #4A235A',
                      color: '#FFFDE7', padding: '4px 8px', fontSize: '7px',
                      fontFamily: '"Press Start 2P", monospace', cursor: 'pointer',
                    }}>存入</button>
                  ) : (
                    slot && (
                      <button onClick={() => handleLoad(i)} style={{
                        background: '#1A6B1A', border: '1px solid #4A235A',
                        color: '#FFFDE7', padding: '4px 8px', fontSize: '7px',
                        fontFamily: '"Press Start 2P", monospace', cursor: 'pointer',
                      }}>读取</button>
                    )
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
        )}
      </div>
      
      {/* 底部工具栏 */}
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
        <div style={{
          background: '#1A1A2E', border: '2px solid #4A8C4A', color: '#7EC850',
          padding: '7px 14px', fontSize: '7px', fontFamily: '"Press Start 2P", monospace',
          display: 'flex', alignItems: 'center', gap: '6px',
        }}>
          🤖 Generative Agents · {gameTimeStr}
        </div>
      </div>
      
      {/* 移动端控制 */}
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
        #chat-messages::-webkit-scrollbar { width: 4px; }
        #chat-messages::-webkit-scrollbar-track { background: #0A0A1A; }
        #chat-messages::-webkit-scrollbar-thumb { background: #4A235A; }
      `}</style>
    </div>
  );
}

function MobileBtn({ label, onPress, onRelease }: { label: string; onPress: () => void; onRelease: () => void }) {
  return (
    <button
      onTouchStart={onPress}
      onTouchEnd={onRelease}
      onMouseDown={onPress}
      onMouseUp={onRelease}
      style={{
        background: 'rgba(26,26,46,0.9)', border: '2px solid #4A235A',
        color: '#FFFDE7', width: '44px', height: '44px', fontSize: '14px',
        fontFamily: '"Press Start 2P", monospace', cursor: 'pointer',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        userSelect: 'none',
      }}
    >{label}</button>
  );
}

function MiniMap({ playerTileX, playerTileY, npcs }: { playerTileX: number; playerTileY: number; npcs: NPC[] }) {
  const scale = 2;
  const w = MAP_COLS * scale;
  const h = MAP_ROWS * scale;
  return (
    <svg width={w} height={h} style={{ border: '2px solid #4A235A', background: '#1A2A1A', imageRendering: 'pixelated' }}>
      <rect width={w} height={h} fill="#3A5F3A" />
      <rect x={19 * scale} y={2 * scale} width={2 * scale} height={26 * scale} fill="#D4A96A" opacity="0.8" />
      <rect x={2 * scale} y={14 * scale} width={36 * scale} height={2 * scale} fill="#D4A96A" opacity="0.8" />
      <rect x={14 * scale} y={5 * scale} width={5 * scale} height={6 * scale} fill="#4FC3F7" opacity="0.9" />
      {npcs.map(npc => (
        <rect key={npc.id}
          x={(npc.x ?? npc.tileX) * scale}
          y={(npc.y ?? npc.tileY) * scale}
          width={scale} height={scale}
          fill={npc.metPlayer ? '#FFD700' : npc.color} />
      ))}
      <rect x={playerTileX * scale - 1} y={playerTileY * scale - 1} width={scale + 2} height={scale + 2} fill="#FFFFFF" />
    </svg>
  );
}
