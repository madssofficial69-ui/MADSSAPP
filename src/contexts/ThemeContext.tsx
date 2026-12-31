import React, { createContext, useContext, useEffect, useState } from 'react';
import type { ThemePreference } from '../lib/types';

export type FuturisticAccent =
  | 'cyber'
  | 'indigo'
  | 'emerald'
  | 'solar'
  | 'crimson'
  | 'aurora'
  | 'gold'
  | 'sakura'
  | 'lime'
  | 'sunset'
  | 'nebula'
  | 'mono'
  | 'custom';

export type FuturisticUiStyle =
  | 'clean'
  | 'grid'
  | 'holo'
  | 'matte'
  | 'pastel'
  | 'contrast';

export type LayoutDensity = 'compact' | 'cozy' | 'spacious';
export type CornerStyle = 'sharp' | 'soft' | 'pill';
export type FontPersonality = 'modern' | 'tech' | 'editorial';
export type ChatBubbleStyle = 'theme' | 'neon' | 'sunset' | 'royal' | 'minimal';
export type BoardNeonColor = 'cyan' | 'crimson' | 'emerald' | 'gold' | 'violet' | 'pink';
export type UiGlowIntensity = 'subtle' | 'high' | 'overdrive';

export const BOARD_NEON_OPTIONS: Array<{
  id: BoardNeonColor;
  label: string;
  hex: string;
  glow: string;
  swatch: string;
}> = [
  { id: 'cyan', label: 'Cyber Cyan', hex: '#22d3ee', glow: 'rgba(34, 211, 238, 0.65)', swatch: 'bg-cyan-400' },
  { id: 'crimson', label: 'Inferno Red', hex: '#f43f5e', glow: 'rgba(244, 63, 94, 0.68)', swatch: 'bg-rose-500' },
  { id: 'emerald', label: 'Venom Green', hex: '#10b981', glow: 'rgba(16, 185, 129, 0.65)', swatch: 'bg-emerald-500' },
  { id: 'gold', label: 'Apex Gold', hex: '#facc15', glow: 'rgba(250, 204, 21, 0.65)', swatch: 'bg-yellow-400' },
  { id: 'violet', label: 'Void Violet', hex: '#a855f7', glow: 'rgba(168, 85, 247, 0.68)', swatch: 'bg-purple-500' },
  { id: 'pink', label: 'Hyper Pink', hex: '#ec4899', glow: 'rgba(236, 72, 153, 0.68)', swatch: 'bg-pink-500' },
];

export const UI_GLOW_OPTIONS: Array<{ id: UiGlowIntensity; label: string }> = [
  { id: 'subtle', label: 'Subtle' },
  { id: 'high', label: 'Neon High' },
  { id: 'overdrive', label: 'Overdrive' },
];

export const FUTURISTIC_ACCENTS: Array<{
  id: Exclude<FuturisticAccent, 'custom'>;
  label: string;
  swatch: string;
}> = [
  { id: 'cyber', label: 'Cyber Cyan', swatch: 'from-blue-600 via-cyan-500 to-teal-400' },
  { id: 'indigo', label: 'Neon Indigo', swatch: 'from-indigo-700 via-indigo-500 to-purple-500' },
  { id: 'emerald', label: 'Matrix Emerald', swatch: 'from-emerald-600 via-teal-600 to-cyan-500' },
  { id: 'solar', label: 'Solar Flare', swatch: 'from-orange-600 via-amber-500 to-pink-500' },
  { id: 'crimson', label: 'Hyper Crimson', swatch: 'from-rose-600 via-pink-500 to-orange-500' },
  { id: 'aurora', label: 'Aurora Violet', swatch: 'from-teal-500 via-sky-500 to-fuchsia-500' },
  { id: 'gold', label: 'Royal Gold', swatch: 'from-amber-600 via-yellow-500 to-orange-500' },
  { id: 'sakura', label: 'Sakura Pink', swatch: 'from-pink-500 via-rose-400 to-fuchsia-500' },
  { id: 'lime', label: 'Cyber Lime', swatch: 'from-lime-500 via-emerald-400 to-cyan-500' },
  { id: 'sunset', label: 'Sunset Coral', swatch: 'from-orange-500 via-rose-500 to-purple-600' },
  { id: 'nebula', label: 'Nebula Violet', swatch: 'from-violet-600 via-fuchsia-500 to-sky-400' },
  { id: 'mono', label: 'Stealth Mono', swatch: 'from-slate-800 via-slate-600 to-slate-900' },
];

