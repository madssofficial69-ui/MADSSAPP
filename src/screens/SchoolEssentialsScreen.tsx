import React, { useEffect, useState } from 'react';
import {
  Building2,
  CalendarDays,
  ChevronRight,
  FlaskConical,
  GraduationCap,
  Headphones,
  LogOut,
  Plus,
  RotateCcw,
  Target,
  Trash2,
  BookOpenCheck,
  CheckSquare,
  Square,
} from 'lucide-react';
import { playCorrect, playTap } from '../lib/sounds';
import {
  BoxBreathingCalm,
  CitationGeneratorTool,
  MorseCipherLab,
  ReadrrrSpeedReader,
  TripBillSplitter,
} from '../components/MehtagramStudyApps';

export type SchoolEssentialsTarget =
  | 'lab'
  | 'planner'
  | 'teachers'
  | 'organization'
  | 'habits'
  | 'podcasts'
  | 'futurelab'
  | 'learn';

type BuiltInToolId =
  | 'none'
  | 'gpa'
  | 'formulas'
  | 'pomodoro'
  | 'units'
  | 'flashcards'
  | 'elements'
  | 'checklist'
  | 'readrrr'
  | 'citations'
  | 'breathing'
  | 'morse'
  | 'billsplit';

interface SchoolEssentialsScreenProps {
  onSelect: (tab: SchoolEssentialsTarget) => void;
}

const ESSENTIAL_LINKS: Array<{
  id: SchoolEssentialsTarget;
  label: string;
  emoji: string;
  desc: string;
  badge: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: string;
}> = [
  {
    id: 'planner',
    label: 'Planner & Timetable',
    emoji: '📅',
    desc: 'Organize daily periods, exam dates, and study tasks cleanly',
    badge: 'Schedule',
    icon: CalendarDays,
    tone: 'text-sky-700 dark:text-sky-300 bg-sky-100 dark:bg-sky-950/70',
  },
  {
    id: 'teachers',
    label: 'Teachers',
    emoji: '👩‍🏫',
    desc: 'Connect directly with verified teachers and get subject help',
    badge: 'Educators',
    icon: GraduationCap,
    tone: 'text-amber-700 dark:text-amber-300 bg-amber-100 dark:bg-amber-950/70',
  },
  {
    id: 'organization',
    label: 'Classes & Schools',
    emoji: '🏫',
    desc: 'Join classrooms, manage codes, and view class rosters',
    badge: 'Classes',
    icon: Building2,
    tone: 'text-indigo-700 dark:text-indigo-300 bg-indigo-100 dark:bg-indigo-950/70',
  },
  {
    id: 'habits',
    label: 'Focus & Habits',
    emoji: '🎯',
    desc: 'Daily study streaks, habit tracking, and discipline goals',
    badge: 'Focus',
    icon: Target,
    tone: 'text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/70',
  },
  {
    id: 'podcasts',
    label: 'Audio Briefs',
    emoji: '🎧',
    desc: 'Short spoken 2-host lessons for fast revision on the go',
    badge: 'Audio',
    icon: Headphones,
    tone: 'text-teal-700 dark:text-teal-300 bg-teal-100 dark:bg-teal-950/70',
  },
  {
    id: 'futurelab',
    label: 'Coach Studio',
    emoji: '🚀',
    desc: 'Cheat-sheets, skill guides, and structured practice drills',
    badge: 'Guides',
    icon: BookOpenCheck,
    tone: 'text-violet-700 dark:text-violet-300 bg-violet-100 dark:bg-violet-950/70',
  },
];

