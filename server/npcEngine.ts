/**
 * NPC AI 引擎 - 参考 Stanford Generative Agents 架构
 * 每个 NPC 有：性格档案、记忆系统（观察/对话/反思）、每日计划生成
 */
import { invokeLLM } from "./_core/llm";
import { getDb } from "./db";
import {
  npcProfiles, npcMemories, npcStates, npcDailyPlans, conversationHistory
} from "../drizzle/schema";
import { eq, and, desc } from "drizzle-orm";

// ============================================================
// NPC 档案数据（像素村的6位居民）
// ============================================================
export const NPC_PROFILES_DATA = [
  {
    id: "village_chief",
    name: "村长爷爷",
    age: 72,
    personality: "睿智、慈祥、话多，喜欢讲过去的故事，对村子有深厚感情，偶尔会唠叨",
    occupation: "像素村村长，守护这片土地已有40年",
    backstory: "年轻时是一名冒险者，走遍了像素大陆的每个角落。50岁时回到故乡成为村长，立志把这个小村庄建设成最美好的地方。",
    currentGoal: "希望找到一位年轻的继承人来接管村长职位，同时想修缮村口那棵老橡树旁的古井",
    homeLocation: "村子中央的村长小屋（地图左上角）",
    dailyRoutine: "早上6点起床在村口散步，8点开始处理村务，中午在井边休息，下午巡视村子，晚上9点睡觉",
    tileX: 7, tileY: 8,
  },
  {
    id: "merchant",
    name: "胖胖商人",
    age: 45,
    personality: "乐观、爱开玩笑、有点贪财但心地善良，说话夸张，喜欢吹嘘自己的商品",
    occupation: "流动商人，在村子里摆摊卖各种稀奇古怪的东西",
    backstory: "从小就喜欢做买卖，走遍各地收集奇特商品。虽然总是说自己的货物价值连城，但其实经常亏本，靠着乐观的心态坚持下来。",
    currentGoal: "想进一批神秘的'勇者套装'来卖，同时希望找到一个固定的店面不用每天摆摊",
    homeLocation: "村子东侧的商人帐篷（地图右侧）",
    dailyRoutine: "早上7点摆摊，整天在摊位招揽顾客，中午吃大量食物，下午盘点货物，晚上10点收摊睡觉",
    tileX: 34, tileY: 8,
  },
  {
    id: "sakura",
    name: "小樱",
    age: 16,
    personality: "活泼、好奇心强、有点冒失，对外面的世界充满向往，喜欢收集各种花草",
    occupation: "村里的花草收集者，梦想成为一名伟大的冒险者",
    backstory: "从小在村子里长大，从未离开过。每天都会去森林边采集各种花草，用来制作草药和装饰品。心里一直渴望有一天能走出村子探索世界。",
    currentGoal: "想收集到传说中只在月圆之夜开放的'星光花'，同时攒钱买一把冒险用的小刀",
    homeLocation: "村子南侧的小木屋（地图下方）",
    dailyRoutine: "早上6点半起床去采花，上午在村子里转悠，中午在湖边休息，下午整理花草，晚上8点睡觉",
    tileX: 15, tileY: 8,
  },
  {
    id: "guard",
    name: "卫兵阿铁",
    age: 35,
    personality: "严肃、尽职尽责、话不多，但对认识的人会放松警惕，偶尔会抱怨工作无聊",
    occupation: "村子的守卫，负责保护村民安全",
    backstory: "曾经是王国军队的士兵，因为一次战役受伤后退役，来到这个偏僻的小村子当守卫。虽然工作清闲，但他依然保持着军人的纪律性。",
    currentGoal: "想训练一批年轻人组成村子的民兵队，同时修复那把已经生锈的旧剑",
    homeLocation: "村子北侧的守卫亭（地图上方）",
    dailyRoutine: "早上5点起床训练，6点开始巡逻，全天轮流在各个位置站岗，晚上8点交班，10点睡觉",
    tileX: 24, tileY: 8,
  },
  {
    id: "farmer",
    name: "老农伯伯",
    age: 60,
    personality: "朴实、勤劳、爱唠叨天气，对土地有深厚感情，喜欢分享种田经验",
    occupation: "村里最老的农民，种了一辈子地",
    backstory: "祖祖辈辈都是农民，对这片土地了如指掌。虽然年纪大了，但每天还是坚持下地干活。最担心的事是今年的收成，因为最近天气有些反常。",
    currentGoal: "担心今年的庄稼会受到虫害，想找人帮忙去森林里采集一种能驱虫的草药",
    homeLocation: "村子西侧的农田旁（地图左侧）",
    dailyRoutine: "早上5点起床下地，上午在田里劳作，中午在树荫下休息，下午继续干活，晚上7点回家，9点睡觉",
    tileX: 10, tileY: 34,
  },
  {
    id: "wizard",
    name: "神秘法师",
    age: 999,
    personality: "神秘、话少但每句话都意味深长，似乎知道很多秘密，偶尔会说出让人摸不着头脑的预言",
    occupation: "隐居在村子角落的神秘法师，据说掌握着古老的魔法",
    backstory: "没有人知道他从哪里来，也不知道他在这里住了多少年。村里最老的老人说，他们小时候这位法师就已经在这里了。他似乎对整个世界的命运有所了解。",
    currentGoal: "在等待一位'命中注定的旅人'，据说这个人将会改变像素大陆的命运",
    homeLocation: "村子东南角的神秘小屋（地图右下角）",
    dailyRoutine: "不知道几点起床，整天在小屋里研究古籍，偶尔在村子里漫步，深夜才睡觉",
    tileX: 51, tileY: 35,
  },
];

