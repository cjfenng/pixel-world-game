// ============================================================
// 迷你游戏引擎 - 每个 NPC 拥有独特的小游戏
// ============================================================

export type MiniGameType = 'rps' | 'guess_number' | 'memory_cards' | 'haggle' | 'whack_pest' | 'quiz';

// NPC ID → 对应小游戏
export const NPC_GAME_MAP: Record<string, MiniGameType> = {
  guard: 'rps',           // 卫兵阿铁 - 石头剪刀布
  wizard: 'guess_number', // 神秘法师 - 猜数字
  sakura: 'memory_cards', // 小樱 - 记忆翻牌
  merchant: 'haggle',     // 胖胖商人 - 讨价还价
  farmer: 'whack_pest',   // 老农伯伯 - 打害虫
  village_chief: 'quiz',  // 村长爷爷 - 村庄问答
};

export const GAME_NAMES: Record<MiniGameType, string> = {
  rps: '石头剪刀布',
  guess_number: '猜数字',
  memory_cards: '记忆翻牌',
  haggle: '讨价还价',
  whack_pest: '打害虫',
  quiz: '村庄问答',
};

// ============================================================
// 1. 石头剪刀布 (Rock-Paper-Scissors) - 卫兵阿铁
// ============================================================
export type RPSChoice = 'rock' | 'paper' | 'scissors';
export type RPSResult = 'win' | 'lose' | 'draw';

export interface RPSState {
  type: 'rps';
  round: number;
  maxRounds: 3;
  playerScore: number;
  npcScore: number;
  playerChoice: RPSChoice | null;
  npcChoice: RPSChoice | null;
  roundResult: RPSResult | null;
  phase: 'choosing' | 'reveal' | 'finished';
  history: Array<{ player: RPSChoice; npc: RPSChoice; result: RPSResult }>;
}

export function createRPSGame(): RPSState {
  return {
    type: 'rps', round: 1, maxRounds: 3,
    playerScore: 0, npcScore: 0,
    playerChoice: null, npcChoice: null, roundResult: null,
    phase: 'choosing', history: [],
  };
}

const RPS_CHOICES: RPSChoice[] = ['rock', 'paper', 'scissors'];
const RPS_EMOJI: Record<RPSChoice, string> = { rock: '🪨', paper: '📄', scissors: '✂️' };
const RPS_NAME: Record<RPSChoice, string> = { rock: '石头', paper: '布', scissors: '剪刀' };

function rpsWinner(a: RPSChoice, b: RPSChoice): RPSResult {
  if (a === b) return 'draw';
  if ((a === 'rock' && b === 'scissors') || (a === 'scissors' && b === 'paper') || (a === 'paper' && b === 'rock')) return 'win';
  return 'lose';
}

export function rpsPlay(state: RPSState, playerChoice: RPSChoice): RPSState {
  const npcChoice = RPS_CHOICES[Math.floor(Math.random() * 3)];
  const result = rpsWinner(playerChoice, npcChoice);
  const newPlayerScore = state.playerScore + (result === 'win' ? 1 : 0);
  const newNpcScore = state.npcScore + (result === 'lose' ? 1 : 0);
  const newHistory = [...state.history, { player: playerChoice, npc: npcChoice, result }];
  const isFinished = state.round >= 3;
  return {
    ...state,
    playerChoice, npcChoice, roundResult: result,
    playerScore: newPlayerScore, npcScore: newNpcScore,
    history: newHistory,
    phase: isFinished ? 'finished' : 'reveal',
  };
}

export function rpsNextRound(state: RPSState): RPSState {
  return { ...state, round: state.round + 1, playerChoice: null, npcChoice: null, roundResult: null, phase: 'choosing' };
}

export { RPS_EMOJI, RPS_NAME };

// ============================================================
// 2. 猜数字 (Number Guessing) - 神秘法师
// ============================================================
export interface GuessNumberState {
  type: 'guess_number';
  target: number;
  min: number;
  max: number;
  guesses: Array<{ value: number; hint: string }>;
  maxGuesses: number;
  phase: 'playing' | 'won' | 'lost';
  currentInput: string;
}

export function createGuessNumberGame(): GuessNumberState {
  return {
    type: 'guess_number',
    target: Math.floor(Math.random() * 100) + 1,
    min: 1, max: 100,
    guesses: [], maxGuesses: 7,
    phase: 'playing', currentInput: '',
  };
}

const WIZARD_HINTS_HIGH = [
  '数字的灵魂在更低处游荡...',
  '你的数字太高了，降下来吧...',
  '魔力在较低的方向涌动...',
  '再往下探寻一些...',
];

