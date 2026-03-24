// ============================================================
// 迷你游戏面板 - 像素风格 UI
// ============================================================
import { useState, useEffect, useCallback, useRef } from 'react';
import {
  MiniGameState, MiniGameType, GAME_NAMES, NPC_GAME_MAP,
  RPSState, RPS_EMOJI, RPS_NAME, RPSChoice, rpsPlay, rpsNextRound,
  GuessNumberState, guessNumberPlay,
  MemoryCardsState, memoryCardsFlip, memoryCardsUnflip,
  HaggleState, haggleOffer,
  WhackPestState, whackPestHit, whackPestNextWave, whackPestTick,
  QuizState, quizAnswer, quizNext,
  createGame, getGameResultMessage, isGameWon,
} from '@/lib/miniGames';

const PIXEL_FONT = '"Press Start 2P", monospace';

// Shared styles
const panelBg = 'rgba(10,10,26,0.97)';
const borderColor = '#7B2FBE';
const goldColor = '#FFD700';
const textColor = '#FFFDE7';
const dimColor = '#9C7EC8';
const successColor = '#7EC850';
const dangerColor = '#E53935';

interface MiniGamePanelProps {
  npcId: string;
  npcName: string;
  npcEmoji: string;
  onClose: () => void;
  onResult: (won: boolean, message: string) => void;
}

