import React, { useMemo, useRef, useState } from 'react';
import {
  Droplets,
  Flame,
  Lock,
  Shield,
  Skull,
  Sparkles,
  Star,
  Zap,
  Cpu,
} from 'lucide-react';
import { CARD_RARITY_META, type SpecialCard } from '../lib/cards';
import beastInfernoImg from '../assets/images/beast_inferno_rex_1798628050467.jpg';
import beastAbyssImg from '../assets/images/beast_abyss_leviathan_1798628049548.jpg';
import beastCyberImg from '../assets/images/beast_cyber_cerberus_1798628051181.jpg';
import beastVenomImg from '../assets/images/beast_venom_serpent_1798628052842.jpg';
import beastStormImg from '../assets/images/beast_storm_gryphon_1798628052075.jpg';
import beastVoidImg from '../assets/images/beast_void_dragon_1798628052704.jpg';
import beastChronoPhoenixImg from '../assets/images/beast_chrono_phoenix_1798816886431.jpg';
import beastQuantumKitsuneImg from '../assets/images/beast_quantum_kitsune_1798816886481.jpg';
import beastObsidianTitanImg from '../assets/images/beast_obsidian_titan_1798816886280.jpg';
import beastCryoValkyrieImg from '../assets/images/beast_cryo_valkyrie_1798816887441.jpg';
import beastMechaKrakendreadImg from '../assets/images/beast_mecha_krakendread_1798816885903.jpg';
import beastAstralOmegaImg from '../assets/images/beast_astral_omega_1798816888305.jpg';

const ELEMENT_ART: Record<SpecialCard['element'], string> = {
  Inferno: beastInfernoImg,
  Abyss: beastAbyssImg,
  Cyber: beastCyberImg,
  Venom: beastVenomImg,
  Storm: beastStormImg,
  Void: beastVoidImg,
};

const ELEMENT_THEME: Record<
  SpecialCard['element'],
  {
    bgGrad: string;
    plateBg: string;
    accentText: string;
    pipBg: string;
    ring: string;
    weakness: string;
    resistance: string;
  }
> = {
  Inferno: {
    bgGrad: 'from-red-950 via-[#1a0505] to-amber-950',
    plateBg: 'bg-gradient-to-br from-red-900/60 to-amber-950/80',
    accentText: 'text-orange-300',
    pipBg: 'bg-gradient-to-br from-orange-400 to-red-600',
    ring: 'border-orange-500/70',
    weakness: 'ABYSS',
    resistance: 'VENOM',
  },
  Abyss: {
    bgGrad: 'from-sky-950 via-[#040d1d] to-cyan-950',
    plateBg: 'bg-gradient-to-br from-sky-900/60 to-slate-950/85',
    accentText: 'text-cyan-300',
    pipBg: 'bg-gradient-to-br from-cyan-300 to-blue-600',
    ring: 'border-cyan-400/75',
    weakness: 'STORM',
    resistance: 'INFERNO',
  },
  Cyber: {
    bgGrad: 'from-slate-900 via-[#070f21] to-rose-950',
    plateBg: 'bg-gradient-to-br from-slate-800/75 to-rose-950/70',
    accentText: 'text-sky-300',
    pipBg: 'bg-gradient-to-br from-cyan-400 to-rose-500',
    ring: 'border-sky-400/75',
    weakness: 'VOID',
    resistance: 'STORM',
  },
  Venom: {
    bgGrad: 'from-emerald-950 via-[#03140b] to-lime-950',
    plateBg: 'bg-gradient-to-br from-emerald-900/65 to-slate-950/85',
    accentText: 'text-lime-300',
    pipBg: 'bg-gradient-to-br from-lime-300 to-emerald-600',
    ring: 'border-lime-400/70',
    weakness: 'INFERNO',
    resistance: 'ABYSS',
  },
  Storm: {
    bgGrad: 'from-indigo-950 via-[#07091e] to-amber-950',
    plateBg: 'bg-gradient-to-br from-indigo-900/65 to-slate-950/85',
    accentText: 'text-amber-300',
    pipBg: 'bg-gradient-to-br from-yellow-300 to-indigo-600',
    ring: 'border-amber-400/75',
    weakness: 'CYBER',
    resistance: 'ABYSS',
  },
  Void: {
    bgGrad: 'from-fuchsia-950 via-[#090218] to-violet-950',
    plateBg: 'bg-gradient-to-br from-purple-900/65 to-slate-950/85',
    accentText: 'text-fuchsia-300',
    pipBg: 'bg-gradient-to-br from-fuchsia-400 to-violet-700',
    ring: 'border-fuchsia-400/80',
    weakness: 'STORM',
    resistance: 'CYBER',
  },
};

