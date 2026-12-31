import React, { useRef, useState } from 'react';
import { Check, Loader2, LogOut, Shuffle, Sparkles, User } from 'lucide-react';
import {
  Character3DViewer,
  EMOTE_LIST,
  type Character3DViewerHandle,
  type CharacterConfig,
  type CharacterGender,
  type GearId,
  type HairStyleId,
} from './Character3DViewer';
import { playTap, playVictory } from '../lib/sounds';

interface AvatarStudioModalProps {
  onClose: () => void;
  onSave: (photoDataUrl: string) => Promise<void>;
}

const SKIN_TONES = ['#fce2c9', '#f2c6a0', '#e0ac7e', '#c68642', '#9c6239', '#6e4226'];
const HAIR_COLORS = ['#111827', '#3b2416', '#92400e', '#facc15', '#dc2626', '#06b6d4', '#a855f7', '#ec4899', '#e2e8f0'];
const EYE_COLORS = ['#0f172a', '#2563eb', '#06b6d4', '#16a34a', '#f59e0b', '#ef4444', '#a855f7'];
const OUTFIT_COLORS = ['#1e293b', '#0f766e', '#1d4ed8', '#b91c1c', '#7c3aed', '#ea580c', '#ec4899', '#065f46', '#f1f5f9'];
const ACCENT_COLORS = ['#06b6d4', '#f59e0b', '#ef4444', '#22c55e', '#a855f7', '#ec4899', '#facc15'];
const PANTS_COLORS = ['#0f172a', '#1e3a8a', '#374151', '#78350f', '#4c1d95', '#064e3b'];
const SHOE_COLORS = ['#ffffff', '#111827', '#ef4444', '#06b6d4', '#f59e0b', '#a855f7'];

const HAIR_OPTIONS: Array<{ id: HairStyleId; label: string; emoji: string }> = [
  { id: 'spiky', label: 'Spiky', emoji: '⚡' },
  { id: 'short', label: 'Short', emoji: '✂️' },
  { id: 'ponytail', label: 'Ponytail', emoji: '🎀' },
  { id: 'bob', label: 'Bob', emoji: '💇' },
  { id: 'long', label: 'Long', emoji: '🌊' },
  { id: 'mohawk', label: 'Mohawk', emoji: '🔥' },
];

const GEAR_OPTIONS: Array<{ id: GearId; label: string; emoji: string }> = [
  { id: 'none', label: 'None', emoji: '🚫' },
  { id: 'wings', label: 'Wings', emoji: '🪽' },
  { id: 'katana', label: 'Katana', emoji: '⚔️' },
  { id: 'crown', label: 'Crown', emoji: '👑' },
  { id: 'cape', label: 'Cape', emoji: '🦸' },
  { id: 'aura', label: 'Energy Aura', emoji: '🌀' },
];

function compressCanvasDataUrl(dataUrl: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, 256, 256);
      const scale = Math.max(256 / img.width, 256 / img.height);
      const w = img.width * scale;
      const h = img.height * scale;
      ctx.drawImage(img, (256 - w) / 2, (256 - h) / 2, w, h);
      resolve(c.toDataURL('image/jpeg', 0.86));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

