import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Crop,
  Eraser,
  Frame,
  Grid2x2,
  Image as ImageIcon,
  Layers,
  Paintbrush,
  RotateCcw,
  Sliders,
  Sparkles,
  Sticker,
  Type,
  Upload,
  X,
} from 'lucide-react';
import { playSend, playTap } from '../lib/sounds';

interface PhotoStudioModalProps {
  initialImageUrl?: string;
  title?: string;
  onClose: () => void;
  onApply: (dataUrl: string) => void;
}

type StudioTab =
  | 'filters'
  | 'adjust'
  | 'frames'
  | 'text'
  | 'stickers'
  | 'draw'
  | 'collage'
  | 'crop'
  | 'templates';

type BrushMode = 'solid' | 'highlighter' | 'glow' | 'rainbow' | 'blur' | 'eraser';
type FrameStyle = 'none' | 'polaroid' | 'white' | 'ink' | 'rainbow' | 'pink' | 'double';
type CollageLayout = 'single' | '2x1' | '1x2' | '3panel' | '2x2';
type BubbleStyle = 'plain' | 'pill' | 'outline' | 'glow' | 'speech' | 'thought' | 'shout' | 'banner';

interface TextOverlay {
  id: string;
  text: string;
  xPct: number;
  yPct: number;
  color: string;
  bubble: BubbleStyle;
  fontSize: number;
}

interface StickerOverlay {
  id: string;
  label: string;
  bg: string;
  fg: string;
  rotation: number;
  xPct: number;
  yPct: number;
}

interface FilterPreset {
  id: string;
  label: string;
  swatch: string;
  brightness: number;
  contrast: number;
  saturation: number;
  sepia: number;
  fade: number;
}

const FILTERS: FilterPreset[] = [
  { id: 'natural', label: 'Natural', swatch: 'linear-gradient(135deg,#94A3B8,#E2E8F0)', brightness: 100, contrast: 100, saturation: 100, sepia: 0, fade: 0 },
  { id: 'auto', label: 'Auto Pro', swatch: 'linear-gradient(135deg,#2563EB,#10B981,#F59E0B)', brightness: 105, contrast: 116, saturation: 118, sepia: 0, fade: 0 },
  { id: 'crisp', label: 'Crisp', swatch: 'linear-gradient(135deg,#0F172A,#38BDF8)', brightness: 104, contrast: 124, saturation: 114, sepia: 0, fade: 0 },
  { id: 'vivid', label: 'Vivid', swatch: 'linear-gradient(135deg,#F59E0B,#06B6D4)', brightness: 106, contrast: 116, saturation: 150, sepia: 0, fade: 0 },
  { id: 'pinkblossom', label: 'Pink Bloom', swatch: 'linear-gradient(135deg,#F472B6,#FBCFE8)', brightness: 108, contrast: 106, saturation: 128, sepia: 6, fade: 4 },
  { id: 'rainbowpop', label: 'Prism Pop', swatch: 'linear-gradient(135deg,#EF4444,#F59E0B,#10B981,#3B82F6,#EC4899)', brightness: 108, contrast: 118, saturation: 145, sepia: 0, fade: 0 },
  { id: 'warm', label: 'Golden', swatch: 'linear-gradient(135deg,#D97706,#FDE68A)', brightness: 105, contrast: 108, saturation: 118, sepia: 18, fade: 0 },
  { id: 'cool', label: 'Ocean', swatch: 'linear-gradient(135deg,#1E40AF,#22D3EE)', brightness: 103, contrast: 112, saturation: 94, sepia: 0, fade: 0 },
  { id: 'noir', label: 'Noir B&W', swatch: 'linear-gradient(135deg,#000000,#525252)', brightness: 104, contrast: 138, saturation: 0, sepia: 0, fade: 0 },
  { id: 'highbw', label: 'Ink B&W', swatch: 'linear-gradient(135deg,#0A0A0A 45%,#FFFFFF 55%)', brightness: 110, contrast: 162, saturation: 0, sepia: 0, fade: 0 },
  { id: 'vintage', label: 'Retro', swatch: 'linear-gradient(135deg,#78350F,#D6D3D1)', brightness: 98, contrast: 94, saturation: 76, sepia: 36, fade: 10 },
  { id: 'fade', label: 'Matte Fade', swatch: 'linear-gradient(135deg,#CBD5E1,#F8FAFC)', brightness: 110, contrast: 88, saturation: 85, sepia: 8, fade: 28 },
  { id: 'cinema', label: 'Cinema', swatch: 'linear-gradient(135deg,#0F172A,#EA580C)', brightness: 98, contrast: 128, saturation: 108, sepia: 14, fade: 0 },
];

