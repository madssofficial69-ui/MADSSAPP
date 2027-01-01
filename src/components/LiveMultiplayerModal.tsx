import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Brain, CarFront, Check, Play, Search, Send, Users, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  getInviteGameMeta,
  useGameInvites,
  type GameInviteDoc,
  type LiveGameId,
} from '../contexts/GameInviteContext';
import { formatRoleLabel, getSectionOption, isMemberOnline, type ClassMember } from '../lib/types';
import { AvatarBadge } from './AvatarBadge';

interface LiveMultiplayerModalProps {
  members: ClassMember[];
  onClose: () => void;
}

export function LiveMultiplayerModal({ members, onClose }: LiveMultiplayerModalProps) {
  const { profile } = useAuth();
  const { inviteModal, sendInvite, launchLiveMatch, outgoingInvites } = useGameInvites();

  const [selectedGameId, setSelectedGameId] = useState<LiveGameId>(
    inviteModal.presetGameId || 'quizarena'
  );
  const [search, setSearch] = useState('');
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [sentInvite, setSentInvite] = useState<GameInviteDoc | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSelectedGameId(inviteModal.presetGameId || 'quizarena');
  }, [inviteModal.presetGameId]);

  const isCustomGame =
    Boolean(inviteModal.presetGameId) &&
    inviteModal.presetGameId !== 'racing3d' &&
    inviteModal.presetGameId !== 'quizarena';
  const customGameTitle = isCustomGame ? inviteModal.presetGameTitle : undefined;

  const meta = getInviteGameMeta(
    selectedGameId,
    selectedGameId === inviteModal.presetGameId ? inviteModal.presetGameTitle : undefined
  );

  const candidates = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members
      .filter((m) => m.uid !== profile?.uid)
      .filter(
        (m) =>
          !q ||
          m.displayName.toLowerCase().includes(q) ||
          m.uid.toLowerCase().includes(q) ||
          (m.section || '').toLowerCase().includes(q)
      )
      .sort((a, b) => Number(isMemberOnline(b)) - Number(isMemberOnline(a)));
  }, [members, profile?.uid, search]);

  const handleSend = async (targetUid: string, targetName: string) => {
    setBusyUid(targetUid);
    setError(null);
    try {
      const inv = await sendInvite({
        toUid: targetUid,
        toName: targetName,
        gameId: selectedGameId,
        gameTitle: selectedGameId === inviteModal.presetGameId ? inviteModal.presetGameTitle : undefined,
        roomId: inviteModal.presetRoomId,
      });
      if (inv) setSentInvite(inv);
    } catch {
      setError('Could not send invite right now. Check your connection and try again.');
    } finally {
      setBusyUid(null);
    }
  };

  const liveAcceptedMatch = sentInvite
    ? outgoingInvites.find((i) => i.id === sentInvite.id)
    : null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      onClick={onClose}
      className="fixed inset-0 z-[105] bg-slate-950/65 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-blue-700 text-white flex items-center justify-center">
              <Users className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Invite Friends to Live Match
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Challenge a friend in any game, 3D Racing, or Quiz Arena
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close invite dialog"
            className="h-9 w-9 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          {!inviteModal.presetRoomId && (
            <div className={`grid gap-2 ${isCustomGame ? 'grid-cols-3' : 'grid-cols-2'}`}>
              {isCustomGame && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedGameId(inviteModal.presetGameId);
                    setSentInvite(null);
                  }}
                  className={`rounded-xl px-3 py-2.5 border text-left flex items-center gap-2 transition-colors ${
                    selectedGameId === inviteModal.presetGameId
                      ? 'bg-emerald-600 text-white border-emerald-500'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <Users className="h-4 w-4 shrink-0" />
                  <span className="text-xs font-bold truncate">
                    {customGameTitle || inviteModal.presetGameId}
                  </span>
                </button>
              )}
              {(['racing3d', 'quizarena'] as LiveGameId[]).map((gid) => {
                const active = selectedGameId === gid;
                const Icon = gid === 'racing3d' ? CarFront : Brain;
                return (
                  <button
                    key={gid}
                    type="button"
                    onClick={() => {
                      setSelectedGameId(gid);
                      setSentInvite(null);
                    }}
                    className={`rounded-xl px-3 py-2.5 border text-left flex items-center gap-2 transition-colors ${
                      active
                        ? 'bg-blue-700 text-white border-blue-600'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="text-xs font-bold truncate">
                      {gid === 'racing3d' ? '3D Car Racing' : 'Quiz Arena'}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="rounded-xl p-3.5 border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-slate-800 flex items-start gap-3">
            <div className="h-9 w-9 rounded-lg bg-blue-700 text-white flex items-center justify-center shrink-0">
              {selectedGameId === 'racing3d' ? (
                <CarFront className="h-5 w-5" />
              ) : (
                <Brain className="h-5 w-5" />
              )}
            </div>
            <div>
              <p className="font-bold text-sm text-slate-900 dark:text-white">{meta.title}</p>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300 leading-snug">
                {meta.subtitle}
              </p>
            </div>
          </div>

          {inviteModal.presetTargetUid && inviteModal.presetTargetName && (
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-blue-700 dark:text-blue-300">
                  Direct Challenge Ready
                </p>
                <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {inviteModal.presetTargetName}
                </p>
              </div>
              <button
                type="button"
                disabled={busyUid === inviteModal.presetTargetUid}
                onClick={() =>
                  handleSend(inviteModal.presetTargetUid!, inviteModal.presetTargetName!)
                }
                className="h-9 px-4 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5" />
                {busyUid === inviteModal.presetTargetUid ? 'Sending...' : 'Invite'}
              </button>
            </div>
          )}

          {sentInvite && (
            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-700 p-3.5 space-y-2.5">
              <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 text-xs font-bold">
                <Check className="h-4 w-4" />
                {liveAcceptedMatch?.status === 'accepted'
                  ? `${sentInvite.toName} accepted. Join the room now.`
                  : `Invite sent to ${sentInvite.toName}. Waiting for response...`}
              </div>
              <button
                type="button"
                onClick={() =>
                  launchLiveMatch({
                    gameId: sentInvite.gameId,
                    roomId: sentInvite.roomId,
                    gameTitle: sentInvite.gameTitle,
                    partnerName: sentInvite.toName,
                    team: 'cyan',
                  })
                }
                className="w-full h-10 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
              >
                <Play className="h-3.5 w-3.5" />
                Enter {sentInvite.gameTitle}
              </button>
            </div>
          )}

          {error && (
            <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">{error}</p>
          )}

          <div className="space-y-2">
            <div className="relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search classmates by name or section..."
                className="w-full h-10 pl-9 pr-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:border-blue-600"
              />
            </div>

            <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
              {candidates.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
                  No matching classmates found.
                </p>
              ) : (
                candidates.map((m) => {
                  const online = isMemberOnline(m);
                  const sent = sentInvite?.toUid === m.uid;
                  const sec = m.section ? getSectionOption(m.section) : null;
                  return (
                    <div
                      key={m.uid}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 px-3 py-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <AvatarBadge
                          avatarId={m.avatarId}
                          photoUrl={m.photoUrl}
                          name={m.displayName}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            {m.displayName}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {online ? 'Online' : 'Offline'} · {formatRoleLabel(m.role)}
                            {sec ? ` · ${sec.label}` : ''}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={busyUid === m.uid || sent}
                        onClick={() => handleSend(m.uid, m.displayName)}
                        className={`h-8 px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1 shrink-0 transition-colors ${
                          sent
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-blue-700 hover:bg-blue-800 text-white disabled:opacity-60'
                        }`}
                      >
                        {sent ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            Sent
                          </>
                        ) : (
                          <>
                            <Send className="h-3 w-3" />
                            {busyUid === m.uid ? '...' : 'Invite'}
                          </>
                        )}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