export default function MiniGamePanel({ npcId, npcName, npcEmoji, onClose, onResult }: MiniGamePanelProps) {
  const gameType = NPC_GAME_MAP[npcId] as MiniGameType | undefined;
  const [gameState, setGameState] = useState<MiniGameState | null>(null);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (gameType) {
      setGameState(createGame(gameType));
    }
  }, [gameType]);

  // Whack pest timer
  const pestPhase = gameState?.type === 'whack_pest' ? gameState.phase : null;
  const pestWave = gameState?.type === 'whack_pest' ? gameState.wave : null;
  useEffect(() => {
    if (gameState?.type === 'whack_pest' && gameState.phase === 'playing') {
      tickRef.current = setInterval(() => {
        setGameState(prev => prev?.type === 'whack_pest' ? whackPestTick(prev) : prev);
      }, 100); // tick 10 times per second
      return () => { if (tickRef.current) clearInterval(tickRef.current); };
    }
    return () => { if (tickRef.current) clearInterval(tickRef.current); };
  }, [gameState?.type, pestPhase, pestWave]);

  const handleFinish = useCallback(() => {
    if (gameState) {
      const won = isGameWon(gameState);
      const msg = getGameResultMessage(gameState);
      onResult(won, msg);
    }
    onClose();
  }, [gameState, onResult, onClose]);

  if (!gameType || !gameState) {
    return (
      <div style={{ ...fullOverlay, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ color: dimColor, fontSize: '9px', fontFamily: PIXEL_FONT }}>
          这个NPC没有可以玩的游戏
          <br /><br />
          <button onClick={onClose} style={btnStyle}>返回</button>
        </div>
      </div>
    );
  }

  return (
    <div style={fullOverlay}>
      {/* Header */}
      <div style={headerStyle}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '18px' }}>{npcEmoji}</span>
          <div>
            <div style={{ color: goldColor, fontSize: '9px' }}>{GAME_NAMES[gameType]}</div>
            <div style={{ color: dimColor, fontSize: '7px', marginTop: '2px' }}>和 {npcName} 对战</div>
          </div>
        </div>
        <button onClick={handleFinish} style={closeBtnStyle}>✕</button>
      </div>

      {/* Game Content */}
      <div style={{ flex: 1, overflow: 'auto', padding: '12px' }}>
        {gameState.type === 'rps' && <RPSGame state={gameState} onChange={setGameState} />}
        {gameState.type === 'guess_number' && <GuessNumberGame state={gameState} onChange={setGameState} />}
        {gameState.type === 'memory_cards' && <MemoryCardsGame state={gameState} onChange={setGameState} />}
        {gameState.type === 'haggle' && <HaggleGame state={gameState} onChange={setGameState} />}
        {gameState.type === 'whack_pest' && <WhackPestGame state={gameState} onChange={setGameState} />}
        {gameState.type === 'quiz' && <QuizGame state={gameState} onChange={setGameState} />}
      </div>

      {/* Footer with result */}
      {isGameFinished(gameState) && (
        <div style={footerStyle}>
          <div style={{ fontSize: '9px', color: isGameWon(gameState) ? successColor : dangerColor, marginBottom: '8px' }}>
            {isGameWon(gameState) ? '🎉 ' : '😅 '}{getGameResultMessage(gameState)}
          </div>
          <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
            <button onClick={() => setGameState(createGame(gameType))} style={btnStyle}>
              再来一局
            </button>
            <button onClick={handleFinish} style={{ ...btnStyle, background: '#4A235A' }}>
              返回对话
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function isGameFinished(state: MiniGameState): boolean {
  switch (state.type) {
    case 'rps': return state.phase === 'finished';
    case 'guess_number': return state.phase === 'won' || state.phase === 'lost';
    case 'memory_cards': return state.phase === 'won' || state.phase === 'lost';
    case 'haggle': return state.phase === 'deal' || state.phase === 'no_deal';
    case 'whack_pest': return state.phase === 'won' || state.phase === 'lost';
    case 'quiz': return state.phase === 'finished';
  }
}

// ============================================================
// 1. Rock-Paper-Scissors UI
// ============================================================
function RPSGame({ state, onChange }: { state: RPSState; onChange: (s: MiniGameState) => void }) {
  const choices: RPSChoice[] = ['rock', 'paper', 'scissors'];

  return (
    <div style={{ textAlign: 'center' }}>
      <div style={{ color: dimColor, fontSize: '8px', marginBottom: '12px' }}>
        第 {state.round}/3 回合 | 你 {state.playerScore} : {state.npcScore} 阿铁
      </div>

      {state.phase === 'choosing' && (
        <>
          <div style={{ color: textColor, fontSize: '8px', marginBottom: '16px' }}>选择你的出招！</div>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
            {choices.map(c => (
              <button key={c} onClick={() => onChange(rpsPlay(state, c))} style={gameBtnStyle}>
                <div style={{ fontSize: '28px' }}>{RPS_EMOJI[c]}</div>
                <div style={{ fontSize: '7px', marginTop: '4px', color: dimColor }}>{RPS_NAME[c]}</div>
              </button>
            ))}
          </div>
        </>
      )}

      {(state.phase === 'reveal' || state.phase === 'finished') && state.playerChoice && state.npcChoice && (
        <>
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '24px', margin: '16px 0' }}>
            <div>
              <div style={{ fontSize: '32px' }}>{RPS_EMOJI[state.playerChoice]}</div>
              <div style={{ fontSize: '7px', color: dimColor, marginTop: '4px' }}>你</div>
            </div>
            <div style={{ fontSize: '14px', color: goldColor }}>VS</div>
            <div>
              <div style={{ fontSize: '32px' }}>{RPS_EMOJI[state.npcChoice]}</div>
              <div style={{ fontSize: '7px', color: dimColor, marginTop: '4px' }}>阿铁</div>
            </div>
          </div>
          <div style={{
            fontSize: '10px', padding: '8px',
            color: state.roundResult === 'win' ? successColor : state.roundResult === 'lose' ? dangerColor : goldColor,
          }}>
            {state.roundResult === 'win' ? '你赢了这回合！' : state.roundResult === 'lose' ? '阿铁赢了这回合！' : '平局！'}
          </div>
          {state.phase === 'reveal' && (
            <button onClick={() => onChange(rpsNextRound(state))} style={{ ...btnStyle, marginTop: '12px' }}>
              下一回合
            </button>
          )}
        </>
      )}

      {/* History */}
      {state.history.length > 0 && (
        <div style={{ marginTop: '16px', borderTop: '1px solid #4A235A', paddingTop: '8px' }}>
          {state.history.map((h, i) => (
            <div key={i} style={{ fontSize: '7px', color: '#888', marginBottom: '2px' }}>
              第{i + 1}回合: {RPS_EMOJI[h.player]} vs {RPS_EMOJI[h.npc]} → {h.result === 'win' ? '✓' : h.result === 'lose' ? '✗' : '—'}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ============================================================
// 2. Guess Number UI
// ============================================================
function GuessNumberGame({ state, onChange }: { state: GuessNumberState; onChange: (s: MiniGameState) => void }) {
  const [input, setInput] = useState('');

  const handleGuess = () => {
    const num = parseInt(input);
    if (!isNaN(num)) {
      onChange(guessNumberPlay(state, num));
      setInput('');
    }
  };

  return (
    <div style={{ textAlign: 'center' }}>
      <div style={{ color: dimColor, fontSize: '8px', marginBottom: '8px' }}>
        法师心中想了一个 1-100 的数字...
      </div>
      <div style={{ color: textColor, fontSize: '7px', marginBottom: '4px' }}>
        范围: {state.min} ~ {state.max} | 剩余次数: {state.maxGuesses - state.guesses.length}
      </div>

      {/* Progress bar */}
      <div style={{ margin: '8px auto', width: '200px', height: '8px', background: '#1A1A2E', border: '1px solid #4A235A', position: 'relative' }}>
        <div style={{
          position: 'absolute', left: `${(state.min - 1)}%`, right: `${100 - state.max}%`,
          height: '100%', background: 'rgba(123,47,190,0.5)',
        }} />
        {state.guesses.map((g, i) => (
          <div key={i} style={{
            position: 'absolute', left: `${g.value - 1}%`, top: '-2px',
            width: '3px', height: '12px',
            background: g.value === state.target ? successColor : dangerColor,
          }} />
        ))}
      </div>

      {state.phase === 'playing' && (
        <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', marginTop: '12px' }}>
          <input
            type="number"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleGuess()}
            min={1} max={100}
            placeholder="输入数字"
            style={inputStyle}
          />
          <button onClick={handleGuess} style={btnStyle}>猜！</button>
        </div>
      )}

      {/* Guess history */}
      <div style={{ marginTop: '12px', maxHeight: '140px', overflow: 'auto' }}>
        {state.guesses.map((g, i) => (
          <div key={i} style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            padding: '4px 8px', marginBottom: '4px',
            background: g.value === state.target ? 'rgba(126,200,80,0.15)' : 'rgba(26,26,46,0.8)',
            border: `1px solid ${g.value === state.target ? successColor : '#4A235A'}`,
            fontSize: '7px',
          }}>
            <span style={{ color: goldColor }}>#{i + 1} 猜了 {g.value}</span>
            <span style={{ color: g.value === state.target ? successColor : dimColor, fontStyle: 'italic' }}>
              🔮 {g.hint}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================
// 3. Memory Cards UI
// ============================================================
function MemoryCardsGame({ state, onChange }: { state: MemoryCardsState; onChange: (s: MiniGameState) => void }) {
  const handleFlip = (id: number) => {
    if (state.phase === 'checking') return;
    onChange(memoryCardsFlip(state, id));
  };

  // When in checking phase, flip cards back after a short delay
  useEffect(() => {
    if (state.phase === 'checking') {
      const timer = setTimeout(() => {
        onChange(memoryCardsUnflip(state));
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [state.phase, state.moves]);

  return (
    <div style={{ textAlign: 'center' }}>
      <div style={{ color: dimColor, fontSize: '7px', marginBottom: '8px' }}>
        翻开两张相同的牌！ | 步数: {state.moves}/{state.maxMoves} | 配对: {state.matchedPairs}/{state.totalPairs}
      </div>

      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)',
        gap: '6px', maxWidth: '260px', margin: '0 auto',
      }}>
        {state.cards.map(card => (
          <button
            key={card.id}
            onClick={() => handleFlip(card.id)}
            disabled={card.flipped || card.matched || state.phase === 'checking'}
            style={{
              width: '56px', height: '56px',
              background: card.matched ? 'rgba(126,200,80,0.2)' :
                card.flipped ? 'rgba(123,47,190,0.3)' : 'rgba(26,26,46,0.9)',
              border: `2px solid ${card.matched ? successColor : card.flipped ? borderColor : '#4A235A'}`,
              fontSize: card.flipped || card.matched ? '22px' : '14px',
              cursor: card.flipped || card.matched ? 'default' : 'pointer',
              transition: 'all 0.2s',
              fontFamily: PIXEL_FONT,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >
            {card.flipped || card.matched ? card.emoji : '❓'}
          </button>
        ))}
      </div>
    </div>
  );
}

// ============================================================
// 4. Haggle UI
// ============================================================
function HaggleGame({ state, onChange }: { state: HaggleState; onChange: (s: MiniGameState) => void }) {
  const [input, setInput] = useState('');

  const handleOffer = () => {
    const num = parseInt(input);
    if (!isNaN(num) && num > 0) {
      onChange(haggleOffer(state, num));
      setInput('');
    }
  };

  return (
    <div>
      {/* Item display */}
      <div style={{
        textAlign: 'center', padding: '8px',
        background: 'rgba(26,26,46,0.8)', border: '1px solid #4A235A',
        marginBottom: '12px',
      }}>
        <div style={{ fontSize: '28px' }}>{state.item.emoji}</div>
        <div style={{ fontSize: '9px', color: goldColor, marginTop: '4px' }}>{state.item.name}</div>
        <div style={{ fontSize: '7px', color: dimColor, marginTop: '2px' }}>
          商人要价: <span style={{ color: dangerColor }}>{state.npcPrice} 金币</span>
        </div>
        <div style={{ fontSize: '7px', color: '#555', marginTop: '2px' }}>
          第 {state.round}/{state.maxRounds} 轮
        </div>
      </div>

      {/* Chat history */}
      <div style={{ maxHeight: '150px', overflow: 'auto', marginBottom: '8px' }}>
        {state.history.map((h, i) => (
          <div key={i} style={{
            display: 'flex',
            flexDirection: h.who === 'player' ? 'row-reverse' : 'row',
            gap: '6px', marginBottom: '6px', alignItems: 'flex-start',
          }}>
            <div style={{ fontSize: '14px' }}>{h.who === 'player' ? '🧑' : '🤑'}</div>
            <div style={{
              maxWidth: '70%', padding: '6px 10px',
              background: h.who === 'player' ? 'rgba(123,47,190,0.3)' : 'rgba(26,26,46,0.9)',
              border: `1px solid ${h.who === 'player' ? borderColor : '#4A235A'}`,
              fontSize: '8px', color: textColor, lineHeight: '1.6',
            }}>
              {h.reaction}
            </div>
          </div>
        ))}
      </div>

      {/* Offer input */}
      {state.phase === 'offering' && (
        <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
          <input
            type="number"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleOffer()}
            placeholder="你的出价"
            style={inputStyle}
          />
          <button onClick={handleOffer} style={btnStyle}>出价</button>
        </div>
      )}
    </div>
  );
}

// ============================================================
// 5. Whack-a-Pest UI
// ============================================================
function WhackPestGame({ state, onChange }: { state: WhackPestState; onChange: (s: MiniGameState) => void }) {
  const CELL_EMOJIS = { empty: '🟫', crop: '🌾', pest: '🐛' };
  const HIT_EMOJIS = { empty: '🟫', crop: '❌', pest: '💥' };

  return (
    <div style={{ textAlign: 'center' }}>
      <div style={{ color: dimColor, fontSize: '7px', marginBottom: '8px' }}>
        点击害虫🐛消灭它们！不要误伤庄稼🌾！
      </div>
      <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', marginBottom: '8px', fontSize: '7px' }}>
        <span style={{ color: goldColor }}>分数: {state.score}</span>
        <span style={{ color: dangerColor }}>失误: {state.misses}/{state.maxMisses}</span>
        <span style={{ color: dimColor }}>第 {state.wave}/3 波</span>
        <span style={{ color: state.timeLeft < 200 ? dangerColor : textColor }}>
          ⏱ {(state.timeLeft / 10).toFixed(0)}s
        </span>
      </div>

      <div style={{
        display: 'grid', gridTemplateColumns: `repeat(${state.cols}, 1fr)`,
        gap: '4px', maxWidth: '240px', margin: '0 auto',
      }}>
        {state.grid.map((cell, i) => (
          <button
            key={i}
            onClick={() => onChange(whackPestHit(state, i))}
            disabled={cell.hit || state.phase !== 'playing'}
            style={{
              width: '44px', height: '44px',
              background: cell.hit
                ? (cell.type === 'pest' ? 'rgba(126,200,80,0.2)' : cell.type === 'crop' ? 'rgba(229,57,53,0.2)' : 'rgba(26,26,46,0.5)')
                : 'rgba(26,26,46,0.9)',
              border: `2px solid ${cell.hit && cell.type === 'pest' ? successColor : cell.hit && cell.type === 'crop' ? dangerColor : '#4A235A'}`,
              fontSize: '20px',
              cursor: cell.hit ? 'default' : 'pointer',
              transition: 'all 0.15s',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >
            {cell.hit ? HIT_EMOJIS[cell.type] : (cell.type === 'empty' ? CELL_EMOJIS.empty : '🟫')}
          </button>
        ))}
      </div>

      {state.phase === 'waiting' && (
        <button onClick={() => onChange(whackPestNextWave(state))} style={{ ...btnStyle, marginTop: '12px' }}>
          🌊 下一波！
        </button>
      )}
    </div>
  );
}

// ============================================================
// 6. Quiz UI
// ============================================================
function QuizGame({ state, onChange }: { state: QuizState; onChange: (s: MiniGameState) => void }) {
  if (state.phase === 'finished') return null; // handled by footer

  const q = state.questions[state.currentQuestion];

  return (
    <div style={{ textAlign: 'center' }}>
      <div style={{ color: dimColor, fontSize: '7px', marginBottom: '12px' }}>
        问题 {state.currentQuestion + 1}/{state.questions.length} | 答对: {state.score}
      </div>

      <div style={{
        padding: '12px', background: 'rgba(26,26,46,0.8)',
        border: '1px solid #4A235A', marginBottom: '12px',
        fontSize: '9px', color: goldColor, lineHeight: '1.8',
      }}>
        📜 {q.question}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxWidth: '280px', margin: '0 auto' }}>
        {q.options.map((opt, i) => {
          const isSelected = state.selectedAnswer === i;
          const isCorrect = i === q.answer;
          const showResult = state.answered;
          let bg = 'rgba(26,26,46,0.9)';
          let border = '#4A235A';
          if (showResult && isCorrect) { bg = 'rgba(126,200,80,0.2)'; border = successColor; }
          else if (showResult && isSelected && !isCorrect) { bg = 'rgba(229,57,53,0.2)'; border = dangerColor; }
          else if (isSelected) { bg = 'rgba(123,47,190,0.3)'; border = borderColor; }

          return (
            <button
              key={i}
              onClick={() => !state.answered && onChange(quizAnswer(state, i))}
              disabled={state.answered}
              style={{
                padding: '8px 12px', background: bg,
                border: `2px solid ${border}`,
                color: textColor, fontSize: '8px', fontFamily: PIXEL_FONT,
                cursor: state.answered ? 'default' : 'pointer',
                textAlign: 'left',
                transition: 'all 0.2s',
              }}
            >
              {String.fromCharCode(65 + i)}. {opt}
              {showResult && isCorrect && ' ✓'}
              {showResult && isSelected && !isCorrect && ' ✗'}
            </button>
          );
        })}
      </div>

      {state.answered && (
        <button onClick={() => onChange(quizNext(state))} style={{ ...btnStyle, marginTop: '12px' }}>
          {state.currentQuestion + 1 < state.questions.length ? '下一题' : '查看结果'}
        </button>
      )}
    </div>
  );
}

// ============================================================
// Shared Styles
// ============================================================
const fullOverlay: React.CSSProperties = {
  position: 'absolute', inset: 0, background: panelBg,
  display: 'flex', flexDirection: 'column',
  fontFamily: PIXEL_FONT,
};

const headerStyle: React.CSSProperties = {
  background: 'linear-gradient(90deg, #1A1A2E 0%, #2A1A4E 100%)',
  borderBottom: `2px solid ${borderColor}`,
  padding: '10px 16px',
  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
};

const footerStyle: React.CSSProperties = {
  borderTop: `2px solid ${borderColor}`,
  padding: '12px', background: '#0A0A1A',
  textAlign: 'center', fontFamily: PIXEL_FONT,
};

const closeBtnStyle: React.CSSProperties = {
  background: 'transparent', border: '1px solid #555',
  color: '#888', padding: '3px 8px', fontSize: '8px',
  fontFamily: PIXEL_FONT, cursor: 'pointer',
};

const btnStyle: React.CSSProperties = {
  background: '#7B2FBE', border: '1px solid #4A235A',
  color: textColor, padding: '6px 14px', fontSize: '8px',
  fontFamily: PIXEL_FONT, cursor: 'pointer',
};

const gameBtnStyle: React.CSSProperties = {
  background: 'rgba(26,26,46,0.9)', border: '2px solid #4A235A',
  padding: '10px 14px', cursor: 'pointer',
  fontFamily: PIXEL_FONT,
  transition: 'all 0.2s',
};

const inputStyle: React.CSSProperties = {
  background: 'rgba(26,26,46,0.8)', border: '1px solid #4A235A',
  color: textColor, padding: '6px 10px', fontSize: '9px',
  fontFamily: PIXEL_FONT, outline: 'none', width: '100px',
};
