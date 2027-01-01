import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Crown,
  Flag,
  RotateCcw,
  Sparkles,
  Swords,
  Trophy,
  UserPlus,
  Users,
} from 'lucide-react';
import { useGameInvites } from '../contexts/GameInviteContext';
import { CLASSIC_100_GAMES, type ClassicGameMeta } from '../data/classic100Catalog';
import {
  applyChessMove,
  CHESS_GLYPHS,
  findConnectWinner,
  findGridWinner,
  getLegalCheckerMoves,
  getLegalChessMoves,
  getValidReversiMoves,
  initialCheckersBoard,
  initialChessBoard,
  initialMancalaPits,
  isWhitePiece,
  pickBestCheckerMove,
  pickBestChessMove,
  pickBestConnectCol,
  pickBestGridCell,
  pickBestMancalaPit,
  pickBestReversiMove,
  stepMancala,
  type CheckerCell,
  type ChessPiece,
} from '../lib/classicBoardLogic';
import {
  playChessMove,
  playCoin,
  playCorrect,
  playCricketHit,
  playDiceRoll,
  playGameOver,
  playGoal,
  playPocket,
  playTap,
  playVictory,
  playWrong,
} from '../lib/sounds';
import {
  ClassicBlackjack,
  ClassicBubblePop,
  ClassicHanoi,
  ClassicMastermind,
  ClassicNonogram,
  ClassicPacman,
  ClassicPyramid13,
  ClassicTetris,
} from './ClassicBonusGames';
import { GameBotCoachBanner } from './GameBotCoachBanner';

interface Classic100EnginesProps {
  gameId: string;
  onFinish: (gameId: string, title: string, score: number, xp: number, coins: number) => void;
  onExit: () => void;
}

export function Classic100Engines({ gameId, onFinish, onExit }: Classic100EnginesProps) {
  const meta: ClassicGameMeta = useMemo(
    () => CLASSIC_100_GAMES.find((g) => g.id === gameId) ?? CLASSIC_100_GAMES[0],
    [gameId]
  );

  const reportFinish = useCallback(
    (score: number, won = true) => {
      const clean = Math.max(10, Math.round(score));
      const xp = won ? Math.min(75, Math.max(18, Math.round(clean * 0.4))) : 12;
      const coins = won ? Math.min(40, Math.max(8, Math.round(xp * 0.5))) : 5;
      onFinish(meta.id, meta.title, clean, xp, coins);
    },
    [meta.id, meta.title, onFinish]
  );

  return (
    <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            playTap();
            onExit();
          }}
          className="min-h-[38px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-700"
        >
          ← Back to Classic Games
        </button>
        <div className="text-right">
          <p className="text-sm font-extrabold flex items-center justify-end gap-1.5">
            <span>{meta.emoji}</span>
            <span>{meta.title}</span>
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">{meta.desc}</p>
        </div>
      </div>

      <GameBotCoachBanner gameId={meta.id} mode="classic" title={meta.title} />

      {meta.engine === 'chess' && <ClassicChessBoard onFinish={reportFinish} />}
      {meta.engine === 'checkers' && <ClassicCheckersBoard onFinish={reportFinish} />}
      {meta.engine === 'connect4' && (
        <ClassicConnect4
          cols={meta.variantConfig?.gridSize ?? 7}
          winLen={meta.variantConfig?.targetScore ?? 4}
          onFinish={reportFinish}
        />
      )}
      {meta.engine === 'ttt' && (
        <ClassicGridXO
          size={meta.variantConfig?.gridSize ?? 3}
          winLen={meta.variantConfig?.targetScore ?? 3}
          onFinish={reportFinish}
        />
      )}
      {meta.engine === 'reversi' && (
        <ClassicReversi size={meta.variantConfig?.gridSize ?? 6} onFinish={reportFinish} />
      )}
      {meta.engine === 'mancala' && <ClassicMancala onFinish={reportFinish} />}
      {meta.engine === 'ludo' && (
        <ClassicLudo trackLen={meta.variantConfig?.targetScore ?? 28} onFinish={reportFinish} />
      )}
      {meta.engine === 'snakes' && (
        <ClassicSnakes target={meta.variantConfig?.targetScore ?? 100} onFinish={reportFinish} />
      )}
      {meta.engine === 'carrom' && (
        <ClassicCarrom maxShots={meta.variantConfig?.oversOrTurns ?? 10} onFinish={reportFinish} />
      )}
      {meta.engine === 'cricket' && (
        <ClassicCricket
          ballsTotal={meta.variantConfig?.oversOrTurns ?? 6}
          target={meta.variantConfig?.targetScore ?? 18}
          onFinish={reportFinish}
        />
      )}
      {meta.engine === 'football' && (
        <ClassicFootball totalKicks={meta.variantConfig?.oversOrTurns ?? 5} onFinish={reportFinish} />
      )}
      {meta.engine === 'mines' && (
        <ClassicMinesweeper
          size={meta.variantConfig?.gridSize ?? 8}
          mineCount={meta.variantConfig?.targetScore ?? 10}
          onFinish={reportFinish}
        />
      )}
      {meta.engine === 'g2048' && (
        <Classic2048
          size={meta.variantConfig?.gridSize ?? 4}
          goal={meta.variantConfig?.targetScore ?? 2048}
          onFinish={reportFinish}
        />
      )}
      {meta.engine === 'sudoku' && (
        <ClassicSudoku
          size={meta.variantConfig?.gridSize ?? 4}
          difficulty={meta.variantConfig?.difficulty ?? 'casual'}
          onFinish={reportFinish}
        />
      )}
      {meta.engine === 'battleship' && (
        <ClassicBattleship size={meta.variantConfig?.gridSize ?? 6} onFinish={reportFinish} />
      )}
      {meta.engine === 'target_sport' && (
        <ClassicTargetSport
          mode={meta.variantConfig?.sportMode ?? 'archery'}
          onFinish={reportFinish}
        />
      )}
      {meta.engine === 'blackjack' && <ClassicBlackjack onFinish={reportFinish} />}
      {meta.engine === 'pyramid' && <ClassicPyramid13 onFinish={reportFinish} />}
      {meta.engine === 'tetris' && <ClassicTetris onFinish={reportFinish} />}
      {meta.engine === 'pacman' && <ClassicPacman onFinish={reportFinish} />}
      {meta.engine === 'bubbles' && <ClassicBubblePop onFinish={reportFinish} />}
      {meta.engine === 'hanoi' && <ClassicHanoi onFinish={reportFinish} />}
      {meta.engine === 'mastermind' && <ClassicMastermind onFinish={reportFinish} />}
      {meta.engine === 'nonogram' && <ClassicNonogram onFinish={reportFinish} />}
    </div>
  );
}

// ------------------------------------------------------------------
// 1. CHESS
// ------------------------------------------------------------------
const CHESS_OPPONENTS = [
  { id: 'magnus', name: 'Magnus Carlsen', elo: 2850, title: 'GM', avatarBg: 'from-amber-400 to-orange-600', desc: 'World Champion. Flawless calculation.', blunderChance: 0 },
  { id: 'gukesh', name: 'D. Gukesh', elo: 2780, title: 'GM', avatarBg: 'from-cyan-400 to-blue-600', desc: 'Challenger. Razor-sharp positional control.', blunderChance: 0.04 },
  { id: 'gotham', name: 'GothamChess', elo: 2400, title: 'IM', avatarBg: 'from-violet-400 to-purple-700', desc: 'Aggressive attacking tactics.', blunderChance: 0.1 },
  { id: 'inter', name: 'Club Bot', elo: 1600, title: 'BOT', avatarBg: 'from-emerald-400 to-teal-600', desc: 'Solid club player. Punishes blunders.', blunderChance: 0.25 },
  { id: 'casual', name: 'Casual Bot', elo: 1200, title: 'BOT', avatarBg: 'from-sky-400 to-indigo-500', desc: 'Friendly match with occasional slips.', blunderChance: 0.45 },
  { id: 'rookie', name: 'Rookie Bot', elo: 800, title: 'BOT', avatarBg: 'from-rose-400 to-pink-600', desc: 'Beginner bot. Great for practicing.', blunderChance: 0.65 },
  { id: 'friend', name: '1v1 Friend', elo: 0, title: '2P', avatarBg: 'from-amber-500 to-emerald-500', desc: 'Local pass & play or invite a friend.', blunderChance: 0 },
] as const;

const CHESS_FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const CHESS_PIECE_VALUE: Record<string, number> = {
  p: 1, n: 3, b: 3, r: 5, q: 9, k: 0,
  P: 1, N: 3, B: 3, R: 5, Q: 9, K: 0,
};

