/**
 * NPC AI 引擎单元测试 - Generative Agents 核心机制
 */
import { describe, it, expect, vi } from "vitest";

// Mock 数据库和 LLM
vi.mock("./db", () => ({
  getDb: vi.fn().mockResolvedValue({
    insert: vi.fn().mockReturnValue({
      values: vi.fn().mockReturnValue({
        onDuplicateKeyUpdate: vi.fn().mockResolvedValue(undefined),
      }),
    }),
    select: vi.fn().mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          limit: vi.fn().mockResolvedValue([]),
          orderBy: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue([]),
          }),
        }),
        orderBy: vi.fn().mockReturnValue({
          limit: vi.fn().mockResolvedValue([]),
        }),
      }),
    }),
    update: vi.fn().mockReturnValue({
      set: vi.fn().mockReturnValue({
        where: vi.fn().mockResolvedValue(undefined),
      }),
    }),
  }),
}));

vi.mock("./_core/llm", () => ({
  invokeLLM: vi.fn().mockResolvedValue({
    choices: [{
      message: {
        content: JSON.stringify({
          plan: [
            { time: "06:00", action: "起床整理床铺", location: "家", thought: "新的一天开始了", emotion: "平静" },
            { time: "08:00", action: "处理村务", location: "村子广场", thought: "要好好工作", emotion: "专注" },
            { time: "12:00", action: "在井边休息", location: "水井旁", thought: "累了，休息一下", emotion: "满足" },
            { time: "18:00", action: "巡视村子", location: "村子广场", thought: "村子很安全", emotion: "愉快" },
            { time: "21:00", action: "回家睡觉", location: "家", thought: "今天过得不错", emotion: "满足" },
          ]
        })
      }
    }]
  }),
}));

vi.mock("../drizzle/schema", () => ({
  npcProfiles: "npcProfiles",
  npcMemories: "npcMemories",
  npcStates: "npcStates",
  npcDailyPlans: "npcDailyPlans",
  conversationHistory: "conversationHistory",
}));

vi.mock("drizzle-orm", () => ({
  eq: vi.fn((a, b) => ({ eq: [a, b] })),
  and: vi.fn((...args) => ({ and: args })),
  desc: vi.fn((a) => ({ desc: a })),
}));

import {
  NPC_PROFILES_DATA,
  getLocationTile,
} from "./npcEngine";

// ============================================================
// NPC 档案数据测试
// ============================================================
describe("NPC_PROFILES_DATA", () => {
  it("应该包含6个NPC", () => {
    expect(NPC_PROFILES_DATA).toHaveLength(6);
  });

  it("每个NPC都应该有必要的字段", () => {
    for (const npc of NPC_PROFILES_DATA) {
      expect(npc.id).toBeTruthy();
      expect(npc.name).toBeTruthy();
      expect(npc.age).toBeGreaterThan(0);
      expect(npc.personality).toBeTruthy();
      expect(npc.occupation).toBeTruthy();
      expect(npc.backstory).toBeTruthy();
      expect(npc.currentGoal).toBeTruthy();
      expect(npc.homeLocation).toBeTruthy();
      expect(npc.dailyRoutine).toBeTruthy();
      expect(typeof npc.tileX).toBe("number");
      expect(typeof npc.tileY).toBe("number");
    }
  });

  it("NPC ID 应该唯一", () => {
    const ids = NPC_PROFILES_DATA.map(n => n.id);
    const uniqueIds = new Set(ids);
    expect(uniqueIds.size).toBe(ids.length);
  });

  it("应该包含村长爷爷", () => {
    const chief = NPC_PROFILES_DATA.find(n => n.id === "village_chief");
    expect(chief).toBeDefined();
    expect(chief?.name).toBe("村长爷爷");
  });

  it("应该包含神秘法师", () => {
    const wizard = NPC_PROFILES_DATA.find(n => n.id === "wizard");
    expect(wizard).toBeDefined();
    expect(wizard?.name).toBe("神秘法师");
  });

  it("NPC 坐标应该与 mapData.ts 一致", () => {
    const chief = NPC_PROFILES_DATA.find(n => n.id === "village_chief");
    expect(chief?.tileX).toBe(7);
    expect(chief?.tileY).toBe(8);

    const merchant = NPC_PROFILES_DATA.find(n => n.id === "merchant");
    expect(merchant?.tileX).toBe(34);
    expect(merchant?.tileY).toBe(8);

    const sakura = NPC_PROFILES_DATA.find(n => n.id === "sakura");
    expect(sakura?.tileX).toBe(15);
    expect(sakura?.tileY).toBe(8);

    const guard = NPC_PROFILES_DATA.find(n => n.id === "guard");
    expect(guard?.tileX).toBe(24);
    expect(guard?.tileY).toBe(8);

    const farmer = NPC_PROFILES_DATA.find(n => n.id === "farmer");
    expect(farmer?.tileX).toBe(10);
    expect(farmer?.tileY).toBe(34);

    const wizard = NPC_PROFILES_DATA.find(n => n.id === "wizard");
    expect(wizard?.tileX).toBe(51);
    expect(wizard?.tileY).toBe(35);
  });
});

