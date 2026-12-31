import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Circle,
  Megaphone,
  Pin,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { deleteDoc, doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { canModerate } from '../lib/rewards';
import {
  formatRelativeDate,
  generateId,
  getTodayDateKey,
  type Announcement,
  type DailyMission,
  type Homework,
} from '../lib/types';

interface SchoolWorkScreenProps {
  announcements: Announcement[];
  homework: Homework[];
  mission: DailyMission | null;
  loading: boolean;
  error: string | null;
  onMarkMissionStep: (field: 'checkedAnnouncements' | 'sentMessage' | 'completedHomework') => Promise<void>;
}

export function SchoolWorkScreen({
  announcements,
  homework,
  mission,
  loading,
  error,
  onMarkMissionStep,
}: SchoolWorkScreenProps) {
  const { profile, privateData, toggleHomeworkComplete } = useAuth();
  const isTeacher = canModerate(profile);
  const classId = profile?.classId ?? '';

  const [section, setSection] = useState<'homework' | 'announcements'>('homework');
  const [showAddHomework, setShowAddHomework] = useState(false);
  const [hwSubject, setHwSubject] = useState('Mathematics');
  const [hwTitle, setHwTitle] = useState('');
  const [hwDetails, setHwDetails] = useState('');
  const [hwDueDate, setHwDueDate] = useState(() => getTodayDateKey());
  const [hwBusy, setHwBusy] = useState(false);

  const [showAddAnnouncement, setShowAddAnnouncement] = useState(false);
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annPinned, setAnnPinned] = useState(false);
  const [annBusy, setAnnBusy] = useState(false);

  const [actionError, setActionError] = useState<string | null>(null);

  const completedHwIds = useMemo(
    () => new Set(privateData?.completedHomeworkIds ?? []),
    [privateData?.completedHomeworkIds]
  );

  const pendingHomeworkCount = useMemo(
    () => homework.filter((item) => !completedHwIds.has(item.id)).length,
    [homework, completedHwIds]
  );

  const sortedAnnouncements = useMemo(
    () =>
      [...announcements].sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0);
      }),
    [announcements]
  );

  const handleCreateHomework = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !classId) return;
    setActionError(null);
    setHwBusy(true);
    const id = generateId('hw');
    try {
      await setDoc(doc(db, 'classes', classId, 'homework', id), {
        id,
        classId,
        subject: hwSubject.trim().slice(0, 40) || 'General',
        title: hwTitle.trim().slice(0, 120),
        details: hwDetails.trim().slice(0, 500),
        dueDate: hwDueDate,
        authorId: profile.uid,
        authorName: profile.displayName,
        createdAt: serverTimestamp(),
      });
      setHwTitle('');
      setHwDetails('');
      setShowAddHomework(false);
    } catch (err) {
      const info = handleFirestoreError(err, OperationType.CREATE, `classes/${classId}/homework/${id}`);
      setActionError(info.error);
    } finally {
      setHwBusy(false);
    }
  };

  const handleDeleteHomework = async (id: string) => {
    if (!classId) return;
    try {
      await deleteDoc(doc(db, 'classes', classId, 'homework', id));
    } catch (err) {
      const info = handleFirestoreError(err, OperationType.DELETE, `classes/${classId}/homework/${id}`);
      setActionError(info.error);
    }
  };

  const handleToggleHomework = async (id: string) => {
    try {
      const nowDone = await toggleHomeworkComplete(id);
      if (nowDone) {
        await onMarkMissionStep('completedHomework');
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not update homework.');
    }
  };

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !classId) return;
    setActionError(null);
    setAnnBusy(true);
    const id = generateId('ann');
    try {
      await setDoc(doc(db, 'classes', classId, 'announcements', id), {
        id,
        classId,
        authorId: profile.uid,
        authorName: profile.displayName,
        title: annTitle.trim().slice(0, 100),
        body: annBody.trim().slice(0, 1000),
        pinned: annPinned,
        createdAt: serverTimestamp(),
      });
      setAnnTitle('');
      setAnnBody('');
      setAnnPinned(false);
      setShowAddAnnouncement(false);
    } catch (err) {
      const info = handleFirestoreError(err, OperationType.CREATE, `classes/${classId}/announcements/${id}`);
      setActionError(info.error);
    } finally {
      setAnnBusy(false);
    }
  };

  const handleTogglePin = async (ann: Announcement) => {
    if (!classId) return;
    try {
      await updateDoc(doc(db, 'classes', classId, 'announcements', ann.id), {
        pinned: !ann.pinned,
      });
    } catch (err) {
      const info = handleFirestoreError(err, OperationType.UPDATE, `classes/${classId}/announcements/${ann.id}`);
      setActionError(info.error);
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    if (!classId) return;
    try {
      await deleteDoc(doc(db, 'classes', classId, 'announcements', id));
    } catch (err) {
      const info = handleFirestoreError(err, OperationType.DELETE, `classes/${classId}/announcements/${id}`);
      setActionError(info.error);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5 pb-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
            School Work
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            {pendingHomeworkCount} pending homework · {announcements.length} class updates
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 gap-1">
          <button
            type="button"
            onClick={() => setSection('homework')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
              section === 'homework'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            Homework ({homework.length})
          </button>
          <button
            type="button"
            onClick={() => setSection('announcements')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
              section === 'announcements'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Megaphone className="h-3.5 w-3.5" />
            Announcements ({announcements.length})
          </button>
        </div>
      </div>

      {(error || actionError) && (
        <div role="alert" className="rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
          {actionError ?? error}
        </div>
      )}

      {section === 'homework' ? (
        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-lg font-bold">Homework Board</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {homework.length - pendingHomeworkCount} of {homework.length} completed
              </p>
            </div>
            {isTeacher && (
              <button
                type="button"
                onClick={() => setShowAddHomework(true)}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl madss-gradient px-3.5 text-xs font-semibold text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Task
              </button>
            )}
          </div>

          {loading ? (
            <div className="space-y-3">
              {[0, 1].map((i) => (
                <div key={i} className="h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
              ))}
            </div>
          ) : homework.length === 0 ? (
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-dashed border-slate-200 dark:border-slate-800 p-8 text-center">
              <BookOpen className="mx-auto h-7 w-7 text-slate-400 mb-2" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">No homework posted yet</p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {isTeacher ? 'Tap Add Task to assign homework.' : 'New tasks from your teacher will appear here.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {homework.map((item) => {
                const done = completedHwIds.has(item.id);
                return (
                  <div key={item.id} className="py-3.5 first:pt-1 last:pb-1 flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => handleToggleHomework(item.id)}
                      aria-label={done ? `Mark ${item.title} pending` : `Mark ${item.title} complete`}
                      className="mt-0.5 min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      {done ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Circle className="h-5 w-5 text-slate-400" />
                      )}
                    </button>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {item.subject} · Due {item.dueDate}
                      </p>
                      <p className={`text-sm font-semibold mt-0.5 ${done ? 'line-through text-slate-400' : 'text-slate-900 dark:text-slate-100'}`}>
                        {item.title}
                      </p>
                      {item.details && (
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">{item.details}</p>
                      )}
                    </div>
                    {isTeacher && (
                      <button
                        type="button"
                        onClick={() => handleDeleteHomework(item.id)}
                        aria-label={`Delete ${item.title}`}
                        className="h-9 w-9 flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      ) : (
        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-lg font-bold">Class Announcements</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Official notices from teachers</p>
            </div>
            <div className="flex items-center gap-2">
              {!mission?.checkedAnnouncements && announcements.length > 0 && (
                <button
                  type="button"
                  onClick={() => onMarkMissionStep('checkedAnnouncements')}
                  className="min-h-[40px] rounded-xl bg-teal-50 dark:bg-teal-950/50 px-3 text-xs font-semibold text-teal-700 dark:text-teal-300"
                >
                  Mark Read
                </button>
              )}
              {isTeacher && (
                <button
                  type="button"
                  onClick={() => setShowAddAnnouncement(true)}
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl madss-gradient px-3.5 text-xs font-semibold text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Post
                </button>
              )}
            </div>
          </div>

          {sortedAnnouncements.length === 0 ? (
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-dashed border-slate-200 dark:border-slate-800 p-8 text-center">
              <Megaphone className="mx-auto h-7 w-7 text-slate-400 mb-2" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">No announcements yet</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {sortedAnnouncements.map((ann) => (
                <article key={ann.id} className="py-4 first:pt-1 last:pb-1 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {ann.pinned ? 'Pinned · ' : ''}
                        {ann.authorName} · {formatRelativeDate(ann.createdAt)}
                      </p>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">{ann.title}</h3>
                    </div>
                    {isTeacher && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleTogglePin(ann)}
                          aria-label={ann.pinned ? 'Unpin announcement' : 'Pin announcement'}
                          className={`h-8 w-8 rounded-lg flex items-center justify-center ${
                            ann.pinned ? 'text-amber-600 bg-amber-50 dark:bg-amber-950/50' : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          <Pin className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteAnnouncement(ann.id)}
                          aria-label="Delete announcement"
                          className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                    {ann.body}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Add Homework Modal */}
      {showAddHomework && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4"
          onClick={() => setShowAddHomework(false)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleCreateHomework}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">Assign Homework</h3>
              <button type="button" onClick={() => setShowAddHomework(false)} className="h-8 w-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                <X className="h-4 w-4" />
              </button>
            </div>
            <input required value={hwSubject} onChange={(e) => setHwSubject(e.target.value)} placeholder="Subject" className="w-full h-10 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 text-sm" />
            <input required value={hwTitle} onChange={(e) => setHwTitle(e.target.value)} placeholder="Title" className="w-full h-10 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 text-sm" />
            <textarea value={hwDetails} onChange={(e) => setHwDetails(e.target.value)} placeholder="Instructions (optional)" rows={3} className="w-full rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 p-3 text-sm" />
            <input type="date" value={hwDueDate} onChange={(e) => setHwDueDate(e.target.value)} className="w-full h-10 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 text-sm" />
            <button type="submit" disabled={hwBusy} className="w-full h-10 rounded-xl madss-gradient text-white text-sm font-bold disabled:opacity-50">
              {hwBusy ? 'Saving…' : 'Assign Homework'}
            </button>
          </form>
        </div>
      )}

      {/* Add Announcement Modal */}
      {showAddAnnouncement && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4"
          onClick={() => setShowAddAnnouncement(false)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleCreateAnnouncement}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">New Announcement</h3>
              <button type="button" onClick={() => setShowAddAnnouncement(false)} className="h-8 w-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                <X className="h-4 w-4" />
              </button>
            </div>
            <input required value={annTitle} onChange={(e) => setAnnTitle(e.target.value)} placeholder="Headline" className="w-full h-10 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 text-sm" />
            <textarea required value={annBody} onChange={(e) => setAnnBody(e.target.value)} placeholder="Details…" rows={4} className="w-full rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 p-3 text-sm" />
            <label className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
              <input type="checkbox" checked={annPinned} onChange={(e) => setAnnPinned(e.target.checked)} className="accent-indigo-600" />
              Pin to top of announcements
            </label>
            <button type="submit" disabled={annBusy} className="w-full h-10 rounded-xl madss-gradient text-white text-sm font-bold disabled:opacity-50">
              {annBusy ? 'Posting…' : 'Post Announcement'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
