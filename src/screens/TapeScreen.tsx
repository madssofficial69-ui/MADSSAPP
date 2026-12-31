import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Clapperboard,
  Copy,
  GraduationCap,
  Heart,
  Link2,
  Play,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
  Bookmark,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  increment,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { useSocial } from '../contexts/SocialContext';
import { AvatarBadge } from '../components/AvatarBadge';
import { playLike, playScrollSnap, playSend, playTap } from '../lib/sounds';
import { triggerHaptic } from '../lib/devicePrefs';
import { canModerate } from '../lib/rewards';
import { logHistoryEvent } from '../lib/activityHistory';
import {
  fileToSmallVideoDataUrl,
  formatVideoDuration,
  isSafeHttpUrl,
  parseVideoSource,
  probeVideoDuration,
} from '../lib/videoUtils';
import {
  formatRelativeDate,
  generateId,
  TAPE_MAX_SECONDS,
  type CampusVideo,
} from '../lib/types';

const TAPE_CATEGORIES = ['All', 'Study', 'Fun', 'Art', 'Music', 'Sports', 'Tech'] as const;

interface TapeScreenProps {
  onBack?: () => void;
  onAskMork?: (prompt: string) => void;
}

export function TapeScreen({ onBack, onAskMork }: TapeScreenProps) {
  const { profile, awardXpAndCoins } = useAuth();
  const { follow } = useSocial();
  const uid = profile?.uid ?? '';
  const classId = profile?.classId ?? '';
  const isTeacher = canModerate(profile);

  const [tapes, setTapes] = useState<CampusVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<string>('All');
  const [activeIdx, setActiveIdx] = useState(0);
  const [muted, setMuted] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [watchedIds, setWatchedIds] = useState<Set<string>>(() => new Set());

  // Composer state
  const [showComposer, setShowComposer] = useState(false);
  const [sourceMode, setSourceMode] = useState<'link' | 'upload'>('link');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [newCat, setNewCat] = useState<string>('Study');
  const [videoUrl, setVideoUrl] = useState('');
  const [videoDataUrl, setVideoDataUrl] = useState('');
  const [durationSec, setDurationSec] = useState<number>(45);
  const [audience, setAudience] = useState<'everyone' | 'mutual' | 'private'>(
    profile?.defaultTapeAudience ?? 'everyone'
  );
  const [uploadBusy, setUploadBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const reelRef = useRef<HTMLDivElement | null>(null);
  const slideRefs = useRef<Array<HTMLDivElement | null>>([]);
  const firstObserverSyncRef = useRef(true);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2200);
  };

  useEffect(() => {
    if (!classId || !uid) {
      setLoading(false);
      return;
    }
    const q = query(
      collection(db, 'classes', classId, 'videos'),
      orderBy('createdAt', 'desc'),
      limit(80)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as CampusVideo)
          .filter((v) => v.kind === 'tape');
        setTapes(list);
        setLoading(false);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, `classes/${classId}/videos`);
        setLoading(false);
      }
    );
    return unsub;
  }, [classId, uid]);

  const visibleTapes = useMemo(() => {
    return tapes.filter((t) => {
      if (t.audience === 'private' && t.authorId !== uid) return false;
      if (t.audience === 'mutual' && t.authorId !== uid && !follow.canInteractWith(t.authorId, t.authorRole)) return false;
      if (category !== 'All' && t.category.toLowerCase() !== category.toLowerCase()) return false;
      return true;
    });
  }, [tapes, category, uid, follow]);

  const safeIdx = visibleTapes.length > 0 ? Math.min(activeIdx, visibleTapes.length - 1) : 0;
  const activeTape = visibleTapes[safeIdx] ?? null;

  const scrollToTape = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(visibleTapes.length - 1, idx));
      setActiveIdx(clamped);
      const target = slideRefs.current[clamped];
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    [visibleTapes.length]
  );

  // Sync active slide via IntersectionObserver when scrolling naturally with wheel or touch swipe
  useEffect(() => {
    const container = reelRef.current;
    if (!container || visibleTapes.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            const idxAttr = entry.target.getAttribute('data-tape-idx');
            const idx = idxAttr ? Number(idxAttr) : -1;
            if (!Number.isNaN(idx) && idx >= 0) {
              setActiveIdx((prev) => {
                if (prev !== idx) {
                  if (!firstObserverSyncRef.current) {
                    playScrollSnap();
                    triggerHaptic(6);
                  }
                }
                firstObserverSyncRef.current = false;
                return idx;
              });
            }
          }
        }
      },
      { root: container, threshold: 0.6 }
    );

    slideRefs.current.slice(0, visibleTapes.length).forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [visibleTapes]);

  // ArrowUp / ArrowDown keyboard support for desktop reel scrolling
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (showComposer) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        scrollToTape(safeIdx + 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        scrollToTape(safeIdx - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [safeIdx, scrollToTape, showComposer]);

  useEffect(() => {
    if (!activeTape || !classId || !uid) return;
    if (watchedIds.has(activeTape.id)) return;
    const next = new Set(watchedIds);
    next.add(activeTape.id);
    setWatchedIds(next);
    updateDoc(doc(db, 'classes', classId, 'videos', activeTape.id), {
      viewCount: increment(1),
    }).catch(() => {});
  }, [activeTape?.id, classId, uid]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrMsg(null);
    setUploadBusy(true);
    try {
      const dur = await probeVideoDuration(file);
      if (dur > TAPE_MAX_SECONDS) {
        throw new Error(`Tape videos must be 1 minute (60s) or shorter. Your clip is ${formatVideoDuration(dur)}. Use the Video tab for longer videos (up to 30 min)!`);
      }
      const dataUrl = await fileToSmallVideoDataUrl(file);
      setVideoDataUrl(dataUrl);
      setDurationSec(Math.max(1, Math.min(TAPE_MAX_SECONDS, dur || 30)));
      playTap();
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Unable to process video clip.');
      setVideoDataUrl('');
    } finally {
      setUploadBusy(false);
      e.target.value = '';
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !classId) return;
    const cleanTitle = title.trim().slice(0, 80);
    if (!cleanTitle) {
      setErrMsg('Give your Tape a catchy title.');
      return;
    }
    const safeDur = Math.max(1, Math.min(TAPE_MAX_SECONDS, Math.round(durationSec || 30)));
    if (sourceMode === 'link') {
      if (!isSafeHttpUrl(videoUrl)) {
        setErrMsg('Enter a valid https:// video link (YouTube Shorts, Vimeo, Google Drive, or direct MP4).');
        return;
      }
    } else if (!videoDataUrl) {
      setErrMsg('Select a short video clip (under 60s and ~500 KB) or switch to Link mode.');
      return;
    }

    setSaving(true);
    setErrMsg(null);
    const id = generateId('tape');
    try {
      await setDoc(doc(db, 'classes', classId, 'videos', id), {
        id,
        classId,
        kind: 'tape',
        authorId: profile.uid,
        authorName: profile.displayName,
        authorAvatarId: profile.avatarId,
        authorPhotoUrl: profile.photoUrl ?? '',
        authorRole: profile.role,
        title: cleanTitle,
        description: description.trim().slice(0, 300),
        category: newCat,
        videoUrl: sourceMode === 'link' ? videoUrl.trim().slice(0, 500) : '',
        videoDataUrl: sourceMode === 'upload' ? videoDataUrl : '',
        thumbnailDataUrl: '',
        durationSec: safeDur,
        likedBy: [],
        savedBy: [],
        viewCount: 0,
        chapters: '',
        audience,
        createdAt: serverTimestamp(),
      });
      await awardXpAndCoins(8, 4).catch(() => {});
      logHistoryEvent({
        category: 'studio',
        title: `Posted Tape: ${cleanTitle}`,
        subtitle: `${newCat} · ${formatVideoDuration(safeDur)}`,
        meta: '+8 XP · +4 Coins',
      });
      playSend();
      setShowComposer(false);
      setTitle('');
      setDescription('');
      setVideoUrl('');
      setVideoDataUrl('');
      setDurationSec(45);
      setActiveIdx(0);
      showToast('Tape published! +8 XP · +4 Coins');
    } catch (err) {
      const info = handleFirestoreError(err, OperationType.CREATE, `classes/${classId}/videos/${id}`);
      setErrMsg(info.error);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleLike = async (tape: CampusVideo) => {
    if (!uid || !classId) return;
    const liked = (tape.likedBy ?? []).includes(uid);
    const next = liked
      ? tape.likedBy.filter((id) => id !== uid)
      : [...(tape.likedBy ?? []), uid].slice(0, 200);
    if (!liked) playLike();
    else playTap();
    try {
      await updateDoc(doc(db, 'classes', classId, 'videos', tape.id), { likedBy: next });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `classes/${classId}/videos/${tape.id}`);
    }
  };

  const handleToggleSave = async (tape: CampusVideo) => {
    if (!uid || !classId) return;
    const savedList = tape.savedBy ?? [];
    const saved = savedList.includes(uid);
    const next = saved ? savedList.filter((id) => id !== uid) : [...savedList, uid].slice(0, 200);
    playTap();
    try {
      await updateDoc(doc(db, 'classes', classId, 'videos', tape.id), { savedBy: next });
      showToast(saved ? 'Removed from saved' : 'Saved Tape!');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `classes/${classId}/videos/${tape.id}`);
    }
  };

  const handleDelete = async (tape: CampusVideo) => {
    if (!uid || !classId || (tape.authorId !== uid && !isTeacher)) return;
    playTap();
    try {
      await deleteDoc(doc(db, 'classes', classId, 'videos', tape.id));
      showToast('Tape deleted');
      setActiveIdx((i) => Math.max(0, i - 1));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `classes/${classId}/videos/${tape.id}`);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-4 pb-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to More"
              className="h-9 w-9 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
          <div>
            <h1 className="font-display text-2xl font-extrabold tracking-tight flex items-center gap-2">
              <Clapperboard className="h-6 w-6 text-rose-500" />
              Tape
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Scrollable 1-minute study &amp; campus shorts · Swipe or scroll vertically
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            playTap();
            setErrMsg(null);
            setShowComposer(true);
          }}
          className="min-h-[42px] px-4 rounded-xl madss-gradient text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm hover:opacity-95"
        >
          <Plus className="h-4 w-4" />
          Post Tape (1m)
        </button>
      </div>

      {/* Category Filter */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {TAPE_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => {
              playTap();
              setCategory(cat);
              setActiveIdx(0);
            }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              category === cat
                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {toast && (
        <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-3.5 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          {toast}
        </div>
      )}

      {loading ? (
        <div className="h-[520px] rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center">
          <span className="h-6 w-6 rounded-full border-2 border-indigo-200 border-t-indigo-600 animate-spin" />
        </div>
      ) : !activeTape ? (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center space-y-3">
          <Clapperboard className="h-10 w-10 mx-auto text-rose-400" />
          <h2 className="font-display text-lg font-bold">No Tapes in {category} yet</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            Share a 1-minute study hack, funny moment, art speed-run, or music clip with the campus community and earn +15 XP &amp; +10 Coins!
          </p>
          <button
            type="button"
            onClick={() => setShowComposer(true)}
            className="min-h-[42px] px-5 rounded-xl madss-gradient text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Plus className="h-4 w-4" />
            Post the First Tape
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,400px)_1fr] gap-5 items-start">
          {/* Scrollable Vertical 9:16 Snap-Scroll Tape Reel */}
          <div
            ref={reelRef}
            aria-label="Scrollable Tape feed"
            className="mx-auto w-full max-w-[380px] h-[calc(100dvh-var(--header-height,3.5rem)-var(--bottom-nav-height,4rem)-env(safe-area-inset-bottom,0px)-7rem)] min-h-[380px] max-h-[660px] overflow-y-auto snap-y snap-mandatory scroll-smooth madss-no-scrollbar rounded-3xl bg-slate-950 shadow-xl border border-slate-800"
          >
            {visibleTapes.map((tape, i) => {
              const parsed = Math.abs(i - safeIdx) <= 1 ? parseVideoSource(tape.videoUrl, tape.videoDataUrl) : null;
              const isCurrent = i === safeIdx;
              const isStudyTape = tape.category.toLowerCase() === 'study' || tape.category.toLowerCase() === 'tech';
              return (
                <div
                  key={tape.id}
                  ref={(el) => {
                    slideRefs.current[i] = el;
                  }}
                  data-tape-idx={i}
                  className="relative h-full w-full shrink-0 snap-start snap-always overflow-hidden bg-slate-950"
                >
                  {parsed?.type === 'iframe' ? (
                    <iframe
                      src={parsed.src}
                      title={tape.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="h-full w-full border-0"
                    />
                  ) : parsed?.type === 'direct' ? (
                    <video
                      src={parsed.src}
                      controls
                      autoPlay={isCurrent}
                      loop
                      muted={muted}
                      playsInline
                      className="h-full w-full object-cover bg-black"
                    />
                  ) : (
                    <div className="h-full w-full flex flex-col items-center justify-center p-6 text-center text-white/80">
                      <Play className="h-10 w-10 mb-2" />
                      <p className="text-sm font-semibold">{tape.title}</p>
                      <p className="text-xs text-white/60 mt-1">
                        {Math.abs(i - safeIdx) <= 1 ? 'Video link unavailable' : 'Scroll here to play'}
                      </p>
                    </div>
                  )}

                  {/* Scrim & Educational Info Overlay */}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent p-4 pt-16 text-white">
                    <div className="flex items-center gap-2 mb-1.5">
                      <AvatarBadge
                        name={tape.authorName}
                        avatarId={tape.authorAvatarId}
                        photoUrl={tape.authorPhotoUrl}
                        size="xs"
                      />
                      <span className="text-xs font-bold truncate">{tape.authorName}</span>
                      <span className="text-[11px] text-white/70">· {formatVideoDuration(tape.durationSec)}</span>
                    </div>
                    <p className="text-sm font-bold leading-snug">{tape.title}</p>
                    {tape.description && (
                      <p className="text-xs text-white/80 line-clamp-2 mt-0.5">{tape.description}</p>
                    )}
                    <p className="mt-1.5 inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 border border-emerald-400/40 px-2 py-0.5 text-[10px] font-bold text-emerald-200">
                      <GraduationCap className="h-3 w-3" />
                      {isStudyTape ? 'Study Spotlight · Scroll for next' : `${tape.category} Short · Tap AI for Study Notes`}
                    </p>
                  </div>

                  {/* Top Badges & Mute */}
                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
                    <span className="rounded-lg bg-black/60 px-2 py-1 text-[10px] font-bold text-white/85 tabular-nums">
                      {i + 1} / {visibleTapes.length}
                    </span>
                    <div className="flex items-center gap-1.5 pointer-events-auto">
                      <span className="rounded-lg bg-black/60 px-2 py-1 text-[10px] font-bold text-white tabular-nums">
                        {tape.category} · {formatVideoDuration(tape.durationSec)}
                      </span>
                      {parsed?.type === 'direct' && (
                        <button
                          type="button"
                          onClick={() => setMuted((m) => !m)}
                          aria-label={muted ? 'Unmute' : 'Mute'}
                          className="h-8 w-8 rounded-full bg-black/60 text-white flex items-center justify-center"
                        >
                          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Right Vertical Action Rail */}
                  <div className="absolute right-3 bottom-24 flex flex-col items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleToggleLike(tape)}
                      aria-label="Like Tape"
                      className="flex flex-col items-center gap-0.5 text-white"
                    >
                      <span
                        className={`h-10 w-10 rounded-full flex items-center justify-center transition ${
                          (tape.likedBy ?? []).includes(uid) ? 'bg-rose-500 text-white' : 'bg-black/65 text-white'
                        }`}
                      >
                        <Heart className={`h-5 w-5 ${(tape.likedBy ?? []).includes(uid) ? 'fill-current' : ''}`} />
                      </span>
                      <span className="text-[11px] font-bold tabular-nums">{tape.likedBy?.length ?? 0}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleSave(tape)}
                      aria-label="Save Tape"
                      className="flex flex-col items-center gap-0.5 text-white"
                    >
                      <span
                        className={`h-10 w-10 rounded-full flex items-center justify-center ${
                          (tape.savedBy ?? []).includes(uid) ? 'bg-amber-500 text-white' : 'bg-black/65 text-white'
                        }`}
                      >
                        <Bookmark className={`h-4 w-4 ${(tape.savedBy ?? []).includes(uid) ? 'fill-current' : ''}`} />
                      </span>
                      <span className="text-[10px] font-semibold">Save</span>
                    </button>

                    {onAskMork && (
                      <button
                        type="button"
                        onClick={() => {
                          playTap();
                          onAskMork(
                            `Analyze this short video "${tape.title}" (${tape.category}) by ${tape.authorName}. ${tape.description || ''} Give key takeaways, study insights, and 2 quiz questions.`
                          );
                        }}
                        aria-label="Analyze short with Mork AI"
                        title="Study Breakdown with Mork AI"
                        className="flex flex-col items-center gap-0.5 text-white"
                      >
                        <span className="h-10 w-10 rounded-full bg-gradient-to-br from-teal-500 to-sky-600 text-white flex items-center justify-center shadow-md ring-1 ring-white/25">
                          <Sparkles className="h-4 w-4" />
                        </span>
                        <span className="text-[10px] font-bold">Study AI</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(tape.videoUrl || tape.title).catch(() => {});
                        playTap();
                        showToast('Copied Tape link!');
                      }}
                      aria-label="Copy Tape link"
                      className="h-10 w-10 rounded-full bg-black/65 text-white flex items-center justify-center"
                    >
                      <Copy className="h-4 w-4" />
                    </button>

                    {(tape.authorId === uid || isTeacher) && (
                      <button
                        type="button"
                        onClick={() => handleDelete(tape)}
                        aria-label="Delete Tape"
                        className="h-10 w-10 rounded-full bg-black/65 hover:bg-rose-600 text-white flex items-center justify-center"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Controls & Up Next Tape Queue */}
          <div className="space-y-4">
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between gap-2">
              <div className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                Tape <strong>{safeIdx + 1}</strong> of <strong>{visibleTapes.length}</strong> · {activeTape.viewCount ?? 0} views
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safeIdx === 0}
                  onClick={() => {
                    playTap();
                    scrollToTape(safeIdx - 1);
                  }}
                  aria-label="Previous Tape"
                  className="h-9 w-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center disabled:opacity-40"
                >
                  <ChevronUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={safeIdx >= visibleTapes.length - 1}
                  onClick={() => {
                    playTap();
                    scrollToTape(safeIdx + 1);
                  }}
                  aria-label="Next Tape"
                  className="h-9 w-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center disabled:opacity-40"
                >
                  <ChevronDown className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
              <h2 className="font-display text-sm font-bold">Up Next Tapes (Scroll or Tap)</h2>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[420px] overflow-y-auto">
                {visibleTapes.map((t, i) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      playTap();
                      scrollToTape(i);
                    }}
                    className={`madss-card-lift w-full py-2.5 px-2 rounded-xl flex items-center gap-3 text-left transition-colors ${
                      i === safeIdx ? 'bg-indigo-50 dark:bg-indigo-950/50' : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="h-12 w-9 rounded-lg bg-gradient-to-br from-rose-500 to-indigo-600 text-white flex items-center justify-center shrink-0">
                      <Play className="h-4 w-4 fill-current ml-0.5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold truncate">{t.title}</p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {t.authorName} · {t.category} · {formatVideoDuration(t.durationSec)} · {formatRelativeDate(t.createdAt)}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Post Tape Modal */}
      <AnimatePresence>
        {showComposer && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowComposer(false)}
            className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.form
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handlePublish}
              className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3.5 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-lg font-bold">Post a 1-Min Tape</h2>
                  <p className="text-xs text-slate-500">Maximum duration: 60 seconds</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowComposer(false)}
                  aria-label="Close"
                  className="h-8 w-8 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setSourceMode('link')}
                  className={`min-h-[36px] rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 ${
                    sourceMode === 'link' ? 'bg-white dark:bg-slate-900 shadow-sm' : 'text-slate-500'
                  }`}
                >
                  <Link2 className="h-3.5 w-3.5" /> Video Link
                </button>
                <button
                  type="button"
                  onClick={() => setSourceMode('upload')}
                  className={`min-h-[36px] rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 ${
                    sourceMode === 'upload' ? 'bg-white dark:bg-slate-900 shadow-sm' : 'text-slate-500'
                  }`}
                >
                  <Upload className="h-3.5 w-3.5" /> Short Clip
                </button>
              </div>

              <input
                type="text"
                required
                maxLength={80}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Catchy Tape title…"
                className="w-full min-h-[40px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 text-sm"
              />

              <textarea
                rows={2}
                maxLength={300}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Caption or hashtags (optional)…"
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 p-3 text-xs"
              />

              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={newCat}
                  onChange={(e) => setNewCat(e.target.value)}
                  className="min-h-[40px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 text-xs font-semibold"
                >
                  {TAPE_CATEGORIES.filter((c) => c !== 'All').map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <div className="flex items-center gap-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3">
                  <span className="text-[11px] text-slate-500">Sec:</span>
                  <input
                    type="number"
                    min={5}
                    max={60}
                    value={durationSec}
                    onChange={(e) => setDurationSec(Math.min(60, Math.max(1, Number(e.target.value) || 30)))}
                    className="w-full bg-transparent text-xs font-bold tabular-nums focus:outline-none"
                  />
                </div>
              </div>

              {sourceMode === 'link' ? (
                <input
                  type="url"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://youtube.com/shorts/... or direct .mp4"
                  className="w-full min-h-[40px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 text-xs"
                />
              ) : (
                <label className="block rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-4 text-center cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <input type="file" accept="video/*" onChange={handleFileChange} className="hidden" />
                  <Upload className="h-5 w-5 mx-auto text-indigo-500 mb-1" />
                  <p className="text-xs font-semibold">
                    {uploadBusy
                      ? 'Checking clip duration…'
                      : videoDataUrl
                        ? `Clip ready (${formatVideoDuration(durationSec)})`
                        : 'Pick a short clip (≤ 60s, ~500 KB max)'}
                  </p>
                </label>
              )}

              <select
                value={audience}
                onChange={(e) => setAudience(e.target.value as 'everyone' | 'mutual' | 'private')}
                className="w-full min-h-[40px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 text-xs font-semibold"
                aria-label="Tape privacy"
              >
                <option value="everyone">Visible to: Everyone</option>
                <option value="mutual">Visible to: Mutual Joins Only</option>
                <option value="private">Visible to: Only Me (Private)</option>
              </select>

              {errMsg && <p className="text-xs text-rose-600 dark:text-rose-400">{errMsg}</p>}

              <button
                type="submit"
                disabled={saving || uploadBusy}
                className="w-full min-h-[44px] rounded-xl madss-gradient text-white text-sm font-bold disabled:opacity-50"
              >
                {saving ? 'Publishing…' : 'Publish Tape (+8 XP)'}
              </button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
