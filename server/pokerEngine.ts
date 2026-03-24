/**
 * 德州扑克引擎 - 支持 Agent MCP 调用
 *
 * 游戏流程：创建牌桌 → Agent加入 → 发牌 → 下注轮(preflop/flop/turn/river) → 结算
 * 每个动作都是独立的 API 调用，Agent 通过 tool_call 来玩
 */

// ============================================================
// 基础类型
// ============================================================
export type Suit = 'hearts' | 'diamonds' | 'clubs' | 'spades';
export type Rank = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14;

export interface Card {
  suit: Suit;
  rank: Rank;
}

export type PokerAction = 'fold' | 'check' | 'call' | 'raise' | 'all_in';
export type BettingRound = 'preflop' | 'flop' | 'turn' | 'river' | 'showdown';
export type HandRank = 'high_card' | 'pair' | 'two_pair' | 'three_of_a_kind' | 'straight' | 'flush' | 'full_house' | 'four_of_a_kind' | 'straight_flush' | 'royal_flush';

export interface PlayerSeat {
  playerId: string;    // NPC ID 或 'player'
  playerName: string;
  chips: number;
  holeCards: Card[];   // 手牌（2张）
  currentBet: number;  // 当前轮下注额
  totalBet: number;    // 本手总下注
  folded: boolean;
  allIn: boolean;
  isAgent: boolean;    // 是否是 AI agent
  lastAction?: PokerAction;
}

export interface PokerTable {
  id: string;
  players: PlayerSeat[];
  communityCards: Card[];
  deck: Card[];
  pot: number;
  sidePots: Array<{ amount: number; eligiblePlayers: string[] }>;
  currentBet: number;       // 当前轮最高注
  minRaise: number;
  bigBlind: number;
  smallBlind: number;
  dealerIndex: number;
  currentPlayerIndex: number;
  round: BettingRound;
  handNumber: number;
  actionLog: Array<{ playerId: string; action: PokerAction; amount: number; round: BettingRound }>;
  phase: 'waiting' | 'playing' | 'finished';
  winnerId?: string;
  winnerHand?: string;
  lastUpdate: number;
}

// ============================================================
// 牌面工具
// ============================================================
const SUITS: Suit[] = ['hearts', 'diamonds', 'clubs', 'spades'];
const SUIT_SYMBOLS: Record<Suit, string> = { hearts: '♥', diamonds: '♦', clubs: '♣', spades: '♠' };
const RANK_NAMES: Record<number, string> = { 2:'2',3:'3',4:'4',5:'5',6:'6',7:'7',8:'8',9:'9',10:'10',11:'J',12:'Q',13:'K',14:'A' };

export function cardToString(card: Card): string {
  return `${RANK_NAMES[card.rank]}${SUIT_SYMBOLS[card.suit]}`;
}

function createDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (let rank = 2; rank <= 14; rank++) {
      deck.push({ suit, rank: rank as Rank });
    }
  }
  return shuffleDeck(deck);
}

function shuffleDeck(deck: Card[]): Card[] {
  const d = [...deck];
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]];
  }
  return d;
}

// ============================================================
// 牌桌管理（内存存储，支持多桌）
// ============================================================
const tables = new Map<string, PokerTable>();
let tableCounter = 0;

export function createTable(bigBlind: number = 20): PokerTable {
  const id = `table_${++tableCounter}_${Date.now()}`;
  const table: PokerTable = {
    id,
    players: [],
    communityCards: [],
    deck: [],
    pot: 0,
    sidePots: [],
    currentBet: 0,
    minRaise: bigBlind,
    bigBlind,
    smallBlind: bigBlind / 2,
    dealerIndex: 0,
    currentPlayerIndex: 0,
    round: 'preflop',
    handNumber: 0,
    actionLog: [],
    phase: 'waiting',
    lastUpdate: Date.now(),
  };
  tables.set(id, table);
  return table;
}

