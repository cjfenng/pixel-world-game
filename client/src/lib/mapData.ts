// ============================================================
// 像素冒险世界 - 地图数据（斯坦福小镇风格升级版）
// 地图尺寸: 60x45 tiles, 每格 32px
// 功能区域：住宅区、市集、农田、广场、河流、森林
// ============================================================
import { TileType, NPC } from './gameTypes';

export const TILE_SIZE = 32;
export const MAP_COLS = 60;
export const MAP_ROWS = 45;

// ============================================================
// 地图区域定义（供 NPC 行动系统使用）
// ============================================================
export const MAP_AREAS: Record<string, { name: string; tileX: number; tileY: number; width: number; height: number }> = {
  plaza: { name: "村子广场", tileX: 26, tileY: 20, width: 8, height: 6 },
  market: { name: "市集", tileX: 38, tileY: 16, width: 8, height: 8 },
  farm: { name: "农田", tileX: 4, tileY: 28, width: 14, height: 12 },
  elder_home: { name: "村长家", tileX: 4, tileY: 4, width: 8, height: 6 },
  merchant_home: { name: "商人家", tileX: 32, tileY: 4, width: 8, height: 6 },
  sakura_home: { name: "小樱家", tileX: 14, tileY: 4, width: 6, height: 6 },
  guard_post: { name: "卫兵岗亭", tileX: 22, tileY: 4, width: 4, height: 4 },
  wizard_tower: { name: "法师塔", tileX: 50, tileY: 28, width: 6, height: 8 },
  well: { name: "水井旁", tileX: 28, tileY: 20, width: 4, height: 4 },
  riverside: { name: "河边", tileX: 8, tileY: 18, width: 4, height: 8 },
  forest_path: { name: "森林小径", tileX: 52, tileY: 4, width: 6, height: 10 },
};

export function getAreaCenter(areaId: string): { tileX: number; tileY: number } {
  const area = MAP_AREAS[areaId];
  if (!area) return { tileX: 30, tileY: 22 };
  return {
    tileX: Math.floor(area.tileX + area.width / 2),
    tileY: Math.floor(area.tileY + area.height / 2),
  };
}

// ============================================================
// 地面层 (60x45)
// ============================================================
function buildGroundLayer(): number[][] {
  const rows: number[][] = [];
  for (let r = 0; r < MAP_ROWS; r++) {
    const row: number[] = [];
    for (let c = 0; c < MAP_COLS; c++) {
      if (r < 2 || r >= MAP_ROWS - 2 || c < 2 || c >= MAP_COLS - 2) {
        row.push(3);
      } else if (c >= 5 && c <= 6 && r >= 16 && r <= 38) {
        row.push(16);
      } else if ((c === 4 || c === 7) && r >= 16 && r <= 38) {
        row.push(2);
      } else if (c >= 4 && c <= 17 && r >= 28 && r <= 39) {
        row.push(10);
      } else {
        row.push(0);
      }
    }
    rows.push(row);
  }
  return rows;
}

export const GROUND_LAYER: number[][] = buildGroundLayer();

export interface MapObject {
  col: number;
  row: number;
  type: TileType;
  walkable?: boolean;
  label?: string;
}