export const FUTURISTIC_UI_STYLES: Array<{
  id: FuturisticUiStyle;
  label: string;
  desc: string;
}> = [
  { id: 'clean', label: 'Clean Glass', desc: 'Smooth & ultra-fast' },
  { id: 'grid', label: 'Cyber Grid', desc: 'Futuristic HUD grid' },
  { id: 'holo', label: 'Holo Glow', desc: 'Luminous neon rims' },
  { id: 'matte', label: 'Stealth Matte', desc: 'Crisp studio slate' },
  { id: 'pastel', label: 'Soft Pastel', desc: 'Warm airy gradient' },
  { id: 'contrast', label: 'High Contrast', desc: 'Bold sharp outlines' },
];

export const LAYOUT_DENSITIES: Array<{ id: LayoutDensity; label: string; desc: string }> = [
  { id: 'compact', label: 'Compact', desc: 'More on screen' },
  { id: 'cozy', label: 'Cozy', desc: 'Balanced default' },
  { id: 'spacious', label: 'Spacious', desc: 'Roomy cards' },
];

export const CORNER_STYLES: Array<{ id: CornerStyle; label: string }> = [
  { id: 'sharp', label: 'Sharp' },
  { id: 'soft', label: 'Soft' },
  { id: 'pill', label: 'Pill' },
];

export const FONT_PERSONALITIES: Array<{ id: FontPersonality; label: string; desc: string }> = [
  { id: 'modern', label: 'Modern Sans', desc: 'Clean everyday UI' },
  { id: 'tech', label: 'Cyber Tech', desc: 'Sharp HUD monospace' },
  { id: 'editorial', label: 'Editorial Serif', desc: 'Classic magazine' },
];

export const CHAT_BUBBLE_STYLES: Array<{
  id: ChatBubbleStyle;
  label: string;
  swatch: string;
}> = [
  { id: 'theme', label: 'Match Accent', swatch: 'madss-gradient' },
  { id: 'neon', label: 'Neon Pulse', swatch: 'bg-gradient-to-br from-cyan-500 via-sky-500 to-indigo-600' },
  { id: 'sunset', label: 'Sunset Glow', swatch: 'bg-gradient-to-br from-rose-500 via-orange-500 to-amber-500' },
  { id: 'royal', label: 'Royal Velvet', swatch: 'bg-gradient-to-br from-purple-600 via-violet-600 to-fuchsia-600' },
  { id: 'minimal', label: 'Minimal Ink', swatch: 'bg-slate-800 dark:bg-slate-700' },
];

interface ThemeContextValue {
  preference: ThemePreference;
  isDark: boolean;
  setPreference: (pref: ThemePreference) => void;
  toggleTheme: () => void;
  accent: FuturisticAccent;
  setAccent: (accent: FuturisticAccent) => void;
  customAccentHex: string;
  setCustomAccentHex: (hex: string) => void;
  uiStyle: FuturisticUiStyle;
  setUiStyle: (style: FuturisticUiStyle) => void;
  density: LayoutDensity;
  setDensity: (d: LayoutDensity) => void;
  cornerStyle: CornerStyle;
  setCornerStyle: (c: CornerStyle) => void;
  fontStyle: FontPersonality;
  setFontStyle: (f: FontPersonality) => void;
  chatBubbleStyle: ChatBubbleStyle;
  setChatBubbleStyle: (b: ChatBubbleStyle) => void;
  boardNeon: BoardNeonColor;
  setBoardNeon: (c: BoardNeonColor) => void;
  uiGlow: UiGlowIntensity;
  setUiGlow: (g: UiGlowIntensity) => void;
  resetCustomization: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);
const STORAGE_KEY = 'madssapp_theme_pref';
const ACCENT_STORAGE_KEY = 'madssapp_accent_pref';
const CUSTOM_HEX_KEY = 'madssapp_custom_accent_hex';
const STYLE_STORAGE_KEY = 'madssapp_ui_style_pref';
const DENSITY_STORAGE_KEY = 'madssapp_density_pref';
const CORNER_STORAGE_KEY = 'madssapp_corner_pref';
const FONT_STORAGE_KEY = 'madssapp_font_pref';
const BUBBLE_STORAGE_KEY = 'madssapp_bubble_pref';
const BOARD_NEON_KEY = 'madssapp_board_neon';
const UI_GLOW_KEY = 'madssapp_ui_glow';