const WIZARD_HINTS_LOW = [
  '数字的灵魂在更高处飘荡...',
  '你的数字太低了，升上去吧...',
  '魔力在较高的方向聚集...',
  '再往上寻觅一些...',
];

export function guessNumberPlay(state: GuessNumberState, guess: number): GuessNumberState {
  if (guess < 1 || guess > 100 || isNaN(guess)) return state;
  const hints = guess > state.target ? WIZARD_HINTS_HIGH : WIZARD_HINTS_LOW;
  const hint = guess === state.target ? '命中了！' : hints[Math.floor(Math.random() * hints.length)];
  const newGuesses = [...state.guesses, { value: guess, hint }];
  const newMin = guess < state.target ? Math.max(state.min, guess + 1) : state.min;
  const newMax = guess > state.target ? Math.min(state.max, guess - 1) : state.max;
  let phase: GuessNumberState['phase'] = 'playing';
  if (guess === state.target) phase = 'won';
  else if (newGuesses.length >= state.maxGuesses) phase = 'lost';
  return { ...state, guesses: newGuesses, min: newMin, max: newMax, phase, currentInput: '' };
}

// ============================================================
// 3. 记忆翻牌 (Memory Cards) - 小樱
// ============================================================
export interface MemoryCard {
  id: number;
  emoji: string;
  flipped: boolean;
  matched: boolean;
}

export interface MemoryCardsState {
  type: 'memory_cards';
  cards: MemoryCard[];
  flippedIds: number[];
  moves: number;
  maxMoves: 20;
  matchedPairs: number;
  totalPairs: number;
  phase: 'playing' | 'checking' | 'won' | 'lost';
}

const CARD_EMOJIS = ['🌸', '🌺', '🌻', '🌷', '🌼', '🍀', '🌿', '🍄'];

function shuffleArray<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function createMemoryCardsGame(): MemoryCardsState {
  const pairs = 6;
  const emojis = shuffleArray(CARD_EMOJIS).slice(0, pairs);
  const cards: MemoryCard[] = shuffleArray(
    emojis.flatMap((emoji, i) => [
      { id: i * 2, emoji, flipped: false, matched: false },
      { id: i * 2 + 1, emoji, flipped: false, matched: false },
    ])
  );
  return {
    type: 'memory_cards', cards, flippedIds: [],
    moves: 0, maxMoves: 20, matchedPairs: 0, totalPairs: pairs,
    phase: 'playing',
  };
}

export function memoryCardsFlip(state: MemoryCardsState, cardId: number): MemoryCardsState {
  const card = state.cards.find(c => c.id === cardId);
  if (!card || card.flipped || card.matched || state.phase !== 'playing') return state;
  if (state.flippedIds.length >= 2) return state;

  const newCards = state.cards.map(c => c.id === cardId ? { ...c, flipped: true } : c);
  const newFlipped = [...state.flippedIds, cardId];

  if (newFlipped.length === 2) {
    const [id1, id2] = newFlipped;
    const c1 = newCards.find(c => c.id === id1)!;
    const c2 = newCards.find(c => c.id === id2)!;
    const isMatch = c1.emoji === c2.emoji;
    const newMoves = state.moves + 1;

    if (isMatch) {
      const matchedCards = newCards.map(c =>
        c.id === id1 || c.id === id2 ? { ...c, matched: true } : c
      );
      const newMatchedPairs = state.matchedPairs + 1;
      const won = newMatchedPairs >= state.totalPairs;
      return {
        ...state, cards: matchedCards, flippedIds: [], moves: newMoves,
        matchedPairs: newMatchedPairs,
        phase: won ? 'won' : 'playing',
      };
    } else {
      // Return with checking phase - caller should setTimeout to flip back
      return { ...state, cards: newCards, flippedIds: newFlipped, moves: newMoves, phase: 'checking' };
    }
  }

  return { ...state, cards: newCards, flippedIds: newFlipped };
}

export function memoryCardsUnflip(state: MemoryCardsState): MemoryCardsState {
  const newCards = state.cards.map(c =>
    state.flippedIds.includes(c.id) && !c.matched ? { ...c, flipped: false } : c
  );
  const lost = state.moves >= state.maxMoves;
  return { ...state, cards: newCards, flippedIds: [], phase: lost ? 'lost' : 'playing' };
}

