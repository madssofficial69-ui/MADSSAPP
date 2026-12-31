import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Eye,
  Lock,
  Pause,
  Play,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { AvatarBadge } from './AvatarBadge';
import type { StoryGroup } from './StoryStrip';
import { canModerate } from '../lib/rewards';
import { playLike, playSend, playTap } from '../lib/sounds';
import { downloadStoryCard, isStoryHighlighted, toggleHighlight } from '../lib/storyKeep';
import {
  formatRelativeDate,
  getStoryGradient,
  REACTION_OPTIONS,
  type ClassMember,
  type ReactionKey,
  type Story,
} from '../lib/types';

interface StoryViewerProps {
  groups: StoryGroup[];
  initialGroupIndex: number;
  members: ClassMember[];
  onClose: () => void;
  onReplyToStory: (authorId: string, replyText: string, snippet: string) => Promise<void>;
  onOpenProfile?: (authorId: string) => void;
}

const SLIDE_DURATION_MS = 5500;

export function StoryViewer({
  groups,
  initialGroupIndex,
  members,
  onClose,
  onReplyToStory,
  onOpenProfile,
}: StoryViewerProps) {
  const { profile } = useAuth();
  const uid = profile?.uid ?? '';
  const classId = profile?.classId ?? '';
  const canMod = canModerate(profile);

  const [groupIdx, setGroupIdx] = useState(initialGroupIndex);
  const [slideIdx, setSlideIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const [replyDraft, setReplyDraft] = useState('');
  const [replySending, setReplySending] = useState(false);
  const [replySentNote, setReplySentNote] = useState<string | null>(null);
  const [burstEmoji, setBurstEmoji] = useState<string | null>(null);
  const [showViewers, setShowViewers] = useState(false);
  const [kept, setKept] = useState(false);

  const currentGroup = groups[groupIdx];
  const currentStory: Story | undefined = currentGroup?.stories[slideIdx];
  const isMine = currentStory?.authorId === uid;

  useEffect(() => {
    if (!currentStory || !uid) {
      setKept(false);
      return;
    }
    setKept(isStoryHighlighted(uid, currentStory.id));
  }, [currentStory?.id, uid]);

  // Record view in Firestore when opening a story
  useEffect(() => {
    if (!currentStory || !uid || !classId || currentStory.authorId === uid) return;
    if ((currentStory.viewerIds ?? []).includes(uid)) return;
    const nextViewers = Array.from(new Set([...(currentStory.viewerIds ?? []), uid])).slice(0, 120);
    updateDoc(doc(db, 'classes', classId, 'stories', currentStory.id), {
      viewerIds: nextViewers,
    }).catch(() => {
      // Non-critical viewer tracking
    });
  }, [currentStory?.id, uid, classId]);

  const goNext = () => {
    if (!currentGroup) {
      onClose();
      return;
    }
    if (slideIdx < currentGroup.stories.length - 1) {
      setSlideIdx((s) => s + 1);
      setProgress(0);
      setShowViewers(false);
    } else if (groupIdx < groups.length - 1) {
      setGroupIdx((g) => g + 1);
      setSlideIdx(0);
      setProgress(0);
      setShowViewers(false);
    } else {
      onClose();
    }
  };

  const goPrev = () => {
    if (slideIdx > 0) {
      setSlideIdx((s) => s - 1);
      setProgress(0);
      setShowViewers(false);
    } else if (groupIdx > 0) {
      const prevGroup = groups[groupIdx - 1];
      setGroupIdx((g) => g - 1);
      setSlideIdx(Math.max(0, prevGroup.stories.length - 1));
      setProgress(0);
      setShowViewers(false);
    }
  };

  // Auto-advance timer
  useEffect(() => {
    if (paused || showViewers || !currentStory) return;
    const stepMs = 80;
    const id = window.setInterval(() => {
      setProgress((prev) => {
        const next = prev + (stepMs / SLIDE_DURATION_MS) * 100;
        if (next >= 100) {
          window.setTimeout(goNext, 0);
          return 0;
        }
        return next;
      });
    }, stepMs);
    return () => window.clearInterval(id);
  }, [paused, showViewers, groupIdx, slideIdx, currentStory?.id]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') goNext();
      if (e.key === 'ArrowLeft') goPrev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [groupIdx, slideIdx, groups.length]);

  if (!currentGroup || !currentStory) return null;

  const handleToggleKeep = () => {
    if (!uid) return;
    const res = toggleHighlight(uid, currentStory);
    setKept(res.saved);
    playTap();
    setReplySentNote(res.saved ? 'Saved to your Highlights!' : 'Removed from Highlights');
    window.setTimeout(() => setReplySentNote(null), 1800);
  };

  const handleDownload = () => {
    playTap();
    downloadStoryCard(currentStory);
    setReplySentNote('Momento image downloaded');
    window.setTimeout(() => setReplySentNote(null), 1800);
  };

  const handleCopyText = () => {
    if (!currentStory.caption) return;
    navigator.clipboard?.writeText(currentStory.caption).catch(() => {});
    playTap();
    setReplySentNote('Momento text copied!');
    window.setTimeout(() => setReplySentNote(null), 1800);
  };

  const handleVotePoll = async (optionIdx: number) => {
    if (!uid || !classId || !currentStory) return;
    playTap();
    const nextVotes = { ...(currentStory.pollVotes ?? {}), [uid]: optionIdx };
    try {
      await updateDoc(doc(db, 'classes', classId, 'stories', currentStory.id), {
        pollVotes: nextVotes,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `classes/${classId}/stories/${currentStory.id}`);
    }
  };

  const handleReact = async (key: ReactionKey, emoji: string) => {
    playLike();
    setBurstEmoji(emoji);
    window.setTimeout(() => setBurstEmoji(null), 900);
    if (!uid || !classId) return;
    const current = currentStory.reactions ?? {};
    const list = Array.isArray(current[key]) ? current[key] : [];
    const nextList = list.includes(uid)
      ? list.filter((id) => id !== uid)
      : [...list, uid].slice(0, 60);
    const nextReactions = { ...current };
    if (nextList.length === 0) delete nextReactions[key];
    else nextReactions[key] = nextList;
    try {
      await updateDoc(doc(db, 'classes', classId, 'stories', currentStory.id), {
        reactions: nextReactions,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `classes/${classId}/stories/${currentStory.id}`);
    }
  };

  const handleReplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyDraft.trim() || isMine) return;
    setReplySending(true);
    try {
      const snippet = currentStory.caption || (currentStory.mediaType === 'photo' ? 'Photo Momento' : 'Momento');
      await onReplyToStory(currentStory.authorId, replyDraft.trim(), snippet);
      playSend();
      setReplyDraft('');
      setReplySentNote('Reply sent to chat');
      window.setTimeout(() => setReplySentNote(null), 2000);
    } finally {
      setReplySending(false);
    }
  };

  const handleDelete = async () => {
    if (!classId || (!isMine && !canMod)) return;
    try {
      await deleteDoc(doc(db, 'classes', classId, 'stories', currentStory.id));
      goNext();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `classes/${classId}/stories/${currentStory.id}`);
    }
  };

  const viewers = (currentStory.viewerIds ?? [])
    .map((id) => members.find((m) => m.uid === id))
    .filter((m): m is ClassMember => Boolean(m));

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-md flex items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      {/* Desktop prev/next arrows */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          goPrev();
        }}
        aria-label="Previous story"
        className="hidden sm:flex absolute left-6 h-11 w-11 rounded-full bg-white/15 hover:bg-white/25 text-white items-center justify-center transition-colors"
      >
        <ChevronLeft className="h-6 w-6" />
      </button>

      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full h-full sm:h-[88vh] sm:max-w-[420px] sm:rounded-3xl overflow-hidden bg-slate-900 shadow-2xl flex flex-col"
      >
        {/* Background Media */}
        {currentStory.mediaType === 'photo' && currentStory.photoDataUrl ? (
          <div className="absolute inset-0 bg-slate-950">
            <img
              src={currentStory.photoDataUrl}
              alt={currentStory.caption || `${currentStory.authorName}'s story`}
              className="h-full w-full object-contain sm:object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-transparent to-black/75" />
          </div>
        ) : (
          <div
            className={`absolute inset-0 bg-gradient-to-br ${getStoryGradient(currentStory.bgGradient)} flex flex-col items-center justify-center px-8 text-center`}
          >
            {currentStory.moodEmoji && (
              <span className="text-5xl mb-4 select-none drop-shadow-md">
                {currentStory.moodEmoji}
              </span>
            )}
            <p
              className={`text-2xl sm:text-3xl text-white leading-snug break-words drop-shadow-sm ${
                currentStory.fontStyle === 'bold'
                  ? 'font-display font-black tracking-tight'
                  : currentStory.fontStyle === 'italic'
                    ? 'font-serif italic font-semibold'
                    : currentStory.fontStyle === 'mono'
                      ? 'font-mono font-bold text-xl sm:text-2xl'
                      : 'font-display font-bold'
              }`}
            >
              {currentStory.caption}
            </p>
            {currentStory.pollQuestion && Array.isArray(currentStory.pollOptions) && currentStory.pollOptions.length === 2 && (() => {
              const votes = currentStory.pollVotes ?? {};
              const myVote = votes[uid];
              const total = Object.keys(votes).length;
              return (
                <div className="relative z-20 mt-5 w-full max-w-[270px] rounded-2xl bg-black/35 backdrop-blur-md p-3.5 border border-white/25 space-y-2 text-left">
                  <p className="text-xs font-bold text-white">{currentStory.pollQuestion}</p>
                  <div className="space-y-1.5">
                    {currentStory.pollOptions.map((opt, idx) => {
                      const cnt = Object.values(votes).filter((v) => v === idx).length;
                      const pct = total > 0 ? Math.round((cnt / total) * 100) : 0;
                      const picked = myVote === idx;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleVotePoll(idx);
                          }}
                          className={`relative w-full overflow-hidden rounded-xl px-3 py-2 text-xs font-bold flex items-center justify-between border transition ${
                            picked ? 'border-amber-300 bg-white/25 text-white' : 'border-white/25 bg-white/10 text-white hover:bg-white/20'
                          }`}
                        >
                          <span className="absolute inset-y-0 left-0 bg-teal-400/35 transition-all" style={{ width: myVote !== undefined ? `${pct}%` : '0%' }} />
                          <span className="relative z-10">{opt}</span>
                          {myVote !== undefined && <span className="relative z-10 tabular-nums">{pct}%</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* Tap Zones */}
        <button
          type="button"
          aria-label="Previous slide"
          onClick={goPrev}
          className="absolute inset-y-20 left-0 w-1/3 z-10 cursor-pointer"
        />
        <button
          type="button"
          aria-label="Next slide"
          onClick={goNext}
          className="absolute inset-y-20 right-0 w-1/3 z-10 cursor-pointer"
        />

        {/* Top Progress Bars + Author Header */}
        <div className="relative z-20 p-3.5 space-y-3">
          <div className="flex gap-1">
            {currentGroup.stories.map((s, idx) => (
              <div key={s.id} className="h-1 flex-1 rounded-full bg-white/30 overflow-hidden">
                <div
                  className="h-full bg-white rounded-full transition-all duration-75"
                  style={{
                    width: idx < slideIdx ? '100%' : idx === slideIdx ? `${progress}%` : '0%',
                  }}
                />
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onOpenProfile?.(currentStory.authorId)}
              className="flex items-center gap-2.5 min-w-0 text-left"
            >
              <AvatarBadge
                name={currentStory.authorName}
                avatarId={currentStory.authorAvatarId}
                photoUrl={currentStory.authorPhotoUrl}
                size="sm"
              />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white truncate drop-shadow">
                  {currentStory.authorName}
                </p>
                <p className="text-[11px] text-white/80 tabular-nums flex items-center gap-1.5">
                  {formatRelativeDate(currentStory.createdAt)}
                  {currentStory.audience === 'mutual' && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-white/20 px-1.5 py-0.5 text-[9px] font-bold">
                      <Lock className="h-2.5 w-2.5" /> Mutuals
                    </span>
                  )}
                  {currentStory.audience === 'private' && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/80 text-slate-950 px-1.5 py-0.5 text-[9px] font-bold">
                      <Lock className="h-2.5 w-2.5" /> Private
                    </span>
                  )}
                </p>
              </div>
            </button>

            <div className="flex items-center gap-1">
              {currentStory.caption && (
                <button
                  type="button"
                  onClick={handleCopyText}
                  aria-label="Copy story text"
                  title="Copy text"
                  className="h-9 w-9 rounded-full bg-black/30 hover:bg-black/45 text-white flex items-center justify-center"
                >
                  <Copy className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={handleToggleKeep}
                aria-label={kept ? 'Remove from Highlights' : 'Keep in Highlights'}
                title={kept ? 'Saved in Highlights' : 'Keep in Highlights'}
                className={`h-9 w-9 rounded-full flex items-center justify-center transition-colors ${
                  kept
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-black/30 hover:bg-black/45 text-white'
                }`}
              >
                <Bookmark className={`h-4 w-4 ${kept ? 'fill-current' : ''}`} />
              </button>
              <button
                type="button"
                onClick={handleDownload}
                aria-label="Download story"
                title="Download story"
                className="h-9 w-9 rounded-full bg-black/30 hover:bg-black/45 text-white flex items-center justify-center"
              >
                <Download className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? 'Resume story' : 'Pause story'}
                className="h-9 w-9 rounded-full bg-black/30 hover:bg-black/45 text-white flex items-center justify-center"
              >
                {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
              </button>
              {(isMine || canMod) && (
                <button
                  type="button"
                  onClick={handleDelete}
                  aria-label="Delete Momento"
                  className="h-9 w-9 rounded-full bg-black/30 hover:bg-rose-600/80 text-white flex items-center justify-center"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Momento viewer"
                className="h-9 w-9 rounded-full bg-black/30 hover:bg-black/45 text-white flex items-center justify-center"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Reaction Burst Overlay */}
        <AnimatePresence>
          {burstEmoji && (
            <motion.div
              key={burstEmoji}
              initial={{ scale: 0.4, opacity: 0, y: 20 }}
              animate={{ scale: 1.5, opacity: 1, y: -40 }}
              exit={{ scale: 2, opacity: 0, y: -90 }}
              transition={{ duration: 0.7 }}
              className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center text-6xl"
            >
              {burstEmoji}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bottom Caption, Reactions & Reply */}
        <div className="relative z-20 mt-auto p-4 space-y-3">
          {currentStory.mediaType === 'photo' && currentStory.caption && (
            <p className="text-sm font-medium text-white text-center drop-shadow-md px-2">
              {currentStory.moodEmoji ? `${currentStory.moodEmoji} ` : ''}
              {currentStory.caption}
            </p>
          )}

          {replySentNote && (
            <p className="text-center text-xs font-semibold text-teal-300">{replySentNote}</p>
          )}

          {isMine ? (
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setShowViewers((v) => !v)}
                className="inline-flex items-center gap-2 rounded-full bg-white/15 hover:bg-white/25 px-4 py-2 text-xs font-semibold text-white backdrop-blur-sm"
              >
                <Eye className="h-4 w-4" />
                <span className="tabular-nums">{viewers.length} seen</span>
              </button>
              <div className="flex items-center gap-1.5 text-white/90 text-xs">
                {Object.entries(currentStory.reactions ?? {}).map(([key, users]) => {
                  const opt = REACTION_OPTIONS.find((r) => r.key === key);
                  if (!opt || !Array.isArray(users) || users.length === 0) return null;
                  return (
                    <span
                      key={key}
                      className="rounded-full bg-black/35 px-2 py-1 inline-flex items-center gap-1 tabular-nums"
                    >
                      {opt.emoji} {users.length}
                    </span>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-1">
                {REACTION_OPTIONS.map((opt) => {
                  const count = Array.isArray(currentStory.reactions?.[opt.key])
                    ? currentStory.reactions[opt.key].length
                    : 0;
                  const active =
                    Array.isArray(currentStory.reactions?.[opt.key]) &&
                    currentStory.reactions[opt.key].includes(uid);
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => handleReact(opt.key, opt.emoji)}
                      aria-label={opt.label}
                      className={`flex-1 min-h-[38px] rounded-full text-base flex items-center justify-center gap-1 backdrop-blur-sm transition-transform active:scale-125 ${
                        active ? 'bg-white/35 ring-1 ring-white' : 'bg-white/15 hover:bg-white/25'
                      }`}
                    >
                      <span>{opt.emoji}</span>
                      {count > 0 && (
                        <span className="text-[11px] font-bold text-white tabular-nums">{count}</span>
                      )}
                    </button>
                  );
                })}
              </div>

              <form onSubmit={handleReplySubmit} className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={300}
                  value={replyDraft}
                  onFocus={() => setPaused(true)}
                  onBlur={() => setPaused(false)}
                  onChange={(e) => setReplyDraft(e.target.value)}
                  placeholder={`Reply to ${currentStory.authorName.split(' ')[0]}…`}
                  className="flex-1 min-h-[42px] rounded-full bg-white/15 border border-white/30 px-4 text-sm text-white placeholder:text-white/70 focus:outline-none focus:ring-2 focus:ring-teal-400 backdrop-blur-sm"
                />
                <button
                  type="submit"
                  disabled={replySending || !replyDraft.trim()}
                  aria-label="Send story reply"
                  className="h-10 w-10 shrink-0 rounded-full bg-teal-500 hover:bg-teal-400 text-white flex items-center justify-center disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>
          )}
        </div>

        {/* Seen-By Drawer for Story Author */}
        <AnimatePresence>
          {showViewers && isMine && (
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ duration: 0.2 }}
              className="absolute inset-x-0 bottom-0 z-30 max-h-[55%] rounded-t-3xl bg-white dark:bg-slate-900 p-5 overflow-y-auto shadow-2xl"
            >
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                  Viewed by ({viewers.length})
                </h3>
                <button
                  type="button"
                  onClick={() => setShowViewers(false)}
                  aria-label="Close viewers"
                  className="h-8 w-8 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {viewers.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                  No views yet. Classmates who view your Momento will appear here.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {viewers.map((v) => (
                    <div key={v.uid} className="py-2.5 flex items-center gap-3">
                      <AvatarBadge name={v.displayName} avatarId={v.avatarId} photoUrl={v.photoUrl} size="sm" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {v.displayName}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {v.role === 'teacher' ? 'Teacher' : 'Student'}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          goNext();
        }}
        aria-label="Next story"
        className="hidden sm:flex absolute right-6 h-11 w-11 rounded-full bg-white/15 hover:bg-white/25 text-white items-center justify-center transition-colors"
      >
        <ChevronRight className="h-6 w-6" />
      </button>
    </motion.div>
  );
}
