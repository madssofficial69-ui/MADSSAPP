import React, { useEffect, useRef, useState, useCallback } from 'react';
import { ChevronUp, ChevronDown } from 'lucide-react';

interface RightEdgeScrollRailProps {
  /** Optional scroll container ref; defaults to window scrolling. */
  containerRef?: React.RefObject<HTMLElement | null>;
}

/**
 * Ergonomic right-edge vertical scroll scrub rail with smooth Top/Bottom tap buttons.
 * Works on both touch phones and desktop mice so scrolling anywhere in the app is effortless.
 */
export function RightEdgeScrollRail({ containerRef }: RightEdgeScrollRailProps) {
  const [progress, setProgress] = useState(0);
  const [hasOverflow, setHasOverflow] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const trackRef = useRef<HTMLDivElement | null>(null);

  const readScrollMetrics = useCallback(() => {
    const el = containerRef?.current;
    if (el) {
      const max = Math.max(0, el.scrollHeight - el.clientHeight);
      setHasOverflow(max > 120);
      setProgress(max > 0 ? Math.min(1, Math.max(0, el.scrollTop / max)) : 0);
    } else {
      const doc = document.documentElement;
      const scrollTop = window.scrollY || doc.scrollTop || 0;
      const max = Math.max(0, doc.scrollHeight - window.innerHeight);
      setHasOverflow(max > 120);
      setProgress(max > 0 ? Math.min(1, Math.max(0, scrollTop / max)) : 0);
    }
  }, [containerRef]);

  useEffect(() => {
    readScrollMetrics();
    const target: EventTarget = containerRef?.current || window;
    target.addEventListener('scroll', readScrollMetrics, { passive: true });
    window.addEventListener('resize', readScrollMetrics, { passive: true });
    const interval = window.setInterval(readScrollMetrics, 900);
    return () => {
      target.removeEventListener('scroll', readScrollMetrics);
      window.removeEventListener('resize', readScrollMetrics);
      window.clearInterval(interval);
    };
  }, [containerRef, readScrollMetrics]);

  const scrollToRatio = useCallback(
    (ratio: number, behavior: ScrollBehavior = 'auto') => {
      const clamped = Math.min(1, Math.max(0, ratio));
      const el = containerRef?.current;
      if (el) {
        const max = Math.max(0, el.scrollHeight - el.clientHeight);
        el.scrollTo({ top: clamped * max, behavior });
      } else {
        const doc = document.documentElement;
        const max = Math.max(0, doc.scrollHeight - window.innerHeight);
        window.scrollTo({ top: clamped * max, behavior });
      }
      setProgress(clamped);
    },
    [containerRef],
  );

  const stepScroll = useCallback(
    (direction: -1 | 1) => {
      const el = containerRef?.current;
      const step = Math.round((el ? el.clientHeight : window.innerHeight) * 0.72);
      if (el) {
        el.scrollBy({ top: direction * step, behavior: 'smooth' });
      } else {
        window.scrollBy({ top: direction * step, behavior: 'smooth' });
      }
    },
    [containerRef],
  );

  const ratioFromClientY = useCallback((clientY: number) => {
    const track = trackRef.current;
    if (!track) return 0;
    const rect = track.getBoundingClientRect();
    if (rect.height <= 0) return 0;
    return Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    scrollToRatio(ratioFromClientY(e.clientY), 'auto');
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    scrollToRatio(ratioFromClientY(e.clientY), 'auto');
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDragging) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore if already released
      }
      setIsDragging(false);
    }
  };

  if (!hasOverflow) return null;

  return (
    <div
      className="fixed right-1.5 top-1/2 -translate-y-1/2 z-40 flex flex-col items-center gap-1.5 select-none touch-none"
      aria-label="Quick scroll rail"
    >
      <button
        type="button"
        onClick={() => stepScroll(-1)}
        onDoubleClick={() => scrollToRatio(0, 'smooth')}
        title="Scroll up (double-tap for top)"
        className="w-7 h-7 rounded-full bg-slate-900/80 hover:bg-cyan-600/90 active:scale-90 border border-white/20 text-white shadow-lg flex items-center justify-center transition-all cursor-pointer"
      >
        <ChevronUp className="w-4 h-4" />
      </button>

      <div
        ref={trackRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        title="Drag to scroll"
        className={`relative w-5 h-36 sm:h-44 rounded-full bg-slate-900/65 border border-white/20 shadow-xl flex items-center justify-center cursor-ns-resize transition-all ${
          isDragging ? 'w-6 bg-slate-900/90 border-cyan-400/70' : 'hover:border-cyan-400/50'
        }`}
      >
        <div className="absolute inset-x-0 mx-auto w-1 top-2 bottom-2 rounded-full bg-white/15" />
        <div
          className="absolute left-1/2 -translate-x-1/2 w-3.5 h-8 rounded-full bg-gradient-to-b from-cyan-400 via-blue-500 to-indigo-500 border border-white/50 shadow-[0_0_12px_rgba(56,189,248,0.65)] transition-transform duration-75"
          style={{
            top: `calc(${progress * 100}% - ${progress * 32}px)`,
          }}
        />
      </div>

      <button
        type="button"
        onClick={() => stepScroll(1)}
        onDoubleClick={() => scrollToRatio(1, 'smooth')}
        title="Scroll down (double-tap for bottom)"
        className="w-7 h-7 rounded-full bg-slate-900/80 hover:bg-cyan-600/90 active:scale-90 border border-white/20 text-white shadow-lg flex items-center justify-center transition-all cursor-pointer"
      >
        <ChevronDown className="w-4 h-4" />
      </button>
    </div>
  );
}
