import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, CheckCheck, Lightbulb, ShieldAlert, Trash2, X } from 'lucide-react';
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
import { OWNER_ADMIN_EMAIL } from '../lib/rewards';
import { playReceive, playTap } from '../lib/sounds';
import type { SafetyReport } from '../lib/types';
import type { SuggestionDoc, SuggestionStatus } from './SuggestionsPanel';

const READ_STORAGE_KEY = 'madss_owner_notif_read_ids_v2';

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

type UnifiedToast =
  | { kind: 'report'; id: string; title: string; subtitle: string; body: string }
  | { kind: 'suggestion'; id: string; title: string; subtitle: string; body: string };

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
  const { firebaseUser, profile, privateData, isSuperAdmin } = useAuth();
  const email = (firebaseUser?.email || privateData?.email || '').trim().toLowerCase();
  const canReceive = isSuperAdmin || email === OWNER_ADMIN_EMAIL;
  const classId = profile?.classId ?? '';

  const [open, setOpen] = useState(false);
  const [filterTab, setFilterTab] = useState<'all' | 'reports' | 'suggestions'>('all');
  const [suggestions, setSuggestions] = useState<SuggestionDoc[]>([]);
  const [reports, setReports] = useState<SafetyReport[]>([]);
  const [readIds, setReadIds] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(READ_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });
  const [liveToast, setLiveToast] = useState<UnifiedToast | null>(null);
  const seenSugRef = useRef<Set<string> | null>(null);
  const seenRepRef = useRef<Set<string> | null>(null);

  useEffect(() => {
    if (!canReceive) {
      setSuggestions([]);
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
        if (seenSugRef.current !== null) {
          const brandNew = rows.find((r) => !seenSugRef.current!.has(r.id) && r.status === 'open');
          if (brandNew) {
            playReceive();
            const toastKey = `sug_${brandNew.id}`;
            setLiveToast({
              kind: 'suggestion',
              id: toastKey,
              title: `New Suggestion · ${brandNew.authorName}`,
              subtitle: brandNew.title,
              body: brandNew.message,
            });
            window.setTimeout(() => {
              setLiveToast((curr) => (curr?.id === toastKey ? null : curr));
            }, 6500);
          }
        }
        seenSugRef.current = new Set(rows.map((r) => r.id));
        setSuggestions(rows);
      },
      () => {
        // Ignore listener errors gracefully if rules aren't synced yet
      }
    );
    return unsub;
  }, [canReceive]);

  useEffect(() => {
    if (!canReceive || !classId) {
      setReports([]);
      return;
    }
    const q = query(collection(db, 'classes', classId, 'reports'), limit(60));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const rows = snap.docs.map((d) => d.data() as SafetyReport);
        rows.sort((a, b) => {
          const ta = (a.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
          const tb = (b.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
          return tb - ta;
        });
        if (seenRepRef.current !== null) {
          const brandNew = rows.find((r) => !seenRepRef.current!.has(r.id) && r.status === 'open');
          if (brandNew) {
            playReceive();
            const toastKey = `rep_${brandNew.id}`;
            setLiveToast({
              kind: 'report',
              id: toastKey,
              title: `🚨 User Report (${brandNew.reason})`,
              subtitle: `Target UID: ${brandNew.targetUserId.slice(0, 14)}`,
              body: brandNew.details || 'Submitted by a member for immediate owner review.',
            });
            window.setTimeout(() => {
              setLiveToast((curr) => (curr?.id === toastKey ? null : curr));
            }, 8000);
          }
        }
        seenRepRef.current = new Set(rows.map((r) => r.id));
        setReports(rows);
      },
      () => {
        // Ignore listener errors gracefully
      }
    );
    return unsub;
  }, [canReceive, classId]);

  const readSet = useMemo(() => new Set(readIds), [readIds]);
  const allNotificationKeys = useMemo(
    () => [
      ...reports.map((r) => `rep_${r.id}`),
      ...suggestions.map((s) => `sug_${s.id}`),
    ],
    [reports, suggestions]
  );

  const unreadReportCount = useMemo(
    () => reports.filter((r) => r.status === 'open' && !readSet.has(`rep_${r.id}`)).length,
    [reports, readSet]
  );
  const unreadSugCount = useMemo(
    () => suggestions.filter((s) => s.status === 'open' && !readSet.has(`sug_${s.id}`)).length,
    [suggestions, readSet]
  );
  const unreadCount = unreadReportCount + unreadSugCount;

  const persistRead = (ids: string[]) => {
    const trimmed = Array.from(new Set(ids)).slice(-200);
    setReadIds(trimmed);
    try {
      window.localStorage.setItem(READ_STORAGE_KEY, JSON.stringify(trimmed));
    } catch {
      // ignore
    }
  };

  const handleMarkAllRead = () => {
    playTap();
    persistRead([...readIds, ...allNotificationKeys]);
  };

  const handleMarkReportReviewed = async (reportId: string) => {
    if (!classId) return;
    playTap();
    try {
      await updateDoc(doc(db, 'classes', classId, 'reports', reportId), { status: 'reviewed' });
      persistRead([...readIds, `rep_${reportId}`]);
    } catch {
      // ignore
    }
  };

  const handleDeleteReport = async (reportId: string) => {
    if (!classId) return;
    playTap();
    try {
      await deleteDoc(doc(db, 'classes', classId, 'reports', reportId));
    } catch {
      // ignore
    }
  };

  const handleStatusChange = async (id: string, status: SuggestionStatus) => {
    playTap();
    try {
      await updateDoc(doc(db, 'suggestions', id), { status });
      persistRead([...readIds, `sug_${id}`]);
    } catch {
      // ignore
    }
  };

  const handleDeleteSuggestion = async (id: string) => {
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
          if (allNotificationKeys.length > 0) {
            persistRead([...readIds, ...allNotificationKeys]);
          }
        }}
        aria-label="Open owner report and suggestion notifications"
        className={
          compact
            ? 'relative min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            : 'relative w-full min-h-[36px] px-3 rounded-xl flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-[#070b14] border border-slate-200/80 dark:border-slate-800 hover:border-amber-400/70 transition-colors'
        }
      >
        <span className="inline-flex items-center gap-1.5">
          <Bell className={`${compact ? 'h-4 w-4' : 'h-3.5 w-3.5'} ${unreadCount > 0 ? 'text-rose-500 animate-pulse' : 'text-slate-500 dark:text-slate-400'}`} />
          {!compact && <span>Reports &amp; Alerts</span>}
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

      {/* Live Toast Notification when a user report or suggestion arrives */}
      {liveToast && !open && (
        <button
          type="button"
          onClick={() => {
            setLiveToast(null);
            setFilterTab(liveToast.kind === 'report' ? 'reports' : 'suggestions');
            setOpen(true);
          }}
          className={`fixed top-4 right-4 z-[120] w-[min(350px,calc(100vw-32px))] rounded-2xl bg-slate-900 text-white shadow-2xl p-3.5 text-left flex items-start gap-3 transition-colors border ${
            liveToast.kind === 'report'
              ? 'border-rose-500/80 hover:border-rose-400'
              : 'border-amber-400/60 hover:border-amber-300'
          }`}
        >
          <div
            className={`h-9 w-9 rounded-xl border flex items-center justify-center shrink-0 ${
              liveToast.kind === 'report'
                ? 'bg-rose-500/20 border-rose-400/60 text-rose-300'
                : 'bg-amber-500/20 border-amber-400/50 text-amber-300'
            }`}
          >
            {liveToast.kind === 'report' ? (
              <ShieldAlert className="h-4 w-4" />
            ) : (
              <Lightbulb className="h-4 w-4" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p
              className={`text-[10px] font-extrabold uppercase tracking-wider ${
                liveToast.kind === 'report' ? 'text-rose-300' : 'text-amber-300'
              }`}
            >
              {liveToast.title}
            </p>
            <p className="text-xs font-bold truncate">{liveToast.subtitle}</p>
            <p className="text-[11px] text-slate-300 line-clamp-2">{liveToast.body}</p>
          </div>
        </button>
      )}

      {/* Owner Notification Center Modal */}
      {open && (
        <div
          className="fixed inset-0 z-[130] overflow-y-auto overscroll-contain bg-slate-950/60 backdrop-blur-xs flex items-start sm:items-center justify-center p-3 sm:p-4"
          onClick={() => setOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="my-auto w-full max-w-lg max-h-[calc(100dvh-2rem)] flex flex-col rounded-3xl bg-white dark:bg-[#0d1424] border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-rose-500 to-amber-500 text-white flex items-center justify-center shrink-0">
                  <Bell className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-base font-extrabold text-slate-900 dark:text-white truncate">
                    Owner Alert Inbox
                  </h2>
                  <p className="text-[11px] text-slate-500 truncate">
                    All user reports &amp; suggestions for {OWNER_ADMIN_EMAIL}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {allNotificationKeys.length > 0 && (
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

            <div className="px-4 pt-3 flex items-center gap-1.5">
              {[
                { id: 'all' as const, label: `All (${reports.length + suggestions.length})` },
                { id: 'reports' as const, label: `Reports (${reports.length})` },
                { id: 'suggestions' as const, label: `Suggestions (${suggestions.length})` },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setFilterTab(t.id)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition ${
                    filterTab === t.id
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {filterTab !== 'suggestions' &&
                reports.map((rep) => (
                  <div
                    key={`rep-${rep.id}`}
                    className="rounded-2xl bg-rose-50/70 dark:bg-rose-950/25 border border-rose-200 dark:border-rose-800/70 p-3.5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded-lg border border-rose-400/50 bg-rose-500/15 text-rose-700 dark:text-rose-300 text-[10px] font-bold inline-flex items-center gap-1">
                            <ShieldAlert className="h-3 w-3" /> User Report
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-lg text-[10px] font-bold capitalize ${
                              rep.status === 'open'
                                ? 'bg-rose-600 text-white'
                                : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            }`}
                          >
                            {rep.status}
                          </span>
                          <span className="text-[10px] text-slate-500">
                            {formatTimeAgo(rep.createdAt)}
                          </span>
                        </div>
                        <p className="text-sm font-extrabold text-slate-900 dark:text-white capitalize">
                          Reason: {rep.reason}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleDeleteReport(rep.id)}
                        aria-label="Delete report"
                        className="h-7 w-7 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center shrink-0"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="text-[11px] font-mono text-slate-600 dark:text-slate-300">
                      Target UID: {rep.targetUserId} · Reporter UID: {rep.reporterId}
                    </p>
                    {rep.details && (
                      <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                        {rep.details}
                      </p>
                    )}
                    {rep.status === 'open' && (
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => void handleMarkReportReviewed(rep.id)}
                          className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold"
                        >
                          Mark Reviewed
                        </button>
                      </div>
                    )}
                  </div>
                ))}

              {filterTab !== 'reports' &&
                suggestions.map((item) => {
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
                          onClick={() => void handleDeleteSuggestion(item.id)}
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
                })}

              {((filterTab === 'all' && reports.length === 0 && suggestions.length === 0) ||
                (filterTab === 'reports' && reports.length === 0) ||
                (filterTab === 'suggestions' && suggestions.length === 0)) && (
                <div className="py-12 text-center space-y-2">
                  <div className="h-12 w-12 mx-auto rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center">
                    <Bell className="h-6 w-6" />
                  </div>
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-200">No alerts yet</p>
                  <p className="text-xs text-slate-500">
                    User safety reports and suggestions appear live here for {OWNER_ADMIN_EMAIL}.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