// ============================================================
// 数据库操作
// ============================================================

export async function initializeNpcProfiles() {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  for (const npc of NPC_PROFILES_DATA) {
    await db.insert(npcProfiles).values({
      id: npc.id,
      name: npc.name,
      age: npc.age,
      personality: npc.personality,
      occupation: npc.occupation,
      backstory: npc.backstory,
      currentGoal: npc.currentGoal,
      homeLocation: npc.homeLocation,
      dailyRoutine: npc.dailyRoutine,
    }).onDuplicateKeyUpdate({
      set: { updatedAt: new Date() }
    });

    // 初始化状态
    await db.insert(npcStates).values({
      npcId: npc.id,
      currentAction: "在家休息",
      currentLocation: npc.homeLocation,
      currentEmotion: "平静",
      currentThought: "又是新的一天...",
      tileX: npc.tileX,
      tileY: npc.tileY,
      gameTime: "06:00",
    }).onDuplicateKeyUpdate({
      set: { updatedAt: new Date() }
    });
  }
}

export async function getNpcProfile(npcId: string) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(npcProfiles).where(eq(npcProfiles.id, npcId)).limit(1);
  return result[0] ?? null;
}

export async function getNpcState(npcId: string) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(npcStates).where(eq(npcStates.npcId, npcId)).limit(1);
  return result[0] ?? null;
}

export async function getAllNpcStates() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(npcStates);
}

export async function updateNpcState(npcId: string, updates: Partial<{
  currentAction: string;
  currentLocation: string;
  currentEmotion: string;
  currentThought: string;
  tileX: number;
  tileY: number;
  gameTime: string;
}>) {
  const db = await getDb();
  if (!db) return;
  await db.update(npcStates).set(updates).where(eq(npcStates.npcId, npcId));
}

// ============================================================
// 记忆系统
// ============================================================

export async function addMemory(npcId: string, type: "observation" | "conversation" | "reflection" | "plan", content: string, importance: number = 5, relatedEntities?: string[], gameTime?: string) {
  const db = await getDb();
  if (!db) return;
  await db.insert(npcMemories).values({
    npcId,
    type,
    content,
    importance,
    relatedEntities: relatedEntities ?? [],
    gameTime,
  });
}

export async function getRecentMemories(npcId: string, limit: number = 20) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(npcMemories)
    .where(eq(npcMemories.npcId, npcId))
    .orderBy(desc(npcMemories.createdAt))
    .limit(limit);
}

