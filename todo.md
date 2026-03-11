# Pixel World - AI NPC 游戏 TODO

## 已完成功能

- [x] 像素风格游戏地图渲染（高质量，类斯坦福小镇风格）
- [x] 玩家移动系统（WASD/方向键，碰撞检测）
- [x] 6个 NPC 角色（村长、商人、小樱、卫兵、农民、法师）
- [x] 玩家自定义名字
- [x] 3档位存档/读档系统（localStorage，F5/F6快捷键）
- [x] 小地图显示
- [x] 移动端虚拟按键支持
- [x] 全栈架构升级（Express + tRPC + TiDB）

## Generative Agents AI 系统（参考 Stanford 论文）

- [x] NPC 档案系统（6个有详细背景故事的 NPC）
- [x] 记忆系统（观察/对话/反思/计划四种类型）
- [x] 每日计划 AI 生成（基于性格、记忆、目标）
- [x] 感知系统（Perceive）- NPC 感知周围环境和玩家
- [x] 记忆检索（Retrieve）- recency × importance × relevance 三维评分
- [x] 反思系统（Reflect）- 重要性累积超过阈值自动触发深度反思
- [x] 完整 Agent 循环（感知→计划→行动→反思）
- [x] 批量 Agent 循环（每游戏小时触发所有 NPC）
- [x] A* 寻路算法
- [x] NPC 自主移动（沿路径平滑移动到计划地点）
- [x] 头顶气泡显示当前行动（带淡出效果）
- [x] 地点名称→格子坐标映射（LOCATION_TO_TILE）
- [x] NPC 坐标与 mapData.ts 同步
- [x] AI 实时对话（调用 LLM，使用记忆检索上下文）
- [x] 对话历史持久化（数据库）
- [x] NPC 内心想法显示
- [x] 情绪状态显示

## 数据库

- [x] npcProfiles 表（NPC 档案）
- [x] npcMemories 表（记忆流）
- [x] npcStates 表（当前状态含坐标）
- [x] npcDailyPlans 表（每日计划）
- [x] conversationHistory 表（对话历史）

## 测试（30个测试全部通过）

- [x] NPC 档案数据测试
- [x] 地点坐标映射测试
- [x] 时间转换测试
- [x] 记忆评分系统测试（recency × importance × relevance）
- [x] A* 寻路核心逻辑测试

## 待优化功能

- [ ] NPC 间互动（NPC 之间相互感知和交流）
- [ ] 玩家声望系统（NPC 记住玩家的行为并影响对话）
- [ ] 游戏内事件系统（节日、天气等影响 NPC 行为）
- [ ] NPC 主动打招呼（玩家靠近时根据关系主动发起对话）
