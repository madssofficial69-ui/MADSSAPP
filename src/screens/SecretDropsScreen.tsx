import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { Eye, EyeOff, Flame, KeyRound, Lock, Send, ShieldAlert, Trash2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  decryptSecretDrop,
  encryptSecretDrop,
  type SecretDrop,
} from '../lib/invisibleInk';
import { playBurn, playTap, playVaultLock, playVaultUnlock } from '../lib/sounds';
import type { ClassMember } from '../lib/types';

interface SecretDropsScreenProps {
  members: ClassMember[];
}

export function SecretDropsScreen({ members }: SecretDropsScreenProps) {
  const { profile, classroom } = useAuth();
  const uid = profile?.uid ?? '';
  const classId = classroom?.classId ?? profile?.classId ?? 'madss-school';

  const [incoming, setIncoming] = useState<SecretDrop[]>([]);
  const [outgoing, setOutgoing] = useState<SecretDrop[]>([]);
  const [tab, setTab] = useState<'inbox' | 'sent' | 'send'>('inbox');

  // Composer
  const [recipientId, setRecipientId] = useState('');
  const [message, setMessage] = useState('');
  const [passcode, setPasscode] = useState('');
  const [hint, setHint] = useState('');
  const [burnSeconds, setBurnSeconds] = useState(8);
  const [sending, setSending] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  // Viewer
  const [activeDrop, setActiveDrop] = useState<SecretDrop | null>(null);
  const [codeAttempt, setCodeAttempt] = useState('');
  const [decryptedText, setDecryptedText] = useState<string | null>(null);
  const [holding, setHolding] = useState(false);
  const [burnCountdown, setBurnCountdown] = useState<number | null>(null);
  const [burningAnim, setBurningAnim] = useState(false);
  const [viewerErr, setViewerErr] = useState('');
  const burnTimerRef = useRef<number | null>(null);

  const otherMembers = useMemo(
    () => members.filter((m) => m.uid !== uid),
    [members, uid]
  );

  useEffect(() => {
    if (!uid || !classId) return;
    const colRef = collection(db, 'classes', classId, 'secretDrops');
    const qIn = query(colRef, where('recipientId', '==', uid), limit(30));
    const qOut = query(colRef, where('senderId', '==', uid), limit(30));

    const u1 = onSnapshot(
      qIn,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<SecretDrop, 'id'>) }))
          .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setIncoming(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `classes/${classId}/secretDrops`)
    );
    const u2 = onSnapshot(
      qOut,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<SecretDrop, 'id'>) }))
          .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setOutgoing(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `classes/${classId}/secretDrops`)
    );
    return () => {
      u1();
      u2();
    };
  }, [uid, classId]);

  useEffect(() => {
    return () => {
      if (burnTimerRef.current) window.clearInterval(burnTimerRef.current);
    };
  }, []);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !recipientId || !message.trim()) return;
    const target = otherMembers.find((m) => m.uid === recipientId);
    if (!target) return;

    setSending(true);
    setStatusMsg('');
    try {
      const enc = await encryptSecretDrop({
        text: message.trim().slice(0, 800),
        classId,
        senderId: profile.uid,
        recipientId: target.uid,
        passcode,
      });
      const id = `drop_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      await setDoc(doc(db, 'classes', classId, 'secretDrops', id), {
        id,
        classId,
        senderId: profile.uid,
        senderName: profile.displayName.slice(0, 40),
        recipientId: target.uid,
        recipientName: target.displayName.slice(0, 40),
        ciphertext: enc.ciphertext,
        iv: enc.iv,
        salt: enc.salt,
        requiresPasscode: enc.requiresPasscode,
        hint: hint.trim().slice(0, 80),
        burnSeconds,
        burned: false,
        expiresAtMs: Date.now() + 24 * 60 * 60 * 1000,
        createdAt: serverTimestamp(),
      });
      playVaultLock();
      setMessage('');
      setPasscode('');
      setHint('');
      setStatusMsg(`Secret drop sealed & sent to ${target.displayName}!`);
      setTab('sent');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Could not send secret drop.');
    } finally {
      setSending(false);
    }
  };

  const burnDropNow = async (drop: SecretDrop) => {
    if (burnTimerRef.current) {
      window.clearInterval(burnTimerRef.current);
      burnTimerRef.current = null;
    }
    setBurningAnim(true);
    playBurn();
    try {
      await updateDoc(doc(db, 'classes', classId, 'secretDrops', drop.id), {
        burned: true,
        ciphertext: '',
        iv: '',
      });
    } catch {
      // ignore if already deleted/burned
    }
    window.setTimeout(() => {
      setActiveDrop(null);
      setDecryptedText(null);
      setHolding(false);
      setBurnCountdown(null);
      setBurningAnim(false);
      setCodeAttempt('');
      setViewerErr('');
    }, 620);
  };

  const handleOpenDrop = (drop: SecretDrop) => {
    playTap();
    setActiveDrop(drop);
    setDecryptedText(null);
    setHolding(false);
    setBurnCountdown(null);
    setCodeAttempt('');
    setViewerErr('');
  };

  const handleUnlock = async () => {
    if (!activeDrop) return;
    setViewerErr('');
    try {
      const plain = await decryptSecretDrop(activeDrop, codeAttempt);
      playVaultUnlock();
      setDecryptedText(plain);
      setBurnCountdown(activeDrop.burnSeconds);
      if (burnTimerRef.current) window.clearInterval(burnTimerRef.current);
      burnTimerRef.current = window.setInterval(() => {
        setBurnCountdown((prev) => {
          if (prev === null || prev <= 1) {
            void burnDropNow(activeDrop);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } catch {
      setViewerErr('Wrong secret passphrase — check the hint and try again.');
    }
  };

  const handleDeleteSent = async (dropId: string) => {
    playBurn();
    await deleteDoc(doc(db, 'classes', classId, 'secretDrops', dropId)).catch(() => {});
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5 pb-10">
      <div className="rounded-3xl bg-gradient-to-br from-slate-950 via-rose-950 to-orange-950 text-white p-6 shadow-md border border-white/10">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
              <Flame className="h-3.5 w-3.5" /> PRO MAX · Burn-After-Read
            </p>
            <h1 className="font-display text-2xl font-extrabold mt-1">Invisible Ink Drops</h1>
            <p className="text-xs text-rose-100/85 mt-1 max-w-lg">
              Send AES-256 encrypted secrets that stay hidden until held down — then dissolve and wipe themselves forever from the cloud.
            </p>
          </div>
          <div className="h-12 w-12 rounded-2xl bg-white/10 flex items-center justify-center shrink-0">
            <ShieldAlert className="h-6 w-6 text-amber-300" />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5 p-1 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
        {(
          [
            { id: 'inbox', label: `Inbox (${incoming.filter((d) => !d.burned).length})` },
            { id: 'send', label: 'Send Secret' },
            { id: 'sent', label: `Sent (${outgoing.length})` },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              playTap();
              setTab(t.id);
            }}
            className={`flex-1 min-h-[40px] rounded-xl text-xs font-bold transition ${
              tab === t.id
                ? 'bg-gradient-to-r from-rose-600 to-orange-500 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {statusMsg && (
        <div className="rounded-2xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 px-4 py-2.5 text-xs font-semibold text-teal-800 dark:text-teal-200">
          {statusMsg}
        </div>
      )}

      {tab === 'inbox' && (
        <div className="space-y-3">
          {incoming.length === 0 ? (
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 p-10 text-center text-xs text-slate-500">
              No secret drops yet. Ask a friend to send you an Invisible Ink Drop!
            </div>
          ) : (
            incoming.map((d) => (
              <div
                key={d.id}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold flex items-center gap-1.5">
                    {d.burned ? <Flame className="h-4 w-4 text-slate-400" /> : <Lock className="h-4 w-4 text-rose-500" />}
                    From {d.senderName}
                    {d.requiresPasscode && !d.burned && (
                      <span className="px-1.5 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 text-[10px] font-bold">
                        Passcode
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-slate-500 truncate mt-0.5">
                    {d.burned
                      ? 'Burned & wiped forever'
                      : `Auto-burns in ${d.burnSeconds}s${d.hint ? ` · Hint: ${d.hint}` : ''}`}
                  </p>
                </div>
                {d.burned ? (
                  <button
                    type="button"
                    onClick={() => handleDeleteSent(d.id)}
                    className="h-9 w-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-rose-500 flex items-center justify-center"
                    aria-label="Remove burned drop"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleOpenDrop(d)}
                    className="min-h-[38px] px-4 rounded-xl bg-gradient-to-r from-rose-600 to-orange-500 text-white text-xs font-bold"
                  >
                    Reveal
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'send' && (
        <form
          onSubmit={handleSend}
          className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-4"
        >
          <div>
            <label className="block text-xs font-bold mb-1.5">Recipient</label>
            <select
              required
              value={recipientId}
              onChange={(e) => setRecipientId(e.target.value)}
              className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 text-sm"
            >
              <option value="">Choose a member…</option>
              {otherMembers.map((m) => (
                <option key={m.uid} value={m.uid}>
                  {m.displayName} ({m.role})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold mb-1.5">Secret Message (Encrypted Client-Side)</label>
            <textarea
              required
              rows={4}
              maxLength={800}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write something only they should see once…"
              className="w-full rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 p-3 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1.5 flex items-center gap-1">
                <KeyRound className="h-3.5 w-3.5 text-amber-500" /> Optional Secret Passcode
              </label>
              <input
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Shared word or code"
                className="w-full min-h-[42px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1.5">Hint (shown before opening)</label>
              <input
                type="text"
                maxLength={80}
                value={hint}
                onChange={(e) => setHint(e.target.value)}
                placeholder="e.g. Our favorite hangout spot"
                className="w-full min-h-[42px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold mb-1.5">
              Self-Destruct Timer: <span className="text-rose-500">{burnSeconds}s</span> after unlock
            </label>
            <input
              type="range"
              min={3}
              max={30}
              value={burnSeconds}
              onChange={(e) => setBurnSeconds(Number(e.target.value))}
              className="w-full accent-rose-500"
            />
          </div>
          <button
            type="submit"
            disabled={sending || !recipientId || !message.trim()}
            className="w-full min-h-[46px] rounded-2xl bg-gradient-to-r from-rose-600 to-orange-500 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            {sending ? 'Encrypting & Sending…' : 'Seal & Send Invisible Drop'}
          </button>
        </form>
      )}

      {tab === 'sent' && (
        <div className="space-y-3">
          {outgoing.length === 0 ? (
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 p-10 text-center text-xs text-slate-500">
              You haven&apos;t sent any Invisible Ink Drops yet.
            </div>
          ) : (
            outgoing.map((d) => (
              <div
                key={d.id}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-bold">To {d.recipientName}</p>
                  <p className="text-xs text-slate-500">
                    {d.burned ? '🔥 Opened & destroyed forever' : `⏳ Sealed · ${d.burnSeconds}s burn timer`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteSent(d.id)}
                  className="min-h-[34px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                >
                  {d.burned ? 'Clear' : 'Recall & Burn'}
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* Fullscreen Invisible Ink Hold-to-Reveal Modal */}
      {activeDrop && (
        <div className="fixed inset-0 z-[80] bg-slate-950/94 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className={`max-w-md w-full rounded-3xl bg-slate-900 border border-rose-500/40 text-white p-6 space-y-5 shadow-2xl transition-all duration-500 ${
              burningAnim ? 'scale-75 opacity-0 blur-lg rotate-3' : 'scale-100 opacity-100'
            }`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-rose-400">
                  From {activeDrop.senderName}
                </p>
                <h2 className="font-display text-lg font-extrabold">
                  {decryptedText ? 'Hold to Read Secret' : 'Unlock Secret Drop'}
                </h2>
              </div>
              {burnCountdown !== null && (
                <span className="h-10 w-10 rounded-full bg-rose-600 flex items-center justify-center font-mono text-sm font-black animate-pulse">
                  {burnCountdown}s
                </span>
              )}
            </div>

            {!decryptedText ? (
              <div className="space-y-3">
                {activeDrop.hint && (
                  <p className="rounded-xl bg-white/5 border border-white/10 p-3 text-xs text-amber-200">
                    Hint: {activeDrop.hint}
                  </p>
                )}
                {activeDrop.requiresPasscode && (
                  <input
                    type="password"
                    value={codeAttempt}
                    onChange={(e) => setCodeAttempt(e.target.value)}
                    placeholder="Enter secret passphrase"
                    className="w-full min-h-[44px] rounded-xl bg-slate-950 border border-white/15 px-3 text-sm text-white"
                  />
                )}
                {viewerErr && <p className="text-xs text-rose-400">{viewerErr}</p>}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveDrop(null)}
                    className="flex-1 min-h-[44px] rounded-xl bg-white/10 text-xs font-bold"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={handleUnlock}
                    className="flex-1 min-h-[44px] rounded-xl bg-gradient-to-r from-rose-600 to-orange-500 text-xs font-extrabold"
                  >
                    Decrypt &amp; Start Timer
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div
                  onPointerDown={() => setHolding(true)}
                  onPointerUp={() => setHolding(false)}
                  onPointerLeave={() => setHolding(false)}
                  onPointerCancel={() => setHolding(false)}
                  className="select-none rounded-2xl bg-slate-950 border border-white/15 p-5 min-h-[120px] flex items-center justify-center text-center cursor-pointer relative overflow-hidden"
                >
                  <p
                    className={`text-sm leading-relaxed transition-all duration-150 ${
                      holding ? 'blur-0 opacity-100 scale-100' : 'blur-md opacity-30 scale-95'
                    }`}
                  >
                    {decryptedText}
                  </p>
                  {!holding && (
                    <span className="absolute inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold">
                      <Eye className="h-3.5 w-3.5" /> Hold to Reveal
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-center text-slate-400 flex items-center justify-center gap-1">
                  <EyeOff className="h-3.5 w-3.5" /> Screenshot-resistant view · self-destructs automatically
                </p>
                <button
                  type="button"
                  onClick={() => void burnDropNow(activeDrop)}
                  className="w-full min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
                >
                  <Flame className="h-4 w-4" /> Burn Now Forever
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
