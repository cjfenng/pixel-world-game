import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, json } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// NPC 档案表：存储每个 NPC 的基本信息和性格
export const npcProfiles = mysqlTable("npc_profiles", {
  id: varchar("id", { length: 64 }).primaryKey(),
  name: varchar("name", { length: 64 }).notNull(),
  age: int("age").notNull(),
  personality: text("personality").notNull(),
  occupation: text("occupation").notNull(),
  backstory: text("backstory").notNull(),
  currentGoal: text("currentGoal").notNull(),
  homeLocation: varchar("homeLocation", { length: 128 }).notNull(),
  dailyRoutine: text("dailyRoutine").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

// NPC 每日计划表
export const npcDailyPlans = mysqlTable("npc_daily_plans", {
  id: int("id").autoincrement().primaryKey(),
  npcId: varchar("npcId", { length: 64 }).notNull(),
  gameDate: varchar("gameDate", { length: 32 }).notNull(),
  plan: json("plan").notNull(),
  generatedAt: timestamp("generatedAt").defaultNow().notNull(),
});

// NPC 记忆表
export const npcMemories = mysqlTable("npc_memories", {
  id: int("id").autoincrement().primaryKey(),
  npcId: varchar("npcId", { length: 64 }).notNull(),
  type: mysqlEnum("type", ["observation", "conversation", "reflection", "plan"]).notNull(),
  content: text("content").notNull(),
  importance: int("importance").notNull().default(5),
  relatedEntities: json("relatedEntities"),
  gameTime: varchar("gameTime", { length: 32 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

// NPC 当前状态表
export const npcStates = mysqlTable("npc_states", {
  npcId: varchar("npcId", { length: 64 }).primaryKey(),
  currentAction: varchar("currentAction", { length: 256 }).notNull().default("idle"),
  currentLocation: varchar("currentLocation", { length: 128 }).notNull().default("home"),
  currentEmotion: varchar("currentEmotion", { length: 64 }).notNull().default("neutral"),
  currentThought: varchar("currentThought", { length: 512 }),
  tileX: int("tileX").notNull().default(0),
  tileY: int("tileY").notNull().default(0),
  gameTime: varchar("gameTime", { length: 32 }).notNull().default("06:00"),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

// 玩家与 NPC 的对话历史
export const conversationHistory = mysqlTable("conversation_history", {
  id: int("id").autoincrement().primaryKey(),
  npcId: varchar("npcId", { length: 64 }).notNull(),
  playerName: varchar("playerName", { length: 64 }).notNull(),
  role: mysqlEnum("role", ["player", "npc"]).notNull(),
  content: text("content").notNull(),
  gameTime: varchar("gameTime", { length: 32 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type NpcProfile = typeof npcProfiles.$inferSelect;
export type NpcMemory = typeof npcMemories.$inferSelect;
export type NpcState = typeof npcStates.$inferSelect;
export type ConversationRecord = typeof conversationHistory.$inferSelect;