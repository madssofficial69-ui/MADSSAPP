import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Check,
  Clock,
  HelpCircle,
  Plus,
  Send,
  Sparkles,
  TrendingUp,
  Users,
  Vote,
  X,
} from 'lucide-react';
import {
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { playCoin, playCorrect, playTap } from '../lib/sounds';
import { generateId } from '../lib/types';

export interface CommunityPoll {
  id: string;
  question: string;
  options: string[];
  votes: Record<string, number>; // uid -> optionIndex
  authorId: string;
  authorName: string;
  category: 'Academic' | 'STEM' | 'Campus' | 'Fun' | 'Debate';
  createdAtMs: number;
}

const DEFAULT_DAILY_POLL: CommunityPoll = {
  id: `official_poll_${new Date().toISOString().slice(0, 10)}`,
  question: 'Which campus event should earn 2× XP boost throughout this week?',
  options: [
    '🧪 3D Chemistry Reaction Chamber in Science LAB',
    '⚡ 20P Quiz Arena Multi-Round Championship',
    '🏎️ Ultra-HD 3D Supercar Grand Prix Racing',
    '♟️ Grandmaster Bot Chess Tournament & 1v1 Duels',
  ],
  votes: {
    demo_1: 0,
    demo_2: 0,
    demo_3: 1,
    demo_4: 1,
    demo_5: 2,
    demo_6: 2,
    demo_7: 2,
    demo_8: 3,
  },
  authorId: 'system',
  authorName: 'Campus Life Director',
  category: 'Campus',
  createdAtMs: Date.now() - 3600000,
};

const POLL_CATEGORIES = ['All', 'Campus', 'Academic', 'STEM', 'Fun', 'Debate'] as const;

export function DailyPollSection({ onAskMork }: { onAskMork?: (prompt: string) => void }) {
  const { profile, awardXpAndCoins } = useAuth();
  const uid = profile?.uid || 'guest';
  const classId = profile?.classId || 'madss-school';

  const [polls, setPolls] = useState<CommunityPoll[]>([DEFAULT_DAILY_POLL]);
  const [activeTab, setActiveTab] = useState<'today' | 'all' | 'create'>('today');
  const [filterCat, setFilterCat] = useState<string>('All');
  const [toast, setToast] = useState<string | null>(null);

  // Create form state
  const [newQuestion, setNewQuestion] = useState('');
  const [newOptions, setNewOptions] = useState<string[]>(['', '']);
  const [newCategory, setNewCategory] = useState<'Academic' | 'STEM' | 'Campus' | 'Fun' | 'Debate'>('Campus');
  const [submitting, setSubmitting] = useState(false);

  // Local storage backup for votes so offline always works
  const [localVotes, setLocalVotes] = useState<Record<string, number>>(() => {
    try {
      const raw = window.localStorage.getItem(`madss_poll_votes_${uid}`);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  // Real-time Firestore sync
  useEffect(() => {
    if (!classId) return;
    try {
      const q = query(
        collection(db, 'classes', classId, 'polls'),
        orderBy('createdAtMs', 'desc'),
        limit(20)
      );
      const unsub = onSnapshot(
        q,
        (snap) => {
          const list: CommunityPoll[] = [];
          snap.forEach((d) => {
            const data = d.data() as Partial<CommunityPoll>;
            if (data.question && Array.isArray(data.options)) {
              list.push({
                id: d.id,
                question: String(data.question),
                options: data.options.map(String),
                votes: (data.votes as Record<string, number>) || {},
                authorId: String(data.authorId || 'anonymous'),
                authorName: String(data.authorName || 'Classmate'),
                category: (data.category as CommunityPoll['category']) || 'Campus',
                createdAtMs: Number(data.createdAtMs) || Date.now(),
              });
            }
          });
          if (list.length > 0) {
            setPolls(list);
          } else {
            setPolls([DEFAULT_DAILY_POLL]);
          }
        },
        () => {
          // Graceful fallback to default poll on permissions/offline
          setPolls([DEFAULT_DAILY_POLL]);
        }
      );
      return () => unsub();
    } catch {
      setPolls([DEFAULT_DAILY_POLL]);
    }
  }, [classId]);

  const showToastMsg = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  const handleVote = async (poll: CommunityPoll, optIdx: number) => {
    const existingVote = poll.votes?.[uid] ?? localVotes[poll.id];
    if (existingVote !== undefined) {
      showToastMsg('You already voted in this poll!');
      return;
    }

    playCoin();
    const nextVotes = { ...(poll.votes || {}), [uid]: optIdx };
    const nextLocal = { ...localVotes, [poll.id]: optIdx };
    setLocalVotes(nextLocal);
    try {
      window.localStorage.setItem(`madss_poll_votes_${uid}`, JSON.stringify(nextLocal));
    } catch {
      // ignore
    }

    // Optimistically update local poll state
    setPolls((prev) =>
      prev.map((p) => (p.id === poll.id ? { ...p, votes: nextVotes } : p))
    );

    showToastMsg('Vote submitted! +15 XP & +5 Coins earned 🌟');
    void awardXpAndCoins(15, 5);

    // Save to Firestore if online
    if (classId && poll.id !== DEFAULT_DAILY_POLL.id) {
      try {
        await updateDoc(doc(db, 'classes', classId, 'polls', poll.id), {
          [`votes.${uid}`]: optIdx,
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `classes/${classId}/polls/${poll.id}`, true);
      }
    }
  };

  const handleCreatePoll = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanQ = newQuestion.trim();
    if (!cleanQ || cleanQ.length < 5) {
      showToastMsg('Question must be at least 5 characters long.');
      return;
    }
    const cleanOpts = newOptions.map((o) => o.trim()).filter(Boolean);
    if (cleanOpts.length < 2) {
      showToastMsg('Please provide at least 2 distinct options.');
      return;
    }

    setSubmitting(true);
    playCorrect();
    const newId = generateId('poll');
    const newPoll: CommunityPoll = {
      id: newId,
      question: cleanQ,
      options: cleanOpts,
      votes: {},
      authorId: uid,
      authorName: profile?.displayName || 'Anonymous Classmate',
      category: newCategory,
      createdAtMs: Date.now(),
    };

    // Optimistic UI update
    setPolls((prev) => [newPoll, ...prev]);
    showToastMsg('Your question was published! +20 XP earned ✨');
    void awardXpAndCoins(20, 10);

    setNewQuestion('');
    setNewOptions(['', '']);
    setActiveTab('all');

    // Persist to Firestore
    if (classId) {
      try {
        await setDoc(doc(db, 'classes', classId, 'polls', newId), {
          ...newPoll,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `classes/${classId}/polls/${newId}`, true);
      }
    }
    setSubmitting(false);
  };

  const todayPoll = polls[0] || DEFAULT_DAILY_POLL;
  const filteredPolls = polls.filter((p) => {
    if (filterCat === 'All') return true;
    return p.category === filterCat;
  });

  return (
    <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-sm space-y-4">
      {/* Header with Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="h-10 w-10 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-500 text-white flex items-center justify-center shadow-sm">
            <Vote className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-base sm:text-lg font-black flex items-center gap-1.5">
              <span>Daily Poll &amp; Q&amp;A Arena</span>
              <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[10px] font-extrabold uppercase">
                Live
              </span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Vote on today’s daily dilemma or ask any question to the campus community
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              playTap();
              setActiveTab('today');
            }}
            className={`min-h-[36px] px-3 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'today'
                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 shadow-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
            }`}
          >
            Today’s Poll
          </button>
          <button
            type="button"
            onClick={() => {
              playTap();
              setActiveTab('all');
            }}
            className={`min-h-[36px] px-3 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'all'
                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 shadow-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
            }`}
          >
            All Questions ({polls.length})
          </button>
          <button
            type="button"
            onClick={() => {
              playTap();
              setActiveTab('create');
            }}
            className={`min-h-[36px] px-3.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1 transition-all ${
              activeTab === 'create'
                ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-sm'
                : 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-400/40 hover:bg-amber-500/25'
            }`}
          >
            <Plus className="h-3.5 w-3.5" />
            Ask Question
          </button>
        </div>
      </div>

      {toast && (
        <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 px-3.5 py-2 text-xs font-bold text-emerald-800 dark:text-emerald-300">
          {toast}
        </div>
      )}

      {/* ==================== TODAY'S FEATURED POLL ==================== */}
      {activeTab === 'today' && (
        <div className="rounded-2xl bg-gradient-to-br from-amber-500/5 via-orange-500/5 to-cyan-500/5 border border-amber-500/20 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              Official Campus Question of the Day
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 font-semibold">
              <Clock className="h-3.5 w-3.5" />
              Rotates every 24h · +15 XP Reward
            </span>
          </div>

          <h3 className="font-display text-base sm:text-lg font-black text-slate-900 dark:text-white leading-snug">
            {todayPoll.question}
          </h3>

          {/* Options & Live Results */}
          <div className="space-y-2.5">
            {(() => {
              const totalVotes = Object.keys(todayPoll.votes || {}).length;
              const myVoteIdx = todayPoll.votes?.[uid] ?? localVotes[todayPoll.id];
              const hasVoted = myVoteIdx !== undefined;

              return todayPoll.options.map((opt, idx) => {
                const optVotes = Object.values(todayPoll.votes || {}).filter((v) => v === idx).length;
                const pct = totalVotes > 0 ? Math.round((optVotes / totalVotes) * 100) : 0;
                const isSelected = myVoteIdx === idx;

                return (
                  <button
                    key={`${todayPoll.id}-opt-${idx}`}
                    type="button"
                    onClick={() => handleVote(todayPoll, idx)}
                    className={`w-full text-left p-3 rounded-2xl border transition-all relative overflow-hidden group ${
                      isSelected
                        ? 'border-amber-400 bg-amber-500/15 ring-2 ring-amber-400/50'
                        : hasVoted
                          ? 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40'
                          : 'border-slate-200 dark:border-slate-800 hover:border-amber-400/80 bg-white dark:bg-slate-950/80 hover:bg-amber-50/40 dark:hover:bg-amber-950/20'
                    }`}
                  >
                    {/* Fill percentage bar */}
                    {hasVoted && (
                      <div
                        className={`absolute inset-y-0 left-0 transition-all duration-700 pointer-events-none ${
                          isSelected
                            ? 'bg-amber-400/25 dark:bg-amber-500/20'
                            : 'bg-slate-200/50 dark:bg-slate-800/50'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    )}

                    <div className="relative z-10 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`h-6 w-6 rounded-lg text-xs font-black flex items-center justify-center shrink-0 ${
                            isSelected
                              ? 'bg-amber-500 text-slate-950'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {isSelected ? <Check className="h-3.5 w-3.5" /> : String.fromCharCode(65 + idx)}
                        </span>
                        <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 truncate">
                          {opt}
                        </span>
                      </div>

                      {hasVoted && (
                        <div className="flex items-center gap-2 shrink-0 font-mono text-xs font-bold tabular-nums">
                          <span className="text-slate-500 dark:text-slate-400">{optVotes} votes</span>
                          <span className={`px-2 py-0.5 rounded-lg ${isSelected ? 'bg-amber-400 text-slate-950 font-black' : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'}`}>
                            {pct}%
                          </span>
                        </div>
                      )}
                    </div>
                  </button>
                );
              });
            })()}
          </div>

          {/* Action Row */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-amber-500/10 text-xs">
            <span className="text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-amber-500" />
              {Object.keys(todayPoll.votes || {}).length} total votes recorded
            </span>

            {onAskMork && (
              <button
                type="button"
                onClick={() => {
                  playTap();
                  onAskMork(
                    `Analyze today's campus poll: "${todayPoll.question}". The options are: ${todayPoll.options.join(
                      ', '
                    )}. Give an entertaining breakdown of each option, explain the science/strategy behind them, and predict which one is the most beneficial for students!`
                  );
                }}
                className="text-xs font-extrabold text-amber-700 dark:text-amber-300 hover:underline inline-flex items-center gap-1"
              >
                <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                Analyze Poll with Mork AI →
              </button>
            )}
          </div>
        </div>
      )}

      {/* ==================== ALL COMMUNITY QUESTIONS ==================== */}
      {activeTab === 'all' && (
        <div className="space-y-3">
          {/* Category Filter Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {POLL_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  playTap();
                  setFilterCat(cat);
                }}
                className={`px-3 py-1 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                  filterCat === cat
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {filteredPolls.map((poll) => {
              const totalVotes = Object.keys(poll.votes || {}).length;
              const myVoteIdx = poll.votes?.[uid] ?? localVotes[poll.id];
              const hasVoted = myVoteIdx !== undefined;

              return (
                <div
                  key={poll.id}
                  className="rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[10px] font-extrabold uppercase">
                      {poll.category}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      Asked by <strong className="text-slate-600 dark:text-slate-300">{poll.authorName}</strong>
                    </span>
                  </div>

                  <h4 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                    {poll.question}
                  </h4>

                  <div className="space-y-2">
                    {poll.options.map((opt, idx) => {
                      const optVotes = Object.values(poll.votes || {}).filter((v) => v === idx).length;
                      const pct = totalVotes > 0 ? Math.round((optVotes / totalVotes) * 100) : 0;
                      const isSelected = myVoteIdx === idx;

                      return (
                        <button
                          key={`${poll.id}-opt-${idx}`}
                          type="button"
                          onClick={() => handleVote(poll, idx)}
                          className={`w-full text-left p-2.5 rounded-xl border relative overflow-hidden transition-all text-xs font-bold ${
                            isSelected
                              ? 'border-amber-400 bg-amber-500/15 text-slate-900 dark:text-white'
                              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-amber-400/60'
                          }`}
                        >
                          {hasVoted && (
                            <div
                              className={`absolute inset-y-0 left-0 transition-all duration-700 pointer-events-none ${
                                isSelected ? 'bg-amber-400/25' : 'bg-slate-200/50 dark:bg-slate-800/50'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          )}

                          <div className="relative z-10 flex items-center justify-between gap-2">
                            <span className="truncate">{opt}</span>
                            {hasVoted && (
                              <span className="text-[11px] tabular-nums font-mono text-slate-500 shrink-0">
                                {pct}% ({optVotes})
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== ASK / CREATE QUESTION ==================== */}
      {activeTab === 'create' && (
        <form onSubmit={handleCreatePoll} className="space-y-3.5 pt-1">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Your Question or Dilemma
            </label>
            <input
              type="text"
              required
              maxLength={140}
              value={newQuestion}
              onChange={(e) => setNewQuestion(e.target.value)}
              placeholder="e.g. Which subject has the most interesting homework this week?"
              className="w-full rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 text-xs font-semibold focus:border-amber-400 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              Answer Options (2 to 4 choices)
            </label>
            <div className="space-y-2">
              {newOptions.map((opt, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="h-7 w-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-bold flex items-center justify-center shrink-0">
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <input
                    type="text"
                    required={idx < 2}
                    maxLength={70}
                    value={opt}
                    onChange={(e) => {
                      const next = [...newOptions];
                      next[idx] = e.target.value;
                      setNewOptions(next);
                    }}
                    placeholder={`Option ${idx + 1}`}
                    className="flex-1 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-3 py-2 text-xs font-medium focus:border-amber-400 outline-none"
                  />
                  {newOptions.length > 2 && (
                    <button
                      type="button"
                      onClick={() => setNewOptions((prev) => prev.filter((_, i) => i !== idx))}
                      className="h-8 w-8 rounded-lg bg-slate-100 dark:bg-slate-800 hover:text-rose-500 flex items-center justify-center text-slate-400"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {newOptions.length < 4 && (
              <button
                type="button"
                onClick={() => setNewOptions((prev) => [...prev, ''])}
                className="mt-2 text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline inline-flex items-center gap-1"
              >
                <Plus className="h-3 w-3" /> Add Choice {String.fromCharCode(65 + newOptions.length)}
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">Category</label>
              <select
                value={newCategory}
                onChange={(e) =>
                  setNewCategory(e.target.value as 'Academic' | 'STEM' | 'Campus' | 'Fun' | 'Debate')
                }
                className="w-full h-10 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-3 text-xs font-bold"
              >
                <option value="Campus">Campus Life</option>
                <option value="Academic">Academic &amp; Study</option>
                <option value="STEM">Science &amp; Tech</option>
                <option value="Fun">Fun &amp; Casual</option>
                <option value="Debate">Debate &amp; Opinions</option>
              </select>
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                disabled={submitting}
                className="w-full h-10 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:opacity-95 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-sm active:scale-95 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                {submitting ? 'Publishing…' : 'Publish Question (+20 XP)'}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
