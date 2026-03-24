/**
 * 股票交易引擎 - 支持 Agent MCP 调用
 *
 * 模拟像素村股票市场：每支股票对应村庄的一个产业
 * Agent 通过 tool_call 买卖股票，市场每游戏小时更新价格
 * 支持新闻事件影响股价，agent 需要分析信息做决策
 */

// ============================================================
// 基础类型
// ============================================================
export interface Stock {
  id: string;
  name: string;
  emoji: string;
  description: string;
  price: number;
  previousPrice: number;
  highToday: number;
  lowToday: number;
  volume: number;          // 今日成交量
  history: number[];       // 最近 50 个价格点
  volatility: number;      // 波动率 (0-1)
  trend: number;           // 趋势 (-1 到 1)
  sector: string;
}

export interface Portfolio {
  playerId: string;
  playerName: string;
  cash: number;
  holdings: Record<string, number>;  // stockId → 持有数量
  totalValue: number;
  trades: TradeRecord[];
  isAgent: boolean;
}

export interface TradeRecord {
  stockId: string;
  action: 'buy' | 'sell';
  quantity: number;
  price: number;
  total: number;
  gameTime: string;
  timestamp: number;
}

export interface NewsEvent {
  id: string;
  headline: string;
  content: string;
  affectedStocks: string[];
  impact: number;          // -0.3 到 0.3 价格影响
  timestamp: number;
  gameTime: string;
}

export interface MarketState {
  stocks: Stock[];
  news: NewsEvent[];
  gameTime: string;
  gameDay: number;
  marketOpen: boolean;
  tickCount: number;
}

// ============================================================
// 股票数据（像素村特色产业）
// ============================================================
const INITIAL_STOCKS: Omit<Stock, 'history' | 'previousPrice' | 'highToday' | 'lowToday' | 'volume'>[] = [
  {
    id: 'farm', name: '丰收农业', emoji: '🌾',
    description: '老农伯伯的农田产业，收入靠天气和季节',
    price: 50, volatility: 0.15, trend: 0.02, sector: '农业',
  },
  {
    id: 'trade', name: '商路贸易', emoji: '🏪',
    description: '胖胖商人的贸易公司，利润波动大但上限高',
    price: 80, volatility: 0.25, trend: 0.05, sector: '商业',
  },
  {
    id: 'guard', name: '铁壁安防', emoji: '🛡️',
    description: '卫兵阿铁的安保服务，稳定但增长慢',
    price: 35, volatility: 0.08, trend: 0.01, sector: '安防',
  },
  {
    id: 'flower', name: '樱之花坊', emoji: '🌸',
    description: '小樱的花草事业，受季节和流行影响大',
    price: 25, volatility: 0.3, trend: 0.03, sector: '文化',
  },
  {
    id: 'magic', name: '神秘魔法', emoji: '🔮',
    description: '法师的魔法研究所，高风险高回报',
    price: 120, volatility: 0.4, trend: 0.0, sector: '科技',
  },
  {
    id: 'village', name: '村庄发展', emoji: '🏘️',
    description: '村长管理的基建基金，稳定分红型',
    price: 60, volatility: 0.05, trend: 0.01, sector: '基建',
  },
];

// ============================================================
// 新闻模板
// ============================================================
const NEWS_TEMPLATES: Array<{ headline: string; content: string; stocks: string[]; impact: number }> = [
  { headline: '大丰收！今年庄稼产量创新高', content: '老农伯伯说今年风调雨顺，预计产量比去年增加30%。', stocks: ['farm'], impact: 0.15 },
  { headline: '虫害警报！田地发现大量害虫', content: '农田出现不明虫害，老农伯伯正在紧急处理。', stocks: ['farm'], impact: -0.2 },
  { headline: '商路畅通！新的贸易路线开辟', content: '胖胖商人成功开辟了通往远方城镇的新商路。', stocks: ['trade'], impact: 0.2 },
  { headline: '商品滞销，市场需求下降', content: '最近没什么旅客经过，商品卖不出去了。', stocks: ['trade'], impact: -0.15 },
  { headline: '村庄安全形势良好', content: '在卫兵阿铁的守护下，村子已经连续100天没有安全事故。', stocks: ['guard'], impact: 0.1 },
  { headline: '山贼出没！安防需求激增', content: '附近山头发现山贼踪迹，各家都在加强防护。', stocks: ['guard', 'trade'], impact: 0.12 },
  { headline: '星光花被发现！花卉市场沸腾', content: '小樱声称在月圆之夜发现了传说中的星光花！', stocks: ['flower'], impact: 0.25 },
  { headline: '花草研究取得突破', content: '小樱发现了一种新的花草配方，可以治疗普通感冒。', stocks: ['flower', 'village'], impact: 0.1 },
  { headline: '法师的实验再次失败', content: '神秘法师的最新魔法实验引发了一次小型爆炸，所幸无人受伤。', stocks: ['magic'], impact: -0.2 },
  { headline: '魔法突破！新的符文被解读', content: '法师成功解读了一块古老符文石，据说蕴含强大力量。', stocks: ['magic'], impact: 0.3 },
  { headline: '村庄基建计划启动', content: '村长爷爷宣布将修缮村口古井和道路，带动整体发展。', stocks: ['village', 'farm'], impact: 0.12 },
  { headline: '暴风雨来袭', content: '一场罕见的暴风雨袭击了像素村，多处设施受损。', stocks: ['farm', 'flower', 'village'], impact: -0.15 },
  { headline: '旅行商队到来！', content: '一支来自远方的商队到达像素村，带来了稀有物品。', stocks: ['trade', 'magic', 'flower'], impact: 0.1 },
  { headline: '村庄节日庆典', content: '像素村一年一度的丰收节即将举行，全村热闹非凡。', stocks: ['village', 'trade', 'flower', 'farm'], impact: 0.08 },
];

