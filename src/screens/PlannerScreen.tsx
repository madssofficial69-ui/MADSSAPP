import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  Circle,
  Clock,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import {
  ACCENT_OPTIONS,
  generateId,
  getTodayDateKey,
  type AccentColorId,
  type PlannerItem,
  type PlannerPriority,
  type WeekdayKey,
} from '../lib/types';
import { playCorrect, playTap } from '../lib/sounds';

const DAYS: WeekdayKey[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const PRIORITIES: PlannerPriority[] = ['low', 'medium', 'high'];

function getTodayWeekday(): WeekdayKey {
  const idx = new Date().getDay(); // 0=Sun..6=Sat
  if (idx >= 1 && idx <= 6) return DAYS[idx - 1];
  return 'Mon';
}

const PRIORITY_BADGE: Record<PlannerPriority, string> = {
  low: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  medium: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
  high: 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
};

const COLOR_BAR: Record<AccentColorId, string> = {
  indigo: 'bg-indigo-500',
  teal: 'bg-teal-500',
  gold: 'bg-amber-400',
  rose: 'bg-rose-500',
  sky: 'bg-sky-500',
  violet: 'bg-violet-500',
};

export function PlannerScreen() {
  const { profile } = useAuth();
  const uid = profile?.uid ?? '';

  const [view, setView] = useState<'tasks' | 'timetable'>('tasks');
  const [items, setItems] = useState<PlannerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Task form
  const [taskTitle, setTaskTitle] = useState('');
  const [taskSubject, setTaskSubject] = useState('');
  const [taskDue, setTaskDue] = useState(() => getTodayDateKey());
  const [taskPriority, setTaskPriority] = useState<PlannerPriority>('medium');
  const [taskFilter, setTaskFilter] = useState<'all' | 'pending' | 'done'>('all');

  // Timetable form
  const [selectedDay, setSelectedDay] = useState<WeekdayKey>(() => getTodayWeekday());
  const [slotTitle, setSlotTitle] = useState('');
  const [slotStart, setSlotStart] = useState('09:00');
  const [slotEnd, setSlotEnd] = useState('09:45');
  const [slotNote, setSlotNote] = useState('');
  const [slotColor, setSlotColor] = useState<AccentColorId>('indigo');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!uid) {
      setItems([]);
      setLoading(false);
      return;
    }
    const ref = collection(db, 'users', uid, 'plannerItems');
    const unsub = onSnapshot(
      ref,
      (snap) => {
        setItems(snap.docs.map((d) => d.data() as PlannerItem));
        setLoading(false);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, `users/${uid}/plannerItems`);
        setError('Could not load your planner right now.');
        setLoading(false);
      }
    );
    return unsub;
  }, [uid]);

  const tasks = useMemo(() => {
    return items
      .filter((i) => i.kind === 'task')
      .filter((i) => (taskFilter === 'pending' ? !i.done : taskFilter === 'done' ? i.done : true))
      .sort((a, b) => {
        if (a.done !== b.done) return a.done ? 1 : -1;
        return (a.dueDate || '9999-99-99').localeCompare(b.dueDate || '9999-99-99');
      });
  }, [items, taskFilter]);

  const allTasks = useMemo(() => items.filter((i) => i.kind === 'task'), [items]);
  const completedCount = allTasks.filter((t) => t.done).length;
  const pctDone = allTasks.length > 0 ? Math.round((completedCount / allTasks.length) * 100) : 0;

  const daySlots = useMemo(() => {
    return items
      .filter((i) => i.kind === 'timetable' && i.day === selectedDay)
      .sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));
  }, [items, selectedDay]);

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uid || !taskTitle.trim() || saving) return;
    setSaving(true);
    setError(null);
    const id = generateId('tsk');
    const path = `users/${uid}/plannerItems/${id}`;
    try {
      await setDoc(doc(db, 'users', uid, 'plannerItems', id), {
        id,
        kind: 'task',
        title: taskTitle.trim().slice(0, 100),
        subject: taskSubject.trim().slice(0, 40),
        dueDate: taskDue.slice(0, 10),
        priority: taskPriority,
        done: false,
        day: selectedDay,
        startTime: '',
        endTime: '',
        note: '',
        color: 'indigo',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setTaskTitle('');
      setTaskSubject('');
      playTap();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
      setError('Could not save task. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uid || !slotTitle.trim() || saving) return;
    setSaving(true);
    setError(null);
    const id = generateId('cls');
    const path = `users/${uid}/plannerItems/${id}`;
    try {
      await setDoc(doc(db, 'users', uid, 'plannerItems', id), {
        id,
        kind: 'timetable',
        title: slotTitle.trim().slice(0, 100),
        subject: slotTitle.trim().slice(0, 40),
        dueDate: '',
        priority: 'medium',
        done: false,
        day: selectedDay,
        startTime: slotStart.slice(0, 5),
        endTime: slotEnd.slice(0, 5),
        note: slotNote.trim().slice(0, 160),
        color: slotColor,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setSlotTitle('');
      setSlotNote('');
      playTap();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
      setError('Could not add class slot. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const toggleTask = async (item: PlannerItem) => {
    if (!uid) return;
    try {
      await updateDoc(doc(db, 'users', uid, 'plannerItems', item.id), {
        done: !item.done,
        updatedAt: serverTimestamp(),
      });
      if (!item.done) playCorrect();
      else playTap();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/plannerItems/${item.id}`);
    }
  };

  const removeItem = async (id: string) => {
    if (!uid) return;
    try {
      await deleteDoc(doc(db, 'users', uid, 'plannerItems', id));
      playTap();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${uid}/plannerItems/${id}`);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight">Planner & Timetable</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Organize your daily study tasks and weekly class schedule privately
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800/80">
          <button
            type="button"
            onClick={() => setView('tasks')}
            className={`min-h-[38px] px-4 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all ${
              view === 'tasks'
                ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-teal-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <CalendarDays className="h-4 w-4" />
            Tasks
          </button>
          <button
            type="button"
            onClick={() => setView('timetable')}
            className={`min-h-[38px] px-4 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all ${
              view === 'timetable'
                ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-teal-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Clock className="h-4 w-4" />
            Timetable
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-4 py-2.5 text-xs text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      {view === 'tasks' ? (
        <div className="space-y-4">
          {/* Progress Card */}
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-3">
            <div className="flex items-center justify-between text-sm font-bold">
              <span>Task Progress</span>
              <span className="font-mono tabular-nums text-teal-600 dark:text-teal-400">
                {completedCount} / {allTasks.length} done ({pctDone}%)
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full madss-gradient rounded-full transition-all duration-300"
                style={{ width: `${pctDone}%` }}
              />
            </div>
          </div>

          {/* Add Task Form */}
          <form
            onSubmit={handleAddTask}
            className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-3"
          >
            <h2 className="font-display text-sm font-bold">Add a Task</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                maxLength={100}
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                placeholder="What do you need to finish?"
                className="min-h-[42px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3.5 text-sm"
              />
              <input
                type="text"
                maxLength={40}
                value={taskSubject}
                onChange={(e) => setTaskSubject(e.target.value)}
                placeholder="Subject (optional, e.g. Math)"
                className="min-h-[42px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3.5 text-sm"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                value={taskDue}
                onChange={(e) => setTaskDue(e.target.value)}
                className="min-h-[40px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 text-xs font-medium"
              />
              <div className="flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
                {PRIORITIES.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setTaskPriority(p)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold capitalize ${
                      taskPriority === p
                        ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-teal-300 shadow-xs'
                        : 'text-slate-500'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
              <div className="flex-1" />
              <button
                type="submit"
                disabled={!taskTitle.trim() || saving}
                className="min-h-[40px] px-5 rounded-xl madss-gradient text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                Add Task
              </button>
            </div>
          </form>

          {/* Task Filter & List */}
          <div className="flex items-center gap-1.5">
            {(['all', 'pending', 'done'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setTaskFilter(f)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize ${
                  taskFilter === f
                    ? 'madss-gradient text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="space-y-2.5">
              {[0, 1].map((i) => (
                <div key={i} className="h-16 rounded-2xl bg-slate-200/70 dark:bg-slate-800 animate-pulse" />
              ))}
            </div>
          ) : tasks.length === 0 ? (
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 p-8 text-center text-sm text-slate-500">
              No tasks here yet. Add your first study goal above!
            </div>
          ) : (
            <div className="space-y-2.5">
              {tasks.map((t) => (
                <div
                  key={t.id}
                  className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 px-4 py-3.5 flex items-center justify-between gap-3"
                >
                  <button
                    type="button"
                    onClick={() => toggleTask(t)}
                    className="flex items-start gap-3 text-left min-w-0 flex-1"
                  >
                    {t.done ? (
                      <CheckCircle2 className="h-5 w-5 text-teal-500 shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="h-5 w-5 text-slate-300 dark:text-slate-600 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <p className={`text-sm font-semibold break-words ${t.done ? 'line-through text-slate-400' : ''}`}>
                        {t.title}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        {t.subject && <span className="font-medium">{t.subject}</span>}
                        {t.dueDate && <span className="font-mono tabular-nums">Due {t.dueDate}</span>}
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold capitalize ${PRIORITY_BADGE[t.priority]}`}>
                          {t.priority}
                        </span>
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeItem(t.id)}
                    aria-label="Delete task"
                    className="min-h-[36px] min-w-[36px] rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center shrink-0"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Day Picker */}
          <div className="grid grid-cols-6 gap-1.5">
            {DAYS.map((d) => {
              const active = selectedDay === d;
              const isToday = d === getTodayWeekday();
              const count = items.filter((i) => i.kind === 'timetable' && i.day === d).length;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => setSelectedDay(d)}
                  className={`min-h-[54px] rounded-2xl flex flex-col items-center justify-center gap-0.5 text-xs font-bold border transition-all ${
                    active
                      ? 'madss-gradient text-white border-transparent shadow-sm'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <span>{d}</span>
                  <span className={`text-[10px] font-medium ${active ? 'text-amber-200' : isToday ? 'text-teal-600 dark:text-teal-400' : 'text-slate-400'}`}>
                    {count > 0 ? `${count} cls` : isToday ? 'Today' : '—'}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Add Class Slot Form */}
          <form
            onSubmit={handleAddSlot}
            className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-3"
          >
            <h2 className="font-display text-sm font-bold">Add Class to {selectedDay}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                maxLength={100}
                value={slotTitle}
                onChange={(e) => setSlotTitle(e.target.value)}
                placeholder="Class or subject (e.g. Physics)"
                className="min-h-[42px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3.5 text-sm"
              />
              <input
                type="text"
                maxLength={160}
                value={slotNote}
                onChange={(e) => setSlotNote(e.target.value)}
                placeholder="Room or teacher note (optional)"
                className="min-h-[42px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3.5 text-sm"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-1.5 text-xs">
                <input
                  type="time"
                  value={slotStart}
                  onChange={(e) => setSlotStart(e.target.value)}
                  className="min-h-[38px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-2.5 font-mono"
                />
                <span className="text-slate-400">to</span>
                <input
                  type="time"
                  value={slotEnd}
                  onChange={(e) => setSlotEnd(e.target.value)}
                  className="min-h-[38px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-2.5 font-mono"
                />
              </div>
              <div className="flex items-center gap-1.5">
                {ACCENT_OPTIONS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    aria-label={c.label}
                    onClick={() => setSlotColor(c.id)}
                    className={`h-6 w-6 rounded-full ${c.swatch} transition-transform ${
                      slotColor === c.id ? 'scale-110 ring-2 ring-offset-2 ring-slate-400 dark:ring-offset-slate-900' : 'opacity-70'
                    }`}
                  />
                ))}
              </div>
              <div className="flex-1" />
              <button
                type="submit"
                disabled={!slotTitle.trim() || saving}
                className="min-h-[40px] px-5 rounded-xl madss-gradient text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                Add Slot
              </button>
            </div>
          </form>

          {/* Timetable List */}
          {daySlots.length === 0 ? (
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 p-8 text-center text-sm text-slate-500">
              No classes scheduled for {selectedDay} yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {daySlots.map((slot) => (
                <div
                  key={slot.id}
                  className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 flex items-center gap-3.5"
                >
                  <div className={`w-1.5 h-12 rounded-full shrink-0 ${COLOR_BAR[slot.color] ?? 'bg-indigo-500'}`} />
                  <div className="w-24 shrink-0 font-mono text-xs font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                    <div>{slot.startTime || '--:--'}</div>
                    <div className="text-[11px] font-medium text-slate-400">{slot.endTime || '--:--'}</div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold truncate">{slot.title}</p>
                    {slot.note && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">{slot.note}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(slot.id)}
                    aria-label="Delete class slot"
                    className="min-h-[36px] min-w-[36px] rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center shrink-0"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