// ============================================================
// 4. 讨价还价 (Haggling) - 胖胖商人
// ============================================================
export interface HaggleItem {
  name: string;
  emoji: string;
  realValue: number;
  askPrice: number;
}

export interface HaggleState {
  type: 'haggle';
  item: HaggleItem;
  askPrice: number;
  playerOffer: number;
  npcPrice: number;
  round: number;
  maxRounds: 5;
  history: Array<{ who: 'player' | 'npc'; price: number; reaction: string }>;
  phase: 'offering' | 'npc_turn' | 'deal' | 'no_deal';
  currentInput: string;
  finalPrice: number;
}

const HAGGLE_ITEMS: HaggleItem[] = [
  { name: '勇者之剑', emoji: '⚔️', realValue: 50, askPrice: 120 },
  { name: '魔法水晶', emoji: '🔮', realValue: 80, askPrice: 200 },
  { name: '隐身斗篷', emoji: '🧥', realValue: 60, askPrice: 150 },
  { name: '力量护符', emoji: '💎', realValue: 40, askPrice: 100 },
  { name: '风之靴', emoji: '👢', realValue: 70, askPrice: 180 },
  { name: '龙鳞盾', emoji: '🛡️', realValue: 90, askPrice: 220 },
];

const MERCHANT_REACTIONS_HIGH = [
  '这价格...还算有诚意！让我考虑考虑...',
  '哎呀，你很大方嘛！不过我可以再优惠一点...',
  '好吧好吧，看你这么爽快...',
];
const MERCHANT_REACTIONS_LOW = [
  '这也太低了吧！你是来开玩笑的吗？',
  '这个价格我进价都不够啊！',
  '再这样我要哭了...稍微多给点吧！',
];
const MERCHANT_REACTIONS_MID = [
  '嗯...价格还可以商量...',
  '我们离成交不远了！',
  '差不多了差不多了...',
];

export function createHaggleGame(): HaggleState {
  const item = HAGGLE_ITEMS[Math.floor(Math.random() * HAGGLE_ITEMS.length)];
  return {
    type: 'haggle', item, askPrice: item.askPrice,
    playerOffer: 0, npcPrice: item.askPrice,
    round: 1, maxRounds: 5,
    history: [{ who: 'npc', price: item.askPrice, reaction: `这件${item.name}${item.emoji}，只要 ${item.askPrice} 金币！物超所值！` }],
    phase: 'offering', currentInput: '',
    finalPrice: 0,
  };
}

export function haggleOffer(state: HaggleState, offer: number): HaggleState {
  if (offer <= 0 || isNaN(offer)) return state;
  const ratio = offer / state.item.realValue;
  let reaction: string;
  if (ratio >= 1.2) reaction = MERCHANT_REACTIONS_HIGH[Math.floor(Math.random() * MERCHANT_REACTIONS_HIGH.length)];
  else if (ratio >= 0.7) reaction = MERCHANT_REACTIONS_MID[Math.floor(Math.random() * MERCHANT_REACTIONS_MID.length)];
  else reaction = MERCHANT_REACTIONS_LOW[Math.floor(Math.random() * MERCHANT_REACTIONS_LOW.length)];

  const newHistory = [...state.history, { who: 'player' as const, price: offer, reaction: `我出 ${offer} 金币！` }];

  // NPC counter-offer: move toward player but not below real value
  const gap = state.npcPrice - offer;
  const concession = gap * (0.3 + Math.random() * 0.2); // concede 30-50%
  let newNpcPrice = Math.round(state.npcPrice - concession);
  newNpcPrice = Math.max(newNpcPrice, state.item.realValue);

  // Check deal conditions
  if (offer >= newNpcPrice || Math.abs(offer - newNpcPrice) <= 5) {
    const finalPrice = Math.round((offer + newNpcPrice) / 2);
    return {
      ...state,
      playerOffer: offer, npcPrice: newNpcPrice, round: state.round + 1,
      history: [...newHistory, { who: 'npc', price: finalPrice, reaction: `成交！${finalPrice} 金币！你真会砍价！` }],
      phase: 'deal', finalPrice,
    };
  }

  if (state.round >= state.maxRounds) {
    return {
      ...state,
      playerOffer: offer, npcPrice: newNpcPrice, round: state.round + 1,
      history: [...newHistory, { who: 'npc', price: newNpcPrice, reaction: `算了算了，谈不拢...下次再来吧！` }],
      phase: 'no_deal', finalPrice: 0,
    };
  }

  return {
    ...state,
    playerOffer: offer, npcPrice: newNpcPrice, round: state.round + 1,
    history: [...newHistory, { who: 'npc', price: newNpcPrice, reaction: `${reaction} 我最低 ${newNpcPrice} 金币！` }],
    phase: 'offering', currentInput: '',
  };
}