function ClassicChessBoard({ onFinish }: { onFinish: (score: number, won: boolean) => void }) {
  const { openInviteModal } = useGameInvites();
  const [opponent, setOpponent] = useState<(typeof CHESS_OPPONENTS)[number]>(CHESS_OPPONENTS[0]);
  const [board, setBoard] = useState<ChessPiece[][]>(initialChessBoard);
  const [whiteTurn, setWhiteTurn] = useState(true);
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [lastMove, setLastMove] = useState<{ fr: number; fc: number; tr: number; tc: number } | null>(null);
  const [status, setStatus] = useState('White to move — tap a piece');
  const [capturedByWhite, setCapturedByWhite] = useState<ChessPiece[]>([]);
  const [capturedByBlack, setCapturedByBlack] = useState<ChessPiece[]>([]);
  const [done, setDone] = useState(false);

  const isFriendMode = opponent.id === 'friend';

  const legalMoves = useMemo(() => getLegalChessMoves(board, whiteTurn), [board, whiteTurn]);
  const selectedTargets = useMemo(() => {
    if (!selected) return new Set<string>();
    return new Set(
      legalMoves
        .filter((m) => m.fr === selected[0] && m.fc === selected[1])
        .map((m) => `${m.tr}-${m.tc}`)
    );
  }, [legalMoves, selected]);

  const materialDiff = useMemo(() => {
    const whiteMat = capturedByWhite.reduce((sum, p) => sum + (p ? CHESS_PIECE_VALUE[p] || 0 : 0), 0);
    const blackMat = capturedByBlack.reduce((sum, p) => sum + (p ? CHESS_PIECE_VALUE[p] || 0 : 0), 0);
    return whiteMat - blackMat;
  }, [capturedByWhite, capturedByBlack]);

  useEffect(() => {
    if (isFriendMode || whiteTurn || done) return;
    const t = window.setTimeout(() => {
      let mv = pickBestChessMove(board, false);
      if (mv && opponent.blunderChance > 0 && Math.random() < opponent.blunderChance && legalMoves.length > 1) {
        const randIdx = Math.floor(Math.random() * legalMoves.length);
        mv = legalMoves[randIdx];
      }
      if (!mv) {
        setDone(true);
        setStatus('Checkmate / Stalemate — White wins!');
        playVictory();
        onFinish(160 + capturedByWhite.length * 25, true);
        return;
      }
      const { next, captured } = applyChessMove(board, mv);
      playChessMove();
      setBoard(next);
      setLastMove({ fr: mv.fr, fc: mv.fc, tr: mv.tr, tc: mv.tc });
      if (captured) {
        setCapturedByBlack((prev) => [...prev, captured]);
      }
      if (captured === 'K') {
        setDone(true);
        setStatus(`${opponent.name} captured your King!`);
        playGameOver();
        onFinish(45 + capturedByWhite.length * 10, false);
        return;
      }
      setWhiteTurn(true);
      setStatus(captured ? `${opponent.name} took ${CHESS_GLYPHS[captured]} — your turn` : 'Your turn (White)');
    }, opponent.elo >= 2400 ? 600 : 450);
    return () => window.clearTimeout(t);
  }, [whiteTurn, done, board, capturedByWhite.length, onFinish, isFriendMode, opponent, legalMoves]);

  const handleCellTap = (r: number, c: number) => {
    if (done) return;
    const piece = board[r][c];
    if (selected) {
      const mv = legalMoves.find(
        (m) => m.fr === selected[0] && m.fc === selected[1] && m.tr === r && m.tc === c
      );
      if (mv) {
        const { next, captured } = applyChessMove(board, mv);
        playChessMove();
        setBoard(next);
        setSelected(null);
        setLastMove({ fr: mv.fr, fc: mv.fc, tr: mv.tr, tc: mv.tc });
        const nextWhiteCaps = captured && whiteTurn ? [...capturedByWhite, captured] : capturedByWhite;
        if (captured) {
          if (whiteTurn) setCapturedByWhite(nextWhiteCaps);
          else setCapturedByBlack((prev) => [...prev, captured]);
        }

        if (captured === 'k' || captured === 'K') {
          setDone(true);
          const won = isFriendMode ? whiteTurn : captured === 'k';
          setStatus(won ? 'Checkmate Victory!' : 'Black Wins!');
          playVictory();
          onFinish(200 + nextWhiteCaps.length * 25, won);
          return;
        }

        if (isFriendMode) {
          setWhiteTurn((w) => !w);
          setStatus(!whiteTurn ? 'White to move (2P)' : 'Black to move (2P)');
        } else {
          setWhiteTurn(false);
          setStatus(`${opponent.name} thinking…`);
        }
        return;
      }
    }
    if (piece && (isFriendMode ? (whiteTurn ? isWhitePiece(piece) : !isWhitePiece(piece)) : isWhitePiece(piece))) {
      playTap();
      setSelected([r, c]);
    } else {
      setSelected(null);
    }
  };

  const reset = (nextOpp = opponent) => {
    playTap();
    setBoard(initialChessBoard());
    setWhiteTurn(true);
    setSelected(null);
    setLastMove(null);
    setCapturedByWhite([]);
    setCapturedByBlack([]);
    setDone(false);
    setStatus(
      nextOpp.id === 'friend'
        ? 'White to move (1v1 Friend)'
        : `Playing vs ${nextOpp.name} (${nextOpp.elo} Elo) — Your move`
    );
  };

  const titleBadgeClass = (title: string) =>
    title === 'GM'
      ? 'bg-amber-400 text-slate-950'
      : title === 'IM'
        ? 'bg-violet-500 text-white'
        : title === '2P'
          ? 'bg-emerald-500 text-white'
          : 'bg-sky-500 text-white';

  return (
    <div className="space-y-3.5 text-center max-w-[460px] mx-auto">
      {/* GM / IM / Bot / Friend Selector Strip */}
      <div className="flex gap-1.5 overflow-x-auto pb-1.5 snap-x">
        {CHESS_OPPONENTS.map((opp) => {
          const active = opponent.id === opp.id;
          return (
            <button
              key={opp.id}
              type="button"
              onClick={() => {
                setOpponent(opp);
                reset(opp);
              }}
              className={`snap-start shrink-0 px-2.5 py-1.5 rounded-xl border text-left transition-all flex items-center gap-1.5 ${
                active
                  ? 'bg-amber-400/20 border-amber-400 text-slate-900 dark:text-amber-200 ring-1 ring-amber-400/60 shadow-sm'
                  : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-amber-400/50'
              }`}
            >
              <span className={`px-1.5 py-0.5 rounded text-[9px] font-black tracking-wide ${titleBadgeClass(opp.title)}`}>
                {opp.title}
              </span>
              <span className="text-[11px] font-bold whitespace-nowrap">
                {opp.name}
                {opp.elo > 0 ? <span className="ml-1 font-mono opacity-75">{opp.elo}</span> : null}
              </span>
            </button>
          );
        })}
      </div>

      {/* Opponent Tournament Header Card (Black Side) */}
      <div className="rounded-2xl bg-slate-900 border border-slate-700/80 px-3 py-2.5 flex items-center justify-between gap-2 text-left text-white shadow-sm">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className={`h-10 w-10 rounded-xl bg-gradient-to-br ${opponent.avatarBg} flex items-center justify-center font-black text-white text-sm shrink-0 shadow`}>
            {opponent.title === 'GM' ? (
              <Crown className="h-5 w-5" />
            ) : opponent.title === '2P' ? (
              <Users className="h-5 w-5" />
            ) : (
              opponent.name.slice(0, 2).toUpperCase()
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className={`px-1.5 py-0.5 rounded text-[9px] font-black ${titleBadgeClass(opponent.title)}`}>
                {opponent.title}
              </span>
              <p className="text-xs sm:text-sm font-extrabold truncate">{opponent.name}</p>
              {opponent.elo > 0 && (
                <span className="text-[11px] font-mono text-amber-300 font-bold">{opponent.elo}</span>
              )}
            </div>
            <p className="text-[10px] text-slate-300 truncate">{opponent.desc}</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => openInviteModal({ presetGameId: 'chess', presetGameTitle: 'Grandmaster Chess' })}
            className="h-8 px-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-extrabold inline-flex items-center gap-1 transition-colors"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Invite
          </button>
        </div>
      </div>

      {/* Black Captured Pieces Tray */}
      <div className="flex items-center justify-between px-2 min-h-[22px] text-xs">
        <div className="flex items-center gap-0.5 flex-wrap">
          {capturedByBlack.length > 0 ? (
            capturedByBlack.map((p, i) => (
              <span key={`cb-${i}`} className="text-base leading-none text-slate-200 bg-slate-800/80 rounded px-0.5">
                {p ? CHESS_GLYPHS[p] : ''}
              </span>
            ))
          ) : (
            <span className="text-[10px] text-slate-400 font-medium">No White pieces captured</span>
          )}
          {materialDiff < 0 && (
            <span className="ml-1 text-[10px] font-mono font-bold text-rose-500">+{Math.abs(materialDiff)}</span>
          )}
        </div>
        <span
          className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
            !whiteTurn && !done ? 'bg-amber-400 text-slate-950 animate-pulse' : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
          }`}
        >
          {!whiteTurn && !done ? (isFriendMode ? 'Black Turn' : 'Thinking…') : 'Black'}
        </span>
      </div>

      {/* Tournament Mahogany Chessboard with Algebraic Notations */}
      <div className="rounded-2xl bg-[#3b2314] p-2.5 sm:p-3 shadow-2xl border-2 border-[#6b4226] select-none">
        <div className="grid grid-cols-[18px_1fr] gap-1 items-stretch">
          {/* Rank numbers 8–1 */}
          <div className="grid grid-rows-8 text-[10px] font-mono font-bold text-amber-200/80 items-center justify-items-center">
            {[8, 7, 6, 5, 4, 3, 2, 1].map((rank) => (
              <span key={rank}>{rank}</span>
            ))}
          </div>

          {/* 8x8 Squares */}
          <div className="grid grid-cols-8 rounded-lg overflow-hidden border border-[#24140a] shadow-inner">
            {board.map((row, r) =>
              row.map((cell, c) => {
                const dark = (r + c) % 2 === 1;
                const isSel = selected?.[0] === r && selected?.[1] === c;
                const isTarget = selectedTargets.has(`${r}-${c}`);
                const isLast =
                  lastMove &&
                  ((lastMove.fr === r && lastMove.fc === c) || (lastMove.tr === r && lastMove.tc === c));
                const isCaptureTarget = isTarget && Boolean(cell);

                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    onClick={() => handleCellTap(r, c)}
                    aria-label={`${CHESS_FILES[c]}${8 - r}`}
                    className={`aspect-square flex items-center justify-center text-2xl sm:text-[32px] leading-none relative transition-all duration-150 ${
                      isSel
                        ? 'bg-amber-300 text-slate-950 ring-2 ring-inset ring-amber-600'
                        : isLast
                          ? dark
                            ? 'bg-[#b5a642]'
                            : 'bg-[#e8de6b]'
                          : dark
                            ? 'bg-[#739552]'
                            : 'bg-[#ebecd0]'
                    }`}
                  >
                    {isCaptureTarget && (
                      <span className="absolute inset-1 rounded-full border-4 border-slate-950/35 pointer-events-none" />
                    )}
                    {cell ? (
                      <span
                        className={`relative z-10 transition-transform ${
                          isSel ? 'scale-110' : ''
                        } ${
                          isWhitePiece(cell)
                            ? 'text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.85)]'
                            : 'text-slate-950 drop-shadow-[0_1px_1px_rgba(255,255,255,0.45)]'
                        }`}
                      >
                        {CHESS_GLYPHS[cell]}
                      </span>
                    ) : isTarget ? (
                      <span className="h-3 w-3 rounded-full bg-slate-950/30 pointer-events-none" />
                    ) : null}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* File letters a–h */}
        <div className="grid grid-cols-[18px_1fr] gap-1 mt-1">
          <span />
          <div className="grid grid-cols-8 text-[10px] font-mono font-bold text-amber-200/80 justify-items-center">
            {CHESS_FILES.map((file) => (
              <span key={file}>{file}</span>
            ))}
          </div>
        </div>
      </div>

      {/* White Captured Pieces Tray */}
      <div className="flex items-center justify-between px-2 min-h-[22px] text-xs">
        <div className="flex items-center gap-0.5 flex-wrap">
          {capturedByWhite.length > 0 ? (
            capturedByWhite.map((p, i) => (
              <span key={`cw-${i}`} className="text-base leading-none text-slate-900 bg-amber-100 rounded px-0.5">
                {p ? CHESS_GLYPHS[p] : ''}
              </span>
            ))
          ) : (
            <span className="text-[10px] text-slate-400 font-medium">No Black pieces captured</span>
          )}
          {materialDiff > 0 && (
            <span className="ml-1 text-[10px] font-mono font-bold text-emerald-600 dark:text-emerald-400">
              +{materialDiff}
            </span>
          )}
        </div>
        <span
          className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
            whiteTurn && !done ? 'bg-emerald-500 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
          }`}
        >
          {whiteTurn && !done ? 'Your Turn' : 'White'}
        </span>
      </div>

      {/* Status + Controls Bar */}
      <div className="rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold text-indigo-700 dark:text-cyan-300 text-left flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-amber-500 shrink-0" />
          {status}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => openInviteModal({ presetGameId: 'chess', presetGameTitle: 'Grandmaster Chess' })}
            className="min-h-[34px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold inline-flex items-center gap-1"
          >
            <Swords className="h-3 w-3" /> Play Friend
          </button>
          <button
            type="button"
            onClick={() => reset()}
            className="min-h-[34px] px-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-[11px] font-bold inline-flex items-center gap-1 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-3 w-3" /> New Board
          </button>
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------
// 2. CHECKERS
// ------------------------------------------------------------------
function ClassicCheckersBoard({ onFinish }: { onFinish: (score: number, won: boolean) => void }) {
  const [board, setBoard] = useState<CheckerCell[][]>(initialCheckersBoard);
  const [turn, setTurn] = useState<1 | 2>(1);
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [done, setDone] = useState(false);
  const [msg, setMsg] = useState('Your move (Cyan) — jumps are prioritized!');

  const legal = useMemo(() => getLegalCheckerMoves(board, turn), [board, turn]);

  const applyMv = useCallback((b: CheckerCell[][], mv: ReturnType<typeof getLegalCheckerMoves>[number], player: 1 | 2) => {
    const next = b.map((row) => [...row]) as CheckerCell[][];
    let piece = next[mv.fr][mv.fc];
    next[mv.fr][mv.fc] = 0;
    if (mv.capR !== undefined && mv.capC !== undefined) next[mv.capR][mv.capC] = 0;
    if (player === 1 && mv.tr === 0) piece = 3;
    if (player === 2 && mv.tr === 7) piece = 4;
    next[mv.tr][mv.tc] = piece;
    return next;
  }, []);

  useEffect(() => {
    if (turn !== 2 || done) return;
    const t = window.setTimeout(() => {
      const mv = pickBestCheckerMove(board, 2);
      if (!mv) {
        setDone(true);
        setMsg('You win! Bot has no legal moves.');
        playVictory();
        onFinish(150, true);
        return;
      }
      const next = applyMv(board, mv, 2);
      playChessMove();
      setBoard(next);
      if (getLegalCheckerMoves(next, 1).length === 0) {
        setDone(true);
        setMsg('Bot wins — no moves remaining!');
        playGameOver();
        onFinish(40, false);
        return;
      }
      setTurn(1);
      setMsg('Your turn (Cyan)');
    }, 480);
    return () => window.clearTimeout(t);
  }, [turn, done, board, applyMv, onFinish]);

  const tap = (r: number, c: number) => {
    if (turn !== 1 || done) return;
    if (selected) {
      const mv = legal.find((m) => m.fr === selected[0] && m.fc === selected[1] && m.tr === r && m.tc === c);
      if (mv) {
        const next = applyMv(board, mv, 1);
        playChessMove();
        setBoard(next);
        setSelected(null);
        if (getLegalCheckerMoves(next, 2).length === 0) {
          setDone(true);
          setMsg('Victory! Cleared enemy checkers.');
          playVictory();
          onFinish(160, true);
          return;
        }
        setTurn(2);
        setMsg('Bot moving…');
        return;
      }
    }
    if (board[r][c] === 1 || board[r][c] === 3) {
      playTap();
      setSelected([r, c]);
    } else {
      setSelected(null);
    }
  };

  return (
    <div className="space-y-3 text-center">
      <p className="text-xs font-bold text-indigo-600 dark:text-cyan-300">{msg}</p>
      <div className="max-w-[340px] mx-auto grid grid-cols-8 rounded-xl overflow-hidden border-2 border-slate-700">
        {board.map((row, r) =>
          row.map((cell, c) => {
            const dark = (r + c) % 2 === 1;
            const isSel = selected?.[0] === r && selected?.[1] === c;
            const isDest = selected && legal.some((m) => m.fr === selected[0] && m.fc === selected[1] && m.tr === r && m.tc === c);
            return (
              <button
                key={`${r}-${c}`}
                type="button"
                onClick={() => tap(r, c)}
                className={`aspect-square flex items-center justify-center ${
                  isSel ? 'bg-amber-400' : isDest ? 'bg-emerald-500/70' : dark ? 'bg-slate-800' : 'bg-slate-200 dark:bg-slate-600'
                }`}
              >
                {cell > 0 && (
                  <span
                    className={`h-[70%] w-[70%] rounded-full border-2 flex items-center justify-center text-[10px] font-black ${
                      cell === 1 || cell === 3
                        ? 'bg-cyan-400 border-cyan-100 text-slate-950'
                        : 'bg-rose-500 border-rose-200 text-white'
                    }`}
                  >
                    {cell >= 3 ? '★' : ''}
                  </span>
                )}
              </button>
            );
          })
        )}
      </div>
      <button
        type="button"
        onClick={() => {
          setBoard(initialCheckersBoard());
          setTurn(1);
          setSelected(null);
          setDone(false);
          setMsg('Your move (Cyan)');
        }}
        className="min-h-[40px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold inline-flex items-center gap-1.5"
      >
        <RotateCcw className="h-3.5 w-3.5" /> Restart
      </button>
    </div>
  );
}

// ------------------------------------------------------------------
// 3. CONNECT 4
// ------------------------------------------------------------------
function ClassicConnect4({ cols, winLen, onFinish }: { cols: number; winLen: number; onFinish: (score: number, won: boolean) => void }) {
  const rows = 6;
  const [grid, setGrid] = useState<number[][]>(() => Array.from({ length: rows }, () => Array(cols).fill(0)));
  const [turn, setTurn] = useState<1 | 2>(1);
  const [winner, setWinner] = useState<number>(0);

  const dropCol = useCallback((g: number[][], c: number, player: 1 | 2) => {
    for (let r = rows - 1; r >= 0; r--) {
      if (g[r][c] === 0) {
        const next = g.map((row) => [...row]);
        next[r][c] = player;
        return next;
      }
    }
    return null;
  }, [rows]);

  useEffect(() => {
    if (turn !== 2 || winner !== 0) return;
    const t = window.setTimeout(() => {
      const pick = pickBestConnectCol(grid, 2, winLen);
      if (!pick) return;
      const next = dropCol(grid, pick.col, 2);
      if (!next) return;
      playChessMove();
      setGrid(next);
      const w = findConnectWinner(next, winLen);
      if (w === 2) {
        setWinner(2);
        playGameOver();
        onFinish(45, false);
      } else if (next.every((r) => r.every((v) => v > 0))) {
        setWinner(3);
        onFinish(80, true);
      } else {
        setTurn(1);
      }
    }, 450);
    return () => window.clearTimeout(t);
  }, [turn, winner, grid, winLen, dropCol, onFinish]);

  const handleCol = (c: number) => {
    if (turn !== 1 || winner !== 0) return;
    const next = dropCol(grid, c, 1);
    if (!next) return;
    playChessMove();
    setGrid(next);
    const w = findConnectWinner(next, winLen);
    if (w === 1) {
      setWinner(1);
      playVictory();
      onFinish(145, true);
    } else if (next.every((r) => r.every((v) => v > 0))) {
      setWinner(3);
      onFinish(80, true);
    } else {
      setTurn(2);
    }
  };

  return (
    <div className="space-y-3 text-center">
      <p className="text-xs font-bold">
        {winner === 1 ? 'You Connected 4! 🎉' : winner === 2 ? 'Bot Connected 4!' : winner === 3 ? 'Draw Match!' : turn === 1 ? 'Tap any column to drop Yellow disc' : 'Bot thinking…'}
      </p>
      <div
        className="max-w-sm mx-auto grid gap-1.5 bg-indigo-900 p-2.5 rounded-2xl shadow-inner"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      >
        {grid.map((row, r) =>
          row.map((val, c) => (
            <button
              key={`${r}-${c}`}
              type="button"
              onClick={() => handleCol(c)}
              aria-label={`Drop column ${c + 1}`}
              className={`aspect-square rounded-full transition-colors ${
                val === 1 ? 'bg-amber-400 shadow-inner' : val === 2 ? 'bg-rose-500 shadow-inner' : 'bg-slate-950/70 hover:bg-indigo-800'
              }`}
            />
          ))
        )}
      </div>
      <button
        type="button"
        onClick={() => {
          setGrid(Array.from({ length: rows }, () => Array(cols).fill(0)));
          setTurn(1);
          setWinner(0);
        }}
        className="min-h-[40px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold inline-flex items-center gap-1.5"
      >
        <RotateCcw className="h-3.5 w-3.5" /> Reset Board
      </button>
    </div>
  );
}