export function getTable(tableId: string): PokerTable | undefined {
  return tables.get(tableId);
}

export function getAllTables(): PokerTable[] {
  return Array.from(tables.values());
}

// ============================================================
// 玩家加入
// ============================================================
export function joinTable(tableId: string, playerId: string, playerName: string, buyIn: number, isAgent: boolean = true): { success: boolean; error?: string } {
  const table = tables.get(tableId);
  if (!table) return { success: false, error: '牌桌不存在' };
  if (table.phase === 'playing') return { success: false, error: '游戏进行中，无法加入' };
  if (table.players.length >= 6) return { success: false, error: '牌桌已满（最多6人）' };
  if (table.players.find(p => p.playerId === playerId)) return { success: false, error: '已在牌桌上' };
  if (buyIn < table.bigBlind * 10) return { success: false, error: `最低买入 ${table.bigBlind * 10} 筹码` };

  table.players.push({
    playerId,
    playerName,
    chips: buyIn,
    holeCards: [],
    currentBet: 0,
    totalBet: 0,
    folded: false,
    allIn: false,
    isAgent,
  });
  table.lastUpdate = Date.now();
  return { success: true };
}

// ============================================================
// 开始新一手
// ============================================================
export function startHand(tableId: string): { success: boolean; error?: string } {
  const table = tables.get(tableId);
  if (!table) return { success: false, error: '牌桌不存在' };
  if (table.players.length < 2) return { success: false, error: '至少需要2名玩家' };

  table.handNumber++;
  table.deck = createDeck();
  table.communityCards = [];
  table.pot = 0;
  table.sidePots = [];
  table.currentBet = 0;
  table.round = 'preflop';
  table.actionLog = [];
  table.phase = 'playing';
  table.winnerId = undefined;
  table.winnerHand = undefined;

  // 重置玩家状态
  for (const p of table.players) {
    p.holeCards = [];
    p.currentBet = 0;
    p.totalBet = 0;
    p.folded = false;
    p.allIn = false;
    p.lastAction = undefined;
  }

  // 移动庄位
  table.dealerIndex = table.handNumber % table.players.length;

  // 发手牌
  for (const p of table.players) {
    p.holeCards = [table.deck.pop()!, table.deck.pop()!];
  }

  // 小盲和大盲
  const sbIndex = (table.dealerIndex + 1) % table.players.length;
  const bbIndex = (table.dealerIndex + 2) % table.players.length;

  const sbPlayer = table.players[sbIndex];
  const sbAmount = Math.min(table.smallBlind, sbPlayer.chips);
  sbPlayer.chips -= sbAmount;
  sbPlayer.currentBet = sbAmount;
  sbPlayer.totalBet = sbAmount;
  if (sbPlayer.chips === 0) sbPlayer.allIn = true;

  const bbPlayer = table.players[bbIndex];
  const bbAmount = Math.min(table.bigBlind, bbPlayer.chips);
  bbPlayer.chips -= bbAmount;
  bbPlayer.currentBet = bbAmount;
  bbPlayer.totalBet = bbAmount;
  if (bbPlayer.chips === 0) bbPlayer.allIn = true;

  table.pot = sbAmount + bbAmount;
  table.currentBet = bbAmount;
  table.minRaise = table.bigBlind;

  // UTG 先行动（大盲后一位）
  table.currentPlayerIndex = (bbIndex + 1) % table.players.length;
  skipFoldedAndAllIn(table);

  table.lastUpdate = Date.now();
  return { success: true };
}

function skipFoldedAndAllIn(table: PokerTable): void {
  let attempts = 0;
  while (attempts < table.players.length) {
    const p = table.players[table.currentPlayerIndex];
    if (!p.folded && !p.allIn) return;
    table.currentPlayerIndex = (table.currentPlayerIndex + 1) % table.players.length;
    attempts++;
  }
}

