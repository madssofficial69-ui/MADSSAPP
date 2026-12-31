import React, { useEffect, useRef, useState } from 'react';
import { Upload, X } from 'lucide-react';
import { MAX_PHOTO_DATA_URL_LENGTH } from '../lib/types';

export interface GifStickerDef {
  id: string;
  label: string;
  tag: string;
  bg: string;
  accent: string;
  emoji: string;
  caption: string;
  anim: 'bounce' | 'spin' | 'pulse' | 'shake' | 'float';
}

export const GIF_STICKERS: GifStickerDef[] = [
  { id: 'gif-gg', label: 'GG EZ', tag: 'WIN', bg: 'from-emerald-600 via-teal-500 to-cyan-500', accent: '#22d3ee', emoji: '🏆', caption: 'GG WP!', anim: 'bounce' },
  { id: 'gif-fire', label: 'ON FIRE', tag: 'HYPE', bg: 'from-orange-600 via-rose-500 to-amber-500', accent: '#fbbf24', emoji: '🔥', caption: 'THAT WAS LIT!', anim: 'pulse' },
  { id: 'gif-brain', label: 'BIG BRAIN', tag: 'GENIUS', bg: 'from-violet-700 via-fuchsia-600 to-indigo-600', accent: '#e879f9', emoji: '🧠', caption: '2000 IQ MOVE', anim: 'float' },
  { id: 'gif-bruh', label: 'NO WAY', tag: 'SHOCK', bg: 'from-slate-900 via-indigo-900 to-rose-700', accent: '#f43f5e', emoji: '🤯', caption: 'WAIT WHAT?!', anim: 'shake' },
  { id: 'gif-party', label: 'PARTY', tag: 'VIBE', bg: 'from-pink-600 via-purple-600 to-cyan-500', accent: '#f472b6', emoji: '🎉', caption: 'LETSS GOOO!', anim: 'bounce' },
  { id: 'gif-lol', label: 'DYING LOL', tag: 'FUNNY', bg: 'from-amber-500 via-orange-500 to-rose-500', accent: '#fde047', emoji: '🤣', caption: 'HAHAHA STOP', anim: 'shake' },
  { id: 'gif-rocket', label: 'TO THE MOON', tag: 'BOOST', bg: 'from-slate-950 via-blue-800 to-cyan-500', accent: '#38bdf8', emoji: '🚀', caption: 'BLAST OFF!', anim: 'float' },
  { id: 'gif-cool', label: 'TOO COOL', tag: 'DRIP', bg: 'from-slate-900 via-emerald-800 to-teal-500', accent: '#34d399', emoji: '😎', caption: 'ICE COLD', anim: 'pulse' },
  { id: 'gif-dragon', label: 'APEX ROAR', tag: 'BEAST', bg: 'from-red-800 via-rose-600 to-amber-500', accent: '#fb923c', emoji: '🐉', caption: 'UNSTOPPABLE', anim: 'bounce' },
  { id: 'gif-lab', label: 'MADSSLAB', tag: 'SCIENCE', bg: 'from-cyan-700 via-blue-700 to-indigo-800', accent: '#22d3ee', emoji: '🧪', caption: 'EUREKA!!', anim: 'spin' },
  { id: 'gif-crown', label: 'ROYALTY', tag: 'KING', bg: 'from-amber-600 via-yellow-500 to-orange-600', accent: '#fef08a', emoji: '👑', caption: 'TOP TIER', anim: 'float' },
  { id: 'gif-clap', label: 'RESPECT', tag: 'CLAP', bg: 'from-indigo-700 via-sky-600 to-teal-500', accent: '#60a5fa', emoji: '👏', caption: 'PURE RESPECT', anim: 'pulse' },
];

export function AnimatedGifSticker({ gifId, compact = false }: { gifId: string; compact?: boolean }) {
  const def = GIF_STICKERS.find((g) => g.id === gifId) ?? GIF_STICKERS[0];
  const animClass =
    def.anim === 'bounce'
      ? 'animate-bounce'
      : def.anim === 'spin'
        ? 'animate-[spin_6s_linear_infinite]'
        : def.anim === 'pulse'
          ? 'animate-pulse'
          : def.anim === 'shake'
            ? 'animate-[wiggle_0.7s_ease-in-out_infinite]'
            : 'animate-[bounce_2.2s_ease-in-out_infinite]';

  return (
    <div
      className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${def.bg} border border-white/25 shadow-lg select-none ${
        compact ? 'w-full h-24 p-2' : 'w-44 sm:w-52 h-32 p-3'
      } flex flex-col items-center justify-center text-center`}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-35"
        style={{
          backgroundImage: `radial-gradient(circle at 20% 20%, ${def.accent}, transparent 55%), radial-gradient(circle at 80% 80%, #ffffff, transparent 55%)`,
        }}
      />
      <span className="relative z-10 text-[9px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded bg-black/45 text-white border border-white/20 mb-1">
        GIF · {def.tag}
      </span>
      <span className={`relative z-10 ${compact ? 'text-2xl' : 'text-4xl'} leading-none ${animClass}`}>
        {def.emoji}
      </span>
      <span
        className={`relative z-10 mt-1 font-display font-black uppercase tracking-wider text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] ${
          compact ? 'text-[10px]' : 'text-xs'
        }`}
      >
        {def.caption}
      </span>
    </div>
  );
}

interface MemeTemplate {
  id: string;
  label: string;
  bgA: string;
  bgB: string;
  emoji: string;
  defaultTop: string;
  defaultBottom: string;
}

