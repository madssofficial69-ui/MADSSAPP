import type { Story } from './types';

export interface SavedHighlight {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatarId: string;
  authorPhotoUrl?: string;
  mediaType: 'text' | 'photo';
  photoDataUrl?: string;
  bgGradient: string;
  caption: string;
  moodEmoji?: string;
  savedAtMs: number;
}

export interface StoryDraft {
  mode: 'text' | 'photo';
  bgId: string;
  caption: string;
  moodEmoji: string;
  savedAtMs: number;
}

const HIGHLIGHTS_KEY = (uid: string) => `madssapp_highlights_${uid}`;
const DRAFT_KEY = (uid: string) => `madssapp_story_draft_${uid}`;

export function loadHighlights(uid: string): SavedHighlight[] {
  if (!uid || typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(HIGHLIGHTS_KEY(uid));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function toggleHighlight(uid: string, story: Story): { saved: boolean; list: SavedHighlight[] } {
  if (!uid || typeof window === 'undefined') return { saved: false, list: [] };
  const current = loadHighlights(uid);
  const exists = current.some((h) => h.id === story.id);
  let next: SavedHighlight[];
  if (exists) {
    next = current.filter((h) => h.id !== story.id);
  } else {
    const item: SavedHighlight = {
      id: story.id,
      authorId: story.authorId,
      authorName: story.authorName,
      authorAvatarId: story.authorAvatarId,
      authorPhotoUrl: story.authorPhotoUrl,
      mediaType: story.mediaType,
      photoDataUrl: story.photoDataUrl,
      bgGradient: story.bgGradient,
      caption: story.caption,
      moodEmoji: story.moodEmoji,
      savedAtMs: Date.now(),
    };
    // Keep up to 20 highlights locally
    next = [item, ...current].slice(0, 20);
  }
  try {
    window.localStorage.setItem(HIGHLIGHTS_KEY(uid), JSON.stringify(next));
  } catch {
    // Storage full — keep smaller subset
    try {
      window.localStorage.setItem(HIGHLIGHTS_KEY(uid), JSON.stringify(next.slice(0, 8)));
    } catch {
      // ignore
    }
  }
  return { saved: !exists, list: next };
}

export function isStoryHighlighted(uid: string, storyId: string): boolean {
  return loadHighlights(uid).some((h) => h.id === storyId);
}

export function removeHighlight(uid: string, id: string): SavedHighlight[] {
  const next = loadHighlights(uid).filter((h) => h.id !== id);
  try {
    window.localStorage.setItem(HIGHLIGHTS_KEY(uid), JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function saveStoryDraft(uid: string, draft: StoryDraft): void {
  if (!uid || typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DRAFT_KEY(uid), JSON.stringify(draft));
  } catch {
    // ignore
  }
}

export function loadStoryDraft(uid: string): StoryDraft | null {
  if (!uid || typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY(uid));
    return raw ? (JSON.parse(raw) as StoryDraft) : null;
  } catch {
    return null;
  }
}

export function clearStoryDraft(uid: string): void {
  if (!uid || typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(DRAFT_KEY(uid));
  } catch {
    // ignore
  }
}

export function downloadStoryCard(story: {
  id: string;
  authorName: string;
  caption: string;
  moodEmoji?: string;
  mediaType: 'text' | 'photo';
  photoDataUrl?: string;
}): void {
  if (story.mediaType === 'photo' && story.photoDataUrl) {
    const a = document.createElement('a');
    a.href = story.photoDataUrl;
    a.download = `madssapp-story-${story.id}.jpg`;
    a.click();
    return;
  }
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const grad = ctx.createLinearGradient(0, 0, 1080, 1920);
  grad.addColorStop(0, '#1e1b4b');
  grad.addColorStop(0.5, '#3730a3');
  grad.addColorStop(1, '#0d9488');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1080, 1920);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (story.moodEmoji) {
    ctx.font = '140px system-ui, Apple Color Emoji, Segoe UI Emoji, sans-serif';
    ctx.fillText(story.moodEmoji, 540, 720);
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 68px system-ui, -apple-system, sans-serif';
  const words = (story.caption || '').split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    const next = current ? `${current} ${w}` : w;
    if (ctx.measureText(next).width > 860) {
      if (current) lines.push(current);
      current = w;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  lines.slice(0, 6).forEach((line, i) => {
    ctx.fillText(line, 540, 960 + i * 90);
  });

  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.font = '700 32px system-ui, -apple-system, sans-serif';
  ctx.fillText(`${story.authorName} · MADSSAPP`, 540, 1740);

  const a = document.createElement('a');
  a.href = canvas.toDataURL('image/png');
  a.download = `madssapp-story-${story.id}.png`;
  a.click();
}