// ============================================================
// 5. 打害虫 (Whack-a-Pest) - 老农伯伯
// ============================================================
export interface PestCell {
  type: 'empty' | 'crop' | 'pest';
  hit: boolean;
}

export interface WhackPestState {
  type: 'whack_pest';
  grid: PestCell[];
  cols: number;
  rows: number;
  score: number;
  misses: number;
  maxMisses: 3;
  pestsWhacked: number;
  totalPests: number;
  wave: number;
  phase: 'playing' | 'won' | 'lost' | 'waiting';
  timeLeft: number; // frames (60fps)
}

function generatePestGrid(): PestCell[] {
  const cells: PestCell[] = [];
  for (let i = 0; i < 20; i++) {
    const r = Math.random();
    if (r < 0.25) cells.push({ type: 'pest', hit: false });
    else if (r < 0.65) cells.push({ type: 'crop', hit: false });
    else cells.push({ type: 'empty', hit: false });
  }
  // Ensure at least 3 pests
  let pestCount = cells.filter(c => c.type === 'pest').length;
  while (pestCount < 3) {
    const emptyIdx = cells.findIndex(c => c.type === 'empty');
    if (emptyIdx >= 0) { cells[emptyIdx] = { type: 'pest', hit: false }; pestCount++; }
    else break;
  }
  return cells;
}

export function createWhackPestGame(): WhackPestState {
  const grid = generatePestGrid();
  return {
    type: 'whack_pest', grid, cols: 5, rows: 4,
    score: 0, misses: 0, maxMisses: 3,
    pestsWhacked: 0, totalPests: grid.filter(c => c.type === 'pest').length,
    wave: 1, phase: 'playing', timeLeft: 600, // 10 seconds per wave
  };
}

export function whackPestHit(state: WhackPestState, index: number): WhackPestState {
  if (state.phase !== 'playing') return state;
  const cell = state.grid[index];
  if (!cell || cell.hit) return state;

  const newGrid = [...state.grid];
  newGrid[index] = { ...cell, hit: true };

  if (cell.type === 'pest') {
    const newPestsWhacked = state.pestsWhacked + 1;
    const newScore = state.score + 10;
    const allPestsHit = newGrid.filter(c => c.type === 'pest' && !c.hit).length === 0;
    if (allPestsHit) {
      if (state.wave >= 3) {
        return { ...state, grid: newGrid, score: newScore + 20, pestsWhacked: newPestsWhacked, phase: 'won' };
      }
      return { ...state, grid: newGrid, score: newScore, pestsWhacked: newPestsWhacked, phase: 'waiting' };
    }
    return { ...state, grid: newGrid, score: newScore, pestsWhacked: newPestsWhacked };
  } else if (cell.type === 'crop') {
    const newMisses = state.misses + 1;
    if (newMisses >= state.maxMisses) {
      return { ...state, grid: newGrid, misses: newMisses, phase: 'lost' };
    }
    return { ...state, grid: newGrid, misses: newMisses, score: state.score - 5 };
  }
  return { ...state, grid: newGrid };
}

export function whackPestNextWave(state: WhackPestState): WhackPestState {
  const grid = generatePestGrid();
  return {
    ...state, grid, wave: state.wave + 1,
    totalPests: grid.filter(c => c.type === 'pest').length,
    pestsWhacked: 0, phase: 'playing', timeLeft: 600,
  };
}

export function whackPestTick(state: WhackPestState): WhackPestState {
  if (state.phase !== 'playing') return state;
  const newTime = state.timeLeft - 1;
  if (newTime <= 0) {
    return { ...state, timeLeft: 0, phase: 'lost' };
  }
  return { ...state, timeLeft: newTime };
}

// ============================================================
// 6. 村庄问答 (Village Quiz) - 村长爷爷
// ============================================================
export interface QuizQuestion {
  question: string;
  options: string[];
  answer: number; // index
}

export interface QuizState {
  type: 'quiz';
  questions: QuizQuestion[];
  currentQuestion: number;
  score: number;
  selectedAnswer: number | null;
  answered: boolean;
  phase: 'playing' | 'finished';
}

