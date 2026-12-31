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
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, scene.bgStart || '#1e1b4b');
  grad.addColorStop(1, scene.bgEnd || '#0d9488');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const accent = scene.accent || '#fbbf24';

  // Animated background motif
  ctx.save();
  if (scene.visualMotif === 'orbs') {
    for (let i = 0; i < 6; i++) {
      const px = w * (0.15 + ((i * 0.17 + localT * 0.04) % 0.8));
      const py = h * (0.2 + 0.55 * (0.5 + 0.5 * Math.sin(localT * 2.2 + i * 1.3)));
      const rad = Math.min(w, h) * (0.08 + (i % 3) * 0.05);
      const rg = ctx.createRadialGradient(px, py, 0, px, py, rad);
      rg.addColorStop(0, `${accent}44`);
      rg.addColorStop(1, `${accent}00`);
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (scene.visualMotif === 'waves') {
    ctx.strokeStyle = `${accent}40`;
    ctx.lineWidth = 4;
    for (let band = 0; band < 4; band++) {
      ctx.beginPath();
      const baseY = h * (0.28 + band * 0.16);
      for (let x = 0; x <= w; x += 24) {
        const y = baseY + Math.sin(x * 0.012 + localT * 3 + band) * 28;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  } else if (scene.visualMotif === 'rays') {
    ctx.translate(w / 2, h * 0.36);
    ctx.rotate(localT * 0.25);
    ctx.fillStyle = `${accent}1a`;
    for (let i = 0; i < 12; i++) {
      ctx.rotate((Math.PI * 2) / 12);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-22, -Math.max(w, h));
      ctx.lineTo(22, -Math.max(w, h));
      ctx.closePath();
      ctx.fill();
    }
  } else {
    ctx.fillStyle = `${accent}aa`;
    for (let i = 0; i < 24; i++) {
      const sx = ((i * 173) % 100) * (w / 100);
      const sy = (((i * 89) + localT * 45) % 100) * (h / 100);
      const sr = 2 + (i % 4);
      ctx.globalAlpha = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(localT * 5 + i));
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Soft fade/slide-in per scene
  const fadeIn = Math.min(1, localT / 0.16);
  const fadeOut = Math.min(1, (1 - localT) / 0.14);
  const alpha = Math.max(0, Math.min(fadeIn, fadeOut));
  const yOffset = (1 - fadeIn) * 28;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(0, yOffset);

  // Badge top-left
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.roundRect(36, 36, Math.min(260, w - 72), 38, 19);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 16px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`MORK VIDEO · ${sceneIndex + 1}/${totalScenes}`, 54, 55);

  // Center Emoji Hero Ring
  const heroSize = Math.min(w, h) * 0.2;
  const centerX = w / 2;
  const centerY = h * 0.36;
  const pulse = 1 + Math.sin(localT * Math.PI * 2) * 0.04;
  ctx.fillStyle = `${accent}26`;
  ctx.beginPath();
  ctx.arc(centerX, centerY, heroSize * 0.78 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = `${accent}99`;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.font = `${Math.round(heroSize * 0.72)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(scene.emoji || '✨', centerX, centerY + 4);

  // Title
  ctx.fillStyle = '#ffffff';
  const titleFontSize = Math.round(Math.min(w, h) * 0.068);
  ctx.font = `800 ${titleFontSize}px system-ui, -apple-system, sans-serif`;
  const titleLines = wrapCanvasText(ctx, scene.title || planTitle, w - 88, 2);
  let y = h * 0.58;
  for (const line of titleLines) {
    ctx.fillText(line, centerX, y);
    y += titleFontSize * 1.18;
  }

  // Caption
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  const capFontSize = Math.round(Math.min(w, h) * 0.036);
  ctx.font = `500 ${capFontSize}px system-ui, -apple-system, sans-serif`;
  const capLines = wrapCanvasText(ctx, scene.caption || '', w - 104, 3);
  y += 14;
  for (const line of capLines) {
    ctx.fillText(line, centerX, y);
    y += capFontSize * 1.35;
  }
  ctx.restore();

  // Bottom progress bar
  const pad = 36;
  const barY = h - 38;
  const barW = w - pad * 2;
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.roundRect(pad, barY, barW, 8, 4);
  ctx.fill();
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.roundRect(pad, barY, Math.max(8, barW * globalT), 8, 4);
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

  const sceneDurations = plan.scenes.map((s) => Math.max(1.5, Math.min(2.5, s.durationSec || 2)));
  const totalSec = sceneDurations.reduce((acc, d) => acc + d, 0);
  const fps = 18;
  const stream = canvas.captureStream(fps);
  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 1_100_000 });
  const chunks: BlobPart[] = [];

  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const done = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
    recorder.onerror = () => reject(new Error('Failed to render video clip.'));
  });

  recorder.start(100);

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
