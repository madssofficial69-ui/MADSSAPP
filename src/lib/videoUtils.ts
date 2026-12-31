export interface ParsedVideoSource {
  type: 'direct' | 'iframe' | 'invalid';
  src: string;
  provider: 'upload' | 'mp4' | 'youtube' | 'vimeo' | 'drive' | 'link';
}

export function isSafeHttpUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function parseVideoSource(videoUrl?: string, videoDataUrl?: string): ParsedVideoSource {
  if (videoDataUrl && videoDataUrl.startsWith('data:video/')) {
    return { type: 'direct', src: videoDataUrl, provider: 'upload' };
  }
  const raw = (videoUrl ?? '').trim();
  if (!raw || !isSafeHttpUrl(raw)) {
    return { type: 'invalid', src: '', provider: 'link' };
  }
  try {
    const url = new URL(raw);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();

    // YouTube standard, shorts, embed, and short links
    if (host === 'youtu.be') {
      const id = url.pathname.split('/').filter(Boolean)[0];
      if (id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
        return {
          type: 'iframe',
          src: `https://www.youtube-nocookie.com/embed/${id}?rel=0`,
          provider: 'youtube',
        };
      }
    }
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      let id = url.searchParams.get('v') ?? '';
      if (!id && url.pathname.startsWith('/shorts/')) {
        id = url.pathname.split('/')[2] ?? '';
      }
      if (!id && url.pathname.startsWith('/embed/')) {
        id = url.pathname.split('/')[2] ?? '';
      }
      if (id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
        return {
          type: 'iframe',
          src: `https://www.youtube-nocookie.com/embed/${id}?rel=0`,
          provider: 'youtube',
        };
      }
    }

    // Vimeo
    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const parts = url.pathname.split('/').filter(Boolean);
      const id = parts[parts.length - 1] ?? '';
      if (/^\d{5,15}$/.test(id)) {
        return {
          type: 'iframe',
          src: `https://player.vimeo.com/video/${id}`,
          provider: 'vimeo',
        };
      }
    }

    // Google Drive preview link
    if (host === 'drive.google.com') {
      const match = url.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
      if (match?.[1]) {
        return {
          type: 'iframe',
          src: `https://drive.google.com/file/d/${match[1]}/preview`,
          provider: 'drive',
        };
      }
    }

    // Direct video files
    if (/\.(mp4|webm|ogg|mov|m4v)(\?.*)?$/i.test(url.pathname + url.search)) {
      return { type: 'direct', src: raw, provider: 'mp4' };
    }

    return { type: 'direct', src: raw, provider: 'link' };
  } catch {
    return { type: 'invalid', src: '', provider: 'link' };
  }
}

export function formatVideoDuration(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds || 0));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function probeVideoDuration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    const cleanup = () => {
      URL.revokeObjectURL(objectUrl);
      video.removeAttribute('src');
    };
    video.onloadedmetadata = () => {
      const dur = Number.isFinite(video.duration) ? Math.round(video.duration) : 0;
      cleanup();
      resolve(dur);
    };
    video.onerror = () => {
      cleanup();
      reject(new Error('Could not read video metadata. Try MP4 or WebM.'));
    };
    video.src = objectUrl;
  });
}

export function fileToSmallVideoDataUrl(file: File, maxBytes = 720000): Promise<string> {
  return new Promise((resolve, reject) => {
    if (file.size * 1.38 > maxBytes) {
      reject(
        new Error(
          'This video file is too large for direct upload (must be under ~500 KB). Paste a YouTube, Vimeo, Google Drive, or direct MP4 link instead!'
        )
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result.startsWith('data:video/') || result.length > maxBytes) {
        reject(new Error('Unsupported or oversized video clip. Paste a video link instead.'));
        return;
      }
      resolve(result);
    };
    reader.onerror = () => reject(new Error('Failed to read the video file.'));
    reader.readAsDataURL(file);
  });
}

export function parseChapters(raw?: string): Array<{ timeLabel: string; title: string }> {
  if (!raw || !raw.trim()) return [];
  return raw
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 15)
    .map((line) => {
      const match = line.match(/^(\d{1,2}:\d{2})\s*[-–]?\s*(.+)$/);
      if (match) return { timeLabel: match[1], title: match[2].trim() };
      return { timeLabel: '•', title: line };
    });
}