function ElementIcon({ element, className }: { element: SpecialCard['element']; className?: string }) {
  switch (element) {
    case 'Inferno':
      return <Flame className={className} />;
    case 'Abyss':
      return <Droplets className={className} />;
    case 'Cyber':
      return <Cpu className={className} />;
    case 'Venom':
      return <Skull className={className} />;
    case 'Storm':
      return <Zap className={className} />;
    case 'Void':
    default:
      return <Sparkles className={className} />;
  }
}

function hashCardId(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) {
    h = (h * 31 + id.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

function pickBeastArtwork(card: SpecialCard): string {
  if (card.id.includes('phoenix') || card.id.includes('sun') || card.id.includes('solar')) {
    return beastChronoPhoenixImg;
  }
  if (card.id.includes('kitsune') || card.id.includes('nine') || card.id.includes('quantum')) {
    return beastQuantumKitsuneImg;
  }
  if (card.id.includes('obsidian') || card.id.includes('titan') || card.id.includes('behemoth')) {
    return beastObsidianTitanImg;
  }
  if (card.id.includes('cryo') || card.id.includes('valkyrie') || card.id.includes('frost') || card.id.includes('glacier')) {
    return beastCryoValkyrieImg;
  }
  if (card.id.includes('krakendread') || card.id.includes('mecha') || card.id.includes('dread')) {
    return beastMechaKrakendreadImg;
  }
  if (card.id.includes('astral') || card.id.includes('omega') || card.id.includes('bahamut') || card.id.includes('singularity')) {
    return beastAstralOmegaImg;
  }
  if (card.id.includes('cerberus') || card.id.includes('hound') || card.id.includes('wolf')) {
    return beastCyberImg;
  }
  if (card.id.includes('rex') || card.id.includes('tiger') || card.id.includes('drake') || card.id.includes('wyvern')) {
    return beastInfernoImg;
  }
  if (card.id.includes('kraken') || card.id.includes('orca') || card.id.includes('leviathan') || card.id.includes('shark')) {
    return beastAbyssImg;
  }
  if (card.id.includes('viper') || card.id.includes('basilisk') || card.id.includes('ouroboros') || card.id.includes('hydra') || card.id.includes('scorpion')) {
    return beastVenomImg;
  }
  if (card.id.includes('gryphon') || card.id.includes('roc') || card.id.includes('falcon') || card.id.includes('owl')) {
    return beastStormImg;
  }
  if (card.id.includes('chimera') || card.id.includes('void') || card.id.includes('panther')) {
    return beastVoidImg;
  }
  return ELEMENT_ART[card.element] ?? beastInfernoImg;
}

const SECONDARY_MOVE_BY_ELEMENT: Record<SpecialCard['element'], string> = {
  Inferno: 'Magma Rupture',
  Abyss: 'Trench Crush',
  Cyber: 'Railgun Lock',
  Venom: 'Acid Fang',
  Storm: 'Volt Tempest',
  Void: 'Rift Collapse',
};

const STAGE_LABEL: Record<SpecialCard['rarity'], string> = {
  common: 'BASIC',
  uncommon: 'STAGE 1',
  rare: 'STAGE 2',
  'ultra-rare': 'APEX EX',
  'hyper-special': 'HYPER GX',
  legendary: 'OMEGA VMAX',
};

const STAR_COUNT: Record<SpecialCard['rarity'], number> = {
  common: 1,
  uncommon: 2,
  rare: 3,
  'ultra-rare': 4,
  'hyper-special': 5,
  legendary: 6,
};

interface DangerPokemonCardProps {
  card: SpecialCard;
  unlocked?: boolean;
  count?: number;
  isNew?: boolean;
  size?: 'grid' | 'large';
  onClick?: () => void;
}

export function DangerPokemonCard({
  card,
  unlocked = true,
  count,
  isNew = false,
  size = 'grid',
  onClick,
}: DangerPokemonCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, hover: false });

  const meta = CARD_RARITY_META[card.rarity];
  const theme = ELEMENT_THEME[card.element];
  const artSrc = useMemo(() => pickBeastArtwork(card), [card]);
  const artHash = useMemo(() => hashCardId(card.id), [card.id]);

  // Subtle hue/saturation/zoom differentiation so same-element beasts look distinct
  const artFilter = useMemo(() => {
    if (!unlocked) return 'grayscale(1) brightness(0.18) contrast(1.4)';
    const hueShift = ((artHash % 5) - 2) * 14;
    const sat = card.rarity === 'legendary' ? 1.32 : card.rarity === 'hyper-special' ? 1.24 : 1.12;
    const contrast = 1.14;
    return `hue-rotate(${hueShift}deg) saturate(${sat}) contrast(${contrast})`;
  }, [artHash, card.rarity, unlocked]);

  const hp = useMemo(() => {
    const base = card.atk + card.spd + card.iq;
    const tierBonus = meta.order * 35;
    return Math.round((base * 0.8 + tierBonus) / 10) * 10;
  }, [card.atk, card.spd, card.iq, meta.order]);

  const primaryDmg = useMemo(() => {
    if (card.rarity === 'legendary') return `${card.atk * 3}+`;
    if (card.rarity === 'hyper-special') return `${card.atk * 2 + 40}`;
    if (card.rarity === 'ultra-rare') return `${card.atk * 2}`;
    return `${card.atk + 20}`;
  }, [card.atk, card.rarity]);

  const secondaryDmg = useMemo(() => Math.round(card.spd * 1.1 + meta.order * 15), [card.spd, meta.order]);

  const isHolo =
    unlocked &&
    (card.rarity === 'rare' ||
      card.rarity === 'ultra-rare' ||
      card.rarity === 'hyper-special' ||
      card.rarity === 'legendary');

  const isTopTier = card.rarity === 'legendary' || card.rarity === 'hyper-special';
  const stars = STAR_COUNT[card.rarity];

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!unlocked || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rx = (0.5 - py) * (size === 'large' ? 18 : 13);
    const ry = (px - 0.5) * (size === 'large' ? 18 : 13);
    setTilt({ rx, ry, gx: px * 100, gy: py * 100, hover: true });
  };

  const handlePointerLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, hover: false });
  };

  const frameBorderGrad =
    card.rarity === 'legendary'
      ? 'linear-gradient(135deg, #fde047 0%, #f97316 32%, #f43f5e 66%, #fef08a 100%)'
      : card.rarity === 'hyper-special'
        ? 'linear-gradient(135deg, #fb7185 0%, #e11d48 40%, #a855f7 80%, #22d3ee 100%)'
        : card.rarity === 'ultra-rare'
          ? 'linear-gradient(135deg, #c084fc 0%, #7c3aed 50%, #38bdf8 100%)'
          : card.rarity === 'rare'
            ? 'linear-gradient(135deg, #22d3ee 0%, #0284c7 50%, #818cf8 100%)'
            : card.rarity === 'uncommon'
              ? 'linear-gradient(135deg, #34d399 0%, #059669 100%)'
              : 'linear-gradient(135deg, #64748b 0%, #334155 100%)';

  const outerPad = size === 'large' ? 'p-[6px]' : 'p-[4px]';

  return (
    <div
      ref={cardRef}
      onClick={onClick}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={(e) => {
        if (onClick && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick();
        }
      }}
      className={`group relative aspect-[5/7] w-full rounded-[18px] select-none transition-transform duration-150 ease-out ${outerPad} ${
        onClick && unlocked ? 'cursor-pointer' : unlocked ? 'cursor-default' : 'cursor-default opacity-75'
      }`}
      style={{
        background: unlocked ? frameBorderGrad : 'linear-gradient(135deg,#1e293b,#0f172a)',
        boxShadow: unlocked ? meta.glowCss : '0 4px 16px rgba(0,0,0,0.45)',
        transform: tilt.hover
          ? `perspective(900px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) scale(1.03)`
          : 'perspective(900px) rotateX(0deg) rotateY(0deg) scale(1)',
      }}
    >
      {/* Inner Card Plate */}
      <div
        className={`relative h-full w-full rounded-[14px] overflow-hidden bg-gradient-to-b ${theme.bgGrad} flex flex-col justify-between text-white ${
          size === 'large' ? 'p-3' : 'p-2'
        }`}
      >
        {/* Top Holographic Sheen & Spotlight */}
        {isHolo && (
          <div
            className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-200"
            style={{
              opacity: tilt.hover ? 0.55 : isTopTier ? 0.28 : 0.14,
              background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.65) 0%, rgba(34,211,238,0.28) 28%, rgba(244,63,94,0.24) 55%, rgba(251,191,36,0.22) 78%, transparent 100%)`,
              mixBlendMode: 'screen',
            }}
          />
        )}

        {/* Header Row: Stage + Name + HP + Element Icon */}
        <div className="relative z-10 flex items-start justify-between gap-1">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1">
              <span
                className={`rounded px-1 py-0.5 font-mono font-black tracking-wider uppercase bg-black/65 border border-white/15 ${
                  size === 'large' ? 'text-[9px]' : 'text-[7px]'
                } ${theme.accentText}`}
              >
                {STAGE_LABEL[card.rarity]}
              </span>
              {isNew && (
                <span className="rounded bg-amber-400 text-slate-950 px-1 py-0.5 text-[7px] font-black uppercase">
                  NEW
                </span>
              )}
              {typeof count === 'number' && count > 1 && (
                <span className="rounded bg-black/70 text-amber-300 px-1 py-0.5 font-mono text-[7px] font-black">
                  ×{count}
                </span>
              )}
            </div>
            <p
              className={`mt-0.5 font-display font-black leading-tight tracking-tight truncate drop-shadow ${
                size === 'large' ? 'text-base' : 'text-[10.5px]'
              }`}
            >
              {unlocked ? card.name : 'CLASSIFIED BEAST'}
            </p>
          </div>
          <div className="shrink-0 flex items-center gap-0.5 pt-0.5">
            <span className={`font-mono font-black text-white/75 ${size === 'large' ? 'text-[10px]' : 'text-[7px]'}`}>
              HP
            </span>
            <span className={`font-mono font-black text-amber-300 leading-none ${size === 'large' ? 'text-lg' : 'text-xs'}`}>
              {unlocked ? hp : '??'}
            </span>
            <span
              className={`ml-0.5 rounded-full flex items-center justify-center border border-white/30 ${theme.pipBg} ${
                size === 'large' ? 'h-6 w-6' : 'h-4 w-4'
              }`}
            >
              <ElementIcon element={card.element} className={size === 'large' ? 'h-3.5 w-3.5 text-white' : 'h-2.5 w-2.5 text-white'} />
            </span>
          </div>
        </div>

        {/* Framed Dark-Fantasy Beast Portrait */}
        <div
          className={`relative z-10 mt-1 flex-1 min-h-0 rounded-lg overflow-hidden border-2 ${theme.ring} bg-slate-950 shadow-inner`}
        >
          <img
            src={artSrc}
            alt={unlocked ? card.name : 'Locked beast'}
            draggable={false}
            className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
            style={{ filter: artFilter }}
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/15" />

          {/* Corner Rarity Stamp */}
          <span
            className={`absolute top-1 left-1 rounded border px-1 py-0.5 font-extrabold uppercase tracking-wider ${meta.badgeClass} ${
              size === 'large' ? 'text-[9px]' : 'text-[7px]'
            }`}
          >
            {meta.label}
          </span>

          {/* Locked Overlay */}
          {!unlocked && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/55 text-slate-300 gap-1">
              <Lock className={size === 'large' ? 'h-7 w-7' : 'h-5 w-5'} />
              <span className="font-mono text-[8px] font-black uppercase tracking-widest">
                {meta.oddsLabel}
              </span>
            </div>
          )}
        </div>

        {/* Species Metadata Ribbon */}
        <div
          className={`relative z-10 mt-1 rounded px-1.5 py-0.5 bg-black/65 border border-white/10 text-center font-bold tracking-wide text-slate-200 truncate ${
            size === 'large' ? 'text-[10px]' : 'text-[7.5px]'
          }`}
        >
          {unlocked ? `${card.code} · ${card.species} · ${card.element}` : `${card.code} · Unseal in Card Packs`}
        </div>

        {/* Pokemon-Style Move / Attack Rows */}
        <div
          className={`relative z-10 mt-1 rounded-lg border border-white/10 ${theme.plateBg} space-y-1 ${
            size === 'large' ? 'p-2.5' : 'p-1.5'
          }`}
        >
          <div className="flex items-center justify-between gap-1">
            <div className="flex items-center gap-1 min-w-0">
              <span className={`shrink-0 rounded-full ${theme.pipBg} flex items-center justify-center ${size === 'large' ? 'h-4 w-4' : 'h-2.5 w-2.5'}`}>
                <ElementIcon element={card.element} className={size === 'large' ? 'h-2.5 w-2.5 text-white' : 'h-1.5 w-1.5 text-white'} />
              </span>
              <span className={`font-display font-black truncate text-white ${size === 'large' ? 'text-xs' : 'text-[8.5px]'}`}>
                {unlocked ? card.ability : 'Sealed Strike'}
              </span>
            </div>
            <span className={`font-mono font-black text-amber-300 shrink-0 ${size === 'large' ? 'text-sm' : 'text-[9px]'}`}>
              {unlocked ? primaryDmg : '--'}
            </span>
          </div>

          <div className="flex items-center justify-between gap-1 border-t border-white/10 pt-1">
            <div className="flex items-center gap-0.5 min-w-0">
              <span className={`shrink-0 rounded-full ${theme.pipBg} ${size === 'large' ? 'h-3 w-3' : 'h-2 w-2'}`} />
              <span className={`shrink-0 rounded-full bg-white/30 ${size === 'large' ? 'h-3 w-3' : 'h-2 w-2'}`} />
              <span className={`ml-0.5 font-bold truncate text-slate-200 ${size === 'large' ? 'text-[11px]' : 'text-[7.5px]'}`}>
                {unlocked ? SECONDARY_MOVE_BY_ELEMENT[card.element] : 'Hidden Power'}
              </span>
            </div>
            <span className={`font-mono font-bold text-cyan-300 shrink-0 ${size === 'large' ? 'text-xs' : 'text-[8px]'}`}>
              {unlocked ? secondaryDmg : '--'}
            </span>
          </div>

          {size === 'large' && unlocked && (
            <p className="border-t border-white/10 pt-1.5 text-[10px] italic text-slate-300 leading-snug">
              {card.lore}
            </p>
          )}
        </div>

        {/* Bottom TCG Stats Strip */}
        <div
          className={`relative z-10 mt-1 flex items-center justify-between gap-1 font-mono font-bold text-slate-300 ${
            size === 'large' ? 'text-[10px]' : 'text-[7px]'
          }`}
        >
          <span className="truncate">
            WK <strong className="text-rose-300">{theme.weakness}</strong>
          </span>
          <span className="inline-flex items-center gap-0.5 shrink-0">
            <Shield className={size === 'large' ? 'h-3 w-3 text-cyan-300' : 'h-2 w-2 text-cyan-300'} />
            <strong className="text-cyan-200">{unlocked ? card.iq : '--'}</strong>
          </span>
          <span className="inline-flex items-center shrink-0">
            {Array.from({ length: Math.min(stars, size === 'large' ? 6 : 5) }).map((_, i) => (
              <Star
                key={i}
                className={`${size === 'large' ? 'h-3 w-3' : 'h-2 w-2'} ${
                  isTopTier ? 'text-amber-300 fill-amber-300' : 'text-cyan-300 fill-cyan-300'
                }`}
              />
            ))}
          </span>
        </div>
      </div>
    </div>
  );
}