const MEME_TEMPLATES: MemeTemplate[] = [
  { id: 'brain', label: 'Galaxy Brain', bgA: '#1e1b4b', bgB: '#7c3aed', emoji: '🧠⚡', defaultTop: 'WHEN YOU SOLVE', defaultBottom: 'IN 2 SECONDS' },
  { id: 'fire', label: 'This Is Fine', bgA: '#7f1d1d', bgB: '#ea580c', emoji: '🔥😎☕', defaultTop: 'HOMEWORK DUE NOW', defaultBottom: 'THIS IS FINE' },
  { id: 'shock', label: 'Plot Twist', bgA: '#0f172a', bgB: '#be123c', emoji: '🤯💥', defaultTop: 'ME IN THE LAB', defaultBottom: 'IT ACTUALLY WORKED' },
  { id: 'king', label: 'Sigma Apex', bgA: '#022c22', bgB: '#0891b2', emoji: '🐺👑', defaultTop: 'WHOLE SQUAD', defaultBottom: 'LOCKED IN' },
  { id: 'lol', label: 'Pure Comedy', bgA: '#78350f', bgB: '#db2777', emoji: '🤣💀', defaultTop: 'TEACHER: POP QUIZ', defaultBottom: 'ME BLINKING' },
];

export function MemeMakerModal({
  onClose,
  onAttachMeme,
}: {
  onClose: () => void;
  onAttachMeme: (dataUrl: string, topText: string, bottomText: string) => void;
}) {
  const [tplId, setTplId] = useState(MEME_TEMPLATES[0].id);
  const [topText, setTopText] = useState(MEME_TEMPLATES[0].defaultTop);
  const [bottomText, setBottomText] = useState(MEME_TEMPLATES[0].defaultBottom);
  const [customImgUrl, setCustomImgUrl] = useState<string>('');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const tpl = MEME_TEMPLATES.find((t) => t.id === tplId) ?? MEME_TEMPLATES[0];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = 520;
    const h = 380;
    canvas.width = w;
    canvas.height = h;

    const drawCaptions = () => {
      ctx.textAlign = 'center';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 7;
      ctx.strokeStyle = '#020617';
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 32px Impact, Arial Black, sans-serif';

      const top = topText.trim().toUpperCase().slice(0, 42);
      const bot = bottomText.trim().toUpperCase().slice(0, 42);
      if (top) {
        ctx.strokeText(top, w / 2, 50, w - 32);
        ctx.fillText(top, w / 2, 50, w - 32);
      }
      if (bot) {
        ctx.strokeText(bot, w / 2, h - 26, w - 32);
        ctx.fillText(bot, w / 2, h - 26, w - 32);
      }
    };

    if (customImgUrl) {
      const img = new Image();
      img.onload = () => {
        ctx.fillStyle = '#020617';
        ctx.fillRect(0, 0, w, h);
        const scale = Math.max(w / img.width, h / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
        drawCaptions();
      };
      img.src = customImgUrl;
      return;
    }

    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, tpl.bgA);
    grad.addColorStop(1, tpl.bgB);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle grid lines
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    ctx.textAlign = 'center';
    ctx.font = '76px sans-serif';
    ctx.fillText(tpl.emoji, w / 2, h / 2 + 24);
    drawCaptions();
  }, [tpl, topText, bottomText, customImgUrl]);

  const handlePickPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCustomImgUrl(String(reader.result || ''));
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleConfirm = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let q = 0.84;
    let dataUrl = canvas.toDataURL('image/jpeg', q);
    while (dataUrl.length > MAX_PHOTO_DATA_URL_LENGTH && q > 0.35) {
      q -= 0.12;
      dataUrl = canvas.toDataURL('image/jpeg', q);
    }
    onAttachMeme(dataUrl, topText.trim().slice(0, 42), bottomText.trim().slice(0, 42));
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl madss-obsidian-board p-5 space-y-3.5 max-h-[92vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display text-base font-extrabold text-white">Meme Studio</h3>
            <p className="text-[11px] text-slate-300">Pick a vibe or upload an image + bold captions.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Meme Studio"
            className="h-8 w-8 rounded-xl bg-slate-800 text-white flex items-center justify-center"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <canvas
          ref={canvasRef}
          className="w-full rounded-2xl border border-cyan-500/40 bg-slate-950 shadow-lg"
        />

        <div className="flex flex-wrap gap-1.5">
          {MEME_TEMPLATES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setCustomImgUrl('');
                setTplId(t.id);
                setTopText(t.defaultTop);
                setBottomText(t.defaultBottom);
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                !customImgUrl && tplId === t.id
                  ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                  : 'bg-slate-900 text-slate-200 border-slate-700'
              }`}
            >
              {t.label}
            </button>
          ))}
          <input ref={fileRef} type="file" accept="image/*" onChange={handlePickPhoto} className="hidden" />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="px-2.5 py-1 rounded-lg text-[11px] font-bold border border-fuchsia-400/60 bg-fuchsia-500/20 text-fuchsia-200 inline-flex items-center gap-1"
          >
            <Upload className="h-3 w-3" /> Own Pic
          </button>
        </div>

        <div className="space-y-2">
          <input
            type="text"
            maxLength={42}
            value={topText}
            onChange={(e) => setTopText(e.target.value)}
            placeholder="TOP TEXT"
            className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs font-bold uppercase text-white placeholder:text-slate-500"
          />
          <input
            type="text"
            maxLength={42}
            value={bottomText}
            onChange={(e) => setBottomText(e.target.value)}
            placeholder="BOTTOM TEXT"
            className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs font-bold uppercase text-white placeholder:text-slate-500"
          />
        </div>

        <button
          type="button"
          onClick={handleConfirm}
          className="w-full h-11 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-extrabold uppercase tracking-wider"
        >
          Attach Meme to Chat
        </button>
      </div>
    </div>
  );
}
