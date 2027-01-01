import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Brain, Check, Swords, X } from 'lucide-react';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from './AuthContext';
import { generateId } from '../lib/types';
import { playCorrect, playInviteAlert, playStartGame, playTap } from '../lib/sounds';

export type LiveGameId = string;

export interface GameInviteDoc {
  id: string;
  fromUid: string;
  fromName: string;
  toUid: string;
  toName: string;
  gameId: LiveGameId;
  gameTitle: string;
  roomId: string;
  status: 'pending' | 'accepted' | 'declined' | 'cancelled';
  createdAtMs: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ActiveLiveMatch {
  gameId: LiveGameId;
  roomId: string;
  gameTitle: string;
  partnerName?: string;
  team: 'cyan' | 'red';
}

interface InviteModalState {
  open: boolean;
  presetGameId: LiveGameId;
  presetGameTitle?: string;
  presetRoomId?: string;
  presetTargetUid?: string;
  presetTargetName?: string;
}

interface GameInviteContextValue {
  incomingInvites: GameInviteDoc[];
  outgoingInvites: GameInviteDoc[];
  activeLiveMatch: ActiveLiveMatch | null;
  inviteModal: InviteModalState;
  openInviteModal: (opts?: Partial<Omit<InviteModalState, 'open'>>) => void;
  closeInviteModal: () => void;
  sendInvite: (params: {
    toUid: string;
    toName: string;
    gameId: LiveGameId;
    gameTitle?: string;
    roomId?: string;
  }) => Promise<GameInviteDoc | null>;
  acceptInvite: (inv: GameInviteDoc) => Promise<void>;
  declineInvite: (inv: GameInviteDoc) => Promise<void>;
  launchLiveMatch: (match: ActiveLiveMatch) => void;
  closeLiveMatch: () => void;
}

const GameInviteContext = createContext<GameInviteContextValue | null>(null);

export const LIVE_GAMES_META: Record<string, { title: string; subtitle: string; prefix: string }> = {
  quizarena: {
    title: 'Live Quiz Arena (20P)',
    subtitle: 'Real-time classroom trivia in Science, Math, Tech & World · Up to 20 students',
    prefix: 'quiz-mp',
  },
  racing3d: {
    title: 'Nitro Circuit 3D Racing',
    subtitle: 'Realistic 3D supercar racing on the same WebSocket server · Up to 8 friends',
    prefix: 'race',
  },
  chess: {
    title: 'Grandmaster Chess',
    subtitle: 'Play 1v1 Chess with a friend or challenge GM/IM bots!',
    prefix: 'match-chess',
  },
  petfight: {
    title: '3D Pet Fight Arena',
    subtitle: 'Battle friends in 3D with your customized Apex Pet & 3D Avatar!',
    prefix: 'petfight',
  },
};

export function getInviteGameMeta(gameId: string, customTitle?: string) {
  if (LIVE_GAMES_META[gameId]) return LIVE_GAMES_META[gameId];
  const fallbackTitle = customTitle?.trim() || gameId.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  return {
    title: fallbackTitle.slice(0, 40),
    subtitle: `Head-to-head challenge with a friend · ${fallbackTitle}`,
    prefix: 'match',
  };
}

export function GameInviteProvider({ children }: { children: React.ReactNode }) {
  const { profile } = useAuth();
  const uid = profile?.uid ?? '';

  const [incomingInvites, setIncomingInvites] = useState<GameInviteDoc[]>([]);
  const [outgoingInvites, setOutgoingInvites] = useState<GameInviteDoc[]>([]);
  const [activeLiveMatch, setActiveLiveMatch] = useState<ActiveLiveMatch | null>(null);
  const [acceptedToast, setAcceptedToast] = useState<GameInviteDoc | null>(null);
  const [inviteModal, setInviteModal] = useState<InviteModalState>({
    open: false,
    presetGameId: 'quizarena',
  });

  const seenIncomingRef = useRef<Set<string>>(new Set());
  const seenAcceptedRef = useRef<Set<string>>(new Set());

  // Listen for incoming study match invites addressed to me
  useEffect(() => {
    if (!uid) {
      setIncomingInvites([]);
      return;
    }
    const q = query(collection(db, 'gameInvites'), where('toUid', '==', uid), limit(15));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const now = Date.now();
        const rows: GameInviteDoc[] = [];
        snap.docs.forEach((d) => {
          const raw = d.data() as Partial<GameInviteDoc> & { gameId?: string };
          if (!raw.gameId) return;
          const data = raw as GameInviteDoc;
          if (data.status === 'pending' && now - (data.createdAtMs || 0) < 10 * 60_000) {
            rows.push(data);
            if (!seenIncomingRef.current.has(data.id)) {
              seenIncomingRef.current.add(data.id);
              playInviteAlert();
            }
          }
        });
        rows.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
        setIncomingInvites(rows);
      },
      () => setIncomingInvites([])
    );
    return unsub;
  }, [uid]);

  // Listen for outgoing invites so the sender sees when a classmate accepts
  useEffect(() => {
    if (!uid) {
      setOutgoingInvites([]);
      return;
    }
    const q = query(collection(db, 'gameInvites'), where('fromUid', '==', uid), limit(15));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const now = Date.now();
        const rows: GameInviteDoc[] = [];
        snap.docs.forEach((d) => {
          const raw = d.data() as Partial<GameInviteDoc> & { gameId?: string };
          if (!raw.gameId) return;
          const data = raw as GameInviteDoc;
          if (now - (data.createdAtMs || 0) < 15 * 60_000) {
            rows.push(data);
            if (data.status === 'accepted' && !seenAcceptedRef.current.has(data.id)) {
              seenAcceptedRef.current.add(data.id);
              playCorrect();
              setAcceptedToast(data);
            }
          }
        });
        rows.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
        setOutgoingInvites(rows);
      },
      () => setOutgoingInvites([])
    );
    return unsub;
  }, [uid]);

  const openInviteModal = useCallback((opts?: Partial<Omit<InviteModalState, 'open'>>) => {
    playTap();
    setInviteModal({
      open: true,
      presetGameId: opts?.presetGameId || 'quizarena',
      presetGameTitle: opts?.presetGameTitle,
      presetRoomId: opts?.presetRoomId,
      presetTargetUid: opts?.presetTargetUid,
      presetTargetName: opts?.presetTargetName,
    });
  }, []);

  const closeInviteModal = useCallback(() => {
    setInviteModal((prev) => ({ ...prev, open: false }));
  }, []);

  const sendInvite = useCallback(
    async ({
      toUid,
      toName,
      gameId,
      gameTitle,
      roomId,
    }: {
      toUid: string;
      toName: string;
      gameId: LiveGameId;
      gameTitle?: string;
      roomId?: string;
    }): Promise<GameInviteDoc | null> => {
      if (!profile || !toUid || toUid === profile.uid) return null;
      const resolvedGameId: LiveGameId = (gameId || 'quizarena').toLowerCase().replace(/[^a-z0-9_-]/g, '-').slice(0, 40) || 'quizarena';
      const meta = getInviteGameMeta(resolvedGameId, gameTitle);
      const id = generateId('inv');
      const finalRoomId =
        roomId && /^(quiz|race|match|coop)-[a-zA-Z0-9_-]+$/.test(roomId)
          ? roomId.slice(0, 48)
          : `${meta.prefix}-${Math.random().toString(36).slice(2, 8)}`.slice(0, 48);

      const docData: GameInviteDoc = {
        id,
        fromUid: profile.uid,
        fromName: (profile.displayName || 'Student').slice(0, 40),
        toUid,
        toName: (toName || 'Student').slice(0, 40),
        gameId: resolvedGameId,
        gameTitle: (gameTitle || meta.title).slice(0, 40),
        roomId: finalRoomId,
        status: 'pending',
        createdAtMs: Date.now(),
      };

      await setDoc(doc(db, 'gameInvites', id), {
        ...docData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      seenAcceptedRef.current.delete(id);
      playCorrect();
      return docData;
    },
    [profile]
  );

  const acceptInvite = useCallback(async (inv: GameInviteDoc) => {
    playStartGame();
    try {
      await updateDoc(doc(db, 'gameInvites', inv.id), {
        status: 'accepted',
        updatedAt: serverTimestamp(),
      });
    } catch {
      // join room even if status update races
    }
    const resolvedGameId: LiveGameId = inv.gameId || 'quizarena';
    setIncomingInvites((prev) => prev.filter((i) => i.id !== inv.id));
    setActiveLiveMatch({
      gameId: resolvedGameId,
      roomId: inv.roomId,
      gameTitle: inv.gameTitle || getInviteGameMeta(resolvedGameId).title,
      partnerName: inv.fromName,
      team: 'red',
    });
  }, []);

  const declineInvite = useCallback(async (inv: GameInviteDoc) => {
    playTap();
    try {
      await updateDoc(doc(db, 'gameInvites', inv.id), {
        status: 'declined',
        updatedAt: serverTimestamp(),
      });
    } catch {
      // ignore
    }
    setIncomingInvites((prev) => prev.filter((i) => i.id !== inv.id));
  }, []);

  const launchLiveMatch = useCallback((match: ActiveLiveMatch) => {
    playStartGame();
    setAcceptedToast(null);
    setInviteModal((prev) => ({ ...prev, open: false }));
    setActiveLiveMatch(match);
  }, []);

  const closeLiveMatch = useCallback(() => {
    playTap();
    setActiveLiveMatch(null);
  }, []);

  const topIncoming = incomingInvites[0] ?? null;

  return (
    <GameInviteContext.Provider
      value={{
        incomingInvites,
        outgoingInvites,
        activeLiveMatch,
        inviteModal,
        openInviteModal,
        closeInviteModal,
        sendInvite,
        acceptInvite,
        declineInvite,
        launchLiveMatch,
        closeLiveMatch,
      }}
    >
      {children}

      {/* Floating Incoming Live Match Invite Banner */}
      <AnimatePresence>
        {topIncoming && (
          <motion.div
            key={topIncoming.id}
            initial={{ y: -72, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -72, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed top-4 left-1/2 -translate-x-1/2 z-[110] w-[min(92vw,420px)] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white shadow-xl p-3.5"
          >
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 shrink-0 rounded-xl bg-blue-700 text-white flex items-center justify-center">
                {topIncoming.gameId === 'racing3d' || topIncoming.gameId === 'petfight' ? (
                  <Swords className="h-5 w-5" />
                ) : (
                  <Brain className="h-5 w-5" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold text-blue-700 dark:text-blue-300">
                  {topIncoming.gameId === 'petfight'
                    ? '3D Pet Fight Challenge · Apex Arena'
                    : topIncoming.gameId === 'racing3d'
                      ? '3D Car Race Invite · Same Server'
                      : topIncoming.gameId === 'quizarena'
                        ? 'Live Quiz Challenge · Team Match'
                        : 'Friend Game Challenge · 1v1 Match'}
                </p>
                <p className="text-sm font-bold truncate">
                  {topIncoming.fromName} invited you to {topIncoming.gameTitle}
                </p>
                <div className="mt-2.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => acceptInvite(topIncoming)}
                    className="flex-1 h-9 rounded-xl bg-blue-700 hover:bg-blue-800 text-xs font-bold text-white inline-flex items-center justify-center gap-1.5"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Accept & Join
                  </button>
                  <button
                    type="button"
                    onClick={() => declineInvite(topIncoming)}
                    className="h-9 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-1"
                  >
                    <X className="h-3.5 w-3.5" />
                    Decline
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Outgoing Invite Accepted Banner */}
      <AnimatePresence>
        {acceptedToast && !topIncoming && (
          <motion.div
            key={`acc-${acceptedToast.id}`}
            initial={{ y: -72, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -72, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed top-4 left-1/2 -translate-x-1/2 z-[110] w-[min(92vw,420px)] rounded-2xl bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 text-slate-900 dark:text-white shadow-xl p-3.5 flex items-center gap-3"
          >
            <div className="h-10 w-10 shrink-0 rounded-xl bg-emerald-700 text-white flex items-center justify-center">
              <Swords className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300 truncate">
                {acceptedToast.toName} accepted
              </p>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                {acceptedToast.gameTitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                launchLiveMatch({
                  gameId: acceptedToast.gameId || 'quizarena',
                  roomId: acceptedToast.roomId,
                  gameTitle: acceptedToast.gameTitle,
                  partnerName: acceptedToast.toName,
                  team: 'cyan',
                })
              }
              className="h-9 px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shrink-0"
            >
              Join Match
            </button>
            <button
              type="button"
              aria-label="Dismiss"
              onClick={() => setAcceptedToast(null)}
              className="h-8 w-8 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center shrink-0"
            >
              <X className="h-4 w-4 text-slate-500" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </GameInviteContext.Provider>
  );
}

export function useGameInvites(): GameInviteContextValue {
  const ctx = useContext(GameInviteContext);
  if (!ctx) {
    throw new Error('useGameInvites must be used inside GameInviteProvider');
  }
  return ctx;
}