// ============================================================
// 玩家行动（MCP 核心接口）
// ============================================================
export interface ActionResult {
  success: boolean;
  error?: string;
  tableState?: PublicTableState;
  handComplete?: boolean;
  winner?: { playerId: string; playerName: string; hand: string; pot: number };
}

export function playerAction(tableId: string, playerId: string, action: PokerAction, raiseAmount?: number): ActionResult {
  const table = tables.get(tableId);
  if (!table) return { success: false, error: '牌桌不存在' };
  if (table.phase !== 'playing') return { success: false, error: '游戏未开始' };

  const playerIndex = table.players.findIndex(p => p.playerId === playerId);
  if (playerIndex === -1) return { success: false, error: '你不在牌桌上' };
  if (playerIndex !== table.currentPlayerIndex) return { success: false, error: '还没轮到你行动' };

  const player = table.players[playerIndex];
  if (player.folded) return { success: false, error: '你已经弃牌了' };

  const callAmount = table.currentBet - player.currentBet;

  switch (action) {
    case 'fold':
      player.folded = true;
      player.lastAction = 'fold';
      break;

    case 'check':
      if (callAmount > 0) return { success: false, error: '需要跟注或弃牌，不能过牌' };
      player.lastAction = 'check';
      break;

    case 'call':
      if (callAmount <= 0) return { success: false, error: '无需跟注，可以过牌' };
      const actualCall = Math.min(callAmount, player.chips);
      player.chips -= actualCall;
      player.currentBet += actualCall;
      player.totalBet += actualCall;
      table.pot += actualCall;
      if (player.chips === 0) player.allIn = true;
      player.lastAction = 'call';
      break;

    case 'raise': {
      const raise = raiseAmount ?? table.minRaise;
      const totalNeeded = callAmount + raise;
      if (raise < table.minRaise && player.chips > totalNeeded) {
        return { success: false, error: `最小加注 ${table.minRaise}` };
      }
      const actualRaise = Math.min(totalNeeded, player.chips);
      player.chips -= actualRaise;
      player.currentBet += actualRaise;
      player.totalBet += actualRaise;
      table.pot += actualRaise;
      table.currentBet = player.currentBet;
      table.minRaise = Math.max(table.minRaise, actualRaise - callAmount);
      if (player.chips === 0) player.allIn = true;
      player.lastAction = 'raise';
      break;
    }

    case 'all_in': {
      const allInAmount = player.chips;
      player.chips = 0;
      player.currentBet += allInAmount;
      player.totalBet += allInAmount;
      table.pot += allInAmount;
      if (player.currentBet > table.currentBet) {
        table.currentBet = player.currentBet;
      }
      player.allIn = true;
      player.lastAction = 'all_in';
      break;
    }
  }

  table.actionLog.push({ playerId, action, amount: player.currentBet, round: table.round });
  table.lastUpdate = Date.now();

  // 检查是否只剩一人
  const activePlayers = table.players.filter(p => !p.folded);
  if (activePlayers.length === 1) {
    return finishHand(table, activePlayers[0].playerId, '其他人弃牌');
  }

  // 移动到下一个玩家
  table.currentPlayerIndex = (table.currentPlayerIndex + 1) % table.players.length;
  skipFoldedAndAllIn(table);

  // 检查本轮是否结束（所有人要么 fold、all_in、或 bet 一样多）
  if (isBettingRoundComplete(table)) {
    return advanceRound(table);
  }

  return { success: true, tableState: getPublicState(table) };
}

function isBettingRoundComplete(table: PokerTable): boolean {
  const active = table.players.filter(p => !p.folded && !p.allIn);
  if (active.length === 0) return true;
  return active.every(p => p.currentBet === table.currentBet && p.lastAction !== undefined);
}

