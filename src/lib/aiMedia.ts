export const AI_DAILY_IMAGE_LIMIT = 3;
export const AI_DAILY_VIDEO_LIMIT = 3;

export type AiMediaAspectRatio = '1:1' | '16:9' | '9:16';

export interface GeneratedVideoScene {
  id: string;
  title: string;
  caption: string;
  narration: string;
  emoji: string;
  visualMotif: 'orbs' | 'waves' | 'stars' | 'grid' | 'rays';
  bgStart: string;
  bgEnd: string;
  accent: string;
  durationSec: number;
}

export interface GeneratedVideoPlan {
  title: string;
  style: string;
  aspectRatio: AiMediaAspectRatio;
  scenes: GeneratedVideoScene[];
}

export function svgToSafeDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export async function svgToPngDataUrl(
  svg: string,
  aspectRatio: AiMediaAspectRatio = '1:1'
): Promise<string> {
  const dims =
    aspectRatio === '16:9'
      ? { w: 1280, h: 720 }
      : aspectRatio === '9:16'
        ? { w: 720, h: 1280 }
        : { w: 1024, h: 1024 };

  const safeUrl = svgToSafeDataUrl(svg);
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not render image preview.'));
    el.src = safeUrl;
  });

  const canvas = document.createElement('canvas');
  canvas.width = dims.w;
  canvas.height = dims.h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable.');
  ctx.drawImage(img, 0, 0, dims.w, dims.h);
  return canvas.toDataURL('image/png');
}

function pickSupportedVideoMime(): string {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return '';
  }
  const candidates = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
    'video/mp4',
  ];
  for (const mime of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(mime)) return mime;
    } catch {
      // continue checking fallbacks
    }
  }
  return '';
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3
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