const FRAMES: Array<{ id: FrameStyle; label: string; preview: string }> = [
  { id: 'none', label: 'None', preview: 'border-dashed border-slate-300 bg-slate-50 dark:bg-slate-800' },
  { id: 'polaroid', label: 'Polaroid', preview: 'border-white border-[4px] border-b-[10px] bg-slate-200 ring-1 ring-black/15' },
  { id: 'white', label: 'Clean White', preview: 'border-white border-[4px] bg-slate-300 ring-1 ring-black/15' },
  { id: 'ink', label: 'Ink Black', preview: 'border-slate-950 border-[4px] bg-slate-200' },
  { id: 'rainbow', label: 'Rainbow', preview: 'bg-gradient-to-tr from-rose-500 via-emerald-400 to-violet-500 p-[3px]' },
  { id: 'pink', label: 'Pink Glow', preview: 'border-pink-500 border-[4px] bg-pink-100' },
  { id: 'double', label: 'Double Line', preview: 'border-double border-[4px] border-slate-900 bg-slate-100' },
];

const STICKERS = [
  { id: 'cmp-study', label: 'STUDY MODE', bg: '#0F172A', fg: '#FFFFFF', rotation: -3 },
  { id: 'cmp-match', label: 'MATCH DAY', bg: '#EA580C', fg: '#FFFFFF', rotation: 5 },
  { id: 'cmp-join', label: 'JOIN US', bg: '#0D9488', fg: '#FFFFFF', rotation: -5 },
  { id: 'cmp-live', label: 'LIVE NOW', bg: '#E11D48', fg: '#FFFFFF', rotation: 0 },
  { id: 'mm-pov', label: 'POV:', bg: '#FFFFFF', fg: '#0F172A', rotation: -2 },
  { id: 'mm-nocap', label: 'NO CAP', bg: '#FACC15', fg: '#0F172A', rotation: 6 },
  { id: 'mm-twist', label: 'PLOT TWIST', bg: '#EC4899', fg: '#FFFFFF', rotation: -5 },
  { id: 'mm-bigbrain', label: 'BIG BRAIN', bg: '#7C3AED', fg: '#FFFFFF', rotation: 4 },
  { id: 'mm-wait', label: 'WAIT FOR IT', bg: '#0F172A', fg: '#FEF08A', rotation: -3 },
  { id: 'mm-gg', label: 'GG WP', bg: '#10B981', fg: '#0F172A', rotation: -6 },
  { id: 'hy-top', label: 'TOP 1%', bg: '#F59E0B', fg: '#0F172A', rotation: 6 },
  { id: 'hy-vip', label: 'VIP PICK', bg: '#9333EA', fg: '#FFFFFF', rotation: -8 },
  { id: 'hy-fire', label: 'MUST SEE', bg: '#F97316', fg: '#FFFFFF', rotation: 3 },
];

const TEMPLATES = [
  { id: 'aurora', label: 'Aurora Campus', grad: ['#1D4ED8', '#0D9488', '#059669'] },
  { id: 'pink', label: 'Sakura Pop', grad: ['#DB2777', '#EC4899', '#FB7185'] },
  { id: 'rainbow', label: 'Prism Burst', grad: ['#EF4444', '#10B981', '#8B5CF6'] },
  { id: 'sunset', label: 'Amber Gold', grad: ['#EA580C', '#D97706', '#0D9488'] },
  { id: 'ocean', label: 'Deep Ocean', grad: ['#0F172A', '#1E40AF', '#06B6D4'] },
  { id: 'midnight', label: 'Midnight Grid', grad: ['#0F172A', '#1E293B', '#0F766E'] },
];

const BRUSHES: Array<{ id: BrushMode; label: string }> = [
  { id: 'solid', label: 'Marker' },
  { id: 'highlighter', label: 'Highlighter' },
  { id: 'glow', label: 'Neon Glow' },
  { id: 'rainbow', label: 'Rainbow' },
  { id: 'blur', label: 'Privacy Blur' },
  { id: 'eraser', label: 'Eraser' },
];

const COLLAGES: Array<{ id: CollageLayout; label: string; slots: number }> = [
  { id: 'single', label: 'Single', slots: 1 },
  { id: '2x1', label: '2×1 Split', slots: 2 },
  { id: '1x2', label: '1×2 Stack', slots: 2 },
  { id: '3panel', label: '3-Panel', slots: 3 },
  { id: '2x2', label: '2×2 Grid', slots: 4 },
];

