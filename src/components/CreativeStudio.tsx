import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Download,
  Film,
  Image as ImageIcon,
  Music,
  Pause,
  Play,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import { logHistoryEvent } from '../lib/activityHistory';
import { playTap, playVictory } from '../lib/sounds';

interface Palette {
  id: string;
  label: string;
  from: string;
  mid: string;
  to: string;
  accent: string;
}

const STUDIO_PALETTES: Palette[] = [
  { id: 'indigo', label: 'Indigo', from: '#1e1b4b', mid: '#3730a3', to: '#0d9488', accent: '#fbbf24' },
  { id: 'teal', label: 'Ocean', from: '#0f172a', mid: '#0e7490', to: '#14b8a6', accent: '#fde68a' },
  { id: 'sunset', label: 'Sunset', from: '#4c1d95', mid: '#db2777', to: '#f59e0b', accent: '#fef08a' },
  { id: 'forest', label: 'Forest', from: '#064e3b', mid: '#047857', to: '#0ea5e9', accent: '#a7f3d0' },
  { id: 'berry', label: 'Berry', from: '#31102f', mid: '#9d174d', to: '#6366f1', accent: '#f9a8d4' },
  { id: 'midnight', label: 'Chalk', from: '#0f172a', mid: '#1e293b', to: '#334155', accent: '#38bdf8' },
  { id: 'candy', label: 'Candy', from: '#581c87', mid: '#ec4899', to: '#06b6d4', accent: '#fde047' },
];

type AspectRatioId = '1:1' | '4:5' | '9:16' | '16:9';
type TemplateId = 'centered' | 'editorial' | 'split' | 'minimal';
type FontStyleId = 'modern' | 'display' | 'serif';
type TransitionId = 'slide' | 'zoom' | 'fade';

const RATIO_DIMS: Record<AspectRatioId, { w: number; h: number; label: string; previewClass: string }> = {
  '1:1': { w: 1080, h: 1080, label: '1:1 Square', previewClass: 'w-full max-w-[440px] aspect-square' },
  '4:5': { w: 1080, h: 1350, label: '4:5 Portrait', previewClass: 'max-h-[500px] w-auto aspect-[4/5]' },
  '9:16': { w: 1080, h: 1920, label: '9:16 Story', previewClass: 'max-h-[520px] w-auto aspect-[9/16]' },
  '16:9': { w: 1280, h: 720, label: '16:9 Wide', previewClass: 'w-full max-w-[520px] aspect-video' },
};

const FONT_FAMILIES: Record<FontStyleId, { label: string; css: string }> = {
  modern: { label: 'Modern', css: 'system-ui, -apple-system, "Segoe UI", sans-serif' },
  display: { label: 'Punchy', css: '"Trebuchet MS", "Arial Black", system-ui, sans-serif' },
  serif: { label: 'Classic', css: 'Georgia, "Times New Roman", serif' },
};

const EMOJI_PRESETS = ['🌿', '🚀', '✨', '⚡', '🧠', '🎨', '🔬', '🌍', '🔥', '📚', '🎵', '🏆'];

interface VideoScene {
  id: string;
  title: string;
  caption: string;
  narration: string;
  emoji: string;
  durationSec: number;
}

const DEFAULT_SCENES: VideoScene[] = [
  {
    id: 's1',
    title: 'Solar Energy',
    caption: 'How sunlight powers plants and fuels life on Earth',
    narration: 'Every day, sunlight delivers clean energy that keeps our planet alive.',
    emoji: '☀️',
    durationSec: 3,
  },
  {
    id: 's2',
    title: 'Leaf Factories',
    caption: 'Chlorophyll captures blue and red light waves',
    narration: 'Inside tiny green chloroplasts, leaves trap sunlight like solar panels.',
    emoji: '🌿',
    durationSec: 3,
  },
  {
    id: 's3',
    title: 'Fresh Oxygen',
    caption: 'Water + CO₂ turn into glucose and pure oxygen',
    narration: 'Plants turn water and carbon dioxide into food while releasing oxygen.',
    emoji: '💨',
    durationSec: 3,
  },
];

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 4
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      if (lines.length === maxLines - 1) {
        current = words.slice(i).join(' ');
        break;
      }
      current = words[i];
    }
  }
  lines.push(current);
  return lines.slice(0, maxLines);
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawCoverImage(ctx: CanvasRenderingContext2D, img: HTMLImageElement, w: number, h: number) {
  const imgRatio = img.width / Math.max(1, img.height);
  const canvasRatio = w / Math.max(1, h);
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;
  if (imgRatio > canvasRatio) {
    sw = img.height * canvasRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / canvasRatio;
    sy = (img.height - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
}

function getPalette(id: string): Palette {
  return STUDIO_PALETTES.find((p) => p.id === id) ?? STUDIO_PALETTES[0];
}

function buildLocalPosterFallback(prompt: string) {
  const clean = prompt.trim();
  const shortTitle = clean.length > 44 ? `${clean.slice(0, 43)}…` : clean;
  const pick = STUDIO_PALETTES[Math.floor(Math.random() * STUDIO_PALETTES.length)];
  const emoji = /space|moon|star|planet|solar/i.test(clean)
    ? '🚀'
    : /water|ocean|rain|cycle/i.test(clean)
      ? '💧'
      : /math|exam|algebra|study|number/i.test(clean)
        ? '🧠'
        : /plant|leaf|tree|green|bio|nature/i.test(clean)
          ? '🌿'
          : /code|tech|ai|robot|computer/i.test(clean)
            ? '⚡'
            : /music|art|fun|party/i.test(clean)
              ? '🎨'
              : '✨';
  return {
    paletteId: pick.id,
    badge: 'MADSSAPP POSTER',
    headline: shortTitle.replace(/\b\w/g, (c) => c.toUpperCase()),
    subtitle: `Quick visual summary crafted for "${shortTitle}"`,
    bullets: [
      `Focus on the core idea of ${shortTitle.slice(0, 26)}`,
      'Break concepts into simple daily steps',
      'Review visually and share with friends',
    ],
    emoji,
  };
}

function buildLocalVideoFallback(prompt: string): { paletteId: string; scenes: VideoScene[] } {
  const clean = prompt.trim();
  const pick = STUDIO_PALETTES[Math.floor(Math.random() * STUDIO_PALETTES.length)];
  const topic = clean.length > 32 ? `${clean.slice(0, 31)}…` : clean;
  return {
    paletteId: pick.id,
    scenes: [
      {
        id: `ls_1_${Date.now()}`,
        title: topic.replace(/\b\w/g, (c) => c.toUpperCase()),
        caption: 'Why this topic matters and how it shows up around us',
        narration: `Welcome! Let us explore ${topic} in three quick animated scenes.`,
        emoji: '✨',
        durationSec: 3,
      },
      {
        id: `ls_2_${Date.now()}`,
        title: 'How It Works',
        caption: 'Break the big idea into easy, memorable building blocks',
        narration: 'Look for patterns, causes, and effects to understand it faster.',
        emoji: '🧠',
        durationSec: 3,
      },
      {
        id: `ls_3_${Date.now()}`,
        title: 'Remember & Share',
        caption: 'Teach someone else in 30 seconds to lock it into memory!',
        narration: 'Explaining an idea out loud is one of the best ways to master it.',
        emoji: '🚀',
        durationSec: 3,
      },
    ],
  };
}

function pickSupportedVideoMime(): string {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return '';
  }
  const candidates = [
    'video/webm;codecs=vp8',
    'video/webm;codecs=vp9',
    'video/webm',
    'video/mp4;codecs=avc1.42E01E',
    'video/mp4',
  ];
  for (const mime of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(mime)) return mime;
    } catch {
      // continue
    }
  }
  return '';
}

