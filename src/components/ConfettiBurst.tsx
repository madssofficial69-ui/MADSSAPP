import React, { useEffect, useState } from 'react';
import { getDevicePrefs } from '../lib/devicePrefs';

const COLORS = ['#6366f1', '#06b6d4', '#14b8a6', '#f59e0b', '#ec4899', '#22c55e', '#facc15'];

interface Piece {
  id: number;
  left: number;
  delay: number;
  duration: number;
  color: string;
  size: number;
  drift: number;
  rotate: number;
}

export function ConfettiBurst({
  active,
  onDone,
}: {
  active: boolean;
  onDone?: () => void;
}) {
  const [pieces, setPieces] = useState<Piece[]>([]);

  useEffect(() => {
    if (!active) {
      setPieces([]);
      return;
    }
    const prefs = getDevicePrefs();
    if (prefs.reduceMotion || !prefs.confettiEnabled) {
      onDone?.();
      return;
    }
    const count = prefs.lowEndMode ? 18 : 36;
    const batch: Piece[] = Array.from({ length: count }, (_, i) => ({
      id: i,
      left: 8 + Math.random() * 84,
      delay: Math.random() * 0.25,
      duration: 1.4 + Math.random() * 0.9,
      color: COLORS[i % COLORS.length],
      size: 6 + Math.random() * 6,
      drift: (Math.random() - 0.5) * 90,
      rotate: (Math.random() - 0.5) * 540,
    }));
    setPieces(batch);
    const t = window.setTimeout(() => {
      setPieces([]);
      onDone?.();
    }, 2400);
    return () => window.clearTimeout(t);
  }, [active, onDone]);

  if (!pieces.length) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[120] overflow-hidden" aria-hidden="true">
      {pieces.map((p) => (
        <span
          key={p.id}
          className="absolute -top-3 rounded-sm"
          style={{
            left: `${p.left}%`,
            width: `${p.size}px`,
            height: `${p.size * 1.4}px`,
            backgroundColor: p.color,
            transform: `translate3d(${p.drift}px, 102vh, 0) rotate(${p.rotate}deg)`,
            transition: `transform ${p.duration}s cubic-bezier(0.22, 0.65, 0.3, 1) ${p.delay}s, opacity 0.4s ease ${p.delay + p.duration - 0.4}s`,
            opacity: 0.95,
          }}
        />
      ))}
    </div>
  );
}
