import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { playCoin, playCorrect, playGameOver, playTap, playVictory, playWrong } from '../lib/sounds';

interface BonusFinishProps {
  onFinish: (score: number, won: boolean) => void;
}

// =========================================================================
// 1. BLACKJACK 21
// =========================================================================
type Card = { rank: string; suit: string; value: number };
const SUITS = ['♠', '♥', '♦', '♣'];
const RANKS: Array<{ r: string; v: number }> = [
  { r: 'A', v: 11 }, { r: '2', v: 2 }, { r: '3', v: 3 }, { r: '4', v: 4 }, { r: '5', v: 5 },
  { r: '6', v: 6 }, { r: '7', v: 7 }, { r: '8', v: 8 }, { r: '9', v: 9 }, { r: '10', v: 10 },
  { r: 'J', v: 10 }, { r: 'Q', v: 10 }, { r: 'K', v: 10 },
];

function makeDeck(): Card[] {
  const deck: Card[] = [];
  for (const s of SUITS) for (const { r, v } of RANKS) deck.push({ rank: r, suit: s, value: v });
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function handValue(cards: Card[]): number {
  let sum = cards.reduce((acc, c) => acc + c.value, 0);
  let aces = cards.filter((c) => c.rank === 'A').length;
  while (sum > 21 && aces > 0) {
    sum -= 10;
    aces -= 1;
  }
  return sum;
}

function PlayingCard({ card, hidden }: { card: Card; hidden?: boolean }) {
  const isRed = card.suit === '♥' || card.suit === '♦';
  if (hidden) {
    return (
      <div className="h-20 w-14 rounded-xl bg-gradient-to-br from-indigo-700 to-slate-900 border-2 border-white/60 shadow-sm flex items-center justify-center text-white text-lg">
        ✦
      </div>
    );
  }
  return (
    <div
      className={`h-20 w-14 rounded-xl bg-white border border-slate-300 shadow-sm p-1.5 flex flex-col justify-between font-bold ${
        isRed ? 'text-rose-600' : 'text-slate-900'
      }`}
    >
      <span className="text-xs leading-none">{card.rank}</span>
      <span className="text-xl text-center leading-none">{card.suit}</span>
      <span className="text-xs leading-none self-end rotate-180">{card.rank}</span>
    </div>
  );
}

export function ClassicBlackjack({ onFinish }: BonusFinishProps) {
  const [deck, setDeck] = useState<Card[]>(() => makeDeck());
  const [player, setPlayer] = useState<Card[]>([]);
  const [dealer, setDealer] = useState<Card[]>([]);
  const [chips, setChips] = useState(100);
  const [wins, setWins] = useState(0);
  const [phase, setPhase] = useState<'playing' | 'done'>('playing');
  const [msg, setMsg] = useState('Hit for another card or Stand to hold.');

  const deal = useCallback(() => {
    const d = makeDeck();
    const p = [d.pop()!, d.pop()!];
    const dl = [d.pop()!, d.pop()!];
    setDeck(d);
    setPlayer(p);
    setDealer(dl);
    setPhase('playing');
    if (handValue(p) === 21) {
      playVictory();
      setPhase('done');
      setChips((c) => c + 30);
      setWins((w) => w + 1);
      setMsg('Blackjack! Natural 21! (+30 chips)');
      onFinish(130, true);
    } else {
      setMsg('Hit for another card or Stand.');
    }
  }, [onFinish]);

  useEffect(() => {
    deal();
  }, [deal]);

  const hit = () => {
    if (phase !== 'playing') return;
    playTap();
    const d = [...deck];
    const next = [...player, d.pop()!];
    setDeck(d);
    setPlayer(next);
    if (handValue(next) > 21) {
      playGameOver();
      setPhase('done');
      setChips((c) => Math.max(0, c - 15));
      setMsg('Bust! Over 21 — Dealer wins this hand.');
      onFinish(Math.max(10, wins * 20), false);
    }
  };

  const stand = () => {
    if (phase !== 'playing') return;
    playTap();
    const d = [...deck];
    const dl = [...dealer];
    while (handValue(dl) < 17 && d.length > 0) dl.push(d.pop()!);
    setDeck(d);
    setDealer(dl);
    setPhase('done');
    const pv = handValue(player);
    const dv = handValue(dl);
    if (dv > 21 || pv > dv) {
      playVictory();
      setChips((c) => c + 20);
      setWins((w) => w + 1);
      setMsg(`You win! ${pv} vs Dealer ${dv} (+20 chips)`);
      onFinish(100 + wins * 20, true);
    } else if (pv === dv) {
      playCoin();
      setMsg(`Push! Tie at ${pv}. Chips returned.`);
      onFinish(50, true);
    } else {
      playWrong();
      setChips((c) => Math.max(0, c - 15));
      setMsg(`Dealer wins ${dv} vs your ${pv}.`);
      onFinish(Math.max(10, wins * 20), false);
    }
  };

  return (
    <div className="space-y-4 text-center">
      <div className="flex items-center justify-center gap-4 text-xs font-bold">
        <span className="px-3 py-1 rounded-lg bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300">
          Chips: {chips}
        </span>
        <span className="px-3 py-1 rounded-lg bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300">
          Wins: {wins}
        </span>
      </div>
      <div className="rounded-2xl bg-emerald-800 dark:bg-emerald-950 border-2 border-amber-400/50 p-4 space-y-5 text-white">
        <div>
          <p className="text-xs font-bold text-emerald-100 mb-2">
            Dealer {phase === 'done' ? `(${handValue(dealer)})` : ''}
          </p>
          <div className="flex justify-center gap-2 flex-wrap">
            {dealer.map((c, idx) => (
              <PlayingCard key={idx} card={c} hidden={phase === 'playing' && idx === 1} />
            ))}
          </div>
        </div>
        <p className="text-xs font-bold text-amber-200">{msg}</p>
        <div>
          <p className="text-xs font-bold text-emerald-100 mb-2">You ({handValue(player)})</p>
          <div className="flex justify-center gap-2 flex-wrap">
            {player.map((c, idx) => (
              <PlayingCard key={idx} card={c} />
            ))}
          </div>
        </div>
      </div>
      <div className="flex justify-center gap-3">
        {phase === 'playing' ? (
          <>
            <button type="button" onClick={hit} className="min-h-[42px] px-6 rounded-xl bg-indigo-600 text-white text-sm font-extrabold">
              Hit
            </button>
            <button type="button" onClick={stand} className="min-h-[42px] px-6 rounded-xl bg-amber-500 text-slate-950 text-sm font-extrabold">
              Stand
            </button>
          </>
        ) : (
          <button type="button" onClick={deal} className="min-h-[42px] px-6 rounded-xl bg-emerald-600 text-white text-sm font-extrabold inline-flex items-center gap-1.5">
            <RotateCcw className="h-4 w-4" /> Deal Again
          </button>
        )}
      </div>
    </div>
  );
}

// =========================================================================
// 2. PYRAMID 13 SOLITAIRE
// =========================================================================
type PyrCard = { id: number; rank: string; suit: string; val: number; cleared: boolean };

function buildPyramidDeck(): { pyramid: PyrCard[][]; stock: PyrCard[] } {
  const deck: PyrCard[] = [];
  let id = 1;
  for (const s of SUITS) {
    RANKS.forEach(({ r }, i) => deck.push({ id: id++, rank: r, suit: s, val: i + 1, cleared: false }));
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  const pyramid: PyrCard[][] = [];
  for (let row = 0; row < 5; row++) {
    pyramid.push(deck.splice(0, row + 1));
  }
  return { pyramid, stock: deck };
}

export function ClassicPyramid13({ onFinish }: BonusFinishProps) {
  const [state, setState] = useState(() => buildPyramidDeck());
  const [stockIdx, setStockIdx] = useState(0);
  const [sel, setSel] = useState<{ kind: 'pyr'; r: number; c: number } | { kind: 'stock' } | null>(null);
  const [clearedCount, setClearedCount] = useState(0);
  const [msg, setMsg] = useState('Pair uncovered cards that add to 13. Kings (13) clear solo!');

  const reset = () => {
    playTap();
    setState(buildPyramidDeck());
    setStockIdx(0);
    setSel(null);
    setClearedCount(0);
    setMsg('New Pyramid dealt! Match pairs summing to 13.');
  };

  const isFree = (r: number, c: number) => {
    if (r === state.pyramid.length - 1) return true;
    return state.pyramid[r + 1][c].cleared && state.pyramid[r + 1][c + 1].cleared;
  };

  const activeStockCard = state.stock[stockIdx];

  const getCard = (ref: { kind: 'pyr'; r: number; c: number } | { kind: 'stock' }): PyrCard | null => {
    if (ref.kind === 'stock') return activeStockCard && !activeStockCard.cleared ? activeStockCard : null;
    const card = state.pyramid[ref.r]?.[ref.c];
    return card && !card.cleared ? card : null;
  };

  const pick = (ref: { kind: 'pyr'; r: number; c: number } | { kind: 'stock' }) => {
    if (ref.kind === 'pyr' && !isFree(ref.r, ref.c)) {
      playWrong();
      setMsg('Uncover the two cards directly below first.');
      return;
    }
    const card = getCard(ref);
    if (!card) return;
    if (card.val === 13) {
      playCorrect();
      markCleared([ref]);
      setSel(null);
      setMsg('King (13) cleared solo!');
      return;
    }
    if (!sel) {
      playTap();
      setSel(ref);
      return;
    }
    if (sel.kind === ref.kind && (sel.kind === 'stock' || (ref.kind === 'pyr' && sel.r === ref.r && sel.c === ref.c))) {
      setSel(null);
      return;
    }
    const first = getCard(sel);
    if (first && first.val + card.val === 13) {
      playCorrect();
      markCleared([sel, ref]);
      setSel(null);
      setMsg(`Matched ${first.rank} + ${card.rank} = 13!`);
    } else {
      playWrong();
      setSel(ref);
      setMsg('Not 13 — try another pair.');
    }
  };

  const markCleared = (refs: Array<{ kind: 'pyr'; r: number; c: number } | { kind: 'stock' }>) => {
    const nextPyr = state.pyramid.map((row) => row.map((c) => ({ ...c })));
    const nextStock = state.stock.map((c) => ({ ...c }));
    let added = 0;
    for (const ref of refs) {
      if (ref.kind === 'pyr') {
        nextPyr[ref.r][ref.c].cleared = true;
        added += 1;
      } else if (nextStock[stockIdx]) {
        nextStock[stockIdx].cleared = true;
      }
    }
    setState({ pyramid: nextPyr, stock: nextStock });
    const total = clearedCount + added;
    setClearedCount(total);
    if (nextPyr.every((row) => row.every((c) => c.cleared))) {
      playVictory();
      setMsg('Pyramid cleared! You won!');
      onFinish(180, true);
    }
  };

  const drawNext = () => {
    playTap();
    setSel(null);
    let next = (stockIdx + 1) % state.stock.length;
    for (let i = 0; i < state.stock.length; i++) {
      if (!state.stock[next].cleared) break;
      next = (next + 1) % state.stock.length;
    }
    setStockIdx(next);
  };

  return (
    <div className="space-y-4 text-center">
      <p className="text-xs font-bold text-slate-700 dark:text-slate-200">{msg}</p>
      <div className="rounded-2xl bg-amber-50 dark:bg-slate-950 border border-amber-200 dark:border-slate-800 p-4 space-y-2">
        {state.pyramid.map((row, r) => (
          <div key={r} className="flex justify-center gap-1.5 sm:gap-2">
            {row.map((card, c) => {
              const free = isFree(r, c);
              const isSelected = sel?.kind === 'pyr' && sel.r === r && sel.c === c;
              const isRed = card.suit === '♥' || card.suit === '♦';
              if (card.cleared) return <div key={card.id} className="h-14 w-11 sm:h-16 sm:w-12 rounded-lg border border-dashed border-amber-300/60 dark:border-slate-700" />;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => pick({ kind: 'pyr', r, c })}
                  className={`h-14 w-11 sm:h-16 sm:w-12 rounded-lg border-2 font-bold text-xs flex flex-col items-center justify-center transition-colors ${
                    isSelected
                      ? 'bg-amber-200 border-indigo-600 text-slate-950 scale-105'
                      : free
                        ? `bg-white border-slate-300 hover:border-indigo-500 ${isRed ? 'text-rose-600' : 'text-slate-900'}`
                        : `bg-slate-200 dark:bg-slate-800 border-slate-300 dark:border-slate-700 opacity-70 ${isRed ? 'text-rose-500' : 'text-slate-600 dark:text-slate-300'}`
                  }`}
                >
                  <span>{card.rank}</span>
                  <span className="text-sm leading-none">{card.suit}</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <div className="flex items-center justify-center gap-4">
        <button type="button" onClick={drawNext} className="min-h-[44px] px-4 rounded-xl bg-indigo-600 text-white text-xs font-bold">
          Draw Stock
        </button>
        {activeStockCard && !activeStockCard.cleared && (
          <button
            type="button"
            onClick={() => pick({ kind: 'stock' })}
            className={`h-16 w-12 rounded-lg border-2 font-bold text-xs flex flex-col items-center justify-center ${
              sel?.kind === 'stock'
                ? 'bg-amber-200 border-indigo-600 text-slate-950'
                : `bg-white border-slate-300 ${activeStockCard.suit === '♥' || activeStockCard.suit === '♦' ? 'text-rose-600' : 'text-slate-900'}`
            }`}
          >
            <span>{activeStockCard.rank}</span>
            <span className="text-sm leading-none">{activeStockCard.suit}</span>
          </button>
        )}
        <button type="button" onClick={reset} className="min-h-[44px] px-3 rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-bold">
          New Deal
        </button>
      </div>
    </div>
  );
}

// =========================================================================
// 3. BLOCK FALL CLASSIC (TETRIS)
// =========================================================================
const TET_COLS = 10;
const TET_ROWS = 18;
const TET_SHAPES: Array<{ color: string; m: number[][] }> = [
  { color: '#06b6d4', m: [[1, 1, 1, 1]] },
  { color: '#eab308', m: [[1, 1], [1, 1]] },
  { color: '#a855f7', m: [[0, 1, 0], [1, 1, 1]] },
  { color: '#10b981', m: [[0, 1, 1], [1, 1, 0]] },
  { color: '#ef4444', m: [[1, 1, 0], [0, 1, 1]] },
  { color: '#3b82f6', m: [[1, 0, 0], [1, 1, 1]] },
  { color: '#f97316', m: [[0, 0, 1], [1, 1, 1]] },
];

export function ClassicTetris({ onFinish }: BonusFinishProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [lines, setLines] = useState(0);
  const [gameOver, setGameOver] = useState(false);

  const stateRef = useRef({
    grid: Array.from({ length: TET_ROWS }, () => Array<string | null>(TET_COLS).fill(null)),
    piece: { x: 3, y: 0, m: TET_SHAPES[2].m, color: TET_SHAPES[2].color },
    score: 0,
    lines: 0,
    over: false,
    dropTimer: 0,
  });

  const spawn = () => {
    const t = TET_SHAPES[Math.floor(Math.random() * TET_SHAPES.length)];
    return { x: Math.floor((TET_COLS - t.m[0].length) / 2), y: 0, m: t.m.map((r) => [...r]), color: t.color };
  };

  const collides = (grid: (string | null)[][], px: number, py: number, m: number[][]) => {
    for (let r = 0; r < m.length; r++) {
      for (let c = 0; c < m[r].length; c++) {
        if (!m[r][c]) continue;
        const nx = px + c;
        const ny = py + r;
        if (nx < 0 || nx >= TET_COLS || ny >= TET_ROWS) return true;
        if (ny >= 0 && grid[ny][nx]) return true;
      }
    }
    return false;
  };

  const move = useCallback((dx: number, dy: number) => {
    const s = stateRef.current;
    if (s.over) return false;
    if (!collides(s.grid, s.piece.x + dx, s.piece.y + dy, s.piece.m)) {
      s.piece.x += dx;
      s.piece.y += dy;
      return true;
    }
    return false;
  }, []);

  const rotate = useCallback(() => {
    const s = stateRef.current;
    if (s.over) return;
    const m = s.piece.m;
    const rotated = m[0].map((_, c) => m.map((row) => row[c]).reverse());
    if (!collides(s.grid, s.piece.x, s.piece.y, rotated)) {
      s.piece.m = rotated;
      playTap();
    } else if (!collides(s.grid, s.piece.x - 1, s.piece.y, rotated)) {
      s.piece.x -= 1;
      s.piece.m = rotated;
      playTap();
    } else if (!collides(s.grid, s.piece.x + 1, s.piece.y, rotated)) {
      s.piece.x += 1;
      s.piece.m = rotated;
      playTap();
    }
  }, []);

  const lockPiece = useCallback(() => {
    const s = stateRef.current;
    const { x, y, m, color } = s.piece;
    for (let r = 0; r < m.length; r++) {
      for (let c = 0; c < m[r].length; c++) {
        if (m[r][c] && y + r >= 0 && y + r < TET_ROWS) {
          s.grid[y + r][x + c] = color;
        }
      }
    }
    let cleared = 0;
    for (let r = TET_ROWS - 1; r >= 0; r--) {
      if (s.grid[r].every(Boolean)) {
        s.grid.splice(r, 1);
        s.grid.unshift(Array<string | null>(TET_COLS).fill(null));
        cleared += 1;
        r += 1;
      }
    }
    if (cleared > 0) {
      playCorrect();
      s.lines += cleared;
      s.score += cleared * cleared * 50;
      setLines(s.lines);
      setScore(s.score);
    }
    const next = spawn();
    if (collides(s.grid, next.x, next.y, next.m)) {
      s.over = true;
      setGameOver(true);
      playGameOver();
      onFinish(Math.max(15, s.score), s.lines >= 3);
    } else {
      s.piece = next;
    }
  }, [onFinish]);

  const hardDrop = useCallback(() => {
    while (move(0, 1)) {
      // drop
    }
    lockPiece();
  }, [move, lockPiece]);

  const restart = () => {
    stateRef.current = {
      grid: Array.from({ length: TET_ROWS }, () => Array<string | null>(TET_COLS).fill(null)),
      piece: spawn(),
      score: 0,
      lines: 0,
      over: false,
      dropTimer: 0,
    };
    setScore(0);
    setLines(0);
    setGameOver(false);
    playTap();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', ' '].includes(e.key)) e.preventDefault();
      if (e.key === 'ArrowLeft') move(-1, 0);
      else if (e.key === 'ArrowRight') move(1, 0);
      else if (e.key === 'ArrowDown') {
        if (!move(0, 1)) lockPiece();
      } else if (e.key === 'ArrowUp') rotate();
      else if (e.key === ' ') hardDrop();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [move, rotate, hardDrop, lockPiece]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const cell = 20;
    const render = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const s = stateRef.current;
      if (!s.over) {
        s.dropTimer += dt;
        const speed = Math.max(0.18, 0.58 - Math.floor(s.lines / 4) * 0.05);
        if (s.dropTimer >= speed) {
          s.dropTimer = 0;
          if (!move(0, 1)) lockPiece();
        }
      }
      const cv = canvasRef.current;
      if (cv) {
        const ctx = cv.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(0, 0, cv.width, cv.height);
          ctx.strokeStyle = 'rgba(148,163,184,0.12)';
          for (let r = 0; r <= TET_ROWS; r++) {
            ctx.beginPath();
            ctx.moveTo(0, r * cell);
            ctx.lineTo(TET_COLS * cell, r * cell);
            ctx.stroke();
          }
          for (let c = 0; c <= TET_COLS; c++) {
            ctx.beginPath();
            ctx.moveTo(c * cell, 0);
            ctx.lineTo(c * cell, TET_ROWS * cell);
            ctx.stroke();
          }
          s.grid.forEach((row, r) =>
            row.forEach((col, c) => {
              if (!col) return;
              ctx.fillStyle = col;
              ctx.fillRect(c * cell + 1, r * cell + 1, cell - 2, cell - 2);
            })
          );
          if (!s.over) {
            s.piece.m.forEach((row, r) =>
              row.forEach((v, c) => {
                if (!v) return;
                ctx.fillStyle = s.piece.color;
                ctx.fillRect((s.piece.x + c) * cell + 1, (s.piece.y + r) * cell + 1, cell - 2, cell - 2);
              })
            );
          }
        }
      }
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [move, lockPiece]);

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex items-center gap-4 text-xs font-bold">
        <span>Score: {score}</span>
        <span>Lines: {lines}</span>
        <button type="button" onClick={restart} className="px-3 py-1 rounded-lg bg-slate-200 dark:bg-slate-800">
          Restart
        </button>
      </div>
      <canvas ref={canvasRef} width={TET_COLS * 20} height={TET_ROWS * 20} className="rounded-xl border-2 border-indigo-500/50 shadow-md" />
      {gameOver && <p className="text-sm font-extrabold text-rose-600 dark:text-rose-400">Stack full! Final score: {score}</p>}
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => move(-1, 0)} className="h-10 w-12 rounded-xl bg-slate-200 dark:bg-slate-800 font-bold">◀</button>
        <button type="button" onClick={rotate} className="h-10 px-4 rounded-xl bg-indigo-600 text-white text-xs font-bold">Rotate</button>
        <button type="button" onClick={hardDrop} className="h-10 px-4 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold">Drop</button>
        <button type="button" onClick={() => move(1, 0)} className="h-10 w-12 rounded-xl bg-slate-200 dark:bg-slate-800 font-bold">▶</button>
      </div>
    </div>
  );
}

// =========================================================================
// 4. CHOMP MAZE (PAC-STYLE)
// =========================================================================
const MAZE_TEMPLATE = [
  '###########',
  '#.........#',
  '#.##.#.##.#',
  '#.........#',
  '#.#.###.#.#',
  '#....P....#',
  '#.#.###.#.#',
  '#..G...G..#',
  '###########',
];

export function ClassicPacman({ onFinish }: BonusFinishProps) {
  const [pellets, setPellets] = useState<Set<string>>(() => {
    const set = new Set<string>();
    MAZE_TEMPLATE.forEach((row, r) => [...row].forEach((ch, c) => ch === '.' && set.add(`${r},${c}`)));
    return set;
  });
  const [pac, setPac] = useState({ r: 5, c: 5 });
  const [ghosts, setGhosts] = useState([{ r: 7, c: 3 }, { r: 7, c: 7 }]);
  const [score, setScore] = useState(0);
  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing');

  const isWall = (r: number, c: number) => !MAZE_TEMPLATE[r] || MAZE_TEMPLATE[r][c] === '#';

  const reset = () => {
    const set = new Set<string>();
    MAZE_TEMPLATE.forEach((row, r) => [...row].forEach((ch, c) => ch === '.' && set.add(`${r},${c}`)));
    setPellets(set);
    setPac({ r: 5, c: 5 });
    setGhosts([{ r: 7, c: 3 }, { r: 7, c: 7 }]);
    setScore(0);
    setStatus('playing');
    playTap();
  };

  const step = useCallback((dr: number, dc: number) => {
    if (status !== 'playing') return;
    const nr = pac.r + dr;
    const nc = pac.c + dc;
    if (isWall(nr, nc)) return;
    playTap();
    setPac({ r: nr, c: nc });
    const key = `${nr},${nc}`;
    let newScore = score;
    let remaining = pellets.size;
    if (pellets.has(key)) {
      const next = new Set(pellets);
      next.delete(key);
      setPellets(next);
      remaining = next.size;
      newScore = score + 10;
      setScore(newScore);
      playCoin();
    }
    const movedGhosts = ghosts.map((g) => {
      const opts = [[-1, 0], [1, 0], [0, -1], [0, 1]].filter(([a, b]) => !isWall(g.r + a, g.c + b));
      opts.sort((a, b) => {
        const da = Math.abs(g.r + a[0] - nr) + Math.abs(g.c + a[1] - nc);
        const db = Math.abs(g.r + b[0] - nr) + Math.abs(g.c + b[1] - nc);
        return Math.random() < 0.3 ? Math.random() - 0.5 : da - db;
      });
      const pick = opts[0] ?? [0, 0];
      return { r: g.r + pick[0], c: g.c + pick[1] };
    });
    setGhosts(movedGhosts);

    if (movedGhosts.some((g) => g.r === nr && g.c === nc)) {
      playGameOver();
      setStatus('lost');
      onFinish(Math.max(15, newScore), false);
    } else if (remaining === 0) {
      playVictory();
      setStatus('won');
      onFinish(newScore + 100, true);
    }
  }, [ghosts, onFinish, pac, pellets, score, status]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp') { e.preventDefault(); step(-1, 0); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); step(1, 0); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); step(0, -1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); step(0, 1); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step]);

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex items-center gap-4 text-xs font-bold">
        <span>Score: {score}</span>
        <span>Pellets left: {pellets.size}</span>
        <button type="button" onClick={reset} className="px-3 py-1 rounded-lg bg-slate-200 dark:bg-slate-800">Restart</button>
      </div>
      <div className="rounded-2xl bg-slate-950 p-2 border-2 border-blue-500/70 inline-grid gap-0.5" style={{ gridTemplateColumns: `repeat(${MAZE_TEMPLATE[0].length}, 26px)` }}>
        {MAZE_TEMPLATE.flatMap((row, r) =>
          [...row].map((ch, c) => {
            const isPac = pac.r === r && pac.c === c;
            const hasGhost = ghosts.some((g) => g.r === r && g.c === c);
            const hasPellet = pellets.has(`${r},${c}`);
            return (
              <div
                key={`${r},${c}`}
                className={`h-[26px] w-[26px] rounded flex items-center justify-center text-sm ${
                  ch === '#' ? 'bg-blue-700' : 'bg-slate-950'
                }`}
              >
                {hasGhost ? '👻' : isPac ? '🟡' : hasPellet ? <span className="h-1.5 w-1.5 rounded-full bg-amber-300" /> : null}
              </div>
            );
          })
        )}
      </div>
      {status !== 'playing' && (
        <p className={`text-sm font-extrabold ${status === 'won' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
          {status === 'won' ? 'Maze cleared! You win!' : 'Caught by a ghost! Try again.'}
        </p>
      )}
      <div className="grid grid-cols-3 gap-1.5">
        <div />
        <button type="button" onClick={() => step(-1, 0)} className="h-10 w-12 rounded-xl bg-slate-200 dark:bg-slate-800 font-bold">▲</button>
        <div />
        <button type="button" onClick={() => step(0, -1)} className="h-10 w-12 rounded-xl bg-slate-200 dark:bg-slate-800 font-bold">◀</button>
        <button type="button" onClick={() => step(1, 0)} className="h-10 w-12 rounded-xl bg-slate-200 dark:bg-slate-800 font-bold">▼</button>
        <button type="button" onClick={() => step(0, 1)} className="h-10 w-12 rounded-xl bg-slate-200 dark:bg-slate-800 font-bold">▶</button>
      </div>
    </div>
  );
}

// =========================================================================
// 5. BUBBLE POP SHOOTER
// =========================================================================
const BUB_COLORS = ['#ef4444', '#06b6d4', '#10b981', '#eab308', '#a855f7'];

export function ClassicBubblePop({ onFinish }: BonusFinishProps) {
  const ROWS = 6;
  const COLS = 8;
  const makeGrid = () =>
    Array.from({ length: ROWS }, (_, r) =>
      Array.from({ length: COLS }, () => (r < 4 ? BUB_COLORS[Math.floor(Math.random() * BUB_COLORS.length)] : null))
    );

  const [grid, setGrid] = useState<(string | null)[][]>(makeGrid);
  const [nextColor, setNextColor] = useState(() => BUB_COLORS[Math.floor(Math.random() * BUB_COLORS.length)]);
  const [score, setScore] = useState(0);
  const [shots, setShots] = useState(14);
  const [msg, setMsg] = useState('Tap any column to launch a bubble and pop groups of 3+!');

  const fireCol = (col: number) => {
    if (shots <= 0) return;
    const g = grid.map((r) => [...r]);
    let landRow = -1;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (!g[r][col]) {
        landRow = r;
        break;
      }
    }
    if (landRow === -1) {
      playWrong();
      setMsg('That column is full — try another!');
      return;
    }
    g[landRow][col] = nextColor;
    // BFS same color cluster
    const visited = new Set<string>([`${landRow},${col}`]);
    const queue: [number, number][] = [[landRow, col]];
    while (queue.length > 0) {
      const [r, c] = queue.shift()!;
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const nr = r + dr;
        const nc = c + dc;
        const k = `${nr},${nc}`;
        if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && !visited.has(k) && g[nr][nc] === nextColor) {
          visited.add(k);
          queue.push([nr, nc]);
        }
      }
    }
    let nextScore = score;
    if (visited.size >= 3) {
      visited.forEach((k) => {
        const [r, c] = k.split(',').map(Number);
        g[r][c] = null;
      });
      nextScore = score + visited.size * 15;
      setScore(nextScore);
      playCorrect();
      setMsg(`POP! Cleared ${visited.size} bubbles!`);
    } else {
      playTap();
      setMsg('Match 3 touching bubbles of the same color to pop!');
    }
    setGrid(g);
    setNextColor(BUB_COLORS[Math.floor(Math.random() * BUB_COLORS.length)]);
    const rem = shots - 1;
    setShots(rem);
    const left = g.flat().filter(Boolean).length;
    if (left === 0 || rem === 0) {
      if (left === 0) playVictory();
      onFinish(nextScore + (left === 0 ? 120 : 0), left === 0 || nextScore >= 90);
    }
  };

  const reset = () => {
    setGrid(makeGrid());
    setScore(0);
    setShots(14);
    setMsg('New board ready — tap any column to shoot!');
    playTap();
  };

  return (
    <div className="space-y-3 text-center">
      <div className="flex items-center justify-center gap-4 text-xs font-bold">
        <span>Score: {score}</span>
        <span>Shots: {shots}</span>
        <span className="inline-flex items-center gap-1.5">
          Next: <span className="h-4 w-4 rounded-full border border-slate-400" style={{ background: nextColor }} />
        </span>
        <button type="button" onClick={reset} className="px-3 py-1 rounded-lg bg-slate-200 dark:bg-slate-800">Reset</button>
      </div>
      <p className="text-xs text-slate-600 dark:text-slate-300">{msg}</p>
      <div className="inline-grid gap-1.5 rounded-2xl bg-slate-900 p-3 border border-cyan-500/40" style={{ gridTemplateColumns: `repeat(${COLS}, 34px)` }}>
        {grid.flatMap((row, r) =>
          row.map((color, c) => (
            <button
              key={`${r},${c}`}
              type="button"
              onClick={() => fireCol(c)}
              className="h-[34px] w-[34px] rounded-full border border-white/10 bg-slate-800/80 flex items-center justify-center hover:bg-slate-700"
            >
              {color && <span className="h-7 w-7 rounded-full shadow-inner border border-white/40" style={{ background: color }} />}
            </button>
          ))
        )}
      </div>
    </div>
  );
}

// =========================================================================
// 6. TOWER OF HANOI
// =========================================================================
export function ClassicHanoi({ onFinish }: BonusFinishProps) {
  const [rods, setRods] = useState<number[][]>([[4, 3, 2, 1], [], []]);
  const [selectedRod, setSelectedRod] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [msg, setMsg] = useState('Move all 4 rings to Rod 3 (min 15 moves). Never put a big ring on a small one!');

  const colors = ['', 'bg-rose-500', 'bg-amber-500', 'bg-teal-500', 'bg-indigo-600'];

  const clickRod = (idx: number) => {
    if (selectedRod === null) {
      if (rods[idx].length === 0) return;
      playTap();
      setSelectedRod(idx);
      return;
    }
    if (selectedRod === idx) {
      setSelectedRod(null);
      return;
    }
    const from = rods[selectedRod];
    const to = rods[idx];
    const disk = from[from.length - 1];
    if (to.length > 0 && to[to.length - 1] < disk) {
      playWrong();
      setMsg('Cannot place a larger ring onto a smaller ring!');
      setSelectedRod(null);
      return;
    }
    const next = rods.map((r) => [...r]);
    next[idx].push(next[selectedRod].pop()!);
    setRods(next);
    setSelectedRod(null);
    const nextMoves = moves + 1;
    setMoves(nextMoves);
    playCorrect();
    if (next[2].length === 4) {
      playVictory();
      const score = Math.max(40, 200 - (nextMoves - 15) * 6);
      setMsg(`Solved in ${nextMoves} moves! Score ${score}!`);
      onFinish(score, true);
    } else {
      setMsg(`Moved ring ${disk} to Rod ${idx + 1}.`);
    }
  };

  const reset = () => {
    setRods([[4, 3, 2, 1], [], []]);
    setSelectedRod(null);
    setMoves(0);
    setMsg('Reset! Move all 4 rings to Rod 3.');
    playTap();
  };

  return (
    <div className="space-y-4 text-center">
      <div className="flex items-center justify-center gap-4 text-xs font-bold">
        <span>Moves: {moves} (Optimal: 15)</span>
        <button type="button" onClick={reset} className="px-3 py-1 rounded-lg bg-slate-200 dark:bg-slate-800">Reset</button>
      </div>
      <p className="text-xs font-medium text-slate-600 dark:text-slate-300">{msg}</p>
      <div className="grid grid-cols-3 gap-3 max-w-md mx-auto">
        {rods.map((rod, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => clickRod(idx)}
            className={`relative h-44 rounded-2xl border-2 p-2 flex flex-col-reverse items-center transition-colors ${
              selectedRod === idx
                ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50'
                : 'border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-950'
            }`}
          >
            <div className="absolute bottom-2 top-6 w-2 rounded-full bg-slate-400 dark:bg-slate-600 pointer-events-none" />
            <div className="relative z-10 w-full flex flex-col-reverse items-center gap-1 pb-1">
              {rod.map((disk) => (
                <div
                  key={disk}
                  className={`h-6 rounded-lg ${colors[disk]} border border-white/50 shadow-xs`}
                  style={{ width: `${32 + disk * 16}%` }}
                />
              ))}
            </div>
            <span className="absolute top-1.5 text-[10px] font-bold text-slate-500 dark:text-slate-400">
              Rod {idx + 1}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

// =========================================================================
// 7. MASTERMIND CODEBREAKER
// =========================================================================
const MM_COLORS = ['#ef4444', '#3b82f6', '#10b981', '#eab308', '#a855f7', '#f97316'];

export function ClassicMastermind({ onFinish }: BonusFinishProps) {
  const [secret, setSecret] = useState<number[]>(() =>
    Array.from({ length: 4 }, () => Math.floor(Math.random() * MM_COLORS.length))
  );
  const [guess, setGuess] = useState<number[]>([0, 1, 2, 3]);
  const [history, setHistory] = useState<Array<{ g: number[]; exact: number; near: number }>>([]);
  const [done, setDone] = useState(false);

  const submit = () => {
    if (done) return;
    let exact = 0;
    const sCount = Array(MM_COLORS.length).fill(0);
    const gCount = Array(MM_COLORS.length).fill(0);
    for (let i = 0; i < 4; i++) {
      if (guess[i] === secret[i]) exact += 1;
      else {
        sCount[secret[i]] += 1;
        gCount[guess[i]] += 1;
      }
    }
    const near = sCount.reduce((acc, v, idx) => acc + Math.min(v, gCount[idx]), 0);
    const next = [...history, { g: [...guess], exact, near }];
    setHistory(next);
    if (exact === 4) {
      playVictory();
      setDone(true);
      onFinish(Math.max(50, 220 - next.length * 20), true);
    } else if (next.length >= 8) {
      playGameOver();
      setDone(true);
      onFinish(20, false);
    } else {
      playTap();
    }
  };

  const reset = () => {
    setSecret(Array.from({ length: 4 }, () => Math.floor(Math.random() * MM_COLORS.length)));
    setGuess([0, 1, 2, 3]);
    setHistory([]);
    setDone(false);
    playTap();
  };

  return (
    <div className="space-y-4 max-w-md mx-auto text-center">
      <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
        Tap pegs to cycle colors. Black = exact match, White = right color wrong spot.
      </p>
      <div className="space-y-1.5">
        {history.map((row, idx) => (
          <div key={idx} className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <span className="text-[11px] font-mono text-slate-500">#{idx + 1}</span>
            <div className="flex gap-2">
              {row.g.map((c, i) => (
                <span key={i} className="h-6 w-6 rounded-full border border-slate-400" style={{ background: MM_COLORS[c] }} />
              ))}
            </div>
            <div className="text-[11px] font-bold">
              <span className="text-emerald-700 dark:text-emerald-400">●{row.exact}</span>{' '}
              <span className="text-amber-700 dark:text-amber-400">○{row.near}</span>
            </div>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-center gap-3">
        {guess.map((c, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => setGuess((prev) => prev.map((v, i) => (i === idx ? (v + 1) % MM_COLORS.length : v)))}
            className="h-10 w-10 rounded-full border-2 border-slate-800 dark:border-white shadow-sm"
            style={{ background: MM_COLORS[c] }}
            aria-label={`Peg ${idx + 1}`}
          />
        ))}
      </div>
      <div className="flex justify-center gap-2">
        {!done ? (
          <button type="button" onClick={submit} className="min-h-[40px] px-5 rounded-xl bg-indigo-600 text-white text-xs font-bold">
            Check Guess ({8 - history.length} left)
          </button>
        ) : (
          <button type="button" onClick={reset} className="min-h-[40px] px-5 rounded-xl bg-emerald-600 text-white text-xs font-bold">
            Play Again
          </button>
        )}
      </div>
      {done && (
        <div className="flex items-center justify-center gap-2 text-xs font-bold">
          <span>Secret:</span>
          {secret.map((c, i) => (
            <span key={i} className="h-5 w-5 rounded-full border border-slate-400" style={{ background: MM_COLORS[c] }} />
          ))}
        </div>
      )}
    </div>
  );
}

// =========================================================================
// 8. NONOGRAM PICROSS (5x5)
// =========================================================================
const NONO_PUZZLES: Array<{ name: string; grid: number[][] }> = [
  {
    name: 'Heart',
    grid: [
      [0, 1, 0, 1, 0],
      [1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1],
      [0, 1, 1, 1, 0],
      [0, 0, 1, 0, 0],
    ],
  },
  {
    name: 'Rocket',
    grid: [
      [0, 0, 1, 0, 0],
      [0, 1, 1, 1, 0],
      [0, 1, 0, 1, 0],
      [1, 1, 1, 1, 1],
      [0, 1, 0, 1, 0],
    ],
  },
  {
    name: 'Smile',
    grid: [
      [0, 1, 0, 1, 0],
      [0, 1, 0, 1, 0],
      [0, 0, 0, 0, 0],
      [1, 0, 0, 0, 1],
      [0, 1, 1, 1, 0],
    ],
  },
];

function lineClues(arr: number[]): string {
  const runs: number[] = [];
  let run = 0;
  for (const v of arr) {
    if (v) run += 1;
    else if (run > 0) { runs.push(run); run = 0; }
  }
  if (run > 0) runs.push(run);
  return runs.length ? runs.join(' ') : '0';
}

export function ClassicNonogram({ onFinish }: BonusFinishProps) {
  const [pIdx, setPIdx] = useState(0);
  const puzzle = NONO_PUZZLES[pIdx];
  const [board, setBoard] = useState<number[][]>(() => Array.from({ length: 5 }, () => Array(5).fill(0)));
  const [solved, setSolved] = useState(false);

  const rowClues = useMemo(() => puzzle.grid.map(lineClues), [puzzle]);
  const colClues = useMemo(
    () => [0, 1, 2, 3, 4].map((c) => lineClues(puzzle.grid.map((row) => row[c]))),
    [puzzle]
  );

  const toggle = (r: number, c: number) => {
    if (solved) return;
    playTap();
    const next = board.map((row) => [...row]);
    next[r][c] = next[r][c] ? 0 : 1;
    setBoard(next);
    const match = next.every((row, ri) => row.every((v, ci) => v === puzzle.grid[ri][ci]));
    if (match) {
      playVictory();
      setSolved(true);
      onFinish(150, true);
    }
  };

  const nextPuzzle = () => {
    setPIdx((p) => (p + 1) % NONO_PUZZLES.length);
    setBoard(Array.from({ length: 5 }, () => Array(5).fill(0)));
    setSolved(false);
    playTap();
  };

  return (
    <div className="space-y-4 text-center">
      <div className="flex items-center justify-center gap-3 text-xs font-bold">
        <span>Puzzle: {solved ? puzzle.name : 'Hidden Picture'}</span>
        <button type="button" onClick={nextPuzzle} className="px-3 py-1 rounded-lg bg-slate-200 dark:bg-slate-800">
          Next Pattern
        </button>
      </div>
      <div className="inline-grid grid-cols-[44px_repeat(5,42px)] gap-1 items-center">
        <div />
        {colClues.map((cl, i) => (
          <div key={i} className="text-[11px] font-mono font-bold text-indigo-700 dark:text-cyan-300 leading-tight">
            {cl.split(' ').map((n, k) => <div key={k}>{n}</div>)}
          </div>
        ))}
        {board.map((row, r) => (
          <React.Fragment key={r}>
            <div className="text-[11px] font-mono font-bold text-indigo-700 dark:text-cyan-300 text-right pr-1.5">
              {rowClues[r]}
            </div>
            {row.map((val, c) => (
              <button
                key={c}
                type="button"
                onClick={() => toggle(r, c)}
                className={`h-[42px] w-[42px] rounded-lg border-2 transition-colors ${
                  val
                    ? 'bg-emerald-600 border-emerald-700 dark:bg-cyan-400 dark:border-cyan-300'
                    : 'bg-white dark:bg-slate-950 border-slate-300 dark:border-slate-700 hover:border-indigo-400'
                }`}
              />
            ))}
          </React.Fragment>
        ))}
      </div>
      {solved && <p className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400">Solved! You revealed the {puzzle.name}!</p>}
    </div>
  );
}
