// ============================================================
// 像素冒险世界 - 游戏核心类型定义
// 设计风格：16位SNES像素RPG，温暖友好的视觉语言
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

// 地图瓦片类型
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

// 瓦片属性
export interface TileConfig {
  type: TileType;
  walkable: boolean;
  color: string;
  label?: string;
}

// NPC 定义
export interface NPC {
  id: string;
  name: string;
  x: number; // tile col
  y: number; // tile row
  direction: Direction;
  color: string;
  hatColor?: string;
  skinColor: string;
  dialogues: DialogueLine[];
  currentDialogueIndex: number;
  emoji?: string;
  role: string;
}

export interface DialogueLine {
  text: string;
  speaker?: string;
}

// 玩家状态
export interface PlayerState {
  x: number; // pixel x
  y: number; // pixel y
  tileX: number; // tile col
  tileY: number; // tile row
  direction: Direction;
  isMoving: boolean;
  animFrame: number;
  name: string;
}

// 游戏状态
export interface GameState {
  player: PlayerState;
  camera: Position;
  dialogueOpen: boolean;
  activeNPC: NPC | null;
  dialoguePage: number;
  gameStarted: boolean;
  playerName: string;
}