// ------------------------------------------------------------------
// 4. TIC-TAC-TOE / 4x4 / 5x5 / GOMOKU
// ------------------------------------------------------------------
function ClassicGridXO({ size, winLen, onFinish }: { size: number; winLen: number; onFinish: (score: number, won: boolean) => void }) {
  const [grid, setGrid] = useState<number[][]>(() => Array.from({ length: size }, () => Array(size).fill(0)));
  const [turn, setTurn] = useState<1 | 2>(1);
  const [winner, setWinner] = useState(0);

  useEffect(() => {
    if (turn !== 2 || winner !== 0) return;
    const t = window.setTimeout(() => {
      const pick = pickBestGridCell(grid, 2, winLen);
      if (!pick) return;
      const next = grid.map((row) => [...row]);
      next[pick.r][pick.c] = 2;
      playTap();
      setGrid(next);
      const w = findGridWinner(next, winLen);
      if (w === 2) {
        setWinner(2);
        playGameOver();
        onFinish(40, false);
      } else if (next.every((r) => r.every((v) => v > 0))) {
        setWinner(3);
        onFinish(75, true);
      } else {
        setTurn(1);
      }
    }, 380);
    return () => window.clearTimeout(t);
  }, [turn, winner, grid, winLen, onFinish]);

  const tap = (r: number, c: number) => {
    if (turn !== 1 || winner !== 0 || grid[r][c] !== 0) return;
    const next = grid.map((row) => [...row]);
    next[r][c] = 1;
    playChessMove();
    setGrid(next);
    const w = findGridWinner(next, winLen);
    if (w === 1) {
      setWinner(1);
      playVictory();
      onFinish(135, true);
    } else if (next.every((row) => row.every((v) => v > 0))) {
      setWinner(3);
      onFinish(75, true);
    } else {
      setTurn(2);
    }
  };

  return (
    <div className="space-y-3 text-center">
      <p className="text-xs font-bold">
        Align {winLen} in a row · {winner === 1 ? 'You Win! 🎉' : winner === 2 ? 'Bot Wins!' : winner === 3 ? 'Draw!' : turn === 1 ? 'Your Move (X)' : 'Bot thinking…'}
      </p>
      <div
        className="max-w-[320px] mx-auto grid gap-1.5"
        style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
      >
        {grid.map((row, r) =>
          row.map((val, c) => (
            <button
              key={`${r}-${c}`}
              type="button"
              onClick={() => tap(r, c)}
              className={`aspect-square rounded-xl border text-xl font-black transition-colors ${
                val === 1
                  ? 'bg-cyan-500/15 border-cyan-500 text-cyan-500'
                  : val === 2
                    ? 'bg-rose-500/15 border-rose-500 text-rose-500'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700 hover:border-cyan-400'
              }`}
            >
              {val === 1 ? 'X' : val === 2 ? 'O' : ''}
            </button>
          ))
        )}
      </div>
      <button
        type="button"
        onClick={() => {
          setGrid(Array.from({ length: size }, () => Array(size).fill(0)));
          setTurn(1);
          setWinner(0);
        }}
        className="min-h-[40px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold inline-flex items-center gap-1.5"
      >
        <RotateCcw className="h-3.5 w-3.5" /> Play Again
      </button>
    </div>
  );
}

// ------------------------------------------------------------------
// 5. REVERSI / OTHELLO
// ------------------------------------------------------------------
function ClassicReversi({ size, onFinish }: { size: number; onFinish: (score: number, won: boolean) => void }) {
  const initBoard = useCallback(() => {
    const b = Array.from({ length: size }, () => Array(size).fill(0));
    const mid = size / 2;
    b[mid - 1][mid - 1] = 2;
    b[mid][mid] = 2;
    b[mid - 1][mid] = 1;
    b[mid][mid - 1] = 1;
    return b;
  }, [size]);

  const [board, setBoard] = useState<number[][]>(initBoard);
  const [turn, setTurn] = useState<1 | 2>(1);
  const [done, setDone] = useState(false);

  const valid = useMemo(() => getValidReversiMoves(board, turn), [board, turn]);
  const counts = useMemo(() => {
    let p1 = 0;
    let p2 = 0;
    board.forEach((row) => row.forEach((v) => {
      if (v === 1) p1++;
      else if (v === 2) p2++;
    }));
    return { p1, p2 };
  }, [board]);

  useEffect(() => {
    if (done) return;
    if (turn === 2) {
      const t = window.setTimeout(() => {
        const mv = pickBestReversiMove(board, 2);
        if (!mv) {
          if (getValidReversiMoves(board, 1).length === 0) {
            setDone(true);
            onFinish(counts.p1 * 6, counts.p1 >= counts.p2);
          } else {
            setTurn(1);
          }
          return;
        }
        const next = board.map((row) => [...row]);
        next[mv.r][mv.c] = 2;
        mv.flips.forEach(([fr, fc]) => { next[fr][fc] = 2; });
        playChessMove();
        setBoard(next);
        if (getValidReversiMoves(next, 1).length === 0) {
          if (getValidReversiMoves(next, 2).length === 0) {
            setDone(true);
            onFinish(counts.p1 * 6, counts.p1 >= counts.p2);
          }
        } else {
          setTurn(1);
        }
      }, 480);
      return () => window.clearTimeout(t);
    } else if (valid.length === 0) {
      if (getValidReversiMoves(board, 2).length === 0) {
        setDone(true);
        onFinish(counts.p1 * 6, counts.p1 >= counts.p2);
      } else {
        setTurn(2);
      }
    }
  }, [turn, done, board, valid.length, counts.p1, counts.p2, onFinish]);

  const place = (r: number, c: number) => {
    if (turn !== 1 || done) return;
    const mv = valid.find((v) => v.r === r && v.c === c);
    if (!mv) return;
    const next = board.map((row) => [...row]);
    next[r][c] = 1;
    mv.flips.forEach(([fr, fc]) => { next[fr][fc] = 1; });
    playCoin();
    setBoard(next);
    setTurn(2);
  };

  return (
    <div className="space-y-3 text-center">
      <div className="flex justify-center gap-4 text-xs font-extrabold">
        <span className="text-emerald-500">You (Green): {counts.p1}</span>
        <span className="text-rose-500">Bot (Rose): {counts.p2}</span>
      </div>
      <div
        className="max-w-[330px] mx-auto grid gap-1 bg-emerald-950 p-2 rounded-2xl"
        style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
      >
        {board.map((row, r) =>
          row.map((val, c) => {
            const isValid = turn === 1 && valid.some((v) => v.r === r && v.c === c);
            return (
              <button
                key={`${r}-${c}`}
                type="button"
                onClick={() => place(r, c)}
                className="aspect-square rounded-lg bg-emerald-800/80 flex items-center justify-center"
              >
                {val > 0 ? (
                  <span className={`h-[74%] w-[74%] rounded-full shadow ${val === 1 ? 'bg-emerald-300' : 'bg-rose-500'}`} />
                ) : isValid ? (
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-300/85" />
                ) : null}
              </button>
            );
          })
        )}
      </div>
      {done && (
        <p className="text-xs font-extrabold text-amber-500">
          {counts.p1 >= counts.p2 ? 'Match Won!' : 'Bot Won — Try controlling corners!'}
        </p>
      )}
      <button
        type="button"
        onClick={() => {
          setBoard(initBoard());
          setTurn(1);
          setDone(false);
        }}
        className="min-h-[40px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold inline-flex items-center gap-1.5"
      >
        <RotateCcw className="h-3.5 w-3.5" /> Reset Board
      </button>
    </div>
  );
}

// ------------------------------------------------------------------
// 6. MANCALA
// ------------------------------------------------------------------
function ClassicMancala({ onFinish }: { onFinish: (score: number, won: boolean) => void }) {
  const [pits, setPits] = useState<number[]>(initialMancalaPits);
  const [turn, setTurn] = useState<1 | 2>(1);
  const [msg, setMsg] = useState('Tap any bottom pit (yours) to sow stones counter-clockwise');
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (turn !== 2 || done) return;
    const t = window.setTimeout(() => {
      const best = pickBestMancalaPit(pits, 2);
      if (!best) return;
      const res = stepMancala(pits, best.pitIdx, 2);
      playChessMove();
      setPits(res.next);
      if (res.gameOver) {
        setDone(true);
        const won = res.next[6] >= res.next[13];
        if (won) playVictory();
        else playGameOver();
        setMsg(won ? `You win ${res.next[6]}–${res.next[13]}!` : `Bot wins ${res.next[13]}–${res.next[6]}`);
        onFinish(res.next[6] * 5, won);
      } else if (res.extraTurn) {
        setMsg('Bot landed in Store — takes another turn!');
        setTurn(2);
      } else {
        setTurn(1);
        setMsg('Your turn — tap a bottom pit');
      }
    }, 550);
    return () => window.clearTimeout(t);
  }, [turn, done, pits, onFinish]);

  const sow = (idx: number) => {
    if (turn !== 1 || done || pits[idx] === 0) return;
    const res = stepMancala(pits, idx, 1);
    playChessMove();
    setPits(res.next);
    if (res.gameOver) {
      setDone(true);
      const won = res.next[6] >= res.next[13];
      if (won) playVictory();
      else playGameOver();
      setMsg(won ? `Victory ${res.next[6]}–${res.next[13]}!` : `Bot won ${res.next[13]}–${res.next[6]}`);
      onFinish(res.next[6] * 5, won);
    } else if (res.extraTurn) {
      playCoin();
      setMsg('Free Extra Turn! Go again!');
    } else {
      if (res.captured > 0) playCorrect();
      setTurn(2);
      setMsg('Bot thinking…');
    }
  };

  return (
    <div className="space-y-4 text-center">
      <p className="text-xs font-bold text-amber-500">{msg}</p>
      <div className="max-w-md mx-auto rounded-2xl bg-amber-950/90 border-2 border-amber-700 p-3 flex items-center gap-2 text-white">
        <div className="w-12 h-24 rounded-xl bg-amber-900 flex flex-col items-center justify-center shrink-0">
          <span className="text-[9px] text-amber-300">BOT</span>
          <span className="text-lg font-black tabular-nums">{pits[13]}</span>
        </div>
        <div className="flex-1 space-y-2">
          <div className="grid grid-cols-6 gap-1.5">
            {[12, 11, 10, 9, 8, 7].map((idx) => (
              <div key={idx} className="h-11 rounded-xl bg-amber-900/70 flex items-center justify-center text-sm font-bold tabular-nums">
                {pits[idx]}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-6 gap-1.5">
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <button
                key={idx}
                type="button"
                disabled={turn !== 1 || pits[idx] === 0}
                onClick={() => sow(idx)}
                className="h-11 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-45 font-black text-sm tabular-nums shadow"
              >
                {pits[idx]}
              </button>
            ))}
          </div>
        </div>
        <div className="w-12 h-24 rounded-xl bg-emerald-700 flex flex-col items-center justify-center shrink-0">
          <span className="text-[9px] text-emerald-100">YOU</span>
          <span className="text-lg font-black tabular-nums">{pits[6]}</span>
        </div>
      </div>
      <button
        type="button"
        onClick={() => {
          setPits(initialMancalaPits());
          setTurn(1);
          setDone(false);
          setMsg('Your turn — tap a bottom pit');
        }}
        className="min-h-[40px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold inline-flex items-center gap-1.5"
      >
        <RotateCcw className="h-3.5 w-3.5" /> Reset Pits
      </button>
    </div>
  );
}