// ============================================================
// 市场实例（内存存储）
// ============================================================
let market: MarketState | null = null;
const portfolios = new Map<string, Portfolio>();

export function initMarket(): MarketState {
  const stocks: Stock[] = INITIAL_STOCKS.map(s => ({
    ...s,
    previousPrice: s.price,
    highToday: s.price,
    lowToday: s.price,
    volume: 0,
    history: Array(20).fill(s.price).map((p, i) =>
      Math.round((p + (Math.random() - 0.5) * p * s.volatility * 0.5) * 100) / 100
    ),
  }));

  market = {
    stocks,
    news: [],
    gameTime: '09:00',
    gameDay: 1,
    marketOpen: true,
    tickCount: 0,
  };
  return market;
}

export function getMarket(): MarketState {
  if (!market) return initMarket();
  return market;
}

// ============================================================
// 注册投资者
// ============================================================
export function registerInvestor(playerId: string, playerName: string, initialCash: number = 10000, isAgent: boolean = true): Portfolio {
  const existing = portfolios.get(playerId);
  if (existing) return existing;

  const portfolio: Portfolio = {
    playerId,
    playerName,
    cash: initialCash,
    holdings: {},
    totalValue: initialCash,
    trades: [],
    isAgent,
  };
  portfolios.set(playerId, portfolio);
  return portfolio;
}

export function getPortfolio(playerId: string): Portfolio | undefined {
  return portfolios.get(playerId);
}

export function getAllPortfolios(): Portfolio[] {
  return Array.from(portfolios.values());
}

// ============================================================
// 交易接口（MCP 核心）
// ============================================================
export interface TradeResult {
  success: boolean;
  error?: string;
  trade?: TradeRecord;
  portfolio?: Portfolio;
}

export function buyStock(playerId: string, stockId: string, quantity: number, gameTime: string = ''): TradeResult {
  if (!market) initMarket();
  const m = market!;
  const portfolio = portfolios.get(playerId);
  if (!portfolio) return { success: false, error: '未注册为投资者' };

  const stock = m.stocks.find(s => s.id === stockId);
  if (!stock) return { success: false, error: `股票 ${stockId} 不存在` };
  if (!m.marketOpen) return { success: false, error: '市场已关闭' };
  if (quantity <= 0) return { success: false, error: '数量必须大于0' };

  const total = stock.price * quantity;
  if (total > portfolio.cash) return { success: false, error: `现金不足，需要 ${total.toFixed(2)}，你只有 ${portfolio.cash.toFixed(2)}` };

  // 执行买入
  portfolio.cash -= total;
  portfolio.holdings[stockId] = (portfolio.holdings[stockId] || 0) + quantity;
  stock.volume += quantity;

  // 买入推高价格（微幅）
  const priceImpact = quantity * 0.001 * stock.price;
  stock.price = Math.round((stock.price + priceImpact) * 100) / 100;
  stock.highToday = Math.max(stock.highToday, stock.price);

  const trade: TradeRecord = {
    stockId, action: 'buy', quantity, price: stock.price, total, gameTime, timestamp: Date.now(),
  };
  portfolio.trades.push(trade);
  updatePortfolioValue(portfolio);

  return { success: true, trade, portfolio };
}

