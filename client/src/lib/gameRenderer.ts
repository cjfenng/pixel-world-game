// ============================================================
// 像素冒险世界 - Canvas 渲染引擎
// 设计风格：16位SNES像素RPG，温暖友好的视觉语言
// ============================================================

import { TileType, PlayerState, NPC, Direction } from './gameTypes';
import { TILE_SIZE, MAP_OBJECTS, GROUND_LAYER, MAP_COLS, MAP_ROWS } from './mapData';

// 颜色调色板
const PALETTE = {
  grass: '#7EC850',
  grassDark: '#5DA832',
  grassLight: '#9EE870',
  dirtPath: '#D4A96A',
  dirtDark: '#B8894A',
  water: '#4FC3F7',
  waterDark: '#0288D1',
  waterLight: '#81D4FA',
  tree: '#2E7D32',
  treeDark: '#1B5E20',
  treeLight: '#4CAF50',
  treeTrunk: '#8D6E63',
  rock: '#9E9E9E',
  rockDark: '#757575',
  houseWall: '#F5DEB3',
  houseRoof: '#C0392B',
  houseDoor: '#8B4513',
  houseWindow: '#87CEEB',
  fence: '#A0522D',
  flowerRed: '#E53935',
  flowerYellow: '#FDD835',
  flowerBlue: '#1E88E5',
  flowerStem: '#4CAF50',
  tallGrass: '#558B2F',
  sign: '#8B6914',
  well: '#795548',
  market: '#FF8F00',
  sand: '#F4D03F',
};

// 绘制草地瓦片
function drawGrass(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.fillStyle = PALETTE.grass;
  ctx.fillRect(x, y, size, size);
  // 草地纹理
  ctx.fillStyle = PALETTE.grassDark;
  ctx.fillRect(x + 2, y + 2, 2, 2);
  ctx.fillRect(x + 8, y + 6, 2, 2);
  ctx.fillRect(x + 14, y + 3, 2, 2);
  ctx.fillRect(x + 20, y + 8, 2, 2);
  ctx.fillRect(x + 5, y + 14, 2, 2);
  ctx.fillRect(x + 18, y + 18, 2, 2);
  ctx.fillRect(x + 10, y + 22, 2, 2);
  ctx.fillRect(x + 26, y + 12, 2, 2);
  ctx.fillStyle = PALETTE.grassLight;
  ctx.fillRect(x + 4, y + 10, 2, 1);
  ctx.fillRect(x + 22, y + 4, 2, 1);
  ctx.fillRect(x + 12, y + 18, 2, 1);
}

// 绘制泥土路
function drawDirtPath(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.fillStyle = PALETTE.dirtPath;
  ctx.fillRect(x, y, size, size);
  ctx.fillStyle = PALETTE.dirtDark;
  ctx.fillRect(x + 3, y + 5, 3, 2);
  ctx.fillRect(x + 15, y + 12, 3, 2);
  ctx.fillRect(x + 8, y + 20, 2, 2);
  ctx.fillRect(x + 22, y + 8, 2, 2);
}

// 绘制水域
function drawWater(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, frame: number) {
  ctx.fillStyle = PALETTE.water;
  ctx.fillRect(x, y, size, size);
  // 水波动画
  const offset = Math.floor(frame / 8) % 2;
  ctx.fillStyle = PALETTE.waterLight;
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(x + (i * 8 + offset * 4) % size, y + 4, 4, 2);
    ctx.fillRect(x + (i * 8 + offset * 4 + 2) % size, y + 12, 3, 2);
    ctx.fillRect(x + (i * 8 + offset * 4) % size, y + 20, 4, 2);
    ctx.fillRect(x + (i * 8 + offset * 4 + 2) % size, y + 28, 3, 2);
  }
  ctx.fillStyle = PALETTE.waterDark;
  ctx.fillRect(x, y, size, 2);
  ctx.fillRect(x, y, 2, size);
}

// 绘制树木
function drawTree(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  // 树干
  ctx.fillStyle = PALETTE.treeTrunk;
  ctx.fillRect(x + size / 2 - 4, y + size - 10, 8, 10);
  // 树冠
  ctx.fillStyle = PALETTE.tree;
  ctx.fillRect(x + 4, y + 4, size - 8, size - 12);
  ctx.fillRect(x + 2, y + 8, size - 4, size - 16);
  ctx.fillRect(x + 6, y + 2, size - 12, 8);
  // 高光
  ctx.fillStyle = PALETTE.treeLight;
  ctx.fillRect(x + 6, y + 4, 6, 4);
  ctx.fillRect(x + 4, y + 8, 4, 4);
  // 阴影
  ctx.fillStyle = PALETTE.treeDark;
  ctx.fillRect(x + size - 10, y + 10, 6, 8);
}

