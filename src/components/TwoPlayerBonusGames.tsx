import React, { useEffect, useRef, useState } from 'react';
import { playCorrect, playGameOver, playGoal, playTap, playVictory, playWrong } from '../lib/sounds';
import type { TwoPlayerPlayStyle } from './TwoPlayer100Engines';

interface TwoPlayerBonusProps {
  mode: TwoPlayerPlayStyle;
  showHints: boolean;
  onCoachMessage: (msg: string) => void;
  onComplete: (winner: 1 | 2 | 'draw', p1Score: number) => void;
}

// =========================================================================
// 1. AIR HOCKEY 2P (Real-Time Canvas)
// =========================================================================
export function AirHockey2P({ mode, onCoachMessage, onComplete }: TwoPlayerBonusProps) {
  const cvRef = useRef<HTMLCanvasElement | null>(null);
  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const [done, setDone] = useState(false);

  const st = useRef({
    p1x: 160, p1y: 290,
    p2x: 160, p2y: 50,
    px: 160, py: 170, vx: 2.8, vy: 3.1,
    s1: 0, s2: 0, over: false,
  });

  useEffect(() => {
    onCoachMessage('Drag your blue striker on the lower half (or use A/D). Hit with forward speed for crisp bank goals!');
  }, [onCoachMessage]);

  useEffect(() => {
    const W = 320, H = 340, PR = 11, MR = 19, GOAL_W = 108;
    const keys = new Set<string>();
    const onDown = (e: KeyboardEvent) => keys.add(e.key.toLowerCase());
    const onUp = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);

    let raf = 0;
    const loop = () => {
      const s = st.current;
      if (!s.over) {
        if (keys.has('a') || keys.has('arrowleft')) s.p1x = Math.max(MR, s.p1x - 5.5);
        if (keys.has('d') || keys.has('arrowright')) s.p1x = Math.min(W - MR, s.p1x + 5.5);
        if (mode === 'local') {
          if (keys.has('j')) s.p2x = Math.max(MR, s.p2x - 5.5);
          if (keys.has('l')) s.p2x = Math.min(W - MR, s.p2x + 5.5);
        } else {
          const target = Math.max(MR, Math.min(W - MR, s.px));
          s.p2x += (target - s.p2x) * 0.085;
        }
        s.px += s.vx;
        s.py += s.vy;
        if (s.px < PR || s.px > W - PR) s.vx *= -1;

        const inGoalX = s.px > (W - GOAL_W) / 2 && s.px < (W + GOAL_W) / 2;
        if (s.py < PR) {
          if (inGoalX) {
            playGoal();
            s.s1 += 1;
            setScores([s.s1, s.s2]);
            s.px = W / 2; s.py = H / 2; s.vx = (Math.random() - 0.5) * 4.5; s.vy = 3.2;
            if (s.s1 >= 5) { s.over = true; setDone(true); playVictory(); onComplete(1, s.s1 * 30); }
          } else { s.vy = Math.abs(s.vy); }
        } else if (s.py > H - PR) {
          if (inGoalX) {
            playWrong();
            s.s2 += 1;
            setScores([s.s1, s.s2]);
            s.px = W / 2; s.py = H / 2; s.vx = (Math.random() - 0.5) * 4.5; s.vy = -3.2;
            if (s.s2 >= 5) { s.over = true; setDone(true); playGameOver(); onComplete(2, s.s1 * 20); }
          } else { s.vy = -Math.abs(s.vy); }
        }

        const bounce = (mx: number, my: number) => {
          const dx = s.px - mx, dy = s.py - my;
          const dist = Math.hypot(dx, dy);
          if (dist < PR + MR && dist > 0.01) {
            const nx = dx / dist, ny = dy / dist;
            const speed = Math.min(7.8, Math.max(4.4, Math.hypot(s.vx, s.vy) * 1.06));
            s.vx = nx * speed;
            s.vy = ny * speed;
            s.px = mx + nx * (PR + MR + 1);
            s.py = my + ny * (PR + MR + 1);
            playTap();
          }
        };
        bounce(s.p1x, s.p1y);
        bounce(s.p2x, s.p2y);
      }

      const cv = cvRef.current;
      if (cv) {
        const ctx = cv.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(0, 0, W, H);
          ctx.strokeStyle = 'rgba(56,189,248,0.35)';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(0, H / 2); ctx.lineTo(W, H / 2); ctx.stroke();
          ctx.beginPath(); ctx.arc(W / 2, H / 2, 42, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = '#f43f5e';
          ctx.fillRect((W - GOAL_W) / 2, 0, GOAL_W, 6);
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect((W - GOAL_W) / 2, H - 6, GOAL_W, 6);
          ctx.fillStyle = '#fb7185';
          ctx.beginPath(); ctx.arc(s.p2x, s.p2y, MR, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath(); ctx.arc(s.p1x, s.p1y, MR, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#facc15';
          ctx.beginPath(); ctx.arc(s.px, s.py, PR, 0, Math.PI * 2); ctx.fill();
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, [mode, onComplete]);

  const handlePointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 320;
    const y = ((e.clientY - rect.top) / rect.height) * 340;
    if (y > 170) {
      st.current.p1x = Math.max(19, Math.min(301, x));
      st.current.p1y = Math.max(195, Math.min(315, y));
    } else if (mode === 'local') {
      st.current.p2x = Math.max(19, Math.min(301, x));
      st.current.p2y = Math.max(25, Math.min(145, y));
    }
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex items-center gap-6 text-sm font-extrabold">
        <span className="text-sky-700 dark:text-sky-300">P1: {scores[0]}</span>
        <span className="text-xs text-slate-500">First to 5</span>
        <span className="text-rose-700 dark:text-rose-300">{mode === 'coach' ? 'Coach' : 'P2'}: {scores[1]}</span>
      </div>
      <canvas
        ref={cvRef}
        width={320}
        height={340}
        onPointerMove={handlePointer}
        onPointerDown={handlePointer}
        className="rounded-2xl border-2 border-cyan-500/60 touch-none max-w-full"
      />
      {done && <p className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400">Match finished! Hit Restart above to rematch.</p>}
    </div>
  );
}

// =========================================================================
// 2. TABLE TENNIS RALLY (PONG 2P)
// =========================================================================
export function Pong2P({ mode, onCoachMessage, onComplete }: TwoPlayerBonusProps) {
  const cvRef = useRef<HTMLCanvasElement | null>(null);
  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const st = useRef({ p1y: 120, p2y: 120, bx: 180, by: 120, vx: 3.4, vy: 2.3, s1: 0, s2: 0, over: false });

  useEffect(() => {
    onCoachMessage('Move W/S (or drag left side). P2 uses ↑/↓. Strike with the paddle edge to add sharp angles!');
  }, [onCoachMessage]);

  useEffect(() => {
    const W = 360, H = 240, PH = 54, PW = 10;
    const keys = new Set<string>();
    const onD = (e: KeyboardEvent) => keys.add(e.key.toLowerCase());
    const onU = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
    window.addEventListener('keydown', onD);
    window.addEventListener('keyup', onU);
    let raf = 0;
    const loop = () => {
      const s = st.current;
      if (!s.over) {
        if (keys.has('w')) s.p1y = Math.max(PH / 2, s.p1y - 4.8);
        if (keys.has('s')) s.p1y = Math.min(H - PH / 2, s.p1y + 4.8);
        if (mode === 'local') {
          if (keys.has('arrowup')) s.p2y = Math.max(PH / 2, s.p2y - 4.8);
          if (keys.has('arrowdown')) s.p2y = Math.min(H - PH / 2, s.p2y + 4.8);
        } else {
          s.p2y += (s.by - s.p2y) * 0.085;
        }
        s.bx += s.vx; s.by += s.vy;
        if (s.by < 7 || s.by > H - 7) s.vy *= -1;
        if (s.bx < 22 && Math.abs(s.by - s.p1y) < PH / 2 + 6 && s.vx < 0) {
          s.vx = Math.min(7.2, Math.abs(s.vx) * 1.07);
          s.vy += (s.by - s.p1y) * 0.09;
          playTap();
        }
        if (s.bx > W - 22 && Math.abs(s.by - s.p2y) < PH / 2 + 6 && s.vx > 0) {
          s.vx = -Math.min(7.2, Math.abs(s.vx) * 1.07);
          s.vy += (s.by - s.p2y) * 0.09;
          playTap();
        }
        if (s.bx < 0) {
          playWrong();
          s.s2 += 1; setScores([s.s1, s.s2]);
          s.bx = W / 2; s.by = H / 2; s.vx = 3.4; s.vy = (Math.random() - 0.5) * 3.5;
          if (s.s2 >= 5) { s.over = true; onComplete(2, s.s1 * 20); }
        } else if (s.bx > W) {
          playGoal();
          s.s1 += 1; setScores([s.s1, s.s2]);
          s.bx = W / 2; s.by = H / 2; s.vx = -3.4; s.vy = (Math.random() - 0.5) * 3.5;
          if (s.s1 >= 5) { s.over = true; playVictory(); onComplete(1, s.s1 * 30); }
        }
      }
      const cv = cvRef.current;
      if (cv) {
        const ctx = cv.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#064e3b';
          ctx.fillRect(0, 0, W, H);
          ctx.strokeStyle = 'rgba(255,255,255,0.4)';
          ctx.setLineDash([6, 6]);
          ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = '#38bdf8'; ctx.fillRect(10, s.p1y - PH / 2, PW, PH);
          ctx.fillStyle = '#fb7185'; ctx.fillRect(W - 20, s.p2y - PH / 2, PW, PH);
          ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(s.bx, s.by, 7, 0, Math.PI * 2); ctx.fill();
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', onD); window.removeEventListener('keyup', onU); };
  }, [mode, onComplete]);

  const drag = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 360;
    const y = Math.max(27, Math.min(213, ((e.clientY - r.top) / r.height) * 240));
    if (x < 180) st.current.p1y = y;
    else if (mode === 'local') st.current.p2y = y;
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex items-center gap-6 text-sm font-extrabold">
        <span className="text-sky-700 dark:text-sky-300">P1: {scores[0]}</span>
        <span className="text-xs text-slate-500">First to 5</span>
        <span className="text-rose-700 dark:text-rose-300">{mode === 'coach' ? 'Coach' : 'P2'}: {scores[1]}</span>
      </div>
      <canvas ref={cvRef} width={360} height={240} onPointerMove={drag} onPointerDown={drag} className="rounded-2xl border-2 border-emerald-500/70 touch-none max-w-full" />
    </div>
  );
}

// =========================================================================
// 3. NAVAL DUEL 2P (BATTLESHIP)
// =========================================================================
function randomShips(size: number, count: number): Set<string> {
  const s = new Set<string>();
  while (s.size < count) {
    s.add(`${Math.floor(Math.random() * size)},${Math.floor(Math.random() * size)}`);
  }
  return s;
}

export function Battleship2P({ mode, onCoachMessage, onComplete }: TwoPlayerBonusProps) {
  const SIZE = 5;
  const TOTAL = 5;
  const [turn, setTurn] = useState<1 | 2>(1);
  const [p1Ships] = useState<Set<string>>(() => randomShips(SIZE, TOTAL));
  const [p2Ships] = useState<Set<string>>(() => randomShips(SIZE, TOTAL));
  const [p1Shots, setP1Shots] = useState<Record<string, 'hit' | 'miss'>>({});
  const [p2Shots, setP2Shots] = useState<Record<string, 'hit' | 'miss'>>({});
  const [over, setOver] = useState(false);

  const p1Hits = Object.values(p1Shots).filter((v) => v === 'hit').length;
  const p2Hits = Object.values(p2Shots).filter((v) => v === 'hit').length;

  useEffect(() => {
    onCoachMessage('Fire across the enemy ocean grid — first fleet to score 5 direct hits wins!');
  }, [onCoachMessage]);

  const botFire = (curShots: Record<string, 'hit' | 'miss'>) => {
    const avail: string[] = [];
    for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) if (!curShots[`${r},${c}`]) avail.push(`${r},${c}`);
    if (avail.length === 0) return;
    const pick = avail[Math.floor(Math.random() * avail.length)];
    const hit = p1Ships.has(pick);
    const next = { ...curShots, [pick]: hit ? 'hit' : 'miss' } as Record<string, 'hit' | 'miss'>;
    setP2Shots(next);
    const hits = Object.values(next).filter((v) => v === 'hit').length;
    if (hits >= TOTAL) {
      playGameOver();
      setOver(true);
      onComplete(2, p1Hits * 20);
    } else {
      setTurn(1);
    }
  };

  const shoot = (targetBoard: 1 | 2, r: number, c: number) => {
    if (over) return;
    const key = `${r},${c}`;
    if (targetBoard === 2 && turn === 1) {
      if (p1Shots[key]) return;
      const hit = p2Ships.has(key);
      if (hit) playCorrect(); else playTap();
      const next = { ...p1Shots, [key]: hit ? 'hit' : 'miss' } as Record<string, 'hit' | 'miss'>;
      setP1Shots(next);
      if (Object.values(next).filter((v) => v === 'hit').length >= TOTAL) {
        playVictory(); setOver(true); onComplete(1, 140); return;
      }
      if (mode === 'coach') {
        setTurn(2);
        window.setTimeout(() => botFire(p2Shots), 320);
      } else {
        setTurn(2);
      }
    } else if (targetBoard === 1 && turn === 2 && mode === 'local') {
      if (p2Shots[key]) return;
      const hit = p1Ships.has(key);
      if (hit) playCorrect(); else playTap();
      const next = { ...p2Shots, [key]: hit ? 'hit' : 'miss' } as Record<string, 'hit' | 'miss'>;
      setP2Shots(next);
      if (Object.values(next).filter((v) => v === 'hit').length >= TOTAL) {
        playVictory(); setOver(true); onComplete(2, p1Hits * 20); return;
      }
      setTurn(1);
    }
  };

  const renderGrid = (targetBoard: 1 | 2, shots: Record<string, 'hit' | 'miss'>) => (
    <div className="space-y-1.5">
      <p className="text-xs font-extrabold">
        {targetBoard === 2 ? `Enemy Ocean (P1 Hits: ${p1Hits}/5)` : `P1 Ocean (${mode === 'coach' ? 'Bot' : 'P2'} Hits: ${p2Hits}/5)`}
      </p>
      <div className="inline-grid grid-cols-5 gap-1">
        {Array.from({ length: SIZE }, (_, r) =>
          Array.from({ length: SIZE }, (_, c) => {
            const st = shots[`${r},${c}`];
            return (
              <button
                key={`${r},${c}`}
                type="button"
                onClick={() => shoot(targetBoard, r, c)}
                className={`h-9 w-9 rounded-lg border text-xs font-bold transition-colors ${
                  st === 'hit'
                    ? 'bg-rose-600 text-white border-rose-700'
                    : st === 'miss'
                      ? 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                      : 'bg-sky-100 dark:bg-sky-950/60 border-sky-300 dark:border-sky-800 hover:bg-sky-200'
                }`}
              >
                {st === 'hit' ? '💥' : st === 'miss' ? '•' : ''}
              </button>
            );
          })
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-4 text-center">
      <p className="text-xs font-extrabold text-indigo-700 dark:text-cyan-300">
        {over ? 'Battle Complete!' : turn === 1 ? 'P1 Turn — Fire at Enemy Ocean' : mode === 'coach' ? 'Bot aiming…' : 'P2 Turn — Fire at P1 Ocean'}
      </p>
      <div className="flex flex-wrap justify-center gap-6">
        {renderGrid(2, p1Shots)}
        {renderGrid(1, p2Shots)}
      </div>
    </div>
  );
}

// =========================================================================
// 4. MEMORY PAIRS DUEL 2P
// =========================================================================
const MEM_EMOJIS = ['🚀', '🧬', '⚡', '🎯', '🪐', '🎹', '🔥', '💎'];

export function MemoryPairs2P({ mode, showHints, onCoachMessage, onComplete }: TwoPlayerBonusProps) {
  const [deck] = useState<string[]>(() => {
    const arr = [...MEM_EMOJIS, ...MEM_EMOJIS];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  });
  const [matched, setMatched] = useState<Set<number>>(() => new Set());
  const [open, setOpen] = useState<number[]>([]);
  const [turn, setTurn] = useState<1 | 2>(1);
  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const [lock, setLock] = useState(false);

  const flip = (idx: number) => {
    if (lock || matched.has(idx) || open.includes(idx)) return;
    playTap();
    const nextOpen = [...open, idx];
    setOpen(nextOpen);
    if (nextOpen.length < 2) return;
    setLock(true);
    const [a, b] = nextOpen;
    if (deck[a] === deck[b]) {
      playCorrect();
      window.setTimeout(() => {
        const nextM = new Set(matched);
        nextM.add(a); nextM.add(b);
        setMatched(nextM);
        setOpen([]);
        const ns: [number, number] = turn === 1 ? [scores[0] + 1, scores[1]] : [scores[0], scores[1] + 1];
        setScores(ns);
        setLock(false);
        if (nextM.size === deck.length) {
          playVictory();
          onComplete(ns[0] > ns[1] ? 1 : ns[0] < ns[1] ? 2 : 'draw', ns[0] * 25);
        } else if (showHints) {
          onCoachMessage(`Match! Player ${turn} keeps the turn!`);
        }
      }, 360);
    } else {
      playWrong();
      window.setTimeout(() => {
        setOpen([]);
        const nextTurn: 1 | 2 = turn === 1 ? 2 : 1;
        setTurn(nextTurn);
        setLock(false);
        if (mode === 'coach' && nextTurn === 2) {
          const avail = deck.map((_, i) => i).filter((i) => !matched.has(i));
          if (avail.length >= 2) {
            const p1 = avail[Math.floor(Math.random() * avail.length)];
            const rest = avail.filter((x) => x !== p1);
            const p2 = rest[Math.floor(Math.random() * rest.length)];
            setOpen([p1, p2]);
            window.setTimeout(() => {
              if (deck[p1] === deck[p2]) {
                const nm = new Set(matched); nm.add(p1); nm.add(p2); setMatched(nm);
                setScores((prev) => [prev[0], prev[1] + 1]);
              }
              setOpen([]);
              setTurn(1);
            }, 520);
          }
        }
      }, 520);
    }
  };

  return (
    <div className="space-y-4 text-center">
      <div className="flex items-center justify-center gap-6 text-sm font-extrabold">
        <span className={turn === 1 ? 'text-indigo-700 dark:text-cyan-300 underline' : 'text-slate-500'}>P1: {scores[0]}</span>
        <span className={turn === 2 ? 'text-rose-700 dark:text-rose-300 underline' : 'text-slate-500'}>{mode === 'coach' ? 'Bot' : 'P2'}: {scores[1]}</span>
      </div>
      <div className="inline-grid grid-cols-4 gap-2">
        {deck.map((emoji, idx) => {
          const shown = matched.has(idx) || open.includes(idx);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => flip(idx)}
              className={`h-14 w-14 rounded-2xl border-2 text-2xl font-bold transition-colors ${
                matched.has(idx)
                  ? 'bg-emerald-100 dark:bg-emerald-950/60 border-emerald-400'
                  : shown
                    ? 'bg-white dark:bg-slate-900 border-indigo-500'
                    : 'bg-indigo-600 border-indigo-700 text-white hover:bg-indigo-500'
              }`}
            >
              {shown ? emoji : '?'}
            </button>
          );
        })}
      </div>
    </div>
  );
}
