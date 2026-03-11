// ============================================================
// 像素冒险世界 - 地图数据
// 地图尺寸: 40x30 tiles, 每格 32px
// ============================================================

import { TileType, NPC } from './gameTypes';

export const TILE_SIZE = 32;
export const MAP_COLS = 40;
export const MAP_ROWS = 30;

// 地图图层 (0=地面, 1=装饰/碰撞)
// T=Tree, R=Rock, W=Water, H=House, F=Fence, S=Sign, L=Well, M=Market, G=Tall Grass
// 0=Grass, 1=Dirt Path, 2=Water, 3=Tree, 4=Rock, 5=Flower Red, 6=Flower Yellow, 7=Flower Blue
// 8=House, 9=Fence, 10=Sand, 11=Tall Grass, 12=Bridge, 13=Sign, 14=Well, 15=Market
// 16=Deep Water, 17=Mountain

// 地面层 (40x30)
export const GROUND_LAYER: number[][] = [
  // Row 0
  [3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3],
  // Row 1
  [3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3],
  // Row 2
  [3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3],
  // Row 3
  [3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3],
  // Row 4
  [3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3],
  // Row 5
  [3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3],
  // Row 6
  [3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3],
  // Row 7
  [3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3],
  // Row 8
  [3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3],
  // Row 9
  [3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3],
  // Row 10
  [3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3],
  // Row 11
  [3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3],
  // Row 12
  [3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3],
  // Row 13
  [3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3],
  // Row 14
  [3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3],
  // Row 15
  [3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3],
  // Row 16
  [3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3],
  // Row 17
  [3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3],
  // Row 18
  [3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3],
  // Row 19
  [3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3],
  // Row 20
  [3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3],
  // Row 21
  [3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3],
  // Row 22
  [3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3],
  // Row 23
  [3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3],
  // Row 24
  [3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3],
  // Row 25
  [3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3],
  // Row 26
  [3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3],
  // Row 27
  [3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3],
  // Row 28
  [3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3],
  // Row 29
  [3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3],
];

// 装饰/碰撞层 (0=空, 其他=装饰物)
// 这里定义地图上的具体对象
export interface MapObject {
  col: number;
  row: number;
  type: TileType;
  walkable?: boolean;
}

