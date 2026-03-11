/**
 * NPC AI 引擎单元测试
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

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
            { time: "06:00", action: "起床", location: "家", thought: "新的一天", emotion: "平静" },
            { time: "08:00", action: "工作", location: "工作地点", thought: "认真工作", emotion: "专注" },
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
} from "./npcEngine";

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

  it("NPC 坐标应该在地图范围内 (40x30)", () => {
    for (const npc of NPC_PROFILES_DATA) {
      expect(npc.tileX).toBeGreaterThanOrEqual(0);
      expect(npc.tileX).toBeLessThan(40);
      expect(npc.tileY).toBeGreaterThanOrEqual(0);
      expect(npc.tileY).toBeLessThan(30);
    }
  });
});

describe("minutesToTimeStr helper", () => {
  // 测试时间转换逻辑（内联测试）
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
});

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
