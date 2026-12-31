import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Camera,
  Check,
  Copy,
  Download,
  Globe,
  Grid3X3,
  Heart,
  Lock,
  LogOut,
  MessageCircle,
  Moon,
  Palette,
  Play,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Sun,
  Trash2,
  UserCog,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useSocial } from '../contexts/SocialContext';
import {
  BOARD_NEON_OPTIONS,
  FUTURISTIC_ACCENTS,
  FUTURISTIC_UI_STYLES,
  UI_GLOW_OPTIONS,
  useTheme,
} from '../contexts/ThemeContext';
import { AvatarBadge } from '../components/AvatarBadge';
import { AvatarStudioModal } from '../components/AvatarStudioModal';
import { FollowRequestsPanel } from '../components/FollowRequestsPanel';
import { RewardsShopPanel } from '../components/RewardsShopPanel';
import { MemberBadgeChips } from '../components/DeveloperBadge';
import { Dangerous3DEntryOverlay } from '../components/Dangerous3DEntryOverlay';
import { canModerate, getRankForXp } from '../lib/rewards';
import { getEntryAnimationDef } from '../lib/entryAnimations';
import {
  getSoundLoudness,
  isSoundEnabled,
  playTap,
  setSoundEnabled,
  setSoundLoudness,
  subscribeSoundEnabled,
  subscribeSoundLoudness,
  type SoundLoudness,
} from '../lib/sounds';
import {
  downloadStoryCard,
  loadHighlights,
  removeHighlight,
  type SavedHighlight,
} from '../lib/storyKeep';
import {
  ACCENT_OPTIONS,
  AVATAR_OPTIONS,
  BANNER_OPTIONS,
  compressAvatarToDataUrl,
  formatRoleLabel,
  getBannerGradient,
  getSectionOption,
  getStoryGradient,
  ROLE_OPTIONS,
  SECTION_OPTIONS,
  STATUS_PRESETS,
  type AccentColorId,
  type AvatarId,
  type BannerId,
  type ClassMember,
  type FeedPost,
  type ThemePreference,
  type UserRole,
} from '../lib/types';

interface MoreScreenProps {
  members: ClassMember[];
  posts: FeedPost[];
  onOpenFeed?: () => void;
  onOpenAdmin?: () => void;
}

