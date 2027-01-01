import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, CheckCheck, Lightbulb, Trash2, X } from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { playReceive, playTap } from '../lib/sounds';
import type { SuggestionDoc, SuggestionStatus } from './SuggestionsPanel';

const SUGGESTION_RECIPIENT_EMAILS = new Set([
  'samplayz356@gmail.com',
  'samplay356@gmail.com',
  'madssofficial69@gmail.com',
]);

const READ_STORAGE_KEY = 'madss_admin_notif_read_ids_v1';

const CATEGORY_META: Record<string, { label: string; emoji: string; cls: string }> = {
  feature: { label: 'Feature', emoji: '✨', cls: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-400/40' },
  game: { label: 'Game', emoji: '🎮', cls: 'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-400/40' },
  design: { label: 'Design', emoji: '🎨', cls: 'bg-pink-500/15 text-pink-700 dark:text-pink-300 border-pink-400/40' },
  bug: { label: 'Bug', emoji: '🛠️', cls: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-400/40' },
  other: { label: 'Idea', emoji: '💡', cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/40' },
};

const STATUS_BADGE: Record<SuggestionStatus, string> = {
  open: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
  reviewed: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  planned: 'bg-violet-500/15 text-violet-700 dark:text-violet-300',
  done: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
};

function formatTimeAgo(ts: unknown): string {
  const ms = (ts as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
  if (!ms) return 'just now';
  const diff = Math.max(0, Date.now() - ms);
  const min = Math.floor(diff / 60000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const d = Math.floor(hr / 24);
  return `${d}d ago`;
}

export function AdminNotificationsBell({ compact = false }: { compact?: boolean }) {
  const { firebaseUser, isAdmin } = useAuth();
  const email = (firebaseUser?.email ?? '').toLowerCase();
  const canReceive = isAdmin || SUGGESTION_RECIPIENT_EMAILS.has(email);

  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<SuggestionDoc[]>([]);
  const [readIds, setReadIds] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(READ_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });
  const [liveToast, setLiveToast] = useState<SuggestionDoc | null>(null);
  const seenRef = useRef<Set<string> | null>(null);

  useEffect(() => {
    if (!canReceive) {
      setItems([]);
      return;
    }
    const q = query(collection(db, 'suggestions'), limit(40));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SuggestionDoc, 'id'>) }));
        rows.sort((a, b) => {
          const ta = (a.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
          const tb = (b.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
          return tb - ta;
        });
        if (seenRef.current !== null) {
          const brandNew = rows.find((r) => !seenRef.current!.has(r.id) && r.status === 'open');
          if (brandNew) {
            playReceive();
            setLiveToast(brandNew);
            window.setTimeout(() => {
              setLiveToast((curr) => (curr?.id === brandNew.id ? null : curr));
            }, 6000);
          }
        }
        seenRef.current = new Set(rows.map((r) => r.id));
        setItems(rows);
      },
      () => {
        // Ignore listener errors gracefully if rules aren't synced yet
      }
    );
    return unsub;
  }, [canReceive]);

  const readSet = useMemo(() => new Set(readIds), [readIds]);
  const unreadCount = useMemo(
    () => items.filter((i) => i.status === 'open' && !readSet.has(i.id)).length,
    [items, readSet]
  );

  const persistRead = (ids: string[]) => {
    const trimmed = Array.from(new Set(ids)).slice(-120);
    setReadIds(trimmed);
    try {
      window.localStorage.setItem(READ_STORAGE_KEY, JSON.stringify(trimmed));
    } catch {
      // ignore
    }
  };

  const handleMarkAllRead = () => {
    playTap();
    persistRead([...readIds, ...items.map((i) => i.id)]);
  };

  const handleStatusChange = async (id: string, status: SuggestionStatus) => {
    playTap();
    try {
      await updateDoc(doc(db, 'suggestions', id), { status });
      persistRead([...readIds, id]);
    } catch {
      // ignore
    }
  };

  const handleDelete = async (id: string) => {
    playTap();
    try {
      await deleteDoc(doc(db, 'suggestions', id));
    } catch {
      // ignore
    }
  };

  if (!canReceive) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => {
          playTap();
          setOpen(true);
          if (items.length > 0) {
            persistRead([...readIds, ...items.map((i) => i.id)]);
          }
        }}
        aria-label="Open suggestion notifications"
        className={
          compact
            ? 'relative min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            : 'relative w-full min-h-[36px] px-3 rounded-xl flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-[#070b14] border border-slate-200/80 dark:border-slate-800 hover:border-amber-400/70 transition-colors'
        }
      >
        <span className="inline-flex items-center gap-1.5">
          <Bell className={`${compact ? 'h-4 w-4' : 'h-3.5 w-3.5'} ${unreadCount > 0 ? 'text-amber-500' : 'text-slate-500 dark:text-slate-400'}`} />
          {!compact && <span>Notifications</span>}
        </span>
        {unreadCount > 0 && (
          <span
            className={`${
              compact ? 'absolute top-1 right-1 min-w-[16px] h-4 text-[10px]' : 'min-w-[18px] h-[18px] text-[10px]'
            } px-1 rounded-full bg-rose-500 text-white font-extrabold flex items-center justify-center tabular-nums shadow-sm`}
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Live Toast Notification when a new suggestion arrives */}
      {liveToast && !open && (
        <button
          type="button"
          onClick={() => {
            setLiveToast(null);
            setOpen(true);
          }}
          className="fixed top-4 right-4 z-[120] w-[min(340px,calc(100vw-32px))] rounded-2xl bg-slate-900 text-white border border-amber-400/60 shadow-2xl p-3.5 text-left flex items-start gap-3 hover:border-amber-300 transition-colors"
        >
          <div className="h-9 w-9 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-300 flex items-center justify-center shrink-0">
            <Lightbulb className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
              New Suggestion · {liveToast.authorName}
            </p>
            <p className="text-xs font-bold truncate">{liveToast.title}</p>
            <p className="text-[11px] text-slate-300 line-clamp-2">{liveToast.message}</p>
          </div>
        </button>
      )}

      {/* Notification Center Modal */}
      {open && (
        <div
          className="fixed inset-0 z-[130] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[82vh] flex flex-col rounded-3xl bg-white dark:bg-[#0d1424] border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 text-white flex items-center justify-center shrink-0">
                  <Bell className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-base font-extrabold text-slate-900 dark:text-white truncate">
                    Suggestion Notifications
                  </h2>
                  <p className="text-[11px] text-slate-500 truncate">
                    Direct inbox for app ideas &amp; bug reports ({items.length})
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {items.length > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="h-8 px-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-[11px] font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 hover:bg-slate-200 dark:hover:bg-slate-700"
                  >
                    <CheckCheck className="h-3.5 w-3.5" /> Read all
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close notifications"
                  className="h-8 w-8 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center hover:bg-slate-200 dark:hover:bg-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {items.length === 0 ? (
                <div className="py-12 text-center space-y-2">
                  <div className="h-12 w-12 mx-auto rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center">
                    <Lightbulb className="h-6 w-6" />
                  </div>
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-200">No suggestions yet</p>
                  <p className="text-xs text-slate-500">
                    When anyone submits an idea in Settings → Suggestions, it arrives here instantly.
                  </p>
                </div>
              ) : (
                items.map((item) => {
                  const cat = CATEGORY_META[item.category] ?? CATEGORY_META.other;
                  return (
                    <div
                      key={item.id}
                      className="rounded-2xl bg-slate-50 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 p-3.5 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className={`px-2 py-0.5 rounded-lg border text-[10px] font-bold ${cat.cls}`}>
                              {cat.emoji} {cat.label}
                            </span>
                            <span className={`px-2 py-0.5 rounded-lg text-[10px] font-bold capitalize ${STATUS_BADGE[item.status]}`}>
                              {item.status}
                            </span>
                            <span className="text-[10px] text-slate-500">
                              from <strong className="text-slate-700 dark:text-slate-200">{item.authorName}</strong> · {formatTimeAgo(item.createdAt)}
                            </span>
                          </div>
                          <p className="text-sm font-extrabold text-slate-900 dark:text-white">{item.title}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleDelete(item.id)}
                          aria-label="Delete suggestion"
                          className="h-7 w-7 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center shrink-0"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                        {item.message}
                      </p>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {(['reviewed', 'planned', 'done'] as SuggestionStatus[]).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => void handleStatusChange(item.id, st)}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold capitalize transition ${
                              item.status === st
                                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                                : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-cyan-400'
                            }`}
                          >
                            Mark {st}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