const QUICK_TOOL_CARDS: Array<{ id: Exclude<BuiltInToolId, 'none'>; emoji: string; label: string; desc: string; grad: string }> = [
  { id: 'gpa', emoji: '📊', label: 'GPA & Grade Calc', desc: 'Instant percentage & GPA score', grad: 'from-blue-600 to-cyan-600' },
  { id: 'formulas', emoji: '📐', label: 'Formula Vault', desc: 'Math, Physics & Chem equations', grad: 'from-indigo-600 to-violet-600' },
  { id: 'pomodoro', emoji: '⏱️', label: 'Pomodoro Timer', desc: '25-min deep focus sessions', grad: 'from-emerald-600 to-teal-600' },
  { id: 'units', emoji: '📏', label: 'Unit Converter', desc: 'Length, Temp, Weight & Speed', grad: 'from-amber-500 to-orange-600' },
  { id: 'flashcards', emoji: '🃏', label: 'Quick Flashcards', desc: 'Tap to flip revision cards', grad: 'from-fuchsia-600 to-pink-600' },
  { id: 'elements', emoji: '⚛️', label: 'Periodic Lookup', desc: 'Key elements & atomic numbers', grad: 'from-sky-600 to-indigo-600' },
  { id: 'checklist', emoji: '✅', label: 'Study Checklist', desc: 'Track homework & exam prep', grad: 'from-lime-600 to-emerald-600' },
  { id: 'readrrr', emoji: '📖', label: 'Readrrr Speed Reader', desc: 'ORP focus 150–900 WPM', grad: 'from-rose-600 to-indigo-700' },
  { id: 'citations', emoji: '📚', label: 'Citation Generator', desc: 'APA, MLA & Chicago formatter', grad: 'from-amber-600 to-yellow-700' },
  { id: 'breathing', emoji: '🌬️', label: 'Box Breathing Calm', desc: '4-4-4-4 & 4-7-8 exam reset', grad: 'from-cyan-500 to-sky-700' },
  { id: 'morse', emoji: '📡', label: 'Morse & Cipher Lab', desc: 'Audio beeps, Caesar & Atbash', grad: 'from-slate-600 to-blue-800' },
  { id: 'billsplit', emoji: '🧾', label: 'Canteen Bill Split', desc: 'Fair share & settlements', grad: 'from-teal-500 to-cyan-700' },
];

const FORMULAS = [
  { cat: 'Math', name: 'Pythagorean Theorem', eq: 'a² + b² = c²' },
  { cat: 'Math', name: 'Quadratic Formula', eq: 'x = (-b ± √(b² - 4ac)) / 2a' },
  { cat: 'Math', name: 'Area of Circle', eq: 'A = πr²' },
  { cat: 'Physics', name: 'Force (Newton II)', eq: 'F = m × a' },
  { cat: 'Physics', name: "Ohm's Law", eq: 'V = I × R' },
  { cat: 'Physics', name: 'Kinetic Energy', eq: 'KE = ½mv²' },
  { cat: 'Physics', name: 'Speed', eq: 'v = d / t' },
  { cat: 'Chem', name: 'Density', eq: 'ρ = m / V' },
  { cat: 'Chem', name: 'Ideal Gas Law', eq: 'PV = nRT' },
  { cat: 'Chem', name: 'Molarity', eq: 'M = n / V (liters)' },
];

const FLASHCARDS = [
  { q: 'What is the powerhouse of the cell?', a: 'Mitochondria (produces ATP energy)' },
  { q: 'What is the speed of light in vacuum?', a: '≈ 3 × 10⁸ m/s (299,792 km/s)' },
  { q: 'What is the chemical formula of table salt?', a: 'NaCl (Sodium Chloride)' },
  { q: 'Value of sin(30°)?', a: '0.5 (1/2)' },
  { q: 'Who formulated the laws of motion?', a: 'Sir Isaac Newton' },
  { q: 'pH value of pure neutral water?', a: '7.0' },
];

const MINI_ELEMENTS = [
  { n: 1, sym: 'H', name: 'Hydrogen', type: 'Non-metal' },
  { n: 2, sym: 'He', name: 'Helium', type: 'Noble Gas' },
  { n: 6, sym: 'C', name: 'Carbon', type: 'Non-metal' },
  { n: 7, sym: 'N', name: 'Nitrogen', type: 'Non-metal' },
  { n: 8, sym: 'O', name: 'Oxygen', type: 'Non-metal' },
  { n: 11, sym: 'Na', name: 'Sodium', type: 'Alkali Metal' },
  { n: 12, sym: 'Mg', name: 'Magnesium', type: 'Alkaline Earth' },
  { n: 17, sym: 'Cl', name: 'Chlorine', type: 'Halogen' },
  { n: 26, sym: 'Fe', name: 'Iron', type: 'Transition Metal' },
  { n: 29, sym: 'Cu', name: 'Copper', type: 'Transition Metal' },
  { n: 47, sym: 'Ag', name: 'Silver', type: 'Transition Metal' },
  { n: 79, sym: 'Au', name: 'Gold', type: 'Transition Metal' },
];