// ------------------------------------------------------------------
// 7. LUDO
// ------------------------------------------------------------------
function ClassicLudo({ trackLen, onFinish }: { trackLen: number; onFinish: (score: number, won: boolean) => void }) {
  const [pTokens, setPTokens] = useState<[number, number]>([-1, -1]);
  const [bTokens, setBTokens] = useState<[number, number]>([-1, -1]);
  const [turn, setTurn] = useState<1 | 2>(1);
  const [dice, setDice] = useState<number | null>(null);
  const [msg, setMsg] = useState('Roll a 6 to launch a token, or move active tokens!');
  const [done, setDone] = useState(false);

  const safeSpots = useMemo(() => new Set([0, 6, 12, 18, 24]), []);

  // Perimeter ring coords around a 280x280 Ludo SVG board
  const ringPoint = useCallback((pos: number, team: 'blue' | 'red', idx: number): [number, number] => {
    if (pos < 0) {
      if (team === 'blue') return idx === 0 ? [44, 214] : [76, 238];
      return idx === 0 ? [204, 44] : [236, 68];
    }
    if (pos >= trackLen) {
      return team === 'blue' ? [128 + idx * 12, 148] : [140 + idx * 12, 132];
    }
    const frac = pos / Math.max(1, trackLen - 1);
    const total = 28;
    const step = Math.floor(frac * (total - 1));
    // Start blue bottom-left, loop clockwise
    const angleDeg = (team === 'blue' ? 135 : 315) + (step / total) * 320;
    const rad = (angleDeg * Math.PI) / 180;
    const r = pos > trackLen * 0.78 ? 52 : 96;
    return [140 + Math.cos(rad) * r, 140 + Math.sin(rad) * r];
  }, [trackLen]);

  const rollForPlayer = () => {
    if (turn !== 1 || done || dice !== null) return;
    playDiceRoll();
    const r = 1 + Math.floor(Math.random() * 6);
    setDice(r);
    const canMove = pTokens.some((pos) => (pos === -1 ? r === 6 : pos + r <= trackLen));
    if (!canMove) {
      setMsg(`Rolled ${r} — no legal move yet. Bot's turn!`);
      window.setTimeout(() => {
        setDice(null);
        setTurn(2);
      }, 650);
    } else {
      setMsg(`Rolled ${r}! Tap Token 1 or Token 2 to move.`);
    }
  };

  const moveToken = (idx: 0 | 1) => {
    if (turn !== 1 || dice === null || done) return;
    const pos = pTokens[idx];
    if (pos === -1 && dice !== 6) return;
    if (pos >= 0 && pos + dice > trackLen) return;

    const nextPos = pos === -1 ? 0 : pos + dice;
    const nextP: [number, number] = [...pTokens] as [number, number];
    nextP[idx] = nextPos;

    const nextB: [number, number] = [...bTokens] as [number, number];
    let captured = false;
    if (nextPos < trackLen && !safeSpots.has(nextPos)) {
      bTokens.forEach((bp, bi) => {
        if (bp === nextPos) {
          nextB[bi] = -1;
          captured = true;
        }
      });
    }
    playTap();
    if (captured) playCoin();
    setPTokens(nextP);
    setBTokens(nextB);

    if (nextP[0] === trackLen && nextP[1] === trackLen) {
      setDone(true);
      setDice(null);
      setMsg('BOTH TOKENS HOME! You win Ludo! 🏆');
      playVictory();
      onFinish(180, true);
      return;
    }

    if (dice === 6 || captured) {
      setDice(null);
      setMsg(captured ? 'Cut rival token! Bonus roll!' : 'Rolled 6! Bonus roll!');
    } else {
      setDice(null);
      setTurn(2);
      setMsg('Bot rolling dice…');
    }
  };

  useEffect(() => {
    if (turn !== 2 || done) return;
    const t = window.setTimeout(() => {
      playDiceRoll();
      const r = 1 + Math.floor(Math.random() * 6);
      const movable = [0, 1].filter((i) => (bTokens[i] === -1 ? r === 6 : bTokens[i] + r <= trackLen));
      if (movable.length === 0) {
        setTurn(1);
        setMsg(`Bot rolled ${r} (stuck). Your turn to roll!`);
        return;
      }
      const chosen = movable[0];
      const nextPos = bTokens[chosen] === -1 ? 0 : bTokens[chosen] + r;
      const nextB: [number, number] = [...bTokens] as [number, number];
      nextB[chosen] = nextPos;
      const nextP: [number, number] = [...pTokens] as [number, number];
      if (nextPos < trackLen && !safeSpots.has(nextPos)) {
        pTokens.forEach((pp, pi) => {
          if (pp === nextPos) nextP[pi] = -1;
        });
      }
      setBTokens(nextB);
      setPTokens(nextP);
      if (nextB[0] === trackLen && nextB[1] === trackLen) {
        setDone(true);
        setMsg('Bot got both tokens home first!');
        playGameOver();
        onFinish(60, false);
        return;
      }
      setTurn(1);
      setMsg(`Bot rolled ${r} → Token ${chosen + 1} at tile ${nextPos}/${trackLen}. Your roll!`);
    }, 650);
    return () => window.clearTimeout(t);
  }, [turn, done, bTokens, pTokens, trackLen, safeSpots, onFinish]);

  return (
    <div className="space-y-3 text-center">
      <p className="text-xs font-bold text-indigo-600 dark:text-cyan-300">{msg}</p>

      {/* Authentic Classic Cross-Ring Ludo SVG Board */}
      <svg viewBox="0 0 280 280" className="w-64 h-64 mx-auto rounded-2xl border-4 border-slate-700 bg-slate-900 shadow-lg select-none">
        {/* 4 Corner Yards */}
        <rect x={8} y={8} width={96} height={96} rx={14} fill="#eab308" fillOpacity={0.22} stroke="#eab308" strokeWidth={2} />
        <rect x={176} y={8} width={96} height={96} rx={14} fill="#f43f5e" fillOpacity={0.28} stroke="#f43f5e" strokeWidth={2} />
        <rect x={8} y={176} width={96} height={96} rx={14} fill="#06b6d4" fillOpacity={0.28} stroke="#06b6d4" strokeWidth={2} />
        <rect x={176} y={176} width={96} height={96} rx={14} fill="#10b981" fillOpacity={0.22} stroke="#10b981" strokeWidth={2} />
        <text x={56} y={194} textAnchor="middle" fill="#67e8f9" fontSize={9} fontWeight="bold">YOU</text>
        <text x={224} y={26} textAnchor="middle" fill="#fda4af" fontSize={9} fontWeight="bold">BOT</text>

        {/* Track Loop */}
        <circle cx={140} cy={140} r={96} fill="none" stroke="#334155" strokeWidth={24} />
        <circle cx={140} cy={140} r={96} fill="none" stroke="#475569" strokeWidth={2} strokeDasharray="8 6" />
        {/* Safe Star Markers */}
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
          const rad = (deg * Math.PI) / 180;
          return (
            <text
              key={deg}
              x={140 + Math.cos(rad) * 96}
              y={143 + Math.sin(rad) * 96}
              textAnchor="middle"
              fill="#fbbf24"
              fontSize={10}
            >
              ★
            </text>
          );
        })}

        {/* Center Home Diamond */}
        <polygon points="140,104 176,140 140,176 104,140" fill="#1e293b" stroke="#fbbf24" strokeWidth={2.5} />
        <text x={140} y={145} textAnchor="middle" fill="#fde047" fontSize={14} fontWeight="bold">HOME</text>

        {/* Player Tokens */}
        {pTokens.map((pos, i) => {
          const [cx, cy] = ringPoint(pos, 'blue', i);
          const movable = turn === 1 && dice !== null && (pos === -1 ? dice === 6 : pos + dice <= trackLen);
          return (
            <g key={`p-${i}`} onClick={() => movable && moveToken(i as 0 | 1)} style={{ cursor: movable ? 'pointer' : 'default' }}>
              {movable && <circle cx={cx} cy={cy} r={14} fill="#22d3ee" fillOpacity={0.35} />}
              <circle cx={cx} cy={cy} r={9.5} fill="#06b6d4" stroke="#ffffff" strokeWidth={2} />
              <text x={cx} y={cy + 3.5} textAnchor="middle" fill="#0f172a" fontSize={9} fontWeight="900">{i + 1}</text>
            </g>
          );
        })}
        {/* Bot Tokens */}
        {bTokens.map((pos, i) => {
          const [cx, cy] = ringPoint(pos, 'red', i);
          return (
            <g key={`b-${i}`}>
              <circle cx={cx} cy={cy} r={9} fill="#f43f5e" stroke="#ffffff" strokeWidth={1.8} />
              <text x={cx} y={cy + 3.5} textAnchor="middle" fill="#ffffff" fontSize={9} fontWeight="900">B{i + 1}</text>
            </g>
          );
        })}
      </svg>

      <div className="max-w-md mx-auto grid grid-cols-2 gap-2.5 text-left">
        <div className="rounded-xl bg-cyan-50 dark:bg-cyan-950/30 border border-cyan-200 dark:border-cyan-800 p-2.5 space-y-1.5">
          <p className="text-[11px] font-extrabold text-cyan-700 dark:text-cyan-300">YOU (Cyan)</p>
          {pTokens.map((pos, i) => (
            <button
              key={i}
              type="button"
              disabled={turn !== 1 || dice === null || (pos === -1 ? dice !== 6 : pos + dice > trackLen)}
              onClick={() => moveToken(i as 0 | 1)}
              className="w-full min-h-[38px] rounded-lg bg-white dark:bg-slate-900 border border-cyan-300 dark:border-cyan-700 px-2.5 flex items-center justify-between text-xs font-bold disabled:opacity-50"
            >
              <span>Token {i + 1}</span>
              <span className="font-mono">{pos === -1 ? 'BASE' : pos === trackLen ? 'HOME ★' : `${pos}/${trackLen}`}</span>
            </button>
          ))}
        </div>
        <div className="rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 p-2.5 space-y-1.5">
          <p className="text-[11px] font-extrabold text-rose-700 dark:text-rose-300">BOT (Rose)</p>
          {bTokens.map((pos, i) => (
            <div key={i} className="min-h-[38px] rounded-lg bg-white/80 dark:bg-slate-900 px-2.5 flex items-center justify-between text-xs font-bold">
              <span>Token {i + 1}</span>
              <span className="font-mono">{pos === -1 ? 'BASE' : pos === trackLen ? 'HOME ★' : `${pos}/${trackLen}`}</span>
            </div>
          ))}
        </div>
      </div>

      <button
        type="button"
        disabled={turn !== 1 || dice !== null || done}
        onClick={rollForPlayer}
        className="min-h-[48px] px-8 rounded-2xl madss-gradient text-white font-extrabold text-sm shadow disabled:opacity-50"
      >
        {dice !== null ? `Rolled 🎲 ${dice}` : '🎲 Roll Dice'}
      </button>
    </div>
  );
}

// ------------------------------------------------------------------
// 8. SNAKES & LADDERS (10x10 SVG ZIGZAG BOARD)
// ------------------------------------------------------------------
const SNAKE_JUMPS: Record<number, number> = { 4: 25, 13: 46, 33: 49, 42: 63, 50: 69, 62: 81, 74: 92, 99: 41, 89: 53, 76: 58, 66: 45, 54: 31, 43: 18, 27: 5 };