export async function getImportantMemories(npcId: string, limit: number = 10) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(npcMemories)
    .where(eq(npcMemories.npcId, npcId))
    .orderBy(desc(npcMemories.importance), desc(npcMemories.createdAt))
    .limit(limit);
}

// ============================================================
// 对话历史
// ============================================================

export async function saveConversation(npcId: string, playerName: string, role: "player" | "npc", content: string, gameTime?: string) {
  const db = await getDb();
  if (!db) return;
  await db.insert(conversationHistory).values({ npcId, playerName, role, content, gameTime });
}

export async function getConversationHistory(npcId: string, playerName: string, limit: number = 20) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(conversationHistory)
    .where(and(
      eq(conversationHistory.npcId, npcId),
      eq(conversationHistory.playerName, playerName)
    ))
    .orderBy(desc(conversationHistory.createdAt))
    .limit(limit);
}

// ============================================================
// AI 每日计划生成
// ============================================================

export type DailyPlanItem = {
  time: string;       // "06:00"
  action: string;     // "起床，整理床铺"
  location: string;   // "家"
  thought: string;    // 内心想法
  emotion: string;    // 情绪
};

export async function generateDailyPlan(npcId: string, gameDate: string): Promise<DailyPlanItem[]> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // 检查是否已有今日计划
  const existing = await db.select().from(npcDailyPlans)
    .where(and(eq(npcDailyPlans.npcId, npcId), eq(npcDailyPlans.gameDate, gameDate)))
    .limit(1);
  if (existing[0]) return existing[0].plan as DailyPlanItem[];

  const profile = await getNpcProfile(npcId);
  if (!profile) throw new Error(`NPC ${npcId} not found`);

  const recentMemories = await getRecentMemories(npcId, 10);
  const memorySummary = recentMemories.length > 0
    ? recentMemories.map(m => `[${m.type}] ${m.content}`).join("\n")
    : "没有特别的记忆";

  const prompt = `你是一个游戏NPC的AI大脑，需要为这个角色生成今天的行动计划。

角色档案：
- 姓名：${profile.name}，年龄：${profile.age}岁
- 性格：${profile.personality}
- 职业：${profile.occupation}
- 背景：${profile.backstory}
- 当前目标：${profile.currentGoal}
- 日常作息：${profile.dailyRoutine}
- 居住地：${profile.homeLocation}

近期记忆：
${memorySummary}

请为${profile.name}生成今天（${gameDate}）从早上6点到晚上10点的详细行动计划。
计划要符合角色性格，体现角色的目标和日常习惯，同时有一些随机性和趣味性。

返回JSON格式，包含8-12个时间节点：
{
  "plan": [
    {
      "time": "06:00",
      "action": "具体行动描述（10-20字）",
      "location": "地点名称",
      "thought": "内心想法（10-20字）",
      "emotion": "情绪状态（如：愉快、担忧、平静、兴奋等）"
    }
  ]
}`;

  try {
    const response = await invokeLLM({
      messages: [
        { role: "system", content: "你是一个游戏AI引擎，专门为像素RPG游戏的NPC生成真实可信的行为计划。输出严格的JSON格式。" },
        { role: "user", content: prompt }
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "daily_plan",
          strict: true,
          schema: {
            type: "object",
            properties: {
              plan: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    time: { type: "string" },
                    action: { type: "string" },
                    location: { type: "string" },
                    thought: { type: "string" },
                    emotion: { type: "string" },
                  },
                  required: ["time", "action", "location", "thought", "emotion"],
                  additionalProperties: false,
                }
              }
            },
            required: ["plan"],
            additionalProperties: false,
          }
        }
      }
    });

    const rawContent = response.choices[0]?.message?.content;
    const content = typeof rawContent === 'string' ? rawContent : null;
    if (!content) throw new Error("Empty response from LLM");

    const parsed = JSON.parse(content);
    const plan: DailyPlanItem[] = parsed.plan;

    // 保存到数据库
    await db.insert(npcDailyPlans).values({
      npcId,
      gameDate,
      plan: plan as any,
    });

    // 记录计划生成的记忆
    await addMemory(npcId, "plan", `${gameDate}的计划已制定：${plan[0]?.action}...`, 3, [], "06:00");

    return plan;
  } catch (err) {
    console.error(`[NPC AI] Failed to generate plan for ${npcId}:`, err);
    // 返回默认计划
    return getDefaultPlan(profile.name, profile.dailyRoutine);
  }
}

