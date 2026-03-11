// ============================================================
// 像素冒险世界 - 游戏核心类型定义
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

export interface NPC {
  id: string;
  name: string;
  x: number;
  y: number;
  direction: Direction;
  color: string;
  hatColor?: string;
  skinColor: string;
  dialogues: DialogueLine[];
  dialogues2?: DialogueLine[];   // 第二次及以后的对话（记住玩家名字）
  currentDialogueIndex: number;
  emoji?: string;
  role: string;
  metPlayer?: boolean;           // 是否已经见过玩家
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