export const MAP_OBJECTS: MapObject[] = [
  // === 道路系统 ===
  // 主干道 - 竖向 (col 19-20, row 2-27)
  ...Array.from({ length: 26 }, (_, i) => ({ col: 19, row: i + 2, type: TileType.DIRT_PATH, walkable: true })),
  ...Array.from({ length: 26 }, (_, i) => ({ col: 20, row: i + 2, type: TileType.DIRT_PATH, walkable: true })),
  // 主干道 - 横向 (col 2-37, row 14-15)
  ...Array.from({ length: 36 }, (_, i) => ({ col: i + 2, row: 14, type: TileType.DIRT_PATH, walkable: true })),
  ...Array.from({ length: 36 }, (_, i) => ({ col: i + 2, row: 15, type: TileType.DIRT_PATH, walkable: true })),
  // 北区小路 (col 9-10, row 2-13)
  ...Array.from({ length: 12 }, (_, i) => ({ col: 9, row: i + 2, type: TileType.DIRT_PATH, walkable: true })),
  ...Array.from({ length: 12 }, (_, i) => ({ col: 10, row: i + 2, type: TileType.DIRT_PATH, walkable: true })),
  // 南区小路 (col 29-30, row 16-27)
  ...Array.from({ length: 12 }, (_, i) => ({ col: 29, row: i + 16, type: TileType.DIRT_PATH, walkable: true })),
  ...Array.from({ length: 12 }, (_, i) => ({ col: 30, row: i + 16, type: TileType.DIRT_PATH, walkable: true })),
  // 东区小路 (col 32-37, row 8-9)
  ...Array.from({ length: 6 }, (_, i) => ({ col: i + 32, row: 8, type: TileType.DIRT_PATH, walkable: true })),
  ...Array.from({ length: 6 }, (_, i) => ({ col: i + 32, row: 9, type: TileType.DIRT_PATH, walkable: true })),

  // === 水域 ===
  // 中央湖泊
  { col: 16, row: 5, type: TileType.WATER, walkable: false },
  { col: 17, row: 5, type: TileType.WATER, walkable: false },
  { col: 15, row: 6, type: TileType.WATER, walkable: false },
  { col: 16, row: 6, type: TileType.WATER, walkable: false },
  { col: 17, row: 6, type: TileType.WATER, walkable: false },
  { col: 18, row: 6, type: TileType.WATER, walkable: false },
  { col: 14, row: 7, type: TileType.WATER, walkable: false },
  { col: 15, row: 7, type: TileType.WATER, walkable: false },
  { col: 16, row: 7, type: TileType.WATER, walkable: false },
  { col: 17, row: 7, type: TileType.WATER, walkable: false },
  { col: 18, row: 7, type: TileType.WATER, walkable: false },
  { col: 14, row: 8, type: TileType.WATER, walkable: false },
  { col: 15, row: 8, type: TileType.WATER, walkable: false },
  { col: 16, row: 8, type: TileType.WATER, walkable: false },
  { col: 17, row: 8, type: TileType.WATER, walkable: false },
  { col: 18, row: 8, type: TileType.WATER, walkable: false },
  { col: 15, row: 9, type: TileType.WATER, walkable: false },
  { col: 16, row: 9, type: TileType.WATER, walkable: false },
  { col: 17, row: 9, type: TileType.WATER, walkable: false },
  { col: 16, row: 10, type: TileType.WATER, walkable: false },
  // 东南小池塘
  { col: 32, row: 20, type: TileType.WATER, walkable: false },
  { col: 33, row: 20, type: TileType.WATER, walkable: false },
  { col: 32, row: 21, type: TileType.WATER, walkable: false },
  { col: 33, row: 21, type: TileType.WATER, walkable: false },
  { col: 34, row: 21, type: TileType.WATER, walkable: false },
  { col: 33, row: 22, type: TileType.WATER, walkable: false },
  { col: 34, row: 22, type: TileType.WATER, walkable: false },

  // === 树木 ===
  // 西北树林
  { col: 3, row: 3, type: TileType.TREE, walkable: false },
  { col: 5, row: 3, type: TileType.TREE, walkable: false },
  { col: 7, row: 3, type: TileType.TREE, walkable: false },
  { col: 3, row: 5, type: TileType.TREE, walkable: false },
  { col: 5, row: 5, type: TileType.TREE, walkable: false },
  { col: 7, row: 5, type: TileType.TREE, walkable: false },
  { col: 3, row: 7, type: TileType.TREE, walkable: false },
  { col: 5, row: 7, type: TileType.TREE, walkable: false },
  { col: 4, row: 4, type: TileType.TREE, walkable: false },
  { col: 6, row: 4, type: TileType.TREE, walkable: false },
  { col: 4, row: 6, type: TileType.TREE, walkable: false },
  { col: 6, row: 6, type: TileType.TREE, walkable: false },
  // 东北树林
  { col: 23, row: 3, type: TileType.TREE, walkable: false },
  { col: 25, row: 3, type: TileType.TREE, walkable: false },
  { col: 27, row: 3, type: TileType.TREE, walkable: false },
  { col: 24, row: 4, type: TileType.TREE, walkable: false },
  { col: 26, row: 4, type: TileType.TREE, walkable: false },
  { col: 23, row: 5, type: TileType.TREE, walkable: false },
  { col: 25, row: 5, type: TileType.TREE, walkable: false },
  // 南部树林
  { col: 4, row: 22, type: TileType.TREE, walkable: false },
  { col: 6, row: 22, type: TileType.TREE, walkable: false },
  { col: 8, row: 22, type: TileType.TREE, walkable: false },
  { col: 4, row: 24, type: TileType.TREE, walkable: false },
  { col: 6, row: 24, type: TileType.TREE, walkable: false },
  { col: 8, row: 24, type: TileType.TREE, walkable: false },
  { col: 5, row: 23, type: TileType.TREE, walkable: false },
  { col: 7, row: 23, type: TileType.TREE, walkable: false },
  // 东南树林
  { col: 35, row: 23, type: TileType.TREE, walkable: false },
  { col: 37, row: 23, type: TileType.TREE, walkable: false },
  { col: 36, row: 24, type: TileType.TREE, walkable: false },
  { col: 35, row: 25, type: TileType.TREE, walkable: false },
  { col: 37, row: 25, type: TileType.TREE, walkable: false },
  // 湖边树木
  { col: 13, row: 6, type: TileType.TREE, walkable: false },
  { col: 13, row: 8, type: TileType.TREE, walkable: false },
  { col: 19, row: 11, type: TileType.TREE, walkable: false },

  // === 建筑 ===
  // 村长家 (北区)
  { col: 11, row: 3, type: TileType.HOUSE, walkable: false },
  { col: 12, row: 3, type: TileType.HOUSE, walkable: false },
  { col: 11, row: 4, type: TileType.HOUSE, walkable: false },
  { col: 12, row: 4, type: TileType.HOUSE, walkable: false },
  // 商店 (东北)
  { col: 28, row: 3, type: TileType.HOUSE, walkable: false },
  { col: 29, row: 3, type: TileType.HOUSE, walkable: false },
  { col: 28, row: 4, type: TileType.HOUSE, walkable: false },
  { col: 29, row: 4, type: TileType.HOUSE, walkable: false },
  // 民居1 (西南)
  { col: 3, row: 17, type: TileType.HOUSE, walkable: false },
  { col: 4, row: 17, type: TileType.HOUSE, walkable: false },
  { col: 3, row: 18, type: TileType.HOUSE, walkable: false },
  { col: 4, row: 18, type: TileType.HOUSE, walkable: false },
  // 民居2 (东)
  { col: 33, row: 12, type: TileType.HOUSE, walkable: false },
  { col: 34, row: 12, type: TileType.HOUSE, walkable: false },
  { col: 33, row: 13, type: TileType.HOUSE, walkable: false },
  { col: 34, row: 13, type: TileType.HOUSE, walkable: false },
  // 神殿 (南)
  { col: 18, row: 22, type: TileType.HOUSE, walkable: false },
  { col: 19, row: 22, type: TileType.HOUSE, walkable: false },
  { col: 20, row: 22, type: TileType.HOUSE, walkable: false },
  { col: 18, row: 23, type: TileType.HOUSE, walkable: false },
  { col: 19, row: 23, type: TileType.HOUSE, walkable: false },
  { col: 20, row: 23, type: TileType.HOUSE, walkable: false },

  // === 岩石 ===
  { col: 22, row: 7, type: TileType.ROCK, walkable: false },
  { col: 23, row: 8, type: TileType.ROCK, walkable: false },
  { col: 31, row: 5, type: TileType.ROCK, walkable: false },
  { col: 32, row: 6, type: TileType.ROCK, walkable: false },
  { col: 10, row: 19, type: TileType.ROCK, walkable: false },
  { col: 11, row: 20, type: TileType.ROCK, walkable: false },
  { col: 36, row: 17, type: TileType.ROCK, walkable: false },
  { col: 37, row: 18, type: TileType.ROCK, walkable: false },

  // === 花朵 ===
  { col: 12, row: 6, type: TileType.FLOWER_RED, walkable: true },
  { col: 14, row: 11, type: TileType.FLOWER_YELLOW, walkable: true },
  { col: 18, row: 12, type: TileType.FLOWER_BLUE, walkable: true },
  { col: 22, row: 16, type: TileType.FLOWER_RED, walkable: true },
  { col: 24, row: 17, type: TileType.FLOWER_YELLOW, walkable: true },
  { col: 8, row: 16, type: TileType.FLOWER_BLUE, walkable: true },
  { col: 6, row: 19, type: TileType.FLOWER_RED, walkable: true },
  { col: 13, row: 20, type: TileType.FLOWER_YELLOW, walkable: true },
  { col: 25, row: 20, type: TileType.FLOWER_BLUE, walkable: true },
  { col: 31, row: 19, type: TileType.FLOWER_RED, walkable: true },
  { col: 35, row: 15, type: TileType.FLOWER_YELLOW, walkable: true },
  { col: 3, row: 12, type: TileType.FLOWER_BLUE, walkable: true },

  // === 高草丛 ===
  { col: 21, row: 17, type: TileType.TALL_GRASS, walkable: true },
  { col: 22, row: 18, type: TileType.TALL_GRASS, walkable: true },
  { col: 23, row: 17, type: TileType.TALL_GRASS, walkable: true },
  { col: 7, row: 10, type: TileType.TALL_GRASS, walkable: true },
  { col: 8, row: 11, type: TileType.TALL_GRASS, walkable: true },
  { col: 7, row: 12, type: TileType.TALL_GRASS, walkable: true },
  { col: 35, row: 19, type: TileType.TALL_GRASS, walkable: true },
  { col: 36, row: 20, type: TileType.TALL_GRASS, walkable: true },

  // === 路牌 ===
  { col: 19, row: 13, type: TileType.SIGN, walkable: false },
  { col: 11, row: 14, type: TileType.SIGN, walkable: false },

  // === 水井 ===
  { col: 17, row: 16, type: TileType.WELL, walkable: false },

  // === 市集摊位 ===
  { col: 22, row: 10, type: TileType.MARKET, walkable: false },
  { col: 23, row: 10, type: TileType.MARKET, walkable: false },

  // === 围栏 ===
  { col: 13, row: 3, type: TileType.FENCE, walkable: false },
  { col: 14, row: 3, type: TileType.FENCE, walkable: false },
  { col: 15, row: 3, type: TileType.FENCE, walkable: false },
  { col: 13, row: 5, type: TileType.FENCE, walkable: false },
  { col: 14, row: 5, type: TileType.FENCE, walkable: false },
  { col: 15, row: 5, type: TileType.FENCE, walkable: false },
];