export function sellStock(playerId: string, stockId: string, quantity: number, gameTime: string = ''): TradeResult {
  if (!market) initMarket();
  const m = market!;
  const portfolio = portfolios.get(playerId);
  if (!portfolio) return { success: false, error: '未注册为投资者' };

  const stock = m.stocks.find(s => s.id === stockId);
  if (!stock) return { success: false, error: `股票 ${stockId} 不存在` };
  if (!m.marketOpen) return { success: false, error: '市场已关闭' };
  if (quantity <= 0) return { success: false, error: '数量必须大于0' };

  const held = portfolio.holdings[stockId] || 0;
  if (quantity > held) return { success: false, error: `持仓不足，你只有 ${held} 股` };

  const total = stock.price * quantity;

  // 执行卖出
  portfolio.cash += total;
  portfolio.holdings[stockId] = held - quantity;
  if (portfolio.holdings[stockId] === 0) delete portfolio.holdings[stockId];
  stock.volume += quantity;

  // 卖出压低价格
  const priceImpact = quantity * 0.001 * stock.price;
  stock.price = Math.max(1, Math.round((stock.price - priceImpact) * 100) / 100);
  stock.lowToday = Math.min(stock.lowToday, stock.price);

  const trade: TradeRecord = {
    stockId, action: 'sell', quantity, price: stock.price, total, gameTime, timestamp: Date.now(),
  };
  portfolio.trades.push(trade);
  updatePortfolioValue(portfolio);

  return { success: true, trade, portfolio };
}

function updatePortfolioValue(portfolio: Portfolio): void {
  const m = market!;
  let holdingsValue = 0;
  for (const [stockId, qty] of Object.entries(portfolio.holdings)) {
    const stock = m.stocks.find(s => s.id === stockId);
    if (stock) holdingsValue += stock.price * qty;
  }
  portfolio.totalValue = portfolio.cash + holdingsValue;
}

// ============================================================
// 市场价格模拟（每游戏小时调用一次）
// ============================================================
export function tickMarket(gameTime: string, gameDay: number): { news?: NewsEvent } {
  if (!market) initMarket();
  const m = market!;
  m.gameTime = gameTime;
  m.gameDay = gameDay;
  m.tickCount++;

  // 开盘/收盘
  const hour = parseInt(gameTime.split(':')[0]);
  m.marketOpen = hour >= 9 && hour < 17;

  // 更新每支股票价格
  for (const stock of m.stocks) {
    stock.previousPrice = stock.price;

    // 随机游走 + 趋势 + 波动率
    const randomWalk = (Math.random() - 0.5) * 2 * stock.volatility;
    const trendEffect = stock.trend * 0.3;
    const meanReversion = (INITIAL_STOCKS.find(s => s.id === stock.id)!.price - stock.price) * 0.002;
    const change = (randomWalk + trendEffect + meanReversion) * stock.price * 0.05;

    stock.price = Math.max(1, Math.round((stock.price + change) * 100) / 100);
    stock.history.push(stock.price);
    if (stock.history.length > 50) stock.history.shift();
    stock.highToday = Math.max(stock.highToday, stock.price);
    stock.lowToday = Math.min(stock.lowToday, stock.price);
  }

  // 新一天重置
  if (gameTime === '09:00') {
    for (const stock of m.stocks) {
      stock.highToday = stock.price;
      stock.lowToday = stock.price;
      stock.volume = 0;
    }
  }

  // 随机新闻（约每 3-5 小时一条）
  let newsEvent: NewsEvent | undefined;
  if (Math.random() < 0.25) {
    const template = NEWS_TEMPLATES[Math.floor(Math.random() * NEWS_TEMPLATES.length)];
    newsEvent = {
      id: `news_${Date.now()}`,
      headline: template.headline,
      content: template.content,
      affectedStocks: template.stocks,
      impact: template.impact,
      timestamp: Date.now(),
      gameTime,
    };
    m.news.push(newsEvent);
    if (m.news.length > 20) m.news.shift();

    // 应用新闻影响
    for (const stockId of template.stocks) {
      const stock = m.stocks.find(s => s.id === stockId);
      if (stock) {
        const impact = template.impact * (0.8 + Math.random() * 0.4);
        stock.price = Math.max(1, Math.round(stock.price * (1 + impact) * 100) / 100);
        stock.trend += impact * 0.1; // 影响趋势
        stock.trend = Math.max(-0.1, Math.min(0.1, stock.trend));
        stock.history.push(stock.price);
        if (stock.history.length > 50) stock.history.shift();
      }
    }
  }

  // 更新所有投资组合价值
  for (const portfolio of portfolios.values()) {
    updatePortfolioValue(portfolio);
  }

  return { news: newsEvent };
}