function randomPick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function AvatarStudioModal({ onClose, onSave }: AvatarStudioModalProps) {
  const viewerRef = useRef<Character3DViewerHandle | null>(null);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<'style' | 'outfit' | 'gear' | 'emotes'>('style');
  const [config, setConfig] = useState<CharacterConfig>({
    gender: 'male',
    skinHex: '#e0ac7e',
    hairStyle: 'spiky',
    hairHex: '#111827',
    eyeHex: '#06b6d4',
    outfitHex: '#1d4ed8',
    accentHex: '#06b6d4',
    pantsHex: '#0f172a',
    shoeHex: '#ef4444',
    gear: 'wings',
    build: 1.0,
    emote: 'idle',
  });

  const update = <K extends keyof CharacterConfig>(key: K, val: CharacterConfig[K]) => {
    setConfig((prev) => ({ ...prev, [key]: val }));
  };

  const randomize = () => {
    playTap();
    const g: CharacterGender = Math.random() > 0.5 ? 'male' : 'female';
    setConfig({
      gender: g,
      skinHex: randomPick(SKIN_TONES),
      hairStyle: randomPick(HAIR_OPTIONS).id,
      hairHex: randomPick(HAIR_COLORS),
      eyeHex: randomPick(EYE_COLORS),
      outfitHex: randomPick(OUTFIT_COLORS),
      accentHex: randomPick(ACCENT_COLORS),
      pantsHex: randomPick(PANTS_COLORS),
      shoeHex: randomPick(SHOE_COLORS),
      gear: randomPick(GEAR_OPTIONS).id,
      build: Number((0.9 + Math.random() * 0.22).toFixed(2)),
      emote: randomPick(EMOTE_LIST).id,
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const snap = viewerRef.current?.captureSnapshot();
      if (snap) {
        const compressed = await compressCanvasDataUrl(snap);
        await onSave(compressed);
        playVictory();
      }
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] bg-slate-950/90 flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="w-full max-w-5xl rounded-3xl bg-slate-900 border border-white/15 text-white shadow-2xl overflow-hidden flex flex-col max-h-[94vh]">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-4 py-3 bg-slate-950/90 border-b border-white/10">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🧍</span>
            <div>
              <h2 className="text-base sm:text-lg font-black tracking-tight">3D Character Studio</h2>
              <p className="text-[11px] text-slate-300 font-medium">3D Character Models &amp; Classroom Emotes</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={randomize}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/15 text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" /> Random
            </button>
            <button
              type="button"
              onClick={() => {
                playTap();
                onClose();
              }}
              className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-black flex items-center gap-1 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" /> Exit
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 p-4 overflow-y-auto">
          {/* 3D Preview Stage */}
          <div className="lg:col-span-6 flex flex-col gap-2">
            <div className="relative h-[320px] sm:h-[420px] rounded-2xl border border-cyan-400/30 overflow-hidden shadow-xl">
              <Character3DViewer ref={viewerRef} config={config} />
              <div className="pointer-events-none absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-slate-950/75 border border-white/15 text-[11px] font-bold text-cyan-300">
                Drag to rotate 360°
              </div>
              <div className="pointer-events-none absolute bottom-3 left-3 px-2.5 py-1 rounded-lg bg-slate-950/75 border border-white/15 text-[11px] font-bold text-amber-300">
                {EMOTE_LIST.find((e) => e.id === config.emote)?.emoji}{' '}
                {EMOTE_LIST.find((e) => e.id === config.emote)?.label}
              </div>
            </div>

            {/* Male / Female Toggle */}
            <div className="grid grid-cols-2 gap-2">
              {(['male', 'female'] as CharacterGender[]).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => {
                    playTap();
                    update('gender', g);
                  }}
                  className={`py-2.5 rounded-xl border-2 text-sm font-black flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                    config.gender === g
                      ? 'bg-gradient-to-r from-cyan-500 to-blue-600 border-cyan-200 text-white shadow-lg'
                      : 'bg-slate-800 border-white/15 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <User className="w-4 h-4" /> {g === 'male' ? '♂ Male 3D' : '♀ Female 3D'}
                </button>
              ))}
            </div>
          </div>

          {/* Right Customization Panel */}
          <div className="lg:col-span-6 flex flex-col gap-3">
            {/* Section Tabs */}
            <div className="grid grid-cols-4 gap-1.5">
              {([
                { id: 'style', label: 'Face & Hair', emoji: '💇' },
                { id: 'outfit', label: 'Outfit', emoji: '🧥' },
                { id: 'gear', label: 'Gear & Fit', emoji: '🪽' },
                { id: 'emotes', label: 'Emotes', emoji: '🕺' },
              ] as const).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    playTap();
                    setTab(t.id);
                  }}
                  className={`py-2 px-1 rounded-xl border text-[11px] font-black cursor-pointer transition-all ${
                    tab === t.id
                      ? 'bg-amber-400 text-slate-950 border-amber-200 shadow-lg'
                      : 'bg-slate-800 text-slate-200 border-white/10 hover:bg-slate-700'
                  }`}
                >
                  {t.emoji} {t.label}
                </button>
              ))}
            </div>

            <div className="flex-1 rounded-2xl bg-slate-950/60 border border-white/10 p-4 space-y-4 overflow-y-auto max-h-[330px]">
              {tab === 'style' && (
                <>
                  <ColorRow label="Skin Tone" colors={SKIN_TONES} value={config.skinHex} onChange={(c) => update('skinHex', c)} />
                  <div>
                    <p className="text-xs font-bold text-slate-300 mb-2">Hair Style</p>
                    <div className="grid grid-cols-3 gap-2">
                      {HAIR_OPTIONS.map((h) => (
                        <button
                          key={h.id}
                          type="button"
                          onClick={() => {
                            playTap();
                            update('hairStyle', h.id);
                          }}
                          className={`py-2 px-2 rounded-xl border text-xs font-bold cursor-pointer ${
                            config.hairStyle === h.id
                              ? 'bg-cyan-500 text-slate-950 border-cyan-200'
                              : 'bg-slate-800 border-white/10 text-slate-200'
                          }`}
                        >
                          {h.emoji} {h.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <ColorRow label="Hair Color" colors={HAIR_COLORS} value={config.hairHex} onChange={(c) => update('hairHex', c)} />
                  <ColorRow label="Eye Color" colors={EYE_COLORS} value={config.eyeHex} onChange={(c) => update('eyeHex', c)} />
                </>
              )}

              {tab === 'outfit' && (
                <>
                  <ColorRow label="Jacket / Top" colors={OUTFIT_COLORS} value={config.outfitHex} onChange={(c) => update('outfitHex', c)} />
                  <ColorRow label="Neon Accent & Trim" colors={ACCENT_COLORS} value={config.accentHex} onChange={(c) => update('accentHex', c)} />
                  <ColorRow label="Pants / Bottom" colors={PANTS_COLORS} value={config.pantsHex} onChange={(c) => update('pantsHex', c)} />
                  <ColorRow label="Sneakers / Boots" colors={SHOE_COLORS} value={config.shoeHex} onChange={(c) => update('shoeHex', c)} />
                </>
              )}

              {tab === 'gear' && (
                <>
                  <div>
                    <p className="text-xs font-bold text-slate-300 mb-2">Back & Head Gear</p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {GEAR_OPTIONS.map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => {
                            playTap();
                            update('gear', g.id);
                          }}
                          className={`py-2.5 px-2 rounded-xl border text-xs font-bold cursor-pointer ${
                            config.gear === g.id
                              ? 'bg-indigo-500 text-white border-indigo-200 shadow-lg'
                              : 'bg-slate-800 border-white/10 text-slate-200'
                          }`}
                        >
                          {g.emoji} {g.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-xs font-bold text-slate-300 mb-1.5">
                      <span>Athletic Build</span>
                      <span className="text-cyan-300">{Math.round(config.build * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.85}
                      max={1.18}
                      step={0.01}
                      value={config.build}
                      onChange={(e) => update('build', Number(e.target.value))}
                      className="w-full accent-cyan-400 cursor-pointer"
                    />
                  </div>
                </>
              )}

              {tab === 'emotes' && (
                <div>
                  <p className="text-xs font-semibold text-slate-300 mb-2">3D Character Emotes (tap to preview)</p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {EMOTE_LIST.map((em) => (
                      <button
                        key={em.id}
                        type="button"
                        onClick={() => update('emote', em.id)}
                        className={`py-2.5 px-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                          config.emote === em.id
                            ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 border-white shadow-lg scale-[1.03]'
                            : 'bg-slate-800 border-white/10 text-slate-200 hover:bg-slate-700'
                        }`}
                      >
                        <span className="text-base">{em.emoji}</span>
                        <span className="truncate">{em.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave()}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:brightness-110 disabled:opacity-60 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-xl cursor-pointer"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              <Sparkles className="w-4 h-4" /> Save 3D Character Portrait
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ColorRow({
  label,
  colors,
  value,
  onChange,
}: {
  label: string;
  colors: string[];
  value: string;
  onChange: (hex: string) => void;
}) {
  return (
    <div>
      <p className="text-xs font-bold text-slate-300 mb-2">{label}</p>
      <div className="flex flex-wrap gap-2">
        {colors.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => {
              playTap();
              onChange(c);
            }}
            className={`w-8 h-8 rounded-full border-2 transition-transform cursor-pointer ${
              value === c ? 'border-white scale-115 shadow-[0_0_12px_rgba(255,255,255,0.6)]' : 'border-white/20 hover:scale-105'
            }`}
            style={{ backgroundColor: c }}
            aria-label={c}
          />
        ))}
      </div>
    </div>
  );
}
