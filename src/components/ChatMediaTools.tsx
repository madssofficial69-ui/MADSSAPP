import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ExternalLink, Film, Link as LinkIcon, Search, Sparkles, Upload, X } from 'lucide-react';
import { MAX_PHOTO_DATA_URL_LENGTH } from '../lib/types';

export interface TenorGifDef {
  id: string;
  title: string;
  category: 'trending' | 'reactions' | 'study' | 'gaming' | 'animals';
  url: string;
  previewUrl: string;
  tag: string;
  emoji: string;
  bg: string;
  accent: string;
  caption: string;
  anim: 'bounce' | 'spin' | 'pulse' | 'shake' | 'float';
}

// Curated Tenor GIFs with matching built-in animated sticker fallbacks so nothing ever breaks or turns into the wrong card
export const TENOR_GIFS: TenorGifDef[] = [
  // Trending / Celebration
  {
    id: 'tenor-party-cat',
    title: 'Party Cat Dancing',
    category: 'trending',
    url: 'https://media.tenor.com/2l9kR1l54tYAAAAC/cat-dance.gif',
    previewUrl: 'https://media.tenor.com/2l9kR1l54tYAAAAC/cat-dance.gif',
    tag: 'DANCE',
    emoji: '🐱🎉',
    bg: 'from-pink-600 via-purple-600 to-cyan-500',
    accent: '#f472b6',
    caption: 'PARTY CAT!',
    anim: 'bounce',
  },
  {
    id: 'tenor-cheering',
    title: 'Crowd Cheering',
    category: 'trending',
    url: 'https://media.tenor.com/x8v1oNUOmg4AAAAC/rick-and-morty-cheering.gif',
    previewUrl: 'https://media.tenor.com/x8v1oNUOmg4AAAAC/rick-and-morty-cheering.gif',
    tag: 'CHEER',
    emoji: '🙌',
    bg: 'from-emerald-600 via-teal-500 to-cyan-500',
    accent: '#2dd4bf',
    caption: 'LETSS GOOO!',
    anim: 'bounce',
  },
  {
    id: 'tenor-fire-elmo',
    title: 'Elmo Rise in Fire',
    category: 'trending',
    url: 'https://media.tenor.com/bCqU1xL0dSAAAAAC/elmo-fire.gif',
    previewUrl: 'https://media.tenor.com/bCqU1xL0dSAAAAAC/elmo-fire.gif',
    tag: 'HYPE',
    emoji: '🔥',
    bg: 'from-orange-600 via-rose-600 to-amber-500',
    accent: '#fbbf24',
    caption: 'PURE HYPE!',
    anim: 'pulse',
  },
  {
    id: 'tenor-high-five',
    title: 'Epic High Five',
    category: 'trending',
    url: 'https://media.tenor.com/83pZ_B7WwT4AAAAC/high-five-cat.gif',
    previewUrl: 'https://media.tenor.com/83pZ_B7WwT4AAAAC/high-five-cat.gif',
    tag: 'TEAMWORK',
    emoji: '🙏',
    bg: 'from-sky-600 via-blue-600 to-indigo-600',
    accent: '#38bdf8',
    caption: 'HIGH FIVE!',
    anim: 'bounce',
  },

  // Reactions
  {
    id: 'tenor-mind-blown',
    title: 'Mind Blown Galaxy',
    category: 'reactions',
    url: 'https://media.tenor.com/D4sV9Jj-mXUAAAAC/mind-blown-explosion.gif',
    previewUrl: 'https://media.tenor.com/D4sV9Jj-mXUAAAAC/mind-blown-explosion.gif',
    tag: 'SHOCK',
    emoji: '🤯',
    bg: 'from-slate-900 via-indigo-900 to-rose-700',
    accent: '#f43f5e',
    caption: 'MIND BLOWN!',
    anim: 'shake',
  },
  {
    id: 'tenor-laughing-leonardo',
    title: 'Leo Laughing Django',
    category: 'reactions',
    url: 'https://media.tenor.com/y8Uom6vQhfsAAAAC/leonardo-dicaprio-laughing.gif',
    previewUrl: 'https://media.tenor.com/y8Uom6vQhfsAAAAC/leonardo-dicaprio-laughing.gif',
    tag: 'LOL',
    emoji: '🤣',
    bg: 'from-amber-500 via-orange-500 to-rose-500',
    accent: '#fde047',
    caption: 'HAHAHA LOL!',
    anim: 'shake',
  },
  {
    id: 'tenor-facepalm',
    title: 'Picard Facepalm',
    category: 'reactions',
    url: 'https://media.tenor.com/0F95Q4bWlXIAAAAC/facepalm-star-trek.gif',
    previewUrl: 'https://media.tenor.com/0F95Q4bWlXIAAAAC/facepalm-star-trek.gif',
    tag: 'BRUH',
    emoji: '🤦',
    bg: 'from-slate-800 via-slate-700 to-indigo-800',
    accent: '#94a3b8',
    caption: 'BRUH MOMENT',
    anim: 'pulse',
  },
  {
    id: 'tenor-popcorn',
    title: 'Eating Popcorn Drama',
    category: 'reactions',
    url: 'https://media.tenor.com/o1bZ98Vb-vIAAAAC/popcorn-eating.gif',
    previewUrl: 'https://media.tenor.com/o1bZ98Vb-vIAAAAC/popcorn-eating.gif',
    tag: 'DRAMA',
    emoji: '🍿',
    bg: 'from-rose-700 via-red-600 to-amber-500',
    accent: '#fcd34d',
    caption: 'THIS IS GOOD',
    anim: 'float',
  },
  {
    id: 'tenor-nod-yes',
    title: 'Jeremiah Johnson Nod',
    category: 'reactions',
    url: 'https://media.tenor.com/bQ9U-b48BvwAAAAC/nod-yes.gif',
    previewUrl: 'https://media.tenor.com/bQ9U-b48BvwAAAAC/nod-yes.gif',
    tag: 'RESPECT',
    emoji: '🫡',
    bg: 'from-emerald-800 via-teal-700 to-cyan-600',
    accent: '#5eead4',
    caption: 'BIG RESPECT',
    anim: 'pulse',
  },

  // Study & Lab
  {
    id: 'tenor-typing-fast',
    title: 'Hacker Typing Fast',
    category: 'study',
    url: 'https://media.tenor.com/0YQf270oBv0AAAAC/typing-fast.gif',
    previewUrl: 'https://media.tenor.com/0YQf270oBv0AAAAC/typing-fast.gif',
    tag: 'STUDY',
    emoji: '💻',
    bg: 'from-slate-950 via-emerald-900 to-cyan-700',
    accent: '#34d399',
    caption: 'LOCKED IN!',
    anim: 'shake',
  },
  {
    id: 'tenor-math-lady',
    title: 'Math Lady Calculations',
    category: 'study',
    url: 'https://media.tenor.com/h5TqL05sQ1EAAAAC/math-calculating.gif',
    previewUrl: 'https://media.tenor.com/h5TqL05sQ1EAAAAC/math-calculating.gif',
    tag: 'GENIUS',
    emoji: '🧮',
    bg: 'from-indigo-800 via-blue-700 to-cyan-600',
    accent: '#93c5fd',
    caption: 'CALCULATING…',
    anim: 'float',
  },
  {
    id: 'tenor-brain-expanding',
    title: 'Galaxy Brain Expand',
    category: 'study',
    url: 'https://media.tenor.com/Qk9zR-1J8qMAAAAC/galaxy-brain.gif',
    previewUrl: 'https://media.tenor.com/Qk9zR-1J8qMAAAAC/galaxy-brain.gif',
    tag: '2000 IQ',
    emoji: '🧠',
    bg: 'from-violet-700 via-fuchsia-600 to-indigo-600',
    accent: '#e879f9',
    caption: 'GALAXY BRAIN',
    anim: 'pulse',
  },
  {
    id: 'tenor-science-chem',
    title: 'Lab Chemistry Reaction',
    category: 'study',
    url: 'https://media.tenor.com/39xI3TjG3yIAAAAC/science-experiment.gif',
    previewUrl: 'https://media.tenor.com/39xI3TjG3yIAAAAC/science-experiment.gif',
    tag: 'LAB',
    emoji: '🧪',
    bg: 'from-cyan-700 via-blue-700 to-indigo-800',
    accent: '#22d3ee',
    caption: 'SCIENCE TIME!',
    anim: 'spin',
  },

  // Gaming
  {
    id: 'tenor-gg-ez',
    title: 'Victory Dance GG',
    category: 'gaming',
    url: 'https://media.tenor.com/lEaL5P8o83MAAAAC/victory-dance.gif',
    previewUrl: 'https://media.tenor.com/lEaL5P8o83MAAAAC/victory-dance.gif',
    tag: 'GG WP',
    emoji: '🏆',
    bg: 'from-emerald-600 via-teal-500 to-sky-500',
    accent: '#6ee7b7',
    caption: 'VICTORY GG!',
    anim: 'bounce',
  },
  {
    id: 'tenor-rage-quit',
    title: 'Keyboard Smash Rage',
    category: 'gaming',
    url: 'https://media.tenor.com/w9cWzP16QZ8AAAAC/rage-keyboard.gif',
    previewUrl: 'https://media.tenor.com/w9cWzP16QZ8AAAAC/rage-keyboard.gif',
    tag: 'RAGE',
    emoji: '🎮💢',
    bg: 'from-red-900 via-rose-700 to-orange-600',
    accent: '#fb7185',
    caption: 'NOOOO!!',
    anim: 'shake',
  },
  {
    id: 'tenor-shades-deal',
    title: 'Deal With It Shades',
    category: 'gaming',
    url: 'https://media.tenor.com/vH_4e4PjCxsAAAAC/deal-with-it.gif',
    previewUrl: 'https://media.tenor.com/vH_4e4PjCxsAAAAC/deal-with-it.gif',
    tag: 'PRO',
    emoji: '😎',
    bg: 'from-slate-900 via-cyan-900 to-teal-600',
    accent: '#2dd4bf',
    caption: 'DEAL WITH IT',
    anim: 'pulse',
  },

  // Animals
  {
    id: 'tenor-cat-vibing',
    title: 'Cat Vibing Bobbing Head',
    category: 'animals',
    url: 'https://media.tenor.com/7gK5Yh4Zq9MAAAAC/cat-vibing.gif',
    previewUrl: 'https://media.tenor.com/7gK5Yh4Zq9MAAAAC/cat-vibing.gif',
    tag: 'VIBE',
    emoji: '😼',
    bg: 'from-fuchsia-700 via-purple-600 to-indigo-700',
    accent: '#e879f9',
    caption: 'CAT VIBES',
    anim: 'bounce',
  },
  {
    id: 'tenor-dog-smile',
    title: 'Golden Retriever Smile',
    category: 'animals',
    url: 'https://media.tenor.com/M6LgO3eRzH4AAAAC/dog-smile.gif',
    previewUrl: 'https://media.tenor.com/M6LgO3eRzH4AAAAC/dog-smile.gif',
    tag: 'HAPPY',
    emoji: '🐶',
    bg: 'from-amber-500 via-yellow-500 to-orange-500',
    accent: '#fef08a',
    caption: 'GOOD VIBES!',
    anim: 'float',
  },
  {
    id: 'tenor-otter-heart',
    title: 'Cute Otter Floating',
    category: 'animals',
    url: 'https://media.tenor.com/Y0q8qM4xQzAAAAAC/otter-cute.gif',
    previewUrl: 'https://media.tenor.com/Y0q8qM4xQzAAAAAC/otter-cute.gif',
    tag: 'WHOLESOME',
    emoji: '🦦❤️',
    bg: 'from-pink-600 via-rose-500 to-sky-500',
    accent: '#fda4af',
    caption: 'SO WHOLESOME',
    anim: 'float',
  },
];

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
  { id: 'gif-wave', label: 'HEY FRIEND', tag: 'HELLO', bg: 'from-sky-500 via-blue-500 to-indigo-500', accent: '#bae6fd', emoji: '👋', caption: 'HEY THERE!', anim: 'bounce' },
  { id: 'gif-heart', label: 'LOVE IT', tag: 'LOVE', bg: 'from-rose-500 via-pink-500 to-fuchsia-500', accent: '#fbcfe8', emoji: '❤️', caption: 'SO GOOD!', anim: 'pulse' },
  { id: 'gif-study', label: 'STUDY MODE', tag: 'FOCUS', bg: 'from-indigo-800 via-blue-700 to-cyan-600', accent: '#7dd3fc', emoji: '📚', caption: 'STUDYING!', anim: 'float' },
  { id: 'gif-sleep', label: 'BRB NAP', tag: 'TIRED', bg: 'from-slate-800 via-indigo-900 to-slate-900', accent: '#c4b5fd', emoji: '😴', caption: 'SO SLEEPY', anim: 'float' },
];