function ClassicSnakes({ target, onFinish }: { target: number; onFinish: (score: number, won: boolean) => void }) {
  const [you, setYou] = useState(1);
  const [bot, setBot] = useState(1);
  const [turn, setTurn] = useState<1 | 2>(1);
  const [log, setLog] = useState('Roll the die to race to square ' + target);
  const [done, setDone] = useState(false);

  // Convert 1..100 tile number to SVG center (x, y) in 300x300 10x10 zigzag board
  const tileCenter = (tile: number): [number, number] => {
    const clamped = Math.max(1, Math.min(100, tile));
    const zero = clamped - 1;
    const rowFromBottom = Math.floor(zero / 10);
    const colInRow = zero % 10;
    const col = rowFromBottom % 2 === 0 ? colInRow : 9 - colInRow;
    const rowFromTop = 9 - rowFromBottom;
    return [col * 30 + 15, rowFromTop * 30 + 15];
  };

  const roll = () => {
    if (turn !== 1 || done) return;
    playDiceRoll();
    const d = 1 + Math.floor(Math.random() * 6);
    let next = you + d <= target ? you + d : you;
    let note = `You rolled ${d} → Tile ${next}`;
    if (next <= target && SNAKE_JUMPS[next] && SNAKE_JUMPS[next] <= target) {
      const dest = SNAKE_JUMPS[next];
      note += dest > next ? ` 🪜 Ladder up to ${dest}!` : ` 🐍 Snake down to ${dest}!`;
      if (dest > next) playCoin();
      else playWrong();
      next = dest;
    }
    setYou(next);
    setLog(note);
    if (next >= target) {
      setDone(true);
      playVictory();
      onFinish(170, true);
    } else {
      setTurn(2);
    }
  };

  useEffect(() => {
    if (turn !== 2 || done) return;
    const t = window.setTimeout(() => {
      playDiceRoll();
      const d = 1 + Math.floor(Math.random() * 6);
      let next = bot + d <= target ? bot + d : bot;
      if (SNAKE_JUMPS[next] && SNAKE_JUMPS[next] <= target) {
        next = SNAKE_JUMPS[next];
      }
      setBot(next);
      if (next >= target) {
        setDone(true);
        playGameOver();
        setLog(`Bot reached ${target} first!`);
        onFinish(55, false);
      } else {
        setTurn(1);
        setLog((prev) => `${prev} · Bot at ${next}`);
      }
    }, 550);
    return () => window.clearTimeout(t);
  }, [turn, done, bot, target, onFinish]);

  const youPt = tileCenter(you);
  const botPt = tileCenter(bot);

  return (
    <div className="space-y-3 text-center">
      <div className="flex justify-center gap-4 text-xs font-extrabold">
        <span className="text-cyan-500">YOU: {you}/{target}</span>
        <span className="text-emerald-500 truncate max-w-[200px]">{log}</span>
        <span className="text-rose-500">BOT: {bot}/{target}</span>
      </div>

      {/* 10x10 Zigzag Snakes & Ladders SVG Board */}
      <svg viewBox="0 0 300 300" className="w-72 h-72 mx-auto rounded-2xl border-4 border-slate-700 bg-slate-950 shadow-xl select-none">
        {Array.from({ length: 100 }, (_, i) => {
          const tile = i + 1;
          const [cx, cy] = tileCenter(tile);
          const x = cx - 15;
          const y = cy - 15;
          const isLadder = Boolean(SNAKE_JUMPS[tile] && SNAKE_JUMPS[tile] > tile && SNAKE_JUMPS[tile] <= target);
          const isSnake = Boolean(SNAKE_JUMPS[tile] && SNAKE_JUMPS[tile] < tile);
          const isGoal = tile === target;
          const fill = isGoal
            ? '#fbbf24'
            : isLadder
              ? '#065f46'
              : isSnake
                ? '#7f1d1d'
                : (Math.floor((tile - 1) / 10) + (tile % 2)) % 2 === 0
                  ? '#1e293b'
                  : '#0f172a';
          return (
            <g key={tile}>
              <rect x={x} y={y} width={30} height={30} fill={fill} stroke="#334155" strokeWidth={0.6} />
              <text
                x={x + 4}
                y={y + 11}
                fill={isGoal ? '#0f172a' : '#94a3b8'}
                fontSize={7.5}
                fontWeight={isGoal ? '900' : '600'}
              >
                {tile}
              </text>
            </g>
          );
        })}

        {/* Ladders & Snakes Paths */}
        {Object.entries(SNAKE_JUMPS).map(([sStr, d]) => {
          const s = Number(sStr);
          if (s > target || d > target) return null;
          const [x1, y1] = tileCenter(s);
          const [x2, y2] = tileCenter(d);
          if (d > s) {
            return (
              <g key={`lad-${s}`} opacity={0.82}>
                <line x1={x1 - 3} y1={y1} x2={x2 - 3} y2={y2} stroke="#34d399" strokeWidth={2.2} strokeLinecap="round" />
                <line x1={x1 + 3} y1={y1} x2={x2 + 3} y2={y2} stroke="#34d399" strokeWidth={2.2} strokeLinecap="round" />
                <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#a7f3d0" strokeWidth={5} strokeDasharray="1.8 6" />
              </g>
            );
          }
          const mx = (x1 + x2) / 2 + 16;
          const my = (y1 + y2) / 2;
          return (
            <path
              key={`snk-${s}`}
              d={`M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`}
              fill="none"
              stroke="#fb7185"
              strokeWidth={3.2}
              strokeLinecap="round"
              opacity={0.85}
            />
          );
        })}

        {/* Player & Bot Tokens */}
        <circle cx={youPt[0] - 4} cy={youPt[1] + 2} r={8} fill="#06b6d4" stroke="#ffffff" strokeWidth={2} />
        <text x={youPt[0] - 4} y={youPt[1] + 5} textAnchor="middle" fill="#0f172a" fontSize={7.5} fontWeight="900">Y</text>

        <circle cx={botPt[0] + 5} cy={botPt[1] - 2} r={7.5} fill="#f43f5e" stroke="#ffffff" strokeWidth={1.8} />
        <text x={botPt[0] + 5} y={botPt[1] + 1} textAnchor="middle" fill="#ffffff" fontSize={7.5} fontWeight="900">B</text>
      </svg>

      <div className="flex justify-center gap-2">
        <button
          type="button"
          disabled={turn !== 1 || done}
          onClick={roll}
          className="min-h-[48px] px-8 rounded-2xl madss-gradient text-white font-extrabold text-sm disabled:opacity-50"
        >
          🎲 Roll Dice
        </button>
        {done && (
          <button
            type="button"
            onClick={() => { setYou(1); setBot(1); setTurn(1); setDone(false); setLog('Race started!'); }}
            className="min-h-[48px] px-5 rounded-2xl bg-slate-100 dark:bg-slate-800 text-xs font-bold"
          >
            Again
          </button>
        )}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------
// 9. CARROM STRIKER PRO (Physics Simulation)
// ------------------------------------------------------------------
function ClassicCarrom({ maxShots, onFinish }: { maxShots: number; onFinish: (score: number, won: boolean) => void }) {
  const [strikerX, setStrikerX] = useState(140);
  const [angleDeg, setAngleDeg] = useState(0);
  const [power, setPower] = useState(72);
  const [shotsLeft, setShotsLeft] = useState(maxShots);
  const [score, setScore] = useState(0);
  const [msg, setMsg] = useState('Slide striker, aim angle & tap Strike!');
  const [coins, setCoins] = useState(() => [
    { id: 'q', x: 140, y: 120, color: '#ef4444', pts: 50, potted: false },
    { id: 'w1', x: 124, y: 108, color: '#f8fafc', pts: 20, potted: false },
    { id: 'w2', x: 156, y: 108, color: '#f8fafc', pts: 20, potted: false },
    { id: 'b1', x: 118, y: 134, color: '#1e293b', pts: 15, potted: false },
    { id: 'b2', x: 162, y: 134, color: '#1e293b', pts: 15, potted: false },
    { id: 'w3', x: 140, y: 95, color: '#f8fafc', pts: 20, potted: false },
    { id: 'b3', x: 96, y: 80, color: '#1e293b', pts: 15, potted: false },
    { id: 'w4', x: 184, y: 80, color: '#f8fafc', pts: 20, potted: false },
  ]);

  const strike = () => {
    if (shotsLeft <= 0) return;
    const rad = (angleDeg * Math.PI) / 180;
    const dx = Math.sin(rad);
    const dy = -Math.cos(rad);
    const reach = (power / 100) * 240;

    let hitAny = false;
    let gained = 0;
    const nextCoins = coins.map((c) => {
      if (c.potted) return c;
      // Ray check along shot line
      const vx = c.x - strikerX;
      const vy = c.y - 236;
      const proj = vx * dx + vy * dy;
      const perp = Math.abs(vx * dy - vy * dx);
      if (proj > 12 && proj < reach && perp < 24) {
        hitAny = true;
        const pushX = Math.max(20, Math.min(260, c.x + dx * (power * 1.15)));
        const pushY = Math.max(20, Math.min(260, c.y + dy * (power * 1.15)));
        const nearPocket =
          (pushX < 42 || pushX > 238) && (pushY < 42 || pushY > 238);
        if (nearPocket || perp < 11) {
          gained += c.pts;
          return { ...c, potted: true };
        }
        return { ...c, x: pushX, y: pushY };
      }
      return c;
    });

    if (gained > 0) playPocket();
    else if (hitAny) playTap();
    else playWrong();

    const nextScore = score + gained;
    const nextShots = shotsLeft - 1;
    setCoins(nextCoins);
    setScore(nextScore);
    setShotsLeft(nextShots);
    setMsg(gained > 0 ? `Pocketed +${gained} pts!` : hitAny ? 'Scattered pieces closer to corners!' : 'Missed cluster — adjust aim.');

    const allPotted = nextCoins.every((c) => c.potted);
    if (allPotted || nextShots <= 0) {
      playVictory();
      onFinish(nextScore + (allPotted ? 40 : 0), nextScore >= 45);
    }
  };

  return (
    <div className="space-y-3 text-center">
      <div className="flex justify-between text-xs font-bold px-2">
        <span>Score: {score}</span>
        <span className="text-amber-500">{msg}</span>
        <span>Shots: {shotsLeft}</span>
      </div>

      {/* 280x280 Carrom Board SVG */}
      <svg viewBox="0 0 280 280" className="w-64 h-64 mx-auto rounded-2xl border-8 border-amber-900 bg-amber-100 shadow-lg select-none">
        {[22, 258].map((px) =>
          [22, 258].map((py) => (
            <circle key={`${px}-${py}`} cx={px} cy={py} r={14} fill="#0f172a" />
          ))
        )}
        <circle cx={140} cy={140} r={34} fill="none" stroke="#b45309" strokeWidth={1.5} strokeDasharray="4 3" />
        <line x1={48} y1={236} x2={232} y2={236} stroke="#92400e" strokeWidth={2} />
        {/* Aim guide line */}
        <line
          x1={strikerX}
          y1={236}
          x2={strikerX + Math.sin((angleDeg * Math.PI) / 180) * 110}
          y2={236 - Math.cos((angleDeg * Math.PI) / 180) * 110}
          stroke="#06b6d4"
          strokeWidth={2}
          strokeDasharray="5 4"
        />
        {coins.filter((c) => !c.potted).map((c) => (
          <circle key={c.id} cx={c.x} cy={c.y} r={9} fill={c.color} stroke="#334155" strokeWidth={1.5} />
        ))}
        <circle cx={strikerX} cy={236} r={11} fill="#06b6d4" stroke="#0f172a" strokeWidth={2} />
      </svg>

      <div className="max-w-xs mx-auto space-y-2 text-xs font-bold">
        <label className="flex items-center justify-between gap-2">
          <span>Slide</span>
          <input type="range" min={54} max={226} value={strikerX} onChange={(e) => setStrikerX(Number(e.target.value))} className="flex-1" />
        </label>
        <label className="flex items-center justify-between gap-2">
          <span>Aim ({angleDeg}°)</span>
          <input type="range" min={-55} max={55} value={angleDeg} onChange={(e) => setAngleDeg(Number(e.target.value))} className="flex-1" />
        </label>
        <label className="flex items-center justify-between gap-2">
          <span>Power ({power}%)</span>
          <input type="range" min={35} max={100} value={power} onChange={(e) => setPower(Number(e.target.value))} className="flex-1" />
        </label>
        <button type="button" onClick={strike} disabled={shotsLeft <= 0} className="w-full min-h-[44px] rounded-xl madss-gradient text-white font-extrabold disabled:opacity-50">
          Strike Now!
        </button>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------
// 10. CRICKET LIVE 2D PITCH CANVAS GAME
// ------------------------------------------------------------------
function ClassicCricket({ ballsTotal, target, onFinish }: { ballsTotal: number; target: number; onFinish: (score: number, won: boolean) => void }) {
  const [runs, setRuns] = useState(0);
  const [ballsLeft, setBallsLeft] = useState(ballsTotal);
  const [wickets, setWickets] = useState(3);
  const [deliveryType, setDeliveryType] = useState<'Fast' | 'Spin' | 'Yorker'>('Fast');
  const [lastShot, setLastShot] = useState('Watch the ball travel down the pitch and tap SWING BAT in the crease zone!');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({
    ballY: 44,
    ballX: 160,
    speed: 2.3,
    swingAnim: 0,
    hitVx: 0,
    hitVy: 0,
    wasHit: false,
    curve: 0,
    locked: false,
  });

  const spawnBall = useCallback(() => {
    const types: Array<'Fast' | 'Spin' | 'Yorker'> = ['Fast', 'Spin', 'Yorker'];
    const t = types[Math.floor(Math.random() * types.length)];
    setDeliveryType(t);
    stateRef.current = {
      ballY: 42,
      ballX: 160 + (Math.random() - 0.5) * 14,
      speed: t === 'Fast' ? 2.85 : t === 'Yorker' ? 3.25 : 2.1,
      swingAnim: 0,
      hitVx: 0,
      hitVy: 0,
      wasHit: false,
      curve: t === 'Spin' ? (Math.random() > 0.5 ? 0.42 : -0.42) : 0,
      locked: false,
    };
  }, []);

  useEffect(() => {
    spawnBall();
  }, [spawnBall]);

  useEffect(() => {
    let raf = 0;
    const render = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const st = stateRef.current;
          if (!st.locked) {
            if (st.wasHit) {
              st.ballX += st.hitVx;
              st.ballY += st.hitVy;
              if (st.ballY < -20 || st.ballY > 260 || st.ballX < -20 || st.ballX > 340) {
                spawnBall();
              }
            } else {
              st.ballY += st.speed;
              st.ballX += st.curve;
              if (st.ballY > 235) {
                spawnBall();
              }
            }
          }
          if (st.swingAnim > 0) st.swingAnim -= 1;

          ctx.fillStyle = '#064e3b';
          ctx.fillRect(0, 0, 320, 240);
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(160, 120, 148, 108, 0, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = '#d6b384';
          ctx.fillRect(128, 32, 64, 178);
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(120, 56); ctx.lineTo(200, 56);
          ctx.moveTo(116, 184); ctx.lineTo(204, 184);
          ctx.stroke();

          ctx.fillStyle = 'rgba(16, 185, 129, 0.25)';
          ctx.fillRect(128, 166, 64, 28);

          ctx.fillStyle = '#f8fafc';
          [153, 160, 167].forEach((sx) => {
            ctx.fillRect(sx - 1, 34, 2, 12);
            ctx.fillRect(sx - 1, 198, 2, 12);
          });

          ctx.save();
          ctx.translate(148, 188);
          ctx.rotate(st.swingAnim > 0 ? -0.95 + (14 - st.swingAnim) * 0.14 : 0.45);
          ctx.fillStyle = '#f59e0b';
          ctx.fillRect(0, -4, 34, 7);
          ctx.restore();

          ctx.fillStyle = 'rgba(0,0,0,0.35)';
          ctx.beginPath();
          ctx.arc(st.ballX + 2, st.ballY + 3, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.arc(st.ballX, st.ballY, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#fecaca';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
      raf = window.requestAnimationFrame(render);
    };
    raf = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(raf);
  }, [spawnBall]);

  const swing = useCallback(() => {
    if (ballsLeft <= 0 || wickets <= 0 || runs >= target) return;
    const st = stateRef.current;
    if (st.wasHit) return;
    st.swingAnim = 14;
    const dist = Math.abs(st.ballY - 180);

    let scored = 0;
    let out = false;
    let text = '';
    if (dist <= 11) {
      scored = 6;
      text = 'MASSIVE SIX over the ropes! (+6)';
      st.wasHit = true;
      st.hitVx = (Math.random() - 0.5) * 8;
      st.hitVy = -8.5;
      playCricketHit();
    } else if (dist <= 22) {
      scored = 4;
      text = 'CRACKING FOUR! (+4 Runs)';
      st.wasHit = true;
      st.hitVx = (Math.random() > 0.5 ? 1 : -1) * 6.5;
      st.hitVy = -6;
      playCricketHit();
    } else if (dist <= 36) {
      scored = 2;
      text = 'Clean Double into the gap! (+2)';
      st.wasHit = true;
      st.hitVx = (Math.random() - 0.5) * 4;
      st.hitVy = -4.2;
      playCorrect();
    } else if (dist <= 50) {
      scored = 1;
      text = 'Quick Single pushed cleanly (+1)';
      st.wasHit = true;
      st.hitVx = 2.5;
      st.hitVy = -3;
      playTap();
    } else {
      out = true;
      text = 'CLEAN BOWLED! Stumps rattled!';
      playWrong();
      spawnBall();
    }

    const nextRuns = runs + scored;
    const nextBalls = ballsLeft - 1;
    const nextWickets = out ? wickets - 1 : wickets;
    setRuns(nextRuns);
    setBallsLeft(nextBalls);
    setWickets(nextWickets);
    setLastShot(text);

    if (nextRuns >= target) {
      stateRef.current.locked = true;
      playVictory();
      onFinish(nextRuns * 4 + 40, true);
    } else if (nextBalls <= 0 || nextWickets <= 0) {
      stateRef.current.locked = true;
      playGameOver();
      onFinish(nextRuns * 3, false);
    }
  }, [ballsLeft, wickets, runs, target, onFinish, spawnBall]);

  return (
    <div className="space-y-3 text-center">
      <div className="grid grid-cols-3 gap-2 max-w-sm mx-auto">
        <div className="rounded-xl bg-slate-50 dark:bg-slate-950 p-2">
          <span className="text-[10px] text-slate-500 block">Runs / Target</span>
          <strong className="text-base font-black text-emerald-500 tabular-nums">{runs} / {target}</strong>
        </div>
        <div className="rounded-xl bg-slate-50 dark:bg-slate-950 p-2">
          <span className="text-[10px] text-slate-500 block">Delivery ({deliveryType})</span>
          <strong className="text-base font-black tabular-nums">{ballsLeft} left</strong>
        </div>
        <div className="rounded-xl bg-slate-50 dark:bg-slate-950 p-2">
          <span className="text-[10px] text-slate-500 block">Wickets</span>
          <strong className="text-base font-black text-rose-500 tabular-nums">{wickets}</strong>
        </div>
      </div>

      <p className="text-xs font-extrabold text-amber-500">{lastShot}</p>

      <canvas
        ref={canvasRef}
        width={320}
        height={240}
        onClick={swing}
        className="mx-auto w-full max-w-[340px] rounded-2xl border-4 border-emerald-700 shadow-lg cursor-pointer touch-manipulation"
      />

      <button
        type="button"
        onClick={swing}
        disabled={ballsLeft <= 0 || wickets <= 0 || runs >= target}
        className="min-h-[50px] px-10 rounded-2xl madss-gradient text-white text-sm font-extrabold shadow-lg active:scale-95 disabled:opacity-50"
      >
        🏏 SWING BAT (or Tap Pitch)
      </button>
    </div>
  );
}

// ------------------------------------------------------------------
// 11. FOOTBALL PENALTY SHOOTOUT (2D CANVAS GOAL + DIVING KEEPER)
// ------------------------------------------------------------------
function ClassicFootball({ totalKicks, onFinish }: { totalKicks: number; onFinish: (score: number, won: boolean) => void }) {
  const [kicksLeft, setKicksLeft] = useState(totalKicks);
  const [goals, setGoals] = useState(0);
  const [msg, setMsg] = useState('Tap anywhere on the goal or press SHOOT when the target aligns!');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animRef = useRef({
    aimX: 160,
    aimDir: 1,
    ballX: 160,
    ballY: 185,
    ballScale: 1,
    targetX: 160,
    targetY: 75,
    keeperX: 160,
    keeperTargetX: 160,
    kicking: false,
    progress: 0,
  });

  useEffect(() => {
    let raf = 0;
    const render = () => {
      const c = canvasRef.current;
      if (c) {
        const ctx = c.getContext('2d');
        if (ctx) {
          const st = animRef.current;
          if (!st.kicking) {
            st.aimX += st.aimDir * 3.1;
            if (st.aimX >= 256) st.aimDir = -1;
            if (st.aimX <= 64) st.aimDir = 1;
            st.ballX = 160;
            st.ballY = 186;
            st.ballScale = 1;
          } else {
            st.progress = Math.min(1, st.progress + 0.07);
            st.ballX = 160 + (st.targetX - 160) * st.progress;
            st.ballY = 186 + (st.targetY - 186) * st.progress - Math.sin(st.progress * Math.PI) * 28;
            st.ballScale = 1 - st.progress * 0.42;
            st.keeperX += (st.keeperTargetX - st.keeperX) * 0.22;
            if (st.progress >= 1) {
              st.kicking = false;
              st.keeperTargetX = 160;
            }
          }

          ctx.fillStyle = '#064e3b';
          ctx.fillRect(0, 0, 320, 210);
          ctx.fillStyle = '#047857';
          ctx.fillRect(0, 125, 320, 85);

          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 1;
          for (let nx = 54; nx <= 266; nx += 14) {
            ctx.beginPath(); ctx.moveTo(nx, 38); ctx.lineTo(nx, 125); ctx.stroke();
          }
          for (let ny = 48; ny <= 120; ny += 14) {
            ctx.beginPath(); ctx.moveTo(54, ny); ctx.lineTo(266, ny); ctx.stroke();
          }
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 4;
          ctx.strokeRect(52, 38, 216, 88);

          ctx.fillStyle = '#f59e0b';
          ctx.beginPath();
          ctx.arc(st.keeperX, 82, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fbbf24';
          ctx.fillRect(st.keeperX - 18, 92, 36, 18);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(st.keeperX - 24, 82, 10, 10);
          ctx.fillRect(st.keeperX + 14, 82, 10, 10);

          if (!st.kicking) {
            ctx.strokeStyle = '#22d3ee';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(st.aimX, 74, 12, 0, Math.PI * 2);
            ctx.moveTo(st.aimX - 16, 74); ctx.lineTo(st.aimX + 16, 74);
            ctx.moveTo(st.aimX, 58); ctx.lineTo(st.aimX, 90);
            ctx.stroke();
          }

          const r = 11 * st.ballScale;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(st.ballX, st.ballY, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
      raf = window.requestAnimationFrame(render);
    };
    raf = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const shootAt = (shotX?: number, shotY?: number) => {
    if (kicksLeft <= 0 || animRef.current.kicking) return;
    const st = animRef.current;
    const tx = shotX ?? st.aimX;
    const ty = shotY ?? 68;
    const zones = [88, 160, 232];
    const keeperDive = zones[Math.floor(Math.random() * zones.length)];

    st.targetX = Math.max(60, Math.min(260, tx));
    st.targetY = Math.max(46, Math.min(116, ty));
    st.keeperTargetX = keeperDive;
    st.kicking = true;
    st.progress = 0;

    const saved = Math.abs(st.targetX - keeperDive) < 34;
    const nextGoals = saved ? goals : goals + 1;
    const nextKicks = kicksLeft - 1;
    if (!saved) {
      playGoal();
      setMsg('GOAL!! Top-bins strike past the diving keeper!');
    } else {
      playWrong();
      setMsg('SAVED! Goalkeeper dove right onto it!');
    }
    setGoals(nextGoals);
    setKicksLeft(nextKicks);
    if (nextKicks <= 0) {
      window.setTimeout(() => {
        onFinish(nextGoals * 30 + 15, nextGoals >= Math.ceil(totalKicks * 0.5));
      }, 450);
    }
  };

  return (
    <div className="space-y-3 text-center">
      <div className="flex justify-center gap-4 text-xs font-extrabold">
        <span className="text-emerald-500">Goals: {goals}</span>
        <span>Kicks Left: {kicksLeft}</span>
      </div>
      <p className="text-xs font-bold text-amber-500">{msg}</p>
      <canvas
        ref={canvasRef}
        width={320}
        height={210}
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const x = ((e.clientX - rect.left) / rect.width) * 320;
          const y = ((e.clientY - rect.top) / rect.height) * 210;
          shootAt(x, y);
        }}
        className="mx-auto w-full max-w-[340px] rounded-2xl border-4 border-emerald-700 shadow-lg cursor-crosshair touch-manipulation"
      />
      <button
        type="button"
        onClick={() => shootAt()}
        disabled={kicksLeft <= 0}
        className="min-h-[48px] px-9 rounded-2xl madss-gradient text-white text-sm font-extrabold shadow-lg active:scale-95 disabled:opacity-50"
      >
        ⚽ Shoot Penalty
      </button>
    </div>
  );
}

// ------------------------------------------------------------------
// 12. MINESWEEPER
// ------------------------------------------------------------------
function ClassicMinesweeper({ size, mineCount, onFinish }: { size: number; mineCount: number; onFinish: (score: number, won: boolean) => void }) {
  const buildBoard = useCallback(() => {
    const bombs = new Set<number>();
    while (bombs.size < mineCount) bombs.add(Math.floor(Math.random() * size * size));
    return Array.from({ length: size * size }, (_, i) => {
      const r = Math.floor(i / size);
      const c = i % size;
      let adj = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < size && nc >= 0 && nc < size && bombs.has(nr * size + nc)) adj++;
        }
      }
      return { bomb: bombs.has(i), adj, revealed: false, flagged: false };
    });
  }, [size, mineCount]);

  const [cells, setCells] = useState(buildBoard);
  const [flagMode, setFlagMode] = useState(false);
  const [over, setOver] = useState<'playing' | 'won' | 'lost'>('playing');

  const tap = (idx: number) => {
    if (over !== 'playing' || cells[idx].revealed) return;
    if (flagMode) {
      playTap();
      setCells((prev) => prev.map((c, i) => (i === idx ? { ...c, flagged: !c.flagged } : c)));
      return;
    }
    if (cells[idx].flagged) return;
    if (cells[idx].bomb) {
      playGameOver();
      setCells((prev) => prev.map((c) => (c.bomb ? { ...c, revealed: true } : c)));
      setOver('lost');
      onFinish(35, false);
      return;
    }
    const next = cells.map((c) => ({ ...c }));
    const flood = (i: number) => {
      if (next[i].revealed || next[i].bomb) return;
      next[i].revealed = true;
      if (next[i].adj === 0) {
        const r = Math.floor(i / size);
        const c = i % size;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = r + dr;
            const nc = c + dc;
            if (nr >= 0 && nr < size && nc >= 0 && nc < size) flood(nr * size + nc);
          }
        }
      }
    };
    flood(idx);
    playTap();
    setCells(next);
    if (next.filter((c) => !c.bomb && !c.revealed).length === 0) {
      setOver('won');
      playVictory();
      onFinish(150, true);
    }
  };

  return (
    <div className="space-y-3 text-center">
      <div className="flex items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => setFlagMode((f) => !f)}
          className={`min-h-[36px] px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1 ${
            flagMode ? 'bg-amber-400 text-slate-950' : 'bg-slate-100 dark:bg-slate-800'
          }`}
        >
          <Flag className="h-3.5 w-3.5" /> {flagMode ? 'Flag Mode ON' : 'Sweep Mode'}
        </button>
        <button
          type="button"
          onClick={() => { setCells(buildBoard()); setOver('playing'); }}
          className="min-h-[36px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold"
        >
          Reset
        </button>
      </div>
      <div
        className="max-w-xs mx-auto grid gap-1"
        style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
      >
        {cells.map((c, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => tap(idx)}
            className={`aspect-square rounded-lg text-xs font-extrabold flex items-center justify-center ${
              c.revealed
                ? c.bomb
                  ? 'bg-rose-600 text-white'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-white'
                : 'bg-indigo-600/85 hover:bg-indigo-500 text-white'
            }`}
          >
            {c.revealed ? (c.bomb ? '💣' : c.adj > 0 ? c.adj : '') : c.flagged ? '🚩' : ''}
          </button>
        ))}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------
// 13. 2048 SLIDE
// ------------------------------------------------------------------
function Classic2048({ size, goal, onFinish }: { size: number; goal: number; onFinish: (score: number, won: boolean) => void }) {
  const spawnTile = useCallback((b: number[][]) => {
    const empty: Array<[number, number]> = [];
    b.forEach((row, r) => row.forEach((v, c) => { if (v === 0) empty.push([r, c]); }));
    if (empty.length === 0) return b;
    const [r, c] = empty[Math.floor(Math.random() * empty.length)];
    const next = b.map((row) => [...row]);
    next[r][c] = Math.random() < 0.85 ? 2 : 4;
    return next;
  }, []);

  const init = useCallback(() => {
    let b = Array.from({ length: size }, () => Array(size).fill(0));
    b = spawnTile(spawnTile(b));
    return b;
  }, [size, spawnTile]);

  const [grid, setGrid] = useState<number[][]>(init);
  const [score, setScore] = useState(0);
  const [wonSent, setWonSent] = useState(false);

  const move = useCallback(
    (dir: 'L' | 'R' | 'U' | 'D') => {
      let gained = 0;
      let changed = false;
      const slideLine = (line: number[]) => {
        const nz = line.filter((x) => x > 0);
        const out: number[] = [];
        for (let i = 0; i < nz.length; i++) {
          if (i + 1 < nz.length && nz[i] === nz[i + 1]) {
            const val = nz[i] * 2;
            gained += val;
            out.push(val);
            i++;
          } else {
            out.push(nz[i]);
          }
        }
        while (out.length < size) out.push(0);
        return out;
      };

      const next = Array.from({ length: size }, () => Array(size).fill(0));
      for (let i = 0; i < size; i++) {
        const row =
          dir === 'L' || dir === 'R'
            ? [...grid[i]]
            : grid.map((r) => r[i]);
        const ordered = dir === 'R' || dir === 'D' ? row.reverse() : row;
        const slid = slideLine(ordered);
        const restored = dir === 'R' || dir === 'D' ? slid.reverse() : slid;
        for (let j = 0; j < size; j++) {
          const val = restored[j];
          if (dir === 'L' || dir === 'R') {
            next[i][j] = val;
            if (next[i][j] !== grid[i][j]) changed = true;
          } else {
            next[j][i] = val;
            if (next[j][i] !== grid[j][i]) changed = true;
          }
        }
      }

      if (!changed) return;
      if (gained > 0) playCoin();
      else playTap();
      const spawned = spawnTile(next);
      const nextScore = score + gained;
      setGrid(spawned);
      setScore(nextScore);
      const maxTile = Math.max(...spawned.flat());
      if (!wonSent && maxTile >= goal) {
        setWonSent(true);
        playVictory();
        onFinish(nextScore, true);
      }
    },
    [grid, size, score, spawnTile, wonSent, goal, onFinish]
  );

  return (
    <div className="space-y-3 text-center">
      <div className="flex justify-center gap-4 text-xs font-extrabold">
        <span>Goal: {goal}</span>
        <span className="text-amber-500">Score: {score}</span>
      </div>
      <div
        className="max-w-xs mx-auto grid gap-1.5 bg-slate-800 p-2 rounded-2xl"
        style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
      >
        {grid.flat().map((val, i) => (
          <div
            key={i}
            className={`aspect-square rounded-xl flex items-center justify-center font-black text-base ${
              val === 0
                ? 'bg-slate-700/60'
                : val >= 64
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-cyan-500 text-slate-950'
            }`}
          >
            {val > 0 ? val : ''}
          </div>
        ))}
      </div>
      <div className="flex justify-center gap-2">
        <button type="button" onClick={() => move('L')} aria-label="Slide Left" className="h-11 w-12 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center"><ArrowLeft className="h-4 w-4" /></button>
        <button type="button" onClick={() => move('U')} aria-label="Slide Up" className="h-11 w-12 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center"><ArrowUp className="h-4 w-4" /></button>
        <button type="button" onClick={() => move('D')} aria-label="Slide Down" className="h-11 w-12 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center"><ArrowDown className="h-4 w-4" /></button>
        <button type="button" onClick={() => move('R')} aria-label="Slide Right" className="h-11 w-12 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center"><ArrowRight className="h-4 w-4" /></button>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------
// 14. SUDOKU (4x4 / 6x6 / 9x9)
// ------------------------------------------------------------------
function ClassicSudoku({ size, difficulty, onFinish }: { size: number; difficulty: string; onFinish: (score: number, won: boolean) => void }) {
  const solved = useMemo(() => {
    const boxH = size === 4 ? 2 : size === 6 ? 2 : 3;
    const boxW = size === 4 ? 2 : 3;
    return Array.from({ length: size }, (_, r) =>
      Array.from({ length: size }, (_, c) => ((Math.floor(r / boxH) + r * boxW + c) % size) + 1)
    );
  }, [size]);

  const [puzzle, setPuzzle] = useState<Array<Array<{ val: number; locked: boolean }>>>(() => {
    const hideChance = difficulty === 'master' ? 0.58 : difficulty === 'pro' ? 0.45 : 0.34;
    return solved.map((row) =>
      row.map((val) => {
        const hide = Math.random() < hideChance;
        return { val: hide ? 0 : val, locked: !hide };
      })
    );
  });

  const cycleCell = (r: number, c: number) => {
    if (puzzle[r][c].locked) return;
    playTap();
    const next = puzzle.map((row) => row.map((cell) => ({ ...cell })));
    next[r][c].val = (next[r][c].val + 1) % (size + 1);
    setPuzzle(next);
    const complete = next.every((row, ri) => row.every((cell, ci) => cell.val === solved[ri][ci]));
    if (complete) {
      playVictory();
      onFinish(size * 18, true);
    }
  };

  return (
    <div className="space-y-3 text-center">
      <p className="text-xs font-bold text-slate-500">Tap any open square to cycle digits 1–{size}</p>
      <div
        className="max-w-xs mx-auto grid gap-1"
        style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
      >
        {puzzle.map((row, r) =>
          row.map((cell, c) => (
            <button
              key={`${r}-${c}`}
              type="button"
              onClick={() => cycleCell(r, c)}
              className={`aspect-square rounded-lg border text-xs font-extrabold ${
                cell.locked
                  ? 'bg-slate-200 dark:bg-slate-800 border-slate-300 dark:border-slate-700'
                  : cell.val === 0
                    ? 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                    : cell.val === solved[r][c]
                      ? 'bg-emerald-500/20 border-emerald-500 text-emerald-500'
                      : 'bg-indigo-500/15 border-indigo-400 text-indigo-400'
              }`}
            >
              {cell.val > 0 ? cell.val : ''}
            </button>
          ))
        )}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------
// 15. BATTLESHIP
// ------------------------------------------------------------------
function ClassicBattleship({ size, onFinish }: { size: number; onFinish: (score: number, won: boolean) => void }) {
  const [ships] = useState(() => {
    const s = new Set<number>();
    while (s.size < 6) s.add(Math.floor(Math.random() * size * size));
    return s;
  });
  const [shots, setShots] = useState<Set<number>>(new Set());
  const [ammo, setAmmo] = useState(size * size - 6);
  const hits = Array.from(shots).filter((i) => ships.has(i)).length;

  const fire = (idx: number) => {
    if (shots.has(idx) || hits === ships.size || ammo <= 0) return;
    const next = new Set(shots);
    next.add(idx);
    setShots(next);
    const nextAmmo = ammo - 1;
    setAmmo(nextAmmo);
    const isHit = ships.has(idx);
    if (isHit) playCoin();
    else playTap();
    const nextHits = Array.from(next).filter((i) => ships.has(i)).length;
    if (nextHits === ships.size) {
      playVictory();
      onFinish(120 + nextAmmo * 4, true);
    } else if (nextAmmo <= 0) {
      playGameOver();
      onFinish(nextHits * 15, false);
    }
  };

  return (
    <div className="space-y-3 text-center">
      <p className="text-xs font-bold">
        Ships Sunk: {hits} / {ships.size} · Sonar Torpedoes Left: {ammo}
      </p>
      <div
        className="max-w-xs mx-auto grid gap-1.5"
        style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: size * size }, (_, i) => {
          const fired = shots.has(i);
          const hit = fired && ships.has(i);
          return (
            <button
              key={i}
              type="button"
              onClick={() => fire(i)}
              className={`aspect-square rounded-lg text-sm font-bold ${
                hit ? 'bg-rose-500 text-white' : fired ? 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400' : 'bg-sky-600/90 hover:bg-sky-500 text-white'
              }`}
            >
              {hit ? '💥' : fired ? '•' : '🌊'}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------
// 16. CLASSIC TARGET SPORTS (6 DISTINCT VISUAL CANVAS / SVG ENGINES)
// ------------------------------------------------------------------
function ClassicTargetSport({
  mode,
  onFinish,
}: {
  mode: 'pool' | 'bowling' | 'basketball' | 'darts' | 'archery' | 'airhockey';
  onFinish: (score: number, won: boolean) => void;
}) {
  if (mode === 'airhockey') return <ClassicAirHockeyGame onFinish={onFinish} />;
  if (mode === 'pool') return <ClassicPoolGame onFinish={onFinish} />;
  if (mode === 'bowling') return <ClassicBowlingGame onFinish={onFinish} />;
  if (mode === 'darts') return <ClassicDartsGame onFinish={onFinish} />;
  if (mode === 'archery') return <ClassicArcheryGame onFinish={onFinish} />;
  return <ClassicBasketballGame onFinish={onFinish} />;
}

function ClassicBasketballGame({ onFinish }: { onFinish: (score: number, won: boolean) => void }) {
  const [shotsLeft, setShotsLeft] = useState(6);
  const [score, setScore] = useState(0);
  const [note, setNote] = useState('Tap SHOOT when the moving arc aims through the hoop!');
  const [arcAngle, setArcAngle] = useState(0);
  const [ballPos, setBallPos] = useState<{ x: number; y: number } | null>(null);
  const dirRef = useRef(1);

  useEffect(() => {
    if (shotsLeft <= 0) return;
    const id = window.setInterval(() => {
      setArcAngle((a) => {
        const next = a + dirRef.current * 2.4;
        if (next >= 28) dirRef.current = -1;
        if (next <= -28) dirRef.current = 1;
        return next;
      });
    }, 26);
    return () => window.clearInterval(id);
  }, [shotsLeft]);

  const shoot = () => {
    if (shotsLeft <= 0) return;
    const err = Math.abs(arcAngle);
    const pts = err <= 5 ? 35 : err <= 12 ? 20 : err <= 19 ? 10 : 0;
    if (pts >= 20) playGoal();
    else if (pts > 0) playTap();
    else playWrong();
    setBallPos({ x: 225 + arcAngle * 2.2, y: err <= 12 ? 84 : 112 });
    window.setTimeout(() => setBallPos(null), 480);

    setNote(pts === 35 ? 'SWISH! Nothing but net (+35)' : pts === 20 ? 'Clean 2-Pointer! (+20)' : pts === 10 ? 'Off the glass (+10)' : 'Rim out!');
    const nextScore = score + pts;
    const rem = shotsLeft - 1;
    setScore(nextScore);
    setShotsLeft(rem);
    if (rem <= 0) {
      playVictory();
      onFinish(nextScore, nextScore >= 85);
    }
  };

  return (
    <div className="space-y-3 text-center">
      <div className="flex justify-center gap-6 text-xs font-extrabold">
        <span className="text-amber-500">Score: {score}</span>
        <span>Shots: {shotsLeft}</span>
      </div>
      <p className="text-xs font-bold text-cyan-700 dark:text-cyan-400">{note}</p>
      <svg viewBox="0 0 300 180" className="w-72 mx-auto rounded-2xl bg-slate-900 border-2 border-amber-500/40 shadow-lg">
        {/* Backboard & Hoop */}
        <rect x={210} y={40} width={54} height={42} rx={4} fill="#f8fafc" stroke="#ef4444" strokeWidth={2.5} />
        <ellipse cx={225} cy={84} rx={18} ry={5} fill="none" stroke="#f97316" strokeWidth={3.5} />
        <polygon points="210,85 240,85 234,112 216,112" fill="none" stroke="#cbd5e1" strokeWidth={1.5} strokeDasharray="3 2" />
        {/* Shot parabola aim guide */}
        <path
          d={`M 48 148 Q 145 ${30 + arcAngle * 2.2} ${225 + arcAngle * 1.9} 82`}
          fill="none"
          stroke={Math.abs(arcAngle) <= 7 ? '#10b981' : '#38bdf8'}
          strokeWidth={2.2}
          strokeDasharray="5 4"
        />
        {/* Basketball */}
        <circle cx={ballPos ? ballPos.x : 48} cy={ballPos ? ballPos.y : 148} r={12} fill="#f97316" stroke="#7c2d12" strokeWidth={2} />
      </svg>
      <button type="button" onClick={shoot} disabled={shotsLeft <= 0} className="min-h-[48px] px-9 rounded-2xl madss-gradient text-white text-sm font-extrabold disabled:opacity-50">
        🏀 Shoot Jump Shot
      </button>
    </div>
  );
}

function ClassicBowlingGame({ onFinish }: { onFinish: (score: number, won: boolean) => void }) {
  const [framesLeft, setFramesLeft] = useState(5);
  const [score, setScore] = useState(0);
  const [aim, setAim] = useState(0);
  const [downPins, setDownPins] = useState<Set<number>>(new Set());
  const [note, setNote] = useState('Slide lane aim & roll your ball down the wooden alley!');
  const dirRef = useRef(1);

  useEffect(() => {
    if (framesLeft <= 0) return;
    const id = window.setInterval(() => {
      setAim((a) => {
        const next = a + dirRef.current * 2.6;
        if (next >= 44) dirRef.current = -1;
        if (next <= -44) dirRef.current = 1;
        return next;
      });
    }, 30);
    return () => window.clearInterval(id);
  }, [framesLeft]);

  const pinCoords = [
    [140, 74],
    [126, 58], [154, 58],
    [112, 42], [140, 42], [168, 42],
    [98, 26], [126, 26], [154, 26], [182, 26],
  ];

  const bowl = () => {
    if (framesLeft <= 0) return;
    const off = Math.abs(aim);
    const knocked = off <= 7 ? 10 : off <= 16 ? 8 : off <= 26 ? 5 : off <= 36 ? 2 : 0;
    const nextDown = new Set<number>();
    for (let i = 0; i < knocked; i++) nextDown.add(i);
    setDownPins(nextDown);
    if (knocked >= 8) playGoal();
    else if (knocked > 0) playTap();
    else playWrong();

    const pts = knocked === 10 ? 35 : knocked * 3;
    const nextScore = score + pts;
    const rem = framesLeft - 1;
    setScore(nextScore);
    setFramesLeft(rem);
    setNote(knocked === 10 ? 'STRIKE!! All 10 pins smashed!' : knocked === 0 ? 'Gutter ball!' : `Knocked down ${knocked} pins (+${pts})`);
    if (rem <= 0) {
      playVictory();
      onFinish(nextScore, nextScore >= 80);
    } else {
      window.setTimeout(() => setDownPins(new Set()), 750);
    }
  };

  return (
    <div className="space-y-3 text-center">
      <div className="flex justify-center gap-6 text-xs font-extrabold">
        <span className="text-amber-500">Score: {score}</span>
        <span>Frames: {framesLeft}</span>
      </div>
      <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400">{note}</p>
      <svg viewBox="0 0 280 200" className="w-64 mx-auto rounded-2xl bg-slate-950 border-2 border-amber-800 shadow-lg">
        {/* Alley wood lane + gutters */}
        <polygon points="80,14 200,14 244,195 36,195" fill="#d97706" fillOpacity={0.35} stroke="#fbbf24" strokeWidth={1.5} />
        <line x1={140 + aim * 1.4} y1={174} x2={140 + aim * 0.9} y2={35} stroke="#22d3ee" strokeWidth={2} strokeDasharray="5 4" />
        {/* 10 Pins */}
        {pinCoords.map(([px, py], i) =>
          downPins.has(i) ? null : (
            <circle key={i} cx={px} cy={py} r={5.5} fill="#f8fafc" stroke="#ef4444" strokeWidth={1.8} />
          )
        )}
        {/* Bowling Ball */}
        <circle cx={140 + aim * 1.4} cy={174} r={12} fill="#06b6d4" stroke="#ffffff" strokeWidth={2} />
      </svg>
      <button type="button" onClick={bowl} disabled={framesLeft <= 0} className="min-h-[48px] px-9 rounded-2xl madss-gradient text-white text-sm font-extrabold disabled:opacity-50">
        🎳 Roll Bowling Ball
      </button>
    </div>
  );
}

function ClassicDartsGame({ onFinish }: { onFinish: (score: number, won: boolean) => void }) {
  const [dartsLeft, setDartsLeft] = useState(6);
  const [score, setScore] = useState(0);
  const [crossX, setCrossX] = useState(0);
  const [stuck, setStuck] = useState<Array<[number, number]>>([]);
  const [note, setNote] = useState('Lock aim over the inner Red/Green bullseye rings!');
  const dirRef = useRef(1);

  useEffect(() => {
    if (dartsLeft <= 0) return;
    const id = window.setInterval(() => {
      setCrossX((x) => {
        const next = x + dirRef.current * 2.9;
        if (next >= 76) dirRef.current = -1;
        if (next <= -76) dirRef.current = 1;
        return next;
      });
    }, 24);
    return () => window.clearInterval(id);
  }, [dartsLeft]);

  const throwDart = (clickX?: number, clickY?: number) => {
    if (dartsLeft <= 0) return;
    const dx = clickX !== undefined ? clickX - 120 : crossX;
    const dy = clickY !== undefined ? clickY - 120 : Math.sin(crossX * 0.08) * 18;
    const r = Math.hypot(dx, dy);
    const pts = r <= 12 ? 50 : r <= 30 ? 30 : r <= 56 ? 20 : r <= 86 ? 10 : 0;
    if (pts >= 30) playGoal();
    else if (pts > 0) playTap();
    else playWrong();

    setStuck((prev) => [...prev, [120 + dx, 120 + dy]]);
    setNote(pts === 50 ? 'DOUBLE BULLSEYE! (+50)' : pts === 30 ? 'Inner Bull Ring! (+30)' : pts > 0 ? `Board Hit (+${pts})` : 'Missed the board!');
    const nextScore = score + pts;
    const rem = dartsLeft - 1;
    setScore(nextScore);
    setDartsLeft(rem);
    if (rem <= 0) {
      playVictory();
      onFinish(nextScore, nextScore >= 95);
    }
  };

  return (
    <div className="space-y-3 text-center">
      <div className="flex justify-center gap-6 text-xs font-extrabold">
        <span className="text-amber-500">Score: {score}</span>
        <span>Darts Left: {dartsLeft}</span>
      </div>
      <p className="text-xs font-bold text-rose-400">{note}</p>
      <svg
        viewBox="0 0 240 240"
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          throwDart(((e.clientX - rect.left) / rect.width) * 240, ((e.clientY - rect.top) / rect.height) * 240);
        }}
        className="w-60 h-60 mx-auto rounded-full border-4 border-slate-700 bg-slate-950 shadow-xl cursor-crosshair select-none"
      >
        <circle cx={120} cy={120} r={96} fill="#0f172a" stroke="#e2e8f0" strokeWidth={2} />
        <circle cx={120} cy={120} r={84} fill="none" stroke="#ef4444" strokeWidth={8} strokeDasharray="16 16" />
        <circle cx={120} cy={120} r={56} fill="none" stroke="#10b981" strokeWidth={8} strokeDasharray="11 11" />
        <circle cx={120} cy={120} r={28} fill="#10b981" />
        <circle cx={120} cy={120} r={12} fill="#ef4444" stroke="#ffffff" strokeWidth={1.5} />
        {/* Moving crosshair */}
        <circle cx={120 + crossX} cy={120 + Math.sin(crossX * 0.08) * 18} r={7} fill="none" stroke="#38bdf8" strokeWidth={2} />
        {stuck.map(([sx, sy], i) => (
          <circle key={i} cx={sx} cy={sy} r={4} fill="#fbbf24" stroke="#0f172a" strokeWidth={1.5} />
        ))}
      </svg>
      <button type="button" onClick={() => throwDart()} disabled={dartsLeft <= 0} className="min-h-[48px] px-9 rounded-2xl madss-gradient text-white text-sm font-extrabold disabled:opacity-50">
        🎯 Throw Dart
      </button>
    </div>
  );
}

function ClassicArcheryGame({ onFinish }: { onFinish: (score: number, won: boolean) => void }) {
  const [arrowsLeft, setArrowsLeft] = useState(6);
  const [score, setScore] = useState(0);
  const [wind, setWind] = useState(14);
  const [aimX, setAimX] = useState(120);
  const [hits, setHits] = useState<Array<[number, number]>>([]);
  const [note, setNote] = useState('Compensate aim for crosswind & tap Loose Arrow!');

  const loose = () => {
    if (arrowsLeft <= 0) return;
    const landX = aimX + wind;
    const landY = 115 + (Math.random() - 0.5) * 14;
    const dist = Math.hypot(landX - 120, landY - 120);
    const pts = dist <= 14 ? 40 : dist <= 32 ? 25 : dist <= 54 ? 15 : dist <= 78 ? 8 : 0;
    if (pts >= 25) playGoal();
    else if (pts > 0) playTap();
    else playWrong();

    setHits((prev) => [...prev, [landX, landY]]);
    setNote(pts === 40 ? 'PERFECT 10 X-RING!' : pts > 0 ? `Arrow scored +${pts}` : 'Blewn wide by crosswind!');
    setWind(Math.round((Math.random() - 0.5) * 44));
    const nextScore = score + pts;
    const rem = arrowsLeft - 1;
    setScore(nextScore);
    setArrowsLeft(rem);
    if (rem <= 0) {
      playVictory();
      onFinish(nextScore, nextScore >= 95);
    }
  };

  return (
    <div className="space-y-3 text-center">
      <div className="flex justify-center gap-4 text-xs font-extrabold">
        <span className="text-amber-500">Score: {score}</span>
        <span className="text-cyan-400">Wind: {wind >= 0 ? `→ +${wind}` : `← ${wind}`}</span>
        <span>Arrows: {arrowsLeft}</span>
      </div>
      <p className="text-xs font-bold text-amber-400">{note}</p>
      <svg viewBox="0 0 240 240" className="w-56 h-56 mx-auto rounded-2xl bg-slate-900 border-2 border-amber-500/40 shadow-lg select-none">
        <circle cx={120} cy={120} r={86} fill="#f8fafc" />
        <circle cx={120} cy={120} r={68} fill="#0f172a" />
        <circle cx={120} cy={120} r={50} fill="#0ea5e9" />
        <circle cx={120} cy={120} r={32} fill="#ef4444" />
        <circle cx={120} cy={120} r={14} fill="#fbbf24" />
        <circle cx={aimX} cy={120} r={8} fill="none" stroke="#10b981" strokeWidth={2.5} />
        {hits.map(([hx, hy], i) => (
          <circle key={i} cx={hx} cy={hy} r={4} fill="#10b981" stroke="#ffffff" strokeWidth={1.5} />
        ))}
      </svg>
      <div className="max-w-xs mx-auto space-y-2">
        <label className="flex items-center gap-2 text-xs font-bold">
          <span>Aim Left/Right</span>
          <input type="range" min={50} max={190} value={aimX} onChange={(e) => setAimX(Number(e.target.value))} className="flex-1" />
        </label>
        <button type="button" onClick={loose} disabled={arrowsLeft <= 0} className="w-full min-h-[46px] rounded-2xl madss-gradient text-white text-sm font-extrabold disabled:opacity-50">
          🏹 Loose Arrow
        </button>
      </div>
    </div>
  );
}

function ClassicPoolGame({ onFinish }: { onFinish: (score: number, won: boolean) => void }) {
  const [shotsLeft, setShotsLeft] = useState(6);
  const [score, setScore] = useState(0);
  const [angleDeg, setAngleDeg] = useState(-14);
  const [balls, setBalls] = useState([
    { id: 1, x: 140, y: 80, color: '#fbbf24', potted: false },
    { id: 2, x: 112, y: 62, color: '#3b82f6', potted: false },
    { id: 3, x: 168, y: 62, color: '#ef4444', potted: false },
    { id: 8, x: 140, y: 52, color: '#0f172a', potted: false },
    { id: 9, x: 86, y: 92, color: '#10b981', potted: false },
  ]);
  const [note, setNote] = useState('Rotate your cue stick to sink colored balls into corner pockets!');

  const shoot = () => {
    if (shotsLeft <= 0) return;
    const rad = (angleDeg * Math.PI) / 180;
    const dx = Math.sin(rad);
    const dy = -Math.cos(rad);
    let potted = 0;
    const nextBalls = balls.map((b) => {
      if (b.potted) return b;
      const vx = b.x - 140;
      const vy = b.y - 165;
      const proj = vx * dx + vy * dy;
      const perp = Math.abs(vx * dy - vy * dx);
      if (proj > 10 && perp < 24) {
        potted += 1;
        return { ...b, potted: true };
      }
      return b;
    });

    if (potted > 0) playPocket();
    else playTap();
    const pts = potted * 35;
    const nextScore = score + pts;
    const rem = shotsLeft - 1;
    setBalls(nextBalls);
    setScore(nextScore);
    setShotsLeft(rem);
    setNote(potted > 0 ? `Pocketed ${potted} ball(s)! (+${pts})` : 'Ball glanced off cushion — adjust cue angle!');
    if (nextBalls.every((b) => b.potted) || rem <= 0) {
      playVictory();
      onFinish(nextScore, nextScore >= 70);
    }
  };

  return (
    <div className="space-y-3 text-center">
      <div className="flex justify-center gap-6 text-xs font-extrabold">
        <span className="text-amber-500">Score: {score}</span>
        <span>Shots: {shotsLeft}</span>
      </div>
      <p className="text-xs font-bold text-emerald-400">{note}</p>
      <svg viewBox="0 0 280 200" className="w-72 mx-auto rounded-2xl border-8 border-amber-900 bg-emerald-800 shadow-xl select-none">
        {[16, 264].map((px) => [16, 184].map((py) => (
          <circle key={`${px}-${py}`} cx={px} cy={py} r={12} fill="#0f172a" />
        )))}
        <line
          x1={140}
          y1={165}
          x2={140 + Math.sin((angleDeg * Math.PI) / 180) * 140}
          y2={165 - Math.cos((angleDeg * Math.PI) / 180) * 140}
          stroke="#67e8f9"
          strokeWidth={1.8}
          strokeDasharray="4 4"
        />
        {balls.filter((b) => !b.potted).map((b) => (
          <circle key={b.id} cx={b.x} cy={b.y} r={9} fill={b.color} stroke="#ffffff" strokeWidth={1.5} />
        ))}
        <circle cx={140} cy={165} r={9} fill="#ffffff" stroke="#cbd5e1" strokeWidth={1.5} />
      </svg>
      <div className="max-w-xs mx-auto space-y-2">
        <label className="flex items-center gap-2 text-xs font-bold">
          <span>Cue Angle ({angleDeg}°)</span>
          <input type="range" min={-52} max={52} value={angleDeg} onChange={(e) => setAngleDeg(Number(e.target.value))} className="flex-1" />
        </label>
        <button type="button" onClick={shoot} disabled={shotsLeft <= 0} className="w-full min-h-[46px] rounded-2xl madss-gradient text-white text-sm font-extrabold disabled:opacity-50">
          🎱 Break / Shoot Cue
        </button>
      </div>
    </div>
  );
}

function ClassicAirHockeyGame({ onFinish }: { onFinish: (score: number, won: boolean) => void }) {
  const [youGoals, setYouGoals] = useState(0);
  const [aiGoals, setAiGoals] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const finishedRef = useRef(false);
  const stateRef = useRef({
    px: 130, py: 130, pvx: 3.1, pvy: 3.4,
    mx: 130, my: 220,
    ax: 130, ay: 40,
    yScore: 0, aScore: 0,
  });

  useEffect(() => {
    let raf = 0;
    const step = () => {
      const c = canvasRef.current;
      if (c && !finishedRef.current) {
        const ctx = c.getContext('2d');
        const st = stateRef.current;
        if (ctx) {
          st.px += st.pvx;
          st.py += st.pvy;

          if (st.px < 12) { st.px = 12; st.pvx = Math.abs(st.pvx); playTap(); }
          if (st.px > 248) { st.px = 248; st.pvx = -Math.abs(st.pvx); playTap(); }

          // AI striker defense
          st.ax += Math.max(-3.1, Math.min(3.1, st.px - st.ax));
          st.ax = Math.max(30, Math.min(230, st.ax));

          // Collisions with user mallet & AI mallet
          for (const [hx, hy, isUser] of [[st.mx, st.my, true], [st.ax, st.ay, false]] as const) {
            const dx = st.px - hx;
            const dy = st.py - hy;
            const dist = Math.hypot(dx, dy);
            if (dist < 26 && dist > 0.1) {
              const nx = dx / dist;
              const ny = dy / dist;
              const spd = Math.min(6.4, Math.hypot(st.pvx, st.pvy) * 1.04 + 0.25);
              st.pvx = nx * spd;
              st.pvy = ny * spd;
              st.px = hx + nx * 27;
              st.py = hy + ny * 27;
              if (isUser) playCorrect();
              else playTap();
            }
          }

          // Top / bottom goals vs walls
          if (st.py < 10) {
            if (st.px > 82 && st.px < 178) {
              st.yScore += 1;
              setYouGoals(st.yScore);
              playGoal();
              st.px = 130; st.py = 130; st.pvx = 2.6; st.pvy = 3.2;
              if (st.yScore >= 4) {
                finishedRef.current = true;
                playVictory();
                onFinish(st.yScore * 45 + 20, true);
              }
            } else {
              st.py = 10; st.pvy = Math.abs(st.pvy);
            }
          } else if (st.py > 250) {
            if (st.px > 82 && st.px < 178) {
              st.aScore += 1;
              setAiGoals(st.aScore);
              playWrong();
              st.px = 130; st.py = 130; st.pvx = -2.6; st.pvy = -3.2;
              if (st.aScore >= 4) {
                finishedRef.current = true;
                playGameOver();
                onFinish(st.yScore * 25 + 20, false);
              }
            } else {
              st.py = 250; st.pvy = -Math.abs(st.pvy);
            }
          }

          // Render neon rink
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(0, 0, 260, 260);
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(0, 130); ctx.lineTo(260, 130); ctx.stroke();
          ctx.beginPath(); ctx.arc(130, 130, 34, 0, Math.PI * 2); ctx.stroke();
          // Goals
          ctx.fillStyle = '#10b981'; ctx.fillRect(82, 0, 96, 6);
          ctx.fillStyle = '#f43f5e'; ctx.fillRect(82, 254, 96, 6);
          // AI Mallet
          ctx.fillStyle = '#f43f5e'; ctx.beginPath(); ctx.arc(st.ax, st.ay, 16, 0, Math.PI * 2); ctx.fill();
          // Player Mallet
          ctx.fillStyle = '#06b6d4'; ctx.beginPath(); ctx.arc(st.mx, st.my, 16, 0, Math.PI * 2); ctx.fill();
          // Puck
          ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(st.px, st.py, 10, 0, Math.PI * 2); ctx.fill();
        }
      }
      raf = window.requestAnimationFrame(step);
    };
    raf = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(raf);
  }, [onFinish]);

  const moveMallet = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 260;
    const y = ((e.clientY - rect.top) / rect.height) * 260;
    stateRef.current.mx = Math.max(20, Math.min(240, x));
    stateRef.current.my = Math.max(145, Math.min(242, y));
  };

  return (
    <div className="space-y-3 text-center">
      <div className="flex justify-center gap-6 text-xs font-extrabold">
        <span className="text-cyan-400">YOU: {youGoals} / 4</span>
        <span className="text-rose-400">BOT: {aiGoals} / 4</span>
      </div>
      <p className="text-[11px] font-bold text-slate-400">Drag or move inside the bottom half to smash the puck into the green goal!</p>
      <canvas
        ref={canvasRef}
        width={260}
        height={260}
        onPointerMove={moveMallet}
        onPointerDown={moveMallet}
        className="mx-auto w-64 h-64 rounded-2xl border-4 border-cyan-500/60 shadow-xl touch-none cursor-none"
      />
    </div>
  );
}
