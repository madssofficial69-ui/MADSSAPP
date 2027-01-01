import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Lightbulb,
  MessageSquarePlus,
  Send,
  Sparkles,
} from 'lucide-react';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { generateId } from '../lib/types';
import { useAuth } from '../contexts/AuthContext';
import { playCorrect, playTap } from '../lib/sounds';

export type SuggestionCategory = 'feature' | 'game' | 'bug' | 'design' | 'other';
export type SuggestionStatus = 'open' | 'reviewed' | 'planned' | 'done';

export interface SuggestionDoc {
  id: string;
  authorUid: string;
  authorName: string;
  category: SuggestionCategory;
  title: string;
  message: string;
  status: SuggestionStatus;
  createdAt?: unknown;
}

const CATEGORIES: Array<{ id: SuggestionCategory; label: string; emoji: string }> = [
  { id: 'feature', label: 'New Feature', emoji: '✨' },
  { id: 'game', label: '3D Game Idea', emoji: '🎮' },
  { id: 'design', label: 'Design / Theme', emoji: '🎨' },
  { id: 'bug', label: 'Fix a Bug', emoji: '🛠️' },
  { id: 'other', label: 'Other', emoji: '💡' },
];

const STATUS_STYLE: Record<SuggestionStatus, string> = {
  open: 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300',
  reviewed: 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
  planned: 'bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300',
  done: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
};

export function SuggestionsPanel() {
  const { profile } = useAuth();
  const uid = profile?.uid ?? '';

  const [category, setCategory] = useState<SuggestionCategory>('feature');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [myItems, setMyItems] = useState<SuggestionDoc[]>([]);

  useEffect(() => {
    if (!uid) {
      setMyItems([]);
      return;
    }
    const q = query(
      collection(db, 'suggestions'),
      where('authorUid', '==', uid),
      limit(25)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SuggestionDoc, 'id'>) }));
        rows.sort((a, b) => {
          const ta = (a.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
          const tb = (b.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
          return tb - ta;
        });
        setMyItems(rows.slice(0, 15));
      },
      () => {
        setMyItems([]);
      }
    );
    return unsub;
  }, [uid]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    const cleanTitle = title.trim().slice(0, 80);
    const cleanMsg = message.trim().slice(0, 600);
    if (cleanTitle.length < 3) {
      setNotice({ ok: false, text: 'Please add a short title (at least 3 characters).' });
      return;
    }
    if (cleanMsg.length < 5) {
      setNotice({ ok: false, text: 'Please describe your idea briefly.' });
      return;
    }

    setBusy(true);
    setNotice(null);
    const id = generateId('sug');
    try {
      await setDoc(doc(db, 'suggestions', id), {
        id,
        authorUid: profile.uid,
        authorName: (profile.displayName || 'Member').slice(0, 40),
        category,
        title: cleanTitle,
        message: cleanMsg,
        status: 'open',
        createdAt: serverTimestamp(),
      });
      playCorrect();
      setTitle('');
      setMessage('');
      setNotice({ ok: true, text: 'Sent straight to the app admins’ notifications! Thanks for sharing.' });
    } catch {
      setNotice({ ok: false, text: 'Could not send suggestion right now. Please try again.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      id="suggestions-box"
      className="rounded-3xl bg-white dark:bg-slate-900 border border-cyan-300/60 dark:border-cyan-500/30 p-5 space-y-4 shadow-xs scroll-mt-20"
    >
      <div className="flex items-center gap-2.5">
        <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-cyan-500 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm">
          <MessageSquarePlus className="h-5 w-5" />
        </div>
        <div>
          <h2 className="font-display text-base font-bold flex items-center gap-1.5">
            Suggestion Box
            <Sparkles className="h-3.5 w-3.5 text-cyan-500" />
          </h2>
          <p className="text-xs text-slate-500">
            Suggest any feature, game, experiment, or fix — delivered straight to the app admins’ notification bell
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((c) => {
            const active = category === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  playTap();
                  setCategory(c.id);
                }}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all border ${
                  active
                    ? 'madss-gradient text-white border-transparent shadow-sm'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-cyan-400'
                }`}
              >
                {c.emoji} {c.label}
              </button>
            );
          })}
        </div>

        <input
          type="text"
          maxLength={80}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Idea title (e.g. Add flying cars in CyberWorld 3D)"
          className="w-full h-10 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-500"
        />

        <textarea
          rows={3}
          maxLength={600}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Tell us what you want added or improved..."
          className="w-full rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 p-3.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-500 resize-none"
        />

        {notice && (
          <div
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold flex items-center gap-2 ${
              notice.ok
                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
            }`}
          >
            {notice.ok ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <Lightbulb className="h-4 w-4 shrink-0" />}
            {notice.text}
          </div>
        )}

        <button
          type="submit"
          disabled={busy}
          className="min-h-[42px] px-5 rounded-xl madss-gradient text-white text-sm font-bold inline-flex items-center gap-2 shadow-sm hover:opacity-95 disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
          {busy ? 'Sending...' : 'Send Suggestion'}
        </button>
      </form>

      {myItems.length > 0 && (
        <div className="pt-2 space-y-2 border-t border-slate-100 dark:border-slate-800">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Your Sent Suggestions ({myItems.length})
          </p>
          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
            {myItems.map((item) => (
              <div
                key={item.id}
                className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800 px-3 py-2 flex items-start justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{item.title}</p>
                  <p className="text-[11px] text-slate-500 line-clamp-1">{item.message}</p>
                </div>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold capitalize ${STATUS_STYLE[item.status]}`}>
                  {item.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