// 绘制岩石
function drawRock(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.fillStyle = PALETTE.rock;
  ctx.fillRect(x + 4, y + 8, size - 8, size - 12);
  ctx.fillRect(x + 8, y + 4, size - 16, size - 8);
  ctx.fillStyle = PALETTE.rockDark;
  ctx.fillRect(x + size - 12, y + 10, 6, 8);
  ctx.fillRect(x + 6, y + size - 10, 8, 4);
  // 高光
  ctx.fillStyle = '#BDBDBD';
  ctx.fillRect(x + 6, y + 8, 4, 3);
}

// 绘制房屋
function drawHouse(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  // 墙壁
  ctx.fillStyle = PALETTE.houseWall;
  ctx.fillRect(x + 2, y + size / 2, size - 4, size / 2 - 2);
  // 屋顶
  ctx.fillStyle = PALETTE.houseRoof;
  ctx.fillRect(x, y + 4, size, size / 2);
  ctx.fillRect(x + 4, y, size - 8, 8);
  // 门
  ctx.fillStyle = PALETTE.houseDoor;
  ctx.fillRect(x + size / 2 - 4, y + size - 12, 8, 10);
  // 窗户
  ctx.fillStyle = PALETTE.houseWindow;
  ctx.fillRect(x + 4, y + size / 2 + 4, 8, 6);
  ctx.fillRect(x + size - 12, y + size / 2 + 4, 8, 6);
  // 烟囱
  ctx.fillStyle = PALETTE.rock;
  ctx.fillRect(x + size - 10, y, 6, 8);
}

// 绘制围栏
function drawFence(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.fillStyle = PALETTE.fence;
  ctx.fillRect(x + 2, y + 8, 4, size - 12);
  ctx.fillRect(x + size - 6, y + 8, 4, size - 12);
  ctx.fillRect(x + 2, y + 10, size - 4, 4);
  ctx.fillRect(x + 2, y + 18, size - 4, 4);
}

// 绘制花朵
function drawFlower(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string) {
  // 茎
  ctx.fillStyle = PALETTE.flowerStem;
  ctx.fillRect(x + size / 2 - 1, y + size / 2, 2, size / 2 - 4);
  // 花瓣
  ctx.fillStyle = color;
  ctx.fillRect(x + size / 2 - 4, y + size / 2 - 6, 4, 4);
  ctx.fillRect(x + size / 2, y + size / 2 - 6, 4, 4);
  ctx.fillRect(x + size / 2 - 6, y + size / 2 - 2, 4, 4);
  ctx.fillRect(x + size / 2 + 2, y + size / 2 - 2, 4, 4);
  // 花心
  ctx.fillStyle = '#FDD835';
  ctx.fillRect(x + size / 2 - 2, y + size / 2 - 4, 4, 4);
}

// 绘制高草丛
function drawTallGrass(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, frame: number) {
  ctx.fillStyle = PALETTE.grass;
  ctx.fillRect(x, y, size, size);
  const sway = Math.floor(frame / 15) % 2;
  ctx.fillStyle = PALETTE.tallGrass;
  for (let i = 0; i < 5; i++) {
    const gx = x + 3 + i * 5 + sway;
    ctx.fillRect(gx, y + 4, 2, size - 8);
    ctx.fillRect(gx - 2, y + 8, 2, size - 14);
  }
}

// 绘制路牌
function drawSign(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.fillStyle = PALETTE.sign;
  ctx.fillRect(x + size / 2 - 2, y + size / 2, 4, size / 2 - 4);
  ctx.fillStyle = '#D4A96A';
  ctx.fillRect(x + 4, y + 8, size - 8, size / 2 - 4);
  ctx.fillStyle = '#5D3A1A';
  ctx.fillRect(x + 6, y + 12, size - 12, 2);
  ctx.fillRect(x + 6, y + 16, size - 12, 2);
}

// 绘制水井
function drawWell(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.fillStyle = PALETTE.well;
  ctx.fillRect(x + 4, y + 12, size - 8, size - 16);
  ctx.fillStyle = '#5D4037';
  ctx.fillRect(x + 2, y + 8, size - 4, 6);
  ctx.fillStyle = PALETTE.water;
  ctx.fillRect(x + 8, y + 16, size - 16, 8);
  // 支架
  ctx.fillStyle = PALETTE.treeTrunk;
  ctx.fillRect(x + 2, y + 2, 4, 12);
  ctx.fillRect(x + size - 6, y + 2, 4, 12);
  ctx.fillRect(x + 2, y + 2, size - 4, 4);
}