// NPC 数据
export const NPCS: NPC[] = [
  {
    id: 'elder',
    name: '村长爷爷',
    x: 13,
    y: 6,
    direction: 'down',
    color: '#7B3F00',
    hatColor: '#4A235A',
    skinColor: '#FDBCB4',
    role: '老者',
    emoji: '🧙',
    metPlayer: false,
    dialogues: [
      { text: '欢迎来到像素村！年轻人，你终于来了。', speaker: '村长爷爷' },
      { text: '这片土地已经沉睡了很久，需要一位勇敢的冒险者来唤醒它的活力。', speaker: '村长爷爷' },
      { text: '向北走，你会发现神秘的湖泊；向东走，有热闹的市集；向南走，古老的神殿等待着你。', speaker: '村长爷爷' },
      { text: '记住，与村民多交谈，他们会告诉你许多有趣的故事！祝你旅途愉快，{name}！', speaker: '村长爷爷' },
    ],
    dialogues2: [
      { text: '哦，是{name}啊！又来找老夫了？', speaker: '村长爷爷' },
      { text: '探索得怎么样了？这个村子还有很多秘密等着你去发现。', speaker: '村长爷爷' },
      { text: '老夫年轻时也是个冒险者，哈哈。好好加油，{name}！', speaker: '村长爷爷' },
    ],
    currentDialogueIndex: 0,
  },
  {
    id: 'merchant',
    name: '胖胖商人',
    x: 22,
    y: 11,
    direction: 'down',
    color: '#27AE60',
    hatColor: '#8B4513',
    skinColor: '#FDBCB4',
    role: '商人',
    emoji: '🛒',
    metPlayer: false,
    dialogues: [
      { text: '哟！客官，来看看我的好货！', speaker: '胖胖商人' },
      { text: '我从远方带来了稀世珍宝！虽然现在还没上架……但很快就会有的！', speaker: '胖胖商人' },
      { text: '哈哈，开个玩笑。对了，你叫{name}对吧？下次来我会给你打折的！', speaker: '胖胖商人' },
    ],
    dialogues2: [
      { text: '{name}！你回来了！我就知道你会再来的！', speaker: '胖胖商人' },
      { text: '我记得你！上次我们聊得很开心。今天有什么需要的吗？', speaker: '胖胖商人' },
      { text: '虽然我还是什么都没有……哈哈哈！{name}，你真是我最好的客人！', speaker: '胖胖商人' },
    ],
    currentDialogueIndex: 0,
  },
  {
    id: 'girl',
    name: '小樱',
    x: 8,
    y: 17,
    direction: 'right',
    color: '#E91E8C',
    hatColor: '#FF69B4',
    skinColor: '#FFE0BD',
    role: '村民少女',
    emoji: '🌸',
    metPlayer: false,
    dialogues: [
      { text: '哇！你是新来的冒险者吗？好厉害！', speaker: '小樱' },
      { text: '我最喜欢在湖边摘花了！那里有好多漂亮的野花。', speaker: '小樱' },
      { text: '对了，听说湖的深处住着一只神秘的精灵，不知道是不是真的……', speaker: '小樱' },
      { text: '你叫{name}啊！好好听的名字！加油哦，{name}！', speaker: '小樱' },
    ],
    dialogues2: [
      { text: '{name}！你来啦！我在这里等你好久了！', speaker: '小樱' },
      { text: '今天湖边开了好多新的花，好漂亮！你要不要去看看？', speaker: '小樱' },
      { text: '我把你当成我最好的朋友了，{name}！要常来玩哦！', speaker: '小樱' },
    ],
    currentDialogueIndex: 0,
  },
  {
    id: 'guard',
    name: '卫兵阿铁',
    x: 19,
    y: 16,
    direction: 'up',
    color: '#1565C0',
    hatColor: '#0D47A1',
    skinColor: '#D4A574',
    role: '守卫',
    emoji: '⚔️',
    metPlayer: false,
    dialogues: [
      { text: '站住！……啊，是冒险者啊，通行吧。', speaker: '卫兵阿铁' },
      { text: '我在守护这口古井。据说这口井的水有神奇的力量，能让人恢复精力。', speaker: '卫兵阿铁' },
      { text: '你叫{name}？好，我记住了。下次见到你我就不拦你了！', speaker: '卫兵阿铁' },
    ],
    dialogues2: [
      { text: '{name}，是你啊！放行！', speaker: '卫兵阿铁' },
      { text: '今天还是很无聊……你有什么新鲜事吗？', speaker: '卫兵阿铁' },
      { text: '守卫这口井已经三年了，你是这段时间里最有趣的旅人，{name}。', speaker: '卫兵阿铁' },
    ],
    currentDialogueIndex: 0,
  },
  {
    id: 'farmer',
    name: '老农伯伯',
    x: 5,
    y: 11,
    direction: 'right',
    color: '#E67E22',
    hatColor: '#D4A017',
    skinColor: '#C68642',
    role: '农夫',
    emoji: '🌾',
    metPlayer: false,
    dialogues: [
      { text: '今年的庄稼长得真好啊！', speaker: '老农伯伯' },
      { text: '年轻人，你知道吗？这片土地的秘密就藏在那座古老的神殿里。', speaker: '老农伯伯' },
      { text: '你要替我去看看啊，{name}！好孩子！', speaker: '老农伯伯' },
    ],
    dialogues2: [
      { text: '{name}！今天庄稼又长高了一截！', speaker: '老农伯伯' },
      { text: '你去神殿看了吗？那里有什么秘密？', speaker: '老农伯伯' },
      { text: '老伯我就靠你了，{name}！加油啊！', speaker: '老农伯伯' },
    ],
    currentDialogueIndex: 0,
  },
  {
    id: 'wizard',
    name: '神秘法师',
    x: 19,
    y: 24,
    direction: 'down',
    color: '#6A1B9A',
    hatColor: '#4A148C',
    skinColor: '#FDBCB4',
    role: '法师',
    emoji: '✨',
    metPlayer: false,
    dialogues: [
      { text: '……', speaker: '神秘法师' },
      { text: '哦，是你。我在等待一个预言中的人。', speaker: '神秘法师' },
      { text: '预言说：当星辰排列成龙的形状时，一位来自远方的旅人将带来新的希望。', speaker: '神秘法师' },
      { text: '{name}……这个名字，正是预言中所说的那个人。好好探索这个世界吧。', speaker: '神秘法师' },
    ],
    dialogues2: [
      { text: '{name}，你又来了。', speaker: '神秘法师' },
      { text: '星辰的轨迹在改变……你的到来正在影响这个世界。', speaker: '神秘法师' },
      { text: '继续你的旅程吧，{name}。命运已经开始运转。', speaker: '神秘法师' },
    ],
    currentDialogueIndex: 0,
  },
];

// 碰撞检测地图 (预计算)
export function buildCollisionMap(): boolean[][] {
  const collision: boolean[][] = Array.from({ length: MAP_ROWS }, () =>
    Array(MAP_COLS).fill(false)
  );

  // 边界不可走
  for (let r = 0; r < MAP_ROWS; r++) {
    for (let c = 0; c < MAP_COLS; c++) {
      if (GROUND_LAYER[r][c] === TileType.TREE) {
        collision[r][c] = true;
      }
    }
  }

  // 地图对象碰撞
  MAP_OBJECTS.forEach(obj => {
    if (obj.walkable === false) {
      if (obj.row >= 0 && obj.row < MAP_ROWS && obj.col >= 0 && obj.col < MAP_COLS) {
        collision[obj.row][obj.col] = true;
      }
    }
  });

  return collision;
}