export const MAP_OBJECTS: MapObject[] = [
  // === 主横路 row 19-21 ===
  ...Array.from({ length: 49 }, (_, i) => ({ col: i + 8, row: 19, type: TileType.DIRT_PATH, walkable: true })),
  ...Array.from({ length: 49 }, (_, i) => ({ col: i + 8, row: 20, type: TileType.DIRT_PATH, walkable: true })),
  ...Array.from({ length: 49 }, (_, i) => ({ col: i + 8, row: 21, type: TileType.DIRT_PATH, walkable: true })),
  // === 主纵路 col 28-30 ===
  ...Array.from({ length: 40 }, (_, i) => ({ col: 28, row: i + 2, type: TileType.DIRT_PATH, walkable: true })),
  ...Array.from({ length: 40 }, (_, i) => ({ col: 29, row: i + 2, type: TileType.DIRT_PATH, walkable: true })),
  ...Array.from({ length: 40 }, (_, i) => ({ col: 30, row: i + 2, type: TileType.DIRT_PATH, walkable: true })),
  // === 西纵路 col 18-20 ===
  ...Array.from({ length: 40 }, (_, i) => ({ col: 18, row: i + 2, type: TileType.DIRT_PATH, walkable: true })),
  ...Array.from({ length: 40 }, (_, i) => ({ col: 19, row: i + 2, type: TileType.DIRT_PATH, walkable: true })),
  ...Array.from({ length: 40 }, (_, i) => ({ col: 20, row: i + 2, type: TileType.DIRT_PATH, walkable: true })),
  // === 东纵路 col 44-46 ===
  ...Array.from({ length: 40 }, (_, i) => ({ col: 44, row: i + 2, type: TileType.DIRT_PATH, walkable: true })),
  ...Array.from({ length: 40 }, (_, i) => ({ col: 45, row: i + 2, type: TileType.DIRT_PATH, walkable: true })),
  ...Array.from({ length: 40 }, (_, i) => ({ col: 46, row: i + 2, type: TileType.DIRT_PATH, walkable: true })),
  // === 北横路 row 10-11 ===
  ...Array.from({ length: 40 }, (_, i) => ({ col: i + 8, row: 10, type: TileType.DIRT_PATH, walkable: true })),
  ...Array.from({ length: 40 }, (_, i) => ({ col: i + 8, row: 11, type: TileType.DIRT_PATH, walkable: true })),
  // === 南横路 row 32-33 ===
  ...Array.from({ length: 40 }, (_, i) => ({ col: i + 8, row: 32, type: TileType.DIRT_PATH, walkable: true })),
  ...Array.from({ length: 40 }, (_, i) => ({ col: i + 8, row: 33, type: TileType.DIRT_PATH, walkable: true })),
  // === 桥梁 ===
  ...Array.from({ length: 4 }, (_, i) => ({ col: i + 4, row: 19, type: TileType.BRIDGE, walkable: true })),
  ...Array.from({ length: 4 }, (_, i) => ({ col: i + 4, row: 20, type: TileType.BRIDGE, walkable: true })),
  ...Array.from({ length: 4 }, (_, i) => ({ col: i + 4, row: 21, type: TileType.BRIDGE, walkable: true })),
  ...Array.from({ length: 4 }, (_, i) => ({ col: i + 4, row: 32, type: TileType.BRIDGE, walkable: true })),
  ...Array.from({ length: 4 }, (_, i) => ({ col: i + 4, row: 33, type: TileType.BRIDGE, walkable: true })),
  // === 村长家 col 4-11, row 3-7 ===
  ...Array.from({ length: 8 }, (_, i) => ({ col: i + 4, row: 3, type: TileType.HOUSE, walkable: false })),
  { col: 4, row: 4, type: TileType.HOUSE, walkable: false }, { col: 11, row: 4, type: TileType.HOUSE, walkable: false },
  { col: 4, row: 5, type: TileType.HOUSE, walkable: false }, { col: 11, row: 5, type: TileType.HOUSE, walkable: false },
  { col: 4, row: 6, type: TileType.HOUSE, walkable: false }, { col: 11, row: 6, type: TileType.HOUSE, walkable: false },
  { col: 4, row: 7, type: TileType.HOUSE, walkable: false }, { col: 5, row: 7, type: TileType.HOUSE, walkable: false },
  { col: 6, row: 7, type: TileType.HOUSE, walkable: false },
  { col: 9, row: 7, type: TileType.HOUSE, walkable: false }, { col: 10, row: 7, type: TileType.HOUSE, walkable: false },
  { col: 11, row: 7, type: TileType.HOUSE, walkable: false },
  { col: 7, row: 8, type: TileType.DIRT_PATH, walkable: true }, { col: 8, row: 8, type: TileType.DIRT_PATH, walkable: true },
  { col: 7, row: 9, type: TileType.DIRT_PATH, walkable: true }, { col: 8, row: 9, type: TileType.DIRT_PATH, walkable: true },
  { col: 4, row: 8, type: TileType.FLOWER_RED, walkable: false }, { col: 4, row: 9, type: TileType.FLOWER_YELLOW, walkable: false },
  { col: 11, row: 8, type: TileType.FLOWER_BLUE, walkable: false }, { col: 11, row: 9, type: TileType.FLOWER_RED, walkable: false },
  // === 小樱家 col 13-17, row 3-7 ===
  ...Array.from({ length: 5 }, (_, i) => ({ col: i + 13, row: 3, type: TileType.HOUSE, walkable: false })),
  { col: 13, row: 4, type: TileType.HOUSE, walkable: false }, { col: 17, row: 4, type: TileType.HOUSE, walkable: false },
  { col: 13, row: 5, type: TileType.HOUSE, walkable: false }, { col: 17, row: 5, type: TileType.HOUSE, walkable: false },
  { col: 13, row: 6, type: TileType.HOUSE, walkable: false }, { col: 14, row: 6, type: TileType.HOUSE, walkable: false },
  { col: 16, row: 6, type: TileType.HOUSE, walkable: false }, { col: 17, row: 6, type: TileType.HOUSE, walkable: false },
  { col: 13, row: 7, type: TileType.FLOWER_RED, walkable: false }, { col: 14, row: 7, type: TileType.FLOWER_YELLOW, walkable: false },
  { col: 15, row: 7, type: TileType.FLOWER_BLUE, walkable: false }, { col: 16, row: 7, type: TileType.FLOWER_RED, walkable: false },
  { col: 17, row: 7, type: TileType.FLOWER_YELLOW, walkable: false },
  { col: 13, row: 8, type: TileType.FLOWER_YELLOW, walkable: false }, { col: 17, row: 8, type: TileType.FLOWER_BLUE, walkable: false },
  { col: 14, row: 9, type: TileType.DIRT_PATH, walkable: true }, { col: 15, row: 9, type: TileType.DIRT_PATH, walkable: true },
  // === 卫兵岗亭 col 22-25, row 3-7 ===
  ...Array.from({ length: 4 }, (_, i) => ({ col: i + 22, row: 3, type: TileType.HOUSE, walkable: false })),
  { col: 22, row: 4, type: TileType.HOUSE, walkable: false }, { col: 25, row: 4, type: TileType.HOUSE, walkable: false },
  { col: 22, row: 5, type: TileType.HOUSE, walkable: false }, { col: 25, row: 5, type: TileType.HOUSE, walkable: false },
  { col: 22, row: 6, type: TileType.HOUSE, walkable: false }, { col: 23, row: 6, type: TileType.HOUSE, walkable: false },
  { col: 25, row: 6, type: TileType.HOUSE, walkable: false },
  { col: 23, row: 7, type: TileType.SIGN, walkable: false },
  { col: 24, row: 7, type: TileType.DIRT_PATH, walkable: true }, { col: 24, row: 8, type: TileType.DIRT_PATH, walkable: true },
  // === 商人家 col 32-38, row 3-8 ===
  ...Array.from({ length: 7 }, (_, i) => ({ col: i + 32, row: 3, type: TileType.HOUSE, walkable: false })),
  { col: 32, row: 4, type: TileType.HOUSE, walkable: false }, { col: 38, row: 4, type: TileType.HOUSE, walkable: false },
  { col: 32, row: 5, type: TileType.HOUSE, walkable: false }, { col: 38, row: 5, type: TileType.HOUSE, walkable: false },
  { col: 32, row: 6, type: TileType.HOUSE, walkable: false }, { col: 33, row: 6, type: TileType.HOUSE, walkable: false },
  { col: 36, row: 6, type: TileType.HOUSE, walkable: false }, { col: 37, row: 6, type: TileType.HOUSE, walkable: false },
  { col: 38, row: 6, type: TileType.HOUSE, walkable: false },
  { col: 34, row: 7, type: TileType.DIRT_PATH, walkable: true }, { col: 35, row: 7, type: TileType.DIRT_PATH, walkable: true },
  { col: 34, row: 8, type: TileType.DIRT_PATH, walkable: true }, { col: 35, row: 8, type: TileType.DIRT_PATH, walkable: true },
  { col: 32, row: 7, type: TileType.SIGN, walkable: false }, { col: 38, row: 7, type: TileType.ROCK, walkable: false },
  // === 法师塔 col 50-53, row 28-33 ===
  ...Array.from({ length: 4 }, (_, i) => ({ col: i + 50, row: 28, type: TileType.HOUSE, walkable: false })),
  { col: 50, row: 29, type: TileType.HOUSE, walkable: false }, { col: 53, row: 29, type: TileType.HOUSE, walkable: false },
  { col: 50, row: 30, type: TileType.HOUSE, walkable: false }, { col: 53, row: 30, type: TileType.HOUSE, walkable: false },
  { col: 50, row: 31, type: TileType.HOUSE, walkable: false }, { col: 53, row: 31, type: TileType.HOUSE, walkable: false },
  { col: 50, row: 32, type: TileType.HOUSE, walkable: false }, { col: 53, row: 32, type: TileType.HOUSE, walkable: false },
  { col: 50, row: 33, type: TileType.HOUSE, walkable: false }, { col: 51, row: 33, type: TileType.HOUSE, walkable: false },
  { col: 53, row: 33, type: TileType.HOUSE, walkable: false },
  { col: 51, row: 34, type: TileType.DIRT_PATH, walkable: true }, { col: 52, row: 34, type: TileType.DIRT_PATH, walkable: true },
  { col: 51, row: 35, type: TileType.DIRT_PATH, walkable: true }, { col: 52, row: 35, type: TileType.DIRT_PATH, walkable: true },
  { col: 48, row: 28, type: TileType.ROCK, walkable: false }, { col: 49, row: 29, type: TileType.ROCK, walkable: false },
  { col: 54, row: 28, type: TileType.ROCK, walkable: false }, { col: 55, row: 29, type: TileType.ROCK, walkable: false },
  { col: 48, row: 33, type: TileType.FLOWER_BLUE, walkable: false }, { col: 55, row: 33, type: TileType.FLOWER_BLUE, walkable: false },
  // === 广场 col 22-35, row 15-25 ===
  ...Array.from({ length: 14 }, (_, i) => ({ col: i + 22, row: 15, type: TileType.DIRT_PATH, walkable: true })),
  ...Array.from({ length: 14 }, (_, i) => ({ col: i + 22, row: 16, type: TileType.DIRT_PATH, walkable: true })),
  ...Array.from({ length: 14 }, (_, i) => ({ col: i + 22, row: 17, type: TileType.DIRT_PATH, walkable: true })),
  ...Array.from({ length: 14 }, (_, i) => ({ col: i + 22, row: 18, type: TileType.DIRT_PATH, walkable: true })),
  ...Array.from({ length: 14 }, (_, i) => ({ col: i + 22, row: 22, type: TileType.DIRT_PATH, walkable: true })),
  ...Array.from({ length: 14 }, (_, i) => ({ col: i + 22, row: 23, type: TileType.DIRT_PATH, walkable: true })),
  ...Array.from({ length: 14 }, (_, i) => ({ col: i + 22, row: 24, type: TileType.DIRT_PATH, walkable: true })),
  ...Array.from({ length: 14 }, (_, i) => ({ col: i + 22, row: 25, type: TileType.DIRT_PATH, walkable: true })),
  { col: 28, row: 20, type: TileType.WELL, walkable: false }, { col: 29, row: 20, type: TileType.WELL, walkable: false },
  { col: 22, row: 15, type: TileType.FLOWER_RED, walkable: false }, { col: 35, row: 15, type: TileType.FLOWER_YELLOW, walkable: false },
  { col: 22, row: 25, type: TileType.FLOWER_BLUE, walkable: false }, { col: 35, row: 25, type: TileType.FLOWER_RED, walkable: false },
  { col: 24, row: 17, type: TileType.FLOWER_YELLOW, walkable: false }, { col: 33, row: 17, type: TileType.FLOWER_BLUE, walkable: false },
  { col: 24, row: 23, type: TileType.FLOWER_RED, walkable: false }, { col: 33, row: 23, type: TileType.FLOWER_YELLOW, walkable: false },
  { col: 22, row: 20, type: TileType.SIGN, walkable: false },
  // === 市集 col 38-43, row 13-17 ===
  ...Array.from({ length: 6 }, (_, i) => ({ col: i + 38, row: 13, type: TileType.MARKET, walkable: false })),
  ...Array.from({ length: 6 }, (_, i) => ({ col: i + 38, row: 14, type: TileType.DIRT_PATH, walkable: true })),
  ...Array.from({ length: 6 }, (_, i) => ({ col: i + 38, row: 16, type: TileType.MARKET, walkable: false })),
  ...Array.from({ length: 6 }, (_, i) => ({ col: i + 38, row: 17, type: TileType.DIRT_PATH, walkable: true })),
  ...Array.from({ length: 8 }, (_, i) => ({ col: i + 38, row: 22, type: TileType.DIRT_PATH, walkable: true })),
  ...Array.from({ length: 8 }, (_, i) => ({ col: i + 38, row: 23, type: TileType.DIRT_PATH, walkable: true })),
  ...Array.from({ length: 8 }, (_, i) => ({ col: i + 38, row: 24, type: TileType.DIRT_PATH, walkable: true })),
  { col: 47, row: 13, type: TileType.SIGN, walkable: false },
  // === 农田 col 4-17, row 28-40 ===
  ...Array.from({ length: 14 }, (_, i) => ({ col: i + 4, row: 28, type: TileType.FENCE, walkable: false })),
  ...Array.from({ length: 14 }, (_, i) => ({ col: i + 4, row: 40, type: TileType.FENCE, walkable: false })),
  ...Array.from({ length: 12 }, (_, i) => ({ col: 4, row: i + 28, type: TileType.FENCE, walkable: false })),
  ...Array.from({ length: 12 }, (_, i) => ({ col: 17, row: i + 28, type: TileType.FENCE, walkable: false })),
  { col: 10, row: 28, type: TileType.DIRT_PATH, walkable: true }, { col: 11, row: 28, type: TileType.DIRT_PATH, walkable: true },
  ...Array.from({ length: 12 }, (_, i) => ({ col: i + 5, row: 34, type: TileType.DIRT_PATH, walkable: true })),
  { col: 5, row: 29, type: TileType.TALL_GRASS, walkable: false }, { col: 6, row: 29, type: TileType.TALL_GRASS, walkable: false },
  { col: 7, row: 29, type: TileType.TALL_GRASS, walkable: false }, { col: 8, row: 29, type: TileType.TALL_GRASS, walkable: false },
  { col: 9, row: 29, type: TileType.TALL_GRASS, walkable: false },
  { col: 5, row: 30, type: TileType.TALL_GRASS, walkable: false }, { col: 6, row: 30, type: TileType.TALL_GRASS, walkable: false },
  { col: 7, row: 30, type: TileType.TALL_GRASS, walkable: false }, { col: 8, row: 30, type: TileType.TALL_GRASS, walkable: false },
  { col: 9, row: 30, type: TileType.TALL_GRASS, walkable: false },
  { col: 11, row: 29, type: TileType.TALL_GRASS, walkable: false }, { col: 12, row: 29, type: TileType.TALL_GRASS, walkable: false },
  { col: 13, row: 29, type: TileType.TALL_GRASS, walkable: false }, { col: 14, row: 29, type: TileType.TALL_GRASS, walkable: false },
  { col: 15, row: 29, type: TileType.TALL_GRASS, walkable: false },
  { col: 11, row: 30, type: TileType.TALL_GRASS, walkable: false }, { col: 12, row: 30, type: TileType.TALL_GRASS, walkable: false },
  { col: 13, row: 30, type: TileType.TALL_GRASS, walkable: false }, { col: 14, row: 30, type: TileType.TALL_GRASS, walkable: false },
  { col: 15, row: 30, type: TileType.TALL_GRASS, walkable: false },
  { col: 5, row: 35, type: TileType.TALL_GRASS, walkable: false }, { col: 6, row: 35, type: TileType.TALL_GRASS, walkable: false },
  { col: 7, row: 35, type: TileType.TALL_GRASS, walkable: false }, { col: 8, row: 35, type: TileType.TALL_GRASS, walkable: false },
  { col: 9, row: 35, type: TileType.TALL_GRASS, walkable: false },
  { col: 11, row: 35, type: TileType.TALL_GRASS, walkable: false }, { col: 12, row: 35, type: TileType.TALL_GRASS, walkable: false },
  { col: 13, row: 35, type: TileType.TALL_GRASS, walkable: false }, { col: 14, row: 35, type: TileType.TALL_GRASS, walkable: false },
  { col: 15, row: 35, type: TileType.TALL_GRASS, walkable: false },
  { col: 5, row: 37, type: TileType.HOUSE, walkable: false }, { col: 6, row: 37, type: TileType.HOUSE, walkable: false },
  { col: 7, row: 37, type: TileType.HOUSE, walkable: false }, { col: 8, row: 37, type: TileType.HOUSE, walkable: false },
  { col: 5, row: 38, type: TileType.HOUSE, walkable: false }, { col: 8, row: 38, type: TileType.HOUSE, walkable: false },
  { col: 5, row: 39, type: TileType.HOUSE, walkable: false }, { col: 6, row: 39, type: TileType.HOUSE, walkable: false },
  { col: 8, row: 39, type: TileType.HOUSE, walkable: false },
  { col: 7, row: 39, type: TileType.DIRT_PATH, walkable: true },
  // === 河边装饰 ===
  { col: 8, row: 18, type: TileType.FLOWER_BLUE, walkable: false }, { col: 8, row: 22, type: TileType.FLOWER_BLUE, walkable: false },
  { col: 8, row: 26, type: TileType.FLOWER_BLUE, walkable: false }, { col: 9, row: 18, type: TileType.TALL_GRASS, walkable: false },
  { col: 9, row: 22, type: TileType.TALL_GRASS, walkable: false }, { col: 9, row: 26, type: TileType.TALL_GRASS, walkable: false },
  // === 东北森林 ===
  ...Array.from({ length: 6 }, (_, i) => ({ col: i + 50, row: 3, type: TileType.TREE, walkable: false })),
  ...Array.from({ length: 6 }, (_, i) => ({ col: i + 50, row: 4, type: TileType.TREE, walkable: false })),
  ...Array.from({ length: 6 }, (_, i) => ({ col: i + 50, row: 5, type: TileType.TREE, walkable: false })),
  ...Array.from({ length: 6 }, (_, i) => ({ col: i + 50, row: 6, type: TileType.TREE, walkable: false })),
  ...Array.from({ length: 6 }, (_, i) => ({ col: i + 50, row: 7, type: TileType.TREE, walkable: false })),
  { col: 53, row: 8, type: TileType.DIRT_PATH, walkable: true }, { col: 53, row: 9, type: TileType.DIRT_PATH, walkable: true },
  // === 散落树木 ===
  { col: 3, row: 3, type: TileType.TREE, walkable: false }, { col: 3, row: 4, type: TileType.TREE, walkable: false },
  { col: 3, row: 12, type: TileType.TREE, walkable: false }, { col: 3, row: 13, type: TileType.TREE, walkable: false },
  { col: 3, row: 14, type: TileType.TREE, walkable: false }, { col: 3, row: 15, type: TileType.TREE, walkable: false },
  { col: 10, row: 3, type: TileType.TREE, walkable: false }, { col: 11, row: 3, type: TileType.TREE, walkable: false },
  { col: 22, row: 3, type: TileType.TREE, walkable: false }, { col: 40, row: 3, type: TileType.TREE, walkable: false },
  { col: 48, row: 3, type: TileType.TREE, walkable: false }, { col: 49, row: 3, type: TileType.TREE, walkable: false },
  { col: 56, row: 20, type: TileType.TREE, walkable: false }, { col: 57, row: 20, type: TileType.TREE, walkable: false },
  { col: 56, row: 21, type: TileType.TREE, walkable: false }, { col: 57, row: 21, type: TileType.TREE, walkable: false },
  { col: 3, row: 36, type: TileType.TREE, walkable: false }, { col: 3, row: 37, type: TileType.TREE, walkable: false },
  { col: 3, row: 38, type: TileType.TREE, walkable: false }, { col: 3, row: 39, type: TileType.TREE, walkable: false },
  { col: 50, row: 40, type: TileType.TREE, walkable: false }, { col: 51, row: 40, type: TileType.TREE, walkable: false },
  { col: 52, row: 40, type: TileType.TREE, walkable: false }, { col: 53, row: 40, type: TileType.TREE, walkable: false },
  { col: 10, row: 42, type: TileType.TREE, walkable: false }, { col: 11, row: 42, type: TileType.TREE, walkable: false },
  { col: 20, row: 42, type: TileType.TREE, walkable: false }, { col: 35, row: 42, type: TileType.TREE, walkable: false },
  { col: 44, row: 42, type: TileType.TREE, walkable: false },
  // === 散落装饰 ===
  { col: 10, row: 13, type: TileType.FLOWER_RED, walkable: false }, { col: 11, row: 13, type: TileType.FLOWER_YELLOW, walkable: false },
  { col: 12, row: 13, type: TileType.FLOWER_BLUE, walkable: false }, { col: 15, row: 13, type: TileType.FLOWER_RED, walkable: false },
  { col: 35, row: 28, type: TileType.FLOWER_BLUE, walkable: false }, { col: 36, row: 28, type: TileType.FLOWER_RED, walkable: false },
  { col: 40, row: 28, type: TileType.FLOWER_YELLOW, walkable: false },
  { col: 10, row: 25, type: TileType.ROCK, walkable: false }, { col: 11, row: 25, type: TileType.ROCK, walkable: false },
  { col: 36, row: 35, type: TileType.ROCK, walkable: false }, { col: 37, row: 35, type: TileType.ROCK, walkable: false },
];

