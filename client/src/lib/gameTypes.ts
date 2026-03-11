// ============================================================
// 像素冒险世界 - 游戏核心类型定义（Generative Agents 版）
// ============================================================
export type Direction = 'down' | 'left' | 'right' | 'up';

export interface Position {
  x: number;
  y: number;
}

export interface TilePosition {
  col: number;
  row: number;
}

export enum TileType {
  GRASS = 0,
  DIRT_PATH = 1,
  WATER = 2,
  TREE = 3,
  ROCK = 4,
  FLOWER_RED = 5,
  FLOWER_YELLOW = 6,
  FLOWER_BLUE = 7,
  HOUSE = 8,
  FENCE = 9,
  SAND = 10,
  TALL_GRASS = 11,
  BRIDGE = 12,
  SIGN = 13,
  WELL = 14,
  MARKET = 15,
  DEEP_WATER = 16,
  MOUNTAIN = 17,
}

export interface TileConfig {
  type: TileType;
  walkable: boolean;
  color: string;
  label?: string;
}

export interface DialogueLine {
  text: string;
  speaker?: string;
}

// NPC 接口（支持 Generative Agents 模式）
export interface NPC {
  id: string;
  name: string;
  // 像素坐标（渲染用）
  x?: number;
  y?: number;
  // 格子坐标（逻辑用）
  tileX: number;
  tileY: number;
  direction?: Direction;
  color: string;
  hatColor?: string;
  skinColor?: string;
  // 旧版脚本对话（兼容）
  dialogues?: DialogueLine[];
  dialogues2?: DialogueLine[];
  currentDialogueIndex: number;
  emoji?: string;
  role?: string;
  metPlayer?: boolean;
  // 新版字段
  dialogue?: string[];           // 简短对话备用
  isInteracting?: boolean;
  areaId?: string;               // 当前所在区域 ID
  // Generative Agents 状态（运行时填充）
  currentAction?: string;        // 当前行动描述
  currentEmotion?: string;       // 当前情绪
  currentThought?: string;       // 内心想法
  speechBubble?: string;         // 头顶气泡文字
  speechBubbleTimer?: number;    // 气泡显示倒计时
  // 移动目标（自主移动用）
  targetTileX?: number;
  targetTileY?: number;
  isMovingToTarget?: boolean;
  moveProgress?: number;         // 0-1 移动进度
  movePath?: Array<{ tileX: number; tileY: number }>; // 路径点
}

export interface PlayerState {
  x: number;
  y: number;
  tileX: number;
  tileY: number;
  direction: Direction;
  isMoving: boolean;
  animFrame: number;
  name: string;
}

export interface GameState {
  player: PlayerState;
  camera: Position;
  dialogueOpen: boolean;
  activeNPC: NPC | null;
  dialoguePage: number;
  gameStarted: boolean;
  playerName: string;
}
