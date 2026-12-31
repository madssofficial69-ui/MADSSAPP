import React, { useMemo, useState } from 'react';
import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { Plus, Sparkles, Trash2, X } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { AvatarBadge } from './AvatarBadge';
import { playSend, playTap } from '../lib/sounds';
import { scanAndReportText } from '../lib/moderation';
import { QUICK_EMOJIS, STORY_TTL_MS, type ClassMember, type MoodNote, type UserProfile } from '../lib/types';

interface MoodStripProps {
  profile: UserProfile | null;
  moodNotes: MoodNote[];
  members: ClassMember[];
  onOpenMemberProfile?: (member: ClassMember) => void;
}

const VIBE_TAGS = ['Locked In', 'Chilling', 'Gaming', 'Vibing', 'Busy', 'Study Mode', 'Hyped', 'Sleepy'];

export function MoodStrip({
  profile,
  moodNotes,
  members,
  onOpenMemberProfile,
}: MoodStripProps) {
  const uid = profile?.uid ?? '';
  const classId = profile?.classId ?? '';
  const [composerOpen, setComposerOpen] = useState(false);

  const myMood = useMemo(
    () => moodNotes.find((n) => n.uid === uid) ?? null,
    [moodNotes, uid]
  );

  const [emoji, setEmoji] = useState(myMood?.emoji || '🔥');
  const [noteText, setNoteText] = useState(myMood?.note || '');
  const [vibeTag, setVibeTag] = useState(myMood?.vibeTag || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const otherMoods = useMemo(
    () =>
      moodNotes
        .filter((n) => n.uid !== uid)
        .sort((a, b) => (b.updatedAt?.toMillis() ?? 0) - (a.updatedAt?.toMillis() ?? 0)),
    [moodNotes, uid]
  );

  const openEditor = () => {
    playTap();
    setEmoji(myMood?.emoji || '🔥');
    setNoteText(myMood?.note || '');
    setVibeTag(myMood?.vibeTag || '');
    setError(null);
    setComposerOpen(true);
  };

  const handleSaveMood = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !classId) return;
    const clean = noteText.trim().slice(0, 60);
    if (!clean) {
      setError('Drop a short Mood note (1-60 chars).');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload: MoodNote = {
        id: profile.uid,
        uid: profile.uid,
        classId,
        displayName: profile.displayName,
        avatarId: profile.avatarId,
        photoUrl: profile.photoUrl ?? '',
        emoji: emoji || '✨',
        note: clean,
        vibeTag: vibeTag.trim().slice(0, 20),
        expiresAtMs: Date.now() + STORY_TTL_MS,
      };
      await setDoc(doc(db, 'classes', classId, 'moodNotes', profile.uid), {
        ...payload,
        createdAt: myMood?.createdAt ?? serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      scanAndReportText({
        text: clean,
        userUid: profile.uid,
        userName: profile.displayName,
        surface: 'mood-note',
      });
      playSend();
      setComposerOpen(false);
    } catch (err) {
      const info = handleFirestoreError(err, OperationType.WRITE, `classes/${classId}/moodNotes/${profile.uid}`);
      setError(info.error);
    } finally {
      setSaving(false);
    }
  };

  const handleClearMood = async () => {
    if (!profile || !classId || !myMood) return;
    setSaving(true);
    try {
      await deleteDoc(doc(db, 'classes', classId, 'moodNotes', profile.uid));
      playTap();
      setNoteText('');
      setComposerOpen(false);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `classes/${classId}/moodNotes/${profile.uid}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="rounded-3xl bg-white dark:bg-[#0d1424] border border-slate-200/80 dark:border-slate-800 px-3.5 py-3 shadow-xs">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-600 dark:text-cyan-300 inline-flex items-center gap-1">
            <Sparkles className="h-3 w-3" /> Mood · 24h Notes
          </span>
          <button
            type="button"
            onClick={openEditor}
            className="text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:text-cyan-500"
          >
            {myMood ? 'Edit My Mood' : '+ Share Mood'}
          </button>
        </div>

        <div className="flex items-start gap-3.5 overflow-x-auto pb-1 pt-2">
          {/* Your Mood Bubble */}
          <button
            type="button"
            onClick={openEditor}
            className="flex flex-col items-center shrink-0 w-[82px] group text-center"
          >
            <div className="relative">
              <div className="mb-1.5 min-h-[34px] max-w-[82px] rounded-2xl bg-slate-950 text-white border border-cyan-400/60 px-2 py-1 text-[10px] font-bold leading-tight shadow-md line-clamp-2 flex items-center justify-center">
                {myMood ? `${myMood.emoji} ${myMood.note}` : 'Drop a mood…'}
              </div>
              <div className="relative inline-block">
                <AvatarBadge
                  name={profile?.displayName ?? 'You'}
                  avatarId={profile?.avatarId}
                  photoUrl={profile?.photoUrl}
                  size="md"
                />
                <span className="absolute -bottom-0.5 -right-0.5 h-5 w-5 rounded-full bg-cyan-500 text-slate-950 ring-2 ring-white dark:ring-slate-900 flex items-center justify-center shadow">
                  <Plus className="h-3 w-3 stroke-[3]" />
                </span>
              </div>
            </div>
            <span className="mt-1 text-[10px] font-bold text-slate-600 dark:text-slate-300 truncate max-w-full">
              {myMood?.vibeTag || 'Your Mood'}
            </span>
          </button>

          {/* Classmates' Live Mood Bubbles */}
          {otherMoods.map((m) => {
            const member = members.find((mb) => mb.uid === m.uid);
            return (
              <button
                key={m.uid}
                type="button"
                onClick={() => {
                  if (member && onOpenMemberProfile) onOpenMemberProfile(member);
                }}
                className="flex flex-col items-center shrink-0 w-[82px] group text-center"
              >
                <div className="mb-1.5 min-h-[34px] max-w-[82px] rounded-2xl bg-indigo-50 dark:bg-slate-900 border border-indigo-200 dark:border-cyan-500/40 px-2 py-1 text-[10px] font-bold text-slate-800 dark:text-slate-100 leading-tight shadow-xs line-clamp-2 flex items-center justify-center">
                  {m.emoji} {m.note}
                </div>
                <AvatarBadge
                  name={m.displayName}
                  avatarId={m.avatarId}
                  photoUrl={m.photoUrl}
                  size="md"
                  ringMode="accent"
                />
                <span className="mt-1 text-[10px] font-semibold text-slate-600 dark:text-slate-300 truncate max-w-full">
                  {m.displayName.split(' ')[0]}
                </span>
                {m.vibeTag && (
                  <span className="text-[9px] font-bold text-cyan-600 dark:text-cyan-400 truncate max-w-full">
                    {m.vibeTag}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {composerOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setComposerOpen(false)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => void handleSaveMood(e)}
            className="w-full max-w-sm rounded-3xl madss-obsidian-board p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-extrabold text-white">Share a Mood</h3>
                <p className="text-[11px] text-slate-300">Floating bubble note visible for 24 hours.</p>
              </div>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="h-8 w-8 rounded-xl bg-slate-800 text-white flex items-center justify-center"
                aria-label="Close Mood editor"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {QUICK_EMOJIS.slice(0, 12).map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setEmoji(em)}
                  className={`h-9 w-9 shrink-0 rounded-xl text-base flex items-center justify-center border ${
                    emoji === em
                      ? 'bg-cyan-500/25 border-cyan-400'
                      : 'bg-slate-900 border-slate-700'
                  }`}
                >
                  {em}
                </button>
              ))}
            </div>

            <div>
              <input
                type="text"
                maxLength={60}
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="What's on your mind right now? (max 60)"
                className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 outline-none"
              />
              <p className="mt-1 text-right text-[10px] font-mono text-slate-400">{noteText.length}/60</p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {VIBE_TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setVibeTag(vibeTag === tag ? '' : tag)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border ${
                    vibeTag === tag
                      ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                      : 'bg-slate-900 text-slate-300 border-slate-700'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>

            {error && <p className="text-xs font-semibold text-rose-400">{error}</p>}

            <div className="flex items-center gap-2">
              {myMood && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleClearMood()}
                  className="h-10 px-3.5 rounded-xl bg-rose-600/80 hover:bg-rose-500 text-white text-xs font-bold inline-flex items-center gap-1"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Clear
                </button>
              )}
              <button
                type="submit"
                disabled={saving}
                className="flex-1 h-10 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-extrabold disabled:opacity-50"
              >
                {saving ? 'Posting Mood…' : 'Share Mood (24h)'}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
