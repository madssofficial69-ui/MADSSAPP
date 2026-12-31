import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  Clock,
  Copy,
  Film,
  Heart,
  Image as ImageIcon,
  Link2,
  Play,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  increment,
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
import { useSocial } from '../contexts/SocialContext';
import { AvatarBadge } from '../components/AvatarBadge';
import { playCoin, playLike, playSend, playTap } from '../lib/sounds';
import { canModerate } from '../lib/rewards';
import { logHistoryEvent } from '../lib/activityHistory';
import {
  fileToSmallVideoDataUrl,
  formatVideoDuration,
  isSafeHttpUrl,
  parseChapters,
  parseVideoSource,
  probeVideoDuration,
} from '../lib/videoUtils';
import {
  compressImageToDataUrl,
  formatRelativeDate,
  generateId,
  LONG_VIDEO_MAX_SECONDS,
  type CampusVideo,
} from '../lib/types';

const VIDEO_CATEGORIES = ['All', 'Lessons', 'Tutorials', 'Science', 'Projects', 'Music', 'Sports', 'Vlogs'] as const;

interface VideoScreenProps {
  onBack?: () => void;
  onAskMork?: (prompt: string) => void;
}

export function VideoScreen({ onBack, onAskMork }: VideoScreenProps) {
  const { profile, awardXpAndCoins } = useAuth();
  const { follow } = useSocial();
  const uid = profile?.uid ?? '';
  const classId = profile?.classId ?? '';
  const isTeacher = canModerate(profile);

  const [videos, setVideos] = useState<CampusVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'liked' | 'views'>('newest');
  const [savedOnly, setSavedOnly] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [claimedWatchIds, setClaimedWatchIds] = useState<Set<string>>(() => {
    try {
      const raw = window.localStorage.getItem(`madss_watched_videos_${uid}`);
      return new Set(raw ? JSON.parse(raw) : []);
    } catch {
      return new Set();
    }
  });

  // Upload composer
  const [showComposer, setShowComposer] = useState(false);
  const [sourceMode, setSourceMode] = useState<'link' | 'upload'>('link');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [newCat, setNewCat] = useState('Lessons');
  const [videoUrl, setVideoUrl] = useState('');
  const [videoDataUrl, setVideoDataUrl] = useState('');
  const [thumbDataUrl, setThumbDataUrl] = useState('');
  const [durMin, setDurMin] = useState(5);
  const [durSec, setDurSec] = useState(0);
  const [chapters, setChapters] = useState('');
  const [audience, setAudience] = useState<'everyone' | 'mutual' | 'private'>(
    profile?.defaultVideoAudience ?? 'everyone'
  );
  const [uploadBusy, setUploadBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2400);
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
          .filter((v) => v.kind === 'video');
        setVideos(list);
        setLoading(false);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, `classes/${classId}/videos`);
        setLoading(false);
      }
    );
    return unsub;
  }, [classId, uid]);

  const filteredVideos = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = videos.filter((v) => {
      if (v.audience === 'private' && v.authorId !== uid) return false;
      if (v.audience === 'mutual' && v.authorId !== uid && !follow.canInteractWith(v.authorId, v.authorRole)) return false;
      if (category !== 'All' && v.category.toLowerCase() !== category.toLowerCase()) return false;
      if (savedOnly && !(v.savedBy ?? []).includes(uid)) return false;
      if (q && !`${v.title} ${v.description} ${v.authorName} ${v.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
    if (sortBy === 'liked') {
      list = [...list].sort((a, b) => (b.likedBy?.length ?? 0) - (a.likedBy?.length ?? 0));
    } else if (sortBy === 'views') {
      list = [...list].sort((a, b) => (b.viewCount ?? 0) - (a.viewCount ?? 0));
    }
    return list;
  }, [videos, category, savedOnly, search, sortBy, uid, follow]);

  const activeVideo = useMemo(
    () => filteredVideos.find((v) => v.id === activeId) ?? filteredVideos[0] ?? null,
    [filteredVideos, activeId]
  );

  const selectVideo = (v: CampusVideo) => {
    playTap();
    setActiveId(v.id);
    if (classId) {
      updateDoc(doc(db, 'classes', classId, 'videos', v.id), {
        viewCount: increment(1),
      }).catch(() => {});
    }
  };

  const handleMarkWatched = async (v: CampusVideo) => {
    if (!uid || claimedWatchIds.has(v.id)) return;
    const next = new Set(claimedWatchIds);
    next.add(v.id);
    setClaimedWatchIds(next);
    try {
      window.localStorage.setItem(`madss_watched_videos_${uid}`, JSON.stringify(Array.from(next).slice(-120)));
    } catch {
      // ignore
    }
    await awardXpAndCoins(10, 5).catch(() => {});
    playCoin();
    showToast('Watched reward claimed! +10 XP · +5 Coins');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrMsg(null);
    setUploadBusy(true);
    try {
      const dur = await probeVideoDuration(file);
      if (dur > LONG_VIDEO_MAX_SECONDS) {
        throw new Error(`Maximum video duration is 30 minutes (30:00). Your file is ${formatVideoDuration(dur)}.`);
      }
      const dataUrl = await fileToSmallVideoDataUrl(file);
      setVideoDataUrl(dataUrl);
      setDurMin(Math.floor(dur / 60));
      setDurSec(dur % 60);
      playTap();
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Unable to read video file.');
      setVideoDataUrl('');
    } finally {
      setUploadBusy(false);
      e.target.value = '';
    }
  };

  const handleThumbChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrMsg(null);
    try {
      const url = await compressImageToDataUrl(file, 180000, 640);
      setThumbDataUrl(url);
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Could not load thumbnail.');
    } finally {
      e.target.value = '';
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !classId) return;
    const cleanTitle = title.trim().slice(0, 100);
    if (!cleanTitle) {
      setErrMsg('Please enter a video title.');
      return;
    }
    const totalSec = Math.max(1, Math.min(LONG_VIDEO_MAX_SECONDS, Math.round(durMin * 60 + durSec)));
    if (durMin * 60 + durSec > LONG_VIDEO_MAX_SECONDS) {
      setErrMsg('Videos cannot exceed 30 minutes (30:00).');
      return;
    }
    if (sourceMode === 'link') {
      if (!isSafeHttpUrl(videoUrl)) {
        setErrMsg('Paste a valid https:// YouTube, Vimeo, Google Drive, or direct MP4 link.');
        return;
      }
    } else if (!videoDataUrl) {
      setErrMsg('Choose a small video clip or switch to Link mode for long videos up to 30 min.');
      return;
    }

    setSaving(true);
    setErrMsg(null);
    const id = generateId('vid');
    try {
      await setDoc(doc(db, 'classes', classId, 'videos', id), {
        id,
        classId,
        kind: 'video',
        authorId: profile.uid,
        authorName: profile.displayName,
        authorAvatarId: profile.avatarId,
        authorPhotoUrl: profile.photoUrl ?? '',
        authorRole: profile.role,
        title: cleanTitle,
        description: description.trim().slice(0, 600),
        category: newCat,
        videoUrl: sourceMode === 'link' ? videoUrl.trim().slice(0, 500) : '',
        videoDataUrl: sourceMode === 'upload' ? videoDataUrl : '',
        thumbnailDataUrl: thumbDataUrl,
        durationSec: totalSec,
        likedBy: [],
        savedBy: [],
        viewCount: 0,
        chapters: chapters.trim().slice(0, 500),
        audience,
        createdAt: serverTimestamp(),
      });
      await awardXpAndCoins(16, 8).catch(() => {});
      logHistoryEvent({
        category: 'studio',
        title: `Published Video: ${cleanTitle}`,
        subtitle: `${newCat} · ${formatVideoDuration(totalSec)}`,
        meta: '+16 XP · +8 Coins',
      });
      playSend();
      setShowComposer(false);
      setTitle('');
      setDescription('');
      setVideoUrl('');
      setVideoDataUrl('');
      setThumbDataUrl('');
      setChapters('');
      setDurMin(5);
      setDurSec(0);
      setActiveId(id);
      showToast('Video published! +16 XP · +8 Coins');
    } catch (err) {
      const info = handleFirestoreError(err, OperationType.CREATE, `classes/${classId}/videos/${id}`);
      setErrMsg(info.error);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleLike = async (v: CampusVideo) => {
    if (!uid || !classId) return;
    const liked = (v.likedBy ?? []).includes(uid);
    const next = liked ? v.likedBy.filter((id) => id !== uid) : [...(v.likedBy ?? []), uid].slice(0, 200);
    if (!liked) playLike();
    else playTap();
    try {
      await updateDoc(doc(db, 'classes', classId, 'videos', v.id), { likedBy: next });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `classes/${classId}/videos/${v.id}`);
    }
  };

  const handleToggleSave = async (v: CampusVideo) => {
    if (!uid || !classId) return;
    const savedList = v.savedBy ?? [];
    const saved = savedList.includes(uid);
    const next = saved ? savedList.filter((id) => id !== uid) : [...savedList, uid].slice(0, 200);
    playTap();
    try {
      await updateDoc(doc(db, 'classes', classId, 'videos', v.id), { savedBy: next });
      showToast(saved ? 'Removed from Watch Later' : 'Saved to Watch Later');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `classes/${classId}/videos/${v.id}`);
    }
  };

  const handleDelete = async (v: CampusVideo) => {
    if (!uid || !classId || (v.authorId !== uid && !isTeacher)) return;
    playTap();
    try {
      await deleteDoc(doc(db, 'classes', classId, 'videos', v.id));
      showToast('Video deleted');
      if (activeId === v.id) setActiveId(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `classes/${classId}/videos/${v.id}`);
    }
  };

  const activeParsed = activeVideo ? parseVideoSource(activeVideo.videoUrl, activeVideo.videoDataUrl) : null;
  const parsedChapters = activeVideo ? parseChapters(activeVideo.chapters) : [];

  return (
    <div className="max-w-6xl mx-auto space-y-5 pb-10">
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
              <Film className="h-6 w-6 text-indigo-600 dark:text-teal-400" />
              Video
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Watch long lessons, tutorials &amp; creator videos (up to 30 min)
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
          Share Video (≤30m)
        </button>
      </div>

      {/* Search + Sort + Category */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search videos, creators, topics…"
            className="w-full min-h-[40px] rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 pl-9 pr-3 text-xs"
          />
        </div>
        <div className="flex items-center gap-2">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'newest' | 'liked' | 'views')}
            className="min-h-[40px] rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 text-xs font-semibold"
          >
            <option value="newest">Newest</option>
            <option value="liked">Most Liked</option>
            <option value="views">Most Viewed</option>
          </select>
          <button
            type="button"
            onClick={() => {
              playTap();
              setSavedOnly((s) => !s);
            }}
            className={`min-h-[40px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border ${
              savedOnly
                ? 'bg-amber-500 text-white border-amber-500'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" />
            Saved
          </button>
        </div>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {VIDEO_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => {
              playTap();
              setCategory(cat);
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
        <div className="h-96 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center">
          <span className="h-6 w-6 rounded-full border-2 border-indigo-200 border-t-indigo-600 animate-spin" />
        </div>
      ) : !activeVideo ? (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center space-y-3">
          <Film className="h-10 w-10 mx-auto text-indigo-400" />
          <h2 className="font-display text-lg font-bold">No long videos yet</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Share full explainers, tutorials, project walkthroughs, or class talks up to 30 minutes long and earn +30 XP &amp; +18 Coins!
          </p>
          <button
            type="button"
            onClick={() => setShowComposer(true)}
            className="min-h-[42px] px-5 rounded-xl madss-gradient text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Plus className="h-4 w-4" />
            Share First Video
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-5 items-start">
          {/* Theater Player & Details */}
          <div className="space-y-4 min-w-0">
            <div className="aspect-video w-full rounded-3xl overflow-hidden bg-slate-950 shadow-lg border border-slate-200 dark:border-slate-800">
              {activeParsed?.type === 'iframe' ? (
                <iframe
                  src={activeParsed.src}
                  title={activeVideo.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="h-full w-full border-0"
                />
              ) : activeParsed?.type === 'direct' ? (
                <video
                  src={activeParsed.src}
                  poster={activeVideo.thumbnailDataUrl || undefined}
                  controls
                  playsInline
                  className="h-full w-full bg-black object-contain"
                />
              ) : (
                <div className="h-full w-full flex flex-col items-center justify-center text-white/75 p-6 text-center">
                  <Play className="h-12 w-12 mb-2" />
                  <p className="font-semibold">{activeVideo.title}</p>
                </div>
              )}
            </div>

            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
              <div className="space-y-1.5">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {activeVideo.category} · {formatVideoDuration(activeVideo.durationSec)} · {activeVideo.viewCount ?? 0} views · {formatRelativeDate(activeVideo.createdAt)}
                </p>
                <h2 className="font-display text-xl font-extrabold leading-snug">{activeVideo.title}</h2>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2.5">
                  <AvatarBadge
                    name={activeVideo.authorName}
                    avatarId={activeVideo.authorAvatarId}
                    photoUrl={activeVideo.authorPhotoUrl}
                    size="sm"
                  />
                  <div>
                    <p className="text-sm font-bold">{activeVideo.authorName}</p>
                    <p className="text-[11px] text-slate-500 capitalize">{activeVideo.authorRole}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleLike(activeVideo)}
                    className={`min-h-[38px] px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border transition-colors ${
                      (activeVideo.likedBy ?? []).includes(uid)
                        ? 'bg-rose-500 text-white border-rose-500'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <Heart className={`h-4 w-4 ${(activeVideo.likedBy ?? []).includes(uid) ? 'fill-current' : ''}`} />
                    <span className="tabular-nums">{activeVideo.likedBy?.length ?? 0}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleSave(activeVideo)}
                    className={`min-h-[38px] px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border ${
                      (activeVideo.savedBy ?? []).includes(uid)
                        ? 'bg-amber-500 text-white border-amber-500'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <Bookmark className="h-4 w-4" />
                    Save
                  </button>
                  <button
                    type="button"
                    disabled={claimedWatchIds.has(activeVideo.id)}
                    onClick={() => handleMarkWatched(activeVideo)}
                    className="min-h-[38px] px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 bg-emerald-600 text-white disabled:opacity-55"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {claimedWatchIds.has(activeVideo.id) ? 'Watched ✓' : 'Mark Watched (+20 XP)'}
                  </button>
                  {onAskMork && (
                    <button
                      type="button"
                      onClick={() => {
                        playTap();
                        onAskMork(
                          `Summarize and explain the video "${activeVideo.title}" (${activeVideo.category}) by ${activeVideo.authorName}. Description: ${activeVideo.description || 'N/A'}. Give study notes and key questions.`
                        );
                      }}
                      className="min-h-[38px] px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 bg-gradient-to-r from-teal-600 to-sky-600 text-white shadow-sm cursor-pointer"
                    >
                      <Sparkles className="h-4 w-4" />
                      AI Summary
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(activeVideo.videoUrl || activeVideo.title).catch(() => {});
                      playTap();
                      showToast('Copied video link!');
                    }}
                    aria-label="Copy link"
                    className="h-[38px] w-[38px] rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center"
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                  {(activeVideo.authorId === uid || isTeacher) && (
                    <button
                      type="button"
                      onClick={() => handleDelete(activeVideo)}
                      aria-label="Delete video"
                      className="h-[38px] w-[38px] rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 flex items-center justify-center"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              {activeVideo.description && (
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap pt-2 border-t border-slate-100 dark:border-slate-800">
                  {activeVideo.description}
                </p>
              )}

              {parsedChapters.length > 0 && (
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  <h3 className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" /> Chapters
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {parsedChapters.map((ch, idx) => (
                      <div key={idx} className="rounded-xl bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs flex items-center gap-2">
                        <span className="font-mono font-bold text-indigo-600 dark:text-teal-300 tabular-nums">{ch.timeLabel}</span>
                        <span className="truncate">{ch.title}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Up Next Queue */}
          <aside className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3">
            <h2 className="font-display text-sm font-bold">Up Next ({filteredVideos.length})</h2>
            <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
              {filteredVideos.map((v) => {
                const isActive = v.id === activeVideo.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => selectVideo(v)}
                    className={`w-full p-2 rounded-2xl flex gap-2.5 text-left transition-colors ${
                      isActive ? 'bg-indigo-50 dark:bg-indigo-950/50 ring-1 ring-indigo-300 dark:ring-indigo-800' : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="relative h-16 w-28 rounded-xl overflow-hidden bg-slate-900 shrink-0 flex items-center justify-center">
                      {v.thumbnailDataUrl ? (
                        <img src={v.thumbnailDataUrl} alt={v.title} className="h-full w-full object-cover" />
                      ) : (
                        <div className="h-full w-full bg-gradient-to-br from-indigo-600 to-teal-500 flex items-center justify-center text-white">
                          <Play className="h-5 w-5 fill-current ml-0.5" />
                        </div>
                      )}
                      <span className="absolute bottom-1 right-1 rounded bg-black/75 px-1.5 py-0.5 text-[9px] font-bold text-white tabular-nums">
                        {formatVideoDuration(v.durationSec)}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold line-clamp-2 leading-snug">{v.title}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5 truncate">{v.authorName}</p>
                      <p className="text-[10px] text-slate-400 tabular-nums">
                        {v.category} · {v.viewCount ?? 0} views
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>
        </div>
      )}

      {/* Upload / Share Video Modal */}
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
              className="w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3.5 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-lg font-bold">Share a Video</h2>
                  <p className="text-xs text-slate-500">Maximum duration: 30 minutes (30:00)</p>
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
                  <Link2 className="h-3.5 w-3.5" /> Video Link (≤30m)
                </button>
                <button
                  type="button"
                  onClick={() => setSourceMode('upload')}
                  className={`min-h-[36px] rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 ${
                    sourceMode === 'upload' ? 'bg-white dark:bg-slate-900 shadow-sm' : 'text-slate-500'
                  }`}
                >
                  <Upload className="h-3.5 w-3.5" /> Small Clip
                </button>
              </div>

              <input
                type="text"
                required
                maxLength={100}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Video title…"
                className="w-full min-h-[40px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 text-sm"
              />

              <textarea
                rows={2}
                maxLength={600}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What will viewers learn or enjoy?"
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 p-3 text-xs"
              />

              <div className="grid grid-cols-3 gap-2">
                <select
                  value={newCat}
                  onChange={(e) => setNewCat(e.target.value)}
                  className="min-h-[40px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-2.5 text-xs font-semibold"
                >
                  {VIDEO_CATEGORIES.filter((c) => c !== 'All').map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <div className="flex items-center gap-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-2.5">
                  <span className="text-[11px] text-slate-500">Min</span>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={durMin}
                    onChange={(e) => setDurMin(Math.min(30, Math.max(0, Number(e.target.value) || 0)))}
                    className="w-full bg-transparent text-xs font-bold tabular-nums focus:outline-none"
                  />
                </div>
                <div className="flex items-center gap-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-2.5">
                  <span className="text-[11px] text-slate-500">Sec</span>
                  <input
                    type="number"
                    min={0}
                    max={59}
                    value={durSec}
                    onChange={(e) => setDurSec(Math.min(59, Math.max(0, Number(e.target.value) || 0)))}
                    className="w-full bg-transparent text-xs font-bold tabular-nums focus:outline-none"
                  />
                </div>
              </div>

              {sourceMode === 'link' ? (
                <input
                  type="url"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://youtube.com/watch?v=... Vimeo, Drive, or .mp4"
                  className="w-full min-h-[40px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 text-xs"
                />
              ) : (
                <label className="block rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-4 text-center cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <input type="file" accept="video/*" onChange={handleFileChange} className="hidden" />
                  <Upload className="h-5 w-5 mx-auto text-indigo-500 mb-1" />
                  <p className="text-xs font-semibold">
                    {uploadBusy
                      ? 'Checking video…'
                      : videoDataUrl
                        ? `Clip ready (${formatVideoDuration(durMin * 60 + durSec)})`
                        : 'Select clip (max 30 min · ~500 KB direct upload)'}
                  </p>
                </label>
              )}

              <div className="flex items-center gap-3">
                <label className="min-h-[38px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                  <input type="file" accept="image/*" onChange={handleThumbChange} className="hidden" />
                  <ImageIcon className="h-4 w-4 text-indigo-500" />
                  {thumbDataUrl ? 'Change Thumbnail' : 'Optional Thumbnail'}
                </label>
                {thumbDataUrl && (
                  <img src={thumbDataUrl} alt="Thumbnail preview" className="h-10 w-16 rounded-lg object-cover border border-slate-200" />
                )}
              </div>

              <textarea
                rows={2}
                maxLength={500}
                value={chapters}
                onChange={(e) => setChapters(e.target.value)}
                placeholder={'Optional chapters (one per line):\n00:00 Intro\n03:30 Key Concept'}
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 p-2.5 text-xs font-mono"
              />

              <select
                value={audience}
                onChange={(e) => setAudience(e.target.value as 'everyone' | 'mutual' | 'private')}
                className="w-full min-h-[40px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 text-xs font-semibold"
                aria-label="Video privacy"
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
                {saving ? 'Publishing…' : 'Publish Video (+16 XP)'}
              </button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