// ============================================================
// 碰撞地图
// ============================================================
export function buildCollisionMap(): boolean[][] {
  const map: boolean[][] = Array.from({ length: MAP_ROWS }, () =>
    Array.from({ length: MAP_COLS }, () => false)
  );
  for (let r = 0; r < MAP_ROWS; r++) {
    for (let c = 0; c < MAP_COLS; c++) {
      if (r < 2 || r >= MAP_ROWS - 2 || c < 2 || c >= MAP_COLS - 2) {
        map[r][c] = true;
      }
    }
  }
  for (let r = 16; r <= 38; r++) {
    map[r][5] = true;
    map[r][6] = true;
    if (r !== 19 && r !== 20 && r !== 21 && r !== 32 && r !== 33) {
      map[r][4] = true;
      map[r][7] = true;
    }
  }
  for (const obj of MAP_OBJECTS) {
    if (obj.walkable !== true) {
      if (obj.row >= 0 && obj.row < MAP_ROWS && obj.col >= 0 && obj.col < MAP_COLS) {
        map[obj.row][obj.col] = true;
      }
    }
  }
  return map;
}

// ============================================================
// NPC 定义
// ============================================================
export const NPCS: NPC[] = [
  {
    id: 'elder',
    name: '村长爷爷',
    emoji: '👴',
    tileX: 7,
    tileY: 8,
    color: '#8B6914',
    dialogue: ['欢迎来到像素村！', '这里是个宁静的地方。'],
    currentDialogueIndex: 0,
    isInteracting: false,
    areaId: 'elder_home',
  },
  {
    id: 'merchant',
    name: '旅行商人',
    emoji: '🛒',
    tileX: 34,
    tileY: 8,
    color: '#E67E22',
    dialogue: ['来看看我的商品！', '今天有特价哦。'],
    currentDialogueIndex: 0,
    isInteracting: false,
    areaId: 'merchant_home',
  },
  {
    id: 'girl',
    name: '小樱',
    emoji: '🌸',
    tileX: 15,
    tileY: 8,
    color: '#E91E63',
    dialogue: ['你好呀！', '今天天气真好！'],
    currentDialogueIndex: 0,
    isInteracting: false,
    areaId: 'sakura_home',
  },
  {
    id: 'guard',
    name: '守卫长',
    emoji: '⚔️',
    tileX: 24,
    tileY: 8,
    color: '#607D8B',
    dialogue: ['注意安全！', '我在守护这里。'],
    currentDialogueIndex: 0,
    isInteracting: false,
    areaId: 'guard_post',
  },
  {
    id: 'farmer',
    name: '老农夫',
    emoji: '🌾',
    tileX: 10,
    tileY: 34,
    color: '#795548',
    dialogue: ['今年收成不错！', '农活很辛苦。'],
    currentDialogueIndex: 0,
    isInteracting: false,
    areaId: 'farm',
  },
  {
    id: 'wizard',
    name: '神秘法师',
    emoji: '✨',
    tileX: 51,
    tileY: 35,
    color: '#9C27B0',
    dialogue: ['魔法无处不在...', '你感受到了吗？'],
    currentDialogueIndex: 0,
    isInteracting: false,
    areaId: 'wizard_tower',
  },
];