function getDefaultPlan(name: string, routine: string): DailyPlanItem[] {
  return [
    { time: "06:00", action: "起床，开始新的一天", location: "家", thought: "今天也要好好努力", emotion: "平静" },
    { time: "08:00", action: "在村子里走动", location: "村子中央", thought: "看看今天有什么新鲜事", emotion: "好奇" },
    { time: "10:00", action: "做自己的日常工作", location: "工作地点", thought: "专注于手头的事情", emotion: "专注" },
    { time: "12:00", action: "休息吃午饭", location: "休息处", thought: "肚子饿了", emotion: "轻松" },
    { time: "14:00", action: "继续工作或探索", location: "村子", thought: "下午的时光很宝贵", emotion: "积极" },
    { time: "17:00", action: "在村子里闲逛，与人交谈", location: "村子中央", thought: "和大家聊聊天真好", emotion: "愉快" },
    { time: "19:00", action: "回家准备晚饭", location: "家", thought: "今天过得还不错", emotion: "满足" },
    { time: "21:00", action: "睡觉休息", location: "家", thought: "明天又是新的一天", emotion: "平静" },
  ];
}

// ============================================================
// AI 对话系统（核心功能）
// ============================================================

export async function generateNpcResponse(
  npcId: string,
  playerName: string,
  playerMessage: string,
  gameTime: string
): Promise<{ response: string; emotion: string; thought: string }> {
  const profile = await getNpcProfile(npcId);
  if (!profile) throw new Error(`NPC ${npcId} not found`);

  const state = await getNpcState(npcId);
  const recentMemories = await getImportantMemories(npcId, 8);
  const convHistory = await getConversationHistory(npcId, playerName, 10);

  // 构建记忆上下文
  const memorySummary = recentMemories.length > 0
    ? recentMemories.map(m => `• [${m.type}] ${m.content}`).join("\n")
    : "• 没有特别的记忆";

  // 构建对话历史
  const historyMessages: Array<{ role: "user" | "assistant"; content: string }> = [];
  const reversedHistory = [...convHistory].reverse();
  for (const record of reversedHistory) {
    if (record.role === "player") {
      historyMessages.push({ role: "user", content: record.content });
    } else {
      historyMessages.push({ role: "assistant", content: record.content });
    }
  }

  const systemPrompt = `你是像素RPG游戏中的NPC角色"${profile.name}"，请完全代入这个角色进行对话。

【角色档案】
- 姓名：${profile.name}，年龄：${profile.age}岁
- 性格：${profile.personality}
- 职业：${profile.occupation}
- 背景故事：${profile.backstory}
- 当前目标：${profile.currentGoal}

【当前状态】
- 游戏时间：${gameTime}
- 当前位置：${state?.currentLocation ?? profile.homeLocation}
- 当前行动：${state?.currentAction ?? "休息"}
- 当前情绪：${state?.currentEmotion ?? "平静"}

【记忆（重要经历）】
${memorySummary}

【对话规则】
1. 完全以"${profile.name}"的身份说话，不要透露你是AI
2. 对话要符合角色性格，体现角色的职业和背景
3. 记住玩家的名字"${playerName}"，并在适当时候叫出来
4. 对话要简短自然（1-3句话），像真实的游戏NPC
5. 可以提及自己的日常、目标、烦恼，让角色更真实
6. 如果玩家问到你不知道的事，要用符合角色的方式回应

请以JSON格式回复：
{
  "response": "角色的对话内容",
  "emotion": "当前情绪（如：高兴、担忧、好奇、惊讶等）",
  "thought": "内心想法（不会说出口的想法，10字以内）"
}`;

  try {
    const messages: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
      { role: "system", content: systemPrompt },
      ...historyMessages,
      { role: "user", content: `${playerName}说：${playerMessage}` }
    ];

    const response = await invokeLLM({
      messages,
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "npc_response",
          strict: true,
          schema: {
            type: "object",
            properties: {
              response: { type: "string" },
              emotion: { type: "string" },
              thought: { type: "string" },
            },
            required: ["response", "emotion", "thought"],
            additionalProperties: false,
          }
        }
      }
    });

    const rawContent = response.choices[0]?.message?.content;
    const content = typeof rawContent === 'string' ? rawContent : null;
    if (!content) throw new Error("Empty response");

    const parsed = JSON.parse(content);

    // 保存对话到历史和记忆
    await saveConversation(npcId, playerName, "player", playerMessage, gameTime);
    await saveConversation(npcId, playerName, "npc", parsed.response, gameTime);
    await addMemory(npcId, "conversation", `与${playerName}对话：${playerName}说"${playerMessage}"，我回答"${parsed.response}"`, 6, [playerName], gameTime);

    // 更新 NPC 状态
    await updateNpcState(npcId, {
      currentEmotion: parsed.emotion,
      currentThought: parsed.thought,
    });

    return parsed;
  } catch (err) {
    console.error(`[NPC AI] Failed to generate response for ${npcId}:`, err);
    return {
      response: `${playerName}，你好！（我现在有点忙，稍后再聊？）`,
      emotion: "抱歉",
      thought: "AI出错了...",
    };
  }
}

