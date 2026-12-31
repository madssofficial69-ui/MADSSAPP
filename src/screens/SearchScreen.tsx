import React, { useMemo, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import {
  Ban,
  Check,
  Clock,
  Copy,
  Lock,
  Megaphone,
  MessageCircle,
  Phone,
  Play,
  Search as SearchIcon,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  User,
  UserCheck,
  UserPlus,
  Video,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useSocial } from '../contexts/SocialContext';
import { AvatarBadge } from '../components/AvatarBadge';
import { MemberBadgeChips } from '../components/DeveloperBadge';
import { FollowRequestsPanel } from '../components/FollowRequestsPanel';
import { MemberProfileModal } from '../components/MemberProfileModal';
import { playTap } from '../lib/sounds';
import { getBadgeOption } from '../lib/rewards';
import {
  formatRelativeDate,
  formatRoleLabel,
  getSectionOption,
  isMemberOnline,
  type Announcement,
  type ClassMember,
  type FeedPost,
} from '../lib/types';

interface SearchScreenProps {
  members: ClassMember[];
  posts: FeedPost[];
  announcements: Announcement[];
  onStartDmWith: (uid: string) => void;
}

export function SearchScreen({
  members,
  posts,
  announcements,
  onStartDmWith,
}: SearchScreenProps) {
  const { profile, privateData, toggleBlockUser } = useAuth();
  const { follow, call } = useSocial();
  const uid = profile?.uid ?? '';
  const blockedSet = useMemo(
    () => new Set(privateData?.blockedUserIds ?? []),
    [privateData?.blockedUserIds]
  );

  const [queryText, setQueryText] = useState('');
  const [scope, setScope] = useState<'ids' | 'posts' | 'updates'>('ids');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [viewingMember, setViewingMember] = useState<ClassMember | null>(null);

  const q = queryText.trim().toLowerCase();

  const onlineCount = useMemo(
    () => Math.max(uid ? 1 : 0, members.filter((m) => isMemberOnline(m)).length),
    [members, uid]
  );

  const hiddenPrivateCount = useMemo(
    () => members.filter((m) => m.uid !== uid && !blockedSet.has(m.uid) && m.isPrivate === true).length,
    [members, uid, blockedSet]
  );

  const matchingMembers = useMemo(() => {
    const base = members.filter((m) => !blockedSet.has(m.uid));
    if (!q) {
      // Browse all public IDs (plus your own card so you can confirm privacy)
      return base
        .filter((m) => !m.isPrivate || m.uid === uid)
        .sort((a, b) => Number(isMemberOnline(b)) - Number(isMemberOnline(a)));
    }
    return base
      .filter((m) => {
        const id = m.uid.toLowerCase();
        const shortId = id.slice(0, 8);
        const exactIdMatch = id === q || (q.length >= 8 && id.startsWith(q));
        // Private IDs stay hidden from search unless matched directly by their User ID
        if (m.isPrivate && m.uid !== uid) {
          return exactIdMatch;
        }
        return (
          id.includes(q) ||
          shortId.includes(q) ||
          m.displayName.toLowerCase().includes(q) ||
          (m.favoriteSubject ?? '').toLowerCase().includes(q) ||
          (m.section ?? '').toLowerCase().includes(q) ||
          m.role.toLowerCase().includes(q) ||
          (m.statusText ?? '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => Number(isMemberOnline(b)) - Number(isMemberOnline(a)));
  }, [members, blockedSet, q, uid]);

  const matchingPosts = useMemo(() => {
    if (!q) return posts.slice(0, 20);
    return posts.filter(
      (p) =>
        p.caption.toLowerCase().includes(q) ||
        p.authorName.toLowerCase().includes(q) ||
        p.authorId.toLowerCase().includes(q) ||
        (p.subjectTag ?? '').toLowerCase().includes(q) ||
        (p.locationTag ?? '').toLowerCase().includes(q)
    );
  }, [posts, q]);

  const matchingAnnouncements = useMemo(() => {
    if (!q) return announcements.slice(0, 15);
    return announcements.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.body.toLowerCase().includes(q) ||
        a.authorName.toLowerCase().includes(q)
    );
  }, [announcements, q]);

  const copyId = (id: string) => {
    navigator.clipboard?.writeText(id).catch(() => {});
    playTap();
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1600);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5 pb-10">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight flex items-center gap-2">
            <SearchIcon className="h-6 w-6 text-indigo-600 dark:text-teal-400" />
            Search
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Find accounts, classmates &amp; teachers by name, User ID, or subject
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="min-h-[38px] px-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 text-xs font-bold text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1.5 tabular-nums">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            {onlineCount} online
          </span>

          {/* Own copyable ID pill */}
          {uid && (
            <button
              type="button"
              onClick={() => copyId(uid)}
              className="min-h-[38px] px-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold flex items-center gap-2 hover:border-indigo-400 dark:hover:border-teal-500 transition-colors"
            >
              <span className="text-slate-500 dark:text-slate-400">My ID:</span>
              <span className="font-mono text-indigo-700 dark:text-teal-300">{uid.slice(0, 8)}</span>
              {copiedId === uid ? (
                <Check className="h-3.5 w-3.5 text-teal-600" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-slate-400" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* Incoming Follow Requests */}
      <FollowRequestsPanel
        requests={follow.incomingPending}
        onAccept={follow.acceptFollowRequest}
        onDecline={follow.declineFollowRequest}
        onOpenProfile={(targetUid) => {
          const found = members.find((m) => m.uid === targetUid);
          if (found) setViewingMember(found);
        }}
      />

      {/* Search Input */}
      <div className="relative">
        <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
        <input
          type="text"
          value={queryText}
          onChange={(e) => setQueryText(e.target.value)}
          placeholder="Search User ID (full or first 8 chars), name, subject, or post…"
          className="w-full min-h-[50px] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 pl-12 pr-11 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-teal-500/50 focus:border-teal-500"
        />
        {queryText && (
          <button
            type="button"
            onClick={() => setQueryText('')}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 h-8 w-8 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-400"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800/80">
        {(
          [
            { id: 'ids', label: `IDs (${matchingMembers.length})`, icon: User },
            { id: 'posts', label: `Posts (${matchingPosts.length})`, icon: Sparkles },
            { id: 'updates', label: `Updates (${matchingAnnouncements.length})`, icon: Megaphone },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          const active = scope === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                playTap();
                setScope(t.id);
              }}
              className={`min-h-[40px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                active
                  ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-teal-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Results: IDs & Members */}
      {scope === 'ids' && (
        <section className="space-y-2.5">
          {hiddenPrivateCount > 0 && (
            <p className="rounded-xl bg-slate-100/80 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 px-3.5 py-2 text-[11px] text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5 text-slate-500 shrink-0" />
              <span>
                Private IDs are hidden from browsing. Type a member&apos;s exact User ID (first 8+ chars or full ID) to find and join them.
              </span>
            </p>
          )}
          {matchingMembers.length === 0 ? (
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 p-8 text-center text-sm text-slate-500">
              No member IDs matched &ldquo;{queryText}&rdquo;.
              <p className="mt-1 text-xs text-slate-400">
                If their account is Private, enter their exact User ID to find and join them.
              </p>
            </div>
          ) : (
            matchingMembers.map((m) => {
              const isMe = m.uid === uid;
              const online = isMe || isMemberOnline(m);
              return (
                <div
                  key={m.uid}
                  className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <button
                    type="button"
                    onClick={() => {
                      playTap();
                      setViewingMember(m);
                    }}
                    className="flex items-center gap-3 min-w-0 flex-1 text-left"
                  >
                    <AvatarBadge
                      name={m.displayName}
                      avatarId={m.avatarId}
                      photoUrl={m.photoUrl}
                      frameId={m.equippedFrame}
                      statusEmoji={m.statusEmoji}
                      isOnline={online}
                      size="md"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-bold truncate flex items-center gap-1.5">
                        <span className="truncate">
                          {m.displayName}
                          {isMe ? ' (You)' : ''}
                        </span>
                        {m.role === 'teacher' && (
                          <ShieldCheck className="h-4 w-4 text-amber-500 shrink-0" />
                        )}
                        <MemberBadgeChips
                          equippedBadge={m.equippedBadge === 'developer' ? 'developer' : undefined}
                          isDeveloper={m.isDeveloper}
                          compact
                        />
                        {m.banned && (
                          <span className="inline-flex items-center gap-0.5 rounded-md bg-rose-100 dark:bg-rose-950/60 px-1.5 py-0.5 text-[10px] font-bold text-rose-700 dark:text-rose-300 shrink-0">
                            <Ban className="h-2.5 w-2.5" />
                            Suspended
                          </span>
                        )}
                        {(() => {
                          const badge = getBadgeOption(m.equippedBadge);
                          if (!badge || badge.id === 'developer') return null;
                          return (
                            <span
                              title={badge.name}
                              className="inline-flex items-center rounded-md bg-amber-100/90 dark:bg-amber-950/60 px-1 py-0.5 text-[10px] leading-none shrink-0"
                            >
                              {badge.emoji}
                            </span>
                          );
                        })()}
                        {m.isPrivate && (
                          <span className="inline-flex items-center gap-0.5 rounded-md bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:text-slate-300 shrink-0">
                            <Lock className="h-2.5 w-2.5" />
                            Private
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate flex items-center gap-1.5">
                        <span>
                          {formatRoleLabel(m.role)}
                          {m.section ? ` · ${getSectionOption(m.section).label}` : ''}
                          {m.favoriteSubject ? ` · ${m.favoriteSubject}` : ''}
                        </span>
                        {online && (
                          <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                            · Online
                          </span>
                        )}
                      </p>
                      <p className="text-[11px] font-mono text-indigo-600 dark:text-teal-400 truncate mt-0.5">
                        ID: {m.uid}
                      </p>
                    </div>
                  </button>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => copyId(m.uid)}
                      className="min-h-[36px] px-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold inline-flex items-center gap-1 hover:bg-slate-200 dark:hover:bg-slate-700"
                    >
                      {copiedId === m.uid ? (
                        <Check className="h-3.5 w-3.5 text-teal-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      ID
                    </button>
                    {!isMe && (() => {
                      const rel = follow.getRelation(m.uid, m.role);
                      if (m.role !== 'teacher' && !rel.canInteract) {
                        if (rel.incoming === 'pending' && rel.incomingReq) {
                          return (
                            <button
                              type="button"
                              onClick={() => follow.acceptFollowRequest(rel.incomingReq!).catch(() => {})}
                              className="min-h-[36px] px-3 rounded-xl madss-gradient text-white text-xs font-semibold inline-flex items-center gap-1"
                            >
                              <Check className="h-3.5 w-3.5" />
                              Accept
                            </button>
                          );
                        }
                        if (rel.outgoing === 'accepted') {
                          return (
                            <span
                              title="Waiting for them to join you back to unlock chat & calls"
                              className="min-h-[36px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-semibold inline-flex items-center gap-1"
                            >
                              <Clock className="h-3.5 w-3.5" />
                              Waiting back
                            </span>
                          );
                        }
                        return (
                          <button
                            type="button"
                            onClick={() => {
                              if (rel.outgoing === 'pending' && rel.outgoingReq) {
                                follow.cancelOrUnfollow(rel.outgoingReq).catch(() => {});
                              } else {
                                follow.sendFollowRequest(m).catch(() => {});
                              }
                            }}
                            className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1 ${
                              rel.outgoing === 'pending'
                                ? 'bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300'
                                : 'madss-gradient text-white'
                            }`}
                          >
                            {rel.outgoing === 'pending' ? (
                              <>
                                <Clock className="h-3.5 w-3.5" />
                                Requested
                              </>
                            ) : rel.incoming === 'accepted' ? (
                              <>
                                <UserPlus className="h-3.5 w-3.5" />
                                Join back
                              </>
                            ) : (
                              <>
                                <UserPlus className="h-3.5 w-3.5" />
                                Join
                              </>
                            )}
                          </button>
                        );
                      }
                      return (
                        <>
                          {m.role !== 'teacher' && (
                            <span
                              title="Mutual friends"
                              className="min-h-[36px] px-2.5 rounded-xl bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 text-xs font-semibold inline-flex items-center gap-1"
                            >
                              <UserCheck className="h-3.5 w-3.5" />
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              playTap();
                              onStartDmWith(m.uid);
                            }}
                            className="min-h-[36px] px-3 rounded-xl madss-gradient text-white text-xs font-semibold inline-flex items-center gap-1.5"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            Chat
                          </button>
                          <button
                            type="button"
                            onClick={() => call.startCall(m, 'audio').catch(() => {})}
                            aria-label={`Voice call ${m.displayName}`}
                            title="Voice call"
                            className="min-h-[36px] min-w-[36px] rounded-xl bg-teal-600 hover:bg-teal-500 text-white inline-flex items-center justify-center"
                          >
                            <Phone className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => call.startCall(m, 'video').catch(() => {})}
                            aria-label={`Video call ${m.displayName}`}
                            title="Video call"
                            className="min-h-[36px] min-w-[36px] rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white inline-flex items-center justify-center"
                          >
                            <Video className="h-3.5 w-3.5" />
                          </button>
                        </>
                      );
                    })()}
                  </div>
                </div>
              );
            })
          )}
        </section>
      )}

      {/* Results: Posts */}
      {scope === 'posts' && (
        <section className="space-y-2.5">
          {matchingPosts.length === 0 ? (
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 p-8 text-center text-sm text-slate-500">
              No posts matched &ldquo;{queryText}&rdquo;.
            </div>
          ) : (
            matchingPosts.map((p) => (
              <div
                key={p.id}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 flex items-start gap-3"
              >
                {p.videoDataUrl ? (
                  <div className="relative h-16 w-16 rounded-xl overflow-hidden shrink-0 bg-slate-900">
                    <video src={p.videoDataUrl} muted playsInline preload="metadata" className="h-full w-full object-cover" />
                    <span className="absolute inset-0 flex items-center justify-center bg-black/25 text-white">
                      <Play className="h-4 w-4 fill-current" />
                    </span>
                  </div>
                ) : p.photoDataUrl ? (
                  <img
                    src={p.photoDataUrl}
                    alt={p.caption || 'Post'}
                    className="h-16 w-16 rounded-xl object-cover shrink-0 bg-slate-900"
                  />
                ) : null}
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold truncate">{p.authorName}</span>
                    <span className="text-[11px] text-slate-400 shrink-0 tabular-nums">
                      {formatRelativeDate(p.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-200 line-clamp-2">
                    {p.pollQuestion || p.caption}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {p.likedBy.length} likes · {p.commentCount} comments
                    {p.subjectTag ? ` · #${p.subjectTag}` : ''}
                  </p>
                </div>
              </div>
            ))
          )}
        </section>
      )}

      {/* Results: Announcements */}
      {scope === 'updates' && (
        <section className="space-y-2.5">
          {matchingAnnouncements.length === 0 ? (
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 p-8 text-center text-sm text-slate-500">
              No announcements matched &ldquo;{queryText}&rdquo;.
            </div>
          ) : (
            matchingAnnouncements.map((a) => (
              <div
                key={a.id}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold">{a.title}</h3>
                  <span className="text-[11px] text-slate-400 tabular-nums">
                    {formatRelativeDate(a.createdAt)}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {a.body}
                </p>
                <p className="text-[11px] text-indigo-600 dark:text-teal-400 font-medium">
                  By {a.authorName}
                </p>
              </div>
            ))
          )}
        </section>
      )}

      <AnimatePresence>
        {viewingMember && (
          <MemberProfileModal
            member={viewingMember}
            posts={posts}
            isMe={viewingMember.uid === uid}
            isBlocked={blockedSet.has(viewingMember.uid)}
            onClose={() => setViewingMember(null)}
            onMessage={onStartDmWith}
            onToggleBlock={(targetUid) => {
              toggleBlockUser(targetUid).catch(() => {});
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