const STUDIO_TABS: Array<{ id: StudioTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'templates', label: 'Templates', icon: Layers },
  { id: 'filters', label: 'Filters', icon: Sparkles },
  { id: 'adjust', label: 'Adjust', icon: Sliders },
  { id: 'text', label: 'Bubbles', icon: Type },
  { id: 'stickers', label: 'Stickers', icon: Sticker },
  { id: 'frames', label: 'Frames', icon: Frame },
  { id: 'collage', label: 'Collage', icon: Grid2x2 },
  { id: 'crop', label: 'Ratio', icon: Crop },
  { id: 'draw', label: 'Draw', icon: Paintbrush },
];

const CANVAS_SIZE = 720;

export function PhotoStudioModal({
  initialImageUrl,
  title = 'Photo & Story Studio',
  onClose,
  onApply,
}: PhotoStudioModalProps) {
  const [tab, setTab] = useState<StudioTab>('filters');
  const [templateGrad, setTemplateGrad] = useState<string[]>(['#0F172A', '#1E40AF', '#06B6D4']);
  const [collageLayout, setCollageLayout] = useState<CollageLayout>('single');
  const [slotImages, setSlotImages] = useState<Array<string | null>>([initialImageUrl || null, null, null, null]);
  const [loadedImgs, setLoadedImgs] = useState<Array<HTMLImageElement | null>>([null, null, null, null]);

  const [activeFilter, setActiveFilter] = useState<string>('natural');
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturation, setSaturation] = useState(100);
  const [sepia, setSepia] = useState(0);
  const [fade, setFade] = useState(0);

  const [frame, setFrame] = useState<FrameStyle>('none');
  const [aspectRatio, setAspectRatio] = useState<'1:1' | '4:5' | '16:9'>('1:1');

  const [texts, setTexts] = useState<TextOverlay[]>([]);
  const [textDraft, setTextDraft] = useState('');
  const [textColor, setTextColor] = useState('#ffffff');
  const [bubbleStyle, setBubbleStyle] = useState<BubbleStyle>('pill');

  const [stickers, setStickers] = useState<StickerOverlay[]>([]);
  const [dragTarget, setDragTarget] = useState<{ kind: 'text' | 'sticker'; id: string } | null>(null);

  const [brushMode, setBrushMode] = useState<BrushMode>('solid');
  const [brushColor, setBrushColor] = useState('#38bdf8');
  const [brushSize, setBrushSize] = useState(12);
  const [blurRegions, setBlurRegions] = useState<Array<{ x: number; y: number; r: number }>>([]);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawLayerRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const lastDrawPtRef = useRef<{ x: number; y: number } | null>(null);
  const hueRef = useRef(0);
  const fileSlotRef = useRef<number>(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const canvasDims = React.useMemo(() => {
    if (aspectRatio === '4:5') return { w: 600, h: 750 };
    if (aspectRatio === '16:9') return { w: 800, h: 450 };
    return { w: CANVAS_SIZE, h: CANVAS_SIZE };
  }, [aspectRatio]);

  // Load slot image objects whenever slotImages URLs change
  useEffect(() => {
    let cancelled = false;
    slotImages.forEach((src, i) => {
      if (!src) {
        setLoadedImgs((prev) => {
          const next = [...prev];
          next[i] = null;
          return next;
        });
        return;
      }
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (cancelled) return;
        setLoadedImgs((prev) => {
          const next = [...prev];
          next[i] = img;
          return next;
        });
      };
      img.src = src;
    });
    return () => {
      cancelled = true;
    };
  }, [slotImages]);

  // Ensure offscreen draw layer matches dims
  useEffect(() => {
    if (!drawLayerRef.current) {
      drawLayerRef.current = document.createElement('canvas');
    }
    const dl = drawLayerRef.current;
    if (dl.width !== canvasDims.w || dl.height !== canvasDims.h) {
      dl.width = canvasDims.w;
      dl.height = canvasDims.h;
    }
  }, [canvasDims.w, canvasDims.h]);

  const applyFilterPreset = (preset: FilterPreset) => {
    playTap();
    setActiveFilter(preset.id);
    setBrightness(preset.brightness);
    setContrast(preset.contrast);
    setSaturation(preset.saturation);
    setSepia(preset.sepia);
    setFade(preset.fade);
  };

  const renderComposite = useCallback(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const { w, h } = canvasDims;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, w, h);

    // 1. Background Template Gradient
    const grad = ctx.createLinearGradient(0, 0, w, h);
    templateGrad.forEach((c, idx) => grad.addColorStop(idx / Math.max(1, templateGrad.length - 1), c));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // 2. Frame padding calculation
    let padTop = 0;
    let padSide = 0;
    let padBottom = 0;
    if (frame === 'polaroid') {
      padTop = 26;
      padSide = 26;
      padBottom = 88;
    } else if (frame !== 'none') {
      padTop = 24;
      padSide = 24;
      padBottom = 24;
    }

    const innerX = padSide;
    const innerY = padTop;
    const innerW = w - padSide * 2;
    const innerH = h - padTop - padBottom;

    // 3. Draw image slots with filter inside inner rect
    ctx.save();
    ctx.beginPath();
    ctx.rect(innerX, innerY, innerW, innerH);
    ctx.clip();
    ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%) sepia(${sepia}%)`;

    const drawCover = (img: HTMLImageElement | null, rx: number, ry: number, rw: number, rh: number) => {
      if (!img) return;
      const scale = Math.max(rw / img.width, rh / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, rx + (rw - dw) / 2, ry + (rh - dh) / 2, dw, dh);
    };

    const gap = 8;
    if (collageLayout === 'single') {
      drawCover(loadedImgs[0], innerX, innerY, innerW, innerH);
    } else if (collageLayout === '2x1') {
      const half = (innerW - gap) / 2;
      drawCover(loadedImgs[0], innerX, innerY, half, innerH);
      drawCover(loadedImgs[1] || loadedImgs[0], innerX + half + gap, innerY, half, innerH);
    } else if (collageLayout === '1x2') {
      const half = (innerH - gap) / 2;
      drawCover(loadedImgs[0], innerX, innerY, innerW, half);
      drawCover(loadedImgs[1] || loadedImgs[0], innerX, innerY + half + gap, innerW, half);
    } else if (collageLayout === '3panel') {
      const leftW = (innerW - gap) * 0.58;
      const rightW = innerW - gap - leftW;
      const halfH = (innerH - gap) / 2;
      drawCover(loadedImgs[0], innerX, innerY, leftW, innerH);
      drawCover(loadedImgs[1] || loadedImgs[0], innerX + leftW + gap, innerY, rightW, halfH);
      drawCover(loadedImgs[2] || loadedImgs[0], innerX + leftW + gap, innerY + halfH + gap, rightW, halfH);
    } else if (collageLayout === '2x2') {
      const hw = (innerW - gap) / 2;
      const hh = (innerH - gap) / 2;
      drawCover(loadedImgs[0], innerX, innerY, hw, hh);
      drawCover(loadedImgs[1] || loadedImgs[0], innerX + hw + gap, innerY, hw, hh);
      drawCover(loadedImgs[2] || loadedImgs[0], innerX, innerY + hh + gap, hw, hh);
      drawCover(loadedImgs[3] || loadedImgs[0], innerX + hw + gap, innerY + hh + gap, hw, hh);
    }
    ctx.restore();

    // Matte fade wash
    if (fade > 0) {
      ctx.fillStyle = `rgba(241,245,249,${(fade / 100) * 0.45})`;
      ctx.fillRect(innerX, innerY, innerW, innerH);
    }

    // 4. Privacy Blur regions (pixelate mosaic circles!)
    for (const reg of blurRegions) {
      const r = reg.r;
      const sx = Math.max(0, Math.floor(reg.x - r));
      const sy = Math.max(0, Math.floor(reg.y - r));
      const sw = Math.min(w - sx, Math.floor(r * 2));
      const sh = Math.min(h - sy, Math.floor(r * 2));
      if (sw > 4 && sh > 4) {
        const block = 12;
        const imgData = ctx.getImageData(sx, sy, sw, sh);
        for (let py = 0; py < sh; py += block) {
          for (let px = 0; px < sw; px += block) {
            const dx = px + block / 2 - r;
            const dy = py + block / 2 - r;
            if (dx * dx + dy * dy > r * r) continue;
            const idx = (py * sw + px) * 4;
            ctx.fillStyle = `rgb(${imgData.data[idx]},${imgData.data[idx + 1]},${imgData.data[idx + 2]})`;
            ctx.fillRect(sx + px, sy + py, block, block);
          }
        }
      }
    }

    // 5. Freehand Draw Layer
    if (drawLayerRef.current) {
      ctx.drawImage(drawLayerRef.current, 0, 0);
    }

    // 6. Frame Borders
    if (frame !== 'none') {
      ctx.save();
      if (frame === 'polaroid' || frame === 'white') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, padTop);
        ctx.fillRect(0, h - padBottom, w, padBottom);
        ctx.fillRect(0, 0, padSide, h);
        ctx.fillRect(w - padSide, 0, padSide, h);
        if (frame === 'polaroid') {
          ctx.fillStyle = '#334155';
          ctx.font = 'bold 20px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('MADSSAPP STUDIO ✦', w / 2, h - 34);
        }
      } else if (frame === 'ink') {
        ctx.strokeStyle = '#09090b';
        ctx.lineWidth = 48;
        ctx.strokeRect(0, 0, w, h);
      } else if (frame === 'pink') {
        ctx.strokeStyle = '#ec4899';
        ctx.lineWidth = 44;
        ctx.strokeRect(0, 0, w, h);
      } else if (frame === 'rainbow') {
        const rg = ctx.createLinearGradient(0, 0, w, h);
        rg.addColorStop(0, '#ef4444');
        rg.addColorStop(0.35, '#10b981');
        rg.addColorStop(0.7, '#3b82f6');
        rg.addColorStop(1, '#8b5cf6');
        ctx.strokeStyle = rg;
        ctx.lineWidth = 44;
        ctx.strokeRect(0, 0, w, h);
      } else if (frame === 'double') {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(0, 0, w, padTop);
        ctx.fillRect(0, h - padBottom, w, padBottom);
        ctx.fillRect(0, 0, padSide, h);
        ctx.fillRect(w - padSide, 0, padSide, h);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 5;
        ctx.strokeRect(10, 10, w - 20, h - 20);
        ctx.strokeRect(20, 20, w - 40, h - 40);
      }
      ctx.restore();
    }

    // 7. Stickers
    for (const st of stickers) {
      ctx.save();
      const sx = (st.xPct / 100) * w;
      const sy = (st.yPct / 100) * h;
      ctx.translate(sx, sy);
      ctx.rotate((st.rotation * Math.PI) / 180);
      ctx.font = '900 24px "Plus Jakarta Sans", sans-serif';
      const tw = ctx.measureText(st.label).width;
      const bw = tw + 34;
      const bh = 44;
      ctx.fillStyle = st.bg;
      ctx.beginPath();
      ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 12);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = st.fg;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(st.label, 0, 1);
      ctx.restore();
    }

    // 8. Text Bubbles
    for (const tx of texts) {
      ctx.save();
      const x = (tx.xPct / 100) * w;
      const y = (tx.yPct / 100) * h;
      ctx.font = `800 ${tx.fontSize}px "Plus Jakarta Sans", sans-serif`;
      const tw = ctx.measureText(tx.text).width;
      const bw = tw + 38;
      const bh = tx.fontSize + 24;

      if (tx.bubble === 'banner') {
        ctx.fillStyle = 'rgba(15,23,42,0.85)';
        ctx.fillRect(0, y - bh / 2, w, bh);
      } else if (tx.bubble === 'pill' || tx.bubble === 'speech' || tx.bubble === 'thought' || tx.bubble === 'shout') {
        ctx.fillStyle = tx.bubble === 'shout' ? '#facc15' : 'rgba(15,23,42,0.84)';
        ctx.beginPath();
        ctx.roundRect(x - bw / 2, y - bh / 2, bw, bh, tx.bubble === 'shout' ? 6 : 22);
        ctx.fill();
        if (tx.bubble === 'speech') {
          ctx.beginPath();
          ctx.moveTo(x - 10, y + bh / 2);
          ctx.lineTo(x - 22, y + bh / 2 + 16);
          ctx.lineTo(x + 8, y + bh / 2);
          ctx.fill();
        }
      } else if (tx.bubble === 'glow') {
        ctx.shadowColor = tx.color;
        ctx.shadowBlur = 18;
      }

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (tx.bubble === 'outline') {
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 6;
        ctx.strokeText(tx.text, x, y);
      }
      ctx.fillStyle = tx.bubble === 'shout' ? '#0f172a' : tx.color;
      ctx.fillText(tx.text, x, y);
      ctx.restore();
    }
  }, [
    aspectRatio,
    blurRegions,
    brightness,
    canvasDims,
    collageLayout,
    contrast,
    fade,
    frame,
    loadedImgs,
    saturation,
    sepia,
    stickers,
    templateGrad,
    texts,
  ]);

  useEffect(() => {
    renderComposite();
  }, [renderComposite]);

  const getCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return { x: 0, y: 0, xPct: 50, yPct: 50 };
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    return {
      x,
      y,
      xPct: Math.max(5, Math.min(95, (x / canvas.width) * 100)),
      yPct: Math.max(5, Math.min(95, (y / canvas.height) * 100)),
    };
  };

  const paintStep = (pt: { x: number; y: number }, prev: { x: number; y: number } | null) => {
    if (brushMode === 'blur') {
      setBlurRegions((r) => [...r.slice(-80), { x: pt.x, y: pt.y, r: Math.max(16, brushSize * 1.4) }]);
      return;
    }
    const dl = drawLayerRef.current;
    if (!dl) return;
    const dctx = dl.getContext('2d');
    if (!dctx) return;

    dctx.save();
    dctx.lineCap = 'round';
    dctx.lineJoin = 'round';
    dctx.lineWidth = brushMode === 'highlighter' ? brushSize * 1.8 : brushSize;

    if (brushMode === 'eraser') {
      dctx.globalCompositeOperation = 'destination-out';
      dctx.strokeStyle = '#000';
    } else if (brushMode === 'highlighter') {
      dctx.globalAlpha = 0.35;
      dctx.strokeStyle = brushColor;
    } else if (brushMode === 'glow') {
      dctx.shadowColor = brushColor;
      dctx.shadowBlur = 16;
      dctx.strokeStyle = '#ffffff';
    } else if (brushMode === 'rainbow') {
      hueRef.current = (hueRef.current + 12) % 360;
      dctx.strokeStyle = `hsl(${hueRef.current}, 95%, 56%)`;
    } else {
      dctx.strokeStyle = brushColor;
    }

    dctx.beginPath();
    dctx.moveTo(prev ? prev.x : pt.x, prev ? prev.y : pt.y);
    dctx.lineTo(pt.x, pt.y);
    dctx.stroke();
    dctx.restore();
    renderComposite();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getCanvasCoords(e);
    if (tab === 'draw') {
      isDrawingRef.current = true;
      lastDrawPtRef.current = { x: pt.x, y: pt.y };
      paintStep({ x: pt.x, y: pt.y }, null);
      return;
    }
    // Check sticker or text hit to drag
    for (let i = texts.length - 1; i >= 0; i--) {
      if (Math.hypot(texts[i].xPct - pt.xPct, texts[i].yPct - pt.yPct) < 14) {
        setDragTarget({ kind: 'text', id: texts[i].id });
        return;
      }
    }
    for (let i = stickers.length - 1; i >= 0; i--) {
      if (Math.hypot(stickers[i].xPct - pt.xPct, stickers[i].yPct - pt.yPct) < 14) {
        setDragTarget({ kind: 'sticker', id: stickers[i].id });
        return;
      }
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getCanvasCoords(e);
    if (tab === 'draw' && isDrawingRef.current) {
      paintStep({ x: pt.x, y: pt.y }, lastDrawPtRef.current);
      lastDrawPtRef.current = { x: pt.x, y: pt.y };
      return;
    }
    if (dragTarget) {
      if (dragTarget.kind === 'text') {
        setTexts((prev) => prev.map((t) => (t.id === dragTarget.id ? { ...t, xPct: pt.xPct, yPct: pt.yPct } : t)));
      } else {
        setStickers((prev) => prev.map((s) => (s.id === dragTarget.id ? { ...s, xPct: pt.xPct, yPct: pt.yPct } : s)));
      }
    }
  };

  const handlePointerUp = () => {
    isDrawingRef.current = false;
    lastDrawPtRef.current = null;
    setDragTarget(null);
  };

  const handlePickSlotFile = (slotIndex: number) => {
    fileSlotRef.current = slotIndex;
    fileInputRef.current?.click();
  };

  const onFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result || '');
      if (url) {
        setSlotImages((prev) => {
          const next = [...prev];
          next[fileSlotRef.current] = url;
          return next;
        });
      }
    };
    reader.readAsDataURL(f);
    e.target.value = '';
  };

  const handleExport = () => {
    renderComposite();
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    let q = 0.86;
    let out = canvas.toDataURL('image/jpeg', q);
    while (out.length > 340000 && q > 0.35) {
      q -= 0.12;
      out = canvas.toDataURL('image/jpeg', q);
    }
    playSend();
    onApply(out);
    onClose();
  };

  const activeSlotsCount = COLLAGES.find((c) => c.id === collageLayout)?.slots ?? 1;

  return (
    <div className="fixed inset-0 z-[105] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4">
      <div className="w-full max-w-5xl bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden flex flex-col max-h-[94vh]">
        {/* Header */}
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50 dark:bg-slate-950">
          <div className="flex items-center gap-2">
            <span className="h-8 w-8 rounded-xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-white flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-sm font-black text-slate-900 dark:text-white">{title}</h2>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                Filters · Stickers · Collages · Polaroid Frames · Privacy Blur Brush
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black flex items-center gap-1.5 shadow-md cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" /> Use Photo
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Studio"
              className="p-2 rounded-xl bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main Workspace */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] overflow-y-auto">
          {/* Left Canvas Preview */}
          <div className="bg-slate-950 p-4 flex flex-col items-center justify-center gap-3">
            <canvas
              ref={previewCanvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
              className="max-w-full max-h-[50vh] lg:max-h-[64vh] w-auto h-auto rounded-2xl shadow-2xl border border-white/10 touch-none cursor-crosshair"
            />
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => handlePickSlotFile(0)}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-cyan-400" /> Load Photo
              </button>
              <button
                type="button"
                onClick={() => {
                  const dl = drawLayerRef.current;
                  if (dl) dl.getContext('2d')?.clearRect(0, 0, dl.width, dl.height);
                  setBlurRegions([]);
                  setTexts([]);
                  setStickers([]);
                  playTap();
                }}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Clear Layers
              </button>
            </div>
            <p className="text-[11px] text-slate-400 text-center">
              {tab === 'draw'
                ? brushMode === 'blur'
                  ? 'Privacy Blur active — drag over faces or IDs to pixelate them.'
                  : `Drawing with ${brushMode} brush directly on canvas.`
                : 'Drag any added text bubble or sticker to reposition it.'}
            </p>
          </div>

          {/* Right 9-Tab Controls */}
          <div className="flex flex-col border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <div className="grid grid-cols-3 border-b border-slate-200 dark:border-slate-800">
              {STUDIO_TABS.map((t) => {
                const Icon = t.icon;
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      playTap();
                      setTab(t.id);
                    }}
                    className={`py-2.5 px-2 flex items-center justify-center gap-1 text-[11px] font-bold border-b-2 transition-colors cursor-pointer ${
                      active
                        ? 'border-indigo-600 text-indigo-600 dark:text-cyan-400 bg-indigo-50/60 dark:bg-slate-800'
                        : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="p-4 space-y-4 overflow-y-auto flex-1">
              {tab === 'templates' && (
                <div className="grid grid-cols-2 gap-2.5">
                  {TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => {
                        playTap();
                        setTemplateGrad(tpl.grad);
                      }}
                      className="p-3 rounded-2xl border border-slate-200 dark:border-slate-700 text-left flex items-center gap-2.5 hover:border-indigo-500 cursor-pointer"
                    >
                      <span
                        className="w-9 h-9 rounded-xl shrink-0"
                        style={{ background: `linear-gradient(135deg, ${tpl.grad.join(', ')})` }}
                      />
                      <span className="text-xs font-bold text-slate-900 dark:text-white">{tpl.label}</span>
                    </button>
                  ))}
                </div>
              )}

              {tab === 'filters' && (
                <div className="grid grid-cols-3 gap-2">
                  {FILTERS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => applyFilterPreset(f)}
                      className={`p-2 rounded-2xl border text-center cursor-pointer transition ${
                        activeFilter === f.id
                          ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50'
                          : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <div className="h-8 rounded-xl mb-1.5" style={{ background: f.swatch }} />
                      <span className="text-[11px] font-bold text-slate-800 dark:text-slate-100">{f.label}</span>
                    </button>
                  ))}
                </div>
              )}

              {tab === 'adjust' && (
                <div className="space-y-3">
                  {[
                    { label: 'Brightness', val: brightness, min: 50, max: 160, set: setBrightness },
                    { label: 'Contrast', val: contrast, min: 50, max: 180, set: setContrast },
                    { label: 'Saturation', val: saturation, min: 0, max: 200, set: setSaturation },
                    { label: 'Warm Sepia', val: sepia, min: 0, max: 100, set: setSepia },
                    { label: 'Matte Fade', val: fade, min: 0, max: 60, set: setFade },
                  ].map((s) => (
                    <label key={s.label} className="block space-y-1">
                      <div className="flex justify-between text-xs font-bold text-slate-700 dark:text-slate-200">
                        <span>{s.label}</span>
                        <span>{s.val}%</span>
                      </div>
                      <input
                        type="range"
                        min={s.min}
                        max={s.max}
                        value={s.val}
                        onChange={(e) => s.set(Number(e.target.value))}
                        className="w-full accent-indigo-600"
                      />
                    </label>
                  ))}
                </div>
              )}

              {tab === 'frames' && (
                <div className="grid grid-cols-3 gap-2.5">
                  {FRAMES.map((fr) => (
                    <button
                      key={fr.id}
                      type="button"
                      onClick={() => {
                        playTap();
                        setFrame(fr.id);
                      }}
                      className={`p-2 rounded-2xl border text-center cursor-pointer ${
                        frame === fr.id
                          ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50'
                          : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <div className={`h-10 rounded-lg mb-1.5 ${fr.preview}`} />
                      <span className="text-[11px] font-bold text-slate-800 dark:text-slate-100">{fr.label}</span>
                    </button>
                  ))}
                </div>
              )}

              {tab === 'text' && (
                <div className="space-y-3">
                  <div className="flex gap-2">
                    <input
                      value={textDraft}
                      onChange={(e) => setTextDraft(e.target.value)}
                      placeholder="Add caption bubble..."
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-semibold"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!textDraft.trim()) return;
                        playTap();
                        setTexts((prev) => [
                          ...prev,
                          {
                            id: `${Date.now()}`,
                            text: textDraft.trim(),
                            xPct: 50,
                            yPct: 50,
                            color: textColor,
                            bubble: bubbleStyle,
                            fontSize: 34,
                          },
                        ]);
                        setTextDraft('');
                      }}
                      className="px-3 py-2 rounded-xl bg-indigo-600 text-white text-xs font-black cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(['plain', 'pill', 'outline', 'glow', 'speech', 'thought', 'shout', 'banner'] as BubbleStyle[]).map(
                      (b) => (
                        <button
                          key={b}
                          type="button"
                          onClick={() => setBubbleStyle(b)}
                          className={`py-1.5 rounded-lg text-[10px] font-bold capitalize border cursor-pointer ${
                            bubbleStyle === b
                              ? 'bg-indigo-600 text-white border-indigo-600'
                              : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          {b}
                        </button>
                      )
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {['#ffffff', '#fde047', '#38bdf8', '#f472b6', '#34d399', '#0f172a'].map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setTextColor(c)}
                        className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                          textColor === c ? 'border-indigo-500 scale-110' : 'border-slate-300'
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
              )}

              {tab === 'stickers' && (
                <div className="flex flex-wrap gap-2">
                  {STICKERS.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        playTap();
                        setStickers((prev) => [
                          ...prev,
                          {
                            id: `${Date.now()}_${st.id}`,
                            label: st.label,
                            bg: st.bg,
                            fg: st.fg,
                            rotation: st.rotation,
                            xPct: 30 + ((prev.length * 13) % 40),
                            yPct: 25 + ((prev.length * 15) % 50),
                          },
                        ]);
                      }}
                      className="px-3 py-1.5 rounded-xl text-xs font-black shadow-sm cursor-pointer hover:scale-105 transition"
                      style={{ backgroundColor: st.bg, color: st.fg }}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              )}

              {tab === 'collage' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-2">
                    {COLLAGES.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          playTap();
                          setCollageLayout(c.id);
                        }}
                        className={`py-2 px-2 rounded-xl border text-xs font-bold cursor-pointer ${
                          collageLayout === c.id
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {Array.from({ length: activeSlotsCount }).map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handlePickSlotFile(idx)}
                        className="p-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 hover:border-indigo-500 cursor-pointer"
                      >
                        <ImageIcon className="w-3.5 h-3.5 text-indigo-500" />
                        Slot {idx + 1} {slotImages[idx] ? '✓' : ''}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {tab === 'crop' && (
                <div className="grid grid-cols-3 gap-2">
                  {(['1:1', '4:5', '16:9'] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => {
                        playTap();
                        setAspectRatio(r);
                      }}
                      className={`py-3 rounded-xl border text-xs font-black cursor-pointer ${
                        aspectRatio === r
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              )}

              {tab === 'draw' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-2">
                    {BRUSHES.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => {
                          playTap();
                          setBrushMode(b.id);
                        }}
                        className={`py-2 px-2 rounded-xl border text-xs font-bold cursor-pointer flex items-center justify-center gap-1 ${
                          brushMode === b.id
                            ? b.id === 'blur'
                              ? 'bg-amber-500 text-slate-950 border-amber-500'
                              : 'bg-indigo-600 text-white border-indigo-600'
                            : 'border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {b.id === 'eraser' && <Eraser className="w-3 h-3" />}
                        {b.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    {['#38bdf8', '#f43f5e', '#facc15', '#22c55e', '#a855f7', '#ffffff'].map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setBrushColor(c)}
                        className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                          brushColor === c ? 'border-indigo-500 scale-110' : 'border-slate-300'
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                  <label className="block space-y-1">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      Brush Size: {brushSize}px
                    </span>
                    <input
                      type="range"
                      min={4}
                      max={36}
                      value={brushSize}
                      onChange={(e) => setBrushSize(Number(e.target.value))}
                      className="w-full accent-indigo-600"
                    />
                  </label>
                </div>
              )}
            </div>
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={onFileSelected}
          className="hidden"
        />
      </div>
    </div>
  );
}
