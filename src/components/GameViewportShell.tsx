import React, { useEffect, useRef, useState } from 'react';
import {
  Maximize2,
  Minimize2,
  RotateCw,
  Volume2,
  VolumeX,
  LogOut,
  Users,
  UserPlus,
  GraduationCap,
  Mic,
  MicOff,
} from 'lucide-react';
import { playTap } from '../lib/sounds';
import { triggerHaptic } from '../lib/devicePrefs';

const GAME_REACTIONS = ['🔥', '😂', '⚡', '👑', '💥', '👏', '🤯', '🎯'];

export function useFpsMeter(enabled = true): number {
  const [fps, setFps] = useState(60);
  useEffect(() => {
    if (!enabled) return;
    let rafId = 0;
    let frames = 0;
    let lastSample = performance.now();
    const tick = (now: number) => {
      frames += 1;
      const elapsed = now - lastSample;
      if (elapsed >= 500) {
        const measured = Math.min(120, Math.max(1, Math.round((frames * 1000) / elapsed)));
        setFps(measured);
        frames = 0;
        lastSample = now;
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [enabled]);
  return fps;
}

export function FpsBadge({
  fps,
  className = '',
}: {
  fps: number;
  className?: string;
}) {
  const tone =
    fps >= 52
      ? 'border-emerald-400/70 text-emerald-300 bg-slate-950/85'
      : fps >= 30
        ? 'border-amber-400/70 text-amber-300 bg-slate-950/85'
        : 'border-rose-400/80 text-rose-300 bg-slate-950/85';
  return (
    <div
      className={`pointer-events-none inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 font-mono text-[11px] font-black tracking-wide shadow-md ${tone} ${className}`}
      aria-label={`Frames per second: ${fps}`}
    >
      <span
        className={`h-2 w-2 rounded-full ${
          fps >= 52 ? 'bg-emerald-400' : fps >= 30 ? 'bg-amber-400' : 'bg-rose-400'
        }`}
      />
      <span>{fps} FPS</span>
    </div>
  );
}

interface GameViewportShellProps {
  title: string;
  accentColor?: 'cyan' | 'amber' | 'rose' | 'emerald' | 'violet';
  playerCount?: number;
  muted?: boolean;
  onToggleMute?: () => void;
  onInvite?: () => void;
  onExit: () => void;
  autoLandscape?: boolean;
  topCenterExtra?: React.ReactNode;
  eduButtonLabel?: string;
  onEduAction?: () => void;
  reactions?: string[];
  onReaction?: (emoji: string) => void;
  activeBurst?: string | null;
  defaultLayoutMode?: 'fill' | '9:16' | '16:9';
  scrollable?: boolean;
  children: React.ReactNode;
}

type ViewportAspectMode = 'fill' | '9:16' | '16:9';

const ACCENT_BORDER: Record<NonNullable<GameViewportShellProps['accentColor']>, string> = {
  cyan: 'border-cyan-400/60',
  amber: 'border-amber-400/60',
  rose: 'border-rose-400/60',
  emerald: 'border-emerald-400/60',
  violet: 'border-violet-400/60',
};

export function GameViewportShell({
  title,
  accentColor = 'cyan',
  playerCount,
  muted,
  onToggleMute,
  onInvite,
  onExit,
  autoLandscape = true,
  topCenterExtra,
  eduButtonLabel,
  onEduAction,
  reactions = GAME_REACTIONS,
  onReaction,
  activeBurst,
  defaultLayoutMode = 'fill',
  scrollable = false,
  children,
}: GameViewportShellProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const fps = useFpsMeter(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [layoutMode, setLayoutMode] = useState<ViewportAspectMode>(defaultLayoutMode);
  const [showReactions, setShowReactions] = useState(false);
  const [localBurst, setLocalBurst] = useState<string | null>(null);
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [isTalking, setIsTalking] = useState(false);

  useEffect(() => {
    const checkOrient = () => {
      setIsPortraitMobile(window.innerWidth < 768 && window.innerHeight > window.innerWidth * 1.05);
    };
    checkOrient();
    window.addEventListener('resize', checkOrient);
    window.addEventListener('orientationchange', checkOrient);
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);

    // Attempt graceful landscape lock only when requesting landscape or 16:9 fullscreen
    if (autoLandscape && layoutMode === '16:9' && document.fullscreenElement) {
      const orient = screen.orientation as ScreenOrientation & {
        lock?: (o: string) => Promise<void>;
      };
      orient?.lock?.('landscape').catch(() => {});
    }

    return () => {
      window.removeEventListener('resize', checkOrient);
      window.removeEventListener('orientationchange', checkOrient);
      document.removeEventListener('fullscreenchange', onFs);
      const orient = screen.orientation as ScreenOrientation & { unlock?: () => void };
      try {
        orient?.unlock?.();
      } catch {
        // ignore
      }
    };
  }, [autoLandscape, layoutMode]);

  const toggleFullscreen = async () => {
    playTap();
    triggerHaptic(12);
    const el = rootRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen?.();
        if (autoLandscape || layoutMode === '16:9') {
          const orient = screen.orientation as ScreenOrientation & {
            lock?: (o: string) => Promise<void>;
          };
          orient?.lock?.('landscape').catch(() => {});
        }
      } else {
        await document.exitFullscreen?.();
      }
    } catch {
      // Fallback: keep viewport edge-to-edge
    }
  };

  const handleReact = (emoji: string) => {
    playTap();
    triggerHaptic(10);
    setLocalBurst(emoji);
    window.setTimeout(() => setLocalBurst((cur) => (cur === emoji ? null : cur)), 900);
    onReaction?.(emoji);
    setShowReactions(false);
  };

  const burst = activeBurst ?? localBurst;

  const stageClass =
    layoutMode === '9:16'
      ? 'relative h-full max-h-[100dvh] aspect-[9/16] max-w-full rounded-none sm:rounded-2xl overflow-hidden border border-slate-700/80 shadow-2xl bg-slate-950'
      : layoutMode === '16:9'
        ? 'relative w-full max-w-full aspect-video max-h-[100dvh] rounded-none sm:rounded-2xl overflow-hidden border border-slate-700/80 shadow-2xl bg-slate-950'
        : 'relative w-full h-full';

  return (
    <div
      ref={rootRef}
      className={`fixed inset-0 z-[70] bg-slate-950 text-white overflow-hidden select-none flex items-center justify-center ${
        scrollable ? 'touch-pan-y' : 'touch-none'
      }`}
    >
      {/* Fullscreen / 9:16 / 16:9 Game Stage */}
      <div className={stageClass}>
        {scrollable ? (
          <div className="w-full h-full overflow-y-auto touch-pan-y pt-14 px-2.5 pb-6 sm:px-5">
            <div className="mx-auto max-w-5xl">{children}</div>
          </div>
        ) : (
          <div className="w-full h-full relative">{children}</div>
        )}
      </div>

      {/* Top Non-Overlapping HUD Bar (NO backdrop-blur over WebGL for steady 60fps) */}
      <div className="pointer-events-none fixed top-0 left-0 right-0 z-[80] flex items-start justify-between gap-1.5 px-2.5 pt-2.5">
        {/* Top-Left: FPS Bar + Game Title + Player Count */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 min-w-0">
          <FpsBadge fps={fps} />
          <div
            className={`hidden sm:inline-flex items-center gap-1.5 rounded-lg border ${ACCENT_BORDER[accentColor]} bg-slate-950/90 px-2.5 py-1 text-xs font-extrabold tracking-wide shadow-md`}
          >
            <span className="truncate max-w-[140px]">{title}</span>
          </div>
          {typeof playerCount === 'number' && (
            <div className="inline-flex items-center gap-1 rounded-lg border border-indigo-400/50 bg-slate-950/90 px-2 py-1 font-mono text-[11px] font-bold text-cyan-200 shadow-md">
              <Users className="h-3.5 w-3.5" />
              <span>{playerCount}</span>
            </div>
          )}
        </div>

        {/* Top-Center: Optional score / wave / timer pill */}
        {topCenterExtra && (
          <div className="pointer-events-auto flex items-center justify-center shrink-0">
            {topCenterExtra}
          </div>
        )}

        {/* Top-Right: Aspect Ratio (Fill / 9:16 / 16:9), Study Power-Up, Reaction, Voice, Invite, Fullscreen, Audio, Exit */}
        <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 shrink-0">
          <div
            className="inline-flex items-center rounded-lg border border-slate-700 bg-slate-900 p-0.5 shadow-sm"
            role="group"
            aria-label="Screen aspect ratio"
          >
            {(['fill', '9:16', '16:9'] as ViewportAspectMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => {
                  playTap();
                  triggerHaptic(8);
                  setLayoutMode(mode);
                }}
                className={`px-1.5 sm:px-2 py-1 rounded-md text-[10px] font-extrabold transition-colors ${
                  layoutMode === mode
                    ? 'bg-cyan-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {mode === 'fill' ? 'Fill' : mode}
              </button>
            ))}
          </div>

          {onEduAction && (
            <button
              type="button"
              onClick={() => {
                playTap();
                onEduAction();
              }}
              title={eduButtonLabel || 'Study Power-Up'}
              aria-label={eduButtonLabel || 'Study Power-Up'}
              className="flex h-9 items-center gap-1 rounded-lg border border-emerald-600 bg-emerald-700 hover:bg-emerald-600 px-2.5 text-xs font-bold text-white shadow-sm active:scale-95"
            >
              <GraduationCap className="h-4 w-4" />
              <span className="hidden md:inline">{eduButtonLabel || 'Study Boost'}</span>
            </button>
          )}
          <div className="relative hidden sm:block">
            <button
              type="button"
              onClick={() => {
                playTap();
                setShowReactions((v) => !v);
              }}
              aria-label="Reactions"
              className="flex h-9 items-center gap-1 rounded-lg border border-amber-600/80 bg-amber-700 hover:bg-amber-600 px-2.5 text-xs font-bold text-white shadow-sm active:scale-95"
            >
              <span>👏</span>
              <span className="hidden md:inline">React</span>
            </button>
            {showReactions && (
              <div className="absolute right-0 top-11 z-[90] flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 p-1.5 shadow-xl">
                {reactions.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => handleReact(em)}
                    className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800 text-lg hover:bg-slate-700 active:scale-95"
                  >
                    {em}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onPointerDown={() => {
              playTap();
              setIsTalking(true);
              triggerHaptic(20);
            }}
            onPointerUp={() => setIsTalking(false)}
            onPointerLeave={() => setIsTalking(false)}
            title="Hold to talk (Voice Chat)"
            aria-label="Voice chat push to talk"
            className={`hidden md:flex h-9 items-center gap-1 rounded-lg border px-2.5 text-xs font-bold shadow-sm transition-colors active:scale-95 ${
              isTalking
                ? 'border-emerald-400 bg-emerald-700 text-white'
                : 'border-slate-600 bg-slate-800 hover:bg-slate-700 text-slate-100'
            }`}
          >
            {isTalking ? <Mic className="h-4 w-4 text-emerald-200" /> : <MicOff className="h-4 w-4" />}
            <span>{isTalking ? 'Talking...' : 'Voice Chat'}</span>
          </button>

          {onInvite && (
            <button
              type="button"
              onClick={() => {
                playTap();
                onInvite();
              }}
              title="Invite Classmates"
              aria-label="Invite players"
              className="flex h-9 w-9 sm:w-auto sm:px-2.5 items-center justify-center gap-1 rounded-lg border border-blue-600 bg-blue-700 hover:bg-blue-600 text-xs font-bold text-white shadow-sm active:scale-95"
            >
              <UserPlus className="h-4 w-4" />
              <span className="hidden md:inline">Invite</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-600 bg-slate-800 hover:bg-slate-700 text-white shadow-sm active:scale-95"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>

          {onToggleMute && (
            <button
              type="button"
              onClick={() => {
                playTap();
                onToggleMute();
              }}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-600 bg-slate-800 hover:bg-slate-700 text-white shadow-sm active:scale-95"
            >
              {muted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4 text-emerald-300" />}
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              playTap();
              onExit();
            }}
            aria-label="Exit game"
            className="flex h-9 items-center gap-1 rounded-lg border border-rose-700 bg-rose-700 hover:bg-rose-600 px-2.5 text-xs font-bold text-white shadow-sm active:scale-95"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Exit</span>
          </button>
        </div>
      </div>

      {/* Landscape recommendation chip (non-blocking) only when 16:9 mode chosen or requested on portrait mobile */}
      {autoLandscape && layoutMode === '16:9' && isPortraitMobile && !isFullscreen && (
        <div className="pointer-events-auto fixed top-14 left-1/2 z-[78] -translate-x-1/2">
          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            className="flex items-center gap-1.5 rounded-full border border-slate-600 bg-slate-900 px-3 py-1.5 text-[11px] font-semibold text-slate-100 shadow-md"
          >
            <RotateCw className="h-3.5 w-3.5 text-amber-300" />
            Tap for Horizontal Fullscreen
          </button>
        </div>
      )}

      {/* Floating Reaction Burst (centered-upper, never blocks action) */}
      {burst && (
        <div
          key={burst}
          className="pointer-events-none fixed top-20 left-1/2 z-[85] -translate-x-1/2 text-5xl drop-shadow"
        >
          {burst}
        </div>
      )}
    </div>
  );
}