const QUIZ_POOL: QuizQuestion[] = [
  { question: '像素村一共有几位常住居民？', options: ['4位', '5位', '6位', '8位'], answer: 2 },
  { question: '村长爷爷年轻时的职业是什么？', options: ['农民', '商人', '冒险者', '法师'], answer: 2 },
  { question: '小樱最想收集的花是什么？', options: ['玫瑰', '星光花', '向日葵', '樱花'], answer: 1 },
  { question: '卫兵阿铁来村子前是做什么的？', options: ['铁匠', '猎人', '王国士兵', '渔夫'], answer: 2 },
  { question: '胖胖商人想进什么货来卖？', options: ['魔法书', '勇者套装', '宝石', '食物'], answer: 1 },
  { question: '神秘法师的年龄是多少？', options: ['100岁', '500岁', '999岁', '不详'], answer: 2 },
  { question: '老农伯伯最担心什么？', options: ['干旱', '虫害', '盗贼', '大风'], answer: 1 },
  { question: '村长爷爷当了多少年村长？', options: ['20年', '30年', '40年', '50年'], answer: 2 },
  { question: '小樱的年龄是多少？', options: ['14岁', '15岁', '16岁', '18岁'], answer: 2 },
  { question: '神秘法师在等待什么人？', options: ['国王', '勇者', '命中注定的旅人', '他的徒弟'], answer: 2 },
  { question: '老农伯伯几点起床下地？', options: ['4点', '5点', '6点', '7点'], answer: 1 },
  { question: '卫兵阿铁想训练什么？', options: ['骑兵队', '弓箭手', '民兵队', '侦察队'], answer: 2 },
];

export function createQuizGame(): QuizState {
  const questions = shuffleArray(QUIZ_POOL).slice(0, 5);
  return {
    type: 'quiz', questions, currentQuestion: 0,
    score: 0, selectedAnswer: null, answered: false, phase: 'playing',
  };
}

export function quizAnswer(state: QuizState, answerIndex: number): QuizState {
  if (state.answered || state.phase !== 'playing') return state;
  const correct = answerIndex === state.questions[state.currentQuestion].answer;
  return {
    ...state,
    selectedAnswer: answerIndex, answered: true,
    score: correct ? state.score + 1 : state.score,
  };
}

export function quizNext(state: QuizState): QuizState {
  const next = state.currentQuestion + 1;
  if (next >= state.questions.length) {
    return { ...state, phase: 'finished' };
  }
  return { ...state, currentQuestion: next, selectedAnswer: null, answered: false };
}

// ============================================================
// Union type for all game states
// ============================================================
export type MiniGameState = RPSState | GuessNumberState | MemoryCardsState | HaggleState | WhackPestState | QuizState;

export function createGame(type: MiniGameType): MiniGameState {
  switch (type) {
    case 'rps': return createRPSGame();
    case 'guess_number': return createGuessNumberGame();
    case 'memory_cards': return createMemoryCardsGame();
    case 'haggle': return createHaggleGame();
    case 'whack_pest': return createWhackPestGame();
    case 'quiz': return createQuizGame();
  }
}

export function getGameResultMessage(state: MiniGameState): string {
  switch (state.type) {
    case 'rps':
      if (state.playerScore > state.npcScore) return '你赢了！不错的身手！';
      if (state.playerScore < state.npcScore) return '我赢了！下次再来挑战吧！';
      return '平局！势均力敌啊！';
    case 'guess_number':
      return state.phase === 'won' ? '你猜到了！真是有天赋！' : `没猜到...答案是 ${state.target}`;
    case 'memory_cards':
      return state.phase === 'won' ? `太棒了！用了 ${state.moves} 步就全部翻开了！` : '次数用完了...再来一次吧！';
    case 'haggle':
      return state.phase === 'deal' ? `成交！${state.finalPrice} 金币！你真会砍价！` : '没谈拢，下次再来吧！';
    case 'whack_pest':
      return state.phase === 'won' ? `厉害！得了 ${state.score} 分！害虫都消灭了！` : `游戏结束，得了 ${state.score} 分`;
    case 'quiz':
      return `答对了 ${state.score}/${state.questions.length} 题！${state.score >= 4 ? '你对村子很了解嘛！' : state.score >= 2 ? '还不错！' : '要多了解村子哦！'}`;
  }
}

export function isGameWon(state: MiniGameState): boolean {
  switch (state.type) {
    case 'rps': return state.playerScore > state.npcScore;
    case 'guess_number': return state.phase === 'won';
    case 'memory_cards': return state.phase === 'won';
    case 'haggle': return state.phase === 'deal';
    case 'whack_pest': return state.phase === 'won';
    case 'quiz': return state.score >= 3;
  }
}
