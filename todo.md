# Pixel World - AI NPC 游戏 TODO

## 已完成功能

- [x] 像素风格游戏地图渲染（40x30 tiles）
- [x] 玩家移动系统（WASD/方向键，碰撞检测）
- [x] 6个 NPC 角色（村长、商人、小樱、卫兵、农民、法师）
- [x] 玩家自定义名字
- [x] 3档位存档/读档系统（localStorage，F5/F6快捷键）
- [x] 小地图显示
- [x] 移动端虚拟按键支持
- [x] 全栈架构升级（Express + tRPC + TiDB）
- [x] NPC AI 引擎后端（npcEngine.ts）
  - [x] 6个 NPC 性格档案（详细背景、目标、日常作息）
  - [x] 记忆系统（观察/对话/反思/计划四种类型）
  - [x] 每日计划 AI 生成（基于 Manus Forge API）
  - [x] 对话历史持久化
- [x] NPC tRPC 路由（npcRouter.ts）
  - [x] POST npc.init - 初始化 NPC 档案
  - [x] GET npc.getAllStates - 获取所有 NPC 状态
  - [x] GET npc.getInfo - 获取单个 NPC 信息
  - [x] GET npc.getDailyPlan - 获取今日计划
  - [x] POST npc.chat - AI 对话（核心功能）
  - [x] POST npc.updateAllByTime - 按游戏时间更新状态
  - [x] POST npc.observe - 记录观察
  - [x] GET npc.getMemories - 查看记忆（调试）
- [x] 数据库表创建（5张表）
- [x] 前端 AI 对话界面（PixelGame.tsx 重写）
  - [x] 游戏时钟（每秒=1游戏分钟，从06:00开始）
  - [x] AI 对话框（替换脚本对话）
  - [x] NPC 内心想法显示
  - [x] 消息历史滚动
  - [x] 打字中状态提示
- [x] 单元测试（15个测试全部通过）

## 待优化功能

- [ ] NPC 在地图上自主移动（根据每日计划改变位置）
- [ ] NPC 行动气泡（在游戏画面上显示当前行动）
- [ ] 玩家靠近时 NPC 主动打招呼
- [ ] NPC 反思系统（定期总结记忆生成高层洞察）
- [ ] 多玩家记忆区分（不同玩家名字的独立记忆）
