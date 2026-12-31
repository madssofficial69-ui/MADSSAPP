export type HistoryCategory = 'ai' | 'quiz' | 'game' | 'studio' | 'call' | 'shop';

export interface HistoryEntry {
  id: string;
  category: HistoryCategory;
  title: string;
  subtitle: string;
  meta?: string;
  createdAtMs: number;
}

export interface AiSessionMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  engine?: 'gemini' | 'builtin';
}

export interface AiSavedSession {
  id: string;
  title: string;
  subject: string;
  grade: string;
  messages: AiSessionMessage[];
  updatedAtMs: number;
}

const HISTORY_KEY = 'madss_activity_history_v1';
const AI_SESSIONS_KEY = 'madss_ai_saved_sessions_v1';
const MAX_HISTORY_ITEMS = 250;
const MAX_AI_SESSIONS = 40;

type Listener = () => void;
const listeners = new Set<Listener>();

function emitChange() {
  listeners.forEach((fn) => {
    try {
      fn();
    } catch {
      // ignore listener errors
    }
  });
}

export function subscribeHistory(fn: Listener): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function loadHistory(): HistoryEntry[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((x): x is HistoryEntry => x && typeof x.id === 'string' && typeof x.title === 'string')
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch {
    return [];
  }
}

export function logHistoryEvent(entry: Omit<HistoryEntry, 'id' | 'createdAtMs'>): void {
  try {
    const list = loadHistory();
    const item: HistoryEntry = {
      ...entry,
      id: `h_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      createdAtMs: Date.now(),
    };
    const next = [item, ...list].slice(0, MAX_HISTORY_ITEMS);
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    emitChange();
  } catch {
    // ignore storage quota errors
  }
}

export function deleteHistoryItem(id: string): void {
  try {
    const next = loadHistory().filter((item) => item.id !== id);
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    emitChange();
  } catch {
    // ignore
  }
}

export function clearHistory(category?: HistoryCategory): void {
  try {
    if (!category) {
      window.localStorage.removeItem(HISTORY_KEY);
    } else {
      const next = loadHistory().filter((item) => item.category !== category);
      window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    }
    emitChange();
  } catch {
    // ignore
  }
}

// ---------- Mork Saved Conversation History ----------

export function loadAiSessions(): AiSavedSession[] {
  try {
    const raw = window.localStorage.getItem(AI_SESSIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((s): s is AiSavedSession => s && typeof s.id === 'string' && Array.isArray(s.messages))
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  } catch {
    return [];
  }
}

export function archiveAiSession(params: {
  id?: string;
  subject: string;
  grade: string;
  messages: AiSessionMessage[];
}): AiSavedSession | null {
  const usable = params.messages.filter((m) => m.id !== 'welcome' && m.text.trim().length > 0);
  if (usable.length === 0) return null;

  const firstUser = usable.find((m) => m.role === 'user')?.text ?? usable[0].text;
  const title = firstUser.trim().slice(0, 64) || 'AI Study Chat';
  const sessionId = params.id || `ai_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const session: AiSavedSession = {
    id: sessionId,
    title,
    subject: params.subject,
    grade: params.grade,
    messages: usable.slice(-36).map((m) => ({
      id: m.id,
      role: m.role,
      text: m.text.slice(0, 2800),
      engine: m.engine,
    })),
    updatedAtMs: Date.now(),
  };

  try {
    const existing = loadAiSessions().filter((s) => s.id !== sessionId);
    const next = [session, ...existing].slice(0, MAX_AI_SESSIONS);
    window.localStorage.setItem(AI_SESSIONS_KEY, JSON.stringify(next));
    if (!params.id) {
      logHistoryEvent({
        category: 'ai',
        title,
        subtitle: `${params.subject} · ${params.grade} · ${usable.length} messages`,
      });
    }
    emitChange();
    return session;
  } catch {
    return null;
  }
}

export function deleteAiSession(id: string): void {
  try {
    const next = loadAiSessions().filter((s) => s.id !== id);
    window.localStorage.setItem(AI_SESSIONS_KEY, JSON.stringify(next));
    emitChange();
  } catch {
    // ignore
  }
}

export function clearAiSessions(): void {
  try {
    window.localStorage.removeItem(AI_SESSIONS_KEY);
    emitChange();
  } catch {
    // ignore
  }
}