function advanceRound(table: PokerTable): ActionResult {
  // 重置当前轮下注
  for (const p of table.players) {
    p.currentBet = 0;
    p.lastAction = undefined;
  }
  table.currentBet = 0;
  table.minRaise = table.bigBlind;

  const activePlayers = table.players.filter(p => !p.folded);
  const nonAllIn = activePlayers.filter(p => !p.allIn);

  switch (table.round) {
    case 'preflop':
      table.round = 'flop';
      table.deck.pop(); // burn
      table.communityCards.push(table.deck.pop()!, table.deck.pop()!, table.deck.pop()!);
      break;
    case 'flop':
      table.round = 'turn';
      table.deck.pop(); // burn
      table.communityCards.push(table.deck.pop()!);
      break;
    case 'turn':
      table.round = 'river';
      table.deck.pop(); // burn
      table.communityCards.push(table.deck.pop()!);
      break;
    case 'river':
      table.round = 'showdown';
      return resolveShowdown(table);
  }

  // 如果只有 all-in 的人，直接推进到摊牌
  if (nonAllIn.length <= 1 && activePlayers.length > 1) {
    // 快速翻牌到底
    while (table.communityCards.length < 5) {
      table.deck.pop(); // burn
      table.communityCards.push(table.deck.pop()!);
    }
    table.round = 'showdown';
    return resolveShowdown(table);
  }

  // 庄家后第一个人先行动
  table.currentPlayerIndex = (table.dealerIndex + 1) % table.players.length;
  skipFoldedAndAllIn(table);
  table.lastUpdate = Date.now();

  return { success: true, tableState: getPublicState(table) };
}

// ============================================================
// 手牌评估
// ============================================================
interface HandEvaluation {
  rank: HandRank;
  rankValue: number;   // 0-9
  kickers: number[];   // 用于同等牌型比大小
  description: string;
}

const HAND_RANK_VALUES: Record<HandRank, number> = {
  high_card: 0, pair: 1, two_pair: 2, three_of_a_kind: 3,
  straight: 4, flush: 5, full_house: 6, four_of_a_kind: 7,
  straight_flush: 8, royal_flush: 9,
};

const HAND_RANK_NAMES: Record<HandRank, string> = {
  high_card: '高牌', pair: '一对', two_pair: '两对', three_of_a_kind: '三条',
  straight: '顺子', flush: '同花', full_house: '葫芦', four_of_a_kind: '四条',
  straight_flush: '同花顺', royal_flush: '皇家同花顺',
};

function evaluateHand(holeCards: Card[], communityCards: Card[]): HandEvaluation {
  const allCards = [...holeCards, ...communityCards];
  const combos = getCombinations(allCards, 5);
  let best: HandEvaluation = { rank: 'high_card', rankValue: 0, kickers: [0], description: '高牌' };

  for (const combo of combos) {
    const eval_ = evaluate5Cards(combo);
    if (compareHands(eval_, best) > 0) best = eval_;
  }
  return best;
}

function getCombinations(arr: Card[], k: number): Card[][] {
  if (k === 0) return [[]];
  if (arr.length === 0) return [];
  const [first, ...rest] = arr;
  const withFirst = getCombinations(rest, k - 1).map(c => [first, ...c]);
  const withoutFirst = getCombinations(rest, k);
  return [...withFirst, ...withoutFirst];
}

