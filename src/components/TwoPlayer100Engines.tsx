import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GraduationCap, Lightbulb, RotateCcw, Users } from 'lucide-react';
import {
  TWO_PLAYER_100_GAMES,
  type TwoPlayerGameMeta,
} from '../data/twoPlayer100Catalog';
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
  playCoachTip,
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
  AirHockey2P,
  Battleship2P,
  MemoryPairs2P,
  Pong2P,
} from './TwoPlayerBonusGames';
import { GameBotCoachBanner } from './GameBotCoachBanner';
import { getBotPersona } from '../lib/botPersonas';

export type TwoPlayerPlayStyle = 'coach' | 'local';

interface TwoPlayer100EnginesProps {
  gameId: string;
  initialMode?: TwoPlayerPlayStyle;
  onFinish: (gameId: string, title: string, score: number, xp: number, coins: number) => void;
  onExit: () => void;
}

interface SubEngineProps {
  meta: TwoPlayerGameMeta;
  mode: TwoPlayerPlayStyle;
  showHints: boolean;
  onCoachMessage: (msg: string) => void;
  onComplete: (winner: 1 | 2 | 'draw', p1Score: number) => void;
}

export function TwoPlayer100Engines({
  gameId,
  initialMode = 'coach',
  onFinish,
  onExit,
}: TwoPlayer100EnginesProps) {
  const meta: TwoPlayerGameMeta = useMemo(
    () => TWO_PLAYER_100_GAMES.find((g) => g.id === gameId) ?? TWO_PLAYER_100_GAMES[0],
    [gameId]
  );

  const [mode, setMode] = useState<TwoPlayerPlayStyle>(initialMode);
  const [showHints, setShowHints] = useState<boolean>(true);
  const [coachMessage, setCoachMessage] = useState<string>(meta.coachSummary);
  const [sessionSeed, setSessionSeed] = useState(0);
  const botPersona = useMemo(() => getBotPersona(meta.id, '2p', meta.title), [meta.id, meta.title]);

  useEffect(() => {
    setCoachMessage(meta.coachSummary);
  }, [meta]);

  const handleComplete = useCallback(
    (winner: 1 | 2 | 'draw', p1Score: number) => {
      const won = winner === 1;
      const base = Math.max(20, Math.round(p1Score));
      const xp = won ? Math.min(85, Math.max(26, Math.round(base * 0.45))) : winner === 'draw' ? 22 : 15;
      const coins = won ? Math.min(45, Math.max(12, Math.round(xp * 0.5))) : 7;
      onFinish(meta.id, `${meta.title} (${mode === 'coach' ? 'Coach' : '2P'})`, base, xp, coins);
    },
    [meta.id, meta.title, mode, onFinish]
  );

  return (
    <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6 space-y-4">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              playTap();
              onExit();
            }}
            className="min-h-[38px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-700"
          >
            ← Back
          </button>
          <button
            type="button"
            onClick={() => {
              playTap();
              setSessionSeed((s) => s + 1);
            }}
            className="min-h-[38px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold inline-flex items-center gap-1 hover:bg-slate-200 dark:hover:bg-slate-700"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restart
          </button>
        </div>

        <div className="text-right">
          <p className="text-sm font-extrabold flex items-center justify-end gap-1.5">
            <span>{meta.emoji}</span>
            <span>{meta.title}</span>
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">{meta.desc}</p>
        </div>
      </div>

      {/* Mode Switcher: Teach & Play vs 2-Player Local Duel */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-1.5 rounded-2xl bg-slate-100 dark:bg-slate-800/80">
        <div className="flex flex-1 min-w-[230px] gap-1">
          <button
            type="button"
            onClick={() => {
              playCoachTip();
              setMode('coach');
              setSessionSeed((s) => s + 1);
            }}
            className={`flex-1 min-h-[40px] px-3 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition ${
              mode === 'coach'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <GraduationCap className="h-4 w-4 shrink-0" />
            Teach &amp; Play ({botPersona.name})
          </button>
          <button
            type="button"
            onClick={() => {
              playTap();
              setMode('local');
              setSessionSeed((s) => s + 1);
            }}
            className={`flex-1 min-h-[40px] px-3 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition ${
              mode === 'local'
                ? 'bg-teal-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Users className="h-4 w-4 shrink-0" />
            2P Local Duel
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            playCoachTip();
            setShowHints((v) => !v);
          }}
          className={`min-h-[38px] px-3 rounded-xl text-[11px] font-bold inline-flex items-center gap-1.5 border transition ${
            showHints
              ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500'
          }`}
        >
          <Lightbulb className="h-3.5 w-3.5" />
          Coach Hints {showHints ? 'ON' : 'OFF'}
        </button>
      </div>

      {/* Named Bot Coach + Interactive Teach & Play */}
      {showHints && (
        <GameBotCoachBanner
          gameId={meta.id}
          mode="2p"
          title={meta.title}
          liveHint={coachMessage}
          defaultExpanded={mode === 'coach'}
        />
      )}

      {/* Engine Render Keyed by sessionSeed + mode */}
      <div key={`${meta.id}-${mode}-${sessionSeed}`}>
        {meta.engine === 'chess_2p' && (
          <Chess2PEngine
            meta={meta}
            mode={mode}
            showHints={showHints}
            onCoachMessage={setCoachMessage}
            onComplete={handleComplete}
          />
        )}
        {meta.engine === 'checkers_2p' && (
          <Checkers2PEngine
            meta={meta}
            mode={mode}
            showHints={showHints}
            onCoachMessage={setCoachMessage}
            onComplete={handleComplete}
          />
        )}
        {meta.engine === 'connect4_2p' && (
          <Connect42PEngine
            meta={meta}
            mode={mode}
            showHints={showHints}
            onCoachMessage={setCoachMessage}
            onComplete={handleComplete}
          />
        )}
        {meta.engine === 'ttt_2p' && (
          <GridXO2PEngine
            meta={meta}
            mode={mode}
            showHints={showHints}
            onCoachMessage={setCoachMessage}
            onComplete={handleComplete}
          />
        )}
        {meta.engine === 'reversi_2p' && (
          <Reversi2PEngine
            meta={meta}
            mode={mode}
            showHints={showHints}
            onCoachMessage={setCoachMessage}
            onComplete={handleComplete}
          />
        )}
        {meta.engine === 'mancala_2p' && (
          <Mancala2PEngine
            meta={meta}
            mode={mode}
            showHints={showHints}
            onCoachMessage={setCoachMessage}
            onComplete={handleComplete}
          />
        )}
        {meta.engine === 'dots_2p' && (
          <DotsBoxes2PEngine
            meta={meta}
            mode={mode}
            showHints={showHints}
            onCoachMessage={setCoachMessage}
            onComplete={handleComplete}
          />
        )}
        {meta.engine === 'nim_2p' && (
          <Nim2PEngine
            meta={meta}
            mode={mode}
            showHints={showHints}
            onCoachMessage={setCoachMessage}
            onComplete={handleComplete}
          />
        )}
        {meta.engine === 'ludo_2p' && (
          <Ludo2PEngine
            meta={meta}
            mode={mode}
            showHints={showHints}
            onCoachMessage={setCoachMessage}
            onComplete={handleComplete}
          />
        )}
        {meta.engine === 'cricket_2p' && (
          <Cricket2PEngine
            meta={meta}
            mode={mode}
            showHints={showHints}
            onCoachMessage={setCoachMessage}
            onComplete={handleComplete}
          />
        )}
        {meta.engine === 'football_2p' && (
          <Football2PEngine
            meta={meta}
            mode={mode}
            showHints={showHints}
            onCoachMessage={setCoachMessage}
            onComplete={handleComplete}
          />
        )}
        {meta.engine === 'carrom_2p' && (
          <Carrom2PEngine
            meta={meta}
            mode={mode}
            showHints={showHints}
            onCoachMessage={setCoachMessage}
            onComplete={handleComplete}
          />
        )}
        {meta.engine === 'math_duel_2p' && (
          <MathDuel2PEngine
            meta={meta}
            mode={mode}
            showHints={showHints}
            onCoachMessage={setCoachMessage}
            onComplete={handleComplete}
          />
        )}
        {meta.engine === 'reflex_2p' && (
          <Reflex2PEngine
            meta={meta}
            mode={mode}
            showHints={showHints}
            onCoachMessage={setCoachMessage}
            onComplete={handleComplete}
          />
        )}
        {meta.engine === 'tug_2p' && (
          <Tug2PEngine
            meta={meta}
            mode={mode}
            showHints={showHints}
            onCoachMessage={setCoachMessage}
            onComplete={handleComplete}
          />
        )}
        {meta.engine === 'airhockey_2p' && (
          <AirHockey2P
            mode={mode}
            showHints={showHints}
            onCoachMessage={setCoachMessage}
            onComplete={handleComplete}
          />
        )}
        {meta.engine === 'pong_2p' && (
          <Pong2P
            mode={mode}
            showHints={showHints}
            onCoachMessage={setCoachMessage}
            onComplete={handleComplete}
          />
        )}
        {meta.engine === 'battleship_2p' && (
          <Battleship2P
            mode={mode}
            showHints={showHints}
            onCoachMessage={setCoachMessage}
            onComplete={handleComplete}
          />
        )}
        {meta.engine === 'memory_2p' && (
          <MemoryPairs2P
            mode={mode}
            showHints={showHints}
            onCoachMessage={setCoachMessage}
            onComplete={handleComplete}
          />
        )}
        {meta.engine === 'rps_2p' && (
          <Rps2PEngine
            meta={meta}
            mode={mode}
            showHints={showHints}
            onCoachMessage={setCoachMessage}
            onComplete={handleComplete}
          />
        )}
        {meta.engine === 'war_cards_2p' && (
          <WarCards2PEngine
            meta={meta}
            mode={mode}
            showHints={showHints}
            onCoachMessage={setCoachMessage}
            onComplete={handleComplete}
          />
        )}
        {meta.engine === 'dice_duel_2p' && (
          <DiceDuel2PEngine
            meta={meta}
            mode={mode}
            showHints={showHints}
            onCoachMessage={setCoachMessage}
            onComplete={handleComplete}
          />
        )}
      </div>
    </div>
  );
}