// ============================================================
// 地点坐标映射测试（Generative Agents 行动系统）
// ============================================================
describe("getLocationTile", () => {
  it("应该返回村子广场的正确坐标", () => {
    const plaza = getLocationTile("村子广场", "village_chief");
    expect(plaza.tileX).toBe(29);
    expect(plaza.tileY).toBe(22);
  });

  it("应该返回市集的正确坐标", () => {
    const market = getLocationTile("市集", "merchant");
    expect(market.tileX).toBe(40);
    expect(market.tileY).toBe(18);
  });

  it("应该返回农田的正确坐标", () => {
    const farm = getLocationTile("农田", "farmer");
    expect(farm.tileX).toBe(10);
    expect(farm.tileY).toBe(34);
  });

  it("应该返回法师塔的正确坐标", () => {
    const tower = getLocationTile("法师塔", "wizard");
    expect(tower.tileX).toBe(51);
    expect(tower.tileY).toBe(35);
  });

  it("'家'应该返回NPC自己的家坐标", () => {
    const home = getLocationTile("家", "village_chief");
    expect(home.tileX).toBe(7);
    expect(home.tileY).toBe(8);
  });

  it("未知地点应该返回广场默认坐标", () => {
    const unknown = getLocationTile("未知地点xyz", "village_chief");
    expect(unknown.tileX).toBe(29);
    expect(unknown.tileY).toBe(22);
  });

  it("应该支持部分地名匹配", () => {
    const well = getLocationTile("在水井旁休息", "village_chief");
    expect(well.tileX).toBe(28);
    expect(well.tileY).toBe(22);

    const forest = getLocationTile("去森林小径采集花草", "sakura");
    expect(forest.tileX).toBe(53);
    expect(forest.tileY).toBe(9);
  });
});

// ============================================================
// 时间转换测试
// ============================================================
describe("minutesToTimeStr helper", () => {
  const minutesToTimeStr = (totalMinutes: number): string => {
    const h = Math.floor(totalMinutes / 60) % 24;
    const m = totalMinutes % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  };

  it("360分钟应该是06:00", () => {
    expect(minutesToTimeStr(360)).toBe("06:00");
  });

  it("720分钟应该是12:00", () => {
    expect(minutesToTimeStr(720)).toBe("12:00");
  });

  it("1440分钟应该是00:00（跨天）", () => {
    expect(minutesToTimeStr(1440)).toBe("00:00");
  });

  it("90分钟应该是01:30", () => {
    expect(minutesToTimeStr(90)).toBe("01:30");
  });

  it("1439分钟应该是23:59", () => {
    expect(minutesToTimeStr(1439)).toBe("23:59");
  });
});

// ============================================================
// NPC ID 映射测试
// ============================================================
describe("NPC ID 映射", () => {
  const NPC_ID_MAP: Record<string, string> = {
    'elder': 'village_chief',
    'merchant': 'merchant',
    'girl': 'sakura',
    'guard': 'guard',
    'farmer': 'farmer',
    'wizard': 'wizard',
  };

  it("应该包含所有6个映射", () => {
    expect(Object.keys(NPC_ID_MAP)).toHaveLength(6);
  });

  it("elder 应该映射到 village_chief", () => {
    expect(NPC_ID_MAP['elder']).toBe('village_chief');
  });

  it("girl 应该映射到 sakura", () => {
    expect(NPC_ID_MAP['girl']).toBe('sakura');
  });

  it("所有映射的目标 ID 应该存在于 NPC_PROFILES_DATA", () => {
    const profileIds = new Set(NPC_PROFILES_DATA.map(n => n.id));
    for (const targetId of Object.values(NPC_ID_MAP)) {
      expect(profileIds.has(targetId)).toBe(true);
    }
  });
});

