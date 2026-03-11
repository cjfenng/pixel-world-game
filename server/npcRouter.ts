/**
 * NPC AI 路由 - 提供 NPC 初始化、对话、状态查询等 API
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
} from "./npcEngine";

export const npcRouter = router({
  // 初始化所有 NPC 档案（游戏启动时调用）
  init: publicProcedure.mutation(async () => {
    await initializeNpcProfiles();
    return { success: true, count: NPC_PROFILES_DATA.length };
  }),

  // 获取所有 NPC 的当前状态（位置、行动、情绪）
  getAllStates: publicProcedure.query(async () => {
    const states = await getAllNpcStates();
    return states;
  }),

  // 获取单个 NPC 的完整信息（档案 + 状态）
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

  // 与 NPC 进行 AI 对话（核心功能）
  chat: publicProcedure
    .input(z.object({
      npcId: z.string(),
      playerName: z.string(),
      message: z.string().max(500),
      gameTime: z.string(),
    }))
    .mutation(async ({ input }) => {
      const result = await generateNpcResponse(
        input.npcId,
        input.playerName,
        input.message,
        input.gameTime
      );
      return result;
    }),

  // 根据游戏时间更新所有 NPC 状态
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

  // 玩家观察到 NPC 时，NPC 记录观察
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

  // 获取 NPC 的近期记忆（调试用）
  getMemories: publicProcedure
    .input(z.object({ npcId: z.string(), limit: z.number().optional() }))
    .query(async ({ input }) => {
      const memories = await getRecentMemories(input.npcId, input.limit ?? 20);
      return { memories };
    }),

  // 获取所有 NPC 的静态档案数据（前端初始化用）
  getProfiles: publicProcedure.query(() => {
    return NPC_PROFILES_DATA.map(npc => ({
      id: npc.id,
      name: npc.name,
      tileX: npc.tileX,
      tileY: npc.tileY,
    }));
  }),
});