export function MoreScreen({ members, posts, onOpenFeed, onOpenAdmin }: MoreScreenProps) {
  const { profile, privateData, isAdmin, updateProfileAppearance, toggleBlockUser, logout } = useAuth();
  const { follow } = useSocial();
  const {
    preference,
    setPreference,
    accent,
    setAccent,
    uiStyle,
    setUiStyle,
    boardNeon,
    setBoardNeon,
    uiGlow,
    setUiGlow,
  } = useTheme();

  const [tab, setTab] = useState<'posts' | 'saved' | 'shop' | 'edit'>('edit');
  const [name, setName] = useState(profile?.displayName ?? '');
  const [avatarId, setAvatarId] = useState<AvatarId>(profile?.avatarId ?? 'indigo-owl');
  const [photoUrl, setPhotoUrl] = useState(profile?.photoUrl ?? '');
  const [bannerId, setBannerId] = useState<BannerId>(profile?.bannerId || 'aurora-indigo');
  const [bio, setBio] = useState(profile?.bio ?? '');
  const [statusText, setStatusText] = useState(profile?.statusText ?? '');
  const [statusEmoji, setStatusEmoji] = useState(profile?.statusEmoji ?? '');
  const [accentColor, setAccentColor] = useState<AccentColorId>(profile?.accentColor || 'indigo');
  const [pronouns, setPronouns] = useState(profile?.pronouns ?? '');
  const [favoriteSubject, setFavoriteSubject] = useState(profile?.favoriteSubject ?? '');
  const [section, setSection] = useState<string>(profile?.section || 'Blue');
  const [role, setRole] = useState<UserRole>(
    profile?.role === 'teacher' || profile?.role === 'leader' ? profile.role : 'student'
  );
  const [isPrivate, setIsPrivate] = useState<boolean>(Boolean(profile?.isPrivate));
  const [privacyBusy, setPrivacyBusy] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedNote, setSavedNote] = useState<string | null>(null);
  const [soundOn, setSoundOn] = useState<boolean>(() => isSoundEnabled());
  const [loudness, setLoudness] = useState<SoundLoudness>(() => getSoundLoudness());
  const [highlights, setHighlights] = useState<SavedHighlight[]>([]);
  const [copiedId, setCopiedId] = useState(false);
  const [avatarStudioOpen, setAvatarStudioOpen] = useState(false);
  const [entryReplayKey, setEntryReplayKey] = useState(0);
  const [showEntryOverlay, setShowEntryOverlay] = useState(false);
  const entryAnim = getEntryAnimationDef(profile?.equippedEntry);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const u1 = subscribeSoundEnabled(setSoundOn);
    const u2 = subscribeSoundLoudness(setLoudness);
    return () => {
      u1();
      u2();
    };
  }, []);

  useEffect(() => {
    if (!profile?.uid) return;
    setHighlights(loadHighlights(profile.uid));
  }, [profile?.uid, tab]);

  useEffect(() => {
    if (!profile) return;
    setName(profile.displayName);
    setAvatarId(profile.avatarId);
    setPhotoUrl(profile.photoUrl ?? '');
    setBannerId(profile.bannerId || 'aurora-indigo');
    setBio(profile.bio ?? '');
    setStatusText(profile.statusText ?? '');
    setStatusEmoji(profile.statusEmoji ?? '');
    setAccentColor(profile.accentColor || 'indigo');
    setPronouns(profile.pronouns ?? '');
    setFavoriteSubject(profile.favoriteSubject ?? '');
    setSection(profile.section || 'Blue');
    setRole(profile.role === 'teacher' || profile.role === 'leader' ? profile.role : 'student');
    setIsPrivate(Boolean(profile.isPrivate));
  }, [profile?.uid]);

  const isTeacher = canModerate(profile);
  const blockedIds = privateData?.blockedUserIds ?? [];
  const savedSet = useMemo(() => new Set(privateData?.savedPostIds ?? []), [privateData?.savedPostIds]);

  const myPosts = useMemo(
    () => posts.filter((p) => !p.isAnonymous && p.authorId === profile?.uid),
    [posts, profile?.uid]
  );
  const savedPosts = useMemo(
    () => posts.filter((p) => savedSet.has(p.id)),
    [posts, savedSet]
  );
  const totalLikes = useMemo(
    () => myPosts.reduce((sum, p) => sum + (p.likedBy?.length ?? 0), 0),
    [myPosts]
  );

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError(null);
    setCompressing(true);
    try {
      const compressed = await compressAvatarToDataUrl(file);
      setPhotoUrl(compressed);
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Could not process image.');
    } finally {
      setCompressing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNote(null);
    try {
      await updateProfileAppearance({
        displayName: name,
        avatarId,
        photoUrl,
        bannerId,
        bio,
        statusText,
        statusEmoji,
        accentColor,
        pronouns,
        favoriteSubject,
        section,
        role,
        isPrivate,
        theme: preference,
      });
      setSavedNote('Profile saved');
      window.setTimeout(() => setSavedNote(null), 2400);
    } finally {
      setSaving(false);
    }
  };

  const handlePrivacyToggle = async (nextPrivate: boolean) => {
    if (!profile || privacyBusy || nextPrivate === isPrivate) return;
    playTap();
    setPrivacyBusy(true);
    setIsPrivate(nextPrivate);
    try {
      await updateProfileAppearance({ isPrivate: nextPrivate });
    } catch {
      setIsPrivate(!nextPrivate);
    } finally {
      setPrivacyBusy(false);
    }
  };

  const handleThemeSelect = async (next: ThemePreference) => {
    setPreference(next);
    if (profile) {
      updateProfileAppearance({ theme: next }).catch(() => {});
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-10">
      {showEntryOverlay && entryAnim && (
        <Dangerous3DEntryOverlay
          key={`profile-entry-${entryAnim.id}-${entryReplayKey}`}
          memberName={profile?.displayName || 'You'}
          entryId={entryAnim.id}
          entryName={entryAnim.name}
          group={entryAnim.group}
          rarity={entryAnim.rarity}
          onDone={() => setShowEntryOverlay(false)}
        />
      )}
      {isAdmin && onOpenAdmin && (
        <section className="rounded-2xl bg-gradient-to-r from-amber-500/20 via-amber-400/10 to-orange-500/20 border border-amber-400/50 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <ShieldCheck className="h-5 w-5 text-amber-500 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-slate-900 dark:text-amber-200">
                Super Admin Access Enabled (∞ Coins)
              </p>
              <p className="text-[11px] text-slate-600 dark:text-amber-100/80 truncate">
                Manage accounts, donate coins, ban emails, or remove old test accounts.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenAdmin}
            className="min-h-[36px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold shrink-0"
          >
            Open Admin Console
          </button>
        </section>
      )}
      {/* Profile Hero & High-Contrast Entry Board */}
      <section
        key={`hero-${entryReplayKey}-${profile?.equippedEntry ?? 'none'}`}
        className={`rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-sm ${
          entryAnim ? entryAnim.animClass : ''
        }`}
      >
        <div className={`relative h-32 sm:h-36 bg-gradient-to-br ${getBannerGradient(bannerId)} transition-all duration-300`}>
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-slate-950/20 to-transparent" />
          {entryAnim && (
            <button
              type="button"
              onClick={() => {
                setEntryReplayKey((k) => k + 1);
                setShowEntryOverlay(true);
              }}
              className="absolute top-3 right-3 rounded-xl madss-obsidian-board px-3.5 py-1.5 text-[11px] font-extrabold text-white shadow-lg inline-flex items-center gap-1.5 hover:scale-105 transition-transform"
            >
              <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
              {entryAnim.emoji} {entryAnim.name} · Replay Board FX
            </button>
          )}
        </div>

        <div className="px-5 sm:px-6 pb-6">
          <div className="-mt-12 sm:-mt-14 flex flex-wrap items-end justify-between gap-3">
            <div className="relative">
              <AvatarBadge
                name={name || profile?.displayName || 'U'}
                avatarId={avatarId}
                photoUrl={photoUrl}
                accentColor={accentColor}
                frameId={profile?.equippedFrame}
                statusEmoji={statusEmoji}
                isOnline
                size="2xl"
                ringMode="accent"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={compressing}
                title="Upload profile photo"
                aria-label="Upload profile photo"
                className="absolute -top-1 -right-1 h-8 w-8 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-950 ring-2 ring-white dark:ring-slate-900 flex items-center justify-center shadow-md hover:scale-105 transition-transform"
              >
                <Camera className="h-4 w-4" />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarUpload}
                className="hidden"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  playTap();
                  setAvatarStudioOpen(true);
                }}
                className="min-h-[34px] inline-flex items-center gap-1.5 rounded-xl madss-gradient px-3 text-xs font-bold text-white shadow-sm"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Character Studio
              </button>
              {photoUrl && (
                <button
                  type="button"
                  onClick={() => setPhotoUrl('')}
                  className="min-h-[34px] inline-flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove photo
                </button>
              )}
            </div>
          </div>

          {photoError && <p className="mt-2 text-xs text-rose-600 dark:text-rose-400">{photoError}</p>}

          <div className="mt-3">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-display text-2xl font-extrabold truncate">
                {name || profile?.displayName}
              </h1>
              {isTeacher && <ShieldCheck className="h-5 w-5 text-amber-500 shrink-0" />}
              <MemberBadgeChips
                equippedBadge={profile?.equippedBadge}
                isDeveloper={profile?.isDeveloper}
              />
              {(() => {
                const rank = getRankForXp(profile?.xp ?? 0);
                return (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 px-2 py-0.5 text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
                    <span>{rank.current.emoji}</span>
                    {rank.current.title}
                  </span>
                );
              })()}
              <span
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-semibold ${
                  isPrivate
                    ? 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    : 'bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300'
                }`}
              >
                {isPrivate ? <Lock className="h-3 w-3" /> : <Globe className="h-3 w-3" />}
                {isPrivate ? 'Private ID' : 'Public ID'}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 flex-wrap">
              <span>{profile?.grade === 'School' ? 'MADSSAPP' : profile?.grade}</span>
              <span>·</span>
              {(() => {
                const sec = getSectionOption(section);
                return (
                  <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-extrabold ${sec.badge}`}>
                    <span className={`h-2 w-2 rounded-full ${sec.swatch}`} />
                    {sec.label}
                  </span>
                );
              })()}
              <span>· {formatRoleLabel(role)}</span>
              {pronouns ? ` · ${pronouns}` : ''}
            </p>
            {profile?.uid && (
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(profile.uid).catch(() => {});
                  playTap();
                  setCopiedId(true);
                  window.setTimeout(() => setCopiedId(false), 1600);
                }}
                className="mt-1.5 inline-flex items-center gap-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-[11px] font-mono text-indigo-700 dark:text-teal-300 hover:bg-slate-200 dark:hover:bg-slate-700"
              >
                <span>ID: {profile.uid.slice(0, 12)}</span>
                {copiedId ? <Check className="h-3 w-3 text-teal-600" /> : <Copy className="h-3 w-3" />}
              </button>
            )}
            {(statusText || statusEmoji) && (
              <p className="mt-2 text-xs font-semibold text-indigo-700 dark:text-teal-300">
                {statusEmoji ? `${statusEmoji} ` : ''}
                {statusText}
              </p>
            )}
            {bio && (
              <p className="mt-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                {bio}
              </p>
            )}
            {favoriteSubject && (
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                Favorite subject: {favoriteSubject}
              </p>
            )}
          </div>

          {/* Real Stats Strip */}
          <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-5 gap-1.5 text-center">
            <div>
              <p className="font-display text-lg font-bold tabular-nums">{myPosts.length}</p>
              <p className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400">Posts</p>
            </div>
            <div>
              <p className="font-display text-lg font-bold tabular-nums">
                {profile?.uid ? (follow.followersCountByUid[profile.uid] ?? 0) : 0}
              </p>
              <p className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400">Joiners</p>
            </div>
            <div>
              <p className="font-display text-lg font-bold tabular-nums">
                {profile?.uid ? (follow.followingCountByUid[profile.uid] ?? 0) : 0}
              </p>
              <p className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400">Joined</p>
            </div>
            <div>
              <p className="font-display text-lg font-bold tabular-nums">{totalLikes}</p>
              <p className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400">Likes</p>
            </div>
            <div>
              <p className="font-display text-lg font-bold tabular-nums">{profile?.level ?? 1}</p>
              <p className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400">Level</p>
            </div>
          </div>

          {/* Profile Tabs */}
          <div className="mt-5 grid grid-cols-4 gap-1 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800/80">
            <button
              type="button"
              onClick={() => setTab('edit')}
              className={`min-h-[40px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1 transition-colors ${
                tab === 'edit'
                  ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-teal-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <UserCog className="h-4 w-4 shrink-0" />
              <span className="truncate">Edit</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('shop')}
              className={`min-h-[40px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1 transition-colors ${
                tab === 'shop'
                  ? 'bg-white dark:bg-slate-900 text-amber-700 dark:text-amber-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <ShoppingBag className="h-4 w-4 shrink-0" />
              <span className="truncate">Shop</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('posts')}
              className={`min-h-[40px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1 transition-colors ${
                tab === 'posts'
                  ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-teal-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Grid3X3 className="h-4 w-4 shrink-0" />
              <span className="truncate">Posts</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('saved')}
              className={`min-h-[40px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1 transition-colors ${
                tab === 'saved'
                  ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-teal-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Bookmark className="h-4 w-4 shrink-0" />
              <span className="truncate">Saved</span>
            </button>
          </div>
        </div>
      </section>

      {/* Incoming Follow Requests */}
      <FollowRequestsPanel
        requests={follow.incomingPending}
        onAccept={follow.acceptFollowRequest}
        onDecline={follow.declineFollowRequest}
      />

      {/* Tab Content */}
      {tab === 'shop' && <RewardsShopPanel />}

      {tab === 'posts' && (
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5">
          {myPosts.length === 0 ? (
            <div className="py-10 text-center">
              <Grid3X3 className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-600 mb-2" />
              <p className="text-sm font-semibold">No posts shared yet</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Posts you publish on Feed appear here in your personal grid.
              </p>
              {onOpenFeed && (
                <button
                  type="button"
                  onClick={onOpenFeed}
                  className="mt-4 min-h-[38px] rounded-xl madss-gradient px-4 text-xs font-semibold text-white"
                >
                  Go to Feed
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              {myPosts.map((p) => (
                <div
                  key={p.id}
                  className={`relative aspect-square rounded-2xl overflow-hidden ${
                    p.photoDataUrl || p.videoDataUrl ? 'bg-slate-900' : `bg-gradient-to-br ${getStoryGradient(p.bgGradient)} p-3 flex items-center justify-center`
                  }`}
                >
                  {p.videoDataUrl ? (
                    <>
                      <video src={p.videoDataUrl} muted playsInline preload="metadata" className="h-full w-full object-cover" />
                      <span className="absolute top-1.5 right-1.5 h-6 w-6 rounded-full bg-black/55 text-white flex items-center justify-center">
                        <Play className="h-3 w-3 fill-current ml-0.5" />
                      </span>
                    </>
                  ) : p.photoDataUrl ? (
                    <img src={p.photoDataUrl} alt={p.caption || 'Post'} className="h-full w-full object-cover" />
                  ) : (
                    <p className="text-xs font-bold text-white text-center line-clamp-4">
                      {p.pollQuestion || p.caption}
                    </p>
                  )}
                  <div className="absolute bottom-1.5 right-1.5 rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-semibold text-white flex items-center gap-1.5 tabular-nums">
                    <span className="inline-flex items-center gap-0.5">
                      <Heart className="h-2.5 w-2.5 fill-current" />
                      {p.likedBy.length}
                    </span>
                    <span className="inline-flex items-center gap-0.5">
                      <MessageCircle className="h-2.5 w-2.5 fill-current" />
                      {p.commentCount}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === 'saved' && (
        <div className="space-y-4">
          {/* Saved Momento Highlights (kept beyond 24h) */}
          <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-3">
            <div>
              <h3 className="font-display text-base font-bold">Kept Momento Highlights ({highlights.length})</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Momentos you saved stay here permanently on this device even after 24 hours.
              </p>
            </div>
            {highlights.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                Tap the bookmark icon while viewing any Momento to keep it here.
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {highlights.map((h) => (
                  <div
                    key={h.id}
                    className={`relative aspect-[4/5] rounded-2xl overflow-hidden flex flex-col justify-between p-3 ${
                      h.mediaType === 'photo' && h.photoDataUrl
                        ? 'bg-slate-950'
                        : `bg-gradient-to-br ${getStoryGradient(h.bgGradient)}`
                    }`}
                  >
                    {h.mediaType === 'photo' && h.photoDataUrl && (
                      <img src={h.photoDataUrl} alt={h.caption || 'Highlight'} className="absolute inset-0 h-full w-full object-cover" />
                    )}
                    <div className="relative z-10 flex justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => downloadStoryCard(h)}
                        aria-label="Download highlight"
                        className="h-7 w-7 rounded-full bg-black/45 text-white flex items-center justify-center"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!profile?.uid) return;
                          setHighlights(removeHighlight(profile.uid, h.id));
                        }}
                        aria-label="Remove highlight"
                        className="h-7 w-7 rounded-full bg-black/45 hover:bg-rose-600 text-white flex items-center justify-center"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="relative z-10 text-xs font-bold text-white drop-shadow line-clamp-3">
                      {h.moodEmoji ? `${h.moodEmoji} ` : ''}
                      {h.caption}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Saved Posts */}
          <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-3">
            <h3 className="font-display text-base font-bold">Saved Posts ({savedPosts.length})</h3>
            {savedPosts.length === 0 ? (
              <div className="py-8 text-center">
                <Bookmark className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-600 mb-2" />
                <p className="text-sm font-semibold">No saved posts yet</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Tap the bookmark icon on any Feed post to save it privately here.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {savedPosts.map((p) => (
                  <div
                    key={p.id}
                    className={`relative aspect-square rounded-2xl overflow-hidden ${
                      p.photoDataUrl || p.videoDataUrl ? 'bg-slate-900' : `bg-gradient-to-br ${getStoryGradient(p.bgGradient)} p-3 flex items-center justify-center`
                    }`}
                  >
                    {p.videoDataUrl ? (
                      <>
                        <video src={p.videoDataUrl} muted playsInline preload="metadata" className="h-full w-full object-cover" />
                        <span className="absolute top-1.5 right-1.5 h-6 w-6 rounded-full bg-black/55 text-white flex items-center justify-center">
                          <Play className="h-3 w-3 fill-current ml-0.5" />
                        </span>
                      </>
                    ) : p.photoDataUrl ? (
                      <img src={p.photoDataUrl} alt={p.caption || 'Saved post'} className="h-full w-full object-cover" />
                    ) : (
                      <p className="text-xs font-bold text-white text-center line-clamp-4">
                        {p.pollQuestion || p.caption}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {tab === 'edit' && (
        <form
          onSubmit={handleSave}
          className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 space-y-5"
        >
          <div className="flex items-center gap-2">
            <Palette className="h-5 w-5 text-indigo-600 dark:text-teal-400" />
            <h2 className="font-display text-lg font-bold">Profile Customization</h2>
          </div>

          {/* Name + Pronouns */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label htmlFor="profile-name" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Display Name
              </label>
              <input
                id="profile-name"
                type="text"
                required
                maxLength={40}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full min-h-[42px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="profile-pronouns" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Pronouns (optional)
              </label>
              <input
                id="profile-pronouns"
                type="text"
                maxLength={20}
                value={pronouns}
                onChange={(e) => setPronouns(e.target.value)}
                placeholder="e.g. she/her"
                className="w-full min-h-[42px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3.5 text-sm"
              />
            </div>
          </div>

          {/* Class Section & School Role */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Class Section
              </span>
              <div className="grid grid-cols-4 gap-1.5">
                {SECTION_OPTIONS.map((sec) => {
                  const active = section === sec.id;
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => {
                        playTap();
                        setSection(sec.id);
                      }}
                      className={`min-h-[38px] rounded-xl border text-xs font-bold flex items-center justify-center gap-1 transition-all ${
                        active
                          ? `${sec.badge} border-current ring-2 ring-cyan-400/50`
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <span className={`h-2.5 w-2.5 rounded-full ${sec.swatch}`} />
                      <span>{sec.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Role
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {ROLE_OPTIONS.map((r) => {
                  const active = role === r.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        playTap();
                        setRole(r.id);
                      }}
                      className={`min-h-[38px] rounded-xl border text-xs font-bold flex items-center justify-center gap-1 transition-all ${
                        active
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <span>{r.emoji}</span>
                      <span>{r.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Bio */}
          <div>
            <label htmlFor="profile-bio" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Bio
            </label>
            <textarea
              id="profile-bio"
              rows={2}
              maxLength={160}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell classmates a little about your hobbies, clubs, or goals…"
              className="w-full rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 p-3 text-sm"
            />
            <p className="text-right text-[11px] text-slate-400 tabular-nums">{bio.length}/160</p>
          </div>

          {/* Favorite Subject */}
          <div>
            <label htmlFor="profile-subject" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Favorite Subject
            </label>
            <input
              id="profile-subject"
              type="text"
              maxLength={30}
              value={favoriteSubject}
              onChange={(e) => setFavoriteSubject(e.target.value)}
              placeholder="e.g. Physics, Math, Art, Coding"
              className="w-full min-h-[42px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3.5 text-sm"
            />
          </div>

          {/* WhatsApp About / Status Note */}
          <div className="space-y-2">
            <label htmlFor="profile-status" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              About / Status Note
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                maxLength={8}
                value={statusEmoji}
                onChange={(e) => setStatusEmoji(e.target.value)}
                aria-label="Status emoji"
                placeholder="😊"
                className="w-14 min-h-[42px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-center text-base"
              />
              <input
                id="profile-status"
                type="text"
                maxLength={60}
                value={statusText}
                onChange={(e) => setStatusText(e.target.value)}
                placeholder="What are you up to right now?"
                className="flex-1 min-h-[42px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3.5 text-sm"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {STATUS_PRESETS.map((preset) => (
                <button
                  key={preset.text}
                  type="button"
                  onClick={() => {
                    setStatusEmoji(preset.emoji);
                    setStatusText(preset.text);
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 text-[11px] font-medium text-slate-700 dark:text-slate-300 transition-colors"
                >
                  {preset.emoji} {preset.text}
                </button>
              ))}
            </div>
          </div>

          {/* Cover Banner Picker */}
          <div>
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">
              Profile Cover Banner
            </span>
            <div className="grid grid-cols-4 gap-2">
              {BANNER_OPTIONS.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setBannerId(b.id)}
                  title={b.label}
                  className={`h-11 rounded-xl bg-gradient-to-br ${b.gradient} transition-transform ${
                    bannerId === b.id
                      ? 'ring-2 ring-amber-400 ring-offset-2 ring-offset-white dark:ring-offset-slate-900 scale-[1.03]'
                      : 'opacity-80 hover:opacity-100'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Avatar Ring Accent */}
          <div>
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">
              Avatar Ring Color
            </span>
            <div className="flex items-center gap-2.5 flex-wrap">
              {ACCENT_OPTIONS.map((acc) => (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => setAccentColor(acc.id)}
                  title={acc.label}
                  aria-label={`${acc.label} ring color`}
                  className={`h-9 w-9 rounded-full ${acc.swatch} transition-transform ${
                    accentColor === acc.id
                      ? 'ring-2 ring-slate-900 dark:ring-white ring-offset-2 ring-offset-white dark:ring-offset-slate-900 scale-110'
                      : 'opacity-80 hover:opacity-100'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Avatar Crest Fallback */}
          <div>
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">
              Avatar Crest (used when no photo is uploaded)
            </span>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
              {AVATAR_OPTIONS.map((item) => {
                const active = avatarId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setAvatarId(item.id)}
                    title={item.label}
                    className={`min-h-[42px] rounded-xl bg-gradient-to-br ${item.gradient} text-white font-display text-xs font-bold transition-transform ${
                      active
                        ? 'ring-2 ring-amber-400 ring-offset-2 ring-offset-white dark:ring-offset-slate-900 scale-105'
                        : 'opacity-75 hover:opacity-100'
                    }`}
                  >
                    {item.symbol}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={saving || compressing}
              className="min-h-[44px] rounded-xl madss-gradient px-6 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60"
            >
              {saving ? 'Saving…' : 'Save Profile'}
            </button>
            {savedNote && (
              <span className="text-xs font-semibold text-teal-600 dark:text-teal-400">
                {savedNote}
              </span>
            )}
          </div>
        </form>
      )}

      {/* ID Visibility (Public vs Private) */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold flex items-center gap-2">
              {isPrivate ? (
                <Lock className="h-5 w-5 text-indigo-600 dark:text-teal-400" />
              ) : (
                <Globe className="h-5 w-5 text-teal-600 dark:text-teal-400" />
              )}
              ID Visibility
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 max-w-md">
              {isPrivate
                ? 'Your ID is hidden from Search browsing. Only people who type your exact User ID can find and join you.'
                : 'Your ID is public in Search so classmates can find you and send a join request.'}
            </p>
          </div>
          {profile?.uid && (
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(profile.uid).catch(() => {});
                playTap();
                setCopiedId(true);
                window.setTimeout(() => setCopiedId(false), 1600);
              }}
              className="min-h-[38px] px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-slate-200 dark:hover:bg-slate-700"
            >
              {copiedId ? <Check className="h-3.5 w-3.5 text-teal-600" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedId ? 'ID Copied' : 'Copy Full ID'}
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800/80">
          <button
            type="button"
            disabled={privacyBusy}
            onClick={() => handlePrivacyToggle(false)}
            className={`min-h-[42px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all disabled:opacity-60 ${
              !isPrivate
                ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Globe className="h-4 w-4" />
            Public ID
          </button>
          <button
            type="button"
            disabled={privacyBusy}
            onClick={() => handlePrivacyToggle(true)}
            className={`min-h-[42px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all disabled:opacity-60 ${
              isPrivate
                ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-teal-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Lock className="h-4 w-4" />
            Private ID
          </button>
        </div>
      </section>

      {/* Sound Effects & Loudness */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold">Sound Effects &amp; Volume Boost</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Play high-impact taps, beast roars, entry blasts, and game victory sounds
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSoundEnabled(!soundOn)}
            className={`min-h-[42px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition-colors ${
              soundOn
                ? 'madss-gradient text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            {soundOn ? 'On' : 'Muted'}
          </button>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { id: 'normal', label: 'Normal' },
              { id: 'loud', label: 'Loud (Boosted)' },
              { id: 'overdrive', label: 'Overdrive Max' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                if (!soundOn) setSoundEnabled(true);
                setSoundLoudness(opt.id);
              }}
              className={`min-h-[38px] rounded-xl text-xs font-bold transition-all ${
                loudness === opt.id
                  ? 'madss-gradient text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </section>

      {/* Futuristic Theme & UI Customizer */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 space-y-4">
        <div>
          <h2 className="font-display text-lg font-bold">Futuristic UI &amp; Theme</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Customize light/dark mode, neon accent palette, Entry Board neon color, glow intensity, and HUD surface style
          </p>
        </div>
        <div className="grid grid-cols-3 gap-2 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800/80">
          {(
            [
              { id: 'light', label: 'Light', icon: Sun },
              { id: 'dark', label: 'Dark', icon: Moon },
              { id: 'system', label: 'System', icon: ShieldCheck },
            ] as const
          ).map((opt) => {
            const Icon = opt.icon;
            const active = preference === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleThemeSelect(opt.id)}
                className={`min-h-[42px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                  active
                    ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-teal-300 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="h-4 w-4" />
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-bold text-slate-700 dark:text-slate-200">Accent Palette</p>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {FUTURISTIC_ACCENTS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  playTap();
                  setAccent(item.id);
                }}
                className={`rounded-xl p-2 border text-center transition ${
                  accent === item.id
                    ? 'border-cyan-500 ring-2 ring-cyan-500/30 bg-slate-50 dark:bg-slate-800'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className={`h-4 rounded-lg bg-gradient-to-r ${item.swatch} mb-1`} />
                <span className="text-[10px] font-bold block truncate">{item.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-bold text-slate-700 dark:text-slate-200">Entry Board Neon Color (Obsidian Black + Neon)</p>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {BOARD_NEON_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  playTap();
                  setBoardNeon(opt.id);
                }}
                className={`rounded-xl p-2 border text-center transition bg-[#060913] text-white ${
                  boardNeon === opt.id
                    ? 'ring-2 ring-cyan-400 scale-[1.03]'
                    : 'border-slate-700 opacity-85 hover:opacity-100'
                }`}
              >
                <div className={`h-3 rounded-full ${opt.swatch} mb-1`} />
                <span className="text-[10px] font-bold block truncate">{opt.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <p className="text-xs font-bold text-slate-700 dark:text-slate-200">Surface Style</p>
            <div className="grid grid-cols-3 gap-2">
              {FUTURISTIC_UI_STYLES.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    playTap();
                    setUiStyle(st.id);
                  }}
                  className={`rounded-xl p-2.5 border text-left transition ${
                    uiStyle === st.id
                      ? 'madss-gradient text-white border-transparent shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <p className="text-xs font-extrabold">{st.label}</p>
                  <p className={`text-[10px] ${uiStyle === st.id ? 'text-white/85' : 'text-slate-500'}`}>{st.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-bold text-slate-700 dark:text-slate-200">UI Glow Power</p>
            <div className="grid grid-cols-3 gap-2">
              {UI_GLOW_OPTIONS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => {
                    playTap();
                    setUiGlow(g.id);
                  }}
                  className={`min-h-[48px] rounded-xl p-2 border text-xs font-extrabold transition ${
                    uiGlow === g.id
                      ? 'madss-gradient text-white border-transparent shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Blocked Users */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6">
        <h2 className="font-display text-lg font-bold">Blocked Classmates</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Blocked users stay hidden from your direct chats, Momentos, and feed.
        </p>
        {blockedIds.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">You have not blocked anyone.</p>
        ) : (
          <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
            {blockedIds.map((id) => {
              const member = members.find((m) => m.uid === id);
              return (
                <div key={id} className="py-2.5 flex items-center justify-between gap-3">
                  <span className="text-sm font-medium">{member?.displayName ?? 'Blocked Member'}</span>
                  <button
                    type="button"
                    onClick={() => toggleBlockUser(id)}
                    className="min-h-[36px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold hover:bg-slate-200 dark:hover:bg-slate-700"
                  >
                    Unblock
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <button
        type="button"
        onClick={logout}
        className="w-full min-h-[48px] rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/70 text-rose-700 dark:text-rose-300 font-semibold text-sm flex items-center justify-center gap-2 hover:bg-rose-100 dark:hover:bg-rose-950/70 transition-colors"
      >
        <LogOut className="h-4 w-4" />
        Sign Out of MADSSAPP
      </button>

      {avatarStudioOpen && (
        <AvatarStudioModal
          onClose={() => setAvatarStudioOpen(false)}
          onSave={async (dataUrl) => {
            setPhotoUrl(dataUrl);
            await updateProfileAppearance({ photoUrl: dataUrl });
          }}
        />
      )}
    </div>
  );
}