function resolveIsDark(pref: ThemePreference): boolean {
  if (pref === 'dark' || pref === 'amoled') return true;
  if (pref === 'light') return false;
  return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [6, 182, 212];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [clampByte(r), clampByte(g), clampByte(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

const VALID_ACCENTS = new Set<FuturisticAccent>([
  'cyber',
  'indigo',
  'emerald',
  'solar',
  'crimson',
  'aurora',
  'gold',
  'sakura',
  'lime',
  'sunset',
  'nebula',
  'mono',
  'custom',
]);
const VALID_STYLES = new Set<FuturisticUiStyle>([
  'clean',
  'grid',
  'holo',
  'matte',
  'pastel',
  'contrast',
]);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [preference, setPreferenceState] = useState<ThemePreference>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark' || saved === 'amoled' || saved === 'system') return saved;
    return 'system';
  });
  const [accent, setAccentState] = useState<FuturisticAccent>(() => {
    const saved = localStorage.getItem(ACCENT_STORAGE_KEY) as FuturisticAccent | null;
    return saved && VALID_ACCENTS.has(saved) ? saved : 'cyber';
  });
  const [customAccentHex, setCustomAccentHexState] = useState<string>(() => {
    const saved = localStorage.getItem(CUSTOM_HEX_KEY);
    return saved && /^#[0-9a-fA-F]{6}$/.test(saved) ? saved : '#06b6d4';
  });
  const [uiStyle, setUiStyleState] = useState<FuturisticUiStyle>(() => {
    const saved = localStorage.getItem(STYLE_STORAGE_KEY) as FuturisticUiStyle | null;
    return saved && VALID_STYLES.has(saved) ? saved : 'clean';
  });
  const [density, setDensityState] = useState<LayoutDensity>(() => {
    const saved = localStorage.getItem(DENSITY_STORAGE_KEY);
    return saved === 'compact' || saved === 'cozy' || saved === 'spacious' ? saved : 'cozy';
  });
  const [cornerStyle, setCornerStyleState] = useState<CornerStyle>(() => {
    const saved = localStorage.getItem(CORNER_STORAGE_KEY);
    return saved === 'sharp' || saved === 'soft' || saved === 'pill' ? saved : 'soft';
  });
  const [fontStyle, setFontStyleState] = useState<FontPersonality>(() => {
    const saved = localStorage.getItem(FONT_STORAGE_KEY);
    return saved === 'modern' || saved === 'tech' || saved === 'editorial' ? saved : 'modern';
  });
  const [chatBubbleStyle, setChatBubbleStyleState] = useState<ChatBubbleStyle>(() => {
    const saved = localStorage.getItem(BUBBLE_STORAGE_KEY);
    return saved === 'theme' ||
      saved === 'neon' ||
      saved === 'sunset' ||
      saved === 'royal' ||
      saved === 'minimal'
      ? saved
      : 'theme';
  });
  const [boardNeon, setBoardNeonState] = useState<BoardNeonColor>(() => {
    const saved = localStorage.getItem(BOARD_NEON_KEY) as BoardNeonColor | null;
    return saved && BOARD_NEON_OPTIONS.some((o) => o.id === saved) ? saved : 'cyan';
  });
  const [uiGlow, setUiGlowState] = useState<UiGlowIntensity>(() => {
    const saved = localStorage.getItem(UI_GLOW_KEY);
    return saved === 'subtle' || saved === 'high' || saved === 'overdrive' ? saved : 'high';
  });
  const [isDark, setIsDark] = useState<boolean>(() => resolveIsDark(preference));

  useEffect(() => {
    const apply = () => {
      const dark = resolveIsDark(preference);
      setIsDark(dark);
      document.documentElement.classList.toggle('dark', dark);
      document.documentElement.classList.toggle('amoled', preference === 'amoled');
    };
    apply();

    if (preference !== 'system') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [preference]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.accent = accent;
    if (accent === 'custom') {
      const [r, g, b] = hexToRgb(customAccentHex);
      const deeper = rgbToHex(r * 0.72, g * 0.72, b * 0.78);
      const bright = rgbToHex(r + (255 - r) * 0.25, g + (255 - g) * 0.2, b + (255 - b) * 0.3);
      root.style.setProperty('--madss-grad-a', deeper);
      root.style.setProperty('--madss-grad-b', customAccentHex);
      root.style.setProperty('--madss-grad-c', bright);
      root.style.setProperty('--madss-accent-soft-a', `rgba(${r}, ${g}, ${b}, 0.09)`);
      root.style.setProperty('--madss-accent-soft-b', `rgba(${r}, ${g}, ${b}, 0.14)`);
      root.style.setProperty('--madss-glow', `rgba(${r}, ${g}, ${b}, 0.3)`);
    } else {
      root.style.removeProperty('--madss-grad-a');
      root.style.removeProperty('--madss-grad-b');
      root.style.removeProperty('--madss-grad-c');
      root.style.removeProperty('--madss-accent-soft-a');
      root.style.removeProperty('--madss-accent-soft-b');
      root.style.removeProperty('--madss-glow');
    }
  }, [accent, customAccentHex]);

  useEffect(() => {
    document.documentElement.dataset.uiStyle = uiStyle;
  }, [uiStyle]);

  useEffect(() => {
    document.documentElement.dataset.density = density;
  }, [density]);

  useEffect(() => {
    document.documentElement.dataset.corners = cornerStyle;
  }, [cornerStyle]);

  useEffect(() => {
    document.documentElement.dataset.font = fontStyle;
  }, [fontStyle]);

  useEffect(() => {
    document.documentElement.dataset.chatBubble = chatBubbleStyle;
  }, [chatBubbleStyle]);

  useEffect(() => {
    const opt = BOARD_NEON_OPTIONS.find((o) => o.id === boardNeon) ?? BOARD_NEON_OPTIONS[0];
    document.documentElement.style.setProperty('--madss-board-neon', opt.hex);
    document.documentElement.style.setProperty('--madss-board-glow', opt.glow);
  }, [boardNeon]);

  useEffect(() => {
    document.documentElement.dataset.uiGlow = uiGlow;
  }, [uiGlow]);

  const setPreference = (pref: ThemePreference) => {
    setPreferenceState(pref);
    localStorage.setItem(STORAGE_KEY, pref);
  };

  const setAccent = (next: FuturisticAccent) => {
    setAccentState(next);
    localStorage.setItem(ACCENT_STORAGE_KEY, next);
  };

  const setCustomAccentHex = (hex: string) => {
    const valid = /^#[0-9a-fA-F]{6}$/.test(hex) ? hex : '#06b6d4';
    setCustomAccentHexState(valid);
    localStorage.setItem(CUSTOM_HEX_KEY, valid);
    setAccentState('custom');
    localStorage.setItem(ACCENT_STORAGE_KEY, 'custom');
  };

  const setUiStyle = (next: FuturisticUiStyle) => {
    setUiStyleState(next);
    localStorage.setItem(STYLE_STORAGE_KEY, next);
  };

  const setDensity = (next: LayoutDensity) => {
    setDensityState(next);
    localStorage.setItem(DENSITY_STORAGE_KEY, next);
  };

  const setCornerStyle = (next: CornerStyle) => {
    setCornerStyleState(next);
    localStorage.setItem(CORNER_STORAGE_KEY, next);
  };

  const setFontStyle = (next: FontPersonality) => {
    setFontStyleState(next);
    localStorage.setItem(FONT_STORAGE_KEY, next);
  };

  const setChatBubbleStyle = (next: ChatBubbleStyle) => {
    setChatBubbleStyleState(next);
    localStorage.setItem(BUBBLE_STORAGE_KEY, next);
  };

  const setBoardNeon = (next: BoardNeonColor) => {
    setBoardNeonState(next);
    localStorage.setItem(BOARD_NEON_KEY, next);
  };

  const setUiGlow = (next: UiGlowIntensity) => {
    setUiGlowState(next);
    localStorage.setItem(UI_GLOW_KEY, next);
  };

  const resetCustomization = () => {
    setAccent('cyber');
    setCustomAccentHexState('#06b6d4');
    localStorage.setItem(CUSTOM_HEX_KEY, '#06b6d4');
    setUiStyle('clean');
    setDensity('cozy');
    setCornerStyle('soft');
    setFontStyle('modern');
    setChatBubbleStyle('theme');
    setBoardNeon('cyan');
    setUiGlow('high');
  };

  const toggleTheme = () => {
    setPreference(isDark ? 'light' : 'dark');
  };

  return (
    <ThemeContext.Provider
      value={{
        preference,
        isDark,
        setPreference,
        toggleTheme,
        accent,
        setAccent,
        customAccentHex,
        setCustomAccentHex,
        uiStyle,
        setUiStyle,
        density,
        setDensity,
        cornerStyle,
        setCornerStyle,
        fontStyle,
        setFontStyle,
        chatBubbleStyle,
        setChatBubbleStyle,
        boardNeon,
        setBoardNeon,
        uiGlow,
        setUiGlow,
        resetCustomization,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