export function SchoolEssentialsScreen({ onSelect }: SchoolEssentialsScreenProps) {
  const [activeTool, setActiveTool] = useState<BuiltInToolId>('none');

  // GPA Calculator state
  const [scores, setScores] = useState<string[]>(['88', '92', '85', '94']);
  // Pomodoro state
  const [pomoSec, setPomoSec] = useState(25 * 60);
  const [pomoRun, setPomoRun] = useState(false);
  // Unit converter state
  const [unitVal, setUnitVal] = useState('10');
  const [unitMode, setUnitMode] = useState<'km_mi' | 'c_f' | 'kg_lb' | 'm_ft'>('km_mi');
  // Flashcard state
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  // Checklist state
  const [todoInput, setTodoInput] = useState('');
  const [todos, setTodos] = useState<Array<{ id: number; text: string; done: boolean }>>([
    { id: 1, text: 'Revise Science Lab formulas', done: false },
    { id: 2, text: 'Finish Math homework', done: false },
    { id: 3, text: 'Play 1 Quiz Battle Arena match', done: true },
  ]);

  useEffect(() => {
    if (!pomoRun) return;
    const id = window.setInterval(() => {
      setPomoSec((s) => {
        if (s <= 1) {
          setPomoRun(false);
          playCorrect();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [pomoRun]);

  const numericScores = scores.map((v) => Math.max(0, Math.min(100, Number(v) || 0)));
  const avgScore = numericScores.length ? numericScores.reduce((a, b) => a + b, 0) / numericScores.length : 0;
  const gpaVal = Math.min(4, (avgScore / 100) * 4);
  const letterGrade = avgScore >= 90 ? 'A+' : avgScore >= 80 ? 'A' : avgScore >= 70 ? 'B' : avgScore >= 60 ? 'C' : avgScore >= 50 ? 'D' : 'F';

  const uv = Number(unitVal) || 0;
  const convertedText =
    unitMode === 'km_mi'
      ? `${uv} km = ${(uv * 0.621371).toFixed(2)} mi`
      : unitMode === 'c_f'
      ? `${uv}°C = ${((uv * 9) / 5 + 32).toFixed(1)}°F`
      : unitMode === 'kg_lb'
      ? `${uv} kg = ${(uv * 2.20462).toFixed(2)} lb`
      : `${uv} m = ${(uv * 3.28084).toFixed(2)} ft`;

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-10">
      {/* Crisp High-Contrast Header */}
      <section className="rounded-3xl bg-gradient-to-br from-blue-700 via-indigo-600 to-cyan-600 border border-blue-400/50 text-white p-6 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-cyan-100">
              🎒 Dedicated Study Hub
            </span>
            <h1 className="mt-2 font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
              School Essentials
            </h1>
            <p className="mt-1 text-sm text-blue-100/90 max-w-xl">
              Built-in calculators, formulas, flashcards, timers, periodic lookup &amp; every class tool in one fast tab.
            </p>
          </div>
          {activeTool !== 'none' && (
            <button
              type="button"
              onClick={() => {
                playTap();
                setActiveTool('none');
              }}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black flex items-center gap-1.5 shadow-lg cursor-pointer"
            >
              <LogOut className="w-4 h-4" /> Exit Tool
            </button>
          )}
        </div>
      </section>

      {/* Active Built-in Study Tool Drawer */}
      {activeTool !== 'none' && (
        <section className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-cyan-500/40 p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
            <h2 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
              <span>{QUICK_TOOL_CARDS.find((t) => t.id === activeTool)?.emoji}</span>
              {QUICK_TOOL_CARDS.find((t) => t.id === activeTool)?.label}
            </h2>
            <button
              type="button"
              onClick={() => {
                playTap();
                setActiveTool('none');
              }}
              className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black flex items-center gap-1 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" /> Close
            </button>
          </div>

          {activeTool === 'gpa' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {scores.map((val, i) => (
                  <div key={i} className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-500">Subject {i + 1} (%)</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={val}
                      onChange={(e) => setScores((prev) => prev.map((x, idx) => (idx === i ? e.target.value : x)))}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold text-sm"
                    />
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setScores((p) => [...p, '90'])}
                  className="px-3 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Subject
                </button>
                {scores.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setScores((p) => p.slice(0, -1))}
                    className="px-3 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-bold cursor-pointer"
                  >
                    Remove Last
                  </button>
                )}
              </div>
              <div className="grid grid-cols-3 gap-3 pt-2">
                <div className="p-3 rounded-2xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 text-center">
                  <div className="text-[11px] font-bold text-blue-600 dark:text-blue-300">Average</div>
                  <div className="text-2xl font-black">{avgScore.toFixed(1)}%</div>
                </div>
                <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-center">
                  <div className="text-[11px] font-bold text-emerald-600 dark:text-emerald-300">GPA (4.0)</div>
                  <div className="text-2xl font-black">{gpaVal.toFixed(2)}</div>
                </div>
                <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-center">
                  <div className="text-[11px] font-bold text-amber-600 dark:text-amber-300">Grade</div>
                  <div className="text-2xl font-black">{letterGrade}</div>
                </div>
              </div>
            </div>
          )}

          {activeTool === 'formulas' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {FORMULAS.map((f) => (
                <div key={f.name} className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase text-cyan-600 dark:text-cyan-300">
                    <span>{f.cat}</span>
                  </div>
                  <p className="text-xs font-extrabold mt-0.5">{f.name}</p>
                  <p className="font-mono text-sm font-black text-indigo-600 dark:text-amber-300 mt-1">{f.eq}</p>
                </div>
              ))}
            </div>
          )}

          {activeTool === 'pomodoro' && (
            <div className="text-center space-y-4 py-2">
              <div className="text-5xl sm:text-6xl font-black font-mono tracking-wider text-emerald-500">
                {String(Math.floor(pomoSec / 60)).padStart(2, '0')}:{String(pomoSec % 60).padStart(2, '0')}
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playTap();
                    setPomoRun((r) => !r);
                  }}
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-sm cursor-pointer"
                >
                  {pomoRun ? '⏸ Pause' : '▶ Start Focus'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPomoRun(false);
                    setPomoSec(25 * 60);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-slate-200 dark:bg-slate-800 font-bold text-sm flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" /> 25m
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPomoRun(false);
                    setPomoSec(5 * 60);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 font-bold text-sm cursor-pointer"
                >
                  ☕ 5m Break
                </button>
              </div>
            </div>
          )}

          {activeTool === 'units' && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {([
                  ['km_mi', '🛣️ km → mi'],
                  ['c_f', '🌡️ °C → °F'],
                  ['kg_lb', '⚖️ kg → lb'],
                  ['m_ft', '📏 m → ft'],
                ] as const).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setUnitMode(id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                      unitMode === id ? 'bg-amber-500 text-slate-950 border-amber-300' : 'bg-slate-100 dark:bg-slate-800 border-transparent'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <input
                type="number"
                value={unitVal}
                onChange={(e) => setUnitVal(e.target.value)}
                className="w-full max-w-xs px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-base font-black"
              />
              <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300/60 text-xl font-black text-amber-800 dark:text-amber-200">
                {convertedText}
              </div>
            </div>
          )}

          {activeTool === 'flashcards' && (
            <div className="space-y-3 text-center">
              <button
                type="button"
                onClick={() => {
                  playTap();
                  setFlipped((f) => !f);
                }}
                className="w-full min-h-[150px] p-6 rounded-3xl bg-gradient-to-br from-fuchsia-600 to-indigo-700 text-white shadow-xl flex flex-col items-center justify-center gap-2 cursor-pointer transition-transform active:scale-[0.98]"
              >
                <span className="text-[11px] uppercase tracking-widest font-bold opacity-80">
                  {flipped ? 'Answer' : 'Question'} ({cardIdx + 1}/{FLASHCARDS.length}) • Tap to flip
                </span>
                <p className="text-lg sm:text-xl font-black">
                  {flipped ? FLASHCARDS[cardIdx].a : FLASHCARDS[cardIdx].q}
                </p>
              </button>
              <div className="flex justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setFlipped(false);
                    setCardIdx((i) => (i - 1 + FLASHCARDS.length) % FLASHCARDS.length);
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-bold cursor-pointer"
                >
                  ◀ Prev
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFlipped(false);
                    setCardIdx((i) => (i + 1) % FLASHCARDS.length);
                  }}
                  className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold cursor-pointer"
                >
                  Next ▶
                </button>
              </div>
            </div>
          )}

          {activeTool === 'elements' && (
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2">
              {MINI_ELEMENTS.map((el) => (
                <div key={el.n} className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center">
                  <div className="text-[10px] font-bold text-slate-400">#{el.n}</div>
                  <div className="text-2xl font-black text-cyan-600 dark:text-cyan-300">{el.sym}</div>
                  <div className="text-xs font-bold truncate">{el.name}</div>
                  <div className="text-[9px] text-slate-500 truncate">{el.type}</div>
                </div>
              ))}
            </div>
          )}

          {activeTool === 'checklist' && (
            <div className="space-y-3">
              <div className="flex gap-2">
                <input
                  value={todoInput}
                  onChange={(e) => setTodoInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && todoInput.trim()) {
                      setTodos((p) => [{ id: Date.now(), text: todoInput.trim(), done: false }, ...p]);
                      setTodoInput('');
                    }
                  }}
                  placeholder="Add homework or revision goal..."
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!todoInput.trim()) return;
                    setTodos((p) => [{ id: Date.now(), text: todoInput.trim(), done: false }, ...p]);
                    setTodoInput('');
                  }}
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-black cursor-pointer"
                >
                  Add
                </button>
              </div>
              <div className="space-y-1.5">
                {todos.map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                    <button
                      type="button"
                      onClick={() => {
                        playTap();
                        setTodos((p) => p.map((t) => (t.id === item.id ? { ...t, done: !t.done } : t)));
                      }}
                      className="flex items-center gap-2 text-left text-sm font-semibold flex-1 cursor-pointer"
                    >
                      {item.done ? <CheckSquare className="w-4 h-4 text-emerald-500 shrink-0" /> : <Square className="w-4 h-4 text-slate-400 shrink-0" />}
                      <span className={item.done ? 'line-through text-slate-400' : ''}>{item.text}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTodos((p) => p.filter((t) => t.id !== item.id))}
                      className="text-rose-500 hover:text-rose-400 p-1 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTool === 'readrrr' && <ReadrrrSpeedReader />}
          {activeTool === 'citations' && <CitationGeneratorTool />}
          {activeTool === 'breathing' && <BoxBreathingCalm />}
          {activeTool === 'morse' && <MorseCipherLab />}
          {activeTool === 'billsplit' && <TripBillSplitter />}
        </section>
      )}

      {/* Built-in Interactive Quick Study Tools */}
      <section className="space-y-3">
        <h2 className="font-display text-sm font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
          <span>⚡</span> Instant Study Toolkit
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {QUICK_TOOL_CARDS.map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={() => {
                playTap();
                setActiveTool(card.id);
              }}
              className={`madss-btn-pop rounded-2xl bg-gradient-to-br ${card.grad} text-white p-4 text-left shadow-md cursor-pointer`}
            >
              <span className="text-3xl block mb-2 madss-emoji-float">{card.emoji}</span>
              <p className="text-sm font-black leading-tight">{card.label}</p>
              <p className="text-[11px] text-white/85 mt-0.5">{card.desc}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Featured Science LAB + Learn Quick Row */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <button
          type="button"
          onClick={() => {
            playTap();
            onSelect('lab');
          }}
          className="madss-btn-pop rounded-2xl bg-gradient-to-br from-cyan-700 via-teal-700 to-blue-800 border border-cyan-400/50 p-5 text-left text-white shadow-lg cursor-pointer"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="h-11 w-11 rounded-xl bg-white/20 flex items-center justify-center text-2xl">
              🧪
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-slate-950/30 px-2.5 py-1 rounded-lg">
              Full 3D Lab
            </span>
          </div>
          <h2 className="mt-3 font-display text-lg font-extrabold flex items-center gap-1.5">
            <FlaskConical className="h-4 w-4" /> Science LAB
          </h2>
          <p className="mt-1 text-xs text-cyan-50/90">
            Animated 3D Mix-Anything Chemistry lab with pouring flask, Physics &amp; Biology experiments matched to your grade.
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            playTap();
            onSelect('learn');
          }}
          className="madss-btn-pop rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 text-left hover:border-blue-500 transition-colors cursor-pointer"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="h-11 w-11 rounded-xl bg-indigo-100 dark:bg-indigo-950/70 flex items-center justify-center text-2xl">
              📚
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-2.5 py-1 rounded-lg">
              Practice
            </span>
          </div>
          <h2 className="mt-3 font-display text-lg font-extrabold text-slate-900 dark:text-white">
            Quizzes, Cards &amp; Toolkit
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Subject quizzes, revision cards, study guides, and practice challenges.
          </p>
        </button>
      </section>

      {/* All Connected School Tools */}
      <section className="space-y-3">
        <h2 className="font-display text-sm font-extrabold text-slate-800 dark:text-slate-100">
          All Class &amp; Study Modules
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {ESSENTIAL_LINKS.map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => {
                  playTap();
                  onSelect(tool.id);
                }}
                className="madss-btn-pop rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 flex flex-col justify-between gap-3 text-left hover:border-blue-500 dark:hover:border-cyan-400 transition-colors cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2 w-full">
                  <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 text-xl ${tool.tone}`}>
                    <span aria-hidden="true">{tool.emoji}</span>
                  </div>
                  <span className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1">
                    <Icon className="h-3 w-3" /> {tool.badge}
                  </span>
                </div>
                <div className="flex items-end justify-between gap-2 w-full">
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                      {tool.label}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                      {tool.desc}
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