// 绘制市集摊位
function drawMarket(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  // 摊位框架
  ctx.fillStyle = PALETTE.treeTrunk;
  ctx.fillRect(x + 2, y + 12, 4, size - 14);
  ctx.fillRect(x + size - 6, y + 12, 4, size - 14);
  ctx.fillRect(x + 2, y + 10, size - 4, 4);
  // 遮阳篷
  ctx.fillStyle = PALETTE.market;
  ctx.fillRect(x, y + 4, size, 10);
  ctx.fillStyle = '#FF6F00';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(x + i * 8, y + 4, 4, 10);
  }
  // 货物
  ctx.fillStyle = '#E53935';
  ctx.fillRect(x + 4, y + 18, 8, 6);
  ctx.fillStyle = '#FDD835';
  ctx.fillRect(x + 14, y + 18, 8, 6);
  ctx.fillStyle = '#43A047';
  ctx.fillRect(x + 20, y + 18, 6, 6);
}

// 绘制玩家角色
export function drawPlayer(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  direction: Direction,
  animFrame: number,
  isMoving: boolean
) {
  const s = TILE_SIZE;
  const frame = isMoving ? Math.floor(animFrame / 6) % 4 : 0;
  const legOffset = [0, 3, 0, -3][frame];

  // 阴影
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.fillRect(px + 6, py + s - 4, s - 12, 4);

  // 身体 (红色上衣)
  ctx.fillStyle = '#E53935';
  ctx.fillRect(px + 8, py + 12, s - 16, 12);

  // 腿
  ctx.fillStyle = '#1565C0';
  if (direction === 'left' || direction === 'right') {
    ctx.fillRect(px + 8, py + 22, 6, 8 + legOffset);
    ctx.fillRect(px + s - 14, py + 22, 6, 8 - legOffset);
  } else {
    ctx.fillRect(px + 8, py + 22, 6, 8 + legOffset);
    ctx.fillRect(px + s - 14, py + 22, 6, 8 - legOffset);
  }

  // 鞋子
  ctx.fillStyle = '#212121';
  ctx.fillRect(px + 7, py + 28 + legOffset, 7, 4);
  ctx.fillRect(px + s - 14, py + 28 - legOffset, 7, 4);

  // 头部
  ctx.fillStyle = '#FDBCB4';
  ctx.fillRect(px + 8, py + 2, s - 16, 12);

  // 帽子
  ctx.fillStyle = '#E53935';
  ctx.fillRect(px + 6, py, s - 12, 6);
  ctx.fillRect(px + 4, py + 4, s - 8, 4);

  // 帽子帽檐
  ctx.fillStyle = '#B71C1C';
  ctx.fillRect(px + 4, py + 6, s - 8, 2);

  // 眼睛
  if (direction !== 'up') {
    ctx.fillStyle = '#212121';
    if (direction === 'down') {
      ctx.fillRect(px + 10, py + 7, 3, 3);
      ctx.fillRect(px + s - 13, py + 7, 3, 3);
    } else if (direction === 'left') {
      ctx.fillRect(px + 9, py + 7, 3, 3);
    } else {
      ctx.fillRect(px + s - 12, py + 7, 3, 3);
    }
  }

  // 手臂
  ctx.fillStyle = '#FDBCB4';
  const armOffset = isMoving ? legOffset : 0;
  if (direction === 'left') {
    ctx.fillRect(px + 4, py + 13, 5, 8 + armOffset);
  } else if (direction === 'right') {
    ctx.fillRect(px + s - 9, py + 13, 5, 8 - armOffset);
  } else {
    ctx.fillRect(px + 4, py + 13, 5, 8 + armOffset);
    ctx.fillRect(px + s - 9, py + 13, 5, 8 - armOffset);
  }
}

// 绘制NPC
export function drawNPC(
  ctx: CanvasRenderingContext2D,
  npc: NPC,
  px: number,
  py: number,
  animFrame: number,
  isNearPlayer: boolean
) {
  const s = TILE_SIZE;

  // 阴影
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.fillRect(px + 6, py + s - 4, s - 12, 4);

  // 身体
  ctx.fillStyle = npc.color;
  ctx.fillRect(px + 8, py + 12, s - 16, 12);

  // 腿
  ctx.fillStyle = '#5D4037';
  ctx.fillRect(px + 8, py + 22, 6, 8);
  ctx.fillRect(px + s - 14, py + 22, 6, 8);

  // 鞋子
  ctx.fillStyle = '#212121';
  ctx.fillRect(px + 7, py + 28, 7, 4);
  ctx.fillRect(px + s - 14, py + 28, 7, 4);

  // 头部
  ctx.fillStyle = npc.skinColor ?? '#FDBCB4';
  ctx.fillRect(px + 8, py + 2, s - 16, 12);
  // 帽子/头发发
  if (npc.hatColor) {
    ctx.fillStyle = npc.hatColor;
    ctx.fillRect(px + 6, py, s - 12, 6);
    ctx.fillRect(px + 4, py + 4, s - 8, 4);
  }

  // 眼睛
  ctx.fillStyle = '#212121';
  ctx.fillRect(px + 10, py + 7, 3, 3);
  ctx.fillRect(px + s - 13, py + 7, 3, 3);

  // 手臂
  ctx.fillStyle = npc.skinColor ?? '#FDBCB4';
  ctx.fillRect(px + 4, py + 13, 5, 8);
  ctx.fillRect(px + s - 9, py + 13, 5, 8);

  // 对话气泡提示 (玩家靠近时显示)
  if (isNearPlayer) {
    const bubbleX = px + s / 2 - 12;
    const bubbleY = py - 20;
    // 气泡背景
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.fillRect(bubbleX, bubbleY, 24, 16);
    // 气泡尖角
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.fillRect(bubbleX + 8, bubbleY + 14, 8, 4);
    // 边框
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 1;
    ctx.strokeRect(bubbleX, bubbleY, 24, 16);
    // "E" 文字提示
    ctx.fillStyle = '#333';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('E', px + s / 2, bubbleY + 11);
  }
}