function drawSceneFrame(
  ctx: CanvasRenderingContext2D,
  scene: GeneratedVideoScene,
  w: number,
  h: number,
  localT: number,
  globalT: number,
  sceneIndex: number,
  totalScenes: number,
  planTitle: string
) {
  const accent = scene.accent || '#fbbf24';

  // Animated diagonal gradient backdrop with subtle Ken-Burns drift
  const shiftX = Math.sin(localT * Math.PI) * w * 0.08;
  const grad = ctx.createLinearGradient(shiftX, 0, w - shiftX, h);
  grad.addColorStop(0, scene.bgStart || '#1e1b4b');
  grad.addColorStop(1, scene.bgEnd || '#0d9488');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Soft pulsing nebula core glow
  const coreY = h * 0.36;
  const coreGrad = ctx.createRadialGradient(
    w / 2,
    coreY,
    0,
    w / 2,
    coreY,
    Math.max(w, h) * (0.48 + Math.sin(localT * Math.PI * 2) * 0.05)
  );
  coreGrad.addColorStop(0, `${accent}44`);
  coreGrad.addColorStop(0.55, `${accent}14`);
  coreGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = coreGrad;
  ctx.fillRect(0, 0, w, h);

  // Animated background motif (5 distinct cinematic layers)
  ctx.save();
  if (scene.visualMotif === 'orbs') {
    for (let i = 0; i < 8; i++) {
      const px = w * (0.12 + ((i * 0.14 + localT * 0.06) % 0.86));
      const py = h * (0.18 + 0.58 * (0.5 + 0.5 * Math.sin(localT * 2.6 + i * 1.15)));
      const rad = Math.min(w, h) * (0.07 + (i % 3) * 0.045);
      const rg = ctx.createRadialGradient(px, py, 0, px, py, rad);
      rg.addColorStop(0, `${accent}66`);
      rg.addColorStop(1, `${accent}00`);
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (scene.visualMotif === 'waves') {
    for (let band = 0; band < 5; band++) {
      ctx.strokeStyle = `${accent}${band % 2 === 0 ? '55' : '33'}`;
      ctx.lineWidth = band === 0 ? 5 : 3;
      ctx.beginPath();
      const baseY = h * (0.24 + band * 0.13);
      for (let x = 0; x <= w; x += 20) {
        const y = baseY + Math.sin(x * 0.013 + localT * 4.2 + band * 0.9) * (24 + band * 4);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  } else if (scene.visualMotif === 'grid') {
    const horizon = h * 0.54;
    ctx.strokeStyle = `${accent}55`;
    ctx.lineWidth = 1.6;
    for (let i = -5; i <= 5; i++) {
      ctx.beginPath();
      ctx.moveTo(w / 2, horizon);
      ctx.lineTo(w / 2 + i * (w * 0.22), h);
      ctx.stroke();
    }
    const scroll = (localT * 3) % 1;
    for (let j = 0; j < 7; j++) {
      const f = Math.pow((j + scroll) / 7, 1.65);
      const ly = horizon + f * (h - horizon);
      ctx.globalAlpha = 0.18 + f * 0.58;
      ctx.beginPath();
      ctx.moveTo(0, ly);
      ctx.lineTo(w, ly);
      ctx.stroke();
    }
  } else if (scene.visualMotif === 'rays') {
    ctx.translate(w / 2, coreY);
    ctx.rotate(localT * 0.45);
    ctx.fillStyle = `${accent}24`;
    for (let i = 0; i < 14; i++) {
      ctx.rotate((Math.PI * 2) / 14);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-20, -Math.max(w, h));
      ctx.lineTo(20, -Math.max(w, h));
      ctx.closePath();
      ctx.fill();
    }
  } else {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 36; i++) {
      const sx = ((i * 173 + sceneIndex * 41) % 100) * (w / 100);
      const sy = (((i * 89) + localT * 75) % 100) * (h / 100);
      const sr = 1.5 + (i % 4);
      ctx.globalAlpha = 0.22 + 0.6 * (0.5 + 0.5 * Math.sin(localT * 6 + i));
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Subtle cinematic vignette
  const vig = ctx.createRadialGradient(
    w / 2,
    h / 2,
    Math.min(w, h) * 0.25,
    w / 2,
    h / 2,
    Math.max(w, h) * 0.72
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.42)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  // Smooth cross-dissolve & subtle kinetic scale per scene
  const fadeIn = Math.min(1, localT / 0.14);
  const fadeOut = Math.min(1, (1 - localT) / 0.12);
  const alpha = Math.max(0, Math.min(fadeIn, fadeOut));
  const easeOut = 1 - Math.pow(1 - fadeIn, 3);
  const yOffset = (1 - easeOut) * 26;
  const heroZoom = 0.94 + localT * 0.1;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(0, yOffset);

  // Top-left studio badge
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath();
  ctx.roundRect(28, 26, Math.min(235, w - 56), 34, 17);
  ctx.fill();
  ctx.strokeStyle = `${accent}88`;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 13px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`NEO STUDIO  ·  ${sceneIndex + 1}/${totalScenes}`, 44, 43);

  // Center luminous hero ring + emoji
  const heroSize = Math.min(w, h) * 0.2 * heroZoom;
  const centerX = w / 2;
  ctx.fillStyle = `${accent}26`;
  ctx.beginPath();
  ctx.arc(centerX, coreY, heroSize * 0.82, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = `${accent}cc`;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(centerX, coreY, heroSize * 0.98, localT * Math.PI * 2, localT * Math.PI * 2 + Math.PI * 1.15);
  ctx.stroke();

  ctx.font = `${Math.round(heroSize * 0.72)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(scene.emoji || '✨', centerX, coreY + 4);

  // Glassmorphism caption card
  const cardPad = Math.max(26, w * 0.06);
  const cardW = w - cardPad * 2;
  const cardTop = h * 0.56;
  const cardH = Math.min(h * 0.34, 220);
  ctx.fillStyle = 'rgba(9, 13, 28, 0.56)';
  ctx.beginPath();
  ctx.roundRect(cardPad, cardTop, cardW, cardH, 24);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Left accent bar inside caption card
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.roundRect(cardPad + 16, cardTop + 22, 5, cardH - 44, 3);
  ctx.fill();

  // Crisp title
  ctx.fillStyle = '#ffffff';
  const titleFontSize = Math.round(Math.min(w, h) * 0.064);
  ctx.font = `800 ${titleFontSize}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = 'left';
  const textX = cardPad + 36;
  const textMaxW = cardW - 56;
  const titleLines = wrapCanvasText(ctx, scene.title || planTitle, textMaxW, 2);
  let y = cardTop + 44;
  for (const line of titleLines) {
    ctx.fillText(line, textX, y);
    y += titleFontSize * 1.16;
  }

  // Crisp caption
  ctx.fillStyle = 'rgba(226,232,240,0.92)';
  const capFontSize = Math.round(Math.min(w, h) * 0.036);
  ctx.font = `500 ${capFontSize}px system-ui, -apple-system, sans-serif`;
  const capLines = wrapCanvasText(ctx, scene.caption || '', textMaxW, 3);
  y += 8;
  for (const line of capLines) {
    ctx.fillText(line, textX, y);
    y += capFontSize * 1.3;
  }
  ctx.restore();

  // Bottom progress bar
  const pad = 28;
  const barY = h - 26;
  const barW = w - pad * 2;
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.roundRect(pad, barY, barW, 6, 3);
  ctx.fill();
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.roundRect(pad, barY, Math.max(8, barW * globalT), 6, 3);
  ctx.fill();
}

export async function renderStoryboardToWebm(
  plan: GeneratedVideoPlan,
  onProgress?: (pct: number) => void
): Promise<{ blobUrl: string; mimeType: string; durationSec: number }> {
  const mimeType = pickSupportedVideoMime();
  if (!mimeType) {
    throw new Error('Your browser does not support video recording. Try Chrome, Edge, or Firefox.');
  }
  const dims =
    plan.aspectRatio === '16:9'
      ? { w: 854, h: 480 }
      : plan.aspectRatio === '9:16'
        ? { w: 480, h: 854 }
        : { w: 640, h: 640 };

  const canvas = document.createElement('canvas');
  canvas.width = dims.w;
  canvas.height = dims.h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable.');

  // Snappy 1.6s per scene (~6.4s total reel) so video encodes fast and feels punchy
  const sceneDurations = plan.scenes.map((s) => Math.max(1.4, Math.min(2.0, s.durationSec ? Math.min(1.6, s.durationSec) : 1.6)));
  const totalSec = sceneDurations.reduce((acc, d) => acc + d, 0);
  const fps = 24;
  const stream = canvas.captureStream(fps);
  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 2_400_000 });
  const chunks: BlobPart[] = [];

  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const done = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
    recorder.onerror = () => reject(new Error('Failed to render video clip.'));
  });

  recorder.start(80);

  const startMs = performance.now();
  const totalMs = totalSec * 1000;
  const frameIntervalMs = 1000 / fps;

  await new Promise<void>((resolve) => {
    const tick = () => {
      const elapsed = performance.now() - startMs;
      const globalT = Math.min(1, elapsed / totalMs);
      onProgress?.(Math.round(globalT * 100));

      let cursorMs = 0;
      let activeIdx = plan.scenes.length - 1;
      let localT = 1;
      for (let i = 0; i < plan.scenes.length; i++) {
        const durMs = sceneDurations[i] * 1000;
        if (elapsed <= cursorMs + durMs || i === plan.scenes.length - 1) {
          activeIdx = i;
          localT = Math.min(1, Math.max(0, (elapsed - cursorMs) / durMs));
          break;
        }
        cursorMs += durMs;
      }

      drawSceneFrame(
        ctx,
        plan.scenes[activeIdx],
        dims.w,
        dims.h,
        localT,
        globalT,
        activeIdx,
        plan.scenes.length,
        plan.title
      );

      if (elapsed >= totalMs) {
        resolve();
      } else {
        window.setTimeout(tick, frameIntervalMs);
      }
    };
    tick();
  });

  recorder.stop();
  const blob = await done;
  stream.getTracks().forEach((t) => t.stop());
  const blobUrl = URL.createObjectURL(blob);
  return { blobUrl, mimeType, durationSec: totalSec };
}
