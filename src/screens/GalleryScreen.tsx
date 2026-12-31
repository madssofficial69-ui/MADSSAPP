import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  Brush,
  Calendar,
  Clapperboard,
  Clock,
  Download,
  ExternalLink,
  Eye,
  Film,
  Grid2x2,
  Heart,
  Image as ImageIcon,
  MessageCircle,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import {
  formatRelativeDate,
  getStoryGradient,
  STORY_TTL_MS,
  type CampusVideo,
  type FeedPost,
  type Story,
} from '../lib/types';
import {
  deleteLocalGalleryItem,
  loadLocalGallery,
  type LocalGalleryItem,
} from '../lib/localGallery';
import {
  CARD_RARITY_META,
  loadCardCollection,
  SPECIAL_CARDS,
  type CardRarity,
  type SpecialCard,
} from '../lib/cards';
import { DangerPokemonCard } from '../components/DangerPokemonCard';
import { playTap } from '../lib/sounds';

export type GalleryFilter = 'all' | 'cards' | 'posts' | 'stories' | 'tapes' | 'videos' | 'saved' | 'studio';

interface GalleryScreenProps {
  posts: FeedPost[];
  stories: Story[];
  onOpenTab?: (tab: 'feed' | 'tape' | 'video') => void;
}

type UnifiedItem =
  | {
      uidKey: string;
      kind: 'post';
      title: string;
      caption: string;
      thumb?: string;
      videoSrc?: string;
      gradient: string;
      createdAtMs: number;
      dateLabel: string;
      likes: number;
      comments: number;
      tag: string;
      raw: FeedPost;
      canDelete: boolean;
    }
  | {
      uidKey: string;
      kind: 'story';
      title: string;
      caption: string;
      thumb?: string;
      gradient: string;
      createdAtMs: number;
      dateLabel: string;
      views: number;
      expired: boolean;
      raw: Story;
      canDelete: boolean;
    }
  | {
      uidKey: string;
      kind: 'tape' | 'video';
      title: string;
      caption: string;
      thumb?: string;
      videoSrc?: string;
      createdAtMs: number;
      dateLabel: string;
      likes: number;
      views: number;
      durationSec: number;
      raw: CampusVideo;
      canDelete: boolean;
    }
  | {
      uidKey: string;
      kind: 'saved';
      title: string;
      caption: string;
      thumb?: string;
      videoSrc?: string;
      gradient: string;
      createdAtMs: number;
      dateLabel: string;
      likes: number;
      comments: number;
      raw: FeedPost;
    }
  | {
      uidKey: string;
      kind: 'studio';
      title: string;
      caption: string;
      thumb?: string;
      createdAtMs: number;
      dateLabel: string;
      raw: LocalGalleryItem;
    };

