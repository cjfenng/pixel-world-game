/**
 * NPC AI 路由 - 完整 Generative Agents 架构
 */
import { z } from "zod";
import { publicProcedure, router } from "./_core/trpc";
import {
  initializeNpcProfiles,
  getNpcProfile,
  getNpcState,
  getAllNpcStates,
  updateNpcState,
  generateDailyPlan,
  generateNpcResponse,
  updateNpcByGameTime,
  addMemory,
  getRecentMemories,
  NPC_PROFILES_DATA,
  runAgentCycle,
  runAllAgentCycles,
  retrieveRelevantMemories,
  perceiveEnvironment,
} from "./npcEngine";

export const npcRouter = router({
  // 初始化所有 NPC 档案
  init: publicProcedure.mutation(async () => {
    await initializeNpcProfiles();
    return { success: true, count: NPC_PROFILES_DATA.length };
  }),

  // 获取所有 NPC 的当前状态
  getAllStates: publicProcedure.query(async () => {
    return getAllNpcStates();
  }),

  // 获取单个 NPC 完整信息
  getInfo: publicProcedure
    .input(z.object({ npcId: z.string() }))
    .query(async ({ input }) => {
      const [profile, state] = await Promise.all([
        getNpcProfile(input.npcId),
        getNpcState(input.npcId),
      ]);
      return { profile, state };
    }),

  // 获取 NPC 今日计划
  getDailyPlan: publicProcedure
    .input(z.object({ npcId: z.string(), gameDate: z.string() }))
    .query(async ({ input }) => {
      const plan = await generateDailyPlan(input.npcId, input.gameDate);
      return { plan };
    }),

  // AI 对话（核心功能）- 使用记忆检索
  chat: publicProcedure
    .input(z.object({
      npcId: z.string(),
      playerName: z.string(),
      message: z.string().max(500),
      gameTime: z.string(),
    }))
    .mutation(async ({ input }) => {
      return generateNpcResponse(
        input.npcId,
        input.playerName,
        input.message,
        input.gameTime
      );
    }),

  // 运行单个 NPC 的完整 Generative Agents 循环（感知→计划→行动→反思）
  runAgentCycle: publicProcedure
    .input(z.object({
      npcId: z.string(),
      gameTime: z.string(),
      gameDate: z.string(),
      nearbyNpcs: z.array(z.object({
        id: z.string(),
        name: z.string(),
        action: z.string(),
        location: z.string(),
      })).optional(),
      nearbyPlayer: z.object({
        name: z.string(),
        tileX: z.number(),
        tileY: z.number(),
      }).nullable().optional(),
    }))
    .mutation(async ({ input }) => {
      return runAgentCycle(
        input.npcId,
        input.gameTime,
        input.gameDate,
        input.nearbyNpcs ?? [],
        input.nearbyPlayer ?? null
      );
    }),

  // 批量运行所有 NPC 的行动循环（游戏时间推进时调用）
  runAllAgentCycles: publicProcedure
    .input(z.object({
      gameTime: z.string(),
      gameDate: z.string(),
      allNpcStates: z.array(z.object({
        npcId: z.string(),
        tileX: z.number(),
        tileY: z.number(),
        currentAction: z.string(),
        currentLocation: z.string(),
      })).optional(),
    }))
    .mutation(async ({ input }) => {
      return runAllAgentCycles(
        input.gameTime,
        input.gameDate,
        input.allNpcStates
      );
    }),

  // 根据游戏时间更新所有 NPC 状态（轻量版，不触发反思）
  updateAllByTime: publicProcedure
    .input(z.object({ gameTime: z.string(), gameDate: z.string() }))
    .mutation(async ({ input }) => {
      const results = await Promise.allSettled(
        NPC_PROFILES_DATA.map(npc =>
          updateNpcByGameTime(npc.id, input.gameTime, input.gameDate)
        )
      );
      const failed = results.filter(r => r.status === "rejected").length;
      return { success: true, updated: NPC_PROFILES_DATA.length - failed, failed };
    }),

  // NPC 感知环境（玩家靠近时触发）
  perceive: publicProcedure
    .input(z.object({
      npcId: z.string(),
      nearbyNpcs: z.array(z.object({
        id: z.string(),
        name: z.string(),
        action: z.string(),
        location: z.string(),
      })).optional(),
      nearbyPlayer: z.object({
        name: z.string(),
        tileX: z.number(),
        tileY: z.number(),
      }).nullable().optional(),
      gameTime: z.string(),
    }))
    .mutation(async ({ input }) => {
      const observations = await perceiveEnvironment(
        input.npcId,
        input.nearbyNpcs ?? [],
        input.nearbyPlayer ?? null,
        input.gameTime
      );
      return { observations };
    }),

  // 检索相关记忆（对话时使用）
  retrieveMemories: publicProcedure
    .input(z.object({
      npcId: z.string(),
      query: z.string(),
      limit: z.number().optional(),
    }))
    .query(async ({ input }) => {
      const memories = await retrieveRelevantMemories(
        input.npcId,
        input.query,
        input.limit ?? 10
      );
      return { memories };
    }),

  // 添加观察记忆
  observe: publicProcedure
    .input(z.object({
      npcId: z.string(),
      observation: z.string(),
      importance: z.number().min(1).max(10).optional(),
      gameTime: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      await addMemory(
        input.npcId,
        "observation",
        input.observation,
        input.importance ?? 5,
        [],
        input.gameTime
      );
      return { success: true };
    }),

  // 获取 NPC 近期记忆
  getMemories: publicProcedure
    .input(z.object({ npcId: z.string(), limit: z.number().optional() }))
    .query(async ({ input }) => {
      const memories = await getRecentMemories(input.npcId, input.limit ?? 20);
      return { memories };
    }),

  // 获取所有 NPC 静态档案
  getProfiles: publicProcedure.query(() => {
    return NPC_PROFILES_DATA.map(npc => ({
      id: npc.id,
      name: npc.name,
      tileX: npc.tileX,
      tileY: npc.tileY,
      personality: npc.personality,
      occupation: npc.occupation,
    }));
  }),
});