// ============================================================
// Agent 视角（MCP 信息接口）
// ============================================================
export function getMarketOverview(): string {
  const m = getMarket();
  const lines = ['【像素村股票市场】', `时间: ${m.gameTime} | 第${m.gameDay}天 | ${m.marketOpen ? '🟢 开盘中' : '🔴 已收盘'}`, ''];

  lines.push('股票名称       | 价格    | 涨跌    | 今日幅度      | 成交量');
  lines.push('─'.repeat(60));

  for (const s of m.stocks) {
    const change = s.price - s.previousPrice;
    const pct = s.previousPrice > 0 ? (change / s.previousPrice * 100).toFixed(1) : '0.0';
    const arrow = change >= 0 ? '↑' : '↓';
    lines.push(
      `${s.emoji} ${s.name.padEnd(8)} | ${s.price.toFixed(2).padStart(7)} | ${arrow}${Math.abs(change).toFixed(2).padStart(5)} (${pct}%) | ${s.lowToday.toFixed(2)}-${s.highToday.toFixed(2)} | ${s.volume}`
    );
  }

  if (m.news.length > 0) {
    lines.push('', '📰 最新新闻:');
    for (const n of m.news.slice(-3)) {
      lines.push(`  [${n.gameTime}] ${n.headline}`);
    }
  }

  return lines.join('\n');
}

export function getStockDetail(stockId: string): string {
  const m = getMarket();
  const stock = m.stocks.find(s => s.id === stockId);
  if (!stock) return `股票 ${stockId} 不存在`;

  const recent = stock.history.slice(-10);
  const trend = recent.length >= 2
    ? (recent[recent.length - 1] > recent[0] ? '📈 上涨趋势' : '📉 下跌趋势')
    : '→ 横盘';

  const relatedNews = m.news.filter(n => n.affectedStocks.includes(stockId)).slice(-3);

  return [
    `【${stock.emoji} ${stock.name}】${stock.description}`,
    `行业: ${stock.sector} | 波动率: ${(stock.volatility * 100).toFixed(0)}%`,
    `当前价格: ${stock.price.toFixed(2)} | 趋势: ${trend}`,
    `今日: ${stock.lowToday.toFixed(2)} - ${stock.highToday.toFixed(2)} | 成交量: ${stock.volume}`,
    `近期价格: ${recent.map(p => p.toFixed(1)).join(' → ')}`,
    relatedNews.length > 0 ? `相关新闻: ${relatedNews.map(n => n.headline).join('; ')}` : '',
  ].filter(Boolean).join('\n');
}

export function getPortfolioSummary(playerId: string): string {
  const portfolio = portfolios.get(playerId);
  if (!portfolio) return '未注册为投资者';
  const m = getMarket();

  const lines = [
    `【${portfolio.playerName}的投资组合】`,
    `现金: ${portfolio.cash.toFixed(2)} | 总资产: ${portfolio.totalValue.toFixed(2)}`,
    '',
  ];

  if (Object.keys(portfolio.holdings).length > 0) {
    lines.push('持仓:');
    for (const [stockId, qty] of Object.entries(portfolio.holdings)) {
      const stock = m.stocks.find(s => s.id === stockId);
      if (stock) {
        const value = stock.price * qty;
        lines.push(`  ${stock.emoji} ${stock.name}: ${qty}股 × ${stock.price.toFixed(2)} = ${value.toFixed(2)}`);
      }
    }
  } else {
    lines.push('暂无持仓');
  }

  const recentTrades = portfolio.trades.slice(-5);
  if (recentTrades.length > 0) {
    lines.push('', '最近交易:');
    for (const t of recentTrades) {
      lines.push(`  ${t.action === 'buy' ? '买入' : '卖出'} ${t.stockId} ${t.quantity}股 @ ${t.price.toFixed(2)}`);
    }
  }

  return lines.join('\n');
}

// ============================================================
// 排行榜
// ============================================================
export function getLeaderboard(): Array<{ playerId: string; playerName: string; totalValue: number; profit: number }> {
  const result = [];
  for (const p of portfolios.values()) {
    updatePortfolioValue(p);
    result.push({
      playerId: p.playerId,
      playerName: p.playerName,
      totalValue: p.totalValue,
      profit: p.totalValue - 10000, // 假设初始资金10000
    });
  }
  return result.sort((a, b) => b.totalValue - a.totalValue);
}
