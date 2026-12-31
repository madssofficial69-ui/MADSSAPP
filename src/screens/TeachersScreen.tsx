import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Megaphone,
  MessageCircle,
  Send,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { AvatarBadge } from '../components/AvatarBadge';
import { playSend, playTap } from '../lib/sounds';
import { canModerate } from '../lib/rewards';
import {
  formatRelativeDate,
  generateId,
  isMemberOnline,
  type Announcement,
  type ClassMember,
} from '../lib/types';

interface TeachersScreenProps {
  members: ClassMember[];
  announcements: Announcement[];
  onStartDmWith: (uid: string) => void;
  onSendDirectMessage: (
    targetUid: string,
    text: string,
    snippetTitle?: string,
    snippetBody?: string
  ) => Promise<string | null>;
}

export function TeachersScreen({
  members,
  announcements,
  onStartDmWith,
  onSendDirectMessage,
}: TeachersScreenProps) {
  const { profile } = useAuth();
  const isTeacher = canModerate(profile);
  const uid = profile?.uid ?? '';
  const classId = profile?.classId ?? '';

  const teachers = useMemo(
    () => members.filter((m) => m.role === 'teacher'),
    [members]
  );

  // Quick Ask a Teacher DM form
  const [selectedTeacherUid, setSelectedTeacherUid] = useState<string>('');
  const [questionDraft, setQuestionDraft] = useState('');
  const [sendingQ, setSendingQ] = useState(false);
  const [qNotice, setQNotice] = useState<string | null>(null);
  const [copiedUid, setCopiedUid] = useState<string | null>(null);

  // Teacher-only announcement composer
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [postingAnn, setPostingAnn] = useState(false);
  const [annNotice, setAnnNotice] = useState<string | null>(null);
  const [annError, setAnnError] = useState<string | null>(null);

  const otherTeachers = teachers.filter((t) => t.uid !== uid);
  const activeTargetUid =
    selectedTeacherUid && otherTeachers.some((t) => t.uid === selectedTeacherUid)
      ? selectedTeacherUid
      : otherTeachers[0]?.uid ?? '';

  const handleAskTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTargetUid || !questionDraft.trim() || sendingQ) return;
    setSendingQ(true);
    setQNotice(null);
    try {
      const chatId = await onSendDirectMessage(
        activeTargetUid,
        questionDraft.trim(),
        'Question for Teacher',
        questionDraft.trim().slice(0, 90)
      );
      if (chatId) {
        playSend();
        setQuestionDraft('');
        setQNotice('Sent! Opening your teacher chat…');
        window.setTimeout(() => onStartDmWith(activeTargetUid), 500);
      }
    } finally {
      setSendingQ(false);
    }
  };

  const handlePostAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isTeacher || !profile || !classId) return;
    const t = annTitle.trim().slice(0, 100);
    const b = annBody.trim().slice(0, 1000);
    if (!t || !b) {
      setAnnError('Enter both a title and message.');
      return;
    }
    setPostingAnn(true);
    setAnnError(null);
    setAnnNotice(null);
    const id = generateId('ann');
    try {
      await setDoc(doc(db, 'classes', classId, 'announcements', id), {
        id,
        classId,
        title: t,
        body: b,
        authorId: profile.uid,
        authorName: profile.displayName,
        pinned: false,
        createdAt: serverTimestamp(),
      });
      playSend();
      setAnnTitle('');
      setAnnBody('');
      setAnnNotice('Announcement posted to the whole school!');
      window.setTimeout(() => setAnnNotice(null), 2600);
    } catch (err) {
      const info = handleFirestoreError(
        err,
        OperationType.CREATE,
        `classes/${classId}/announcements/${id}`
      );
      setAnnError(info.error);
    } finally {
      setPostingAnn(false);
    }
  };

  const copyId = (id: string) => {
    navigator.clipboard?.writeText(id).catch(() => {});
    playTap();
    setCopiedUid(id);
    window.setTimeout(() => setCopiedUid(null), 1600);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-amber-500" />
            Teachers
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Reach out to your teachers directly and view official school updates
          </p>
        </div>
        <div className="flex items-center gap-2">
          {teachers.some((t) => t.uid === uid || isMemberOnline(t)) && (
            <span className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1.5 tabular-nums">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              {teachers.filter((t) => t.uid === uid || isMemberOnline(t)).length} online
            </span>
          )}
          <span className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 px-3 py-1.5 text-xs font-semibold text-amber-800 dark:text-amber-200 tabular-nums">
            {teachers.length} {teachers.length === 1 ? 'Teacher' : 'Teachers'}
          </span>
        </div>
      </div>

      {/* Teacher-only quick announcement composer */}
      {isTeacher && (
        <form
          onSubmit={handlePostAnnouncement}
          className="rounded-3xl bg-white dark:bg-slate-900 border border-amber-200/80 dark:border-amber-800/60 p-5 space-y-3"
        >
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <Megaphone className="h-4 w-4 text-amber-500" />
            Post Official Announcement
          </div>
          <input
            type="text"
            maxLength={100}
            value={annTitle}
            onChange={(e) => setAnnTitle(e.target.value)}
            placeholder="Announcement title…"
            className="w-full min-h-[42px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3.5 text-sm"
          />
          <textarea
            rows={2}
            maxLength={1000}
            value={annBody}
            onChange={(e) => setAnnBody(e.target.value)}
            placeholder="Write an update for students…"
            className="w-full rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 p-3 text-sm"
          />
          {annError && <p className="text-xs text-rose-600 dark:text-rose-400">{annError}</p>}
          {annNotice && <p className="text-xs font-semibold text-teal-600 dark:text-teal-400">{annNotice}</p>}
          <button
            type="submit"
            disabled={postingAnn}
            className="min-h-[42px] px-5 rounded-xl madss-gradient text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
          >
            <Send className="h-3.5 w-3.5" />
            {postingAnn ? 'Posting…' : 'Publish Update'}
          </button>
        </form>
      )}

      {/* Teacher Directory */}
      <section className="space-y-3">
        <h2 className="font-display text-base font-bold">School Faculty</h2>
        {teachers.length === 0 ? (
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 p-8 text-center space-y-2">
            <UserCheck className="mx-auto h-9 w-9 text-slate-300 dark:text-slate-600" />
            <p className="text-sm font-semibold">No teachers assigned yet</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
              Educators assigned to your school appear here automatically for direct messages and announcements.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {teachers.map((t) => {
              const isMe = t.uid === uid;
              return (
                <div
                  key={t.uid}
                  className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 flex flex-col gap-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <AvatarBadge
                        name={t.displayName}
                        avatarId={t.avatarId}
                        photoUrl={t.photoUrl}
                        statusEmoji={t.statusEmoji}
                        isOnline={isMe || isMemberOnline(t)}
                        accentColor="amber"
                        ringMode="accent"
                        size="md"
                      />
                      <div className="min-w-0">
                        <p className="font-display text-sm font-bold flex items-center gap-1.5 truncate">
                          <span className="truncate">{t.displayName}</span>
                          <ShieldCheck className="h-4 w-4 text-amber-500 shrink-0" />
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {t.favoriteSubject ? `${t.favoriteSubject} Teacher` : 'Teacher'}
                          {isMe ? ' · You' : ''}
                        </p>
                      </div>
                    </div>
                  </div>

                  {(t.statusText || t.bio) && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
                      {t.statusText || t.bio}
                    </p>
                  )}

                  <div className="mt-auto pt-1 flex items-center gap-2">
                    {!isMe && (
                      <button
                        type="button"
                        onClick={() => {
                          playTap();
                          onStartDmWith(t.uid);
                        }}
                        className="flex-1 min-h-[40px] rounded-xl madss-gradient text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-95"
                      >
                        <MessageCircle className="h-4 w-4" />
                        Message Teacher
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => copyId(t.uid)}
                      title="Copy Teacher ID"
                      className="min-h-[40px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 inline-flex items-center gap-1.5 hover:bg-slate-200 dark:hover:bg-slate-700"
                    >
                      {copiedUid === t.uid ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-teal-600" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          ID
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Quick Ask a Teacher DM Form */}
      {otherTeachers.length > 0 && (
        <form
          onSubmit={handleAskTeacher}
          className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-3"
        >
          <h2 className="font-display text-base font-bold">Ask a Question Privately</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Starts a private 1-to-1 chat with your selected teacher.
          </p>
          <select
            value={activeTargetUid}
            onChange={(e) => setSelectedTeacherUid(e.target.value)}
            aria-label="Choose teacher"
            className="w-full min-h-[42px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 text-sm font-medium"
          >
            {otherTeachers.map((t) => (
              <option key={t.uid} value={t.uid}>
                {t.displayName} {t.favoriteSubject ? `(${t.favoriteSubject})` : ''}
              </option>
            ))}
          </select>
          <div className="flex gap-2">
            <input
              type="text"
              maxLength={800}
              value={questionDraft}
              onChange={(e) => setQuestionDraft(e.target.value)}
              placeholder="Write your homework or class question…"
              className="flex-1 min-h-[44px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3.5 text-sm"
            />
            <button
              type="submit"
              disabled={sendingQ || !questionDraft.trim()}
              className="min-h-[44px] px-5 rounded-xl madss-gradient text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              {sendingQ ? 'Sending…' : 'Send'}
            </button>
          </div>
          {qNotice && <p className="text-xs font-semibold text-teal-600 dark:text-teal-400">{qNotice}</p>}
        </form>
      )}

      {/* Official Announcements from Teachers */}
      <section className="space-y-3">
        <h2 className="font-display text-base font-bold flex items-center gap-2">
          <Megaphone className="h-4 w-4 text-indigo-600 dark:text-teal-400" />
          Teacher Announcements
        </h2>
        {announcements.length === 0 ? (
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 p-6 text-center text-xs text-slate-500 dark:text-slate-400">
            No announcements posted yet.
          </div>
        ) : (
          <div className="space-y-2.5">
            {announcements.slice(0, 12).map((a) => (
              <div
                key={a.id}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold">{a.title}</h3>
                  <span className="text-[11px] text-slate-400 shrink-0 tabular-nums">
                    {formatRelativeDate(a.createdAt)}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                  {a.body}
                </p>
                <p className="text-[11px] font-medium text-indigo-600 dark:text-teal-400">
                  Posted by {a.authorName}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
