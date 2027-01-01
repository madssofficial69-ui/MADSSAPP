import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Ban,
  BookOpen,
  Check,
  Clock,
  Flame,
  Gamepad2,
  Lock,
  MessageCircle,
  Phone,
  Play,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UserPlus,
  Video,
  Volume2,
  X,
  Box,
  Coins,
} from 'lucide-react';
import { AvatarBadge } from './AvatarBadge';
import { MemberBadgeChips } from './DeveloperBadge';
import { Dangerous3DEntryOverlay } from './Dangerous3DEntryOverlay';
import { Pet3DCanvas } from './Pet3DCanvas';
import { useAuth } from '../contexts/AuthContext';
import { useSocial } from '../contexts/SocialContext';
import { useGameInvites } from '../contexts/GameInviteContext';
import { buildPetSvgDataUrl, getPetSpecies, normalizePetAccessoryId, normalizePetSpeciesId } from '../lib/avatarPet';
import { getEntryAnimationDef } from '../lib/entryAnimations';
import { playCoin, playEmoteBlast, playEntryEffect, playPetRoar } from '../lib/sounds';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import {
  generateId,
  getBannerGradient,
  getStoryGradient,
  isMemberOnline,
  type ClassMember,
  type FeedPost,
} from '../lib/types';

interface MemberProfileModalProps {
  member: ClassMember;
  posts: FeedPost[];
  isMe: boolean;
  isBlocked: boolean;
  onClose: () => void;
  onMessage?: (uid: string) => void;
  onToggleBlock?: (uid: string) => void;
}