function evaluate5Cards(cards: Card[]): HandEvaluation {
  const ranks = cards.map(c => c.rank).sort((a, b) => b - a);
  const suits = cards.map(c => c.suit);
  const isFlush = suits.every(s => s === suits[0]);
  const isStraight = checkStraight(ranks);
  const isLowStraight = ranks[0] === 14 && ranks[1] === 5 && ranks[2] === 4 && ranks[3] === 3 && ranks[4] === 2;

  // Count ranks
  const counts: Record<number, number> = {};
  for (const r of ranks) counts[r] = (counts[r] || 0) + 1;
  const countEntries = Object.entries(counts).map(([r, c]) => ({ rank: +r, count: c }))
    .sort((a, b) => b.count - a.count || b.rank - a.rank);

  if (isFlush && isStraight) {
    if (ranks[0] === 14 && ranks[1] === 13) {
      return { rank: 'royal_flush', rankValue: 9, kickers: [14], description: '皇家同花顺' };
    }
    return { rank: 'straight_flush', rankValue: 8, kickers: [isLowStraight ? 5 : ranks[0]], description: '同花顺' };
  }

  if (countEntries[0].count === 4) {
    return { rank: 'four_of_a_kind', rankValue: 7, kickers: [countEntries[0].rank, countEntries[1].rank], description: `四条${RANK_NAMES[countEntries[0].rank]}` };
  }

  if (countEntries[0].count === 3 && countEntries[1].count === 2) {
    return { rank: 'full_house', rankValue: 6, kickers: [countEntries[0].rank, countEntries[1].rank], description: `葫芦 ${RANK_NAMES[countEntries[0].rank]}满${RANK_NAMES[countEntries[1].rank]}` };
  }

  if (isFlush) {
    return { rank: 'flush', rankValue: 5, kickers: ranks, description: '同花' };
  }

  if (isStraight) {
    return { rank: 'straight', rankValue: 4, kickers: [isLowStraight ? 5 : ranks[0]], description: '顺子' };
  }

  if (countEntries[0].count === 3) {
    const kickers = countEntries.filter(e => e.count === 1).map(e => e.rank);
    return { rank: 'three_of_a_kind', rankValue: 3, kickers: [countEntries[0].rank, ...kickers], description: `三条${RANK_NAMES[countEntries[0].rank]}` };
  }

  if (countEntries[0].count === 2 && countEntries[1].count === 2) {
    const pairRanks = countEntries.filter(e => e.count === 2).map(e => e.rank).sort((a, b) => b - a);
    const kicker = countEntries.find(e => e.count === 1)!.rank;
    return { rank: 'two_pair', rankValue: 2, kickers: [...pairRanks, kicker], description: `两对` };
  }

  if (countEntries[0].count === 2) {
    const kickers = countEntries.filter(e => e.count === 1).map(e => e.rank).sort((a, b) => b - a);
    return { rank: 'pair', rankValue: 1, kickers: [countEntries[0].rank, ...kickers], description: `一对${RANK_NAMES[countEntries[0].rank]}` };
  }

  return { rank: 'high_card', rankValue: 0, kickers: ranks, description: `高牌${RANK_NAMES[ranks[0]]}` };
}

function checkStraight(sortedRanks: number[]): boolean {
  // Normal straight
  for (let i = 0; i < sortedRanks.length - 1; i++) {
    if (sortedRanks[i] - sortedRanks[i + 1] !== 1) {
      // Check A-2-3-4-5
      if (i === 0 && sortedRanks[0] === 14 && sortedRanks[1] === 5) continue;
      return false;
    }
  }
  return true;
}

function compareHands(a: HandEvaluation, b: HandEvaluation): number {
  if (a.rankValue !== b.rankValue) return a.rankValue - b.rankValue;
  for (let i = 0; i < Math.min(a.kickers.length, b.kickers.length); i++) {
    if (a.kickers[i] !== b.kickers[i]) return a.kickers[i] - b.kickers[i];
  }
  return 0;
}

// ============================================================
// 摊牌与结算
// ============================================================
function resolveShowdown(table: PokerTable): ActionResult {
  const activePlayers = table.players.filter(p => !p.folded);
  let bestEval: HandEvaluation | null = null;
  let winnerId = '';
  let winnerName = '';

  for (const p of activePlayers) {
    const eval_ = evaluateHand(p.holeCards, table.communityCards);
    if (!bestEval || compareHands(eval_, bestEval) > 0) {
      bestEval = eval_;
      winnerId = p.playerId;
      winnerName = p.playerName;
    }
  }

  return finishHand(table, winnerId, bestEval?.description ?? '赢了');
}