export function parseTenorUrl(rawInput: string): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;
  // Direct gif or media url
  if (/^https?:\/\/media\.tenor\.com\/.+\.gif/i.test(trimmed)) {
    return trimmed;
  }
  // Standard tenor.com/view url
  if (/^https?:\/\/(www\.)?tenor\.com\/view\/.+/i.test(trimmed)) {
    return trimmed;
  }
  // Generic image/gif url
  if (/^https?:\/\/.+\.gif(\?.*)?$/i.test(trimmed)) {
    return trimmed;
  }
  return null;
}

export function AnimatedGifSticker({
  gifId,
  gifUrl,
  caption,
  compact = false,
}: {
  gifId: string;
  gifUrl?: string;
  caption?: string;
  compact?: boolean;
}) {
  const [imgError, setImgError] = useState(false);
  const tenorItem = TENOR_GIFS.find((g) => g.id === gifId);
  const directUrl =
    gifUrl ||
    (gifId.startsWith('http') ? gifId : null) ||
    tenorItem?.url;

  if (directUrl && !imgError) {
    return (
      <div
        className={`relative overflow-hidden rounded-2xl bg-slate-950 border border-slate-700/80 shadow-md ${
          compact ? 'w-full h-24' : 'max-w-xs sm:max-w-sm rounded-2xl'
        }`}
      >
        <img
          src={directUrl}
          alt={caption || tenorItem?.title || 'Tenor GIF'}
          onError={() => setImgError(true)}
          className={`w-full object-cover ${compact ? 'h-full' : 'max-h-60 rounded-xl'}`}
          loading="lazy"
        />
        <a
          href="https://tenor.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="absolute bottom-1 right-1.5 px-1.5 py-0.5 rounded bg-black/75 text-[9px] font-extrabold uppercase tracking-widest text-cyan-300 hover:text-white inline-flex items-center gap-1 backdrop-blur-xs"
        >
          <span>TENOR</span>
        </a>
      </div>
    );
  }

  const safeCaption = caption && !/^https?:\/\//i.test(caption.trim()) ? caption.trim() : undefined;
  const def =
    GIF_STICKERS.find((g) => g.id === gifId) ??
    (tenorItem
      ? {
          id: tenorItem.id,
          label: tenorItem.title,
          tag: tenorItem.tag,
          bg: tenorItem.bg,
          accent: tenorItem.accent,
          emoji: tenorItem.emoji,
          caption: tenorItem.caption,
          anim: tenorItem.anim,
        }
      : {
          id: 'gif-custom',
          label: safeCaption || 'GIF',
          tag: 'GIF',
          bg: 'from-cyan-700 via-blue-700 to-indigo-800',
          accent: '#38bdf8',
          emoji: '🎞️',
          caption: safeCaption || 'SHARED GIF',
          anim: 'pulse' as const,
        });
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
        {safeCaption || def.caption}
      </span>
    </div>
  );
}