export function MemberProfileModal({
  member,
  posts,
  isMe,
  isBlocked,
  onClose,
  onMessage,
  onToggleBlock,
}: MemberProfileModalProps) {
  const { profile: viewerProfile, isAdmin: viewerIsAdmin, isSuperAdmin: viewerIsSuperAdmin, donateCoinsToMember, banMember, unbanMember } = useAuth();
  const { follow, call } = useSocial();
  const { openInviteModal } = useGameInvites();
  const [busy, setBusy] = useState(false);
  const [replaySeed, setReplaySeed] = useState(0);
  const [showEmoteBurst, setShowEmoteBurst] = useState(true);
  const [reportReason, setReportReason] = useState('Inappropriate behavior or language');
  const [reportDone, setReportDone] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [show3DPet, setShow3DPet] = useState(false);
  const [giftAmount, setGiftAmount] = useState('500');
  const [banReasonInput, setBanReasonInput] = useState('');
  const [adminStatus, setAdminStatus] = useState<string | null>(null);

  const entryAnim = getEntryAnimationDef(member.equippedEntry);
  const speciesId = normalizePetSpeciesId(member.petSpeciesId);
  const petSpecies = getPetSpecies(speciesId);
  const petAcc = normalizePetAccessoryId(member.petAccessory);
  const petSvg = buildPetSvgDataUrl({
    speciesId,
    stageOverride: member.petStage ?? 2,
    equippedAccessory: petAcc,
  });

  useEffect(() => {
    setShowEmoteBurst(true);
  }, [member.uid, replaySeed]);

  const memberPosts = posts.filter((p) => !p.isAnonymous && p.authorId === member.uid);
  const totalLikes = memberPosts.reduce((sum, p) => sum + (p.likedBy?.length ?? 0), 0);
  const followersCount = follow.followersCountByUid[member.uid] ?? 0;
  const followingCount = follow.followingCountByUid[member.uid] ?? 0;
  const rel = follow.getRelation(member.uid, member.role);
  const online = isMe || isMemberOnline(member);

  const handleFollowAction = async () => {
    setBusy(true);
    try {
      if (rel.outgoing === 'accepted' && rel.outgoingReq) {
        await follow.cancelOrUnfollow(rel.outgoingReq);
      } else if (rel.outgoing === 'pending' && rel.outgoingReq) {
        await follow.cancelOrUnfollow(rel.outgoingReq);
      } else {
        await follow.sendFollowRequest(member);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleAcceptIncoming = async () => {
    if (!rel.incomingReq) return;
    setBusy(true);
    try {
      await follow.acceptFollowRequest(rel.incomingReq);
    } finally {
      setBusy(false);
    }
  };

  const handleDeclineIncoming = async () => {
    if (!rel.incomingReq) return;
    setBusy(true);
    try {
      await follow.declineFollowRequest(rel.incomingReq);
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitReport = async () => {
    if (!viewerProfile) return;
    const classId = viewerProfile.classId;
    setBusy(true);
    try {
      if (classId) {
        const id = generateId('rep');
        await setDoc(doc(db, 'classes', classId, 'reports', id), {
          id,
          classId,
          reporterId: viewerProfile.uid,
          targetUserId: member.uid,
          targetChatId: '',
          targetMessageId: '',
          reason: (reportReason.trim() || 'Inappropriate behavior').slice(0, 120),
          details: (member.bio || member.statusText || 'Profile report').slice(0, 500),
          status: 'open',
          createdAt: serverTimestamp(),
        });
      }
      setReportDone(true);
      setReportOpen(false);
    } catch {
      setReportDone(true);
      setReportOpen(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {/* True Full-Screen 3D Dangerous Entry Animation (outside modal transform!) */}
      {showEmoteBurst && (
        <Dangerous3DEntryOverlay
          key={`entry3d-${member.uid}-${replaySeed}`}
          memberName={member.displayName}
          entryId={entryAnim?.id}
          entryName={entryAnim ? entryAnim.name : `${petSpecies.name} · ${petSpecies.entryEmoteName}`}
          petName={petSpecies.name}
          petSpeciesId={speciesId}
          group={entryAnim?.group ?? 'Royal'}
          rarity={entryAnim?.rarity ?? 'legendary'}
          onDone={() => setShowEmoteBurst(false)}
        />
      )}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-slate-950/75 flex items-start sm:items-center justify-center p-3 sm:p-4"
        onClick={onClose}
      >
        <div
          key={`${member.uid}-${replaySeed}`}
          onClick={(e) => e.stopPropagation()}
          className={`my-auto relative w-full sm:max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-2xl max-h-[calc(100dvh-2rem)] flex flex-col ${
            entryAnim ? entryAnim.animClass : 'madss-entry-glide-up'
          }`}
        >
        {/* Obsidian Black & Neon Banner Header (Crisp & visible in Bright & Dark mode) */}
        <div className="relative h-28 madss-obsidian-board rounded-none border-x-0 border-t-0">
          <div className={`absolute inset-0 bg-gradient-to-br ${getBannerGradient(member.bannerId)} opacity-45`} />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />
          <button
            type="button"
            onClick={() => {
              setReplaySeed((s) => s + 1);
            }}
            className="absolute top-3 left-3 rounded-xl bg-slate-950/95 hover:bg-slate-900 border border-cyan-400/70 px-2.5 py-1 text-[11px] font-extrabold text-cyan-200 shadow-md flex items-center gap-1.5"
            title="Replay Profile & Pet Entry Emote"
          >
            <Sparkles className="h-3 w-3 text-cyan-300" />
            {entryAnim ? `${entryAnim.emoji} ${entryAnim.accentBadge}` : `${petSpecies.emoji} ${petSpecies.entryEmoteName}`}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile"
            className="absolute top-3 right-3 h-9 w-9 rounded-full bg-slate-950/80 hover:bg-slate-900 border border-white/20 text-white flex items-center justify-center"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-5 pb-6 overflow-y-auto">
          {/* Avatar overlapping banner */}
          <div className="-mt-12 flex items-end justify-between gap-3">
            <AvatarBadge
              name={member.displayName}
              avatarId={member.avatarId}
              photoUrl={member.photoUrl}
              accentColor={member.accentColor}
              frameId={member.equippedFrame}
              statusEmoji={member.statusEmoji}
              isOnline={online}
              size="xl"
              ringMode="accent"
            />
            {!isMe && !isBlocked && (
              <div className="flex flex-wrap items-center justify-end gap-1.5 pb-1">
                {member.role !== 'teacher' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleFollowAction}
                    className={`min-h-[36px] inline-flex items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition-colors disabled:opacity-50 ${
                      rel.outgoing === 'accepted'
                        ? 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100'
                        : rel.outgoing === 'pending'
                          ? 'bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300'
                          : 'madss-gradient text-white'
                    }`}
                  >
                    {rel.outgoing === 'accepted' ? (
                      <>
                        <UserCheck className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                        Joined
                      </>
                    ) : rel.outgoing === 'pending' ? (
                      <>
                        <Clock className="h-3.5 w-3.5" />
                        Requested
                      </>
                    ) : (
                      <>
                        <UserPlus className="h-3.5 w-3.5" />
                        Join
                      </>
                    )}
                  </button>
                )}

                {rel.canInteract && onMessage && (
                  <button
                    type="button"
                    onClick={() => {
                      onMessage(member.uid);
                      onClose();
                    }}
                    aria-label="Message member"
                    className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-3 text-xs font-semibold text-white"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    Chat
                  </button>
                )}

                {!isBlocked && (
                  <button
                    type="button"
                    onClick={() => {
                      openInviteModal({
                        presetGameId: 'quizarena',
                        presetTargetUid: member.uid,
                        presetTargetName: member.displayName,
                      });
                      onClose();
                    }}
                    aria-label="Challenge classmate to a live quiz"
                    title="Challenge to Live Quiz"
                    className="min-h-[36px] inline-flex items-center gap-1 rounded-xl bg-blue-700 hover:bg-blue-800 px-2.5 text-xs font-bold text-white"
                  >
                    <Gamepad2 className="h-3.5 w-3.5" />
                    Play
                  </button>
                )}

                {rel.canInteract && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        call.startCall(member, 'audio').catch(() => {});
                        onClose();
                      }}
                      aria-label="Voice call member"
                      title="Voice call"
                      className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-xl bg-teal-600 hover:bg-teal-500 text-white"
                    >
                      <Phone className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        call.startCall(member, 'video').catch(() => {});
                        onClose();
                      }}
                      aria-label="Video call member"
                      title="Video call"
                      className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white"
                    >
                      <Video className="h-4 w-4" />
                    </button>
                  </>
                )}

                {onToggleBlock && (
                  <button
                    type="button"
                    onClick={() => onToggleBlock(member.uid)}
                    aria-label={isBlocked ? 'Unblock user' : 'Block user'}
                    title={isBlocked ? 'Unblock' : 'Block'}
                    className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                  >
                    <Ban className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Banned Status Notice */}
          {member.banned && (
            <div className="mt-3 rounded-2xl bg-rose-950 border border-rose-500/60 px-3.5 py-2.5 text-rose-100 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-rose-300 flex items-center gap-1.5">
                  <ShieldAlert className="h-3.5 w-3.5 shrink-0" /> Account Suspended
                </p>
                {member.banReason && (
                  <p className="text-[11px] text-rose-200 truncate">{member.banReason}</p>
                )}
              </div>
            </div>
          )}

          {/* Incoming Follow Request Prompt */}
          {!isMe && !isBlocked && rel.incoming === 'pending' && rel.incomingReq && (
            <div className="mt-3 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-teal-800/60 p-3 flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-indigo-900 dark:text-teal-200">
                Sent you a join request
              </p>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleAcceptIncoming}
                  className="min-h-[32px] px-3 rounded-lg madss-gradient text-white text-xs font-semibold inline-flex items-center gap-1"
                >
                  <Check className="h-3.5 w-3.5" />
                  Accept
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleDeclineIncoming}
                  className="min-h-[32px] px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                >
                  Decline
                </button>
              </div>
            </div>
          )}

          {/* Gate Hint */}
          {!isMe && !isBlocked && !rel.canInteract && rel.incoming !== 'pending' && (
            <p className="mt-3 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 px-3 py-2 text-[11px] text-slate-600 dark:text-slate-400">
              {rel.outgoing === 'accepted'
                ? 'Waiting for them to join back to unlock chat, voice call, and video call.'
                : rel.incoming === 'accepted'
                  ? 'They joined you! Tap Join to join back and unlock chat, voice call, and video call.'
                  : rel.outgoing === 'pending'
                    ? 'Join request sent. Join each other to chat, voice call, and video call.'
                    : 'Join each other to chat, voice call, and video call.'}
            </p>
          )}

          {/* Identity */}
          <div className="mt-3">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-display text-xl font-bold truncate">{member.displayName}</h2>
              {member.role === 'teacher' && (
                <ShieldCheck className="h-4 w-4 text-amber-500 shrink-0" aria-label="Verified teacher" />
              )}
              <MemberBadgeChips
                equippedBadge={member.equippedBadge}
                isDeveloper={member.isDeveloper}
              />
              {member.isPrivate && (
                <span className="inline-flex items-center gap-0.5 rounded-md bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:text-slate-300 shrink-0">
                  <Lock className="h-2.5 w-2.5" />
                  Private
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {member.role === 'teacher' ? 'Teacher' : 'Student'}
              {member.pronouns ? ` · ${member.pronouns}` : ''}
              {online && (
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold"> · Online</span>
              )}
            </p>
            {member.statusText && (
              <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-indigo-700 dark:text-teal-300">
                {member.statusEmoji && <span>{member.statusEmoji}</span>}
                <span>{member.statusText}</span>
              </p>
            )}
            {member.bio && (
              <p className="mt-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                {member.bio}
              </p>
            )}
            {member.favoriteSubject && (
              <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <BookOpen className="h-3.5 w-3.5" />
                <span>Favorite subject: {member.favoriteSubject}</span>
              </p>
            )}
          </div>

          {/* Apex Beast Entry Emote Showcase Board (Always obsidian & neon!) */}
          <div className={`mt-4 rounded-2xl madss-obsidian-board p-3 ${petSpecies.entryEmoteClass}`}>
            <div className="flex items-center gap-3">
              <div className={`h-14 w-14 rounded-2xl bg-gradient-to-br ${petSpecies.gradient} p-1 shrink-0 ring-1 ring-white/25`}>
                <img src={petSvg} alt={petSpecies.name} className="h-full w-full object-contain" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs font-extrabold text-white truncate">
                    {member.petNickname || petSpecies.name}
                  </span>
                  <span className="rounded-md bg-cyan-500/20 px-1.5 py-0.5 text-[9px] font-extrabold text-cyan-300 uppercase">
                    {petSpecies.entryEmoteName}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] font-semibold text-amber-300 inline-flex items-center gap-1">
                  <Flame className="h-3 w-3 shrink-0" /> {petSpecies.abilityTitle} ({petSpecies.abilityStat})
                </p>
                <p className="text-[10px] text-slate-300 truncate">{petSpecies.entryEmoteDesc}</p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setShow3DPet((v) => !v)}
                  className={`h-8 px-2.5 rounded-xl border text-[10px] font-extrabold inline-flex items-center gap-1 transition-colors ${
                    show3DPet
                      ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                      : 'bg-slate-800 text-cyan-300 border-cyan-500/40 hover:bg-slate-700'
                  }`}
                >
                  <Box className="h-3 w-3" /> {show3DPet ? 'Hide 3D' : '3D Pet'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playEmoteBlast(petSpecies.entryEmoteName);
                    playPetRoar(speciesId);
                    setReplaySeed((s) => s + 1);
                  }}
                  className="h-8 px-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-[10px] font-extrabold inline-flex items-center gap-1 shrink-0"
                >
                  <Volume2 className="h-3 w-3" /> Emote
                </button>
                {!isMe && (
                  <button
                    type="button"
                    onClick={() => {
                      playPetRoar(speciesId);
                      onClose();
                      window.dispatchEvent(
                        new CustomEvent('madss:open-pet-fight', {
                          detail: {
                            id: `friend-${member.uid}`,
                            uid: member.uid,
                            name: member.displayName || 'Friend',
                            isFriend: true,
                            speciesId,
                            petNickname: member.petNickname || petSpecies.name,
                            stage: Math.max(1, Math.min(4, member.petStage ?? 2)),
                            accessoryId: petAcc,
                            morkId: member.equippedMork || 'neko',
                            difficulty: 'pro',
                          },
                        })
                      );
                    }}
                    className="h-8 px-2.5 rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 hover:opacity-95 text-white text-[10px] font-black inline-flex items-center gap-1 shrink-0"
                  >
                    ⚔️ Fight
                  </button>
                )}
              </div>
            </div>
            {show3DPet && (
              <div className="mt-3 relative h-48 w-full rounded-xl bg-slate-950 border border-cyan-500/30 overflow-hidden">
                <Pet3DCanvas
                  speciesId={speciesId}
                  accessoryId={petAcc}
                  stage={member.petStage ?? 2}
                  className="h-full w-full"
                  onRoar={() => {
                    playEmoteBlast(petSpecies.entryEmoteName);
                    playPetRoar(speciesId);
                  }}
                />
              </div>
            )}
          </div>

          {/* Neutral Report Action (available to everyone — routes to class teacher review) */}
          {!isMe && (
            <div className="mt-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                  <ShieldAlert className="h-3.5 w-3.5 text-slate-400" />
                  {reportDone ? 'Report sent for review' : 'Safety'}
                </span>
                {!reportDone && (
                  <button
                    type="button"
                    onClick={() => setReportOpen((v) => !v)}
                    className="px-2.5 py-1 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:text-rose-600"
                  >
                    {reportOpen ? 'Cancel' : 'Report'}
                  </button>
                )}
              </div>
              {reportOpen && !reportDone && (
                <div className="space-y-2">
                  <input
                    type="text"
                    maxLength={140}
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    placeholder="What happened?"
                    className="w-full rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleSubmitReport()}
                    className="w-full min-h-[34px] rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold disabled:opacity-50"
                  >
                    {busy ? 'Sending...' : 'Submit Report'}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Admin Quick Controls (Donate Coins + Ban / Unban) */}
          {!isMe && viewerIsAdmin && (
            <div className="mt-3 rounded-2xl border border-amber-300/60 dark:border-amber-700/60 bg-amber-50/70 dark:bg-amber-950/25 p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Admin Controls
                </span>
                {member.isAdmin && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-[10px] font-bold text-amber-800 dark:text-amber-200">
                    Admin
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={1}
                  max={10000000}
                  value={giftAmount}
                  onChange={(e) => setGiftAmount(e.target.value)}
                  className="w-28 rounded-xl bg-white dark:bg-slate-900 border border-amber-300/70 dark:border-amber-700 px-2.5 py-1.5 text-xs font-bold"
                  placeholder="Coins"
                />
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    const res = await donateCoinsToMember(member.uid, Number(giftAmount));
                    if (res.ok) playCoin();
                    setAdminStatus(res.message);
                    setBusy(false);
                  }}
                  className="flex-1 min-h-[34px] rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-extrabold inline-flex items-center justify-center gap-1 disabled:opacity-50"
                >
                  <Coins className="h-3.5 w-3.5" /> Gift Coins
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[100, 1000, 10000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      const res = await donateCoinsToMember(member.uid, preset);
                      if (res.ok) playCoin();
                      setAdminStatus(res.message);
                      setBusy(false);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 text-amber-900 dark:text-amber-200 text-[10px] font-extrabold tabular-nums disabled:opacity-50"
                  >
                    +{preset >= 1000 ? `${preset / 1000}k` : preset}
                  </button>
                ))}
              </div>
              {(!member.isAdmin || viewerIsSuperAdmin) && (
                <div className="space-y-1.5">
                  {!member.banned && (
                    <input
                      type="text"
                      maxLength={160}
                      value={banReasonInput}
                      onChange={(e) => setBanReasonInput(e.target.value)}
                      placeholder="Ban reason (optional)"
                      className="w-full rounded-xl bg-white dark:bg-slate-900 border border-rose-300/70 dark:border-rose-800 px-2.5 py-1.5 text-xs"
                    />
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      try {
                        if (member.banned) {
                          await unbanMember(member.uid);
                          setAdminStatus(`Unbanned ${member.displayName}.`);
                        } else {
                          await banMember(member.uid, banReasonInput);
                          setAdminStatus(`Banned ${member.displayName}.`);
                          setBanReasonInput('');
                        }
                      } catch (err) {
                        setAdminStatus(err instanceof Error ? err.message : 'Action failed.');
                      } finally {
                        setBusy(false);
                      }
                    }}
                    className={`w-full min-h-[34px] rounded-xl text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 disabled:opacity-50 ${
                      member.banned ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-rose-600 hover:bg-rose-500'
                    }`}
                  >
                    <Ban className="h-3.5 w-3.5" />
                    {member.banned ? 'Unban Account' : 'Ban Account'}
                  </button>
                </div>
              )}
              {adminStatus && (
                <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">{adminStatus}</p>
              )}
            </div>
          )}

          {/* Stats row */}
          <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-4 gap-2 text-center">
            <div>
              <p className="font-display text-lg font-bold tabular-nums">{memberPosts.length}</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Posts</p>
            </div>
            <div>
              <p className="font-display text-lg font-bold tabular-nums">{followersCount}</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Joiners</p>
            </div>
            <div>
              <p className="font-display text-lg font-bold tabular-nums">{followingCount}</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Joined</p>
            </div>
            <div>
              <p className="font-display text-lg font-bold tabular-nums">{totalLikes}</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Likes</p>
            </div>
          </div>

          {/* Posts Grid */}
          <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
            <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2.5">
              Recent Posts
            </h3>
            {memberPosts.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                No public posts yet.
              </p>
            ) : (
              <div className="grid grid-cols-3 gap-1.5">
                {memberPosts.slice(0, 9).map((p) => (
                  <div
                    key={p.id}
                    className={`relative aspect-square rounded-xl overflow-hidden ${
                      p.photoDataUrl || p.videoDataUrl
                        ? 'bg-slate-900'
                        : `bg-gradient-to-br ${getStoryGradient(p.bgGradient)} p-2 flex items-center justify-center`
                    }`}
                  >
                    {p.videoDataUrl ? (
                      <>
                        <video src={p.videoDataUrl} muted playsInline preload="metadata" className="h-full w-full object-cover" />
                        <span className="absolute top-1 right-1 h-5 w-5 rounded-full bg-black/60 text-white flex items-center justify-center">
                          <Play className="h-2.5 w-2.5 fill-current ml-0.5" />
                        </span>
                      </>
                    ) : p.photoDataUrl ? (
                      <img src={p.photoDataUrl} alt={p.caption || 'Post'} className="h-full w-full object-cover" />
                    ) : (
                      <p className="text-[10px] font-semibold text-white text-center line-clamp-4">
                        {p.pollQuestion || p.caption}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
    </>
  );
}