// 主渲染函数 - 绘制地图瓦片
export function renderTile(
  ctx: CanvasRenderingContext2D,
  tileType: number,
  x: number,
  y: number,
  size: number,
  animFrame: number
) {
  switch (tileType) {
    case TileType.GRASS:
      drawGrass(ctx, x, y, size);
      break;
    case TileType.DIRT_PATH:
      drawDirtPath(ctx, x, y, size);
      break;
    case TileType.WATER:
      drawWater(ctx, x, y, size, animFrame);
      break;
    case TileType.TREE:
      drawGrass(ctx, x, y, size);
      drawTree(ctx, x, y, size);
      break;
    case TileType.ROCK:
      drawGrass(ctx, x, y, size);
      drawRock(ctx, x, y, size);
      break;
    case TileType.FLOWER_RED:
      drawGrass(ctx, x, y, size);
      drawFlower(ctx, x, y, size, PALETTE.flowerRed);
      break;
    case TileType.FLOWER_YELLOW:
      drawGrass(ctx, x, y, size);
      drawFlower(ctx, x, y, size, PALETTE.flowerYellow);
      break;
    case TileType.FLOWER_BLUE:
      drawGrass(ctx, x, y, size);
      drawFlower(ctx, x, y, size, PALETTE.flowerBlue);
      break;
    case TileType.HOUSE:
      drawGrass(ctx, x, y, size);
      drawHouse(ctx, x, y, size);
      break;
    case TileType.FENCE:
      drawGrass(ctx, x, y, size);
      drawFence(ctx, x, y, size);
      break;
    case TileType.TALL_GRASS:
      drawTallGrass(ctx, x, y, size, animFrame);
      break;
    case TileType.SIGN:
      drawGrass(ctx, x, y, size);
      drawSign(ctx, x, y, size);
      break;
    case TileType.WELL:
      drawGrass(ctx, x, y, size);
      drawWell(ctx, x, y, size);
      break;
    case TileType.MARKET:
      drawGrass(ctx, x, y, size);
      drawMarket(ctx, x, y, size);
      break;
    default:
      drawGrass(ctx, x, y, size);
  }
}

// 渲染整个地图
export function renderMap(
  ctx: CanvasRenderingContext2D,
  cameraX: number,
  cameraY: number,
  viewWidth: number,
  viewHeight: number,
  animFrame: number
) {
  // 计算可见范围
  const startCol = Math.max(0, Math.floor(cameraX / TILE_SIZE));
  const startRow = Math.max(0, Math.floor(cameraY / TILE_SIZE));
  const endCol = Math.min(MAP_COLS - 1, Math.ceil((cameraX + viewWidth) / TILE_SIZE));
  const endRow = Math.min(MAP_ROWS - 1, Math.ceil((cameraY + viewHeight) / TILE_SIZE));

  // 绘制地面层
  for (let row = startRow; row <= endRow; row++) {
    for (let col = startCol; col <= endCol; col++) {
      const tileType = GROUND_LAYER[row][col];
      const x = col * TILE_SIZE - cameraX;
      const y = row * TILE_SIZE - cameraY;
      renderTile(ctx, tileType, x, y, TILE_SIZE, animFrame);
    }
  }

  // 绘制地图对象层
  MAP_OBJECTS.forEach(obj => {
    if (
      obj.col >= startCol && obj.col <= endCol &&
      obj.row >= startRow && obj.row <= endRow
    ) {
      const x = obj.col * TILE_SIZE - cameraX;
      const y = obj.row * TILE_SIZE - cameraY;
      renderTile(ctx, obj.type, x, y, TILE_SIZE, animFrame);
    }
  });
}