function finishHand(table: PokerTable, winnerId: string, handDesc: string): ActionResult {
  const winner = table.players.find(p => p.playerId === winnerId);
  if (winner) {
    winner.chips += table.pot;
  }
  table.winnerId = winnerId;
  table.winnerHand = handDesc;
  table.phase = 'finished';
  table.lastUpdate = Date.now();

  // 移除筹码为0的玩家
  // (keep them, but they'll need to rebuy)

  return {
    success: true,
    handComplete: true,
    winner: {
      playerId: winnerId,
      playerName: winner?.playerName ?? '未知',
      hand: handDesc,
      pot: table.pot,
    },
    tableState: getPublicState(table),
  };
}

// ============================================================
// 公开状态（隐藏其他人手牌）
// ============================================================
export interface PublicPlayerInfo {
  playerId: string;
  playerName: string;
  chips: number;
  currentBet: number;
  totalBet: number;
  folded: boolean;
  allIn: boolean;
  lastAction?: PokerAction;
  holeCards?: Card[];  // 只有自己能看到，或 showdown 时
}

export interface PublicTableState {
  tableId: string;
  phase: string;
  round: BettingRound;
  handNumber: number;
  pot: number;
  currentBet: number;
  minRaise: number;
  bigBlind: number;
  communityCards: Card[];
  communityCardsStr: string;
  players: PublicPlayerInfo[];
  currentPlayerId: string;
  dealerPlayerId: string;
  actionLog: PokerTable['actionLog'];
}

export function getPublicState(table: PokerTable, viewerId?: string): PublicTableState {
  const isShowdown = table.round === 'showdown' || table.phase === 'finished';
  return {
    tableId: table.id,
    phase: table.phase,
    round: table.round,
    handNumber: table.handNumber,
    pot: table.pot,
    currentBet: table.currentBet,
    minRaise: table.minRaise,
    bigBlind: table.bigBlind,
    communityCards: table.communityCards,
    communityCardsStr: table.communityCards.map(cardToString).join(' '),
    players: table.players.map(p => ({
      playerId: p.playerId,
      playerName: p.playerName,
      chips: p.chips,
      currentBet: p.currentBet,
      totalBet: p.totalBet,
      folded: p.folded,
      allIn: p.allIn,
      lastAction: p.lastAction,
      holeCards: (p.playerId === viewerId || isShowdown) ? p.holeCards : undefined,
    })),
    currentPlayerId: table.players[table.currentPlayerIndex]?.playerId ?? '',
    dealerPlayerId: table.players[table.dealerIndex]?.playerId ?? '',
    actionLog: table.actionLog.slice(-10),
  };
}

// Agent 可以看到自己手牌的视角
export function getAgentView(tableId: string, agentId: string): string {
  const table = tables.get(tableId);
  if (!table) return '牌桌不存在';
  const player = table.players.find(p => p.playerId === agentId);
  if (!player) return '你不在牌桌上';

  const hand = player.holeCards.map(cardToString).join(' ');
  const community = table.communityCards.map(cardToString).join(' ') || '(未翻牌)';
  const others = table.players
    .filter(p => p.playerId !== agentId && !p.folded)
    .map(p => `${p.playerName}: ${p.chips}筹码, 下注${p.currentBet}${p.allIn ? ' ALL-IN' : ''}`)
    .join('; ');

  const isMyTurn = table.players[table.currentPlayerIndex]?.playerId === agentId;
  const callAmount = table.currentBet - player.currentBet;

  return [
    `【德州扑克 - 第${table.handNumber}手】`,
    `阶段: ${table.round} | 底池: ${table.pot}`,
    `你的手牌: ${hand}`,
    `公共牌: ${community}`,
    `你的筹码: ${player.chips} | 当前下注: ${player.currentBet}`,
    `其他玩家: ${others || '无'}`,
    `当前最高注: ${table.currentBet} | 跟注需要: ${callAmount}`,
    isMyTurn ? '>>> 轮到你行动了！可选: fold / check / call / raise / all_in' : '等待其他玩家...',
  ].join('\n');
}