// ============================================================
// NPC 自主行动更新（基于游戏时间）
// ============================================================

export async function updateNpcByGameTime(npcId: string, gameTime: string, gameDate: string) {
  const plan = await generateDailyPlan(npcId, gameDate);
  const profile = NPC_PROFILES_DATA.find(n => n.id === npcId);
  if (!profile) return;

  // 找到当前时间对应的计划
  const [currentHour, currentMin] = gameTime.split(":").map(Number);
  const currentMinutes = currentHour * 60 + currentMin;

  let currentPlan = plan[0];
  for (const item of plan) {
    const [h, m] = item.time.split(":").map(Number);
    const planMinutes = h * 60 + m;
    if (planMinutes <= currentMinutes) {
      currentPlan = item;
    }
  }

  if (currentPlan) {
    await updateNpcState(npcId, {
      currentAction: currentPlan.action,
      currentLocation: currentPlan.location,
      currentEmotion: currentPlan.emotion,
      currentThought: currentPlan.thought,
      gameTime,
    });
  }
}

// ============================================================
// Generative Agents 核心机制
// ============================================================

// 地点名称 → 地图格子坐标映射
const LOCATION_TO_TILE: Record<string, { tileX: number; tileY: number }> = {
  "村长家": { tileX: 7, tileY: 8 },
  "村子广场": { tileX: 29, tileY: 22 },
  "广场": { tileX: 29, tileY: 22 },
  "市集": { tileX: 40, tileY: 18 },
  "商人家": { tileX: 34, tileY: 8 },
  "小樱家": { tileX: 15, tileY: 8 },
  "卫兵岗亭": { tileX: 24, tileY: 8 },
  "岗亭": { tileX: 24, tileY: 8 },
  "农田": { tileX: 10, tileY: 34 },
  "农舍": { tileX: 7, tileY: 38 },
  "法师塔": { tileX: 51, tileY: 35 },
  "水井旁": { tileX: 28, tileY: 22 },
  "水井": { tileX: 28, tileY: 22 },
  "河边": { tileX: 9, tileY: 22 },
  "森林小径": { tileX: 53, tileY: 9 },
  "森林": { tileX: 53, tileY: 9 },
  "家": { tileX: -1, tileY: -1 },
};

export function getLocationTile(locationName: string, npcId: string): { tileX: number; tileY: number } {
  for (const [key, tile] of Object.entries(LOCATION_TO_TILE)) {
    if (locationName.includes(key)) {
      if (tile.tileX === -1) {
        const profile = NPC_PROFILES_DATA.find(n => n.id === npcId);
        return profile ? { tileX: profile.tileX, tileY: profile.tileY } : { tileX: 29, tileY: 22 };
      }
      return tile;
    }
  }
  return { tileX: 29, tileY: 22 };
}