export function TenorGifPicker({
  onSelectGif,
  onClose,
}: {
  onSelectGif: (gifId: string, label: string, gifUrl?: string) => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<'tenor' | 'stickers' | 'link'>('stickers');
  const [category, setCategory] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [pasteUrl, setPasteUrl] = useState('');
  const [pasteError, setPasteError] = useState('');

  const filteredTenor = useMemo(() => {
    let list = TENOR_GIFS;
    if (category !== 'all') {
      list = list.filter((g) => g.category === category);
    }
    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (g) =>
          g.title.toLowerCase().includes(q) ||
          g.tag.toLowerCase().includes(q) ||
          g.category.toLowerCase().includes(q)
      );
    }
    return list;
  }, [category, search]);

  const handlePasteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPasteError('');
    const parsed = parseTenorUrl(pasteUrl);
    if (!parsed) {
      setPasteError('Please enter a valid Tenor GIF URL or direct .gif link from tenor.com');
      return;
    }
    onSelectGif('tenor-custom', 'Custom Tenor GIF', parsed);
  };

  return (
    <div className="w-full sm:w-96 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-3.5 space-y-3">
      {/* Header with Tenor attribution */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
        <div className="flex items-center gap-2">
          <Film className="h-4 w-4 text-cyan-500" />
          <span className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
            Tenor GIFs
          </span>
          <a
            href="https://tenor.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[10px] font-bold text-cyan-600 dark:text-cyan-400 hover:underline inline-flex items-center gap-0.5"
          >
            tenor.com <ExternalLink className="h-2.5 w-2.5" />
          </a>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close GIF Picker"
          className="h-7 w-7 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-400 hover:text-slate-600"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Tabs: Tenor Browse, Paste Tenor Link, Classic Stickers */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80">
        <button
          type="button"
          onClick={() => setTab('tenor')}
          className={`flex-1 py-1 px-2 rounded-lg text-xs font-bold transition-colors ${
            tab === 'tenor'
              ? 'bg-white dark:bg-slate-900 text-cyan-600 dark:text-cyan-400 shadow-sm'
              : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          Tenor GIFs
        </button>
        <button
          type="button"
          onClick={() => setTab('link')}
          className={`flex-1 py-1 px-2 rounded-lg text-xs font-bold transition-colors ${
            tab === 'link'
              ? 'bg-white dark:bg-slate-900 text-cyan-600 dark:text-cyan-400 shadow-sm'
              : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          Paste Link
        </button>
        <button
          type="button"
          onClick={() => setTab('stickers')}
          className={`flex-1 py-1 px-2 rounded-lg text-xs font-bold transition-colors ${
            tab === 'stickers'
              ? 'bg-white dark:bg-slate-900 text-cyan-600 dark:text-cyan-400 shadow-sm'
              : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          Stickers
        </button>
      </div>

      {tab === 'tenor' && (
        <>
          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Tenor GIFs (cat, dance, gg, study)…"
              className="w-full h-8 pl-8 pr-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs focus:outline-none focus:ring-1 focus:ring-cyan-500"
            />
          </div>

          {/* Categories */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1 text-[11px] font-semibold">
            {[
              { id: 'all', label: 'All' },
              { id: 'trending', label: '🔥 Hype' },
              { id: 'reactions', label: '🤣 Reacts' },
              { id: 'study', label: '📚 Study' },
              { id: 'gaming', label: '🎮 Gaming' },
              { id: 'animals', label: '🐱 Animals' },
            ].map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.id)}
                className={`px-2 py-0.5 rounded-md whitespace-nowrap transition-colors ${
                  category === c.id
                    ? 'bg-cyan-500 text-slate-950 font-bold'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          {/* Real Animated Tenor GIF Grid */}
          <div className="grid grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-0.5">
            {filteredTenor.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => onSelectGif(g.id, g.title, g.url)}
                className="group relative overflow-hidden rounded-xl bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-cyan-400 transition-all text-left"
              >
                <AnimatedGifSticker gifId={g.id} gifUrl={g.previewUrl} caption={g.caption} compact />
              </button>
            ))}
            {filteredTenor.length === 0 && (
              <div className="col-span-2 py-8 text-center text-xs text-slate-400">
                No matching Tenor GIFs found. Try &ldquo;dance&rdquo;, &ldquo;gg&rdquo;, or switch to Paste Link!
              </div>
            )}
          </div>
        </>
      )}

      {tab === 'link' && (
        <form onSubmit={handlePasteSubmit} className="space-y-3 py-1">
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Copy any GIF link from <strong className="text-cyan-500">tenor.com</strong> (e.g. <code>https://tenor.com/view/...</code> or direct <code>.gif</code> URL) and paste it here:
          </p>
          <div className="relative">
            <LinkIcon className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="url"
              value={pasteUrl}
              onChange={(e) => {
                setPasteUrl(e.target.value);
                setPasteError('');
              }}
              placeholder="https://tenor.com/view/..."
              className="w-full h-9 pl-8 pr-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs focus:outline-none focus:ring-1 focus:ring-cyan-500"
            />
          </div>
          {pasteError && <p className="text-[11px] text-rose-500 font-semibold">{pasteError}</p>}
          {parseTenorUrl(pasteUrl) && (
            <div className="rounded-xl overflow-hidden border border-cyan-500/50 bg-black/60 max-h-36 flex items-center justify-center p-1">
              <img src={parseTenorUrl(pasteUrl) || ''} alt="Tenor Preview" className="max-h-32 object-contain" />
            </div>
          )}
          <button
            type="submit"
            className="w-full h-9 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <Check className="h-4 w-4" /> Send Tenor GIF
          </button>
        </form>
      )}

      {tab === 'stickers' && (
        <div className="grid grid-cols-3 gap-2 max-h-60 overflow-y-auto pr-0.5">
          {GIF_STICKERS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onSelectGif(s.id, s.label)}
              className="hover:scale-[1.03] active:scale-95 transition-transform"
            >
              <AnimatedGifSticker gifId={s.id} compact />
            </button>
          ))}
        </div>
      )}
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