export function GalleryScreen({ posts, stories, onOpenTab }: GalleryScreenProps) {
  const { profile, privateData, toggleSavedPost } = useAuth();
  const uid = profile?.uid ?? '';
  const classId = profile?.classId ?? '';

  const [filter, setFilter] = useState<GalleryFilter>('all');
  const [search, setSearch] = useState('');
  const [loadingCloud, setLoadingCloud] = useState(true);
  const [myStoriesArchive, setMyStoriesArchive] = useState<Story[]>([]);
  const [myMediaVideos, setMyMediaVideos] = useState<CampusVideo[]>([]);
  const [localItems, setLocalItems] = useState<LocalGalleryItem[]>(() => loadLocalGallery());
  const [selected, setSelected] = useState<UnifiedItem | null>(null);
  const [selectedCard, setSelectedCard] = useState<SpecialCard | null>(null);
  const [cardRarityFilter, setCardRarityFilter] = useState<'all' | CardRarity>('all');
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [busyDelete, setBusyDelete] = useState(false);

  const cardCollection = useMemo(() => loadCardCollection(uid), [uid]);
  const ownedCardsCount = Object.keys(cardCollection.owned).length;

  // Fetch user's stories (including expired ones in Firestore) and Tapes/Videos authored by user
  useEffect(() => {
    if (!uid || !classId) {
      setLoadingCloud(false);
      return;
    }
    let cancelled = false;
    setLoadingCloud(true);

    const fetchCloudMedia = async () => {
      try {
        const [storiesSnap, videosSnap] = await Promise.all([
          getDocs(
            query(
              collection(db, 'classes', classId, 'stories'),
              where('authorId', '==', uid),
              limit(60)
            )
          ),
          getDocs(
            query(
              collection(db, 'classes', classId, 'videos'),
              where('authorId', '==', uid),
              limit(60)
            )
          ),
        ]);

        if (cancelled) return;
        const fetchedStories = storiesSnap.docs
          .map((d) => d.data() as Story)
          .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
        const fetchedVideos = videosSnap.docs
          .map((d) => d.data() as CampusVideo)
          .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));

        setMyStoriesArchive(fetchedStories);
        setMyMediaVideos(fetchedVideos);
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, `classes/${classId}/stories`);
      } finally {
        if (!cancelled) setLoadingCloud(false);
      }
    };

    void fetchCloudMedia();
    return () => {
      cancelled = true;
    };
  }, [uid, classId]);

  const savedIdSet = useMemo(
    () => new Set(privateData?.savedPostIds ?? []),
    [privateData?.savedPostIds]
  );

  // Merge active live stories + queried archive cleanly by id
  const mergedMyStories = useMemo(() => {
    const byId = new Map<string, Story>();
    stories
      .filter((s) => s.authorId === uid)
      .forEach((s) => byId.set(s.id, s));
    myStoriesArchive.forEach((s) => byId.set(s.id, s));
    return Array.from(byId.values()).sort(
      (a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0)
    );
  }, [stories, myStoriesArchive, uid]);

  const myPosts = useMemo(
    () =>
      posts
        .filter((p) => p.authorId === uid)
        .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0)),
    [posts, uid]
  );

  const savedPosts = useMemo(
    () =>
      posts
        .filter((p) => savedIdSet.has(p.id))
        .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0)),
    [posts, savedIdSet]
  );

  const myTapes = useMemo(
    () => myMediaVideos.filter((v) => v.kind === 'tape'),
    [myMediaVideos]
  );

  const myVideos = useMemo(
    () => myMediaVideos.filter((v) => v.kind === 'video'),
    [myMediaVideos]
  );

  const unified = useMemo<UnifiedItem[]>(() => {
    const list: UnifiedItem[] = [];
    const now = Date.now();

    myPosts.forEach((p) => {
      list.push({
        uidKey: `post_${p.id}`,
        kind: 'post',
        title: p.subjectTag || (p.category === 'doubt' ? 'Study Doubt' : 'Feed Post'),
        caption: p.caption || p.pollQuestion || 'Photo update',
        thumb: p.photoDataUrl || undefined,
        videoSrc: p.videoDataUrl || undefined,
        gradient: getStoryGradient(p.bgGradient || 'indigo-teal'),
        createdAtMs: p.createdAt?.toMillis() ?? 0,
        dateLabel: formatRelativeDate(p.createdAt),
        likes: p.likedBy?.length ?? 0,
        comments: p.commentCount ?? 0,
        tag: p.category,
        raw: p,
        canDelete: true,
      });
    });

    mergedMyStories.forEach((s) => {
      const expMs = s.expiresAtMs || ((s.createdAt?.toMillis() ?? now) + STORY_TTL_MS);
      list.push({
        uidKey: `story_${s.id}`,
        kind: 'story',
        title: `${s.moodEmoji || '✨'} Momento`,
        caption: s.caption || s.pollQuestion || '24h Momento',
        thumb: s.photoDataUrl || undefined,
        gradient: getStoryGradient(s.bgGradient),
        createdAtMs: s.createdAt?.toMillis() ?? 0,
        dateLabel: formatRelativeDate(s.createdAt),
        views: s.viewerIds?.length ?? 0,
        expired: expMs < now,
        raw: s,
        canDelete: true,
      });
    });

    myMediaVideos.forEach((v) => {
      list.push({
        uidKey: `${v.kind}_${v.id}`,
        kind: v.kind,
        title: v.title,
        caption: v.description || `${v.category} · ${v.durationSec}s`,
        thumb: v.thumbnailDataUrl || undefined,
        videoSrc: v.videoDataUrl || v.videoUrl || undefined,
        createdAtMs: v.createdAt?.toMillis() ?? 0,
        dateLabel: formatRelativeDate(v.createdAt),
        likes: v.likedBy?.length ?? 0,
        views: v.viewCount ?? 0,
        durationSec: v.durationSec,
        raw: v,
        canDelete: true,
      });
    });

    savedPosts.forEach((p) => {
      if (p.authorId === uid) return; // already in My Posts; still appears under Saved tab explicitly
      list.push({
        uidKey: `saved_${p.id}`,
        kind: 'saved',
        title: `Saved · ${p.authorName}`,
        caption: p.caption || p.pollQuestion || 'Saved update',
        thumb: p.photoDataUrl || undefined,
        videoSrc: p.videoDataUrl || undefined,
        gradient: getStoryGradient(p.bgGradient || 'emerald-sky'),
        createdAtMs: p.createdAt?.toMillis() ?? 0,
        dateLabel: formatRelativeDate(p.createdAt),
        likes: p.likedBy?.length ?? 0,
        comments: p.commentCount ?? 0,
        raw: p,
      });
    });

    localItems.forEach((loc) => {
      list.push({
        uidKey: `studio_${loc.id}`,
        kind: 'studio',
        title: loc.title,
        caption: loc.subtitle,
        thumb: loc.dataUrl,
        createdAtMs: loc.createdAtMs,
        dateLabel: new Date(loc.createdAtMs).toLocaleDateString([], { month: 'short', day: 'numeric' }),
        raw: loc,
      });
    });

    return list.sort((a, b) => b.createdAtMs - a.createdAtMs);
  }, [myPosts, mergedMyStories, myMediaVideos, savedPosts, localItems, uid]);

  const visibleItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    let base: UnifiedItem[];
    if (filter === 'saved') {
      // Show ALL saved posts even if also authored by me
      base = savedPosts.map((p) => ({
        uidKey: `saved_tab_${p.id}`,
        kind: 'saved',
        title: p.authorName === profile?.displayName ? 'Your Saved Post' : `Saved · ${p.authorName}`,
        caption: p.caption || p.pollQuestion || 'Saved update',
        thumb: p.photoDataUrl || undefined,
        videoSrc: p.videoDataUrl || undefined,
        gradient: getStoryGradient(p.bgGradient || 'emerald-sky'),
        createdAtMs: p.createdAt?.toMillis() ?? 0,
        dateLabel: formatRelativeDate(p.createdAt),
        likes: p.likedBy?.length ?? 0,
        comments: p.commentCount ?? 0,
        raw: p,
      }));
    } else if (filter === 'all') {
      base = unified;
    } else if (filter === 'posts') {
      base = unified.filter((i) => i.kind === 'post');
    } else if (filter === 'stories') {
      base = unified.filter((i) => i.kind === 'story');
    } else if (filter === 'tapes') {
      base = unified.filter((i) => i.kind === 'tape');
    } else if (filter === 'videos') {
      base = unified.filter((i) => i.kind === 'video');
    } else {
      base = unified.filter((i) => i.kind === 'studio');
    }

    if (!q) return base;
    return base.filter(
      (i) => i.title.toLowerCase().includes(q) || i.caption.toLowerCase().includes(q)
    );
  }, [filter, unified, savedPosts, search, profile?.displayName]);

  const handleDeleteSelected = async (item: UnifiedItem) => {
    if (confirmDeleteKey !== item.uidKey) {
      setConfirmDeleteKey(item.uidKey);
      return;
    }
    setBusyDelete(true);
    try {
      if (item.kind === 'post') {
        await deleteDoc(doc(db, 'classes', classId, 'posts', item.raw.id));
      } else if (item.kind === 'story') {
        await deleteDoc(doc(db, 'classes', classId, 'stories', item.raw.id));
        setMyStoriesArchive((prev) => prev.filter((s) => s.id !== item.raw.id));
      } else if (item.kind === 'tape' || item.kind === 'video') {
        await deleteDoc(doc(db, 'classes', classId, 'videos', item.raw.id));
        setMyMediaVideos((prev) => prev.filter((v) => v.id !== item.raw.id));
      } else if (item.kind === 'saved') {
        await toggleSavedPost(item.raw.id);
      } else if (item.kind === 'studio') {
        setLocalItems(deleteLocalGalleryItem(item.raw.id));
      }
      playTap();
      setSelected(null);
      setConfirmDeleteKey(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `classes/${classId}`);
    } finally {
      setBusyDelete(false);
    }
  };

  const tabs: Array<{ id: GalleryFilter; label: string; count: number; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'all', label: 'All Media', count: unified.length, icon: Grid2x2 },
    { id: 'cards', label: 'My Cards', count: ownedCardsCount, icon: Sparkles },
    { id: 'posts', label: 'Posts', count: myPosts.length, icon: ImageIcon },
    { id: 'stories', label: 'Momentos', count: mergedMyStories.length, icon: Clock },
    { id: 'tapes', label: 'Tapes', count: myTapes.length, icon: Clapperboard },
    { id: 'videos', label: 'Videos', count: myVideos.length, icon: Film },
    { id: 'saved', label: 'Saved', count: savedPosts.length, icon: Bookmark },
    { id: 'studio', label: 'Studio Art', count: localItems.length, icon: Brush },
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-5 pb-10">
      {/* Futuristic Gallery Header */}
      <section className="rounded-3xl bg-[#0b1020] border border-cyan-500/30 p-5 sm:p-6 text-white shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="h-12 w-12 rounded-2xl bg-cyan-500/15 border border-cyan-400/35 flex items-center justify-center shrink-0">
              <ImageIcon className="h-6 w-6 text-cyan-300" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-300">
                Personal Media &amp; Card Vault
              </p>
              <h1 className="font-display text-2xl font-extrabold tracking-tight">
                My Gallery
              </h1>
              <p className="text-xs text-slate-300 mt-0.5">
                All your Special Animal cards, posts, 24h Momentos, tapes, videos &amp; saved bookmarks in one vault.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onOpenTab && (
              <button
                type="button"
                onClick={() => {
                  playTap();
                  onOpenTab('feed');
                }}
                className="h-9 px-3.5 rounded-xl bg-cyan-500 text-slate-950 text-xs font-extrabold hover:bg-cyan-400 transition"
              >
                + New Post / Momento
              </button>
            )}
          </div>
        </div>

        {/* Stat Strip */}
        <div className="mt-5 pt-4 border-t border-white/10 grid grid-cols-4 sm:grid-cols-7 gap-2 text-center">
          {[
            { label: 'Cards', val: `${ownedCardsCount}/${SPECIAL_CARDS.length}` },
            { label: 'Posts', val: myPosts.length },
            { label: 'Momentos', val: mergedMyStories.length },
            { label: 'Tapes', val: myTapes.length },
            { label: 'Videos', val: myVideos.length },
            { label: 'Saved', val: savedPosts.length },
            { label: 'Studio', val: localItems.length },
          ].map((s) => (
            <div key={s.label} className="rounded-xl bg-white/5 border border-white/10 py-2 px-1">
              <p className="font-mono text-base sm:text-lg font-extrabold tabular-nums text-cyan-300">{s.val}</p>
              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Filter Tabs + Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = filter === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  playTap();
                  setFilter(t.id);
                }}
                className={`h-9 px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shrink-0 transition whitespace-nowrap ${
                  active
                    ? 'madss-gradient text-white shadow-sm'
                    : 'bg-white dark:bg-[#0d1424] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-cyan-500/50'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{t.label}</span>
                <span className={`font-mono text-[10px] tabular-nums ${active ? 'text-white/85' : 'text-slate-400'}`}>
                  {t.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative sm:w-60 shrink-0">
          <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search captions or titles…"
            className="w-full h-9 rounded-xl bg-white dark:bg-[#0d1424] border border-slate-200 dark:border-slate-800 pl-8 pr-3 text-xs focus:outline-none focus:ring-2 focus:ring-cyan-500/40"
          />
        </div>
      </div>

      {/* My Cards Special Animals Binder */}
      {filter === 'cards' ? (() => {
        const q = search.trim().toLowerCase();
        const cardsList = SPECIAL_CARDS.filter((c) => {
          if (cardRarityFilter !== 'all' && c.rarity !== cardRarityFilter) return false;
          if (q && !`${c.name} ${c.species} ${c.element} ${c.ability}`.toLowerCase().includes(q)) return false;
          return true;
        });
        return (
          <div className="space-y-4">
            <div className="rounded-3xl madss-obsidian-board p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-extrabold text-cyan-300 uppercase tracking-wider">
                  Apex Fauna Binder · {ownedCardsCount}/{SPECIAL_CARDS.length} Collected
                </p>
                <p className="text-xs text-slate-300 mt-0.5">
                  {cardCollection.packsOpened} packs opened · {cardCollection.totalPulled} total cards pulled. Open Card Packs in Shop (100 coins = 6 cards)!
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(['all', 'common', 'uncommon', 'rare', 'ultra-rare', 'hyper-special', 'legendary'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setCardRarityFilter(r)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold capitalize border transition ${
                      cardRarityFilter === r
                        ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                        : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-cyan-500/50'
                    }`}
                  >
                    {r === 'all' ? 'All Tiers' : CARD_RARITY_META[r].label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {cardsList.map((card) => {
                const ownedRec = cardCollection.owned[card.id];
                const unlocked = Boolean(ownedRec && ownedRec.count > 0);
                return (
                  <DangerPokemonCard
                    key={card.id}
                    card={card}
                    unlocked={unlocked}
                    count={ownedRec?.count}
                    size="grid"
                    onClick={() => {
                      playTap();
                      if (unlocked) setSelectedCard(card);
                    }}
                  />
                );
              })}
            </div>
          </div>
        );
      })() : loadingCloud && unified.length === 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="aspect-[4/5] rounded-2xl bg-slate-200/70 dark:bg-slate-800/60 animate-pulse" />
          ))}
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-[#0d1424] border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center space-y-3">
          <Sparkles className="mx-auto h-9 w-9 text-cyan-500" />
          <h2 className="font-display text-lg font-extrabold">Your {filter === 'stories' ? 'Momentos' : filter === 'all' ? 'Gallery' : filter} Vault is empty</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Share a photo post or 24h Momento in Feed, upload a Tape or Video, or bookmark posts you love!
          </p>
          {onOpenTab && (
            <div className="flex flex-wrap justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => onOpenTab('feed')}
                className="h-9 px-4 rounded-xl madss-gradient text-white text-xs font-bold"
              >
                Open Feed &amp; Momentos
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {visibleItems.map((item) => {
            const badgeLabel =
              item.kind === 'post'
                ? 'Post'
                : item.kind === 'story'
                  ? item.expired
                    ? 'Momento · Archive'
                    : 'Momento · Live'
                  : item.kind === 'tape'
                    ? `Tape · ${item.durationSec}s`
                    : item.kind === 'video'
                      ? `Video · ${Math.max(1, Math.round(item.durationSec / 60))}m`
                      : item.kind === 'saved'
                        ? 'Saved'
                        : 'Studio Art';

            return (
              <button
                key={item.uidKey}
                type="button"
                onClick={() => {
                  playTap();
                  setConfirmDeleteKey(null);
                  setSelected(item);
                }}
                className="group relative aspect-[4/5] rounded-2xl overflow-hidden border border-slate-200/80 dark:border-slate-800 bg-[#0b1020] text-left hover:border-cyan-400/70 transition-all shadow-sm hover:shadow-lg"
              >
                {/* Visual Background */}
                {item.thumb ? (
                  <img
                    src={item.thumb}
                    alt={item.title}
                    className="absolute inset-0 h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : 'videoSrc' in item && item.videoSrc ? (
                  <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-indigo-950 to-cyan-950 flex flex-col items-center justify-center p-4">
                    {item.kind === 'tape' ? (
                      <Clapperboard className="h-10 w-10 text-rose-400 mb-2" />
                    ) : (
                      <Film className="h-10 w-10 text-cyan-400 mb-2" />
                    )}
                    <span className="text-[11px] font-bold text-white/90 text-center line-clamp-2">
                      {item.title}
                    </span>
                  </div>
                ) : (
                  <div
                    className={`absolute inset-0 bg-gradient-to-br ${
                      'gradient' in item ? item.gradient : 'from-indigo-700 via-blue-700 to-cyan-600'
                    } p-4 flex items-center justify-center text-center`}
                  >
                    <p className="font-display text-sm font-bold text-white line-clamp-5 leading-snug">
                      {item.caption}
                    </p>
                  </div>
                )}

                {/* Top Kind Badge */}
                <div className="absolute top-2.5 inset-x-2.5 flex items-center justify-between gap-1">
                  <span className="rounded-lg bg-slate-950/80 border border-white/15 px-2 py-0.5 text-[10px] font-bold text-white truncate">
                    {badgeLabel}
                  </span>
                </div>

                {/* Bottom Overlay Info */}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950 via-slate-950/85 to-transparent p-3 pt-8 text-white">
                  <p className="text-xs font-bold truncate">{item.title}</p>
                  <p className="text-[11px] text-slate-300 truncate mt-0.5">{item.caption}</p>
                  <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400 tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {item.dateLabel}
                    </span>
                    {'likes' in item && (
                      <span className="inline-flex items-center gap-2">
                        <span className="inline-flex items-center gap-0.5">
                          <Heart className="h-3 w-3 text-rose-400" /> {item.likes}
                        </span>
                        {'comments' in item && (
                          <span className="inline-flex items-center gap-0.5">
                            <MessageCircle className="h-3 w-3 text-cyan-300" /> {item.comments}
                          </span>
                        )}
                      </span>
                    )}
                    {item.kind === 'story' && (
                      <span className="inline-flex items-center gap-1">
                        <Eye className="h-3 w-3 text-cyan-300" /> {item.views}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Lightbox Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-[90] bg-slate-950/85 p-4 flex items-center justify-center"
          onClick={() => setSelected(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-3xl bg-white dark:bg-[#0b1020] border border-slate-200 dark:border-slate-700 overflow-hidden shadow-2xl"
          >
            <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-widest text-cyan-500">
                  {selected.kind} · {selected.dateLabel}
                </p>
                <h3 className="font-display text-base font-extrabold truncate">{selected.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close preview"
                className="h-8 w-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="bg-[#070b14] flex items-center justify-center max-h-[58vh] overflow-hidden">
              {'videoSrc' in selected && selected.videoSrc ? (
                <video
                  src={selected.videoSrc}
                  controls
                  playsInline
                  className="max-h-[58vh] w-full object-contain"
                />
              ) : selected.thumb ? (
                <img
                  src={selected.thumb}
                  alt={selected.title}
                  className="max-h-[58vh] w-full object-contain"
                />
              ) : (
                <div
                  className={`w-full min-h-[260px] bg-gradient-to-br ${
                    'gradient' in selected ? selected.gradient : 'from-indigo-700 to-cyan-600'
                  } p-8 flex items-center justify-center text-center text-white`}
                >
                  <p className="font-display text-xl font-bold max-w-md">{selected.caption}</p>
                </div>
              )}
            </div>

            <div className="p-5 space-y-4">
              <p className="text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                {selected.caption}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="flex flex-wrap items-center gap-2">
                  {selected.thumb && (
                    <a
                      href={selected.thumb}
                      download={`madssapp-${selected.kind}-${Date.now()}.png`}
                      className="h-9 px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold inline-flex items-center gap-1.5 hover:bg-slate-200 dark:hover:bg-slate-700"
                    >
                      <Download className="h-3.5 w-3.5" /> Save Image
                    </a>
                  )}
                  {onOpenTab && (
                    <button
                      type="button"
                      onClick={() => {
                        const target =
                          selected.kind === 'tape'
                            ? 'tape'
                            : selected.kind === 'video'
                              ? 'video'
                              : 'feed';
                        setSelected(null);
                        onOpenTab(target);
                      }}
                      className="h-9 px-3.5 rounded-xl madss-gradient text-white text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Open Section
                    </button>
                  )}
                </div>

                {(selected.kind === 'saved' || selected.kind === 'studio' || ('canDelete' in selected && selected.canDelete)) && (
                  <button
                    type="button"
                    disabled={busyDelete}
                    onClick={() => handleDeleteSelected(selected)}
                    className={`h-9 px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition ${
                      confirmDeleteKey === selected.uidKey
                        ? 'bg-rose-600 text-white'
                        : 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                    }`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {confirmDeleteKey === selected.uidKey
                      ? busyDelete
                        ? 'Removing…'
                        : selected.kind === 'saved'
                          ? 'Confirm Unsave'
                          : 'Confirm Delete'
                      : selected.kind === 'saved'
                        ? 'Unsave'
                        : 'Delete'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Collectible Special Animal Card Lightbox */}
      {selectedCard && (() => {
        const meta = CARD_RARITY_META[selectedCard.rarity];
        const rec = cardCollection.owned[selectedCard.id];
        return (
          <div
            className="fixed inset-0 z-[95] bg-slate-950/88 p-4 flex items-center justify-center"
            onClick={() => setSelectedCard(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[340px] space-y-3"
            >
              <div className="flex items-center justify-between px-1">
                <span className={`rounded-lg border px-2 py-0.5 text-[10px] font-extrabold ${meta.badgeClass}`}>
                  {meta.label} · {meta.oddsLabel}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedCard(null)}
                  aria-label="Close card inspect"
                  className="h-8 w-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <DangerPokemonCard
                card={selectedCard}
                unlocked
                count={rec?.count ?? 1}
                size="large"
              />
              <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs font-extrabold">
                <div className="rounded-xl bg-slate-900 border border-slate-800 py-1.5 text-rose-300">ATK {selectedCard.atk}</div>
                <div className="rounded-xl bg-slate-900 border border-slate-800 py-1.5 text-cyan-300">SPD {selectedCard.spd}</div>
                <div className="rounded-xl bg-slate-900 border border-slate-800 py-1.5 text-amber-300">IQ {selectedCard.iq}</div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
