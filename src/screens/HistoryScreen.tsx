import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Bot,
  Copy,
  Gamepad2,
  History,
  MessageSquarePlus,
  Palette,
  Phone,
  Search,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import {
  clearAiSessions,
  clearHistory,
  deleteAiSession,
  deleteHistoryItem,
  loadAiSessions,
  loadHistory,
  subscribeHistory,
  type AiSavedSession,
  type HistoryCategory,
  type HistoryEntry,
} from '../lib/activityHistory';
import { playTap } from '../lib/sounds';

type FilterId = 'all' | HistoryCategory;

const FILTER_TABS: Array<{ id: FilterId; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'ai', label: 'AI History' },
  { id: 'quiz', label: 'Quizzes' },
  { id: 'game', label: 'Games' },
  { id: 'studio', label: 'Studio' },
  { id: 'call', label: 'Calls' },
  { id: 'shop', label: 'Shop' },
];

const CATEGORY_META: Record<
  HistoryCategory,
  { icon: React.ComponentType<{ className?: string }>; badge: string; color: string }
> = {
  ai: { icon: Bot, badge: 'Mork', color: 'bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300' },
  quiz: { icon: Award, badge: 'Quiz', color: 'bg-teal-100 dark:bg-teal-950 text-teal-700 dark:text-teal-300' },
  game: { icon: Gamepad2, badge: 'Game', color: 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300' },
  studio: { icon: Palette, badge: 'Studio', color: 'bg-fuchsia-100 dark:bg-fuchsia-950 text-fuchsia-700 dark:text-fuchsia-300' },
  call: { icon: Phone, badge: 'Call', color: 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300' },
  shop: { icon: ShoppingBag, badge: 'Shop', color: 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300' },
};

function formatTime(ms: number): string {
  const diffMin = Math.round((Date.now() - ms) / 60_000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(ms).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function HistoryScreen({
  onOpenAiSession,
  onGoToAi,
}: {
  onOpenAiSession?: (session: AiSavedSession) => void;
  onGoToAi?: () => void;
}) {
  const [filter, setFilter] = useState<FilterId>('all');
  const [query, setQuery] = useState('');
  const [entries, setEntries] = useState<HistoryEntry[]>(() => loadHistory());
  const [aiSessions, setAiSessions] = useState<AiSavedSession[]>(() => loadAiSessions());
  const [copiedSessionId, setCopiedSessionId] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => {
      setEntries(loadHistory());
      setAiSessions(loadAiSessions());
    };
    return subscribeHistory(sync);
  }, []);

  const lowerQ = query.trim().toLowerCase();

  const visibleAiSessions = useMemo(() => {
    return aiSessions.filter((s) => {
      if (!lowerQ) return true;
      return (
        s.title.toLowerCase().includes(lowerQ) ||
        s.subject.toLowerCase().includes(lowerQ) ||
        s.messages.some((m) => m.text.toLowerCase().includes(lowerQ))
      );
    });
  }, [aiSessions, lowerQ]);

  const visibleEntries = useMemo(() => {
    return entries.filter((e) => {
      if (filter !== 'all' && e.category !== filter) return false;
      if (filter === 'ai') return false; // AI shown via rich session cards below
      if (!lowerQ) return true;
      return (
        e.title.toLowerCase().includes(lowerQ) ||
        e.subtitle.toLowerCase().includes(lowerQ) ||
        (e.meta ?? '').toLowerCase().includes(lowerQ)
      );
    });
  }, [entries, filter, lowerQ]);

  const copySessionTranscript = (session: AiSavedSession) => {
    const text = session.messages
      .map((m) => `${m.role === 'user' ? 'You' : 'Mork'}: ${m.text}`)
      .join('\n\n');
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedSessionId(session.id);
    playTap();
    window.setTimeout(() => setCopiedSessionId(null), 1600);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight flex items-center gap-2">
            <History className="h-6 w-6 text-indigo-600 dark:text-teal-400" />
            History &amp; AI Archive
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Reopen past Mork chats and browse your quizzes, games, videos, calls &amp; rewards.
          </p>
        </div>
        {onGoToAi && (
          <button
            type="button"
            onClick={onGoToAi}
            className="min-h-[40px] px-4 rounded-xl madss-gradient text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <MessageSquarePlus className="h-4 w-4" />
            New AI Chat
          </button>
        )}
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {[
          { label: 'AI Threads', val: aiSessions.length },
          { label: 'Quizzes', val: entries.filter((e) => e.category === 'quiz').length },
          { label: 'Games Played', val: entries.filter((e) => e.category === 'game').length },
          { label: 'Studio Exports', val: entries.filter((e) => e.category === 'studio').length },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3.5 text-center"
          >
            <p className="font-display text-2xl font-extrabold tabular-nums text-indigo-700 dark:text-teal-300">
              {stat.val}
            </p>
            <p className="text-[11px] font-medium text-slate-500">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Search + Category Filters */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 space-y-3">
        <div className="relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search AI chats, quizzes, games, studio exports…"
            className="w-full min-h-[42px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 pl-10 pr-4 text-sm"
          />
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {FILTER_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                playTap();
                setFilter(t.id);
              }}
              className={`shrink-0 min-h-[34px] px-3.5 rounded-xl text-xs font-semibold transition-colors ${
                filter === t.id
                  ? 'madss-gradient text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {t.label}
            </button>
          ))}
          <div className="flex-1" />
          {(entries.length > 0 || aiSessions.length > 0) && (
            <button
              type="button"
              onClick={() => {
                playTap();
                if (filter === 'ai') clearAiSessions();
                else if (filter === 'all') {
                  clearHistory();
                  clearAiSessions();
                } else clearHistory(filter);
              }}
              className="shrink-0 min-h-[34px] px-3 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 inline-flex items-center gap-1"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear {filter === 'all' ? 'All' : FILTER_TABS.find((f) => f.id === filter)?.label}
            </button>
          )}
        </div>
      </div>

      {/* Saved AI Conversations */}
      {(filter === 'all' || filter === 'ai') && (
        <section className="space-y-3">
          <h2 className="font-display text-sm font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
            <Bot className="h-4 w-4 text-indigo-600 dark:text-teal-400" />
            Saved Mork Conversations ({visibleAiSessions.length})
          </h2>

          {visibleAiSessions.length === 0 ? (
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 p-6 text-center text-xs text-slate-500">
              No saved Mork conversations yet. Start chatting with Mork and your threads will appear right here!
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {visibleAiSessions.map((s) => (
                <div
                  key={s.id}
                  className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-bold line-clamp-1">{s.title}</h3>
                      <span className="text-[10px] font-medium text-slate-400 shrink-0">
                        {formatTime(s.updatedAtMs)}
                      </span>
                    </div>
                    <p className="text-[11px] font-semibold text-indigo-600 dark:text-teal-300">
                      {s.subject} · {s.grade} · {s.messages.length} msgs
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                      {s.messages[s.messages.length - 1]?.text ?? ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    {onOpenAiSession && (
                      <button
                        type="button"
                        onClick={() => {
                          playTap();
                          onOpenAiSession(s);
                        }}
                        className="flex-1 min-h-[36px] rounded-xl madss-gradient text-white text-xs font-bold"
                      >
                        Open in Mork
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => copySessionTranscript(s)}
                      aria-label="Copy transcript"
                      className="min-h-[36px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      {copiedSessionId === s.id ? 'Copied' : ''}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playTap();
                        deleteAiSession(s.id);
                      }}
                      aria-label="Delete AI session"
                      className="min-h-[36px] min-w-[36px] rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-rose-500 flex items-center justify-center"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Unified Activity Log */}
      {filter !== 'ai' && (
        <section className="space-y-3">
          <h2 className="font-display text-sm font-bold text-slate-700 dark:text-slate-200">
            Activity Timeline ({visibleEntries.length})
          </h2>

          {visibleEntries.length === 0 ? (
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 p-8 text-center text-xs text-slate-500">
              No activity recorded in this category yet. Play a game, finish a quiz, export a poster, or make a call!
            </div>
          ) : (
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
              {visibleEntries.map((item) => {
                const meta = CATEGORY_META[item.category];
                const Icon = meta.icon;
                return (
                  <div key={item.id} className="px-4 py-3.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${meta.color}`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold truncate">{item.title}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {item.subtitle}
                          {item.meta ? ` · ${item.meta}` : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[10px] font-medium text-slate-400">{formatTime(item.createdAtMs)}</span>
                      <button
                        type="button"
                        onClick={() => {
                          playTap();
                          deleteHistoryItem(item.id);
                        }}
                        aria-label="Delete entry"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