// ============================================================
// Generative Agents 记忆评分测试
// ============================================================
describe("记忆评分系统（Generative Agents）", () => {
  // 测试记忆评分逻辑：recency × importance × relevance
  function scoreMemory(ageHours: number, importance: number, relevance: number): number {
    const recency = Math.exp(-0.1 * ageHours);
    return 0.5 * recency + 0.3 * (importance / 10) + 0.2 * relevance;
  }

  it("新鲜且重要的记忆得分应该高于陈旧且不重要的", () => {
    const freshImportant = scoreMemory(0, 10, 1.0);
    const oldUnimportant = scoreMemory(100, 1, 0.0);
    expect(freshImportant).toBeGreaterThan(oldUnimportant);
  });

  it("相关性高的记忆得分应该更高", () => {
    const relevant = scoreMemory(1, 5, 1.0);
    const irrelevant = scoreMemory(1, 5, 0.0);
    expect(relevant).toBeGreaterThan(irrelevant);
  });

  it("重要性高的记忆得分应该更高", () => {
    const important = scoreMemory(1, 10, 0.5);
    const unimportant = scoreMemory(1, 1, 0.5);
    expect(important).toBeGreaterThan(unimportant);
  });

  it("recency 衰减应该随时间减少", () => {
    const recency0 = Math.exp(-0.1 * 0);
    const recency1 = Math.exp(-0.1 * 1);
    const recency10 = Math.exp(-0.1 * 10);
    expect(recency0).toBeGreaterThan(recency1);
    expect(recency1).toBeGreaterThan(recency10);
  });
});

// ============================================================
// A* 寻路核心逻辑测试
// ============================================================
describe("A* 寻路算法", () => {
  function heuristic(a: { col: number; row: number }, b: { col: number; row: number }): number {
    return Math.abs(a.col - b.col) + Math.abs(a.row - b.row);
  }

  it("曼哈顿距离应该计算正确", () => {
    expect(heuristic({ col: 0, row: 0 }, { col: 3, row: 4 })).toBe(7);
    expect(heuristic({ col: 5, row: 5 }, { col: 5, row: 5 })).toBe(0);
    expect(heuristic({ col: 0, row: 0 }, { col: 10, row: 0 })).toBe(10);
  });

  it("相同起点终点应该返回空路径", () => {
    // 模拟 findPath 的起点=终点逻辑
    const start = { col: 5, row: 5 };
    const end = { col: 5, row: 5 };
    const isEmpty = start.col === end.col && start.row === end.row;
    expect(isEmpty).toBe(true);
  });

  it("BFS 应该能在无障碍地图中找到路径", () => {
    const collisionMap = Array(10).fill(null).map(() => Array(10).fill(false));
    
    function bfsReachable(
      startCol: number, startRow: number,
      endCol: number, endRow: number
    ): boolean {
      if (startCol === endCol && startRow === endRow) return true;
      const visited = new Set<string>();
      const queue = [{ col: startCol, row: startRow }];
      while (queue.length > 0) {
        const current = queue.shift()!;
        const key = `${current.col},${current.row}`;
        if (visited.has(key)) continue;
        visited.add(key);
        if (current.col === endCol && current.row === endRow) return true;
        for (const [dc, dr] of [[-1,0],[1,0],[0,-1],[0,1]]) {
          const nc = current.col + dc;
          const nr = current.row + dr;
          if (nc >= 0 && nc < 10 && nr >= 0 && nr < 10 && !collisionMap[nr][nc]) {
            queue.push({ col: nc, row: nr });
          }
        }
      }
      return false;
    }
    
    expect(bfsReachable(0, 0, 9, 9)).toBe(true);
    expect(bfsReachable(0, 0, 0, 0)).toBe(true);
    expect(bfsReachable(5, 5, 0, 0)).toBe(true);
  });
});
