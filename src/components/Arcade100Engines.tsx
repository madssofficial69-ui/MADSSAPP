import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, RefreshCw, Trophy, Volume2 } from 'lucide-react';
import {
  ARCADE_100_META,
  ARENA_QUESTION_BANKS,
  generateProceduralMathQuestion,
} from '../data/arcade100Catalog';
import {
  playCorrect,
  playGameOver,
  playLaser,
  playMatch,
  playStartGame,
  playTap,
  playToneForGrid,
  playVictory,
  playWrong,
} from '../lib/sounds';

interface EngineProps {
  gameId: string;
  onFinish: (gameKey: string, title: string, score: number, xp: number, coins: number) => void;
  onExit: () => void;
}

function getGameMeta(id: string) {
  return ARCADE_100_META.find((g) => g.id === id) ?? ARCADE_100_META[0];
}

// =========================================================================
// 1. REAL-TIME 60FPS HTML5 CANVAS ARCADE ENGINE (10 DISTINCT MODES)
// =========================================================================
function CanvasActionGame({ gameId, onFinish, onExit }: EngineProps) {
  const meta = getGameMeta(gameId);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'ready' | 'playing' | 'over'>('ready');
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const finishOnceRef = useRef(false);

  const controlsRef = useRef<{
    left: boolean;
    right: boolean;
    up: boolean;
    down: boolean;
    tapTrigger: number;
    pointerX: number | null;
    pointerY: number | null;
    clickX: number | null;
    clickY: number | null;
  }>({
    left: false,
    right: false,
    up: false,
    down: false,
    tapTrigger: 0,
    pointerX: null,
    pointerY: null,
    clickX: null,
    clickY: null,
  });

  const endRound = useCallback(
    (finalScore: number) => {
      if (finishOnceRef.current) return;
      finishOnceRef.current = true;
      setPhase('over');
      setScore(finalScore);
      if (finalScore >= 5) playVictory();
      else playGameOver();
      const xp = Math.max(8, Math.min(75, Math.round(finalScore * 1.4)));
      const coins = Math.max(4, Math.min(35, Math.round(xp * 0.5)));
      onFinish(meta.id, meta.title, finalScore, xp, coins);
    },
    [meta.id, meta.title, onFinish]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowLeft', 'KeyA'].includes(e.code)) controlsRef.current.left = true;
      if (['ArrowRight', 'KeyD'].includes(e.code)) controlsRef.current.right = true;
      if (['ArrowUp', 'KeyW'].includes(e.code)) {
        e.preventDefault();
        controlsRef.current.up = true;
        controlsRef.current.tapTrigger += 1;
      }
      if (['ArrowDown', 'KeyS'].includes(e.code)) {
        e.preventDefault();
        controlsRef.current.down = true;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        controlsRef.current.tapTrigger += 1;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (['ArrowLeft', 'KeyA'].includes(e.code)) controlsRef.current.left = false;
      if (['ArrowRight', 'KeyD'].includes(e.code)) controlsRef.current.right = false;
      if (['ArrowUp', 'KeyW'].includes(e.code)) controlsRef.current.up = false;
      if (['ArrowDown', 'KeyS'].includes(e.code)) controlsRef.current.down = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useEffect(() => {
    if (phase !== 'playing') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    finishOnceRef.current = false;
    const W = canvas.width;
    const H = canvas.height;
    let rafId = 0;
    let lastTs = performance.now();
    let localScore = 0;
    let localLives = 3;
    let prevTrigger = controlsRef.current.tapTrigger;
    let timer = 0;

    // Mode-specific state
    // Snake
    let snake = [{ x: 10, y: 8 }, { x: 9, y: 8 }, { x: 8, y: 8 }];
    let sDir = { x: 1, y: 0 };
    let sFood = { x: 15, y: 8 };
    let snakeAccum = 0;
    const cellSize = 24;
    const cols = Math.floor(W / cellSize);
    const rows = Math.floor(H / cellSize);

    // Paddle / Ship / Bird
    let px = W / 2;
    let py = gameId === 'g_flappy' || gameId === 'g_astro' ? H / 2 : H - 36;
    let vy = 0;
    let gravSign = 1;

    // Ball + Bricks + Pong
    let bx = W / 2;
    let by = H / 2;
    let bvx = 230;
    let bvy = -220;
    let botPaddleX = W / 2;
    const bricks: Array<{ x: number; y: number; w: number; h: number; alive: boolean; color: string }> = [];
    if (gameId === 'g_brick') {
      const colors = ['#06b6d4', '#818cf8', '#f43f5e', '#fbbf24'];
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 8; c++) {
          bricks.push({ x: 18 + c * 74, y: 36 + r * 26, w: 66, h: 18, alive: true, color: colors[r] });
        }
      }
      py = H - 28;
      by = H - 50;
    }

    // Entities (meteors, orbs, pipes, aliens, bullets, targets, moles)
    const falls: Array<{ x: number; y: number; vy: number; r: number; bad: boolean }> = [];
    const bullets: Array<{ x: number; y: number }> = [];
    const pipes: Array<{ x: number; gapY: number; scored: boolean }> = [];
    const targets: Array<{ x: number; y: number; r: number; ttl: number }> = [];
    let moleIdx = 4;
    let moleTimer = 0.85;
    let spawnClock = 0.5;
    let timeRemaining = gameId === 'g_target' || gameId === 'g_whack' ? 25 : 0;

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      timer += dt;

      const c = controlsRef.current;
      const tapped = c.tapTrigger !== prevTrigger;
      prevTrigger = c.tapTrigger;

      ctx.fillStyle = '#070b14';
      ctx.fillRect(0, 0, W, H);

      // Subtle background grid
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < W; gx += 32) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, H);
        ctx.stroke();
      }
      for (let gy = 0; gy < H; gy += 32) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(W, gy);
        ctx.stroke();
      }

      if (gameId === 'g_snake') {
        if (c.left && sDir.x === 0) sDir = { x: -1, y: 0 };
        if (c.right && sDir.x === 0) sDir = { x: 1, y: 0 };
        if (c.up && sDir.y === 0) sDir = { x: 0, y: -1 };
        if (c.down && sDir.y === 0) sDir = { x: 0, y: 1 };

        snakeAccum += dt;
        const speedTick = Math.max(0.075, 0.14 - localScore * 0.002);
        if (snakeAccum >= speedTick) {
          snakeAccum = 0;
          const head = { x: snake[0].x + sDir.x, y: snake[0].y + sDir.y };
          if (
            head.x < 0 ||
            head.x >= cols ||
            head.y < 0 ||
            head.y >= rows ||
            snake.some((seg) => seg.x === head.x && seg.y === head.y)
          ) {
            endRound(localScore);
            return;
          }
          snake.unshift(head);
          if (head.x === sFood.x && head.y === sFood.y) {
            localScore += 5;
            setScore(localScore);
            playCorrect();
            sFood = {
              x: Math.floor(Math.random() * cols),
              y: Math.floor(Math.random() * rows),
            };
          } else {
            snake.pop();
          }
        }
        // Food glow
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(sFood.x * cellSize + cellSize / 2, sFood.y * cellSize + cellSize / 2, 9, 0, Math.PI * 2);
        ctx.fill();
        // Snake body
        snake.forEach((seg, idx) => {
          ctx.fillStyle = idx === 0 ? '#22d3ee' : '#0ea5e9';
          ctx.fillRect(seg.x * cellSize + 2, seg.y * cellSize + 2, cellSize - 4, cellSize - 4);
        });
      } else if (gameId === 'g_brick') {
        if (c.pointerX !== null) px = Math.max(52, Math.min(W - 52, c.pointerX));
        if (c.left) px = Math.max(52, px - 380 * dt);
        if (c.right) px = Math.min(W - 52, px + 380 * dt);

        bx += bvx * dt;
        by += bvy * dt;
        if (bx < 10 || bx > W - 10) bvx *= -1;
        if (by < 10) bvy *= -1;
        if (by > py - 10 && by < py + 12 && Math.abs(bx - px) < 58 && bvy > 0) {
          bvy = -Math.abs(bvy);
          bvx = ((bx - px) / 55) * 280;
          playTap();
        }
        if (by > H + 10) {
          localLives -= 1;
          setLives(localLives);
          playWrong();
          if (localLives <= 0) {
            endRound(localScore);
            return;
          }
          bx = px;
          by = py - 24;
          bvy = -240;
        }
        let remaining = 0;
        bricks.forEach((b) => {
          if (!b.alive) return;
          remaining++;
          if (bx > b.x && bx < b.x + b.w && by > b.y && by < b.y + b.h) {
            b.alive = false;
            bvy *= -1;
            localScore += 5;
            setScore(localScore);
            playCorrect();
          } else {
            ctx.fillStyle = b.color;
            ctx.fillRect(b.x, b.y, b.w, b.h);
          }
        });
        if (remaining === 0) {
          endRound(localScore + 25);
          return;
        }
        ctx.fillStyle = '#22d3ee';
        ctx.fillRect(px - 52, py, 104, 12);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(bx, by, 8, 0, Math.PI * 2);
        ctx.fill();
      } else if (gameId === 'g_flappy' || gameId === 'g_astro') {
        if (gameId === 'g_flappy') {
          if (tapped) {
            vy = -265;
            playTap();
          }
          vy += 690 * dt;
          py += vy * dt;
        } else {
          if (tapped) {
            gravSign *= -1;
            playTap();
          }
          vy += gravSign * 780 * dt;
          py = Math.max(24, Math.min(H - 24, py + vy * dt));
          if (py === 24 || py === H - 24) vy = 0;
        }

        if (py < 8 || py > H - 8) {
          endRound(localScore);
          return;
        }
        spawnClock -= dt;
        if (spawnClock <= 0) {
          spawnClock = gameId === 'g_flappy' ? 1.55 : 1.25;
          pipes.push({ x: W + 30, gapY: 85 + Math.random() * (H - 170), scored: false });
        }
        for (let i = pipes.length - 1; i >= 0; i--) {
          const p = pipes[i];
          p.x -= (190 + localScore * 2.5) * dt;
          ctx.fillStyle = '#6366f1';
          if (gameId === 'g_flappy') {
            ctx.fillRect(p.x - 18, 0, 36, p.gapY - 56);
            ctx.fillRect(p.x - 18, p.gapY + 56, 36, H - (p.gapY + 56));
            if (Math.abs(110 - p.x) < 26 && (py < p.gapY - 50 || py > p.gapY + 50)) {
              endRound(localScore);
              return;
            }
          } else {
            const topHalf = p.gapY < H / 2;
            const barY = topHalf ? 0 : H * 0.48;
            const barH = H * 0.52;
            ctx.fillStyle = '#f43f5e';
            ctx.fillRect(p.x - 14, barY, 28, barH);
            if (Math.abs(110 - p.x) < 22 && py > barY - 12 && py < barY + barH + 12) {
              endRound(localScore);
              return;
            }
          }
          if (!p.scored && p.x < 100) {
            p.scored = true;
            localScore += 4;
            setScore(localScore);
            playCorrect();
          }
          if (p.x < -40) pipes.splice(i, 1);
        }
        ctx.fillStyle = '#22d3ee';
        ctx.beginPath();
        ctx.arc(110, py, 14, 0, Math.PI * 2);
        ctx.fill();
      } else if (gameId === 'g_meteor' || gameId === 'g_catcher') {
        if (c.pointerX !== null) px = Math.max(24, Math.min(W - 24, c.pointerX));
        if (c.left) px = Math.max(24, px - 360 * dt);
        if (c.right) px = Math.min(W - 24, px + 360 * dt);

        spawnClock -= dt;
        if (spawnClock <= 0) {
          spawnClock = Math.max(0.24, 0.68 - timer * 0.01);
          const bad = gameId === 'g_meteor' ? Math.random() < 0.72 : Math.random() < 0.34;
          falls.push({ x: 24 + Math.random() * (W - 48), y: -16, vy: 155 + Math.random() * 140 + timer * 3, r: bad ? 15 : 12, bad });
        }

        for (let i = falls.length - 1; i >= 0; i--) {
          const f = falls[i];
          f.y += f.vy * dt;
          ctx.fillStyle = f.bad ? '#f43f5e' : '#fbbf24';
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();

          if (Math.hypot(f.x - px, f.y - (H - 36)) < f.r + 22) {
            if (f.bad) {
              localLives -= 1;
              setLives(localLives);
              playWrong();
              falls.splice(i, 1);
              if (localLives <= 0) {
                endRound(localScore);
                return;
              }
            } else {
              localScore += 6;
              setScore(localScore);
              playCorrect();
              falls.splice(i, 1);
            }
            continue;
          }
          if (f.y > H + 20) {
            if (gameId === 'g_meteor' && f.bad) {
              localScore += 1;
              setScore(localScore);
            }
            falls.splice(i, 1);
          }
        }
        ctx.fillStyle = '#22d3ee';
        ctx.fillRect(px - 28, H - 42, 56, 14);
      } else if (gameId === 'g_pong') {
        if (c.pointerX !== null) px = Math.max(50, Math.min(W - 50, c.pointerX));
        if (c.left) px = Math.max(50, px - 380 * dt);
        if (c.right) px = Math.min(W - 50, px + 380 * dt);

        botPaddleX += (bx - botPaddleX) * Math.min(1, dt * 4.8);
        bx += bvx * dt;
        by += bvy * dt;
        if (bx < 10 || bx > W - 10) bvx *= -1;
        if (by < 34 && Math.abs(bx - botPaddleX) < 52 && bvy < 0) {
          bvy = Math.abs(bvy) * 1.03;
          playTap();
        }
        if (by > H - 34 && Math.abs(bx - px) < 54 && bvy > 0) {
          bvy = -Math.abs(bvy) * 1.03;
          bvx = ((bx - px) / 50) * 290;
          localScore += 5;
          setScore(localScore);
          playCorrect();
        }
        if (by < 0) {
          localScore += 15;
          setScore(localScore);
          playVictory();
          bx = W / 2;
          by = H / 2;
          bvy = 220;
        }
        if (by > H) {
          endRound(localScore);
          return;
        }
        ctx.fillStyle = '#f43f5e';
        ctx.fillRect(botPaddleX - 46, 18, 92, 10);
        ctx.fillStyle = '#22d3ee';
        ctx.fillRect(px - 48, H - 28, 96, 10);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(bx, by, 8, 0, Math.PI * 2);
        ctx.fill();
      } else if (gameId === 'g_invaders') {
        if (c.pointerX !== null) px = Math.max(24, Math.min(W - 24, c.pointerX));
        if (c.left) px = Math.max(24, px - 340 * dt);
        if (c.right) px = Math.min(W - 24, px + 340 * dt);
        if (tapped || Math.floor(timer * 4) > Math.floor((timer - dt) * 4)) {
          if (tapped) {
            bullets.push({ x: px, y: H - 46 });
            playLaser();
          }
        }
        spawnClock -= dt;
        if (spawnClock <= 0) {
          spawnClock = Math.max(0.45, 1.1 - timer * 0.02);
          falls.push({ x: 30 + Math.random() * (W - 60), y: -12, vy: 82 + timer * 2.5, r: 15, bad: true });
        }
        for (let i = bullets.length - 1; i >= 0; i--) {
          const b = bullets[i];
          b.y -= 420 * dt;
          ctx.fillStyle = '#22d3ee';
          ctx.fillRect(b.x - 2, b.y - 10, 4, 14);
          let hit = false;
          for (let j = falls.length - 1; j >= 0; j--) {
            if (Math.hypot(b.x - falls[j].x, b.y - falls[j].y) < falls[j].r + 6) {
              falls.splice(j, 1);
              localScore += 5;
              setScore(localScore);
              playCorrect();
              hit = true;
              break;
            }
          }
          if (hit || b.y < -12) bullets.splice(i, 1);
        }
        for (let j = falls.length - 1; j >= 0; j--) {
          const f = falls[j];
          f.y += f.vy * dt;
          ctx.fillStyle = '#e879f9';
          ctx.fillRect(f.x - 14, f.y - 10, 28, 20);
          if (f.y > H - 40) {
            endRound(localScore);
            return;
          }
        }
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.moveTo(px, H - 52);
        ctx.lineTo(px - 18, H - 24);
        ctx.lineTo(px + 18, H - 24);
        ctx.closePath();
        ctx.fill();
      } else if (gameId === 'g_target') {
        timeRemaining = Math.max(0, timeRemaining - dt);
        if (timeRemaining <= 0) {
          endRound(localScore);
          return;
        }
        if (targets.length < 2) {
          targets.push({
            x: 42 + Math.random() * (W - 84),
            y: 42 + Math.random() * (H - 84),
            r: 26,
            ttl: 1.9,
          });
        }
        for (let i = targets.length - 1; i >= 0; i--) {
          const t = targets[i];
          t.ttl -= dt;
          const rNow = Math.max(10, t.r * (t.ttl / 1.9));
          ctx.strokeStyle = '#22d3ee';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(t.x, t.y, rNow, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#f43f5e';
          ctx.beginPath();
          ctx.arc(t.x, t.y, rNow * 0.45, 0, Math.PI * 2);
          ctx.fill();

          if (c.clickX !== null && c.clickY !== null && Math.hypot(c.clickX - t.x, c.clickY - t.y) <= rNow + 8) {
            localScore += 5;
            setScore(localScore);
            playCorrect();
            targets.splice(i, 1);
            c.clickX = null;
            c.clickY = null;
            continue;
          }
          if (t.ttl <= 0) targets.splice(i, 1);
        }
        c.clickX = null;
        c.clickY = null;
      } else if (gameId === 'g_whack') {
        timeRemaining = Math.max(0, timeRemaining - dt);
        if (timeRemaining <= 0) {
          endRound(localScore);
          return;
        }
        moleTimer -= dt;
        if (moleTimer <= 0) {
          moleTimer = 0.72;
          moleIdx = Math.floor(Math.random() * 9);
        }
        const padW = 92;
        const startX = W / 2 - padW * 1.5 - 12;
        const startY = H / 2 - padW * 1.5 - 12;
        for (let i = 0; i < 9; i++) {
          const gx = startX + (i % 3) * (padW + 12);
          const gy = startY + Math.floor(i / 3) * (padW + 12);
          const isLit = i === moleIdx;
          ctx.fillStyle = isLit ? '#22d3ee' : '#1e293b';
          ctx.fillRect(gx, gy, padW, padW);
          if (
            isLit &&
            c.clickX !== null &&
            c.clickY !== null &&
            c.clickX >= gx &&
            c.clickX <= gx + padW &&
            c.clickY >= gy &&
            c.clickY <= gy + padW
          ) {
            localScore += 5;
            setScore(localScore);
            playCorrect();
            moleIdx = (moleIdx + 1 + Math.floor(Math.random() * 7)) % 9;
            moleTimer = 0.7;
            c.clickX = null;
            c.clickY = null;
          }
        }
        c.clickX = null;
        c.clickY = null;
      }

      if (gameId === 'g_target' || gameId === 'g_whack') {
        ctx.fillStyle = '#94a3b8';
        ctx.font = 'bold 13px monospace';
        ctx.fillText(`TIME: ${Math.ceil(timeRemaining)}s`, 14, 24);
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [phase, gameId, endRound]);

  const startRound = () => {
    playStartGame();
    finishOnceRef.current = false;
    setScore(0);
    setLives(3);
    setPhase('playing');
  };

  return (
    <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
      <div className="flex items-center justify-between">
        <button type="button" onClick={onExit} className="text-xs font-bold text-slate-500 hover:text-cyan-500 inline-flex items-center gap-1">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Edu Games
        </button>
        <div className="flex items-center gap-3 font-mono text-xs font-extrabold">
          <span>Score: {score}</span>
          {(gameId === 'g_brick' || gameId === 'g_meteor' || gameId === 'g_catcher') && (
            <span className="text-rose-500">Lives: {lives}</span>
          )}
        </div>
      </div>

      <div className="relative rounded-2xl overflow-hidden border border-slate-800 bg-[#070b14]">
        <canvas
          ref={canvasRef}
          width={620}
          height={360}
          onPointerMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            controlsRef.current.pointerX = ((e.clientX - rect.left) / rect.width) * e.currentTarget.width;
            controlsRef.current.pointerY = ((e.clientY - rect.top) / rect.height) * e.currentTarget.height;
          }}
          onPointerDown={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            controlsRef.current.clickX = ((e.clientX - rect.left) / rect.width) * e.currentTarget.width;
            controlsRef.current.clickY = ((e.clientY - rect.top) / rect.height) * e.currentTarget.height;
            controlsRef.current.tapTrigger += 1;
          }}
          className="w-full h-[270px] sm:h-[340px] block touch-none cursor-crosshair"
        />

        {phase === 'ready' && (
          <div className="absolute inset-0 bg-[#070b14]/80 flex flex-col items-center justify-center p-6 text-center text-white">
            <span className="text-4xl mb-2">{meta.emoji}</span>
            <h3 className="font-display text-2xl font-extrabold">{meta.title}</h3>
            <p className="text-xs text-slate-300 mt-1 max-w-sm">{meta.desc}</p>
            <button type="button" onClick={startRound} className="mt-5 h-11 px-7 rounded-xl madss-gradient text-white text-xs font-extrabold">
              Start Game
            </button>
          </div>
        )}

        {phase === 'over' && (
          <div className="absolute inset-0 bg-[#070b14]/85 flex flex-col items-center justify-center p-6 text-center text-white">
            <Trophy className="h-10 w-10 text-amber-400 mb-2" />
            <h3 className="font-display text-2xl font-extrabold">Score: {score}</h3>
            <button type="button" onClick={startRound} className="mt-4 h-10 px-6 rounded-xl madss-gradient text-white text-xs font-extrabold inline-flex items-center gap-1.5">
              <RefreshCw className="h-3.5 w-3.5" /> Play Again
            </button>
          </div>
        )}
      </div>

      {/* Touch Directional Controls */}
      {phase === 'playing' && (
        <div className="flex items-center justify-center gap-2 pt-1">
          <button
            type="button"
            onPointerDown={() => (controlsRef.current.left = true)}
            onPointerUp={() => (controlsRef.current.left = false)}
            onPointerLeave={() => (controlsRef.current.left = false)}
            className="h-10 px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-extrabold"
          >
            ◀ Left
          </button>
          <button
            type="button"
            onPointerDown={() => (controlsRef.current.up = true)}
            onPointerUp={() => (controlsRef.current.up = false)}
            onClick={() => (controlsRef.current.tapTrigger += 1)}
            className="h-10 px-5 rounded-xl bg-cyan-500 text-slate-950 text-xs font-extrabold"
          >
            Action / Jump
          </button>
          <button
            type="button"
            onPointerDown={() => (controlsRef.current.right = true)}
            onPointerUp={() => (controlsRef.current.right = false)}
            onPointerLeave={() => (controlsRef.current.right = false)}
            className="h-10 px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-extrabold"
          >
            Right ▶
          </button>
          {gameId === 'g_snake' && (
            <button
              type="button"
              onPointerDown={() => (controlsRef.current.down = true)}
              onPointerUp={() => (controlsRef.current.down = false)}
              className="h-10 px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-extrabold"
            >
              Down ▼
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// =========================================================================
// 2. GRID & BOARD PUZZLES ENGINE (10 DISTINCT PUZZLES)
// =========================================================================
function PuzzleBoardGame({ gameId, onFinish, onExit }: EngineProps) {
  const meta = getGameMeta(gameId);
  const [done, setDone] = useState(false);
  const [score, setScore] = useState(0);
  const [moves, setMoves] = useState(0);

  // Lights Out 4x4
  const [lights, setLights] = useState<boolean[]>(() =>
    Array.from({ length: 16 }, (_, i) => i === 5 || i === 6 || i === 9 || i === 10 || Math.random() < 0.35)
  );

  // Slide 15
  const [slideTiles, setSlideTiles] = useState<number[]>(() => {
    const arr = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 0];
    let z = 15;
    for (let s = 0; s < 40; s++) {
      const r = Math.floor(z / 4);
      const c = z % 4;
      const nbs: number[] = [];
      if (r > 0) nbs.push(z - 4);
      if (r < 3) nbs.push(z + 4);
      if (c > 0) nbs.push(z - 1);
      if (c < 3) nbs.push(z + 1);
      const pick = nbs[Math.floor(Math.random() * nbs.length)];
      [arr[z], arr[pick]] = [arr[pick], arr[z]];
      z = pick;
    }
    return arr;
  });

  // Mines 6x6
  const [minesBoard, setMinesBoard] = useState(() => {
    const total = 36;
    const isMine = Array(total).fill(false);
    let placed = 0;
    while (placed < 6) {
      const idx = Math.floor(Math.random() * total);
      if (!isMine[idx]) {
        isMine[idx] = true;
        placed++;
      }
    }
    return isMine.map((m, idx) => {
      const r = Math.floor(idx / 6);
      const c = idx % 6;
      let adj = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < 6 && nc >= 0 && nc < 6 && isMine[nr * 6 + nc]) adj++;
        }
      }
      return { mine: m, adj, open: false };
    });
  });

  // 1-to-25 NumRush
  const [rushNums, setRushNums] = useState<number[]>(() =>
    Array.from({ length: 25 }, (_, i) => i + 1).sort(() => Math.random() - 0.5)
  );
  const [rushNext, setRushNext] = useState(1);
  const rushStartRef = useRef(performance.now());

  // Odd Color Hue
  const [chromaRound, setChromaRound] = useState(1);
  const chromaConfig = useMemo(() => {
    const hue = Math.floor(Math.random() * 360);
    const oddIdx = Math.floor(Math.random() * 16);
    const diff = Math.max(7, 26 - chromaRound * 2);
    return { hue, oddIdx, diff };
  }, [chromaRound]);

  // Connect 4 AI (6x7)
  const [c4, setC4] = useState<number[]>(() => Array(42).fill(0));
  const [c4Msg, setC4Msg] = useState('Drop a Red disc!');

  // Quantum Nim
  const [nimPiles, setNimPiles] = useState([3, 5, 7]);
  const [nimMsg, setNimMsg] = useState('Take 1–3 gems from any row');

  // Mini Sudoku 4x4
  const [sudokuVals, setSudokuVals] = useState<number[]>([
    1, 0, 0, 4,
    0, 4, 1, 0,
    0, 1, 4, 0,
    4, 0, 0, 1,
  ]);
  const SUDOKU_FIXED = new Set([0, 3, 5, 6, 9, 10, 12, 15]);

  // Memory 4x4 (Space & Tech)
  const memIcons =
    gameId === 'g_memspace'
      ? ['🪐', '🚀', '🌙', '☄️', '🛸', '🌟', '🔭', '🌌']
      : ['🤖', '⚡', '💻', '🛡️', '📡', '🔋', '🧬', '🛰️'];
  const [memDeck, setMemDeck] = useState<string[]>(() =>
    [...memIcons, ...memIcons].sort(() => Math.random() - 0.5)
  );
  const [memFlipped, setMemFlipped] = useState<number[]>([]);
  const [memSolved, setMemSolved] = useState<number[]>([]);

  const complete = (s: number) => {
    setScore(s);
    setDone(true);
    playVictory();
    onFinish(meta.id, meta.title, s, Math.max(12, Math.min(70, s)), Math.max(6, Math.round(s * 0.45)));
  };

  const resetPuzzle = () => {
    playTap();
    setDone(false);
    setMoves(0);
    setScore(0);
    if (gameId === 'g_lightsout') {
      setLights(Array.from({ length: 16 }, () => Math.random() < 0.45));
    } else if (gameId === 'g_numrush') {
      setRushNums(Array.from({ length: 25 }, (_, i) => i + 1).sort(() => Math.random() - 0.5));
      setRushNext(1);
      rushStartRef.current = performance.now();
    } else if (gameId === 'g_oddeye') {
      setChromaRound(1);
    } else if (gameId === 'g_connect4') {
      setC4(Array(42).fill(0));
      setC4Msg('Your turn!');
    } else if (gameId === 'g_nim') {
      setNimPiles([3, 5, 7]);
      setNimMsg('Take 1–3 gems from any row');
    } else if (gameId === 'g_sudoku') {
      setSudokuVals([1, 0, 0, 4, 0, 4, 1, 0, 0, 1, 4, 0, 4, 0, 0, 1]);
    } else if (gameId === 'g_memspace' || gameId === 'g_memtech') {
      setMemDeck([...memIcons, ...memIcons].sort(() => Math.random() - 0.5));
      setMemFlipped([]);
      setMemSolved([]);
    }
  };

  return (
    <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
      <div className="flex items-center justify-between">
        <button type="button" onClick={onExit} className="text-xs font-bold text-slate-500 hover:text-cyan-500 inline-flex items-center gap-1">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Edu Games
        </button>
        <span className="font-mono text-xs font-bold text-cyan-500">Moves: {moves}</span>
      </div>

      {done ? (
        <div className="py-8 text-center space-y-3">
          <Trophy className="mx-auto h-11 w-11 text-amber-400" />
          <h3 className="font-display text-2xl font-extrabold">{meta.title} Complete!</h3>
          <p className="text-xs text-slate-500">Final Score: {score}</p>
          <button type="button" onClick={resetPuzzle} className="h-10 px-5 rounded-xl madss-gradient text-white text-xs font-bold inline-flex items-center gap-1.5">
            <RefreshCw className="h-3.5 w-3.5" /> Play Again
          </button>
        </div>
      ) : (
        <>
          <div className="text-center">
            <h3 className="font-display text-lg font-extrabold">{meta.emoji} {meta.title}</h3>
            <p className="text-xs text-slate-500">{meta.desc}</p>
          </div>

          {gameId === 'g_lightsout' && (
            <div className="max-w-xs mx-auto grid grid-cols-4 gap-2">
              {lights.map((on, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    playToneForGrid(idx % 9);
                    const next = [...lights];
                    const toggle = (i: number) => {
                      if (i >= 0 && i < 16) next[i] = !next[i];
                    };
                    const r = Math.floor(idx / 4);
                    const col = idx % 4;
                    toggle(idx);
                    if (r > 0) toggle(idx - 4);
                    if (r < 3) toggle(idx + 4);
                    if (col > 0) toggle(idx - 1);
                    if (col < 3) toggle(idx + 1);
                    setLights(next);
                    setMoves((m) => m + 1);
                    if (next.every((v) => !v)) complete(Math.max(20, 80 - moves * 2));
                  }}
                  className={`aspect-square rounded-xl border transition ${
                    on ? 'bg-cyan-400 border-cyan-200 shadow-lg' : 'bg-slate-800 border-slate-700'
                  }`}
                />
              ))}
            </div>
          )}

          {gameId === 'g_slide15' && (
            <div className="max-w-xs mx-auto grid grid-cols-4 gap-2">
              {slideTiles.map((val, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    const zero = slideTiles.indexOf(0);
                    const r1 = Math.floor(idx / 4), c1 = idx % 4;
                    const r0 = Math.floor(zero / 4), c0 = zero % 4;
                    if (Math.abs(r1 - r0) + Math.abs(c1 - c0) !== 1) return;
                    playTap();
                    const next = [...slideTiles];
                    [next[idx], next[zero]] = [next[zero], next[idx]];
                    setSlideTiles(next);
                    setMoves((m) => m + 1);
                    const won = next.slice(0, 15).every((v, i) => v === i + 1);
                    if (won) complete(Math.max(25, 100 - moves));
                  }}
                  className={`aspect-square rounded-xl font-mono text-lg font-extrabold flex items-center justify-center border ${
                    val === 0
                      ? 'bg-transparent border-dashed border-slate-600'
                      : 'bg-indigo-600 text-white border-indigo-400'
                  }`}
                >
                  {val === 0 ? '' : val}
                </button>
              ))}
            </div>
          )}

          {gameId === 'g_mines' && (
            <div className="max-w-sm mx-auto grid grid-cols-6 gap-1.5">
              {minesBoard.map((cell, idx) => (
                <button
                  key={idx}
                  type="button"
                  disabled={cell.open}
                  onClick={() => {
                    if (cell.mine) {
                      playGameOver();
                      setDone(true);
                      onFinish(meta.id, meta.title, moves * 2, 10, 5);
                      return;
                    }
                    playTap();
                    const next = minesBoard.map((c, i) => (i === idx ? { ...c, open: true } : c));
                    setMinesBoard(next);
                    setMoves((m) => m + 1);
                    if (next.filter((c) => !c.mine).every((c) => c.open)) complete(65);
                  }}
                  className={`aspect-square rounded-lg font-mono text-xs font-extrabold border ${
                    cell.open
                      ? 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-cyan-500'
                      : 'bg-slate-800 hover:bg-slate-700 border-slate-600 text-transparent'
                  }`}
                >
                  {cell.open ? (cell.adj || '·') : '·'}
                </button>
              ))}
            </div>
          )}

          {gameId === 'g_numrush' && (
            <div className="max-w-xs mx-auto space-y-2">
              <p className="text-center text-xs font-mono font-bold text-cyan-500">Tap Next: {rushNext}</p>
              <div className="grid grid-cols-5 gap-1.5">
                {rushNums.map((n) => (
                  <button
                    key={n}
                    type="button"
                    disabled={n < rushNext}
                    onClick={() => {
                      if (n === rushNext) {
                        playToneForGrid(n % 9);
                        if (n === 25) {
                          const sec = (performance.now() - rushStartRef.current) / 1000;
                          complete(Math.max(15, Math.round(90 - sec)));
                        } else {
                          setRushNext(n + 1);
                          setMoves((m) => m + 1);
                        }
                      } else {
                        playWrong();
                      }
                    }}
                    className={`aspect-square rounded-xl font-mono text-sm font-extrabold border ${
                      n < rushNext
                        ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400 opacity-50'
                        : 'bg-slate-900 border-slate-700 text-white hover:border-cyan-400'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
          )}

          {gameId === 'g_oddeye' && (
            <div className="max-w-xs mx-auto space-y-2">
              <p className="text-center text-xs font-mono font-bold">Level {chromaRound} / 8</p>
              <div className="grid grid-cols-4 gap-2">
                {Array.from({ length: 16 }).map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      if (i === chromaConfig.oddIdx) {
                        playCorrect();
                        setMoves((m) => m + 1);
                        if (chromaRound >= 8) complete(75);
                        else setChromaRound((r) => r + 1);
                      } else {
                        playWrong();
                        complete(chromaRound * 8);
                      }
                    }}
                    style={{
                      backgroundColor: `hsl(${chromaConfig.hue}, 72%, ${i === chromaConfig.oddIdx ? 50 + chromaConfig.diff / 2 : 50}%)`,
                    }}
                    className="aspect-square rounded-xl transition hover:scale-105"
                  />
                ))}
              </div>
            </div>
          )}

          {gameId === 'g_connect4' && (
            <div className="max-w-md mx-auto space-y-3">
              <p className="text-center text-xs font-bold text-cyan-400">{c4Msg}</p>
              <div className="grid grid-cols-7 gap-1.5 bg-indigo-950 p-3 rounded-2xl border border-indigo-700/50">
                {c4.map((cell, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      const col = idx % 7;
                      const next = [...c4];
                      let placed = -1;
                      for (let r = 5; r >= 0; r--) {
                        if (next[r * 7 + col] === 0) {
                          placed = r * 7 + col;
                          next[placed] = 1;
                          break;
                        }
                      }
                      if (placed === -1) return;
                      playTap();
                      const checkWin = (arr: number[], p: number) => {
                        for (let r = 0; r < 6; r++) {
                          for (let c = 0; c < 7; c++) {
                            if (c <= 3 && [0, 1, 2, 3].every((k) => arr[r * 7 + c + k] === p)) return true;
                            if (r <= 2 && [0, 1, 2, 3].every((k) => arr[(r + k) * 7 + c] === p)) return true;
                            if (r <= 2 && c <= 3 && [0, 1, 2, 3].every((k) => arr[(r + k) * 7 + c + k] === p)) return true;
                            if (r >= 3 && c <= 3 && [0, 1, 2, 3].every((k) => arr[(r - k) * 7 + c + k] === p)) return true;
                          }
                        }
                        return false;
                      };
                      if (checkWin(next, 1)) {
                        setC4(next);
                        complete(70);
                        return;
                      }
                      // AI move
                      const validCols = [0, 1, 2, 3, 4, 5, 6].filter((c) => next[c] === 0);
                      if (validCols.length > 0) {
                        const bc = validCols[Math.floor(Math.random() * validCols.length)];
                        for (let r = 5; r >= 0; r--) {
                          if (next[r * 7 + bc] === 0) {
                            next[r * 7 + bc] = 2;
                            break;
                          }
                        }
                      }
                      setC4(next);
                      setMoves((m) => m + 1);
                      if (checkWin(next, 2)) {
                        setC4Msg('Bot won this round!');
                        playGameOver();
                        setDone(true);
                        onFinish(meta.id, meta.title, moves * 3, 12, 6);
                      }
                    }}
                    className={`aspect-square rounded-full border transition ${
                      cell === 1
                        ? 'bg-rose-500 border-rose-300'
                        : cell === 2
                          ? 'bg-amber-400 border-amber-200'
                          : 'bg-slate-900 border-slate-700 hover:border-cyan-400'
                    }`}
                  />
                ))}
              </div>
            </div>
          )}

          {gameId === 'g_nim' && (
            <div className="max-w-sm mx-auto space-y-3 text-center">
              <p className="text-xs font-bold text-cyan-400">{nimMsg}</p>
              {nimPiles.map((count, row) => (
                <div key={row} className="rounded-2xl bg-slate-950 border border-slate-800 p-3 flex items-center justify-between gap-2">
                  <div className="flex gap-1">
                    {Array.from({ length: count }).map((_, k) => (
                      <span key={k} className="text-lg">💎</span>
                    ))}
                    {count === 0 && <span className="text-xs text-slate-600">Empty</span>}
                  </div>
                  <div className="flex gap-1">
                    {[1, 2, 3].map((take) => (
                      <button
                        key={take}
                        type="button"
                        disabled={count < take}
                        onClick={() => {
                          const next = [...nimPiles];
                          next[row] -= take;
                          playTap();
                          if (next.every((v) => v === 0)) {
                            setNimMsg('You took the final gem — Bot wins!');
                            setDone(true);
                            onFinish(meta.id, meta.title, 15, 10, 5);
                            return;
                          }
                          // Smart bot move
                          const nonZero = next.map((v, i) => (v > 0 ? i : -1)).filter((i) => i >= 0);
                          const bRow = nonZero[Math.floor(Math.random() * nonZero.length)];
                          const bTake = Math.min(next[bRow], Math.max(1, Math.min(3, next[bRow] === 1 ? 1 : next[bRow] - 1)));
                          next[bRow] -= bTake;
                          setNimPiles(next);
                          setMoves((m) => m + 1);
                          if (next.every((v) => v === 0)) {
                            complete(70);
                          } else {
                            setNimMsg(`Bot took ${bTake} from row ${bRow + 1}. Your turn!`);
                          }
                        }}
                        className="h-8 px-2.5 rounded-lg bg-cyan-500 text-slate-950 text-xs font-extrabold disabled:opacity-30"
                      >
                        -{take}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {gameId === 'g_sudoku' && (
            <div className="max-w-xs mx-auto grid grid-cols-4 gap-2">
              {sudokuVals.map((v, idx) => {
                const fixed = SUDOKU_FIXED.has(idx);
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={fixed}
                    onClick={() => {
                      playTap();
                      const next = [...sudokuVals];
                      next[idx] = (next[idx] % 4) + 1;
                      setSudokuVals(next);
                      setMoves((m) => m + 1);
                      const okRows = [0, 1, 2, 3].every((r) => new Set([0, 1, 2, 3].map((c) => next[r * 4 + c])).size === 4 && !next.slice(r * 4, r * 4 + 4).includes(0));
                      const okCols = [0, 1, 2, 3].every((c) => new Set([0, 1, 2, 3].map((r) => next[r * 4 + c])).size === 4);
                      if (okRows && okCols && !next.includes(0)) complete(65);
                    }}
                    className={`aspect-square rounded-xl font-mono text-xl font-extrabold border ${
                      fixed
                        ? 'bg-indigo-950 border-indigo-700 text-cyan-300'
                        : 'bg-slate-800 border-slate-600 text-white hover:border-cyan-400'
                    }`}
                  >
                    {v || '·'}
                  </button>
                );
              })}
            </div>
          )}

          {(gameId === 'g_memspace' || gameId === 'g_memtech') && (
            <div className="max-w-xs mx-auto grid grid-cols-4 gap-2">
              {memDeck.map((icon, idx) => {
                const shown = memFlipped.includes(idx) || memSolved.includes(idx);
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={shown || memFlipped.length >= 2}
                    onClick={() => {
                      playTap();
                      const nf = [...memFlipped, idx];
                      setMemFlipped(nf);
                      if (nf.length === 2) {
                        setMoves((m) => m + 1);
                        if (memDeck[nf[0]] === memDeck[nf[1]]) {
                          playMatch();
                          const ns = [...memSolved, nf[0], nf[1]];
                          setMemSolved(ns);
                          setMemFlipped([]);
                          if (ns.length === memDeck.length) complete(Math.max(25, 85 - moves * 2));
                        } else {
                          window.setTimeout(() => setMemFlipped([]), 550);
                        }
                      }
                    }}
                    className={`aspect-square rounded-xl text-2xl flex items-center justify-center border transition ${
                      shown
                        ? 'bg-indigo-600 border-cyan-400 text-white'
                        : 'bg-slate-800 border-slate-700 text-slate-500'
                    }`}
                  >
                    {shown ? icon : '?'}
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}

// =========================================================================
// 3. WORDLAB, AUDIO, COLOR & TIMING ENGINE (10 DISTINCT CHALLENGES)
// =========================================================================
const WORDLE_WORDS = ['BRAIN', 'ATOMS', 'ORBIT', 'SOLAR', 'LIGHT', 'CODES', 'LASER', 'FORCE', 'NERVE', 'OCEAN', 'PLANT', 'PRISM'];
const MORSE_MAP: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.',
  G: '--.', H: '....', I: '..', K: '-.-', M: '--', N: '-.',
  O: '---', R: '.-.', S: '...', T: '-',
};
const CAESAR_WORDS = ['GALAXY', 'CIPHER', 'NEXUS', 'QUANTUM', 'SPARK', 'CYBER', 'PLANET', 'VECTOR'];
const NOTES_HZ: Array<{ name: string; hz: number }> = [
  { name: 'C4', hz: 261.63 },
  { name: 'D4', hz: 293.66 },
  { name: 'E4', hz: 329.63 },
  { name: 'G4', hz: 392.0 },
  { name: 'A4', hz: 440.0 },
  { name: 'C5', hz: 523.25 },
];

function playNoteHz(hz: number) {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = hz;
    g.gain.setValueAtTime(0.24, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    osc.connect(g).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.46);
    window.setTimeout(() => ctx.close().catch(() => {}), 500);
  } catch {
    // ignore
  }
}

function WordLabGame({ gameId, onFinish, onExit }: EngineProps) {
  const meta = getGameMeta(gameId);
  const [done, setDone] = useState(false);
  const [score, setScore] = useState(0);

  // Wordle-5
  const [wTarget] = useState(() => WORDLE_WORDS[Math.floor(Math.random() * WORDLE_WORDS.length)]);
  const [wGuesses, setWGuesses] = useState<string[]>([]);
  const [wInput, setWInput] = useState('');

  // Text Question (Morse / Caesar / Anagram)
  const [roundIdx, setRoundIdx] = useState(0);
  const [textInput, setTextInput] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const morseItems = useMemo(() => Object.entries(MORSE_MAP).sort(() => Math.random() - 0.5).slice(0, 6), []);
  const caesarItems = useMemo(() => [...CAESAR_WORDS].sort(() => Math.random() - 0.5).slice(0, 5), []);
  const anagramItems = useMemo(() => [...CAESAR_WORDS].sort(() => Math.random() - 0.5).slice(0, 5), []);

  // Hex / RGB / Pitch
  const [roundColor, setRoundColor] = useState(() => {
    const r = 40 + Math.floor(Math.random() * 190);
    const g = 40 + Math.floor(Math.random() * 190);
    const b = 40 + Math.floor(Math.random() * 190);
    return { r, g, b };
  });
  const [rgbGuess, setRgbGuess] = useState({ r: 120, g: 120, b: 120 });

  // Pitch Ear Trainer
  const [targetNoteIdx, setTargetNoteIdx] = useState(() => Math.floor(Math.random() * NOTES_HZ.length));

  // Neon Rhythm Tiles
  const [rhythmLane, setRhythmLane] = useState(() => Math.floor(Math.random() * 4));
  const [rhythmHits, setRhythmHits] = useState(0);

  // Hyper Clicker 5s
  const [cpsCount, setCpsCount] = useState(0);
  const [cpsLeft, setCpsLeft] = useState(5);
  const [cpsActive, setCpsActive] = useState(false);

  // Blind 5s Stopwatch
  const [swStart, setSwStart] = useState<number | null>(null);
  const [swElapsed, setSwElapsed] = useState<number | null>(null);

  useEffect(() => {
    if (gameId !== 'g_cps' || !cpsActive) return;
    const id = window.setInterval(() => {
      setCpsLeft((t) => {
        if (t <= 1) {
          setCpsActive(false);
          const s = cpsCount;
          setScore(s);
          setDone(true);
          playVictory();
          onFinish(meta.id, meta.title, s, Math.min(50, s * 2), Math.min(25, s));
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [gameId, cpsActive, cpsCount, meta.id, meta.title, onFinish]);

  const finishWithScore = (s: number) => {
    setScore(s);
    setDone(true);
    playVictory();
    onFinish(meta.id, meta.title, s, Math.max(10, s), Math.max(5, Math.round(s * 0.5)));
  };

  const shiftCaesar = (word: string, shift = 3) =>
    word
      .split('')
      .map((ch) => String.fromCharCode(((ch.charCodeAt(0) - 65 + shift) % 26) + 65))
      .join('');

  return (
    <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
      <div className="flex items-center justify-between">
        <button type="button" onClick={onExit} className="text-xs font-bold text-slate-500 hover:text-cyan-500 inline-flex items-center gap-1">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Edu Games
        </button>
        <span className="font-mono text-xs font-bold text-cyan-500">Score: {score}</span>
      </div>

      {done ? (
        <div className="py-8 text-center space-y-3">
          <Trophy className="mx-auto h-11 w-11 text-amber-400" />
          <h3 className="font-display text-2xl font-extrabold">{meta.title} Complete!</h3>
          <p className="text-sm font-bold text-cyan-500">Score: {score}</p>
          <button type="button" onClick={onExit} className="h-10 px-6 rounded-xl madss-gradient text-white text-xs font-bold">
            Browse More Games
          </button>
        </div>
      ) : (
        <>
          <div className="text-center">
            <h3 className="font-display text-lg font-extrabold">{meta.emoji} {meta.title}</h3>
            <p className="text-xs text-slate-500">{meta.desc}</p>
          </div>

          {gameId === 'g_wordle5' && (
            <div className="max-w-xs mx-auto space-y-3">
              <div className="space-y-1.5">
                {Array.from({ length: 6 }).map((_, r) => {
                  const g = wGuesses[r] || '';
                  return (
                    <div key={r} className="grid grid-cols-5 gap-1.5">
                      {Array.from({ length: 5 }).map((__, c) => {
                        const ch = g[c] || '';
                        const cls = !ch
                          ? 'bg-slate-800 border-slate-700'
                          : wTarget[c] === ch
                            ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                            : wTarget.includes(ch)
                              ? 'bg-amber-400 border-amber-300 text-slate-950'
                              : 'bg-slate-700 border-slate-600 text-slate-300';
                        return (
                          <div key={c} className={`aspect-square rounded-lg border flex items-center justify-center font-mono text-lg font-extrabold ${cls}`}>
                            {ch}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const g = wInput.trim().toUpperCase().slice(0, 5);
                  if (g.length !== 5) return;
                  const next = [...wGuesses, g];
                  setWGuesses(next);
                  setWInput('');
                  if (g === wTarget) {
                    finishWithScore(Math.max(25, (7 - next.length) * 15));
                  } else if (next.length >= 6) {
                    setFeedback(`Answer was ${wTarget}`);
                    finishWithScore(10);
                  } else {
                    playTap();
                  }
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  maxLength={5}
                  value={wInput}
                  onChange={(e) => setWInput(e.target.value.toUpperCase())}
                  placeholder="5 LETTERS"
                  className="flex-1 h-10 rounded-xl bg-slate-950 border border-slate-700 px-3 text-center font-mono font-bold uppercase tracking-widest text-white"
                />
                <button type="submit" className="h-10 px-4 rounded-xl madss-gradient text-white text-xs font-extrabold">Try</button>
              </form>
            </div>
          )}

          {(gameId === 'g_morse' || gameId === 'g_caesar' || gameId === 'g_anagram') && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const expected =
                  gameId === 'g_morse'
                    ? morseItems[roundIdx][0]
                    : gameId === 'g_caesar'
                      ? caesarItems[roundIdx]
                      : anagramItems[roundIdx];
                const ok = textInput.trim().toUpperCase() === expected;
                const nextS = ok ? score + 12 : score;
                if (ok) playCorrect();
                else playWrong();
                setScore(nextS);
                setFeedback(ok ? 'Correct!' : `Was: ${expected}`);
                setTextInput('');
                const limit = gameId === 'g_morse' ? morseItems.length : 5;
                if (roundIdx + 1 >= limit) {
                  finishWithScore(Math.max(10, nextS));
                } else {
                  setRoundIdx((r) => r + 1);
                }
              }}
              className="max-w-sm mx-auto space-y-3 text-center"
            >
              <div className="rounded-2xl bg-slate-950 border border-slate-800 p-6 font-mono text-3xl font-extrabold text-cyan-300 tracking-widest">
                {gameId === 'g_morse'
                  ? morseItems[roundIdx][1]
                  : gameId === 'g_caesar'
                    ? shiftCaesar(caesarItems[roundIdx], 3)
                    : anagramItems[roundIdx].split('').sort().join(' ')}
              </div>
              <p className="text-[11px] text-slate-400">
                {gameId === 'g_caesar' ? 'Shift backward by 3 letters (D→A)' : gameId === 'g_morse' ? 'Type the matching letter (A–T)' : 'Unscramble the word'}
              </p>
              <input
                type="text"
                value={textInput}
                onChange={(e) => setTextInput(e.target.value.toUpperCase())}
                placeholder="Type answer…"
                className="w-full h-11 rounded-xl bg-slate-950 border border-slate-700 px-3 text-center font-mono font-bold uppercase text-white"
              />
              {feedback && <p className="text-xs font-bold text-amber-400">{feedback}</p>}
              <button type="submit" className="h-10 px-6 rounded-xl madss-gradient text-white text-xs font-extrabold">Submit</button>
            </form>
          )}

          {gameId === 'g_hexcode' && (
            <div className="max-w-sm mx-auto space-y-4 text-center">
              <div
                className="h-28 rounded-2xl border border-white/20 shadow-inner"
                style={{ backgroundColor: `rgb(${roundColor.r}, ${roundColor.g}, ${roundColor.b})` }}
              />
              <div className="grid grid-cols-2 gap-2">
                {(() => {
                  const hex = (n: number) => n.toString(16).padStart(2, '0').toUpperCase();
                  const correct = `#${hex(roundColor.r)}${hex(roundColor.g)}${hex(roundColor.b)}`;
                  const opts = [
                    correct,
                    `#${hex((roundColor.r + 75) % 255)}${hex(roundColor.g)}${hex(roundColor.b)}`,
                    `#${hex(roundColor.r)}${hex((roundColor.g + 90) % 255)}${hex(roundColor.b)}`,
                    `#${hex(roundColor.r)}${hex(roundColor.g)}${hex((roundColor.b + 95) % 255)}`,
                  ].sort();
                  return opts.map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => {
                        const ok = h === correct;
                        const ns = ok ? score + 15 : score;
                        if (ok) playCorrect();
                        else playWrong();
                        setScore(ns);
                        if (roundIdx >= 4) finishWithScore(Math.max(10, ns));
                        else {
                          setRoundIdx((r) => r + 1);
                          setRoundColor({
                            r: 40 + Math.floor(Math.random() * 190),
                            g: 40 + Math.floor(Math.random() * 190),
                            b: 40 + Math.floor(Math.random() * 190),
                          });
                        }
                      }}
                      className="h-12 rounded-xl bg-slate-900 border border-slate-700 font-mono text-xs font-bold text-white hover:border-cyan-400"
                    >
                      {h}
                    </button>
                  ));
                })()}
              </div>
            </div>
          )}

          {gameId === 'g_rgb' && (
            <div className="max-w-sm mx-auto space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="h-24 rounded-2xl border border-white/15 flex items-end p-2 text-[10px] font-bold text-white" style={{ backgroundColor: `rgb(${roundColor.r},${roundColor.g},${roundColor.b})` }}>Target</div>
                <div className="h-24 rounded-2xl border border-white/15 flex items-end p-2 text-[10px] font-bold text-white" style={{ backgroundColor: `rgb(${rgbGuess.r},${rgbGuess.g},${rgbGuess.b})` }}>Yours</div>
              </div>
              {(['r', 'g', 'b'] as const).map((ch) => (
                <div key={ch} className="flex items-center gap-2 text-xs font-mono">
                  <span className="w-5 uppercase font-bold">{ch}</span>
                  <input
                    type="range"
                    min={0}
                    max={255}
                    value={rgbGuess[ch]}
                    onChange={(e) => setRgbGuess({ ...rgbGuess, [ch]: Number(e.target.value) })}
                    className="flex-1 accent-cyan-500"
                  />
                  <span className="w-8 text-right">{rgbGuess[ch]}</span>
                </div>
              ))}
              <button
                type="button"
                onClick={() => {
                  const err = Math.abs(rgbGuess.r - roundColor.r) + Math.abs(rgbGuess.g - roundColor.g) + Math.abs(rgbGuess.b - roundColor.b);
                  const pts = Math.max(10, Math.round(100 - err / 4));
                  finishWithScore(pts);
                }}
                className="w-full h-10 rounded-xl madss-gradient text-white text-xs font-extrabold"
              >
                Lock Color Match
              </button>
            </div>
          )}

          {gameId === 'g_piano' && (
            <div className="max-w-sm mx-auto space-y-4 text-center">
              <button
                type="button"
                onClick={() => playNoteHz(NOTES_HZ[targetNoteIdx].hz)}
                className="h-12 px-6 rounded-xl bg-cyan-500 text-slate-950 text-xs font-extrabold inline-flex items-center gap-2"
              >
                <Volume2 className="h-4 w-4" /> Play Mystery Note
              </button>
              <div className="grid grid-cols-3 gap-2">
                {NOTES_HZ.map((n, idx) => (
                  <button
                    key={n.name}
                    type="button"
                    onClick={() => {
                      playNoteHz(n.hz);
                      const ok = idx === targetNoteIdx;
                      const ns = ok ? score + 15 : score;
                      if (ok) playCorrect();
                      else playWrong();
                      setScore(ns);
                      if (roundIdx >= 5) finishWithScore(Math.max(10, ns));
                      else {
                        setRoundIdx((r) => r + 1);
                        setTargetNoteIdx(Math.floor(Math.random() * NOTES_HZ.length));
                      }
                    }}
                    className="h-14 rounded-xl bg-slate-900 border border-slate-700 font-mono text-sm font-extrabold text-white hover:border-cyan-400"
                  >
                    {n.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {gameId === 'g_rhythm' && (
            <div className="max-w-sm mx-auto space-y-3 text-center">
              <p className="text-xs font-mono text-cyan-400">Hits: {rhythmHits} / 16</p>
              <div className="grid grid-cols-4 gap-2">
                {[0, 1, 2, 3].map((lane) => (
                  <button
                    key={lane}
                    type="button"
                    onClick={() => {
                      if (lane === rhythmLane) {
                        playNoteHz(NOTES_HZ[lane].hz);
                        const nh = rhythmHits + 1;
                        setRhythmHits(nh);
                        setScore(nh * 5);
                        if (nh >= 16) finishWithScore(80);
                        else setRhythmLane(Math.floor(Math.random() * 4));
                      } else {
                        playWrong();
                      }
                    }}
                    className={`h-36 rounded-2xl border transition font-mono text-sm font-extrabold ${
                      lane === rhythmLane
                        ? 'bg-cyan-500 border-cyan-200 text-slate-950 shadow-lg scale-[1.03]'
                        : 'bg-slate-900 border-slate-800 text-slate-500'
                    }`}
                  >
                    {lane === rhythmLane ? 'TAP!' : '·'}
                  </button>
                ))}
              </div>
            </div>
          )}

          {gameId === 'g_cps' && (
            <div className="max-w-xs mx-auto space-y-3 text-center">
              <p className="font-mono text-sm font-bold text-amber-400">Time: {cpsLeft}s · Taps: {cpsCount}</p>
              <button
                type="button"
                onClick={() => {
                  if (!cpsActive) {
                    setCpsActive(true);
                    setCpsCount(1);
                    setCpsLeft(5);
                  } else {
                    setCpsCount((c) => c + 1);
                  }
                  playTap();
                }}
                className="w-full h-44 rounded-3xl madss-gradient text-white font-display text-2xl font-extrabold active:scale-95 transition-transform"
              >
                {cpsActive ? 'TAP FAST!' : 'TAP TO START 5s'}
              </button>
            </div>
          )}

          {gameId === 'g_stopwatch' && (
            <div className="max-w-xs mx-auto space-y-4 text-center">
              <div className="rounded-2xl bg-slate-950 border border-slate-800 py-8 font-mono text-3xl font-extrabold text-cyan-300">
                {swStart !== null && swElapsed === null
                  ? 'HIDDEN… COUNT TO 5!'
                  : swElapsed !== null
                    ? `${swElapsed.toFixed(2)}s`
                    : '0.00s Target: 5.00s'}
              </div>
              <button
                type="button"
                onClick={() => {
                  if (swStart === null) {
                    playStartGame();
                    setSwStart(performance.now());
                    setSwElapsed(null);
                  } else {
                    const sec = (performance.now() - swStart) / 1000;
                    setSwElapsed(sec);
                    const diff = Math.abs(5.0 - sec);
                    const pts = Math.max(10, Math.round(100 - diff * 35));
                    finishWithScore(pts);
                  }
                }}
                className="w-full h-14 rounded-2xl madss-gradient text-white font-display text-lg font-extrabold"
              >
                {swStart === null ? 'Start Blind Timer' : 'STOP AT 5.00s!'}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// =========================================================================
// 4. PROCEDURAL MATH GENERATOR ENGINE (15 MODES)
// =========================================================================
function MathGenGame({ gameId, onFinish, onExit }: EngineProps) {
  const meta = getGameMeta(gameId);
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [q, setQ] = useState(() => generateProceduralMathQuestion(gameId));
  const [done, setDone] = useState(false);

  const pick = (opt: string) => {
    const ok = opt === q.answer;
    const ns = ok ? score + 10 : score;
    if (ok) playCorrect();
    else playWrong();
    setScore(ns);
    if (round + 1 >= 8) {
      setDone(true);
      playVictory();
      onFinish(meta.id, meta.title, ns, Math.max(10, ns), Math.max(5, Math.round(ns * 0.45)));
    } else {
      setRound((r) => r + 1);
      setQ(generateProceduralMathQuestion(gameId));
    }
  };

  return (
    <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4 text-center">
      <div className="flex items-center justify-between text-xs font-bold">
        <button type="button" onClick={onExit} className="text-slate-500 hover:text-cyan-500 inline-flex items-center gap-1">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Edu Games
        </button>
        <span className="font-mono text-cyan-500">{round + 1}/8 · Score {score}</span>
      </div>

      {done ? (
        <div className="py-8 space-y-3">
          <Trophy className="mx-auto h-11 w-11 text-amber-400" />
          <h3 className="font-display text-2xl font-extrabold">Score: {score} / 80</h3>
          <button
            type="button"
            onClick={() => {
              setRound(0);
              setScore(0);
              setDone(false);
              setQ(generateProceduralMathQuestion(gameId));
            }}
            className="h-10 px-6 rounded-xl madss-gradient text-white text-xs font-extrabold inline-flex items-center gap-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" /> New Round
          </button>
        </div>
      ) : (
        <>
          <div className="py-8 px-4 rounded-2xl bg-slate-950 border border-slate-800 text-white space-y-1">
            <p className="text-[11px] uppercase tracking-wider text-cyan-400 font-bold">{meta.title}</p>
            <p className="font-mono text-2xl sm:text-3xl font-extrabold">{q.prompt}</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {q.options.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => pick(opt)}
                className="min-h-[54px] rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 hover:border-cyan-500 font-mono text-lg font-extrabold transition"
              >
                {opt}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// =========================================================================
// 5. CURATED QUESTION ARENA ENGINE (30 SUBJECT BANKS)
// =========================================================================
function CuratedArenaGame({ gameId, onFinish, onExit }: EngineProps) {
  const meta = getGameMeta(gameId);
  const bank = useMemo(() => {
    const raw = ARENA_QUESTION_BANKS[gameId] ?? ARENA_QUESTION_BANKS.g_chem_form;
    return [...raw].sort(() => Math.random() - 0.5);
  }, [gameId]);

  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [done, setDone] = useState(false);

  const cur = bank[idx];

  const handlePick = (optIdx: number) => {
    if (picked !== null || !cur) return;
    setPicked(optIdx);
    const ok = optIdx === cur.answerIndex;
    const ns = ok ? score + 10 : score;
    if (ok) playCorrect();
    else playWrong();
    setScore(ns);
    window.setTimeout(() => {
      if (idx + 1 >= bank.length) {
        setDone(true);
        playVictory();
        onFinish(meta.id, meta.title, ns, Math.max(10, ns), Math.max(5, Math.round(ns * 0.45)));
      } else {
        setIdx((i) => i + 1);
        setPicked(null);
      }
    }, 950);
  };

  return (
    <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4 text-center">
      <div className="flex items-center justify-between text-xs font-bold">
        <button type="button" onClick={onExit} className="text-slate-500 hover:text-cyan-500 inline-flex items-center gap-1">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Edu Games
        </button>
        <span className="font-mono text-cyan-500">{idx + 1}/{bank.length} · Score {score}</span>
      </div>

      {done ? (
        <div className="py-8 space-y-3">
          <Trophy className="mx-auto h-11 w-11 text-amber-400" />
          <h3 className="font-display text-2xl font-extrabold">Scored {score} / {bank.length * 10}</h3>
          <button
            type="button"
            onClick={() => {
              setIdx(0);
              setScore(0);
              setPicked(null);
              setDone(false);
            }}
            className="h-10 px-6 rounded-xl madss-gradient text-white text-xs font-extrabold inline-flex items-center gap-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Play Again
          </button>
        </div>
      ) : cur ? (
        <>
          <div className="py-7 px-4 rounded-2xl bg-slate-950 border border-slate-800 text-white space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-400">{meta.emoji} {meta.title}</p>
            <h3 className="font-display text-lg sm:text-xl font-bold leading-snug">{cur.prompt}</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {cur.options.map((opt, i) => {
              const cls =
                picked === null
                  ? 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700 hover:border-cyan-500'
                  : i === cur.answerIndex
                    ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400'
                    : i === picked
                      ? 'bg-rose-500/20 border-rose-500 text-rose-400'
                      : 'opacity-50 border-slate-800';
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={picked !== null}
                  onClick={() => handlePick(i)}
                  className={`min-h-[50px] px-4 rounded-xl border text-xs sm:text-sm font-bold transition ${cls}`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
          {picked !== null && (
            <p className="text-xs font-semibold text-cyan-500">{cur.fact}</p>
          )}
        </>
      ) : null}
    </div>
  );
}

export function Arcade100Engines(props: EngineProps) {
  const meta = getGameMeta(props.gameId);
  if (meta.engine === 'canvas') return <CanvasActionGame {...props} />;
  if (meta.engine === 'puzzle') return <PuzzleBoardGame {...props} />;
  if (meta.engine === 'wordlab') return <WordLabGame {...props} />;
  if (meta.engine === 'mathgen') return <MathGenGame {...props} />;
  return <CuratedArenaGame {...props} />;
}