// =========================================================================
// 1. CHESS 2P & COACH
// =========================================================================
function Chess2PEngine({ mode, showHints, onCoachMessage, onComplete }: SubEngineProps) {
  const [board, setBoard] = useState<ChessPiece[][]>(initialChessBoard);
  const [whiteTurn, setWhiteTurn] = useState(true);
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [caps, setCaps] = useState({ p1: 0, p2: 0 });
  const [done, setDone] = useState(false);

  const legalMoves = useMemo(() => getLegalChessMoves(board, whiteTurn), [board, whiteTurn]);
  const coachMove = useMemo(() => {
    if (!showHints || done) return null;
    if (mode === 'coach' && !whiteTurn) return null;
    return pickBestChessMove(board, whiteTurn);
  }, [board, whiteTurn, showHints, done, mode]);

  useEffect(() => {
    if (coachMove?.reason) {
      onCoachMessage(
        `${whiteTurn ? 'P1 White' : 'P2 Black'} Best Move: move from (${8 - coachMove.fr},${String.fromCharCode(97 + coachMove.fc)}) to (${8 - coachMove.tr},${String.fromCharCode(97 + coachMove.tc)}) — ${coachMove.reason}`
      );
    }
  }, [coachMove, whiteTurn, onCoachMessage]);

  useEffect(() => {
    if (mode !== 'coach' || whiteTurn || done) return;
    const t = window.setTimeout(() => {
      const mv = pickBestChessMove(board, false);
      if (!mv) {
        setDone(true);
        playVictory();
        onComplete(1, 140 + caps.p1 * 20);
        return;
      }
      const { next, captured } = applyChessMove(board, mv);
      playChessMove();
      setBoard(next);
      if (captured) setCaps((c) => ({ ...c, p2: c.p2 + 1 }));
      if (captured === 'K') {
        setDone(true);
        playGameOver();
        onCoachMessage('Coach Bot captured your King! Watch undefended back-rank diagonals next game.');
        onComplete(2, 55 + caps.p1 * 12);
        return;
      }
      setWhiteTurn(true);
    }, 520);
    return () => window.clearTimeout(t);
  }, [mode, whiteTurn, done, board, caps.p1, onCoachMessage, onComplete]);

  const selectedTargets = useMemo(() => {
    if (!selected) return new Set<string>();
    return new Set(
      legalMoves.filter((m) => m.fr === selected[0] && m.fc === selected[1]).map((m) => `${m.tr}-${m.tc}`)
    );
  }, [legalMoves, selected]);

  const tapCell = (r: number, c: number) => {
    if (done || (mode === 'coach' && !whiteTurn)) return;
    const piece = board[r][c];
    if (selected) {
      const mv = legalMoves.find((m) => m.fr === selected[0] && m.fc === selected[1] && m.tr === r && m.tc === c);
      if (mv) {
        const { next, captured } = applyChessMove(board, mv);
        playChessMove();
        setBoard(next);
        setSelected(null);
        const nextCaps = {
          p1: whiteTurn && captured ? caps.p1 + 1 : caps.p1,
          p2: !whiteTurn && captured ? caps.p2 + 1 : caps.p2,
        };
        setCaps(nextCaps);
        if (captured === 'k' || captured === 'K') {
          setDone(true);
          const winner: 1 | 2 = captured === 'k' ? 1 : 2;
          playVictory();
          onComplete(winner, 150 + nextCaps.p1 * 20);
          return;
        }
        setWhiteTurn(!whiteTurn);
        return;
      }
    }
    if (piece && isWhitePiece(piece) === whiteTurn) {
      playTap();
      setSelected([r, c]);
    } else {
      setSelected(null);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs font-bold">
        <span className={whiteTurn ? 'text-indigo-600 dark:text-cyan-300' : 'text-rose-500'}>
          {done
            ? 'Match Complete'
            : whiteTurn
              ? 'Turn: Player 1 (White ♔)'
              : mode === 'coach'
                ? 'Coach Bot (Black ♚) thinking…'
                : 'Turn: Player 2 (Black ♚)'}
        </span>
        <span className="font-mono text-slate-500">
          Captures P1:{caps.p1} · {mode === 'coach' ? 'Bot' : 'P2'}:{caps.p2}
        </span>
      </div>

      <div className="grid grid-cols-8 max-w-[360px] mx-auto rounded-2xl overflow-hidden border-2 border-slate-700">
        {board.map((row, r) =>
          row.map((cell, c) => {
            const darkSq = (r + c) % 2 === 1;
            const isSel = selected?.[0] === r && selected?.[1] === c;
            const isLegal = selectedTargets.has(`${r}-${c}`);
            const isCoachFrom = showHints && coachMove?.fr === r && coachMove?.fc === c;
            const isCoachTo = showHints && coachMove?.tr === r && coachMove?.tc === c;
            return (
              <button
                key={`${r}-${c}`}
                type="button"
                onClick={() => tapCell(r, c)}
                className={`aspect-square flex items-center justify-center text-2xl sm:text-[26px] select-none transition relative ${
                  darkSq ? 'bg-slate-600/85' : 'bg-amber-50 dark:bg-slate-300'
                } ${isSel ? 'ring-2 ring-inset ring-cyan-400 bg-cyan-200/70' : ''} ${
                  isCoachFrom ? 'ring-2 ring-inset ring-amber-400' : ''
                } ${isCoachTo ? 'ring-2 ring-inset ring-emerald-400 bg-emerald-300/50' : ''}`}
              >
                {cell ? (
                  <span className={isWhitePiece(cell) ? 'text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]' : 'text-slate-950'}>
                    {CHESS_GLYPHS[cell]}
                  </span>
                ) : isLegal ? (
                  <span className="h-2.5 w-2.5 rounded-full bg-cyan-500/80" />
                ) : null}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}

// =========================================================================
// 2. CHECKERS 2P & COACH
// =========================================================================
function Checkers2PEngine({ mode, showHints, onCoachMessage, onComplete }: SubEngineProps) {
  const [board, setBoard] = useState<CheckerCell[][]>(initialCheckersBoard);
  const [turn, setTurn] = useState<1 | 2>(1);
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [done, setDone] = useState(false);

  const legal = useMemo(() => getLegalCheckerMoves(board, turn), [board, turn]);
  const coachMv = useMemo(() => {
    if (!showHints || done) return null;
    if (mode === 'coach' && turn === 2) return null;
    return pickBestCheckerMove(board, turn);
  }, [board, turn, showHints, done, mode]);

  useEffect(() => {
    if (coachMv?.reason) {
      onCoachMessage(`Coach Tip (P${turn}): ${coachMv.reason} Highlighted in emerald.`);
    }
  }, [coachMv, turn, onCoachMessage]);

  const countPieces = (b: CheckerCell[][]) => {
    let p1 = 0;
    let p2 = 0;
    for (const row of b) for (const v of row) { if (v === 1 || v === 3) p1++; if (v === 2 || v === 4) p2++; }
    return { p1, p2 };
  };

  useEffect(() => {
    if (mode !== 'coach' || turn !== 2 || done) return;
    const t = window.setTimeout(() => {
      const mv = pickBestCheckerMove(board, 2);
      if (!mv) {
        setDone(true);
        playVictory();
        onComplete(1, 140);
        return;
      }
      const next = board.map((r) => [...r]);
      let piece = next[mv.fr][mv.fc];
      if (mv.tr === 7) piece = 4;
      next[mv.tr][mv.tc] = piece;
      next[mv.fr][mv.fc] = 0;
      if (mv.capR !== undefined && mv.capC !== undefined) next[mv.capR][mv.capC] = 0;
      playChessMove();
      setBoard(next);
      const { p1 } = countPieces(next);
      if (p1 === 0 || getLegalCheckerMoves(next, 1).length === 0) {
        setDone(true);
        playGameOver();
        onComplete(2, 50);
        return;
      }
      setTurn(1);
    }, 450);
    return () => window.clearTimeout(t);
  }, [mode, turn, done, board, onComplete]);

  const tapCell = (r: number, c: number) => {
    if (done || (mode === 'coach' && turn === 2)) return;
    if (selected) {
      const mv = legal.find((m) => m.fr === selected[0] && m.fc === selected[1] && m.tr === r && m.tc === c);
      if (mv) {
        const next = board.map((row) => [...row]);
        let piece = next[mv.fr][mv.fc];
        if (turn === 1 && mv.tr === 0) piece = 3;
        if (turn === 2 && mv.tr === 7) piece = 4;
        next[mv.tr][mv.tc] = piece;
        next[mv.fr][mv.fc] = 0;
        if (mv.capR !== undefined && mv.capC !== undefined) next[mv.capR][mv.capC] = 0;
        playChessMove();
        setBoard(next);
        setSelected(null);
        const { p1, p2 } = countPieces(next);
        const nextPlayer: 1 | 2 = turn === 1 ? 2 : 1;
        if (p1 === 0 || p2 === 0 || getLegalCheckerMoves(next, nextPlayer).length === 0) {
          setDone(true);
          playVictory();
          onComplete(turn, 140 + (p1 - p2) * 10);
          return;
        }
        setTurn(nextPlayer);
        return;
      }
    }
    const mine = turn === 1 ? board[r][c] === 1 || board[r][c] === 3 : board[r][c] === 2 || board[r][c] === 4;
    if (mine) {
      playTap();
      setSelected([r, c]);
    } else {
      setSelected(null);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs font-bold">
        <span>{done ? 'Game Finished!' : turn === 1 ? 'P1 Red Turn' : mode === 'coach' ? 'Coach Bot Dark Turn…' : 'P2 Dark Turn'}</span>
        <span className="text-slate-500">Mandatory jumps active</span>
      </div>
      <div className="grid grid-cols-8 max-w-[340px] mx-auto rounded-2xl overflow-hidden border-2 border-slate-700">
        {board.map((row, r) =>
          row.map((cell, c) => {
            const dark = (r + c) % 2 === 1;
            const isSel = selected?.[0] === r && selected?.[1] === c;
            const isTarget = selected && legal.some((m) => m.fr === selected[0] && m.fc === selected[1] && m.tr === r && m.tc === c);
            const isCoach = showHints && coachMv && ((coachMv.fr === r && coachMv.fc === c) || (coachMv.tr === r && coachMv.tc === c));
            return (
              <button
                key={`${r}-${c}`}
                type="button"
                onClick={() => tapCell(r, c)}
                className={`aspect-square flex items-center justify-center transition ${
                  dark ? 'bg-slate-800' : 'bg-amber-100 dark:bg-slate-300'
                } ${isSel ? 'ring-2 ring-inset ring-cyan-400' : ''} ${
                  isCoach ? 'ring-2 ring-inset ring-emerald-400 bg-emerald-900/40' : ''
                }`}
              >
                {cell !== 0 ? (
                  <span
                    className={`h-7 w-7 rounded-full border-2 flex items-center justify-center text-[11px] font-black shadow ${
                      cell === 1 || cell === 3
                        ? 'bg-rose-500 border-rose-200 text-white'
                        : 'bg-slate-950 border-slate-400 text-amber-300'
                    }`}
                  >
                    {cell === 3 || cell === 4 ? '♛' : ''}
                  </span>
                ) : isTarget ? (
                  <span className="h-3 w-3 rounded-full bg-cyan-400" />
                ) : null}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}

// =========================================================================
// 3. CONNECT 4 (5/7/8 COLS) 2P & COACH
// =========================================================================
function Connect42PEngine({ meta, mode, showHints, onCoachMessage, onComplete }: SubEngineProps) {
  const cols = meta.id.includes('8') ? 8 : meta.id.includes('connect3') ? 5 : 7;
  const rows = 6;
  const winLen = meta.id.includes('connect3') ? 3 : 4;

  const [grid, setGrid] = useState<number[][]>(() => Array.from({ length: rows }, () => Array(cols).fill(0)));
  const [turn, setTurn] = useState<1 | 2>(1);
  const [winner, setWinner] = useState<0 | 1 | 2 | 'draw'>(0);

  const coachHint = useMemo(() => {
    if (!showHints || winner !== 0) return null;
    if (mode === 'coach' && turn === 2) return null;
    return pickBestConnectCol(grid, turn, winLen);
  }, [grid, turn, winLen, showHints, winner, mode]);

  useEffect(() => {
    if (coachHint) onCoachMessage(`P${turn} Recommendation: ${coachHint.reason}`);
  }, [coachHint, turn, onCoachMessage]);

  const dropInCol = useCallback(
    (c: number, player: 1 | 2) => {
      let targetR = -1;
      for (let r = rows - 1; r >= 0; r--) {
        if (grid[r][c] === 0) {
          targetR = r;
          break;
        }
      }
      if (targetR === -1) return;
      const next = grid.map((r) => [...r]);
      next[targetR][c] = player;
      playPocket();
      setGrid(next);

      const w = findConnectWinner(next, winLen);
      if (w === 1 || w === 2) {
        setWinner(w);
        if (w === 1) playVictory();
        else playGameOver();
        onComplete(w, w === 1 ? 120 : 50);
        return;
      }
      const full = next[0].every((v) => v !== 0);
      if (full) {
        setWinner('draw');
        onComplete('draw', 70);
        return;
      }
      setTurn(player === 1 ? 2 : 1);
    },
    [grid, rows, winLen, onComplete]
  );

  useEffect(() => {
    if (mode !== 'coach' || turn !== 2 || winner !== 0) return;
    const t = window.setTimeout(() => {
      const pick = pickBestConnectCol(grid, 2, winLen);
      if (pick) dropInCol(pick.col, 2);
    }, 450);
    return () => window.clearTimeout(t);
  }, [mode, turn, winner, grid, winLen, dropInCol]);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs font-bold">
        <span>
          {winner === 1
            ? '🏆 Player 1 (Amber) Wins!'
            : winner === 2
              ? `🏆 ${mode === 'coach' ? 'Coach Bot' : 'Player 2'} (Rose) Wins!`
              : winner === 'draw'
                ? 'Draw Game!'
                : turn === 1
                  ? 'P1 Amber Drop'
                  : mode === 'coach'
                    ? 'Coach Bot dropping…'
                    : 'P2 Rose Drop'}
        </span>
        <span className="text-slate-500">Connect {winLen}</span>
      </div>

      <div className="max-w-[360px] mx-auto rounded-2xl bg-indigo-700 p-2.5 shadow-inner space-y-1.5">
        {/* Column drop buttons */}
        <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {Array.from({ length: cols }, (_, c) => {
            const suggested = showHints && coachHint?.col === c;
            return (
              <button
                key={c}
                type="button"
                disabled={winner !== 0 || (mode === 'coach' && turn === 2) || grid[0][c] !== 0}
                onClick={() => dropInCol(c, turn)}
                className={`min-h-[34px] rounded-lg text-[11px] font-black transition ${
                  suggested
                    ? 'bg-emerald-400 text-slate-950 shadow'
                    : 'bg-indigo-600 hover:bg-indigo-500 text-white/90 disabled:opacity-40'
                }`}
              >
                {suggested ? '★' : '▼'}
              </button>
            );
          })}
        </div>
        {grid.map((row, r) => (
          <div key={r} className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
            {row.map((val, c) => (
              <button
                key={`${r}-${c}`}
                type="button"
                disabled={winner !== 0 || (mode === 'coach' && turn === 2)}
                onClick={() => dropInCol(c, turn)}
                className={`aspect-square rounded-full border-2 transition-all ${
                  val === 1
                    ? 'bg-amber-400 border-amber-200 shadow'
                    : val === 2
                      ? 'bg-rose-500 border-rose-200 shadow'
                      : 'bg-slate-900/75 border-indigo-900'
                }`}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

// =========================================================================
// 4. GRID X-O / GOMOKU 2P & COACH
// =========================================================================
function GridXO2PEngine({ meta, mode, showHints, onCoachMessage, onComplete }: SubEngineProps) {
  const size = meta.id.includes('6') ? 6 : meta.id.includes('5') ? 5 : meta.id.includes('4') || meta.id.includes('cyber') || meta.id.includes('logic') ? 4 : 3;
  const winLen = size >= 4 ? 4 : 3;

  const [grid, setGrid] = useState<number[][]>(() => Array.from({ length: size }, () => Array(size).fill(0)));
  const [turn, setTurn] = useState<1 | 2>(1);
  const [winner, setWinner] = useState<0 | 1 | 2 | 'draw'>(0);

  const coachPick = useMemo(() => {
    if (!showHints || winner !== 0) return null;
    if (mode === 'coach' && turn === 2) return null;
    return pickBestGridCell(grid, turn, winLen);
  }, [grid, turn, winLen, showHints, winner, mode]);

  useEffect(() => {
    if (coachPick) onCoachMessage(`P${turn} Best Cell: ${coachPick.reason}`);
  }, [coachPick, turn, onCoachMessage]);

  const placeAt = useCallback(
    (r: number, c: number, player: 1 | 2) => {
      if (grid[r][c] !== 0 || winner !== 0) return;
      const next = grid.map((row) => [...row]);
      next[r][c] = player;
      playChessMove();
      setGrid(next);

      const w = findGridWinner(next, winLen);
      if (w === 1 || w === 2) {
        setWinner(w);
        if (w === 1) playVictory();
        else playGameOver();
        onComplete(w, w === 1 ? 110 : 45);
        return;
      }
      if (next.every((row) => row.every((v) => v !== 0))) {
        setWinner('draw');
        onComplete('draw', 70);
        return;
      }
      setTurn(player === 1 ? 2 : 1);
    },
    [grid, winner, winLen, onComplete]
  );

  useEffect(() => {
    if (mode !== 'coach' || turn !== 2 || winner !== 0) return;
    const t = window.setTimeout(() => {
      const pick = pickBestGridCell(grid, 2, winLen);
      if (pick) placeAt(pick.r, pick.c, 2);
    }, 420);
    return () => window.clearTimeout(t);
  }, [mode, turn, winner, grid, winLen, placeAt]);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs font-bold">
        <span>
          {winner === 1
            ? '🏆 P1 (X) Wins!'
            : winner === 2
              ? `🏆 ${mode === 'coach' ? 'Coach Bot' : 'P2'} (O) Wins!`
              : winner === 'draw'
                ? 'Balanced Draw!'
                : turn === 1
                  ? 'P1 (X) Turn'
                  : mode === 'coach'
                    ? 'Coach Bot (O) thinking…'
                    : 'P2 (O) Turn'}
        </span>
        <span className="text-slate-500">{size}×{size} · Align {winLen}</span>
      </div>
      <div
        className="grid gap-1.5 max-w-[320px] mx-auto"
        style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
      >
        {grid.map((row, r) =>
          row.map((cell, c) => {
            const isHint = showHints && coachPick?.r === r && coachPick?.c === c;
            return (
              <button
                key={`${r}-${c}`}
                type="button"
                disabled={cell !== 0 || winner !== 0 || (mode === 'coach' && turn === 2)}
                onClick={() => placeAt(r, c, turn)}
                className={`aspect-square rounded-2xl border-2 text-2xl font-black flex items-center justify-center transition ${
                  isHint
                    ? 'border-emerald-400 bg-emerald-50 dark:bg-emerald-950/45'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80'
                }`}
              >
                {cell === 1 ? (
                  <span className="text-indigo-600 dark:text-cyan-300">X</span>
                ) : cell === 2 ? (
                  <span className="text-rose-500">O</span>
                ) : isHint ? (
                  <span className="text-xs text-emerald-500 font-extrabold">★</span>
                ) : null}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}

// =========================================================================
// 5. REVERSI / OTHELLO 2P & COACH
// =========================================================================
function Reversi2PEngine({ meta, mode, showHints, onCoachMessage, onComplete }: SubEngineProps) {
  const n = meta.id.includes('8') ? 8 : 6;
  const init = () => {
    const b = Array.from({ length: n }, () => Array(n).fill(0));
    const m = n / 2;
    b[m - 1][m - 1] = 2;
    b[m][m] = 2;
    b[m - 1][m] = 1;
    b[m][m - 1] = 1;
    return b;
  };
  const [board, setBoard] = useState<number[][]>(init);
  const [turn, setTurn] = useState<1 | 2>(1);
  const [done, setDone] = useState(false);

  const valid = useMemo(() => getValidReversiMoves(board, turn), [board, turn]);
  const coachMv = useMemo(() => {
    if (!showHints || done) return null;
    if (mode === 'coach' && turn === 2) return null;
    return pickBestReversiMove(board, turn);
  }, [board, turn, showHints, done, mode]);

  useEffect(() => {
    if (coachMv) onCoachMessage(`P${turn} Hint: ${coachMv.reason}`);
  }, [coachMv, turn, onCoachMessage]);

  const counts = useMemo(() => {
    let p1 = 0;
    let p2 = 0;
    for (const r of board) for (const v of r) { if (v === 1) p1++; if (v === 2) p2++; }
    return { p1, p2 };
  }, [board]);

  const applyMove = useCallback(
    (r: number, c: number, flips: Array<[number, number]>, player: 1 | 2) => {
      const next = board.map((row) => [...row]);
      next[r][c] = player;
      for (const [fr, fc] of flips) next[fr][fc] = player;
      playChessMove();
      setBoard(next);

      const opp: 1 | 2 = player === 1 ? 2 : 1;
      const oppValid = getValidReversiMoves(next, opp);
      const myValid = getValidReversiMoves(next, player);
      if (oppValid.length > 0) {
        setTurn(opp);
      } else if (myValid.length > 0) {
        onCoachMessage(`Player ${opp} has no legal flips — turn stays with P${player}!`);
      } else {
        setDone(true);
        let p1 = 0;
        let p2 = 0;
        for (const row of next) for (const v of row) { if (v === 1) p1++; if (v === 2) p2++; }
        const w: 1 | 2 | 'draw' = p1 > p2 ? 1 : p2 > p1 ? 2 : 'draw';
        if (w === 1) playVictory();
        else playGameOver();
        onComplete(w, 80 + p1 * 3);
      }
    },
    [board, onCoachMessage, onComplete]
  );

  useEffect(() => {
    if (mode !== 'coach' || turn !== 2 || done) return;
    const t = window.setTimeout(() => {
      const mv = pickBestReversiMove(board, 2);
      if (mv) applyMove(mv.r, mv.c, mv.flips, 2);
    }, 450);
    return () => window.clearTimeout(t);
  }, [mode, turn, done, board, applyMove]);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs font-bold">
        <span>🟢 P1: {counts.p1} · 🔴 {mode === 'coach' ? 'Bot' : 'P2'}: {counts.p2}</span>
        <span>{done ? 'Board Full!' : turn === 1 ? 'P1 Green Move' : mode === 'coach' ? 'Bot flipping…' : 'P2 Rose Move'}</span>
      </div>
      <div
        className="grid gap-1 max-w-[330px] mx-auto rounded-2xl bg-emerald-950 p-2 border border-emerald-700"
        style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}
      >
        {board.map((row, r) =>
          row.map((cell, c) => {
            const mv = valid.find((m) => m.r === r && m.c === c);
            const isCoach = showHints && coachMv?.r === r && coachMv?.c === c;
            return (
              <button
                key={`${r}-${c}`}
                type="button"
                disabled={!mv || done || (mode === 'coach' && turn === 2)}
                onClick={() => mv && applyMove(r, c, mv.flips, turn)}
                className={`aspect-square rounded-lg flex items-center justify-center transition ${
                  isCoach ? 'bg-amber-400/35 ring-2 ring-amber-300' : 'bg-emerald-800/80'
                }`}
              >
                {cell === 1 ? (
                  <span className="h-[74%] w-[74%] rounded-full bg-emerald-300 shadow" />
                ) : cell === 2 ? (
                  <span className="h-[74%] w-[74%] rounded-full bg-rose-500 shadow" />
                ) : mv ? (
                  <span className={`h-2.5 w-2.5 rounded-full ${isCoach ? 'bg-amber-300' : 'bg-white/40'}`} />
                ) : null}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}

// =========================================================================
// 6. MANCALA 2P & COACH
// =========================================================================
function Mancala2PEngine({ mode, showHints, onCoachMessage, onComplete }: SubEngineProps) {
  const [pits, setPits] = useState<number[]>(initialMancalaPits);
  const [turn, setTurn] = useState<1 | 2>(1);
  const [done, setDone] = useState(false);

  const coachPit = useMemo(() => {
    if (!showHints || done) return null;
    if (mode === 'coach' && turn === 2) return null;
    return pickBestMancalaPit(pits, turn);
  }, [pits, turn, showHints, done, mode]);

  useEffect(() => {
    if (coachPit) onCoachMessage(`Best Pit: ${coachPit.reason}`);
  }, [coachPit, onCoachMessage]);

  const sowPit = useCallback(
    (pitIdx: number, player: 1 | 2) => {
      if (done || pits[pitIdx] <= 0) return;
      const res = stepMancala(pits, pitIdx, player);
      playPocket();
      setPits(res.next);
      if (res.gameOver) {
        setDone(true);
        const w: 1 | 2 | 'draw' = res.next[6] > res.next[13] ? 1 : res.next[13] > res.next[6] ? 2 : 'draw';
        if (w === 1) playVictory();
        else playGameOver();
        onComplete(w, res.next[6] * 5);
        return;
      }
      if (!res.extraTurn) setTurn(player === 1 ? 2 : 1);
      else onCoachMessage(`Extra turn earned for P${player} by landing cleanly in the store!`);
    },
    [done, pits, onCoachMessage, onComplete]
  );

  useEffect(() => {
    if (mode !== 'coach' || turn !== 2 || done) return;
    const t = window.setTimeout(() => {
      const pick = pickBestMancalaPit(pits, 2);
      if (pick) sowPit(pick.pitIdx, 2);
    }, 500);
    return () => window.clearTimeout(t);
  }, [mode, turn, done, pits, sowPit]);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs font-bold">
        <span>P1 Store: {pits[6]} · {mode === 'coach' ? 'Bot' : 'P2'} Store: {pits[13]}</span>
        <span>{done ? 'Sweep Complete!' : turn === 1 ? 'P1 Bottom Row' : mode === 'coach' ? 'Bot Top Row…' : 'P2 Top Row'}</span>
      </div>

      <div className="rounded-2xl bg-amber-900/90 text-white p-3 border border-amber-700 grid grid-cols-8 gap-1.5 items-center max-w-md mx-auto">
        <div className="row-span-2 h-full min-h-[104px] rounded-xl bg-amber-950/80 flex flex-col items-center justify-center">
          <span className="text-[10px] text-amber-300 font-bold">{mode === 'coach' ? 'BOT' : 'P2'}</span>
          <span className="text-xl font-black">{pits[13]}</span>
        </div>
        {[12, 11, 10, 9, 8, 7].map((idx) => (
          <button
            key={idx}
            type="button"
            disabled={done || turn !== 2 || mode === 'coach' || pits[idx] === 0}
            onClick={() => sowPit(idx, 2)}
            className={`min-h-[48px] rounded-xl font-extrabold text-sm transition ${
              showHints && coachPit?.pitIdx === idx
                ? 'bg-emerald-500 text-slate-950 ring-2 ring-emerald-200'
                : 'bg-amber-800 hover:bg-amber-700 disabled:opacity-65'
            }`}
          >
            {pits[idx]}
          </button>
        ))}
        <div className="row-span-2 h-full min-h-[104px] rounded-xl bg-indigo-950/90 flex flex-col items-center justify-center">
          <span className="text-[10px] text-cyan-300 font-bold">P1</span>
          <span className="text-xl font-black">{pits[6]}</span>
        </div>
        {[0, 1, 2, 3, 4, 5].map((idx) => (
          <button
            key={idx}
            type="button"
            disabled={done || turn !== 1 || pits[idx] === 0}
            onClick={() => sowPit(idx, 1)}
            className={`min-h-[48px] rounded-xl font-extrabold text-sm transition ${
              showHints && coachPit?.pitIdx === idx
                ? 'bg-emerald-400 text-slate-950 ring-2 ring-emerald-100'
                : 'bg-amber-700 hover:bg-amber-600 disabled:opacity-65'
            }`}
          >
            {pits[idx]}
          </button>
        ))}
      </div>
    </div>
  );
}

// =========================================================================
// 7. DOTS & BOXES 2P & COACH
// =========================================================================
function DotsBoxes2PEngine({ meta, mode, showHints, onCoachMessage, onComplete }: SubEngineProps) {
  const n = meta.id.includes('5') ? 5 : meta.id.includes('blitz') ? 3 : 4; // n×n boxes
  const [hEdges, setHEdges] = useState<number[][]>(() => Array.from({ length: n + 1 }, () => Array(n).fill(0)));
  const [vEdges, setVEdges] = useState<number[][]>(() => Array.from({ length: n }, () => Array(n + 1).fill(0)));
  const [boxes, setBoxes] = useState<number[][]>(() => Array.from({ length: n }, () => Array(n).fill(0)));
  const [turn, setTurn] = useState<1 | 2>(1);
  const [done, setDone] = useState(false);

  const countBoxSides = (he: number[][], ve: number[][], r: number, c: number) =>
    (he[r][c] ? 1 : 0) + (he[r + 1][c] ? 1 : 0) + (ve[r][c] ? 1 : 0) + (ve[r][c + 1] ? 1 : 0);

  const pickBestEdge = useMemo(() => {
    const candidates: Array<{ type: 'h' | 'v'; r: number; c: number; score: number; reason: string }> = [];
    for (let r = 0; r <= n; r++) {
      for (let c = 0; c < n; c++) {
        if (hEdges[r][c]) continue;
        const completes =
          (r > 0 && countBoxSides(hEdges, vEdges, r - 1, c) === 3) ||
          (r < n && countBoxSides(hEdges, vEdges, r, c) === 3);
        const creates3rd =
          (r > 0 && countBoxSides(hEdges, vEdges, r - 1, c) === 2) ||
          (r < n && countBoxSides(hEdges, vEdges, r, c) === 2);
        candidates.push({
          type: 'h',
          r,
          c,
          score: completes ? 100 : creates3rd ? -30 : 20,
          reason: completes
            ? 'Completes a box & scores an extra free turn!'
            : creates3rd
              ? 'Forced edge — try to keep box sacrifice minimal.'
              : 'Safe neutral line — gives away zero boxes!',
        });
      }
    }
    for (let r = 0; r < n; r++) {
      for (let c = 0; c <= n; c++) {
        if (vEdges[r][c]) continue;
        const completes =
          (c > 0 && countBoxSides(hEdges, vEdges, r, c - 1) === 3) ||
          (c < n && countBoxSides(hEdges, vEdges, r, c) === 3);
        const creates3rd =
          (c > 0 && countBoxSides(hEdges, vEdges, r, c - 1) === 2) ||
          (c < n && countBoxSides(hEdges, vEdges, r, c) === 2);
        candidates.push({
          type: 'v',
          r,
          c,
          score: completes ? 100 : creates3rd ? -30 : 20,
          reason: completes
            ? 'Completes a box & scores an extra free turn!'
            : creates3rd
              ? 'Forced edge — brace for next chain.'
              : 'Safe vertical wall without helping rival.',
        });
      }
    }
    candidates.sort((a, b) => b.score - a.score);
    return candidates[0] ?? null;
  }, [hEdges, vEdges, n]);

  useEffect(() => {
    if (showHints && !done && pickBestEdge && !(mode === 'coach' && turn === 2)) {
      onCoachMessage(`Dots Coach: ${pickBestEdge.reason}`);
    }
  }, [showHints, done, pickBestEdge, mode, turn, onCoachMessage]);

  const placeEdge = useCallback(
    (type: 'h' | 'v', r: number, c: number, player: 1 | 2) => {
      if (done) return;
      const nextH = hEdges.map((row) => [...row]);
      const nextV = vEdges.map((row) => [...row]);
      if (type === 'h') {
        if (nextH[r][c]) return;
        nextH[r][c] = player;
      } else {
        if (nextV[r][c]) return;
        nextV[r][c] = player;
      }

      const nextB = boxes.map((row) => [...row]);
      let claimed = 0;
      for (let br = 0; br < n; br++) {
        for (let bc = 0; bc < n; bc++) {
          if (nextB[br][bc] === 0 && countBoxSides(nextH, nextV, br, bc) === 4) {
            nextB[br][bc] = player;
            claimed++;
          }
        }
      }
      if (claimed > 0) playCorrect();
      else playTap();

      setHEdges(nextH);
      setVEdges(nextV);
      setBoxes(nextB);

      const allClaimed = nextB.every((row) => row.every((v) => v !== 0));
      if (allClaimed) {
        setDone(true);
        let p1 = 0;
        let p2 = 0;
        for (const row of nextB) for (const v of row) { if (v === 1) p1++; if (v === 2) p2++; }
        const w: 1 | 2 | 'draw' = p1 > p2 ? 1 : p2 > p1 ? 2 : 'draw';
        if (w === 1) playVictory();
        else playGameOver();
        onComplete(w, p1 * 15);
        return;
      }
      if (claimed === 0) setTurn(player === 1 ? 2 : 1);
    },
    [done, hEdges, vEdges, boxes, n, onComplete]
  );

  useEffect(() => {
    if (mode !== 'coach' || turn !== 2 || done || !pickBestEdge) return;
    const t = window.setTimeout(() => {
      placeEdge(pickBestEdge.type, pickBestEdge.r, pickBestEdge.c, 2);
    }, 420);
    return () => window.clearTimeout(t);
  }, [mode, turn, done, pickBestEdge, placeEdge]);

  const p1Boxes = boxes.flat().filter((v) => v === 1).length;
  const p2Boxes = boxes.flat().filter((v) => v === 2).length;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs font-bold">
        <span>P1 Blue: {p1Boxes} · {mode === 'coach' ? 'Bot' : 'P2'} Rose: {p2Boxes}</span>
        <span>{done ? 'Grid Captured!' : turn === 1 ? 'P1 Turn' : mode === 'coach' ? 'Bot Turn…' : 'P2 Turn'}</span>
      </div>
      <div className="max-w-[330px] mx-auto select-none space-y-0">
        {Array.from({ length: n * 2 + 1 }, (_, rowIdx) => {
          const isHorizRow = rowIdx % 2 === 0;
          const r = Math.floor(rowIdx / 2);
          return (
            <div key={rowIdx} className="flex items-center justify-center">
              {isHorizRow
                ? Array.from({ length: n * 2 + 1 }, (_, colIdx) => {
                    if (colIdx % 2 === 0) {
                      return <span key={colIdx} className="h-3 w-3 rounded-full bg-slate-700 dark:bg-slate-200 shrink-0" />;
                    }
                    const c = Math.floor(colIdx / 2);
                    const owner = hEdges[r][c];
                    const isHint = showHints && pickBestEdge?.type === 'h' && pickBestEdge.r === r && pickBestEdge.c === c;
                    return (
                      <button
                        key={colIdx}
                        type="button"
                        disabled={owner !== 0 || done || (mode === 'coach' && turn === 2)}
                        onClick={() => placeEdge('h', r, c, turn)}
                        className={`h-3 flex-1 min-w-[36px] mx-0.5 rounded-full transition ${
                          owner === 1
                            ? 'bg-indigo-500'
                            : owner === 2
                              ? 'bg-rose-500'
                              : isHint
                                ? 'bg-emerald-400 animate-none ring-2 ring-emerald-200'
                                : 'bg-slate-200 dark:bg-slate-700 hover:bg-cyan-400'
                        }`}
                      />
                    );
                  })
                : Array.from({ length: n * 2 + 1 }, (_, colIdx) => {
                    if (colIdx % 2 === 0) {
                      const c = Math.floor(colIdx / 2);
                      const owner = vEdges[r][c];
                      const isHint = showHints && pickBestEdge?.type === 'v' && pickBestEdge.r === r && pickBestEdge.c === c;
                      return (
                        <button
                          key={colIdx}
                          type="button"
                          disabled={owner !== 0 || done || (mode === 'coach' && turn === 2)}
                          onClick={() => placeEdge('v', r, c, turn)}
                          className={`w-3 h-10 my-0.5 rounded-full shrink-0 transition ${
                            owner === 1
                              ? 'bg-indigo-500'
                              : owner === 2
                                ? 'bg-rose-500'
                                : isHint
                                  ? 'bg-emerald-400 ring-2 ring-emerald-200'
                                  : 'bg-slate-200 dark:bg-slate-700 hover:bg-cyan-400'
                          }`}
                        />
                      );
                    }
                    const bc = Math.floor(colIdx / 2);
                    const boxOwner = boxes[r][bc];
                    return (
                      <div
                        key={colIdx}
                        className={`flex-1 min-w-[36px] h-10 mx-0.5 rounded-lg flex items-center justify-center text-xs font-black ${
                          boxOwner === 1
                            ? 'bg-indigo-500/25 text-indigo-700 dark:text-cyan-200'
                            : boxOwner === 2
                              ? 'bg-rose-500/25 text-rose-600 dark:text-rose-200'
                              : 'bg-transparent'
                        }`}
                      >
                        {boxOwner === 1 ? 'P1' : boxOwner === 2 ? (mode === 'coach' ? 'BOT' : 'P2') : ''}
                      </div>
                    );
                  })}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// =========================================================================
// 8. NIM STICKS / TAKEAWAY 2P & COACH
// =========================================================================
function Nim2PEngine({ meta, mode, showHints, onCoachMessage, onComplete }: SubEngineProps) {
  const initialSticks = meta.id.includes('21') ? 21 : 17;
  const [sticks, setSticks] = useState(initialSticks);
  const [turn, setTurn] = useState<1 | 2>(1);
  const [winner, setWinner] = useState<0 | 1 | 2>(0);

  const idealTake = useMemo(() => {
    const remMod = (sticks - 1) % 4;
    return remMod === 0 ? 1 : remMod;
  }, [sticks]);

  useEffect(() => {
    if (showHints && winner === 0) {
      const targetLeft = sticks - idealTake;
      onCoachMessage(
        (sticks - 1) % 4 === 0
          ? `Currently at ${sticks} (a 4k+1 position). Take 1 quietly to test rival!`
          : `Take ${idealTake} right now to leave ${targetLeft} — a winning (4k+1) modulo lock!`
      );
    }
  }, [sticks, idealTake, showHints, winner, onCoachMessage]);

  const takeSticks = useCallback(
    (count: number, player: 1 | 2) => {
      if (winner !== 0 || count > sticks) return;
      const next = sticks - count;
      playTap();
      setSticks(next);
      if (next === 0) {
        // Whoever takes the very last stick loses (misere rule)!
        const w: 1 | 2 = player === 1 ? 2 : 1;
        setWinner(w);
        if (w === 1) playVictory();
        else playGameOver();
        onComplete(w, w === 1 ? 105 : 40);
        return;
      }
      setTurn(player === 1 ? 2 : 1);
    },
    [winner, sticks, onComplete]
  );

  useEffect(() => {
    if (mode !== 'coach' || turn !== 2 || winner !== 0) return;
    const t = window.setTimeout(() => {
      takeSticks(Math.min(sticks, idealTake), 2);
    }, 520);
    return () => window.clearTimeout(t);
  }, [mode, turn, winner, sticks, idealTake, takeSticks]);

  return (
    <div className="space-y-4 text-center">
      <div className="text-xs font-bold">
        {winner === 1
          ? '🏆 Player 1 Forced Rival onto the Last Stick!'
          : winner === 2
            ? `🏆 ${mode === 'coach' ? 'Coach Bot' : 'Player 2'} Won the Parity Lock!`
            : `Remaining: ${sticks} · ${turn === 1 ? 'P1 Take 1–3' : mode === 'coach' ? 'Coach Bot moving…' : 'P2 Take 1–3'} (Last stick loses!)`}
      </div>
      <div className="flex flex-wrap justify-center gap-1.5 max-w-sm mx-auto p-4 rounded-2xl bg-slate-100 dark:bg-slate-800/80">
        {Array.from({ length: sticks }, (_, i) => (
          <span
            key={i}
            className="h-10 w-3 rounded-full bg-gradient-to-b from-amber-400 to-orange-600 shadow-sm"
          />
        ))}
      </div>
      <div className="flex justify-center gap-2">
        {[1, 2, 3].map((n) => (
          <button
            key={n}
            type="button"
            disabled={winner !== 0 || n > sticks || (mode === 'coach' && turn === 2)}
            onClick={() => takeSticks(n, turn)}
            className={`min-h-[44px] px-5 rounded-xl text-sm font-extrabold transition ${
              showHints && idealTake === n && winner === 0
                ? 'bg-emerald-500 text-slate-950 ring-2 ring-emerald-200'
                : 'bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-40'
            }`}
          >
            Take {n}
          </button>
        ))}
      </div>
    </div>
  );
}

// =========================================================================
// 9. LUDO 2-PLAYER DUEL & COACH
// =========================================================================
function Ludo2PEngine({ meta, mode, showHints, onCoachMessage, onComplete }: SubEngineProps) {
  const goal = meta.id.includes('turbo') ? 20 : 28;
  const safeStars = useMemo(() => new Set([0, 5, 11, 17, 22]), []);
  const [p1, setP1] = useState<[number, number]>([0, 0]);
  const [p2, setP2] = useState<[number, number]>([0, 0]);
  const [turn, setTurn] = useState<1 | 2>(1);
  const [roll, setRoll] = useState<number | null>(null);
  const [winner, setWinner] = useState<0 | 1 | 2>(0);

  const pickBestToken = useCallback(
    (player: 1 | 2, dice: number): { idx: 0 | 1; reason: string } => {
      const mine = player === 1 ? p1 : p2;
      const opp = player === 1 ? p2 : p1;
      for (const idx of [0, 1] as const) {
        if (mine[idx] === goal) continue;
        const nextPos = Math.min(goal, mine[idx] + dice);
        if (nextPos === goal) return { idx, reason: `Token #${idx + 1} crosses the HOME goal!` };
        if (opp.some((o) => o === nextPos && !safeStars.has(o))) {
          return { idx, reason: `Token #${idx + 1} KNOCKS opponent back to Start!` };
        }
      }
      const idx: 0 | 1 = mine[0] < goal && (mine[0] <= mine[1] || mine[1] >= goal) ? 0 : 1;
      return { idx, reason: `Advance Token #${idx + 1} to keep balanced pressure.` };
    },
    [p1, p2, goal, safeStars]
  );

  const doRoll = useCallback(
    (player: 1 | 2) => {
      if (winner !== 0 || roll !== null) return;
      const r = Math.floor(Math.random() * 6) + 1;
      playDiceRoll();
      setRoll(r);
      if (showHints && !(mode === 'coach' && player === 2)) {
        const rec = pickBestToken(player, r);
        onCoachMessage(`Rolled ${r}! Coach suggests ${rec.reason}`);
      }
    },
    [winner, roll, showHints, mode, pickBestToken, onCoachMessage]
  );

  const moveToken = useCallback(
    (player: 1 | 2, idx: 0 | 1, dice: number) => {
      const mine: [number, number] = player === 1 ? [...p1] as [number, number] : [...p2] as [number, number];
      const opp: [number, number] = player === 1 ? [...p2] as [number, number] : [...p1] as [number, number];
      const nextPos = Math.min(goal, mine[idx] + dice);
      mine[idx] = nextPos;
      for (let oi = 0; oi < 2; oi++) {
        if (opp[oi] === nextPos && nextPos < goal && !safeStars.has(nextPos)) {
          opp[oi] = 0;
          playWrong();
        }
      }
      playTap();
      if (player === 1) {
        setP1(mine);
        setP2(opp);
      } else {
        setP2(mine);
        setP1(opp);
      }
      setRoll(null);
      if (mine[0] >= goal && mine[1] >= goal) {
        setWinner(player);
        if (player === 1) playVictory();
        else playGameOver();
        onComplete(player, player === 1 ? 130 : 55);
        return;
      }
      if (dice !== 6) setTurn(player === 1 ? 2 : 1);
      else onCoachMessage(`Rolled a 6 — P${player} gets a bonus roll!`);
    },
    [p1, p2, goal, safeStars, onCoachMessage, onComplete]
  );

  useEffect(() => {
    if (mode !== 'coach' || turn !== 2 || winner !== 0) return;
    if (roll === null) {
      const t = window.setTimeout(() => doRoll(2), 450);
      return () => window.clearTimeout(t);
    }
    const t = window.setTimeout(() => {
      const rec = pickBestToken(2, roll);
      moveToken(2, rec.idx, roll);
    }, 520);
    return () => window.clearTimeout(t);
  }, [mode, turn, winner, roll, doRoll, pickBestToken, moveToken]);

  const coachChoice = roll !== null && showHints && !(mode === 'coach' && turn === 2) ? pickBestToken(turn, roll).idx : null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs font-bold">
        <span>🔵 P1 Tokens: {p1[0]}/{goal}, {p1[1]}/{goal}</span>
        <span>🔴 {mode === 'coach' ? 'Bot' : 'P2'}: {p2[0]}/{goal}, {p2[1]}/{goal}</span>
      </div>

      {/* Visual Cross-Ring Ludo SVG Board */}
      <svg viewBox="0 0 280 280" className="w-60 h-60 mx-auto rounded-2xl border-4 border-slate-700 bg-slate-900 shadow-lg select-none">
        <rect x={8} y={8} width={90} height={90} rx={12} fill="#3b82f6" fillOpacity={0.22} stroke="#3b82f6" strokeWidth={2} />
        <rect x={182} y={8} width={90} height={90} rx={12} fill="#f43f5e" fillOpacity={0.24} stroke="#f43f5e" strokeWidth={2} />
        <rect x={8} y={182} width={90} height={90} rx={12} fill="#10b981" fillOpacity={0.18} stroke="#10b981" strokeWidth={2} />
        <rect x={182} y={182} width={90} height={90} rx={12} fill="#f59e0b" fillOpacity={0.18} stroke="#f59e0b" strokeWidth={2} />
        <circle cx={140} cy={140} r={96} fill="none" stroke="#334155" strokeWidth={22} />
        <polygon points="140,108 172,140 140,172 108,140" fill="#1e293b" stroke="#fbbf24" strokeWidth={2} />
        <text x={140} y={144} textAnchor="middle" fill="#fde047" fontSize={12} fontWeight="bold">HOME</text>
        {p1.map((pos, idx) => {
          const ang = (135 + (pos / Math.max(1, goal)) * 320) * (Math.PI / 180);
          const r = pos >= goal ? 12 + idx * 14 : pos === 0 ? 112 : 96;
          const cx = pos >= goal ? 132 + idx * 16 : 140 + Math.cos(ang) * r;
          const cy = pos >= goal ? 148 : 140 + Math.sin(ang) * r;
          return (
            <g key={`p1-${idx}`}>
              <circle cx={cx} cy={cy} r={8.5} fill="#06b6d4" stroke="#ffffff" strokeWidth={2} />
              <text x={cx} y={cy + 3} textAnchor="middle" fill="#0f172a" fontSize={8} fontWeight="900">{idx + 1}</text>
            </g>
          );
        })}
        {p2.map((pos, idx) => {
          const ang = (315 + (pos / Math.max(1, goal)) * 320) * (Math.PI / 180);
          const r = pos >= goal ? 12 + idx * 14 : pos === 0 ? 112 : 96;
          const cx = pos >= goal ? 132 + idx * 16 : 140 + Math.cos(ang) * r;
          const cy = pos >= goal ? 130 : 140 + Math.sin(ang) * r;
          return (
            <g key={`p2-${idx}`}>
              <circle cx={cx} cy={cy} r={8.5} fill="#f43f5e" stroke="#ffffff" strokeWidth={2} />
              <text x={cx} y={cy + 3} textAnchor="middle" fill="#ffffff" fontSize={8} fontWeight="900">{idx + 1}</text>
            </g>
          );
        })}
      </svg>

      <div className="flex flex-wrap items-center justify-center gap-3">
        {roll === null ? (
          <button
            type="button"
            disabled={winner !== 0 || (mode === 'coach' && turn === 2)}
            onClick={() => doRoll(turn)}
            className="min-h-[46px] px-6 rounded-2xl madss-gradient text-white text-sm font-extrabold disabled:opacity-45"
          >
            {turn === 1 ? '🎲 P1 Roll Dice' : mode === 'coach' ? 'Bot Rolling…' : '🎲 P2 Roll Dice'}
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <span className="h-11 px-4 rounded-xl bg-amber-400 text-slate-950 font-black inline-flex items-center">
              Rolled {roll}
            </span>
            {([0, 1] as const).map((idx) => (
              <button
                key={idx}
                type="button"
                disabled={(turn === 1 ? p1[idx] : p2[idx]) >= goal || (mode === 'coach' && turn === 2)}
                onClick={() => moveToken(turn, idx, roll)}
                className={`min-h-[44px] px-4 rounded-xl text-xs font-extrabold ${
                  coachChoice === idx
                    ? 'bg-emerald-500 text-slate-950 ring-2 ring-emerald-200'
                    : 'bg-indigo-600 text-white disabled:opacity-40'
                }`}
              >
                Move Token #{idx + 1}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// =========================================================================
// 10. CRICKET SUPER OVER 2P & COACH
// =========================================================================
function Cricket2PEngine({ meta, mode, showHints, onCoachMessage, onComplete }: SubEngineProps) {
  const maxBalls = meta.id.includes('t20') ? 10 : meta.id.includes('power') || meta.id.includes('box') ? 8 : 6;
  const [inning, setInning] = useState<1 | 2>(1);
  const [p1Runs, setP1Runs] = useState(0);
  const [p2Runs, setP2Runs] = useState(0);
  const [ballsLeft, setBallsLeft] = useState(maxBalls);
  const [meter, setMeter] = useState(15);
  const [lastCall, setLastCall] = useState('Tap SWING when cursor enters green zone!');
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (done) return;
    let dir = 1;
    const id = window.setInterval(() => {
      setMeter((m) => {
        const next = m + dir * (inning === 2 ? 6.5 : 5.5);
        if (next >= 100) { dir = -1; return 100; }
        if (next <= 0) { dir = 1; return 0; }
        return next;
      });
    }, 35);
    return () => window.clearInterval(id);
  }, [done, inning]);

  const swing = useCallback(() => {
    if (done) return;
    const dist = Math.abs(meter - 50);
    let runs = 0;
    let msg = 'Swing & a miss (0)';
    if (dist <= 9) { runs = 6; msg = 'BOOM! Clean 6 runs!'; playCricketHit(); }
    else if (dist <= 20) { runs = 4; msg = 'Crisp FOUR boundary!'; playCricketHit(); }
    else if (dist <= 34) { runs = 2; msg = 'Quick couple of runs (2)'; playTap(); }
    else if (dist <= 44) { runs = 1; msg = 'Worked for a single (1)'; playTap(); }
    else { playWrong(); }

    setLastCall(msg);
    const nextBalls = ballsLeft - 1;
    const nextP1 = inning === 1 ? p1Runs + runs : p1Runs;
    const nextP2 = inning === 2 ? p2Runs + runs : p2Runs;

    if (inning === 1) {
      setP1Runs(nextP1);
      if (nextBalls === 0) {
        if (mode === 'coach') {
          const botChase = Math.min(nextP1 + 4, Math.max(8, Math.round(maxBalls * (2.6 + Math.random() * 1.4))));
          setP2Runs(botChase);
          setDone(true);
          const w: 1 | 2 | 'draw' = nextP1 > botChase ? 1 : botChase > nextP1 ? 2 : 'draw';
          if (w === 1) playVictory();
          else playGameOver();
          onCoachMessage(`Coach Bot chased ${botChase} in reply! Sweet-spot timing beats swinging early.`);
          onComplete(w, nextP1 * 5);
        } else {
          setInning(2);
          setBallsLeft(maxBalls);
          onCoachMessage(`Innings break! P2 needs ${nextP1 + 1} runs in ${maxBalls} balls.`);
        }
      } else {
        setBallsLeft(nextBalls);
      }
    } else {
      setP2Runs(nextP2);
      if (nextP2 > p1Runs || nextBalls === 0) {
        setDone(true);
        const w: 1 | 2 | 'draw' = nextP1 > nextP2 ? 1 : nextP2 > nextP1 ? 2 : 'draw';
        if (w === 1) playVictory();
        else playGameOver();
        onComplete(w, p1Runs * 5);
      } else {
        setBallsLeft(nextBalls);
      }
    }
  }, [done, meter, ballsLeft, inning, p1Runs, p2Runs, mode, maxBalls, onCoachMessage, onComplete]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        swing();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [swing]);

  return (
    <div className="space-y-3 text-center max-w-md mx-auto">
      <div className="flex justify-between text-xs font-bold">
        <span>🏏 P1: {p1Runs} runs</span>
        <span>Balls Left: {ballsLeft}</span>
        <span>{mode === 'coach' ? 'Bot' : 'P2'}: {p2Runs} runs</span>
      </div>
      <div className="rounded-2xl bg-emerald-950 text-white p-4 border-2 border-emerald-700 space-y-3">
        <p className="text-sm font-extrabold text-amber-300">{lastCall}</p>
        {/* Live SVG Cricket Pitch with moving leather ball */}
        <svg viewBox="0 0 280 110" className="w-full h-28 rounded-xl bg-emerald-900 border border-emerald-600">
          <rect x={24} y={32} width={232} height={46} rx={6} fill="#d6b384" />
          <line x1={48} y1={28} x2={48} y2={82} stroke="#ffffff" strokeWidth={2} />
          <line x1={232} y1={28} x2={232} y2={82} stroke="#ffffff" strokeWidth={2} />
          {/* Sweet spot box */}
          <rect x={128} y={32} width={24} height={46} fill="#10b981" fillOpacity={0.35} />
          <circle cx={24 + (meter / 100) * 232} cy={55} r={7.5} fill="#ef4444" stroke="#ffffff" strokeWidth={1.5} />
        </svg>
        {showHints && Math.abs(meter - 50) <= 12 && !done && (
          <p className="text-[11px] font-black text-emerald-400">★ SWEET SPOT — HIT NOW!</p>
        )}
        <button
          type="button"
          disabled={done}
          onClick={swing}
          className="w-full min-h-[48px] rounded-2xl madss-gradient text-white text-sm font-extrabold disabled:opacity-45"
        >
          🏏 SWING BAT (or Spacebar) — {inning === 1 ? 'P1 Batting' : 'P2 Chasing'}
        </button>
      </div>
    </div>
  );
}

// =========================================================================
// 11. FOOTBALL PENALTY DUEL 2P & COACH
// =========================================================================
function Football2PEngine({ meta, mode, showHints, onCoachMessage, onComplete }: SubEngineProps) {
  const totalKicks = meta.id.includes('cup') ? 7 : meta.id.includes('gold') ? 3 : 5;
  const [kickNum, setKickNum] = useState(1);
  const [p1Goals, setP1Goals] = useState(0);
  const [p2Goals, setP2Goals] = useState(0);
  const [lastZone, setLastZone] = useState<number>(1);
  const [msg, setMsg] = useState('Pick a corner to shoot!');
  const [done, setDone] = useState(false);

  const recommended = useMemo(() => (lastZone + 1) % 3, [lastZone]);

  useEffect(() => {
    if (showHints && !done) {
      const labels = ['Top Left', 'Down the Middle', 'Top Right'];
      onCoachMessage(`Keeper watches patterns — Coach highlights ${labels[recommended]} to beat dives!`);
    }
  }, [recommended, showHints, done, onCoachMessage]);

  const shoot = (zone: number) => {
    if (done) return;
    setLastZone(zone);
    const keeper = Math.floor(Math.random() * 3);
    const scored = keeper !== zone || Math.random() < 0.25;
    if (scored) playGoal();
    else playWrong();

    let n1 = p1Goals;
    let n2 = p2Goals;
    if (mode === 'coach') {
      if (scored) n1++;
      const botScored = Math.random() < 0.58;
      if (botScored) n2++;
      setP1Goals(n1);
      setP2Goals(n2);
      setMsg(scored ? `⚽ GOAL! (${botScored ? 'Bot also scored' : 'Bot missed!'})` : `🧤 SAVED! (${botScored ? 'Bot scored' : 'Bot saved too'})`);
      if (kickNum >= totalKicks) {
        setDone(true);
        const w: 1 | 2 | 'draw' = n1 > n2 ? 1 : n2 > n1 ? 2 : 'draw';
        if (w === 1) playVictory();
        else playGameOver();
        onComplete(w, 60 + n1 * 18);
      } else {
        setKickNum((k) => k + 1);
      }
    } else {
      const isP1Turn = kickNum % 2 === 1;
      if (scored) { if (isP1Turn) n1++; else n2++; }
      setP1Goals(n1);
      setP2Goals(n2);
      setMsg(`${isP1Turn ? 'P1' : 'P2'}: ${scored ? '⚽ GOAL!' : '🧤 SAVED!'}`);
      if (kickNum >= totalKicks * 2) {
        setDone(true);
        const w: 1 | 2 | 'draw' = n1 > n2 ? 1 : n2 > n1 ? 2 : 'draw';
        if (w === 1) playVictory();
        else playGameOver();
        onComplete(w, 60 + n1 * 18);
      } else {
        setKickNum((k) => k + 1);
      }
    }
  };

  const zones = ['↖ Top Left', '⬆ Center', '↗ Top Right'];

  return (
    <div className="space-y-3 text-center max-w-md mx-auto">
      <div className="flex justify-between text-xs font-bold">
        <span>⚽ P1: {p1Goals}</span>
        <span>Round {mode === 'coach' ? `${kickNum}/${totalKicks}` : `${Math.ceil(kickNum / 2)}/${totalKicks}`}</span>
        <span>{mode === 'coach' ? 'Bot' : 'P2'}: {p2Goals}</span>
      </div>
      <div className="rounded-2xl bg-emerald-950 text-white p-4 border border-emerald-700 space-y-3">
        <p className="text-sm font-extrabold text-amber-300">{msg}</p>
        <svg viewBox="0 0 280 120" className="w-full h-28 rounded-xl bg-emerald-900 border-2 border-white/60">
          <rect x={20} y={14} width={240} height={74} fill="none" stroke="#ffffff" strokeWidth={3} />
          <circle cx={lastZone === 0 ? 64 : lastZone === 1 ? 140 : 216} cy={46} r={10} fill="#ffffff" stroke="#0f172a" strokeWidth={2} />
          <text x={140} y={76} textAnchor="middle" fontSize={22}>🧤</text>
          <text x={140} y={110} textAnchor="middle" fill="#a7f3d0" fontSize={10}>Penalty Spot — Tap Target Corner Below</text>
        </svg>
        <div className="grid grid-cols-3 gap-2">
          {zones.map((label, idx) => (
            <button
              key={label}
              type="button"
              disabled={done}
              onClick={() => shoot(idx)}
              className={`min-h-[54px] rounded-xl text-xs font-extrabold border transition ${
                showHints && recommended === idx && !done
                  ? 'bg-emerald-500 text-slate-950 border-emerald-200 ring-2 ring-emerald-300'
                  : 'bg-emerald-800/80 hover:bg-emerald-700 border-emerald-600'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// =========================================================================
// 12. CARROM STRIKER 2P & COACH
// =========================================================================
function Carrom2PEngine({ meta, mode, showHints, onCoachMessage, onComplete }: SubEngineProps) {
  const maxTurns = meta.id.includes('blitz') ? 6 : 8;
  const [turn, setTurn] = useState<1 | 2>(1);
  const [shotsLeft, setShotsLeft] = useState(maxTurns);
  const [p1Pts, setP1Pts] = useState(0);
  const [p2Pts, setP2Pts] = useState(0);
  const [angle, setAngle] = useState(50);
  const [power, setPower] = useState(70);
  const [msg, setMsg] = useState('Align striker & power to sink Queen or coins!');
  const [done, setDone] = useState(false);

  const sweetAngle = 52;
  const sweetPower = 68;

  useEffect(() => {
    if (showHints && !done) {
      onCoachMessage(`Carrom Coach: Set angle ~${sweetAngle}° and power ~${sweetPower}% to cut the corner pocket coin cleanly!`);
    }
  }, [showHints, done, onCoachMessage]);

  const strike = useCallback(
    (player: 1 | 2, useAngle: number, usePower: number) => {
      if (done) return;
      const err = Math.abs(useAngle - sweetAngle) * 0.7 + Math.abs(usePower - sweetPower) * 0.5;
      let pts = 0;
      if (err <= 10) { pts = 3; setMsg(`🎯 P${player} sank the RED QUEEN (+3)!`); playPocket(); }
      else if (err <= 22) { pts = 2; setMsg(`⚪ P${player} cleanly pocketed 2 coins (+2)!`); playPocket(); }
      else if (err <= 36) { pts = 1; setMsg(`⚫ P${player} tapped 1 corner coin (+1)!`); playTap(); }
      else { setMsg(`Missed pocket — striker clipped the rail.`); playWrong(); }

      const n1 = player === 1 ? p1Pts + pts : p1Pts;
      const n2 = player === 2 ? p2Pts + pts : p2Pts;
      setP1Pts(n1);
      setP2Pts(n2);

      if (player === 2) {
        const rem = shotsLeft - 1;
        setShotsLeft(rem);
        if (rem <= 0) {
          setDone(true);
          const w: 1 | 2 | 'draw' = n1 > n2 ? 1 : n2 > n1 ? 2 : 'draw';
          if (w === 1) playVictory();
          else playGameOver();
          onComplete(w, 60 + n1 * 12);
          return;
        }
      }
      setTurn(player === 1 ? 2 : 1);
    },
    [done, p1Pts, p2Pts, shotsLeft, onComplete]
  );

  useEffect(() => {
    if (mode !== 'coach' || turn !== 2 || done) return;
    const t = window.setTimeout(() => {
      strike(2, sweetAngle + (Math.random() * 24 - 12), sweetPower + (Math.random() * 20 - 10));
    }, 520);
    return () => window.clearTimeout(t);
  }, [mode, turn, done, strike]);

  const rad = ((angle - 50) * 0.9 * Math.PI) / 180;

  return (
    <div className="space-y-3 max-w-md mx-auto">
      <div className="flex justify-between text-xs font-bold">
        <span>⚪ P1: {p1Pts} pts</span>
        <span>Turns Left: {shotsLeft}</span>
        <span>🔴 {mode === 'coach' ? 'Bot' : 'P2'}: {p2Pts} pts</span>
      </div>
      <div className="rounded-2xl bg-amber-900/90 text-white p-4 border-4 border-amber-950 space-y-3 text-center">
        <p className="text-xs font-bold text-amber-100">{msg}</p>
        <svg viewBox="0 0 240 240" className="w-52 h-52 mx-auto rounded-2xl border-4 border-amber-950 bg-amber-100 shadow-inner">
          {[18, 222].map((px) => [18, 222].map((py) => (
            <circle key={`${px}-${py}`} cx={px} cy={py} r={12} fill="#0f172a" />
          )))}
          <circle cx={120} cy={120} r={26} fill="none" stroke="#b45309" strokeWidth={1.5} strokeDasharray="4 3" />
          <line x1={120} y1={202} x2={120 + Math.sin(rad) * 140} y2={202 - Math.cos(rad) * 140} stroke="#06b6d4" strokeWidth={2} strokeDasharray="5 4" />
          <circle cx={120} cy={120} r={8} fill="#ef4444" stroke="#7f1d1d" strokeWidth={1.5} />
          <circle cx={104} cy={104} r={7.5} fill="#ffffff" stroke="#334155" strokeWidth={1.2} />
          <circle cx={136} cy={104} r={7.5} fill="#1e293b" stroke="#0f172a" strokeWidth={1.2} />
          <circle cx={120} cy={202} r={9.5} fill="#06b6d4" stroke="#0f172a" strokeWidth={2} />
        </svg>
        <div className="space-y-2 text-xs text-left">
          <label className="block">
            <span className="flex justify-between font-bold"><span>Aim Angle: {angle}°</span>{showHints && <span className="text-emerald-300">Coach: {sweetAngle}°</span>}</span>
            <input type="range" min={10} max={90} value={angle} onChange={(e) => setAngle(Number(e.target.value))} className="w-full" />
          </label>
          <label className="block">
            <span className="flex justify-between font-bold"><span>Power: {power}%</span>{showHints && <span className="text-emerald-300">Coach: {sweetPower}%</span>}</span>
            <input type="range" min={20} max={100} value={power} onChange={(e) => setPower(Number(e.target.value))} className="w-full" />
          </label>
        </div>
        <button
          type="button"
          disabled={done || (mode === 'coach' && turn === 2)}
          onClick={() => strike(turn, angle, power)}
          className="w-full min-h-[46px] rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs disabled:opacity-45"
        >
          {turn === 1 ? '🎯 P1 Strike Coin!' : mode === 'coach' ? 'Coach Bot aiming…' : '🎯 P2 Strike Coin!'}
        </button>
      </div>
    </div>
  );
}

// =========================================================================
// 13. MATH SPEED DUEL 2P & COACH
// =========================================================================
function MathDuel2PEngine({ meta, mode, showHints, onCoachMessage, onComplete }: SubEngineProps) {
  const target = meta.id.includes('10') || meta.id.includes('turbo') ? 10 : 7;
  const makeQ = () => {
    const mult = meta.id.includes('mult') || meta.id.includes('pro');
    const a = Math.floor(Math.random() * 14) + 6;
    const b = Math.floor(Math.random() * (mult ? 11 : 25)) + 3;
    const ans = mult ? a * b : a + b;
    const label = mult ? `${a} × ${b}` : `${a} + ${b}`;
    const opts = new Set([ans]);
    while (opts.size < 4) opts.add(Math.max(1, ans + Math.floor(Math.random() * 13) - 6));
    const tip = mult
      ? `Shortcut: ${a}×${b} ends with digit ${(a * b) % 10}!`
      : `Shortcut: Group tens (${Math.floor(a / 10) * 10 + Math.floor(b / 10) * 10}) + ones (${(a % 10) + (b % 10)})!`;
    return { label, ans, opts: Array.from(opts).sort(() => Math.random() - 0.5), tip };
  };

  const [q, setQ] = useState(makeQ);
  const [p1, setP1] = useState(0);
  const [p2, setP2] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (showHints) onCoachMessage(q.tip);
  }, [q, showHints, onCoachMessage]);

  useEffect(() => {
    if (mode !== 'coach' || done) return;
    const t = window.setTimeout(() => {
      const n2 = p2 + 1;
      setP2(n2);
      if (n2 >= target) {
        setDone(true);
        playGameOver();
        onComplete(2, 50 + p1 * 12);
      } else {
        setQ(makeQ());
      }
    }, 3400);
    return () => window.clearTimeout(t);
  }, [mode, done, q, p2, p1, target, onComplete]);

  const answer = (player: 1 | 2, val: number) => {
    if (done) return;
    if (val === q.ans) {
      playCorrect();
      const n1 = player === 1 ? p1 + 1 : p1;
      const n2 = player === 2 ? p2 + 1 : p2;
      setP1(n1);
      setP2(n2);
      if (n1 >= target || n2 >= target) {
        setDone(true);
        const w: 1 | 2 = n1 >= target ? 1 : 2;
        if (w === 1) playVictory();
        else playGameOver();
        onComplete(w, 60 + n1 * 16);
      } else {
        setQ(makeQ());
      }
    } else {
      playWrong();
    }
  };

  return (
    <div className="space-y-4 max-w-md mx-auto text-center">
      <div className="flex justify-between text-xs font-bold">
        <span>P1: {p1}/{target}</span>
        <span>First to {target}</span>
        <span>{mode === 'coach' ? 'Coach Bot' : 'P2'}: {p2}/{target}</span>
      </div>
      <div className="rounded-2xl bg-slate-900 text-white p-5 space-y-4">
        <p className="text-3xl font-black tracking-tight">{q.label} = ?</p>
        <div className="space-y-3">
          <div className="space-y-1">
            <p className="text-[10px] font-bold uppercase text-cyan-300">Player 1 Answer</p>
            <div className="grid grid-cols-4 gap-2">
              {q.opts.map((o) => (
                <button
                  key={`p1-${o}`}
                  type="button"
                  disabled={done}
                  onClick={() => answer(1, o)}
                  className="min-h-[48px] rounded-xl bg-indigo-600 hover:bg-indigo-500 font-black text-sm"
                >
                  {o}
                </button>
              ))}
            </div>
          </div>
          {mode === 'local' && (
            <div className="space-y-1 pt-2 border-t border-slate-800">
              <p className="text-[10px] font-bold uppercase text-rose-300">Player 2 Answer</p>
              <div className="grid grid-cols-4 gap-2">
                {q.opts.map((o) => (
                  <button
                    key={`p2-${o}`}
                    type="button"
                    disabled={done}
                    onClick={() => answer(2, o)}
                    className="min-h-[48px] rounded-xl bg-rose-600 hover:bg-rose-500 font-black text-sm"
                  >
                    {o}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// =========================================================================
// 14. QUICK-DRAW REFLEX 2P & COACH
// =========================================================================
function Reflex2PEngine({ mode, showHints, onCoachMessage, onComplete }: SubEngineProps) {
  const [phase, setPhase] = useState<'ready' | 'go' | 'between'>('ready');
  const [p1, setP1] = useState(0);
  const [p2, setP2] = useState(0);
  const [msg, setMsg] = useState('Wait for EMERALD GREEN, then strike!');
  const [done, setDone] = useState(false);
  const goTimeRef = useRef<number>(0);

  const armRound = useCallback(() => {
    setPhase('ready');
    setMsg('Steady… WAIT for GREEN!');
    const waitMs = 1100 + Math.random() * 1900;
    const t = window.setTimeout(() => {
      goTimeRef.current = performance.now();
      setPhase('go');
      setMsg('NOW!! STRIKE!');
      if (showHints) onCoachMessage('React smoothly without flinching early!');
    }, waitMs);
    return t;
  }, [showHints, onCoachMessage]);

  useEffect(() => {
    if (done) return;
    const t = armRound();
    return () => window.clearTimeout(t);
  }, [armRound, done, p1, p2]);

  useEffect(() => {
    if (mode !== 'coach' || phase !== 'go' || done) return;
    const botDelay = 340 + Math.random() * 140;
    const t = window.setTimeout(() => {
      const n2 = p2 + 1;
      setP2(n2);
      playWrong();
      setMsg('Coach Bot fired first!');
      if (n2 >= 5) {
        setDone(true);
        playGameOver();
        onComplete(2, 55 + p1 * 15);
      } else setPhase('between');
    }, botDelay);
    return () => window.clearTimeout(t);
  }, [mode, phase, done, p1, p2, onComplete]);

  const strike = useCallback(
    (player: 1 | 2) => {
      if (done || phase === 'between') return;
      if (phase === 'ready') {
        // False start
        playWrong();
        const n1 = player === 2 ? p1 + 1 : p1;
        const n2 = player === 1 ? p2 + 1 : p2;
        setP1(n1);
        setP2(n2);
        setMsg(`P${player} false start! Point to rival.`);
        if (n1 >= 5 || n2 >= 5) {
          setDone(true);
          onComplete(n1 >= 5 ? 1 : 2, 55 + n1 * 15);
        } else setPhase('between');
        return;
      }
      const ms = Math.round(performance.now() - goTimeRef.current);
      playCorrect();
      const n1 = player === 1 ? p1 + 1 : p1;
      const n2 = player === 2 ? p2 + 1 : p2;
      setP1(n1);
      setP2(n2);
      setMsg(`⚡ P${player} struck in ${ms}ms!`);
      if (n1 >= 5 || n2 >= 5) {
        setDone(true);
        if (n1 >= 5) playVictory();
        else playGameOver();
        onComplete(n1 >= 5 ? 1 : 2, 95 + Math.max(0, 350 - ms) * 0.2);
      } else setPhase('between');
    },
    [done, phase, p1, p2, onComplete]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'a') strike(1);
      if (mode === 'local' && e.key.toLowerCase() === 'l') strike(2);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [strike, mode]);

  return (
    <div className="space-y-4 max-w-md mx-auto text-center">
      <div className="flex justify-between text-xs font-bold">
        <span>P1 (Key A): {p1}/5</span>
        <span>First to 5</span>
        <span>{mode === 'coach' ? 'Bot' : 'P2 (Key L)'}: {p2}/5</span>
      </div>
      <div
        className={`rounded-2xl p-6 text-white font-extrabold text-base transition-colors ${
          phase === 'go' ? 'bg-emerald-500 text-slate-950' : phase === 'ready' ? 'bg-rose-600' : 'bg-slate-800'
        }`}
      >
        {msg}
      </div>
      <div className={`grid gap-3 ${mode === 'local' ? 'grid-cols-2' : 'grid-cols-1'}`}>
        <button
          type="button"
          disabled={done}
          onClick={() => strike(1)}
          className="min-h-[68px] rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-sm"
        >
          ⚡ P1 STRIKE (or Key A)
        </button>
        {mode === 'local' && (
          <button
            type="button"
            disabled={done}
            onClick={() => strike(2)}
            className="min-h-[68px] rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-sm"
          >
            ⚡ P2 STRIKE (or Key L)
          </button>
        )}
      </div>
    </div>
  );
}

// =========================================================================
// 15. TUG OF WAR / BEAM CLASH 2P & COACH
// =========================================================================
function Tug2PEngine({ mode, showHints, onCoachMessage, onComplete }: SubEngineProps) {
  const [balance, setBalance] = useState(0); // -10 (P2 wins) to +10 (P1 wins)
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (showHints) onCoachMessage('Rapidly tap with alternating fingers on touch or tap A vs L on PC!');
  }, [showHints, onCoachMessage]);

  useEffect(() => {
    if (mode !== 'coach' || done) return;
    const id = window.setInterval(() => {
      setBalance((b) => {
        const next = b - 1;
        if (next <= -10) {
          setDone(true);
          playGameOver();
          onComplete(2, 45);
        }
        return Math.max(-10, next);
      });
    }, 310);
    return () => window.clearInterval(id);
  }, [mode, done, onComplete]);

  const pull = useCallback(
    (player: 1 | 2) => {
      if (done) return;
      playTap();
      setBalance((b) => {
        const next = player === 1 ? b + 1 : b - 1;
        if (next >= 10) {
          setDone(true);
          playVictory();
          onComplete(1, 125);
        } else if (next <= -10) {
          setDone(true);
          playGameOver();
          onComplete(2, 45);
        }
        return Math.max(-10, Math.min(10, next));
      });
    },
    [done, onComplete]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'a') pull(1);
      if (mode === 'local' && e.key.toLowerCase() === 'l') pull(2);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pull, mode]);

  const pct = ((balance + 10) / 20) * 100;

  return (
    <div className="space-y-4 max-w-md mx-auto text-center">
      <div className="flex justify-between text-xs font-bold">
        <span className="text-indigo-500">← P1 Pull (+10)</span>
        <span className="font-mono">{balance > 0 ? `+${balance}` : balance}</span>
        <span className="text-rose-500">{mode === 'coach' ? 'Bot' : 'P2'} Pull (-10) →</span>
      </div>
      <div className="h-7 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden relative border border-slate-300 dark:border-slate-700">
        <div className="h-full bg-gradient-to-r from-indigo-500 to-cyan-400 transition-all duration-75" style={{ width: `${pct}%` }} />
        <div className="absolute inset-y-0 left-1/2 w-0.5 bg-white/80" />
      </div>
      <div className={`grid gap-3 ${mode === 'local' ? 'grid-cols-2' : 'grid-cols-1'}`}>
        <button
          type="button"
          disabled={done}
          onClick={() => pull(1)}
          className="min-h-[64px] rounded-2xl bg-indigo-600 active:scale-95 text-white font-extrabold text-sm transition"
        >
          🪢 P1 PULL! (Key A)
        </button>
        {mode === 'local' && (
          <button
            type="button"
            disabled={done}
            onClick={() => pull(2)}
            className="min-h-[64px] rounded-2xl bg-rose-600 active:scale-95 text-white font-extrabold text-sm transition"
          >
            🪢 P2 PULL! (Key L)
          </button>
        )}
      </div>
    </div>
  );
}

// =========================================================================
// 16. ROCK PAPER SCISSORS 2P & COACH
// =========================================================================
function Rps2PEngine({ meta, mode, showHints, onCoachMessage, onComplete }: SubEngineProps) {
  const bestOf = meta.id.includes('9') ? 5 : meta.id.includes('blitz') ? 3 : 4;
  type Throw = 'rock' | 'paper' | 'scissors';
  const [p1, setP1] = useState(0);
  const [p2, setP2] = useState(0);
  const [p1Pick, setP1Pick] = useState<Throw | null>(null);
  const [botFreq, setBotFreq] = useState<Record<Throw, number>>({ rock: 1, paper: 1, scissors: 1 });
  const [log, setLog] = useState('Choose Rock, Paper, or Scissors!');
  const [done, setDone] = useState(false);

  const counterFor = (t: Throw): Throw => (t === 'rock' ? 'paper' : t === 'paper' ? 'scissors' : 'rock');
  const recommended: Throw = useMemo(() => {
    const most = (Object.entries(botFreq) as Array<[Throw, number]>).sort((a, b) => b[1] - a[1])[0][0];
    return counterFor(most);
  }, [botFreq]);

  useEffect(() => {
    if (showHints && !done) {
      onCoachMessage(`Pattern Coach recommends ${recommended.toUpperCase()} based on opponent throw tendencies!`);
    }
  }, [recommended, showHints, done, onCoachMessage]);

  const resolve = (t1: Throw, t2: Throw) => {
    setBotFreq((f) => ({ ...f, [t2]: f[t2] + 1 }));
    let n1 = p1;
    let n2 = p2;
    if (t1 === t2) {
      playTap();
      setLog(`Tie! Both chose ${t1}.`);
    } else if (counterFor(t2) === t1) {
      playCorrect();
      n1++;
      setP1(n1);
      setLog(`P1 wins round! ${t1} beats ${t2}.`);
    } else {
      playWrong();
      n2++;
      setP2(n2);
      setLog(`${mode === 'coach' ? 'Bot' : 'P2'} wins round! ${t2} beats ${t1}.`);
    }
    setP1Pick(null);
    if (n1 >= bestOf || n2 >= bestOf) {
      setDone(true);
      const w: 1 | 2 = n1 >= bestOf ? 1 : 2;
      if (w === 1) playVictory();
      else playGameOver();
      onComplete(w, 60 + n1 * 18);
    }
  };

  const tapThrow = (t: Throw) => {
    if (done) return;
    if (mode === 'coach') {
      const choices: Throw[] = ['rock', 'paper', 'scissors'];
      const botPick = choices[Math.floor(Math.random() * 3)];
      resolve(t, botPick);
    } else if (!p1Pick) {
      playTap();
      setP1Pick(t);
      setLog('P1 locked in! Now P2 choose without peeking.');
    } else {
      resolve(p1Pick, t);
    }
  };

  return (
    <div className="space-y-4 max-w-md mx-auto text-center">
      <div className="flex justify-between text-xs font-bold">
        <span>P1: {p1}/{bestOf}</span>
        <span>First to {bestOf}</span>
        <span>{mode === 'coach' ? 'Bot' : 'P2'}: {p2}/{bestOf}</span>
      </div>
      <div className="rounded-2xl bg-slate-100 dark:bg-slate-800 p-4 text-xs font-bold">{log}</div>
      <div className="grid grid-cols-3 gap-2">
        {(
          [
            { id: 'rock', label: '✊ Rock' },
            { id: 'paper', label: '✋ Paper' },
            { id: 'scissors', label: '✌️ Scissors' },
          ] as Array<{ id: Throw; label: string }>
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            disabled={done}
            onClick={() => tapThrow(item.id)}
            className={`min-h-[60px] rounded-2xl font-extrabold text-sm border transition ${
              showHints && recommended === item.id && !done && !(mode === 'local' && p1Pick)
                ? 'bg-emerald-500 text-slate-950 border-emerald-200'
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}

// =========================================================================
// 17. HIGH-CARD WAR 2P & COACH
// =========================================================================
function WarCards2PEngine({ meta, mode, showHints, onCoachMessage, onComplete }: SubEngineProps) {
  const maxRounds = meta.id.includes('blitz') ? 7 : 9;
  const ranks = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
  const suits = ['♣', '♦', '♥', '♠'];
  const [round, setRound] = useState(1);
  const [p1, setP1] = useState(0);
  const [p2, setP2] = useState(0);
  const [cards, setCards] = useState<{ c1: string; c2: string } | null>(null);
  const [done, setDone] = useState(false);

  const draw = () => {
    if (done) return;
    const r1 = Math.floor(Math.random() * 13);
    const s1 = Math.floor(Math.random() * 4);
    const r2 = Math.floor(Math.random() * 13);
    const s2 = Math.floor(Math.random() * 4);
    setCards({ c1: `${ranks[r1]}${suits[s1]}`, c2: `${ranks[r2]}${suits[s2]}` });

    const score1 = r1 * 4 + s1;
    const score2 = r2 * 4 + s2;
    let n1 = p1;
    let n2 = p2;
    if (score1 >= score2) {
      n1++;
      setP1(n1);
      playCorrect();
    } else {
      n2++;
      setP2(n2);
      playWrong();
    }
    if (showHints) {
      onCoachMessage(`Suit order breaks ties: ♠ > ♥ > ♦ > ♣! (${n1} vs ${n2})`);
    }

    if (round >= maxRounds) {
      setDone(true);
      const w: 1 | 2 | 'draw' = n1 > n2 ? 1 : n2 > n1 ? 2 : 'draw';
      if (w === 1) playVictory();
      else playGameOver();
      onComplete(w, 55 + n1 * 14);
    } else {
      setRound((r) => r + 1);
    }
  };

  return (
    <div className="space-y-4 max-w-md mx-auto text-center">
      <div className="flex justify-between text-xs font-bold">
        <span>P1: {p1}</span>
        <span>Draw {round}/{maxRounds}</span>
        <span>{mode === 'coach' ? 'Bot' : 'P2'}: {p2}</span>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-2xl bg-indigo-950 text-white p-6 border border-indigo-700">
          <p className="text-[11px] uppercase text-cyan-300 font-bold mb-1">Player 1</p>
          <p className="text-4xl font-black">{cards?.c1 ?? '🂠'}</p>
        </div>
        <div className="rounded-2xl bg-rose-950 text-white p-6 border border-rose-700">
          <p className="text-[11px] uppercase text-rose-300 font-bold mb-1">{mode === 'coach' ? 'Bot' : 'Player 2'}</p>
          <p className="text-4xl font-black">{cards?.c2 ?? '🂠'}</p>
        </div>
      </div>
      <button
        type="button"
        disabled={done}
        onClick={draw}
        className="w-full min-h-[48px] rounded-2xl madss-gradient text-white font-extrabold text-sm disabled:opacity-45"
      >
        🃏 Flip Next Duel Cards
      </button>
    </div>
  );
}

// =========================================================================
// 18. PIG / GREED DICE EV DUEL 2P & COACH
// =========================================================================
function DiceDuel2PEngine({ meta, mode, showHints, onCoachMessage, onComplete }: SubEngineProps) {
  const target = meta.id.includes('100') ? 100 : meta.id.includes('40') ? 40 : meta.id.includes('60') ? 60 : 50;
  const [p1, setP1] = useState(0);
  const [p2, setP2] = useState(0);
  const [turnPot, setTurnPot] = useState(0);
  const [lastDie, setLastDie] = useState<number | null>(null);
  const [turn, setTurn] = useState<1 | 2>(1);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!showHints || done || (mode === 'coach' && turn === 2)) return;
    if (turnPot >= 16 || (turn === 1 ? p1 : p2) + turnPot >= target) {
      onCoachMessage(`Probability Coach: BANK NOW! Turn pot is ${turnPot} — holding protects expected value!`);
    } else {
      onCoachMessage(`Probability Coach: SAFE TO ROLL! Expected gain beats risk below 16 pot points.`);
    }
  }, [turnPot, showHints, done, mode, turn, p1, p2, target, onCoachMessage]);

  const rollDie = useCallback(
    (player: 1 | 2) => {
      if (done) return;
      const d = Math.floor(Math.random() * 6) + 1;
      playDiceRoll();
      setLastDie(d);
      if (d === 1) {
        playWrong();
        setTurnPot(0);
        setTurn(player === 1 ? 2 : 1);
      } else {
        setTurnPot((pot) => pot + d);
      }
    },
    [done]
  );

  const bank = useCallback(
    (player: 1 | 2) => {
      if (done || turnPot === 0) return;
      playCorrect();
      const n1 = player === 1 ? p1 + turnPot : p1;
      const n2 = player === 2 ? p2 + turnPot : p2;
      setP1(n1);
      setP2(n2);
      setTurnPot(0);
      if (n1 >= target || n2 >= target) {
        setDone(true);
        const w: 1 | 2 = n1 >= target ? 1 : 2;
        if (w === 1) playVictory();
        else playGameOver();
        onComplete(w, 60 + n1);
      } else {
        setTurn(player === 1 ? 2 : 1);
      }
    },
    [done, turnPot, p1, p2, target, onComplete]
  );

  useEffect(() => {
    if (mode !== 'coach' || turn !== 2 || done) return;
    const t = window.setTimeout(() => {
      if (p2 + turnPot >= target || turnPot >= 16) bank(2);
      else rollDie(2);
    }, 550);
    return () => window.clearTimeout(t);
  }, [mode, turn, done, p2, turnPot, target, bank, rollDie]);

  return (
    <div className="space-y-4 max-w-md mx-auto text-center">
      <div className="flex justify-between text-xs font-bold">
        <span>P1 Banked: {p1}/{target}</span>
        <span>{mode === 'coach' ? 'Bot' : 'P2'} Banked: {p2}/{target}</span>
      </div>
      <div className="rounded-2xl bg-slate-100 dark:bg-slate-800/80 p-5 space-y-2">
        <p className="text-xs font-bold text-slate-500">
          {done ? 'Target Reached!' : turn === 1 ? 'P1 Turn' : mode === 'coach' ? 'Bot Rolling…' : 'P2 Turn'}
        </p>
        <p className="text-4xl font-black">🎲 {lastDie ?? '—'}</p>
        <p className="text-sm font-extrabold text-amber-500">Unbanked Turn Pot: +{turnPot}</p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={done || (mode === 'coach' && turn === 2)}
          onClick={() => rollDie(turn)}
          className={`min-h-[46px] rounded-xl font-extrabold text-xs ${
            showHints && turnPot < 16 && !done ? 'bg-emerald-500 text-slate-950' : 'bg-indigo-600 text-white disabled:opacity-40'
          }`}
        >
          🎲 Roll Again
        </button>
        <button
          type="button"
          disabled={done || turnPot === 0 || (mode === 'coach' && turn === 2)}
          onClick={() => bank(turn)}
          className={`min-h-[46px] rounded-xl font-extrabold text-xs ${
            showHints && turnPot >= 16 && !done ? 'bg-amber-400 text-slate-950 ring-2 ring-amber-200' : 'bg-slate-800 text-white disabled:opacity-40'
          }`}
        >
          🏦 Bank (+{turnPot})
        </button>
      </div>
    </div>
  );
}