// 感知系统（Perceive）
export async function perceiveEnvironment(
  npcId: string,
  nearbyNpcs: Array<{ id: string; name: string; action: string; location: string }>,
  nearbyPlayer: { name: string; tileX: number; tileY: number } | null,
  gameTime: string
) {
  const observations: string[] = [];
  for (const other of nearbyNpcs) {
    observations.push(`看到${other.name}正在${other.location}${other.action}`);
  }
  if (nearbyPlayer) {
    observations.push(`玩家${nearbyPlayer.name}来到了附近`);
  }
  for (const obs of observations) {
    await addMemory(npcId, "observation", obs, 3, [], gameTime);
  }
  return observations;
}

// 记忆检索（Retrieve）- recency × importance × relevance
export async function retrieveRelevantMemories(
  npcId: string,
  query: string,
  limit: number = 10
): Promise<Array<{ content: string; type: string; score: number }>> {
  const db = await getDb();
  if (!db) return [];
  const allMemories = await db.select().from(npcMemories)
    .where(eq(npcMemories.npcId, npcId))
    .orderBy(desc(npcMemories.createdAt))
    .limit(50);
  if (allMemories.length === 0) return [];
  const now = Date.now();
  const queryLower = query.toLowerCase();
  const scored = allMemories.map((mem) => {
    const ageMs = now - new Date(mem.createdAt).getTime();
    const ageHours = ageMs / (1000 * 60 * 60);
    const recency = Math.exp(-0.1 * ageHours);
    const importance = (mem.importance ?? 5) / 10;
    const contentLower = mem.content.toLowerCase();
    const queryWords = queryLower.split(/\s+/).filter(w => w.length > 1);
    const matchCount = queryWords.filter(w => contentLower.includes(w)).length;
    const relevance = queryWords.length > 0 ? matchCount / queryWords.length : 0;
    const score = 0.5 * recency + 0.3 * importance + 0.2 * relevance;
    return { content: mem.content, type: mem.type, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit);
}

// 反思系统（Reflect）- 重要性累积超过阈值时触发
const REFLECTION_THRESHOLD = 150;

export async function checkAndReflect(npcId: string, gameTime: string): Promise<boolean> {
  const db = await getDb();
  if (!db) return false;
  const recentMemories = await db.select().from(npcMemories)
    .where(eq(npcMemories.npcId, npcId))
    .orderBy(desc(npcMemories.createdAt))
    .limit(30);
  if (recentMemories.length < 5) return false;
  const totalImportance = recentMemories.reduce((sum, m) => sum + (m.importance ?? 5), 0);
  if (totalImportance < REFLECTION_THRESHOLD) return false;
  const profile = await getNpcProfile(npcId);
  if (!profile) return false;
  const recentContent = recentMemories.slice(0, 10).map(m => m.content).join("\n");
  try {
    const response = await invokeLLM({
      messages: [
        { role: "system", content: `你是游戏NPC"${profile.name}"的AI大脑，基于最近经历进行深度反思，生成高层次洞察。` },
        { role: "user", content: `${profile.name}最近的经历：\n${recentContent}\n\n请生成3条深刻反思洞察，每条20字以内，体现角色性格和价值观。返回JSON：{"insights": ["洞察1", "洞察2", "洞察3"]}` }
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "reflection",
          strict: true,
          schema: {
            type: "object",
            properties: { insights: { type: "array", items: { type: "string" } } },
            required: ["insights"],
            additionalProperties: false,
          }
        }
      }
    });
    const rawContent = response.choices[0]?.message?.content;
    const content = typeof rawContent === 'string' ? rawContent : null;
    if (!content) return false;
    const parsed = JSON.parse(content);
    for (const insight of parsed.insights as string[]) {
      await addMemory(npcId, "reflection", `[反思] ${insight}`, 8, [], gameTime);
    }
    return true;
  } catch (err) {
    console.error(`[Reflect] Failed for ${npcId}:`, err);
    return false;
  }
}

// 完整 Generative Agents 行动循环
export async function runAgentCycle(
  npcId: string,
  gameTime: string,
  gameDate: string,
  nearbyNpcs: Array<{ id: string; name: string; action: string; location: string }> = [],
  nearbyPlayer: { name: string; tileX: number; tileY: number } | null = null
): Promise<{
  action: string;
  location: string;
  emotion: string;
  thought: string;
  speechBubble: string;
  tileX: number;
  tileY: number;
}> {
  await perceiveEnvironment(npcId, nearbyNpcs, nearbyPlayer, gameTime);
  await checkAndReflect(npcId, gameTime);
  const plan = await generateDailyPlan(npcId, gameDate);
  const profile = NPC_PROFILES_DATA.find(n => n.id === npcId);
  if (!profile) throw new Error(`NPC ${npcId} not found`);
  const [currentHour, currentMin] = gameTime.split(":").map(Number);
  const currentMinutes = currentHour * 60 + currentMin;
  let currentPlan = plan[0];
  for (const item of plan) {
    const [h, m] = item.time.split(":").map(Number);
    if (h * 60 + m <= currentMinutes) currentPlan = item;
  }
  if (!currentPlan) currentPlan = { time: gameTime, action: "休息", location: "家", thought: "...", emotion: "平静" };
  const targetTile = getLocationTile(currentPlan.location, npcId);
  await updateNpcState(npcId, {
    currentAction: currentPlan.action,
    currentLocation: currentPlan.location,
    currentEmotion: currentPlan.emotion,
    currentThought: currentPlan.thought,
    tileX: targetTile.tileX,
    tileY: targetTile.tileY,
    gameTime,
  });
  const emotionEmoji: Record<string, string> = {
    "愉快": "😊", "高兴": "😄", "兴奋": "🎉", "满足": "😌",
    "担忧": "😟", "焦虑": "😰", "悲伤": "😢",
    "平静": "😶", "专注": "🤔", "思考": "💭",
    "好奇": "🤔", "惊讶": "😮", "疲惫": "😴",
    "积极": "💪", "热情": "🔥",
  };
  const emoji = emotionEmoji[currentPlan.emotion] ?? "💬";
  const shortAction = currentPlan.action.length > 8 ? currentPlan.action.substring(0, 8) + "..." : currentPlan.action;
  const speechBubble = `${emoji} ${shortAction}`;
  return {
    action: currentPlan.action,
    location: currentPlan.location,
    emotion: currentPlan.emotion,
    thought: currentPlan.thought,
    speechBubble,
    tileX: targetTile.tileX,
    tileY: targetTile.tileY,
  };
}

// 批量运行所有 NPC 行动循环
export async function runAllAgentCycles(
  gameTime: string,
  gameDate: string,
  allNpcStates?: Array<{ npcId: string; tileX: number; tileY: number; currentAction: string; currentLocation: string }>
): Promise<Array<{
  npcId: string;
  action: string;
  location: string;
  emotion: string;
  thought: string;
  speechBubble: string;
  tileX: number;
  tileY: number;
}>> {
  const results = [];
  for (const profile of NPC_PROFILES_DATA) {
    try {
      const currentState = allNpcStates?.find(s => s.npcId === profile.id);
      const nearbyNpcs = allNpcStates
        ?.filter(s => s.npcId !== profile.id && currentState)
        .filter(s => {
          if (!currentState) return false;
          return Math.abs(s.tileX - currentState.tileX) + Math.abs(s.tileY - currentState.tileY) <= 5;
        })
        .map(s => {
          const p = NPC_PROFILES_DATA.find(n => n.id === s.npcId);
          return { id: s.npcId, name: p?.name ?? s.npcId, action: s.currentAction, location: s.currentLocation };
        }) ?? [];
      const result = await runAgentCycle(profile.id, gameTime, gameDate, nearbyNpcs, null);
      results.push({ npcId: profile.id, ...result });
    } catch (err) {
      console.error(`[AgentCycle] Failed for ${profile.id}:`, err);
      results.push({
        npcId: profile.id, action: "休息", location: "家", emotion: "平静",
        thought: "...", speechBubble: "💤 休息中",
        tileX: profile.tileX, tileY: profile.tileY,
      });
    }
  }
  return results;
}