function triggerDownload(url: string, filename: string) {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

interface ExportPreview {
  kind: 'poster' | 'video';
  url: string;
  filename: string;
  mimeType: string;
  sizeLabel: string;
}

export function CreativeStudio({ grade }: { grade: string }) {
  const [mode, setMode] = useState<'poster' | 'video'>('poster');
  const [paletteId, setPaletteId] = useState('indigo');
  const [fontStyle, setFontStyle] = useState<FontStyleId>('modern');
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiNotice, setAiNotice] = useState<string | null>(null);

  // Poster state
  const [ratio, setRatio] = useState<AspectRatioId>('1:1');
  const [template, setTemplate] = useState<TemplateId>('centered');
  const [badge, setBadge] = useState('STUDY POSTER');
  const [headline, setHeadline] = useState('How Photosynthesis Works');
  const [subtitle, setSubtitle] = useState('Turning sunlight, water, and air into life-giving energy');
  const [bullets, setBullets] = useState<string[]>([
    'Sunlight enters leaves through chlorophyll',
    'Roots absorb water and minerals from soil',
    'Releases fresh oxygen back into the sky',
  ]);
  const [emoji, setEmoji] = useState('🌿');
  const [bgImage, setBgImage] = useState<HTMLImageElement | null>(null);
  const [bgName, setBgName] = useState<string>('');
  const [posterBusy, setPosterBusy] = useState(false);
  const posterCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgInputRef = useRef<HTMLInputElement | null>(null);

  // Video Motion Clip state
  const [scenes, setScenes] = useState<VideoScene[]>(DEFAULT_SCENES);
  const [transition, setTransition] = useState<TransitionId>('slide');
  const [includeChime, setIncludeChime] = useState(true);
  const [playing, setPlaying] = useState(true);
  const [recording, setRecording] = useState(false);
  const [recordProgress, setRecordProgress] = useState(0);
  const [recordError, setRecordError] = useState<string | null>(null);
  const [activeSceneIdx, setActiveSceneIdx] = useState(0);
  const videoCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const animTimeRef = useRef(0);
  const lastSceneRef = useRef(0);
  const recordingRef = useRef(false);

  // Export preview modal state
  const [exportPreview, setExportPreview] = useState<ExportPreview | null>(null);
  const previewUrlRef = useRef<string | null>(null);

  const palette = getPalette(paletteId);
  const fontCss = FONT_FAMILIES[fontStyle].css;
  const totalDurationSec = scenes.reduce((sum, s) => sum + Math.max(1, s.durationSec), 0);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = null;
      }
    };
  }, []);

  const openPreview = (next: ExportPreview) => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
    }
    previewUrlRef.current = next.url;
    setExportPreview(next);
  };

  const closePreview = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setExportPreview(null);
  };

  const handleUploadBg = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        setBgImage(img);
        setBgName(file.name);
        playTap();
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  // Draw crisp Poster Canvas
  useEffect(() => {
    if (mode !== 'poster') return;
    const canvas = posterCanvasRef.current;
    if (!canvas) return;
    const { w, h } = RATIO_DIMS[ratio];
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isWide = ratio === '16:9';
    const isTall = ratio === '9:16';

    // Background gradient or uploaded photo
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, palette.from);
    grad.addColorStop(0.55, palette.mid);
    grad.addColorStop(1, palette.to);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    if (bgImage) {
      drawCoverImage(ctx, bgImage, w, h);
      const overlay = ctx.createLinearGradient(0, 0, 0, h);
      overlay.addColorStop(0, 'rgba(10,12,30,0.48)');
      overlay.addColorStop(1, 'rgba(10,12,30,0.72)');
      ctx.fillStyle = overlay;
      ctx.fillRect(0, 0, w, h);
    } else {
      // Decorative ambient glows
      const g1 = ctx.createRadialGradient(w * 0.84, h * 0.14, 20, w * 0.84, h * 0.14, w * 0.5);
      g1.addColorStop(0, 'rgba(255,255,255,0.22)');
      g1.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, w, h);

      const g2 = ctx.createRadialGradient(w * 0.14, h * 0.88, 20, w * 0.14, h * 0.88, w * 0.44);
      g2.addColorStop(0, 'rgba(251,191,36,0.24)');
      g2.addColorStop(1, 'rgba(251,191,36,0)');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, w, h);

      // Subtle dot texture
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      for (let gx = 48; gx < w; gx += 72) {
        for (let gy = 48; gy < h; gy += 72) {
          ctx.beginPath();
          ctx.arc(gx, gy, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    const validBullets = bullets.map((b) => b.trim()).filter(Boolean).slice(0, 3);
    const badgeLabel = (badge || 'MADSSAPP').toUpperCase();

    if (template === 'split') {
      // Split card layout (left visual badge, right text)
      const pad = isWide ? 48 : 64;
      drawRoundedRect(ctx, pad, pad, w - pad * 2, h - pad * 2, 42);
      ctx.fillStyle = 'rgba(15,23,42,0.28)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.stroke();

      const accentPanelW = isWide ? Math.round(w * 0.34) : Math.round(w * 0.88);
      if (isWide) {
        drawRoundedRect(ctx, pad + 24, pad + 24, accentPanelW, h - pad * 2 - 48, 30);
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.fill();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `128px system-ui, Apple Color Emoji, Segoe UI Emoji, sans-serif`;
        ctx.fillText(emoji || '✨', pad + 24 + accentPanelW / 2, h / 2 - 36);

        ctx.font = `800 22px ${fontCss}`;
        const bw = Math.min(accentPanelW - 36, ctx.measureText(badgeLabel).width + 40);
        drawRoundedRect(ctx, pad + 24 + (accentPanelW - bw) / 2, h / 2 + 78, bw, 48, 24);
        ctx.fillStyle = palette.accent;
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.fillText(badgeLabel, pad + 24 + accentPanelW / 2, h / 2 + 103);

        const textX = pad + accentPanelW + 64;
        const maxW = w - textX - pad - 36;
        let cy = pad + 115;
        ctx.textAlign = 'left';
        ctx.fillStyle = '#ffffff';
        ctx.font = `800 58px ${fontCss}`;
        wrapText(ctx, headline, maxW, 3).forEach((line) => {
          ctx.fillText(line, textX, cy);
          cy += 68;
        });
        cy += 8;
        ctx.fillStyle = 'rgba(255,255,255,0.88)';
        ctx.font = `500 28px ${fontCss}`;
        wrapText(ctx, subtitle, maxW, 2).forEach((line) => {
          ctx.fillText(line, textX, cy);
          cy += 40;
        });
        cy += 24;
        validBullets.forEach((b) => {
          ctx.fillStyle = palette.accent;
          ctx.beginPath();
          ctx.arc(textX + 10, cy, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.font = `600 26px ${fontCss}`;
          ctx.fillText(b.length > 42 ? `${b.slice(0, 41)}…` : b, textX + 32, cy + 2);
          cy += 54;
        });
      } else {
        // Vertical split banner
        const bannerH = isTall ? 520 : 340;
        drawRoundedRect(ctx, pad + 24, pad + 24, accentPanelW - 48, bannerH, 34);
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.fill();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `700 24px ${fontCss}`;
        const bw = ctx.measureText(badgeLabel).width + 48;
        drawRoundedRect(ctx, (w - bw) / 2, pad + 64, bw, 48, 24);
        ctx.fillStyle = palette.accent;
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.fillText(badgeLabel, w / 2, pad + 89);

        ctx.font = `128px system-ui, Apple Color Emoji, Segoe UI Emoji, sans-serif`;
        ctx.fillText(emoji || '✨', w / 2, pad + bannerH / 2 + 44);

        let cy = pad + bannerH + 106;
        ctx.textAlign = 'left';
        ctx.fillStyle = '#ffffff';
        ctx.font = `800 66px ${fontCss}`;
        wrapText(ctx, headline, w - 210, 3).forEach((line) => {
          ctx.fillText(line, 112, cy);
          cy += 78;
        });
        cy += 12;
        ctx.fillStyle = 'rgba(255,255,255,0.88)';
        ctx.font = `500 32px ${fontCss}`;
        wrapText(ctx, subtitle, w - 220, 3).forEach((line) => {
          ctx.fillText(line, 112, cy);
          cy += 44;
        });
        cy += 36;
        validBullets.forEach((b) => {
          ctx.fillStyle = palette.accent;
          ctx.beginPath();
          ctx.arc(124, cy, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.font = `600 29px ${fontCss}`;
          ctx.fillText(b.length > 46 ? `${b.slice(0, 45)}…` : b, 152, cy + 2);
          cy += 68;
        });
      }
    } else if (template === 'editorial') {
      // Editorial bold left-aligned magazine look
      ctx.fillStyle = palette.accent;
      ctx.fillRect(88, 92, 120, 10);

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = palette.accent;
      ctx.font = `800 26px ${fontCss}`;
      ctx.fillText(badgeLabel, 88, 146);

      ctx.textAlign = 'right';
      ctx.font = `84px system-ui, Apple Color Emoji, Segoe UI Emoji, sans-serif`;
      ctx.fillText(emoji || '✨', w - 92, 146);

      let cy = isWide ? 248 : isTall ? 420 : 300;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 ${isWide ? 68 : 82}px ${fontCss}`;
      wrapText(ctx, headline, w - 180, 3).forEach((line) => {
        ctx.fillText(line, 88, cy);
        cy += isWide ? 78 : 94;
      });

      cy += 22;
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.font = `500 ${isWide ? 30 : 36}px ${fontCss}`;
      wrapText(ctx, subtitle, w - 190, 3).forEach((line) => {
        ctx.fillText(line, 88, cy);
        cy += isWide ? 42 : 50;
      });

      if (validBullets.length > 0) {
        cy += isWide ? 30 : 64;
        validBullets.forEach((b, i) => {
          drawRoundedRect(ctx, 88, cy - 30, w - 176, isWide ? 56 : 78, 18);
          ctx.fillStyle = 'rgba(255,255,255,0.12)';
          ctx.fill();
          ctx.fillStyle = palette.accent;
          ctx.font = `800 ${isWide ? 22 : 28}px ${fontCss}`;
          ctx.fillText(`0${i + 1}`, 114, cy + (isWide ? -2 : 9));
          ctx.fillStyle = '#ffffff';
          ctx.font = `600 ${isWide ? 24 : 30}px ${fontCss}`;
          ctx.fillText(b.length > 46 ? `${b.slice(0, 45)}…` : b, 174, cy + (isWide ? -2 : 9));
          cy += isWide ? 72 : 100;
        });
      }
    } else if (template === 'minimal') {
      // Clean poster frame minimal style
      const pad = isWide ? 52 : 76;
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 4;
      ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = palette.accent;
      ctx.font = `700 24px ${fontCss}`;
      ctx.fillText(`— ${badgeLabel} —`, w / 2, isWide ? 128 : isTall ? 320 : 190);

      let cy = isWide ? 248 : isTall ? 540 : 350;
      ctx.font = `92px system-ui, Apple Color Emoji, Segoe UI Emoji, sans-serif`;
      ctx.fillText(emoji || '✨', w / 2, cy);
      cy += isWide ? 105 : 140;

      ctx.fillStyle = '#ffffff';
      ctx.font = `800 ${isWide ? 60 : 72}px ${fontCss}`;
      wrapText(ctx, headline, w - 240, 3).forEach((line) => {
        ctx.fillText(line, w / 2, cy);
        cy += isWide ? 70 : 86;
      });
      cy += 16;
      ctx.fillStyle = 'rgba(255,255,255,0.84)';
      ctx.font = `400 ${isWide ? 28 : 34}px ${fontCss}`;
      wrapText(ctx, subtitle, w - 260, 3).forEach((line) => {
        ctx.fillText(line, w / 2, cy);
        cy += 46;
      });
      if (validBullets.length > 0 && !isWide) {
        cy += 48;
        ctx.font = `600 26px ${fontCss}`;
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        validBullets.forEach((b) => {
          ctx.fillText(`• ${b.length > 48 ? `${b.slice(0, 47)}…` : b}`, w / 2, cy);
          cy += 52;
        });
      }
    } else {
      // Centered Glass Card (default upgraded)
      const pad = isWide ? 44 : 64;
      drawRoundedRect(ctx, pad, pad, w - pad * 2, h - pad * 2, 48);
      ctx.fillStyle = 'rgba(255,255,255,0.10)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.stroke();

      let cursorY = isWide ? 96 : isTall ? 210 : 140;
      ctx.font = `800 ${isWide ? 22 : 28}px ${fontCss}`;
      const badgeW = ctx.measureText(badgeLabel).width + 54;
      drawRoundedRect(ctx, (w - badgeW) / 2, cursorY, badgeW, isWide ? 44 : 56, 28);
      ctx.fillStyle = palette.accent;
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(badgeLabel, w / 2, cursorY + (isWide ? 23 : 29));

      cursorY += isWide ? 105 : isTall ? 190 : 138;
      ctx.beginPath();
      ctx.arc(w / 2, cursorY, isWide ? 54 : 74, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fill();
      ctx.font = `${isWide ? 62 : 84}px system-ui, Apple Color Emoji, Segoe UI Emoji, sans-serif`;
      ctx.fillText(emoji || '✨', w / 2, cursorY + 4);

      cursorY += isWide ? 96 : isTall ? 156 : 124;
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 ${isWide ? 56 : 72}px ${fontCss}`;
      wrapText(ctx, headline, w - 200, 3).forEach((line) => {
        ctx.fillText(line, w / 2, cursorY);
        cursorY += isWide ? 66 : 84;
      });

      cursorY += 14;
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.font = `500 ${isWide ? 26 : 34}px ${fontCss}`;
      wrapText(ctx, subtitle, w - 220, 3).forEach((line) => {
        ctx.fillText(line, w / 2, cursorY);
        cursorY += isWide ? 36 : 48;
      });

      if (validBullets.length > 0 && !isWide) {
        cursorY += isTall ? 95 : 42;
        const boxH = validBullets.length * 88 + 40;
        drawRoundedRect(ctx, 114, cursorY, w - 228, boxH, 32);
        ctx.fillStyle = 'rgba(15,23,42,0.32)';
        ctx.fill();
        ctx.textAlign = 'left';
        ctx.font = `600 30px ${fontCss}`;
        validBullets.forEach((b, i) => {
          const y = cursorY + 62 + i * 86;
          ctx.fillStyle = palette.accent;
          ctx.beginPath();
          ctx.arc(162, y, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.fillText(b.length > 48 ? `${b.slice(0, 47)}…` : b, 192, y + 2);
        });
      }
    }

    // Footer brand
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = `700 ${isWide ? 18 : 24}px ${fontCss}`;
    ctx.fillText('MADSSAPP · All in one, its perfect and fun!', w / 2, h - (isWide ? 68 : 104));
  }, [mode, ratio, template, fontCss, palette, badge, headline, subtitle, bullets, emoji, bgImage]);

  // Animated Video Canvas Loop
  useEffect(() => {
    if (mode !== 'video') return;
    const canvas = videoCanvasRef.current;
    if (!canvas) return;
    const w = 1280;
    const h = 720;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const drawFrame = (elapsedSec: number) => {
      const safeTotal = Math.max(1, totalDurationSec);
      const t = elapsedSec % safeTotal;

      // Determine current scene
      let acc = 0;
      let idx = 0;
      let localT = 0;
      for (let i = 0; i < scenes.length; i++) {
        const dur = Math.max(1, scenes[i].durationSec);
        if (t < acc + dur || i === scenes.length - 1) {
          idx = i;
          localT = t - acc;
          break;
        }
        acc += dur;
      }
      const scene = scenes[idx];
      if (!scene) return;
      const dur = Math.max(1, scene.durationSec);
      const progressInScene = Math.min(1, Math.max(0, localT / dur));
      const fadeIn = Math.min(1, progressInScene * 4.5);
      const fadeOut = progressInScene > 0.87 ? Math.max(0, (1 - progressInScene) / 0.13) : 1;
      const alpha = Math.min(fadeIn, fadeOut);

      if (idx !== lastSceneRef.current) {
        lastSceneRef.current = idx;
        setActiveSceneIdx(idx);
      }

      // Gradient background
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, palette.from);
      grad.addColorStop(0.55, palette.mid);
      grad.addColorStop(1, palette.to);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Gentle drifting bokeh & geometric confetti
      for (let i = 0; i < 12; i++) {
        const px = ((i * 197 + elapsedSec * (22 + i * 3)) % (w + 180)) - 90;
        const py = ((i * 113 + Math.sin(elapsedSec * 0.9 + i) * 52) % h + h) % h;
        const r = 32 + (i % 4) * 24;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(251,191,36,0.08)';
        ctx.fill();
      }

      // Segmented top progress bar
      const segGap = 10;
      const barPad = 56;
      const segW = (w - barPad * 2 - segGap * (scenes.length - 1)) / Math.max(1, scenes.length);
      for (let i = 0; i < scenes.length; i++) {
        const bx = barPad + i * (segW + segGap);
        drawRoundedRect(ctx, bx, 38, segW, 7, 4);
        ctx.fillStyle = 'rgba(255,255,255,0.24)';
        ctx.fill();
        if (i < idx) {
          ctx.fillStyle = palette.accent;
          ctx.fill();
        } else if (i === idx) {
          drawRoundedRect(ctx, bx, 38, Math.max(6, segW * progressInScene), 7, 4);
          ctx.fillStyle = palette.accent;
          ctx.fill();
        }
      }

      // Scene content with selected transition
      ctx.save();
      ctx.globalAlpha = alpha;
      if (transition === 'slide') {
        const slideX = (1 - fadeIn) * 68;
        ctx.translate(slideX, (1 - fadeIn) * 18);
      } else if (transition === 'zoom') {
        const scale = 0.86 + fadeIn * 0.14;
        ctx.translate(w / 2, h / 2);
        ctx.scale(scale, scale);
        ctx.translate(-w / 2, -h / 2);
      }

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Scene label
      ctx.font = `700 22px ${fontCss}`;
      const label = `SCENE ${idx + 1} OF ${scenes.length}`;
      const lw = ctx.measureText(label).width + 38;
      drawRoundedRect(ctx, (w - lw) / 2, 114, lw, 42, 21);
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fill();
      ctx.fillStyle = palette.accent;
      ctx.fillText(label, w / 2, 136);

      // Emoji pulse + ring
      const pulse = 1 + Math.sin(elapsedSec * 3.8) * 0.06;
      ctx.save();
      ctx.translate(w / 2, 256);
      ctx.scale(pulse, pulse);
      ctx.beginPath();
      ctx.arc(0, 0, 74, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.font = '82px system-ui, Apple Color Emoji, Segoe UI Emoji, sans-serif';
      ctx.fillText(scene.emoji || '✨', 0, 6);
      ctx.restore();

      // Title
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 66px ${fontCss}`;
      ctx.fillText(scene.title.slice(0, 44), w / 2, 408);

      // Caption
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.font = `500 33px ${fontCss}`;
      const capLines = wrapText(ctx, scene.caption, w - 240, 2);
      capLines.forEach((line, li) => {
        ctx.fillText(line, w / 2, 488 + li * 46);
      });

      // Narration subtitle box
      if (scene.narration) {
        drawRoundedRect(ctx, 130, 586, w - 260, 74, 22);
        ctx.fillStyle = 'rgba(15,23,42,0.42)';
        ctx.fill();
        ctx.font = `500 22px ${fontCss}`;
        ctx.fillStyle = 'rgba(255,255,255,0.90)';
        const nText = scene.narration.length > 84 ? `${scene.narration.slice(0, 83)}…` : scene.narration;
        ctx.fillText(nText, w / 2, 624);
      }

      ctx.restore();

      // Watermark
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(255,255,255,0.58)';
      ctx.font = `700 18px ${fontCss}`;
      ctx.fillText('MADSSAPP Studio', w - 52, h - 26);
    };

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;
      if (playing || recordingRef.current) {
        animTimeRef.current += dt;
      }
      drawFrame(animTimeRef.current);
      rafId = requestAnimationFrame(tick);
    };

    drawFrame(animTimeRef.current);
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [mode, scenes, palette, playing, totalDurationSec, transition, fontCss]);

  const handleAiBlueprint = async () => {
    const prompt = aiPrompt.trim();
    if (!prompt || aiBusy) return;
    setAiBusy(true);
    setAiNotice(null);
    playTap();
    try {
      const resp = await fetch('/api/ai/visual-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, kind: mode, grade }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) throw new Error(data.error || 'Fallback');

      if (data.paletteId && STUDIO_PALETTES.some((p) => p.id === data.paletteId)) {
        setPaletteId(data.paletteId);
      }
      if (mode === 'poster') {
        if (data.badge) setBadge(String(data.badge));
        if (data.headline) setHeadline(String(data.headline));
        if (data.subtitle) setSubtitle(String(data.subtitle));
        if (Array.isArray(data.bullets) && data.bullets.length > 0) {
          setBullets(data.bullets.map(String).slice(0, 3));
        }
        if (data.emoji) setEmoji(String(data.emoji));
      } else if (Array.isArray(data.scenes) && data.scenes.length > 0) {
        setScenes(
          data.scenes.slice(0, 6).map((s: Partial<VideoScene>, idx: number) => ({
            id: `s_${Date.now()}_${idx}`,
            title: String(s.title || `Scene ${idx + 1}`),
            caption: String(s.caption || ''),
            narration: String(s.narration || ''),
            emoji: String(s.emoji || '✨'),
            durationSec: Math.min(6, Math.max(2, Number(s.durationSec) || 3)),
          }))
        );
        animTimeRef.current = 0;
        setActiveSceneIdx(0);
        setPlaying(true);
      }
      playVictory();
      setAiNotice('Blueprint created! Customize any field or export right away.');
    } catch {
      if (mode === 'poster') {
        const fb = buildLocalPosterFallback(prompt);
        setPaletteId(fb.paletteId);
        setBadge(fb.badge);
        setHeadline(fb.headline);
        setSubtitle(fb.subtitle);
        setBullets(fb.bullets);
        setEmoji(fb.emoji);
      } else {
        const fb = buildLocalVideoFallback(prompt);
        setPaletteId(fb.paletteId);
        setScenes(fb.scenes);
        animTimeRef.current = 0;
        setActiveSceneIdx(0);
        setPlaying(true);
      }
      setAiNotice('Created with Instant Local Designer! Feel free to tweak every detail.');
    } finally {
      setAiBusy(false);
    }
  };

  const handleExportPoster = () => {
    const canvas = posterCanvasRef.current;
    if (!canvas || posterBusy) return;
    setPosterBusy(true);
    playTap();
    const filename = `madssapp-poster-${ratio.replace(':', 'x')}-${Date.now()}.png`;
    canvas.toBlob(
      (blob) => {
        setPosterBusy(false);
        if (!blob) {
          // Fallback to dataURL
          const dataUrl = canvas.toDataURL('image/png');
          openPreview({
            kind: 'poster',
            url: dataUrl,
            filename,
            mimeType: 'image/png',
            sizeLabel: 'High-Res PNG',
          });
          return;
        }
        const url = URL.createObjectURL(blob);
        const kb = Math.max(1, Math.round(blob.size / 1024));
        openPreview({
          kind: 'poster',
          url,
          filename,
          mimeType: 'image/png',
          sizeLabel: `${kb} KB · ${RATIO_DIMS[ratio].w}×${RATIO_DIMS[ratio].h}`,
        });
        playVictory();
        logHistoryEvent({
          category: 'studio',
          title: `Poster: ${headline.slice(0, 42)}`,
          subtitle: `${RATIO_DIMS[ratio].label} · ${template} template`,
          meta: `${kb} KB PNG`,
        });
        try {
          triggerDownload(url, filename);
        } catch {
          // Preview modal remains open for manual save
        }
      },
      'image/png',
      1.0
    );
  };

  const handleExportVideo = async () => {
    const canvas = videoCanvasRef.current;
    if (!canvas || recordingRef.current) return;
    setRecordError(null);

    if (typeof MediaRecorder === 'undefined' || typeof canvas.captureStream !== 'function') {
      setRecordError('Video recording is not supported in this browser. Try Chrome, Edge, or Firefox.');
      return;
    }

    let audioCtx: AudioContext | null = null;
    try {
      const mimeType = pickSupportedVideoMime();
      const videoStream = canvas.captureStream(30);
      const tracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];

      // Optional cheerful synthesized chime bed mixed into exported clip
      if (includeChime) {
        try {
          const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          if (AudioCtor) {
            audioCtx = new AudioCtor();
            const dest = audioCtx.createMediaStreamDestination();
            const master = audioCtx.createGain();
            master.gain.value = 0.08;
            master.connect(dest);
            const notes = [523.25, 659.25, 783.99, 659.25, 587.33, 739.99, 880, 1046.5];
            let cursor = 0;
            scenes.forEach((s, idx) => {
              const osc = audioCtx!.createOscillator();
              const env = audioCtx!.createGain();
              osc.type = 'triangle';
              osc.frequency.value = notes[idx % notes.length];
              env.gain.setValueAtTime(0.0001, audioCtx!.currentTime + cursor);
              env.gain.exponentialRampToValueAtTime(0.9, audioCtx!.currentTime + cursor + 0.04);
              env.gain.exponentialRampToValueAtTime(0.0001, audioCtx!.currentTime + cursor + 0.75);
              osc.connect(env);
              env.connect(master);
              osc.start(audioCtx!.currentTime + cursor);
              osc.stop(audioCtx!.currentTime + cursor + 0.8);
              cursor += Math.max(1, s.durationSec);
            });
            dest.stream.getAudioTracks().forEach((tr) => tracks.push(tr));
          }
        } catch {
          // Audio optional — keep video recording working
        }
      }

      const combinedStream = new MediaStream(tracks);
      const recorder = mimeType
        ? new MediaRecorder(combinedStream, { mimeType, videoBitsPerSecond: 2_500_000 })
        : new MediaRecorder(combinedStream);

      const chunks: Blob[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      // Reset to frame 0 before starting recorder using synchronous ref
      animTimeRef.current = 0;
      lastSceneRef.current = 0;
      setActiveSceneIdx(0);
      setPlaying(true);
      recordingRef.current = true;
      setRecording(true);
      setRecordProgress(0);

      const durationMs = Math.max(2000, totalDurationSec * 1000);
      const startTs = performance.now();
      const progTimer = window.setInterval(() => {
        const pct = Math.min(99, Math.round(((performance.now() - startTs) / durationMs) * 100));
        setRecordProgress(pct);
      }, 120);

      await new Promise<void>((resolve, reject) => {
        recorder.onstop = () => resolve();
        recorder.onerror = () => reject(new Error('Video recording encountered an error.'));
        // Timeslice guarantees chunks arrive steadily across WebViews & mobile browsers
        recorder.start(200);
        window.setTimeout(() => {
          if (recorder.state !== 'inactive') {
            try {
              recorder.requestData();
            } catch {
              // ignore
            }
            recorder.stop();
          }
        }, durationMs + 180);
      });

      window.clearInterval(progTimer);
      recordingRef.current = false;
      setRecording(false);
      setRecordProgress(100);

      const actualMime = mimeType || chunks[0]?.type || 'video/webm';
      const blob = new Blob(chunks, { type: actualMime });
      if (blob.size === 0) {
        throw new Error('Recorded video was empty. Keep this tab active while exporting.');
      }

      const ext = actualMime.includes('mp4') ? 'mp4' : 'webm';
      const filename = `madssapp-motion-clip-${Date.now()}.${ext}`;
      const url = URL.createObjectURL(blob);
      const kb = Math.max(1, Math.round(blob.size / 1024));

      openPreview({
        kind: 'video',
        url,
        filename,
        mimeType: actualMime,
        sizeLabel: `${kb} KB · ${totalDurationSec}s ${ext.toUpperCase()}`,
      });
      playVictory();
      logHistoryEvent({
        category: 'studio',
        title: `Motion Clip: ${scenes[0]?.title || 'MADSSAPP Clip'}`,
        subtitle: `${scenes.length} scenes · ${totalDurationSec}s · ${transition} transition`,
        meta: `${kb} KB ${ext.toUpperCase()}`,
      });
      try {
        triggerDownload(url, filename);
      } catch {
        // Preview modal stays open for manual save
      }
    } catch (err) {
      recordingRef.current = false;
      setRecording(false);
      setRecordError(err instanceof Error ? err.message : 'Unable to export video clip.');
    } finally {
      if (audioCtx) {
        audioCtx.close().catch(() => {});
      }
    }
  };

  const addScene = () => {
    if (scenes.length >= 6) return;
    playTap();
    setScenes((prev) => [
      ...prev,
      {
        id: `s_${Date.now()}`,
        title: `Key Idea ${prev.length + 1}`,
        caption: 'Add a short, punchy explanation here',
        narration: 'Describe what viewers should remember from this slide.',
        emoji: '💡',
        durationSec: 3,
      },
    ]);
  };

  const moveScene = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= scenes.length) return;
    playTap();
    setScenes((prev) => {
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  return (
    <div className="space-y-5">
      {/* Studio Header & Controls */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold flex items-center gap-2">
              <Wand2 className="h-5 w-5 text-indigo-600 dark:text-teal-400" />
              Creative Poster &amp; Motion Clip Studio
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Design high-res posters and animated motion clips with preview &amp; instant download.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800/80 shrink-0">
            <button
              type="button"
              onClick={() => {
                playTap();
                setMode('poster');
              }}
              className={`min-h-[38px] px-4 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 ${
                mode === 'poster'
                  ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-teal-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <ImageIcon className="h-4 w-4" />
              Poster PNG
            </button>
            <button
              type="button"
              onClick={() => {
                playTap();
                setMode('video');
              }}
              className={`min-h-[38px] px-4 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 ${
                mode === 'video'
                  ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-teal-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Film className="h-4 w-4" />
              Motion Clip
            </button>
          </div>
        </div>

        {/* AI Blueprint Generator */}
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            maxLength={160}
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleAiBlueprint();
            }}
            placeholder={
              mode === 'poster'
                ? 'Describe your poster (e.g. Water Cycle, Exam Motivation, Space Day)…'
                : 'Describe your video clip (e.g. 3 reasons we have seasons, Volcanoes)…'
            }
            className="flex-1 min-h-[44px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3.5 text-sm"
          />
          <button
            type="button"
            disabled={aiBusy || !aiPrompt.trim()}
            onClick={handleAiBlueprint}
            className="min-h-[44px] rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 px-5 text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" />
            {aiBusy ? 'Designing…' : mode === 'poster' ? 'AI Plan Poster' : 'AI Storyboard'}
          </button>
        </div>
        {aiNotice && (
          <p className="text-xs text-teal-600 dark:text-teal-400 flex items-center gap-1.5">
            <Check className="h-3.5 w-3.5" />
            {aiNotice}
          </p>
        )}

        {/* Palette & Font Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 mr-1">Theme:</span>
            {STUDIO_PALETTES.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPaletteId(p.id)}
                className={`min-h-[32px] px-2.5 rounded-xl text-[11px] font-semibold border inline-flex items-center gap-1.5 transition-all ${
                  paletteId === p.id
                    ? 'border-indigo-500 dark:border-teal-400 bg-indigo-50/70 dark:bg-teal-950/40'
                    : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <span
                  className="h-3 w-3 rounded-full"
                  style={{ background: `linear-gradient(135deg, ${p.mid}, ${p.to})` }}
                />
                {p.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            {(Object.keys(FONT_FAMILIES) as FontStyleId[]).map((fid) => (
              <button
                key={fid}
                type="button"
                onClick={() => setFontStyle(fid)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                  fontStyle === fid ? 'bg-white dark:bg-slate-900 shadow-sm text-indigo-700 dark:text-teal-300' : 'text-slate-500'
                }`}
              >
                {FONT_FAMILIES[fid].label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Poster Editor + Live Preview */}
      {mode === 'poster' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-4">
            <div className="space-y-2">
              <span className="text-[11px] font-semibold text-slate-500">Aspect Ratio</span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {(Object.keys(RATIO_DIMS) as AspectRatioId[]).map((rid) => (
                  <button
                    key={rid}
                    type="button"
                    onClick={() => setRatio(rid)}
                    className={`min-h-[34px] px-2 rounded-xl text-[11px] font-semibold border ${
                      ratio === rid
                        ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-teal-300'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {RATIO_DIMS[rid].label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-[11px] font-semibold text-slate-500">Template Layout</span>
              <div className="grid grid-cols-4 gap-1.5">
                {(
                  [
                    { id: 'centered', label: 'Centered' },
                    { id: 'editorial', label: 'Editorial' },
                    { id: 'split', label: 'Split Card' },
                    { id: 'minimal', label: 'Minimal' },
                  ] as const
                ).map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setTemplate(tpl.id)}
                    className={`min-h-[34px] px-2 rounded-xl text-[11px] font-semibold border ${
                      template === tpl.id
                        ? 'border-teal-500 bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <label className="col-span-2 block">
                <span className="text-[11px] font-medium text-slate-500">Badge</span>
                <input
                  type="text"
                  maxLength={28}
                  value={badge}
                  onChange={(e) => setBadge(e.target.value)}
                  className="mt-1 w-full min-h-[40px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 text-sm"
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-medium text-slate-500">Emoji</span>
                <input
                  type="text"
                  maxLength={4}
                  value={emoji}
                  onChange={(e) => setEmoji(e.target.value)}
                  className="mt-1 w-full min-h-[40px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 text-center text-lg"
                />
              </label>
            </div>

            <div className="flex flex-wrap gap-1">
              {EMOJI_PRESETS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setEmoji(em)}
                  className={`h-8 w-8 rounded-lg text-base hover:bg-slate-100 dark:hover:bg-slate-800 ${
                    emoji === em ? 'bg-indigo-100 dark:bg-indigo-950 ring-1 ring-indigo-400' : ''
                  }`}
                >
                  {em}
                </button>
              ))}
            </div>

            <label className="block">
              <span className="text-[11px] font-medium text-slate-500">Headline</span>
              <input
                type="text"
                maxLength={64}
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                className="mt-1 w-full min-h-[42px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 text-sm font-semibold"
              />
            </label>

            <label className="block">
              <span className="text-[11px] font-medium text-slate-500">Subtitle</span>
              <textarea
                rows={2}
                maxLength={120}
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                className="mt-1 w-full rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 p-3 text-sm resize-none"
              />
            </label>

            <div className="space-y-2">
              <span className="text-[11px] font-medium text-slate-500">Key Facts (up to 3)</span>
              {bullets.map((b, i) => (
                <input
                  key={i}
                  type="text"
                  maxLength={80}
                  value={b}
                  onChange={(e) => {
                    const next = [...bullets];
                    next[i] = e.target.value;
                    setBullets(next);
                  }}
                  placeholder={`Fact ${i + 1}`}
                  className="w-full min-h-[40px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 text-xs"
                />
              ))}
            </div>

            {/* Optional Custom Background Photo */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <input
                ref={bgInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleUploadBg}
              />
              <button
                type="button"
                onClick={() => bgInputRef.current?.click()}
                className="min-h-[38px] px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Upload className="h-3.5 w-3.5" />
                {bgImage ? 'Change Background Photo' : 'Add Background Photo'}
              </button>
              {bgImage && (
                <button
                  type="button"
                  onClick={() => {
                    setBgImage(null);
                    setBgName('');
                  }}
                  className="min-h-[38px] px-3 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                >
                  Clear ({bgName.slice(0, 14)})
                </button>
              )}
            </div>

            <button
              type="button"
              disabled={posterBusy}
              onClick={handleExportPoster}
              className="w-full min-h-[46px] rounded-xl madss-gradient text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-60"
            >
              <Download className="h-4 w-4" />
              {posterBusy ? 'Rendering PNG…' : 'Create & Download Poster PNG'}
            </button>
          </div>

          <div className="lg:col-span-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 flex flex-col items-center justify-center gap-2">
            <canvas
              ref={posterCanvasRef}
              className={`rounded-2xl shadow-lg bg-slate-950 ${RATIO_DIMS[ratio].previewClass} object-contain`}
            />
            <p className="text-[11px] text-slate-500">
              Live preview · Exports at crisp {RATIO_DIMS[ratio].w}×{RATIO_DIMS[ratio].h} PNG
            </p>
          </div>
        </div>
      ) : (
        /* Motion Clip Video Editor + Live Animated Preview */
        <div className="space-y-4">
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 space-y-3">
            <canvas
              ref={videoCanvasRef}
              className="w-full aspect-video rounded-2xl shadow-md bg-slate-950"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPlaying((p) => !p)}
                  className="min-h-[40px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-slate-200 dark:hover:bg-slate-700"
                >
                  {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  {playing ? 'Pause' : 'Play'}
                </button>
                <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                  {(['slide', 'zoom', 'fade'] as const).map((tr) => (
                    <button
                      key={tr}
                      type="button"
                      onClick={() => setTransition(tr)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold capitalize ${
                        transition === tr ? 'bg-white dark:bg-slate-900 shadow-sm text-indigo-700 dark:text-teal-300' : 'text-slate-500'
                      }`}
                    >
                      {tr}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setIncludeChime((v) => !v)}
                  className={`min-h-[36px] px-3 rounded-xl text-[11px] font-semibold inline-flex items-center gap-1 border ${
                    includeChime
                      ? 'border-teal-500 bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-500'
                  }`}
                >
                  <Music className="h-3.5 w-3.5" />
                  {includeChime ? 'Chime Audio On' : 'Silent Clip'}
                </button>
                <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {scenes.length} scenes · {totalDurationSec}s
                </span>
              </div>
              <button
                type="button"
                disabled={recording}
                onClick={handleExportVideo}
                className="min-h-[42px] px-5 rounded-xl madss-gradient text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                <Download className="h-4 w-4" />
                {recording ? `Recording ${recordProgress}%…` : 'Export Motion Clip'}
              </button>
            </div>
            {recording && (
              <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full madss-gradient transition-all duration-150"
                  style={{ width: `${recordProgress}%` }}
                />
              </div>
            )}
            {recordError && <p className="text-xs text-rose-600 dark:text-rose-400">{recordError}</p>}
          </div>

          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold">Storyboard Scenes</h3>
              {scenes.length < 6 && (
                <button
                  type="button"
                  onClick={addScene}
                  className="min-h-[34px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold inline-flex items-center gap-1 hover:bg-slate-200 dark:hover:bg-slate-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Scene
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {scenes.map((scene, idx) => (
                <div
                  key={scene.id}
                  className={`rounded-2xl border p-3.5 space-y-2 transition-colors ${
                    idx === activeSceneIdx
                      ? 'border-indigo-400 dark:border-teal-500 bg-indigo-50/40 dark:bg-teal-950/20'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-indigo-600 dark:text-teal-300">
                      Scene {idx + 1} · {scene.durationSec}s
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveScene(idx, -1)}
                        aria-label="Move scene up"
                        className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === scenes.length - 1}
                        onClick={() => moveScene(idx, 1)}
                        aria-label="Move scene down"
                        className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      {scenes.length > 2 && (
                        <button
                          type="button"
                          onClick={() => setScenes((prev) => prev.filter((s) => s.id !== scene.id))}
                          aria-label="Remove scene"
                          className="p-1 rounded-lg text-slate-400 hover:text-rose-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      maxLength={4}
                      value={scene.emoji}
                      onChange={(e) => {
                        const next = [...scenes];
                        next[idx] = { ...scene, emoji: e.target.value };
                        setScenes(next);
                      }}
                      className="w-12 min-h-[38px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-center text-base"
                    />
                    <input
                      type="text"
                      maxLength={48}
                      value={scene.title}
                      onChange={(e) => {
                        const next = [...scenes];
                        next[idx] = { ...scene, title: e.target.value };
                        setScenes(next);
                      }}
                      placeholder="Scene title"
                      className="flex-1 min-h-[38px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 text-xs font-semibold"
                    />
                  </div>
                  <input
                    type="text"
                    maxLength={120}
                    value={scene.caption}
                    onChange={(e) => {
                      const next = [...scenes];
                      next[idx] = { ...scene, caption: e.target.value };
                      setScenes(next);
                    }}
                    placeholder="On-screen caption"
                    className="w-full min-h-[36px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 text-xs"
                  />
                  <input
                    type="text"
                    maxLength={180}
                    value={scene.narration}
                    onChange={(e) => {
                      const next = [...scenes];
                      next[idx] = { ...scene, narration: e.target.value };
                      setScenes(next);
                    }}
                    placeholder="Subtitle / narration line"
                    className="w-full min-h-[36px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 text-xs text-slate-600 dark:text-slate-300"
                  />
                  <label className="flex items-center gap-2 text-[11px] text-slate-500">
                    <span>Duration</span>
                    <input
                      type="range"
                      min={2}
                      max={6}
                      step={1}
                      value={scene.durationSec}
                      onChange={(e) => {
                        const next = [...scenes];
                        next[idx] = { ...scene, durationSec: Number(e.target.value) };
                        setScenes(next);
                      }}
                      className="flex-1 accent-indigo-600"
                    />
                    <span className="font-mono font-bold tabular-nums">{scene.durationSec}s</span>
                  </label>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Export Preview & Save Modal (Works seamlessly in sandboxed iframes & mobile WebViews!) */}
      {exportPreview && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-lg w-full rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-extrabold">
                  {exportPreview.kind === 'poster' ? 'Your Poster is Ready! 🎨' : 'Your Motion Clip is Ready! 🎬'}
                </h3>
                <p className="text-[11px] text-slate-500">{exportPreview.sizeLabel}</p>
              </div>
              <button
                type="button"
                onClick={closePreview}
                aria-label="Close preview"
                className="h-9 w-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-slate-950 overflow-hidden flex items-center justify-center max-h-[380px]">
              {exportPreview.kind === 'poster' ? (
                <img
                  src={exportPreview.url}
                  alt="Generated poster"
                  className="max-h-[380px] w-auto object-contain"
                />
              ) : (
                <video
                  src={exportPreview.url}
                  controls
                  autoPlay
                  loop
                  playsInline
                  className="w-full max-h-[380px]"
                />
              )}
            </div>

            <p className="text-[11px] text-slate-500 text-center">
              If auto-download was paused by your browser, tap <strong>Download File</strong> below or right-click / long-press the preview to save.
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => triggerDownload(exportPreview.url, exportPreview.filename)}
                className="flex-1 min-h-[44px] rounded-xl madss-gradient text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
              >
                <Download className="h-4 w-4" />
                Download File
              </button>
              <button
                type="button"
                onClick={closePreview}
                className="min-h-[44px] px-5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
